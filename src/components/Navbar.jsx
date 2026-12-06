import React, { useState } from "react";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "./BrandLogo.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useT } from "../i18n/translations.js";

export function Navbar({ onNavigate, onOpenAuth }) {
  const { user, lang, logout } = useAuth();
  const t = useT(lang);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const go = (path) => {
    setMobileMenuOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-gray-200 no-print">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => go(user ? "/dashboard" : "/")}
          className="flex items-center gap-2.5 text-gray-900 font-display font-bold text-lg tracking-tight whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-gray-700 rounded"
        >
          <BrandLogo className="h-8 w-8" />
          <span>{t.brandName}</span>
        </button>

        {/* Zone 2: Concise role-aware navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-gray-600">
          <button
            type="button"
            onClick={() => go("/track/SH-2026-0001")}
            className="hover:text-gray-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.navTrack}
          </button>
          {user && (
            <button
              type="button"
              onClick={() => go("/dashboard")}
              className="text-gray-900 font-semibold hover:text-gray-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer capitalize"
            >
              {user.role} {t.navDashboard}
            </button>
          )}
        </nav>

        {/* Zone 3: Single primary action + mobile menu trigger */}
        <div className="flex items-center gap-2 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => {
                logout();
                go("/");
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.signOut}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAuth();
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.signIn}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 text-gray-700 hover:bg-gray-100 rounded-lg cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav className="md:hidden border-t border-gray-200 bg-white px-4 py-3 flex flex-col gap-1 text-sm font-medium text-gray-700">
          <button
            type="button"
            onClick={() => go("/track/SH-2026-0001")}
            className="py-2.5 px-2 text-left rounded-lg hover:bg-gray-100 cursor-pointer"
          >
            {t.navTrack}
          </button>
          {user && (
            <button
              type="button"
              onClick={() => go("/dashboard")}
              className="py-2.5 px-2 text-left font-semibold text-gray-900 rounded-lg hover:bg-gray-100 cursor-pointer capitalize"
            >
              {user.role} {t.navDashboard}
            </button>
          )}
        </nav>
      )}
    </header>
  );
}
