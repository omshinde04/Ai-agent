import fs from "fs";

export const loadWebsiteContent = () => {
    try {
        const raw = fs.readFileSync("./data/websiteContent.json");
        const data = JSON.parse(raw);

        return data.content || "";
    } catch (error) {
        console.error("❌ Error loading content:", error.message);
        return "";
    }
};