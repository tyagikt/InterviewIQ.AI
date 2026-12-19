import React, { useState } from "react";
import { BsRobot } from "react-icons/bs";
import { IoSparkles } from "react-icons/io5";
import { motion } from "framer-motion";
import { FcGoogle } from "react-icons/fc";
import { signInWithPopup } from "firebase/auth";
import { auth, isFirebaseClientConfigured, provider } from "../utils/firebase";
import axios from "../utils/axios";
import { useDispatch } from "react-redux";
import { setUserData } from "../redux/userSlice";
import { useNavigate } from "react-router-dom";
import { usePreferences } from "../context/PreferencesContext";

function Auth({ isModel = false }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = usePreferences();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGoogleAuth = async () => {
    if (loading) return;
    if (!isFirebaseClientConfigured || !auth || !provider) {
      setError(t("auth.missingFirebaseConfig"));
      return;
    }
    setError("");
    setLoading(true);

    try {
      const response = await signInWithPopup(auth, provider);
      const firebaseUser = response.user;
      const idToken = await firebaseUser.getIdToken(true);

      const result = await axios.post(
        "/api/auth/google",
        {
          idToken,
          name: firebaseUser.displayName,
          email: firebaseUser.email,
          photoURL: firebaseUser.photoURL,
        },
        {
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
        }
      );

      localStorage.setItem("token", result.data.token);
      dispatch(setUserData(result.data.user));

      if (!isModel) {
        navigate("/");
      }
    } catch (err) {
      let msg = err.response?.data?.message;
      if (!msg) {
        if (err.code === "auth/popup-closed-by-user") {
          msg = t("auth.popupClosed");
        } else if (err.code === "auth/unauthorized-domain") {
          msg = t("auth.unauthorizedDomain");
        } else if (err.code === "auth/popup-blocked") {
          msg = t("auth.popupBlocked");
        } else if (err.code) {
          msg = t("auth.signInCodeError", { code: err.code });
        } else {
          msg = t("auth.genericError");
        }
      }
      setError(msg);
      dispatch(setUserData(null));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`
      w-full
      ${
        isModel
          ? "py-4"
          : "min-h-screen bg-[#f3f3f3] dark:bg-slate-950 flex items-center justify-center px-6 py-20 transition-colors"
      }
    `}
    >
      <motion.div
        initial={{ opacity: 0, y: -40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className={`
        w-full
        ${isModel ? "max-w-md p-8 rounded-3xl" : "max-w-lg p-12 rounded-[32px]"}
        bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 shadow-2xl border border-gray-200 dark:border-slate-800 transition-colors
      `}
      >
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="bg-black dark:bg-emerald-600 text-white p-2 rounded-lg">
            <BsRobot size={18} />
          </div>
          <h2 className="font-semibold text-lg">{t("brand.name")}</h2>
        </div>

        <h1 className="text-2xl md:text-3xl font-semibold text-center leading-snug mb-4">
          {t("auth.continueWith")}{" "}
          <span className="bg-green-100 dark:bg-emerald-950/70 text-green-600 dark:text-emerald-400 px-3 py-1 rounded-full inline-flex items-center gap-2">
            <IoSparkles size={16} />
            {t("auth.smartBadge")}
          </span>
        </h1>

        <p className="text-gray-500 dark:text-slate-400 text-center text-sm md:text-base leading-relaxed mb-8">
          {t("auth.subtitle")}
        </p>

        {error && (
          <div className="mb-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-4 py-3 text-sm text-red-700 dark:text-red-400 text-center">
            {error}
          </div>
        )}

        <motion.button
          onClick={handleGoogleAuth}
          disabled={loading}
          whileHover={{ opacity: 0.9, scale: 1.03 }}
          whileTap={{ opacity: 1, scale: 0.98 }}
          className="w-full flex items-center justify-center gap-3 py-3 bg-black dark:bg-emerald-600 text-white rounded-full shadow-md disabled:opacity-60 cursor-pointer"
        >
          <FcGoogle size={20} />
          {loading ? t("auth.signingIn") : t("auth.googleBtn")}
        </motion.button>
      </motion.div>
    </div>
  );
}

export default Auth;
