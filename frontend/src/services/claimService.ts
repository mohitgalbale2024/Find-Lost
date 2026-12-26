import { api, unwrap } from "@/lib/api";
import type { ApiEnvelope, Claim, Paginated } from "@/types";

export async function createClaim(input: { itemId: string; message: string; proofDetails?: string; matchId?: string }) {
  const data = await unwrap<{ claim: Claim }>(
    api.post<ApiEnvelope<{ claim: Claim }>>("/claims", input)
  );
  return data.claim;
}

export async function myClaims(params: { page?: number; limit?: number } = {}) {
  return unwrap<Paginated<Claim>>(api.get<ApiEnvelope<Paginated<Claim>>>("/claims/mine", { params }));
}

export async function claimsOnMyItems(params: { page?: number; limit?: number } = {}) {
  return unwrap<Paginated<Claim>>(api.get<ApiEnvelope<Paginated<Claim>>>("/claims/on-my-items", { params }));
}
