// Insertion déterministe des adresses revérifiées dans la table interne contact_emails.
// Usage : node scripts/contact-emails-apply.mts <resultats.json> [--dry-run]
// Lit NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY dans l'environnement.
// Ne touche ni salons.organizer_email ni providers.email (colonnes publiques).
import { readFileSync } from "node:fs";

type Row = {
  entity_type: "provider" | "salon";
  provider_id: string | null;
  salon_id: string | null;
  scope: "provider" | "organizer" | "salon";
  organizer_name: string | null;
  email: string;
  source_url: string;
  source_excerpt: string;
  collected_at: string;
  verified_at: string;
};

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const [path, flag] = process.argv.slice(2);
const dry = flag === "--dry-run";
if (!path) throw new Error("usage : contact-emails-apply.mts <resultats.json> [--dry-run]");
if (!dry && (!URL_ || !KEY)) throw new Error("variables Supabase manquantes");

const { rows } = JSON.parse(readFileSync(path, "utf8")) as { rows: Row[] };
const EMAIL = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
const EXCLUDED = /^(dpo|privacy|rgpd|gdpr|donnees|data|careers|jobs|recrutement|rh|hr|noreply|no-reply|webmaster|press|presse)\b/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

// Contrôles avant écriture : une ligne invalide arrête tout
const errors: string[] = [];
const seen = new Set<string>();
for (const r of rows) {
  const id = r.provider_id ?? r.salon_id ?? "?";
  if (!EMAIL.test(r.email)) errors.push(`${id} : adresse invalide ${r.email}`);
  if (EXCLUDED.test(r.email)) errors.push(`${id} : préfixe exclu ${r.email}`);
  if (!/^https?:\/\//.test(r.source_url)) errors.push(`${id} : URL source manquante`);
  const ex = r.source_excerpt?.toLowerCase() ?? "";
  if (!ex.includes(r.email) && !ex.includes("mailto"))
    errors.push(`${id} : l'extrait ne contient pas l'adresse`);
  if (!DATE.test(r.collected_at) || !DATE.test(r.verified_at)) errors.push(`${id} : dates manquantes`);
  if (seen.has(id)) errors.push(`${id} : doublon`);
  seen.add(id);
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

const byType = { provider: rows.filter((r) => r.entity_type === "provider"), salon: rows.filter((r) => r.entity_type === "salon") };
console.log(`prestataires ${byType.provider.length}, salons ${byType.salon.length} (dont adresse dédiée au salon : ${byType.salon.filter((r) => r.scope === "salon").length})`);
if (dry) process.exit(0);

async function upsert(list: Row[], conflict: "provider_id" | "salon_id") {
  for (let i = 0; i < list.length; i += 200) {
    const chunk = list.slice(i, i + 200).map((r) => ({ ...r, updated_at: new Date().toISOString() }));
    const res = await fetch(`${URL_}/rest/v1/contact_emails?on_conflict=${conflict}`, {
      method: "POST",
      headers: {
        apikey: KEY!,
        Authorization: `Bearer ${KEY}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify(chunk),
    });
    if (!res.ok) throw new Error(`upsert ${conflict} ${res.status} ${await res.text()}`);
  }
}
await upsert(byType.provider, "provider_id");
await upsert(byType.salon, "salon_id");

const count = await fetch(`${URL_}/rest/v1/contact_emails?select=id`, {
  headers: { apikey: KEY!, Authorization: `Bearer ${KEY}`, Prefer: "count=exact", Range: "0-0" },
});
console.log("lignes en base :", count.headers.get("content-range"));
