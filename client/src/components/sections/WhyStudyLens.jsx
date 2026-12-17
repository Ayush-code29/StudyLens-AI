import React, { useRef } from "react";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";

const REASONS = [
  {
    number: "01",
    label: "One place for everything",
    title: "Everything you need. In one place.",
    description:
      "Move between lectures, PDFs and topic learning without switching between different platforms. Keep your entire learning workflow connected in one focused workspace.",
    detail: "Less switching. More focus.",
  },
  {
    number: "02",
    label: "Understanding over memorization",
    title: "Learn to understand, not just remember.",
    description:
      "Turn complicated ideas into clear explanations. Explore concepts at your own pace and build an understanding that stays with you.",
    detail: "Clarity over complexity.",
  },
  {
    number: "03",
    label: "Learning that adapts to you",
    title: "Your questions deserve better answers.",
    description:
      "Ask questions, explore follow-ups and revisit difficult topics. Learning becomes more useful when you can interact with what you are studying.",
    detail: "Your pace. Your way.",
  },
  {
    number: "04",
    label: "A space that grows with you",
    title: "Keep your learning organised.",
    description:
      "Bring your study materials and generated resources together. Revisit what you have learned and build your own personal study space over time.",
    detail: "Everything, within reach.",
  },
];

const ease = [0.22, 1, 0.36, 1];

/* ---------- Scroll based text reveal ---------- */

function Word({ children, progress, range }) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  const y = useTransform(progress, range, ["0.12em", "0em"]);
  const filter = useTransform(progress, range, ["blur(4px)", "blur(0px)"]);

  return (
    <motion.span className="inline-block" style={{ opacity, y, filter }}>
      {children}
    </motion.span>
  );
}

/* lines: array of strings, each string starts on a new line */
function RevealText({
  as: Tag = "h2",
  lines,
  className,
  offset = ["start 90%", "start 45%"],
}) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset });

  const total = lines.join(" ").split(" ").length;
  let index = 0;

  return (
    <Tag ref={ref} className={className}>
      {lines.map((line) => (
        <span key={line} className="block">
          {line.split(" ").map((word) => {
            const i = index++;
            return (
              <React.Fragment key={i}>
                {reduceMotion ? (
                  word
                ) : (
                  <Word
                    progress={scrollYProgress}
                    range={[i / total, (i + 1) / total]}
                  >
                    {word}
                  </Word>
                )}{" "}
              </React.Fragment>
            );
          })}
        </span>
      ))}
    </Tag>
  );
}

/* ---------- Single reason ---------- */

function Reason({ reason, reduceMotion }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { amount: 0.3 });
  const active = reduceMotion || isInView;

  return (
    <motion.article
      ref={ref}
      initial={
        reduceMotion ? false : { opacity: 0, y: 42, filter: "blur(5px)" }
      }
      animate={
        active
          ? { opacity: 1, y: 0, filter: "blur(0px)" }
          : { opacity: 0.25, y: 20, filter: "blur(2px)" }
      }
      transition={{ duration: 0.75, ease }}
      className="relative border-b border-white/10 py-14 pl-8 first:pt-0 sm:pl-14 sm:py-20"
    >
      {/* Timeline marker */}
      <span
        aria-hidden="true"
        className={`absolute -left-[3px] mt-[7px] h-[7px] w-[7px] transition-colors duration-500 ${
          active ? "bg-white" : "bg-neutral-700"
        }`}
      />

      <div className="flex items-baseline justify-between gap-6 text-[13px] text-white/50">
        <p>{reason.label}</p>
        <span className="tabular-nums">{reason.number}</span>
      </div>

      <RevealText
        as="h3"
        lines={[reason.title]}
        offset={["start 92%", "start 60%"]}
        className="mt-6 max-w-[560px] text-[28px] font-medium leading-[1.15] tracking-[-0.035em] text-white sm:text-[40px]"
      />

      <p className="mt-5 max-w-[540px] text-[15px] leading-[1.8] text-white/55 sm:text-base">
        {reason.description}
      </p>

      <p className="mt-8 text-sm font-medium text-white/85">{reason.detail}</p>
    </motion.article>
  );
}

/* ---------- Section ---------- */

export default function WhyStudyLens() {
  const headerRef = useRef(null);
  const timelineRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const headerVisible = useInView(headerRef, { once: true, amount: 0.2 });

  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ["start 65%", "end 65%"],
  });

  const lineProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <section
      id="why-studylens"
      className="relative isolate overflow-clip bg-[#0A0A0A] px-5 py-28 text-white sm:px-8 md:py-40"
    >
      {/* Fine grid, fading towards the bottom */}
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
        <div className="grid gap-20 lg:grid-cols-[5fr_7fr] lg:gap-20">
          {/* Heading: stays in place on desktop */}
          <motion.header
            ref={headerRef}
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: 35, filter: "blur(8px)" }
            }
            animate={
              headerVisible ? { opacity: 1, y: 0, filter: "blur(0px)" } : {}
            }
            transition={{ duration: 0.9, ease }}
            className="self-start lg:sticky lg:top-32"
          >
            <p className="mb-6 text-sm text-white/55">Why StudyLens</p>

            <RevealText
              lines={["Learning can be", "a little simpler."]}
              offset={["start 90%", "start 35%"]}
              className="text-[44px] font-medium leading-[1.04] tracking-[-0.05em] sm:text-6xl lg:text-[58px] xl:text-[68px]"
            />

            <p className="mt-8 max-w-[400px] text-[15px] leading-[1.8] text-white/55">
              Less time managing your study materials. More time understanding
              what matters. Here is what makes StudyLens different.
            </p>
          </motion.header>

          {/* Timeline */}
          <div ref={timelineRef} className="relative">
            <div className="absolute bottom-0 left-0 top-0 w-px bg-white/10" />
            <motion.div
              aria-hidden="true"
              className="absolute bottom-0 left-0 top-0 w-px origin-top bg-white"
              style={{ scaleY: reduceMotion ? 1 : lineProgress }}
            />

            {REASONS.map((reason) => (
              <Reason
                key={reason.number}
                reason={reason}
                reduceMotion={reduceMotion}
              />
            ))}
          </div>
        </div>

        {/* Closing */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.8, ease }}
          className="mt-28 border-t border-white/15 pt-12 md:mt-40 md:pt-16"
        >
          <p className="mb-6 text-sm text-white/55">The StudyLens approach</p>

          <RevealText
            as="h3"
            lines={["Spend less time figuring things out.", "More time learning."]}
            offset={["start 95%", "start 65%"]}
            className="max-w-4xl text-3xl font-medium leading-[1.12] tracking-[-0.045em] sm:text-5xl md:text-6xl"
          />
        </motion.div>
      </div>
    </section>
  );
}