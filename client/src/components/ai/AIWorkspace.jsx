import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useSearchParams } from "react-router-dom";
import { ArrowUpRight, BookOpen, FileText } from "lucide-react";

import AIHeader from "./AIHeader";
import AISidebar from "./AISidebar";
import AIChat from "./AIChat";
import AIComposer from "./AIComposer";
import { YouTubeIcon } from "./AIModeSelector";
import { api, streamApi } from "../../lib/api";
import { createTypewriter } from "../../lib/typewriter";

const ease = [0.22, 1, 0.36, 1];

const welcomeContent = {
  study: {
    icon: BookOpen,
    title: "What would you like to learn?",
    description: "Ask anything. Understand complex concepts, explore new topics, and learn at your own pace.",
    suggestions: [
      "Explain DSA from basics",
      "How does the JavaScript event loop work?",
      "Teach me system design",
      "Explain machine learning",
    ],
  },
  pdf: {
    icon: FileText,
    title: "Understand your documents",
    description: "Attach a PDF and let StudyLens help you understand, summarize, and explore its contents.",
    suggestions: [
      "Summarize my document",
      "Explain important concepts",
      "Generate questions from my PDF",
      "Create revision notes",
    ],
  },
  youtube: {
    icon: YouTubeIcon,
    title: "Learn from any lecture",
    description: "Add a YouTube lecture link and turn lengthy videos into understandable learning material.",
    suggestions: [
      "Summarize this lecture",
      "Explain the difficult topics",
      "Generate notes from this lecture",
      "Create questions from this video",
    ],
  },
};

let counter = 0;
const uid = () => `${Date.now()}-${counter++}`;
const createChat = (mode) => ({ id: uid(), mode, title: "New chat", messages: [], source: null });

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function createAsset(source) {
  if (source.type === "youtube") {
    const url = /^https?:/i.test(source.url) ? source.url : `https://${source.url}`;
    return api("/assets/youtube", { method: "POST", body: { url } });
  }
  const form = new FormData();
  form.append("file", source.file);
  return api("/assets/pdf", { method: "POST", body: form });
}

// Poll until the background worker finishes (up to about an hour).
async function waitForAsset(id) {
  for (let i = 0; i < 720; i++) {
    const asset = await api(`/assets/${id}`);
    if (asset.status === "COMPLETED") return;
    if (asset.status === "FAILED") {
      throw Object.assign(new Error(asset.errorMessage || "Processing failed."), { assetFailed: true });
    }
    await wait(5000);
  }
  throw new Error("Still processing. Send your question again later.");
}

export default function AIWorkspace() {
  const reduceMotion = useReducedMotion();
  const [params] = useSearchParams();
  // /ai?mode=pdf opens the PDF tab (used by the home page cards).
  const [chats, setChats] = useState(() => {
    const mode = params.get("mode");
    return [createChat(Object.hasOwn(welcomeContent, mode) ? mode : "study")];
  });
  const [activeId, setActiveId] = useState(() => chats[0].id);
  const [input, setInput] = useState("");
  const [busyChatId, setBusyChatId] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window !== "undefined" && window.innerWidth >= 1024);
  const endRef = useRef(null);
  const scrollRef = useRef(null);
  const abortRef = useRef(null);

  const active = chats.find((chat) => chat.id === activeId) ?? chats[0];
  const welcome = welcomeContent[active.mode];
  const needsSource = active.mode !== "study" && !active.source;
  const busy = busyChatId !== null;
  const lastMessage = active.messages[active.messages.length - 1];
  // Dots show only until the first word arrives.
  const thinking = busyChatId === active.id && lastMessage?.role === "user";
  const streamedText = lastMessage?.streaming ? lastMessage.content : "";
  const closeOnMobile = () => window.innerWidth < 1024 && setSidebarOpen(false);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "end" });
  }, [active.messages.length, thinking, reduceMotion]);

  // Follow the answer as it grows, unless the user has scrolled up.
  useEffect(() => {
    const el = scrollRef.current;
    if (el && streamedText && el.scrollHeight - el.scrollTop - el.clientHeight < 140) {
      el.scrollTop = el.scrollHeight;
    }
  }, [streamedText]);

  // Stop an in-progress answer if the user leaves the page.
  useEffect(() => () => abortRef.current?.abort(), []);

  const updateChat = (id, change) =>
    setChats((previous) => previous.map((chat) => (chat.id === id ? { ...chat, ...change(chat) } : chat)));

  const select = (id) => {
    setActiveId(id);
    setInput("");
    closeOnMobile();
  };

  /* Switching mode opens your latest chat in that mode, or starts one */
  const changeMode = (mode) => {
    if (mode === active.mode) return;
    const existing = chats.find((chat) => chat.mode === mode);
    if (existing) return select(existing.id);
    const fresh = createChat(mode);
    setChats((previous) => [fresh, ...previous]);
    select(fresh.id);
  };

  const newChat = () => {
    if (active.messages.length === 0 && !active.source) return closeOnMobile();
    const fresh = createChat(active.mode);
    setChats((previous) => [fresh, ...previous]);
    select(fresh.id);
  };

  const send = async (text) => {
    const content = (typeof text === "string" ? text : input).trim();
    if (!content || busy || needsSource) return;

    const chatId = active.id;
    const userMessage = { id: uid(), role: "user", content };
    const history = [...active.messages, userMessage];

    updateChat(chatId, (chat) => ({
      messages: history,
      title: chat.messages.length === 0 ? (content.length > 38 ? `${content.slice(0, 38)}…` : content) : chat.title,
    }));
    setInput("");
    setBusyChatId(chatId);

    const replyId = uid();
    // Creates the reply on the first word, then keeps updating it.
    const showReply = (text, streaming = true) =>
      updateChat(chatId, (chat) => {
        const reply = { id: replyId, role: "assistant", content: text, streaming };
        const exists = chat.messages.some((m) => m.id === replyId);
        return {
          messages: exists
            ? chat.messages.map((m) => (m.id === replyId ? reply : m))
            : [...chat.messages, reply],
        };
      });
    let answer = "";
    const typewriter = createTypewriter((text) => showReply(text));

    try {
      let assetId = active.assetId;
      if (active.mode !== "study") {
        if (!assetId) {
          assetId = (await createAsset(active.source)).id;
          updateChat(chatId, () => ({ assetId }));
        }
        await waitForAsset(assetId);
      }
      abortRef.current = new AbortController();
      await streamApi(
        active.mode === "study" ? "/chat/study/stream" : `/chat/assets/${assetId}/stream`,
        { message: content, ...(active.conversationId && { conversationId: active.conversationId }) },
        {
          signal: abortRef.current.signal,
          onEvent: (event) => {
            if (event.type === "meta") {
              updateChat(chatId, () => ({ conversationId: event.conversationId }));
            } else if (event.type === "delta") {
              answer += event.text;
              typewriter.push(event.text);
            }
          },
        }
      );
      await typewriter.drain();
      showReply(answer, false);
    } catch (error) {
      if (error.assetFailed) updateChat(chatId, () => ({ assetId: null }));
      // Keep whatever part of the answer already arrived.
      if (answer) {
        await typewriter.drain();
        showReply(answer, false);
      }
      updateChat(chatId, (chat) => ({
        messages: [...chat.messages, { id: uid(), role: "assistant", error: true, content: error.message || "Something went wrong. Please try again." }],
      }));
    } finally {
      setBusyChatId(null);
    }
  };

  const Icon = welcome.icon;

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#0A0A0A] text-[#EEEEEE]">
      <AISidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNewChat={newChat}
        chats={chats}
        activeId={active.id}
        onSelect={select}
      />

      <main className="relative flex min-w-0 flex-1 flex-col">
        <AIHeader
          onToggleSidebar={() => setSidebarOpen((open) => !open)}
          onNewChat={newChat}
          mode={active.mode}
          onModeChange={changeMode}
        />

        <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          {active.messages.length === 0 ? (
            <motion.div
              key={active.mode}
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease }}
              className="relative flex flex-1 flex-col items-center justify-center px-5 py-12"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-72"
                style={{ background: "radial-gradient(50% 100% at 50% 0%, rgba(255,255,255,0.06), transparent)" }}
              />

              <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
                <Icon size={24} strokeWidth={1.5} />
              </div>

              <h2 className="relative mt-7 max-w-2xl text-center text-3xl font-medium tracking-[-0.03em] sm:text-4xl">
                {welcome.title}
              </h2>
              <p className="relative mt-3 max-w-md text-center text-[15px] leading-7 text-white/50">{welcome.description}</p>

              <div className="relative mt-10 grid w-full max-w-2xl gap-3 sm:grid-cols-2">
                {welcome.suggestions.map((suggestion, i) => (
                  <motion.button
                    key={suggestion}
                    type="button"
                    disabled={needsSource || busy}
                    onClick={() => send(suggestion)}
                    initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.1 + i * 0.07, ease }}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-white/[0.09] bg-white/[0.02] px-4 py-3.5 text-left text-sm text-white/65 outline-none transition hover:border-white/25 hover:bg-white/[0.05] hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-white/[0.09] disabled:hover:bg-white/[0.02] disabled:hover:text-white/65"
                  >
                    {suggestion}
                    <ArrowUpRight size={15} className="shrink-0 opacity-0 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-70 group-disabled:hidden" />
                  </motion.button>
                ))}
              </div>

              {needsSource && (
                <p className="relative mt-6 text-sm text-white/40">
                  {active.mode === "pdf" ? "Attach a PDF below to begin." : "Add a YouTube link below to begin."}
                </p>
              )}
            </motion.div>
          ) : (
            <AIChat messages={active.messages} thinking={thinking} />
          )}

          <div ref={endRef} />
        </div>

        <AIComposer
          value={input}
          onChange={setInput}
          onSend={send}
          mode={active.mode}
          source={active.source}
          onSourceChange={(source) => updateChat(active.id, () => ({ source, assetId: null, conversationId: null }))}
          disabled={busy}
        />
      </main>
    </div>
  );
}