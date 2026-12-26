import Match from "../models/Match.js";
import Item from "../models/Item.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getPagination, paginated } from "../utils/pagination.js";
import { runMatchingForItem } from "../services/matchingEngine.js";

const POPULATE = [
  { path: "lostItem", select: "title description category brand color shape distinguishingMarks location building date images status type reporter ai" },
  { path: "foundItem", select: "title description category brand color shape distinguishingMarks location building date images status type reporter ai" },
];

/** Matches that involve an item owned by the current user. */
export const myMatches = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const myItems = await Item.find({ reporter: req.user._id }).select("_id");
  const ids = myItems.map((i) => i._id);

  const filter = { $or: [{ lostItem: { $in: ids } }, { foundItem: { $in: ids } }] };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.minScore) filter.score = { $gte: Number(req.query.minScore) };

  const [matches, total] = await Promise.all([
    Match.find(filter).populate(POPULATE).sort({ score: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
    Match.countDocuments(filter),
  ]);

  res.json({ success: true, data: paginated(matches, total, { page, limit }) });
});

export const getMatch = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.id).populate(POPULATE);
  if (!match) throw new AppError("Match not found", 404);

  const lostReporter = String(match.lostItem?.reporter?._id || match.lostItem?.reporter);
  const foundReporter = String(match.foundItem?.reporter?._id || match.foundItem?.reporter);
  const uid = String(req.user._id);
  if (uid !== lostReporter && uid !== foundReporter && req.user.role !== "admin") {
    throw new AppError("You do not have access to this match", 403);
  }

  res.json({ success: true, data: { match } });
});

export const updateMatchStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!["accepted", "rejected", "pending", "confirmed"].includes(status)) {
    throw new AppError("Invalid match status", 422);
  }

  const match = await Match.findById(req.params.id);
  if (!match) throw new AppError("Match not found", 404);

  match.status = status;
  await match.save();
  res.json({ success: true, data: { match } });
});

/**
 * Re-run the AI matching pipeline for one of the current user's items.
 * Exposed so a user can trigger a fresh search on demand.
 */
export const rematchItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.itemId);
  if (!item) throw new AppError("Item not found", 404);
  if (String(item.reporter) !== String(req.user._id) && req.user.role !== "admin") {
    throw new AppError("You can only rematch your own reports", 403);
  }

  const report = await runMatchingForItem(item);
  res.json({
    success: true,
    data: { created: report.created, updated: report.updated, scanned: report.matches.length },
  });
});

export default { myMatches, getMatch, updateMatchStatus, rematchItem };
