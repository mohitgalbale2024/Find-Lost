import { Router } from "express";
import env from "../config/env.js";
import * as ai from "../services/aiClient.js";
import cloudinary from "../services/cloudinaryService.js";
import mongoose from "mongoose";

const router = Router();

router.get("/", async (_req, res) => {
  const dbState = ["disconnected", "connected", "connecting", "disconnecting"][
    mongoose.connection.readyState
  ];

  let aiOk = false;
  let aiDetail = "unreachable";
  try {
    const h = await ai.health();
    aiOk = true;
    aiDetail = h.status || "ok";
  } catch (err) {
    aiDetail = err.message;
  }

  res.json({
    success: true,
    data: {
      status: "up",
      env: env.nodeEnv,
      database: dbState,
      aiService: { reachable: aiOk, detail: aiDetail },
      cloudinary: { configured: cloudinary.isConfigured() },
      time: new Date().toISOString(),
    },
  });
});

export default router;
