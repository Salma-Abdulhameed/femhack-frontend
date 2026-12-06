import React, { useEffect, useState, useCallback, useRef } from "react";
import gsap from "gsap";
import {
  Search,
  Wallet,
  Bell,
  MessageSquare,
  QrCode,
  Star,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  Sparkles,
  ShieldCheck,
  FileText,
} from "lucide-react";
import { apiRequest, makeIdempotencyKey } from "../utils/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useT } from "../i18n/translations.js";

const STEPS = ["Requested", "Accepted", "On the way", "In Progress", "Completed"];

export function CustomerDashboard({
  pollSignal,
  onOpenBookingModal,
  onOpenChat,
  onOpenReceipt,
  onTriggerSync,
  onOpenAi,
}) {
  const { token, user, lang, setLang, updateWalletBalanceLocal } = useAuth();
  const t = useT(lang);

  const [tab, setTab] = useState("catalog");
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [wallet, setWallet] = useState({ walletBalance: user?.walletBalance || 0, transactions: [] });
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const [expandedHistoryId, setExpandedHistoryId] = useState(null);
  const [reviewBooking, setReviewBooking] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");

  const [disputeBooking, setDisputeBooking] = useState(null);
  const [disputeReason, setDisputeReason] = useState("Billing / Fare Discrepancy");
  const [disputeDetails, setDisputeDetails] = useState("");

  const [topUpAmount, setTopUpAmount] = useState("2500");
  const [serviceSearch, setServiceSearch] = useState("");
  const [serviceCat, setServiceCat] = useState("All");
  const mainRef = useRef(null);

  useEffect(() => {
    if (!mainRef.current || loading) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      mainRef.current,
      { y: 12, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.3, ease: "power2.out", clearProps: "transform,opacity" }
    );
  }, [tab, loading]);

  const loadData = useCallback(async () => {
    if (!token) return;
    try {
      const [bRes, wRes, nRes, sRes] = await Promise.all([
        apiRequest("/bookings", { token }),
        apiRequest("/wallet", { token }),
        apiRequest("/poll/notifications", { token }),
        apiRequest("/providers/services"),
      ]);
      setBookings(bRes.bookings || []);
      setWallet({
        walletBalance: wRes.walletBalance,
        transactions: wRes.transactions || [],
      });
      updateWalletBalanceLocal(wRes.walletBalance);
      setNotifications(nRes.notifications || []);
      setServices(sRes.services || []);
    } catch (err) {
      setError(err.message || "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, [token, updateWalletBalanceLocal]);

  useEffect(() => {
    loadData();
  }, [loadData, pollSignal]);

  async function handleTopUp(e) {
    e.preventDefault();
    setError("");
    setFeedback("");
    try {
      const res = await apiRequest("/wallet/topup", {
        method: "POST",
        token,
        headers: { "Idempotency-Key": makeIdempotencyKey() },
        body: { amount: Number(topUpAmount) },
      });
      updateWalletBalanceLocal(res.walletBalance);
      setFeedback(`Added Rs. ${Number(topUpAmount).toLocaleString()} to Sahulat Wallet.`);
      await loadData();
      onTriggerSync?.();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handlePayBooking(bookingId) {
    setError("");
    setFeedback("");
    try {
      const res = await apiRequest(`/wallet/pay/${bookingId}`, {
        method: "POST",
        token,
        headers: { "Idempotency-Key": makeIdempotencyKey() },
      });
      updateWalletBalanceLocal(res.walletBalance);
      setFeedback("Wallet payment confirmed.");
      await loadData();
      onTriggerSync?.();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCancelBooking(bookingId) {
    setError("");
    try {
      await apiRequest(`/bookings/${bookingId}/status`, {
        method: "PATCH",
        token,
        body: { status: "Cancelled", note: "Cancelled by customer" },
      });
      setFeedback("Booking cancelled. Any paid amount has been refunded to your Sahulat Wallet.");
      await loadData();
      onTriggerSync?.();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSubmitReview(e) {
    e.preventDefault();
    if (!reviewBooking) return;
    setError("");
    try {
      await apiRequest(`/bookings/${reviewBooking._id}/review`, {
        method: "POST",
        token,
        body: { rating: reviewRating, comment: reviewComment },
      });
      setReviewBooking(null);
      setReviewComment("");
      setFeedback("Thank you! Your review updated the provider's verified rating.");
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSubmitDispute(e) {
    e.preventDefault();
    if (!disputeBooking) return;
    setError("");
    try {
      await apiRequest(`/bookings/${disputeBooking._id}/dispute`, {
        method: "POST",
        token,
        body: { reason: disputeReason, details: disputeDetails },
      });
      setDisputeBooking(null);
      setDisputeDetails("");
      setFeedback("Issue flagged for Sahulat Operations review.");
      await loadData();
      onTriggerSync?.();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleMarkAllRead() {
    await apiRequest("/poll/notifications/read-all", { method: "PATCH", token });
    await loadData();
    onTriggerSync?.();
  }

  const unreadNotifs = notifications.filter((n) => !n.isRead).length;
  const filteredServices = services.filter((s) => {
    if (serviceCat !== "All" && s.category !== serviceCat) return false;
    if (serviceSearch.trim()) {
      const q = serviceSearch.toLowerCase();
      return (
        s.title.toLowerCase().includes(q) ||
        s.area.toLowerCase().includes(q) ||
        s.providerBusinessName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        <aside className="lg:col-span-3 space-y-4">
          <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4 shadow-xs">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-gray-500 font-semibold">
                {t.customerDashboard}
              </p>
              <h1 className="font-display font-bold text-lg text-gray-900 mt-0.5">
                {user?.name}
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">{user?.area}</p>
            </div>

            <div className="pt-3 border-t border-gray-200 flex items-center justify-between">
              <span className="text-xs text-gray-500">{t.walletBalance}</span>
              <span className="font-mono-tabular font-bold text-base text-gray-900">
                Rs. {Number(wallet.walletBalance || 0).toLocaleString()}
              </span>
            </div>

            <div className="flex items-center p-0.5 bg-gray-100 border border-gray-200 rounded-lg">
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`flex-1 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                  lang === "en" ? "bg-white text-gray-900 shadow-xs" : "text-gray-600"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang("ur")}
                className={`flex-1 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                  lang === "ur" ? "bg-white text-gray-900 shadow-xs" : "text-gray-600"
                }`}
              >
                اردو
              </button>
            </div>
          </div>

          <nav className="bg-white border border-gray-200 rounded-xl p-2 flex lg:flex-col gap-1 overflow-x-auto no-scrollbar">
            {[
              { id: "catalog", label: t.tabCatalog, count: services.length },
              { id: "bookings", label: t.tabBookings, count: bookings.length },
              { id: "wallet", label: t.tabWallet },
              { id: "notifications", label: t.tabNotifications, count: unreadNotifs },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`lg:w-full px-3.5 py-2.5 text-left text-xs font-semibold rounded-lg flex items-center justify-between gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  tab === item.id
                    ? "bg-gray-700 text-white"
                    : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                <span>{item.label}</span>
                {item.count > 0 && (
                  <span className="font-mono-tabular text-[11px] opacity-85">{item.count}</span>
                )}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => onOpenAi?.()}
            className="w-full py-2.5 px-4 text-xs font-semibold text-gray-800 bg-gray-200/80 hover:bg-gray-200 border border-gray-300 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-gray-700" />
            {lang === "ur" ? "سہولت AI مشیر سے پوچھیں" : "Ask Sahulat AI Concierge"}
          </button>
        </aside>

        <main ref={mainRef} className="lg:col-span-9 space-y-5">
          {feedback && (
            <div className="p-3.5 text-xs font-medium text-gray-900 bg-gray-100 border border-gray-300 rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-gray-700" />
              <span>{feedback}</span>
            </div>
          )}
          {error && (
            <div className="p-3.5 text-xs font-medium text-gray-900 bg-gray-200 border border-gray-400 rounded-xl flex items-center gap-2">
              <XCircle className="w-4 h-4 shrink-0 text-gray-800" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="h-64 bg-white border border-gray-200 rounded-xl animate-pulse" />
          ) : tab === "bookings" ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display font-bold text-xl text-gray-900">{t.tabBookings}</h2>
                <button
                  type="button"
                  onClick={() => setTab("catalog")}
                  className="px-4 py-2 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-lg cursor-pointer"
                >
                  + {t.bookNow}
                </button>
              </div>

              {bookings.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-xl p-10 text-center space-y-3">
                  <p className="text-sm font-semibold text-gray-900">No bookings yet.</p>
                  <button
                    type="button"
                    onClick={() => setTab("catalog")}
                    className="px-4 py-2 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-lg cursor-pointer"
                  >
                    {t.tabCatalog}
                  </button>
                </div>
              ) : (
                bookings.map((b) => {
                  const stepIdx = STEPS.indexOf(b.status);
                  const isExpanded = expandedHistoryId === b._id;
                  return (
                    <div
                      key={b._id}
                      className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                            <span className="font-mono-tabular font-bold text-gray-800">
                              {b.trackingNumber}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{t.categories[b.category] || b.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{b.area}</span>
                          </div>
                          <h3 className="font-display font-bold text-base text-gray-900 mt-1">
                            {b.serviceId?.title || b.category}
                          </h3>
                          <p className="text-xs text-gray-600 mt-0.5">
                            Specialist: {b.providerId?.name || "Assigned Partner"} ·{" "}
                            <span className="font-mono-tabular">
                              {b.scheduledDate} {b.scheduledTime}
                            </span>
                          </p>
                        </div>

                        <div className="sm:text-right">
                          <p className="text-sm font-semibold text-gray-900">
                            {t.statuses[b.status] || b.status}
                          </p>
                          <p className="text-xs font-mono-tabular text-gray-600 mt-0.5">
                            Rs. {Number(b.totalAmount).toLocaleString()} ·{" "}
                            <span className="text-gray-900 font-semibold">{b.paymentStatus}</span>
                          </p>
                        </div>
                      </div>

                      {b.status !== "Cancelled" && (
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
                          {STEPS.map((s, idx) => (
                            <div key={s} className="space-y-1">
                              <div
                                className={`h-1.5 rounded-full ${
                                  idx <= stepIdx ? "bg-gray-700" : "bg-gray-200"
                                }`}
                              />
                              <p
                                className={`text-[11px] truncate ${
                                  idx <= stepIdx ? "text-gray-900 font-medium" : "text-gray-400"
                                }`}
                              >
                                {t.statuses[s] || s}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {b.disputeFlag?.isFlagged && (
                        <div className="p-3 bg-gray-100 border border-gray-300 rounded-lg text-xs text-gray-900">
                          <strong>Issue Flag ({b.disputeFlag.status}):</strong> {b.disputeFlag.reason}
                          {b.disputeFlag.resolutionNote && (
                            <span className="block mt-1 text-gray-800 font-medium">
                              Resolution: {b.disputeFlag.resolutionNote}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-100">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenReceipt(b._id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-700 cursor-pointer"
                          >
                            <QrCode className="w-3.5 h-3.5 text-gray-600" />
                            {t.receiptQr}
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenChat(b)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-700 cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-gray-600" />
                            {t.openChat}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedHistoryId(isExpanded ? null : b._id)
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-700 cursor-pointer"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            History ({b.statusHistory?.length || 0})
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {b.paymentStatus === "Unpaid" && b.status !== "Cancelled" && (
                            <button
                              type="button"
                              onClick={() => handlePayBooking(b._id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-lg cursor-pointer"
                            >
                              <Wallet className="w-3.5 h-3.5" />
                              {t.payNow}
                            </button>
                          )}

                          {["Requested", "Accepted"].includes(b.status) && (
                            <button
                              type="button"
                              onClick={() => handleCancelBooking(b._id)}
                              className="px-3 py-1.5 text-xs font-medium text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-100 cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}

                          {b.status === "Completed" && !b.hasReview && (
                            <button
                              type="button"
                              onClick={() => setReviewBooking(b)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-gray-900 bg-gray-200 border border-gray-300 rounded-lg hover:bg-gray-300 cursor-pointer"
                            >
                              <Star className="w-3.5 h-3.5" />
                              {t.leaveReview}
                            </button>
                          )}

                          {!b.disputeFlag?.isFlagged && (
                            <button
                              type="button"
                              onClick={() => setDisputeBooking(b)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 cursor-pointer"
                            >
                              <AlertTriangle className="w-3.5 h-3.5" />
                              {t.reportIssue}
                            </button>
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="pt-3 border-t border-gray-100 space-y-2">
                          <p className="text-xs font-semibold text-gray-700">
                            {t.immutableTimeline}
                          </p>
                          <div className="divide-y divide-gray-100 bg-gray-50 border border-gray-200 rounded-lg">
                            {(b.statusHistory || []).map((h, i) => (
                              <div
                                key={i}
                                className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                              >
                                <div>
                                  <span className="font-semibold text-gray-900">{h.status}</span>
                                  <span className="text-gray-500"> · {h.actorName}</span>
                                  <p className="text-gray-600 mt-0.5">{h.note}</p>
                                </div>
                                <span className="font-mono-tabular text-gray-500 shrink-0">
                                  {new Date(h.timestamp).toLocaleString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          ) : tab === "catalog" ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-xl text-gray-900">{t.tabCatalog}</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Verified specialists with upfront Rs. pricing and QR receipts
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:flex-initial">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={serviceSearch}
                      onChange={(e) => setServiceSearch(e.target.value)}
                      placeholder="Search service or area..."
                      className="w-full sm:w-52 pl-9 pr-3 py-2 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-gray-700"
                    />
                  </div>
                  <select
                    value={serviceCat}
                    onChange={(e) => setServiceCat(e.target.value)}
                    className="px-3 py-2 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-gray-700"
                  >
                    {["All", "Home Services", "Health Appointments", "Bills & Errands", "Tutoring"].map(
                      (c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredServices.map((svc) => (
                  <article
                    key={svc._id}
                    className="group bg-white border border-gray-200 hover:border-gray-400 hover:shadow-md rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-200"
                  >
                    <div className="aspect-[16/10] bg-gray-100 overflow-hidden relative">
                      {svc.imageUrl ? (
                        <img
                          src={svc.imageUrl}
                          alt={svc.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gray-100">
                          <FileText className="w-8 h-8 text-gray-500 mb-2" />
                          <p className="font-display font-bold text-gray-700 text-xs">{svc.category}</p>
                        </div>
                      )}
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div>
                        <p className="text-xs text-gray-500 font-semibold">
                          {svc.category} · {svc.area}
                        </p>
                        <h3
                          dir={lang === "ur" ? "rtl" : "ltr"}
                          className={`font-display font-bold text-base text-gray-900 mt-1 ${
                            lang === "ur" ? "font-urdu text-right" : ""
                          }`}
                        >
                          {lang === "ur" && svc.titleUr ? svc.titleUr : svc.title}
                        </h3>
                        <p className="text-xs text-gray-600 mt-1 line-clamp-2">{svc.description}</p>
                      </div>

                      <div className="space-y-3 pt-3 border-t border-gray-100">
                        <div className="flex items-center justify-between text-xs text-gray-600">
                          <span className="inline-flex items-center gap-1.5 font-medium text-gray-800">
                            {svc.providerBusinessName}
                            {svc.verifiedBadge && <ShieldCheck className="w-3.5 h-3.5 text-gray-700" />}
                          </span>
                          {svc.reviewCount > 0 && (
                            <span className="font-mono-tabular">
                              ★ {Number(svc.ratingAvg).toFixed(1)} ({svc.reviewCount})
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="font-mono-tabular font-bold text-base text-gray-900">
                            Rs. {(Number(svc.basePrice) + Number(svc.platformFee)).toLocaleString()}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenBookingModal(svc)}
                            className="px-4 py-2 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-lg cursor-pointer"
                          >
                            {t.bookNow}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ) : tab === "wallet" ? (
            <div className="space-y-5">
              <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-gray-500">
                    {t.walletBalance} · Idempotency Protected
                  </p>
                  <p className="text-2xl sm:text-3xl font-mono-tabular font-bold text-gray-900 mt-1">
                    Rs. {Number(wallet.walletBalance || 0).toLocaleString()}
                  </p>
                </div>

                <form onSubmit={handleTopUp} className="flex items-center gap-2 w-full sm:w-auto">
                  <input
                    type="number"
                    min={100}
                    max={100000}
                    step={100}
                    value={topUpAmount}
                    onChange={(e) => setTopUpAmount(e.target.value)}
                    className="flex-1 sm:w-32 px-3 py-2 text-sm font-mono-tabular border border-gray-300 rounded-lg"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    {t.topUpWallet}
                  </button>
                </form>
              </div>

              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-gray-200">
                  <h3 className="font-display font-bold text-sm text-gray-900">
                    Wallet Ledger
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[540px]">
                    <thead className="bg-gray-100 text-gray-600 border-b border-gray-200">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Date</th>
                        <th className="py-3 px-4 font-semibold">Type</th>
                        <th className="py-3 px-4 font-semibold">Description</th>
                        <th className="py-3 px-4 font-semibold text-right">Amount</th>
                        <th className="py-3 px-4 font-semibold text-right">Balance After</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {wallet.transactions.map((tx) => (
                        <tr key={tx._id} className="hover:bg-gray-50">
                          <td className="py-3 px-4 font-mono-tabular text-gray-500">
                            {new Date(tx.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4 font-medium text-gray-900">{tx.type}</td>
                          <td className="py-3 px-4 text-gray-600">{tx.description}</td>
                          <td className="py-3 px-4 font-mono-tabular font-semibold text-right text-gray-900">
                            {tx.amount >= 0 ? "+" : ""}
                            Rs. {Number(tx.amount).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 font-mono-tabular text-right text-gray-700">
                            Rs. {Number(tx.balanceAfter).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-gray-900 flex items-center gap-2">
                  <Bell className="w-4 h-4 text-gray-600" />
                  {t.tabNotifications}
                </h2>
                {unreadNotifs > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="text-xs font-semibold text-gray-700 hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="divide-y divide-gray-100">
                {notifications.length === 0 ? (
                  <p className="p-6 text-xs text-gray-500">No notifications yet.</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n._id}
                      className={`px-5 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2 ${
                        !n.isRead ? "bg-gray-50" : ""
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {lang === "ur" && n.titleUr ? n.titleUr : n.title}
                        </p>
                        <p className="text-xs text-gray-600 mt-0.5">
                          {lang === "ur" && n.messageUr ? n.messageUr : n.message}
                        </p>
                      </div>
                      <span className="text-[11px] font-mono-tabular text-gray-400 shrink-0">
                        {new Date(n.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Review Modal */}
      {reviewBooking && (
        <div className="fixed inset-0 z-50 bg-gray-900/45 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReview}
            className="bg-white border border-gray-200 rounded-xl w-full max-w-md p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display font-bold text-base text-gray-900">
              Rate Service · {reviewBooking.trackingNumber}
            </h3>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Rating</label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setReviewRating(num)}
                    className={`px-3 py-1.5 text-xs font-mono-tabular font-semibold rounded-lg border cursor-pointer ${
                      reviewRating >= num
                        ? "bg-gray-200 border-gray-400 text-gray-900"
                        : "border-gray-200 text-gray-500"
                    }`}
                  >
                    {num} ★
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Feedback</label>
              <textarea
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share punctuality, workmanship, or bedside manner..."
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewBooking(null)}
                className="px-4 py-2 text-xs font-semibold border border-gray-300 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-lg cursor-pointer"
              >
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Dispute / Report Issue Modal */}
      {disputeBooking && (
        <div className="fixed inset-0 z-50 bg-gray-900/45 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitDispute}
            className="bg-white border border-gray-200 rounded-xl w-full max-w-md p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display font-bold text-base text-gray-900">
              Flag Issue or Request Re-Check · {disputeBooking.trackingNumber}
            </h3>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Reason</label>
              <select
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              >
                <option value="Billing / Fare Discrepancy">Billing / Fare Discrepancy</option>
                <option value="Provider Late / No-Show">Provider Late / No-Show</option>
                <option value="Service Re-Check Requested">Service Re-Check Requested</option>
                <option value="Quality Concern">Quality Concern</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Details</label>
              <textarea
                rows={3}
                required
                value={disputeDetails}
                onChange={(e) => setDisputeDetails(e.target.value)}
                placeholder="Describe the issue for Operations review..."
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDisputeBooking(null)}
                className="px-4 py-2 text-xs font-semibold border border-gray-300 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-lg cursor-pointer"
              >
                Submit Flag
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
