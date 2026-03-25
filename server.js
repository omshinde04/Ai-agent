import dotenv from "dotenv";
dotenv.config(); // ✅ ALWAYS FIRST

import express from "express";
import cors from "cors";
import morgan from "morgan";

import askRoutes from "./routes/ask.routes.js";
import voiceRoutes from "./routes/voice.routes.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import { loadModel } from "./services/embedding.service.js";
import { buildVectorStore } from "./services/vectorStore.service.js";
import ttsRoutes from "./routes/tts.routes.js";

const app = express();

// ===============================
// 🔍 DEBUG ENV (SAFE PRINT)
// ===============================
const apiKey = process.env.SARVAM_API_KEY;

if (!apiKey) {
    console.error("❌ SARVAM_API_KEY is NOT set in .env");
} else {
    console.log("✅ API KEY LOADED:", apiKey.substring(0, 6) + "********");
}

// ===============================
// 🔐 GLOBAL SAFETY HANDLERS
// ===============================
process.on("unhandledRejection", (err) => {
    console.error("❌ Unhandled Rejection:", err);
});

process.on("uncaughtException", (err) => {
    console.error("❌ Uncaught Exception:", err);
});

// ===============================
// 🔧 MIDDLEWARE
// ===============================
app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

// ===============================
// 🛣 ROUTES
// ===============================
app.use("/api/ask", askRoutes);
app.use("/api/voice", voiceRoutes);
app.use("/api/tts", ttsRoutes);

// ===============================
// ❤️ HEALTH CHECK
// ===============================
app.get("/", (req, res) => {
    res.status(200).json({
        status: "OK",
        message: "🚀 Carps AI Assistant Server Running",
    });
});

// ===============================
// ❌ 404 HANDLER
// ===============================
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found",
    });
});

// ===============================
// 🔥 GLOBAL ERROR HANDLER
// ===============================
app.use(errorHandler);

// ===============================
// 🚀 START SERVER (ASYNC INIT)
// ===============================
const PORT = process.env.PORT || 5001;

const startServer = async () => {
    try {
        // 🔥 LOAD EMBEDDING MODEL (IMPORTANT)
        await loadModel();
        await buildVectorStore();
        const server = app.listen(PORT, "0.0.0.0", () => {
            console.log(`✅ Server running on http://localhost:${PORT}`);
        });

        // ===============================
        // 🛑 GRACEFUL SHUTDOWN
        // ===============================
        process.on("SIGINT", () => {
            console.log("🛑 SIGINT received. Shutting down...");
            server.close(() => {
                console.log("✅ Server closed");
                process.exit(0);
            });
        });

        process.on("SIGTERM", () => {
            console.log("🛑 SIGTERM received. Shutting down...");
            server.close(() => {
                console.log("✅ Server closed");
                process.exit(0);
            });
        });

    } catch (error) {
        console.error("❌ Failed to start server:", error.message);
        process.exit(1);
    }
};

startServer();