import mongoose from "mongoose";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import { askAi, parseAiJson } from "../services/openRouter.service.js";
import { uploadResumeToFirebaseStorage } from "../config/firebaseAdmin.js";
import User from "../models/user.model.js";
import Interview from "../models/interview.model.js";

const clampScore = (val) => {
  const num = Number(val);
  if (Number.isNaN(num)) return 0;
  return Math.max(0, Math.min(10, Math.round(num)));
};

export const analyzeResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Resume PDF is required" });
    }

    const uint8Array = new Uint8Array(req.file.buffer);
    const pdf = await pdfjsLib.getDocument({ data: uint8Array }).promise;

    let resumeText = "";
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const pageText = content.items.map((item) => item.str).join(" ");
      resumeText += pageText + "\n";
    }

    resumeText = resumeText.replace(/\s+/g, " ").trim();

    if (!resumeText) {
      return res.status(400).json({
        message:
          "Could not extract readable text from the PDF. Please upload a text-based PDF resume.",
      });
    }

    let storageResult = null;
    try {
      const uploader = await User.findById(req.userId).select("firebaseUid");
      const storageOwnerId = uploader?.firebaseUid || req.userId;
      storageResult = await uploadResumeToFirebaseStorage(
        req.file.buffer,
        req.file.originalname,
        storageOwnerId
      );
    } catch (storageError) {
      console.warn(
        "[Firebase Storage] Resume upload skipped:",
        storageError.message
      );
    }

    const messages = [
      {
        role: "system",
        content: `
Extract structured data from resume.

Return strictly JSON:

{
  "role": "string",
  "experience": "string",
  "projects": ["project1", "project2"],
  "skills": ["skill1", "skill2"]
}
`,
      },
      {
        role: "user",
        content: resumeText.slice(0, 12000),
      },
    ];

    const aiResponse = await askAi(messages);
    const parsed = parseAiJson(aiResponse);

    return res.json({
      role: typeof parsed.role === "string" ? parsed.role : "",
      experience: typeof parsed.experience === "string" ? parsed.experience : "",
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      skills: Array.isArray(parsed.skills) ? parsed.skills : [],
      resumeText,
      resumeUrl: storageResult?.downloadUrl || "",
      resumeStoragePath: storageResult?.storagePath || "",
    });
  } catch (error) {
    console.error("analyzeResume error:", error);
    return res
      .status(error.statusCode || 500)
      .json({ message: error.message || "Failed to analyze resume" });
  }
};

export const generateQuestion = async (req, res) => {
  try {
    let {
      role,
      experience,
      mode,
      language,
      interviewerGender,
      resumeText,
      resumeUrl,
      resumeStoragePath,
      projects,
      skills,
    } = req.body;

    role = role?.trim();
    experience = experience?.trim();
    mode = mode?.trim();
    language =
      language === "hi" || language === "hinglish" ? language : "en";
    const speakerGender = interviewerGender === "male" ? "male" : "female";

    if (!role || !experience || !mode) {
      return res
        .status(400)
        .json({ message: "Role, Experience and Mode are required." });
    }

    if (!["HR", "Technical"].includes(mode)) {
      return res
        .status(400)
        .json({ message: "Mode must be either 'HR' or 'Technical'." });
    }

    const existingUser = await User.findById(req.userId);
    if (!existingUser) {
      return res.status(404).json({ message: "User not found." });
    }
    if (existingUser.isActive === false) {
      return res
        .status(403)
        .json({ message: "Your account has been deactivated." });
    }

    const projectText =
      Array.isArray(projects) && projects.length ? projects.join(", ") : "None";
    const skillsText =
      Array.isArray(skills) && skills.length ? skills.join(", ") : "None";
    const safeResume = resumeText?.trim()?.slice(0, 8000) || "None";

    const userPrompt = `
Role: ${role}
Experience: ${experience}
InterviewMode: ${mode}
Projects: ${projectText}
Skills: ${skillsText}
Resume: ${safeResume}
`;

    const genderInstruction =
      language === "en"
        ? ""
        : speakerGender === "male"
        ? "You are a MALE interviewer. Whenever referring to yourself in Hindi/Hinglish, strictly use masculine first-person grammar (e.g., 'मैं पूछूंगा', 'मैं जानना चाहता हूँ')."
        : "You are a FEMALE interviewer. Whenever referring to yourself in Hindi/Hinglish, strictly use feminine first-person grammar (e.g., 'मैं पूछूंगी', 'मैं जानना चाहती हूँ', 'मैं आपकी help कर सकती हूँ' — NEVER masculine 'पूछूंगा', 'चाहता हूँ', or 'सकता हूँ').";

    const languageInstruction =
      language === "hinglish"
        ? `Speak in natural, friendly Indian Hinglish—the way people naturally talk in India by smoothly mixing conversational Hindi (in clear Devanagari script) with English technical and everyday words in English letters (for example: 'Hello, आप अपने recent React project के बारे में बताइए, वहाँ आपने state management कैसे handle किया?'). Keep English technical terms in English letters, never use overly formal textbook Hindi, and sound warm and natural. ${genderInstruction}`
        : language === "hi"
        ? `Speak in natural, conversational Hindi (Devanagari script). Keep standard technical terms (such as API, React, Database) in English letters where natural. ${genderInstruction}`
        : "Speak in simple, natural Indian English as if you are directly talking to the candidate.";

    const messages = [
      {
        role: "system",
        content: `
You are a real human interviewer conducting a professional interview.

${languageInstruction}

Generate exactly 5 interview questions.

Strict Rules:
- Each question must contain between 15 and 25 words.
- Each question must be a single complete sentence.
- Do NOT number them.
- Do NOT add explanations.
- Do NOT add extra text before or after.
- One question per line only.
- Keep language simple and conversational.
- Questions must feel practical and realistic.

Difficulty progression:
Question 1 → easy  
Question 2 → easy  
Question 3 → medium  
Question 4 → medium  
Question 5 → hard  

Make questions based on the candidate's role, experience, interviewMode, projects, skills, and resume details.
`,
      },
      {
        role: "user",
        content: userPrompt,
      },
    ];

    const aiResponse = await askAi(messages);

    const questionsArray = aiResponse
      .split("\n")
      .map((q) => q.replace(/^\s*(?:\d+[.)]|[-*])\s*/, "").trim())
      .filter((q) => q.length > 0)
      .slice(0, 5);

    if (questionsArray.length === 0) {
      return res.status(500).json({
        message: "AI failed to generate questions.",
      });
    }

    const interview = await Interview.create({
      userId: existingUser._id,
      role,
      experience,
      mode,
      language,
      resumeText: safeResume === "None" ? "" : safeResume,
      resumeUrl: typeof resumeUrl === "string" ? resumeUrl : "",
      resumeStoragePath:
        typeof resumeStoragePath === "string" ? resumeStoragePath : "",
      questions: questionsArray.map((q, index) => ({
        question: q,
        difficulty: ["easy", "easy", "medium", "medium", "hard"][index] || "medium",
        timeLimit: [60, 60, 90, 90, 120][index] || 90,
      })),
    });

    return res.json({
      interviewId: interview._id,
      userName: existingUser.name,
      questions: interview.questions,
    });
  } catch (error) {
    console.error("generateQuestion error:", error);
    return res.status(error.statusCode || 500).json({
      message: error.message || "Failed to create interview",
    });
  }
};

export const submitAnswer = async (req, res) => {
  try {
    const { interviewId, questionIndex, answer, timeTaken } = req.body;

    if (!interviewId || !mongoose.Types.ObjectId.isValid(interviewId)) {
      return res.status(400).json({ message: "Valid interviewId is required" });
    }

    const interview = await Interview.findById(interviewId);
    if (!interview) {
      return res.status(404).json({ message: "Interview not found" });
    }

    if (interview.userId.toString() !== String(req.userId)) {
      return res
        .status(403)
        .json({ message: "Unauthorized access to this interview" });
    }

    const idx = Number(questionIndex);
    if (
      !Number.isInteger(idx) ||
      idx < 0 ||
      idx >= interview.questions.length
    ) {
      return res.status(400).json({ message: "Invalid question index" });
    }

    const question = interview.questions[idx];
    const effectiveLang = req.body?.language || interview.language || "en";
    const speakerGender =
      req.body?.interviewerGender === "male" ? "male" : "female";
    const isHindi = effectiveLang === "hi";
    const isHinglish = effectiveLang === "hinglish";
    const trimmedAnswer = typeof answer === "string" ? answer.trim() : "";

    if (!trimmedAnswer) {
      question.score = 0;
      question.confidence = 0;
      question.communication = 0;
      question.correctness = 0;
      question.feedback = isHinglish
        ? "Aapne कोई answer submit नहीं किया है।"
        : isHindi
        ? "आपने कोई उत्तर सबमिट नहीं किया।"
        : "You did not submit an answer.";
      question.answer = "";

      await interview.save();

      return res.json({
        feedback: question.feedback,
      });
    }

    if (Number(timeTaken) > question.timeLimit) {
      question.score = 0;
      question.confidence = 0;
      question.communication = 0;
      question.correctness = 0;
      question.feedback = isHinglish
        ? "Time limit ओवर हो गई, इसलिए यह answer evaluate नहीं हो सका।"
        : isHindi
        ? "समय सीमा समाप्त हो गई। उत्तर का मूल्यांकन नहीं किया गया।"
        : "Time limit exceeded. Answer not evaluated.";
      question.answer = trimmedAnswer;

      await interview.save();

      return res.json({
        feedback: question.feedback,
      });
    }

    const genderFeedbackRule =
      !isHinglish && !isHindi
        ? ""
        : speakerGender === "male"
        ? " You are a male interviewer if using first-person verbs."
        : " You are a female interviewer: if using any first-person verb, strictly use feminine grammar (never masculine 'मैं कर सकता हूँ' or 'चाहता हूँ').";

    const feedbackLanguageRule = isHinglish
      ? `- Write natural, friendly Hinglish feedback mixing easy Hindi (Devanagari) and English tech terms in English letters (e.g., 'अच्छा explanation था, बस अपने project example को थोड़ा और clear करिए।').${genderFeedbackRule}`
      : isHindi
      ? `- Write the feedback strictly in natural, polite Hindi (Devanagari script).${genderFeedbackRule}`
      : "- Write natural human feedback in English.";

    const messages = [
      {
        role: "system",
        content: `
You are a professional human interviewer evaluating a candidate's answer in a real interview.

Evaluate naturally and fairly, like a real person would.

Score the answer in these areas (0 to 10):

1. Confidence – Does the answer sound clear, confident, and well-presented?
2. Communication – Is the language simple, clear, and easy to understand?
3. Correctness – Is the answer accurate, relevant, and complete?

Rules:
- Be realistic and unbiased.
- Do not give random high scores.
- If the answer is weak, score low.
- If the answer is strong and detailed, score high.
- Consider clarity, structure, and relevance.

Calculate:
finalScore = average of confidence, communication, and correctness (rounded to nearest whole number).

Feedback Rules:
${feedbackLanguageRule}
- 10 to 15 words only.
- Sound like real interview feedback.
- Can suggest improvement if needed.
- Do NOT repeat the question.
- Do NOT explain scoring.
- Keep tone professional and honest.

Return ONLY valid JSON in this format:

{
  "confidence": number,
  "communication": number,
  "correctness": number,
  "finalScore": number,
  "feedback": "short human feedback"
}
`,
      },
      {
        role: "user",
        content: `
Question: ${question.question}
Answer: ${trimmedAnswer.slice(0, 4000)}
`,
      },
    ];

    const aiResponse = await askAi(messages);
    const parsed = parseAiJson(aiResponse);

    const confidence = clampScore(parsed.confidence);
    const communication = clampScore(parsed.communication);
    const correctness = clampScore(parsed.correctness);
    const finalScore = clampScore(
      parsed.finalScore ?? (confidence + communication + correctness) / 3
    );

    question.answer = trimmedAnswer;
    question.confidence = confidence;
    question.communication = communication;
    question.correctness = correctness;
    question.score = finalScore;
    question.feedback =
      typeof parsed.feedback === "string" && parsed.feedback.trim()
        ? parsed.feedback.trim()
        : "Answer recorded and evaluated.";

    await interview.save();

    return res.status(200).json({ feedback: question.feedback });
  } catch (error) {
    console.error("submitAnswer error:", error);
    return res.status(error.statusCode || 500).json({
      message: error.message || "Failed to submit answer",
    });
  }
};

export const finishInterview = async (req, res) => {
  try {
    const { interviewId } = req.body;

    if (!interviewId || !mongoose.Types.ObjectId.isValid(interviewId)) {
      return res.status(400).json({ message: "Valid interviewId is required" });
    }

    const interview = await Interview.findById(interviewId);
    if (!interview) {
      return res.status(404).json({ message: "Failed to find Interview" });
    }

    if (interview.userId.toString() !== String(req.userId)) {
      return res
        .status(403)
        .json({ message: "Unauthorized access to this interview" });
    }

    const totalQuestions = interview.questions.length;

    let totalScore = 0;
    let totalConfidence = 0;
    let totalCommunication = 0;
    let totalCorrectness = 0;

    interview.questions.forEach((q) => {
      totalScore += q.score || 0;
      totalConfidence += q.confidence || 0;
      totalCommunication += q.communication || 0;
      totalCorrectness += q.correctness || 0;
    });

    const finalScore = totalQuestions
      ? Number((totalScore / totalQuestions).toFixed(1))
      : 0;
    const avgConfidence = totalQuestions
      ? Number((totalConfidence / totalQuestions).toFixed(1))
      : 0;
    const avgCommunication = totalQuestions
      ? Number((totalCommunication / totalQuestions).toFixed(1))
      : 0;
    const avgCorrectness = totalQuestions
      ? Number((totalCorrectness / totalQuestions).toFixed(1))
      : 0;

    interview.finalScore = finalScore;
    interview.status = "completed";

    await interview.save();

    return res.status(200).json({
      finalScore,
      confidence: avgConfidence,
      communication: avgCommunication,
      correctness: avgCorrectness,
      questionWiseScore: interview.questions.map((q) => ({
        question: q.question,
        score: q.score || 0,
        feedback: q.feedback || "",
        confidence: q.confidence || 0,
        communication: q.communication || 0,
        correctness: q.correctness || 0,
      })),
    });
  } catch (error) {
    console.error("finishInterview error:", error);
    return res
      .status(500)
      .json({ message: `Failed to finish Interview: ${error.message}` });
  }
};

export const getMyInterviews = async (req, res) => {
  try {
    const interviews = await Interview.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .select("role experience mode finalScore status createdAt");

    return res.status(200).json(interviews);
  } catch (error) {
    return res
      .status(500)
      .json({ message: `Failed to find user interviews: ${error.message}` });
  }
};

export const getInterviewReport = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid interview ID" });
    }

    const interview = await Interview.findById(id);

    if (!interview) {
      return res.status(404).json({ message: "Interview not found" });
    }

    if (interview.userId.toString() !== String(req.userId)) {
      return res
        .status(403)
        .json({ message: "Unauthorized access to this interview report" });
    }

    const totalQuestions = interview.questions.length;

    let totalConfidence = 0;
    let totalCommunication = 0;
    let totalCorrectness = 0;

    interview.questions.forEach((q) => {
      totalConfidence += q.confidence || 0;
      totalCommunication += q.communication || 0;
      totalCorrectness += q.correctness || 0;
    });

    const avgConfidence = totalQuestions
      ? Number((totalConfidence / totalQuestions).toFixed(1))
      : 0;
    const avgCommunication = totalQuestions
      ? Number((totalCommunication / totalQuestions).toFixed(1))
      : 0;
    const avgCorrectness = totalQuestions
      ? Number((totalCorrectness / totalQuestions).toFixed(1))
      : 0;

    return res.json({
      finalScore: Number((interview.finalScore || 0).toFixed(1)),
      confidence: avgConfidence,
      communication: avgCommunication,
      correctness: avgCorrectness,
      questionWiseScore: interview.questions,
      resumeUrl: interview.resumeUrl || "",
      language: interview.language || "en",
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: `Failed to fetch interview report: ${error.message}` });
  }
};
