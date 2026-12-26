import Item from "../models/Item.js";
import Match from "../models/Match.js";
import Claim from "../models/Claim.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getPagination, paginated } from "../utils/pagination.js";
import * as cloudinary from "../services/cloudinaryService.js";
import { runItemAiPipeline } from "../services/itemPipeline.js";

/** Fire-and-forget AI pipeline; logs but never rejects. */
function kickoffAiPipeline(itemId) {
  setImmediate(() => {
    runItemAiPipeline(itemId).catch((err) =>
      console.warn(`[pipeline] unexpected failure for ${itemId}:`, err.message)
    );
  });
}

function buildListFilter(type, query) {
  const filter = { type };
  if (query.status && ["open", "matched", "claimed", "recovered", "closed"].includes(query.status)) {
    filter.status = query.status;
  }
  if (query.category) filter.category = query.category;
  if (query.location) filter.location = new RegExp(query.location, "i");
  if (query.brand) filter.brand = new RegExp(query.brand, "i");
  if (query.color) filter.color = new RegExp(query.color, "i");
  if (query.dateFrom || query.dateTo) {
    filter.date = {};
    if (query.dateFrom) filter.date.$gte = new Date(query.dateFrom);
    if (query.dateTo) filter.date.$lte = new Date(query.dateTo);
  }
  if (query.q) {
    const rx = new RegExp(query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ title: rx }, { description: rx }, { brand: rx }, { color: rx }, { location: rx }];
  }
  return filter;
}

export const createItem = (type) =>
  asyncHandler(async (req, res) => {
    const files = req.files || [];
    const uploaded = await cloudinary.uploadMany(files, {
      folder: `${process.env.CLOUDINARY_FOLDER || "find-lost-ai"}/${type}`,
    });

    const item = await Item.create({
      type,
      title: req.body.title,
      description: req.body.description,
      category: req.body.category,
      brand: req.body.brand || "",
      color: req.body.color || "",
      shape: req.body.shape || "",
      distinguishingMarks: req.body.distinguishingMarks || "",
      location: req.body.location,
      building: req.body.building || "",
      date: new Date(req.body.date),
      contactInfo: req.body.contactInfo || "",
      images: uploaded,
      reporter: req.user._id,
    });

    kickoffAiPipeline(item._id);

    res.status(201).json({ success: true, data: { item: item.toPublicJSON() } });
  });

export const listItems = (type) =>
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const filter = buildListFilter(type, req.query);

    const [items, total] = await Promise.all([
      Item.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Item.countDocuments(filter),
    ]);

    const cleaned = items.map(({ textEmbedding, imageEmbedding, __v, ...rest }) => rest);
    res.json({ success: true, data: paginated(cleaned, total, { page, limit }) });
  });

export const getItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id).populate("reporter", "name avatarUrl department");
  if (!item) throw new AppError("Item not found", 404);

  const canSeeContact =
    req.user &&
    (String(item.reporter?._id) === String(req.user._id) || req.user.role === "admin");

  const data = item.toPublicJSON();
  if (!canSeeContact) delete data.contactInfo;

  res.json({ success: true, data: { item: data } });
});

export const myItems = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { reporter: req.user._id };
  if (req.query.type) filter.type = req.query.type;

  const [items, total] = await Promise.all([
    Item.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Item.countDocuments(filter),
  ]);
  const cleaned = items.map(({ textEmbedding, imageEmbedding, __v, ...rest }) => rest);
  res.json({ success: true, data: paginated(cleaned, total, { page, limit }) });
});

export const updateItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) throw new AppError("Item not found", 404);
  if (String(item.reporter) !== String(req.user._id) && req.user.role !== "admin") {
    throw new AppError("You can only edit your own reports", 403);
  }

  const editable = [
    "title",
    "description",
    "category",
    "brand",
    "color",
    "shape",
    "distinguishingMarks",
    "location",
    "building",
    "contactInfo",
    "status",
  ];
  const contentChanged = ["title", "description", "category", "brand", "color", "shape", "distinguishingMarks", "location"].some(
    (f) => req.body[f] !== undefined && String(req.body[f]) !== String(item[f])
  );

  for (const field of editable) {
    if (req.body[field] !== undefined) item[field] = req.body[field];
  }
  if (req.body.date) item.date = new Date(req.body.date);

  // Append any newly uploaded images.
  const files = req.files || [];
  if (files.length) {
    const uploaded = await cloudinary.uploadMany(files, {
      folder: `${process.env.CLOUDINARY_FOLDER || "find-lost-ai"}/${item.type}`,
    });
    item.images.push(...uploaded);
  }

  await item.save();

  // Only re-embed / re-match when meaningful content changed.
  if (contentChanged || files.length) kickoffAiPipeline(item._id);

  res.json({ success: true, data: { item: item.toPublicJSON() } });
});

export const deleteItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) throw new AppError("Item not found", 404);
  if (String(item.reporter) !== String(req.user._id) && req.user.role !== "admin") {
    throw new AppError("You can only delete your own reports", 403);
  }

  await Promise.all([
    ...item.images.map((img) => cloudinary.destroyImage(img.publicId)),
    Match.deleteMany({ $or: [{ lostItem: item._id }, { foundItem: item._id }] }),
    Claim.deleteMany({ item: item._id }),
  ]);

  await item.deleteOne();
  res.json({ success: true, data: { message: "Item deleted" } });
});

/** Matches relevant to one item, visible to its owner or an admin. */
export const getItemMatches = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) throw new AppError("Item not found", 404);
  if (String(item.reporter) !== String(req.user._id) && req.user.role !== "admin") {
    throw new AppError("You can only view matches for your own reports", 403);
  }

  const matches = await Match.find({ $or: [{ lostItem: item._id }, { foundItem: item._id }] })
    .populate("lostItem", "title category color location images date type status")
    .populate("foundItem", "title category color location images date type status")
    .sort({ score: -1 })
    .limit(20)
    .lean();

  res.json({ success: true, data: { matches } });
});

export default {
  createItem,
  listItems,
  getItem,
  myItems,
  updateItem,
  deleteItem,
  getItemMatches,
};
