import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import StudyLensGlassAuth from "../components/auth/StudyLensGlassAuth";
import OtpVerify from "../components/auth/OtpVerify";
import { api } from "../lib/api";

export default function Login() {
  const navigate = useNavigate();
  // Back to the page that asked for login, otherwise home (navbar shows Logout).
  const from = useLocation().state?.from || "/";
  const [pending, setPending] = useState(null); // { type: "signup" | "reset", email }

  const submit = async ({ mode, email, password, username }) => {
    if (mode === "signin") {
      await api("/auth/login", { method: "POST", body: { email, password } });
      navigate(from, { replace: true });
    } else if (mode === "signup") {
      await api("/auth/register", { method: "POST", body: { username, email, password } });
      setPending({ type: "signup", email });
    } else {
      await api("/auth/forgot-password", { method: "POST", body: { email } });
      setPending({ type: "reset", email });
    }
  };

  if (!pending) return <StudyLensGlassAuth initialMode="signin" onSubmit={submit} />;

  const { type, email } = pending;

  const verify = async (otp, newPassword) => {
    if (type === "signup") {
      await api("/auth/verify-email", { method: "POST", body: { email, otp } });
      navigate(from, { replace: true });
    } else {
      await api("/auth/reset-password", { method: "POST", body: { email, otp, newPassword } });
    }
  };

  const resend = () =>
    api(type === "signup" ? "/auth/resend-otp" : "/auth/forgot-password", {
      method: "POST",
      body: { email },
    });

  return (
    <OtpVerify
      type={type}
      email={email}
      onVerify={verify}
      onResend={resend}
      onBack={() => setPending(null)}
    />
  );
}