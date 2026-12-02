// Stockage des profils d'un groupe, dans un Redis Upstash relié au projet Vercel.
// Un groupe = un hash Redis "boussole:<code>", une entrée par personne.
// Chaque personne ne peut modifier ou retirer que son propre profil, grâce à une clé secrète gardée dans son navigateur.

const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

const MAX_MEMBERS = 30;
const TTL_SECONDS = 60 * 60 * 24 * 400; // un groupe inactif disparaît après environ 13 mois

const RE_CODE = /^g-[a-z0-9]{6,24}$/;
const RE_ID = /^[a-z0-9]{8,40}$/;
const RE_SECRET = /^[a-z0-9]{16,64}$/;
const RE_QID = /^[a-z0-9_-]{1,20}$/i;

async function redis(...command) {
  const r = await fetch(REDIS_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
  });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || `redis ${r.status}`);
  return j.result;
}

function cleanProfile(p) {
  if (!p || typeof p !== "object") return null;
  const label = typeof p.label === "string" ? p.label.trim().slice(0, 40) : "";
  if (!label) return null;
  if (!Array.isArray(p.hist) || p.hist.length > 20) return null;
  const hist = [];
  for (const h of p.hist) {
    if (!h || typeof h.qid !== "string" || !RE_QID.test(h.qid)) return null;
    const picks = Array.isArray(h.picks) ? h.picks : [];
    if (picks.length > 2 || !picks.every((i) => Number.isInteger(i) && i >= 0 && i <= 4)) return null;
    hist.push({ qid: h.qid, picks, note: typeof h.note === "string" ? h.note.slice(0, 500) : "" });
  }
  if (!Array.isArray(p.prio) || p.prio.length > 3 || !p.prio.every((t) => typeof t === "string" && RE_QID.test(t))) return null;
  return { label, hist, prio: p.prio };
}

function parseEntry(raw) {
  try { return JSON.parse(raw); } catch { return null; }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!REDIS_URL || !REDIS_TOKEN) {
    return res.status(503).json({ error: "Stockage non configuré : ajoutez Upstash Redis dans l'onglet Storage du projet Vercel." });
  }
  try {
    if (req.method === "GET") {
      const code = String(req.query.g || "");
      if (!RE_CODE.test(code)) return res.status(400).json({ error: "Code de groupe invalide." });
      const flat = (await redis("HGETALL", `boussole:${code}`)) || [];
      const members = [];
      for (let i = 0; i < flat.length; i += 2) {
        const e = parseEntry(flat[i + 1]);
        if (e) members.push({ id: flat[i], label: e.label, hist: e.hist, prio: e.prio, updated: e.updated });
      }
      members.sort((a, b) => String(a.updated).localeCompare(String(b.updated)));
      return res.status(200).json({ members });
    }

    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const { g, id, secret } = body;
    if (!RE_CODE.test(g || "") || !RE_ID.test(id || "") || !RE_SECRET.test(secret || "")) {
      return res.status(400).json({ error: "Requête invalide." });
    }
    const key = `boussole:${g}`;
    const existing = parseEntry(await redis("HGET", key, id));
    if (existing && existing.secret !== secret) return res.status(403).json({ error: "Ce profil appartient à un autre appareil." });

    if (req.method === "POST") {
      const profile = cleanProfile(body.profile);
      if (!profile) return res.status(400).json({ error: "Profil invalide." });
      if (!existing && (await redis("HLEN", key)) >= MAX_MEMBERS) return res.status(409).json({ error: "Groupe complet." });
      await redis("HSET", key, id, JSON.stringify({ ...profile, secret, updated: new Date().toISOString() }));
      await redis("EXPIRE", key, TTL_SECONDS);
      return res.status(200).json({ ok: true });
    }

    if (req.method === "DELETE") {
      if (existing) await redis("HDEL", key, id);
      return res.status(200).json({ ok: true });
    }

    res.setHeader("Allow", "GET, POST, DELETE");
    return res.status(405).json({ error: "Méthode non autorisée." });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Erreur du serveur." });
  }
}
