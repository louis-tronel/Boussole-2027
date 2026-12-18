// Profils des groupes, chiffrés dans le navigateur.
// Le navigateur tire du code du groupe (que le serveur ne reçoit jamais) une clé de chiffrement et un identifiant de groupe.
// Le serveur ne stocke donc que des blocs illisibles, rangés sous cet identifiant : sans le code, personne ne peut lire
// les réponses d'un groupe, pas même l'auteur du site.
// Chaque personne ne peut modifier ou retirer que son propre profil, grâce à une clé secrète gardée dans son navigateur
// (le serveur n'en garde qu'une empreinte).

import { createHash } from "node:crypto";
import { redis, configured } from "./_store.js";

const MAX_MEMBERS = 30;
const TTL_SECONDS = 60 * 60 * 24 * 400; // un groupe inactif disparaît après environ 13 mois
const RE_GID = /^[a-f0-9]{64}$/;
const RE_ID = /^[a-z0-9]{8,40}$/;
const RE_SECRET = /^[a-z0-9]{16,64}$/;
const RE_IV = /^[A-Za-z0-9+/]{16}$/;           // 12 octets en base64
const RE_CT = /^[A-Za-z0-9+/]+={0,2}$/;
const MAX_CT = 60000;

const key = (gid) => `boussole2:${gid}`;
const sha = (s) => createHash("sha256").update(s).digest("hex");
const parse = (raw) => { try { return JSON.parse(raw); } catch { return null; } };

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!configured) return res.status(503).json({ error: "Stockage non configuré." });
  try {
    if (req.method === "GET") {
      if (req.query.g) return res.status(410).json({ error: "Cette version de la page est périmée : rechargez-la." });
      const gid = String(req.query.h || "");
      if (!RE_GID.test(gid)) return res.status(400).json({ error: "Groupe invalide." });
      const flat = (await redis("HGETALL", key(gid))) || [];
      const members = [];
      for (let i = 0; i < flat.length; i += 2) {
        const e = parse(flat[i + 1]);
        if (e && e.iv && e.ct) members.push({ id: flat[i], iv: e.iv, ct: e.ct, updated: e.updated });
      }
      members.sort((a, b) => String(a.updated).localeCompare(String(b.updated)));
      return res.status(200).json({ members });
    }

    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    if (body.g) return res.status(410).json({ error: "Cette version de la page est périmée : rechargez-la." });
    const { h, id, secret } = body;
    if (!RE_GID.test(h || "") || !RE_ID.test(id || "") || !RE_SECRET.test(secret || "")) return res.status(400).json({ error: "Requête invalide." });
    const k = key(h);
    const existing = parse(await redis("HGET", k, id));
    if (existing && existing.sh !== sha(secret)) return res.status(403).json({ error: "Ce profil appartient à un autre appareil." });

    if (req.method === "POST") {
      const { iv, ct } = body;
      if (!RE_IV.test(iv || "") || !RE_CT.test(ct || "") || ct.length > MAX_CT) return res.status(400).json({ error: "Profil invalide." });
      if (!existing && Number(await redis("HLEN", k)) >= MAX_MEMBERS) return res.status(409).json({ error: "Groupe complet." });
      await redis("HSET", k, id, JSON.stringify({ iv, ct, sh: sha(secret), updated: new Date().toISOString() }));
      await redis("EXPIRE", k, TTL_SECONDS);
      return res.status(200).json({ ok: true });
    }
    if (req.method === "DELETE") {
      if (existing) await redis("HDEL", k, id);
      return res.status(200).json({ ok: true });
    }
    res.setHeader("Allow", "GET, POST, DELETE");
    return res.status(405).json({ error: "Méthode non autorisée." });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Le stockage ne répond pas pour le moment." });
  }
}
