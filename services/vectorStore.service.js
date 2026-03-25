import { generateEmbedding } from "./embedding.service.js";
import { loadWebsiteContent } from "./context.service.js";

let vectorStore = [];

// ===============================
// 🧠 SPLIT INTO CHUNKS
// ===============================
const splitIntoChunks = (text, chunkSize = 300) => {
    const words = text.split(" ");
    const chunks = [];

    for (let i = 0; i < words.length; i += chunkSize) {
        chunks.push(words.slice(i, i + chunkSize).join(" "));
    }

    return chunks;
};

// ===============================
// 🚀 BUILD VECTOR STORE
// ===============================
export const buildVectorStore = async () => {
    console.log("📦 Building vector store...");

    const content = loadWebsiteContent();

    const chunks = splitIntoChunks(content);

    vectorStore = [];

    for (let i = 0; i < chunks.length; i++) {
        const embedding = await generateEmbedding(chunks[i]);

        vectorStore.push({
            text: chunks[i],
            embedding,
        });

        console.log(`✅ Chunk ${i + 1}/${chunks.length} embedded`);
    }

    console.log("🚀 Vector store ready");
};

// ===============================
// 🔍 COSINE SIMILARITY
// ===============================
const cosineSimilarity = (a, b) => {
    const dot = a.reduce((sum, val, i) => sum + val * b[i], 0);

    const magA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
    const magB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));

    return dot / (magA * magB);
};

// ===============================
// 🔎 SEARCH SIMILAR CHUNKS
// ===============================
export const searchSimilar = async (query, topK = 3) => {
    const queryEmbedding = await generateEmbedding(query);

    const scored = vectorStore.map((item) => ({
        text: item.text,
        score: cosineSimilarity(queryEmbedding, item.embedding),
    }));

    // sort highest first
    scored.sort((a, b) => b.score - a.score);

    return scored.slice(0, topK).map((item) => item.text);
};