import mongoose from "mongoose";

const linkSchema = new mongoose.Schema({
  url: { type: String, required: true },
  status: { type: String, default: "Unknown" },
  statusCode: { type: Number, default: null },
  source: { type: String, default: "" },
  error: { type: String, default: "" },
  checkedAt: { type: Date, default: Date.now }
}, { _id: false });

const scanSchema = new mongoose.Schema({
  targetUrl: { type: String, required: true },
  totalLinks: { type: Number, default: 0 },
  workingLinks: { type: Number, default: 0 },
  brokenLinks: { type: Number, default: 0 },
  health: { type: Number, default: 100 },
  durationSeconds: { type: Number, default: 0 },
  links: { type: [linkSchema], default: [] },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

export default mongoose.model("Scan", scanSchema);
