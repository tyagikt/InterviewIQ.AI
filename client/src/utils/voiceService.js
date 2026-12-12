export function detectTextLanguage(text, fallback = "en") {
  if (typeof text === "string" && /[\u0900-\u097F]/.test(text)) {
    return "hi";
  }
  return fallback === "hi" ? "hi" : "en";
}

export function isSpeechSynthesisSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function isSpeechRecognitionSupported() {
  return (
    typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  );
}

export function getCategorizedVoices() {
  if (!isSpeechSynthesisSupported()) {
    return { all: [], english: [], hindi: [] };
  }

  const all = window.speechSynthesis.getVoices() || [];
  const hindi = all.filter((v) => v.lang?.toLowerCase().startsWith("hi"));
  const english = all.filter((v) => v.lang?.toLowerCase().startsWith("en"));

  return { all, english, hindi };
}

export function inferVoiceGender(voice) {
  const name = voice?.name?.toLowerCase() || "";
  if (
    name.includes("david") ||
    name.includes("mark") ||
    name.includes("madhur") ||
    name.includes("hemant") ||
    name.includes("ravi") ||
    name.includes("male")
  ) {
    return "male";
  }
  return "female";
}

export function pickVoiceForLanguage(lang, preferences = {}) {
  const { all, english, hindi } = getCategorizedVoices();
  if (!all.length) return null;

  if (lang === "hi") {
    if (preferences.hindiVoiceURI) {
      const preferred = all.find((v) => v.voiceURI === preferences.hindiVoiceURI);
      if (preferred) return preferred;
    }
    const femaleHindi = hindi.find((v) => inferVoiceGender(v) === "female");
    if (femaleHindi) return femaleHindi;
    if (hindi.length) return hindi[0];
  }

  if (preferences.englishVoiceURI) {
    const preferred = all.find((v) => v.voiceURI === preferences.englishVoiceURI);
    if (preferred) return preferred;
  }

  const preferredEnglish = english.find(
    (v) =>
      v.name.toLowerCase().includes("zira") ||
      v.name.toLowerCase().includes("samantha") ||
      v.name.toLowerCase().includes("female") ||
      v.lang?.toLowerCase() === "en-in"
  );
  if (preferredEnglish) return preferredEnglish;
  if (english.length) return english[0];

  return all[0];
}

export function mapRecognitionErrorKey(errorCode) {
  switch (errorCode) {
    case "not-allowed":
    case "service-not-allowed":
      return "voice.micPermissionDenied";
    case "no-speech":
      return "voice.noSpeechDetected";
    case "audio-capture":
      return "voice.noMicFound";
    case "network":
      return "voice.micNetworkError";
    default:
      return "voice.micGenericError";
  }
}

export function resolveSpeechInputLang(speechInputMode, uiLang) {
  if (speechInputMode === "hi-IN") return "hi-IN";
  if (speechInputMode === "en-IN") return "en-IN";
  return uiLang === "hi" ? "hi-IN" : "en-IN";
}

export function createSpeechRecognizer({
  lang = "en-IN",
  continuous = true,
  interimResults = false,
  onResult,
  onError,
  onStart,
  onEnd,
}) {
  if (!isSpeechRecognitionSupported()) {
    return null;
  }

  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognition = new SpeechRecognition();
  recognition.lang = lang;
  recognition.continuous = continuous;
  recognition.interimResults = interimResults;

  recognition.onstart = () => {
    onStart?.();
  };

  recognition.onresult = (event) => {
    const latest = event.results[event.results.length - 1];
    const transcript = latest?.[0]?.transcript?.trim();
    if (transcript) {
      onResult?.(transcript);
    }
  };

  recognition.onerror = (event) => {
    if (event.error === "aborted") return;
    onError?.(mapRecognitionErrorKey(event.error), event.error);
  };

  recognition.onend = () => {
    onEnd?.();
  };

  return recognition;
}

export function speakTextUtterance({
  text,
  lang = "en",
  preferences = {},
  onStart,
  onEnd,
  onPause,
  onResume,
}) {
  return new Promise((resolve) => {
    if (
      !text ||
      preferences.voiceEnabled === false ||
      preferences.voiceMuted === true
    ) {
      onEnd?.();
      resolve({ skipped: true });
      return;
    }

    if (!isSpeechSynthesisSupported()) {
      onEnd?.();
      resolve({ unsupported: true });
      return;
    }

    const effectiveLang = detectTextLanguage(text, lang);
    const voice = pickVoiceForLanguage(effectiveLang, preferences);

    window.speechSynthesis.cancel();

    const humanText = text
      .replace(/,/g, ", ")
      .replace(/\./g, ". ");

    const utterance = new SpeechSynthesisUtterance(humanText);
    if (voice) {
      utterance.voice = voice;
    }
    utterance.lang = effectiveLang === "hi" ? "hi-IN" : voice?.lang || "en-US";
    utterance.rate = Number(preferences.voiceRate) || 0.95;
    utterance.pitch = 1.02;
    utterance.volume = 1;

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      onEnd?.();
      resolve({ completed: true });
    };

    utterance.onstart = () => onStart?.();
    utterance.onpause = () => onPause?.();
    utterance.onresume = () => onResume?.();
    utterance.onend = finish;
    utterance.onerror = finish;

    window.speechSynthesis.speak(utterance);
  });
}
