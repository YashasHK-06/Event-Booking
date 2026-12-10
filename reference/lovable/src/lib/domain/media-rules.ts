import type { Result } from "./booking-rules";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export function validateImageFile(file: { type: string; size: number }): Result {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type))
    return { ok: false, error: "Use a JPEG, PNG or WebP image" };
  if (file.size <= 0) return { ok: false, error: "File is empty" };
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: "Image must be 5 MB or smaller" };
  return { ok: true };
}