/**
 * Patchs de textes relus sur quatre tables (chantiers de longue traîne du 2026-11-29).
 *
 * export <dir> <table>:<slug> ...  écrit <dir>/avant/<table>.<slug>.json (colonnes autorisées, valeurs actuelles)
 * apply  <dir> [--apply] [<table>.<slug> ...]  lit <dir>/patchs/*.json (ou seulement ceux nommés) et les applique (dry-run par défaut)
 *
 * Format d'un patch : { "table": "...", "slug": "...", "fields": { "<colonne>": "<nouvelle valeur>" } }
 * Verrou : la valeur actuelle en base de chaque colonne modifiée doit être identique à celle de
 * <dir>/avant/<table>.<slug>.json, sinon le patch est rejeté (quelqu'un a écrit entre-temps).
 * Contrôles : colonnes en liste blanche, aucun tiret cadratin, pas de table pipe, MDX compilable,
 * composants limités à ceux déjà présents avant et aux trois composants de base, description de
 * lieu d'au moins 80 caractères (sinon la page passe en noindex).
 *
 * Usage : ./node_modules/.bin/tsx --env-file=.env.local scripts/diag-patch-textes.ts export handoff/longue-traine-6 venues:meett-toulouse
 *         ./node_modules/.bin/tsx --env-file=.env.local scripts/diag-patch-textes.ts apply handoff/longue-traine-6 [--apply]
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const COLUMNS: Record<string, string[]> = {
  provider_hubs: ["h1", "h1_en", "seo_title", "seo_title_en", "seo_description", "seo_description_en", "editorial_mdx", "editorial_mdx_en"],
  venues: ["description", "description_en", "seo_title_en", "seo_description_en", "editorial_mdx", "editorial_mdx_en"],
  salons: ["seo_title", "seo_title_en", "seo_description", "seo_description_en", "name", "description", "description_en"],
  sectors: ["description", "description_en", "editorial_mdx", "editorial_mdx_en"],
};
const BASE_COMPONENTS = ["HistoryTable", "BudgetTable", "DataMissing"];

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
const [MODE, DIR, ...REST] = process.argv.slice(2);
const APPLY = REST.includes("--apply");

const components = (s: string) => new Set([...s.matchAll(/<\/?([A-Za-z][A-Za-z0-9]*)/g)].map((m) => m[1]));

async function checks(table: string, col: string, before: string | null, after: string): Promise<string[]> {
  const issues: string[] = [];
  if (after.includes("—")) issues.push(`${col} : tiret cadratin`);
  if (table === "venues" && col.startsWith("description") && after.length < 80) issues.push(`${col} : moins de 80 caractères (noindex)`);
  if (!col.startsWith("editorial_mdx")) return issues;
  if (/^\s*\|.*\|\s*$/m.test(after)) issues.push(`${col} : table en syntaxe pipe`);
  const allowed = new Set([...BASE_COMPONENTS, ...components(before ?? "")]);
  for (const c of components(after)) if (!allowed.has(c)) issues.push(`${col} : composant non autorisé <${c}>`);
  try {
    const { compile } = await import("@mdx-js/mdx");
    await compile(after, { outputFormat: "function-body" });
  } catch (e) {
    issues.push(`${col} : MDX non compilable (${(e as Error).message.slice(0, 120)})`);
  }
  return issues;
}

async function exportRows() {
  mkdirSync(join(DIR, "avant"), { recursive: true });
  for (const ref of REST) {
    const [table, slug] = ref.split(":");
    if (!COLUMNS[table]) throw new Error(`table non autorisée : ${table}`);
    const { data, error } = await sb.from(table).select(["slug", ...COLUMNS[table]].join(",")).eq("slug", slug).single();
    if (error) throw new Error(`${ref}: ${error.message}`);
    writeFileSync(join(DIR, "avant", `${table}.${slug}.json`), JSON.stringify(data, null, 2));
    console.log(`export ${ref}`);
  }
}

async function applyPatches() {
  console.log(APPLY ? "=== APPLY ===" : "=== DRY-RUN ===");
  // Filtre optionnel : n'appliquer que les patchs nommés (<table>.<slug>), pour ne jamais écrire un patch pas encore relu.
  const only = REST.filter((a) => !a.startsWith("--"));
  const files = readdirSync(join(DIR, "patchs"))
    .filter((f) => f.endsWith(".json"))
    .filter((f) => !only.length || only.includes(f.replace(/\.json$/, "")));
  let rejected = 0;
  for (const f of files) {
    const p = JSON.parse(readFileSync(join(DIR, "patchs", f), "utf8")) as { table: string; slug: string; fields: Record<string, string> };
    const avantPath = join(DIR, "avant", `${p.table}.${p.slug}.json`);
    if (!COLUMNS[p.table] || !existsSync(avantPath)) {
      console.log(`REJET ${f} : table non autorisée ou export « avant » absent`);
      rejected++;
      continue;
    }
    const avant = JSON.parse(readFileSync(avantPath, "utf8")) as Record<string, string | null>;
    const { data: live, error } = await sb.from(p.table).select(["id", ...COLUMNS[p.table]].join(",")).eq("slug", p.slug).single();
    if (error || !live) throw new Error(`${p.table}:${p.slug} : ${error?.message}`);
    const row = live as unknown as Record<string, string | null>;
    const issues: string[] = [];
    for (const [col, val] of Object.entries(p.fields)) {
      if (!COLUMNS[p.table].includes(col)) issues.push(`${col} : colonne non autorisée`);
      else if (row[col] !== avant[col]) issues.push(`${col} : modifiée en base depuis l'export (verrou)`);
      else issues.push(...(await checks(p.table, col, avant[col], val)));
    }
    if (issues.length) {
      console.log(`REJET ${p.table}:${p.slug}\n  - ${issues.join("\n  - ")}`);
      rejected++;
      continue;
    }
    console.log(`UPDATE ${p.table}:${p.slug} (${Object.keys(p.fields).join(", ")})`);
    if (!APPLY) continue;
    const { error: e2 } = await sb.from(p.table).update(p.fields as never).eq("id", row.id);
    if (e2) throw new Error(`${p.table}:${p.slug} : ${e2.message}`);
    const { data: back } = await sb.from(p.table).select(Object.keys(p.fields).join(",")).eq("id", row.id).single();
    const same = Object.entries(p.fields).every(([c, v]) => (back as unknown as Record<string, string>)[c] === v);
    console.log(same ? "  relu en base : OK" : "  relu en base : ÉCART");
  }
  if (rejected) process.exitCode = 1;
}

(MODE === "export" ? exportRows() : MODE === "apply" ? applyPatches() : Promise.reject(new Error("mode : export | apply"))).catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
