import express from "express";
import rateLimit from "express-rate-limit";
import {
  analyzeSpeechText,
  getVoiceCatalog,
  synthesizeVoiceAudio,
} from "../controllers/voice.controller.js";

const voiceRouter = express.Router();

const voiceSynthesizeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many voice synthesis requests, please wait a moment." },
});

voiceRouter.get("/voices", getVoiceCatalog);
voiceRouter.post("/analyze", analyzeSpeechText);
voiceRouter.post("/synthesize", voiceSynthesizeLimiter, synthesizeVoiceAudio);

export default voiceRouter;
