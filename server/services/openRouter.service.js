import axios from "../utils/axios.js";

export const parseAiJson = (rawText) => {
  if (!rawText || typeof rawText !== "string") {
    throw new Error("AI response is empty");
  }

  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    }
    throw new Error("Failed to parse JSON from AI response");
  }
};

export const askAi = async (messages) => {
  try {
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      throw new Error("Messages array is empty.");
    }

    const apiKey = process.env.OPENROUTER_API_KEY?.trim();
    if (!apiKey) {
      const configError = new Error("OPENROUTER_API_KEY is not configured.");
      configError.statusCode = 503;
      throw configError;
    }

    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: process.env.OPENROUTER_MODEL?.trim() || "openai/gpt-4o-mini",
        messages,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": process.env.CLIENT_URL?.trim() || "http://localhost:5173",
          "X-Title": "InterviewIQ.AI",
        },
      }
    );

    const content = response?.data?.choices?.[0]?.message?.content;

    if (!content || !content.trim()) {
      throw new Error("AI returned empty response.");
    }

    return content;
  } catch (error) {
    console.error("OpenRouter Error:", error.response?.data || error.message);
    if (error.statusCode) throw error;
    throw new Error("OpenRouter API Error");
  }
};
