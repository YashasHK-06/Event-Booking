import { createFileRoute } from "@tanstack/react-router";
import { authSchema } from "@/lib/api/contract";
import { clientFor, fail, json, readJson } from "@/lib/api/http.server";

export const Route = createFileRoute("/api/auth/login")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = authSchema.safeParse(await readJson(request));
        if (!parsed.success) return fail(422, "Invalid email or password");
        const db = clientFor();
        const { data, error } = await db.auth.signInWithPassword(parsed.data);
        if (error || !data.session) return fail(401, "Incorrect email or password");
        const authed = clientFor(data.session.access_token);
        const { data: isAdmin } = await authed.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
        return json({
          user: { id: data.user.id, email: data.user.email, role: isAdmin ? "admin" : "customer" },
          session: { accessToken: data.session.access_token, refreshToken: data.session.refresh_token, expiresAt: data.session.expires_at },
        });
      },
    },
  },
});