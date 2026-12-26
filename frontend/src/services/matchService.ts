import { api, unwrap } from "@/lib/api";
import type { ApiEnvelope, Match, MatchStatus, Paginated } from "@/types";

export async function myMatches(params: { page?: number; limit?: number; status?: string; minScore?: number } = {}) {
  return unwrap<Paginated<Match>>(api.get<ApiEnvelope<Paginated<Match>>>("/matches", { params }));
}

export async function getMatch(id: string) {
  const data = await unwrap<{ match: Match }>(api.get<ApiEnvelope<{ match: Match }>>(`/matches/${id}`));
  return data.match;
}

export async function updateMatchStatus(id: string, status: MatchStatus) {
  const data = await unwrap<{ match: Match }>(
    api.patch<ApiEnvelope<{ match: Match }>>(`/matches/${id}`, { status })
  );
  return data.match;
}

export async function rematchItem(itemId: string) {
  return unwrap<{ created: number; updated: number; scanned: number }>(
    api.post<ApiEnvelope<{ created: number; updated: number; scanned: number }>>(`/matches/item/${itemId}/rematch`)
  );
}
