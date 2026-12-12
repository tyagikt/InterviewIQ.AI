import React, { useEffect, useState } from "react";
import { FaArrowLeft, FaExternalLinkAlt } from "react-icons/fa";
import { BsVolumeUp, BsStopFill } from "react-icons/bs";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { buildStyles, CircularProgressbar } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { usePreferences } from "../context/PreferencesContext";
import {
  isSpeechSynthesisSupported,
  speakTextUtterance,
} from "../utils/voiceService";

function Step3Report({ report }) {
  const navigate = useNavigate();
  const {
    language,
    isDark,
    voiceRate,
    englishVoiceURI,
    hindiVoiceURI,
    t,
  } = usePreferences();
  const [speakingSummary, setSpeakingSummary] = useState(false);

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
    };
  }, []);

  if (!report) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f3f3f3] dark:bg-slate-950">
        <p className="text-gray-500 dark:text-slate-400 text-lg">
          {t("report.loading")}
        </p>
      </div>
    );
  }

  const {
    finalScore = 0,
    confidence = 0,
    communication = 0,
    correctness = 0,
    questionWiseScore = [],
    resumeUrl = "",
  } = report;

  const questionScoreData = questionWiseScore.map((item, index) => ({
    name: `Q${index + 1}`,
    score: item.score || 0,
  }));

  const skills = [
    { label: t("report.confidence"), value: confidence },
    { label: t("report.communication"), value: communication },
    { label: t("report.correctness"), value: correctness },
  ];

  let performanceText = "";
  let shortTagline = "";
  let advicePdf = "";

  if (finalScore >= 8) {
    performanceText = t("report.perfHighTitle");
    shortTagline = t("report.perfHighSub");
    advicePdf = t("report.pdfAdviceHigh");
  } else if (finalScore >= 5) {
    performanceText = t("report.perfMedTitle");
    shortTagline = t("report.perfMedSub");
    advicePdf = t("report.pdfAdviceMed");
  } else {
    performanceText = t("report.perfLowTitle");
    shortTagline = t("report.perfLowSub");
    advicePdf = t("report.pdfAdviceLow");
  }

  const score = finalScore;
  const percentage = (score / 10) * 100;

  const handleToggleSummarySpeech = async () => {
    if (!isSpeechSynthesisSupported()) return;
    if (speakingSummary) {
      window.speechSynthesis.cancel();
      setSpeakingSummary(false);
      return;
    }

    const summaryText = t("report.summarySpeech", {
      score: finalScore,
      confidence,
      communication,
      correctness,
      advice: performanceText,
    });

    await speakTextUtterance({
      text: summaryText,
      lang: language,
      preferences: {
        voiceEnabled: true,
        voiceMuted: false,
        voiceRate,
        englishVoiceURI,
        hindiVoiceURI,
      },
      onStart: () => setSpeakingSummary(true),
      onEnd: () => setSpeakingSummary(false),
    });
  };

  const downloadPDF = () => {
    const doc = new jsPDF("p", "mm", "a4");
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    const contentWidth = pageWidth - margin * 2;
    let currentY = 25;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(34, 197, 94);
    doc.text("AI Interview Performance Report", pageWidth / 2, currentY, {
      align: "center",
    });

    currentY += 5;
    doc.setDrawColor(34, 197, 94);
    doc.line(margin, currentY + 2, pageWidth - margin, currentY + 2);
    currentY += 15;

    doc.setFillColor(240, 253, 244);
    doc.roundedRect(margin, currentY, contentWidth, 20, 4, 4, "F");
    doc.setFontSize(14);
    doc.setTextColor(0, 0, 0);
    doc.text(
      `Final Score: ${finalScore}/10`,
      pageWidth / 2,
      currentY + 12,
      { align: "center" }
    );
    currentY += 30;

    doc.setFillColor(249, 250, 251);
    doc.roundedRect(margin, currentY, contentWidth, 30, 4, 4, "F");
    doc.setFontSize(12);
    doc.text(`Confidence: ${confidence}`, margin + 10, currentY + 10);
    doc.text(`Communication: ${communication}`, margin + 10, currentY + 18);
    doc.text(`Correctness: ${correctness}`, margin + 10, currentY + 26);
    currentY += 45;

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(220);
    doc.roundedRect(margin, currentY, contentWidth, 35, 4, 4);
    doc.setFont("helvetica", "bold");
    doc.text("Professional Advice", margin + 10, currentY + 10);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    const splitAdvice = doc.splitTextToSize(advicePdf, contentWidth - 20);
    doc.text(splitAdvice, margin + 10, currentY + 20);
    currentY += 50;

    autoTable(doc, {
      startY: currentY,
      margin: { left: margin, right: margin },
      head: [["#", "Question", "Score", "Feedback"]],
      body: questionWiseScore.map((q, i) => [
        `${i + 1}`,
        q.question,
        `${q.score}/10`,
        q.feedback,
      ]),
      styles: {
        fontSize: 9,
        cellPadding: 5,
        valign: "top",
      },
      headStyles: {
        fillColor: [34, 197, 94],
        textColor: 255,
        halign: "center",
      },
      columnStyles: {
        0: { cellWidth: 10, halign: "center" },
        1: { cellWidth: 55 },
        2: { cellWidth: 20, halign: "center" },
        3: { cellWidth: "auto" },
      },
      alternateRowStyles: {
        fillColor: [249, 250, 251],
      },
    });

    doc.save("AI_Interview_Report.pdf");
  };

  const axisColor = isDark ? "#94a3b8" : "#64748b";
  const gridColor = isDark ? "#1e293b" : "#e5e7eb";

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 to-green-50 dark:from-slate-950 dark:to-slate-900 text-gray-900 dark:text-slate-100 px-4 sm:px-6 lg:px-10 py-8 transition-colors">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="md:mb-6 w-full flex items-start gap-4 flex-wrap">
          <button
            onClick={() => navigate("/history")}
            aria-label={t("common.backToHistory")}
            className="mt-1 p-3 rounded-full bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow hover:shadow-md transition cursor-pointer"
          >
            <FaArrowLeft className="text-gray-600 dark:text-slate-200" />
          </button>

          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 dark:text-slate-100">
              {t("report.dashboardTitle")}
            </h1>
            <p className="text-gray-500 dark:text-slate-400 mt-1">
              {t("report.dashboardSubtitle")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {isSpeechSynthesisSupported() && (
            <button
              onClick={handleToggleSummarySpeech}
              className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-slate-200 px-4 py-3 rounded-xl shadow-sm transition font-semibold text-sm flex items-center gap-2 text-nowrap cursor-pointer"
            >
              {speakingSummary ? (
                <>
                  <BsStopFill size={16} />
                  {t("voice.stop")}
                </>
              ) : (
                <>
                  <BsVolumeUp size={16} />
                  {t("report.listenFeedback")}
                </>
              )}
            </button>
          )}

          {resumeUrl && (
            <a
              href={resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-slate-200 px-5 py-3 rounded-xl shadow-sm transition font-semibold text-sm sm:text-base flex items-center gap-2 text-nowrap"
            >
              {t("report.viewResume")} <FaExternalLinkAlt size={12} />
            </a>
          )}

          <button
            onClick={downloadPDF}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl shadow-md transition-all duration-300 font-semibold text-sm sm:text-base text-nowrap cursor-pointer"
          >
            {t("report.downloadPdf")}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl sm:rounded-3xl shadow-lg p-6 sm:p-8 text-center"
          >
            <h3 className="text-gray-500 dark:text-slate-400 mb-4 sm:mb-6 text-sm sm:text-base">
              {t("report.overallPerformance")}
            </h3>
            <div className="relative w-20 h-20 sm:w-25 sm:h-25 mx-auto">
              <CircularProgressbar
                value={percentage}
                text={`${score}/10`}
                styles={buildStyles({
                  textSize: "18px",
                  pathColor: "#10b981",
                  textColor: isDark ? "#f8fafc" : "#ef4444",
                  trailColor: isDark ? "#1e293b" : "#e5e7eb",
                })}
              />
            </div>

            <p className="text-gray-400 mt-3 text-xs sm:text-sm">
              {t("report.outOf10")}
            </p>

            <div className="mt-4">
              <p className="font-semibold text-gray-800 dark:text-slate-100 text-sm sm:text-base">
                {performanceText}
              </p>
              <p className="text-gray-500 dark:text-slate-400 text-xs sm:text-sm mt-1">
                {shortTagline}
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl sm:rounded-3xl shadow-lg p-6 sm:p-8"
          >
            <h3 className="text-base sm:text-lg font-semibold text-gray-700 dark:text-slate-200 mb-6">
              {t("report.skillEvaluation")}
            </h3>

            <div className="space-y-5">
              {skills.map((s, i) => (
                <div key={i}>
                  <div className="flex justify-between mb-2 text-sm sm:text-base">
                    <span>{s.label}</span>
                    <span className="font-semibold text-green-600 dark:text-emerald-400">
                      {s.value}
                    </span>
                  </div>

                  <div className="bg-gray-200 dark:bg-slate-800 h-2 sm:h-3 rounded-full">
                    <div
                      className="bg-green-500 h-full rounded-full"
                      style={{ width: `${Math.min(100, s.value * 10)}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl sm:rounded-3xl shadow-lg p-5 sm:p-8"
          >
            <h3 className="text-base sm:text-lg font-semibold text-gray-700 dark:text-slate-200 mb-4 sm:mb-6">
              {t("report.performanceTrend")}
            </h3>

            <div className="h-64 sm:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={questionScoreData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="name" stroke={axisColor} />
                  <YAxis domain={[0, 10]} stroke={axisColor} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#22c55e"
                    fill="#22c55e"
                    fillOpacity={0.2}
                    strokeWidth={3}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl sm:rounded-3xl shadow-lg p-5 sm:p-8"
          >
            <h3 className="text-base sm:text-lg font-semibold text-gray-700 dark:text-slate-200 mb-6">
              {t("report.questionBreakdown")}
            </h3>
            <div className="space-y-6">
              {questionWiseScore.map((q, i) => (
                <div
                  key={i}
                  className="bg-gray-50 dark:bg-slate-800/60 p-4 sm:p-6 rounded-xl sm:rounded-2xl border border-gray-200 dark:border-slate-700"
                >
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 mb-4">
                    <div>
                      <p className="text-xs text-gray-400 dark:text-slate-400">
                        {t("report.questionLabel", { num: i + 1 })}
                      </p>
                      <p className="font-semibold text-gray-800 dark:text-slate-100 text-sm sm:text-base leading-relaxed">
                        {q.question || t("report.questionUnavailable")}
                      </p>
                    </div>

                    <div className="bg-green-100 dark:bg-emerald-950 text-green-600 dark:text-emerald-400 px-3 py-1 rounded-full font-bold text-xs sm:text-sm w-fit">
                      {q.score ?? 0}/10
                    </div>
                  </div>

                  <div className="bg-green-50 dark:bg-emerald-950/30 border border-green-200 dark:border-emerald-900 p-4 rounded-lg">
                    <p className="text-xs text-green-600 dark:text-emerald-400 font-semibold mb-1">
                      {t("report.aiFeedback")}
                    </p>
                    <p className="text-sm text-gray-700 dark:text-slate-300 leading-relaxed">
                      {q.feedback && q.feedback.trim() !== ""
                        ? q.feedback
                        : t("report.noFeedback")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export default Step3Report;
