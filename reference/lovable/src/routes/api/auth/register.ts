import { createFileRoute } from "@tanstack/react-router";
import { authSchema } from "@/lib/api/contract";
import { clientFor, fail, json, readJson } from "@/lib/api/http.server";

export const Route = createFileRoute("/api/auth/register")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = authSchema.safeParse(await readJson(request));
        if (!parsed.success) return fail(422, "Invalid email or password (min 8 characters)", parsed.error.issues);
        const origin = new URL(request.url).origin;
        const { data, error } = await clientFor().auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: { emailRedirectTo: origin, data: { name: parsed.data.name ?? "" } },
        });
        if (error) return fail(400, error.message);
        // New accounts always get the customer role server-side; admin is granted only by the database owner.
        return json({
          user: data.user ? { id: data.user.id, email: data.user.email } : null,
          session: data.session
            ? { accessToken: data.session.access_token, refreshToken: data.session.refresh_token, expiresAt: data.session.expires_at }
            : null,
          confirmationRequired: !data.session,
        }, 201);
      },
    },
  },
});