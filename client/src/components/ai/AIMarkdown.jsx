import { memo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";

function CodeBlock({ node, children }) {
  const ref = useRef(null);
  const [copied, setCopied] = useState(false);
  const className = node?.children?.[0]?.properties?.className?.[0] || "";
  const language = className.replace("language-", "") || "code";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ref.current.textContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div className="my-5 overflow-hidden rounded-xl border border-white/10 bg-[#111]">
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.04] py-1.5 pl-4 pr-2 text-xs text-white/45">
        <span>{language}</span>
        <button type="button" onClick={copy} className="flex items-center gap-1.5 rounded-md px-2 py-1 transition hover:bg-white/10 hover:text-white">
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? "Copied" : "Copy code"}
        </button>
      </div>
      <pre ref={ref} className="overflow-x-auto p-4 text-[13px] leading-6 text-white/90 [&>code]:border-0 [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-[13px]">
        {children}
      </pre>
    </div>
  );
}

// Builds an element with fixed classes (react-markdown's "node" prop is dropped).
const styled = (Tag, className) =>
  function Styled({ node, className: extra = "", ...props }) {
    return <Tag {...props} className={`${className} ${extra}`} />;
  };

const components = {
  h1: styled("h1", "mb-4 mt-8 text-2xl font-semibold tracking-tight text-white"),
  h2: styled("h2", "mb-3 mt-8 border-b border-white/10 pb-2 text-xl font-semibold tracking-tight text-white"),
  h3: styled("h3", "mb-2 mt-6 text-[17px] font-semibold text-white"),
  h4: styled("h4", "mb-2 mt-5 font-semibold text-white"),
  p: styled("p", "my-3"),
  strong: styled("strong", "font-semibold text-white"),
  ul: styled("ul", "my-3 list-disc space-y-2 pl-6 marker:text-white/40"),
  ol: styled("ol", "my-3 list-decimal space-y-2 pl-6 marker:font-medium marker:text-white/60"),
  li: styled("li", "pl-1.5 [&>p]:my-1"),
  blockquote: styled("blockquote", "my-5 rounded-r-xl border-l-2 border-white/60 bg-white/[0.05] px-4 py-1 text-white/90"),
  hr: styled("hr", "my-7 border-white/10"),
  code: styled("code", "rounded-md border border-white/10 bg-white/[0.08] px-1.5 py-0.5 font-mono text-[0.88em] text-white [overflow-wrap:anywhere]"),
  pre: CodeBlock,
  a: ({ node, ...props }) => (
    <a {...props} target="_blank" rel="noreferrer" className="text-white underline decoration-white/40 underline-offset-4 hover:decoration-white" />
  ),
  table: ({ node, ...props }) => (
    <div className="my-5 overflow-x-auto rounded-xl border border-white/10">
      <table {...props} className="w-full border-collapse text-left text-sm" />
    </div>
  ),
  th: styled("th", "border-b border-white/10 bg-white/[0.06] px-4 py-2.5 font-semibold text-white"),
  td: styled("td", "border-b border-white/[0.06] px-4 py-2.5 align-top"),
};

// Blinking cursor after the last line while the answer streams in.
const cursor =
  "[&>p:last-child]:after:ml-1 [&>p:last-child]:after:animate-pulse [&>p:last-child]:after:content-['▍'] [&>:is(ul,ol):last-child>li:last-child]:after:ml-1 [&>:is(ul,ol):last-child>li:last-child]:after:animate-pulse [&>:is(ul,ol):last-child>li:last-child]:after:content-['▍']";

// memo: finished answers are not re-parsed while a new one streams.
export default memo(function AIMarkdown({ content, streaming }) {
  return (
    <div className={`text-[15.5px] leading-[1.8] text-white/80 [overflow-wrap:break-word] [&>:first-child]:mt-0 [&>:last-child]:mb-0 ${streaming ? cursor : ""}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
});