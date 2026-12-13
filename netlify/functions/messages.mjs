import { getStore } from "@netlify/blobs";

const SEED = [
  { id: "1797151480200-gicxot", name: "وجدان", role: "طالبة", kind: "رسالة شكر", msg: "لكم مني فائق التقدير والاحترااام", at: 1797151480200 },
];
const ROLES = ["طالبة", "معلمة", "إدارية", "ولي أمر"];
const KINDS = ["رسالة شكر", "دعاء", "بيت شعر"];
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export default async (req) => {
  const store = getStore({ name: "yamal-alez", consistency: "strong" });
  if (!(await store.get("seeded"))) {
    for (const m of SEED) await store.setJSON("m/" + m.id, m);
    await store.set("seeded", "1");
  }
  if (req.method === "GET") {
    const { blobs } = await store.list({ prefix: "m/" });
    const messages = (await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })))).filter(Boolean);
    messages.sort((a, b) => a.at - b.at);
    return json({ messages });
  }
  if (req.method === "POST") {
    let b;
    try { b = await req.json(); } catch { return json({ error: "bad json" }, 400); }
    const name = String(b.name || "").trim().slice(0, 30);
    const msg = String(b.msg || "").trim().slice(0, 200);
    if (!name || !msg) return json({ error: "الاسم والرسالة مطلوبة" }, 400);
    const at = Date.now();
    const message = {
      id: at + "-" + Math.random().toString(36).slice(2, 8),
      name, msg, at,
      role: ROLES.includes(b.role) ? b.role : ROLES[0],
      kind: KINDS.includes(b.kind) ? b.kind : KINDS[0],
    };
    await store.setJSON("m/" + message.id, message);
    return json({ message }, 201);
  }
  if (req.method === "DELETE") {
    const url = new URL(req.url);
    const key = Netlify.env.get("ADMIN_KEY");
    if (!key || url.searchParams.get("key") !== key) return json({ error: "forbidden" }, 403);
    await store.delete("m/" + (url.searchParams.get("id") || ""));
    return json({ ok: true });
  }
  return json({ error: "method not allowed" }, 405);
};

export const config = { path: "/api/messages" };
