// Intelligent Natural Hinglish, Hindi & Indian English Text Processor
// Analyzes mixed scripts, preserves English technical vocabulary, converts Roman Hinglish
// to phonetic Devanagari for natural Indian TTS pronunciation, and splits long responses safely.

const DEVANAGARI_REGEX = /[\u0900-\u097F]/;

// High-confidence unambiguous Roman Hindi words (rarely or never collide with everyday English words)
const UNAMBIGUOUS_ROMAN_HINDI = {
  // Greetings & conversational fillers
  namaste: "नमस्ते",
  namaskar: "नमस्कार",
  pranam: "प्रणाम",
  shukriya: "शुक्रिया",
  dhanyawad: "धन्यवाद",
  dhanyavaad: "धन्यवाद",
  swagat: "स्वागत",
  haan: "हाँ",
  hanji: "हाँजी",
  ji: "जी",
  accha: "अच्छा",
  achha: "अच्छा",
  achcha: "अच्छा",
  theek: "ठीक",
  thik: "ठीक",
  bilkul: "बिल्कुल",
  zaroor: "ज़रूर",
  zaroori: "ज़रूरी",
  jaruri: "ज़रूरी",
  shayad: "शायद",
  matlab: "मतलब",
  yaani: "यानी",
  yani: "यानी",
  chaliye: "चलिए",
  chalo: "चलो",
  shuru: "शुरू",
  khatam: "ख़त्म",
  samapt: "समाप्त",
  bahut: "बहुत",
  bohot: "बहुत",
  zyada: "ज़्यादा",
  jyada: "ज़्यादा",
  thoda: "थोड़ा",
  thodi: "थोड़ी",
  thode: "थोड़े",
  sabhi: "सभी",
  sab: "सब",
  sabse: "सबसे",
  kuch: "कुछ",
  kuchh: "कुछ",
  koi: "कोई",
  kahin: "कहीं",
  kabhi: "कभी",
  hamesha: "हमेशा",
  aksar: "अक्सर",

  // Pronouns & demonstratives
  aap: "आप",
  aapka: "आपका",
  aapki: "आपकी",
  aapke: "आपके",
  aapko: "आपको",
  aapse: "आपसे",
  aapne: "आपने",
  aapmein: "आपमें",
  maine: "मैंने",
  mujhe: "मुझे",
  mujhko: "मुझको",
  mujhse: "मुझसे",
  mera: "मेरा",
  meri: "मेरी",
  humein: "हमें",
  hume: "हमें",
  humko: "हमको",
  humara: "हमारा",
  humari: "हमारी",
  humare: "हमारे",
  hamara: "हमारा",
  hamari: "हमारी",
  hamare: "हमारे",
  humne: "हमने",
  tum: "तुम",
  tumhara: "तुम्हारा",
  tumhari: "तुम्हारी",
  tumhare: "तुम्हारे",
  tumko: "तुमको",
  tumhe: "तुम्हें",
  yeh: "यह",
  ye: "ये",
  woh: "वह",
  wo: "वो",
  ise: "इसे",
  isko: "इसको",
  iske: "इसके",
  iski: "इसकी",
  iska: "इसका",
  isme: "इसमें",
  ismein: "इसमें",
  usse: "उससे",
  usne: "उसने",
  uska: "उसका",
  uski: "उसकी",
  uske: "उसके",
  usko: "उसको",
  unhe: "उन्हें",
  unhein: "उन्हें",
  unka: "उनका",
  unki: "उनकी",
  unke: "उनके",
  unhone: "उन्होंने",
  apna: "अपना",
  apni: "अपनी",
  apne: "अपने",
  khud: "ख़ुद",
  svayam: "स्वयं",

  // Question & relative words
  kya: "क्या",
  kyon: "क्यों",
  kyun: "क्यों",
  kyunki: "क्योंकि",
  kyonki: "क्योंकि",
  kaise: "कैसे",
  kaisa: "कैसा",
  kaisi: "कैसी",
  kahan: "कहाँ",
  kahaan: "कहाँ",
  kaun: "कौन",
  kaunsa: "कौनसा",
  kaunsi: "कौनसी",
  kitna: "कितना",
  kitne: "कितने",
  kitni: "कितनी",
  jaise: "जैसे",
  waise: "वैसे",
  aise: "ऐसे",
  jaisa: "जैसा",
  waisa: "वैसा",
  aisa: "ऐसा",
  jahan: "जहाँ",
  wahan: "वहाँ",
  yahan: "यहाँ",
  jiska: "जिसका",
  jiski: "जिसकी",
  jiske: "जिसके",
  jisme: "जिसमें",
  jismein: "जिसमें",

  // Auxiliaries, tense markers & common verbs
  hai: "है",
  hain: "हैं",
  hoon: "हूँ",
  hun: "हूँ",
  tha: "था",
  thi: "थी",
  theh: "थे",
  hoga: "होगा",
  hogi: "होगी",
  honge: "होंगे",
  hota: "होता",
  hoti: "होती",
  hote: "होते",
  hona: "होना",
  hua: "हुआ",
  hui: "हुई",
  huye: "हुए",
  hue: "हुए",
  karna: "करना",
  karne: "करने",
  karni: "करनी",
  karo: "करो",
  karke: "करके",
  karta: "करता",
  karti: "करती",
  karte: "करते",
  karenge: "करेंगे",
  karoge: "करोगे",
  karega: "करेगा",
  karegi: "करेगी",
  kariye: "करिए",
  kijiye: "कीजिए",
  kiya: "किया",
  kiye: "किए",
  sakta: "सकता",
  sakti: "सकती",
  sakte: "सकते",
  sakenge: "सकेंगे",
  raha: "रहा",
  rahi: "रही",
  rahe: "रहे",
  rahna: "रहना",
  rahega: "रहेगा",
  rahegi: "रहेगी",
  rahenge: "रहेंगे",
  chahiye: "चाहिए",
  chahte: "चाहते",
  chahti: "चाहती",
  chahta: "चाहता",
  padega: "पड़ेगा",
  padta: "पड़ता",
  padti: "पड़ती",
  padte: "पड़ते",
  gaya: "गया",
  gayi: "गयी",
  gaye: "गये",
  aaya: "आया",
  aayi: "आयी",
  aaye: "आये",
  diya: "दिया",
  diye: "दिए",
  dijiye: "दीजिए",
  dena: "देना",
  deta: "देता",
  deti: "देती",
  dete: "देते",
  dega: "देगा",
  denge: "देंगे",
  liya: "लिया",
  liye: "लिए",
  lijiye: "लीजिए",
  lena: "लेना",
  leta: "लेता",
  leti: "लेती",
  lete: "लेते",
  batao: "बताओ",
  bataiye: "बताइए",
  batayein: "बताएं",
  bataya: "बताया",
  batana: "बताना",
  bata: "बता",
  batate: "बताते",
  bataungi: "बताऊँगी",
  bataunga: "बताऊँगा",
  poochungi: "पूछूंगी",
  poochunga: "पूछूंगा",
  puchungi: "पूछूंगी",
  puchunga: "पूछूंगा",
  samjho: "समझो",
  samjhiye: "समझिए",
  samjhenge: "समझेंगे",
  samjha: "समझा",
  samjhana: "समझाना",
  samjhate: "समझाते",
  samajh: "समझ",
  samajhna: "समझना",
  samajhte: "समझते",
  samajhaye: "समझाए",
  samjhaiye: "समझाइए",
  bolna: "बोलना",
  bolo: "बोलो",
  boliye: "बोलिए",
  bol: "बोल",
  bola: "बोला",
  bolte: "बोलते",
  bolenge: "बोलेंगे",
  suno: "सुनो",
  suniye: "सुनिए",
  sunna: "सुनना",
  sunai: "सुनाई",
  dekho: "देखो",
  dekhiye: "देखिए",
  dekhna: "देखना",
  dekha: "देखा",
  dekh: "देख",
  dekhte: "देखते",
  dikhao: "दिखाओ",
  dikhaiye: "दिखाइए",
  dikhana: "दिखाना",
  socho: "सोचो",
  sochiye: "सोचिए",
  sochna: "सोचना",
  seekho: "सीखो",
  seekhna: "सीखना",
  seekha: "सीखा",
  banaya: "बनाया",
  banana: "बनाना",
  banate: "बनाते",
  banao: "बनाओ",
  banta: "बनता",
  banti: "बनती",
  lagta: "लगता",
  lagti: "लगती",
  lagte: "लगते",
  lagega: "लगेगा",
  milta: "मिलता",
  milti: "मिलती",
  milte: "मिलते",
  milega: "मिलेगा",
  milegi: "मिलेगी",
  jaana: "जाना",
  jana: "जाना",
  jao: "जाओ",
  jaiye: "जाइए",
  jata: "जाता",
  jati: "जाती",
  jate: "जाते",
  jayega: "जायेगा",
  jayenge: "जायेंगे",
  aana: "आना",
  aao: "आओ",
  aaiye: "आइए",
  aata: "आता",
  aati: "आती",
  aate: "आते",
  aayega: "आयेगा",
  rakho: "रखो",
  rakhiye: "रखिए",
  rakhna: "रखना",
  rakhta: "रखता",

  // Postpositions, conjunctions & adverbs
  mein: "में",
  nehi: "नहीं",
  nahi: "नहीं",
  nahin: "नहीं",
  bhi: "भी",
  toh: "तो",
  aur: "और",
  lekin: "लेकिन",
  magar: "मगर",
  parantu: "परंतु",
  agar: "अगर",
  yadi: "यदि",
  isliye: "इसलिए",
  kyunki: "क्योंकि",
  halanki: "हालाँकि",
  jabki: "जबकि",
  phir: "फिर",
  fir: "फिर",
  aaj: "आज",
  kal: "कल",
  abhi: "अभी",
  tabhi: "तभी",
  jaldi: "जल्दी",
  dheere: "धीरे",
  baad: "बाद",
  pehle: "पहले",
  pahle: "पहले",
  saath: "साथ",
  sath: "साथ",
  baare: "बारे",
  tarah: "तरह",
  taraf: "तरफ़",
  andar: "अंदर",
  bahar: "बाहर",
  upar: "ऊपर",
  neeche: "नीचे",
  niche: "नीचे",
  paas: "पास",
  door: "दूर",
  bina: "बिना",
  dwara: "द्वारा",
  wala: "वाला",
  wali: "वाली",
  wale: "वाले",
  vaala: "वाला",
  vaali: "वाली",
  vaale: "वाले",
  tak: "तक",
  ke: "के",
  ki: "की",
  ka: "का",
  ko: "को",

  // Adjectives & interview nouns
  sahi: "सही",
  galat: "ग़लत",
  behtar: "बेहतर",
  behtareen: "बेहतरीन",
  badhiya: "बढ़िया",
  badiya: "बढ़िया",
  shandaar: "शानदार",
  shandar: "शानदार",
  shabaash: "शाबाश",
  shabash: "शाबाश",
  aasaan: "आसान",
  asaan: "आसान",
  asan: "आसान",
  mushkil: "मुश्किल",
  kathin: "कठिन",
  naya: "नया",
  nayi: "नयी",
  naye: "नये",
  purana: "पुराना",
  purani: "पुरानी",
  bada: "बड़ा",
  badi: "बड़ी",
  bade: "बड़े",
  chhota: "छोटा",
  chhoti: "छोटी",
  chhote: "छोटे",
  pehla: "पहला",
  pehli: "पहली",
  doosra: "दूसरा",
  dusra: "दूसरा",
  doosri: "दूसरी",
  teesra: "तीसरा",
  agla: "अगला",
  agli: "अगली",
  agle: "अगले",
  pichla: "पिछला",
  pichli: "पिछली",
  aakhri: "आख़िरी",
  akhiri: "आख़िरी",
  poora: "पूरा",
  poori: "पूरी",
  poore: "पूरे",
  pura: "पूरा",
  puri: "पूरी",
  taiyar: "तैयार",
  taiyaar: "तैयार",
  anubhav: "अनुभव",
  kaam: "काम",
  madad: "मदद",
  samay: "समय",
  waqt: "वक़्त",
  baat: "बात",
  baatein: "बातें",
  cheez: "चीज़",
  cheezein: "चीज़ें",
  sawal: "सवाल",
  sawaal: "सवाल",
  prashna: "प्रश्न",
  jawab: "जवाब",
  jawaab: "जवाब",
  uttar: "उत्तर",
  prayas: "प्रयास",
  koshish: "कोशिश",
  sudhaar: "सुधार",
  sudhar: "सुधार",
  kshamta: "क्षमता",
  aatmvishwas: "आत्मविश्वास",
  vishwas: "विश्वास",
  safalta: "सफलता",
  bhasha: "भाषा",
  awaz: "आवाज़",
  aawaz: "आवाज़",
  spasht: "स्पष्ट",
  mahatvapurna: "महत्वपूर्ण",
  udaharan: "उदाहरण",
  mukhya: "मुख्य",
  vishesh: "विशेष",
  sankshipt: "संक्षिप्त",
  vistaar: "विस्तार",
};

// Context-dependent tokens that are common English words too (convert to Hindi only in Hindi/Hinglish clause context)
const CONTEXT_SENSITIVE_HINDI = {
  main: "मैं",
  mere: "मेरे",
  bare: "बारे",
  mat: "मत",
  is: "इस",
  in: "इन",
  to: "तो",
  par: "पर",
  se: "से",
  he: "ही",
  hi: "ही",
  ho: "हो",
  ab: "अब",
  or: "और",
  na: "ना",
  pe: "पे",
  jab: "जब",
  tab: "तब",
  kar: "कर",
  hum: "हम",
  me: "में",
  do: "दो",
  de: "दे",
  le: "ले",
  lo: "लो",
  the: "थे",
  har: "हर",
  din: "दिन",
  kam: "कम",
  ya: "या",
  ek: "एक",
};

// Common English words & tech terms explicitly preserved in Latin script (never converted)
const ENGLISH_TECH_AND_COMMON = new Set([
  "hello",
  "hi",
  "hey",
  "please",
  "thanks",
  "thank",
  "sorry",
  "welcome",
  "ready",
  "project",
  "help",
  "use",
  "click",
  "simply",
  "microphone",
  "mic",
  "topic",
  "detail",
  "details",
  "interview",
  "interviewiq",
  "ai",
  "api",
  "apis",
  "react",
  "node",
  "nodejs",
  "express",
  "mongodb",
  "mongo",
  "firebase",
  "database",
  "backend",
  "frontend",
  "fullstack",
  "javascript",
  "typescript",
  "python",
  "java",
  "html",
  "css",
  "tailwind",
  "redux",
  "jwt",
  "auth",
  "authentication",
  "authorization",
  "server",
  "client",
  "cloud",
  "docker",
  "kubernetes",
  "git",
  "github",
  "vercel",
  "render",
  "sql",
  "nosql",
  "schema",
  "model",
  "controller",
  "route",
  "middleware",
  "component",
  "state",
  "props",
  "hooks",
  "async",
  "await",
  "promise",
  "fetch",
  "axios",
  "json",
  "rest",
  "graphql",
  "cors",
  "cache",
  "redis",
  "testing",
  "test",
  "debug",
  "deploy",
  "deployment",
  "performance",
  "security",
  "scalability",
  "experience",
  "resume",
  "skills",
  "projects",
  "score",
  "confidence",
  "communication",
  "correctness",
  "feedback",
  "report",
  "pdf",
  "audio",
  "voice",
  "speed",
  "volume",
  "settings",
  "dashboard",
  "question",
  "answer",
  "time",
  "timer",
  "system",
  "design",
  "architecture",
  "example",
  "code",
  "bug",
  "error",
  "function",
  "class",
  "object",
  "array",
  "your",
  "you",
  "are",
  "was",
  "were",
  "have",
  "has",
  "had",
  "will",
  "would",
  "can",
  "could",
  "should",
  "must",
  "with",
  "from",
  "that",
  "this",
  "these",
  "those",
  "what",
  "which",
  "where",
  "when",
  "why",
  "how",
  "and",
  "but",
  "for",
  "not",
  "all",
  "any",
  "good",
  "great",
  "nice",
  "best",
  "very",
  "much",
  "more",
  "most",
  "some",
  "about",
  "into",
  "over",
  "after",
  "before",
  "work",
  "working",
  "explain",
  "describe",
  "tell",
  "start",
  "stop",
  "play",
  "pause",
  "resume",
  "replay",
  "next",
  "previous",
  "clear",
  "strong",
  "weak",
  "improve",
  "improvement",
]);

export function sanitizeTextForSpeech(rawText = "") {
  if (typeof rawText !== "string") return "";
  return rawText
    .replace(/```[\s\S]*?```/g, " code snippet ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\bUI\/UX\b/gi, "UI UX")
    .replace(/\bCI\/CD\b/gi, "CI CD")
    .replace(/\s*&\s*/g, " and ")
    .replace(/\s+/g, " ")
    .trim();
}

export function escapeXml(text = "") {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function splitWordAndPunctuation(token) {
  const match = /^([^A-Za-z0-9]*)([A-Za-z0-9'’-]+(?:\.[A-Za-z0-9'’-]+)*)([^A-Za-z0-9]*)$/.exec(
    token
  );
  if (!match) return { leading: "", core: token, trailing: "" };
  return { leading: match[1], core: match[2], trailing: match[3] };
}

function scoreClauseForHindi(tokens) {
  let hindiHints = 0;
  let englishHints = 0;

  for (const tok of tokens) {
    if (!tok) continue;
    if (DEVANAGARI_REGEX.test(tok)) {
      hindiHints += 2;
      continue;
    }
    const { core } = splitWordAndPunctuation(tok);
    if (!core) continue;
    const lower = core.toLowerCase();
    if (UNAMBIGUOUS_ROMAN_HINDI[lower]) {
      hindiHints += 2;
    } else if (ENGLISH_TECH_AND_COMMON.has(lower)) {
      englishHints += 1;
    }
  }

  return { hindiHints, englishHints, isHinglishClause: hindiHints >= 1 };
}

/**
 * Analyzes text and returns:
 * - mode: "hi" | "en" | "hinglish"
 * - spokenText: Roman Hinglish words normalized to Devanagari while English tech/common words stay English
 * - stats: token breakdown
 */
export function analyzeAndPrepareSpeechText(rawText = "", preferredLanguage = "auto") {
  const cleaned = sanitizeTextForSpeech(rawText);
  if (!cleaned) {
    return {
      cleaned: "",
      spokenText: "",
      mode: preferredLanguage === "hi" ? "hi" : preferredLanguage === "hinglish" ? "hinglish" : "en",
      stats: { devanagariCount: 0, romanHindiCount: 0, englishCount: 0 },
    };
  }

  // Process clause by clause (split on sentence/comma boundaries so "Your project is ready, ab aap ise use kar sakte ho." handles "is" accurately)
  const clauseParts = cleaned.split(/([,!?;।\n]+)/);

  let devanagariCount = 0;
  let romanHindiCount = 0;
  let englishCount = 0;

  const rebuiltClauses = clauseParts.map((part) => {
    if (!part || /^[,!?;।\n]+$/.test(part)) return part;

    const rawTokens = part.split(/(\s+)/);
    const wordTokens = rawTokens.filter((t) => t && !/^\s+$/.test(t));
    const { isHinglishClause } = scoreClauseForHindi(wordTokens);

    return rawTokens
      .map((tok, tokenIdx) => {
        if (!tok || /^\s+$/.test(tok)) return tok;

        if (DEVANAGARI_REGEX.test(tok)) {
          devanagariCount++;
          return tok;
        }

        const { leading, core, trailing } = splitWordAndPunctuation(tok);
        if (!core) return tok;

        const lower = core.toLowerCase();

        if (UNAMBIGUOUS_ROMAN_HINDI[lower]) {
          romanHindiCount++;
          return `${leading}${UNAMBIGUOUS_ROMAN_HINDI[lower]}${trailing}`;
        }

        // Find next non-whitespace word to avoid converting English prepositions like "to use" or "in React"
        if (isHinglishClause && CONTEXT_SENSITIVE_HINDI[lower]) {
          let nextCoreLower = "";
          for (let j = tokenIdx + 1; j < rawTokens.length; j++) {
            if (rawTokens[j] && !/^\s+$/.test(rawTokens[j])) {
              nextCoreLower = splitWordAndPunctuation(rawTokens[j]).core.toLowerCase();
              break;
            }
          }

          if (
            (lower === "to" || lower === "in" || lower === "or") &&
            nextCoreLower &&
            !UNAMBIGUOUS_ROMAN_HINDI[nextCoreLower] &&
            !CONTEXT_SENSITIVE_HINDI[nextCoreLower] &&
            !DEVANAGARI_REGEX.test(nextCoreLower) &&
            /^[a-z]/.test(nextCoreLower)
          ) {
            englishCount++;
            return tok;
          }

          romanHindiCount++;
          return `${leading}${CONTEXT_SENSITIVE_HINDI[lower]}${trailing}`;
        }

        if (/^[A-Za-z]/.test(core)) {
          englishCount++;
        }
        return tok;
      })
      .join("");
  });

  const spokenText = rebuiltClauses.join("").replace(/\s+/g, " ").trim();

  let detectedMode = "en";
  const totalHindi = devanagariCount + romanHindiCount;

  if (totalHindi > 0 && englishCount > 0) {
    detectedMode = "hinglish";
  } else if (totalHindi > 0 && englishCount === 0) {
    detectedMode = romanHindiCount > 0 && devanagariCount === 0 ? "hinglish" : "hi";
  } else if (preferredLanguage === "hinglish") {
    detectedMode = "hinglish";
  } else if (preferredLanguage === "hi") {
    detectedMode = englishCount > 3 && devanagariCount === 0 ? "en" : "hi";
  } else {
    detectedMode = "en";
  }

  return {
    cleaned,
    spokenText,
    mode: detectedMode,
    stats: { devanagariCount, romanHindiCount, englishCount },
  };
}

/**
 * Splits long text into natural, smooth speech chunks without skipping, duplicating,
 * or breaking mid-word. Ideal for streaming queue playback and preventing TTS timeouts.
 */
export function splitIntoSpeechChunks(text = "", maxChunkChars = 220) {
  const normalized = String(text || "").replace(/\s+/g, " ").trim();
  if (!normalized) return [];

  // 1. Split cleanly at sentence boundaries keeping punctuation attached
  const sentenceMatches = normalized.match(/[^.!?।\n]+(?:[.!?।\n]+|$)/g) || [normalized];
  const sentences = sentenceMatches.map((s) => s.trim()).filter(Boolean);

  const chunks = [];
  let buffer = "";

  const flushBuffer = () => {
    if (buffer.trim()) {
      chunks.push(buffer.trim());
      buffer = "";
    }
  };

  for (const sentence of sentences) {
    if (sentence.length <= maxChunkChars) {
      if (buffer && `${buffer} ${sentence}`.length <= maxChunkChars) {
        buffer = `${buffer} ${sentence}`;
      } else {
        flushBuffer();
        buffer = sentence;
      }
      continue;
    }

    // Sentence itself exceeds maxChunkChars: flush existing buffer first, then split on clause delimiters
    flushBuffer();
    const clauseMatches = sentence.match(/[^,;—:]+(?:[,;—:]+|$)/g) || [sentence];
    let clauseBuf = "";

    for (const clause of clauseMatches) {
      const cleanClause = clause.trim();
      if (!cleanClause) continue;

      if (cleanClause.length <= maxChunkChars) {
        if (clauseBuf && `${clauseBuf} ${cleanClause}`.length <= maxChunkChars) {
          clauseBuf = `${clauseBuf} ${cleanClause}`;
        } else {
          if (clauseBuf) chunks.push(clauseBuf);
          clauseBuf = cleanClause;
        }
      } else {
        if (clauseBuf) {
          chunks.push(clauseBuf);
          clauseBuf = "";
        }
        // Final fallback: word boundary split
        const words = cleanClause.split(/\s+/);
        let wordBuf = "";
        for (const word of words) {
          if (wordBuf && `${wordBuf} ${word}`.length > maxChunkChars) {
            chunks.push(wordBuf);
            wordBuf = word;
          } else {
            wordBuf = wordBuf ? `${wordBuf} ${word}` : word;
          }
        }
        if (wordBuf) chunks.push(wordBuf);
      }
    }
    if (clauseBuf) chunks.push(clauseBuf);
  }

  flushBuffer();
  return chunks;
}
