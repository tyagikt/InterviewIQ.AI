import React, { useState } from "react";
import {
  BsRobot,
  BsGrid1X2,
  BsPeople,
  BsFileEarmarkText,
  BsSun,
  BsMoon,
  BsLaptop,
  BsList,
  BsX,
} from "react-icons/bs";
import { HiOutlineLogout } from "react-icons/hi";
import { usePreferences } from "../../context/PreferencesContext";

function AdminLayout({
  admin,
  activeTab,
  onSelectTab,
  darkMode,
  themeMode = "light",
  onToggleTheme,
  onLogout,
  children,
}) {
  const { language, setLanguage, t } = usePreferences();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { id: "overview", label: t("admin.navOverview"), icon: BsGrid1X2 },
    { id: "users", label: t("admin.navUsers"), icon: BsPeople },
    { id: "interviews", label: t("admin.navInterviews"), icon: BsFileEarmarkText },
  ];

  const handleNavClick = (tabId) => {
    onSelectTab(tabId);
    setMobileOpen(false);
  };

  const ThemeIcon =
    themeMode === "dark" ? BsMoon : themeMode === "system" ? BsLaptop : BsSun;
  const themeLabel = t(`nav.${themeMode}`);

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-5 border-b border-inherit">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-600 text-white p-2 rounded-xl shadow-sm">
            <BsRobot size={18} />
          </div>
          <div>
            <p className="font-bold text-sm leading-tight">{t("brand.name")}</p>
            <p
              className={`text-[11px] font-medium ${
                darkMode ? "text-emerald-400" : "text-emerald-600"
              }`}
            >
              {t("admin.portalTag")}
            </p>
          </div>
        </div>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg hover:bg-gray-500/10 cursor-pointer"
          aria-label={t("common.close")}
        >
          <BsX size={22} />
        </button>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition cursor-pointer ${
                isActive
                  ? "bg-emerald-600 text-white shadow-md"
                  : darkMode
                  ? "text-slate-300 hover:bg-slate-800"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div
        className={`p-4 border-t ${
          darkMode ? "border-slate-800" : "border-gray-200"
        }`}
      >
        <div
          className={`rounded-xl p-3 mb-3 ${
            darkMode ? "bg-slate-800/80" : "bg-gray-50"
          }`}
        >
          <p className="text-xs font-semibold truncate">
            {admin?.name || "Administrator"}
          </p>
          <p
            className={`text-xs truncate ${
              darkMode ? "text-slate-400" : "text-gray-500"
            }`}
          >
            @{admin?.adminId}
          </p>
        </div>

        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-red-500 hover:bg-red-500/10 transition cursor-pointer"
        >
          <HiOutlineLogout size={17} />
          {t("admin.logout")}
        </button>
      </div>
    </div>
  );

  return (
    <div
      className={`min-h-screen flex transition-colors ${
        darkMode
          ? "bg-slate-950 text-slate-100"
          : "bg-[#f4f6f8] text-slate-900"
      }`}
    >
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r ${
          darkMode
            ? "bg-slate-900 border-slate-800"
            : "bg-white border-gray-200"
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            className={`relative w-64 max-w-[80%] h-full z-10 border-r ${
              darkMode
                ? "bg-slate-900 border-slate-800"
                : "bg-white border-gray-200"
            }`}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header
          className={`sticky top-0 z-30 border-b px-4 sm:px-8 py-4 flex items-center justify-between backdrop-blur-md ${
            darkMode
              ? "bg-slate-900/85 border-slate-800"
              : "bg-white/85 border-gray-200"
          }`}
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className={`lg:hidden p-2 rounded-xl border cursor-pointer ${
                darkMode
                  ? "border-slate-700 hover:bg-slate-800"
                  : "border-gray-200 hover:bg-gray-100"
              }`}
            >
              <BsList size={20} />
            </button>
            <h1 className="text-lg sm:text-xl font-bold capitalize">
              {navItems.find((i) => i.id === activeTab)?.label ||
                t("admin.navOverview")}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setLanguage(language === "en" ? "hi" : "en")}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                darkMode
                  ? "bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
                  : "bg-gray-50 border-gray-200 text-slate-700 hover:bg-gray-100"
              }`}
            >
              {language === "en" ? "हिन्दी" : "EN"}
            </button>

            <button
              onClick={onToggleTheme}
              aria-label={t("nav.themeToggle", { mode: themeLabel })}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition cursor-pointer ${
                darkMode
                  ? "bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700"
                  : "bg-gray-50 border-gray-200 text-slate-700 hover:bg-gray-100"
              }`}
            >
              <ThemeIcon size={15} />
              <span className="hidden sm:inline">{themeLabel}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
