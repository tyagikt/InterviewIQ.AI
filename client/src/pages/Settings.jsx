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
  BsMic,
  BsMicMute,
  BsCheckCircle,
} from "react-icons/bs";
import Navbar from "../components/Navbar";
import VoicePlayer from "../components/VoicePlayer";
import { usePreferences } from "../context/PreferencesContext";
import axios from "../utils/axios";
import {
  DEFAULT_NEURAL_VOICES,
  checkMicrophonePermission,
  createSpeechRecognizer,
  getCategorizedVoices,
  globalVoiceEngine,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  resolveSpeechInputLang,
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
    autoPlayVoice,
    setAutoPlayVoice,
    voiceMuted,
    setVoiceMuted,
    voiceRate,
    setVoiceRate,
    voiceVolume,
    setVoiceVolume,
    voiceLanguagePreference,
    setVoiceLanguagePreference,
    hinglishNeuralVoice,
    setHinglishNeuralVoice,
    hindiNeuralVoice,
    setHindiNeuralVoice,
    englishNeuralVoice,
    setEnglishNeuralVoice,
    englishVoiceURI,
    setEnglishVoiceURI,
    hindiVoiceURI,
    setHindiVoiceURI,
    speechInputMode,
    setSpeechInputMode,
    t,
  } = usePreferences();

  const [browserVoices, setBrowserVoices] = useState({
    all: [],
    english: [],
    hindi: [],
  });
  const [neuralCatalog, setNeuralCatalog] = useState(DEFAULT_NEURAL_VOICES);
  const [sampleText, setSampleText] = useState(
    () =>
      "Hello, आप कैसे हो? Main aapki help kar sakta hoon. Aaj hum is topic ko detail mein samjhenge."
  );

  const [testMicText, setTestMicText] = useState("");
  const [interimMicText, setInterimMicText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState("");
  const recognitionRef = useRef(null);

  const ttsSupported = isSpeechSynthesisSupported();
  const sttSupported = isSpeechRecognitionSupported();

  useEffect(() => {
    axios
      .get("/api/voice/voices")
      .then((res) => {
        if (res.data?.catalog) {
          setNeuralCatalog(res.data.catalog);
        }
      })
      .catch(() => {
        // default catalog remains available
      });
  }, []);

  useEffect(() => {
    if (!ttsSupported) return undefined;
    const syncVoices = () => setBrowserVoices(getCategorizedVoices());
    syncVoices();
    window.speechSynthesis.onvoiceschanged = syncVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [ttsSupported]);

  useEffect(() => {
    return () => {
      globalVoiceEngine.stop();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const playPresetSample = (sampleStr, forcedMode = "auto") => {
    setSampleText(sampleStr);
    globalVoiceEngine.play({
      text: sampleStr,
      lang: forcedMode,
      preferences: {
        ignoreDisabled: true,
        voiceEnabled: true,
        voiceMuted: false,
        voiceRate,
        voiceVolume,
        voiceLanguagePreference: forcedMode === "auto" ? voiceLanguagePreference : forcedMode,
        hinglishNeuralVoice,
        hindiNeuralVoice,
        englishNeuralVoice,
        englishVoiceURI,
        hindiVoiceURI,
      },
    });
  };

  const toggleTestMic = async () => {
    setMicError("");
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      setInterimMicText("");
      return;
    }

    if (!sttSupported) {
      setMicError(t("voice.speechNotSupported"));
      return;
    }

    const perm = await checkMicrophonePermission();
    if (perm === "denied") {
      setMicError(t("voice.micPermissionDenied"));
      return;
    }

    const recogLang = resolveSpeechInputLang(speechInputMode, language);
    const recognizer = createSpeechRecognizer({
      lang: recogLang,
      continuous: true,
      interimResults: true,
      autoRestart: true,
      onStart: () => setIsListening(true),
      onInterim: (live) => setInterimMicText(live),
      onResult: (transcript) => {
        setInterimMicText("");
        setTestMicText((prev) => (prev ? `${prev.trim()} ${transcript}` : transcript));
      },
      onError: (errorKey, code) => {
        setInterimMicText("");
        if (code !== "no-speech") {
          setMicError(t(errorKey));
        }
        if (
          code === "not-allowed" ||
          code === "service-not-allowed" ||
          code === "audio-capture"
        ) {
          setIsListening(false);
        }
      },
      onEnd: () => {
        setInterimMicText("");
        setIsListening(false);
      },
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

          {/* Voice Personalization Settings */}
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
              {/* Toggle Controls */}
              <div className="grid sm:grid-cols-3 gap-4">
                <label className="flex items-center justify-between p-4 rounded-2xl border border-gray-200 dark:border-slate-800 cursor-pointer">
                  <span className="text-sm font-medium pr-2">
                    {t("settings.enableVoiceResponses")}
                  </span>
                  <input
                    type="checkbox"
                    checked={voiceEnabled}
                    onChange={(e) => setVoiceEnabled(e.target.checked)}
                    className="w-5 h-5 accent-emerald-600 cursor-pointer shrink-0"
                  />
                </label>

                <label className="flex items-center justify-between p-4 rounded-2xl border border-gray-200 dark:border-slate-800 cursor-pointer">
                  <span className="text-sm font-medium pr-2">
                    {t("settings.autoPlayResponses")}
                  </span>
                  <input
                    type="checkbox"
                    checked={autoPlayVoice}
                    onChange={(e) => setAutoPlayVoice(e.target.checked)}
                    className="w-5 h-5 accent-emerald-600 cursor-pointer shrink-0"
                  />
                </label>

                <label className="flex items-center justify-between p-4 rounded-2xl border border-gray-200 dark:border-slate-800 cursor-pointer">
                  <span className="text-sm font-medium pr-2 flex items-center gap-2">
                    {voiceMuted ? <BsVolumeMute /> : <BsVolumeUp />}
                    {t("settings.muteAudio")}
                  </span>
                  <input
                    type="checkbox"
                    checked={voiceMuted}
                    onChange={(e) => setVoiceMuted(e.target.checked)}
                    className="w-5 h-5 accent-emerald-600 cursor-pointer shrink-0"
                  />
                </label>
              </div>

              {/* Voice Style Mode & Input Language */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-2">
                    {t("settings.voiceStyleMode")}
                  </label>
                  <select
                    value={voiceLanguagePreference}
                    onChange={(e) => setVoiceLanguagePreference(e.target.value)}
                    className={selectCls}
                  >
                    <option value="auto">{t("settings.voiceModeAuto")}</option>
                    <option value="hinglish">{t("settings.voiceModeHinglish")}</option>
                    <option value="hi">{t("settings.voiceModeHindi")}</option>
                    <option value="en">{t("settings.voiceModeEnglish")}</option>
                  </select>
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
                    <option value="hi-IN">{t("common.hindi")}</option>
                    <option value="en-IN">{t("common.english")}</option>
                  </select>
                </div>
              </div>

              {/* Preferred Neural Voices */}
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-2">
                    {t("settings.hinglishNeuralVoice")}
                  </label>
                  <select
                    value={hinglishNeuralVoice}
                    onChange={(e) => setHinglishNeuralVoice(e.target.value)}
                    className={selectCls}
                  >
                    {(neuralCatalog.hinglish || DEFAULT_NEURAL_VOICES.hinglish).map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-2">
                    {t("settings.hindiNeuralVoice")}
                  </label>
                  <select
                    value={hindiNeuralVoice}
                    onChange={(e) => setHindiNeuralVoice(e.target.value)}
                    className={selectCls}
                  >
                    {(neuralCatalog.hi || DEFAULT_NEURAL_VOICES.hi).map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-2">
                    {t("settings.englishNeuralVoice")}
                  </label>
                  <select
                    value={englishNeuralVoice}
                    onChange={(e) => setEnglishNeuralVoice(e.target.value)}
                    className={selectCls}
                  >
                    {(neuralCatalog.en || DEFAULT_NEURAL_VOICES.en).map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Speed & Volume Sliders */}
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
                    {t("settings.voiceVolume")}: {Math.round(voiceVolume * 100)}%
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={voiceVolume}
                    onChange={(e) => setVoiceVolume(parseFloat(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-gray-400 mt-1">
                    <span>0%</span>
                    <span>50%</span>
                    <span>100%</span>
                  </div>
                </div>
              </div>

              {/* Browser Fallback Voice Selectors */}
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
                    {browserVoices.english.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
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
                    {browserVoices.hindi.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Interactive Hinglish / Hindi / English Voice Output Tester */}
              <div className="p-4 sm:p-5 rounded-2xl bg-gray-100/70 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">
                    {t("settings.testVoiceOutput")}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        playPresetSample(t("voice.testSampleHinglish"), "hinglish")
                      }
                      className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 hover:opacity-90 cursor-pointer"
                    >
                      {t("voice.sampleBtnHinglish")}
                    </button>
                    <button
                      type="button"
                      onClick={() => playPresetSample(t("voice.testSampleHi"), "hi")}
                      className="px-3 py-1 rounded-full text-xs font-semibold bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:border-emerald-400 cursor-pointer"
                    >
                      {t("voice.sampleBtnHindi")}
                    </button>
                    <button
                      type="button"
                      onClick={() => playPresetSample(t("voice.testSampleEn"), "en")}
                      className="px-3 py-1 rounded-full text-xs font-semibold bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:border-emerald-400 cursor-pointer"
                    >
                      {t("voice.sampleBtnEnglish")}
                    </button>
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={sampleText}
                  onChange={(e) => setSampleText(e.target.value)}
                  className="w-full p-3 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />

                <VoicePlayer text={sampleText} lang={voiceLanguagePreference} />
              </div>

              {/* Smart Voice Input Tester */}
              <div className="p-4 sm:p-5 rounded-2xl bg-gray-100/70 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-800 space-y-3">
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

                {micError && <p className="text-xs text-red-500">{micError}</p>}

                <textarea
                  rows={2}
                  value={testMicText}
                  onChange={(e) => setTestMicText(e.target.value)}
                  placeholder={t("voice.testInputPlaceholder")}
                  className="w-full p-3 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />

                {isListening && interimMicText && (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 italic">
                    {t("voice.liveHeard")}: {interimMicText}
                  </p>
                )}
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
