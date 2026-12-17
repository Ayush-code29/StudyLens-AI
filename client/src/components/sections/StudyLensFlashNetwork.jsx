
import React, { useEffect, useId, useRef, useState } from "react";
import {
  GraduationCap,
  FileText,
  BrainCircuit,
  Library,
} from "lucide-react";
import { siYoutube } from "simple-icons";

const FEATURES = [
  {
    id: "youtube",
    label: "YouTube Lecture AI",
    shortLabel: "YouTube AI",
    description: "Turn lectures into clear notes and summaries.",
    tooltip: "Turn lectures into smart notes and summaries.",
    color: "#FF5555",
    icon: YoutubeIcon,
    position: { left: "14%", top: "23%" },
  },
  {
    id: "pdf",
    label: "PDF Helper",
    shortLabel: "PDF Helper",
    description: "Understand PDFs with notes and document Q&A.",
    tooltip: "Understand PDFs, generate notes and ask questions.",
    color: "#F59E0B",
    icon: FileText,
    position: { left: "14%", top: "77%" },
  },
  {
    id: "study",
    label: "Study AI",
    shortLabel: "Study AI",
    description: "Learn concepts and solve doubts with AI.",
    tooltip: "Learn any topic and solve your doubts with AI.",
    color: "#A78BFA",
    icon: BrainCircuit,
    position: { left: "86%", top: "23%" },
  },
  {
    id: "library",
    label: "My Study Library",
    shortLabel: "Study Library",
    description: "Keep your notes and learning resources together.",
    tooltip: "Keep all your notes and study material organized.",
    color: "#60A5FA",
    icon: Library,
    position: { left: "86%", top: "77%" },
  },
];

function YoutubeIcon({ className, style }) {
  return (
    <svg
      role="img"
      viewBox="0 0 24 24"
      className={className}
      style={style}
      fill="currentColor"
      aria-label="YouTube"
    >
      <path d={siYoutube.path} />
    </svg>
  );
}

function Starfield() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    let animationFrame;
    let width = 0;
    let height = 0;
    let stars = [];

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      width = bounds.width;
      height = bounds.height;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(
        75,
        Math.max(28, Math.floor((width * height) / 8500))
      );

      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 0.45 + Math.random() * 1.1,
        alpha: 0.2 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        speed: 0.008 + Math.random() * 0.012,
      }));
    };

    resize();
    window.addEventListener("resize", resize);

    let time = 0;

    const render = () => {
      time += 0.025;
      context.clearRect(0, 0, width, height);

      stars.forEach((star) => {
        const alpha =
          star.alpha + Math.sin(time + star.phase) * star.speed * 18;

        context.beginPath();
        context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);

        context.fillStyle = `rgba(255,255,255,${Math.max(
          0.08,
          Math.min(0.85, alpha)
        )})`;

        context.fill();
      });

      animationFrame = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
      aria-hidden="true"
    />
  );
}

function CircuitLines({ activeFeature }) {
  const filterId = useId().replace(/:/g, "");

  const routes = [
    {
      id: "youtube",
      path: "M 140 120 H 300 L 390 210 H 445 L 475 260",
    },
    {
      id: "pdf",
      path: "M 140 400 H 300 L 390 310 H 445 L 475 260",
    },
    {
      id: "study",
      path: "M 860 120 H 700 L 610 210 H 555 L 525 260",
    },
    {
      id: "library",
      path: "M 860 400 H 700 L 610 310 H 555 L 525 260",
    },
  ];

  const junctions = [
    [300, 120],
    [390, 210],
    [445, 210],
    [300, 400],
    [390, 310],
    [445, 310],
    [700, 120],
    [610, 210],
    [555, 210],
    [700, 400],
    [610, 310],
    [555, 310],
  ];

  return (
    <svg
      viewBox="0 0 1000 520"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <filter
          id={filterId}
          x="-30%"
          y="-30%"
          width="160%"
          height="160%"
        >
          <feGaussianBlur stdDeviation="3" result="glow" />
          <feMerge>
            <feMergeNode in="glow" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {junctions.map(([x, y], index) => (
        <g key={index}>
          <circle
            cx={x}
            cy={y}
            r="5"
            fill="#0A0B0E"
            stroke="#34313A"
            strokeWidth="2"
          />
          <circle
            cx={x}
            cy={y}
            r="1.8"
            fill="#FBBF24"
            fillOpacity=".75"
          />
        </g>
      ))}

      {routes.map((route, index) => {
        const feature = FEATURES.find((item) => item.id === route.id);
        const active = activeFeature === route.id;
        const duration = active ? "1.8s" : `${3 + index * 0.25}s`;

        return (
          <g key={route.id}>
            <path
              d={route.path}
              fill="none"
              stroke="#24232B"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            <path
              d={route.path}
              fill="none"
              stroke={active ? feature.color : "rgba(245,158,11,.32)"}
              strokeWidth={active ? "2.5" : "1.5"}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            <path
              d={route.path}
              fill="none"
              stroke={active ? feature.color : "#F59E0B"}
              strokeWidth="3"
              strokeDasharray="42 300"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter={`url(#${filterId})`}
            >
              <animate
                attributeName="stroke-dashoffset"
                values="342;0"
                dur={duration}
                repeatCount="indefinite"
              />
            </path>

            <circle
              r="4"
              fill="#FFFFFF"
              filter={`url(#${filterId})`}
            >
              <animateMotion
                path={route.path}
                dur={duration}
                repeatCount="indefinite"
              />
            </circle>
          </g>
        );
      })}
    </svg>
  );
}

function CentralStudyHub({ active }) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handlePointerMove = (event) => {
    if (event.pointerType === "touch") return;

    const rect = event.currentTarget.getBoundingClientRect();

    const x =
      (event.clientX - rect.left - rect.width / 2) /
      (rect.width / 2);

    const y =
      (event.clientY - rect.top - rect.height / 2) /
      (rect.height / 2);

    setTilt({ x: y * -8, y: x * 9 });
  };

  const resetTilt = () => setTilt({ x: 0, y: 0 });

  return (
    <div
      className="relative z-10 flex items-center justify-center"
      style={{ perspective: "800px" }}
    >
      {/* Subtle amber glow */}
      <div
        className={`pointer-events-none absolute h-36 w-36 rounded-full bg-amber-500/20 blur-3xl transition-all duration-500 sm:h-48 sm:w-48 ${
          active
            ? "scale-125 opacity-100"
            : "scale-100 opacity-70"
        }`}
      />

      {/* Dark central StudyLens tile */}
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        style={{
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          transformStyle: "preserve-3d",
        }}
        className={`relative flex h-[76px] w-[76px] items-center justify-center rounded-[22px] border bg-[#171820] transition-all duration-300 sm:h-28 sm:w-28 sm:rounded-[28px] ${
          active
            ? "border-amber-400/70 shadow-[0_0_45px_rgba(245,158,11,.24)]"
            : "border-amber-400/40 shadow-[0_0_35px_rgba(245,158,11,.14)]"
        }`}
      >
        <GraduationCap
          className="h-10 w-10 text-amber-400 drop-shadow-[0_0_12px_rgba(245,158,11,.25)] sm:h-14 sm:w-14"
          strokeWidth={1.8}
        />
      </div>
    </div>
  );
}

function FeatureNode({ feature, active, onSelect, onToggle }) {
  const Icon = feature.icon;

  return (
    <button
      type="button"
      aria-label={`${feature.label}: ${feature.tooltip}`}
      aria-pressed={active}
      onClick={() => onToggle(feature.id)}
      onMouseEnter={() => onSelect(feature.id)}
      onMouseLeave={() => onSelect(null)}
      onFocus={() => onSelect(feature.id)}
      onBlur={() => onSelect(null)}
      style={{
        left: feature.position.left,
        top: feature.position.top,
        "--feature-color": feature.color,
      }}
      className={`group absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5 rounded-xl p-1.5 text-center outline-none transition-transform duration-300 sm:gap-2 sm:p-2 ${
        active ? "scale-105" : "hover:scale-105"
      }`}
    >
      {/* Feature tooltip */}
      <span
        role="tooltip"
        aria-hidden={!active}
        className={`pointer-events-none absolute bottom-[calc(100%+9px)] left-1/2 z-30 w-max max-w-[155px] -translate-x-1/2 rounded-lg border px-3 py-2 text-center text-[10px] font-medium leading-relaxed shadow-xl backdrop-blur-xl transition-all duration-300 sm:max-w-[190px] sm:text-xs ${
          active
            ? "translate-y-0 opacity-100"
            : "translate-y-2 opacity-0"
        }`}
        style={{
          color: feature.color,
          backgroundColor: "#171820",
          borderColor: `${feature.color}55`,
        }}
      >
        {feature.tooltip}

        <span
          className="absolute left-1/2 top-full -translate-x-1/2 border-[5px] border-transparent"
          style={{ borderTopColor: "#171820" }}
        />
      </span>

      {/* Feature icon */}
      <span
        className={`flex h-10 w-10 items-center justify-center rounded-full border bg-[#111218]/95 shadow-lg backdrop-blur-md transition-all duration-300 sm:h-[54px] sm:w-[54px] ${
          active
            ? "border-[var(--feature-color)] shadow-[0_0_24px_var(--feature-color)]"
            : "border-white/15 group-hover:border-white/40"
        }`}
      >
        <Icon
          className="h-[19px] w-[19px] sm:h-6 sm:w-6"
          style={{ color: feature.color }}
          strokeWidth={1.8}
        />
      </span>

      {/* Feature label */}
      <span
        className={`whitespace-nowrap rounded-full border px-2 py-1 text-[9px] font-medium leading-none backdrop-blur-md transition-colors sm:px-3 sm:py-1.5 sm:text-[11px] ${
          active
            ? "border-white/20 bg-[#171820] text-white"
            : "border-white/10 bg-[#101116]/90 text-zinc-300"
        }`}
      >
        <span className="sm:hidden">{feature.shortLabel}</span>
        <span className="hidden sm:inline">{feature.label}</span>
      </span>
    </button>
  );
}

export default function StudyLensFlashNetwork({ className = "" }) {
  const [activeFeature, setActiveFeature] = useState(null);

  const selectedFeature = FEATURES.find(
    (feature) => feature.id === activeFeature
  );

  return (
    <section
      className={`relative isolate w-full overflow-hidden bg-[#0A0B0E] py-10 text-white sm:py-16 ${className}`}
    >
      <Starfield />

      <div className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-[min(85%,48rem)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-500/[.07] blur-[100px]" />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-3 sm:px-6">
        {/* Section heading */}
        <div className="mb-3 text-center sm:mb-5">
          

          <h2 className="mt-2 text-xl font-semibold tracking-tight text-white sm:text-3xl">
            One workspace. Four ways to learn.
          </h2>

          <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-zinc-400 sm:text-sm">
            Everything you need to understand, explore, and organize what you learn.
          </p>
        </div>

        {/* Network animation */}
        <div className="relative mx-auto h-[330px] w-full max-w-5xl sm:h-[420px] md:h-[470px]">
          <CircuitLines activeFeature={activeFeature} />

          {FEATURES.map((feature) => (
            <FeatureNode
              key={feature.id}
              feature={feature}
              active={activeFeature === feature.id}
              onSelect={setActiveFeature}
              onToggle={(id) =>
                setActiveFeature((current) =>
                  current === id ? null : id
                )
              }
            />
          ))}

          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <CentralStudyHub active={Boolean(activeFeature)} />
          </div>
        </div>

        {/* Selected feature description */}
        <div className="mx-auto mt-1 min-h-[42px] max-w-md text-center">
          {selectedFeature ? (
            <>
              <p
                className="text-xs font-semibold sm:text-sm"
                style={{ color: selectedFeature.color }}
              >
                {selectedFeature.label}
              </p>

              <p className="mt-1 text-[11px] text-zinc-400 sm:text-xs">
                {selectedFeature.description}
              </p>
            </>
          ) : (
            <p className="text-[11px] text-zinc-500 sm:text-xs">
              Tap or hover a feature to explore StudyLens.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
