import React, { useEffect, useState, useRef } from "react";
import gsap from "gsap";
import { ArrowLeft, ShieldCheck, Search, Clock } from "lucide-react";
import { apiRequest } from "../utils/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useT } from "../i18n/translations.js";

const STEPS = ["Requested", "Accepted", "On the way", "In Progress", "Completed"];

export function PublicTrackingView({ trackingNumber, onBack, onSearchCode }) {
  const { lang } = useAuth();
  const t = useT(lang);
  const [inputCode, setInputCode] = useState(trackingNumber || "SH-2026-0001");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const cardRef = useRef(null);

  useEffect(() => {
    if (!trackingNumber) return;
    let active = true;
    setLoading(true);
    setError("");
    apiRequest(`/bookings/track/${encodeURIComponent(trackingNumber)}`)
      .then((res) => {
        if (active) setData(res.tracking);
      })
      .catch((err) => {
        if (active) {
          setData(null);
          setError(err.message || "Tracking number not found.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [trackingNumber]);

  useEffect(() => {
    if (!data || !cardRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      cardRef.current,
      { y: 14, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.4, ease: "power2.out", clearProps: "transform,opacity" }
    );
  }, [data]);

  const currentIdx = data ? STEPS.indexOf(data.status) : -1;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-950 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (inputCode.trim()) onSearchCode(inputCode.trim().toUpperCase());
          }}
          className="flex items-center gap-2 w-full sm:w-auto"
        >
          <input
            type="text"
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value)}
            placeholder={t.trackPlaceholder}
            className="flex-1 sm:flex-initial px-3 py-2 text-sm font-mono-tabular border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-gray-700"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-lg cursor-pointer shrink-0"
          >
            <Search className="w-3.5 h-3.5" />
            {t.trackButton}
          </button>
        </form>
      </div>

      {loading ? (
        <div className="bg-white border border-gray-200 rounded-xl p-8 space-y-4">
          <div className="h-6 w-48 bg-gray-100 rounded animate-pulse" />
          <div className="h-4 w-72 bg-gray-100 rounded animate-pulse" />
          <div className="h-24 w-full bg-gray-100 rounded animate-pulse" />
        </div>
      ) : error ? (
        <div className="bg-white border border-gray-200 rounded-xl p-8 text-center space-y-2">
          <p className="text-base font-semibold text-gray-900">{error}</p>
          <p className="text-sm text-gray-500">
            Verify the tracking format (for example SH-2026-0001) and try again.
          </p>
        </div>
      ) : data ? (
        <div ref={cardRef} className="bg-white border border-gray-200 rounded-xl p-5 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-200 pb-5">
            <div>
              <p className="text-xs font-medium text-gray-500">
                Public Booking Status · Zero PII Exposed
              </p>
              <h1 className="text-2xl font-display font-bold text-gray-900 font-mono-tabular mt-1">
                {data.trackingNumber}
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                {lang === "ur" && data.serviceTitleUr ? data.serviceTitleUr : data.serviceTitle} · {data.area}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-sm font-semibold text-gray-800">
                {t.statuses[data.status] || data.status}
              </p>
              <p className="text-xs text-gray-500 font-mono-tabular mt-1">
                {data.scheduledDate} · {data.scheduledTime}
              </p>
              {data.providerVerified && (
                <p className="inline-flex items-center gap-1 text-xs font-medium text-gray-900 mt-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-gray-700" />
                  {data.providerDisplayName} · {t.verifiedProvider}
                </p>
              )}
            </div>
          </div>

          {data.status !== "Cancelled" ? (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {STEPS.map((step, idx) => {
                const done = idx <= currentIdx;
                return (
                  <div key={step} className="space-y-1.5">
                    <div
                      className={`h-1.5 rounded-full ${
                        done ? "bg-gray-700" : "bg-gray-200"
                      }`}
                    />
                    <p
                      className={`text-xs font-medium ${
                        done ? "text-gray-900" : "text-gray-400"
                      }`}
                    >
                      {t.statuses[step] || step}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-3 bg-gray-100 border border-gray-300 rounded-lg text-xs font-medium text-gray-800">
              This booking has been cancelled.
            </div>
          )}

          <div className="space-y-3 pt-2">
            <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-500" />
              {t.immutableTimeline}
            </h2>
            <div className="divide-y divide-gray-100 border border-gray-200 rounded-lg">
              {(data.statusHistory || []).map((entry, idx) => (
                <div key={idx} className="px-4 py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-4 text-sm">
                  <div>
                    <p className="font-semibold text-gray-900">
                      {t.statuses[entry.status] || entry.status}
                    </p>
                    <p className="text-xs text-gray-600 mt-0.5">{entry.note}</p>
                  </div>
                  <div className="sm:text-right text-xs text-gray-500 font-mono-tabular shrink-0">
                    {new Date(entry.timestamp).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
