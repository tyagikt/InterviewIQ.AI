import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  FaUserTie,
  FaBriefcase,
  FaFileUpload,
  FaMicrophoneAlt,
  FaChartLine,
  FaArrowLeft,
  FaMicrophone,
  FaMicrophoneSlash,
} from "react-icons/fa";
import axios from "../utils/axios";
import { useNavigate } from "react-router-dom";
import { usePreferences } from "../context/PreferencesContext";
import {
  createSpeechRecognizer,
  inferVoiceGender,
  isSpeechRecognitionSupported,
  resolveSpeechInputLang,
} from "../utils/voiceService";

function Step1SetUp({ onStart }) {
  const navigate = useNavigate();
  const {
    language,
    voiceLanguagePreference,
    hinglishNeuralVoice,
    hindiNeuralVoice,
    englishNeuralVoice,
    speechInputMode,
    t,
  } = usePreferences();

  const [role, setRole] = useState("");
  const [experience, setExperience] = useState("");
  const [mode, setMode] = useState("Technical");
  const [interviewLang, setInterviewLang] = useState(
    voiceLanguagePreference === "hinglish" ? "hinglish" : language
  );
  const [resumeFile, setResumeFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [projects, setProjects] = useState([]);
  const [skills, setSkills] = useState([]);
  const [resumeText, setResumeText] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");
  const [resumeStoragePath, setResumeStoragePath] = useState("");
  const [analysisDone, setAnalysisDone] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [listeningRole, setListeningRole] = useState(false);
  const roleRecRef = useRef(null);

  const sttSupported = isSpeechRecognitionSupported();

  useEffect(() => {
    setInterviewLang(
      voiceLanguagePreference === "hinglish" ? "hinglish" : language
    );
  }, [language, voiceLanguagePreference]);

  useEffect(() => {
    return () => {
      if (roleRecRef.current) {
        try {
          roleRecRef.current.stop();
          roleRecRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const toggleRoleMic = () => {
    setError("");
    if (listeningRole) {
      try {
        roleRecRef.current?.stop();
      } catch {
        // ignore
      }
      setListeningRole(false);
      return;
    }

    if (!sttSupported) {
      setError(t("voice.speechNotSupported"));
      return;
    }

    const recog = createSpeechRecognizer({
      lang: resolveSpeechInputLang(speechInputMode, interviewLang),
      continuous: false,
      interimResults: false,
      onStart: () => setListeningRole(true),
      onResult: (transcript) => {
        setRole((prev) => (prev ? `${prev} ${transcript}` : transcript));
      },
      onError: (errorKey) => {
        setError(t(errorKey));
        setListeningRole(false);
      },
      onEnd: () => setListeningRole(false),
    });

    if (!recog) {
      setError(t("voice.speechNotSupported"));
      return;
    }

    roleRecRef.current = recog;
    try {
      recog.start();
    } catch {
      setError(t("voice.micGenericError"));
      setListeningRole(false);
    }
  };

  const handleUploadResume = async () => {
    if (!resumeFile || analyzing) return;
    setError("");
    setAnalyzing(true);

    const formdata = new FormData();
    formdata.append("resume", resumeFile);

    try {
      const result = await axios.post("/api/interview/resume", formdata);

      setRole(result.data.role || "");
      setExperience(result.data.experience || "");
      setProjects(result.data.projects || []);
      setSkills(result.data.skills || []);
      setResumeText(result.data.resumeText || "");
      setResumeUrl(result.data.resumeUrl || "");
      setResumeStoragePath(result.data.resumeStoragePath || "");
      setAnalysisDone(true);
    } catch (err) {
      setError(err.response?.data?.message || t("setup.analyzeError"));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleStart = async () => {
    if (loading) return;
    setError("");
    setLoading(true);
    try {
      const activeVoiceId =
        interviewLang === "en"
          ? englishNeuralVoice
          : interviewLang === "hi"
          ? hindiNeuralVoice
          : hinglishNeuralVoice;
      const interviewerGender = inferVoiceGender(activeVoiceId);

      const result = await axios.post("/api/interview/generate-questions", {
        role,
        experience,
        mode,
        language: interviewLang,
        interviewerGender,
        resumeText,
        resumeUrl,
        resumeStoragePath,
        projects,
        skills,
      });

      onStart({ ...result.data, language: interviewLang, interviewerGender });
    } catch (err) {
      setError(err.response?.data?.message || t("setup.startError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
      className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200 dark:from-slate-950 dark:to-slate-900 px-4 py-8 transition-colors"
    >
      <div className="w-full max-w-6xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-3xl shadow-2xl grid md:grid-cols-2 overflow-hidden transition-colors">
        <motion.div
          initial={{ x: -80, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.7 }}
          className="relative bg-gradient-to-br from-green-50 to-green-100 dark:from-emerald-950/60 dark:to-slate-900 p-8 sm:p-12 flex flex-col justify-center"
        >
          <button
            onClick={() => navigate("/")}
            className="mb-6 w-10 h-10 rounded-full bg-white dark:bg-slate-800 shadow hover:shadow-md transition flex items-center justify-center cursor-pointer"
            aria-label={t("common.backToHome")}
          >
            <FaArrowLeft className="text-gray-600 dark:text-slate-200" />
          </button>

          <h2 className="text-3xl sm:text-4xl font-bold text-gray-800 dark:text-slate-100 mb-6">
            {t("setup.title")}
          </h2>

          <p className="text-gray-600 dark:text-slate-300 mb-10">
            {t("setup.subtitle")}
          </p>

          <div className="space-y-5">
            {[
              {
                icon: <FaUserTie className="text-green-600 dark:text-emerald-400 text-xl" />,
                text: t("setup.feature1"),
              },
              {
                icon: <FaMicrophoneAlt className="text-green-600 dark:text-emerald-400 text-xl" />,
                text: t("setup.feature2"),
              },
              {
                icon: <FaChartLine className="text-green-600 dark:text-emerald-400 text-xl" />,
                text: t("setup.feature3"),
              },
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 + index * 0.15 }}
                whileHover={{ scale: 1.03 }}
                className="flex items-center space-x-4 bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm"
              >
                {item.icon}
                <span className="text-gray-700 dark:text-slate-200 font-medium">
                  {item.text}
                </span>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ x: 80, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.7 }}
          className="p-8 sm:p-12 bg-white dark:bg-slate-900"
        >
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 dark:text-slate-100 mb-8">
            {t("setup.formTitle")}
          </h2>

          {error && (
            <div className="mb-5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-4 py-3 text-sm text-red-700 dark:text-red-400">
              {error}
            </div>
          )}

          <div className="space-y-5">
            <div className="relative flex items-center">
              <FaUserTie className="absolute left-4 text-gray-400" />
              <input
                type="text"
                placeholder={t("setup.rolePlaceholder")}
                className="w-full pl-12 pr-12 py-3 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition"
                onChange={(e) => setRole(e.target.value)}
                value={role}
              />
              {sttSupported && (
                <button
                  type="button"
                  onClick={toggleRoleMic}
                  aria-label={listeningRole ? t("voice.micStop") : t("voice.micStart")}
                  title={listeningRole ? t("voice.listening") : t("voice.micStart")}
                  className={`absolute right-3 p-2 rounded-lg transition cursor-pointer ${
                    listeningRole
                      ? "bg-red-500 text-white"
                      : "text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-700"
                  }`}
                >
                  {listeningRole ? <FaMicrophoneSlash size={15} /> : <FaMicrophone size={15} />}
                </button>
              )}
            </div>

            <div className="relative">
              <FaBriefcase className="absolute top-4 left-4 text-gray-400" />
              <input
                type="text"
                placeholder={t("setup.experiencePlaceholder")}
                className="w-full pl-12 pr-4 py-3 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition"
                onChange={(e) => setExperience(e.target.value)}
                value={experience}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                className="w-full py-3 px-4 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition"
              >
                <option value="Technical">{t("setup.modeTechnical")}</option>
                <option value="HR">{t("setup.modeHR")}</option>
              </select>

              <select
                value={interviewLang}
                onChange={(e) => setInterviewLang(e.target.value)}
                aria-label={t("setup.interviewLanguage")}
                className="w-full py-3 px-4 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition"
              >
                <option value="en">{t("common.english")}</option>
                <option value="hinglish">{t("common.hinglish")}</option>
                <option value="hi">{t("common.hindi")}</option>
              </select>
            </div>

            {!analysisDone && (
              <motion.div
                whileHover={{ scale: 1.02 }}
                onClick={() => document.getElementById("resumeUpload").click()}
                className="border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-xl p-8 text-center cursor-pointer hover:border-green-500 hover:bg-green-50 dark:hover:bg-emerald-950/30 transition"
              >
                <FaFileUpload className="text-4xl mx-auto text-green-600 dark:text-emerald-400 mb-3" />

                <input
                  type="file"
                  accept="application/pdf"
                  id="resumeUpload"
                  className="hidden"
                  onChange={(e) => {
                    setError("");
                    setResumeFile(e.target.files[0] || null);
                  }}
                />

                <p className="text-gray-600 dark:text-slate-300 font-medium break-all">
                  {resumeFile ? resumeFile.name : t("setup.uploadPrompt")}
                </p>

                {resumeFile && (
                  <motion.button
                    type="button"
                    disabled={analyzing}
                    whileHover={{ scale: 1.02 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleUploadResume();
                    }}
                    className="mt-4 bg-gray-900 dark:bg-emerald-600 text-white px-5 py-2 rounded-lg hover:bg-gray-800 dark:hover:bg-emerald-700 transition disabled:opacity-60 cursor-pointer"
                  >
                    {analyzing ? t("setup.analyzing") : t("setup.analyzeResume")}
                  </motion.button>
                )}
              </motion.div>
            )}

            {analysisDone && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gray-50 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 rounded-xl p-5 space-y-4"
              >
                <h3 className="text-lg font-semibold text-gray-800 dark:text-slate-100">
                  {t("setup.analysisTitle")}
                </h3>

                {projects.length > 0 && (
                  <div>
                    <p className="font-medium text-gray-700 dark:text-slate-300 mb-1">
                      {t("setup.projectsLabel")}
                    </p>
                    <ul className="list-disc list-inside text-gray-600 dark:text-slate-400 space-y-1">
                      {projects.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {skills.length > 0 && (
                  <div>
                    <p className="font-medium text-gray-700 dark:text-slate-300 mb-1">
                      {t("setup.skillsLabel")}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {skills.map((s, i) => (
                        <span
                          key={i}
                          className="bg-green-100 dark:bg-emerald-950 text-green-700 dark:text-emerald-300 px-3 py-1 rounded-full text-sm"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            <motion.button
              onClick={handleStart}
              disabled={!role.trim() || !experience.trim() || loading}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              className="w-full disabled:bg-gray-400 dark:disabled:bg-slate-700 bg-green-600 hover:bg-green-700 text-white py-3 rounded-full text-lg font-semibold transition duration-300 shadow-md cursor-pointer"
            >
              {loading ? t("setup.starting") : t("setup.startFree")}
            </motion.button>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

export default Step1SetUp;
