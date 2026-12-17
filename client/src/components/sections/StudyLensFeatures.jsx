import React, { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { FileText, MessageSquare, Play, ArrowUp } from "lucide-react";

import { GlowCard } from "../ui/spotlight-card";

const ease = [0.22, 1, 0.36, 1];

const card = {
  hidden: { opacity: 0, y: 42, filter: "blur(6px)" },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.8, delay: i * 0.12, ease },
  }),
};

/* Items inside a preview, revealed one after another */
const item = {
  hidden: { opacity: 0, y: 8 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: 0.4 + i * 0.15, ease },
  }),
};

/* A text line that draws itself from left to right */
function Line({ i, width = "100%", tone = "bg-white/15" }) {
  return (
    <motion.div
      custom={i}
      variants={{
        hidden: { scaleX: 0 },
        visible: (n) => ({
          scaleX: 1,
          transition: { duration: 0.7, delay: 0.4 + n * 0.1, ease },
        }),
      }}
      className={`h-1.5 origin-left rounded-full ${tone}`}
      style={{ width }}
    />
  );
}

/* ---------- Previews ---------- */

function YouTubePreview() {
  return (
    <>
      <div className="relative flex h-28 items-center justify-center rounded-lg bg-white/[0.04]">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black transition-transform duration-500 group-hover:scale-110">
          <Play size={15} fill="currentColor" />
        </span>
        <span className="absolute bottom-3 right-3 text-[11px] tabular-nums text-white/60">
          42:18
        </span>
        <div className="absolute inset-x-3 bottom-1.5 h-px bg-white/15">
          <Line i={2} width="65%" tone="!h-px bg-white" />
        </div>
      </div>

      <ul className="mt-3">
        {[
          ["00:00", "Introduction and core concepts"],
          ["12:40", "Important definitions"],
          ["31:05", "Key takeaways"],
        ].map(([time, label], i) => (
          <motion.li
            key={time}
            custom={i}
            variants={item}
            className="flex gap-4 border-b border-white/[0.07] py-2.5 text-xs last:border-0"
          >
            <span className="tabular-nums text-white/35">{time}</span>
            <span className="text-white/70">{label}</span>
          </motion.li>
        ))}
      </ul>
    </>
  );
}

function PDFPreview() {
  return (
    <>
      <div className="space-y-2.5 px-1 pt-1">
        <p className="mb-3 text-xs text-white/70">Chapter 01</p>
        <Line i={0} />
        <Line i={1} width="92%" />
        <Line i={2} width="78%" tone="bg-white/70" />
        <Line i={3} width="96%" />
        <Line i={4} width="60%" />
      </div>

      <motion.div
        custom={4}
        variants={item}
        className="mt-6 rounded-lg bg-white p-3.5 text-black"
      >
        <p className="text-xs font-semibold">Key insight</p>
        <p className="mt-1 text-xs leading-relaxed text-black/65">
          Important information, organized from the highlighted passage.
        </p>
      </motion.div>
    </>
  );
}

function StudyPreview() {
  return (
    <div className="flex h-full flex-col">
      <motion.p
        custom={0}
        variants={item}
        className="ml-auto max-w-[85%] rounded-xl rounded-br-sm bg-white px-3 py-2 text-xs text-black"
      >
        Explain this concept in simple terms.
      </motion.p>

      <motion.div custom={2} variants={item} className="mt-4">
        <p className="mb-3 text-xs text-white/70">
          Let’s break it down step by step.
        </p>
        <div className="space-y-2.5">
          <Line i={5} />
          <Line i={6} width="88%" />
          <Line i={7} width="64%" />
        </div>
      </motion.div>

      <div className="mt-auto flex items-center justify-between rounded-lg border border-white/10 py-1.5 pl-3 pr-1.5 text-xs text-white/35">
        Ask another question
        <span className="rounded-md bg-white/10 p-1.5 text-white/70">
          <ArrowUp size={13} />
        </span>
      </div>
    </div>
  );
}

const FEATURES = [
  {
    title: "YouTube Lecture AI",
    description:
      "Turn hours of lectures into structured notes, clear summaries and key concepts you can revisit anytime.",
    icon: Play,
    Preview: YouTubePreview,
    tags: ["Lecture summaries", "Smart notes"],
  },
  {
    title: "PDF Helper",
    description:
      "Go beyond reading. Explore documents, extract important information and understand complex material with ease.",
    icon: FileText,
    Preview: PDFPreview,
    tags: ["Document insights", "PDF Q&A"],
  },
  {
    title: "Study AI",
    description:
      "Ask questions, simplify difficult concepts and learn at your own pace with your personal study companion.",
    icon: MessageSquare,
    Preview: StudyPreview,
    tags: ["Concept learning", "Instant explanations"],
  },
];

/* ---------- Scroll based heading reveal ---------- */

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
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 90%", "start 45%"],
  });
  const words = text.split(" ");

  return (
    <h2
      ref={ref}
      className="max-w-[720px] text-[42px] font-medium leading-[1.06] tracking-[-0.05em] sm:text-6xl md:text-[68px]"
    >
      {words.map((word, i) => (
        <React.Fragment key={i}>
          {reduceMotion ? (
            word
          ) : (
            <Word
              progress={scrollYProgress}
              range={[i / words.length, (i + 1) / words.length]}
            >
              {word}
            </Word>
          )}{" "}
        </React.Fragment>
      ))}
    </h2>
  );
}

/* ---------- Section ---------- */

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
        <header className="mb-16 flex flex-col justify-between gap-8 md:mb-24 lg:flex-row lg:items-end">
          <Heading
            text="Learning, brought together in one place."
            reduceMotion={reduceMotion}
          />
          <p className="max-w-[320px] text-[15px] leading-[1.8] text-white/55">
            Three thoughtfully designed tools to help you understand more,
            stay organized and make every study session count.
          </p>
        </header>

        <div className="mx-auto grid max-w-md gap-5 lg:max-w-none lg:grid-cols-3">
          {FEATURES.map(({ title, description, icon: Icon, Preview, tags }, i) => (
            <motion.article
              key={title}
              custom={i}
              variants={card}
              initial={reduceMotion ? "visible" : "hidden"}
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              className="h-full"
            >
              <GlowCard customSize>
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <div className="h-[270px] rounded-xl border border-white/[0.09] bg-black p-3.5">
                    <Preview />
                  </div>

                  <h3 className="mt-7 flex items-center gap-2.5 text-[22px] font-medium tracking-[-0.03em]">
                    <Icon size={18} strokeWidth={1.7} />
                    {title}
                  </h3>
                  <p className="mt-3 text-sm leading-[1.8] text-white/55">
                    {description}
                  </p>

                  <p className="mt-auto flex flex-wrap gap-2 pt-6">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-white/10 px-2.5 py-1.5 text-xs text-white/60 transition-colors duration-300 group-hover:border-white/25 group-hover:text-white"
                      >
                        {tag}
                      </span>
                    ))}
                  </p>
                </div>
              </GlowCard>
            </motion.article>
          ))}
        </div>

        <p className="mt-16 border-t border-white/10 pt-8 text-sm text-white/45">
          Everything you need. Nothing you don’t.
        </p>
      </div>
    </section>
  );
}
