import { getStore } from "@netlify/blobs";

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  let b;
  try { b = await req.json(); } catch { return Response.json({ error: "Dati non validi" }, { status: 400 }); }

  const pwd = process.env.ADMIN_PASSWORD || "tiamovi22";
  if (b.password !== pwd) return Response.json({ error: "Password errata" }, { status: 401 });

  const store = getStore("tombola");
  const { blobs } = await store.list();
  const entries = (await Promise.all(blobs.map((x) => store.get(x.key, { type: "json" })))).filter(Boolean);
  return Response.json({ entries });
};

export const config = { path: "/api/admin" };
