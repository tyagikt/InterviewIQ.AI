import React, { useState, useRef, useEffect, useCallback } from "react";
import maleVideo from "../assets/videos/male-ai.mp4";
import femaleVideo from "../assets/videos/female-ai.mp4";
import Timer from "./Timer";
import { motion } from "framer-motion";
import { FaMicrophone, FaMicrophoneSlash } from "react-icons/fa";
import axios from "../utils/axios";
import { BsArrowRight } from "react-icons/bs";

function Step2Interview({ interviewData, onFinish }) {
  const { interviewId, questions = [], userName = "Candidate" } = interviewData;
  const [isIntroPhase, setIsIntroPhase] = useState(true);

  const [isMicOn, setIsMicOn] = useState(true);
  const recognitionRef = useRef(null);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [isAIPlaying, setIsAIPlaying] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [timeLeft, setTimeLeft] = useState(questions[0]?.timeLimit || 60);
  const [selectedVoice, setSelectedVoice] = useState(null);
  const [voicesReady, setVoicesReady] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [voiceGender, setVoiceGender] = useState("female");
  const [subtitle, setSubtitle] = useState("");

  const videoRef = useRef(null);
  const isMicOnRef = useRef(isMicOn);
  const isAIPlayingRef = useRef(isAIPlaying);
  isMicOnRef.current = isMicOn;
  isAIPlayingRef.current = isAIPlaying;

  const currentQuestion = questions[currentIndex];
  const speakTextRef = useRef(null);
  const startMicRef = useRef(null);
  const currentQuestionRef = useRef(currentQuestion);
  const questionsLengthRef = useRef(questions.length);
  const userNameRef = useRef(userName);
  currentQuestionRef.current = currentQuestion;
  questionsLengthRef.current = questions.length;
  userNameRef.current = userName;

  useEffect(() => {
    if (!("speechSynthesis" in window)) {
      setVoicesReady(true);
      return;
    }

    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return;

      const femaleVoice = voices.find(
        (v) =>
          v.name.toLowerCase().includes("zira") ||
          v.name.toLowerCase().includes("samantha") ||
          v.name.toLowerCase().includes("female")
      );

      if (femaleVoice) {
        setSelectedVoice(femaleVoice);
        setVoiceGender("female");
        setVoicesReady(true);
        return;
      }

      const maleVoice = voices.find(
        (v) =>
          v.name.toLowerCase().includes("david") ||
          v.name.toLowerCase().includes("mark") ||
          v.name.toLowerCase().includes("male")
      );

      if (maleVoice) {
        setSelectedVoice(maleVoice);
        setVoiceGender("male");
        setVoicesReady(true);
        return;
      }

      setSelectedVoice(voices[0]);
      setVoiceGender("female");
      setVoicesReady(true);
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    // Fallback in case browser fires no voiceschanged event
    const fallbackTimer = setTimeout(() => {
      setVoicesReady(true);
    }, 600);

    return () => {
      clearTimeout(fallbackTimer);
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const videoSource = voiceGender === "male" ? maleVideo : femaleVideo;

  const startMic = useCallback(() => {
    if (recognitionRef.current && !isAIPlayingRef.current) {
      try {
        recognitionRef.current.start();
      } catch {
        // Ignore if recognition is already started
      }
    }
  }, []);

  const stopMic = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore if recognition is already stopped
      }
    }
  }, []);

  const speakText = useCallback(
    (text) => {
      return new Promise((resolve) => {
        if (!window.speechSynthesis || !selectedVoice) {
          setSubtitle(text);
          setTimeout(() => {
            setSubtitle("");
            resolve();
          }, 1200);
          return;
        }

        window.speechSynthesis.cancel();

        const humanText = text
          .replace(/,/g, ", ... ")
          .replace(/\./g, ". ... ");

        const utterance = new SpeechSynthesisUtterance(humanText);
        utterance.voice = selectedVoice;
        utterance.rate = 0.92;
        utterance.pitch = 1.05;
        utterance.volume = 1;

        utterance.onstart = () => {
          setIsAIPlaying(true);
          stopMic();
          videoRef.current?.play().catch(() => {});
        };

        const finishSpeech = () => {
          if (videoRef.current) {
            videoRef.current.pause();
            videoRef.current.currentTime = 0;
          }
          setIsAIPlaying(false);

          if (isMicOnRef.current) {
            startMic();
          }
          setTimeout(() => {
            setSubtitle("");
            resolve();
          }, 300);
        };

        utterance.onend = finishSpeech;
        utterance.onerror = finishSpeech;

        setSubtitle(text);
        window.speechSynthesis.speak(utterance);
      });
    },
    [selectedVoice, startMic, stopMic]
  );

  speakTextRef.current = speakText;
  startMicRef.current = startMic;

  useEffect(() => {
    if (!voicesReady) return;

    let cancelled = false;
    const runIntro = async () => {
      if (isIntroPhase) {
        await speakTextRef.current(
          `Hi ${userNameRef.current}, it's great to meet you today. I hope you're feeling confident and ready.`
        );
        if (cancelled) return;
        await speakTextRef.current(
          "I'll ask you a few questions. Just answer naturally, and take your time. Let's begin."
        );
        if (cancelled) return;
        setIsIntroPhase(false);
      } else if (currentQuestionRef.current) {
        await new Promise((r) => setTimeout(r, 800));
        if (cancelled) return;

        if (currentIndex === questionsLengthRef.current - 1) {
          await speakTextRef.current(
            "Alright, this one might be a bit more challenging."
          );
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
  }, [voicesReady, isIntroPhase, currentIndex]);

  useEffect(() => {
    if (isIntroPhase || !currentQuestion) return;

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

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript =
        event.results[event.results.length - 1][0].transcript;
      setAnswer((prev) => (prev ? prev + " " + transcript : transcript));
    };

    recognitionRef.current = recognition;
  }, []);

  const toggleMic = () => {
    if (isMicOn) {
      stopMic();
    } else {
      startMic();
    }
    setIsMicOn(!isMicOn);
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
        timeTaken: (currentQuestion.timeLimit || 60) - timeLeft,
      });

      setFeedback(result.data.feedback);
      speakText(result.data.feedback);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to submit answer. Please try again."
      );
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
    timeLeft,
    speakText,
  ]);

  const finishInterview = async () => {
    if (isFinishing) return;
    stopMic();
    setIsMicOn(false);
    setError("");
    setIsFinishing(true);
    try {
      const result = await axios.post("/api/interview/finish", { interviewId });
      onFinish(result.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to finish interview. Please try again."
      );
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

    await speakText("Alright, let's move to the next question.");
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
          // Ignore cleanup errors
        }
      }
      window.speechSynthesis?.cancel();
    };
  }, []);

  return (
    <div className="min-h-screen bg-linear-to-br from-emerald-50 via-white to-teal-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-350 min-h-[80vh] bg-white rounded-3xl shadow-2xl border border-gray-200 flex flex-col lg:flex-row overflow-hidden">
        {/* video section */}
        <div className="w-full lg:w-[35%] bg-white flex flex-col items-center p-6 space-y-6 border-b lg:border-b-0 lg:border-r border-gray-200">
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

          {/* subtitle */}
          {subtitle && (
            <div className="w-full max-w-md bg-gray-50 border border-gray-200 rounded-xl p-4 shadow-sm">
              <p className="text-gray-700 text-sm sm:text-base font-medium text-center leading-relaxed">
                {subtitle}
              </p>
            </div>
          )}

          {/* timer Area */}
          <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl shadow-md p-6 space-y-5">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500">Interview Status</span>
              {isAIPlaying && (
                <span className="text-sm font-semibold text-emerald-600">
                  AI Speaking
                </span>
              )}
            </div>

            <div className="h-px bg-gray-200"></div>

            <div className="flex justify-center">
              <Timer
                timeLeft={timeLeft}
                totalTime={currentQuestion?.timeLimit || 60}
              />
            </div>

            <div className="h-px bg-gray-200"></div>

            <div className="grid grid-cols-2 gap-6 text-center">
              <div>
                <span className="text-2xl font-bold text-emerald-600 block">
                  {currentIndex + 1}
                </span>
                <span className="text-xs text-gray-400">Current Question</span>
              </div>

              <div>
                <span className="text-2xl font-bold text-emerald-600 block">
                  {questions.length}
                </span>
                <span className="text-xs text-gray-400">Total Questions</span>
              </div>
            </div>
          </div>
        </div>

        {/* Text section */}
        <div className="flex-1 flex flex-col p-4 sm:p-6 md:p-8 relative">
          <h2 className="text-xl sm:text-2xl font-bold text-emerald-600 mb-4">
            AI Smart Interview
          </h2>

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {!speechSupported && (
            <div className="mb-4 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2 text-xs text-amber-800">
              Voice dictation is not supported in this browser. You can type your
              answer directly below.
            </div>
          )}

          {!isIntroPhase && (
            <div className="relative mb-6 bg-gray-50 p-4 sm:p-6 rounded-2xl border border-gray-200 shadow-sm">
              <p className="text-xs sm:text-sm text-gray-400 mb-2">
                Question {currentIndex + 1} of {questions.length}
              </p>

              <div className="text-base sm:text-lg font-semibold text-gray-800 leading-relaxed">
                {currentQuestion?.question}
              </div>
            </div>
          )}

          <textarea
            placeholder="Type your answer here..."
            onChange={(e) => setAnswer(e.target.value)}
            value={answer}
            disabled={isIntroPhase || Boolean(feedback)}
            className="flex-1 min-h-[160px] bg-gray-100 p-4 sm:p-6 rounded-2xl resize-none outline-none border border-gray-200 focus:ring-2 focus:ring-emerald-500 transition text-gray-800 disabled:opacity-60"
          />

          {!feedback ? (
            <div className="flex items-center gap-4 mt-6">
              {speechSupported && (
                <motion.button
                  onClick={toggleMic}
                  whileTap={{ scale: 0.9 }}
                  aria-label={isMicOn ? "Mute microphone" : "Unmute microphone"}
                  className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center rounded-full bg-black text-white shadow-lg cursor-pointer"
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
                {isSubmitting ? "Submitting..." : "Submit Answer"}
              </motion.button>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-6 bg-emerald-50 border border-emerald-200 p-5 rounded-2xl shadow-sm"
            >
              <p className="text-emerald-700 font-medium mb-4">{feedback}</p>

              <button
                onClick={handleNext}
                disabled={isFinishing}
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 rounded-xl shadow-md hover:opacity-90 transition flex items-center justify-center gap-1 disabled:opacity-60 cursor-pointer"
              >
                {isFinishing
                  ? "Generating Report..."
                  : currentIndex + 1 >= questions.length
                  ? "Finish & View Report"
                  : "Next Question"}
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
