"use client";

import { useEffect, useRef, useState } from "react";
import { Crown, MessageCircle, Send, X, Sparkles } from "lucide-react";

type Msg = { role: "user" | "assistant"; content: string };

const GREETING: Msg = {
  role: "assistant",
  content:
    "Welcome to Abbeyshow Outfit! I am Crown, your concierge. Ask me about prices, sizes, delivery, custom orders or tracking your outfit.",
};

const QUICK_CHIPS = [
  "How much are your signature shirts?",
  "How do I track my order?",
  "How long does a custom agbada take?",
  "Where is your shop?",
];

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([GREETING]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [teaser, setTeaser] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setTeaser(true), 6000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy, open]);

  async function send(text?: string) {
    const content = (text ?? input).trim();
    if (!content || busy) return;
    const next: Msg[] = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.filter((m) => m !== GREETING) }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            data.reply ||
            data.error ||
            "I could not reach the studio just now. Please WhatsApp us on +234 703 318 5865 and we will respond quickly.",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Network hiccup. Please try again, or WhatsApp us on +234 703 318 5865." },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {/* teaser bubble */}
      {!open && teaser && (
        <div className="fixed bottom-[142px] right-5 z-[60] hidden max-w-[240px] cursor-pointer rounded-2xl rounded-br-sm border border-gold-500/30 bg-ink-850 px-4 py-3 text-xs leading-relaxed text-white/80 shadow-gold sm:block lg:bottom-[104px]" onClick={() => { setOpen(true); setTeaser(false); }}>
          <span className="font-semibold text-gold-300">Need help?</span> Ask Crown, our AI concierge, anything about outfits and orders.
        </div>
      )}

      {/* chat panel */}
      {open && (
        <div className="fixed bottom-[142px] right-4 z-[60] flex h-[min(520px,60vh)] w-[calc(100vw-32px)] max-w-[380px] flex-col overflow-hidden rounded-2xl border border-gold-500/30 bg-ink-950 shadow-gold sm:right-5 lg:bottom-[104px]">
          {/* header */}
          <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-royal-700/40 to-transparent px-4 py-3.5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold-500/40 bg-gold-500/15 text-gold-400">
                <Crown size={17} />
              </span>
              <div>
                <p className="font-serif text-sm font-bold text-ivory">Crown Concierge</p>
                <p className="flex items-center gap-1 text-[10px] text-white/45">
                  <Sparkles size={10} className="text-gold-400" /> AI concierge · replies instantly
                </p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close chat" className="rounded-lg p-1.5 text-white/50 transition hover:bg-white/10 hover:text-ivory">
              <X size={16} />
            </button>
          </div>

          {/* messages */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                    m.role === "user"
                      ? "rounded-br-sm bg-gold-500 text-ink-950"
                      : "rounded-bl-sm border border-white/10 bg-ink-850 text-white/85"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex justify-start">
                <div className="flex gap-1 rounded-2xl rounded-bl-sm border border-white/10 bg-ink-850 px-4 py-3">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold-400" style={{ animationDelay: "0ms" }} />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold-400" style={{ animationDelay: "150ms" }} />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold-400" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            )}
          </div>

          {/* quick chips */}
          <div className="flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
            {QUICK_CHIPS.map((c) => (
              <button
                key={c}
                onClick={() => send(c)}
                disabled={busy}
                className="shrink-0 rounded-full border border-gold-500/30 bg-gold-500/10 px-3 py-1.5 text-[11px] text-gold-300 transition hover:border-gold-400 hover:bg-gold-500/20 disabled:opacity-40"
              >
                {c}
              </button>
            ))}
          </div>

          {/* input */}
          <form
            onSubmit={(e) => { e.preventDefault(); send(); }}
            className="flex items-center gap-2 border-t border-white/10 bg-ink-900 px-3 py-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about outfits, prices, delivery..."
              className="input py-2 text-[13px]"
              maxLength={500}
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="btn-gold btn-sm shrink-0 !px-3 !py-2.5"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      )}

      {/* WhatsApp floating button, anchored on the LEFT side */}
      <a
        href="https://wa.me/2347033185865?text=Hello%20Abbeyshow%20Outfit!%20I%20would%20like%20to%20enquire%20about%20an%20outfit."
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Abbeyshow Outfit on WhatsApp"
        title="Chat with us on WhatsApp"
        className="group fixed bottom-[76px] left-4 z-[60] flex h-[52px] w-[52px] items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-110 lg:bottom-5 lg:left-5"
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12.04 2a9.9 9.9 0 0 0-8.42 15.1L2 22l5.05-1.32A9.9 9.9 0 1 0 12.04 2zm0 18.03a8.1 8.1 0 0 1-4.13-1.13l-.3-.18-3 .79.8-2.93-.2-.3a8.12 8.12 0 1 1 6.83 3.75zm4.46-6.08c-.24-.12-1.44-.71-1.66-.79-.22-.08-.38-.12-.55.12-.16.24-.63.79-.77.95-.14.16-.28.18-.53.06a6.65 6.65 0 0 1-3.32-2.9c-.25-.43.25-.4.72-1.33.08-.16.04-.3-.02-.42-.06-.12-.55-1.32-.75-1.81-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.42.06-.65.3-.22.24-.85.83-.85 2.03s.87 2.35.99 2.51c.12.16 1.71 2.62 4.15 3.67.58.25 1.03.4 1.38.51.58.19 1.11.16 1.53.1.47-.07 1.44-.59 1.64-1.16.2-.57.2-1.05.14-1.16-.06-.11-.22-.17-.46-.29z" />
        </svg>
        <span className="absolute left-full ml-3 hidden whitespace-nowrap rounded-lg border border-white/10 bg-ink-850 px-3 py-1.5 text-xs text-white/80 group-hover:block">
          Chat on WhatsApp
        </span>
      </a>

      {/* AI concierge floating button, anchored on the RIGHT side */}
      <div className="fixed bottom-[76px] right-4 z-[60] flex flex-col items-center lg:bottom-5 lg:right-5">
        <button
          onClick={() => { setOpen((v) => !v); setTeaser(false); }}
          aria-label={open ? "Close AI concierge chat" : "Chat with our AI concierge"}
          title="AI Concierge"
          className="relative flex h-[58px] w-[58px] items-center justify-center rounded-full bg-gradient-to-b from-gold-400 to-gold-600 text-ink-950 shadow-gold transition hover:scale-110"
        >
          {open ? <X size={24} /> : <MessageCircle size={26} />}
          {!open && <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-royal-500 opacity-75" /><span className="relative inline-flex h-4 w-4 rounded-full border-2 border-ink-950 bg-royal-500" /></span>}
        </button>
      </div>
    </>
  );
}
