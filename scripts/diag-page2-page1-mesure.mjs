// Mesure J+28 du chantier page 2 vers page 1 (todo K6).
// Compare, sur la liste figée de reference.json, deux exports GSC faits par diag-page2-page1-export.ts :
// la fenêtre de référence et la fenêtre de mesure. Témoin de saisonnalité : pages en position 4-10
// pendant la référence, hors liste.
// Usage : node scripts/diag-page2-page1-mesure.mjs <dossierRef> <dossierMesure>
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const [REF_DIR, MES_DIR] = process.argv.slice(2);
if (!REF_DIR || !MES_DIR) throw new Error("Usage : <dossierRef> <dossierMesure>");

const base = "tasks/page2-page1";
const reference = JSON.parse(readFileSync(`${base}/reference.json`, "utf8"));
const frozen = reference.pages.map((p) => p.url);

// Les 53 pages priorisées : premières colonnes du tableau de priorisation.md
const prio = new Set(
  readFileSync(`${base}/priorisation.md`, "utf8")
    .split("\n")
    .map((l) => l.match(/^\| \d+ \| (\/[^ |]+) \|/))
    .filter(Boolean)
    .map((m) => m[1]),
);

const load = (dir) => {
  const m = new Map();
  for (const r of JSON.parse(readFileSync(path.join(dir, "pages.json"), "utf8"))) {
    const url = new URL(r.keys[0]).pathname.replace(/\/$/, "") || "/";
    m.set(url, { clicks: r.clicks, imp: r.impressions, pos: r.position });
  }
  return m;
};
const ref = load(REF_DIR);
const mes = load(MES_DIR);

const agg = (urls, src) => {
  let clicks = 0, imp = 0, posW = 0;
  for (const u of urls) {
    const r = src.get(u);
    if (!r) continue;
    clicks += r.clicks; imp += r.imp; posW += r.pos * r.imp;
  }
  return { n: urls.length, clicks, imp, ctr: imp ? (100 * clicks) / imp : 0, pos: imp ? posW / imp : null };
};

const groups = {
  "Priorisées (53)": frozen.filter((u) => prio.has(u)),
  "Autres pages de la liste": frozen.filter((u) => !prio.has(u) && !/^\/(en\/)?(lieux|prestataires)\//.test(u)),
  "Lieux et prestataires de la liste": frozen.filter((u) => !prio.has(u) && /^\/(en\/)?(lieux|prestataires)\//.test(u)),
  "Liste entière (189)": frozen,
};
const frozenSet = new Set(frozen);
groups["Témoin : position 4-10 en référence, hors liste"] = [...ref.entries()]
  .filter(([u, r]) => !frozenSet.has(u) && r.pos >= 3.5 && r.pos < 10.5)
  .map(([u]) => u);

const rows = [];
for (const [name, urls] of Object.entries(groups)) {
  const a = agg(urls, ref), b = agg(urls, mes);
  const page1 = urls.filter((u) => (mes.get(u)?.pos ?? 99) < 10.5).length;
  const absent = urls.filter((u) => !mes.has(u)).length;
  rows.push({ name, n: urls.length, ref: a, mes: b, page1, absent });
}

const perPage = frozen
  .map((u) => ({ url: u, prio: prio.has(u), ref: ref.get(u) ?? null, mes: mes.get(u) ?? null }))
  .sort((x, y) => (y.mes?.clicks ?? 0) - (x.mes?.clicks ?? 0));

const out = path.join(MES_DIR, "mesure.json");
writeFileSync(out, JSON.stringify({ refDir: REF_DIR, mesDir: MES_DIR, prioCount: prio.size, rows, perPage }, null, 2));

const f = (x, d = 1) => (x == null ? "n/a" : x.toFixed(d).replace(".", ","));
console.log(`Priorisées lues : ${prio.size}`);
for (const r of rows) {
  console.log(
    `${r.name} [${r.n}] : clics ${r.ref.clicks} → ${r.mes.clicks}, impr. ${r.ref.imp} → ${r.mes.imp}, CTR ${f(r.ref.ctr, 2)} % → ${f(r.mes.ctr, 2)} %, pos. ${f(r.ref.pos)} → ${f(r.mes.pos)}, en page 1 après : ${r.page1}, absentes après : ${r.absent}`,
  );
}
console.log(`→ ${out}`);
