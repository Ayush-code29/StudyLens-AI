import React, { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { BrainCircuit, FileText, GraduationCap, Library } from "lucide-react";
import { siYoutube } from "simple-icons";

function YoutubeIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d={siYoutube.path} />
    </svg>
  );
}

/* x and y are fractions of the network area */
const FEATURES = [
  { id: "youtube", label: "YouTube Lecture AI", short: "YouTube AI", icon: YoutubeIcon, x: 0.14, y: 0.2,
    description: "Turn lectures into clear notes and summaries." },
  { id: "pdf", label: "PDF Helper", short: "PDF Helper", icon: FileText, x: 0.14, y: 0.75,
    description: "Understand PDFs with notes and document Q&A." },
  { id: "study", label: "Study AI", short: "Study AI", icon: BrainCircuit, x: 0.86, y: 0.2,
    description: "Learn concepts and solve doubts with AI." },
  { id: "library", label: "My Study Library", short: "Study Library", icon: Library, x: 0.86, y: 0.75,
    description: "Keep your notes and learning resources together." },
];

const ease = [0.22, 1, 0.36, 1];

function Starfield({ animate }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;

    let frame;
    let stars = [];
    let width = 0;
    let height = 0;
    let visible = true;

    const draw = (time = 0) => {
      ctx.clearRect(0, 0, width, height);
      stars.forEach((s) => {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${0.3 + Math.sin(time / 900 + s.p) * 0.2})`;
        ctx.fill();
      });
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: Math.min(80, Math.floor((width * height) / 9000)) }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.4 + Math.random() * 0.8,
        p: Math.random() * Math.PI * 2,
      }));
      draw();
    };

    const loop = (time) => {
      if (visible) draw(time);
      frame = requestAnimationFrame(loop);
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const viewObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    viewObserver.observe(canvas);
    if (animate) frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      viewObserver.disconnect();
    };
  }, [animate]);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />;
}

/* Lines are drawn in real pixels, so dots and strokes never get stretched */
function Circuit({ size: { w, h }, activeId, inView, reduceMotion }) {
  if (!w) return null;

  return (
    <svg width={w} height={h} className="pointer-events-none absolute inset-0" aria-hidden="true">
      {FEATURES.map((f, i) => {
        const left = f.x < 0.5;
        const d = `M ${f.x * w} ${f.y * h} H ${(left ? 0.29 : 0.71) * w} L ${(left ? 0.39 : 0.61) * w} ${h / 2} H ${w / 2}`;
        const active = activeId === f.id;

        return (
          <g key={f.id}>
            <motion.path
              d={d}
              fill="none"
              stroke="white"
              strokeLinejoin="round"
              initial={reduceMotion ? false : { pathLength: 0 }}
              animate={{
                pathLength: inView || reduceMotion ? 1 : 0,
                strokeOpacity: active ? 0.7 : 0.14,
              }}
              transition={{ pathLength: { duration: 1.4, delay: i * 0.12, ease } }}
            />
            {inView && !reduceMotion && (
              <path d={d} fill="none" stroke="white" strokeWidth={active ? 2.5 : 1.5}
                strokeLinecap="round" pathLength="100" strokeDasharray="9 91"
                style={{ filter: "drop-shadow(0 0 4px white)", opacity: active ? 1 : 0.6 }}>
                <animate attributeName="stroke-dashoffset" values="100;0"
                  dur={active ? "1.6s" : `${3.2 + i * 0.3}s`} repeatCount="indefinite" />
              </path>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function Hub({ active, reduceMotion }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(x, { stiffness: 160, damping: 18 });
  const rotateY = useSpring(y, { stiffness: 160, damping: 18 });

  const handleMove = (e) => {
    if (e.pointerType !== "mouse" || reduceMotion) return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((0.5 - (e.clientY - r.top) / r.height) * 18);
    y.set(((e.clientX - r.left) / r.width - 0.5) * 18);
  };

  return (
    <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
      {!reduceMotion &&
        [0, 1.5].map((delay) => (
          <motion.span
            key={delay}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-3xl border border-white/30"
            animate={{ scale: [1, 1.7], opacity: [0.6, 0] }}
            transition={{ duration: 3, delay, repeat: Infinity, ease: "easeOut" }}
          />
        ))}
      <motion.div
        onPointerMove={handleMove}
        onPointerLeave={() => {
          x.set(0);
          y.set(0);
        }}
        style={{ rotateX, rotateY, transformPerspective: 800 }}
        className={`relative flex h-[76px] w-[76px] items-center justify-center rounded-3xl bg-white text-black transition-shadow duration-500 sm:h-28 sm:w-28 ${
          active ? "shadow-[0_0_70px_rgba(255,255,255,0.35)]" : "shadow-[0_0_40px_rgba(255,255,255,0.15)]"
        }`}
      >
        <GraduationCap className="h-9 w-9 sm:h-14 sm:w-14" strokeWidth={1.6} />
      </motion.div>
    </div>
  );
}

function Word({ children, progress, range }) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  const filter = useTransform(progress, range, ["blur(4px)", "blur(0px)"]);
  return (
    <motion.span className="inline-block" style={{ opacity, filter }}>
      {children}
    </motion.span>
  );
}

function Heading({ text, reduceMotion }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 90%", "start 50%"] });
  const words = text.split(" ");

  return (
    <h2 ref={ref} className="mx-auto max-w-2xl text-4xl font-medium leading-[1.1] tracking-[-0.045em] sm:text-6xl">
      {words.map((word, i) => (
        <React.Fragment key={i}>
          {reduceMotion ? (
            word
          ) : (
            <Word progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
              {word}
            </Word>
          )}{" "}
        </React.Fragment>
      ))}
    </h2>
  );
}

export default function StudyLensFlashNetwork({ className = "" }) {
  const [activeId, setActiveId] = useState(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const areaRef = useRef(null);
  const inView = useInView(areaRef, { amount: 0.3 });
  const reduceMotion = useReducedMotion();
  const selected = FEATURES.find((f) => f.id === activeId);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    observer.observe(areaRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section className={`relative isolate w-full overflow-hidden bg-[#0A0A0A] py-24 text-white md:py-32 ${className}`}>
      <Starfield animate={!reduceMotion} />

      <div className="relative mx-auto max-w-6xl px-4 text-center sm:px-6">
        <Heading text="One workspace. Four ways to learn." reduceMotion={reduceMotion} />
        <p className="mx-auto mt-6 max-w-md text-[15px] leading-[1.8] text-white/55">
          Everything you need to understand, explore, and organize what you learn.
        </p>

        <div ref={areaRef} className="relative mx-auto mt-10 h-[340px] w-full max-w-5xl sm:h-[440px]">
          <Circuit size={size} activeId={activeId} inView={inView} reduceMotion={reduceMotion} />

          {FEATURES.map((f) => {
            const Icon = f.icon;
            const active = activeId === f.id;

            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveId(f.id)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setActiveId(f.id)}
                onPointerLeave={(e) => e.pointerType === "mouse" && setActiveId(null)}
                onFocus={() => setActiveId(f.id)}
                onBlur={() => setActiveId(null)}
                style={{ left: `${f.x * 100}%`, top: `${f.y * 100}%` }}
                className="group absolute z-20 flex -translate-x-1/2 -translate-y-[28px] flex-col items-center gap-2 rounded-xl p-1.5 focus-visible:outline focus-visible:outline-1 focus-visible:outline-white sm:-translate-y-[36px] sm:p-2"
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl border transition-all duration-300 group-hover:scale-110 sm:h-14 sm:w-14 ${
                    active ? "border-white bg-white text-black" : "border-white/20 bg-[#0E0E0E] text-white"
                  }`}
                >
                  <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                </span>
                <span className={`whitespace-nowrap bg-[#0A0A0A] px-1.5 text-[11px] sm:text-[13px] ${active ? "text-white" : "text-white/60"}`}>
                  <span className="sm:hidden">{f.short}</span>
                  <span className="hidden sm:inline">{f.label}</span>
                </span>
              </button>
            );
          })}

          <Hub active={Boolean(selected)} reduceMotion={reduceMotion} />
        </div>

        <div aria-live="polite" className="mx-auto min-h-[48px] max-w-md">
          <AnimatePresence mode="wait">
            <motion.p
              key={activeId ?? "hint"}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className={`text-sm ${selected ? "text-white" : "text-white/40"}`}
            >
              {selected ? selected.description : "Hover or tap a tool to see what it does."}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}