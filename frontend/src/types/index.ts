export type Role = "user" | "admin";
export type ItemType = "lost" | "found";
export type ItemStatus = "open" | "matched" | "claimed" | "recovered" | "closed";
export type ClaimStatus = "pending" | "approved" | "rejected";
export type MatchStatus = "pending" | "accepted" | "rejected" | "confirmed";

export interface User {
  _id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl?: string;
  phone?: string;
  department?: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

export interface ItemImage {
  url: string;
  publicId?: string;
}

export interface AiAttributes {
  item_type?: string;
  brand?: string;
  color?: string;
  material?: string;
  shape?: string;
  special_marks?: string;
  category?: string;
  contents?: string[];
  synonyms?: string[];
}

export interface Item {
  _id: string;
  type: ItemType;
  title: string;
  description: string;
  category: string;
  brand?: string;
  color?: string;
  shape?: string;
  distinguishingMarks?: string;
  location: string;
  building?: string;
  date: string;
  contactInfo?: string;
  images: ItemImage[];
  status: ItemStatus;
  reporter: User | string;
  ai?: {
    attributes?: AiAttributes;
    ocrText?: string;
    visionSummary?: string;
    processedAt?: string;
    embeddedAt?: string;
    embeddingFailed?: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export interface MatchBreakdown {
  mode?: string;
  categoryGate?: number;
  attributes?: Record<string, number>;
  weights?: { text?: number; image?: number; attribute?: number };
}

export interface Match {
  _id: string;
  lostItem: Item;
  foundItem: Item;
  score: number;
  textScore: number;
  imageScore: number;
  attributeScore: number;
  breakdown?: MatchBreakdown;
  matchedAttributes: string[];
  reason: string;
  status: MatchStatus;
  createdAt: string;
}

export interface Claim {
  _id: string;
  item: Item;
  claimant: User;
  match?: string;
  message: string;
  proofDetails?: string;
  status: ClaimStatus;
  reviewNote?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface AppNotification {
  _id: string;
  type: "match" | "claim_submitted" | "claim_approved" | "claim_rejected" | "item_status" | "system";
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface Paginated<T> {
  items: T[];
  pagination: Pagination;
  unreadCount?: number;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  error?: { message: string; details?: unknown };
}

export interface AdminStats {
  totals: {
    users: number;
    lostItems: number;
    foundItems: number;
    matches: number;
    recovered: number;
    pendingClaims: number;
    resolvedClaims: number;
    recoveryRate: number;
  };
  recent: { newUsers7: number; newReports7: number };
  categoryDistribution: { category: string; count: number }[];
  dailyReports: { date: string; lost: number; found: number }[];
  avgMatchScore: number;
}

export interface PublicStats {
  users: number;
  lostItems: number;
  foundItems: number;
  matches: number;
  recovered: number;
  recoveryRate: number;
  categoryDistribution: { category: string; count: number }[];
}
