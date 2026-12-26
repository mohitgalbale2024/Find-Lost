import Claim from "../models/Claim.js";
import Item from "../models/Item.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getPagination, paginated } from "../utils/pagination.js";
import { notify } from "../services/notificationService.js";

const ITEM_FIELDS = "title description category color location images status type reporter";

export const createClaim = asyncHandler(async (req, res) => {
  const { itemId, message, proofDetails, matchId } = req.body;

  const item = await Item.findById(itemId);
  if (!item) throw new AppError("Item not found", 404);
  if (item.type !== "found") throw new AppError("Claims can only be filed against found items", 400);
  if (item.status === "recovered" || item.status === "closed") {
    throw new AppError("This item has already been resolved", 400);
  }
  if (String(item.reporter) === String(req.user._id)) {
    throw new AppError("You cannot claim an item you reported", 400);
  }

  const existing = await Claim.findOne({ item: itemId, claimant: req.user._id });
  if (existing) throw new AppError("You already have a claim on this item", 409);

  const claim = await Claim.create({
    item: itemId,
    claimant: req.user._id,
    match: matchId || undefined,
    message,
    proofDetails: proofDetails || "",
  });

  // Notify the finder that a claim was submitted.
  await notify({
    user: item.reporter,
    type: "claim_submitted",
    title: "New ownership claim",
    message: `A claim was submitted for "${item.title}".`,
    link: "/claims",
    item: item._id,
    claim: claim._id,
  });

  res.status(201).json({ success: true, data: { claim } });
});

export const myClaims = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { claimant: req.user._id };

  const [claims, total] = await Promise.all([
    Claim.find(filter)
      .populate("item", ITEM_FIELDS)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Claim.countDocuments(filter),
  ]);
  res.json({ success: true, data: paginated(claims, total, { page, limit }) });
});

/** Claims filed against items owned by the current user (the finder's view). */
export const claimsOnMyItems = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const myItems = await Item.find({ reporter: req.user._id }).select("_id");
  const ids = myItems.map((i) => i._id);

  const filter = { item: { $in: ids } };
  const [claims, total] = await Promise.all([
    Claim.find(filter)
      .populate("item", ITEM_FIELDS)
      .populate("claimant", "name email department")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Claim.countDocuments(filter),
  ]);
  res.json({ success: true, data: paginated(claims, total, { page, limit }) });
});

export const getClaim = asyncHandler(async (req, res) => {
  const claim = await Claim.findById(req.params.id)
    .populate("item", ITEM_FIELDS)
    .populate("claimant", "name email department");
  if (!claim) throw new AppError("Claim not found", 404);

  const isClaimant = String(claim.claimant?._id || claim.claimant) === String(req.user._id);
  const isOwner = String(claim.item?.reporter) === String(req.user._id);
  if (!isClaimant && !isOwner && req.user.role !== "admin") {
    throw new AppError("You do not have access to this claim", 403);
  }
  res.json({ success: true, data: { claim } });
});

export default { createClaim, myClaims, claimsOnMyItems, getClaim };
