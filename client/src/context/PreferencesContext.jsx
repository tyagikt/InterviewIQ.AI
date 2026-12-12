import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { translate } from "../i18n/translations";

const STORAGE_KEYS = {
  lang: "interviewiq_lang",
  theme: "interviewiq_theme",
  voiceEnabled: "interviewiq_voice_enabled",
  voiceMuted: "interviewiq_voice_muted",
  voiceRate: "interviewiq_voice_rate",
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
    return !Number.isNaN(parsed) && parsed >= 0.5 && parsed <= 2 ? parsed : 0.95;
  });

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
    const clamped = Math.max(0.5, Math.min(2, Number(val) || 0.95));
    localStorage.setItem(STORAGE_KEYS.voiceRate, String(clamped));
    setVoiceRateState(clamped);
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
