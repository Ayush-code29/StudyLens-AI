import { redis } from "../config/redis.js";
import { env } from "../config/env.js";

import {
  emailKey,
  generateOtp,
  hashOtp
} from "../utils/crypto.js";

import {
  enqueueEmail,
  otpEmail
} from "./email.service.js";

const consumeScript = `
local stored = redis.call('GET', KEYS[1])

if not stored then
  return {0, ''}
end

if stored ~= ARGV[1] then
  local n = redis.call('INCR', KEYS[3])

  if n == 1 then
    redis.call('EXPIRE', KEYS[3], 600)
  end

  if n >= 5 then
    redis.call('DEL', KEYS[1])
  end

  return {1, tostring(n)}
end

local pending = redis.call('GET', KEYS[2])

if not pending then
  return {2, ''}
end

redis.call('DEL', KEYS[1], KEYS[2], KEYS[3])

return {3, pending}
`;

const getKeys = (purpose, email) => {
  const id = emailKey(email);

  return {
    otp: `sl:otp:${purpose}:${id}`,
    pending: `sl:pending:${purpose}:${id}`,
    attempts: `sl:otp-attempts:${purpose}:${id}`
  };
};

export const otpService = {
  async createAndSend({
    purpose,
    email,
    pendingData,
    ttlSeconds
  }) {
    const otp = generateOtp();
    const keys = getKeys(purpose, email);

    const pendingTtl =
      ttlSeconds ?? env.PENDING_REGISTRATION_TTL_SECONDS;

    await redis
      .multi()
      .set(
        keys.pending,
        JSON.stringify(pendingData),
        "EX",
        pendingTtl
      )
      .set(
        keys.otp,
        hashOtp(otp, purpose, email),
        "EX",
        env.OTP_TTL_SECONDS
      )
      .del(keys.attempts)
      .exec();

    try {
      await enqueueEmail({
        to: email,
        ...otpEmail({ otp, purpose })
      });
    } catch (error) {
      await redis.del(
        keys.otp,
        keys.pending,
        keys.attempts
      );

      throw error;
    }
  },

  async consume({ purpose, email, otp }) {
    const keys = getKeys(purpose, email);

    const result = await redis.eval(
      consumeScript,
      3,
      keys.otp,
      keys.pending,
      keys.attempts,
      hashOtp(otp, purpose, email)
    );

    const code = Number(result[0]);

    if (code === 0) return { status: "expired" };
    if (code === 1) return { status: "invalid" };

    if (code === 2) {
      return { status: "pending-expired" };
    }

    return {
      status: "ok",
      data: JSON.parse(result[1])
    };
  },

  async getPending(purpose, email) {
    const value = await redis.get(
      getKeys(purpose, email).pending
    );

    return value ? JSON.parse(value) : null;
  }
};