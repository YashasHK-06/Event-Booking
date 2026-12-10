import { createFileRoute } from "@tanstack/react-router";
import { authenticate, json } from "@/lib/api/http.server";

export const Route = createFileRoute("/api/auth/me")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const c = await authenticate(request);
        if (c instanceof Response) return c;
        return json({ id: c.userId, role: c.isAdmin ? "admin" : "customer" });
      },
    },
  },
});