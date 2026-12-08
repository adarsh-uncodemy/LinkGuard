import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import Scan from "./models/Scan.js";
import { scanWebsite } from "./utils/scanner.js";

const app = express();
const PORT = process.env.PORT || 5000;
const memoryScans = [];

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "20kb" }));
app.use("/api", rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: true, legacyHeaders: false }));

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "LinkGuard API" }));

app.post("/api/scan", async (req, res) => {
  const { url } = req.body || {};
  if (typeof url !== "string" || !url.trim()) return res.status(400).json({ message: "Please provide a website URL." });
  let normalized = url.trim();
  if (!/^https?:\/\//i.test(normalized)) normalized = `https://${normalized}`;
  try {
    const report = await scanWebsite(normalized);
    let saved;
    if (mongoose.connection.readyState === 1) saved = await Scan.create(report);
    else {
      saved = { ...report, _id: `local-${Date.now()}`, createdAt: new Date().toISOString() };
      memoryScans.unshift(saved);
      if (memoryScans.length > 30) memoryScans.pop();
    }
    return res.status(201).json(saved);
  } catch (error) {
    return res.status(400).json({ message: error.message || "Unable to scan this website." });
  }
});

app.get("/api/scans", async (_req, res) => {
  try {
    const scans = mongoose.connection.readyState === 1
      ? await Scan.find().sort({ createdAt: -1 }).limit(30).select("-links")
      : memoryScans.map(({ links, ...summary }) => summary);
    res.json(scans);
  } catch { res.status(500).json({ message: "Could not load scan history." }); }
});

app.get("/api/scans/:id", async (req, res) => {
  try {
    let scan;
    if (mongoose.connection.readyState === 1 && mongoose.isValidObjectId(req.params.id)) scan = await Scan.findById(req.params.id);
    else scan = memoryScans.find(s => s._id === req.params.id);
    if (!scan) return res.status(404).json({ message: "Scan report not found." });
    res.json(scan);
  } catch { res.status(500).json({ message: "Could not load scan report." }); }
});

if (process.env.MONGO_URI) {
  mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("MongoDB connected"))
    .catch(err => console.error("MongoDB connection failed; using temporary in-memory history:", err.message));
}

app.listen(PORT, () => console.log(`LinkGuard API running at http://localhost:${PORT}`));
