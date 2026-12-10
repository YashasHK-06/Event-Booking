import { createFileRoute } from "@tanstack/react-router";
import { fail, json, requireAdmin } from "@/lib/api/http.server";
import { validateImageFile } from "@/lib/domain/media-rules";

export const Route = createFileRoute("/api/media/upload")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const c = await requireAdmin(request);
        if (c instanceof Response) return c;
        const form = await request.formData().catch(() => null);
        const file = form?.get("file");
        if (!(file instanceof File)) return fail(422, "file required");
        const check = validateImageFile({ type: file.type, size: file.size });
        if (!check.ok) return fail(422, check.error);
        const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
        const path = `events/${crypto.randomUUID()}.${ext}`;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin.storage.from("event-media").upload(path, file, { contentType: file.type });
        if (error) return fail(500, "Upload failed");
        return json({ url: `/api/media/${path}` }, 201);
      },
    },
  },
});