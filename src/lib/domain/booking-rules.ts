export type Result = { ok: true } | { ok: false; error: string };

const isWholePositive = (n: number) => Number.isInteger(n) && n > 0;

export function validateTicketQuantity(qty: number, available: number): Result {
  if (!isWholePositive(qty)) return { ok: false, error: "Ticket quantity must be a whole number of at least 1" };
  if (qty > available) return { ok: false, error: `Only ${available} seats available` };
  return { ok: true };
}

export function validateSeatAddition(seats: number): Result {
  if (!isWholePositive(seats)) return { ok: false, error: "Seats must be a whole number of at least 1" };
  return { ok: true };
}

export function isEventBookable(event: { startsAt: string; status: string }, now: Date = new Date()): boolean {
  return event.status === "published" && new Date(event.startsAt).getTime() > now.getTime();
}

export function canCancelBooking(
  booking: { userId: string; status: "confirmed" | "cancelled"; eventStartsAt: string },
  requesterId: string,
  now: Date = new Date(),
): Result {
  if (booking.userId !== requesterId) return { ok: false, error: "Not your booking" };
  if (booking.status === "cancelled") return { ok: false, error: "Booking already cancelled" };
  if (new Date(booking.eventStartsAt).getTime() <= now.getTime())
    return { ok: false, error: "Event has already started" };
  return { ok: true };
}

const CODE_RE = /^[A-Z0-9][A-Z0-9-]{2,31}$/;
export function normalizeEventCode(raw: string): string {
  const code = raw.trim().toUpperCase();
  if (!CODE_RE.test(code)) throw new Error("Event code must be 3–32 letters, digits or hyphens");
  return code;
}

export function computeBookingTotal(unitPriceMinor: number, qty: number): number {
  return unitPriceMinor * qty;
}