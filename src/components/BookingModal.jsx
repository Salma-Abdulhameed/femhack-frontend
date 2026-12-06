import React, { useEffect, useState, useRef } from "react";
import gsap from "gsap";
import { X, ShieldCheck, Clock, Wallet, AlertCircle } from "lucide-react";
import { apiRequest, makeIdempotencyKey } from "../utils/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useT } from "../i18n/translations.js";

export function BookingModal({ service, onClose, onCreated, onNeedAuth }) {
  const { token, user, lang, updateWalletBalanceLocal } = useAuth();
  const t = useT(lang);

  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [customDate, setCustomDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [customTime, setCustomTime] = useState("11:00");
  const [address, setAddress] = useState(user?.area ? `House 18, Street 4, ${user.area}` : "");
  const [notes, setNotes] = useState("");
  const [payWithWallet, setPayWithWallet] = useState(true);
  const [idempotencyKey] = useState(() => makeIdempotencyKey());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const panelRef = useRef(null);

  useEffect(() => {
    if (!service || !panelRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      panelRef.current,
      { y: 18, opacity: 0, scale: 0.98 },
      { y: 0, opacity: 1, scale: 1, duration: 0.28, ease: "power3.out", clearProps: "transform,opacity" }
    );
  }, [service]);

  useEffect(() => {
    if (!service?.providerId) return;
    const providerId =
      typeof service.providerId === "object" ? service.providerId._id : service.providerId;
    setSlotsLoading(true);
    apiRequest(`/providers/${providerId}/availability`)
      .then((res) => {
        const list = res.slots || [];
        setSlots(list);
        const firstOpen = list.find((s) => !s.isBooked);
        if (firstOpen) setSelectedSlotId(firstOpen._id);
      })
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false));
  }, [service]);

  if (!service) return null;

  const basePrice = Number(service.basePrice || 0);
  const platformFee = Number(service.platformFee || 150);
  const totalAmount = basePrice + platformFee;
  const walletBalance = Number(user?.walletBalance || 0);
  const canAffordWallet = walletBalance >= totalAmount;

  async function handleConfirm(e) {
    e.preventDefault();
    if (!token || !user) {
      onNeedAuth();
      return;
    }
    if (user.role !== "customer") {
      setError("Please sign in with a Customer account to place service bookings.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const res = await apiRequest("/bookings", {
        method: "POST",
        token,
        headers: payWithWallet ? { "Idempotency-Key": idempotencyKey } : {},
        body: {
          serviceId: service._id,
          slotId: selectedSlotId || null,
          scheduledDate: customDate,
          scheduledTime: customTime,
          address,
          notes,
          payWithWallet,
        },
      });
      if (payWithWallet && res?.booking?.paymentStatus === "Paid") {
        updateWalletBalanceLocal(walletBalance - totalAmount);
      }
      onCreated(res.booking);
    } catch (err) {
      setError(err.message || "Could not create booking.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-gray-900/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        ref={panelRef}
        className="bg-white border border-gray-200 rounded-xl w-full max-w-xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="px-5 sm:px-6 py-4 bg-gray-100 border-b border-gray-200 text-gray-900 flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500 font-medium">
              {t.categories[service.category] || service.category} · {service.area}
            </p>
            <h2 className="font-display font-bold text-lg text-gray-900">
              {lang === "ur" && service.titleUr ? service.titleUr : service.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="p-1.5 text-gray-500 hover:text-gray-900 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-5 sm:p-6 space-y-5 overflow-y-auto">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-900 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-gray-600" />
                {t.smartSlotGuard}
              </span>
              <span className="text-xs text-gray-500 font-mono-tabular">
                {t.etaMinutes}: ~{service.estimatedEtaMinutes} {t.minutes}
              </span>
            </div>

            {slotsLoading ? (
              <div className="h-14 bg-gray-100 rounded-lg animate-pulse" />
            ) : slots.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {slots.map((slot) => {
                  const selected = selectedSlotId === slot._id;
                  return (
                    <button
                      key={slot._id}
                      type="button"
                      disabled={slot.isBooked}
                      onClick={() => setSelectedSlotId(slot._id)}
                      className={`px-3 py-2 text-left rounded-lg border text-xs transition-colors ${
                        slot.isBooked
                          ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed line-through"
                          : selected
                          ? "border-gray-800 bg-gray-800 text-white font-semibold cursor-pointer"
                          : "border-gray-200 hover:border-gray-400 text-gray-800 cursor-pointer"
                      }`}
                    >
                      <div className="font-mono-tabular">{slot.date}</div>
                      <div className="font-mono-tabular mt-0.5">
                        {slot.startTime} – {slot.endTime}
                      </div>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setSelectedSlotId("")}
                  className={`px-3 py-2 text-left rounded-lg border text-xs cursor-pointer ${
                    selectedSlotId === ""
                      ? "border-gray-800 bg-gray-800 text-white font-semibold"
                      : "border-gray-200 text-gray-600 hover:border-gray-400"
                  }`}
                >
                  Custom Time
                </button>
              </div>
            ) : (
              <p className="text-xs text-gray-500">{t.noSlotsAvailable}</p>
            )}

            {selectedSlotId === "" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Preferred Date
                  </label>
                  <input
                    type="date"
                    required
                    value={customDate}
                    onChange={(e) => setCustomDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-tabular border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Preferred Time
                  </label>
                  <input
                    type="time"
                    required
                    value={customTime}
                    onChange={(e) => setCustomTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-tabular border border-gray-300 rounded-lg"
                  />
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Street Address &amp; Landmark
            </label>
            <input
              type="text"
              required
              minLength={5}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House / Flat #, Street, Block, Neighbourhood"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-gray-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Instructions for Specialist (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Gate instructions, symptoms, or model details..."
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-gray-700"
            />
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-2 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>{t.baseFare}</span>
              <span className="font-mono-tabular">Rs. {basePrice.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>{t.platformFee}</span>
              <span className="font-mono-tabular">Rs. {platformFee.toLocaleString()}</span>
            </div>
            <div className="flex justify-between font-bold text-gray-900 pt-2 border-t border-gray-200">
              <span>{t.totalPayable}</span>
              <span className="font-mono-tabular">Rs. {totalAmount.toLocaleString()}</span>
            </div>
          </div>

          {user?.role === "customer" && (
            <label className="flex items-start gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
              <input
                type="checkbox"
                checked={payWithWallet}
                onChange={(e) => setPayWithWallet(e.target.checked)}
                className="mt-0.5 accent-gray-800"
              />
              <div className="flex-1 text-xs">
                <div className="font-semibold text-gray-900 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Wallet className="w-3.5 h-3.5 text-gray-600" />
                    {t.payWithWalletNow}
                  </span>
                  <span className="font-mono-tabular text-gray-600">
                    Balance: Rs. {walletBalance.toLocaleString()}
                  </span>
                </div>
                {!canAffordWallet && payWithWallet && (
                  <p className="text-gray-700 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Insufficient balance — uncheck to book now and pay after wallet top-up.
                  </p>
                )}
              </div>
            </label>
          )}

          {service.verifiedBadge && (
            <p className="text-xs text-gray-600 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-gray-700" />
              Assigned provider ({service.providerBusinessName}) is CNIC &amp; credential verified.
            </p>
          )}

          {error && (
            <p className="text-xs font-medium text-gray-900 bg-gray-200 border border-gray-400 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-semibold text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || (payWithWallet && user?.role === "customer" && !canAffordWallet)}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-gray-800 hover:bg-gray-900 rounded-lg disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Booking..." : token ? t.confirmBooking : "Sign In to Confirm"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
