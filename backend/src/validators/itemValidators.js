import { body, query } from "express-validator";

const CATEGORIES = [
  "Electronics",
  "Bags",
  "Accessories",
  "ID Cards",
  "Keys",
  "Books",
  "Stationery",
  "Clothing",
  "Other",
];

export const createItemRules = (type) => [
  body("title").trim().isLength({ min: 3, max: 160 }).withMessage("Title must be 3-160 characters"),
  body("description")
    .trim()
    .isLength({ min: 5, max: 4000 })
    .withMessage("Description must be 5-4000 characters"),
  body("category")
    .trim()
    .isIn(CATEGORIES)
    .withMessage(`Category must be one of: ${CATEGORIES.join(", ")}`),
  body("location").trim().isLength({ min: 2, max: 200 }).withMessage("Location is required"),
  body("date").isISO8601().withMessage("A valid date is required"),
  body("brand").optional().trim().isLength({ max: 80 }),
  body("color").optional().trim().isLength({ max: 60 }),
  body("shape").optional().trim().isLength({ max: 60 }),
  body("distinguishingMarks").optional().trim().isLength({ max: 500 }),
  body("building").optional().trim().isLength({ max: 120 }),
  body("contactInfo").optional().trim().isLength({ max: 200 }),
  body("type")
    .optional()
    .custom((v) => v === type)
    .withMessage(`Type must be "${type}"`),
];

export const listItemRules = [
  query("page").optional().isInt({ min: 1 }).toInt(),
  query("limit").optional().isInt({ min: 1, max: 50 }).toInt(),
  query("category").optional().trim(),
  query("q").optional().trim().isLength({ max: 200 }),
  query("location").optional().trim(),
  query("status").optional().trim(),
];

export const CATEGORY_LIST = CATEGORIES;
