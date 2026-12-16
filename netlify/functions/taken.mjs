import { getStore } from "@netlify/blobs";

export default async (req) => {
  const name = new URL(req.url).searchParams.get("name");
  const store = getStore("tombola");
  const { blobs } = await store.list();
  const all = (await Promise.all(blobs.map((x) => store.get(x.key, { type: "json" })))).filter(Boolean);
  const counts = { s1: {}, s2: {}, s3: {} };
  let mine = null;
  for (const e of all) {
    if (name && e.name === name) { mine = e; continue; }
    for (const sec of ["s1", "s2", "s3"]) for (const it of e[sec] || []) counts[sec][it] = (counts[sec][it] || 0) + 1;
  }
  return Response.json({ counts, mine }, { headers: { "Cache-Control": "no-store" } });
};

export const config = { path: "/api/taken" };
