import React, { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowUp, ArrowUpRight, FileText, MessageSquare, Play } from "lucide-react";

import { GlowCard } from "../ui/spotlight-card";

const ease = [0.22, 1, 0.36, 1];

/* Steps through 0..n-1 while running, so previews play like a short loop */
function useLoop(n, ms, run) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setStep((s) => (s + 1) % n), ms);
    return () => clearInterval(id);
  }, [n, ms, run]);

  return step;
}

const fade = (show, y = 8) => ({
  animate: { opacity: show ? 1 : 0, y: show ? 0 : y },
  transition: { duration: 0.45, ease },
});

/* ---------- Live previews ---------- */

function YouTubePreview({ run }) {
  const step = useLoop(3, 2600, run);
  const active = run ? step : 1;
  const notes = [
    ["04:12", "Introduction and core concepts"],
    ["21:40", "Important definitions"],
    ["38:05", "Key takeaways"],
  ];

  return (
    <div className="flex h-full flex-col">
      <div className="relative flex h-[118px] items-center justify-center overflow-hidden rounded-lg bg-white/[0.04]">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-black transition-transform duration-500 group-hover:scale-110">
          <Play size={16} fill="currentColor" />
        </span>
        <span className="absolute bottom-3 right-3 text-[11px] tabular-nums text-white/60">
          {notes[active][0]} / 42:18
        </span>
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/10">
          <motion.div
            className="h-full bg-white"
            animate={{ width: ["16%", "52%", "88%"][active] }}
            transition={{ duration: 2.2, ease: "easeInOut" }}
          />
        </div>
      </div>

      <ul className="mt-3 flex-1 space-y-1">
        {notes.map(([time, label], i) => (
          <li
            key={time}
            className={`flex items-center gap-3 rounded-md px-2.5 py-2 text-xs transition-colors duration-500 ${
              i === active ? "bg-white/[0.08] text-white" : "text-white/40"
            }`}
          >
            <span className="tabular-nums">{time}</span>
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PDFPreview({ run }) {
  const step = useLoop(4, 1800, run);
  const phase = run ? step : 3;
  const widths = ["100%", "92%", "78%", "96%", "60%"];

  return (
    <div className="flex h-full flex-col">
      <p className="mb-3 text-xs text-white/60">Chapter 01</p>
      <div className="space-y-2.5">
        {widths.map((w, i) => (
          <div key={i} className="relative h-1.5 rounded-full bg-white/15" style={{ width: w }}>
            {i === 2 && (
              <motion.span
                className="absolute inset-y-[-3px] left-0 w-full origin-left rounded-sm bg-white/80"
                animate={{ scaleX: phase >= 1 ? 1 : 0 }}
                transition={{ duration: 0.7, ease }}
              />
            )}
          </div>
        ))}
      </div>

      <motion.div
        {...fade(phase >= 2, 14)}
        className="mt-auto rounded-lg bg-white p-3.5 text-black"
      >
        <p className="text-xs font-semibold">Key insight</p>
        <p className="mt-1 text-xs leading-relaxed text-black/65">
          Important information, organized from the highlighted passage.
        </p>
      </motion.div>
    </div>
  );
}

function StudyPreview({ run }) {
  const step = useLoop(4, 1700, run);
  const phase = run ? step : 3;

  return (
    <div className="flex h-full flex-col">
      <motion.p
        {...fade(phase >= 1)}
        className="ml-auto max-w-[85%] rounded-xl rounded-br-sm bg-white px-3 py-2 text-xs text-black"
      >
        Explain this concept in simple terms.
      </motion.p>

      <motion.div {...fade(phase >= 2)} className="mt-4">
        <p className="mb-3 text-xs text-white/70">Let’s break it down step by step.</p>
        <div className="space-y-2.5">
          {["100%", "88%", "64%"].map((w, i) => (
            <motion.div
              key={i}
              className="h-1.5 origin-left rounded-full bg-white/20"
              style={{ width: w }}
              animate={{ scaleX: phase >= 2 ? 1 : 0 }}
              transition={{ duration: 0.6, delay: i * 0.12, ease }}
            />
          ))}
        </div>
      </motion.div>

      <div className="mt-auto flex items-center justify-between rounded-lg border border-white/10 py-1.5 pl-3 pr-1.5 text-xs text-white/35">
        Ask another question
        <span className="rounded-md bg-white/10 p-1.5 text-white/70 transition-colors duration-300 group-hover:bg-white group-hover:text-black">
          <ArrowUp size={13} />
        </span>
      </div>
    </div>
  );
}

/* Replace each href with the real route of that tool */
const FEATURES = [
  {
    number: "01",
    title: "YouTube Lecture AI",
    href: "/ai?mode=youtube",
    description:
      "Turn hours of lectures into structured notes, clear summaries and key concepts you can revisit anytime.",
    icon: Play,
    Preview: YouTubePreview,
    tags: ["Lecture summaries", "Smart notes"],
    span: "lg:col-span-4",
    wide: true,
  },
  {
    number: "02",
    title: "PDF Helper",
    href: "/ai?mode=pdf",
    description:
      "Go beyond reading. Explore documents, extract important information and understand complex material with ease.",
    icon: FileText,
    Preview: PDFPreview,
    tags: ["Document insights", "PDF Q&A"],
    span: "lg:col-span-2",
  },
  {
    number: "03",
    title: "Study AI",
    href: "/ai?mode=study",
    description:
      "Ask questions, simplify difficult concepts and learn at your own pace with your personal study companion.",
    icon: MessageSquare,
    Preview: StudyPreview,
    tags: ["Concept learning", "Instant explanations"],
    span: "lg:col-span-6",
    wide: true,
    reverse: true,
  },
];

function FeatureCard({ feature, index, reduceMotion }) {
  const { number, title, href, description, icon: Icon, Preview, tags, span, wide, reverse } = feature;
  const ref = useRef(null);
  const inView = useInView(ref, { amount: 0.4 });

  return (
    <motion.div
      ref={ref}
      initial={reduceMotion ? false : { opacity: 0, y: 42, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.8, delay: (index % 2) * 0.12, ease }}
      className={span}
    >
      <GlowCard customSize href={href} label={`Open ${title}`}>
        <span
          className={`flex flex-1 flex-col gap-8 p-5 sm:p-7 ${
            wide ? `lg:items-center lg:gap-12 ${reverse ? "lg:flex-row-reverse" : "lg:flex-row"}` : ""
          }`}
        >
          {/* Preview window */}
          <span
            className={`relative block h-[290px] w-full rounded-xl border border-white/[0.09] bg-black p-4 ${
              wide ? "lg:flex-1" : ""
            }`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-xl opacity-60"
              style={{
                backgroundImage: "radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)",
                backgroundSize: "18px 18px",
                maskImage: "linear-gradient(180deg, black, transparent 60%)",
                WebkitMaskImage: "linear-gradient(180deg, black, transparent 60%)",
              }}
            />
            <span className="relative block h-full">
              <Preview run={inView && !reduceMotion} />
            </span>
          </span>

          {/* Text */}
          <span className={`flex flex-col ${wide ? "lg:flex-1" : "flex-1"}`}>
            <span className="flex items-center justify-between text-xs text-white/40">
              <span className="flex items-center gap-2">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/60 motion-reduce:hidden" />
                  <span className="relative h-1.5 w-1.5 rounded-full bg-white" />
                </span>
                Live preview
              </span>
              <span className="tabular-nums">{number}</span>
            </span>

            <span className="mt-6 flex items-center gap-3 text-2xl font-medium tracking-[-0.03em] text-white sm:text-[28px]">
              <Icon size={20} strokeWidth={1.7} />
              {title}
            </span>
            <span className="mt-3 block max-w-md text-sm leading-[1.8] text-white/55">{description}</span>

            <span className="mt-6 flex flex-wrap gap-2 pb-8">
              {tags.map((tag) => (
                <span key={tag} className="rounded-md border border-white/10 px-2.5 py-1.5 text-xs text-white/60">
                  {tag}
                </span>
              ))}
            </span>

            <span className="mt-auto flex items-center justify-between border-t border-white/10 pt-5 text-sm font-medium text-white/80">
              Try {title}
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 transition-all duration-300 group-hover:border-white group-hover:bg-white group-hover:text-black">
                <ArrowUpRight
                  size={16}
                  className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </span>
            </span>
          </span>
        </span>
      </GlowCard>
    </motion.div>
  );
}

export default function StudyLensFeatures() {
  const reduceMotion = useReducedMotion();

  return (
    <section
      id="features"
      className="relative isolate overflow-clip bg-[#0A0A0A] px-5 py-28 text-white sm:px-8 md:py-40"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage: "linear-gradient(180deg, black, transparent 70%)",
          WebkitMaskImage: "linear-gradient(180deg, black, transparent 70%)",
        }}
      />

      <div className="mx-auto max-w-6xl">
        {/* Heading: each line rises out of a mask */}
        <motion.header
          initial={reduceMotion ? false : "hidden"}
          whileInView="visible"
          viewport={{ once: true, amount: 0.6 }}
          transition={{ staggerChildren: 0.12 }}
          className="mb-16 flex flex-col justify-between gap-8 md:mb-24 lg:flex-row lg:items-end"
        >
          <h2 className="text-[42px] font-medium leading-[1.06] tracking-[-0.05em] sm:text-6xl md:text-[68px]">
            {["Learning, brought", "together in one place."].map((line) => (
              <span key={line} className="block overflow-hidden pb-1">
                <motion.span
                  className="block"
                  variants={{
                    hidden: { y: "110%" },
                    visible: { y: 0, transition: { duration: 0.9, ease } },
                  }}
                >
                  {line}
                </motion.span>
              </span>
            ))}
          </h2>
          <p className="max-w-[320px] text-[15px] leading-[1.8] text-white/55">
            Three thoughtfully designed tools to help you understand more, stay organized and make every study
            session count.
          </p>
        </motion.header>

        <div className="grid gap-5 lg:grid-cols-6">
          {FEATURES.map((feature, i) => (
            <FeatureCard key={feature.title} feature={feature} index={i} reduceMotion={reduceMotion} />
          ))}
        </div>

        <p className="mt-16 border-t border-white/10 pt-8 text-sm text-white/45">
          Everything you need. Nothing you don’t.
        </p>
      </div>
    </section>
  );
}