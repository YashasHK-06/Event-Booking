import { describe, it, expect } from "vitest";
import { validateImageFile, MAX_IMAGE_BYTES } from "@/lib/domain/media-rules";

describe("validateImageFile", () => {
  it("accepts jpeg, png and webp up to 5 MB", () => {
    expect(validateImageFile({ type: "image/webp", size: 1000 }).ok).toBe(true);
    expect(validateImageFile({ type: "image/jpeg", size: MAX_IMAGE_BYTES }).ok).toBe(true);
  });
  it("rejects other types", () => {
    expect(validateImageFile({ type: "image/gif", size: 10 }).ok).toBe(false);
  });
  it("rejects files over 5 MB and empty files", () => {
    expect(validateImageFile({ type: "image/png", size: MAX_IMAGE_BYTES + 1 }).ok).toBe(false);
    expect(validateImageFile({ type: "image/png", size: 0 }).ok).toBe(false);
  });
});