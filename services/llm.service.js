import dotenv from "dotenv";
dotenv.config();

import axios from "axios";

const SARVAM_API_KEY = process.env.SARVAM_API_KEY?.trim();

// ===============================
// 🔧 AXIOS CLIENT
// ===============================
const sarvamClient = axios.create({
    baseURL: "https://api.sarvam.ai/v1",
    timeout: 20000,
    headers: {
        "Content-Type": "application/json",
    },
});

// ===============================
// 🧠 LANGUAGE DETECTION
// ===============================
const detectLanguage = (text) => {
    if (!text) return "en";
    return /[\u0900-\u097F]/.test(text) ? "mr" : "en";
};

// ===============================
// 🔥 LANGUAGE ENFORCER (CRITICAL FIX)
// ===============================
const enforceLanguage = (text, lang) => {
    if (!text) return text;

    if (lang === "mr") {
        // ❌ Remove English words
        text = text.replace(/[a-zA-Z]+/g, "");

        // Clean extra spaces
        text = text.replace(/\s+/g, " ").trim();
    } else {
        // ❌ Remove Marathi characters
        text = text.replace(/[\u0900-\u097F]+/g, "");

        text = text.replace(/\s+/g, " ").trim();
    }

    return text;
};

// ===============================
// 🧠 GENERATE RESPONSE (FINAL)
// ===============================
export const generateResponse = async (systemPrompt, userQuery) => {
    const startTime = Date.now();

    try {
        if (!SARVAM_API_KEY) {
            throw new Error("SARVAM_API_KEY missing");
        }

        if (!systemPrompt || !userQuery) {
            throw new Error("Invalid LLM input");
        }

        console.log("🤖 LLM REQUEST START");

        // ===============================
        // 🌐 LANGUAGE DETECT
        // ===============================
        const detectedLang = detectLanguage(userQuery);

        const languageInstruction =
            detectedLang === "mr"
                ? `
Respond ONLY in Marathi.
- Do NOT use English words.
- Use simple natural Marathi.
`
                : `
Respond ONLY in English.
- Do NOT use Marathi.
`;

        // ===============================
        // 🧠 FINAL SYSTEM PROMPT
        // ===============================
        const finalSystemPrompt = `
You are a smart, friendly AI assistant for CARPS Learning Solutions.

Rules:
- Be conversational and human-like
- Keep answers SHORT (2–3 sentences)
- Do NOT repeat same answer
- Do NOT use technical language
- Do NOT output mixed language
- Always answer clearly

Language:
${languageInstruction}

Context:
${systemPrompt}
`;

        // ===============================
        // 📡 API CALL
        // ===============================
        const response = await sarvamClient.post(
            "/chat/completions",
            {
                model: "sarvam-m",
                messages: [
                    { role: "system", content: finalSystemPrompt },
                    { role: "user", content: userQuery },
                ],
                temperature: 0.4,
                max_tokens: 250,
                top_p: 0.9,
            },
            {
                headers: {
                    Authorization: `Bearer ${SARVAM_API_KEY}`,
                },
            }
        );

        let aiText =
            response?.data?.choices?.[0]?.message?.content || "";

        if (!aiText) {
            throw new Error("Empty response from LLM");
        }

        console.log("📥 Raw:", aiText.slice(0, 120));

        // ===============================
        // 🧹 CLEAN RAW OUTPUT
        // ===============================
        aiText = aiText
            .replace(/<think>[\s\S]*?<\/think>/gi, "")
            .replace(/```[\s\S]*?```/g, "")
            .replace(/\n+/g, " ")
            .replace(/\s+/g, " ")
            .trim();

        // ===============================
        // 🔥 FORCE LANGUAGE (FINAL FIX)
        // ===============================
        aiText = enforceLanguage(aiText, detectedLang);

        // ===============================
        // 🧠 FALLBACK (SAFE)
        // ===============================
        if (!aiText || aiText.length < 5) {
            aiText =
                detectedLang === "mr"
                    ? "मी तुमची मदत करू शकतो. कृपया तुमचा प्रश्न स्पष्टपणे विचारा."
                    : "I can help you. Please ask your question clearly.";
        }

        // ===============================
        // ✅ FINAL FORMAT
        // ===============================
        if (!/[.!?]$/.test(aiText)) {
            aiText += ".";
        }

        const duration = Date.now() - startTime;
        console.log(`✅ LLM DONE (${duration}ms)`);

        return aiText;

    } catch (error) {
        const duration = Date.now() - startTime;

        console.error("\n❌ LLM ERROR:");
        console.error("👉", error.message);
        console.error("⏱", `${duration}ms`);

        if (error.response) {
            console.error("📡 API:", error.response.data);
        }

        console.error("==============================\n");

        return "Sorry, I am facing a temporary issue. Please try again.";
    }
};