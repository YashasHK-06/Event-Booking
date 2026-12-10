import { createFileRoute } from "@tanstack/react-router";
import { authenticate, dbFail, json, toApiBooking } from "@/lib/api/http.server";

export const Route = createFileRoute("/api/bookings/$id/cancel")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const c = await authenticate(request);
        if (c instanceof Response) return c;
        const { data, error } = await c.db.rpc("cancel_booking", { _booking_id: params.id });
        if (error) return dbFail(error.message);
        return json({ booking: toApiBooking(data) });
      },
    },
  },
});