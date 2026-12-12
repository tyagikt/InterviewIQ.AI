import React, { useEffect } from "react";
import { useSelector } from "react-redux";
import { FaTimes } from "react-icons/fa";
import Auth from "../pages/Auth";
import { usePreferences } from "../context/PreferencesContext";

function AuthModel({ onClose }) {
  const { userData } = useSelector((state) => state.user);
  const { t } = usePreferences();

  useEffect(() => {
    if (userData) {
      onClose();
    }
  }, [userData, onClose]);

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/30 dark:bg-black/60 backdrop-blur-sm px-4">
      <div className="relative w-full max-w-md">
        <button
          onClick={onClose}
          aria-label={t("common.close")}
          className="absolute top-8 right-5 text-gray-800 dark:text-slate-200 hover:text-black dark:hover:text-white text-xl cursor-pointer z-10"
        >
          <FaTimes size={18} />
        </button>
        <Auth isModel={true} />
      </div>
    </div>
  );
}

export default AuthModel;
