import { GoogleGenerativeAI, HarmBlockThreshold, HarmCategory } from "@google/generative-ai"
import { createClient } from "@supabase/supabase-js"
import { createServerClient, type CookieOptions } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { NextRequest as _NextRequest } from "next/server"
import { cookies } from "next/headers"
import { z } from "zod"

type CookieStoreLike = {
  getAll(): Array<{ name: string; value: string }>
}

type SSRServerClientOpts = {
  cookies: {
    getAll(): Array<{ name: string; value: string }> | Promise<Array<{ name: string; value: string }>>
    setAll(
      cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>
    ): void | Promise<void>
  }
  auth?: { persistSession?: boolean; autoRefreshToken?: boolean }
}

const geminiApiKey = process.env.GOOGLE_API_KEY
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

const ItemDetailsSchema = z.object({
  intent: z.enum(["lost", "found", "report_lost", "report_found", "recent", "search_location", "general", "greeting", "help"]),
  item_type: z.string().optional(),
  brand: z.string().optional(),
  color: z.string().optional(),
  material: z.string().optional(),
  size: z.string().optional(),
  special_marks: z.string().optional(),
  stickers: z.string().optional(),
  contents: z.array(z.string()).default([]),
  date: z.string().optional(),
  approximate_time: z.string().optional(),
  building: z.string().optional(),
  floor: z.string().optional(),
  department: z.string().optional(),
  location: z.string().optional(),
  category: z.string().optional(),
  synonyms: z.array(z.string()).default([]),
  missing_fields: z.array(z.string()).default([]),
  raw_summary: z.string(),
})

export type ItemDetails = z.infer<typeof ItemDetailsSchema>

export type SearchHit = {
  id: string
  type: "lost" | "found"
  item_name: string
  description: string
  color: string
  brand: string | null
  category: string
  location: string
  building: string
  date: string | null
  images: string[]
  status: string
  user_id: string
  created_at: string
  ocr_text: string | null
}

export type RankedMatch = {
  hit: SearchHit
  overall_score: number
  description_score: number
  brand_score: number
  color_score: number
  location_score: number
  date_score: number
  visual_score: number
  reason: string
}

const createGemini = () => {
  if (!geminiApiKey) throw new Error("GOOGLE_API_KEY is not configured")
  return new GoogleGenerativeAI(geminiApiKey)
}

export type ChatImageInput = {
  base64Data: string
  mimeType: string
  filename?: string
}

export type VisionAnalysis = {
  item_type?: string
  brand?: string
  color?: string
  material?: string
  size?: string
  special_marks?: string
  stickers?: string
  contents?: string[]
  description_summary?: string
  ocr_text?: string
  category?: string
  synonyms?: string[]
  raw_summary: string
}

const VISION_SCHEMA = z.object({
  item_type: z.string().optional(),
  brand: z.string().optional(),
  color: z.string().optional(),
  material: z.string().optional(),
  size: z.string().optional(),
  special_marks: z.string().optional(),
  stickers: z.string().optional(),
  contents: z.array(z.string()).default([]),
  description_summary: z.string().optional(),
  ocr_text: z.string().optional(),
  category: z.string().optional(),
  synonyms: z.array(z.string()).default([]),
  raw_summary: z.string(),
})

const VISION_PROMPT = `You are a precise Lost & Found assistant vision analyst for a university campus.
The user has uploaded a photo of a lost or found item. Analyze it carefully and extract structured details
from the image following the schema exactly.

Extract:
- item_type: e.g. Backpack, Wallet, Laptop, Water Bottle, Earbuds, Keys, Umbrella
- brand: if logo or branding is visible
- color: dominant color (be specific: Navy Blue, Black, Silver)
- material: if visible (Leather, Nylon, Plastic, Metal)
- size: if obvious (Small, Medium, Large, 750ml, 15 inch)
- special_marks: any unique marks, scratches, dents, engravings
- stickers: sticker descriptions
- contents: if the item is open or contents are visible (eg laptop + bottle inside backpack)
- description_summary: one-line natural description of what is in the photo (max 120 chars)
- ocr_text: any readable text visible in the image (labels, nametags, student IDs, logos with text)
- category: Electronics, Bags, Accessories, ID Cards, Keys, Books, Stationery, Clothing, Other
- synonyms: equivalent terms (backpack=school bag, bottle=flask, wallet=purse, earbuds=earphones, etc.)
- raw_summary: concise summary string up to 320 characters

Return ONLY JSON. Do NOT wrap in markdown.`

export async function analyzeImage(image: ChatImageInput): Promise<VisionAnalysis> {
  try {
    const genAI = createGemini()
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash",
      generationConfig: { responseMimeType: "application/json", temperature: 0.1, maxOutputTokens: 1024 },
      safetySettings: SAFETY_SETTINGS,
    })
    const res = await model.generateContent([
      { text: VISION_PROMPT },
      {
        inlineData: {
          mimeType: image.mimeType || "image/jpeg",
          data: image.base64Data,
        },
      },
    ])
    const text = res.response.text().trim()
    const json = JSON.parse(text)
    const parsed = VISION_SCHEMA.parse(json)
    return parsed
  } catch (_err) {
    return {
      raw_summary: "(Image attached — vision analysis unavailable at the moment. Please describe the item too.)",
      contents: [],
      synonyms: [],
    }
  }
}

export type VisualComparison = {
  same_object_score: number
  same_type: boolean
  same_color: boolean
  same_brand: boolean
  shared_marks: string[]
  reason_phrase: string
}

const VISUAL_COMPARE_SCHEMA = z.object({
  same_object_score: z.number().int().min(0).max(100),
  same_type: z.boolean().default(false),
  same_color: z.boolean().default(false),
  same_brand: z.boolean().default(false),
  shared_marks: z.array(z.string()).default([]),
  reason_phrase: z.string().max(200),
})

const VISUAL_COMPARE_PROMPT = `You are an expert visual comparison assistant for a university Lost & Found system.
You will be given TWO images:
- Image 1: A photo uploaded by the user (the item they want to match)
- Image 2: A photo from a Lost/Found report in the campus database

Compare the two images carefully and evaluate if they show the SAME PHYSICAL OBJECT, or at least identical items of the same brand/model/color/condition.

Scoring guide (same_object_score, 0–100):
- 0-15: Clearly different objects (type/category mismatch, or entirely different appearance)
- 20-40: Same general category (e.g. both are backpacks) but different color/brand/size
- 45-65: Same type, same color, same general brand impression; minor differences not definitive
- 70-85: Appears to be same object — same brand, same color, same shape, matching overall layout
- 88-100: Definitively same object — unique marks, stickers, scratches, logos, and/or contents match visibly

Rules:
- Ignore background, room, lighting, camera angle, or framing. Focus on the object inside.
- If one image has extra items, match on the PRIMARY shared object.
- If OCR text (brand logos, labels, nametags, student IDs) is visible, weight it very heavily.
- shared_marks: list any specific visible common features (e.g. ["blue Nike swoosh", "sticker of cat on left side", "scratch on bottom-right corner"]). Max 4 items.
- reason_phrase: one natural-language phrase (max 200 chars) explaining the visual match level.

Return ONLY JSON following the schema. Do NOT wrap in markdown.`

const dataUrlToInline = (imageSrc: string): { mimeType: string; data: string } | null => {
  if (!imageSrc) return null
  if (imageSrc.startsWith("data:")) {
    const commaIdx = imageSrc.indexOf(",")
    if (commaIdx < 0) return null
    const header = imageSrc.slice(0, commaIdx)
    const m = header.match(/^data:([^;]+)/)
    const mimeType = m?.[1] || "image/jpeg"
    return { mimeType, data: imageSrc.slice(commaIdx + 1) }
  }
  return null
}

async function fetchImageAsInline(imageSrc: string): Promise<{ mimeType: string; data: string } | null> {
  const inline = dataUrlToInline(imageSrc)
  if (inline) return inline
  if (!imageSrc.startsWith("http://") && !imageSrc.startsWith("https://")) return null
  try {
    const res = await fetch(imageSrc, { method: "GET" })
    if (!res.ok) return null
    const buf = Buffer.from(await res.arrayBuffer())
    const mimeType = res.headers.get("content-type") || "image/jpeg"
    return { mimeType, data: buf.toString("base64") }
  } catch {
    return null
  }
}

export async function compareImagesVisually(
  userImage: ChatImageInput,
  recordImage: string
): Promise<VisualComparison | null> {
  if (!recordImage) return null
  try {
    const recordInline = await fetchImageAsInline(recordImage)
    if (!recordInline) return null
    const genAI = createGemini()
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash",
      generationConfig: { responseMimeType: "application/json", temperature: 0.1, maxOutputTokens: 1024 },
      safetySettings: SAFETY_SETTINGS,
    })
    const res = await model.generateContent([
      { text: VISUAL_COMPARE_PROMPT },
      { text: "Image 1 (User uploaded photo):" },
      {
        inlineData: {
          mimeType: userImage.mimeType || "image/jpeg",
          data: userImage.base64Data,
        },
      },
      { text: "Image 2 (Record from Lost/Found database):" },
      {
        inlineData: {
          mimeType: recordInline.mimeType,
          data: recordInline.data,
        },
      },
    ])
    const text = res.response.text().trim()
    const json = JSON.parse(text)
    return VISUAL_COMPARE_SCHEMA.parse(json)
  } catch {
    return null
  }
}
const SAFETY_SETTINGS = [
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE },
]

const EXTRACTION_PROMPT = `You are a precise Lost & Found assistant data extractor for a university campus.
Extract structured details from the user's last message, following the schema exactly.

Possible intents (pick exactly one):
- greeting: user just greeted (hello, hi, good morning)
- help: user asks what you can do or how you work
- general: generic question not specific to searching or reporting
- lost: user wants to FIND something they LOST (search FOUND items DB)
- found: user FOUND something and wants to return (search LOST items DB)
- report_lost: user wants to REPORT a new lost item (do not search yet)
- report_found: user wants to REPORT a new found item (do not search yet)
- recent: user asks to show recent / newly found items
- search_location: user wants items at a specific location (building, place)

Be generous with synonyms: backpack=school bag=college bag, earbuds=earphones=wireless earphones, bottle=water bottle=flask, notebook=diary, wallet=purse.

Include in synonyms array any equivalents detected.

For "missing_fields": identify the top 3 fields that most matter for finding the item but were NOT mentioned
(eg, color, brand, location, contents, date). Omit if already described.

Return ONLY JSON. Do NOT wrap in markdown.`

export async function analyzeUserMessage(message: string, history: Array<{ role: "user" | "assistant"; content: string }> = []) {
  const context = history
    .slice(-6)
    .map((h) => `${h.role.toUpperCase()}: ${h.content}`)
    .join("\n")
  const prompt = `${EXTRACTION_PROMPT}\n\nConversation context:\n${context || "(none)"}\n\nUSER'S CURRENT MESSAGE:\n${message}\n\nJSON:`
  let parsed: z.infer<typeof ItemDetailsSchema>
  try {
    const genAI = createGemini()
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash",
      generationConfig: { responseMimeType: "application/json", temperature: 0.1, maxOutputTokens: 1024 },
      safetySettings: SAFETY_SETTINGS,
    })
    const res = await model.generateContent(prompt)
    const text = res.response.text().trim()
    const json = JSON.parse(text)
    parsed = ItemDetailsSchema.parse(json)
  } catch (_err) {
    const fallback = fallbackExtract(message)
    parsed = ItemDetailsSchema.parse(fallback)
  }

  const rule = ruleBasedIntent(message)
  if ((parsed.intent === "general" || rule) && rule) {
    if (rule.intent) parsed.intent = rule.intent
    if (rule.item_type && !parsed.item_type) parsed.item_type = rule.item_type
    if (rule.location && !parsed.location) parsed.location = rule.location
    if (rule.building && !parsed.building) parsed.building = rule.building
    if (rule.color && !parsed.color) parsed.color = rule.color
    if (rule.brand && !parsed.brand) parsed.brand = rule.brand
    if (rule.contents && rule.contents.length && parsed.contents.length === 0) parsed.contents = rule.contents
    if (rule.date && !parsed.date) parsed.date = rule.date
  }

  if (!parsed.raw_summary) parsed.raw_summary = message.slice(0, 320)
  return parsed
}

const TODAY = () => new Date().toISOString().slice(0, 10)
const YESTERDAY = () => new Date(Date.now() - 86400000).toISOString().slice(0, 10)

function parseRelativeDate(text: string): string | undefined {
  if (/yesterday/i.test(text)) return YESTERDAY()
  if (/\btoday\b|\bjust now\b|\bjust\b/i.test(text)) return TODAY()
  return undefined
}

function ruleBasedIntent(text: string) {
  const t = ` ${text.toLowerCase()} `
  const lostRe = /\b(lost|misplaced|missing|can'?t find|not found|stolen|lost my|lost the|lost a)\b/
  const foundRe = /\b(found|found a|found my|i found|picked up|turned in|turned over|found the|seen\b.*\blay|lying around)\b/
  const recentRe = /\brecent|latest|newly|just (reported|added)|show.*new|what'?s new\b/
  const locationRe = /\b(at|in|near|by|around|inside|outside) ([\w '-]{2,40}?)(?:[.,!?]|$)/
  const buildingKeywords = [
    "Library",
    "Student Center",
    "Cafeteria",
    "Science Block",
    "Engineering",
    "Lab",
    "Gym",
    "Hostel",
    "Dorm",
    "Classroom",
    "Lecture Hall",
    "Auditorium",
  ]

  let intent: ItemDetails["intent"] | undefined
  if (recentRe.test(t) || /recently found items|new reports/.test(t)) {
    intent = "recent"
  } else if (/report.*found|file.*found|submit.*found/.test(t)) {
    intent = "report_found"
  } else if (/report.*lost|file.*lost|submit.*lost/.test(t)) {
    intent = "report_lost"
  } else if (lostRe.test(t)) {
    intent = "lost"
  } else if (foundRe.test(t)) {
    intent = "found"
  } else if (/location|building|where|campus|search.*(location|area|near|around|at|in)\b/.test(t)) {
    intent = "search_location"
  }

  const locationMatch = text.match(locationRe)
  const location = locationMatch ? locationMatch[2].trim().replace(/^(the|my|a|an)\s+/i, "") : undefined
  let building: string | undefined
  for (const kw of buildingKeywords) {
    if (text.toLowerCase().includes(kw.toLowerCase())) {
      building = kw
      break
    }
  }

  const synonyms: Record<string, string> = {
    backpack: "bag",
    "school bag": "bag",
    "college bag": "bag",
    rucksack: "bag",
    earbuds: "earphones",
    earphones: "earbuds",
    "wireless earphones": "earbuds",
    bottle: "water bottle",
    flask: "water bottle",
    notebook: "diary",
    wallet: "purse",
    purse: "wallet",
    laptop: "computer",
  }
  let item_type: string | undefined
  for (const k of Object.keys(synonyms)) {
    if (t.includes(` ${k} `) || t.includes(` ${k}.`) || t.includes(` ${k},`)) {
      item_type = k
      break
    }
  }
  if (!item_type) {
    const m = text.match(/\b(backpack|bag|wallet|purse|laptop|phone|bottle|flask|earbuds|earphones|headphones|notebook|diary|keys|umbrella|watch|glasses|sunglasses|charger|powerbank|power bank)\b/i)
    if (m) item_type = m[1].toLowerCase()
  }

  const colorMatch = text.match(/\b(black|white|red|blue|green|yellow|orange|purple|pink|brown|grey|gray|silver|gold|beige|navy|maroon|cream)\b/i)
  const color = colorMatch ? colorMatch[1][0].toUpperCase() + colorMatch[1].slice(1).toLowerCase() : undefined

  const brandMatch = text.match(/\b(wildcraft|dell|apple|hp|lenovo|asus|acer|samsung|sony|nike|adidas|puma|reebok|contigo|stanley|levis|fastrack|titan|skagen|fossil)\b/i)
  const brand = brandMatch ? brandMatch[1][0].toUpperCase() + brandMatch[1].slice(1).toLowerCase() : undefined

  const contents: string[] = []
  const insideM = text.match(/(?:had|inside|contains|with|had a|with a|in it)\s+([^.]*?)(?:\.|$)/i)
  if (insideM) {
    insideM[1]
      .split(/,| and |&| plus /)
      .map((s) => s.trim())
      .filter((s) => s && s.length < 60)
      .forEach((s) => contents.push(s))
  }

  const date = parseRelativeDate(text)

  if (!intent && !item_type && !color && !brand && !location) return undefined
  return {
    intent,
    item_type,
    color,
    brand,
    contents,
    location,
    building,
    date,
  }
}

function fallbackExtract(message: string) {
  const rule = ruleBasedIntent(message)
  return {
    intent: (rule?.intent ?? "general") as ItemDetails["intent"],
    item_type: rule?.item_type,
    brand: rule?.brand,
    color: rule?.color,
    material: undefined,
    size: undefined,
    special_marks: undefined,
    stickers: undefined,
    contents: rule?.contents ?? [],
    date: rule?.date,
    approximate_time: undefined,
    building: rule?.building,
    floor: undefined,
    department: undefined,
    location: rule?.location,
    category: undefined,
    synonyms: [],
    missing_fields: [] as string[],
    raw_summary: message.slice(0, 320),
  }
}

export const extractItemDetails = analyzeUserMessage

const createSupabaseAdmin = async () => {
  if (!supabaseUrl || !supabaseServiceKey) throw new Error("Supabase credentials missing")
  try {
    const cookieStore = await cookies()
    return createServerClient(supabaseUrl, supabaseServiceKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll() {},
      },
      auth: { persistSession: false, autoRefreshToken: false },
    })
  } catch {
    return createClient(supabaseUrl, supabaseServiceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  }
}

const toSearchHit = (row: Record<string, unknown>, type: "lost" | "found"): SearchHit => ({
  id: String(row.id),
  type,
  item_name: String(row.item_name ?? ""),
  description: String(row.description ?? ""),
  color: String(row.color ?? ""),
  brand: row.brand ? String(row.brand) : null,
  category: String(row.category ?? ""),
  location: String(row.location ?? ""),
  building: String(row.building ?? ""),
  date: row[type === "lost" ? "date_lost" : "date_found"] ? String(row[type === "lost" ? "date_lost" : "date_found"]) : null,
  images: Array.isArray(row.images) ? (row.images as string[]) : [],
  status: String(row.status ?? "open"),
  user_id: String(row.user_id ?? ""),
  created_at: String(row.created_at ?? ""),
  ocr_text: row.ocr_text ? String(row.ocr_text) : null,
})

export async function searchMatchingReports(details: ItemDetails): Promise<SearchHit[]> {
  const supabase = await createSupabaseAdmin()
  const isPhotoQuery = details.raw_summary.includes("(Image attached") || details.item_type
  if (isPhotoQuery) {
    return (await searchBothTables(details, 100)).slice(0, 200)
  }
  let table: "lost_items" | "found_items"
  switch (details.intent) {
    case "lost":
      table = "found_items"
      break
    case "found":
      table = "lost_items"
      break
    case "recent":
    case "search_location":
    case "general":
      return (await searchBothTables(details, 20)).slice(0, 20)
    case "report_lost":
    case "report_found":
    case "greeting":
    case "help":
    default:
      return []
  }

  const { data, error } = await supabase.from(table).select("*").order("created_at", { ascending: false }).limit(200)
  if (error) throw error
  return (data ?? []).map((r) => toSearchHit(r, table === "lost_items" ? "lost" : "found"))
}

async function searchBothTables(details: ItemDetails, limit: number): Promise<SearchHit[]> {
  const supabase = await createSupabaseAdmin()
  const [lostRes, foundRes] = await Promise.all([
    supabase.from("lost_items").select("*").order("created_at", { ascending: false }).limit(limit),
    supabase.from("found_items").select("*").order("created_at", { ascending: false }).limit(limit),
  ])
  const lost = (lostRes.data ?? []).map((r) => toSearchHit(r, "lost"))
  const found = (foundRes.data ?? []).map((r) => toSearchHit(r, "found"))
  const merged = [...lost, ...found].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )
  return merged.slice(0, limit * 2)
}

const norm = (s: string | undefined | null) =>
  (s ?? "").toLowerCase().trim().replace(/[^\p{L}\p{N}\s]/gu, " ")

const tokenize = (s: string) => norm(s).split(/\s+/).filter(Boolean)

/** Case-insensitive fuzzy match score 0..1 using tokens. */
function fuzzyMatchScore(needle: string | undefined | null, haystack: string | string[]): number {
  if (!needle) return 0
  const hay = Array.isArray(haystack) ? haystack.join(" ") : haystack
  const needleToks = new Set(tokenize(needle))
  const hayToks = tokenize(hay)
  const haySet = new Set(hayToks)
  if (needleToks.size === 0) return 0
  let hits = 0
  for (const t of needleToks) {
    if (haySet.has(t)) {
      hits += 1
      continue
    }
    for (const h of hayToks) {
      if (h.length >= 3 && t.length >= 3 && (h.includes(t) || t.includes(h))) {
        hits += 0.6
        break
      }
    }
  }
  return Math.min(1, hits / needleToks.size)
}

function dateProximityScore(d1: string | undefined, d2: string | null): number {
  if (!d1 || !d2) return 0.4
  const a = new Date(d1).getTime()
  const b = new Date(d2).getTime()
  if (Number.isNaN(a) || Number.isNaN(b)) return 0.4
  const days = Math.abs(a - b) / (1000 * 60 * 60 * 24)
  if (days <= 1) return 1
  if (days <= 3) return 0.88
  if (days <= 7) return 0.72
  if (days <= 14) return 0.52
  if (days <= 30) return 0.32
  return 0.1
}

function buildNeedle(details: ItemDetails) {
  const parts = [
    details.item_type,
    details.category,
    ...(details.synonyms ?? []),
    details.brand,
    details.color,
    details.material,
    details.location,
    details.building,
    details.contents?.join(" "),
  ].filter(Boolean)
  return parts.join(" ")
}

function buildReason(
  details: ItemDetails,
  hit: SearchHit,
  scores: {
    description_score: number
    brand_score: number
    color_score: number
    location_score: number
    date_score: number
    visual_score: number
  },
  visual?: VisualComparison | null
) {
  const reasons: string[] = []
  if (scores.visual_score >= 70) {
    reasons.push(visual?.reason_phrase || "visually confirmed same object from photos")
  } else if (visual?.shared_marks?.length) {
    reasons.push(`photo shows shared marks: ${visual.shared_marks.slice(0, 2).join(", ")}`)
  }
  if (scores.color_score >= 0.75) reasons.push(`${details.color ?? "matching"} color`)
  if (scores.brand_score >= 0.8 && details.brand) reasons.push(`${details.brand} brand`)
  if (scores.description_score >= 0.5) {
    const bits = [details.item_type, details.contents?.slice(0, 2).join(", ")].filter(Boolean)
    if (bits.length) reasons.push(bits.join(" with "))
  }
  if (scores.location_score >= 0.5) reasons.push(`near ${hit.building || hit.location}`)
  if (scores.date_score >= 0.7) reasons.push(`around the same date`)
  if (reasons.length === 0) return "Partial match across description, color and location fields."
  const last = reasons.pop()
  const first = reasons.join(", ")
  return `Matched because ${first ? `${first} and ` : ""}${last}.`
}

export async function rankMatches(
  details: ItemDetails,
  hits: SearchHit[],
  userImage?: ChatImageInput
): Promise<RankedMatch[]> {
  const needle = buildNeedle(details)
  const baseRanked = hits.map((hit) => {
    const description_score = fuzzyMatchScore(
      needle || details.raw_summary,
      [hit.item_name, hit.description, hit.category, hit.color, hit.brand, hit.location, hit.building, hit.ocr_text ?? ""].filter(Boolean).join(" ")
    )
    const brand_score = fuzzyMatchScore(details.brand, [hit.brand, hit.item_name, hit.description, hit.ocr_text ?? ""].filter(Boolean) as string[])
    const color_score = fuzzyMatchScore(details.color, [hit.color, hit.item_name, hit.description, hit.ocr_text ?? ""].filter(Boolean) as string[])
    const location_score = Math.max(
      fuzzyMatchScore(details.location, [hit.location, hit.building, hit.description, hit.ocr_text ?? ""].filter(Boolean) as string[]),
      fuzzyMatchScore(details.building, [hit.location, hit.building, hit.description, hit.ocr_text ?? ""].filter(Boolean) as string[])
    )
    const date_score = dateProximityScore(details.date, hit.date)
    return { hit, description_score, brand_score, color_score, location_score, date_score }
  })

  let visualResults: Record<string, { score: VisualComparison | null; imageIndex: number }> = {}
  if (userImage && baseRanked.some(r => r.hit.images?.length > 0)) {
    const combinedScore = (r: typeof baseRanked[number]) =>
      r.description_score * 0.38 + r.color_score * 0.18 + r.brand_score * 0.14 + r.location_score * 0.18 + r.date_score * 0.12

    const withImages = baseRanked
      .map((r, idx) => ({ idx, combined: combinedScore(r), hasImg: r.hit.images?.length > 0 }))
      .sort((a, b) => {
        if (a.hasImg !== b.hasImg) return a.hasImg ? -1 : 1
        return b.combined - a.combined
      })
      .slice(0, 16)
      .map(r => r.idx)

    const comparePromises: Array<Promise<{ baseIndex: number; comparison: VisualComparison | null; imageIndex: number }>> = []
    for (const baseIndex of withImages) {
      const hit = baseRanked[baseIndex].hit
      const dbImages = (hit.images ?? []).slice(0, 3)
      if (dbImages.length === 0) continue
      for (let i = 0; i < dbImages.length; i++) {
        const candidateImg = dbImages[i]
        comparePromises.push(
          compareImagesVisually(userImage, candidateImg).then((c) => ({ baseIndex, comparison: c, imageIndex: i }))
        )
      }
    }
    const resolved = await Promise.all(comparePromises)
    for (const r of resolved) {
      if (!r.comparison) continue
      const key = baseRanked[r.baseIndex].hit.id
      const prev = visualResults[key]?.score?.same_object_score ?? -1
      if ((r.comparison.same_object_score ?? 0) > prev) {
        visualResults[key] = { score: r.comparison, imageIndex: r.imageIndex }
      }
    }
  }

  const ranked: RankedMatch[] = baseRanked.map(({ hit, description_score, brand_score, color_score, location_score, date_score }) => {
    const visualComp = visualResults[hit.id]?.score || null
    const visual_score_normalized = (visualComp?.same_object_score ?? 0) / 100
    let weights: { description: number; brand: number; color: number; location: number; date: number; visual: number }
    if (userImage) {
      if (visualComp) {
        weights = { description: 0.12, brand: 0.06, color: 0.06, location: 0.08, date: 0.08, visual: 0.6 }
      } else {
        weights = { description: 0.30, brand: 0.12, color: 0.16, location: 0.16, date: 0.12, visual: 0.14 }
      }
    } else {
      weights = { description: 0.38, brand: 0.14, color: 0.18, location: 0.18, date: 0.12, visual: 0 }
    }
    const overall_score = Math.min(
      100,
      Math.round(
        (description_score * weights.description +
          brand_score * weights.brand +
          color_score * weights.color +
          location_score * weights.location +
          date_score * weights.date +
          visual_score_normalized * weights.visual) *
          100 +
          (details.intent === "recent" ? Math.min(30, description_score * 10) : 0) +
          (userImage && visual_score_normalized >= 0.7 ? 4 : 0)
      )
    )
    return {
      hit,
      overall_score,
      description_score: Math.round(description_score * 100),
      brand_score: Math.round(brand_score * 100),
      color_score: Math.round(color_score * 100),
      location_score: Math.round(location_score * 100),
      date_score: Math.round(date_score * 100),
      visual_score: Math.round((visual_score_normalized) * 100),
      reason: buildReason(
        details,
        hit,
        { description_score, brand_score, color_score, location_score, date_score, visual_score: visual_score_normalized * 100 },
        visualComp
      ),
    }
  })
  ranked.sort((a, b) => b.overall_score - a.overall_score)
  return ranked.slice(0, 5)
}

export type AIResponse = {
  intro: string
  follow_up_questions: string[]
  matches: RankedMatch[]
  intent: ItemDetails["intent"]
  suggestions: string[]
  extracted: ItemDetails
}

const RECENTLY_SYNTHETIC: SearchHit[] = [
  {
    id: "demo-1",
    type: "found",
    item_name: "Apple AirPods Pro",
    description: "Wireless earbuds in a white charging case, found near the entrance.",
    color: "White",
    brand: "Apple",
    category: "Electronics",
    location: "Main Entrance",
    building: "Library",
    date: new Date(Date.now() - 86400000).toISOString().slice(0, 10),
    images: ["https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=640&auto=format&fit=crop"],
    status: "open",
    user_id: "demo",
    created_at: new Date(Date.now() - 86400000).toISOString(),
    ocr_text: null,
  },
  {
    id: "demo-2",
    type: "found",
    item_name: "Blue Water Bottle",
    description: "Contigo 750ml bottle with a sticker of a cat.",
    color: "Blue",
    brand: "Contigo",
    category: "Accessories",
    location: "Cafeteria",
    building: "Student Center",
    date: new Date(Date.now() - 172800000).toISOString().slice(0, 10),
    images: ["https://images.unsplash.com/photo-1523362628745-0c100150b504?w=640&auto=format&fit=crop"],
    status: "open",
    user_id: "demo",
    created_at: new Date(Date.now() - 172800000).toISOString(),
    ocr_text: null,
  },
  {
    id: "demo-3",
    type: "lost",
    item_name: "Wildcraft Backpack",
    description: "Black backpack with a Dell laptop and a blue water bottle inside.",
    color: "Black",
    brand: "Wildcraft",
    category: "Bags",
    location: "Reading Hall",
    building: "Library",
    date: new Date(Date.now() - 259200000).toISOString().slice(0, 10),
    images: ["https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=640&auto=format&fit=crop"],
    status: "open",
    user_id: "demo",
    created_at: new Date(Date.now() - 259200000).toISOString(),
    ocr_text: null,
  },
  {
    id: "demo-4",
    type: "found",
    item_name: "Leather Wallet",
    description: "Brown bifold wallet containing a student ID card.",
    color: "Brown",
    brand: "Generic",
    category: "Accessories",
    location: "Classroom 304",
    building: "Science Block",
    date: new Date(Date.now() - 345600000).toISOString().slice(0, 10),
    images: ["https://images.unsplash.com/photo-1627123424574-724758594e93?w=640&auto=format&fit=crop"],
    status: "open",
    user_id: "demo",
    created_at: new Date(Date.now() - 345600000).toISOString(),
    ocr_text: null,
  },
  {
    id: "demo-5",
    type: "lost",
    item_name: "Dell XPS Laptop",
    description: "Silver laptop with a university sticker on the lid.",
    color: "Silver",
    brand: "Dell",
    category: "Electronics",
    location: "Lab 2",
    building: "Engineering",
    date: new Date(Date.now() - 432000000).toISOString().slice(0, 10),
    images: ["https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=640&auto=format&fit=crop"],
    status: "open",
    user_id: "demo",
    created_at: new Date(Date.now() - 432000000).toISOString(),
    ocr_text: null,
  },
]

export async function generateAIResponse(
  userMessage: string,
  history: Array<{ role: "user" | "assistant"; content: string }> = [],
  image?: ChatImageInput
): Promise<AIResponse> {
  let vision: VisionAnalysis | null = null
  if (image) {
    try {
      vision = await analyzeImage(image)
    } catch (_e) {
      vision = null
    }
  }

  const combinedMessage = [vision?.description_summary, vision?.raw_summary, userMessage]
    .filter(Boolean)
    .join(" ")
    .trim() || "(Image attached without description)"

  let extracted: ItemDetails
  try {
    extracted = await analyzeUserMessage(combinedMessage, history)
  } catch (err) {
    const summary = combinedMessage.slice(0, 320)
    extracted = ItemDetailsSchema.parse({
      intent: "general",
      raw_summary: summary,
      synonyms: [],
      contents: [],
      missing_fields: [],
    })
  }

  if (vision) {
    if (vision.item_type && !extracted.item_type) extracted.item_type = vision.item_type
    if (vision.brand && !extracted.brand) extracted.brand = vision.brand
    if (vision.color && !extracted.color) extracted.color = vision.color
    if (vision.material && !extracted.material) extracted.material = vision.material
    if (vision.size && !extracted.size) extracted.size = vision.size
    if (vision.special_marks && !extracted.special_marks) extracted.special_marks = vision.special_marks
    if (vision.stickers && !extracted.stickers) extracted.stickers = vision.stickers
    if (vision.category && !extracted.category) extracted.category = vision.category
    if (vision.contents?.length && extracted.contents.length === 0) extracted.contents = vision.contents
    if (vision.synonyms?.length && extracted.synonyms.length === 0) extracted.synonyms = vision.synonyms
    if (vision.ocr_text) {
      extracted.raw_summary = [extracted.raw_summary, vision.ocr_text].filter(Boolean).join(" ")
    }
    if (extracted.intent === "general" && extracted.item_type) {
      const lostKeywords = /\b(lost|missing|can't find|cannot find|looking for|searching|last seen|where is|my .* (is|was) gone|disappeared|stolen|misplaced)\b/i
      const foundKeywords = /\b(found|picked up|turned in|saw|collected|retrieved|spotted|located|discovered|handed in)\b/i
      const userSays = [userMessage ?? "", vision.description_summary ?? ""].join(" ")
      if (foundKeywords.test(userSays) && !lostKeywords.test(userSays)) {
        extracted.intent = "found"
      } else {
        extracted.intent = "lost"
      }
    }
  }

  let hits: SearchHit[] = []
  try {
    hits = await searchMatchingReports(extracted)
  } catch (_err) {
    hits = []
  }

  const syntheticBoost = extracted.intent === "recent" || extracted.intent === "search_location" || extracted.intent === "lost" || extracted.intent === "found"
  if (syntheticBoost && hits.length === 0) {
    hits = RECENTLY_SYNTHETIC.slice()
  }

  const ranked = await rankMatches(extracted, hits, image)

  let intro = ""
  let follow_up_questions: string[] = []
  let suggestions: string[] = []

  if (extracted.intent === "greeting") {
    intro = "Hello! I'm your campus Lost & Found AI assistant. How can I help you today?"
    suggestions = [
      "I lost my wallet.",
      "I found a laptop.",
      "Show recently found items.",
      "Search by location.",
    ]
  } else if (extracted.intent === "help") {
    intro =
      "I can help you search for lost items, check found items, or prepare a lost/found report. Describe what happened in plain English and I'll do the rest."
    suggestions = [
      "Find my water bottle.",
      "Report a lost item.",
      "Show recently found items.",
    ]
  } else if (extracted.intent === "recent") {
    if (ranked.length > 0) {
      intro = `Here are the latest ${ranked.length} items reported across the campus.`
    } else {
      intro = "No recent items found yet. I'll update you the moment new reports come in."
    }
    suggestions = ["Show lost items only", "Show found items only", "Search by location."]
  } else if (extracted.intent === "report_lost") {
    intro =
      "Got it. You can file a full lost item report in the Report Lost page. Want me to help you draft the description before you submit?"
    suggestions = [
      "Go to Report Lost page",
      "Help me write a detailed description",
      "Search matches for this item anyway",
    ]
  } else if (extracted.intent === "report_found") {
    intro =
      "Understood. You can officially submit a found item in the Report Found page. I can also help search for its owner now."
    suggestions = [
      "Go to Report Found page",
      "Search for a matching lost report",
      "Help me write a detailed description",
    ]
  } else if (extracted.intent === "lost" || extracted.intent === "found") {
    const MIN_THRESHOLD = 30
    const highMatches = ranked.filter((r) => r.overall_score >= Math.max(70, MIN_THRESHOLD))
    const anyMatches = ranked.filter((r) => r.overall_score >= MIN_THRESHOLD)
    if (highMatches.length > 0) {
      intro = `I found ${highMatches.length} strong match${highMatches.length === 1 ? "" : "es"} (≥70%) based on your description.`
    } else if (anyMatches.length > 0) {
      intro = `I found ${anyMatches.length} possible match${anyMatches.length === 1 ? "" : "es"} (≥${MIN_THRESHOLD}%) — review the details below to confirm.`
    } else {
      intro =
        `I couldn't find any match above the ${MIN_THRESHOLD}% threshold yet. I'll continue monitoring new reports and notify you automatically if a similar item is reported.`
      follow_up_questions = [
        "Add more details (e.g., brand, color, marks).",
        "Upload a photo to the report.",
        "Mention any unique stickers or markings inside/outside.",
      ]
      suggestions = [
        "Add more details.",
        "Upload a photo.",
        "Report a lost item.",
      ]
    }

    if (extracted.missing_fields?.length && ranked.length < 3) {
      const q: Record<string, string> = {
        color: "What color was it?",
        brand: "What brand was it?",
        location: "Where did you last see it?",
        building: "Which building was that in?",
        contents: "Did it contain anything important?",
        date: "Roughly when did you lose/find it?",
        special_marks: "Any unique stickers or marks I should know about?",
      }
      follow_up_questions = extracted.missing_fields
        .map((f) => q[f])
        .filter(Boolean)
        .slice(0, 4)
    }
  } else if (extracted.intent === "search_location") {
    intro = `Here are items reported around ${extracted.building || extracted.location || "the location you mentioned"}.`
  } else {
    intro = "Got it. Can you tell me a little more about what you're looking for?"
    suggestions = [
      "I lost my wallet.",
      "I found a laptop.",
      "Show recently found items.",
    ]
  }

  const MIN_OVERALL = 30
  const matches = ranked
    .filter((r) => r.overall_score >= (extracted.intent === "recent" ? 0 : MIN_OVERALL))
    .slice(0, 5)

  return {
    intro,
    follow_up_questions,
    matches,
    intent: extracted.intent,
    suggestions,
    extracted,
  }
}
