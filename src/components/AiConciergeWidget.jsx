import React, { useState, useRef, useEffect } from "react";
import gsap from "gsap";
import { Sparkles, X, Send, ArrowUpRight } from "lucide-react";
import { apiRequest } from "../utils/api.js";
import { useAuth } from "../context/AuthContext.jsx";

export function AiConciergeWidget({ isOpen, onToggle, onBookService }) {
  const { lang } = useAuth();
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "model",
      text:
        lang === "ur"
          ? "السلام علیکم! میں سہولت AI مشیر ہوں۔ گھر کی مرمت، ڈاکٹر وزٹ، بل ادائیگی یا ہوم ٹیوشن کے بارے میں پوچھیں۔"
          : "Assalam-o-Alaikum! Ask me for AC repair, at-home doctors, utility bill errands, or O/A Level tutors across Lahore, Karachi, and Islamabad.",
      suggestedServices: [],
    },
  ]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const panelRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!isOpen || !panelRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      panelRef.current,
      { y: 20, opacity: 0, scale: 0.97 },
      { y: 0, opacity: 1, scale: 1, duration: 0.25, ease: "power3.out", clearProps: "transform,opacity" }
    );
  }, [isOpen]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, sending]);

  async function sendMessage(text) {
    const clean = text.trim();
    if (!clean || sending) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      text: clean,
      suggestedServices: [],
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setDraft("");
    setSending(true);

    try {
      const res = await apiRequest("/ai/chat", {
        method: "POST",
        body: {
          message: clean,
          lang,
          history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
        },
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: "model",
          text: res.reply,
          suggestedServices: res.suggestedServices || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "model",
          text: err.message || "Could not reach Sahulat AI Concierge right now.",
          suggestedServices: [],
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  const quickPrompts =
    lang === "ur"
      ? ["لاہور میں اے سی سروس کی قیمت؟", "گھر پر ڈاکٹر وزٹ درکار ہے"]
      : ["AC repair cost in Gulberg Lahore?", "Need an O-Level Math tutor"];

  return (
    <div className="fixed bottom-4 right-4 z-40 no-print">
      {isOpen ? (
        <div
          ref={panelRef}
          className="w-[calc(100vw-2rem)] sm:w-96 h-[470px] max-h-[80vh] bg-white border border-gray-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="px-4 py-3.5 bg-gray-100 border-b border-gray-200 text-gray-900 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-gray-700" />
              </div>
              <div>
                <h3 className="font-display font-bold text-sm leading-tight">
                  {lang === "ur" ? "سہولت AI مشیر" : "Sahulat AI Concierge"}
                </h3>
                <p className="text-[11px] text-gray-500">
                  {lang === "ur" ? "لائیو سروسز اور قیمتیں" : "Live catalog & Rs. guidance"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggle}
              aria-label="Close AI Concierge"
              className="p-1.5 text-gray-500 hover:text-gray-900 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  dir={lang === "ur" ? "rtl" : "ltr"}
                  className={`max-w-[86%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === "user"
                      ? "bg-gray-700 text-white"
                      : m.isError
                      ? "bg-gray-200 border border-gray-300 text-gray-900"
                      : "bg-white border border-gray-200 text-gray-800"
                  }`}
                >
                  {m.text}
                </div>

                {m.suggestedServices?.length > 0 && (
                  <div className="mt-2 space-y-1.5 w-full max-w-[90%]">
                    {m.suggestedServices.map((svc) => (
                      <div
                        key={svc._id}
                        className="bg-white border border-gray-200 rounded-lg p-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 truncate">{svc.title}</p>
                          <p className="text-[11px] text-gray-500 font-mono-tabular">
                            {svc.area} · Rs.{" "}
                            {(Number(svc.basePrice) + Number(svc.platformFee || 150)).toLocaleString()}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onBookService?.(svc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-md shrink-0 cursor-pointer"
                        >
                          Book
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="bg-white border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-500 w-fit">
                Thinking...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="px-3 pt-2 pb-1 bg-white border-t border-gray-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {quickPrompts.map((p) => (
              <button
                key={p}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(p)}
                className="px-2.5 py-1 text-[11px] font-medium bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-200 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(draft);
            }}
            className="p-3 bg-white flex items-center gap-2"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={lang === "ur" ? "سوال لکھیں..." : "Ask Sahulat AI..."}
              className="flex-1 px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-gray-700"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              aria-label="Send AI prompt"
              className="p-2 bg-gray-700 hover:bg-gray-800 text-white rounded-lg disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 border border-gray-600 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5 cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>{lang === "ur" ? "سہولت AI" : "Sahulat AI"}</span>
        </button>
      )}
    </div>
  );
}
