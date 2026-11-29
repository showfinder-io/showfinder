/* eslint-disable @typescript-eslint/no-explicit-any -- JSON intermédiaire de la chaîne (jugements, retenues), relu sans schéma TS ; les champs utilisés sont contrôlés en code et les lignes insérées passent les garde-fous de contact-emails-apply.mts */
// Construit le fichier final à insérer (resultats.json) à partir des adresses retenues,
// de la revérification indépendante (verdicts) et du contrôle de présence (presence).
// Usage : node scripts/diag-collecte-emails-final.mts <dossier complet> <salons.json> <sortie.json>
// Règles : seules les adresses confirmées par le second agent ET retrouvées sur leur page (fetch,
// ou capture Chrome verbatim) sont gardées. Une adresse générale d'organisateur couvre tous ses salons,
// sauf ceux qui ont une adresse dédiée.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const [dir, salonsPath, outPath] = process.argv.slice(2);
const today = new Date().toISOString().slice(0, 10);
const salons: { id: string; slug: string; organizer_name: string }[] = JSON.parse(readFileSync(salonsPath, "utf8"));
const salonId = new Map(salons.map((s) => [s.slug, s.id]));
const jsonl = (p: string) => (existsSync(p) ? readFileSync(p, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
const host = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

type Ret = any;
const sets: { rows: Ret[]; verdicts: Map<string, any>; presence: Record<string, any> | null; label: string }[] = [
  {
    label: "fetch",
    rows: JSON.parse(readFileSync(`${dir}/retenues.json`, "utf8")),
    verdicts: new Map(jsonl(`${dir}/verdicts.jsonl`).map((v) => [v.key, v])),
    presence: JSON.parse(readFileSync(`${dir}/presence.json`, "utf8")).results,
  },
];
if (existsSync(`${dir}/retenues-capture.json`))
  sets.push({
    label: "capture Chrome",
    rows: JSON.parse(readFileSync(`${dir}/retenues-capture.json`, "utf8")),
    verdicts: new Map(jsonl(`${dir}/verdicts-capture.jsonl`).map((v) => [v.key, v])),
    presence: null, // capture verbatim dans Chrome : la présence est constatée par la capture elle-même
  });

const kept: Ret[] = [];
const report = { confirmees: 0, rejetees: 0, absentes: 0, reclassees_salon: 0 };
for (const s of sets) {
  for (const r of s.rows) {
    const v = s.verdicts.get(r.key);
    if (!v) throw new Error(`verdict manquant ${s.label} ${r.key}`);
    if (s.presence && s.presence[r.key]?.present !== true) {
      report.absentes++;
      continue;
    }
    if (v.verdict === "confirmee") {
      report.confirmees++;
      kept.push({ ...r, verified_motif: v.motif });
      continue;
    }
    // Rejet pour « boîte dédiée à un seul salon » proposée comme contact général : on la garde pour ce salon
    // si la page source est sur le site d'un seul salon de l'organisateur.
    if (r.scope === "organizer" && /salon/i.test(v.motif) && /(seul|unique|dédiée|dedie|spécifique|propre)/i.test(v.motif)) {
      const match = (r.salons ?? []).filter((x: any) => host(x.site) && host(x.site) === host(r.source_url));
      if (match.length === 1) {
        report.reclassees_salon++;
        kept.push({ ...r, scope: "salon", salon_slug: match[0].slug, verified_motif: `reclassée pour le seul salon ${match[0].slug} : ${v.motif}` });
        continue;
      }
    }
    report.rejetees++;
  }
}

// Arbitrages de Julien (ex. Videlio, 2026-11-29) : adresses déjà confirmées par un second agent pendant le pilote
if (existsSync(`${dir}/ajouts-julien.json`)) for (const r of JSON.parse(readFileSync(`${dir}/ajouts-julien.json`, "utf8"))) kept.push(r);

// Prudence : chez un organisateur multi-salons, une adresse « générale » dont le domaine est celui
// du site d'un seul de ses salons n'est rattachée qu'à ce salon.
const regOf = (h: string) => h.split(".").slice(-2).join(".");
for (const r of kept) {
  if (r.scope !== "organizer" || (r.salons ?? []).length < 2) continue;
  const d = regOf(r.email.split("@")[1]);
  const m = r.salons.filter((s: any) => host(s.site) && regOf(host(s.site)) === d);
  if (m.length === 1 && m.length < r.salons.length) {
    r.scope = "salon";
    r.salon_slug = m[0].slug;
    r.verified_motif = `${r.verified_motif ?? ""} ; rattachée au seul salon ${m[0].slug} (domaine de son site)`;
    report.reclassees_salon++;
  }
}

// Expansion en lignes de table
const rows: any[] = [];
const bySalon = new Map<string, any>();
for (const r of kept.filter((x) => x.scope === "salon")) {
  const id = salonId.get(r.salon_slug);
  if (!id) throw new Error(`salon inconnu ${r.salon_slug}`);
  if (!bySalon.has(id)) bySalon.set(id, { ...r, salon_id: id });
}
for (const r of kept.filter((x) => x.scope === "organizer")) {
  for (const s of r.salons ?? []) {
    const id = s.id ?? salonId.get(s.slug);
    if (!id) throw new Error(`salon inconnu ${s.slug}`);
    if (!bySalon.has(id)) bySalon.set(id, { ...r, salon_id: id });
  }
}
for (const r of bySalon.values())
  rows.push({
    entity_type: "salon",
    provider_id: null,
    salon_id: r.salon_id,
    scope: r.scope,
    organizer_name: r.organizer_name,
    email: r.email,
    source_url: r.source_url,
    source_excerpt: r.source_excerpt,
    collected_at: today,
    verified_at: today,
  });
for (const r of kept.filter((x) => x.scope === "provider"))
  rows.push({
    entity_type: "provider",
    provider_id: r.provider_id,
    salon_id: null,
    scope: "provider",
    organizer_name: null,
    email: r.email,
    source_url: r.source_url,
    source_excerpt: r.source_excerpt,
    collected_at: today,
    verified_at: today,
  });

writeFileSync(outPath, JSON.stringify({ built_at: today, report, kept, rows }, null, 1));
console.log(report, "lignes", rows.length, "salons couverts", rows.filter((r) => r.entity_type === "salon").length, "prestataires", rows.filter((r) => r.entity_type === "provider").length);
