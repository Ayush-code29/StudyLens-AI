import React, { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUp, GraduationCap } from "lucide-react";

const ease = [0.22, 1, 0.36, 1];

/* Replace the hrefs with your real routes */
const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "YouTube Lecture AI", href: "/ai?mode=youtube" },
      { label: "PDF Helper", href: "/ai?mode=pdf" },
      { label: "Study AI", href: "/ai?mode=study" },
      { label: "Pricing", href: "#pricing" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "Support", href: "/support" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
      { label: "Refund Policy", href: "/refund" },
    ],
  },
];

/* ---------- Logo ---------- */

/* Pass logoSrc to use your own logo image instead of the default mark */
function Logo({ logoSrc }) {
  return (
    <a
      href="/"
      aria-label="StudyLens home"
      className="group inline-flex items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
    >
      {logoSrc ? (
        <img src={logoSrc} alt="" className="h-10 w-10 rounded-xl object-contain" />
      ) : (
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-black shadow-[0_0_30px_rgba(255,255,255,0.18)] transition-shadow duration-500 group-hover:shadow-[0_0_44px_rgba(255,255,255,0.45)]">
          <GraduationCap size={22} strokeWidth={1.8} />
        </span>
      )}
      <span className="text-xl font-medium tracking-tight transition-[text-shadow] duration-500 group-hover:[text-shadow:0_0_18px_rgba(255,255,255,0.55)]">
        StudyLens
      </span>
    </a>
  );
}

/* ---------- Big text: outline draws in, the hovered letter glows ---------- */

export const TextHoverEffect = ({ text, className = "" }) => {
  const uid = useId().replace(/:/g, "");
  const measureRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const chars = Array.from(text.toUpperCase());
  const [active, setActive] = useState(null);
  const [boxes, setBoxes] = useState([]);

  /* Measure where every letter sits, so each one can be lit on its own */
  useEffect(() => {
    const measure = () => {
      const el = measureRef.current;
      if (!el) return;
      setBoxes(
        chars.map((_, i) => {
          try {
            const b = el.getExtentOfChar(i);
            return { x: b.x, w: b.width };
          } catch {
            return { x: 50 + i * 100, w: 100 };
          }
        })
      );
    };
    measure();
    document.fonts?.ready.then(measure);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const textProps = {
    x: "50%",
    y: "54%",
    textAnchor: "middle",
    dominantBaseline: "middle",
    fontSize: 140,
    fontWeight: 700,
    fill: "transparent",
    style: { fontFamily: "Inter, Helvetica, Arial, sans-serif" },
    children: chars.join(""),
  };
  const box = boxes[active];

  return (
    <svg
      viewBox="0 0 1000 220"
      width="100%"
      overflow="visible"
      role="img"
      aria-label={text}
      onPointerLeave={() => setActive(null)}
      className={`select-none ${className}`}
    >
      <defs>
        <linearGradient id={`${uid}-stroke`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1000" y2="0">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor="#d4d4d8" />
          <stop offset="100%" stopColor="#ffffff" />
        </linearGradient>

        <filter id={`${uid}-glow`} filterUnits="userSpaceOnUse" x="-100" y="-100" width="1200" height="420">
          <feGaussianBlur stdDeviation="5" />
        </filter>

        {/* One clip per letter: a tight one for the sharp text, a wider one for the glow */}
        {boxes.map((b, i) => (
          <React.Fragment key={i}>
            <clipPath id={`${uid}-tight-${i}`}>
              <rect x={b.x} y="-100" width={b.w} height="420" />
            </clipPath>
            <clipPath id={`${uid}-wide-${i}`}>
              <rect x={b.x - 8} y="-100" width={b.w + 16} height="420" />
            </clipPath>
          </React.Fragment>
        ))}
      </defs>

      {/* Faint outline, also used to measure the letters */}
      <text
        ref={measureRef}
        {...textProps}
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="1"
        style={{ ...textProps.style, opacity: active === null ? 0 : 1, transition: "opacity 0.4s" }}
      />

      {/* Outline that draws itself when the footer scrolls into view */}
      <motion.text
        {...textProps}
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1"
        initial={reduceMotion ? false : { strokeDasharray: 3000, strokeDashoffset: 3000 }}
        whileInView={{ strokeDashoffset: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 4, ease: "easeInOut" }}
      />

      {/* Only the hovered letter glows */}
      <AnimatePresence>
        {box && (
          <motion.g
            key={active}
            clipPath={`url(#${uid}-wide-${active})`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            pointerEvents="none"
          >
            <text {...textProps} stroke="white" strokeWidth="3" strokeOpacity="0.4" filter={`url(#${uid}-glow)`} />
          </motion.g>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {box && (
          <motion.g
            key={`sharp-${active}`}
            clipPath={`url(#${uid}-tight-${active})`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            pointerEvents="none"
          >
            <text {...textProps} fill="rgba(255,255,255,0.04)" stroke={`url(#${uid}-stroke)`} strokeWidth="1.6" />
          </motion.g>
        )}
      </AnimatePresence>

      {/* Invisible hit areas, one per letter */}
      {boxes.map((b, i) => (
        <rect
          key={i}
          x={b.x}
          y="-40"
          width={b.w}
          height="300"
          fill="transparent"
          onPointerEnter={() => setActive(i)}
        />
      ))}
    </svg>
  );
};

export const FooterBackgroundGradient = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 -z-10"
    style={{
      background: "radial-gradient(70% 60% at 50% 100%, rgba(255,255,255,0.07), transparent 70%)",
    }}
  />
);

/* ---------- Footer ---------- */

const rise = {
  hidden: { opacity: 0, y: 30 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, delay: i * 0.1, ease },
  }),
};

export default function StudyLensFooter({ logoSrc }) {
  const reduceMotion = useReducedMotion();
  const footerRef = useRef(null);
  const year = new Date().getFullYear();

  const reveal = {
    variants: rise,
    initial: reduceMotion ? "visible" : "hidden",
    whileInView: "visible",
    viewport: { once: true, amount: 0.3 },
  };

  /* A soft light follows the cursor across the whole footer */
  const handleMove = (e) => {
    if (e.pointerType !== "mouse" || !footerRef.current) return;
    const rect = footerRef.current.getBoundingClientRect();
    footerRef.current.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    footerRef.current.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <footer
      ref={footerRef}
      onPointerMove={handleMove}
      className="group/footer relative isolate overflow-hidden bg-[#0A0A0A] px-5 pt-24 text-white sm:px-8 md:pt-32"
    >
      <FooterBackgroundGradient />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage: "linear-gradient(180deg, black, transparent 60%)",
          WebkitMaskImage: "linear-gradient(180deg, black, transparent 60%)",
        }}
      />

      {/* Cursor glow on the background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-500 group-hover/footer:opacity-100"
        style={{
          background:
            "radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,0.09), transparent 70%)",
        }}
      />

      <div className="mx-auto max-w-6xl">
        <div className="grid gap-14 lg:grid-cols-[5fr_7fr]">
          <motion.div {...reveal} custom={0}>
            <Logo logoSrc={logoSrc} />
            <p className="mt-6 max-w-xs text-[15px] leading-[1.8] text-white/55">
              Less time managing your study materials. More time understanding what matters.
            </p>
          </motion.div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            {COLUMNS.map((column, i) => (
              <motion.nav key={column.title} aria-label={column.title} {...reveal} custom={i + 1}>
                <h3 className="text-sm text-white/40">{column.title}</h3>
                <ul className="mt-5 space-y-3.5">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className="group relative inline-block text-sm text-white/70 transition-all duration-300 hover:text-white hover:[text-shadow:0_0_16px_rgba(255,255,255,0.6)] focus-visible:text-white focus-visible:outline-none focus-visible:[text-shadow:0_0_16px_rgba(255,255,255,0.6)]"
                      >
                        {link.label}
                        <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)] transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100" />
                      </a>
                    </li>
                  ))}
                </ul>
              </motion.nav>
            ))}
          </div>
        </div>

        {/* Big hover text */}
        <motion.div {...reveal} custom={4} className="mt-20 hidden sm:block md:mt-28">
          <TextHoverEffect text="StudyLens" />
        </motion.div>
        <p className="mt-16 text-center text-5xl font-semibold uppercase tracking-[-0.05em] text-white/10 sm:hidden">
          StudyLens
        </p>

        {/* Bottom bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-5 border-t border-white/10 py-8 text-sm text-white/40 sm:mt-6 sm:flex-row">
          <p>© {year} StudyLens. All rights reserved.</p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" })}
            className="group flex items-center gap-2.5 rounded-full border border-white/15 py-1.5 pl-4 pr-1.5 text-white/70 transition-all duration-300 hover:border-white hover:text-white hover:shadow-[0_0_28px_rgba(255,255,255,0.25)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            Back to top
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 transition-all duration-300 group-hover:bg-white group-hover:text-black">
              <ArrowUp size={14} className="transition-transform duration-300 group-hover:-translate-y-0.5" />
            </span>
          </button>
        </div>
      </div>
    </footer>
  );
}