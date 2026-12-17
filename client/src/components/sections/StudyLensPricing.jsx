import React, { useState } from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { Check, Minus, ArrowRight } from "lucide-react";

const PRO_FEATURES = ["Unlimited AI usage", "YouTube Lecture AI", "Study AI", "PDF AI access"];

const PLANS = [
  {
    id: "free",
    name: "Free",
    description: "A simple way to get started with smarter learning.",
    price: { monthly: 0, yearly: 0 },
    button: "Get started",
    features: ["Limited AI usage", "YouTube Lecture AI", "Study AI"],
    missing: ["PDF AI"],
  },
  {
    id: "pro",
    name: "Pro",
    description: "Everything you need for a more powerful learning experience.",
    price: { monthly: 99, yearly: 999 },
    button: "Get Pro",
    featured: true,
    features: PRO_FEATURES,
  },
  {
    id: "lifetime",
    name: "Lifetime Pro",
    description: "Pay once. Keep your Pro experience for life.",
    price: { monthly: 499, yearly: 499 },
    button: "Get Lifetime Pro",
    features: [...PRO_FEATURES, "Lifetime Pro access"],
  },
];

const ease = [0.22, 1, 0.36, 1];

function Price({ value, reduceMotion }) {
  return (
    <motion.span
      key={value}
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="text-6xl font-medium leading-none tracking-[-0.05em]"
    >
      ₹{value}
    </motion.span>
  );
}

/* Card with hover lift, cursor spotlight and, for Pro, a light circling the border */
function Card({ featured, reduceMotion, children }) {
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
  };
  const glow = (size, a) =>
    `radial-gradient(${size}px circle at var(--x, 50%) var(--y, 0px), rgba(255,255,255,${a}), transparent 70%)`;
  const fade = "pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100";

  return (
    <motion.div
      onPointerMove={move}
      whileHover={reduceMotion ? undefined : { y: -8 }}
      transition={{ duration: 0.3, ease }}
      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl p-px transition-shadow duration-500 ${
        featured
          ? "bg-white/25 shadow-[0_0_60px_rgba(255,255,255,0.08)] hover:shadow-[0_24px_80px_rgba(255,255,255,0.16)]"
          : "bg-white/10 hover:shadow-[0_24px_70px_rgba(255,255,255,0.08)]"
      }`}
    >
      {featured && !reduceMotion && (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[250%]"
          style={{
            x: "-50%",
            y: "-50%",
            background: "conic-gradient(transparent 0 70%, white 85%, transparent 100%)",
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
        />
      )}
      <span aria-hidden="true" className={fade} style={{ background: glow(280, 0.7) }} />

      <div className={`relative flex flex-1 flex-col overflow-hidden rounded-[15px] ${featured ? "bg-[#141414]" : "bg-[#0E0E0E]"}`}>
        {featured && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-white/[0.08] to-transparent" />
        )}
        <span aria-hidden="true" className={fade} style={{ background: glow(380, 0.08) }} />
        {children}
      </div>
    </motion.div>
  );
}

function CardBody({ plan, cycle, reduceMotion, onPlanSelect }) {
  const { id, featured } = plan;
  const suffix =
    id === "free" ? "forever" : id === "lifetime" ? "one time" : cycle === "monthly" ? "per month" : "per year";
  const note =
    id === "free"
      ? "No credit card required."
      : id === "lifetime"
        ? "No recurring charges."
        : cycle === "monthly"
          ? "Billed every month."
          : "Billed once a year.";

  const muted = "text-white/55";

  return (
    <div className="relative flex flex-1 flex-col p-7 sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xl font-medium tracking-tight">{plan.name}</h3>
        {featured && (
          <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-black">Recommended</span>
        )}
      </div>
      <p className={`mt-3 min-h-[52px] text-sm leading-relaxed ${muted}`}>{plan.description}</p>

      <div className="mt-8 flex items-end gap-2">
        <Price value={plan.price[cycle]} reduceMotion={reduceMotion} />
        <span className={`text-sm ${muted}`}>{suffix}</span>
      </div>
      <p className={`mt-3 text-[13px] ${muted}`}>{note}</p>

      <button
        type="button"
        onClick={() =>
          onPlanSelect?.(id, id === "lifetime" ? "lifetime" : id === "free" ? "free" : cycle)
        }
        className={`group/btn mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium transition duration-300 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
          featured
            ? "bg-white text-black hover:shadow-[0_0_32px_rgba(255,255,255,0.4)] focus-visible:outline-white"
            : "border border-white/20 text-white hover:bg-white hover:text-black focus-visible:outline-white"
        }`}
      >
        {plan.button}
        <ArrowRight size={16} className="transition-transform duration-300 group-hover/btn:translate-x-1" />
      </button>

      <ul className={`mt-8 space-y-3.5 border-t pt-7 text-sm border-white/10`}>
        {plan.features.map((name, i) => (
          <motion.li
            key={name}
            initial={reduceMotion ? false : { opacity: 0, x: -10 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.3 + i * 0.08, ease }}
            className="flex items-center gap-3 text-white/80"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10 transition-colors duration-300 group-hover:bg-white group-hover:text-black">
              <Check size={12} strokeWidth={2.5} />
            </span>
            {name}
          </motion.li>
        ))}
        {plan.missing?.map((name) => (
          <li key={name} className="flex items-center gap-3 text-white/30">
            <Minus size={15} />
            <span className="line-through">{name}</span>
            <span className="sr-only">not included</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function StudyLensPricing({ onPlanSelect }) {
  const [cycle, setCycle] = useState("monthly");
  const reduceMotion = useReducedMotion();

  return (
    <section id="pricing" className="relative overflow-hidden bg-[#0A0A0A] px-5 py-28 text-white sm:px-8 md:py-36">
      <div className="mx-auto max-w-6xl">
        <motion.header
          initial={reduceMotion ? false : { opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.8, ease }}
          className="text-center"
        >
          <h2 className="text-[42px] font-medium leading-[1.08] tracking-[-0.05em] sm:text-6xl">
            Choose how you
            <br />
            want to learn.
          </h2>
          <p className="mx-auto mt-6 max-w-md text-[15px] leading-[1.8] text-white/55">
            Start for free. Upgrade when you need more. Get the learning experience that works for you.
          </p>
        </motion.header>

        {/* Billing toggle */}
        <LayoutGroup id="billing">
          <div className="mt-10 flex flex-col items-center gap-3">
            <div className="flex rounded-full border border-white/15 p-1">
              {["monthly", "yearly"].map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={cycle === option}
                  onClick={() => setCycle(option)}
                  className={`relative w-28 rounded-full py-2.5 text-sm capitalize transition-colors ${
                    cycle === option ? "text-black" : "text-white/60 hover:text-white"
                  }`}
                >
                  {cycle === option && (
                    <motion.span
                      layoutId="pill"
                      className="absolute inset-0 rounded-full bg-white"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    />
                  )}
                  <span className="relative">{option}</span>
                </button>
              ))}
            </div>
            <p className="text-[13px] text-white/50">
              {cycle === "yearly"
                ? "You save ₹189 a year on Pro."
                : "Switch to yearly and save ₹189 on Pro."}
            </p>
          </div>
        </LayoutGroup>

        {/* Cards */}
        <div className="mx-auto mt-14 grid max-w-md items-stretch gap-5 lg:max-w-none lg:grid-cols-3">
          {PLANS.map((plan, i) => {
            const body = (
              <CardBody plan={plan} cycle={cycle} reduceMotion={reduceMotion} onPlanSelect={onPlanSelect} />
            );

            return (
              <motion.article
                key={plan.id}
                initial={reduceMotion ? false : { opacity: 0, y: 35 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.7, delay: i * 0.12, ease }}
                className="h-full"
              >
                <Card featured={plan.featured} reduceMotion={reduceMotion}>
                  {body}
                </Card>
              </motion.article>
            );
          })}
        </div>

        <p className="mt-12 text-center text-[13px] text-white/40">
          All prices are in Indian Rupees (INR).
        </p>
      </div>
    </section>
  );
}