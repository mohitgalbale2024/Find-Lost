import { api, unwrap } from "@/lib/api";
import type { AdminStats, ApiEnvelope, Claim, Item, Paginated, PublicStats, User } from "@/types";

export async function getPublicStats() {
  return unwrap<PublicStats>(api.get<ApiEnvelope<PublicStats>>("/stats"));
}

export async function getAdminStats() {
  return unwrap<AdminStats>(api.get<ApiEnvelope<AdminStats>>("/admin/stats"));
}

export async function listUsers(params: { page?: number; limit?: number; role?: string; q?: string } = {}) {
  return unwrap<Paginated<User>>(api.get<ApiEnvelope<Paginated<User>>>("/admin/users", { params }));
}

export async function updateUser(id: string, input: { role?: string; isActive?: boolean }) {
  const data = await unwrap<{ user: User }>(api.patch<ApiEnvelope<{ user: User }>>(`/admin/users/${id}`, input));
  return data.user;
}

export async function listReports(params: { page?: number; limit?: number; type?: string; status?: string } = {}) {
  return unwrap<Paginated<Item>>(api.get<ApiEnvelope<Paginated<Item>>>("/admin/reports", { params }));
}

export async function listClaims(params: { page?: number; limit?: number; status?: string } = {}) {
  return unwrap<Paginated<Claim>>(api.get<ApiEnvelope<Paginated<Claim>>>("/admin/claims", { params }));
}

export async function reviewClaim(id: string, input: { status: "approved" | "rejected"; reviewNote?: string }) {
  const data = await unwrap<{ claim: Claim }>(
    api.patch<ApiEnvelope<{ claim: Claim }>>(`/admin/claims/${id}`, input)
  );
  return data.claim;
}
