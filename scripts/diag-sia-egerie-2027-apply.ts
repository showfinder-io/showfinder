/**
 * Correction de l'égérie 2027 sur la fiche sia-paris (signalement du CENECA, 2026-11).
 * La fiche présentait Biguine (Brahman, Martinique) comme égérie 2027 ; l'égérie 2027
 * est Séraffine, vache de race Ferrandaise du Puy-de-Dôme, d'après la page officielle
 * https://www.salon-agriculture.com/fr-FR/a-voir/la-vache-egerie (modifiée le 15/11/2026).
 *
 * Remplacements exacts dans editorial_mdx et editorial_mdx_en : chaque ancien passage doit
 * apparaître une seule fois, sinon le script s'arrête sans rien écrire.
 * Dry-run par défaut ; --apply pour écrire.
 *
 * Usage : set -a && source .env.local && set +a && \
 *   ./node_modules/.bin/tsx scripts/diag-sia-egerie-2027-apply.ts [--apply]
 */
import { createClient } from "@supabase/supabase-js";

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
const APPLY = process.argv.includes("--apply");
const SLUG = "sia-paris";

const REPLACEMENTS: Record<"editorial_mdx" | "editorial_mdx_en", [string, string][]> = {
  editorial_mdx: [
    [
      "- Égérie 2027 : **Biguine**, vache de race Brahman martiniquaise née en 2019 (élevage André Prosper, Galion, Trinité, Martinique), recandidature après empêchement lié à la DNC qui avait privé l'édition 2026 de bovins.",
      "- Égérie 2027 : **Séraffine**, vache de race Ferrandaise originaire du Puy-de-Dôme, élevée par les frères Samuel et Nicolas Verdier. L'édition 2026 s'était tenue sans bovins.",
    ],
    [
      "**Retour de Biguine la Brahman** comme égérie après l'empêchement lié à la DNC en 2026 (Macron avait publiquement soutenu l'éleveur André Prosper).",
      "**Séraffine, vache Ferrandaise du Puy-de-Dôme**, égérie 2027 et l'une des représentantes du retour des bovins après une édition 2026 qui en était privée.",
    ],
    ["retour de Biguine la Brahman comme égérie, ", "Séraffine (race Ferrandaise) comme égérie, "],
    [
      "égérie Biguine la Brahman martiniquaise (recandidature après empêchement DNC, contexte politique de soutien Macron à l'éleveur Prosper), ",
      "égérie Séraffine, vache Ferrandaise du Puy-de-Dôme, ",
    ],
  ],
  editorial_mdx_en: [
    [
      "- Mascot 2027: **Biguine**, a Martinican Brahman cow born in 2019 (André Prosper farm, Galion, Trinité, Martinique), re-entering after being prevented from appearing due to the LSD outbreak that left the 2026 edition without cattle.",
      "- Mascot 2027: **Séraffine**, a Ferrandaise cow from the Puy-de-Dôme, raised by brothers Samuel and Nicolas Verdier. The 2026 edition was held without cattle.",
    ],
    [
      "**Return of Biguine the Brahman** as mascot after she was prevented from appearing due to LSD in 2026 (Macron had publicly backed the farmer André Prosper).",
      "**Séraffine, a Ferrandaise cow from the Puy-de-Dôme**, is the 2027 mascot and one of the representatives of the return of cattle after a 2026 edition held without them.",
    ],
    ["return of Biguine the Brahman as mascot, ", "Séraffine (Ferrandaise breed) as mascot, "],
    [
      "mascot Biguine the Martinican Brahman (re-entering after being prevented by LSD, against a political backdrop of Macron's support for the farmer Prosper), ",
      "mascot Séraffine, a Ferrandaise cow from the Puy-de-Dôme, ",
    ],
  ],
};

async function main() {
  const { data: row, error } = await sb.from("salons").select("id,editorial_mdx,editorial_mdx_en").eq("slug", SLUG).single();
  if (error || !row) throw new Error(`${SLUG}: ${error?.message ?? "absent"}`);
  const update: Record<string, string> = {};
  for (const field of ["editorial_mdx", "editorial_mdx_en"] as const) {
    let text = row[field] as string;
    for (const [oldText, newText] of REPLACEMENTS[field]) {
      const n = text.split(oldText).length - 1;
      if (n !== 1) throw new Error(`${field} : passage trouvé ${n} fois (attendu 1) : ${oldText.slice(0, 60)}`);
      text = text.replace(oldText, newText);
    }
    if (/biguine/i.test(text)) throw new Error(`${field} : « Biguine » encore présent après remplacement`);
    if (text.includes("—")) throw new Error(`${field} : tiret cadratin présent`);
    update[field] = text;
    console.log(`${field} : ${REPLACEMENTS[field].length} remplacements prêts`);
  }
  if (!APPLY) return console.log("DRY-RUN : rien d'écrit");
  const { error: upErr } = await sb.from("salons").update(update as never).eq("id", row.id);
  if (upErr) throw new Error(upErr.message);
  const { data: check } = await sb.from("salons").select("editorial_mdx,editorial_mdx_en").eq("id", row.id).single();
  const ok = !/biguine/i.test(`${check?.editorial_mdx} ${check?.editorial_mdx_en}`) && (check?.editorial_mdx ?? "").includes("Séraffine");
  console.log(ok ? "APPLIQUÉ et relu en base" : "ÉCART à la relecture");
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
