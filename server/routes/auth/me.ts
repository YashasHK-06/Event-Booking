import { authenticate, json } from "@/lib/api/http.server";

export const handlers = {
      GET: async ({ request }) => {
        const c = await authenticate(request);
        if (c instanceof Response) return c;
        return json({ id: c.userId, role: c.isAdmin ? "admin" : "customer" });
      },
};
