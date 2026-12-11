import { z } from "zod";
import { normalizeEventCode } from "../domain/booking-rules.js";

const wholePositive = z.number().int().positive();

export const eventInputSchema = z.object({
  code: z.string().transform((v, ctx) => {
    try {
      return normalizeEventCode(v);
    } catch (e) {
      ctx.addIssue({ code: "custom", message: (e as Error).message });
      return z.NEVER;
    }
  }),
  title: z.string().trim().min(2).max(140),
  description: z.string().max(4000).default(""),
  category: z.string().trim().min(2).max(40),
  city: z.string().trim().min(2).max(60),
  venueId: z.string().uuid().nullable(),
  startsAt: z.string().datetime(),
  priceMinor: z.number().int().nonnegative(),
  totalSeats: z.number().int().nonnegative(),
  imageUrl: z.string().max(500).nullable(),
  status: z.enum(["draft", "published"]),
});
export type EventInput = z.infer<typeof eventInputSchema>;

export const bookSchema = z.object({ tickets: wholePositive, seatIds: z.array(z.string()).max(1000).optional() });
export const addSeatsSchema = z.object({ seats: wholePositive });
export const authSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(72),
  name: z.string().trim().max(80).optional(),
});

export type ApiEvent = {
  id: string; code: string; title: string; description: string; category: string; city: string;
  venueId: string | null; venueName: string | null; isStadium: boolean; startsAt: string;
  priceMinor: number; currency: string; totalSeats: number; availableSeats: number;
  imageUrl: string | null; status: "draft" | "published"; isDemo: boolean; externalUrl?: string; externalSource?: string; dateOnly?: boolean; endDate?: string; verifiedAt?: string;
};
export type ApiBooking = {
  id: string; eventId: string; quantity: number; unitPriceMinor: number; totalMinor: number;
  currency: string; status: "confirmed" | "cancelled"; ticketRef: string; createdAt: string;
  cancelledAt: string | null; event: ApiEvent | null; seatIds?: string[]; subtotalMinor?: number; platformFeeMinor?: number; taxMinor?: number; payableMinor?: number; paymentStatus?: "simulated_paid"; paymentRef?: string; paidAt?: string; verificationCode?: string;
};
export type ApiVenue = { id: string; name: string; city: string; address: string; capacity: number; isStadium: boolean };

export function mapDbError(message: string): { status: number; error: string } {
  if (message.startsWith("INSUFFICIENT_SEATS:"))
    return { status: 409, error: `Only ${message.split(":")[1] ?? "0"} seats available` };
  const table: Record<string, { status: number; error: string }> = {
    AUTH_REQUIRED: { status: 401, error: "Sign in required" },
    FORBIDDEN: { status: 403, error: "Admin access required" },
    INVALID_QUANTITY: { status: 422, error: "Ticket quantity must be a whole number of at least 1" },
    INVALID_SEATS: { status: 422, error: "Seats must be a whole number of at least 1" },
    EVENT_NOT_FOUND: { status: 404, error: "Event not found" },
    EVENT_PAST: { status: 422, error: "This event has already started" },
    EVENT_STARTED: { status: 422, error: "Bookings cannot be cancelled after the event starts" },
    BOOKING_NOT_FOUND: { status: 404, error: "Booking not found" },
    ALREADY_CANCELLED: { status: 409, error: "Booking already cancelled" },
  };
  for (const [key, val] of Object.entries(table)) if (message.includes(key)) return val;
  if (message.includes("events_code_key")) return { status: 409, error: "Event code already in use" };
  if (message.includes("available_seats")) return { status: 409, error: "Not enough seats" };
  return { status: 500, error: "Something went wrong" };
}