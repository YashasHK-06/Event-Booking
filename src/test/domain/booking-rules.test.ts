import { describe, it, expect } from "vitest";
import {
  validateTicketQuantity,
  isEventBookable,
  canCancelBooking,
  normalizeEventCode,
  validateSeatAddition,
  computeBookingTotal,
} from "@/lib/domain/booking-rules";

const now = new Date("2026-12-10T12:00:00Z");

describe("validateTicketQuantity", () => {
  it("accepts a whole positive quantity within availability", () => {
    expect(validateTicketQuantity(3, 10)).toEqual({ ok: true });
  });
  it("rejects zero, negative and fractional quantities", () => {
    expect(validateTicketQuantity(0, 10).ok).toBe(false);
    expect(validateTicketQuantity(-2, 10).ok).toBe(false);
    expect(validateTicketQuantity(1.5, 10).ok).toBe(false);
  });
  it("rejects quantities beyond available seats", () => {
    expect(validateTicketQuantity(11, 10)).toEqual({ ok: false, error: "Only 10 seats available" });
  });
});

describe("isEventBookable", () => {
  it("rejects past events", () => {
    expect(isEventBookable({ startsAt: "2026-12-01T10:00:00Z", status: "published" }, now)).toBe(false);
  });
  it("rejects unpublished events", () => {
    expect(isEventBookable({ startsAt: "2027-01-01T10:00:00Z", status: "draft" }, now)).toBe(false);
  });
  it("accepts future published events", () => {
    expect(isEventBookable({ startsAt: "2027-01-01T10:00:00Z", status: "published" }, now)).toBe(true);
  });
});

describe("canCancelBooking", () => {
  const base = { userId: "u1", status: "confirmed" as const, eventStartsAt: "2027-01-01T10:00:00Z" };
  it("allows the owner before the event starts", () => {
    expect(canCancelBooking(base, "u1", now)).toEqual({ ok: true });
  });
  it("rejects non-owners", () => {
    expect(canCancelBooking(base, "u2", now).ok).toBe(false);
  });
  it("rejects after the event started", () => {
    expect(canCancelBooking({ ...base, eventStartsAt: "2026-12-01T10:00:00Z" }, "u1", now).ok).toBe(false);
  });
  it("prevents double cancellation", () => {
    expect(canCancelBooking({ ...base, status: "cancelled" }, "u1", now)).toEqual({ ok: false, error: "Booking already cancelled" });
  });
});

describe("normalizeEventCode", () => {
  it("uppercases and trims codes", () => {
    expect(normalizeEventCode("  ipl-blr-01 ")).toBe("IPL-BLR-01");
  });
  it("rejects invalid characters", () => {
    expect(() => normalizeEventCode("bad code!")).toThrow();
  });
});

describe("validateSeatAddition", () => {
  it("accepts whole positive seats", () => {
    expect(validateSeatAddition(50).ok).toBe(true);
  });
  it("rejects non-positive or fractional seats", () => {
    expect(validateSeatAddition(0).ok).toBe(false);
    expect(validateSeatAddition(2.2).ok).toBe(false);
  });
});

describe("computeBookingTotal", () => {
  it("snapshots fixed price times quantity in minor units", () => {
    expect(computeBookingTotal(149900, 3)).toBe(449700);
  });
});