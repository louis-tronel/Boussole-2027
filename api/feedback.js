// Retours des utilisateurs (bouton « Donner un avis »), gardés dans le même Redis que les groupes.
// POST : enregistre un retour anonyme. GET ?key=… : lecture réservée à l'auteur (variable FEEDBACK_KEY).

import { createClient } from "redis";

const REST_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REST_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const TCP_URL = process.env.REDIS_URL || process.env.KV_URL;
const configured = Boolean((REST_URL && REST_TOKEN) || TCP_URL);
const LIST = "boussole:feedback", LAST = "boussole:feedback:lastread";

let tcpClient = null;
async function tcp() {
  if (!tcpClient) {
    const c = createClient({ url: TCP_URL, socket: { connectTimeout: 5000 } });
    c.on("error", (e) => console.error("redis", e.message));
    tcpClient = c.connect().then(() => c).catch((e) => { tcpClient = null; throw e; });
  }
  return tcpClient;
}
async function redis(...command) {
  if (REST_URL && REST_TOKEN) {
    const r = await fetch(REST_URL, { method: "POST", headers: { Authorization: `Bearer ${REST_TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify(command) });
    const j = await r.json();
    if (!r.ok || j.error) throw new Error(j.error || `redis ${r.status}`);
    return j.result;
  }
  const c = await tcp();
  return c.sendCommand(command.map(String));
}
const str = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!configured) return res.status(503).json({ error: "Stockage non configuré." });
  try {
    if (req.method === "POST") {
      const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
      const text = str(b.text, 2000);
      if (text.length < 2) return res.status(400).json({ error: "Message vide." });
      const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "?";
      const rl = `boussole:fbrl:${ip}`;
      const n = await redis("INCR", rl);
      if (n === 1) await redis("EXPIRE", rl, 3600);
      if (n > 10) return res.status(429).json({ error: "Trop de messages envoyés. Réessayez dans une heure." });
      const item = { t: new Date().toISOString(), text, from: str(b.from, 60), page: str(b.page, 30), group: /^g-[a-z0-9]{6,24}$/.test(b.group || "") ? b.group : "" };
      await redis("LPUSH", LIST, JSON.stringify(item));
      await redis("LTRIM", LIST, 0, 499);
      return res.status(200).json({ ok: true });
    }
    if (req.method === "GET") {
      const key = process.env.FEEDBACK_KEY;
      if (!key || String(req.query.key || "") !== key) return res.status(403).json({ error: "Accès refusé." });
      const raw = (await redis("LRANGE", LIST, 0, 499)) || [];
      const items = raw.map((r) => { try { return JSON.parse(r); } catch { return null; } }).filter(Boolean);
      const last = (await redis("GET", LAST)) || "";
      const fresh = req.query.all === "1" ? items : items.filter((i) => i.t > last);
      if (req.query.mark === "1" && items.length) await redis("SET", LAST, items[0].t);
      return res.status(200).json({ unread: fresh.length, total: items.length, lastRead: last, items: fresh });
    }
    return res.status(405).json({ error: "Méthode non autorisée." });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Erreur du serveur, réessayez plus tard." });
  }
}
