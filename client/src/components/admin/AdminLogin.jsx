import React, { useState } from "react";
import {
  BsRobot,
  BsShieldLock,
  BsEye,
  BsEyeSlash,
  BsSun,
  BsMoon,
  BsLaptop,
} from "react-icons/bs";
import { Link } from "react-router-dom";
import adminAxios, { setAdminCsrfToken } from "../../utils/adminAxios";
import { usePreferences } from "../../context/PreferencesContext";

function AdminLogin({ onSuccess, darkMode, themeMode = "light", onToggleTheme }) {
  const { language, setLanguage, t } = usePreferences();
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
      setError(err.response?.data?.message || t("admin.loginError"));
    } finally {
      setLoading(false);
    }
  };

  const ThemeIcon =
    themeMode === "dark" ? BsMoon : themeMode === "system" ? BsLaptop : BsSun;

  return (
    <div
      className={`min-h-screen flex items-center justify-center px-4 py-12 transition-colors ${
        darkMode
          ? "bg-slate-950 text-slate-100"
          : "bg-[#f3f3f3] text-slate-900"
      }`}
    >
      <div className="fixed top-5 right-5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setLanguage(language === "en" ? "hi" : "en")}
          className={`px-3 py-2.5 rounded-full border text-xs font-semibold shadow-sm transition cursor-pointer ${
            darkMode
              ? "bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800"
              : "bg-white border-gray-200 text-slate-700 hover:bg-gray-50"
          }`}
        >
          {language === "en" ? "हिन्दी" : "EN"}
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={t("nav.themeToggle", { mode: themeMode })}
          className={`p-3 rounded-full border shadow-sm transition cursor-pointer ${
            darkMode
              ? "bg-slate-900 border-slate-700 text-amber-400 hover:bg-slate-800"
              : "bg-white border-gray-200 text-slate-700 hover:bg-gray-50"
          }`}
        >
          <ThemeIcon size={18} />
        </button>
      </div>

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
            {t("brand.name")}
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
            {t("admin.privateAccess")}
          </span>
        </div>

        <h1 className="text-2xl font-bold text-center mb-2">
          {t("admin.signInTitle")}
        </h1>
        <p
          className={`text-sm text-center mb-7 ${
            darkMode ? "text-slate-400" : "text-gray-500"
          }`}
        >
          {t("admin.signInSub")}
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
              {t("admin.adminId")}
            </label>
            <input
              id="adminId"
              type="text"
              autoComplete="username"
              required
              value={adminId}
              onChange={(e) => setAdminId(e.target.value)}
              placeholder={t("admin.adminIdPlaceholder")}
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
              {t("admin.password")}
            </label>
            <div className="relative">
              <input
                id="adminPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("admin.passwordPlaceholder")}
                className={`w-full px-4 py-3 pr-11 rounded-xl border outline-none transition focus:ring-2 focus:ring-emerald-500 ${
                  darkMode
                    ? "bg-slate-800 border-slate-700 text-white placeholder-slate-500"
                    : "bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="Toggle password visibility"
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
            {loading ? t("admin.authenticating") : t("admin.signInBtn")}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className={`text-xs font-medium hover:underline ${
              darkMode ? "text-slate-400" : "text-gray-500"
            }`}
          >
            {t("admin.returnSite")}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default AdminLogin;
