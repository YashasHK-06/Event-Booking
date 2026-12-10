import { createFileRoute } from "@tanstack/react-router";
import { addSeatsSchema } from "@/lib/api/contract";
import { EVENT_SELECT, dbFail, fail, json, readJson, requireAdmin, toApiEvent } from "@/lib/api/http.server";

export const Route = createFileRoute("/api/events/$id/add-seats")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const c = await requireAdmin(request);
        if (c instanceof Response) return c;
        const parsed = addSeatsSchema.safeParse(await readJson(request));
        if (!parsed.success) return fail(422, "seats must be a whole number of at least 1");
        const { error } = await c.db.rpc("add_event_seats", { _event_id: params.id, _seats: parsed.data.seats });
        if (error) return dbFail(error.message);
        const { data, error: e2 } = await c.db.from("events").select(EVENT_SELECT).eq("id", params.id).single();
        if (e2) return dbFail(e2.message);
        return json({ event: toApiEvent(data) });
      },
    },
  },
});