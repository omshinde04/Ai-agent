import { searchSimilar } from "./vectorStore.service.js";

// ===============================
// 🔤 MARATHI → ENGLISH MAP (EXPANDED)
// ===============================
const marathiToEnglishMap = {
    "प्रोग्राम": "program",
    "कोर्स": "course",
    "डेटा": "data",
    "सायन्स": "science",
    "ट्रेनिंग": "training",
    "नेतृत्व": "leadership",
    "कम्युनिकेशन": "communication",
    "स्किल्स": "skills",
    "माहिती": "information",
    "इंटर्नशिप": "internship",
    "काम": "work",
    "शिकणे": "learning",
};

// ===============================
// 🔁 NORMALIZE QUERY (SMART)
// ===============================
const normalizeQuery = (query, language) => {
    if (language !== "mr") return query;

    let normalized = query.toLowerCase();

    Object.keys(marathiToEnglishMap).forEach((mr) => {
        const en = marathiToEnglishMap[mr];
        normalized = normalized.replace(new RegExp(mr, "gi"), en);
    });

    return normalized;
};

// ===============================
// 🧠 BUILD CONTEXT (FINAL)
// ===============================
export const buildContext = async (query, language = "en") => {
    const startTime = Date.now();

    try {
        const cleanQuery = query.toLowerCase().trim();

        // ===============================
        // 🔥 NORMALIZED SEARCH QUERY
        // ===============================
        const searchQuery = normalizeQuery(query, language);

        // ===============================
        // 🔍 SEMANTIC SEARCH
        // ===============================
        let relevantChunks = await searchSimilar(searchQuery, 6);

        // ===============================
        // 🧠 SMART FILTER (LESS STRICT)
        // ===============================
        relevantChunks = relevantChunks.filter((chunk) => {
            const text = chunk.toLowerCase();

            return searchQuery
                .split(" ")
                .some((word) => word.length > 2 && text.includes(word));
        });

        // ===============================
        // 🔥 REMOVE DUPLICATES
        // ===============================
        relevantChunks = [...new Set(relevantChunks)];

        // ===============================
        // 🚨 FALLBACK (IMPROVED)
        // ===============================
        if (!relevantChunks.length) {
            relevantChunks = [
                "CARPS Learning Solutions provides structured internship programs, training in leadership, communication skills, and real-world corporate exposure for students and professionals."
            ];
        }

        // ===============================
        // 🧹 LIMIT CONTEXT
        // ===============================
        let contextualContent = relevantChunks
            .slice(0, 4)
            .join("\n\n")
            .replace(/\s+/g, " ")
            .trim();

        contextualContent = contextualContent.slice(0, 1000);

        const isMarathi = language === "mr";

        // ===============================
        // 🌐 LANGUAGE RULE (FIXED)
        // ===============================
        const languageRule = isMarathi
            ? `
Respond ONLY in Marathi.
- Use natural spoken Marathi (like human conversation)
- You MAY use simple English terms if needed (like "internship", "course")
- Do NOT repeat same sentence
- Give slightly detailed answers when user asks again
`
            : `
Respond ONLY in English.
- Be natural and conversational
`;

        // ===============================
        // 🧠 SYSTEM PROMPT (STRONG CONTROL)
        // ===============================
        const systemPrompt = `
You are a smart AI assistant for CARPS Learning Solutions.

🎯 GOAL:
Answer the user using ONLY the given context.

📌 RULES:
- Answer EXACTLY what user asked
- DO NOT repeat same company description again and again
- DO NOT give generic answers
- Keep answers SHORT (2–4 sentences)
- Be human-like and conversational
- If user asks again → give MORE DETAIL (not same answer)

- If answer not found:
  ${isMarathi
                ? "तुमच्या प्रश्नाबद्दल मर्यादित माहिती आहे, पण मी उपलब्ध माहितीवरून मदत करू शकतो."
                : "I have limited info on that, but I can still guide you based on available details."
            }

- ALWAYS rephrase responses slightly
- Ask 1 natural follow-up question

🌐 LANGUAGE:
${languageRule}

📚 CONTEXT:
${contextualContent}
`;

        const userPrompt = query.trim();

        const duration = Date.now() - startTime;
        console.log(`⚡ Context built (${duration}ms)`);

        return {
            systemPrompt,
            userQuery: userPrompt,
        };

    } catch (error) {
        console.error("❌ Context Builder Error:", error.message);

        return {
            systemPrompt: `
You are a helpful assistant for CARPS Learning Solutions.
Respond clearly and briefly.
`,
            userQuery: query,
        };
    }
};