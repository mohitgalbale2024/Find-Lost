import mongoose from "mongoose";

/**
 * A single Item document represents either a LOST or a FOUND report,
 * discriminated by the `type` field. Both share the same shape so the
 * matching engine can compare across the two collections transparently.
 */
const itemSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["lost", "found"], required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 4000 },
    category: { type: String, required: true, trim: true, index: true },
    brand: { type: String, default: "", trim: true },
    color: { type: String, default: "", trim: true },
    shape: { type: String, default: "", trim: true },
    distinguishingMarks: { type: String, default: "", trim: true },
    location: { type: String, required: true, trim: true },
    building: { type: String, default: "", trim: true },
    // Date the item was lost or found
    date: { type: Date, required: true },
    contactInfo: { type: String, default: "", trim: true },

    images: [
      {
        url: { type: String, required: true },
        publicId: { type: String, default: "" },
      },
    ],

    status: {
      type: String,
      enum: ["open", "matched", "claimed", "recovered", "closed"],
      default: "open",
      index: true,
    },

    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // AI-derived metadata. Never overwrites the user's original fields.
    ai: {
      attributes: {
        item_type: String,
        brand: String,
        color: String,
        material: String,
        shape: String,
        special_marks: String,
        category: String,
        contents: [String],
        synonyms: [String],
      },
      ocrText: { type: String, default: "" },
      visionSummary: { type: String, default: "" },
      processedAt: { type: Date },
      embeddedAt: { type: Date },
      embeddingVersion: { type: String, default: "" },
      embeddingFailed: { type: Boolean, default: false },
    },

    // Vector fields are written by the AI pipeline, not by clients.
    textEmbedding: { type: [Number], default: undefined, select: false },
    imageEmbedding: { type: [Number], default: undefined, select: false },
  },
  { timestamps: true }
);

itemSchema.index({ type: 1, status: 1, createdAt: -1 });
itemSchema.index({ title: "text", description: "text" });

/** Public representation: strips vectors and private contact details. */
itemSchema.methods.toPublicJSON = function toPublicJSON() {
  const obj = this.toObject({ virtuals: true });
  delete obj.textEmbedding;
  delete obj.imageEmbedding;
  delete obj.__v;
  return obj;
};

export default mongoose.model("Item", itemSchema);
