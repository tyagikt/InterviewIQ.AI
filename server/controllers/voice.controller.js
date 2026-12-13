import {
  analyzeAndPrepareSpeechText,
  splitIntoSpeechChunks,
} from "../utils/hinglishProcessor.js";
import { NEURAL_VOICE_CATALOG, synthesizeSpeech } from "../services/tts.service.js";

const MAX_TEXT_CHARS = 2500;

export const getVoiceCatalog = async (req, res) => {
  return res.json({
    catalog: NEURAL_VOICE_CATALOG,
    defaults: {
      hinglish: "hi-IN-SwaraNeural",
      hi: "hi-IN-SwaraNeural",
      en: "en-IN-NeerjaExpressiveNeural",
    },
  });
};

export const analyzeSpeechText = async (req, res) => {
  const { text, language } = req.body || {};
  if (typeof text !== "string" || !text.trim()) {
    return res.status(400).json({ message: "Text is required" });
  }
  const clipped = text.trim().slice(0, MAX_TEXT_CHARS);
  const analysis = analyzeAndPrepareSpeechText(clipped, language || "auto");
  const chunks = splitIntoSpeechChunks(analysis.spokenText, 220);

  return res.json({
    ...analysis,
    chunks,
  });
};

export const synthesizeVoiceAudio = async (req, res) => {
  try {
    const { text, language, voiceName, preferredVoices } = req.body || {};

    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ message: "Text is required for speech synthesis." });
    }

    const clipped = text.trim().slice(0, MAX_TEXT_CHARS);
    const result = await synthesizeSpeech({
      text: clipped,
      language: typeof language === "string" ? language : "auto",
      voiceName: typeof voiceName === "string" ? voiceName : "",
      preferredVoices:
        preferredVoices && typeof preferredVoices === "object"
          ? preferredVoices
          : {},
    });

    res.setHeader("Content-Type", result.mimeType);
    res.setHeader("Content-Length", result.buffer.length);
    res.setHeader("Cache-Control", "private, max-age=3600");
    res.setHeader("X-Voice-Provider", result.provider);
    res.setHeader("X-Voice-Used", result.voiceUsed);
    res.setHeader("X-Detected-Mode", result.detectedMode);
    res.setHeader("X-Voice-Cached", result.cached ? "1" : "0");

    return res.status(200).send(result.buffer);
  } catch (error) {
    console.error("synthesizeVoiceAudio error:", error?.message || error);
    return res.status(error.statusCode || 503).json({
      message: error.message || "Voice synthesis temporarily unavailable.",
      fallbackRecommended: true,
    });
  }
};
