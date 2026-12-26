import { Router } from "express";
import Item from "../models/Item.js";
import Match from "../models/Match.js";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";

const router = Router();

/** Public, privacy-safe aggregate figures for the landing page. */
router.get("/", asyncHandler(async (_req, res) => {
  const [users, lost, found, matches, recovered, categoryAgg] = await Promise.all([
    User.countDocuments(),
    Item.countDocuments({ type: "lost" }),
    Item.countDocuments({ type: "found" }),
    Match.countDocuments(),
    Item.countDocuments({ status: "recovered" }),
    Item.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
  ]);

  res.json({
    success: true,
    data: {
      users,
      lostItems: lost,
      foundItems: found,
      matches,
      recovered,
      recoveryRate: matches > 0 ? Math.round((recovered / matches) * 100) : 0,
      categoryDistribution: categoryAgg.map((c) => ({ category: c._id, count: c.count })),
    },
  });
}));

export default router;
