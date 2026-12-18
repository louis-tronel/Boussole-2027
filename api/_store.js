// Accès Redis partagé par les fonctions de l'API (les fichiers commençant par « _ » ne sont pas des routes).
import { createClient } from "redis";

const REST_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REST_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const TCP_URL = process.env.REDIS_URL || process.env.KV_URL;
export const configured = Boolean((REST_URL && REST_TOKEN) || TCP_URL);

let tcpClient = null;
async function tcp() {
  if (!tcpClient) {
    const c = createClient({ url: TCP_URL, socket: { connectTimeout: 5000 } });
    c.on("error", (e) => console.error("redis", e.message));
    tcpClient = c.connect().then(() => c).catch((e) => { tcpClient = null; throw e; });
  }
  return tcpClient;
}

export async function redis(...command) {
  if (REST_URL && REST_TOKEN) {
    const r = await fetch(REST_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${REST_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(command),
    });
    const j = await r.json();
    if (!r.ok || j.error) throw new Error(j.error || `redis ${r.status}`);
    return j.result;
  }
  const c = await tcp();
  return c.sendCommand(command.map(String));
}
