import { describe, it, expect } from "vitest";
import { eventInputSchema, bookSchema, addSeatsSchema, mapDbError } from "@/lib/api/contract";

const valid = {
  code: "ipl-01", title: "Match", description: "", category: "Sports", city: "Bengaluru",
  venueId: null, startsAt: "2030-01-01T10:00:00.000Z", priceMinor: 1000, totalSeats: 10,
  imageUrl: null, status: "draft",
};

describe("eventInputSchema", () => {
  it("normalizes the event code", () => {
    expect(eventInputSchema.parse(valid).code).toBe("IPL-01");
  });
  it("rejects negative price and fractional seats", () => {
    expect(eventInputSchema.safeParse({ ...valid, priceMinor: -1 }).success).toBe(false);
    expect(eventInputSchema.safeParse({ ...valid, totalSeats: 1.5 }).success).toBe(false);
  });
});

describe("bookSchema / addSeatsSchema", () => {
  it("requires whole positive tickets", () => {
    expect(bookSchema.safeParse({ tickets: 2 }).success).toBe(true);
    expect(bookSchema.safeParse({ tickets: 0 }).success).toBe(false);
    expect(bookSchema.safeParse({ tickets: "2" }).success).toBe(false);
  });
  it("requires whole positive seats", () => {
    expect(addSeatsSchema.safeParse({ seats: 5 }).success).toBe(true);
    expect(addSeatsSchema.safeParse({ seats: -5 }).success).toBe(false);
  });
});

describe("mapDbError", () => {
  it("maps insufficient seats to 409 with the remaining count", () => {
    expect(mapDbError("INSUFFICIENT_SEATS:4")).toEqual({ status: 409, error: "Only 4 seats available" });
  });
  it("maps double cancellation to 409", () => {
    expect(mapDbError("ALREADY_CANCELLED").status).toBe(409);
  });
  it("maps past events to 422", () => {
    expect(mapDbError("EVENT_PAST").status).toBe(422);
  });
  it("maps duplicate event codes to 409", () => {
    expect(mapDbError('duplicate key value violates unique constraint "events_code_key"').status).toBe(409);
  });
});