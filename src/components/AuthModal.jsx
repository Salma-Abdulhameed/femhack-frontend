import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { X } from "lucide-react";
import { AuthPanel } from "./AuthPanel.jsx";

export function AuthModal({ isOpen, onClose, onSuccess, initialMode = "login", initialRole = "customer" }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!isOpen || !panelRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      panelRef.current,
      { y: 18, opacity: 0, scale: 0.98 },
      { y: 0, opacity: 1, scale: 1, duration: 0.28, ease: "power3.out", clearProps: "transform,opacity" }
    );
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-gray-900/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        ref={panelRef}
        className="bg-white border border-gray-200 rounded-xl w-full max-w-md shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="px-5 sm:px-6 py-4 bg-gray-100 border-b border-gray-200 text-gray-900 flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-gray-500 font-semibold">
              Sahulat Access
            </p>
            <h2 className="font-display font-bold text-lg text-gray-900">
              Account Sign In &amp; Registration
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="p-1.5 text-gray-500 hover:text-gray-900 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto">
          <AuthPanel
            initialMode={initialMode}
            initialRole={initialRole}
            onSuccess={(loggedUser) => {
              onSuccess?.(loggedUser);
              onClose();
            }}
          />
        </div>
      </div>
    </div>
  );
}
