import { api, unwrap } from "@/lib/api";
import type { ApiEnvelope, Item, ItemType, Match, Paginated } from "@/types";

export interface ItemFilters {
  page?: number;
  limit?: number;
  q?: string;
  category?: string;
  location?: string;
  status?: string;
  brand?: string;
  color?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface ItemFormData {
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
  images?: File[];
}

export async function listItems(type: ItemType, filters: ItemFilters = {}) {
  return unwrap<Paginated<Item>>(api.get<ApiEnvelope<Paginated<Item>>>(`/items/${type}`, { params: filters }));
}

export async function getItem(id: string) {
  const data = await unwrap<{ item: Item }>(api.get<ApiEnvelope<{ item: Item }>>(`/items/${id}`));
  return data.item;
}

export async function getItemMatches(id: string) {
  const data = await unwrap<{ matches: Match[] }>(
    api.get<ApiEnvelope<{ matches: Match[] }>>(`/items/${id}/matches`)
  );
  return data.matches;
}

export async function myItems(filters: ItemFilters & { type?: ItemType } = {}) {
  return unwrap<Paginated<Item>>(api.get<ApiEnvelope<Paginated<Item>>>("/items/mine", { params: filters }));
}

function toFormData(type: ItemType, input: ItemFormData): FormData {
  const fd = new FormData();
  fd.append("type", type);
  Object.entries(input).forEach(([key, value]) => {
    if (key === "images") return;
    if (value !== undefined && value !== null && value !== "") fd.append(key, String(value));
  });
  (input.images || []).forEach((file) => fd.append("images", file));
  return fd;
}

export async function createItem(type: ItemType, input: ItemFormData) {
  const data = await unwrap<{ item: Item }>(
    api.post<ApiEnvelope<{ item: Item }>>(`/items/${type}`, toFormData(type, input), {
      headers: { "Content-Type": "multipart/form-data" },
    })
  );
  return data.item;
}

export async function updateItem(id: string, input: Partial<ItemFormData> & { status?: string }) {
  const data = await unwrap<{ item: Item }>(
    api.patch<ApiEnvelope<{ item: Item }>>(`/items/${id}`, toFormData("lost", input as ItemFormData), {
      headers: { "Content-Type": "multipart/form-data" },
    })
  );
  return data.item;
}

export async function deleteItem(id: string) {
  return unwrap<{ message: string }>(api.delete<ApiEnvelope<{ message: string }>>(`/items/${id}`));
}

export const CATEGORIES = [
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
