/* eslint-disable @typescript-eslint/no-explicit-any -- JSON intermédiaire de la chaîne (jugements, retenues), relu sans schéma TS ; les champs utilisés sont contrôlés en code et les lignes insérées passent les garde-fous de contact-emails-apply.mts */
// Liste des adresses retenues (générales, par salon, prestataires) à revérifier.
// Usage : node scripts/diag-collecte-emails-retenues.mts <sortie.json> <jugements.json> <entites.json> [<jugements.json> <entites.json> ...]
import { readFileSync, writeFileSync } from "node:fs";
const [out, ...pairs] = process.argv.slice(2);
const rows: any[] = [];
for (let i = 0; i < pairs.length; i += 2) {
  const results = JSON.parse(readFileSync(pairs[i], "utf8")).results;
  const ents = JSON.parse(readFileSync(pairs[i + 1], "utf8"));
  for (const r of results) {
    const e = ents.find((x: any) => (x.slug ?? x.name) === r.entity);
    if (!e) throw new Error(`entité introuvable ${r.entity}`);
    const base = { entity: r.entity, type: r.type, provider_id: e.type === "provider" ? e.id ?? null : null, organizer_name: e.type === "organizer" ? e.name : null, salons: e.salons?.map((s: any) => ({ id: s.id ?? null, slug: s.slug, name: s.name, site: s.site })) };
    if (r.decision) rows.push({ ...base, scope: e.type === "provider" ? "provider" : "organizer", salon_slug: null, ...r.decision });
    for (const s of r.salonSpecific ?? []) rows.push({ ...base, scope: "salon", salon_slug: s.salon_slug, email: s.email, source_url: s.source_url, source_excerpt: s.source_excerpt });
  }
}
rows.forEach((r, i) => (r.key = `r${i}`));
writeFileSync(out, JSON.stringify(rows, null, 1));
console.log("adresses à revérifier", rows.length);
