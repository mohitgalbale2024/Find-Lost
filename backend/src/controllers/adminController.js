import User from "../models/User.js";
import Item from "../models/Item.js";
import Match from "../models/Match.js";
import Claim from "../models/Claim.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getPagination, paginated } from "../utils/pagination.js";
import { notify } from "../services/notificationService.js";

const DAY = 24 * 60 * 60 * 1000;

/** Real aggregates from the database — no fabricated numbers. */
export const getStats = asyncHandler(async (_req, res) => {
  const since7 = new Date(Date.now() - 7 * DAY);
  const since30 = new Date(Date.now() - 30 * DAY);

  const [
    totalUsers,
    totalLost,
    totalFound,
    totalMatches,
    recovered,
    pendingClaims,
    resolvedClaims,
    newUsers7,
    newReports7,
    categoryAgg,
    dailyReports,
    matchScoreAgg,
  ] = await Promise.all([
    User.countDocuments(),
    Item.countDocuments({ type: "lost" }),
    Item.countDocuments({ type: "found" }),
    Match.countDocuments(),
    Item.countDocuments({ status: "recovered" }),
    Claim.countDocuments({ status: "pending" }),
    Claim.countDocuments({ status: { $in: ["approved", "rejected"] } }),
    User.countDocuments({ createdAt: { $gte: since7 } }),
    Item.countDocuments({ createdAt: { $gte: since7 } }),
    Item.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Item.aggregate([
      { $match: { createdAt: { $gte: since30 } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          lost: { $sum: { $cond: [{ $eq: ["$type", "lost"] }, 1, 0] } },
          found: { $sum: { $cond: [{ $eq: ["$type", "found"] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Match.aggregate([{ $group: { _id: null, avgScore: { $avg: "$score" } } }]),
  ]);

  const recoveryRate = totalMatches > 0 ? Math.round((recovered / totalMatches) * 100) : 0;

  res.json({
    success: true,
    data: {
      totals: {
        users: totalUsers,
        lostItems: totalLost,
        foundItems: totalFound,
        matches: totalMatches,
        recovered,
        pendingClaims,
        resolvedClaims,
        recoveryRate,
      },
      recent: { newUsers7, newReports7 },
      categoryDistribution: categoryAgg.map((c) => ({ category: c._id, count: c.count })),
      dailyReports: dailyReports.map((d) => ({ date: d._id, lost: d.lost, found: d.found })),
      avgMatchScore: Math.round(matchScoreAgg[0]?.avgScore || 0),
    },
  });
});

export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 20 });
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.q) filter.$or = [{ name: new RegExp(req.query.q, "i") }, { email: new RegExp(req.query.q, "i") }];

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  res.json({ success: true, data: paginated(users, total, { page, limit }) });
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError("User not found", 404);
  if (String(user._id) === String(req.user._id) && req.body.role && req.body.role !== "admin") {
    throw new AppError("You cannot remove your own admin role", 400);
  }
  if (req.body.role && ["user", "admin"].includes(req.body.role)) user.role = req.body.role;
  if (typeof req.body.isActive === "boolean") user.isActive = req.body.isActive;
  await user.save();
  res.json({ success: true, data: { user } });
});

export const listReports = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 20 });
  const filter = {};
  if (req.query.type) filter.type = req.query.type;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.category) filter.category = req.query.category;

  const [items, total] = await Promise.all([
    Item.find(filter)
      .populate("reporter", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Item.countDocuments(filter),
  ]);
  const cleaned = items.map(({ textEmbedding, imageEmbedding, __v, ...rest }) => rest);
  res.json({ success: true, data: paginated(cleaned, total, { page, limit }) });
});

export const listClaims = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 20 });
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const [claims, total] = await Promise.all([
    Claim.find(filter)
      .populate("item", "title category color images status type reporter")
      .populate("claimant", "name email department")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Claim.countDocuments(filter),
  ]);
  res.json({ success: true, data: paginated(claims, total, { page, limit }) });
});

export const reviewClaim = asyncHandler(async (req, res) => {
  const { status, reviewNote } = req.body;
  const claim = await Claim.findById(req.params.id).populate("item", "title reporter status");
  if (!claim) throw new AppError("Claim not found", 404);
  if (claim.status !== "pending") throw new AppError("This claim has already been reviewed", 400);

  claim.status = status;
  claim.reviewNote = reviewNote || "";
  claim.reviewedBy = req.user._id;
  claim.reviewedAt = new Date();
  await claim.save();

  // On approval, mark the item recovered and reject competing claims.
  if (status === "approved" && claim.item) {
    await Item.updateOne({ _id: claim.item._id }, { $set: { status: "recovered" } });
    await Claim.updateMany(
      { item: claim.item._id, status: "pending", _id: { $ne: claim._id } },
      { $set: { status: "rejected", reviewNote: "Another claim was approved.", reviewedAt: new Date(), reviewedBy: req.user._id } }
    );
  }

  await notify({
    user: claim.claimant,
    type: status === "approved" ? "claim_approved" : "claim_rejected",
    title: status === "approved" ? "Claim approved" : "Claim rejected",
    message:
      status === "approved"
        ? `Your claim for "${claim.item?.title}" was approved.`
        : `Your claim for "${claim.item?.title}" was rejected.`,
    link: "/claims",
    claim: claim._id,
    item: claim.item?._id,
  });

  res.json({ success: true, data: { claim } });
});

export default {
  getStats,
  listUsers,
  updateUser,
  listReports,
  listClaims,
  reviewClaim,
};
