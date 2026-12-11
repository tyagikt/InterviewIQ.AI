import React, { useState } from "react";
import { BsRobot, BsShieldLock, BsEye, BsEyeSlash, BsSun, BsMoon } from "react-icons/bs";
import { Link } from "react-router-dom";
import adminAxios, { setAdminCsrfToken } from "../../utils/adminAxios";

function AdminLogin({ onSuccess, darkMode, onToggleTheme }) {
  const [adminId, setAdminId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);

    try {
      const res = await adminAxios.post("/api/admin/login", {
        adminId: adminId.trim(),
        password,
      });
      setAdminCsrfToken(res.data?.csrfToken);
      onSuccess(res.data.admin);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Invalid admin credentials or server unavailable."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`min-h-screen flex items-center justify-center px-4 py-12 transition-colors ${
        darkMode
          ? "bg-slate-950 text-slate-100"
          : "bg-[#f3f3f3] text-slate-900"
      }`}
    >
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label="Toggle theme"
        className={`fixed top-5 right-5 p-3 rounded-full border shadow-sm transition cursor-pointer ${
          darkMode
            ? "bg-slate-900 border-slate-700 text-amber-400 hover:bg-slate-800"
            : "bg-white border-gray-200 text-slate-700 hover:bg-gray-50"
        }`}
      >
        {darkMode ? <BsSun size={18} /> : <BsMoon size={18} />}
      </button>

      <div
        className={`w-full max-w-md rounded-3xl border shadow-2xl p-8 sm:p-10 transition-colors ${
          darkMode
            ? "bg-slate-900 border-slate-800"
            : "bg-white border-gray-200"
        }`}
      >
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="bg-emerald-600 text-white p-2.5 rounded-xl shadow">
            <BsRobot size={20} />
          </div>
          <span className="font-bold text-lg tracking-tight">
            InterviewIQ.AI
          </span>
        </div>

        <div className="flex justify-center mb-4">
          <span
            className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold ${
              darkMode
                ? "bg-emerald-950/70 text-emerald-400 border border-emerald-800"
                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
            }`}
          >
            <BsShieldLock size={13} />
            Private Administrator Access
          </span>
        </div>

        <h1 className="text-2xl font-bold text-center mb-2">Admin Sign In</h1>
        <p
          className={`text-sm text-center mb-7 ${
            darkMode ? "text-slate-400" : "text-gray-500"
          }`}
        >
          Authorized personnel only. Sessions are secured with HTTP-only cookies.
        </p>

        {error && (
          <div className="mb-5 rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-500 text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="adminId"
              className={`block text-xs font-semibold uppercase tracking-wider mb-2 ${
                darkMode ? "text-slate-400" : "text-gray-600"
              }`}
            >
              Admin ID
            </label>
            <input
              id="adminId"
              type="text"
              autoComplete="username"
              required
              value={adminId}
              onChange={(e) => setAdminId(e.target.value)}
              placeholder="Enter admin ID"
              className={`w-full px-4 py-3 rounded-xl border outline-none transition focus:ring-2 focus:ring-emerald-500 ${
                darkMode
                  ? "bg-slate-800 border-slate-700 text-white placeholder-slate-500"
                  : "bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400"
              }`}
            />
          </div>

          <div>
            <label
              htmlFor="adminPassword"
              className={`block text-xs font-semibold uppercase tracking-wider mb-2 ${
                darkMode ? "text-slate-400" : "text-gray-600"
              }`}
            >
              Password
            </label>
            <div className="relative">
              <input
                id="adminPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className={`w-full px-4 py-3 pr-11 rounded-xl border outline-none transition focus:ring-2 focus:ring-emerald-500 ${
                  darkMode
                    ? "bg-slate-800 border-slate-700 text-white placeholder-slate-500"
                    : "bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className={`absolute right-3 top-1/2 -translate-y-1/2 p-1.5 cursor-pointer ${
                  darkMode
                    ? "text-slate-400 hover:text-slate-200"
                    : "text-gray-400 hover:text-gray-700"
                }`}
              >
                {showPassword ? <BsEyeSlash size={18} /> : <BsEye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !adminId.trim() || !password}
            className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-md transition disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Authenticating..." : "Sign In to Admin Panel"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className={`text-xs font-medium hover:underline ${
              darkMode ? "text-slate-400" : "text-gray-500"
            }`}
          >
            Return to InterviewIQ.AI
          </Link>
        </div>
      </div>
    </div>
  );
}

export default AdminLogin;
