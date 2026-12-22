import { LayoutGroup, motion } from "framer-motion";
import { FileText, Sparkles } from "lucide-react";

export function YouTubeIcon({ size = 18, ...props }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1C24 15.9 24 12 24 12s0-3.9-.5-5.8Z" />
      <path d="m9.6 15.6 6.3-3.6-6.3-3.6v7.2Z" fill="#0A0A0A" />
    </svg>
  );
}

export const MODES = [
  { id: "study", label: "Study", icon: Sparkles },
  { id: "pdf", label: "PDF", icon: FileText },
  { id: "youtube", label: "YouTube", icon: YouTubeIcon },
];

export default function AIModeSelector({ mode, setMode }) {
  return (
    <LayoutGroup id="ai-mode">
      <div role="tablist" aria-label="Learning mode" className="flex rounded-xl border border-white/10 bg-white/[0.03] p-1">
        {MODES.map(({ id, label, icon: Icon }) => {
          const active = mode === id;

          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMode(id)}
              className={`relative flex items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white/60 sm:px-4 ${
                active ? "text-black" : "text-white/55 hover:text-white"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mode-pill"
                  className="absolute inset-0 rounded-lg bg-white"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <Icon size={15} strokeWidth={1.8} className="relative" />
              <span className="relative">{label}</span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}