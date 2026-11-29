/**
 * Export des entrées d'un lot éditorial pour une liste de slugs donnée, au format
 * attendu par scripts/diag-edito-roll-2027-apply.ts (`<dir>/input/<slug>.json` et
 * `<dir>/published-slugs.json`). Même sortie que diag-edito-infos-pratiques-export.ts,
 * sans la sélection GSC. Lecture seule en base.
 *
 * Usage : ./node_modules/.bin/tsx --env-file=.env.local scripts/diag-edito-input-export.ts <dir> slug1 slug2 ...
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const FIELDS =
  "slug,name,start_date,end_date,edition_year,dates_confirmed,city,venue,venue_id,website_url,organizer_name,frequency,seo_title,seo_description,seo_title_en,seo_description_en,editorial_mdx,editorial_mdx_en";

const [DIR, ...SLUGS] = process.argv.slice(2);
if (!DIR || !SLUGS.length) throw new Error("Usage : <dir> slug1 slug2 ...");
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

(async () => {
  for (const d of ["input", "writer", "review", "final", "sources"]) mkdirSync(`${DIR}/${d}`, { recursive: true });
  for (const slug of SLUGS) {
    const { data, error } = await sb.from("salons").select(FIELDS).eq("slug", slug).eq("status", "published").single();
    if (error) throw new Error(`${slug}: ${error.message}`);
    const { data: v } = await sb.from("venues").select("slug,name,address,postal_code,city").eq("id", data.venue_id).maybeSingle();
    writeFileSync(`${DIR}/input/${slug}.json`, JSON.stringify({ fiche: { ...data, venue_slug: v?.slug ?? null }, venue: v ?? null }, null, 2));
  }
  const [s, vv, sec] = await Promise.all([
    sb.from("salons").select("slug").eq("status", "published"),
    sb.from("venues").select("slug"),
    sb.from("sectors").select("slug"),
  ]);
  writeFileSync(
    `${DIR}/published-slugs.json`,
    JSON.stringify({ salons: s.data!.map((r) => r.slug).sort(), lieux: vv.data!.map((r) => r.slug).sort(), secteurs: sec.data!.map((r) => r.slug).sort() }, null, 2),
  );
  console.log(`${SLUGS.length} entrées écrites dans ${DIR}/input`);
})().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
