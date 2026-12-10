import { createFileRoute } from "@tanstack/react-router";
import { dbFail, json, requireAdmin } from "@/lib/api/http.server";

export const Route = createFileRoute("/api/admin/analytics")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const c = await requireAdmin(request);
        if (c instanceof Response) return c;
        const [{ data: events, error: e1 }, { data: bookings, error: e2 }] = await Promise.all([
          c.db.from("events").select("id, title, code, total_seats, available_seats, status"),
          c.db.from("bookings").select("event_id, quantity, total_minor, status, created_at").limit(5000),
        ]);
        if (e1 || e2) return dbFail((e1 ?? e2)!.message);
        const confirmed = bookings.filter((b) => b.status === "confirmed");
        const perEvent = events.map((e) => {
          const bs = confirmed.filter((b) => b.event_id === e.id);
          return {
            id: e.id, title: e.title, code: e.code, status: e.status,
            sold: e.total_seats - e.available_seats, capacity: e.total_seats,
            revenueMinor: bs.reduce((s, b) => s + b.total_minor, 0),
          };
        });
        return json({
          totals: {
            bookings: confirmed.length,
            cancellations: bookings.length - confirmed.length,
            ticketsSold: confirmed.reduce((s, b) => s + b.quantity, 0),
            revenueMinor: confirmed.reduce((s, b) => s + b.total_minor, 0),
            events: events.length,
          },
          perEvent,
        });
      },
    },
  },
});