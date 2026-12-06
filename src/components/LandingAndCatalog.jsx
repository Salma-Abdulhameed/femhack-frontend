import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import {
  Search,
  ShieldCheck,
  Star,
  ArrowRight,
  FileText,
  UserCheck,
  Wrench,
  Sparkles,
} from "lucide-react";
import { apiRequest } from "../utils/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useT } from "../i18n/translations.js";

const CATEGORIES = [
  "All",
  "Home Services",
  "Health Appointments",
  "Bills & Errands",
  "Tutoring",
];

export function LandingAndCatalog({
  onBookService,
  onTrackCode,
  onOpenAuth,
  onGoDashboard,
  onOpenAi,
}) {
  const { user, lang, setLang } = useAuth();
  const t = useT(lang);

  const [services, setServices] = useState([]);
  const [heroImageUrl, setHeroImageUrl] = useState(
    "/src/assets/images/hero_editorial_concierge_1796544495078.jpg"
  );
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("All");
  const [area, setArea] = useState("All");
  const [search, setSearch] = useState("");
  const [trackInput, setTrackInput] = useState("");
  const rootRef = useRef(null);
  const cardsGridRef = useRef(null);

  useEffect(() => {
    apiRequest("/providers/site-media")
      .then((res) => {
        if (res?.heroImageUrl) setHeroImageUrl(res.heroImageUrl);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== "All") params.set("category", category);
    if (area !== "All") params.set("area", area);
    if (search.trim()) params.set("search", search.trim());

    apiRequest(`/providers/services?${params.toString()}`)
      .then((res) => setServices(res.services || []))
      .catch(() => setServices([]))
      .finally(() => setLoading(false));
  }, [category, area, search]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.from(".gsap-hero-stagger", {
        y: 20,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });
      gsap.from(".gsap-hero-visual", {
        scale: 1.03,
        opacity: 0,
        duration: 0.8,
        ease: "power2.out",
        clearProps: "transform,opacity",
      });
      gsap.from(".gsap-pillar-card", {
        y: 16,
        opacity: 0,
        duration: 0.55,
        stagger: 0.07,
        delay: 0.15,
        ease: "power2.out",
        clearProps: "transform,opacity",
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (loading || services.length === 0 || !cardsGridRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.from(".gsap-service-card", {
        y: 16,
        opacity: 0,
        duration: 0.42,
        stagger: 0.05,
        ease: "power2.out",
        clearProps: "transform,opacity",
      });
    }, cardsGridRef);
    return () => ctx.revert();
  }, [loading, services]);

  const uniqueAreas = ["All", "Lahore", "Karachi", "Islamabad"];

  return (
    <div ref={rootRef} className="space-y-14 sm:space-y-16 pb-20">
      {/* Utility Language & Role Bar */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-5 sm:pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-zinc-200">
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600">
            <span className="font-semibold text-amber-700 uppercase tracking-wider">
              {t.heroKicker}
            </span>
            <span aria-hidden="true">·</span>
            <span>Lahore · Karachi · Islamabad · Rawalpindi</span>
          </div>

          <div className="flex items-center gap-2.5">
            {user && (
              <button
                type="button"
                onClick={onGoDashboard}
                className="px-3.5 py-1.5 text-xs font-semibold text-zinc-900 bg-amber-100 border border-amber-300 rounded-lg hover:bg-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.openDashboard} ({user.role})
              </button>
            )}
            <div
              role="group"
              aria-label="Language switch"
              className="flex items-center p-0.5 bg-stone-200/70 border border-zinc-200 rounded-lg"
            >
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  lang === "en"
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang("ur")}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  lang === "ur"
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                اردو
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Executive Asymmetric Hero Split */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5 sm:space-y-6">
            <h1
              dir={lang === "ur" ? "rtl" : "ltr"}
              className={`gsap-hero-stagger text-3xl sm:text-5xl font-display font-bold tracking-tight text-zinc-900 leading-[1.12] text-balance ${
                lang === "ur" ? "font-urdu text-right" : ""
              }`}
            >
              {t.heroTitle}
            </h1>
            <p
              dir={lang === "ur" ? "rtl" : "ltr"}
              className={`gsap-hero-stagger text-sm sm:text-base text-zinc-600 leading-relaxed max-w-xl ${
                lang === "ur" ? "font-urdu text-right" : ""
              }`}
            >
              {t.heroSubtitle}
            </p>

            <div className="gsap-hero-stagger flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#services"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
              >
                {t.heroPrimaryCta}
                <ArrowRight className="w-4 h-4 text-amber-400" />
              </a>
              <button
                type="button"
                onClick={() => onOpenAi?.()}
                className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-zinc-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-700" />
                {lang === "ur" ? "AI مشیر سے پوچھیں" : "Ask Sahulat AI"}
              </button>
              {!user && (
                <button
                  type="button"
                  onClick={() => onOpenAuth({ mode: "login", role: "customer" })}
                  className="px-4 py-3 text-sm font-semibold text-zinc-800 bg-white border border-zinc-300 hover:border-zinc-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.signIn}
                </button>
              )}
            </div>

            {/* Direct Public QR/Code Tracker Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const code = (trackInput.trim() || "SH-2026-0001").toUpperCase();
                onTrackCode(code);
              }}
              className="gsap-hero-stagger pt-2 flex flex-col sm:flex-row sm:items-center gap-2 max-w-md"
            >
              <input
                type="text"
                value={trackInput}
                onChange={(e) => setTrackInput(e.target.value)}
                placeholder={t.trackPlaceholder}
                className="flex-1 min-w-0 px-3.5 py-2.5 text-sm font-mono-tabular bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-zinc-900"
              />
              <button
                type="submit"
                className="px-4 py-2.5 text-xs font-semibold text-zinc-900 bg-stone-200 hover:bg-stone-300 border border-zinc-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.trackButton}
              </button>
            </form>
          </div>

          <div className="lg:col-span-6">
            <div className="gsap-hero-visual h-full min-h-[260px] sm:min-h-[360px] rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-900 shadow-sm relative">
              <img
                src={heroImageUrl}
                alt="Serene Pakistani modern residence served by Sahulat verified specialists"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-zinc-950/88 backdrop-blur-xs border-t border-zinc-800 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-200">
                <span className="font-semibold text-amber-400">
                  CNIC &amp; License Verified
                </span>
                <span aria-hidden="true" className="text-zinc-600">·</span>
                <span>Upfront Rs. Pricing</span>
                <span aria-hidden="true" className="text-zinc-600">·</span>
                <span className="font-mono-tabular">QR Receipt &amp; Live Audit</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width Obsidian 4-Pillar Statement Strip */}
      <section className="bg-zinc-900 text-white py-10 sm:py-12 border-y border-zinc-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-widest text-amber-400 font-semibold">
                {lang === "ur" ? "سہولت معیار" : "The Sahulat Standard"}
              </p>
              <h2 className="font-display font-bold text-xl sm:text-2xl mt-1">
                {lang === "ur"
                  ? "چار بنیادی خدمات، ایک قابلِ اعتماد نظام"
                  : "Four essential pillars under one verified roof."}
              </h2>
            </div>
            <p className="text-xs text-zinc-400 max-w-md">
              Select a category below to filter specialists immediately across Lahore, Karachi, and Islamabad.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                cat: "Home Services",
                num: "01",
                title: lang === "ur" ? "گھریلو مرمت اور اے سی" : "Home Maintenance & AC",
                meta: "TEVTA Certified · 30–40 min ETA",
              },
              {
                cat: "Health Appointments",
                num: "02",
                title: lang === "ur" ? "گھر پر ڈاکٹر اور نرسنگ" : "At-Home Physician Visits",
                meta: "PMDC Verified · Vitals & Prescriptions",
              },
              {
                cat: "Bills & Errands",
                num: "03",
                title: lang === "ur" ? "یوٹیلیٹی بل اور کام کاج" : "Utility Bills & Errands",
                meta: "LESCO / K-Electric · Stamped Receipts",
              },
              {
                cat: "Tutoring",
                num: "04",
                title: lang === "ur" ? "او/اے لیول ہوم ٹیوشن" : "O/A Level Home Tutoring",
                meta: "1-on-1 Coaching · Weekly Assessments",
              },
            ].map((pillar) => (
              <button
                key={pillar.cat}
                type="button"
                onClick={() => {
                  setCategory(pillar.cat);
                  document.getElementById("services")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="gsap-pillar-card text-left p-5 bg-zinc-800/80 border border-zinc-700 hover:border-amber-500 rounded-xl transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-amber-400">
                    {t.categories[pillar.cat] || pillar.cat}
                  </span>
                  <span className="font-mono-tabular text-zinc-500">{pillar.num}</span>
                </div>
                <p className="text-sm font-display font-bold text-white mt-2">
                  {pillar.title}
                </p>
                <p className="text-xs text-zinc-400 mt-1">{pillar.meta}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Service Discovery & Filters */}
      <section id="services" className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-200 pb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-zinc-900">
              {lang === "ur" ? "دستیاب سروسز" : "Verified Marketplace Services"}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 mt-1">
              {lang === "ur"
                ? "مکمل قیمت اور متوقع وقت کے ساتھ فوری بکنگ"
                : "Upfront Rs. pricing with Smart Slot Conflict Guard and QR-verified receipts."}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full md:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="pl-9 pr-3 py-2 text-sm bg-white border border-zinc-300 rounded-lg w-full sm:w-64 focus:outline-none focus:border-zinc-900"
              />
            </div>

            <select
              value={area}
              onChange={(e) => setArea(e.target.value)}
              aria-label="Filter by city or area"
              className="px-3 py-2 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-zinc-900"
            >
              {uniqueAreas.map((a) => (
                <option key={a} value={a}>
                  {a === "All" ? t.allAreas : a}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category Segmented Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === cat
                  ? "bg-zinc-900 text-white border-zinc-900"
                  : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400"
              }`}
            >
              {cat === "All" ? t.allCategories : t.categories[cat] || cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-80 bg-white border border-zinc-200 rounded-xl animate-pulse"
              />
            ))}
          </div>
        ) : services.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center space-y-2">
            <p className="text-base font-semibold text-zinc-900">
              No matching services found.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory("All");
                setArea("All");
                setSearch("");
              }}
              className="text-xs font-semibold text-amber-700 hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div ref={cardsGridRef} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((svc) => (
              <article
                key={svc._id}
                className="gsap-service-card group bg-white border border-zinc-200 hover:border-amber-600/60 hover:shadow-md rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5"
              >
                <div className="aspect-[4/3] bg-stone-100 overflow-hidden relative">
                  {svc.imageUrl ? (
                    <>
                      <img
                        src={svc.imageUrl}
                        alt={svc.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-zinc-950/35 to-transparent" />
                    </>
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-stone-100 via-amber-50/70 to-zinc-100 flex flex-col items-center justify-center p-6 text-center">
                      <FileText className="w-10 h-10 text-zinc-800 mb-2" />
                      <p className="font-display font-bold text-zinc-800 text-sm">
                        {svc.category}
                      </p>
                      <p className="text-xs text-zinc-500 mt-1">{svc.area}</p>
                    </div>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500">
                      <span className="font-semibold text-amber-700">
                        {t.categories[svc.category] || svc.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{svc.area}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        ~{svc.estimatedEtaMinutes}m ETA
                      </span>
                    </div>

                    <h3
                      dir={lang === "ur" ? "rtl" : "ltr"}
                      className={`font-display font-bold text-base text-zinc-900 leading-snug ${
                        lang === "ur" ? "font-urdu text-right" : ""
                      }`}
                    >
                      {lang === "ur" && svc.titleUr ? svc.titleUr : svc.title}
                    </h3>

                    <p
                      dir={lang === "ur" ? "rtl" : "ltr"}
                      className={`text-xs text-zinc-600 leading-relaxed line-clamp-2 ${
                        lang === "ur" ? "font-urdu text-right" : ""
                      }`}
                    >
                      {lang === "ur" && svc.descriptionUr ? svc.descriptionUr : svc.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-zinc-100 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 text-zinc-700 font-medium">
                        <span>{svc.providerBusinessName}</span>
                        {svc.verifiedBadge && (
                          <span
                            title="CNIC & Credential Verified"
                            className="inline-flex items-center gap-0.5 text-amber-700 font-semibold"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            {t.verifiedProvider}
                          </span>
                        )}
                      </div>
                      {svc.reviewCount > 0 && (
                        <div className="inline-flex items-center gap-1 font-mono-tabular text-zinc-700">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          <span>{svc.ratingAvg.toFixed(1)}</span>
                          <span className="text-zinc-400">({svc.reviewCount})</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <span className="text-[11px] text-zinc-500 block">
                          {t.baseFare} + Fee
                        </span>
                        <span className="font-mono-tabular font-bold text-base text-zinc-900">
                          Rs. {(Number(svc.basePrice) + Number(svc.platformFee)).toLocaleString()}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onBookService(svc)}
                        className="px-4 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {t.bookNow}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Role Workspaces Launcher & Architecture Guarantees */}
      <section
        id="how-it-works"
        className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-10 border-t border-zinc-200 space-y-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-amber-700 font-semibold">
              Dedicated Role Portals
            </p>
            <h2 className="font-display font-bold text-xl sm:text-2xl text-zinc-900 mt-1">
              Seamless onboarding for Customers, Providers, and Operations Admins
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-zinc-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-amber-700 text-xs font-semibold">
                <UserCheck className="w-4 h-4" />
                Customer Workspace
              </div>
              <h3 className="font-display font-bold text-base text-zinc-900">
                Book, Pay via Wallet &amp; Track Live
              </h3>
              <p className="text-xs text-zinc-600 leading-relaxed">
                Manage bookings with Smart Slot Guard, idempotent Sahulat Wallet payments, QR
                receipts, and direct specialist chat.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                user?.role === "customer"
                  ? onGoDashboard()
                  : onOpenAuth({ mode: "register", role: "customer" })
              }
              className="w-full py-2 px-3 text-xs font-semibold text-zinc-900 bg-[#F6F5F1] hover:bg-stone-200 border border-zinc-200 rounded-lg cursor-pointer"
            >
              {user?.role === "customer" ? "Open Customer Workspace" : "Join as Customer"}
            </button>
          </div>

          <div className="bg-white border border-zinc-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-amber-700 text-xs font-semibold">
                <Wrench className="w-4 h-4" />
                Provider Hub
              </div>
              <h3 className="font-display font-bold text-base text-zinc-900">
                Get Verified, Publish Slots &amp; Earn
              </h3>
              <p className="text-xs text-zinc-600 leading-relaxed">
                Upload CNIC/TEVTA/PMDC documents, publish conflict-free slots, accept requests, and
                update arrival status in real time.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                user?.role === "provider"
                  ? onGoDashboard()
                  : onOpenAuth({ mode: "register", role: "provider" })
              }
              className="w-full py-2 px-3 text-xs font-semibold text-zinc-900 bg-[#F6F5F1] hover:bg-stone-200 border border-zinc-200 rounded-lg cursor-pointer"
            >
              {user?.role === "provider" ? "Open Provider Hub" : "Register as Provider"}
            </button>
          </div>

          <div className="bg-zinc-900 text-white border border-zinc-800 rounded-xl p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold">
                <ShieldCheck className="w-4 h-4" />
                Operations Console
              </div>
              <h3 className="font-display font-bold text-base">
                Verify Partners, Add Users &amp; Export PDF/CSV
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Approve provider credentials, provision new customer/provider/admin accounts,
                resolve disputes, and track SMTP/AI status.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                user?.role === "admin"
                  ? onGoDashboard()
                  : onOpenAuth({ mode: "login", role: "admin" })
              }
              className="w-full py-2 px-3 text-xs font-semibold text-zinc-900 bg-amber-400 hover:bg-amber-300 rounded-lg cursor-pointer"
            >
              {user?.role === "admin" ? "Open Operations Console" : "Sign In to Admin Console"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
