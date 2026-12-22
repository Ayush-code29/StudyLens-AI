import { PanelLeft, Plus } from "lucide-react";

import AIModeSelector from "./AIModeSelector";

export default function AIHeader({ onToggleSidebar, onNewChat, mode, onModeChange }) {
  return (
    <>
      <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-white/[0.07] px-3 sm:px-5">
        <div className="flex flex-1 items-center">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle sidebar"
            className="rounded-lg p-2 text-white/55 outline-none transition hover:bg-white/[0.07] hover:text-white focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <PanelLeft size={19} />
          </button>
        </div>

        {/* Tablet and desktop: centered in the header */}
        <div className="hidden sm:block">
          <AIModeSelector mode={mode} setMode={onModeChange} />
        </div>

        <div className="flex flex-1 justify-end">
          <button
            type="button"
            onClick={onNewChat}
            aria-label="New chat"
            className="flex items-center gap-2 rounded-lg border border-white/10 p-2 text-[13px] text-white/70 outline-none transition hover:bg-white/[0.07] hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 sm:px-3"
          >
            <Plus size={16} />
            <span className="hidden sm:inline">New chat</span>
          </button>
        </div>
      </header>

      {/* Mobile: its own row so it always has room */}
      <div className="flex shrink-0 justify-center border-b border-white/[0.07] px-3 py-3 sm:hidden">
        <AIModeSelector mode={mode} setMode={onModeChange} />
      </div>
    </>
  );
}