import { supabase } from "@/integrations/supabase/client";
import type { ApiBooking, ApiEvent, ApiVenue } from "@/lib/api/contract";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function token(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export async function api<T>(path: string, init: RequestInit & { auth?: boolean } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  if (init.auth) {
    const t = await token();
    if (!t) throw new ApiError(401, "Please sign in first");
    headers.set("Authorization", `Bearer ${t}`);
  }
  let res: Response;
  try {
    res = await fetch(path, { ...init, headers });
  } catch {
    throw new ApiError(0, "Network error — check your connection and try again");
  }
  if (res.status === 204) return undefined as T;
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new ApiError(res.status, body.error ?? "Request failed");
  return body as T;
}

export type EventFilters = {
  q?: string; city?: string; category?: string; venueId?: string;
  from?: string; to?: string; minPrice?: number; maxPrice?: number;
};

export const eventsApi = {
  upcoming: () => api<{ events: ApiEvent[] }>("/api/events"),
  all: () => api<{ events: ApiEvent[] }>("/api/events?scope=all", { auth: true }),
  search: (f: EventFilters) => {
    const p = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => {
      if (v !== undefined && v !== "") p.set(k, String(v));
    });
    return api<{ events: ApiEvent[] }>(`/api/events/search?${p.toString()}`);
  },
  get: (id: string) => api<{ event: ApiEvent }>(`/api/events/${id}`),
  create: (body: unknown) => api<{ event: ApiEvent }>("/api/events", { method: "POST", body: JSON.stringify(body), auth: true }),
  update: (id: string, body: unknown) => api<{ event: ApiEvent }>(`/api/events/${id}`, { method: "PUT", body: JSON.stringify(body), auth: true }),
  remove: (id: string) => api<void>(`/api/events/${id}`, { method: "DELETE", auth: true }),
  book: (id: string, tickets: number) => api<{ booking: ApiBooking }>(`/api/events/${id}/book`, { method: "POST", body: JSON.stringify({ tickets }), auth: true }),
  addSeats: (id: string, seats: number) => api<{ event: ApiEvent }>(`/api/events/${id}/add-seats`, { method: "POST", body: JSON.stringify({ seats }), auth: true }),
};

export const bookingsApi = {
  mine: () => api<{ bookings: ApiBooking[] }>("/api/bookings/me", { auth: true }),
  cancel: (id: string) => api<{ booking: ApiBooking }>(`/api/bookings/${id}/cancel`, { method: "POST", auth: true }),
};

export const venuesApi = {
  list: () => api<{ venues: ApiVenue[] }>("/api/venues"),
  save: (v: unknown) => api<{ venue: ApiVenue }>("/api/venues", { method: "POST", body: JSON.stringify(v), auth: true }),
  remove: (id: string) => api<void>(`/api/venues?id=${id}`, { method: "DELETE", auth: true }),
};

export type Analytics = {
  totals: { bookings: number; cancellations: number; ticketsSold: number; revenueMinor: number; events: number };
  perEvent: { id: string; title: string; code: string; status: string; sold: number; capacity: number; revenueMinor: number }[];
};
export const adminApi = {
  analytics: () => api<Analytics>("/api/admin/analytics", { auth: true }),
  upload: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return api<{ url: string }>("/api/media/upload", { method: "POST", body: fd, auth: true });
  },
};

export function formatPrice(minor: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(minor / 100);
}
export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) {
  return new Intl.DateTimeFormat("en-IN", opts).format(new Date(iso));
}