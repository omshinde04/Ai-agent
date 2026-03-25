import axios from "axios";
import * as cheerio from "cheerio";
import fs from "fs";

const BASE_URL = "https://carpsindia.com";

export const scrapeWebsite = async () => {
    try {
        console.log("🌐 Scraping website...");

        const { data } = await axios.get(BASE_URL);

        const $ = cheerio.load(data);

        let content = "";

        // Extract useful text
        $("h1, h2, h3, p, li").each((i, el) => {
            const text = $(el).text().trim();
            if (text.length > 30) {
                content += text + "\n";
            }
        });

        // Clean text
        content = content
            .replace(/\s+/g, " ")
            .replace(/\n+/g, "\n")
            .trim();

        // Save to file
        fs.writeFileSync(
            "./data/websiteContent.json",
            JSON.stringify({ content }, null, 2)
        );

        console.log("✅ Website content saved");

        return content;

    } catch (error) {
        console.error("❌ Scraping error:", error.message);
        return "";
    }
};