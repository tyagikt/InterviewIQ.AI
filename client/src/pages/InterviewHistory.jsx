import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "../utils/axios";
import { FaArrowLeft } from "react-icons/fa";
import { usePreferences } from "../context/PreferencesContext";

function InterviewHistory() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { t, language } = usePreferences();

  useEffect(() => {
    const getMyInterviews = async () => {
      try {
        const result = await axios.get("/api/interview/get-interview");
        setInterviews(Array.isArray(result.data) ? result.data : []);
      } catch (err) {
        setError(err.response?.data?.message || t("history.loadError"));
      } finally {
        setLoading(false);
      }
    };

    getMyInterviews();
  }, [t]);

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 to-emerald-50 dark:from-slate-950 dark:to-slate-900 text-gray-900 dark:text-slate-100 py-10 transition-colors">
      <div className="w-[90vw] lg:w-[70vw] max-w-[90%] mx-auto">
        <div className="mb-10 w-full flex items-start gap-4 flex-wrap">
          <button
            onClick={() => navigate("/")}
            aria-label={t("common.backToHome")}
            className="mt-1 p-3 rounded-full bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow hover:shadow-md transition cursor-pointer"
          >
            <FaArrowLeft className="text-gray-600 dark:text-slate-200" />
          </button>

          <div>
            <h1 className="text-3xl font-bold flex-nowrap text-gray-800 dark:text-slate-100">
              {t("history.title")}
            </h1>
            <p className="text-gray-500 dark:text-slate-400 mt-2">
              {t("history.subtitle")}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-10 rounded-2xl shadow text-center">
            <p className="text-gray-500 dark:text-slate-400">
              {t("history.loading")}
            </p>
          </div>
        ) : error ? (
          <div className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 p-6 rounded-2xl text-center text-red-700 dark:text-red-400">
            {error}
          </div>
        ) : interviews.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-10 rounded-2xl shadow text-center">
            <p className="text-gray-500 dark:text-slate-400">
              {t("history.empty")}
            </p>
          </div>
        ) : (
          <div className="grid gap-6">
            {interviews.map((item) => (
              <div
                key={item._id}
                onClick={() => navigate(`/report/${item._id}`)}
                className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer border border-gray-100 dark:border-slate-800"
              >
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-slate-100">
                      {item.role}
                    </h3>

                    <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">
                      {item.experience} • {item.mode}
                    </p>

                    <p className="text-xs text-gray-400 dark:text-slate-500 mt-2">
                      {new Date(item.createdAt).toLocaleDateString(
                        language === "hi" ? "hi-IN" : "en-US"
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                        {item.finalScore || 0}/10
                      </p>
                      <p className="text-xs text-gray-400 dark:text-slate-400">
                        {t("history.overallScore")}
                      </p>
                    </div>

                    <span
                      className={`px-4 py-1 rounded-full text-xs font-medium ${
                        item.status === "completed"
                          ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400"
                          : "bg-yellow-100 dark:bg-amber-950 text-yellow-700 dark:text-amber-400"
                      }`}
                    >
                      {item.status === "completed"
                        ? t("history.completed")
                        : t("history.incompleted")}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default InterviewHistory;
