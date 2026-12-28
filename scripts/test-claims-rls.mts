/**
 * Régression : revendication de fiche (migration 20261130000000_salon_claims).
 * Vérifie avec la clé publique (anon) :
 *  - aucune lecture ni écriture directe sur salon_claims et exhibitor_requests ;
 *  - la configuration Vault (clé Brevo) inaccessible ;
 *  - l'Edge Function refuse la modération sans jeton admin, et une demande
 *    d'exposant vers une fiche non revendiquée.
 * Sanity check : le même détecteur de « lignes lisibles » doit voir les fiches
 * publiées de salons, sinon il ne prouverait rien.
 * Usage : ./node_modules/.bin/tsx --env-file=.env.local scripts/test-claims-rls.mts
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const anon = createClient(url, key);
let failed = 0;
const check = (ok: boolean, label: string) => {
  console.log(`${ok ? "OK  " : "FAIL"} ${label}`);
  if (!ok) failed++;
};

async function readableRows(table: string): Promise<number> {
  const r = await anon.from(table as never).select("id").limit(5);
  return r.error ? 0 : (r.data ?? []).length;
}

// Sanity check du détecteur.
check((await readableRows("salons")) > 0, "sanity : le détecteur voit bien les salons publiés");

for (const table of ["salon_claims", "exhibitor_requests", "mail_deliveries"]) {
  check((await readableRows(table)) === 0, `${table} : aucune ligne lisible par anon`);
}

// Sans adresse d'organisateur : depuis le 2026-11-30, une fiche non revendiquée
// qui en a une transmettrait vraiment la demande de test à l'organisateur.
const salon = await anon.from("salons").select("id, slug").eq("status", "published").eq("is_claimed", false).eq("has_organizer_contact", false).limit(1).single();
check(!salon.error && !!salon.data, "une fiche publiée non revendiquée et sans adresse existe pour les tests");
if (!salon.data) process.exit(1);
const salonId = (salon.data as { id: string } | null)?.id ?? "00000000-0000-0000-0000-000000000000";
const salonSlug = (salon.data as { slug: string } | null)?.slug ?? "";

const insClaim = await anon.from("salon_claims" as never).insert({
  batch_id: crypto.randomUUID(), salon_id: salonId, claimant_email: "test@example.invalid", claimant_name: "x",
  claimant_role: "x", company_name: "x", email_domain: "example.invalid", domain_match: "none",
  verify_token_hash: "x", verify_expires_at: new Date().toISOString(), status: "approved", proof_note: "x",
} as never);
check(!!insClaim.error, "salon_claims : insertion directe refusée à anon");

const insReq = await anon.from("exhibitor_requests" as never).insert({
  salon_id: salonId, company_name: "x", contact_name: "x", email: "test@example.invalid", message: "x",
  consent_at: new Date().toISOString(),
} as never);
check(!!insReq.error, "exhibitor_requests : insertion directe refusée à anon");

const updReq = await anon.from("exhibitor_requests" as never).update({ triage: "visitor" } as never).not("id", "is", null).select("id");
check(!!updReq.error, "exhibitor_requests : suivi non modifiable par anon");

const tok = await anon.rpc("agoris_cron_token_ok" as never, { p_token: "x" } as never);
check(!!tok.error, "agoris_cron_token_ok refusée à anon");

const upd = await anon.from("salons").update({ is_claimed: true } as never).eq("id", salonId).select("id");
check(!!upd.error || (upd.data ?? []).length === 0, "salons.is_claimed non modifiable par anon");

const cfg = await anon.rpc("agoris_mail_config" as never);
check(!!cfg.error, "agoris_mail_config refusée à anon");

async function fn(body: Record<string, unknown>, extra: Record<string, string> = {}) {
  const res = await fetch(`${url}/functions/v1/agoris-mail`, {
    method: "POST",
    headers: { "content-type": "application/json", apikey: key, authorization: `Bearer ${key}`, ...extra },
    body: JSON.stringify(body),
  });
  return res.status;
}
check((await fn({ action: "claim_review", decision: "approve", claimIds: ["x"], note: "x" })) === 401, "Edge : modération refusée sans jeton");
check(
  (await fn({ action: "claim_review", decision: "approve", claimIds: ["x"], note: "x" }, { "x-agoris-user-jwt": key })) === 401,
  "Edge : modération refusée avec la clé anon en guise de jeton"
);
check(
  (await fn({ action: "exhibitor_submit", salonSlug, company: "x", contact: "x", email: "test@example.invalid", message: "x", consent: true, elapsedMs: 10000 })) === 404,
  "Edge : demande d'exposant refusée sur une fiche non revendiquée"
);
check((await fn({ action: "claim_submit" })) === 400, "Edge : revendication incomplète refusée");

check((await fn({ action: "delivery_sync" })) === 401, "Edge : relecture des envois refusée sans jeton");
check((await fn({ action: "delivery_sync" }, { "x-agoris-cron-token": key })) === 401, "Edge : relecture des envois refusée avec un mauvais jeton");

console.log(failed ? `${failed} échec(s)` : "tout est OK");
process.exit(failed ? 1 : 0);
