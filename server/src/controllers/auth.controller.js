import { authService } from "../services/auth.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { successResponse } from "../utils/api-response.js";
import { env } from "../config/env.js";

const COOKIE = "studylens_refresh";

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.isProduction,
  sameSite: "lax",
  path: "/api/v1/auth",
  maxAge: env.REFRESH_TOKEN_DAYS * 86400000
});

const setCookie = (res, token) => {
  res.cookie(COOKIE, token, cookieOptions());
};

const clearCookie = res => {
  res.clearCookie(COOKIE, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: "lax",
    path: "/api/v1/auth"
  });
};

function sendSession(res, session, message) {
  setCookie(res, session.refreshToken);

  return successResponse(res, 200, message, {
    user: session.user,
    accessToken: session.accessToken
  });
}

export const register = asyncHandler(async (req, res) => {
  const data = await authService.register(req.validatedBody);

  return successResponse(
    res,
    202,
    "OTP sent. Verify your email to complete registration.",
    data
  );
});

export const verifySignupOtp = asyncHandler(async (req, res) => {
  const session = await authService.verifySignupOtp(
    req.validatedBody
  );

  return sendSession(
    res,
    session,
    "Email verified and account created"
  );
});

export const resendSignupOtp = asyncHandler(async (req, res) => {
  const data = await authService.resendSignupOtp(
    req.validatedBody
  );

  return successResponse(
    res,
    200,
    "A new OTP has been sent",
    data
  );
});

export const login = asyncHandler(async (req, res) => {
  const session = await authService.login(req.validatedBody);

  return sendSession(
    res,
    session,
    "Logged in successfully"
  );
});

export const refresh = asyncHandler(async (req, res) => {
  const session = await authService.refresh(
    req.cookies[COOKIE]
  );

  return sendSession(
    res,
    session,
    "Session refreshed"
  );
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.cookies[COOKIE]);

  clearCookie(res);

  return successResponse(
    res,
    200,
    "Logged out successfully"
  );
});

export const logoutAll = asyncHandler(async (req, res) => {
  await authService.logoutAll(req.auth.userId);

  clearCookie(res);

  return successResponse(
    res,
    200,
    "Logged out from all devices"
  );
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const data = await authService.forgotPassword(
    req.validatedBody
  );

  return successResponse(res, 200, data.message);
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.validatedBody);

  return successResponse(
    res,
    200,
    "Password reset. Please log in again."
  );
});

export const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(
    req.auth.userId,
    req.validatedBody
  );

  clearCookie(res);

  return successResponse(
    res,
    200,
    "Password changed. Please log in again."
  );
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getProfile(req.auth.userId);

  return successResponse(
    res,
    200,
    "Profile fetched",
    user
  );
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(
    req.auth.userId,
    req.validatedBody
  );

  return successResponse(
    res,
    200,
    "Profile updated",
    user
  );
});