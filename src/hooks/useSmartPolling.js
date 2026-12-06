import { useEffect, useRef, useCallback } from "react";
import { apiRequest } from "../utils/api.js";

/**
 * Adaptive Smart Polling Hook (Zero Socket.IO)
 * - Active mode (activeBookingId open or recent interaction): polls every 4s
 * - Idle mode: backs off to 15s, then 25s
 * - Tab hidden (visibilitychange): pauses network polling immediately
 * - Tab visible again or manual triggerSync(): fires immediate catch-up sync
 */
export function useSmartPolling({ token, activeBookingId = null, onDelta }) {
  const lastSyncRef = useRef(null);
  const timerRef = useRef(null);
  const idleTicksRef = useRef(0);
  const onDeltaRef = useRef(onDelta);
  onDeltaRef.current = onDelta;

  const getIntervalMs = useCallback(() => {
    if (activeBookingId) return 4000;
    if (idleTicksRef.current < 3) return 8000;
    if (idleTicksRef.current < 8) return 15000;
    return 25000;
  }, [activeBookingId]);

  const runPoll = useCallback(
    async (forceFull = false) => {
      if (!token) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }

      const params = new URLSearchParams();
      if (!forceFull && lastSyncRef.current) {
        params.set("since", lastSyncRef.current);
      }
      if (activeBookingId) {
        params.set("bookingId", activeBookingId);
      }

      try {
        const data = await apiRequest(`/poll?${params.toString()}`, { token });
        if (data?.serverTime) {
          lastSyncRef.current = data.serverTime;
        }
        const hasActivity =
          (data?.notifications?.length || 0) > 0 ||
          (data?.updatedBookings?.length || 0) > 0 ||
          (data?.newMessages?.length || 0) > 0;

        if (hasActivity) {
          idleTicksRef.current = 0;
        } else {
          idleTicksRef.current += 1;
        }

        if (onDeltaRef.current) {
          onDeltaRef.current(data);
        }
      } catch {
        // Back off gently on transient network errors
        idleTicksRef.current += 2;
      }
    },
    [token, activeBookingId]
  );

  const scheduleNext = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (!token) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;

    timerRef.current = setTimeout(async () => {
      await runPoll(false);
      scheduleNext();
    }, getIntervalMs());
  }, [token, runPoll, getIntervalMs]);

  const triggerSync = useCallback(async () => {
    idleTicksRef.current = 0;
    await runPoll(false);
    scheduleNext();
  }, [runPoll, scheduleNext]);

  useEffect(() => {
    if (!token) {
      if (timerRef.current) clearTimeout(timerRef.current);
      lastSyncRef.current = null;
      return;
    }

    idleTicksRef.current = 0;
    runPoll(true).then(() => scheduleNext());

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        idleTicksRef.current = 0;
        runPoll(false).then(() => scheduleNext());
      } else if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [token, activeBookingId, runPoll, scheduleNext]);

  return { triggerSync };
}
