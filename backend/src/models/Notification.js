import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "match",
        "claim_submitted",
        "claim_approved",
        "claim_rejected",
        "item_status",
        "system",
      ],
      required: true,
    },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    // Optional deep-link target inside the frontend
    link: { type: String, default: "" },
    // Related entities for context
    item: { type: mongoose.Schema.Types.ObjectId, ref: "Item" },
    match: { type: mongoose.Schema.Types.ObjectId, ref: "Match" },
    claim: { type: mongoose.Schema.Types.ObjectId, ref: "Claim" },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model("Notification", notificationSchema);
