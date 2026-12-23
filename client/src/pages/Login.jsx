import { useState } from "react";
import { useNavigate } from "react-router-dom";
import StudyLensGlassAuth from "../components/auth/StudyLensGlassAuth";
import { api } from "../lib/api";

const field = "w-full rounded-lg border border-white/15 bg-transparent px-4 py-3 text-white outline-none";

export default function Login() {
  const navigate = useNavigate();
  const [pending, setPending] = useState(null); // { type: "signup" | "reset", email }
  const [error, setError] = useState("");

  const submit = async ({ mode, email, password, username }) => {
    if (mode === "signin") {
      await api("/auth/login", { method: "POST", body: { email, password } });
      navigate("/ai");
    } else if (mode === "signup") {
      await api("/auth/register", { method: "POST", body: { username, email, password } });
      setPending({ type: "signup", email });
    } else {
      await api("/auth/forgot-password", { method: "POST", body: { email } });
      setPending({ type: "reset", email });
    }
  };

  const verify = async (event) => {
    event.preventDefault();
    setError("");
    const { otp, newPassword } = Object.fromEntries(new FormData(event.currentTarget));
    const { email, type } = pending;
    try {
      if (type === "signup") {
        await api("/auth/verify-email", { method: "POST", body: { email, otp } });
        navigate("/ai");
      } else {
        await api("/auth/reset-password", { method: "POST", body: { email, otp, newPassword } });
        setPending(null);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  if (!pending) return <StudyLensGlassAuth initialMode="signin" onSubmit={submit} />;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0B0B0B] px-4 text-white">
      <form onSubmit={verify} className="w-full max-w-sm space-y-4">
        <p>Enter the 6-digit code sent to {pending.email}.</p>
        <input name="otp" required pattern="\d{6}" inputMode="numeric" placeholder="Code" className={field} />
        {pending.type === "reset" && (
          <input name="newPassword" type="password" required minLength={8} placeholder="New password" className={field} />
        )}
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        <button className="w-full rounded-lg bg-white py-3 text-black">Continue</button>
        <button type="button" onClick={() => setPending(null)} className="w-full text-sm text-white/50">Back</button>
      </form>
    </main>
  );
}