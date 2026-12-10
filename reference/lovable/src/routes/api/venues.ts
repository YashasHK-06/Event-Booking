import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { clientFor, dbFail, fail, json, readJson, requireAdmin } from "@/lib/api/http.server";

const venueSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(60),
  address: z.string().max(240).default(""),
  capacity: z.number().int().nonnegative(),
  isStadium: z.boolean().default(false),
});
type Row = { id: string; name: string; city: string; address: string; capacity: number; is_stadium: boolean };
const toApi = (v: Row) => ({ id: v.id, name: v.name, city: v.city, address: v.address, capacity: v.capacity, isStadium: v.is_stadium });

export const Route = createFileRoute("/api/venues")({
  server: {
    handlers: {
      GET: async () => {
        const { data, error } = await clientFor().from("venues").select("*").order("city");
        if (error) return dbFail(error.message);
        return json({ venues: data.map(toApi) });
      },
      POST: async ({ request }) => {
        const c = await requireAdmin(request);
        if (c instanceof Response) return c;
        const p = venueSchema.safeParse(await readJson(request));
        if (!p.success) return fail(422, "Invalid venue", p.error.issues);
        const row = { name: p.data.name, city: p.data.city, address: p.data.address, capacity: p.data.capacity, is_stadium: p.data.isStadium };
        const res = p.data.id
          ? await c.db.from("venues").update(row).eq("id", p.data.id).select("*").single()
          : await c.db.from("venues").insert(row).select("*").single();
        if (res.error) return dbFail(res.error.message);
        return json({ venue: toApi(res.data) }, p.data.id ? 200 : 201);
      },
      DELETE: async ({ request }) => {
        const c = await requireAdmin(request);
        if (c instanceof Response) return c;
        const id = new URL(request.url).searchParams.get("id");
        if (!id) return fail(422, "id required");
        const { error } = await c.db.from("venues").delete().eq("id", id);
        if (error) return dbFail(error.message);
        return new Response(null, { status: 204 });
      },
    },
  },
});