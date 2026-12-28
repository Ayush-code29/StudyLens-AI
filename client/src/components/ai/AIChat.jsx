import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy, GraduationCap } from "lucide-react";

import AIMarkdown from "./AIMarkdown";

function Avatar() {
  return (
    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-black">
      <GraduationCap size={17} strokeWidth={1.8} />
    </span>
  );
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="mt-3 flex items-center gap-1.5 rounded-md py-1 text-xs text-white/40 outline-none transition hover:text-white focus-visible:ring-2 focus-visible:ring-white/60"
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function Thinking() {
  return (
    <div className="flex items-center gap-1.5 py-3" role="status" aria-label="StudyLens is thinking">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-white/60"
          animate={{ opacity: [0.25, 1, 0.25], y: [0, -3, 0] }}
          transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </div>
  );
}

export default function AIChat({ messages, thinking }) {
  const reduceMotion = useReducedMotion();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-9 px-4 py-8 sm:px-6">
      {messages.map((message) => {
        const user = message.role === "user";

        return (
          <motion.div
            key={message.id}
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className={`flex gap-3.5 ${user ? "justify-end" : ""}`}
          >
            {!user && <Avatar />}

            <div className={`min-w-0 ${user ? "max-w-[85%] rounded-2xl rounded-br-md bg-white/[0.08] px-4 py-3" : "flex-1"}`}>
              {!user && !message.error ? (
                <AIMarkdown content={message.content} streaming={message.streaming} />
              ) : (
              <div
                className={`prose prose-invert max-w-none text-[15px] leading-7 prose-p:my-2 prose-headings:font-medium prose-headings:tracking-tight prose-headings:text-white prose-strong:text-white prose-code:rounded prose-code:bg-white/10 prose-code:px-1.5 prose-code:py-0.5 prose-code:before:content-none prose-code:after:content-none prose-pre:rounded-xl prose-pre:border prose-pre:border-white/10 prose-pre:bg-[#111] prose-li:my-1 prose-a:text-white prose-a:underline-offset-4 ${
                  message.error ? "text-red-300" : user ? "text-white" : "text-white/80"
                }`}
              >
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
              </div>
              )}

              {!user && !message.error && !message.streaming && <CopyButton text={message.content} />}
            </div>
          </motion.div>
        );
      })}

      {thinking && (
        <div className="flex gap-3.5">
          <Avatar />
          <Thinking />
        </div>
      )}
    </div>
  );
}