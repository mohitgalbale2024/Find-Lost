import { api, unwrap } from "@/lib/api";
import type { ApiEnvelope, AppNotification, Paginated } from "@/types";

export async function listNotifications(params: { page?: number; limit?: number; unread?: boolean } = {}) {
  return unwrap<Paginated<AppNotification>>(
    api.get<ApiEnvelope<Paginated<AppNotification>>>("/notifications", {
      params: { ...params, unread: params.unread ? "true" : undefined },
    })
  );
}

export async function markRead(id: string) {
  return unwrap<{ notification: AppNotification }>(
    api.patch<ApiEnvelope<{ notification: AppNotification }>>(`/notifications/${id}/read`)
  );
}

export async function markAllRead() {
  return unwrap<{ message: string }>(api.patch<ApiEnvelope<{ message: string }>>("/notifications/read-all"));
}

export async function deleteNotification(id: string) {
  return unwrap<{ message: string }>(api.delete<ApiEnvelope<{ message: string }>>(`/notifications/${id}`));
}
