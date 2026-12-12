import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import {
  BsRobot,
  BsSun,
  BsMoon,
  BsLaptop,
  BsGear,
} from "react-icons/bs";
import { HiOutlineLogout } from "react-icons/hi";
import { FaUserAstronaut } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../utils/firebase";
import axios from "../utils/axios";
import { logoutUser } from "../redux/userSlice";
import { usePreferences } from "../context/PreferencesContext";
import AuthModel from "./AuthModel";

function Navbar() {
  const { userData } = useSelector((state) => state.user);
  const { themeMode, cycleThemeMode, language, setLanguage, t } =
    usePreferences();
  const [showUserPopup, setShowUserPopup] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleLogout = async () => {
    try {
      await axios.get("/api/auth/logout").catch(() => {});
      if (auth) {
        await signOut(auth).catch(() => {});
      }
    } finally {
      localStorage.removeItem("token");
      dispatch(logoutUser());
      setShowUserPopup(false);
      navigate("/");
    }
  };

  const ThemeIcon =
    themeMode === "dark" ? BsMoon : themeMode === "system" ? BsLaptop : BsSun;
  const themeLabel = t(`nav.${themeMode}`);

  return (
    <div className="bg-[#f3f3f3] dark:bg-slate-950 flex justify-center px-4 pt-6 transition-colors">
      <motion.div
        initial={{ opacity: 0, y: -40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-6xl bg-white dark:bg-slate-900 rounded-[24px] shadow-sm border border-gray-200 dark:border-slate-800 px-4 sm:px-8 py-4 flex justify-between items-center relative transition-colors"
      >
        <div
          onClick={() => navigate("/")}
          className="flex items-center gap-3 cursor-pointer"
        >
          <div className="bg-black dark:bg-emerald-600 text-white p-2 rounded-lg">
            <BsRobot size={18} />
          </div>
          <h1 className="font-semibold hidden md:block text-lg text-gray-900 dark:text-slate-100">
            {t("brand.name")}
          </h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 relative">
          {/* Quick Language Switch */}
          <button
            type="button"
            onClick={() => setLanguage(language === "en" ? "hi" : "en")}
            aria-label={t("nav.languageSwitch")}
            title={t("nav.languageSwitch")}
            className="px-3 py-2 rounded-full border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs font-semibold text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            {language === "en" ? "हिन्दी" : "EN"}
          </button>

          {/* Theme Mode Toggle (Light -> Dark -> System) */}
          <button
            type="button"
            onClick={cycleThemeMode}
            aria-label={t("nav.themeToggle", { mode: themeLabel })}
            title={t("nav.themeToggle", { mode: themeLabel })}
            className="flex items-center gap-1.5 px-3 py-2 rounded-full border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs font-medium text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            <ThemeIcon size={14} />
            <span className="hidden sm:inline">{themeLabel}</span>
          </button>

          {/* Settings Shortcut */}
          <button
            type="button"
            onClick={() => {
              setShowUserPopup(false);
              navigate("/settings");
            }}
            aria-label={t("nav.settings")}
            title={t("nav.settings")}
            className="p-2.5 rounded-full border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            <BsGear size={15} />
          </button>

          {/* User Profile / Sign In */}
          <div className="relative">
            <button
              onClick={() => {
                if (!userData) {
                  setShowAuth(true);
                  return;
                }
                setShowUserPopup(!showUserPopup);
              }}
              aria-label={t("nav.userMenu")}
              className="w-9 h-9 bg-black dark:bg-emerald-600 text-white rounded-full flex items-center justify-center font-semibold cursor-pointer overflow-hidden"
            >
              {userData ? (
                userData?.name?.slice(0, 1).toUpperCase() || "U"
              ) : (
                <FaUserAstronaut size={16} />
              )}
            </button>

            {showUserPopup && (
              <div className="absolute right-0 mt-3 w-52 bg-white dark:bg-slate-900 shadow-xl border border-gray-200 dark:border-slate-800 rounded-xl p-4 z-50">
                <p className="text-md text-blue-500 dark:text-emerald-400 font-medium mb-2 truncate">
                  {userData?.name}
                </p>

                <button
                  onClick={() => {
                    setShowUserPopup(false);
                    navigate("/history");
                  }}
                  className="w-full text-left text-sm py-2 hover:text-black dark:hover:text-white text-gray-600 dark:text-slate-300 cursor-pointer"
                >
                  {t("nav.interviewHistory")}
                </button>
                <button
                  onClick={() => {
                    setShowUserPopup(false);
                    navigate("/settings");
                  }}
                  className="w-full text-left text-sm py-2 hover:text-black dark:hover:text-white text-gray-600 dark:text-slate-300 cursor-pointer"
                >
                  {t("nav.settings")}
                </button>
                <button
                  onClick={handleLogout}
                  className="w-full text-left text-sm py-2 flex items-center gap-2 text-red-500 cursor-pointer"
                >
                  <HiOutlineLogout size={16} />
                  {t("nav.logout")}
                </button>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {showAuth && <AuthModel onClose={() => setShowAuth(false)} />}
    </div>
  );
}

export default Navbar;
