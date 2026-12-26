import mongoose from "mongoose";

/**
 * A potential AI-generated pairing between a LOST item and a FOUND item.
 * Stores each modality score separately so the UI can explain the match.
 */
const matchSchema = new mongoose.Schema(
  {
    lostItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: true,
      index: true,
    },
    foundItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: true,
      index: true,
    },
    // Overall 0..100 hybrid score
    score: { type: Number, required: true, min: 0, max: 100 },
    textScore: { type: Number, default: 0, min: 0, max: 100 },
    imageScore: { type: Number, default: 0, min: 0, max: 100 },
    attributeScore: { type: Number, default: 0, min: 0, max: 100 },
    // Which signals contributed (used to explain the match in the UI)
    breakdown: {
      categoryMatch: Boolean,
      colorMatch: Boolean,
      brandMatch: Boolean,
      locationMatch: Boolean,
      dateProximity: Number,
      weights: {
        text: Number,
        image: Number,
        attribute: Number,
      },
    },
    matchedAttributes: [{ type: String }],
    reason: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "confirmed"],
      default: "pending",
      index: true,
    },
    // Sequencing guard so we never process the same pair twice.
    pairKey: { type: String, required: true, unique: true, index: true },
    notifiedAt: { type: Date },
  },
  { timestamps: true }
);

matchSchema.index({ score: -1 });
matchSchema.index({ createdAt: -1 });

export default mongoose.model("Match", matchSchema);
