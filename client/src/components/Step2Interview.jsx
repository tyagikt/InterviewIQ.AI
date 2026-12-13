import React, { useState, useRef, useEffect, useCallback } from "react";
import maleVideo from "../assets/videos/male-ai.mp4";
import femaleVideo from "../assets/videos/female-ai.mp4";
import Timer from "./Timer";
import VoicePlayer from "./VoicePlayer";
import { motion } from "framer-motion";
import { FaMicrophone, FaMicrophoneSlash } from "react-icons/fa";
import { BsArrowRight } from "react-icons/bs";
import axios from "../utils/axios";
import { usePreferences } from "../context/PreferencesContext";
import {
  checkMicrophonePermission,
  createSpeechRecognizer,
  detectTextLanguage,
  globalVoiceEngine,
  inferVoiceGender,
  isSpeechRecognitionSupported,
  resolveSpeechInputLang,
  useVoicePlayerState,
} from "../utils/voiceService";

function Step2Interview({ interviewData, onFinish }) {
  const {
    language: uiLanguage,
    voiceEnabled,
    autoPlayVoice,
    voiceMuted,
    voiceRate,
    voiceVolume,
    voiceLanguagePreference,
    hinglishNeuralVoice,
    hindiNeuralVoice,
    englishNeuralVoice,
    englishVoiceURI,
    hindiVoiceURI,
    speechInputMode,
    setSpeechInputMode,
    t,
  } = usePreferences();

  const {
    interviewId,
    questions = [],
    userName = t("interview.candidateFallback"),
    language: interviewLang = uiLanguage,
    interviewerGender: initialInterviewerGender,
  } = interviewData;

  const [isIntroPhase, setIsIntroPhase] = useState(true);
  const [isMicOn, setIsMicOn] = useState(true);
  const [micActive, setMicActive] = useState(false);
  const [micNotice, setMicNotice] = useState("");
  const [interimText, setInterimText] = useState("");
  const recognitionRef = useRef(null);

  const sttSupported = isSpeechRecognitionSupported();
  const playerState = useVoicePlayerState();
  const speechState = playerState.status;
  const [lastSpokenText, setLastSpokenText] = useState("");

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [timeLeft, setTimeLeft] = useState(questions[0]?.timeLimit || 60);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [voiceGender, setVoiceGender] = useState(
    () =>
      initialInterviewerGender ||
      inferVoiceGender(
        interviewLang === "en" ? englishNeuralVoice : hinglishNeuralVoice
      )
  );
  const [subtitle, setSubtitle] = useState("");

  const videoRef = useRef(null);
  const isMicOnRef = useRef(isMicOn);
  const speechStateRef = useRef(speechState);
  const suppressAutoSpeakRef = useRef(false);

  isMicOnRef.current = isMicOn;
  speechStateRef.current = speechState;

  const currentQuestion = questions[currentIndex];
  const isHinglishInterview =
    interviewLang === "hinglish" || voiceLanguagePreference === "hinglish";

  // Sync avatar video gender and playback smoothly with the voice engine
  useEffect(() => {
    if (playerState.voiceUsed) {
      setVoiceGender(inferVoiceGender(playerState.voiceUsed));
    } else {
      const preferredVoice =
        interviewLang === "en" ? englishNeuralVoice : hinglishNeuralVoice;
      setVoiceGender(inferVoiceGender(preferredVoice));
    }

    if (playerState.status === "playing") {
      videoRef.current?.play().catch(() => {});
    } else if (playerState.status === "paused") {
      videoRef.current?.pause();
    } else if (playerState.status === "idle" || playerState.status === "error") {
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
      }
    }
  }, [
    playerState.status,
    playerState.voiceUsed,
    interviewLang,
    englishNeuralVoice,
    hinglishNeuralVoice,
  ]);

  const videoSource = voiceGender === "male" ? maleVideo : femaleVideo;

  const stopMic = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setInterimText("");
    setMicActive(false);
  }, []);

  const startMic = useCallback(async () => {
    if (
      !sttSupported ||
      !recognitionRef.current ||
      speechStateRef.current === "playing" ||
      speechStateRef.current === "loading"
    ) {
      return;
    }

    const perm = await checkMicrophonePermission();
    if (perm === "denied") {
      setMicNotice(t("voice.micPermissionDenied"));
      setMicActive(false);
      return;
    }

    try {
      recognitionRef.current.lang = resolveSpeechInputLang(
        speechInputMode,
        interviewLang
      );
      recognitionRef.current.start();
    } catch {
      // ignore if already running
    }
  }, [sttSupported, speechInputMode, interviewLang, t]);

  // Configure smart speech recognition with live interim feedback & auto-recovery
  useEffect(() => {
    if (!sttSupported) return undefined;

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
    }

    const recognizer = createSpeechRecognizer({
      lang: resolveSpeechInputLang(speechInputMode, interviewLang),
      continuous: true,
      interimResults: true,
      autoRestart: true,
      onStart: () => {
        setMicActive(true);
        setMicNotice("");
      },
      onInterim: (live) => {
        setInterimText(live);
      },
      onResult: (transcript) => {
        setInterimText("");
        setAnswer((prev) => (prev ? `${prev.trim()} ${transcript}` : transcript));
      },
      onError: (errorKey, code) => {
        setInterimText("");
        if (code !== "no-speech") {
          setMicNotice(t(errorKey));
        }
        if (
          code === "not-allowed" ||
          code === "service-not-allowed" ||
          code === "audio-capture"
        ) {
          setMicActive(false);
          setIsMicOn(false);
        }
      },
      onEnd: () => {
        setInterimText("");
        setMicActive(false);
      },
    });

    recognitionRef.current = recognizer;

    return () => {
      try {
        recognizer?.abort();
      } catch {
        // ignore
      }
    };
  }, [sttSupported, speechInputMode, interviewLang, t]);

  const speakText = useCallback(
    async (text, { manual = false } = {}) => {
      if (!text) return { skipped: true };
      setLastSpokenText(text);
      setSubtitle(text);

      const detectedLang = detectTextLanguage(text, interviewLang);
      const shouldSpeak =
        manual || (voiceEnabled && autoPlayVoice && !voiceMuted);

      if (!shouldSpeak) {
        await new Promise((r) => setTimeout(r, 700));
        return { skipped: true };
      }

      stopMic();
      const result = await globalVoiceEngine.play({
        text,
        lang: detectedLang,
        preferences: {
          ignoreDisabled: manual,
          voiceEnabled: manual ? true : voiceEnabled,
          voiceMuted: manual ? false : voiceMuted,
          voiceRate,
          voiceVolume,
          voiceLanguagePreference,
          hinglishNeuralVoice,
          hindiNeuralVoice,
          englishNeuralVoice,
          englishVoiceURI,
          hindiVoiceURI,
        },
        callbacks: {
          onEnd: ({ stopped }) => {
            if (!stopped && isMicOnRef.current) {
              startMic();
            }
          },
        },
      });

      return result;
    },
    [
      interviewLang,
      voiceEnabled,
      autoPlayVoice,
      voiceMuted,
      voiceRate,
      voiceVolume,
      voiceLanguagePreference,
      hinglishNeuralVoice,
      hindiNeuralVoice,
      englishNeuralVoice,
      englishVoiceURI,
      hindiVoiceURI,
      stopMic,
      startMic,
    ]
  );

  const speakTextRef = useRef(speakText);
  const startMicRef = useRef(startMic);
  const currentQuestionRef = useRef(currentQuestion);
  const questionsLengthRef = useRef(questions.length);
  const userNameRef = useRef(userName);
  const isHinglishRef = useRef(isHinglishInterview);
  const voiceGenderRef = useRef(voiceGender);

  speakTextRef.current = speakText;
  startMicRef.current = startMic;
  currentQuestionRef.current = currentQuestion;
  questionsLengthRef.current = questions.length;
  userNameRef.current = userName;
  isHinglishRef.current = isHinglishInterview;
  voiceGenderRef.current = voiceGender;

  useEffect(() => {
    let cancelled = false;
    const runIntro = async () => {
      if (isIntroPhase) {
        const isMaleVoice = voiceGenderRef.current === "male";
        const intro1Key = isHinglishRef.current
          ? "interview.intro1Hinglish"
          : "interview.intro1";
        const intro2Key = isHinglishRef.current
          ? isMaleVoice
            ? "interview.intro2HinglishMale"
            : "interview.intro2HinglishFemale"
          : isMaleVoice
          ? "interview.intro2Male"
          : "interview.intro2Female";

        const r1 = await speakTextRef.current(
          t(intro1Key, { name: userNameRef.current })
        );
        if (cancelled) return;
        if (r1?.stopped) {
          suppressAutoSpeakRef.current = true;
          setIsIntroPhase(false);
          return;
        }

        const r2 = await speakTextRef.current(t(intro2Key));
        if (cancelled) return;
        if (r2?.stopped) {
          suppressAutoSpeakRef.current = true;
        }
        setIsIntroPhase(false);
      } else if (currentQuestionRef.current) {
        setSubtitle(currentQuestionRef.current.question);
        setLastSpokenText(currentQuestionRef.current.question);

        if (suppressAutoSpeakRef.current) {
          suppressAutoSpeakRef.current = false;
          if (isMicOnRef.current) {
            startMicRef.current();
          }
          return;
        }

        await new Promise((r) => setTimeout(r, 350));
        if (cancelled) return;

        if (currentIndex === questionsLengthRef.current - 1) {
          const hardKey = isHinglishRef.current
            ? "interview.hardIntroHinglish"
            : "interview.hardIntro";
          const rHard = await speakTextRef.current(t(hardKey));
          if (cancelled || rHard?.stopped) return;
        }

        const rQ = await speakTextRef.current(currentQuestionRef.current.question);
        if (!cancelled && !rQ?.stopped && isMicOnRef.current) {
          startMicRef.current();
        }
      }
    };

    runIntro();
    return () => {
      cancelled = true;
    };
  }, [isIntroPhase, currentIndex, t]);

  useEffect(() => {
    if (isIntroPhase || !currentQuestion) return undefined;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isIntroPhase, currentIndex, currentQuestion]);

  useEffect(() => {
    if (!isIntroPhase && currentQuestion) {
      setTimeLeft(currentQuestion.timeLimit || 60);
    }
  }, [isIntroPhase, currentIndex, currentQuestion]);

  const toggleMic = () => {
    setMicNotice("");
    if (isMicOn) {
      stopMic();
      setIsMicOn(false);
    } else {
      setIsMicOn(true);
      setTimeout(() => startMic(), 50);
    }
  };

  const activeTextForPlayer =
    feedback || currentQuestion?.question || lastSpokenText || subtitle;

  const submitAnswer = useCallback(async () => {
    if (isSubmitting || !currentQuestion) return;
    stopMic();
    setError("");
    setIsSubmitting(true);

    try {
      const result = await axios.post("/api/interview/submit-answer", {
        interviewId,
        questionIndex: currentIndex,
        answer,
        language: interviewLang,
        interviewerGender: voiceGenderRef.current,
        timeTaken: (currentQuestion.timeLimit || 60) - timeLeft,
      });

      setFeedback(result.data.feedback);
      speakText(result.data.feedback);
    } catch (err) {
      setError(err.response?.data?.message || t("interview.submitError"));
    } finally {
      setIsSubmitting(false);
    }
  }, [
    isSubmitting,
    currentQuestion,
    stopMic,
    interviewId,
    currentIndex,
    answer,
    interviewLang,
    timeLeft,
    speakText,
    t,
  ]);

  const finishInterview = async () => {
    if (isFinishing) return;
    stopMic();
    globalVoiceEngine.stop();
    setIsMicOn(false);
    setError("");
    setIsFinishing(true);
    try {
      const result = await axios.post("/api/interview/finish", { interviewId });
      onFinish({ ...result.data, language: interviewLang });
    } catch (err) {
      setError(err.response?.data?.message || t("interview.finishError"));
      setIsFinishing(false);
    }
  };

  const handleNext = async () => {
    setAnswer("");
    setFeedback("");
    setError("");
    setInterimText("");

    if (currentIndex + 1 >= questions.length) {
      finishInterview();
      return;
    }

    const nextKey = isHinglishInterview
      ? "interview.nextTransitionHinglish"
      : "interview.nextTransition";
    await speakText(t(nextKey));
    setCurrentIndex((prev) => prev + 1);
  };

  useEffect(() => {
    if (isIntroPhase || !currentQuestion) return;

    if (timeLeft === 0 && !isSubmitting && !feedback) {
      submitAnswer();
    }
  }, [timeLeft, isIntroPhase, currentQuestion, isSubmitting, feedback, submitAnswer]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      globalVoiceEngine.stop();
    };
  }, []);

  return (
    <div className="min-h-screen bg-linear-to-br from-emerald-50 via-white to-teal-100 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 flex items-center justify-center p-4 sm:p-6 transition-colors">
      <div className="w-full max-w-350 min-h-[80vh] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-gray-200 dark:border-slate-800 flex flex-col lg:flex-row overflow-hidden transition-colors">
        {/* Video & Voice Player Section */}
        <div className="w-full lg:w-[36%] bg-white dark:bg-slate-900 flex flex-col items-center p-6 space-y-5 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-slate-800">
          <div className="w-full max-w-md rounded-2xl overflow-hidden shadow-xl">
            <video
              src={videoSource}
              key={videoSource}
              ref={videoRef}
              muted
              playsInline
              preload="auto"
              className="w-full h-auto object-cover"
            />
          </div>

          {subtitle && (
            <div className="w-full max-w-md bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl p-4 shadow-sm">
              <p className="text-gray-700 dark:text-slate-200 text-sm sm:text-base font-medium text-center leading-relaxed">
                {subtitle}
              </p>
            </div>
          )}

          {/* Natural Hinglish Voice Player */}
          <div className="w-full max-w-md">
            <VoicePlayer
              text={activeTextForPlayer}
              lang={interviewLang}
              onPlayRequested={() => {
                if (speechState === "paused") {
                  globalVoiceEngine.resume();
                } else if (activeTextForPlayer) {
                  speakText(activeTextForPlayer, { manual: true });
                }
              }}
            />
          </div>

          {/* Timer Area */}
          <div className="w-full max-w-md bg-white dark:bg-slate-800/50 border border-gray-200 dark:border-slate-800 rounded-2xl shadow-md p-6 space-y-5">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500 dark:text-slate-400">
                {t("interview.status")}
              </span>
              <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                {speechState === "playing"
                  ? t("interview.aiSpeaking")
                  : speechState === "loading" || speechState === "retrying"
                  ? t("voice.statusLoading")
                  : speechState === "paused"
                  ? t("interview.aiPaused")
                  : t("interview.ready")}
              </span>
            </div>

            <div className="h-px bg-gray-200 dark:bg-slate-700"></div>

            <div className="flex justify-center">
              <Timer
                timeLeft={timeLeft}
                totalTime={currentQuestion?.timeLimit || 60}
              />
            </div>

            <div className="h-px bg-gray-200 dark:bg-slate-700"></div>

            <div className="grid grid-cols-2 gap-6 text-center">
              <div>
                <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 block">
                  {currentIndex + 1}
                </span>
                <span className="text-xs text-gray-400 dark:text-slate-400">
                  {t("interview.currentQuestion")}
                </span>
              </div>

              <div>
                <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 block">
                  {questions.length}
                </span>
                <span className="text-xs text-gray-400 dark:text-slate-400">
                  {t("interview.totalQuestions")}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Text & Smart Answer Section */}
        <div className="flex-1 flex flex-col p-4 sm:p-6 md:p-8 relative">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {t("interview.title")}
            </h2>

            {sttSupported && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-gray-500 dark:text-slate-400">
                  {t("voice.inputLang")}:
                </span>
                <select
                  value={speechInputMode}
                  onChange={(e) => setSpeechInputMode(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-800 dark:text-slate-100 outline-none"
                >
                  <option value="auto">{t("common.auto")}</option>
                  <option value="hi-IN">{t("common.hindi")}</option>
                  <option value="en-IN">{t("common.english")}</option>
                </select>
              </div>
            )}
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-4 py-3 text-sm text-red-700 dark:text-red-400">
              {error}
            </div>
          )}

          {!sttSupported && (
            <div className="mb-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 px-4 py-2 text-xs text-amber-800 dark:text-amber-300">
              {t("voice.speechNotSupported")}
            </div>
          )}

          {micNotice && (
            <div className="mb-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 px-4 py-2 text-xs text-amber-800 dark:text-amber-300">
              {micNotice}
            </div>
          )}

          {!isIntroPhase && (
            <div className="relative mb-6 bg-gray-50 dark:bg-slate-800/70 p-4 sm:p-6 rounded-2xl border border-gray-200 dark:border-slate-700 shadow-sm">
              <p className="text-xs sm:text-sm text-gray-400 dark:text-slate-400 mb-2">
                {t("interview.questionOf", {
                  current: currentIndex + 1,
                  total: questions.length,
                })}
              </p>

              <div className="text-base sm:text-lg font-semibold text-gray-800 dark:text-slate-100 leading-relaxed">
                {currentQuestion?.question}
              </div>
            </div>
          )}

          <textarea
            placeholder={t("interview.answerPlaceholder")}
            onChange={(e) => setAnswer(e.target.value)}
            value={answer}
            disabled={isIntroPhase || Boolean(feedback)}
            className="flex-1 min-h-[160px] bg-gray-100 dark:bg-slate-800 p-4 sm:p-6 rounded-2xl resize-none outline-none border border-gray-200 dark:border-slate-700 focus:ring-2 focus:ring-emerald-500 transition text-gray-800 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 disabled:opacity-60"
          />

          {/* Live Speech Recognition Interim Preview */}
          {micActive && interimText && (
            <div className="mt-2 px-3 py-2 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-900/60 text-xs text-emerald-700 dark:text-emerald-300">
              <span className="font-semibold">{t("voice.liveHeard")}:</span>{" "}
              <span className="italic">{interimText}</span>
            </div>
          )}

          {!feedback ? (
            <div className="flex items-center gap-4 mt-6">
              {sttSupported && (
                <motion.button
                  onClick={toggleMic}
                  whileTap={{ scale: 0.9 }}
                  aria-label={isMicOn ? t("voice.micStop") : t("voice.micStart")}
                  title={micActive ? t("voice.listening") : t("voice.micStart")}
                  className={`w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center rounded-full text-white shadow-lg cursor-pointer transition ${
                    isMicOn && micActive
                      ? "bg-emerald-600 ring-4 ring-emerald-500/30 animate-pulse"
                      : isMicOn
                      ? "bg-black dark:bg-slate-700"
                      : "bg-red-600"
                  }`}
                >
                  {isMicOn ? (
                    <FaMicrophone size={20} />
                  ) : (
                    <FaMicrophoneSlash size={20} />
                  )}
                </motion.button>
              )}

              <motion.button
                onClick={submitAnswer}
                disabled={isSubmitting || isIntroPhase}
                whileTap={{ scale: 0.95 }}
                className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 sm:py-4 rounded-2xl shadow-lg hover:opacity-90 transition font-semibold disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting
                  ? t("interview.submitting")
                  : t("interview.submitAnswer")}
              </motion.button>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-6 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 p-5 rounded-2xl shadow-sm"
            >
              <p className="text-emerald-700 dark:text-emerald-300 font-medium mb-4">
                {feedback}
              </p>

              <button
                onClick={handleNext}
                disabled={isFinishing}
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 rounded-xl shadow-md hover:opacity-90 transition flex items-center justify-center gap-1 disabled:opacity-60 cursor-pointer"
              >
                {isFinishing
                  ? t("interview.generatingReport")
                  : currentIndex + 1 >= questions.length
                  ? t("interview.finishReport")
                  : t("interview.nextQuestion")}
                {!isFinishing && <BsArrowRight size={18} />}
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Step2Interview;
