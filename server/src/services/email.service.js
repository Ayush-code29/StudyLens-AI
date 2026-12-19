import { emailQueue } from "../config/email.queue.js";

export const enqueueEmail = ({ to, subject, text, html }) => {
  return emailQueue.add("send-email", {
    to,
    subject,
    text,
    html
  });
};

export function otpEmail({ otp, purpose }) {
  const action =
    purpose === "signup"
      ? "verify your email address"
      : "reset your password";

  return {
    subject:
      purpose === "signup"
        ? "Verify your StudyLens email"
        : "StudyLens password reset code",

    text: `Your StudyLens code to ${action} is ${otp}. It expires in 5 minutes. If you did not request this, ignore this email.`,

    html: `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#171717">
        <h2>StudyLens</h2>
        <p>Use this code to ${action}:</p>
        <div style="font-size:32px;font-weight:700;letter-spacing:8px;padding:18px;background:#f4f4f4;border-radius:10px;text-align:center">
          ${otp}
        </div>
        <p>This code expires in 5 minutes. If you did not request this, ignore this email.</p>
      </div>
    `
  };
}