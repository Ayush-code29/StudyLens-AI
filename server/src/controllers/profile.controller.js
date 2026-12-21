import { profileService } from "../services/profile.service.js";

export const getProfile = async (req, res) => {
  const profile = await profileService.getProfile(req.auth.userId);

  res.status(200).json({
    success: true,
    data: profile,
  });
};

export const updateProfile = async (req, res) => {
  const profile = await profileService.updateProfile(
    req.auth.userId,
    req.validatedBody
  );

  res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    data: profile,
  });
};