import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { translate } from "../i18n/translations";
import { globalVoiceEngine } from "../utils/voiceService";

const STORAGE_KEYS = {
  lang: "interviewiq_lang",
  theme: "interviewiq_theme",
  voiceEnabled: "interviewiq_voice_enabled",
  voiceMuted: "interviewiq_voice_muted",
  voiceRate: "interviewiq_voice_rate",
  voiceVolume: "interviewiq_voice_volume",
  autoPlayVoice: "interviewiq_voice_autoplay",
  voiceLanguagePreference: "interviewiq_voice_lang_pref",
  hinglishNeuralVoice: "interviewiq_neural_hinglish",
  hindiNeuralVoice: "interviewiq_neural_hi",
  englishNeuralVoice: "interviewiq_neural_en",
  englishVoiceURI: "interviewiq_voice_en",
  hindiVoiceURI: "interviewiq_voice_hi",
  speechInputMode: "interviewiq_speech_input_mode",
};

const PreferencesContext = createContext(null);

function readStoredTheme() {
  const saved = localStorage.getItem(STORAGE_KEYS.theme);
  if (saved === "light" || saved === "dark" || saved === "system") {
    return saved;
  }
  const legacyAdmin = localStorage.getItem("interviewiq_admin_theme");
  if (legacyAdmin === "dark" || legacyAdmin === "light") {
    return legacyAdmin;
  }
  return "light";
}

function getSystemPrefersDark() {
  return (
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-color-scheme: dark)").matches)
  );
}

export function PreferencesProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.lang);
    return saved === "hi" ? "hi" : "en";
  });

  const [themeMode, setThemeModeState] = useState(readStoredTheme);
  const [systemDark, setSystemDark] = useState(getSystemPrefersDark);

  const [voiceEnabled, setVoiceEnabledState] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.voiceEnabled);
    return saved === null ? true : saved === "true";
  });

  const [voiceMuted, setVoiceMutedState] = useState(() => {
    return localStorage.getItem(STORAGE_KEYS.voiceMuted) === "true";
  });

  const [voiceRate, setVoiceRateState] = useState(() => {
    const parsed = parseFloat(localStorage.getItem(STORAGE_KEYS.voiceRate));
    return !Number.isNaN(parsed) && parsed >= 0.75 && parsed <= 1.5 ? parsed : 1.0;
  });

  const [voiceVolume, setVoiceVolumeState] = useState(() => {
    const parsed = parseFloat(localStorage.getItem(STORAGE_KEYS.voiceVolume));
    return !Number.isNaN(parsed) && parsed >= 0 && parsed <= 1 ? parsed : 1.0;
  });

  const [autoPlayVoice, setAutoPlayVoiceState] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.autoPlayVoice);
    return saved === null ? true : saved === "true";
  });

  const [voiceLanguagePreference, setVoiceLanguagePreferenceState] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.voiceLanguagePreference);
    return saved === "hinglish" || saved === "hi" || saved === "en" ? saved : "auto";
  });

  const [hinglishNeuralVoice, setHinglishNeuralVoiceState] = useState(
    () => localStorage.getItem(STORAGE_KEYS.hinglishNeuralVoice) || "hi-IN-SwaraNeural"
  );

  const [hindiNeuralVoice, setHindiNeuralVoiceState] = useState(
    () => localStorage.getItem(STORAGE_KEYS.hindiNeuralVoice) || "hi-IN-SwaraNeural"
  );

  const [englishNeuralVoice, setEnglishNeuralVoiceState] = useState(
    () =>
      localStorage.getItem(STORAGE_KEYS.englishNeuralVoice) ||
      "en-IN-NeerjaExpressiveNeural"
  );

  const [englishVoiceURI, setEnglishVoiceURIState] = useState(
    () => localStorage.getItem(STORAGE_KEYS.englishVoiceURI) || ""
  );

  const [hindiVoiceURI, setHindiVoiceURIState] = useState(
    () => localStorage.getItem(STORAGE_KEYS.hindiVoiceURI) || ""
  );

  const [speechInputMode, setSpeechInputModeState] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.speechInputMode);
    return saved === "en-IN" || saved === "hi-IN" ? saved : "auto";
  });

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (e) => setSystemDark(e.matches);
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, []);

  const resolvedTheme =
    themeMode === "system" ? (systemDark ? "dark" : "light") : themeMode;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("interviewiq_admin_theme", resolvedTheme);
  }, [resolvedTheme]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Keep active VoiceAudioEngine synchronized in real time when rate, volume, or mute changes
  useEffect(() => {
    globalVoiceEngine.updateLiveControls({
      rate: voiceRate,
      volume: voiceVolume,
      muted: voiceMuted,
    });
  }, [voiceRate, voiceVolume, voiceMuted]);

  const setLanguage = useCallback((nextLang) => {
    const valid = nextLang === "hi" ? "hi" : "en";
    localStorage.setItem(STORAGE_KEYS.lang, valid);
    setLanguageState(valid);
  }, []);

  const setThemeMode = useCallback((nextMode) => {
    const valid =
      nextMode === "dark" || nextMode === "system" ? nextMode : "light";
    localStorage.setItem(STORAGE_KEYS.theme, valid);
    setThemeModeState(valid);
  }, []);

  const cycleThemeMode = useCallback(() => {
    setThemeModeState((prev) => {
      const next =
        prev === "light" ? "dark" : prev === "dark" ? "system" : "light";
      localStorage.setItem(STORAGE_KEYS.theme, next);
      return next;
    });
  }, []);

  const setVoiceEnabled = useCallback((val) => {
    const boolVal = Boolean(val);
    localStorage.setItem(STORAGE_KEYS.voiceEnabled, String(boolVal));
    setVoiceEnabledState(boolVal);
  }, []);

  const setVoiceMuted = useCallback((val) => {
    const boolVal = Boolean(val);
    localStorage.setItem(STORAGE_KEYS.voiceMuted, String(boolVal));
    setVoiceMutedState(boolVal);
  }, []);

  const setVoiceRate = useCallback((val) => {
    const clamped = Math.max(0.75, Math.min(1.5, Number(val) || 1.0));
    localStorage.setItem(STORAGE_KEYS.voiceRate, String(clamped));
    setVoiceRateState(clamped);
  }, []);

  const setVoiceVolume = useCallback((val) => {
    const num = Number(val);
    const clamped = Number.isNaN(num) ? 1.0 : Math.max(0, Math.min(1, num));
    localStorage.setItem(STORAGE_KEYS.voiceVolume, String(clamped));
    setVoiceVolumeState(clamped);
  }, []);

  const setAutoPlayVoice = useCallback((val) => {
    const boolVal = Boolean(val);
    localStorage.setItem(STORAGE_KEYS.autoPlayVoice, String(boolVal));
    setAutoPlayVoiceState(boolVal);
  }, []);

  const setVoiceLanguagePreference = useCallback((pref) => {
    const valid =
      pref === "hinglish" || pref === "hi" || pref === "en" ? pref : "auto";
    localStorage.setItem(STORAGE_KEYS.voiceLanguagePreference, valid);
    setVoiceLanguagePreferenceState(valid);
  }, []);

  const setHinglishNeuralVoice = useCallback((id) => {
    const clean = id || "hi-IN-SwaraNeural";
    localStorage.setItem(STORAGE_KEYS.hinglishNeuralVoice, clean);
    setHinglishNeuralVoiceState(clean);
  }, []);

  const setHindiNeuralVoice = useCallback((id) => {
    const clean = id || "hi-IN-SwaraNeural";
    localStorage.setItem(STORAGE_KEYS.hindiNeuralVoice, clean);
    setHindiNeuralVoiceState(clean);
  }, []);

  const setEnglishNeuralVoice = useCallback((id) => {
    const clean = id || "en-IN-NeerjaExpressiveNeural";
    localStorage.setItem(STORAGE_KEYS.englishNeuralVoice, clean);
    setEnglishNeuralVoiceState(clean);
  }, []);

  const setEnglishVoiceURI = useCallback((uri) => {
    const clean = uri || "";
    localStorage.setItem(STORAGE_KEYS.englishVoiceURI, clean);
    setEnglishVoiceURIState(clean);
  }, []);

  const setHindiVoiceURI = useCallback((uri) => {
    const clean = uri || "";
    localStorage.setItem(STORAGE_KEYS.hindiVoiceURI, clean);
    setHindiVoiceURIState(clean);
  }, []);

  const setSpeechInputMode = useCallback((mode) => {
    const valid = mode === "en-IN" || mode === "hi-IN" ? mode : "auto";
    localStorage.setItem(STORAGE_KEYS.speechInputMode, valid);
    setSpeechInputModeState(valid);
  }, []);

  const t = useCallback(
    (key, params) => translate(language, key, params),
    [language]
  );

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      themeMode,
      setThemeMode,
      cycleThemeMode,
      resolvedTheme,
      isDark: resolvedTheme === "dark",
      voiceEnabled,
      setVoiceEnabled,
      voiceMuted,
      setVoiceMuted,
      voiceRate,
      setVoiceRate,
      voiceVolume,
      setVoiceVolume,
      autoPlayVoice,
      setAutoPlayVoice,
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
    }),
    [
      language,
      setLanguage,
      themeMode,
      setThemeMode,
      cycleThemeMode,
      resolvedTheme,
      voiceEnabled,
      setVoiceEnabled,
      voiceMuted,
      setVoiceMuted,
      voiceRate,
      setVoiceRate,
      voiceVolume,
      setVoiceVolume,
      autoPlayVoice,
      setAutoPlayVoice,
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
    ]
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used inside PreferencesProvider");
  }
  return ctx;
}
