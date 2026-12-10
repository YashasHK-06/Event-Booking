import { createFileRoute } from "@tanstack/react-router";
import { bookSchema } from "@/lib/api/contract";
import { authenticate, dbFail, fail, json, readJson, toApiBooking } from "@/lib/api/http.server";

export const Route = createFileRoute("/api/events/$id/book")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const c = await authenticate(request);
        if (c instanceof Response) return c;
        const parsed = bookSchema.safeParse(await readJson(request));
        if (!parsed.success) return fail(422, "tickets must be a whole number of at least 1");
        const { data, error } = await c.db.rpc("book_event", { _event_id: params.id, _quantity: parsed.data.tickets });
        if (error) return dbFail(error.message);
        return json({ booking: toApiBooking(data) }, 201);
      },
    },
  },
});