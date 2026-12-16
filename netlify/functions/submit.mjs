import { getStore } from "@netlify/blobs";

const NAMES = ["vitto star","vitto mie","serena mai","serena muro","rosy","ally","giordy","patty","rebby","giovy","luigi","antonio","domenico","puzio","viola","gemmy","lilly","pietro"];
const S1 = ["pan gocciole","caramelle imbustate singolarmente","chupa chups","kinder cards","kinder bueno","cioccolatini","buste patatine piccole","altre merendine","altro"];
const S2 = ["coca cola","coca cola zero","tè pesca","tè limone","fanta","biscotti","patatine busta grande","nutella","pandoro","pancarrè","dolci fatti in casa","altro"];
const S3 = ["tombola","forchette","coltelli","bicchieri","tovaglioli"];

const UNLIMITED = ["altre merendine", "altro", "dolci fatti in casa"];
const limit = (sec, item) => sec === "s3" ? 4 : UNLIMITED.includes(item) ? Infinity : item === "pandoro" ? 2 : 1;

const ok = (arr, allowed) =>
  Array.isArray(arr) && arr.length >= 1 && arr.length <= 4 &&
  new Set(arr).size === arr.length && arr.every((x) => allowed.includes(x));

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  let b;
  try { b = await req.json(); } catch { return Response.json({ error: "Dati non validi" }, { status: 400 }); }

  if (!NAMES.includes(b.name) || !ok(b.s1, S1) || !ok(b.s2, S2) || !ok(b.s3, S3))
    return Response.json({ error: "Scelte non valide" }, { status: 400 });

  const notes = {};
  const need = [["s1","altre merendine"],["s1","altro"],["s2","altro"]];
  for (const [s, item] of need) {
    if (b[s].includes(item)) {
      const key = `${s}:${item}`;
      const t = String((b.notes || {})[key] || "").trim().slice(0, 200);
      if (!t) return Response.json({ error: "Specifica cosa porti" }, { status: 400 });
      notes[key] = t;
    }
  }

  const store = getStore("tombola");
  const { blobs } = await store.list();
  const others = (await Promise.all(blobs.filter((x) => x.key !== b.name).map((x) => store.get(x.key, { type: "json" })))).filter(Boolean);
  for (const sec of ["s1", "s2", "s3"]) {
    for (const item of b[sec]) {
      const taken = others.filter((e) => (e[sec] || []).includes(item)).length;
      if (taken >= limit(sec, item))
        return Response.json({ error: `"${item}" è già stato scelto da qualcun altro, scegline un'altra cosa.` }, { status: 409 });
    }
  }

  await store.setJSON(b.name, { name: b.name, s1: b.s1, s2: b.s2, s3: b.s3, notes, at: new Date().toISOString() });
  return Response.json({ ok: true });
};

export const config = { path: "/api/submit" };
