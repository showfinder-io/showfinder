// Mesure J+28 du test CTR 48 : extrait de GSC (dataState final) les métriques des 38 pages
// de tasks/ctr-test-48/groupes.json sur la fenêtre de mesure, et les compare à la référence.
// Usage : ./node_modules/.bin/tsx --env-file=.env.local scripts/diag-ctr-test-48-mesure.ts [start] [end]
import { readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const SECRETS_DIR = path.join(os.homedir(), "Projects", "glyphe", ".secrets");
const creds = JSON.parse(readFileSync(path.join(SECRETS_DIR, "gsc-oauth-credentials.json"), "utf-8"));
const token = JSON.parse(readFileSync(path.join(SECRETS_DIR, "google-oauth-token-gsc-ga4.json"), "utf-8"));
const SITE = "sc-domain:agoris.io";
const ORIGIN = "https://www.agoris.io";
const START = process.argv[2] ?? "2026-10-30";
const END = process.argv[3] ?? "2026-11-26";
const DIR = path.resolve("tasks/ctr-test-48");

type Row = { keys: string[]; clicks: number; impressions: number; ctr: number; position: number };
type Metrics = { clicks: number; impressions: number; ctr: number; position: number };
type GroupPage = { page: string; slug: string; locale: string; end_date: string; stratum: string };

async function accessToken(): Promise<string> {
  const c = creds.installed ?? creds.web;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: c.client_id,
      client_secret: c.client_secret,
      refresh_token: token.refresh_token,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) throw new Error(`OAuth ${res.status} ${await res.text()}`);
  return ((await res.json()) as { access_token: string }).access_token;
}

async function query(tok: string, body: object): Promise<Row[]> {
  const out: Row[] = [];
  for (let startRow = 0; ; startRow += 25000) {
    const res = await fetch(
      `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/searchAnalytics/query`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${tok}`, "Content-Type": "application/json" },
        body: JSON.stringify({ startDate: START, endDate: END, rowLimit: 25000, startRow, dataState: "final", ...body }),
      }
    );
    if (!res.ok) throw new Error(`GSC ${res.status} ${await res.text()}`);
    const rows = ((await res.json()) as { rows?: Row[] }).rows ?? [];
    out.push(...rows);
    if (rows.length < 25000) return out;
  }
}

function agg(list: (Metrics | null)[]) {
  const present = list.filter((m): m is Metrics => m !== null);
  const clicks = present.reduce((s, m) => s + m.clicks, 0);
  const impressions = present.reduce((s, m) => s + m.impressions, 0);
  // Position agrégée pondérée par les impressions (convention GSC)
  const position = impressions ? present.reduce((s, m) => s + m.position * m.impressions, 0) / impressions : 0;
  return { clicks, impressions, ctr: impressions ? clicks / impressions : 0, position };
}

async function main() {
  const tok = await accessToken();

  // Contrôle de complétude : chaque jour de la fenêtre doit exister en données finales
  const days = (await query(tok, { dimensions: ["date"] })).map((r) => r.keys[0]).sort();
  const expected: string[] = [];
  for (let d = new Date(`${START}T00:00:00Z`); d <= new Date(`${END}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1))
    expected.push(d.toISOString().slice(0, 10));
  const missing = expected.filter((d) => !days.includes(d));
  console.log(`Jours finaux : ${days.length}/${expected.length}, dernier : ${days.at(-1)}`);
  if (missing.length) {
    console.error(`Données non finales pour : ${missing.join(", ")}. Arrêt.`);
    process.exit(2);
  }

  const groups = JSON.parse(readFileSync(path.join(DIR, "groupes.json"), "utf-8")) as {
    treated: GroupPage[];
    control: GroupPage[];
  };
  const baseline = JSON.parse(readFileSync(path.join(DIR, "baseline-2026-09-30_2026-10-27.json"), "utf-8")) as ({
    page: string;
  } & Metrics)[];
  const baseBy = new Map(baseline.map((b) => [b.page, b]));

  const rows = await query(tok, { dimensions: ["page"] });
  const afterBy = new Map(rows.map((r) => [r.keys[0], r]));

  const pick = (m: Metrics | Row | undefined): Metrics | null =>
    m ? { clicks: m.clicks, impressions: m.impressions, ctr: m.ctr, position: m.position } : null;

  const result: Record<string, unknown> = { window: { start: START, end: END }, dataState: "final", groups: {} };
  for (const g of ["treated", "control"] as const) {
    const pages = groups[g].map((p) => {
      const url = ORIGIN + p.page;
      const before = pick(baseBy.get(url));
      const after = pick(afterBy.get(url));
      const dPos = before && after ? after.position - before.position : null;
      return {
        page: p.page,
        stratum: p.stratum,
        end_date: p.end_date,
        before,
        after,
        delta_ctr_pts: before && after ? (after.ctr - before.ctr) * 100 : null,
        delta_position: dPos,
        // D5 : position qui bouge de plus de 2 rangs, ou page absente d'une des deux fenêtres
        conclusive: dPos !== null && Math.abs(dPos) <= 2,
      };
    });
    const before = agg(pages.map((p) => p.before));
    const after = agg(pages.map((p) => p.after));
    (result.groups as Record<string, unknown>)[g] = {
      before,
      after,
      delta_ctr_pts: (after.ctr - before.ctr) * 100,
      delta_ctr_rel: before.ctr ? (after.ctr - before.ctr) / before.ctr : null,
      pages,
    };
  }

  const out = path.join(DIR, `mesure-${START}_${END}.json`);
  writeFileSync(out, JSON.stringify(result, null, 2));
  console.log(`Écrit : ${out}`);
  for (const g of ["treated", "control"]) {
    const r = (result.groups as Record<string, { before: Metrics; after: Metrics; delta_ctr_pts: number; delta_ctr_rel: number }>)[g];
    console.log(
      `${g}\tavant ${r.before.clicks}/${r.before.impressions} = ${(r.before.ctr * 100).toFixed(2)} % pos ${r.before.position.toFixed(1)}` +
        `\taprès ${r.after.clicks}/${r.after.impressions} = ${(r.after.ctr * 100).toFixed(2)} % pos ${r.after.position.toFixed(1)}` +
        `\tΔ ${r.delta_ctr_pts.toFixed(2)} pts (${(r.delta_ctr_rel * 100).toFixed(1)} %)`
    );
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
