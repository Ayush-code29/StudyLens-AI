import { prisma } from "../config/db.js";
import { env } from "../config/env.js";

import { userRepository } from "../repositories/user.repository.js";
import { otpService } from "./otp.service.js";

import {
  hashPassword,
  comparePassword
} from "../utils/password.js";

import {
  generateRefreshToken,
  hashToken
} from "../utils/crypto.js";

import { signAccessToken } from "../utils/jwt.js";
import { ApiError } from "../utils/api-error.js";

const safeUser = user => ({
  id: user.id,
  username: user.username,
  email: user.email,
  role: user.role,
  emailVerifiedAt: user.emailVerifiedAt,
  createdAt: user.createdAt
});

async function makeSession(user) {
  const refreshToken = generateRefreshToken();

  const expiresAt = new Date(
    Date.now() + env.REFRESH_TOKEN_DAYS * 86400000
  );

  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(refreshToken),
      userId: user.id,
      expiresAt
    }
  });

  return {
    user: safeUser(user),
    accessToken: signAccessToken(user),
    refreshToken
  };
}

function handleOtpFailure(status) {
  if (status === "invalid") {
    throw new ApiError(400, "Incorrect OTP");
  }

  if (status === "pending-expired") {
    throw new ApiError(
      410,
      "Registration request expired. Please register again."
    );
  }

  throw new ApiError(
    410,
    "OTP expired. Please request a new one."
  );
}

export const authService = {
  async register({ username, email, password }) {
    const [byEmail, byUsername] = await Promise.all([
      userRepository.findByEmail(email),
      userRepository.findByUsername(username)
    ]);

    if (byEmail) {
      throw new ApiError(409, "Email is already registered");
    }

    if (byUsername) {
      throw new ApiError(409, "Username is already taken");
    }

    const passwordHash = await hashPassword(password);

    await otpService.createAndSend({
      purpose: "signup",
      email,
      pendingData: {
        username,
        email,
        passwordHash
      }
    });

    return {
      email,
      expiresInSeconds: env.OTP_TTL_SECONDS
    };
  },

  async verifySignupOtp({ email, otp }) {
    const result = await otpService.consume({
      purpose: "signup",
      email,
      otp
    });

    if (result.status !== "ok") {
      handleOtpFailure(result.status);
    }

    try {
      const user = await userRepository.create({
        ...result.data,
        emailVerifiedAt: new Date()
      });

      return makeSession(user);
    } catch (error) {
      if (error.code === "P2002") {
        throw new ApiError(
          409,
          "Email or username is already registered"
        );
      }

      throw error;
    }
  },

  async resendSignupOtp({ email }) {
    const pending = await otpService.getPending(
      "signup",
      email
    );

    if (!pending) {
      throw new ApiError(
        410,
        "Registration request expired. Please register again."
      );
    }

    await otpService.createAndSend({
      purpose: "signup",
      email,
      pendingData: pending
    });

    return {
      email,
      expiresInSeconds: env.OTP_TTL_SECONDS
    };
  },

  async login({ email, password }) {
    const user = await userRepository.findByEmail(email);

    if (
      !user ||
      !(await comparePassword(password, user.passwordHash))
    ) {
      throw new ApiError(401, "Invalid email or password");
    }

    if (!user.emailVerifiedAt) {
      throw new ApiError(
        403,
        "Please verify your email before logging in"
      );
    }

    return makeSession(user);
  },

  async refresh(oldToken) {
    if (!oldToken) {
      throw new ApiError(401, "Refresh session not found");
    }

    const oldHash = hashToken(oldToken);

    const nextToken = generateRefreshToken();
    const nextHash = hashToken(nextToken);

    const user = await prisma.$transaction(async tx => {
      const record = await tx.refreshToken.findUnique({
        where: { tokenHash: oldHash },
        include: { user: true }
      });

      if (
        !record ||
        record.revokedAt ||
        record.expiresAt <= new Date()
      ) {
        throw new ApiError(
          401,
          "Refresh session is invalid or expired"
        );
      }

      const changed = await tx.refreshToken.updateMany({
        where: {
          id: record.id,
          revokedAt: null
        },
        data: {
          revokedAt: new Date()
        }
      });

      if (changed.count !== 1) {
        throw new ApiError(
          401,
          "Refresh session has already been used"
        );
      }

      await tx.refreshToken.create({
        data: {
          tokenHash: nextHash,
          userId: record.userId,
          expiresAt: new Date(
            Date.now() + env.REFRESH_TOKEN_DAYS * 86400000
          )
        }
      });

      return record.user;
    });

    return {
      user: safeUser(user),
      accessToken: signAccessToken(user),
      refreshToken: nextToken
    };
  },

  async logout(token) {
    if (!token) return;

    await prisma.refreshToken.updateMany({
      where: {
        tokenHash: hashToken(token),
        revokedAt: null
      },
      data: {
        revokedAt: new Date()
      }
    });
  },

  async logoutAll(userId) {
    await prisma.refreshToken.updateMany({
      where: {
        userId,
        revokedAt: null
      },
      data: {
        revokedAt: new Date()
      }
    });
  },

  async forgotPassword({ email }) {
    const user = await userRepository.findByEmail(email);

    if (user) {
      await otpService.createAndSend({
        purpose: "reset",
        email,
        pendingData: {
          userId: user.id,
          email
        },
        ttlSeconds: 600
      });
    }

    return {
      message:
        "If an account exists for this email, a reset code has been sent."
    };
  },

  async resetPassword({ email, otp, newPassword }) {
    const result = await otpService.consume({
      purpose: "reset",
      email,
      otp
    });

    if (result.status !== "ok") {
      handleOtpFailure(result.status);
    }

    const passwordHash = await hashPassword(newPassword);
    const userId = result.data.userId;

    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { passwordHash }
      }),

      prisma.refreshToken.updateMany({
        where: {
          userId,
          revokedAt: null
        },
        data: {
          revokedAt: new Date()
        }
      })
    ]);
  },

  async changePassword(
    userId,
    { currentPassword, newPassword }
  ) {
    const user = await userRepository.findById(userId);

    if (
      !user ||
      !(await comparePassword(
        currentPassword,
        user.passwordHash
      ))
    ) {
      throw new ApiError(
        400,
        "Current password is incorrect"
      );
    }

    const passwordHash = await hashPassword(newPassword);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { passwordHash }
      }),

      prisma.refreshToken.updateMany({
        where: {
          userId,
          revokedAt: null
        },
        data: {
          revokedAt: new Date()
        }
      })
    ]);
  },

  async getProfile(userId) {
    const user = await userRepository.findById(userId);

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    return safeUser(user);
  },

  async updateProfile(userId, { username }) {
    const existing = await userRepository.findByUsername(
      username
    );

    if (existing && existing.id !== userId) {
      throw new ApiError(409, "Username is already taken");
    }

    try {
      const user = await userRepository.update(userId, {
        username
      });

      return safeUser(user);
    } catch (error) {
      if (error.code === "P2002") {
        throw new ApiError(409, "Username is already taken");
      }

      throw error;
    }
  }
};