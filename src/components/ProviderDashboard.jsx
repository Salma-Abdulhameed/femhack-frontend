import React, { useEffect, useState, useCallback, useRef } from "react";
import gsap from "gsap";
import {
  ShieldCheck,
  Calendar,
  MessageSquare,
  Upload,
  Star,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { apiRequest } from "../utils/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useT } from "../i18n/translations.js";

const NEXT_STATUS_BY_CURRENT = {
  Requested: ["Accepted", "Cancelled"],
  Accepted: ["On the way", "In Progress", "Cancelled"],
  "On the way": ["In Progress", "Cancelled"],
  "In Progress": ["Completed"],
};

export function ProviderDashboard({ pollSignal, onOpenChat, onTriggerSync }) {
  const { token, user, lang, setLang } = useAuth();
  const t = useT(lang);

  const [tab, setTab] = useState("jobs");
  const [dashboard, setDashboard] = useState({ profile: null, services: [], slots: [], reviews: [] });
  const [jobs, setJobs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const mainRef = useRef(null);

  const [slotDate, setSlotDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [slotStart, setSlotStart] = useState("10:00");
  const [slotEnd, setSlotEnd] = useState("11:30");

  const [businessName, setBusinessName] = useState("");
  const [cnicLast4, setCnicLast4] = useState("");
  const [bio, setBio] = useState("");
  const [docLabel, setDocLabel] = useState("CNIC / License Document");
  const [selectedFiles, setSelectedFiles] = useState([]);

  const [svcTitle, setSvcTitle] = useState("");
  const [svcCategory, setSvcCategory] = useState("Home Services");
  const [svcArea, setSvcArea] = useState(user?.area || "Gulberg III, Lahore");
  const [svcPrice, setSvcPrice] = useState("2200");
  const [svcDesc, setSvcDesc] = useState("");
  const [svcImage, setSvcImage] = useState(null);
  const [updatingSvcId, setUpdatingSvcId] = useState("");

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
      const [pRes, bRes, nRes] = await Promise.all([
        apiRequest("/providers/me/dashboard", { token }),
        apiRequest("/bookings", { token }),
        apiRequest("/poll/notifications", { token }),
      ]);
      setDashboard(pRes);
      if (pRes.profile) {
        setBusinessName((prev) => prev || pRes.profile.businessName || "");
        setCnicLast4((prev) => prev || pRes.profile.cnicLast4 || "");
        setBio((prev) => prev || pRes.profile.bio || "");
      }
      setJobs(bRes.bookings || []);
      setNotifications(nRes.notifications || []);
    } catch (err) {
      setError(err.message || "Failed to load provider workspace");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData, pollSignal]);

  async function handleStatusUpdate(bookingId, status) {
    setError("");
    setFeedback("");
    try {
      await apiRequest(`/bookings/${bookingId}/status`, {
        method: "PATCH",
        token,
        body: { status, note: `Updated to ${status} by ${user?.name}` },
      });
      setFeedback(`Booking updated to ${status}.`);
      await loadData();
      onTriggerSync?.();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateSlot(e) {
    e.preventDefault();
    setError("");
    setFeedback("");
    try {
      await apiRequest("/providers/me/availability", {
        method: "POST",
        token,
        body: { date: slotDate, startTime: slotStart, endTime: slotEnd },
      });
      setFeedback(`Added availability slot on ${slotDate} (${slotStart}–${slotEnd}).`);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteSlot(slotId) {
    setError("");
    try {
      await apiRequest(`/providers/me/availability/${slotId}`, {
        method: "DELETE",
        token,
      });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUploadProfile(e) {
    e.preventDefault();
    setError("");
    setFeedback("");
    try {
      const fd = new FormData();
      fd.append("businessName", businessName);
      fd.append("cnicLast4", cnicLast4);
      fd.append("bio", bio);
      fd.append("docLabel", docLabel);
      for (const f of selectedFiles) {
        fd.append("documents", f);
      }

      await apiRequest("/providers/me/profile", {
        method: "POST",
        token,
        body: fd,
        isFormData: true,
      });
      setSelectedFiles([]);
      setFeedback("Profile & verification documents submitted for Admin review.");
      await loadData();
      onTriggerSync?.();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateService(e) {
    e.preventDefault();
    setError("");
    setFeedback("");
    try {
      const fd = new FormData();
      fd.append("title", svcTitle);
      fd.append("category", svcCategory);
      fd.append("area", svcArea);
      fd.append("basePrice", String(Number(svcPrice)));
      fd.append("description", svcDesc);
      if (svcImage) {
        fd.append("image", svcImage);
      }

      await apiRequest("/providers/me/services", {
        method: "POST",
        token,
        body: fd,
        isFormData: true,
      });
      setSvcTitle("");
      setSvcDesc("");
      setSvcImage(null);
      setFeedback("New service published to Sahulat marketplace.");
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUpdateServiceImage(serviceId, file) {
    if (!file) return;
    setError("");
    setFeedback("");
    setUpdatingSvcId(serviceId);
    try {
      const fd = new FormData();
      fd.append("image", file);
      await apiRequest(`/providers/me/services/${serviceId}/image`, {
        method: "PATCH",
        token,
        body: fd,
        isFormData: true,
      });
      setFeedback("Service photo updated successfully.");
      await loadData();
    } catch (err) {
      setError(err.message || "Could not upload image.");
    } finally {
      setUpdatingSvcId("");
    }
  }

  const profile = dashboard.profile;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        <aside className="lg:col-span-3 space-y-4">
          <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3 shadow-xs">
            <p className="text-[11px] uppercase tracking-wider text-gray-500 font-semibold">
              {t.providerDashboard}
            </p>
            <h1 className="font-display font-bold text-lg text-gray-900">
              {profile?.businessName || user?.name}
            </h1>

            <div className="pt-2 border-t border-gray-200 flex items-center justify-between text-xs">
              <span className="text-gray-500">Trust Status</span>
              {profile?.verifiedBadge ? (
                <span className="inline-flex items-center gap-1 font-semibold text-gray-900">
                  <ShieldCheck className="w-4 h-4 text-gray-700" />
                  {t.verifiedProvider}
                </span>
              ) : (
                <span className="font-semibold text-gray-700">
                  {profile?.verificationStatus || "Pending"}
                </span>
              )}
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500">Rating</span>
              <span className="font-mono-tabular font-semibold text-gray-900 inline-flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-gray-600 text-gray-600" />
                {Number(profile?.ratingAvg || 0).toFixed(1)} ({profile?.reviewCount || 0})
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
              { id: "jobs", label: t.tabJobs, count: jobs.length },
              { id: "availability", label: t.tabAvailability, count: dashboard.slots?.length || 0 },
              { id: "verification", label: t.tabVerification },
              { id: "services", label: t.tabEarnings },
              {
                id: "notifications",
                label: t.tabNotifications,
                count: notifications.filter((n) => !n.isRead).length,
              },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`lg:w-full px-3.5 py-2.5 text-left text-xs font-semibold rounded-lg flex items-center justify-between gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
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
          ) : tab === "jobs" ? (
            <div className="space-y-4">
              <h2 className="font-display font-bold text-xl text-gray-900">{t.tabJobs}</h2>
              {jobs.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-xl p-10 text-center text-sm text-gray-500">
                  No jobs assigned yet. Ensure your availability slots and services are published.
                </div>
              ) : (
                jobs.map((job) => {
                  const nextStates = NEXT_STATUS_BY_CURRENT[job.status] || [];
                  return (
                    <div
                      key={job._id}
                      className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="text-xs text-gray-500 flex items-center gap-2">
                            <span className="font-mono-tabular font-bold text-gray-800">
                              {job.trackingNumber}
                            </span>
                            <span>·</span>
                            <span>{job.area}</span>
                          </div>
                          <h3 className="font-display font-bold text-base text-gray-900 mt-1">
                            {job.serviceId?.title || job.category}
                          </h3>
                          <p className="text-xs text-gray-600 mt-0.5">
                            Customer: {job.customerId?.name} ({job.customerId?.phone || "Verified"}) ·{" "}
                            <span className="font-mono-tabular">
                              {job.scheduledDate} {job.scheduledTime}
                            </span>
                          </p>
                          <p className="text-xs text-gray-500 mt-1">Address: {job.address}</p>
                        </div>

                        <div className="sm:text-right">
                          <p className="text-sm font-semibold text-gray-900">
                            {t.statuses[job.status] || job.status}
                          </p>
                          <p className="text-xs font-mono-tabular text-gray-600 mt-0.5">
                            Rs. {Number(job.basePrice).toLocaleString()} Payout · {job.paymentStatus}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100">
                        <button
                          type="button"
                          onClick={() => onOpenChat(job)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-700 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-gray-600" />
                          {t.openChat}
                        </button>

                        <div className="flex flex-wrap items-center gap-2">
                          {nextStates.map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => handleStatusUpdate(job._id, st)}
                              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                                st === "Cancelled"
                                  ? "border border-gray-300 text-gray-800 hover:bg-gray-100"
                                  : "bg-gray-700 text-white hover:bg-gray-800"
                              }`}
                            >
                              Mark {st}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : tab === "availability" ? (
            <div className="space-y-5">
              <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-4">
                <h2 className="font-display font-bold text-base text-gray-900 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-600" />
                  Add Availability Window (Conflict Guard Enabled)
                </h2>
                <form onSubmit={handleCreateSlot} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Date</label>
                    <input
                      type="date"
                      required
                      value={slotDate}
                      onChange={(e) => setSlotDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono-tabular border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Start Time</label>
                    <input
                      type="time"
                      required
                      value={slotStart}
                      onChange={(e) => setSlotStart(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono-tabular border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">End Time</label>
                    <input
                      type="time"
                      required
                      value={slotEnd}
                      onChange={(e) => setSlotEnd(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono-tabular border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-lg cursor-pointer"
                    >
                      + Add Slot
                    </button>
                  </div>
                </form>
              </div>

              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-gray-200">
                  <h3 className="font-display font-bold text-sm text-gray-900">
                    Scheduled Windows
                  </h3>
                </div>
                <div className="divide-y divide-gray-100">
                  {(dashboard.slots || []).map((slot) => (
                    <div
                      key={slot._id}
                      className="px-5 py-3 flex items-center justify-between text-xs"
                    >
                      <div className="font-mono-tabular text-gray-900">
                        <strong>{slot.date}</strong> · {slot.startTime} – {slot.endTime}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-gray-700">
                          {slot.isBooked ? "Reserved" : "Open"}
                        </span>
                        {!slot.isBooked && (
                          <button
                            type="button"
                            onClick={() => handleDeleteSlot(slot._id)}
                            aria-label="Delete slot"
                            className="p-1.5 text-gray-400 hover:text-gray-800 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : tab === "verification" ? (
            <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-200 pb-4">
                <div>
                  <h2 className="font-display font-bold text-lg text-gray-900">
                    Provider Verification &amp; Credentials
                  </h2>
                  <p className="text-xs text-gray-600 mt-1">
                    Upload CNIC, TEVTA/PMDC certificates, or degree scans (JPG, PNG, WEBP, PDF).
                  </p>
                </div>
                <span className="text-xs font-semibold text-gray-800">
                  Status: {profile?.verificationStatus || "Pending"}
                </span>
              </div>

              {profile?.rejectionReason && (
                <div className="p-3 bg-gray-100 border border-gray-300 rounded-lg text-xs text-gray-900">
                  Rejection Reason: {profile.rejectionReason}
                </div>
              )}

              <form onSubmit={handleUploadProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Business / Practice Name
                    </label>
                    <input
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      CNIC Last 4 Digits
                    </label>
                    <input
                      type="text"
                      maxLength={4}
                      value={cnicLast4}
                      onChange={(e) => setCnicLast4(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono-tabular border border-gray-300 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Bio</label>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Document Label
                    </label>
                    <input
                      type="text"
                      value={docLabel}
                      onChange={(e) => setDocLabel(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Attach Verification Files
                    </label>
                    <input
                      type="file"
                      multiple
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))}
                      className="w-full text-xs text-gray-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-gray-100 file:text-gray-900"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-lg cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Save &amp; Submit Documents
                </button>
              </form>

              {(profile?.documents || []).length > 0 && (
                <div className="pt-4 border-t border-gray-200 space-y-2">
                  <p className="text-xs font-semibold text-gray-700">Submitted Documents</p>
                  <div className="divide-y divide-gray-100 border border-gray-200 rounded-lg">
                    {profile.documents.map((doc, idx) => (
                      <div key={idx} className="px-4 py-2.5 flex items-center justify-between text-xs">
                        <span className="text-gray-800 font-medium">
                          {doc.label} — {doc.filename}
                        </span>
                        <a
                          href={doc.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-gray-800 font-semibold hover:underline"
                        >
                          View
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : tab === "services" ? (
            <div className="space-y-5">
              <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-4">
                <h2 className="font-display font-bold text-base text-gray-900 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-gray-600" />
                  Publish New Service Listing
                </h2>
                <form onSubmit={handleCreateService} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={svcTitle}
                    onChange={(e) => setSvcTitle(e.target.value)}
                    placeholder="Service title (e.g. Geyser Thermostat Repair)"
                    className="px-3 py-2 text-sm border border-gray-300 rounded-lg"
                  />
                  <select
                    value={svcCategory}
                    onChange={(e) => setSvcCategory(e.target.value)}
                    className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                  >
                    <option value="Home Services">Home Services</option>
                    <option value="Health Appointments">Health Appointments</option>
                    <option value="Bills & Errands">Bills &amp; Errands</option>
                    <option value="Tutoring">Tutoring</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={svcArea}
                    onChange={(e) => setSvcArea(e.target.value)}
                    placeholder="Area (e.g. Gulberg III, Lahore)"
                    className="px-3 py-2 text-sm border border-gray-300 rounded-lg"
                  />
                  <input
                    type="number"
                    required
                    min={300}
                    value={svcPrice}
                    onChange={(e) => setSvcPrice(e.target.value)}
                    placeholder="Base Price Rs."
                    className="px-3 py-2 text-sm font-mono-tabular border border-gray-300 rounded-lg"
                  />
                  <textarea
                    rows={2}
                    value={svcDesc}
                    onChange={(e) => setSvcDesc(e.target.value)}
                    placeholder="Brief service scope..."
                    className="sm:col-span-2 px-3 py-2 text-sm border border-gray-300 rounded-lg"
                  />
                  <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex-1">
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Service Cover Photo (Optional — JPG, PNG, WEBP)
                      </label>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp"
                        onChange={(e) => setSvcImage(e.target.files?.[0] || null)}
                        className="w-full text-xs text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-gray-100 file:text-gray-900"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2.5 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-lg cursor-pointer self-start sm:self-end"
                    >
                      Publish Service
                    </button>
                  </div>
                </form>
              </div>

              <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-3">
                <h3 className="font-display font-bold text-sm text-gray-900">
                  My Published Services &amp; Photos ({dashboard.services?.length || 0})
                </h3>
                {(dashboard.services || []).length === 0 ? (
                  <p className="text-xs text-gray-500">No services published yet.</p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {dashboard.services.map((svc) => (
                      <div
                        key={svc._id}
                        className="py-3 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-14 h-11 rounded-lg overflow-hidden bg-gray-100 border border-gray-200 shrink-0 flex items-center justify-center text-[10px] text-gray-400">
                            {svc.imageUrl ? (
                              <img
                                src={svc.imageUrl}
                                alt={svc.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              "No img"
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-gray-900 truncate">
                              {svc.title}
                            </p>
                            <p className="text-[11px] text-gray-500 font-mono-tabular">
                              {svc.category} · Rs. {Number(svc.basePrice).toLocaleString()}
                            </p>
                          </div>
                        </div>

                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-900 bg-gray-100 hover:bg-gray-200 border border-gray-200 rounded-lg cursor-pointer">
                          <Upload className="w-3.5 h-3.5 text-gray-700" />
                          {updatingSvcId === svc._id ? "Uploading..." : "Change Photo"}
                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp"
                            disabled={updatingSvcId === svc._id}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleUpdateServiceImage(svc._id, file);
                              e.target.value = "";
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-3">
                <h3 className="font-display font-bold text-sm text-gray-900">
                  Customer Reviews ({dashboard.reviews?.length || 0})
                </h3>
                {(dashboard.reviews || []).length === 0 ? (
                  <p className="text-xs text-gray-500">No reviews yet.</p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {dashboard.reviews.map((rev) => (
                      <div key={rev._id} className="py-3 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-gray-900">
                            {rev.customerId?.name || "Customer"}
                          </span>
                          <span className="font-mono-tabular font-bold text-gray-800">
                            {rev.rating} ★
                          </span>
                        </div>
                        <p className="text-gray-600">{rev.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100">
              {notifications.length === 0 ? (
                <p className="p-6 text-xs text-gray-500">No notifications yet.</p>
              ) : (
                notifications.map((n) => (
                  <div key={n._id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-semibold text-gray-900">{n.title}</p>
                      <p className="text-gray-600 mt-0.5">{n.message}</p>
                    </div>
                    <span className="font-mono-tabular text-gray-400">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
