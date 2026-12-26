import mongoose from "mongoose";

/**
 * A claim of ownership submitted against a FOUND item (usually because an
 * AI match or manual search surfaced it). Admins approve/reject claims.
 */
const claimSchema = new mongoose.Schema(
  {
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: true,
      index: true,
    },
    claimant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    // Optional link to the match that triggered this claim
    match: { type: mongoose.Schema.Types.ObjectId, ref: "Match" },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    proofDetails: { type: String, default: "", trim: true, maxlength: 2000 },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewNote: { type: String, default: "", trim: true, maxlength: 2000 },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

// A user may only have one active claim per item.
claimSchema.index({ item: 1, claimant: 1 }, { unique: true });

export default mongoose.model("Claim", claimSchema);
