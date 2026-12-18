import { useRef } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";

const SIZES = {
  sm: "min-h-[300px]",
  md: "min-h-[420px]",
  lg: "min-h-[500px]",
};

const spring = { stiffness: 170, damping: 20 };

const spotlight = (size, alpha) =>
  `radial-gradient(${size}px circle at var(--mouse-x, 50%) var(--mouse-y, 0%), rgba(255,255,255,${alpha}), transparent 70%)`;

/**
 * Pass `href` to make the whole card a link (renders as <a>),
 * or `onClick` for a button-like card. Without both it is a plain card.
 */
export function GlowCard({
  children,
  className = "",
  customSize = false,
  size = "md",
  href,
  onClick,
  label,
}) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(x, spring);
  const rotateY = useSpring(y, spring);
  const interactive = Boolean(href || onClick);

  const handleMove = (event) => {
    if (event.pointerType !== "mouse" || !ref.current) return;

    const rect = ref.current.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;

    ref.current.style.setProperty("--mouse-x", `${px}px`);
    ref.current.style.setProperty("--mouse-y", `${py}px`);

    if (!reduceMotion) {
      x.set((0.5 - py / rect.height) * 3);
      y.set((px / rect.width - 0.5) * 3);
    }
  };

  const reset = () => {
    x.set(0);
    y.set(0);
  };

  const Tag = href ? motion.a : onClick ? motion.button : motion.div;

  return (
    <Tag
      ref={ref}
      href={href}
      onClick={onClick}
      type={onClick && !href ? "button" : undefined}
      aria-label={label}
      onPointerMove={handleMove}
      onPointerLeave={reset}
      whileHover={reduceMotion ? undefined : { y: -6 }}
      whileTap={interactive && !reduceMotion ? { scale: 0.985 } : undefined}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      style={{ rotateX, rotateY, transformPerspective: 1200 }}
      className={`group relative block h-full w-full rounded-2xl bg-white/10 p-px text-left outline-none transition-shadow duration-500 hover:shadow-[0_30px_80px_rgba(255,255,255,0.07)] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0A] ${
        interactive ? "cursor-pointer" : ""
      } ${customSize ? "" : SIZES[size]} ${className}`}
    >
      {/* Light that follows the cursor along the border */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{ background: spotlight(280, 0.65) }}
      />

      <span className="relative flex h-full min-h-[inherit] flex-col overflow-hidden rounded-[15px] bg-[#0E0E0E]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{ background: spotlight(420, 0.07) }}
        />
        <span className="relative flex flex-1 flex-col">{children}</span>
      </span>
    </Tag>
  );
}