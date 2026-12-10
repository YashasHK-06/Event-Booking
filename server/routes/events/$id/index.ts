import { eventInputSchema } from "@/lib/api/contract";
import { EVENT_SELECT, clientFor, dbFail, fail, json, readJson, requireAdmin, toApiEvent } from "@/lib/api/http.server";

export const handlers = {
      GET: async ({ params }) => {
        const { data, error } = await clientFor().from("events").select(EVENT_SELECT).eq("id", params.id).maybeSingle();
        if (error) return dbFail(error.message);
        if (!data) return fail(404, "Event not found");
        return json({ event: toApiEvent(data) });
      },
      PUT: async ({ request, params }) => {
        const c = await requireAdmin(request);
        if (c instanceof Response) return c;
        const parsed = eventInputSchema.safeParse(await readJson(request));
        if (!parsed.success) return fail(422, "Invalid event", parsed.error.issues);
        const e = parsed.data;
        const { data: cur, error: curErr } = await c.db.from("events").select("total_seats, available_seats").eq("id", params.id).maybeSingle();
        if (curErr) return dbFail(curErr.message);
        if (!cur) return fail(404, "Event not found");
        const sold = cur.total_seats - cur.available_seats;
        if (e.totalSeats < sold) return fail(409, `Cannot go below ${sold} seats already booked`);
        const { data, error } = await c.db.from("events").update({
          code: e.code, title: e.title, description: e.description, category: e.category, city: e.city,
          venue_id: e.venueId, starts_at: e.startsAt, price_minor: e.priceMinor, total_seats: e.totalSeats,
          available_seats: e.totalSeats - sold, image_url: e.imageUrl, status: e.status, updated_at: new Date().toISOString(),
        }).eq("id", params.id).eq("total_seats", cur.total_seats).eq("available_seats", cur.available_seats).select(EVENT_SELECT).maybeSingle();
        if (error) return dbFail(error.message);
        if (!data) return fail(409, "Inventory changed; refresh and retry");
        return json({ event: toApiEvent(data) });
      },
      DELETE: async ({ request, params }) => {
        const c = await requireAdmin(request);
        if (c instanceof Response) return c;
        const { count } = await c.db.from("bookings").select("id", { count: "exact", head: true }).eq("event_id", params.id).eq("status", "confirmed");
        if ((count ?? 0) > 0) return fail(409, "Event has active bookings; unpublish it instead");
        const { error, count: deleted } = await c.db.from("events").delete({ count: "exact" }).eq("id", params.id);
        if (error) return dbFail(error.message.includes("foreign key") ? "Event has booking history; unpublish it instead" : error.message);
        if (!deleted) return fail(404, "Event not found");
        return new Response(null, { status: 204 });
      },
};
