import React, { useState, useEffect, useCallback } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { useSmartPolling } from "./hooks/useSmartPolling.js";
import { Navbar } from "./components/Navbar.jsx";
import { AuthGate } from "./components/AuthGate.jsx";
import { CustomerDashboard } from "./components/CustomerDashboard.jsx";
import { ProviderDashboard } from "./components/ProviderDashboard.jsx";
import { AdminDashboard } from "./components/AdminDashboard.jsx";
import { PublicTrackingView } from "./components/PublicTrackingView.jsx";
import { AuthModal } from "./components/AuthModal.jsx";
import { BookingModal } from "./components/BookingModal.jsx";
import { ChatDrawer } from "./components/ChatDrawer.jsx";
import { ReceiptModal } from "./components/ReceiptModal.jsx";
import { AiConciergeWidget } from "./components/AiConciergeWidget.jsx";

function SahulatShell() {
  const { token, user } = useAuth();
  const [route, setRoute] = useState(() => window.location.pathname || "/");
  const [authModalState, setAuthModalState] = useState({
    isOpen: false,
    mode: "login",
    role: "customer",
  });
  const [bookingService, setBookingService] = useState(null);
  const [activeChatBooking, setActiveChatBooking] = useState(null);
  const [receiptBookingId, setReceiptBookingId] = useState(null);
  const [aiOpen, setAiOpen] = useState(false);

  const [pollSignal, setPollSignal] = useState(0);
  const [incomingMessages, setIncomingMessages] = useState([]);

  useEffect(() => {
    const onPopState = () => setRoute(window.location.pathname || "/");
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback((to) => {
    window.history.pushState({}, "", to);
    setRoute(to);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const openAuth = useCallback((opts = {}) => {
    setAuthModalState({
      isOpen: true,
      mode: opts.mode || "login",
      role: opts.role || "customer",
    });
  }, []);

  const handleDelta = useCallback((delta) => {
    if (
      (delta?.notifications?.length || 0) > 0 ||
      (delta?.updatedBookings?.length || 0) > 0
    ) {
      setPollSignal((s) => s + 1);
    }
    if ((delta?.newMessages?.length || 0) > 0) {
      setIncomingMessages(delta.newMessages);
    }
  }, []);

  const { triggerSync } = useSmartPolling({
    token,
    activeBookingId: activeChatBooking?._id || null,
    onDelta: handleDelta,
  });

  const trackMatch = route.match(/^\/track\/([^/]+)/);
  const trackingNumber = trackMatch ? decodeURIComponent(trackMatch[1]) : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F4F6] text-gray-900">
      <Navbar
        onNavigate={navigate}
        onOpenAuth={() => openAuth({ mode: "login", role: "customer" })}
      />

      <div className="flex-1">
        {trackingNumber ? (
          <PublicTrackingView
            trackingNumber={trackingNumber}
            onBack={() => navigate(user ? "/dashboard" : "/")}
            onSearchCode={(code) => navigate(`/track/${encodeURIComponent(code)}`)}
          />
        ) : !user ? (
          <AuthGate
            onAuthenticated={() => navigate("/dashboard")}
            onTrackCode={(code) => navigate(`/track/${encodeURIComponent(code)}`)}
          />
        ) : user.role === "admin" ? (
          <AdminDashboard pollSignal={pollSignal} onTriggerSync={triggerSync} />
        ) : user.role === "provider" ? (
          <ProviderDashboard
            pollSignal={pollSignal}
            onOpenChat={(b) => setActiveChatBooking(b)}
            onTriggerSync={triggerSync}
          />
        ) : (
          <CustomerDashboard
            pollSignal={pollSignal}
            onOpenBookingModal={(svc) => setBookingService(svc)}
            onOpenChat={(b) => setActiveChatBooking(b)}
            onOpenReceipt={(id) => setReceiptBookingId(id)}
            onTriggerSync={triggerSync}
            onOpenAi={() => setAiOpen(true)}
          />
        )}
      </div>

      <footer className="border-t border-gray-200 bg-white no-print">
        <div className="max-w-[1440px] mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-gray-500">
          <span>© {new Date().getFullYear()} Sahulat Platform — Pakistan Household &amp; Health Services</span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => navigate(user ? "/dashboard" : "/")}
              className="hover:text-gray-900 cursor-pointer"
            >
              {user ? "Workspace" : "Sign In"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/track/SH-2026-0001")}
              className="hover:text-gray-900 cursor-pointer"
            >
              Public Tracking
            </button>
          </div>
        </div>
      </footer>

      <AuthModal
        isOpen={authModalState.isOpen}
        initialMode={authModalState.mode}
        initialRole={authModalState.role}
        onClose={() => setAuthModalState((s) => ({ ...s, isOpen: false }))}
        onSuccess={() => {
          navigate("/dashboard");
        }}
      />

      {user && (
        <>
          <BookingModal
            service={bookingService}
            onClose={() => setBookingService(null)}
            onNeedAuth={() => openAuth({ mode: "login", role: "customer" })}
            onCreated={(booking) => {
              setBookingService(null);
              setPollSignal((s) => s + 1);
              triggerSync();
              if (booking?._id) {
                setReceiptBookingId(booking._id);
              }
              navigate("/dashboard");
            }}
          />

          <ChatDrawer
            booking={activeChatBooking}
            incomingMessages={incomingMessages}
            onClose={() => setActiveChatBooking(null)}
            onMessageSent={() => triggerSync()}
          />

          <ReceiptModal
            bookingId={receiptBookingId}
            onClose={() => setReceiptBookingId(null)}
            onOpenPublicTrack={(code) => navigate(`/track/${encodeURIComponent(code)}`)}
          />

          {user.role === "customer" && (
            <AiConciergeWidget
              isOpen={aiOpen}
              onToggle={() => setAiOpen((o) => !o)}
              onBookService={(svc) => {
                setAiOpen(false);
                setBookingService(svc);
              }}
            />
          )}
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SahulatShell />
    </AuthProvider>
  );
}
