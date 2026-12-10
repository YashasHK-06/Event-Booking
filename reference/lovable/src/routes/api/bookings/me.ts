import { createFileRoute } from "@tanstack/react-router";
import { authenticate, dbFail, json, toApiBooking } from "@/lib/api/http.server";

export const Route = createFileRoute("/api/bookings/me")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const c = await authenticate(request);
        if (c instanceof Response) return c;
        const { data, error } = await c.db.from("bookings")
          .select("*, events(*, venues(name, is_stadium))")
          .eq("user_id", c.userId).order("created_at", { ascending: false });
        if (error) return dbFail(error.message);
        return json({ bookings: data.map(toApiBooking) });
      },
    },
  },
});