import { useEffect, useRef, useState } from "react";
import { GraduationCap } from "lucide-react";
import { glassStyles } from "./StudyLensGlassAuth";

const CODE_LENGTH = 6;
const CODE_TTL = 300; // seconds, matches OTP_TTL_SECONDS on the server
const RESEND_WAIT = 30;

const RULES = [
  ["8+ characters", (v) => v.length >= 8],
  ["Lowercase", (v) => /[a-z]/.test(v)],
  ["Uppercase", (v) => /[A-Z]/.test(v)],
  ["Number", (v) => /\d/.test(v)],
  ["Symbol", (v) => /[^A-Za-z0-9]/.test(v)],
];

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function OtpVerify({ type, email, onVerify, onResend, onBack }) {
  const [digits, setDigits] = useState(Array(CODE_LENGTH).fill(""));
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null); // { error, text }
  const [elapsed, setElapsed] = useState(0);
  const [sentAt, setSentAt] = useState(() => Date.now());
  const [done, setDone] = useState(false);
  const inputs = useRef([]);

  const reset = type === "reset";
  const code = digits.join("");
  const remaining = Math.max(0, CODE_TTL - elapsed);
  const resendIn = Math.max(0, RESEND_WAIT - elapsed);
  const passwordOk = !reset || RULES.every(([, test]) => test(password));
  const ready = code.length === CODE_LENGTH && passwordOk && !busy;

  useEffect(() => {
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - sentAt) / 1000)), 500);
    return () => clearInterval(timer);
  }, [sentAt]);

  useEffect(() => inputs.current[0]?.focus(), []);

  const focus = (i) => inputs.current[Math.max(0, Math.min(CODE_LENGTH - 1, i))]?.focus();

  // Handles typing, pasting and SMS / mail autofill.
  const fill = (index, raw) => {
    const chars = raw.replace(/\D/g, "").split("");
    const next = [...digits];
    if (!chars.length) next[index] = "";
    const start = chars.length >= CODE_LENGTH ? 0 : index;
    chars.slice(0, CODE_LENGTH - start).forEach((c, i) => (next[start + i] = c));
    setDigits(next);
    setStatus(null);
    if (chars.length) focus(start + chars.length);
  };

  const onKeyDown = (index, event) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      event.preventDefault();
      fill(index - 1, "");
      focus(index - 1);
    }
    if (event.key === "ArrowLeft") focus(index - 1);
    if (event.key === "ArrowRight") focus(index + 1);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!ready) return;
    setBusy(true);
    setStatus(null);
    try {
      await onVerify(code, password);
      if (reset) setDone(true);
    } catch (error) {
      setStatus({ error: true, text: error.message });
      setDigits(Array(CODE_LENGTH).fill(""));
      focus(0);
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setBusy(true);
    try {
      await onResend();
      setSentAt(Date.now());
      setElapsed(0);
      setDigits(Array(CODE_LENGTH).fill(""));
      setStatus({ error: false, text: "A new code is on its way." });
      focus(0);
    } catch (error) {
      setStatus({ error: true, text: error.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="sl-page">
      <style>{glassStyles + otpStyles}</style>
      <div className="sl-bg" aria-hidden="true">
        <span className="sl-orb sl-orb--a" />
        <span className="sl-orb sl-orb--b" />
        <span className="sl-orb sl-orb--c" />
        <span className="sl-grid" />
      </div>

      <div className="vg-stage">
        <section className="vg-card otp-card" aria-labelledby="otp-title">
          <div className="vg-content">
            <header className="vg-head">
              <div className="vg-emblem">
                <GraduationCap aria-hidden="true" strokeWidth={1.6} />
                <span>StudyLens</span>
              </div>
              <h1 className="vg-title" id="otp-title">
                {done ? <>All <em>set</em></> : <>Check your <em>email</em></>}
              </h1>
              <p className="vg-subtitle">
                {done ? (
                  "Your password was updated. Sign in with the new one."
                ) : (
                  <>Enter the 6-digit code sent to <strong>{email}</strong></>
                )}
              </p>
            </header>

            {done ? (
              <div className="vg-form">
                <button type="button" className="vg-submit" onClick={onBack}>Back to sign in</button>
              </div>
            ) : (
              <form className="vg-form" onSubmit={submit}>
                <div className="otp-row" role="group" aria-label="Verification code">
                  {digits.map((digit, i) => (
                    <input
                      key={i}
                      ref={(el) => (inputs.current[i] = el)}
                      className="otp-box"
                      value={digit}
                      inputMode="numeric"
                      autoComplete={i === 0 ? "one-time-code" : "off"}
                      aria-label={`Digit ${i + 1}`}
                      data-filled={Boolean(digit)}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const value = e.target.value;
                        // Typing over a filled box keeps only the new digit.
                        fill(i, value.length === 2 && digit ? value.replace(digit, "") : value);
                      }}
                      onKeyDown={(e) => onKeyDown(i, e)}
                    />
                  ))}
                </div>

                <p className="otp-timer">
                  {remaining ? <>Code expires in <b>{clock(remaining)}</b></> : "Code expired. Request a new one."}
                </p>

                {reset && (
                  <div className="vg-field">
                    <label className="vg-label" htmlFor="new-password">New password</label>
                    <div className="vg-input-wrap">
                      <input
                        id="new-password"
                        type={show ? "text" : "password"}
                        autoComplete="new-password"
                        maxLength={72}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create a strong password"
                      />
                      <button type="button" className="vg-eye otp-show" onClick={() => setShow((v) => !v)}>
                        {show ? "Hide" : "Show"}
                      </button>
                    </div>
                    <ul className="otp-rules">
                      {RULES.map(([label, test]) => (
                        <li key={label} data-ok={test(password)}>{label}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <button type="submit" className="vg-submit" disabled={!ready}>
                  {busy ? "Please wait…" : reset ? "Reset password" : "Verify email"}
                </button>
              </form>
            )}

            {status && (
              <p className="vg-status" data-error={status.error} role={status.error ? "alert" : "status"}>
                {status.text}
              </p>
            )}

            {!done && (
              <p className="vg-switch">
                Didn't get it?
                <button type="button" className="vg-text-button" disabled={busy || resendIn > 0} onClick={resend}>
                  {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
                </button>
                <br />
                <button type="button" className="vg-text-button" onClick={onBack}>← Back</button>
              </p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

const otpStyles = `
.otp-card {
  border: 1px solid rgba(216,233,249,.18); border-radius: 26px;
  background: linear-gradient(150deg, rgba(35,60,98,.3), rgba(9,24,48,.66) 45%, rgba(36,57,80,.32));
  backdrop-filter: blur(14px) saturate(120%); -webkit-backdrop-filter: blur(14px) saturate(120%);
  box-shadow: 0 30px 80px rgba(0,0,0,.45), inset 0 1px rgba(226,243,255,.18);
}
.vg-subtitle strong { color: var(--vg-pearl); font-weight: 600; overflow-wrap: anywhere; }
.otp-row { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px; }
.vg-card .otp-box {
  width: 100%; min-width: 0; height: 56px; text-align: center; font-size: 22px; font-weight: 600;
  color: var(--vg-pearl); background: rgba(7,19,38,.45); caret-color: var(--vg-silver-blue);
  border: 1px solid var(--vg-line); border-radius: 12px; outline: none;
  transition: border-color 160ms, box-shadow 160ms, transform 160ms;
}
.vg-card .otp-box[data-filled=true] { border-color: rgba(189,208,242,.55); }
.vg-card .otp-box:focus { border-color: var(--vg-focus); box-shadow: 0 0 0 3px rgba(175,206,247,.15); transform: translateY(-2px); }
.otp-timer { margin: -4px 0 0; text-align: center; font-size: 12px; color: var(--vg-muted); }
.otp-show { width: 52px; font-size: 11px; }
.otp-rules { display: flex; flex-wrap: wrap; gap: 4px 12px; margin: 4px 0 0; padding: 0; list-style: none; font-size: 11px; color: var(--vg-muted); }
.otp-rules li::before { content: "○ "; }
.otp-rules li[data-ok=true] { color: #a8e6bd; }
.otp-rules li[data-ok=true]::before { content: "✓ "; }
.otp-card .vg-submit:disabled { opacity: .5; cursor: not-allowed; }
.otp-card .vg-text-button:disabled { opacity: .55; cursor: default; text-decoration: none; }
`;