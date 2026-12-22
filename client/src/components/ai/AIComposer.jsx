import { useEffect, useRef, useState } from "react";
import { ArrowUp, FileText, Link2, Paperclip, X } from "lucide-react";

import { YouTubeIcon } from "./AIModeSelector";

const placeholders = {
  study: "Ask anything about your studies…",
  pdf: "Ask a question about your PDF…",
  youtube: "Ask something about this lecture…",
};

const YOUTUBE_URL = /^(https?:\/\/)?(www\.|m\.)?(youtube\.com|youtu\.be)\/\S+/i;

export default function AIComposer({ value, onChange, onSend, mode, source, onSourceChange, disabled }) {
  const textareaRef = useRef(null);
  const fileRef = useRef(null);
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState("");

  const needsSource = mode !== "study" && !source;
  const canSend = value.trim().length > 0 && !disabled && !needsSource;

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [value]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (canSend) onSend();
    }
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    onSourceChange({ type: "pdf", name: file.name, detail: `${(file.size / 1024 / 1024).toFixed(1)} MB`, file });
  };

  const addLink = (e) => {
    e.preventDefault();
    const url = link.trim();
    if (!YOUTUBE_URL.test(url)) {
      setLinkError("Enter a valid YouTube link.");
      return;
    }
    onSourceChange({ type: "youtube", name: url.replace(/^https?:\/\/(www\.)?/, ""), url });
    setLink("");
    setLinkError("");
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-4 sm:px-6">
      <div className="rounded-2xl border border-white/[0.12] bg-[#111] shadow-[0_20px_60px_rgba(0,0,0,0.4)] transition-colors focus-within:border-white/30">
        {/* Source: attached file or link */}
        {source && (
          <div className="px-3 pt-3">
            <span className="inline-flex max-w-full items-center gap-2.5 rounded-lg border border-white/10 bg-white/[0.04] py-1.5 pl-2.5 pr-1.5 text-[13px] text-white/80">
              {source.type === "pdf" ? <FileText size={15} className="shrink-0" /> : <YouTubeIcon size={15} className="shrink-0" />}
              <span className="truncate">{source.name}</span>
              {source.detail && <span className="shrink-0 text-xs text-white/35">{source.detail}</span>}
              <button
                type="button"
                onClick={() => onSourceChange(null)}
                aria-label="Remove source"
                className="rounded-md p-1 text-white/40 transition hover:bg-white/10 hover:text-white"
              >
                <X size={13} />
              </button>
            </span>
          </div>
        )}

        {mode === "youtube" && !source && (
          <form onSubmit={addLink} className="px-3 pt-3">
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] py-1 pl-3 pr-1 focus-within:border-white/25">
              <Link2 size={15} className="shrink-0 text-white/40" />
              <input
                value={link}
                onChange={(e) => {
                  setLink(e.target.value);
                  setLinkError("");
                }}
                placeholder="Paste a YouTube lecture link"
                aria-label="YouTube link"
                className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-white outline-none placeholder:text-white/30"
              />
              <button
                type="submit"
                disabled={!link.trim()}
                className="rounded-md bg-white px-3 py-1.5 text-xs font-medium text-black transition hover:bg-white/85 disabled:opacity-30"
              >
                Add
              </button>
            </div>
            {linkError && <p className="mt-2 text-xs text-red-300">{linkError}</p>}
          </form>
        )}

        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          disabled={needsSource}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Message"
          placeholder={needsSource ? (mode === "pdf" ? "Attach a PDF to get started" : "Add a YouTube link to get started") : placeholders[mode]}
          className="block max-h-[168px] min-h-[52px] w-full resize-none bg-transparent px-4 py-3.5 text-[15px] leading-6 text-white outline-none placeholder:text-white/30 disabled:cursor-not-allowed"
        />

        <div className="flex items-center justify-between px-2.5 pb-2.5">
          {mode === "pdf" ? (
            <>
              <input ref={fileRef} type="file" accept="application/pdf,.pdf" onChange={handleFile} className="hidden" />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-white/55 outline-none transition hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <Paperclip size={16} />
                {source ? "Replace PDF" : "Attach PDF"}
              </button>
            </>
          ) : (
            <span className="px-2.5 text-xs text-white/30">Shift + Enter for a new line</span>
          )}

          <button
            type="button"
            onClick={() => canSend && onSend()}
            disabled={!canSend}
            aria-label="Send message"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black outline-none transition hover:scale-105 focus-visible:ring-2 focus-visible:ring-white/60 disabled:scale-100 disabled:opacity-20"
          >
            <ArrowUp size={18} strokeWidth={2.2} />
          </button>
        </div>
      </div>

      <p className="mt-3 text-center text-xs text-white/30">StudyLens can make mistakes. Verify important information.</p>
    </div>
  );
}