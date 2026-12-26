import { api, unwrap } from "@/lib/api";
import type { User, ApiEnvelope } from "@/types";

export interface AuthPayload {
  token: string;
  user: User;
}

export async function register(input: { name: string; email: string; password: string }) {
  return unwrap<AuthPayload>(api.post<ApiEnvelope<AuthPayload>>("/auth/register", input));
}

export async function login(input: { email: string; password: string }) {
  return unwrap<AuthPayload>(api.post<ApiEnvelope<AuthPayload>>("/auth/login", input));
}

export async function fetchMe() {
  const data = await unwrap<{ user: User }>(api.get<ApiEnvelope<{ user: User }>>("/auth/me"));
  return data.user;
}

export async function updateProfile(input: Partial<Pick<User, "name" | "phone" | "department" | "avatarUrl">>) {
  const data = await unwrap<{ user: User }>(api.patch<ApiEnvelope<{ user: User }>>("/auth/me", input));
  return data.user;
}

export async function changePassword(input: { currentPassword: string; newPassword: string }) {
  return unwrap<{ message: string }>(api.patch<ApiEnvelope<{ message: string }>>("/auth/password", input));
}
