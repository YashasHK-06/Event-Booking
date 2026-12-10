import { EVENT_SELECT, clientFor, dbFail, json, toApiEvent } from "@/lib/api/http.server";

export const handlers = {
      GET: async ({ request }) => {
        const p = new URL(request.url).searchParams;
        let q = clientFor().from("events").select(EVENT_SELECT)
          .eq("status", "published").gt("starts_at", new Date().toISOString());
        const text = p.get("q")?.trim().replace(/[%,()]/g, " ");
        if (text) q = q.or(`title.ilike.%${text}%,description.ilike.%${text}%,code.ilike.%${text}%`);
        const city = p.get("city"); if (city) q = q.eq("city", city);
        const category = p.get("category"); if (category) q = q.eq("category", category);
        const venue = p.get("venueId"); if (venue) q = q.eq("venue_id", venue);
        const venueName = p.get("venue")?.trim();
        if (venueName) {
          const { data: matches, error: venueError } = await clientFor().from("venues").select("id").ilike("name", `%${venueName.replace(/[%_]/g, "")}%`);
          if (venueError) return dbFail(venueError.message);
          if (!matches?.length) return json({ events: [] });
          q = q.in("venue_id", matches.map(v => v.id));
        }
        const from = p.get("from"); if (from) q = q.gte("starts_at", from);
        const to = p.get("to"); if (to) q = q.lte("starts_at", to);
        const min = Number(p.get("minPrice")); if (p.get("minPrice") && Number.isFinite(min)) q = q.gte("price_minor", min);
        const max = Number(p.get("maxPrice")); if (p.get("maxPrice") && Number.isFinite(max)) q = q.lte("price_minor", max);
        const { data, error } = await q.order("starts_at").limit(200);
        if (error) return dbFail(error.message);
        return json({ events: data.map(toApiEvent) });
      },
};
