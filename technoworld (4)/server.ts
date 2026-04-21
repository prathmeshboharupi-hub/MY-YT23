import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // --- YouTube Proxy API ---
  app.get("/api/youtube/channel", async (req, res) => {
    const handle = req.query.handle;
    const key = process.env.YOUTUBE_API_KEY || "AIzaSyA7R1nlgZBVyfjk3o9b0VM41f1E04Oho_k";

    try {
      const response = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=statistics,snippet&forHandle=${handle}&key=${key}`);
      const data = await response.json();
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: "Failed to reach YouTube API" });
    }
  });

  app.get("/api/youtube/videos", async (req, res) => {
    const { channelId, order, maxResults, type, videoDuration, q } = req.query;
    const key = process.env.YOUTUBE_API_KEY || "AIzaSyA7R1nlgZBVyfjk3o9b0VM41f1E04Oho_k";

    let url = `https://www.googleapis.com/youtube/v3/search?key=${key}&channelId=${channelId}&part=snippet,id&order=${order || 'date'}&maxResults=${maxResults || 50}&type=${type || 'video'}`;
    if (videoDuration) url += `&videoDuration=${videoDuration}`;
    if (q) url += `&q=${encodeURIComponent(q as string)}`;

    try {
      const response = await fetch(url);
      const data = await response.json();
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch videos" });
    }
  });

  app.get("/api/youtube/video-details", async (req, res) => {
    const { ids } = req.query;
    const key = process.env.YOUTUBE_API_KEY || "AIzaSyA7R1nlgZBVyfjk3o9b0VM41f1E04Oho_k";

    try {
      const response = await fetch(`https://www.googleapis.com/youtube/v3/videos?key=${key}&id=${ids}&part=contentDetails,statistics`);
      const data = await response.json();
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch details" });
    }
  });

  // --- Production vs Development ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Nexus Proxy Server active at http://localhost:${PORT}`);
  });
}

startServer();
