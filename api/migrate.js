// TEMPORAIRE — migration des groupes en clair (boussole:g-…) vers le format chiffré (boussole2:…).
// Réservé à l'auteur (clé FEEDBACK_KEY). ?key=… : inventaire ; &dump=1 : sauvegarde ; &run=1 : migration.
// Les anciennes clés sont renommées boussole:bak:… et expirent après 7 jours. À supprimer après usage.
import { createHash, pbkdf2Sync, randomBytes, createCipheriv } from "node:crypto";
import { redis, configured } from "./_store.js";

const SALT = "boussole2027-v2", ITER = 150000;
const sha = (s) => createHash("sha256").update(s).digest("hex");
export function derive(code) {
  const b = pbkdf2Sync(code, SALT, ITER, 64, "sha256");
  return { key: b.subarray(0, 32), gid: b.subarray(32, 64).toString("hex") };
}
export function encrypt(key, obj) {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([c.update(JSON.stringify(obj), "utf8"), c.final(), c.getAuthTag()]);
  return { iv: iv.toString("base64"), ct: ct.toString("base64") };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!configured || !process.env.FEEDBACK_KEY || req.query.key !== process.env.FEEDBACK_KEY) return res.status(403).json({ error: "Accès refusé." });
  const keys = []; let cur = "0";
  do { const [next, ks] = await redis("SCAN", cur, "MATCH", "boussole:g-*", "COUNT", 1000); cur = String(next); keys.push(...ks); } while (cur !== "0");
  const out = { groups: keys.length, members: 0, migrated: 0, dump: {} };
  for (const k of keys) {
    const code = k.slice("boussole:".length);
    if (!/^g-[a-z0-9]{6,24}$/.test(code)) continue;
    const flat = (await redis("HGETALL", k)) || [];
    if (req.query.dump === "1") out.dump[code] = flat;
    out.members += flat.length / 2;
    if (req.query.run !== "1") continue;
    const { key, gid } = derive(code), nk = `boussole2:${gid}`;
    for (let i = 0; i < flat.length; i += 2) {
      let e; try { e = JSON.parse(flat[i + 1]); } catch { continue; }
      if (!e || !e.secret) continue;
      const enc = encrypt(key, { label: e.label, hist: e.hist, prio: e.prio });
      await redis("HSET", nk, flat[i], JSON.stringify({ ...enc, sh: sha(e.secret), updated: e.updated || new Date().toISOString() }));
      out.migrated++;
    }
    await redis("EXPIRE", nk, 60 * 60 * 24 * 400);
    if (Number(await redis("HLEN", nk)) >= flat.length / 2) {
      await redis("RENAME", k, `boussole:bak:${code}`);
      await redis("EXPIRE", `boussole:bak:${code}`, 60 * 60 * 24 * 7);
    }
  }
  if (req.query.dump !== "1") delete out.dump;
  return res.status(200).json(out);
}
