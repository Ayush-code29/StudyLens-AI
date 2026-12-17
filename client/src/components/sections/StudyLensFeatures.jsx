
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Play,
  FileText,
  MessageSquare,
  Clock3,
  Bookmark,
  Check,
  Sparkles,
  ChevronRight,
  MoreHorizontal,
  Send,
  BookOpen,
} from "lucide-react";

import { GlowCard } from "../ui/spotlight-card";

const FEATURES = [
  {
    id: "youtube",
    number: "01",
    eyebrow: "LEARN FROM VIDEO",
    title: "YouTube Lecture AI",
    description:
      "Turn hours of lectures into structured notes, clear summaries and key concepts you can revisit anytime.",
    icon: Play,
    visual: "youtube",
    tags: ["Lecture summaries", "Smart notes"],
  },
  {
    id: "pdf",
    number: "02",
    eyebrow: "UNDERSTAND DOCUMENTS",
    title: "PDF Helper",
    description:
      "Go beyond reading. Explore documents, extract important information and understand complex material with ease.",
    icon: FileText,
    visual: "pdf",
    tags: ["Document insights", "PDF Q&A"],
  },
  {
    id: "study",
    number: "03",
    eyebrow: "EXPLORE ANY TOPIC",
    title: "Study AI",
    description:
      "Ask questions, simplify difficult concepts and learn at your own pace with your personal study companion.",
    icon: MessageSquare,
    visual: "study",
    tags: ["Concept learning", "Instant explanations"],
  },
];

const reveal = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
  },
};

/* -------------------------------------------------------------------------- */
/* Shared preview components                                                   */
/* -------------------------------------------------------------------------- */

function PreviewHeader({ icon: Icon, label, right = "PREVIEW" }) {
  return (
    <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
      <div className="flex items-center gap-2">
        <Icon size={13} className="text-white/65" strokeWidth={1.7} />
        <span className="text-[9px] font-semibold tracking-[0.14em] text-white/55">
          {label}
        </span>
      </div>
      <span className="text-[8px] font-medium tracking-[0.12em] text-white/25">
        {right}
      </span>
    </div>
  );
}

function SkeletonLine({ width = "100%", opacity = "20" }) {
  return (
    <div
      className="h-1.5 rounded-full bg-white"
      style={{ width, opacity: Number(opacity) / 100 }}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* YouTube preview                                                             */
/* -------------------------------------------------------------------------- */

function YouTubePreview() {
  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.09] bg-[#171719]">
      <PreviewHeader icon={Play} label="LECTURE WORKSPACE" />

      <div className="p-4">
        <div className="flex gap-3">
          <div className="relative flex h-[76px] w-[112px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/[0.08] bg-[#252528]">
            <div className="absolute inset-0 bg-gradient-to-br from-white/[0.07] via-transparent to-black/30" />
            <div className="absolute inset-x-0 bottom-0 h-1 bg-white/10">
              <div className="h-full w-[65%] bg-[#f29f32]" />
            </div>
            <Play size={22} className="relative text-white/75" fill="currentColor" />
            <span className="absolute bottom-2 right-2 text-[8px] text-white/65">
              42:18
            </span>
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
            <p className="text-[10px] font-medium leading-relaxed text-white/80">
              Understanding the fundamentals
            </p>
            <p className="text-[9px] text-white/35">
              Lecture · Computer Science
            </p>
            <div className="flex items-center gap-1.5 text-[9px] text-white/40">
              <Clock3 size={10} />
              42 minutes
            </div>
          </div>
        </div>

        <div className="my-4 h-px bg-white/[0.07]" />

        <div className="flex items-center justify-between">
          <span className="text-[10px] font-medium text-white/65">
            Lecture notes
          </span>
          <span className="text-[9px] text-white/30">
            3 key sections
          </span>
        </div>

        <div className="mt-3 space-y-3">
          {[
            ["01", "Introduction and core concepts"],
            ["02", "Important definitions"],
            ["03", "Key takeaways"],
          ].map(([number, label]) => (
            <div
              key={number}
              className="flex items-center gap-3 transition-transform duration-300 group-hover:translate-x-1"
            >
              <span className="text-[9px] tabular-nums text-[#f29f32]/80">
                {number}
              </span>
              <span className="text-[9px] text-white/45">
                {label}
              </span>
              <ChevronRight size={11} className="ml-auto text-white/20" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* PDF preview                                                                 */
/* -------------------------------------------------------------------------- */

function PDFPreview() {
  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.09] bg-[#171719]">
      <PreviewHeader icon={FileText} label="DOCUMENT WORKSPACE" />

      <div className="grid grid-cols-[0.9fr_1.1fr] gap-3 p-4">
        <div className="rounded-lg border border-white/[0.08] bg-[#202023] p-3">
          <div className="mb-3 flex items-center gap-1.5">
            <FileText size={11} className="text-white/50" />
            <span className="text-[8px] text-white/45">
              Chapter 01
            </span>
          </div>

          <div className="mb-3 h-1.5 w-4/5 rounded-full bg-white/55" />
          <div className="space-y-2">
            <SkeletonLine opacity="20" />
            <SkeletonLine width="90%" />
            <SkeletonLine width="75%" />
            <SkeletonLine />
          </div>

          <div className="mt-4 rounded-md border border-white/[0.07] p-2">
            <SkeletonLine width="80%" opacity="35" />
            <div className="mt-2">
              <SkeletonLine width="65%" />
            </div>
          </div>

          <div className="mt-3 space-y-2">
            <SkeletonLine />
            <SkeletonLine width="85%" />
          </div>
        </div>

        <div className="flex flex-col justify-center gap-3">
          <div>
            <p className="mb-3 text-[9px] font-medium tracking-wide text-white/40">
              SUMMARY
            </p>
            <div className="space-y-2">
              <SkeletonLine opacity="45" />
              <SkeletonLine width="90%" />
              <SkeletonLine width="75%" />
            </div>
          </div>

          <div className="rounded-lg border border-white/[0.08] bg-white/[0.025] p-3">
            <div className="mb-2 flex items-center gap-1.5">
              <Bookmark size={10} className="text-[#f29f32]" />
              <span className="text-[9px] font-medium text-white/65">
                Key insight
              </span>
            </div>
            <div className="space-y-2">
              <SkeletonLine opacity="35" />
              <SkeletonLine width="80%" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-white/[0.07] px-4 py-3">
        <Check size={11} className="text-[#f29f32]" />
        <span className="text-[9px] text-white/40">
          Important information, organized.
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Study AI preview                                                            */
/* -------------------------------------------------------------------------- */

function StudyPreview() {
  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.09] bg-[#171719]">
      <PreviewHeader icon={MessageSquare} label="STUDY SESSION" right="PERSONAL TUTOR" />

      <div className="space-y-4 p-4">
        <div className="ml-auto max-w-[85%] rounded-xl rounded-br-sm border border-white/[0.08] bg-white/[0.055] p-3">
          <p className="mb-1 text-[8px] tracking-wide text-white/30">
            YOUR QUESTION
          </p>
          <p className="text-[10px] leading-relaxed text-white/75">
            Explain this concept in simple terms.
          </p>
        </div>

        <div className="flex gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.04]">
            <BookOpen size={13} className="text-white/65" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-medium text-white/75">
              StudyLens
            </p>
            <p className="mt-2 text-[9px] leading-relaxed text-white/45">
              Let's break it down step by step.
            </p>

            <div className="mt-3 rounded-lg border border-white/[0.08] bg-white/[0.025] p-3">
              <p className="mb-2 text-[9px] font-medium text-white/65">
                Simple explanation
              </p>
              <div className="space-y-2">
                <SkeletonLine opacity="40" />
                <SkeletonLine width="92%" />
                <SkeletonLine width="72%" />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#202023] px-3 py-2.5">
          <span className="flex-1 text-[9px] text-white/30">
            Ask another question...
          </span>
          <Send size={12} className="text-white/35" />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Feature card                                                                */
/* -------------------------------------------------------------------------- */

function FeatureCard({ feature, index, reduceMotion }) {
  const Icon = feature.icon;

  return (
    <motion.div
      variants={reveal}
      className="h-full"
      whileHover={reduceMotion ? undefined : { y: -5 }}
      transition={{ duration: 0.3 }}
    >
      <GlowCard customSize className="min-h-[510px]">
        <div className="flex h-full flex-col p-5 sm:p-6">
          {/* Card header */}
          <div className="mb-6 flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.035] text-white/75 transition-colors duration-300 group-hover:border-white/[0.18] group-hover:bg-white/[0.07]">
              <Icon size={18} strokeWidth={1.7} />
            </div>

            <span className="text-[10px] font-medium tracking-[0.17em] text-white/25">
              {feature.number}
            </span>
          </div>

          {/* Card title */}
          <p className="mb-2 text-[9px] font-semibold tracking-[0.2em] text-[#f29f32]/80">
            {feature.eyebrow}
          </p>

          <h3 className="text-[23px] font-semibold tracking-[-0.05em] text-[#EEEEEE]">
            {feature.title}
          </h3>

          <p className="mt-3 min-h-[78px] text-[13px] leading-[1.8] text-white/45">
            {feature.description}
          </p>

          {/* Product preview */}
          <motion.div
            className="mt-5"
            whileHover={reduceMotion ? undefined : { scale: 1.015 }}
            transition={{ duration: 0.35 }}
          >
            {feature.visual === "youtube" && <YouTubePreview />}
            {feature.visual === "pdf" && <PDFPreview />}
            {feature.visual === "study" && <StudyPreview />}
          </motion.div>

          {/* Feature tags */}
          <div className="mt-5 flex flex-wrap gap-2">
            {feature.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-white/[0.08] px-2.5 py-1.5 text-[9px] text-white/40 transition-colors duration-300 group-hover:border-white/[0.14] group-hover:text-white/60"
              >
                {tag}
              </span>
            ))}
          </div>

          {/* Footer */}
          <div className="mt-auto flex items-center justify-between border-t border-white/[0.08] pt-5 mt-6">
            <span className="text-[11px] font-medium text-white/45">
              Designed for focused learning
            </span>

            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.1] text-white/45 transition-all duration-300 group-hover:border-[#f29f32]/40 group-hover:text-[#f29f32]">
              <ArrowUpRight size={15} />
            </span>
          </div>
        </div>
      </GlowCard>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main section                                                                */
/* -------------------------------------------------------------------------- */

export default function StudyLensFeatures() {
  const reduceMotion = useReducedMotion();

  return (
    <section
      id="features"
      className="relative overflow-hidden bg-[#0B0B0B] px-5 py-24 sm:px-8 sm:py-32"
    >
      {/* Background detail */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-[400px] w-[700px] -translate-x-1/2 rounded-full bg-white/[0.018] blur-[130px]"
      />

      <div className="relative mx-auto max-w-6xl">
        {/* Section heading */}
        <motion.div
          variants={reveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.4 }}
          className="mx-auto mb-14 max-w-2xl text-center sm:mb-20"
        >
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/[0.09] bg-white/[0.025] px-3 py-1.5">
            
          </div>

          <h2 className="text-4xl font-semibold leading-[1.12] tracking-[-0.06em] text-[#EEEEEE] sm:text-5xl md:text-[58px]">
            Learning, brought
            <span className="block text-white/40">
              together in one place.
            </span>
          </h2>

          <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-white/45 sm:text-base">
            Three thoughtfully designed tools to help you understand
            more, stay organized and make every study session count.
          </p>
        </motion.div>

        {/* Cards */}
        <motion.div
          variants={{
            hidden: {},
            visible: {
              transition: {
                staggerChildren: 0.14,
              },
            },
          }}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.12 }}
          className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3"
        >
          {FEATURES.map((feature, index) => (
            <FeatureCard
              key={feature.id}
              feature={feature}
              index={index}
              reduceMotion={reduceMotion}
            />
          ))}
        </motion.div>

        {/* Section footer */}
        <motion.div
          variants={reveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mt-12 flex flex-col items-center justify-center gap-3 text-center sm:mt-16"
        >
          <div className="h-px w-12 bg-white/15" />
          <p className="text-[11px] tracking-wide text-white/30">
            Everything you need. Nothing you don't.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
