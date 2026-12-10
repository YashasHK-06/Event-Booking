import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { mapDbError, type ApiEvent, type ApiBooking } from "./contract";

export type Db = SupabaseClient<Database>;

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}
export function fail(status: number, error: string, details?: unknown) {
  return json(details ? { error, details } : { error }, status);
}
export function dbFail(message: string) {
  const m = mapDbError(message);
  if (m.status === 500) console.error("[api]", message);
  return fail(m.status, m.error);
}

export function clientFor(token?: string): Db {
  const url = process.env["SUPABASE_URL"]!;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : {},
  });
}

export type Caller = { db: Db; userId: string; isAdmin: boolean };

export async function authenticate(request: Request): Promise<Caller | Response> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return fail(401, "Missing bearer token");
  const db = clientFor(token);
  const { data, error } = await db.auth.getClaims(token);
  const userId = data?.claims?.sub;
  if (error || !userId) return fail(401, "Invalid or expired token");
  const { data: isAdmin } = await db.rpc("has_role", { _user_id: userId, _role: "admin" });
  return { db, userId, isAdmin: isAdmin === true };
}

export async function requireAdmin(request: Request): Promise<Caller | Response> {
  const c = await authenticate(request);
  if (c instanceof Response) return c;
  if (!c.isAdmin) return fail(403, "Admin access required");
  return c;
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

export const EVENT_SELECT = "*, venues(name, is_stadium)";

type EventRow = Database["public"]["Tables"]["events"]["Row"] & {
  venues: { name: string; is_stadium: boolean } | null;
};
export function toApiEvent(r: EventRow): ApiEvent {
  return {
    id: r.id, code: r.code, title: r.title, description: r.description, category: r.category,
    city: r.city, venueId: r.venue_id, venueName: r.venues?.name ?? null,
    isStadium: r.venues?.is_stadium ?? false, startsAt: r.starts_at, priceMinor: r.price_minor,
    currency: r.currency, totalSeats: r.total_seats, availableSeats: r.available_seats,
    imageUrl: r.image_url, status: r.status as ApiEvent["status"], isDemo: r.is_demo,
  };
}
type BookingRow = Database["public"]["Tables"]["bookings"]["Row"] & { events?: EventRow | null };
export function toApiBooking(r: BookingRow): ApiBooking {
  return {
    id: r.id, eventId: r.event_id, quantity: r.quantity, unitPriceMinor: r.unit_price_minor,
    totalMinor: r.total_minor, currency: r.currency, status: r.status as ApiBooking["status"],
    ticketRef: r.ticket_ref, createdAt: r.created_at, cancelledAt: r.cancelled_at,
    event: r.events ? toApiEvent(r.events) : null,
  };
}