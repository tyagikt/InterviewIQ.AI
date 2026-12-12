import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BsArrowLeft,
  BsGlobe2,
  BsSun,
  BsMoon,
  BsLaptop,
  BsVolumeUp,
  BsVolumeMute,
  BsPlayFill,
  BsPauseFill,
  BsStopFill,
  BsMic,
  BsMicMute,
  BsCheckCircle,
} from "react-icons/bs";
import Navbar from "../components/Navbar";
import { usePreferences } from "../context/PreferencesContext";
import {
  createSpeechRecognizer,
  getCategorizedVoices,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  resolveSpeechInputLang,
  speakTextUtterance,
} from "../utils/voiceService";

function Settings() {
  const navigate = useNavigate();
  const {
    language,
    setLanguage,
    themeMode,
    setThemeMode,
    voiceEnabled,
    setVoiceEnabled,
    voiceMuted,
    setVoiceMuted,
    voiceRate,
    setVoiceRate,
    englishVoiceURI,
    setEnglishVoiceURI,
    hindiVoiceURI,
    setHindiVoiceURI,
    speechInputMode,
    setSpeechInputMode,
    t,
  } = usePreferences();

  const [voices, setVoices] = useState({ all: [], english: [], hindi: [] });
  const [playbackState, setPlaybackState] = useState("idle"); // idle | playing | paused
  const [testText, setTestText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState("");
  const recognitionRef = useRef(null);

  const ttsSupported = isSpeechSynthesisSupported();
  const sttSupported = isSpeechRecognitionSupported();

  useEffect(() => {
    if (!ttsSupported) return undefined;
    const syncVoices = () => setVoices(getCategorizedVoices());
    syncVoices();
    window.speechSynthesis.onvoiceschanged = syncVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
    };
  }, [ttsSupported]);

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
    };
  }, []);

  const handlePlaySample = async () => {
    if (!ttsSupported) return;
    if (playbackState === "paused") {
      window.speechSynthesis.resume();
      setPlaybackState("playing");
      return;
    }

    const sample =
      language === "hi" ? t("voice.testSampleHi") : t("voice.testSampleEn");

    await speakTextUtterance({
      text: sample,
      lang: language,
      preferences: {
        voiceEnabled: true,
        voiceMuted: false,
        voiceRate,
        englishVoiceURI,
        hindiVoiceURI,
      },
      onStart: () => setPlaybackState("playing"),
      onPause: () => setPlaybackState("paused"),
      onResume: () => setPlaybackState("playing"),
      onEnd: () => setPlaybackState("idle"),
    });
  };

  const handlePauseResume = () => {
    if (!ttsSupported) return;
    if (playbackState === "playing") {
      window.speechSynthesis.pause();
      setPlaybackState("paused");
    } else if (playbackState === "paused") {
      window.speechSynthesis.resume();
      setPlaybackState("playing");
    }
  };

  const handleStopSample = () => {
    if (!ttsSupported) return;
    window.speechSynthesis.cancel();
    setPlaybackState("idle");
  };

  const toggleTestMic = () => {
    setMicError("");
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    if (!sttSupported) {
      setMicError(t("voice.speechNotSupported"));
      return;
    }

    const recogLang = resolveSpeechInputLang(speechInputMode, language);
    const recognizer = createSpeechRecognizer({
      lang: recogLang,
      continuous: true,
      interimResults: false,
      onStart: () => setIsListening(true),
      onResult: (transcript) => {
        setTestText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      },
      onError: (errorKey) => {
        setMicError(t(errorKey));
        setIsListening(false);
      },
      onEnd: () => setIsListening(false),
    });

    if (!recognizer) {
      setMicError(t("voice.speechNotSupported"));
      return;
    }

    recognitionRef.current = recognizer;
    try {
      recognizer.start();
    } catch {
      setMicError(t("voice.micGenericError"));
      setIsListening(false);
    }
  };

  const cardCls =
    "bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm transition-colors";
  const selectCls =
    "w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-slate-100 text-sm outline-none focus:ring-2 focus:ring-emerald-500";

  return (
    <div className="min-h-screen bg-[#f3f3f3] dark:bg-slate-950 text-gray-900 dark:text-slate-100 flex flex-col transition-colors">
      <Navbar />

      <div className="flex-1 px-4 sm:px-6 py-10">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex items-start gap-4">
            <button
              onClick={() => navigate("/")}
              aria-label={t("common.backToHome")}
              className="mt-1 p-3 rounded-full bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs hover:shadow-md transition cursor-pointer"
            >
              <BsArrowLeft className="text-gray-700 dark:text-slate-200" />
            </button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">
                {t("settings.title")}
              </h1>
              <p className="text-sm sm:text-base text-gray-500 dark:text-slate-400 mt-1">
                {t("settings.subtitle")}
              </p>
            </div>
          </div>

          {/* Language Settings */}
          <section className={cardCls}>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                <BsGlobe2 size={20} />
              </div>
              <div>
                <h2 className="text-lg font-semibold">
                  {t("settings.languageSection")}
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400">
                  {t("settings.languageDesc")}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
              {[
                { id: "en", title: "English", sub: "Default interface & AI interviews" },
                { id: "hi", title: "हिन्दी (Hindi)", sub: "पूर्ण हिंदी इंटरफ़ेस और AI इंटरव्यू" },
              ].map((item) => {
                const active = language === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLanguage(item.id)}
                    className={`text-left p-4 rounded-2xl border-2 transition cursor-pointer flex items-center justify-between ${
                      active
                        ? "border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30"
                        : "border-gray-200 dark:border-slate-800 hover:border-emerald-400"
                    }`}
                  >
                    <div>
                      <p className="font-semibold">{item.title}</p>
                      <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                        {item.sub}
                      </p>
                    </div>
                    {active && (
                      <BsCheckCircle className="text-emerald-600 shrink-0" size={18} />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Theme Settings */}
          <section className={cardCls}>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                <BsSun size={20} />
              </div>
              <div>
                <h2 className="text-lg font-semibold">
                  {t("settings.themeSection")}
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400">
                  {t("settings.themeDesc")}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
              {[
                { id: "light", label: t("settings.themeLight"), icon: BsSun },
                { id: "dark", label: t("settings.themeDark"), icon: BsMoon },
                { id: "system", label: t("settings.themeSystem"), icon: BsLaptop },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = themeMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setThemeMode(opt.id)}
                    className={`p-4 rounded-2xl border-2 transition cursor-pointer flex items-center gap-3 ${
                      active
                        ? "border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30"
                        : "border-gray-200 dark:border-slate-800 hover:border-emerald-400"
                    }`}
                  >
                    <Icon size={18} className={active ? "text-emerald-600" : ""} />
                    <span className="font-medium text-sm">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Voice Settings */}
          <section className={cardCls}>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                <BsVolumeUp size={20} />
              </div>
              <div>
                <h2 className="text-lg font-semibold">
                  {t("settings.voiceSection")}
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400">
                  {t("settings.voiceDesc")}
                </p>
              </div>
            </div>

            <div className="space-y-5 mt-5">
              {/* Toggles */}
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="flex items-center justify-between p-4 rounded-2xl border border-gray-200 dark:border-slate-800 cursor-pointer">
                  <span className="text-sm font-medium pr-3">
                    {t("settings.enableVoiceResponses")}
                  </span>
                  <input
                    type="checkbox"
                    checked={voiceEnabled}
                    onChange={(e) => setVoiceEnabled(e.target.checked)}
                    className="w-5 h-5 accent-emerald-600 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-4 rounded-2xl border border-gray-200 dark:border-slate-800 cursor-pointer">
                  <span className="text-sm font-medium pr-3 flex items-center gap-2">
                    {voiceMuted ? <BsVolumeMute /> : <BsVolumeUp />}
                    {t("settings.muteAudio")}
                  </span>
                  <input
                    type="checkbox"
                    checked={voiceMuted}
                    onChange={(e) => setVoiceMuted(e.target.checked)}
                    className="w-5 h-5 accent-emerald-600 cursor-pointer"
                  />
                </label>
              </div>

              {/* Speed & Mic Language */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-2">
                    {t("settings.voiceSpeed")}: {voiceRate.toFixed(2)}x
                  </label>
                  <input
                    type="range"
                    min="0.75"
                    max="1.5"
                    step="0.05"
                    value={voiceRate}
                    onChange={(e) => setVoiceRate(parseFloat(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-gray-400 mt-1">
                    <span>0.75x</span>
                    <span>1.0x</span>
                    <span>1.25x</span>
                    <span>1.5x</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-2">
                    {t("settings.defaultMicLang")}
                  </label>
                  <select
                    value={speechInputMode}
                    onChange={(e) => setSpeechInputMode(e.target.value)}
                    className={selectCls}
                  >
                    <option value="auto">{t("common.auto")}</option>
                    <option value="en-IN">{t("common.english")}</option>
                    <option value="hi-IN">{t("common.hindi")}</option>
                  </select>
                </div>
              </div>

              {/* Preferred English & Hindi Voices */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-2">
                    {t("settings.englishVoice")}
                  </label>
                  <select
                    value={englishVoiceURI}
                    onChange={(e) => setEnglishVoiceURI(e.target.value)}
                    className={selectCls}
                    disabled={!ttsSupported}
                  >
                    <option value="">{t("settings.autoBestVoice")}</option>
                    {voices.english.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                  {ttsSupported && voices.english.length === 0 && (
                    <p className="text-[11px] text-amber-600 mt-1">
                      {t("settings.noVoicesForLang")}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-2">
                    {t("settings.hindiVoice")}
                  </label>
                  <select
                    value={hindiVoiceURI}
                    onChange={(e) => setHindiVoiceURI(e.target.value)}
                    className={selectCls}
                    disabled={!ttsSupported}
                  >
                    <option value="">{t("settings.autoBestVoice")}</option>
                    {voices.hindi.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                  {ttsSupported && voices.hindi.length === 0 && (
                    <p className="text-[11px] text-amber-600 mt-1">
                      {t("settings.noVoicesForLang")}
                    </p>
                  )}
                </div>
              </div>

              {/* Voice Output Test Controls */}
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-800 space-y-3">
                <p className="text-sm font-semibold">
                  {t("settings.testVoiceOutput")}
                </p>
                {!ttsSupported ? (
                  <p className="text-xs text-amber-600">
                    {t("voice.ttsNotSupported")}
                  </p>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePlaySample}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <BsPlayFill size={16} />
                      {playbackState === "paused" ? t("voice.resume") : t("voice.play")}
                    </button>
                    <button
                      type="button"
                      disabled={playbackState === "idle"}
                      onClick={handlePauseResume}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-300 dark:border-slate-700 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      <BsPauseFill size={15} />
                      {playbackState === "paused" ? t("voice.resume") : t("voice.pause")}
                    </button>
                    <button
                      type="button"
                      disabled={playbackState === "idle"}
                      onClick={handleStopSample}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-300 dark:border-slate-700 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      <BsStopFill size={15} />
                      {t("voice.stop")}
                    </button>
                  </div>
                )}
              </div>

              {/* Voice Input Test Controls */}
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold">
                    {t("settings.testVoiceInput")}
                  </p>
                  <button
                    type="button"
                    onClick={toggleTestMic}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                      isListening
                        ? "bg-red-600 text-white"
                        : "bg-black dark:bg-emerald-600 text-white"
                    }`}
                  >
                    {isListening ? <BsMicMute size={14} /> : <BsMic size={14} />}
                    {isListening ? t("voice.listening") : t("voice.micStart")}
                  </button>
                </div>

                {micError && (
                  <p className="text-xs text-red-500">{micError}</p>
                )}

                <textarea
                  rows={2}
                  value={testText}
                  onChange={(e) => setTestText(e.target.value)}
                  placeholder={t("voice.testInputPlaceholder")}
                  className="w-full p-3 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </section>

          <p className="text-center text-xs text-gray-500 dark:text-slate-400">
            {t("settings.savedNotice")}
          </p>
        </div>
      </div>
    </div>
  );
}

export default Settings;
