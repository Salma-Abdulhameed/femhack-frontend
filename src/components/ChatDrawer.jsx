import React, { useEffect, useState, useRef } from "react";
import gsap from "gsap";
import { X, Send } from "lucide-react";
import { apiRequest } from "../utils/api.js";
import { useAuth } from "../context/AuthContext.jsx";

export function ChatDrawer({ booking, onClose, incomingMessages = [], onMessageSent }) {
  const { token, user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef(null);
  const drawerRef = useRef(null);

  useEffect(() => {
    if (!booking || !drawerRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      drawerRef.current,
      { x: 40, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.28, ease: "power3.out", clearProps: "transform,opacity" }
    );
  }, [booking]);

  useEffect(() => {
    if (!booking?._id || !token) return;
    let active = true;
    setLoading(true);
    apiRequest(`/chat/${booking._id}`, { token })
      .then((res) => {
        if (active) setMessages(res.messages || []);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load chat");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [booking?._id, token]);

  useEffect(() => {
    if (!incomingMessages || incomingMessages.length === 0) return;
    setMessages((prev) => {
      const seen = new Set(prev.map((m) => String(m._id)));
      const additions = incomingMessages.filter(
        (m) => String(m.bookingId) === String(booking?._id) && !seen.has(String(m._id))
      );
      return additions.length > 0 ? [...prev, ...additions] : prev;
    });
  }, [incomingMessages, booking?._id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  if (!booking) return null;

  async function handleSend(e) {
    e.preventDefault();
    if (!draft.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      const res = await apiRequest(`/chat/${booking._id}`, {
        method: "POST",
        token,
        body: { body: draft.trim() },
      });
      if (res?.message) {
        setMessages((prev) => [...prev, res.message]);
      }
      setDraft("");
      onMessageSent?.();
    } catch (err) {
      setError(err.message || "Could not send message");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-gray-900/45 backdrop-blur-xs flex justify-end">
      <div
        ref={drawerRef}
        className="bg-white border-l border-gray-200 w-full max-w-md h-full flex flex-col shadow-2xl"
      >
        <div className="px-5 py-4 bg-gray-100 border-b border-gray-200 text-gray-900 flex items-center justify-between">
          <div>
            <p className="text-xs font-mono-tabular text-gray-600 font-semibold">
              {booking.trackingNumber}
            </p>
            <h3 className="font-display font-bold text-base text-gray-900">
              {booking.serviceId?.title || booking.category}
            </h3>
            <p className="text-xs text-gray-500">
              {user?.role === "customer"
                ? `Provider: ${booking.providerId?.name || "Assigned Specialist"}`
                : `Customer: ${booking.customerId?.name || "Customer"}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat drawer"
            className="p-2 text-gray-500 hover:text-gray-900 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-gray-50">
          {loading ? (
            <div className="space-y-3">
              <div className="h-12 w-3/4 bg-gray-200 rounded-lg animate-pulse" />
              <div className="h-12 w-2/3 ml-auto bg-gray-200 rounded-lg animate-pulse" />
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-12 text-xs text-gray-500">
              No messages yet. Start coordinating arrival details or requirements.
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = String(msg.senderId) === String(user?._id);
              return (
                <div
                  key={msg._id}
                  className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-sm ${
                      isMine
                        ? "bg-gray-700 text-white"
                        : "bg-white border border-gray-200 text-gray-900"
                    }`}
                  >
                    <p className="text-[11px] opacity-75 mb-0.5 font-medium">
                      {msg.senderName}
                    </p>
                    <p className="leading-relaxed">{msg.body}</p>
                  </div>
                  <span className="text-[10px] text-gray-400 font-mono-tabular mt-1">
                    {new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        {error && (
          <p className="px-5 py-2 text-xs text-gray-900 bg-gray-200 border-t border-gray-300">
            {error}
          </p>
        )}

        <form
          onSubmit={handleSend}
          className="p-4 border-t border-gray-200 bg-white flex items-center gap-2"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write a message..."
            className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-gray-700"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            aria-label="Send message"
            className="p-2.5 bg-gray-700 hover:bg-gray-800 text-white rounded-lg disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
