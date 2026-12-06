import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ShieldCheck, Lock, UserCheck, Wrench, Search } from "lucide-react";
import { AuthPanel } from "./AuthPanel.jsx";
import { BrandLogo } from "./BrandLogo.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest } from "../utils/api.js";

export function AuthGate({ onAuthenticated, onTrackCode }) {
  const { lang, setLang } = useAuth();
  const [heroImageUrl, setHeroImageUrl] = useState(
    "/src/assets/images/hero_editorial_concierge_1796544495078.jpg"
  );
  const [trackCode, setTrackCode] = useState("");
  const containerRef = useRef(null);

  useEffect(() => {
    apiRequest("/providers/site-media")
      .then((res) => {
        if (res?.heroImageUrl) setHeroImageUrl(res.heroImageUrl);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      containerRef.current,
      { y: 16, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.45, ease: "power3.out", clearProps: "transform,opacity" }
    );
  }, []);

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12">
      <div
        ref={containerRef}
        className="w-full max-w-5xl bg-white border border-gray-200 rounded-2xl shadow-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12"
      >
        {/* Editorial Light-Grey Trust Column */}
        <div className="lg:col-span-6 bg-gray-100 border-b lg:border-b-0 lg:border-r border-gray-200 p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-gray-900 font-display font-bold text-lg">
                <BrandLogo className="h-8 w-8" />
                <span>Sahulat</span>
              </div>

              <div className="flex items-center p-0.5 bg-gray-200 rounded-lg">
                <button
                  type="button"
                  onClick={() => setLang("en")}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                    lang === "en" ? "bg-white text-gray-900 shadow-xs" : "text-gray-600"
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang("ur")}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                    lang === "ur" ? "bg-white text-gray-900 shadow-xs" : "text-gray-600"
                  }`}
                >
                  اردو
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <p className="text-[11px] uppercase tracking-widest font-semibold text-gray-500">
                {lang === "ur" ? "محفوظ رسائی پورٹل" : "Verified Access Portal"}
              </p>
              <h1
                dir={lang === "ur" ? "rtl" : "ltr"}
                className={`font-display font-bold text-2xl sm:text-3xl text-gray-900 leading-tight ${
                  lang === "ur" ? "font-urdu text-right" : ""
                }`}
              >
                {lang === "ur"
                  ? "اپنے سہولت اکاؤنٹ میں سائن ان کریں"
                  : "Sign in to access your dedicated Sahulat workspace."}
              </h1>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                {lang === "ur"
                  ? "کسٹمر، سروس پرووائیڈر اور ایڈمن کے لیے علیحدہ محفوظ ڈیش بورڈز۔"
                  : "Protected by password authentication. Each role opens strictly into its own isolated dashboard."}
              </p>
            </div>
          </div>

          <div className="rounded-xl overflow-hidden border border-gray-200 bg-gray-200 h-44 sm:h-52 relative">
            <img
              src={heroImageUrl}
              alt="Sahulat verified household and healthcare specialists"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gray-900/75 backdrop-blur-xs px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-100">
              <span className="font-semibold">Role-Verified Access</span>
              <span>Lahore · Karachi · Islamabad</span>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-3 gap-2 text-[11px] text-gray-700">
              <div className="p-2.5 bg-white border border-gray-200 rounded-lg space-y-1">
                <UserCheck className="w-3.5 h-3.5 text-gray-700" />
                <p className="font-semibold text-gray-900">Customer</p>
                <p className="text-gray-500">Browse &amp; Wallet</p>
              </div>
              <div className="p-2.5 bg-white border border-gray-200 rounded-lg space-y-1">
                <Wrench className="w-3.5 h-3.5 text-gray-700" />
                <p className="font-semibold text-gray-900">Provider</p>
                <p className="text-gray-500">Slots &amp; Jobs</p>
              </div>
              <div className="p-2.5 bg-white border border-gray-200 rounded-lg space-y-1">
                <ShieldCheck className="w-3.5 h-3.5 text-gray-700" />
                <p className="font-semibold text-gray-900">Admin</p>
                <p className="text-gray-500">Audit &amp; Access</p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const code = (trackCode.trim() || "SH-2026-0001").toUpperCase();
                onTrackCode?.(code);
              }}
              className="flex items-center gap-2 pt-1"
            >
              <input
                type="text"
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
                placeholder="Track QR code (e.g. SH-2026-0001)"
                className="flex-1 min-w-0 px-3 py-2 text-xs font-mono-tabular bg-white border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:border-gray-700"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-gray-800 bg-gray-200 hover:bg-gray-300 rounded-lg shrink-0 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                Track
              </button>
            </form>
          </div>
        </div>

        {/* Right Authentication Form Column */}
        <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-center">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider font-semibold text-gray-500">
                Sahulat Security
              </p>
              <h2 className="font-display font-bold text-xl text-gray-900">
                {lang === "ur" ? "اکاؤنٹ تصدیق" : "Account Authentication"}
              </h2>
            </div>
            <div className="w-9 h-9 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center">
              <Lock className="w-4 h-4 text-gray-700" />
            </div>
          </div>

          <AuthPanel onSuccess={onAuthenticated} />
        </div>
      </div>
    </div>
  );
}
