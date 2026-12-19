import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const signAccessToken = user => {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role
    },
    env.JWT_ACCESS_SECRET,
    {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      issuer: "studylens-api"
    }
  );
};

export const verifyAccessToken = token => {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, {
    issuer: "studylens-api"
  });
};