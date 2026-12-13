import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import * as googleTTS from "google-tts-api";
import {
  analyzeAndPrepareSpeechText,
  escapeXml,
} from "../utils/hinglishProcessor.js";

export const NEURAL_VOICE_CATALOG = {
  hinglish: [
    {
      id: "hi-IN-SwaraNeural",
      label: "Swara — Natural Hinglish (Female)",
      gender: "female",
      locale: "hi-IN",
      recommended: true,
    },
    {
      id: "hi-IN-MadhurNeural",
      label: "Madhur — Natural Hinglish (Male)",
      gender: "male",
      locale: "hi-IN",
      recommended: false,
    },
  ],
  hi: [
    {
      id: "hi-IN-SwaraNeural",
      label: "Swara — Hindi Neural (Female)",
      gender: "female",
      locale: "hi-IN",
      recommended: true,
    },
    {
      id: "hi-IN-MadhurNeural",
      label: "Madhur — Hindi Neural (Male)",
      gender: "male",
      locale: "hi-IN",
      recommended: false,
    },
  ],
  en: [
    {
      id: "en-IN-NeerjaExpressiveNeural",
      label: "Neerja — Indian English Expressive (Female)",
      gender: "female",
      locale: "en-IN",
      recommended: true,
    },
    {
      id: "en-IN-NeerjaNeural",
      label: "Neerja — Indian English Classic (Female)",
      gender: "female",
      locale: "en-IN",
      recommended: false,
    },
    {
      id: "en-IN-PrabhatNeural",
      label: "Prabhat — Indian English (Male)",
      gender: "male",
      locale: "en-IN",
      recommended: false,
    },
  ],
};

const VALID_VOICE_IDS = new Set([
  "hi-IN-SwaraNeural",
  "hi-IN-MadhurNeural",
  "en-IN-NeerjaExpressiveNeural",
  "en-IN-NeerjaNeural",
  "en-IN-PrabhatNeural",
]);

const MAX_CACHE_ENTRIES = 80;
const audioCache = new Map();

function getCachedAudio(key) {
  if (!audioCache.has(key)) return null;
  const val = audioCache.get(key);
  audioCache.delete(key);
  audioCache.set(key, val);
  return val;
}

function setCachedAudio(key, val) {
  if (!val?.buffer?.length) return;
  if (audioCache.has(key)) {
    audioCache.delete(key);
  } else if (audioCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = audioCache.keys().next().value;
    audioCache.delete(oldestKey);
  }
  audioCache.set(key, val);
}

export function resolveNeuralVoice(detectedMode, requestedVoice = "", modeVoices = {}) {
  if (requestedVoice && VALID_VOICE_IDS.has(requestedVoice)) {
    // If Hinglish/Hindi text was given an en-IN voice explicitly by mistake, route to Hindi/Hinglish voice
    // so Devanagari is never dropped.
    if (
      (detectedMode === "hinglish" || detectedMode === "hi") &&
      requestedVoice.startsWith("en-IN-")
    ) {
      return modeVoices.hinglish && VALID_VOICE_IDS.has(modeVoices.hinglish)
        ? modeVoices.hinglish
        : "hi-IN-SwaraNeural";
    }
    return requestedVoice;
  }

  if (detectedMode === "hinglish") {
    const chosen = modeVoices.hinglish || modeVoices.hi;
    return chosen && VALID_VOICE_IDS.has(chosen) ? chosen : "hi-IN-SwaraNeural";
  }

  if (detectedMode === "hi") {
    const chosen = modeVoices.hi || modeVoices.hinglish;
    return chosen && VALID_VOICE_IDS.has(chosen) ? chosen : "hi-IN-SwaraNeural";
  }

  const chosenEn = modeVoices.en;
  return chosenEn && VALID_VOICE_IDS.has(chosenEn)
    ? chosenEn
    : "en-IN-NeerjaExpressiveNeural";
}

async function synthesizeWithEdge(spokenText, voiceName) {
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: 9000,
    synthesisTimeoutMs: 15000,
  });

  try {
    await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const safeXmlText = escapeXml(spokenText);
    const { audioStream } = tts.toStream(safeXmlText, {
      rate: "-2%", // slightly calmer conversational Indian pacing; client handles 0.75x..1.5x live
      pitch: "default",
      volume: "default",
    });

    const chunks = [];
    for await (const chunk of audioStream) {
      chunks.push(chunk);
    }

    const buffer = Buffer.concat(chunks);
    if (!buffer.length) {
      throw new Error("Edge TTS returned empty audio buffer");
    }
    return buffer;
  } finally {
    try {
      tts.close();
    } catch {
      // ignore close errors
    }
  }
}

async function synthesizeWithGoogleFallback(spokenText, detectedMode) {
  const lang = detectedMode === "en" ? "en-IN" : "hi";
  const parts = await googleTTS.getAllAudioBase64(spokenText, {
    lang,
    slow: false,
    host: "https://translate.google.com",
    timeout: 10000,
    splitPunct: ",.?!;।",
  });

  const buffers = (parts || [])
    .map((p) => (p?.base64 ? Buffer.from(p.base64, "base64") : null))
    .filter((b) => b && b.length > 0);

  if (!buffers.length) {
    throw new Error("Google TTS fallback returned empty audio");
  }

  return Buffer.concat(buffers);
}

/**
 * Synthesizes natural Indian Hinglish / Hindi / Indian English speech MP3 buffer.
 */
export async function synthesizeSpeech({
  text,
  language = "auto",
  voiceName = "",
  preferredVoices = {},
}) {
  const analysis = analyzeAndPrepareSpeechText(text, language);
  const { spokenText, mode } = analysis;

  if (!spokenText) {
    const err = new Error("Speech text cannot be empty.");
    err.statusCode = 400;
    throw err;
  }

  const targetVoice = resolveNeuralVoice(mode, voiceName, preferredVoices);
  const cacheKey = `${targetVoice}|${spokenText}`;
  const cached = getCachedAudio(cacheKey);
  if (cached) {
    return {
      ...cached,
      cached: true,
      detectedMode: mode,
      spokenText,
    };
  }

  let buffer = null;
  let provider = "edge-neural";
  let voiceUsed = targetVoice;

  try {
    buffer = await synthesizeWithEdge(spokenText, targetVoice);
  } catch (firstErr) {
    // Fallback within Edge (e.g. if NeerjaExpressive fails, try NeerjaNeural; or retry once)
    const fallbackEdgeVoice =
      targetVoice === "en-IN-NeerjaExpressiveNeural"
        ? "en-IN-NeerjaNeural"
        : targetVoice;
    try {
      buffer = await synthesizeWithEdge(spokenText, fallbackEdgeVoice);
      voiceUsed = fallbackEdgeVoice;
    } catch (retryErr) {
      console.warn(
        "[TTS] Edge Neural failed, falling back to Google TTS:",
        retryErr?.message || firstErr?.message
      );
      buffer = await synthesizeWithGoogleFallback(spokenText, mode);
      provider = "google-tts-fallback";
      voiceUsed = mode === "en" ? "google-en-IN" : "google-hi-IN";
    }
  }

  const result = {
    buffer,
    mimeType: "audio/mpeg",
    provider,
    voiceUsed,
    detectedMode: mode,
    spokenText,
  };

  setCachedAudio(cacheKey, {
    buffer,
    mimeType: "audio/mpeg",
    provider,
    voiceUsed,
  });

  return { ...result, cached: false };
}
