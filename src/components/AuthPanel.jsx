import React, { useState, useEffect } from "react";
import { Lock } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest } from "../utils/api.js";

const PAKISTAN_AREAS = [
  "Gulberg III, Lahore",
  "DHA Phase 4, Lahore",
  "Model Town, Lahore",
  "DHA Phase 5, Karachi",
  "Clifton Block 4, Karachi",
  "F-7 Markaz, Islamabad",
  "Bahria Town, Rawalpindi",
];

export function AuthPanel({ initialMode = "login", initialRole = "customer", onSuccess }) {
  const { login, register, lang } = useAuth();
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState(initialRole);
  const [area, setArea] = useState(PAKISTAN_AREAS[0]);
  const [businessName, setBusinessName] = useState("");
  const [adminInviteCode, setAdminInviteCode] = useState("");
  const [adminStatus, setAdminStatus] = useState({
    inviteCodeConfigured: false,
    canClaimFirstAdmin: true,
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setRole(initialRole);
    setError("");
    apiRequest("/auth/admin-status")
      .then((res) => setAdminStatus(res))
      .catch(() => {});
  }, [initialMode, initialRole]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const loggedUser =
        mode === "login"
          ? await login(email, password)
          : await register({
              name,
              email,
              password,
              phone,
              role,
              area,
              businessName,
              adminInviteCode,
            });
      onSuccess?.(loggedUser);
    } catch (err) {
      setError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 p-1 bg-gray-100 border border-gray-200 rounded-lg">
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setError("");
          }}
          className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            mode === "login"
              ? "bg-white text-gray-900 shadow-xs"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          {lang === "ur" ? "لاگ ان کریں" : "Sign In"}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("register");
            setError("");
          }}
          className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            mode === "register"
              ? "bg-white text-gray-900 shadow-xs"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          {lang === "ur" ? "نیا اکاؤنٹ بنائیں" : "Create Account"}
        </button>
      </div>

      <div className="flex items-center gap-2 text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
        <Lock className="w-3.5 h-3.5 text-gray-600 shrink-0" />
        <span>
          {mode === "login"
            ? "Sign in with your registered email and chosen password."
            : "Register your account with your own chosen password."}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === "register" && (
          <>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Account Role
              </label>
              <div className="grid grid-cols-3 gap-2">
                {["customer", "provider", "admin"].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setRole(r);
                      setError("");
                    }}
                    className={`py-2 px-2 text-xs font-semibold rounded-lg border capitalize cursor-pointer transition-colors ${
                      role === r
                        ? "border-gray-800 bg-gray-800 text-white"
                        : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Salma Baloch"
                className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:border-gray-700"
              />
            </div>
          </>
        )}

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            Email Address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.pk"
            className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:border-gray-700"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            Password
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your chosen password (min 6 chars)"
            className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:border-gray-700"
          />
        </div>

        {mode === "register" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Phone
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 300 ..."
                  className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:border-gray-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Neighbourhood
                </label>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:border-gray-700"
                >
                  {PAKISTAN_AREAS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {role === "provider" && (
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Business / Clinic Name
                </label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Lahore Smart AC Care"
                  className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:border-gray-700"
                />
              </div>
            )}

            {role === "admin" &&
              (adminStatus.inviteCodeConfigured ? (
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Admin Invite Code (from server environment)
                  </label>
                  <input
                    type="password"
                    required
                    value={adminInviteCode}
                    onChange={(e) => setAdminInviteCode(e.target.value)}
                    placeholder="Enter ADMIN_INVITE_CODE"
                    className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:border-gray-700"
                  />
                </div>
              ) : adminStatus.canClaimFirstAdmin ? (
                <div className="p-3 text-xs text-gray-800 bg-gray-100 border border-gray-300 rounded-lg">
                  First-Run Admin Setup: Set your own email &amp; password above to claim the Admin workspace.
                </div>
              ) : (
                <div className="p-3 text-xs text-gray-800 bg-gray-100 border border-gray-300 rounded-lg">
                  An Admin account is already claimed. Set <code>ADMIN_INVITE_CODE</code> in your server environment to register additional admins.
                </div>
              ))}
          </>
        )}

        {error && (
          <p className="text-xs font-medium text-gray-900 bg-gray-200 border border-gray-400 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={
            loading ||
            (mode === "register" &&
              role === "admin" &&
              !adminStatus.inviteCodeConfigured &&
              !adminStatus.canClaimFirstAdmin)
          }
          className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-gray-800 hover:bg-gray-900 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
        >
          {loading
            ? "Please wait..."
            : mode === "login"
            ? "Sign In"
            : "Create Account"}
        </button>
      </form>
    </div>
  );
}
