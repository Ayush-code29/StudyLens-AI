import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

const copy = {
  signin: {
    title: ["Welcome", "back"],
    subtitle: "Sign in to your StudyLens account.",
    action: "Sign in",
    footer: "New to StudyLens?",
    switchLabel: "Create an account",
  },
  signup: {
    title: ["Create", "account"],
    subtitle: "Start your learning journey with StudyLens.",
    action: "Create account",
    footer: "Already have an account?",
    switchLabel: "Sign in",
  },
  reset: {
    title: ["Reset", "password"],
    subtitle: "Enter your email to request a password reset link.",
    action: "Send reset link",
    footer: "Remember your password?",
    switchLabel: "Sign in",
  },
};

function Field({ label, icon, type = "text", ...input }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const secret = type === "password";

  return (
    <div className="vg-field">
      <label className="vg-label" htmlFor={id}>{label}</label>
      <span className="vg-input-wrap">
        <AuthIcon name={icon} />
        <input id={id} {...input} required type={secret && visible ? "text" : type} />
        {secret && (
          <button
            type="button"
            className="vg-eye"
            aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
            aria-controls={id}
            disabled={input.disabled}
            onClick={() => setVisible(!visible)}
          >
            <AuthIcon name={visible ? "eyeOff" : "eye"} />
          </button>
        )}
      </span>
    </div>
  );
}

const swapAt = 490;
const finishAt = 1020;

export function StudyLensGlassAuth({
  initialMode = "signin",
  className = "",
  tiltStrength = 0.7,
  glareStrength = 0.75,
  onSubmit,
}) {
  const [mode, setMode] = useState(initialMode);
  const [phase, setPhase] = useState("idle");
  const [height, setHeight] = useState();
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [secretVersion, clearSecrets] = useState(0);
  const [remember, setRemember] = useState(true);
  const drafts = useRef({ username: "", email: "" });
  const timers = useRef([]);
  const locked = useRef(false);
  const mounted = useRef(true);
  const restoreFocus = useRef(false);
  const content = useRef(null);
  const heading = useRef(null);
  const form = useRef(null);
  const titleId = useId();
  const text = copy[mode];
  const switching = phase !== "idle";

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      timers.current.forEach(window.clearTimeout);
    };
  }, []);

  useLayoutEffect(() => {
    const node = content.current;
    if (!node) return;
    const measure = () => setHeight(node.offsetHeight);
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [mode, notice]);

  useLayoutEffect(() => {
    content.current?.toggleAttribute("inert", switching);
  }, [switching]);

  useLayoutEffect(() => {
    if (switching || !restoreFocus.current) return;
    restoreFocus.current = false;
    if (document.activeElement === document.body || content.current?.contains(document.activeElement)) {
      heading.current?.focus({ preventScroll: true });
    }
  }, [mode, switching]);

  function switchMode(next) {
    if (locked.current || switching || next === mode) return;

    if (form.current) {
      const values = new FormData(form.current);
      drafts.current.email = String(values.get("email") ?? "");
      if (values.has("username")) drafts.current.username = String(values.get("username"));
    }

    restoreFocus.current = true;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setNotice(null);
      setMode(next);
      return;
    }

    locked.current = true;
    setPhase("exit");
    timers.current = [
      window.setTimeout(() => {
        setNotice(null);
        setMode(next);
        setPhase("enter");
      }, swapAt),
      window.setTimeout(() => {
        locked.current = false;
        timers.current = [];
        setPhase("idle");
      }, finishAt),
    ];
  }

  async function runAction(task, fallback) {
    if (locked.current || switching) return;
    locked.current = true;
    setBusy(true);
    setNotice(null);

    try {
      const message = await task();
      if (mounted.current) {
        clearSecrets((version) => version + 1);
        setNotice({ text: message || fallback, isError: false });
      }
    } catch (error) {
      if (mounted.current) {
        const message = error instanceof Error && error.message
          ? error.message
          : "Something went wrong. Please try again.";
        setNotice({ text: message, isError: true });
      }
    } finally {
      locked.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    if (locked.current || switching) return;

    const values = new FormData(event.currentTarget);
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    let request;

    if (mode === "signup") {
      request = {
        mode,
        username: String(values.get("username") ?? "").trim(),
        email,
        password,
        acceptedTerms: true,
      };
    } else if (mode === "signin") {
      request = { mode, email, password, remember };
    } else {
      request = { mode, email };
    }

    const fallback = onSubmit
      ? {
          signin: "Signed in successfully.",
          signup: "Your StudyLens account has been created.",
          reset: "Check your email for the next step.",
        }[mode]
      : {
          signin: "Sign-in preview complete.",
          signup: "Account creation preview complete.",
          reset: "Password reset preview complete.",
        }[mode];

    void runAction(() => onSubmit?.(request), fallback);
  }

  return (
    <div className="vg-page">
      <style>{glassStyles}</style>

      <TiltStage tiltStrength={tiltStrength} glareStrength={glareStrength}>
        <section
          className={`vg-card ${className}`.trim()}
          aria-labelledby={titleId}
          data-phase={phase}
          data-mode={mode}
          data-switching={switching}
        >
          <GlassOptics />

          <div className="vg-viewport" style={{ height }}>
            <div ref={content} className="vg-content">
              <header className="vg-head">
                <div className="vg-emblem">
                  <StudyLensMark />
                  <span>StudyLens</span>
                </div>

                <h1 ref={heading} className="vg-title" id={titleId} tabIndex={-1}>
                  {text.title[0]} <em>{text.title[1]}</em>
                </h1>

                <p className="vg-subtitle">{text.subtitle}</p>
              </header>

              <form
                ref={form}
                key={mode}
                className="vg-form"
                aria-label={text.action}
                aria-busy={busy}
                onSubmit={submit}
                onInput={(event) => {
                  if (notice) setNotice(null);
                }}
              >
                {mode === "signup" && (
                  <Field
                    label="Username"
                    icon="person"
                    name="username"
                    autoComplete="username"
                    placeholder="Choose a username"
                    pattern=".*\\S.*"
                    title="Enter a username."
                    defaultValue={drafts.current.username}
                    disabled={busy}
                  />
                )}

                <Field
                  label="Email address"
                  icon="mail"
                  name="email"
                  type="email"
                  autoComplete={mode === "signin" ? "username" : "email"}
                  placeholder="you@example.com"
                  defaultValue={drafts.current.email}
                  disabled={busy}
                />

                {mode !== "reset" && (
                  <Field
                    key={secretVersion}
                    label="Password"
                    icon="lock"
                    name="password"
                    type="password"
                    autoComplete={mode === "signin" ? "current-password" : "new-password"}
                    placeholder={mode === "signin" ? "Enter your password" : "Create a password"}
                    minLength={8}
                    disabled={busy}
                  />
                )}

                {mode !== "reset" && (
                  <div className="vg-options">
                    {mode === "signin" ? (
                      <>
                        <label className="vg-check">
                          <input
                            type="checkbox"
                            name="remember"
                            checked={remember}
                            onChange={(event) => setRemember(event.target.checked)}
                            disabled={busy}
                          />
                          <span>Remember me</span>
                        </label>

                        <button
                          type="button"
                          className="vg-text-button"
                          onClick={() => switchMode("reset")}
                          disabled={busy}
                        >
                          Forgot password?
                        </button>
                      </>
                    ) : (
                      <label className="vg-check">
                        <input type="checkbox" name="terms" required disabled={busy} />
                        <span>I agree to the terms of use</span>
                      </label>
                    )}
                  </div>
                )}

                <button type="submit" className="vg-submit" disabled={busy}>
                  <span>{busy ? "Please wait…" : text.action}</span>
                  <AuthIcon name="arrow" />
                </button>
              </form>

              {notice && (
                <p
                  className="vg-status"
                  role={notice.isError ? "alert" : "status"}
                  data-error={notice.isError}
                >
                  {notice.text}
                </p>
              )}

              <p className="vg-switch">
                {text.footer}{" "}
                <button
                  className="vg-text-button"
                  type="button"
                  disabled={busy}
                  onClick={() => switchMode(mode === "signin" ? "signup" : "signin")}
                >
                  {text.switchLabel}
                </button>
              </p>
            </div>
          </div>
        </section>
      </TiltStage>
    </div>
  );
}

export default StudyLensGlassAuth;

const poseProperties = [
  "--vg-pitch",
  "--vg-yaw",
  "--vg-light-x",
  "--vg-light-y",
  "--vg-light-pitch",
  "--vg-light-yaw",
];

function normalizedStrength(value) {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}

function TiltStage({ children, tiltStrength = 0.7, glareStrength = 0.75 }) {
  const ref = useRef(null);
  const lastPoint = useRef(null);
  const tilt = normalizedStrength(tiltStrength);
  const glare = normalizedStrength(glareStrength);

  useLayoutEffect(() => {
    const stage = ref.current;
    let frame = 0;

    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      lastPoint.current = null;
      for (const name of poseProperties) stage.style.removeProperty(name);
    }

    if (tilt === 0 && glare === 0) {
      reset();
      return;
    }

    const canFollow = window.matchMedia(
      "(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)"
    );

    function draw() {
      frame = 0;
      const point = lastPoint.current;
      if (!point) return;

      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const u = Math.max(0, Math.min(1, (point.x - rect.left) / rect.width));
      const v = Math.max(0, Math.min(1, (point.y - rect.top) / rect.height));
      const pitch = (0.5 - v) * 18;
      const yaw = (u - 0.5) * 26;

      stage.style.setProperty("--vg-pitch", `${(pitch * tilt).toFixed(2)}deg`);
      stage.style.setProperty("--vg-yaw", `${(yaw * tilt).toFixed(2)}deg`);
      stage.style.setProperty("--vg-light-pitch", `${(pitch * glare).toFixed(2)}deg`);
      stage.style.setProperty("--vg-light-yaw", `${(yaw * glare).toFixed(2)}deg`);
      stage.style.setProperty("--vg-light-x", `${(27 + (u * 100 - 27) * glare).toFixed(1)}%`);
      stage.style.setProperty("--vg-light-y", `${(33 + (v * 100 - 33) * glare).toFixed(1)}%`);
    }

    function move(event) {
      if (event.pointerType === "touch" || !canFollow.matches) {
        reset();
        return;
      }

      lastPoint.current = { x: event.clientX, y: event.clientY };
      if (!frame) frame = requestAnimationFrame(draw);
    }

    if (canFollow.matches) draw();
    else reset();

    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerleave", reset);
    stage.addEventListener("pointercancel", reset);
    window.addEventListener("blur", reset);
    canFollow.addEventListener("change", reset);

    return () => {
      cancelAnimationFrame(frame);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerleave", reset);
      stage.removeEventListener("pointercancel", reset);
      window.removeEventListener("blur", reset);
      canFollow.removeEventListener("change", reset);
    };
  }, [tilt, glare]);

  return (
    <div
      className="vg-stage"
      ref={ref}
      style={{ "--vg-glare-strength": glare }}
    >
      {children}
    </div>
  );
}

function lensPath(w, h, cut, inset = 1) {
  const x = w - inset;
  const y = h - inset;
  const radius = Math.max(4, 25 - inset);
  const bevel = 7;
  const notch = cut + inset * (Math.SQRT2 - 1);

  return [
    `M ${notch + bevel} ${inset}`,
    `H ${x - radius}`,
    `Q ${x} ${inset} ${x} ${inset + radius}`,
    `V ${h - notch - bevel}`,
    `Q ${x} ${h - notch} ${x - bevel} ${h - notch + bevel}`,
    `L ${w - notch + bevel} ${y - bevel}`,
    `Q ${w - notch} ${y} ${w - notch - bevel} ${y}`,
    `H ${inset + radius}`,
    `Q ${inset} ${y} ${inset} ${y - radius}`,
    `V ${notch + bevel}`,
    `Q ${inset} ${notch} ${inset + bevel} ${notch - bevel}`,
    `L ${notch - bevel} ${inset + bevel}`,
    `Q ${notch} ${inset} ${notch + bevel} ${inset} Z`,
  ].join(" ");
}

const fragment = "M 17 2 H 47 Q 56 2 49 9 L 10 48 Q 2 56 2 46 V 18 Q 2 2 17 2 Z";

function GlassOptics() {
  const ref = useRef(null);
  const id = `studylens-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [[width, height], setSize] = useState([450, 540]);

  useLayoutEffect(() => {
    const element = ref.current;
    const measure = () => {
      const w = element.clientWidth;
      const h = element.clientHeight;
      setSize((previous) =>
        previous[0] === w && previous[1] === h ? previous : [w, h]
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const cut = Math.min(69, width * 0.155);
  const perimeter = lensPath(width, height, cut);
  const bevel = Math.min(14, width * 0.029);
  const innerEdge = lensPath(width, height, cut, bevel);
  const lensEdge = `${perimeter} ${innerEdge}`;

  return (
    <div
      className="vg-optics"
      ref={ref}
      aria-hidden="true"
      style={{ "--vg-shard-size": `${cut - 6}px` }}
    >
      <svg className="vg-defs" width="0" height="0" focusable="false">
        <defs>
          <clipPath id={`${id}-shape`}><path d={perimeter} /></clipPath>
          <clipPath id={`${id}-core`}><path d={innerEdge} /></clipPath>
          <clipPath id={`${id}-edge`}><path d={lensEdge} clipRule="evenodd" /></clipPath>

          <filter id={`${id}-bend`} x="-12%" y="-12%" width="124%" height="124%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency=".011 .016" numOctaves="2" seed="7" result="surface" />
            <feDisplacementMap in="SourceGraphic" in2="surface" scale="46" xChannelSelector="R" yChannelSelector="G" />
          </filter>

          <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#e2f3ff" stopOpacity=".95" />
            <stop offset=".15" stopColor="#c1d6ee" stopOpacity=".64" />
            <stop offset=".37" stopColor="#8598b0" stopOpacity=".24" />
            <stop offset=".52" stopColor="#d4ebff" stopOpacity=".74" />
            <stop offset=".68" stopColor="#556984" stopOpacity=".14" />
            <stop offset=".87" stopColor="#abc7eb" stopOpacity=".65" />
            <stop offset="1" stopColor="#ddf0ff" stopOpacity=".95" />
          </linearGradient>

          <linearGradient id={`${id}-gem`} x1=".08" y1="0" x2=".86" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#e1f2ff" stopOpacity=".42" />
            <stop offset=".17" stopColor="#b6d4f9" stopOpacity=".29" />
            <stop offset=".41" stopColor="#334e79" stopOpacity=".45" />
            <stop offset=".70" stopColor="#779bd1" stopOpacity=".22" />
            <stop offset=".84" stopColor="#d1e1f6" stopOpacity=".80" />
            <stop offset="1" stopColor="#d9eeff" stopOpacity=".36" />
          </linearGradient>
        </defs>
      </svg>

      <svg className="vg-back-rim" width="100%" height="100%" focusable="false">
        <path d={perimeter} fill="none" stroke="#091831" strokeWidth="3.2" />
        <path d={perimeter} fill="none" stroke={`url(#${id}-rim)`} strokeWidth="1" opacity=".65" />
      </svg>

      <div className="vg-shell" style={{ clipPath: `url(#${id}-core)` }} />
      <div
        className="vg-bent-light"
        style={{
          clipPath: `url(#${id}-edge)`,
          backdropFilter: `url(#${id}-bend)`,
        }}
      />

      <svg className="vg-glaze" width="100%" height="100%" focusable="false">
        <path d={perimeter} fill={`url(#${id}-gem)`} opacity=".21" />
        <path d={lensEdge} fillRule="evenodd" fill={`url(#${id}-gem)`} opacity=".48" />
        <path
          className="vg-bevel-glint"
          d={lensPath(width, height, cut, bevel * 0.34)}
          fill="none"
          stroke={`url(#${id}-rim)`}
          strokeWidth={bevel * 0.28}
          opacity=".48"
        />
      </svg>

      <div className="vg-face" style={{ clipPath: `url(#${id}-shape)` }}>
        <div className="vg-reflections" />
      </div>

      <div className="vg-refraction" style={{ clipPath: `url(#${id}-edge)` }} />

      <svg className="vg-rim" width="100%" height="100%" focusable="false">
        <path d={perimeter} fill="none" stroke={`url(#${id}-rim)`} strokeWidth="1.45" />
        <path d={innerEdge} fill="none" stroke={`url(#${id}-rim)`} strokeOpacity=".34" strokeWidth=".8" />
      </svg>

      {["tl", "br"].map((corner) => (
        <div key={corner} className={`vg-shard vg-shard--${corner}`}>
          <svg viewBox="0 0 56 56" focusable="false">
            <path d={fragment} fill={`url(#${id}-gem)`} stroke={`url(#${id}-rim)`} strokeWidth="1.25" />
            <path d="M 6 35 V 18 Q 6 6 18 6 H 34" fill="none" stroke="#e5f5ff" strokeOpacity=".37" strokeWidth=".75" />
          </svg>
        </div>
      ))}

      <div className="vg-ripple-mask" style={{ clipPath: `url(#${id}-shape)` }}>
        <div className="vg-ripple" />
      </div>
    </div>
  );
}

const strokeIcons = {
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m4.5 7 6.4 5a1.8 1.8 0 0 0 2.2 0l6.4-5" />
    </>
  ),
  lock: (
    <>
      <rect x="4.5" y="10" width="15" height="11" rx="3" />
      <path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M4.5 20v-1.3c0-3 3.4-5.4 7.5-5.4s7.5 2.4 7.5 5.4V20" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.4-6.4 10-6.4S22 12 22 12s-3.4 6.4-10 6.4S2 12 2 12Z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  eyeOff: (
    <>
      <path d="m3 3 18 18M9.6 5.9A12 12 0 0 1 12 5.6c6.6 0 10 6.4 10 6.4a16 16 0 0 1-3.1 3.8M6.1 7A17.4 17.4 0 0 0 2 12s3.4 6.4 10 6.4a11.6 11.6 0 0 0 5.1-1.3" />
    </>
  ),
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
};

function AuthIcon({ name }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {strokeIcons[name]}
    </svg>
  );
}

function StudyLensMark() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="32"
      height="30"
      viewBox="0 0 40 36"
      fill="currentColor"
    >
      <path d="m3 5 9.5 1.5L21 29l-4.9-4.4Z" opacity=".78" />
      <path d="m12.5 6.5 5.4 3.7L21 29Z" opacity=".38" />
      <path d="M32.5 5.3 38 3 21 29l2.8-12.1Z" />
      <path d="m32.5 5.3-8.7 11.6L21 29l2.1-17.3Z" opacity=".58" />
    </svg>
  );
}

const glassStyles = `
/* Inherit the closest host theme. Without an explicit theme, follow the device. */
:where(.light, [data-theme="light"]) { --vg-color-scheme: light; }
:where(.dark, [data-theme="dark"]) { --vg-color-scheme: dark; }


.vg-page {
  min-height: 100svh;
  width: 100%;
  display: grid;
  place-items: center;
  padding: 36px 18px;
  overflow: hidden;
  position: relative;
  isolation: isolate;
  background:
    radial-gradient(ellipse 65% 55% at 50% 42%, rgba(242,159,50,.085), transparent 72%),
    #0B0B0B;
}
.vg-page::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  opacity: .12;
  background-image: linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px);
  background-size: 72px 72px;
  mask-image: radial-gradient(ellipse at center, black, transparent 78%);
}
.vg-stage {
  width: min(100%, 456px);
  min-width: 0;
  color-scheme: var(--vg-color-scheme, light dark);
  perspective: 920px;
  perspective-origin: center;
}
.vg-card {
  --vg-pearl: light-dark(#162b47, #f3f6fc);
  --vg-silver-blue: light-dark(#a96318, #F29F32);
  --vg-muted: light-dark(#374c67, #c7d3e4);
  --vg-focus: light-dark(#a96318, #F29F32);
  --vg-link: light-dark(#9a5b19, #F5B65F);
  --vg-link-hover: light-dark(#7b4510, #FFD08A);
  --vg-icon: light-dark(#425c79, #d3b18a);
  --vg-line: light-dark(#354f7261, #d8c2a135);
  position: relative;
  width: 100%;
  transform: rotateX(var(--vg-pitch, 0deg)) rotateY(var(--vg-yaw, 0deg));
  transform-style: preserve-3d;
  transition: transform 240ms cubic-bezier(.2,.72,.25,1);
  color: var(--vg-pearl);
  font: 400 14px/1.45 "Inter", "Segoe UI", sans-serif;
  -webkit-font-smoothing: antialiased;
}

.vg-card, .vg-card *, .vg-card *::before, .vg-card *::after { box-sizing: border-box; }
:where(.vg-card) :where(button, input) { font: inherit; }
.vg-card button, .vg-card label, .vg-card input { -webkit-tap-highlight-color: transparent; }
.vg-card button { cursor: pointer; }
.vg-card button:disabled { cursor: wait; }
.vg-card ::selection { color: #101f37; background: #c8dafa; }

.vg-optics, .vg-back-rim, .vg-bent-light, .vg-shell, .vg-glaze, .vg-face, .vg-refraction, .vg-rim, .vg-ripple-mask { position: absolute; inset: 0; pointer-events: none; }
.vg-optics { transform-style: preserve-3d; }
.vg-back-rim { transform: translateZ(-9px); overflow: visible; }
.vg-back-rim path:first-child { stroke: light-dark(#7e93af, #091831); }
.vg-bevel-glint { filter: blur(1.4px); }
.vg-defs { position: absolute; }
.vg-shell {
  background:
    radial-gradient(ellipse at 51% 48%, light-dark(#edf5ffcc, #091830a8), transparent 79%),
    linear-gradient(125deg, light-dark(#d9e6f5bb, #233c6238), light-dark(#dce8f6c4, #10223c6e) 44%, light-dark(#c8d9edbb, #0b173068) 72%, light-dark(#f3f8ffae, #24395150));
  -webkit-backdrop-filter: blur(3.5px) saturate(119%);
  backdrop-filter: blur(3.5px) saturate(119%);
}
.vg-shell::after {
  content: ""; position: absolute; inset: 0; opacity: .016;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Cfilter id='a'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Cpath fill='white' opacity='.85' filter='url(%23a)' d='M0 0h120v120H0z'/%3E%3C/svg%3E");
}
.vg-face { overflow: hidden; }
.vg-reflections {
  position: absolute; inset: 0;
  opacity: var(--vg-glare-strength, 1);
  /* The edges take a full reflection while the center keeps the type legible. */
  mask-image: radial-gradient(ellipse 55% 65% at 50% 49%, #0006 12%, #000a 61%, #000 99%);
}
.vg-reflections::before, .vg-reflections::after {
  content: "";
  position: absolute;
  inset: -27%;
  transition: transform 240ms cubic-bezier(.2,.72,.25,1);
}
.vg-reflections::before {
  background:
    radial-gradient(ellipse 92% 113% at 3% -10%, transparent 55%, #789bc722 58%, #c4d9f447 61.2%, #edf6ff80 62.3%, #b7d6ff39 62.8%, #24364f28 63.8%, transparent 68%),
    linear-gradient(118deg, transparent 24%, #b5cbea21 30%, #e6f1ff3b 34.3%, #34507810 34.8%, transparent 42%);
  transform: translate(calc((50% - var(--vg-light-x, 27%)) * .41), calc((50% - var(--vg-light-y, 33%)) * .23))
    rotate(calc(var(--vg-light-yaw, 0deg) * -.34));
}
.vg-reflections::after {
  background: radial-gradient(ellipse 94% 77% at 103% 110%, transparent 54%, #0b183b38 58.5%, #89aed53d 60.2%, #e2efff62 60.8%, #a3b8dc21 62.3%, transparent 65.5%);
  transform: translate(calc((var(--vg-light-x, 27%) - 50%) * .28), calc((var(--vg-light-y, 33%) - 50%) * .18))
    rotate(calc(var(--vg-light-pitch, 0deg) * .45));
}
.vg-refraction {
  opacity: var(--vg-glare-strength, 1);
  background:
    radial-gradient(ellipse 47% 34% at var(--vg-light-x, 27%) var(--vg-light-y, 33%), #eef9ff99, #9fbde832 47%, transparent 100%),
    radial-gradient(ellipse 40% 29% at calc(100% - var(--vg-light-x, 27%)) calc(100% - var(--vg-light-y, 33%)), #c9ddfb4a, transparent),
    linear-gradient(125deg, #daeaff12, #12284e29 43%, #d8ecff14 83%, transparent);
}
.vg-shard {
  position: absolute;
  translate: 0 0 8px;
  width: var(--vg-shard-size);
  height: var(--vg-shard-size);
  filter: drop-shadow(0 3px 7px #050f1e70);
}
.vg-shard svg { display: block; width: 100%; height: 100%; }
.vg-shard--tl { left: 0; top: 0; }
.vg-shard--br { right: 0; bottom: 0; }
.vg-shard--br svg { transform: rotate(180deg); }
.vg-ripple-mask { overflow: hidden; }
.vg-ripple {
  position: absolute;
  top: 50%; left: 50%;
  width: 40px; height: 40px;
  margin: -20px;
  border-radius: 50%;
  opacity: 0;
  background: radial-gradient(circle closest-side, transparent 60%, #9fc5f813 72%, #bbd5f444 83%, transparent 91%, #cce6ff43 95%, transparent);
}

/* Composite the controls on one front plane so a pressed button keeps its hit target. */
.vg-viewport {
  position: relative;
  isolation: isolate;
  /* A near-zero offset keeps native control hit testing on a distinct plane
     without enlarging and resampling face-on text. */
  transform: translateZ(.02px);
  transition: height 420ms cubic-bezier(.22, 1, .36, 1);
}
.vg-content { padding: 33px 39px 32px; }
.vg-head { text-align: center; margin: 0 0 24px; }
.vg-emblem {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: light-dark(#2c4868, #F5C17D);
  margin: 0 0 15px;
}
.vg-emblem svg { width: 24px; height: 23px; filter: drop-shadow(0 1px 4px #9bbfef59); }
.vg-emblem span { font-size: 10px; font-weight: 600; letter-spacing: .27em; text-transform: uppercase; }
.vg-title {
  margin: 0;
  font: 400 clamp(44px, 6vw, 56px)/1.02 "Instrument Serif", Georgia, serif;
  letter-spacing: -.036em;
  text-wrap: balance;
}
.vg-title em { font-weight: 400; color: var(--vg-silver-blue); }
.vg-title:focus { outline: none; }
.vg-subtitle { margin: 8px 0 0; color: var(--vg-muted); font-size: 13px; }
.vg-form { display: grid; gap: 14px; }
.vg-field { display: grid; min-width: 0; gap: 6px; }
.vg-label { color: var(--vg-pearl); font-size: 12px; font-weight: 550; }
.vg-pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.vg-input-wrap {
  min-width: 0;
  display: flex;
  align-items: center;
  position: relative;
  color: var(--vg-icon);
  border: 1px solid var(--vg-line);
  border-top-color: light-dark(#6c83a185, #d8e9f839);
  border-radius: 10px;
  background: linear-gradient(168deg, #d7edff0b, #e0f2ff05), light-dark(#f4f8ff99, #07132670);
  box-shadow: inset 0 1px 3px #060d1738, 0 1px #d8edff07;
  transition: border-color 160ms, background-color 160ms, box-shadow 160ms;
}
.vg-input-wrap:focus-within { border-color: var(--vg-focus); background-color: light-dark(#f7fbffb8, #182c477a); box-shadow: 0 0 0 3px light-dark(#436ea52b, #afcef721); }
.vg-input-wrap > svg { flex: none; width: 16px; height: 16px; margin-left: 13px; }
.vg-input-wrap input {
  width: 100%; min-width: 0; height: 42px;
  border: 0; border-radius: inherit; outline: none;
  color: var(--vg-pearl); background: transparent;
  padding: 0 11px 0 10px; caret-color: var(--vg-silver-blue);
  font-size: 13px;
}
.vg-card input::placeholder { color: light-dark(#52637b, #afbdcd); opacity: 1; }
.vg-card input::-ms-reveal { display: none; }
.vg-card input:-webkit-autofill { -webkit-text-fill-color: var(--vg-pearl); box-shadow: 0 0 0 60px light-dark(#edf4fd, #222c3b) inset; }
.vg-eye {
  flex-shrink: 0; align-self: stretch;
  display: grid; place-items: center;
  width: 38px; padding: 0;
  border: none; border-radius: 7px; color: var(--vg-icon); background: transparent;
}
.vg-eye svg { width: 16px; height: 16px; }
.vg-options { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 2px 8px; margin: -5px 0 -4px; font-size: 12px; }
.vg-check { min-height: 30px; display: inline-flex; align-items: center; gap: 8px; color: var(--vg-pearl); cursor: pointer; }
.vg-check input {
  flex-shrink: 0; appearance: none; width: 15px; height: 15px; margin: 0;
  border: 1px solid light-dark(#5e7490, #a4b6caa8); border-radius: 4px;
  background-color: light-dark(#f2f7ffbd, #192331); cursor: pointer;
}
.vg-check input:checked {
  background: #F2AD50 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='m3.8 8 2.6 2.6 5.8-5.8' fill='none' stroke='%2324190f' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center / 14px;
}
.vg-text-button {
  padding: 5px 0; border: none; border-radius: 2px;
  font-size: inherit; font-weight: 550;
  color: var(--vg-link); background: transparent;
  text-underline-offset: 3px;
}
.vg-text-button:hover { color: var(--vg-link-hover); text-decoration: underline; }
.vg-submit {
  position: relative;
  display: flex; align-items: center; justify-content: center; gap: 10px;
  min-height: 45px; padding: 9px 18px; overflow: hidden;
  border: 1px solid light-dark(#9a5b19, #e8ad60); border-radius: 11px;
  color: light-dark(#fffaf2, #241607); font-weight: 650;
  background: linear-gradient(165deg, light-dark(#bd7a2b, #F8C77F) 0, light-dark(#a96720, #F2AD50) 32%, light-dark(#8a5017, #D98B2B) 68%, light-dark(#a96720, #EAA34A) 100%);
  box-shadow: inset 0 1px 1px #dff1ffb0, inset 0 -2px 3px #61758f48, 0 3px 14px #9ab4d529, 0 6px 17px #060d1842;
  transition: transform 120ms ease-out, filter 150ms ease-out, box-shadow 180ms;
}
.vg-submit svg { width: 16px; height: 16px; transition: transform 180ms; }
.vg-submit::before {
  content: ""; position: absolute; pointer-events: none; inset: 0;
  background: linear-gradient(109deg, transparent 22%, #daefff43 45%, transparent 66%);
  transform: translateX(-80%); transition: transform 500ms ease-out;
}
.vg-submit:hover::before { transform: translateX(80%); }
.vg-submit:hover svg { transform: translateX(2px); }
.vg-submit:active, .vg-text-button:active { transform: scale(.98); }
.vg-divider { display: flex; align-items: center; gap: 12px; margin: 18px 0 12px; color: var(--vg-pearl); }
.vg-divider span { font-size: 10px; text-transform: uppercase; letter-spacing: .12em; }
.vg-divider::before, .vg-divider::after { content: ""; flex: 1; height: 1px; background: linear-gradient(90deg, transparent, var(--vg-line)); }
.vg-divider::after { transform: rotate(180deg); }
.vg-social {
  display: flex; align-items: center; justify-content: center; gap: 8px;
  min-height: 40px; padding: 8px 12px;
  border: 1px solid var(--vg-line); border-top-color: light-dark(#7890ae75, #d4e7f94d); border-radius: 9px;
  color: var(--vg-pearl); font-size: 13px; font-weight: 550;
  background: linear-gradient(165deg, light-dark(#f8fbff8c, #c8ddf414), light-dark(#cbdced3d, #c3dbf607));
  box-shadow: inset 0 1px #ffffff08;
  transition: background-color 150ms, border-color 150ms, transform 120ms;
}
.vg-eye:hover { background-color: light-dark(#f8fbff80, #cde1f813); color: var(--vg-link-hover); }
.vg-switch { text-align: center; color: var(--vg-muted); margin: 15px 0 0; font-size: 12px; }
.vg-switch button { margin-left: 3px; }
.vg-card :is(button, input[type=checkbox]):focus-visible { outline: 2px solid var(--vg-focus); outline-offset: 3px; }
.vg-status { padding: 9px 12px; margin: 12px 0 0; border-left: 2px solid var(--vg-silver-blue); color: var(--vg-pearl); font-size: 12px; background: light-dark(#eff6ff66, #9ecbff09); }
.vg-status[data-error=true] { border-color: light-dark(#a34438, #ffa897); }
.vg-card[data-mode=reset] .vg-switch { margin-top: 22px; }

.vg-card[data-switching=true] .vg-shard--tl { animation: vg-dock-tl 1020ms both; }
.vg-card[data-switching=true] .vg-shard--br { animation: vg-dock-br 1020ms both; }
.vg-card[data-switching=true] .vg-shard svg { animation: vg-flare 1020ms both; }
.vg-card[data-switching=true] .vg-ripple { animation: vg-wave 1020ms both; }
.vg-card[data-phase=exit] .vg-content { animation: vg-dissolve 220ms cubic-bezier(.4,0,1,1) both; }
.vg-card[data-phase=enter] :is(.vg-head, .vg-form > *, .vg-switch) {
  animation: vg-reveal 330ms cubic-bezier(.22,1,.36,1) both;
}
.vg-card[data-phase=enter] .vg-form > :nth-child(1) { animation-delay: 35ms; }
.vg-card[data-phase=enter] .vg-form > :nth-child(2) { animation-delay: 65ms; }
.vg-card[data-phase=enter] .vg-form > :nth-child(3) { animation-delay: 95ms; }
.vg-card[data-phase=enter] .vg-form > :nth-child(n+4) { animation-delay: 125ms; }
.vg-card[data-phase=enter] .vg-switch { animation-delay: 155ms; }
@keyframes vg-dock-tl {
  0%, 12% { left: 0; top: 0; transform: translate(0,0); animation-timing-function: cubic-bezier(.49,0,.18,1); }
  45%, 55% { left: 50%; top: 50%; transform: translate(-50%,-50%); animation-timing-function: cubic-bezier(.52,0,.18,1); }
  91%, 100% { left: 0; top: 0; transform: translate(0,0); }
}
@keyframes vg-dock-br {
  0%, 12% { right: 0; bottom: 0; transform: translate(0,0); animation-timing-function: cubic-bezier(.49,0,.18,1); }
  45%, 55% { right: 50%; bottom: 50%; transform: translate(50%,50%); animation-timing-function: cubic-bezier(.52,0,.18,1); }
  91%, 100% { right: 0; bottom: 0; transform: translate(0,0); }
}
@keyframes vg-flare {
  0%, 100% { filter: none; }
  28%, 65% { filter: brightness(1.66) saturate(1.24) drop-shadow(0 0 7px #bfdaff99); }
}
@keyframes vg-wave {
  0%, 47% { transform: scale(.35); opacity: 0; }
  53% { opacity: .8; }
  90%, 100% { transform: scale(18); opacity: 0; }
}
@keyframes vg-dissolve { to { opacity: 0; filter: blur(8px); transform: scale(.99); } }
@keyframes vg-reveal { from { opacity: 0; filter: blur(5px); transform: translateY(7px); } }

@media (max-width: 520px) {
  .vg-content { padding: 30px clamp(20px, 6.1vw, 30px) 27px; }
  .vg-input-wrap input { font-size: 16px; }
  .vg-pair input { padding-left: 6px; padding-right: 0; }
  .vg-pair .vg-eye { width: 32px; }
  .vg-pair .vg-input-wrap > svg { margin-left: 8px; width: 14px; }
}
@media (max-width: 360px) {
  .vg-pair { grid-template-columns: 1fr; gap: 14px; }
  .vg-pair .vg-input-wrap > svg { margin-left: 13px; width: 16px; }
}
@media (hover: none) {
  .vg-card { transform: none; }
}
@media (prefers-reduced-motion: reduce) {
  .vg-card { transform: none; transition: none; }
  .vg-shard { translate: none; }
  .vg-back-rim { transform: none; }
  .vg-card *, .vg-card *::before, .vg-card *::after { animation: none !important; transition: none !important; }
}
@media (forced-colors: active) {
  .vg-card { transform: none; border: 1px solid CanvasText; background: Canvas; color: CanvasText; }
  .vg-optics { display: none; }
  .vg-card .vg-check input { appearance: auto; }
  .vg-card :is(.vg-input-wrap, .vg-submit) { border: 1px solid ButtonText; }
}

`;
