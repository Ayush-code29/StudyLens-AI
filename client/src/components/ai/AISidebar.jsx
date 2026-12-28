import { GraduationCap, Plus, X } from "lucide-react";

import { MODES } from "./AIModeSelector";

export default function AISidebar({ open, onClose, onNewChat, chats, activeId, onSelect }) {
  const history = chats.filter((chat) => chat.conversationId || chat.messages.length > 0);

  return (
    <>
      {/* Mobile backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/70 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        aria-label="Conversations"
        className={`fixed inset-y-0 left-0 z-50 w-[280px] overflow-hidden border-r border-white/[0.07] bg-[#0A0A0A] transition-all duration-300 ease-out lg:static lg:z-0 ${
          open ? "translate-x-0 lg:w-[280px]" : "-translate-x-full lg:w-0 lg:translate-x-0 lg:border-r-0"
        }`}
      >
        <div className="flex h-full w-[280px] flex-col">
          <div className="flex h-16 items-center justify-between px-4">
            <a href="/" className="flex items-center gap-2.5 outline-none focus-visible:ring-2 focus-visible:ring-white/60">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-black">
                <GraduationCap size={18} strokeWidth={1.8} />
              </span>
              <span className="text-[15px] font-medium tracking-tight">StudyLens</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="rounded-lg p-2 text-white/50 transition hover:bg-white/10 hover:text-white lg:hidden"
            >
              <X size={17} />
            </button>
          </div>

          <div className="px-3 pb-3">
            <button
              type="button"
              onClick={onNewChat}
              className="flex w-full items-center gap-2.5 rounded-xl border border-white/10 px-3 py-2.5 text-[13px] text-white/85 outline-none transition hover:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <Plus size={16} />
              New conversation
            </button>
          </div>

          <p className="px-5 pb-2 pt-3 text-xs text-white/35">Recent</p>

          <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
            {history.length === 0 && (
              <p className="px-2 py-3 text-[13px] leading-6 text-white/35">
                Your conversations will appear here once you start learning.
              </p>
            )}

            {history.map((chat) => {
              const Icon = MODES.find((m) => m.id === chat.mode).icon;
              const active = chat.id === activeId;

              return (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => onSelect(chat.id)}
                  aria-current={active ? "true" : undefined}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] outline-none transition focus-visible:ring-2 focus-visible:ring-white/60 ${
                    active ? "bg-white/[0.08] text-white" : "text-white/55 hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  <Icon size={15} strokeWidth={1.8} className="shrink-0 opacity-70" />
                  <span className="truncate">{chat.title}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
}