import { body } from "express-validator";

export const createClaimRules = [
  body("itemId").isMongoId().withMessage("A valid item id is required"),
  body("message").trim().isLength({ min: 10, max: 2000 }).withMessage("Message must be 10-2000 characters"),
  body("proofDetails").optional().trim().isLength({ max: 2000 }),
  body("matchId").optional().isMongoId(),
];

export const reviewClaimRules = [
  body("status").isIn(["approved", "rejected"]).withMessage("Status must be approved or rejected"),
  body("reviewNote").optional().trim().isLength({ max: 2000 }),
];
