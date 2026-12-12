import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "../utils/axios";
import Step3Report from "../components/Step3Report";
import { usePreferences } from "../context/PreferencesContext";

function InterviewReport() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = usePreferences();
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchReport = async () => {
      setError("");
      try {
        const result = await axios.get(`/api/interview/report/${id}`);
        setReport(result.data);
      } catch (err) {
        setError(err.response?.data?.message || t("report.loadError"));
      }
    };

    if (id) {
      fetchReport();
    }
  }, [id, t]);

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 bg-[#f3f3f3] dark:bg-slate-950">
        <p className="text-red-600 dark:text-red-400 text-lg text-center">
          {error}
        </p>
        <button
          onClick={() => navigate("/history")}
          className="px-6 py-2 bg-black dark:bg-emerald-600 text-white rounded-full text-sm cursor-pointer"
        >
          {t("common.backToHistory")}
        </button>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f3f3f3] dark:bg-slate-950">
        <p className="text-gray-500 dark:text-slate-400 text-lg">
          {t("report.loading")}
        </p>
      </div>
    );
  }

  return <Step3Report report={report} />;
}

export default InterviewReport;
