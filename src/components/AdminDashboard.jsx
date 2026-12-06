import React, { useEffect, useState, useCallback, useRef } from "react";
import gsap from "gsap";
import {
  Download,
  FileSpreadsheet,
  ShieldCheck,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  UserPlus,
  X,
  MailCheck,
  Sparkles,
  Database,
  Cloud,
  Upload,
  Image as ImageIcon,
  Ban,
  Unlock,
} from "lucide-react";
import { apiRequest, apiDownloadFile } from "../utils/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useT } from "../i18n/translations.js";

const PAKISTAN_AREAS = [
  "Gulberg III, Lahore",
  "DHA Phase 4, Lahore",
  "Model Town, Lahore",
  "DHA Phase 5, Karachi",
  "Clifton Block 4, Karachi",
  "F-7 Markaz, Islamabad",
  "Bahria Town, Rawalpindi",
];

export function AdminDashboard({ pollSignal, onTriggerSync }) {
  const { token, user, lang, setLang } = useAuth();
  const t = useT(lang);

  const [tab, setTab] = useState("analytics");
  const [analytics, setAnalytics] = useState(null);
  const [envStatus, setEnvStatus] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [providers, setProviders] = useState([]);
  const [users, setUsers] = useState([]);
  const [services, setServices] = useState([]);
  const [heroImageUrl, setHeroImageUrl] = useState(
    "/src/assets/images/hero_editorial_concierge_1796544495078.jpg"
  );
  const [uploadingMediaId, setUploadingMediaId] = useState("");
  const [togglingUserId, setTogglingUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const mainRef = useRef(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [areaFilter, setAreaFilter] = useState("");
  const [flaggedOnly, setFlaggedOnly] = useState(false);

  const [providerFilter, setProviderFilter] = useState("All");
  const [userRoleFilter, setUserRoleFilter] = useState("All");

  // Add User / Provider / Admin modal state
  const [addUserOpen, setAddUserOpen] = useState(false);
  const [newRole, setNewRole] = useState("provider");
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newArea, setNewArea] = useState(PAKISTAN_AREAS[0]);
  const [newBusinessName, setNewBusinessName] = useState("");
  const [newCategory, setNewCategory] = useState("Home Services");
  const [preVerifyProvider, setPreVerifyProvider] = useState(true);
  const [creatingUser, setCreatingUser] = useState(false);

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
      const bParams = new URLSearchParams();
      if (statusFilter !== "All") bParams.set("status", statusFilter);
      if (categoryFilter !== "All") bParams.set("category", categoryFilter);
      if (areaFilter.trim()) bParams.set("area", areaFilter.trim());
      if (search.trim()) bParams.set("search", search.trim());
      if (flaggedOnly) bParams.set("flaggedOnly", "true");

      const uParams = new URLSearchParams();
      if (userRoleFilter !== "All") uParams.set("role", userRoleFilter);

      const [aRes, bRes, pRes, uRes, eRes, sRes, mRes] = await Promise.all([
        apiRequest("/admin/analytics", { token }),
        apiRequest(`/admin/bookings?${bParams.toString()}`, { token }),
        apiRequest(`/admin/providers?status=${encodeURIComponent(providerFilter)}`, { token }),
        apiRequest(`/admin/users?${uParams.toString()}`, { token }),
        apiRequest("/admin/env-status", { token }),
        apiRequest("/providers/services"),
        apiRequest("/providers/site-media"),
      ]);

      setAnalytics(aRes);
      setBookings(bRes.bookings || []);
      setProviders(pRes.providers || []);
      setUsers(uRes.users || []);
      setEnvStatus(eRes);
      setServices(sRes.services || []);
      if (mRes?.heroImageUrl) setHeroImageUrl(mRes.heroImageUrl);
    } catch (err) {
      setError(err.message || "Failed to load admin console");
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter, categoryFilter, areaFilter, search, flaggedOnly, providerFilter, userRoleFilter]);

  useEffect(() => {
    loadData();
  }, [loadData, pollSignal]);

  async function handleToggleUserAccess(targetUserId, nextActive, labelName) {
    if (!targetUserId) return;
    setError("");
    setFeedback("");
    setTogglingUserId(targetUserId);
    try {
      await apiRequest(`/admin/users/${targetUserId}/access`, {
        method: "PATCH",
        token,
        body: {
          isActive: nextActive,
          reason: nextActive ? "" : "Account blocked by Operations Admin.",
        },
      });
      setFeedback(
        nextActive
          ? `Unblocked account access for ${labelName || "user"}.`
          : `Blocked account access for ${labelName || "user"}.`
      );
      await loadData();
      onTriggerSync?.();
    } catch (err) {
      setError(err.message || "Could not update user access status.");
    } finally {
      setTogglingUserId("");
    }
  }

  async function handleUploadHeroImage(file) {
    if (!file) return;
    setError("");
    setFeedback("");
    setUploadingMediaId("hero");
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await apiRequest("/admin/site-media", {
        method: "POST",
        token,
        body: fd,
        isFormData: true,
      });
      if (res?.heroImageUrl) setHeroImageUrl(res.heroImageUrl);
      setFeedback("Landing hero banner photo updated successfully.");
    } catch (err) {
      setError(err.message || "Could not upload hero photo.");
    } finally {
      setUploadingMediaId("");
    }
  }

  async function handleAdminServiceImage(serviceId, file) {
    if (!file) return;
    setError("");
    setFeedback("");
    setUploadingMediaId(serviceId);
    try {
      const fd = new FormData();
      fd.append("image", file);
      await apiRequest(`/providers/me/services/${serviceId}/image`, {
        method: "PATCH",
        token,
        body: fd,
        isFormData: true,
      });
      setFeedback("Service card image updated successfully.");
      await loadData();
    } catch (err) {
      setError(err.message || "Could not upload service photo.");
    } finally {
      setUploadingMediaId("");
    }
  }

  async function handleVerifyProvider(profileId, decision) {
    setError("");
    setFeedback("");
    let rejectionReason = "";
    if (decision === "Rejected") {
      rejectionReason = "Uploaded credentials could not be matched; please re-upload clear CNIC & certificate.";
    }
    try {
      await apiRequest(`/admin/providers/${profileId}/verify`, {
        method: "PATCH",
        token,
        body: { decision, rejectionReason },
      });
      setFeedback(`Provider application marked ${decision}.`);
      await loadData();
      onTriggerSync?.();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleResolveDispute(bookingId) {
    setError("");
    try {
      await apiRequest(`/admin/bookings/${bookingId}/dispute`, {
        method: "PATCH",
        token,
        body: { resolutionNote: "Verified by Sahulat Ops — resolution logged in audit trail." },
      });
      setFeedback("Dispute resolved and logged to immutable booking history.");
      await loadData();
      onTriggerSync?.();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleExport(format) {
    setError("");
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "All") params.set("status", statusFilter);
      if (categoryFilter !== "All") params.set("category", categoryFilter);
      if (areaFilter.trim()) params.set("area", areaFilter.trim());

      await apiDownloadFile(`/admin/reports/${format}?${params.toString()}`, {
        token,
        filename: `sahulat-report-${new Date().toISOString().slice(0, 10)}.${format}`,
      });
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateManagedUser(e) {
    e.preventDefault();
    setError("");
    setFeedback("");
    setCreatingUser(true);
    try {
      const res = await apiRequest("/admin/users", {
        method: "POST",
        token,
        body: {
          name: newName,
          email: newEmail,
          password: newPassword,
          phone: newPhone,
          role: newRole,
          area: newArea,
          businessName: newRole === "provider" ? newBusinessName : undefined,
          categories: newRole === "provider" ? [newCategory] : undefined,
          preVerifyProvider: newRole === "provider" ? preVerifyProvider : false,
        },
      });
      setAddUserOpen(false);
      setNewName("");
      setNewEmail("");
      setNewPhone("");
      setNewPassword("");
      setNewBusinessName("");
      setFeedback(
        `Created ${res.user?.role} account for ${res.user?.name} (${res.user?.email}).`
      );
      await loadData();
      onTriggerSync?.();
    } catch (err) {
      setError(err.message || "Could not create user.");
    } finally {
      setCreatingUser(false);
    }
  }

  const kpis = analytics?.kpis || {};
  const maxStatus = Math.max(1, ...Object.values(analytics?.byStatus || { a: 1 }));
  const maxCat = Math.max(1, ...Object.values(analytics?.byCategory || { a: 1 }));

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        <aside className="lg:col-span-3 space-y-4">
          <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3 shadow-xs">
            <p className="text-[11px] uppercase tracking-wider text-gray-500 font-semibold">
              {t.adminDashboard}
            </p>
            <h1 className="font-display font-bold text-lg text-gray-900">{user?.name}</h1>
            <p className="text-xs text-gray-500">Operations &amp; Access Governance</p>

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
              { id: "analytics", label: t.tabAnalytics },
              { id: "bookings", label: t.tabAllBookings, count: bookings.length },
              { id: "providers", label: t.tabProviders, count: kpis.pendingProviders || 0 },
              { id: "users", label: t.tabUsers, count: users.length },
              { id: "media", label: lang === "ur" ? "تصاویر اور میڈیا" : "Media & Photos", count: services.length },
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

          <button
            type="button"
            onClick={() => {
              setNewRole("provider");
              setAddUserOpen(true);
            }}
            className="w-full py-2.5 px-4 text-xs font-semibold text-gray-900 bg-gray-200 hover:bg-gray-300 border border-gray-300 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Add User / Provider / Admin
          </button>
        </aside>

        <main ref={mainRef} className="lg:col-span-9 space-y-6">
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
          ) : tab === "analytics" ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display font-bold text-xl text-gray-900">
                  {t.tabAnalytics}
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleExport("csv")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-gray-300 bg-white hover:bg-gray-50 rounded-lg cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-gray-700" />
                    {t.exportCsv}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport("pdf")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-lg cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {t.exportPdf}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: "Total Bookings", value: kpis.totalBookings || 0 },
                  {
                    label: "Paid Volume (Rs.)",
                    value: `Rs. ${Number(kpis.paidRevenue || 0).toLocaleString()}`,
                  },
                  {
                    label: "Platform Fees (Rs.)",
                    value: `Rs. ${Number(kpis.platformFees || 0).toLocaleString()}`,
                  },
                  {
                    label: "Pending Approvals",
                    value: kpis.pendingProviders || 0,
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5"
                  >
                    <p className="text-xs text-gray-500">{kpi.label}</p>
                    <p className="text-xl sm:text-2xl font-mono-tabular font-bold text-gray-900 mt-1">
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
                  <h3 className="font-display font-bold text-sm text-gray-900">
                    Bookings by Status
                  </h3>
                  <div className="space-y-3">
                    {Object.entries(analytics?.byStatus || {}).map(([st, count]) => (
                      <div key={st} className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="text-gray-700 font-medium">{st}</span>
                          <span className="font-mono-tabular font-semibold text-gray-900">
                            {count}
                          </span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gray-700 rounded-full"
                            style={{ width: `${Math.round((count / maxStatus) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
                  <h3 className="font-display font-bold text-sm text-gray-900">
                    Bookings by Category &amp; Area
                  </h3>
                  <div className="space-y-3">
                    {Object.entries(analytics?.byCategory || {}).map(([cat, count]) => (
                      <div key={cat} className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="text-gray-700 font-medium">{cat}</span>
                          <span className="font-mono-tabular font-semibold text-gray-900">
                            {count}
                          </span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gray-500 rounded-full"
                            style={{ width: `${Math.round((count / maxCat) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="pt-3 border-t border-gray-100 space-y-1.5">
                    <p className="text-xs font-semibold text-gray-700">Active Neighbourhoods</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
                      {Object.entries(analytics?.byArea || {}).map(([ar, count]) => (
                        <span key={ar} className="font-mono-tabular">
                          {ar}: <strong>{count}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {envStatus && (
                <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-sm text-gray-900">
                      Server Environment Readiness
                    </h3>
                    <span className="text-xs text-gray-500">
                      Configure variables in backend .env or runtime Secrets
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-lg border border-gray-200 bg-gray-50 flex items-center gap-2.5">
                      <MailCheck className="w-4 h-4 text-gray-700 shrink-0" />
                      <div>
                        <p className="font-semibold text-gray-900">SMTP Mailer</p>
                        <p className="text-gray-600">
                          {envStatus.smtpConfigured ? "Active" : "Unconfigured"}
                        </p>
                      </div>
                    </div>
                    <div className="p-3 rounded-lg border border-gray-200 bg-gray-50 flex items-center gap-2.5">
                      <Sparkles className="w-4 h-4 text-gray-700 shrink-0" />
                      <div>
                        <p className="font-semibold text-gray-900">Gemini AI</p>
                        <p className="text-gray-600">
                          {envStatus.geminiConfigured ? "Active" : "Needs Key"}
                        </p>
                      </div>
                    </div>
                    <div className="p-3 rounded-lg border border-gray-200 bg-gray-50 flex items-center gap-2.5">
                      <Cloud className="w-4 h-4 text-gray-700 shrink-0" />
                      <div>
                        <p className="font-semibold text-gray-900">Cloudinary</p>
                        <p className="text-gray-600">
                          {envStatus.cloudinaryConfigured ? "Cloud Active" : "Local Fallback"}
                        </p>
                      </div>
                    </div>
                    <div className="p-3 rounded-lg border border-gray-200 bg-gray-50 flex items-center gap-2.5">
                      <Database className="w-4 h-4 text-gray-700 shrink-0" />
                      <div>
                        <p className="font-semibold text-gray-900">Database</p>
                        <p className="text-gray-600">
                          {envStatus.mongoConfigured ? "MongoDB" : "JSON Store"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : tab === "bookings" ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display font-bold text-xl text-gray-900">
                  {t.tabAllBookings}
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleExport("csv")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-gray-300 bg-white rounded-lg cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-gray-700" />
                    {t.exportCsv}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport("pdf")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-gray-700 rounded-lg cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {t.exportPdf}
                  </button>
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tracking #, name..."
                    className="w-full pl-8 pr-2 py-2 text-xs border border-gray-300 rounded-lg"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-2.5 py-2 text-xs border border-gray-300 rounded-lg bg-white"
                >
                  <option value="All">All Statuses</option>
                  {["Requested", "Accepted", "On the way", "In Progress", "Completed", "Cancelled"].map(
                    (s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    )
                  )}
                </select>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-2.5 py-2 text-xs border border-gray-300 rounded-lg bg-white"
                >
                  <option value="All">All Categories</option>
                  <option value="Home Services">Home Services</option>
                  <option value="Health Appointments">Health Appointments</option>
                  <option value="Bills & Errands">Bills &amp; Errands</option>
                  <option value="Tutoring">Tutoring</option>
                </select>
                <input
                  type="text"
                  value={areaFilter}
                  onChange={(e) => setAreaFilter(e.target.value)}
                  placeholder="Filter area..."
                  className="px-2.5 py-2 text-xs border border-gray-300 rounded-lg"
                />
                <label className="flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={flaggedOnly}
                    onChange={(e) => setFlaggedOnly(e.target.checked)}
                    className="accent-gray-700"
                  />
                  Flagged Disputes Only
                </label>
              </div>

              <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[680px]">
                  <thead className="bg-gray-100 border-b border-gray-200 text-gray-600">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Tracking #</th>
                      <th className="py-3 px-4 font-semibold">Service &amp; Area</th>
                      <th className="py-3 px-4 font-semibold">Customer</th>
                      <th className="py-3 px-4 font-semibold">Provider</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Total</th>
                      <th className="py-3 px-4 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {bookings.map((b) => (
                      <tr key={b._id} className="hover:bg-gray-50">
                        <td className="py-3 px-4 font-mono-tabular font-semibold text-gray-900">
                          {b.trackingNumber}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-gray-900">{b.category}</div>
                          <div className="text-gray-500">{b.area}</div>
                        </td>
                        <td className="py-3 px-4 text-gray-700">{b.customerId?.name}</td>
                        <td className="py-3 px-4 text-gray-700">{b.providerId?.name}</td>
                        <td className="py-3 px-4 font-medium text-gray-900">
                          {b.status}
                          {b.disputeFlag?.isFlagged && (
                            <span className="block text-[11px] text-gray-600">
                              Dispute: {b.disputeFlag.status}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-right font-semibold text-gray-900">
                          Rs. {Number(b.totalAmount).toLocaleString()}
                        </td>
                        <td className="py-3 px-4">
                          {b.disputeFlag?.isFlagged && b.disputeFlag?.status !== "Resolved" ? (
                            <button
                              type="button"
                              onClick={() => handleResolveDispute(b._id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-gray-200 text-gray-900 border border-gray-300 rounded cursor-pointer"
                            >
                              <AlertTriangle className="w-3 h-3" />
                              Resolve
                            </button>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === "providers" ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display font-bold text-xl text-gray-900">{t.tabProviders}</h2>
                <div className="flex items-center gap-2">
                  <select
                    value={providerFilter}
                    onChange={(e) => setProviderFilter(e.target.value)}
                    className="px-3 py-1.5 text-xs border border-gray-300 rounded-lg bg-white"
                  >
                    <option value="All">All Applications</option>
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setNewRole("provider");
                      setAddUserOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-lg cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Add Provider
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {providers.map((p) => {
                  const accountUserId = p.userId?._id;
                  const accountIsActive = p.userId?.isActive !== false;
                  return (
                    <div
                      key={p._id}
                      className="bg-white border border-gray-200 rounded-xl p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <h3 className="font-display font-bold text-base text-gray-900 flex items-center gap-2">
                            {p.businessName}
                            {p.verifiedBadge && <ShieldCheck className="w-4 h-4 text-gray-700" />}
                          </h3>
                          <p className="text-xs text-gray-600 mt-0.5">
                            Applicant: {p.userId?.name} ({p.userId?.email}) · CNIC ****{p.cnicLast4}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">{p.bio}</p>
                        </div>
                        <div className="text-right space-y-1">
                          <span className="block text-xs font-semibold text-gray-800">
                            Verification: {p.verificationStatus}
                          </span>
                          <span className="block text-[11px] font-semibold text-gray-600">
                            Account: {accountIsActive ? "Active" : "Blocked"}
                          </span>
                        </div>
                      </div>

                      {(p.documents || []).length > 0 && (
                        <div className="flex flex-wrap gap-3 text-xs pt-2 border-t border-gray-100">
                          {p.documents.map((d, i) => (
                            <a
                              key={i}
                              href={d.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-gray-800 hover:text-gray-950 font-medium underline"
                            >
                              {d.label || d.filename}
                            </a>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleVerifyProvider(p._id, "Approved")}
                            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-lg cursor-pointer"
                          >
                            {t.approve}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleVerifyProvider(p._id, "Rejected")}
                            className="px-3.5 py-1.5 text-xs font-semibold text-gray-800 border border-gray-300 hover:bg-gray-100 rounded-lg cursor-pointer"
                          >
                            {t.reject}
                          </button>
                        </div>

                        {accountUserId && (
                          <button
                            type="button"
                            disabled={togglingUserId === accountUserId}
                            onClick={() =>
                              handleToggleUserAccess(
                                accountUserId,
                                !accountIsActive,
                                p.userId?.name || p.businessName
                              )
                            }
                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                              accountIsActive
                                ? "text-gray-900 bg-gray-200 hover:bg-gray-300 border border-gray-300"
                                : "text-white bg-gray-700 hover:bg-gray-800"
                            }`}
                          >
                            {accountIsActive ? (
                              <>
                                <Ban className="w-3.5 h-3.5" />
                                Block Provider
                              </>
                            ) : (
                              <>
                                <Unlock className="w-3.5 h-3.5" />
                                Unblock Provider
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : tab === "users" ? (
            <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
              <div className="px-5 py-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-base text-gray-900">{t.tabUsers}</h2>
                  <p className="text-xs text-gray-500">
                    Block or unblock customer, provider, and staff access immediately.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="px-3 py-1.5 text-xs border border-gray-300 rounded-lg bg-white"
                  >
                    <option value="All">All Roles</option>
                    <option value="customer">Customers</option>
                    <option value="provider">Providers</option>
                    <option value="admin">Admins</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setNewRole("customer");
                      setAddUserOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-lg cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    New Account
                  </button>
                </div>
              </div>
              <table className="w-full text-left text-xs min-w-[700px]">
                <thead className="bg-gray-100 border-b border-gray-200 text-gray-600">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Name</th>
                    <th className="py-3 px-4 font-semibold">Email</th>
                    <th className="py-3 px-4 font-semibold">Role</th>
                    <th className="py-3 px-4 font-semibold">Area</th>
                    <th className="py-3 px-4 font-semibold">Access Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Wallet Balance</th>
                    <th className="py-3 px-4 font-semibold text-right">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {users.map((u) => {
                    const isSelf = String(u._id) === String(user?._id);
                    const isActive = u.isActive !== false;
                    return (
                      <tr key={u._id} className="hover:bg-gray-50">
                        <td className="py-3 px-4 font-semibold text-gray-900">{u.name}</td>
                        <td className="py-3 px-4 text-gray-600">{u.email}</td>
                        <td className="py-3 px-4 capitalize font-medium text-gray-800">{u.role}</td>
                        <td className="py-3 px-4 text-gray-600">{u.area}</td>
                        <td className="py-3 px-4 font-semibold text-gray-800">
                          {isActive ? "Active" : "Blocked"}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-right text-gray-900">
                          Rs. {Number(u.walletBalance || 0).toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {isSelf ? (
                            <span className="text-[11px] text-gray-400">Current Session</span>
                          ) : (
                            <button
                              type="button"
                              disabled={togglingUserId === u._id}
                              onClick={() => handleToggleUserAccess(u._id, !isActive, u.name)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md cursor-pointer ${
                                isActive
                                  ? "bg-gray-200 hover:bg-gray-300 text-gray-900 border border-gray-300"
                                  : "bg-gray-700 hover:bg-gray-800 text-white"
                              }`}
                            >
                              {isActive ? (
                                <>
                                  <Ban className="w-3 h-3" />
                                  Block
                                </>
                              ) : (
                                <>
                                  <Unlock className="w-3 h-3" />
                                  Unblock
                                </>
                              )}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display font-bold text-lg text-gray-900 flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-gray-700" />
                      Portal Hero Banner Photo
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Upload JPG, PNG, or WEBP — stored on Cloudinary when configured, or locally on the server.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-lg cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingMediaId === "hero" ? "Uploading..." : "Change Hero Photo"}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      disabled={uploadingMediaId === "hero"}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadHeroImage(file);
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="h-44 sm:h-52 rounded-xl overflow-hidden border border-gray-200 bg-gray-100">
                  <img
                    src={heroImageUrl}
                    alt="Current Sahulat Hero Banner"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-4">
                <div>
                  <h3 className="font-display font-bold text-base text-gray-900">
                    Marketplace Service Card Images ({services.length})
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Click Upload New Image next to any service to replace its marketplace photo immediately.
                  </p>
                </div>

                <div className="divide-y divide-gray-100">
                  {services.map((svc) => (
                    <div
                      key={svc._id}
                      className="py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-16 h-12 rounded-lg overflow-hidden bg-gray-100 border border-gray-200 shrink-0 flex items-center justify-center text-[10px] text-gray-400">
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
                          <p className="text-[11px] text-gray-500">
                            {svc.category} · {svc.area}
                          </p>
                        </div>
                      </div>

                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-900 bg-gray-100 hover:bg-gray-200 border border-gray-200 rounded-lg cursor-pointer">
                        <Upload className="w-3.5 h-3.5 text-gray-700" />
                        {uploadingMediaId === svc._id ? "Uploading..." : "Upload New Image"}
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp"
                          disabled={uploadingMediaId === svc._id}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleAdminServiceImage(svc._id, file);
                            e.target.value = "";
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Admin Add User / Provider / Admin Modal */}
      {addUserOpen && (
        <div className="fixed inset-0 z-50 bg-gray-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-xl w-full max-w-md shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-5 py-4 bg-gray-100 border-b border-gray-200 text-gray-900 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-gray-500 font-semibold">
                  Admin Provisioning
                </p>
                <h3 className="font-display font-bold text-base">
                  Add User, Provider, or Admin
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAddUserOpen(false)}
                className="p-1.5 text-gray-500 hover:text-gray-900 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateManagedUser} className="p-5 space-y-3.5 overflow-y-auto">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Role</label>
                <div className="grid grid-cols-3 gap-2">
                  {["customer", "provider", "admin"].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setNewRole(r)}
                      className={`py-2 px-2 text-xs font-semibold rounded-lg border capitalize cursor-pointer ${
                        newRole === r
                          ? "bg-gray-700 text-white border-gray-700"
                          : "border-gray-200 text-gray-600 hover:bg-gray-50"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Bilal Qureshi"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-gray-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="user@sahulat.pk"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-gray-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+92 300 ..."
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-gray-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-gray-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Neighbourhood
                  </label>
                  <select
                    value={newArea}
                    onChange={(e) => setNewArea(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                  >
                    {PAKISTAN_AREAS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {newRole === "provider" && (
                <div className="p-3.5 bg-gray-50 border border-gray-200 rounded-lg space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Business / Clinic Name
                    </label>
                    <input
                      type="text"
                      value={newBusinessName}
                      onChange={(e) => setNewBusinessName(e.target.value)}
                      placeholder="e.g. Clifton Home Clinic"
                      className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Primary Category
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg"
                    >
                      <option value="Home Services">Home Services</option>
                      <option value="Health Appointments">Health Appointments</option>
                      <option value="Bills & Errands">Bills &amp; Errands</option>
                      <option value="Tutoring">Tutoring</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-medium text-gray-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preVerifyProvider}
                      onChange={(e) => setPreVerifyProvider(e.target.checked)}
                      className="accent-gray-700"
                    />
                    Pre-approve Sahulat Verified Badge immediately
                  </label>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddUserOpen(false)}
                  className="px-4 py-2 text-xs font-semibold border border-gray-300 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingUser}
                  className="px-5 py-2 text-xs font-semibold text-white bg-gray-700 hover:bg-gray-800 rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  {creatingUser ? "Creating..." : `Create ${newRole}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
