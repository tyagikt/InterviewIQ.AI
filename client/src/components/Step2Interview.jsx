import React, { useState, useRef, useEffect, useCallback } from "react";
import maleVideo from "../assets/videos/male-ai.mp4";
import femaleVideo from "../assets/videos/female-ai.mp4";
import Timer from "./Timer";
import { motion } from "framer-motion";
import { FaMicrophone, FaMicrophoneSlash } from "react-icons/fa";
import {
  BsArrowRight,
  BsPlayFill,
  BsPauseFill,
  BsStopFill,
  BsVolumeUp,
  BsVolumeMute,
} from "react-icons/bs";
import axios from "../utils/axios";
import { usePreferences } from "../context/PreferencesContext";
import {
  createSpeechRecognizer,
  detectTextLanguage,
  inferVoiceGender,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  pickVoiceForLanguage,
  resolveSpeechInputLang,
  speakTextUtterance,
} from "../utils/voiceService";

function Step2Interview({ interviewData, onFinish }) {
  const {
    language: uiLanguage,
    voiceEnabled,
    voiceMuted,
    setVoiceMuted,
    voiceRate,
    setVoiceRate,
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
  } = interviewData;

  const [isIntroPhase, setIsIntroPhase] = useState(true);
  const [isMicOn, setIsMicOn] = useState(true);
  const [micActive, setMicActive] = useState(false);
  const [micNotice, setMicNotice] = useState("");
  const recognitionRef = useRef(null);

  const ttsSupported = isSpeechSynthesisSupported();
  const sttSupported = isSpeechRecognitionSupported();

  const [speechState, setSpeechState] = useState("idle"); // idle | playing | paused
  const [lastSpokenText, setLastSpokenText] = useState("");

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [timeLeft, setTimeLeft] = useState(questions[0]?.timeLimit || 60);
  const [voicesReady, setVoicesReady] = useState(!ttsSupported);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [voiceGender, setVoiceGender] = useState("female");
  const [subtitle, setSubtitle] = useState("");

  const videoRef = useRef(null);
  const isMicOnRef = useRef(isMicOn);
  const speechStateRef = useRef(speechState);
  isMicOnRef.current = isMicOn;
  speechStateRef.current = speechState;

  const currentQuestion = questions[currentIndex];

  useEffect(() => {
    if (!ttsSupported) return undefined;

    const updateVoiceMeta = () => {
      const voice = pickVoiceForLanguage(interviewLang, {
        englishVoiceURI,
        hindiVoiceURI,
      });
      if (voice) {
        setVoiceGender(inferVoiceGender(voice));
        setVoicesReady(true);
      }
    };

    updateVoiceMeta();
    window.speechSynthesis.onvoiceschanged = updateVoiceMeta;

    const fallbackTimer = setTimeout(() => {
      setVoicesReady(true);
    }, 600);

    return () => {
      clearTimeout(fallbackTimer);
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [ttsSupported, interviewLang, englishVoiceURI, hindiVoiceURI]);

  const videoSource = voiceGender === "male" ? maleVideo : femaleVideo;

  const stopMic = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setMicActive(false);
  }, []);

  const startMic = useCallback(() => {
    if (!sttSupported || !recognitionRef.current || speechStateRef.current === "playing") {
      return;
    }
    try {
      recognitionRef.current.lang = resolveSpeechInputLang(
        speechInputMode,
        interviewLang
      );
      recognitionRef.current.start();
    } catch {
      // ignore already started
    }
  }, [sttSupported, speechInputMode, interviewLang]);

  // Setup or re-configure speech recognizer when mic language changes
  useEffect(() => {
    if (!sttSupported) return undefined;

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
    }

    const recognizer = createSpeechRecognizer({
      lang: resolveSpeechInputLang(speechInputMode, interviewLang),
      continuous: true,
      interimResults: false,
      onStart: () => {
        setMicActive(true);
        setMicNotice("");
      },
      onResult: (transcript) => {
        setAnswer((prev) => (prev ? `${prev} ${transcript}` : transcript));
      },
      onError: (errorKey) => {
        setMicNotice(t(errorKey));
        setMicActive(false);
      },
      onEnd: () => {
        setMicActive(false);
      },
    });

    recognitionRef.current = recognizer;

    return () => {
      try {
        recognizer?.stop();
        recognizer?.abort();
      } catch {
        // ignore
      }
    };
  }, [sttSupported, speechInputMode, interviewLang, t]);

  const speakText = useCallback(
    async (text) => {
      if (!text) return;
      setLastSpokenText(text);
      setSubtitle(text);

      const detectedLang = detectTextLanguage(text, interviewLang);
      const selectedVoice = pickVoiceForLanguage(detectedLang, {
        englishVoiceURI,
        hindiVoiceURI,
      });
      if (selectedVoice) {
        setVoiceGender(inferVoiceGender(selectedVoice));
      }

      if (!ttsSupported || !voiceEnabled || voiceMuted) {
        await new Promise((r) => setTimeout(r, 900));
        setSubtitle("");
        return;
      }

      await speakTextUtterance({
        text,
        lang: detectedLang,
        preferences: {
          voiceEnabled,
          voiceMuted,
          voiceRate,
          englishVoiceURI,
          hindiVoiceURI,
        },
        onStart: () => {
          setSpeechState("playing");
          stopMic();
          videoRef.current?.play().catch(() => {});
        },
        onPause: () => {
          setSpeechState("paused");
          videoRef.current?.pause();
        },
        onResume: () => {
          setSpeechState("playing");
          videoRef.current?.play().catch(() => {});
        },
        onEnd: () => {
          if (videoRef.current) {
            videoRef.current.pause();
            videoRef.current.currentTime = 0;
          }
          setSpeechState("idle");
          if (isMicOnRef.current) {
            startMic();
          }
          setTimeout(() => {
            setSubtitle("");
          }, 300);
        },
      });
    },
    [
      interviewLang,
      englishVoiceURI,
      hindiVoiceURI,
      ttsSupported,
      voiceEnabled,
      voiceMuted,
      voiceRate,
      stopMic,
      startMic,
    ]
  );

  const speakTextRef = useRef(speakText);
  const startMicRef = useRef(startMic);
  const currentQuestionRef = useRef(currentQuestion);
  const questionsLengthRef = useRef(questions.length);
  const userNameRef = useRef(userName);
  speakTextRef.current = speakText;
  startMicRef.current = startMic;
  currentQuestionRef.current = currentQuestion;
  questionsLengthRef.current = questions.length;
  userNameRef.current = userName;

  useEffect(() => {
    if (!voicesReady) return undefined;

    let cancelled = false;
    const runIntro = async () => {
      if (isIntroPhase) {
        await speakTextRef.current(
          t("interview.intro1", { name: userNameRef.current })
        );
        if (cancelled) return;
        await speakTextRef.current(t("interview.intro2"));
        if (cancelled) return;
        setIsIntroPhase(false);
      } else if (currentQuestionRef.current) {
        await new Promise((r) => setTimeout(r, 600));
        if (cancelled) return;

        if (currentIndex === questionsLengthRef.current - 1) {
          await speakTextRef.current(t("interview.hardIntro"));
          if (cancelled) return;
        }

        await speakTextRef.current(currentQuestionRef.current.question);
        if (!cancelled && isMicOnRef.current) {
          startMicRef.current();
        }
      }
    };

    runIntro();
    return () => {
      cancelled = true;
    };
  }, [voicesReady, isIntroPhase, currentIndex, t]);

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

  // Voice output Play / Pause / Resume / Stop handlers
  const handleReplayOrResume = () => {
    if (!ttsSupported) return;
    if (speechState === "paused") {
      window.speechSynthesis.resume();
      setSpeechState("playing");
      videoRef.current?.play().catch(() => {});
      return;
    }
    const textToSpeak =
      feedback || currentQuestion?.question || lastSpokenText;
    if (textToSpeak) {
      speakText(textToSpeak);
    }
  };

  const handlePauseSpeech = () => {
    if (!ttsSupported || speechState !== "playing") return;
    window.speechSynthesis.pause();
    setSpeechState("paused");
    videoRef.current?.pause();
  };

  const handleStopSpeech = () => {
    if (!ttsSupported) return;
    window.speechSynthesis.cancel();
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
    setSpeechState("idle");
    setSubtitle("");
  };

  const toggleMute = () => {
    const nextMuted = !voiceMuted;
    setVoiceMuted(nextMuted);
    if (nextMuted && ttsSupported) {
      handleStopSpeech();
    }
  };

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
    handleStopSpeech();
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

    if (currentIndex + 1 >= questions.length) {
      finishInterview();
      return;
    }

    await speakText(t("interview.nextTransition"));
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
          recognitionRef.current.stop();
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      window.speechSynthesis?.cancel();
    };
  }, []);

  return (
    <div className="min-h-screen bg-linear-to-br from-emerald-50 via-white to-teal-100 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 flex items-center justify-center p-4 sm:p-6 transition-colors">
      <div className="w-full max-w-350 min-h-[80vh] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-gray-200 dark:border-slate-800 flex flex-col lg:flex-row overflow-hidden transition-colors">
        {/* Video & Controls Section */}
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

          {/* Subtitle */}
          {subtitle && (
            <div className="w-full max-w-md bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl p-4 shadow-sm">
              <p className="text-gray-700 dark:text-slate-200 text-sm sm:text-base font-medium text-center leading-relaxed">
                {subtitle}
              </p>
            </div>
          )}

          {/* Voice Playback Controls */}
          <div className="w-full max-w-md bg-gray-50 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
            {!ttsSupported ? (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                {t("voice.ttsNotSupported")}
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleReplayOrResume}
                      disabled={!voiceEnabled || voiceMuted}
                      title={speechState === "paused" ? t("voice.resume") : t("voice.play")}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      <BsPlayFill size={15} />
                      {speechState === "paused" ? t("voice.resume") : t("voice.play")}
                    </button>

                    <button
                      type="button"
                      onClick={handlePauseSpeech}
                      disabled={speechState !== "playing"}
                      title={t("voice.pause")}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-200 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      <BsPauseFill size={14} />
                      {t("voice.pause")}
                    </button>

                    <button
                      type="button"
                      onClick={handleStopSpeech}
                      disabled={speechState === "idle"}
                      title={t("voice.stop")}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-200 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      <BsStopFill size={14} />
                      {t("voice.stop")}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={voiceMuted ? t("voice.unmute") : t("voice.mute")}
                    title={voiceMuted ? t("voice.unmute") : t("voice.mute")}
                    className={`p-2 rounded-lg border transition cursor-pointer ${
                      voiceMuted
                        ? "bg-red-500/10 border-red-500/30 text-red-500"
                        : "border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-200"
                    }`}
                  >
                    {voiceMuted ? <BsVolumeMute size={16} /> : <BsVolumeUp size={16} />}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 text-xs text-gray-600 dark:text-slate-300">
                  <span>
                    {t("voice.speed")}: {voiceRate.toFixed(2)}x
                  </span>
                  <select
                    value={String(voiceRate)}
                    onChange={(e) => setVoiceRate(parseFloat(e.target.value))}
                    aria-label={t("voice.speed")}
                    className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs outline-none"
                  >
                    <option value="0.75">0.75x</option>
                    <option value="0.95">0.95x</option>
                    <option value="1">1.0x</option>
                    <option value="1.15">1.15x</option>
                    <option value="1.25">1.25x</option>
                    <option value="1.5">1.5x</option>
                  </select>
                </div>

                {(!voiceEnabled || voiceMuted) && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400">
                    {voiceMuted ? t("voice.mutedBadge") : t("voice.voiceDisabledNotice")}
                  </p>
                )}
              </>
            )}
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

        {/* Text & Answer Section */}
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
                  <option value="en-IN">{t("common.english")}</option>
                  <option value="hi-IN">{t("common.hindi")}</option>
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
                      ? "bg-emerald-600 ring-4 ring-emerald-500/30"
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
