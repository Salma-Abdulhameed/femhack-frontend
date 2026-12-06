import React, { useEffect, useState, useRef } from "react";
import gsap from "gsap";
import { X, Printer, ExternalLink } from "lucide-react";
import { apiRequest } from "../utils/api.js";
import { useAuth } from "../context/AuthContext.jsx";

export function ReceiptModal({ bookingId, onClose, onOpenPublicTrack }) {
  const { token } = useAuth();
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const panelRef = useRef(null);

  useEffect(() => {
    if (!bookingId || !panelRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      panelRef.current,
      { y: 16, opacity: 0, scale: 0.98 },
      { y: 0, opacity: 1, scale: 1, duration: 0.28, ease: "power3.out", clearProps: "transform,opacity" }
    );
  }, [bookingId]);

  useEffect(() => {
    if (!bookingId || !token) return;
    let active = true;
    setLoading(true);
    apiRequest(`/bookings/${bookingId}/receipt`, { token })
      .then((res) => {
        if (active) setReceipt(res.receipt);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load receipt.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [bookingId, token]);

  if (!bookingId) return null;

  return (
    <div className="fixed inset-0 z-50 bg-gray-900/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        ref={panelRef}
        className="bg-white border border-gray-200 rounded-xl w-full max-w-lg shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="px-5 sm:px-6 py-4 bg-gray-100 border-b border-gray-200 text-gray-900 flex items-center justify-between no-print">
          <h2 className="font-display font-bold text-base">
            Sahulat Service Receipt &amp; QR Pass
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-gray-300 bg-white rounded-lg hover:bg-gray-50 text-gray-800 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-gray-600" />
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="p-1.5 text-gray-500 hover:text-gray-900 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto">
          {loading ? (
            <div className="h-56 bg-gray-100 rounded-lg animate-pulse" />
          ) : error ? (
            <p className="text-sm text-gray-800">{error}</p>
          ) : receipt ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-200 pb-4">
                <div>
                  <p className="text-xs font-medium text-gray-500">Receipt Number</p>
                  <p className="text-sm font-mono-tabular font-semibold text-gray-900">
                    {receipt.receiptNumber}
                  </p>
                  <p className="text-xs font-medium text-gray-500 mt-2">Tracking Code</p>
                  <p className="text-lg font-mono-tabular font-bold text-gray-900">
                    {receipt.trackingNumber}
                  </p>
                </div>
                {receipt.qrDataUrl && (
                  <div className="text-center border border-gray-200 rounded-lg p-2 bg-white">
                    <img
                      src={receipt.qrDataUrl}
                      alt={`QR code for ${receipt.trackingNumber}`}
                      className="w-24 h-24 object-contain"
                    />
                    <p className="text-[11px] text-gray-500 mt-1">Scan to Track</p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-gray-500 block">Service</span>
                  <span className="font-semibold text-gray-900">{receipt.serviceTitle}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Category &amp; Area</span>
                  <span className="font-semibold text-gray-900">
                    {receipt.category} · {receipt.area}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">Customer</span>
                  <span className="font-semibold text-gray-900">{receipt.customerName}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Provider</span>
                  <span className="font-semibold text-gray-900">{receipt.providerName}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Scheduled</span>
                  <span className="font-mono-tabular font-semibold text-gray-900">
                    {receipt.scheduledDate} · {receipt.scheduledTime}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">Payment Status</span>
                  <span className="font-semibold text-gray-800">
                    {receipt.paymentStatus} ({receipt.paymentMethod})
                  </span>
                </div>
              </div>

              <div className="border-t border-b border-gray-200 py-3 space-y-1.5 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Base Fare</span>
                  <span className="font-mono-tabular">
                    Rs. {Number(receipt.basePrice).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Platform Fee</span>
                  <span className="font-mono-tabular">
                    Rs. {Number(receipt.platformFee).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-gray-900 pt-1 border-t border-gray-100">
                  <span>Total</span>
                  <span className="font-mono-tabular">
                    Rs. {Number(receipt.totalAmount).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 no-print">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPublicTrack(receipt.trackingNumber);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-800 hover:text-gray-950 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open Public Tracker (/track/{receipt.trackingNumber})
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
