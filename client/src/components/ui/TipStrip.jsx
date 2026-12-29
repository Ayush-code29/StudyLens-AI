import { useState } from "react";
import { useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { X } from "lucide-react";

// Set these in client/.env
const UPI_ID = import.meta.env.VITE_UPI_ID;
const UPI_NAME = import.meta.env.VITE_UPI_NAME || "StudyLens Developer";

const TIPS = [
  { amount: 10, emoji: "🍵", label: "Chai", color: "from-amber-300 to-orange-400" },
  { amount: 20, emoji: "☕", label: "Coffee", color: "from-orange-300 to-rose-400" },
  { amount: 30, emoji: "🌯", label: "Shawarma roll", color: "from-lime-300 to-emerald-400" },
];

const upiLink = (amount) =>
  `upi://pay?${new URLSearchParams({ pa: UPI_ID, pn: UPI_NAME, am: String(amount), cu: "INR", tn: "Tip for StudyLens" })
    .toString()
    .replace(/\+/g, "%20")}`;

export default function TipStrip() {
  const { pathname } = useLocation();
  if (pathname !== "/") return null; // sirf home page par
  return <Strip compact={false} />;
}

function Strip({ compact }) {
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(!compact); // closed on /ai so it never covers the chat box
  const [tip, setTip] = useState(null);
  const [custom, setCustom] = useState(null); // null = custom input hidden
  const amount = Number(custom);
  const validCustom = Number.isInteger(amount) && amount >= 1 && amount <= 100000;

  const submitCustom = (e) => {
    e.preventDefault();
    if (validCustom) setTip({ amount, emoji: "🎉", label: "Your tip" });
  };

  const close = () => {
    setOpen(false);
    setTip(null);
    setCustom(null);
  };

  const place = compact ? "right-3 top-36 sm:top-20 items-end" : "inset-x-3 bottom-4 items-center";

  return (
    <div className={`pointer-events-none fixed z-[60] flex flex-col gap-3 text-white ${place}`}>
      {!open ? (
        <motion.button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Tip the developer"
          animate={reduceMotion ? undefined : { rotate: [0, -12, 12, -6, 0] }}
          transition={{ duration: 0.8, repeat: Infinity, repeatDelay: 5 }}
          className={`pointer-events-auto flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-rose-400 text-2xl shadow-lg ${compact ? "" : "self-end"}`}
        >
          ☕
        </motion.button>
      ) : (
        <>
          <AnimatePresence>
            {tip && (
              <motion.div
                role="dialog"
                aria-label="Pay your tip"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className={`pointer-events-auto relative max-h-[60dvh] w-64 overflow-y-auto rounded-3xl border border-white/15 bg-[#141414] p-5 text-center shadow-2xl ${compact ? "order-last" : ""}`}
              >
                <button type="button" onClick={() => setTip(null)} aria-label="Close payment" className="absolute right-3 top-3 text-white/50 hover:text-white">
                  <X size={16} />
                </button>
                <p className="text-3xl">{tip.emoji}</p>
                <p className="mt-1 font-semibold">
                  {tip.label} · ₹{tip.amount}
                </p>
                {UPI_ID ? (
                  <>
                    <div className="mx-auto mt-3 w-fit rounded-xl bg-white p-3">
                      <QRCodeSVG value={upiLink(tip.amount)} size={150} />
                    </div>
                    <p className="mt-3 text-xs text-white/50">Scan with any UPI app</p>
                    <a href={upiLink(tip.amount)} className="mt-3 block rounded-full bg-white py-2 text-sm font-semibold text-black sm:hidden">
                      Open UPI app
                    </a>
                    <p className="mt-2 break-all text-xs text-white/40">{UPI_ID}</p>
                  </>
                ) : (
                  <p className="mt-3 text-sm text-white/60">Tips aren’t set up yet.</p>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            initial={reduceMotion ? false : { y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="pointer-events-auto max-w-full rounded-3xl bg-gradient-to-r from-amber-300 via-rose-400 to-fuchsia-500 p-[2px] shadow-[0_12px_40px_rgba(244,114,182,0.3)]"
          >
            <div className="flex flex-wrap items-center justify-center gap-2 rounded-[22px] bg-[#101010] px-3 py-2.5">
              <span className="px-1 text-sm font-semibold">Fuel the developer ⚡</span>
              {TIPS.map((t) => (
                <motion.button
                  key={t.amount}
                  type="button"
                  whileHover={reduceMotion ? undefined : { y: -4, rotate: -3 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => setTip(t)}
                  title={t.label}
                  className={`rounded-full bg-gradient-to-br ${t.color} px-3 py-1.5 text-[13px] font-bold text-black`}
                >
                  {t.emoji} {t.label} ₹{t.amount}
                </motion.button>
              ))}
              {custom === null ? (
                <button type="button" onClick={() => setCustom("")} className="rounded-full border border-dashed border-white/40 px-3 py-1.5 text-[13px] font-bold transition hover:bg-white/10">
                  ✨ Custom
                </button>
              ) : (
                <form onSubmit={submitCustom} className="flex items-center gap-1 rounded-full border border-white/30 py-0.5 pl-3 pr-1 text-[13px]">
                  ₹
                  <input
                    autoFocus
                    type="number"
                    min="1"
                    max="100000"
                    value={custom}
                    onChange={(e) => setCustom(e.target.value)}
                    aria-label="Custom tip amount in rupees"
                    placeholder="50"
                    className="w-16 bg-transparent py-1 outline-none"
                  />
                  <button type="submit" disabled={!validCustom} className="rounded-full bg-white px-3 py-1 font-bold text-black disabled:opacity-30">
                    Go
                  </button>
                </form>
              )}
              <button type="button" onClick={close} aria-label="Hide tip strip" className="rounded-full p-1 text-white/50 hover:text-white">
                <X size={16} />
              </button>
            </div>
          </motion.div>
        </>
      )}
    </div>
  );
}