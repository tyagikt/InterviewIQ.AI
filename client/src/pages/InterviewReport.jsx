import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "../utils/axios";
import Step3Report from "../components/Step3Report";

function InterviewReport() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchReport = async () => {
      setError("");
      try {
        const result = await axios.get(`/api/interview/report/${id}`);
        setReport(result.data);
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to load interview report."
        );
      }
    };

    if (id) {
      fetchReport();
    }
  }, [id]);

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4">
        <p className="text-red-600 text-lg text-center">{error}</p>
        <button
          onClick={() => navigate("/history")}
          className="px-6 py-2 bg-black text-white rounded-full text-sm cursor-pointer"
        >
          Back to History
        </button>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500 text-lg">Loading Report...</p>
      </div>
    );
  }

  return <Step3Report report={report} />;
}

export default InterviewReport;
