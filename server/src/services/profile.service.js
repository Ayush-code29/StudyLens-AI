import { prisma } from "../config/db.js";
import { httpError } from "../utils/http-error.js";

export const profileService = {
  async getProfile(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        emailVerifiedAt: true,
        createdAt: true,
        subscription: {
          select: {
            plan: true,
            status: true,
            currentPeriodEnd: true,
          },
        },
      },
    });

    if (!user) {
      throw httpError(404, "User not found.");
    }

    return user;
  },

  async updateProfile(userId, { username }) {
    const normalized = username.trim().toLowerCase();

    const existing = await prisma.user.findFirst({
      where: {
        username: normalized,
        NOT: { id: userId },
      },
      select: { id: true },
    });

    if (existing) {
      throw httpError(409, "Username is already taken.");
    }

    return prisma.user.update({
      where: { id: userId },
      data: { username: normalized },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        emailVerifiedAt: true,
        createdAt: true,
      },
    });
  },
};