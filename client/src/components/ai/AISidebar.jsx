import { useEffect, useState } from "react";
import { GraduationCap, Plus, Trash2, X } from "lucide-react";

import { MODES } from "./AIModeSelector";

export default function AISidebar({ open, onClose, onNewChat, chats, activeId, onSelect, onDelete, busyId }) {
  const [target, setTarget] = useState(null); // chat waiting for delete confirmation
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const cancel = () => {
    if (deleting) return;
    setTarget(null);
    setError("");
  };

  const confirmDelete = async () => {
    setDeleting(true);
    setError("");
    try {
      await onDelete(target);
      setTarget(null);
    } catch (err) {
      setError(err.message || "Couldn't delete. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    if (!target) return;
    const onKey = (e) => e.key === "Escape" && cancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [target, deleting]);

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
                <div key={chat.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => onSelect(chat.id)}
                    aria-current={active ? "true" : undefined}
                    className={`flex w-full items-center gap-3 rounded-lg py-2.5 pl-3 pr-10 text-left text-[13px] outline-none transition focus-visible:ring-2 focus-visible:ring-white/60 ${
                      active ? "bg-white/[0.08] text-white" : "text-white/55 hover:bg-white/[0.05] hover:text-white"
                    }`}
                  >
                    <Icon size={15} strokeWidth={1.8} className="shrink-0 opacity-70" />
                    <span className="truncate">{chat.title}</span>
                  </button>
                  {/* Always visible on touch screens, shown on hover on desktop */}
                  <button
                    type="button"
                    onClick={() => setTarget(chat)}
                    disabled={chat.id === busyId}
                    aria-label={`Delete ${chat.title}`}
                    title="Delete"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-white/40 outline-none transition hover:bg-white/10 hover:text-red-400 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white/60 disabled:hidden lg:opacity-0 lg:group-hover:opacity-100"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </nav>
        </div>
      </aside>

      {target && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4" onClick={cancel}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#141414] p-5"
          >
            <h2 id="delete-title" className="text-base font-medium text-white">Delete conversation?</h2>
            <p className="mt-2 text-sm leading-6 text-white/55 [overflow-wrap:anywhere]">
              This will permanently delete “{target.title}”.
            </p>
            {error && <p className="mt-2 text-sm text-red-300">{error}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" autoFocus onClick={cancel} disabled={deleting} className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10 disabled:opacity-40">
                Cancel
              </button>
              <button type="button" onClick={confirmDelete} disabled={deleting} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-500 disabled:opacity-50">
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}