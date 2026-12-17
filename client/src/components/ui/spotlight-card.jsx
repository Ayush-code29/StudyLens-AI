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

const spring = { stiffness: 180, damping: 22 };

const spotlight = (size, alpha) =>
  `radial-gradient(${size}px circle at var(--mouse-x, 50%) var(--mouse-y, 0%), rgba(255,255,255,${alpha}), transparent 70%)`;

export function GlowCard({
  children,
  className = "",
  customSize = false,
  size = "md",
}) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(x, spring);
  const rotateY = useSpring(y, spring);

  const handleMove = (event) => {
    if (event.pointerType !== "mouse" || !ref.current) return;

    const rect = ref.current.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;

    ref.current.style.setProperty("--mouse-x", `${px}px`);
    ref.current.style.setProperty("--mouse-y", `${py}px`);

    if (!reduceMotion) {
      x.set((0.5 - py / rect.height) * 2.5);
      y.set((px / rect.width - 0.5) * 2.5);
    }
  };

  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={reset}
      style={{ rotateX, rotateY, transformPerspective: 1200 }}
      className={`group relative h-full rounded-2xl bg-white/10 p-px ${
        customSize ? "" : SIZES[size]
      } ${className}`}
    >
      {/* Light that follows the cursor along the border */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{ background: spotlight(260, 0.6) }}
      />

      <div className="relative flex h-full min-h-[inherit] flex-col overflow-hidden rounded-[15px] bg-[#0E0E0E]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{ background: spotlight(380, 0.06) }}
        />
        <div className="relative flex flex-1 flex-col">{children}</div>
      </div>
    </motion.div>
  );
}
