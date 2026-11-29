// Revérification déterministe : l'adresse figure-t-elle toujours sur sa page source ?
// Usage : node scripts/diag-collecte-emails-presence.mts <retenues.json> <presence.json>
// Re-fetch HTML brut, décodage Cloudflare et entités, recherche de l'adresse exacte.
import { readFileSync, writeFileSync } from "node:fs";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
function decodeCf(hex: string) {
  const k = parseInt(hex.slice(0, 2), 16);
  let o = "";
  for (let i = 2; i < hex.length; i += 2) o += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ k);
  return o;
}
const [inPath, outPath] = process.argv.slice(2);
const rows: { key: string; email: string; source_url: string }[] = JSON.parse(readFileSync(inPath, "utf8"));
const cache = new Map<string, Promise<string | { error: string }>>();
const page = (u: string) => {
  if (!cache.has(u))
    cache.set(
      u,
      fetch(u, { headers: { "User-Agent": UA, "Accept-Language": "fr-FR,fr;q=0.9" }, redirect: "follow", signal: AbortSignal.timeout(25000) })
        .then(async (r) => (r.ok ? await r.text() : { error: `HTTP ${r.status}` }))
        .catch((e) => ({ error: String(e.message ?? e) })),
    );
  return cache.get(u)!;
};
const out: Record<string, { present: boolean | null; detail: string }> = {};
let next = 0;
async function worker() {
  while (next < rows.length) {
    const r = rows[next++];
    const h = await page(r.source_url);
    if (typeof h !== "string") {
      out[r.key] = { present: null, detail: h.error };
      continue;
    }
    let t = h.toLowerCase();
    for (const m of h.matchAll(/data-cfemail="([0-9a-f]+)"/gi)) t += " " + decodeCf(m[1]).toLowerCase();
    for (const m of h.matchAll(/email-protection#([0-9a-f]+)/gi)) t += " " + decodeCf(m[1]).toLowerCase();
    t = t.replace(/&#64;|&commat;|\\u0040/g, "@").replace(/%40/g, "@");
    out[r.key] = t.includes(r.email) ? { present: true, detail: "adresse présente dans le HTML" } : { present: false, detail: "absente du HTML brut (page rendue en JS ou adresse disparue)" };
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
writeFileSync(outPath, JSON.stringify({ checked_at: new Date().toISOString().slice(0, 10), results: out }, null, 1));
const v = Object.values(out);
console.log("présentes", v.filter((x) => x.present === true).length, "absentes", v.filter((x) => x.present === false).length, "erreurs fetch", v.filter((x) => x.present === null).length);
