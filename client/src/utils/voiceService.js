import { useEffect, useState } from "react";
import axios from "./axios.js";
import {
  analyzeAndPrepareSpeechText,
  splitIntoSpeechChunks,
} from "./hinglishProcessor.js";

export function detectTextLanguage(text, fallback = "en") {
  const { mode } = analyzeAndPrepareSpeechText(text, fallback);
  return mode;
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

export async function checkMicrophonePermission() {
  if (typeof navigator === "undefined" || !navigator.permissions?.query) {
    return "unknown";
  }
  try {
    const status = await navigator.permissions.query({ name: "microphone" });
    return status.state; // "granted" | "denied" | "prompt"
  } catch {
    return "unknown";
  }
}

export function getCategorizedVoices() {
  if (!isSpeechSynthesisSupported()) {
    return { all: [], english: [], hindi: [], hinglish: [] };
  }

  const all = window.speechSynthesis.getVoices() || [];
  const hindi = all.filter((v) => v.lang?.toLowerCase().startsWith("hi"));
  const english = all.filter((v) => v.lang?.toLowerCase().startsWith("en"));
  const hinglish = [...hindi, ...english.filter((v) => v.lang?.toLowerCase() === "en-in")];

  return { all, english, hindi, hinglish };
}

export function inferVoiceGender(voiceOrId) {
  const name =
    typeof voiceOrId === "string"
      ? voiceOrId.toLowerCase()
      : voiceOrId?.name?.toLowerCase() || "";

  if (
    name.includes("madhur") ||
    name.includes("prabhat") ||
    name.includes("david") ||
    name.includes("mark") ||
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

  if (lang === "hi" || lang === "hinglish") {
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
      v.lang?.toLowerCase() === "en-in" ||
      v.name.toLowerCase().includes("neerja") ||
      v.name.toLowerCase().includes("zira") ||
      v.name.toLowerCase().includes("samantha") ||
      v.name.toLowerCase().includes("female")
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

export function resolveSpeechInputLang(speechInputMode, uiOrInterviewLang) {
  if (speechInputMode === "hi-IN") return "hi-IN";
  if (speechInputMode === "en-IN") return "en-IN";
  // Auto / Hinglish: hi-IN natively captures conversational Hindi + English tech words,
  // whereas en-IN captures fluent Indian English.
  return uiOrInterviewLang === "hi" || uiOrInterviewLang === "hinglish"
    ? "hi-IN"
    : "en-IN";
}

/**
 * Smart Speech Recognizer supporting continuous live interim transcription,
 * clean deduplicated final segments, permission/hardware errors, and explicit stop guards.
 */
export function createSpeechRecognizer({
  lang = "en-IN",
  continuous = true,
  interimResults = true,
  autoRestart = false,
  onResult,
  onInterim,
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
  recognition.maxAlternatives = 1;

  let shouldStayActive = false;
  let fatalError = false;
  let processedFinalIndices = new Set();

  const rawStart = recognition.start.bind(recognition);
  const rawStop = recognition.stop.bind(recognition);
  const rawAbort = recognition.abort.bind(recognition);

  recognition.start = () => {
    shouldStayActive = true;
    fatalError = false;
    processedFinalIndices = new Set();
    rawStart();
  };

  recognition.stop = () => {
    shouldStayActive = false;
    onInterim?.("");
    rawStop();
  };

  recognition.abort = () => {
    shouldStayActive = false;
    onInterim?.("");
    rawAbort();
  };

  recognition.onstart = () => {
    onStart?.();
  };

  recognition.onresult = (event) => {
    let interimText = "";

    for (let i = event.resultIndex || 0; i < event.results.length; i++) {
      const result = event.results[i];
      const transcript = result?.[0]?.transcript?.trim();
      if (!transcript) continue;

      if (result.isFinal) {
        if (!processedFinalIndices.has(i)) {
          processedFinalIndices.add(i);
          onResult?.(transcript);
        }
      } else {
        interimText = interimText ? `${interimText} ${transcript}` : transcript;
      }
    }

    onInterim?.(interimText);
  };

  recognition.onerror = (event) => {
    if (event.error === "aborted") {
      onInterim?.("");
      return;
    }

    if (
      event.error === "not-allowed" ||
      event.error === "service-not-allowed" ||
      event.error === "audio-capture"
    ) {
      fatalError = true;
      shouldStayActive = false;
    }

    onError?.(mapRecognitionErrorKey(event.error), event.error);
  };

  recognition.onend = () => {
    onInterim?.("");
    if (autoRestart && continuous && shouldStayActive && !fatalError) {
      setTimeout(() => {
        if (!shouldStayActive || fatalError) return;
        try {
          processedFinalIndices = new Set();
          rawStart();
        } catch {
          shouldStayActive = false;
          onEnd?.();
        }
      }, 250);
      return;
    }
    onEnd?.();
  };

  return recognition;
}

// ============================================================================
// HIGH-QUALITY NATURAL HINGLISH VOICE ENGINE (Neural Server + Web Speech Fallback)
// ============================================================================

export const DEFAULT_NEURAL_VOICES = {
  hinglish: [
    { id: "hi-IN-SwaraNeural", label: "Swara — Natural Hinglish (Female)", gender: "female" },
    { id: "hi-IN-MadhurNeural", label: "Madhur — Natural Hinglish (Male)", gender: "male" },
  ],
  hi: [
    { id: "hi-IN-SwaraNeural", label: "Swara — Hindi Neural (Female)", gender: "female" },
    { id: "hi-IN-MadhurNeural", label: "Madhur — Hindi Neural (Male)", gender: "male" },
  ],
  en: [
    {
      id: "en-IN-NeerjaExpressiveNeural",
      label: "Neerja — Indian English Expressive (Female)",
      gender: "female",
    },
    { id: "en-IN-NeerjaNeural", label: "Neerja — Indian English Classic (Female)", gender: "female" },
    { id: "en-IN-PrabhatNeural", label: "Prabhat — Indian English (Male)", gender: "male" },
  ],
};

class VoiceAudioEngine {
  constructor() {
    this.sessionId = 0;
    this.abortController = null;
    this.activeObjectUrls = new Set();
    this.clientAudioBlobCache = new Map();
    this.maxBlobCacheSize = 32;
    this.listeners = new Set();
    this.audio =
      typeof Audio !== "undefined" ? new Audio() : null;
    if (this.audio) {
      this.audio.preload = "auto";
      this.audio.playsInline = true;
    }

    this.liveRate = 1.0;
    this.liveVolume = 1.0;
    this.liveMuted = false;

    this.browserKeepAliveTimer = null;
    this.activeChunkCancel = null;
    this.lastPlayRequest = null;

    this.state = {
      status: "idle", // idle | loading | retrying | playing | paused | error
      progress: 0,
      currentChunk: 0,
      totalChunks: 0,
      currentTime: 0,
      duration: 0,
      text: "",
      provider: "",
      voiceUsed: "",
      detectedMode: "en",
      error: "",
      canReplay: false,
    };
  }

  getState() {
    return { ...this.state };
  }

  subscribe(listener) {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  _emit(partial) {
    this.state = { ...this.state, ...partial };
    const snapshot = this.getState();
    this.listeners.forEach((fn) => {
      try {
        fn(snapshot);
      } catch {
        // ignore subscriber errors
      }
    });
  }

  _rememberBlob(key, blob) {
    if (!blob || !blob.size) return;
    if (this.clientAudioBlobCache.has(key)) {
      this.clientAudioBlobCache.delete(key);
    } else if (this.clientAudioBlobCache.size >= this.maxBlobCacheSize) {
      const oldest = this.clientAudioBlobCache.keys().next().value;
      this.clientAudioBlobCache.delete(oldest);
    }
    this.clientAudioBlobCache.set(key, blob);
  }

  _revokeSessionUrls() {
    this.activeObjectUrls.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    });
    this.activeObjectUrls.clear();
  }

  _clearKeepAlive() {
    if (this.browserKeepAliveTimer) {
      clearInterval(this.browserKeepAliveTimer);
      this.browserKeepAliveTimer = null;
    }
  }

  _teardownMediaOnly() {
    if (this.abortController) {
      try {
        this.abortController.abort();
      } catch {
        // ignore
      }
      this.abortController = null;
    }

    this._clearKeepAlive();

    if (this.activeChunkCancel) {
      const cancelFn = this.activeChunkCancel;
      this.activeChunkCancel = null;
      try {
        cancelFn();
      } catch {
        // ignore
      }
    }

    if (this.audio) {
      this.audio.onended = null;
      this.audio.onerror = null;
      this.audio.ontimeupdate = null;
      this.audio.onloadedmetadata = null;
      this.audio.onpause = null;
      this.audio.onplay = null;
      try {
        this.audio.pause();
        this.audio.removeAttribute("src");
        this.audio.load();
      } catch {
        // ignore
      }
    }

    this._revokeSessionUrls();

    if (isSpeechSynthesisSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  updateLiveControls({ rate, volume, muted } = {}) {
    if (typeof rate === "number" && !Number.isNaN(rate)) {
      this.liveRate = Math.max(0.75, Math.min(1.5, rate));
    }
    if (typeof volume === "number" && !Number.isNaN(volume)) {
      this.liveVolume = Math.max(0, Math.min(1, volume));
    }
    if (typeof muted === "boolean") {
      this.liveMuted = muted;
    }

    if (this.audio) {
      this.audio.playbackRate = this.liveRate;
      this.audio.volume = this.liveMuted ? 0 : this.liveVolume;
      this.audio.muted = this.liveMuted;
    }
  }

  pause() {
    if (this.state.status !== "playing") return false;
    if (this.state.provider === "browser-speech") {
      if (isSpeechSynthesisSupported()) {
        window.speechSynthesis.pause();
      }
      this._emit({ status: "paused" });
      this.lastPlayRequest?.callbacks?.onPause?.();
      return true;
    }

    if (this.audio) {
      this.audio.pause();
      this._emit({ status: "paused" });
      this.lastPlayRequest?.callbacks?.onPause?.();
      return true;
    }
    return false;
  }

  resume() {
    if (this.state.status !== "paused") return false;
    if (this.state.provider === "browser-speech") {
      if (isSpeechSynthesisSupported()) {
        window.speechSynthesis.resume();
      }
      this._emit({ status: "playing" });
      this.lastPlayRequest?.callbacks?.onResume?.();
      return true;
    }

    if (this.audio && this.audio.src) {
      this.audio.playbackRate = this.liveRate;
      this.audio.volume = this.liveMuted ? 0 : this.liveVolume;
      this.audio.muted = this.liveMuted;
      this.audio
        .play()
        .then(() => {
          this._emit({ status: "playing" });
          this.lastPlayRequest?.callbacks?.onResume?.();
        })
        .catch(() => {});
      return true;
    }
    return false;
  }

  stop() {
    this.sessionId += 1;
    const prevCallbacks = this.lastPlayRequest?.callbacks;
    this._teardownMediaOnly();
    this._emit({
      status: "idle",
      progress: 0,
      currentChunk: 0,
      currentTime: 0,
      duration: 0,
      error: "",
    });
    prevCallbacks?.onEnd?.({ stopped: true });
  }

  replay() {
    if (!this.lastPlayRequest) return Promise.resolve({ skipped: true });
    const { text, lang, preferences, callbacks } = this.lastPlayRequest;
    return this.play({
      text,
      lang,
      preferences: { ...preferences, ignoreDisabled: true },
      callbacks,
    });
  }

  retry() {
    return this.replay();
  }

  async _fetchChunkAudio(chunkText, { lang, voiceName, preferredVoices, signal, sessionId }) {
    const cacheKey = `${lang}|${voiceName || ""}|${preferredVoices?.hinglish || ""}|${preferredVoices?.hi || ""}|${preferredVoices?.en || ""}|${chunkText}`;
    const cachedBlob = this.clientAudioBlobCache.get(cacheKey);
    if (cachedBlob) {
      return {
        blob: cachedBlob,
        provider: "edge-neural-cache",
        voiceUsed: voiceName || preferredVoices?.hinglish || "hi-IN-SwaraNeural",
        detectedMode: lang,
      };
    }

    const requestBody = {
      text: chunkText,
      language: lang,
      voiceName,
      preferredVoices,
    };

    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      if (signal.aborted || sessionId !== this.sessionId) {
        throw Object.assign(new Error("Aborted"), { name: "AbortError" });
      }
      if (attempt === 1) {
        this._emit({ status: "retrying" });
        await new Promise((r) => setTimeout(r, 450));
        if (signal.aborted || sessionId !== this.sessionId) {
          throw Object.assign(new Error("Aborted"), { name: "AbortError" });
        }
      }

      try {
        const res = await axios.post("/api/voice/synthesize", requestBody, {
          responseType: "blob",
          timeout: 16000,
          signal,
        });

        const blob = res.data;
        if (!(blob instanceof Blob) || blob.size === 0) {
          throw new Error("Empty audio received from voice server");
        }

        const provider = res.headers?.["x-voice-provider"] || "edge-neural";
        const voiceUsed = res.headers?.["x-voice-used"] || "hi-IN-SwaraNeural";
        const detectedMode = res.headers?.["x-detected-mode"] || lang;

        this._rememberBlob(cacheKey, blob);
        return { blob, provider, voiceUsed, detectedMode };
      } catch (err) {
        if (err?.name === "CanceledError" || err?.name === "AbortError" || signal.aborted) {
          throw Object.assign(new Error("Aborted"), { name: "AbortError" });
        }
        lastErr = err;
      }
    }

    throw lastErr || new Error("Unable to fetch voice audio");
  }

  _playBlobChunk(blob, chunkIndex, totalChunks, sessionId, callbacks) {
    return new Promise((resolve, reject) => {
      if (sessionId !== this.sessionId || !this.audio) {
        resolve({ stopped: true });
        return;
      }

      const objectUrl = URL.createObjectURL(blob);
      this.activeObjectUrls.add(objectUrl);

      const audio = this.audio;
      let finished = false;

      const cleanupListeners = () => {
        if (this.activeChunkCancel) {
          this.activeChunkCancel = null;
        }
        audio.onended = null;
        audio.onerror = null;
        audio.ontimeupdate = null;
        audio.onloadedmetadata = null;
      };

      const done = (result) => {
        if (finished) return;
        finished = true;
        cleanupListeners();
        URL.revokeObjectURL(objectUrl);
        this.activeObjectUrls.delete(objectUrl);
        resolve(result);
      };

      const fail = (err) => {
        if (finished) return;
        finished = true;
        cleanupListeners();
        URL.revokeObjectURL(objectUrl);
        this.activeObjectUrls.delete(objectUrl);
        reject(err);
      };

      this.activeChunkCancel = () => done({ stopped: true });

      audio.playbackRate = this.liveRate;
      audio.volume = this.liveMuted ? 0 : this.liveVolume;
      audio.muted = this.liveMuted;

      audio.onloadedmetadata = () => {
        if (sessionId !== this.sessionId) return;
        const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
        this._emit({ duration: dur });
      };

      audio.ontimeupdate = () => {
        if (sessionId !== this.sessionId) return;
        const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
        const cur = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
        const chunkFraction = dur > 0 ? Math.min(1, cur / dur) : 0;
        const overall = Math.min(
          100,
          Math.round(((chunkIndex + chunkFraction) / Math.max(1, totalChunks)) * 100)
        );
        this._emit({
          currentTime: cur,
          duration: dur,
          progress: overall,
        });
      };

      audio.onended = () => {
        done({ completed: true });
      };

      audio.onerror = () => {
        fail(new Error("Audio element playback error"));
      };

      audio.src = objectUrl;
      audio
        .play()
        .then(() => {
          if (sessionId !== this.sessionId) {
            audio.pause();
            done({ stopped: true });
            return;
          }
          if (chunkIndex === 0) {
            callbacks?.onStart?.();
          }
          this._emit({ status: "playing" });
        })
        .catch((playErr) => {
          // If browser blocked autoplay (NotAllowedError), stop cleanly instead of silently swallowing
          fail(playErr);
        });
    });
  }

  _playChunksWithBrowserFallback(chunks, startIndex, detectedMode, preferences, sessionId, callbacks) {
    return new Promise((resolve) => {
      if (!isSpeechSynthesisSupported()) {
        this._emit({
          status: "error",
          error: "Browser voice playback is not supported and server TTS is unreachable.",
        });
        callbacks?.onEnd?.({ error: true });
        resolve({ error: true });
        return;
      }

      window.speechSynthesis.cancel();
      this._emit({
        provider: "browser-speech",
        voiceUsed: "browser-fallback",
        detectedMode,
      });

      const voice = pickVoiceForLanguage(detectedMode, preferences);
      let idx = startIndex;

      // Chrome pauses SpeechSynthesis after ~15s without keepalive nudge
      this._clearKeepAlive();
      this.browserKeepAliveTimer = setInterval(() => {
        if (sessionId !== this.sessionId) {
          this._clearKeepAlive();
          return;
        }
        if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
          window.speechSynthesis.pause();
          window.speechSynthesis.resume();
        }
      }, 10000);

      const speakNext = () => {
        if (sessionId !== this.sessionId) {
          this._clearKeepAlive();
          resolve({ stopped: true });
          return;
        }

        if (idx >= chunks.length) {
          this._clearKeepAlive();
          this._emit({ status: "idle", progress: 100 });
          callbacks?.onEnd?.({ completed: true });
          resolve({ completed: true });
          return;
        }

        const currentIdx = idx;
        this._emit({
          status: "playing",
          currentChunk: currentIdx + 1,
          totalChunks: chunks.length,
          progress: Math.round((currentIdx / chunks.length) * 100),
        });

        const utterance = new SpeechSynthesisUtterance(chunks[currentIdx]);
        if (voice) utterance.voice = voice;
        utterance.lang =
          detectedMode === "hi" || detectedMode === "hinglish"
            ? "hi-IN"
            : voice?.lang || "en-IN";
        utterance.rate = this.liveRate;
        utterance.volume = this.liveMuted ? 0 : this.liveVolume;
        utterance.pitch = 1.0;

        utterance.onstart = () => {
          if (currentIdx === startIndex) callbacks?.onStart?.();
        };
        utterance.onpause = () => {
          if (sessionId === this.sessionId) {
            this._emit({ status: "paused" });
            callbacks?.onPause?.();
          }
        };
        utterance.onresume = () => {
          if (sessionId === this.sessionId) {
            this._emit({ status: "playing" });
            callbacks?.onResume?.();
          }
        };
        utterance.onend = () => {
          idx += 1;
          speakNext();
        };
        utterance.onerror = () => {
          idx += 1;
          speakNext();
        };

        window.speechSynthesis.speak(utterance);
      };

      speakNext();
    });
  }

  async play({ text, lang = "auto", preferences = {}, callbacks = {} } = {}) {
    const cleanInput = typeof text === "string" ? text.trim() : "";
    if (!cleanInput) {
      callbacks?.onEnd?.({ skipped: true });
      return { skipped: true };
    }

    const rate = Number(preferences.voiceRate) || 1.0;
    const volume =
      typeof preferences.voiceVolume === "number" ? preferences.voiceVolume : 1.0;
    const muted = Boolean(preferences.voiceMuted);
    this.updateLiveControls({ rate, volume, muted });

    if (
      !preferences.ignoreDisabled &&
      (preferences.voiceEnabled === false || preferences.voiceMuted === true)
    ) {
      callbacks?.onEnd?.({ skipped: true });
      return { skipped: true };
    }

    // Store request for replay/retry BEFORE starting
    this.lastPlayRequest = { text: cleanInput, lang, preferences, callbacks };

    // Cancel any existing playback strictly before starting new session
    this.sessionId += 1;
    const mySessionId = this.sessionId;
    this._teardownMediaOnly();

    const controller = new AbortController();
    this.abortController = controller;

    const effectiveLangPref =
      preferences.voiceLanguagePreference && preferences.voiceLanguagePreference !== "auto"
        ? preferences.voiceLanguagePreference
        : lang;

    const analysis = analyzeAndPrepareSpeechText(cleanInput, effectiveLangPref);
    const chunks = splitIntoSpeechChunks(analysis.spokenText, 220);

    if (!chunks.length) {
      callbacks?.onEnd?.({ skipped: true });
      return { skipped: true };
    }

    this._emit({
      status: "loading",
      progress: 0,
      currentChunk: 1,
      totalChunks: chunks.length,
      currentTime: 0,
      duration: 0,
      text: cleanInput,
      detectedMode: analysis.mode,
      provider: "",
      voiceUsed: "",
      error: "",
      canReplay: true,
    });

    const preferredVoices = {
      hinglish: preferences.hinglishNeuralVoice || "hi-IN-SwaraNeural",
      hi: preferences.hindiNeuralVoice || "hi-IN-SwaraNeural",
      en: preferences.englishNeuralVoice || "en-IN-NeerjaExpressiveNeural",
    };

    const explicitVoiceName =
      analysis.mode === "hinglish"
        ? preferredVoices.hinglish
        : analysis.mode === "hi"
        ? preferredVoices.hi
        : preferredVoices.en;

    try {
      // Kick off chunk 0 and pipeline chunk i+1 while chunk i plays so long paragraphs have 0ms gaps!
      let nextFetchPromise = this._fetchChunkAudio(chunks[0], {
        lang: analysis.mode,
        voiceName: explicitVoiceName,
        preferredVoices,
        signal: controller.signal,
        sessionId: mySessionId,
      });

      for (let i = 0; i < chunks.length; i++) {
        if (mySessionId !== this.sessionId || controller.signal.aborted) {
          return { stopped: true };
        }

        const audioPacket = await nextFetchPromise;

        if (mySessionId !== this.sessionId || controller.signal.aborted) {
          return { stopped: true };
        }

        // Prefetch next chunk immediately while current chunk plays
        if (i + 1 < chunks.length) {
          nextFetchPromise = this._fetchChunkAudio(chunks[i + 1], {
            lang: analysis.mode,
            voiceName: explicitVoiceName,
            preferredVoices,
            signal: controller.signal,
            sessionId: mySessionId,
          }).catch((prefetchErr) => ({ __prefetchError: prefetchErr }));
        } else {
          nextFetchPromise = null;
        }

        this._emit({
          currentChunk: i + 1,
          totalChunks: chunks.length,
          provider: audioPacket.provider,
          voiceUsed: audioPacket.voiceUsed,
          detectedMode: audioPacket.detectedMode,
          error: "",
        });

        try {
          const playRes = await this._playBlobChunk(
            audioPacket.blob,
            i,
            chunks.length,
            mySessionId,
            callbacks
          );

          if (playRes?.stopped || mySessionId !== this.sessionId) {
            return { stopped: true };
          }
        } catch (playErr) {
          // Handle browser autoplay restriction gracefully
          if (playErr?.name === "NotAllowedError") {
            this._emit({
              status: "error",
              error: "Tap Play to start audio (browser autoplay blocked).",
            });
            callbacks?.onEnd?.({ blocked: true });
            return { blocked: true };
          }
          // Otherwise attempt browser Web Speech fallback for remaining chunks
          return await this._playChunksWithBrowserFallback(
            chunks,
            i,
            analysis.mode,
            preferences,
            mySessionId,
            callbacks
          );
        }

        // Check if prefetched next chunk encountered an error
        if (nextFetchPromise) {
          const peek = await Promise.resolve(nextFetchPromise);
          if (peek && peek.__prefetchError) {
            if (peek.__prefetchError?.name === "AbortError") {
              return { stopped: true };
            }
            // Fall back smoothly to browser speech for the remaining chunks
            return await this._playChunksWithBrowserFallback(
              chunks,
              i + 1,
              analysis.mode,
              preferences,
              mySessionId,
              callbacks
            );
          }
          nextFetchPromise = Promise.resolve(peek);
        }
      }

      if (mySessionId === this.sessionId) {
        this._emit({ status: "idle", progress: 100 });
        callbacks?.onEnd?.({ completed: true });
      }
      return { completed: true };
    } catch (err) {
      if (err?.name === "AbortError" || mySessionId !== this.sessionId) {
        return { stopped: true };
      }

      // Network / Server TTS unavailable -> seamless fallback to Browser Web Speech
      return await this._playChunksWithBrowserFallback(
        chunks,
        0,
        analysis.mode,
        preferences,
        mySessionId,
        callbacks
      );
    }
  }
}

export const globalVoiceEngine = new VoiceAudioEngine();

export function useVoicePlayerState() {
  const [engineState, setEngineState] = useState(() => globalVoiceEngine.getState());
  useEffect(() => {
    return globalVoiceEngine.subscribe(setEngineState);
  }, []);
  return engineState;
}

export function speakTextUtterance({
  text,
  lang = "auto",
  preferences = {},
  onStart,
  onEnd,
  onPause,
  onResume,
}) {
  return globalVoiceEngine.play({
    text,
    lang,
    preferences,
    callbacks: { onStart, onEnd, onPause, onResume },
  });
}
