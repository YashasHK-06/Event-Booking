import { createFileRoute } from "@tanstack/react-router";
import { eventInputSchema } from "@/lib/api/contract";
import { EVENT_SELECT, clientFor, dbFail, fail, json, readJson, requireAdmin, toApiEvent } from "@/lib/api/http.server";

export const Route = createFileRoute("/api/events/")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const scope = url.searchParams.get("scope");
        // scope=all lists drafts and past events too, for admins only.
        if (scope === "all") {
          const c = await requireAdmin(request);
          if (c instanceof Response) return c;
          const { data, error } = await c.db.from("events").select(EVENT_SELECT).order("starts_at");
          if (error) return dbFail(error.message);
          return json({ events: data.map(toApiEvent) });
        }
        const { data, error } = await clientFor()
          .from("events").select(EVENT_SELECT)
          .eq("status", "published").gt("starts_at", new Date().toISOString())
          .order("starts_at").limit(200);
        if (error) return dbFail(error.message);
        return json({ events: data.map(toApiEvent) });
      },
      POST: async ({ request }) => {
        const c = await requireAdmin(request);
        if (c instanceof Response) return c;
        const parsed = eventInputSchema.safeParse(await readJson(request));
        if (!parsed.success) return fail(422, "Invalid event", parsed.error.issues);
        const e = parsed.data;
        if (new Date(e.startsAt).getTime() <= Date.now()) return fail(422, "Event must start in the future");
        const { data, error } = await c.db.from("events").insert({
          code: e.code, title: e.title, description: e.description, category: e.category, city: e.city,
          venue_id: e.venueId, starts_at: e.startsAt, price_minor: e.priceMinor, total_seats: e.totalSeats,
          available_seats: e.totalSeats, image_url: e.imageUrl, status: e.status, created_by: c.userId,
        }).select(EVENT_SELECT).single();
        if (error) return dbFail(error.message);
        return json({ event: toApiEvent(data) }, 201);
      },
    },
  },
});