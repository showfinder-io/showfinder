// Edge Function `agoris-mail` : revendication de fiche, demandes d'exposants,
// et formulaires publics (contact, signalement d'erreur, demande de devis).
//
// Seul point d'écriture dans salon_claims et exhibitor_requests (clé de
// service injectée par Supabase), et seul point d'envoi d'e-mails (clé Brevo
// lue dans Vault via agoris_mail_config, réservée à service_role).
// Appelée côté serveur par les routes Next /api/claims, /api/claims/verify,
// /api/exhibitor-requests et /api/admin/claims. Aucune donnée d'un tiers n'est
// renvoyée à l'appelant public.

import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import {
  adminClaimEmail,
  adminContactEmail,
  adminDeliveryFailedEmail,
  adminForwardCopyEmail,
  adminQuoteFallbackEmail,
  adminReportEmail,
  providerQuoteEmail,
  claimConfirmEmail,
  decisionEmail,
  exhibitorRequestEmail,
  organizerForwardEmail,
  type Locale,
} from "./emails.ts";
import { deliveryStatus, type BrevoEvent } from "./delivery.ts";

const TOKEN_TTL_DAYS = 7;
const MAX_SALONS_PER_CLAIM = 30;
const MIN_FILL_MS = 3000;

const FREE_MAIL_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "outlook.com", "outlook.fr", "hotmail.com", "hotmail.fr",
  "live.com", "live.fr", "msn.com", "yahoo.com", "yahoo.fr", "icloud.com", "me.com", "mac.com",
  "orange.fr", "wanadoo.fr", "free.fr", "sfr.fr", "neuf.fr", "laposte.net", "bbox.fr",
  "gmx.fr", "gmx.com", "gmx.de", "aol.com", "protonmail.com", "proton.me", "web.de", "yandex.com",
]);

type Json = Record<string, unknown>;

function json(body: Json, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function optStr(v: unknown, max: number): string | null {
  const s = str(v, max);
  return s ? s : null;
}

function locale(v: unknown): Locale {
  return v === "en" ? "en" : "fr";
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function hostOf(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function domainMatch(emailDomain: string, siteDomain: string | null): "exact" | "subdomain" | "none" {
  if (!siteDomain) return "none";
  if (emailDomain === siteDomain) return "exact";
  if (emailDomain.endsWith(`.${siteDomain}`) || siteDomain.endsWith(`.${emailDomain}`)) return "subdomain";
  return "none";
}

async function sha256Hex(value: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

type Config = { brevoKey: string; adminEmail: string; siteUrl: string; fromEmail: string };

async function loadConfig(db: SupabaseClient): Promise<Config> {
  const { data, error } = await db.rpc("agoris_mail_config").single();
  const row = data as { brevo_api_key: string | null; admin_email: string | null; site_url: string | null } | null;
  if (error || !row?.brevo_api_key || !row.admin_email || !row.site_url) {
    throw new Error(`configuration Vault incomplète: ${error?.message ?? "secret manquant"}`);
  }
  const siteUrl = row.site_url.replace(/\/$/, "");
  const host = new URL(siteUrl).hostname.replace(/^www\./, "");
  return { brevoKey: row.brevo_api_key, adminEmail: row.admin_email, siteUrl, fromEmail: `contact@${host}` };
}

type Mail = { to: string; subject: string; html: string; replyTo?: string };

async function sendMail(cfg: Config, p: Mail): Promise<boolean> {
  return (await sendTrackedMail(cfg, p)).ok;
}

async function sendTrackedMail(cfg: Config, p: Mail): Promise<{ ok: boolean; messageId: string | null }> {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": cfg.brevoKey, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { email: cfg.fromEmail, name: "Agoris" },
      to: [{ email: p.to }],
      subject: p.subject,
      htmlContent: p.html,
      ...(p.replyTo ? { replyTo: { email: p.replyTo } } : {}),
    }),
  });
  if (!res.ok) {
    console.error("[brevo] envoi refusé", res.status, (await res.text()).slice(0, 300));
    return { ok: false, messageId: null };
  }
  const body = (await res.json().catch(() => ({}))) as { messageId?: string };
  return { ok: true, messageId: body.messageId ?? null };
}

// Trace d'un envoi à un organisateur ou à un prestataire, relue ensuite par
// delivery_sync. Une erreur ici ne doit pas faire échouer la demande.
async function recordDelivery(
  db: SupabaseClient,
  target: { exhibitor_request_id: string } | { quote_id: string },
  recipient: string,
  sent: { ok: boolean; messageId: string | null }
): Promise<void> {
  const { error } = await db.from("mail_deliveries").insert({
    ...target,
    recipient,
    message_id: sent.messageId,
    status: sent.ok ? "sent" : "failed",
    detail: sent.ok ? null : "envoi refusé par Brevo",
    // Un refus immédiat figure déjà dans la copie interne « NON transmise ».
    alerted_at: sent.ok ? null : new Date().toISOString(),
  });
  if (error) console.error("[agoris-mail] trace d'envoi non enregistrée:", error.message);
}

// ---------------------------------------------------------------------------
// 1. Dépôt d'une revendication (public, sans compte)
// ---------------------------------------------------------------------------
async function claimSubmit(db: SupabaseClient, cfg: Config, b: Json): Promise<Response> {
  // Anti-robot : champ piège rempli ou formulaire rempli trop vite. On répond
  // comme un succès pour ne pas renseigner le robot.
  if (str(b.website, 200) || (typeof b.elapsedMs === "number" && b.elapsedMs < MIN_FILL_MS)) {
    return json({ ok: true, count: 0 });
  }

  const l = locale(b.locale);
  const name = str(b.name, 120);
  const role = str(b.role, 120);
  const company = str(b.company, 160);
  const email = str(b.email, 200).toLowerCase();
  const phone = optStr(b.phone, 40);
  const message = optStr(b.message, 4000);
  const slugs = Array.isArray(b.salonSlugs)
    ? [...new Set(b.salonSlugs.filter((s): s is string => typeof s === "string").map((s) => s.trim()).filter(Boolean))]
    : [];

  if (!name || !role || !company || !EMAIL_RE.test(email) || b.authorized !== true || slugs.length === 0) {
    return json({ error: "invalid" }, 400);
  }
  if (slugs.length > MAX_SALONS_PER_CLAIM) return json({ error: "too_many_salons" }, 400);

  // Limites de débit : 3 demandes par adresse et 30 lignes au total par heure.
  const dayAgo = new Date(Date.now() - 86_400_000).toISOString();
  const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
  const [{ data: recentByEmail }, { count: recentTotal }] = await Promise.all([
    db.from("salon_claims").select("batch_id").eq("claimant_email", email).gte("created_at", dayAgo),
    db.from("salon_claims").select("id", { count: "exact", head: true }).gte("created_at", hourAgo),
  ]);
  const batches = new Set((recentByEmail ?? []).map((r: { batch_id: string }) => r.batch_id));
  if (batches.size >= 3 || (recentTotal ?? 0) >= 30) return json({ error: "rate_limited" }, 429);

  const { data: salons, error: salonsErr } = await db
    .from("salons")
    .select("id, slug, name, website_url, organizer_name")
    .in("slug", slugs)
    .eq("status", "published");
  if (salonsErr) throw salonsErr;
  if (!salons || salons.length === 0) return json({ error: "salon_not_found" }, 404);

  // Les salons cochés en plus doivent avoir le même organisateur que le premier.
  const main = salons.find((s) => s.slug === slugs[0]) ?? salons[0];
  const selected = salons.filter(
    (s) => s.id === main.id || (main.organizer_name && s.organizer_name === main.organizer_name)
  );

  // Pas de doublon d'une demande déjà active pour la même adresse.
  const { data: active } = await db
    .from("salon_claims")
    .select("salon_id")
    .in("salon_id", selected.map((s) => s.id))
    .eq("claimant_email", email)
    .in("status", ["pending", "email_verified", "approved"]);
  const activeIds = new Set((active ?? []).map((r: { salon_id: string }) => r.salon_id));
  const toInsert = selected.filter((s) => !activeIds.has(s.id));
  if (toInsert.length === 0) return json({ ok: true, count: 0, alreadyPending: true });

  const emailDomain = email.split("@")[1];
  const token = randomToken();
  const tokenHash = await sha256Hex(token);
  const batchId = crypto.randomUUID();
  const expires = new Date(Date.now() + TOKEN_TTL_DAYS * 86_400_000).toISOString();

  const rows = toInsert.map((s) => {
    const siteDomain = hostOf(s.website_url);
    return {
      batch_id: batchId,
      salon_id: s.id,
      claimant_email: email,
      claimant_name: name,
      claimant_role: role,
      company_name: company,
      phone,
      message,
      locale: l,
      email_domain: emailDomain,
      website_domain: siteDomain,
      domain_match: domainMatch(emailDomain, siteDomain),
      free_mail: FREE_MAIL_DOMAINS.has(emailDomain),
      verify_token_hash: tokenHash,
      verify_expires_at: expires,
    };
  });
  const { error: insErr } = await db.from("salon_claims").insert(rows);
  if (insErr) throw insErr;

  const verifyUrl = `${cfg.siteUrl}/api/claims/verify?token=${encodeURIComponent(token)}`;
  const mail = claimConfirmEmail({ locale: l, name, salonNames: toInsert.map((s) => s.name), verifyUrl });
  const sent = await sendMail(cfg, { to: email, ...mail, replyTo: cfg.adminEmail });
  if (!sent) return json({ error: "mail_failed" }, 502);

  return json({ ok: true, count: toInsert.length });
}

// ---------------------------------------------------------------------------
// 2. Confirmation de l'adresse (lien reçu par e-mail)
// ---------------------------------------------------------------------------
async function claimVerify(db: SupabaseClient, cfg: Config, b: Json): Promise<Response> {
  const token = str(b.token, 200);
  if (!token) return json({ status: "invalid", locale: "fr" }, 400);
  const tokenHash = await sha256Hex(token);

  const { data: claims, error } = await db
    .from("salon_claims")
    .select("id, status, locale, verify_expires_at, claimant_email, claimant_name, claimant_role, company_name, phone, message, free_mail, website_domain, domain_match, salons(name, slug)")
    .eq("verify_token_hash", tokenHash);
  if (error) throw error;
  if (!claims || claims.length === 0) return json({ status: "invalid", locale: "fr" }, 404);

  const l = locale(claims[0].locale);
  const pending = claims.filter((c) => c.status === "pending");
  if (pending.length === 0) return json({ status: "already", locale: l });
  if (new Date(pending[0].verify_expires_at).getTime() < Date.now()) return json({ status: "expired", locale: l });

  const { error: upErr } = await db
    .from("salon_claims")
    .update({ status: "email_verified", email_verified_at: new Date().toISOString() })
    .in("id", pending.map((c) => c.id))
    .eq("status", "pending");
  if (upErr) throw upErr;

  const first = pending[0];
  const mail = adminClaimEmail({
    siteUrl: cfg.siteUrl,
    name: first.claimant_name,
    role: first.claimant_role,
    company: first.company_name,
    email: first.claimant_email,
    phone: first.phone,
    message: first.message,
    freeMail: first.free_mail,
    rows: pending.map((c) => {
      const s = c.salons as unknown as { name: string; slug: string } | null;
      return { salonName: s?.name ?? "?", salonSlug: s?.slug ?? "", websiteDomain: c.website_domain, domainMatch: c.domain_match };
    }),
  });
  await sendMail(cfg, { to: cfg.adminEmail, ...mail, replyTo: first.claimant_email });

  return json({ status: "verified", locale: l });
}

// ---------------------------------------------------------------------------
// 3. Demande d'exposant : organisateur validé (fiche revendiquée), sinon adresse
//    relevée sur le site officiel (table interne contact_emails, statut active)
// ---------------------------------------------------------------------------
async function exhibitorSubmit(db: SupabaseClient, cfg: Config, b: Json): Promise<Response> {
  if (str(b.website, 200) || (typeof b.elapsedMs === "number" && b.elapsedMs < MIN_FILL_MS)) {
    return json({ ok: true });
  }
  const l = locale(b.locale);
  const slug = str(b.salonSlug, 200);
  const company = str(b.company, 160);
  const contact = str(b.contact, 120);
  const email = str(b.email, 200).toLowerCase();
  const phone = optStr(b.phone, 40);
  const message = str(b.message, 4000);
  if (!slug || !company || !contact || !EMAIL_RE.test(email) || !message || b.consent !== true) {
    return json({ error: "invalid" }, 400);
  }

  const dayAgo = new Date(Date.now() - 86_400_000).toISOString();
  const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
  const [{ count: byEmail }, { count: total }] = await Promise.all([
    db.from("exhibitor_requests").select("id", { count: "exact", head: true }).eq("email", email).gte("created_at", dayAgo),
    db.from("exhibitor_requests").select("id", { count: "exact", head: true }).gte("created_at", hourAgo),
  ]);
  if ((byEmail ?? 0) >= 5 || (total ?? 0) >= 50) return json({ error: "rate_limited" }, 429);

  const { data: salon, error: sErr } = await db
    .from("salons")
    .select("id, name, is_claimed")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (sErr) throw sErr;
  if (!salon) return json({ error: "not_claimed" }, 404);

  let organizers: { claimant_email: string; locale: string }[] = [];
  if (salon.is_claimed) {
    const { data, error: oErr } = await db
      .from("salon_claims")
      .select("claimant_email, locale")
      .eq("salon_id", salon.id)
      .eq("status", "approved");
    if (oErr) throw oErr;
    organizers = data ?? [];
  }
  // Fiche non revendiquée : adresse relevée sur le site officiel, s'il y en a une
  let relay: { email: string; source_url: string } | null = null;
  if (organizers.length === 0) {
    const { data, error: cErr } = await db
      .from("contact_emails")
      .select("email, source_url")
      .eq("salon_id", salon.id)
      .eq("status", "active")
      .maybeSingle();
    if (cErr) throw cErr;
    relay = data;
  }
  if (organizers.length === 0 && !relay) return json({ error: "not_claimed" }, 404);

  const { data: inserted, error: iErr } = await db
    .from("exhibitor_requests")
    .insert({
      salon_id: salon.id,
      company_name: company,
      contact_name: contact,
      email,
      phone,
      message,
      locale: l,
      consent_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (iErr) throw iErr;

  const recipients = [...new Map(organizers.map((o) => [o.claimant_email.toLowerCase(), o])).values()];
  let sent = 0;
  const delivered: { email: string; origin: string; sent: boolean }[] = [];
  if (relay) {
    const mail = organizerForwardEmail({
      salonName: salon.name,
      claimUrl: `${cfg.siteUrl}/organisateurs/revendiquer/${slug}`,
      sourceUrl: relay.source_url,
      adminEmail: cfg.adminEmail,
      company,
      contact,
      email,
      phone,
      message,
    });
    const result = await sendTrackedMail(cfg, { to: relay.email, ...mail, replyTo: email });
    const ok = result.ok;
    await recordDelivery(db, { exhibitor_request_id: inserted.id }, relay.email, result);
    if (ok) sent++;
    delivered.push({ email: relay.email, origin: "adresse relevée sur le site officiel", sent: ok });
  }
  for (const o of recipients) {
    const mail = exhibitorRequestEmail({
      locale: locale(o.locale),
      salonName: salon.name,
      company,
      contact,
      email,
      phone,
      message,
    });
    const result = await sendTrackedMail(cfg, { to: o.claimant_email, ...mail, replyTo: email });
    const ok = result.ok;
    await recordDelivery(db, { exhibitor_request_id: inserted.id }, o.claimant_email, result);
    if (ok) sent++;
    delivered.push({ email: o.claimant_email, origin: "organisateur ayant revendiqué la fiche", sent: ok });
  }
  await db
    .from("exhibitor_requests")
    .update({ notified_at: sent > 0 ? new Date().toISOString() : null, notified_count: sent })
    .eq("id", inserted.id);

  // Copie interne pour le suivi : un échec ici ne doit pas faire échouer la demande.
  await sendMail(cfg, {
    to: cfg.adminEmail,
    ...adminForwardCopyEmail({
      kind: "exposant",
      targetName: salon.name,
      targetUrl: `${cfg.siteUrl}/salons/${slug}`,
      recipients: delivered,
      company,
      contact,
      email,
      phone,
      message,
    }),
    replyTo: email,
  });

  if (sent === 0) return json({ error: "mail_failed" }, 502);
  return json({ ok: true });
}

// ---------------------------------------------------------------------------
// 4. Modération (admin ou editor, jeton de session vérifié)
// ---------------------------------------------------------------------------
async function claimReview(db: SupabaseClient, cfg: Config, b: Json, authHeader: string | null): Promise<Response> {
  const jwt = authHeader?.replace(/^Bearer\s+/i, "") ?? "";
  const { data: userData } = await db.auth.getUser(jwt);
  const user = userData?.user;
  if (!user) return json({ error: "unauthorized" }, 401);
  const { data: roleRow } = await db.from("user_roles").select("role").eq("user_id", user.id).maybeSingle();
  if (!roleRow || !["admin", "editor"].includes(String(roleRow.role))) return json({ error: "forbidden" }, 403);

  const decision = b.decision;
  if (decision !== "approve" && decision !== "reject" && decision !== "revoke") return json({ error: "invalid" }, 400);
  const ids = Array.isArray(b.claimIds) ? b.claimIds.filter((x): x is string => typeof x === "string").slice(0, 50) : [];
  const note = str(b.note, 2000);
  if (ids.length === 0) return json({ error: "invalid" }, 400);
  if ((decision === "approve" || decision === "reject") && !note) return json({ error: "note_required" }, 400);

  const fromStatus = decision === "approve" ? ["email_verified"] : decision === "reject" ? ["pending", "email_verified"] : ["approved"];
  const toStatus = decision === "approve" ? "approved" : decision === "reject" ? "rejected" : "revoked";
  const patch: Json = { status: toStatus, reviewed_by: user.id, reviewed_at: new Date().toISOString() };
  if (decision === "approve") patch.proof_note = note;
  else if (note) patch.rejection_reason = note;

  const { data: updated, error } = await db
    .from("salon_claims")
    .update(patch)
    .in("id", ids)
    .in("status", fromStatus)
    .select("id, claimant_email, claimant_name, locale, salons(name, slug)");
  if (error) throw error;
  if (!updated || updated.length === 0) return json({ error: "nothing_updated" }, 409);

  // Un e-mail par demandeur, listant ses salons.
  const byEmail = new Map<string, { name: string; locale: Locale; salons: string[] }>();
  const slugs: string[] = [];
  for (const c of updated) {
    const s = c.salons as unknown as { name: string; slug: string } | null;
    if (s?.slug) slugs.push(s.slug);
    const key = c.claimant_email.toLowerCase();
    const entry = byEmail.get(key) ?? { name: c.claimant_name, locale: locale(c.locale), salons: [] };
    entry.salons.push(s?.name ?? "?");
    byEmail.set(key, entry);
  }
  let mailed = 0;
  for (const [to, e] of byEmail) {
    const mail = decisionEmail({
      locale: e.locale,
      decision,
      name: e.name,
      salonNames: e.salons,
      reason: decision === "approve" ? null : note || null,
      siteUrl: cfg.siteUrl,
    });
    if (await sendMail(cfg, { to, ...mail, replyTo: cfg.adminEmail })) mailed++;
  }

  return json({ ok: true, updated: updated.length, mailed, slugs: [...new Set(slugs)] });
}

// ---------------------------------------------------------------------------
// 5. Formulaires publics : contact, signalement d'erreur, demande de devis
// ---------------------------------------------------------------------------
function isBot(b: Json): boolean {
  return !!str(b.website, 200) || (typeof b.elapsedMs === "number" && b.elapsedMs < MIN_FILL_MS);
}

async function rateLimited(
  db: SupabaseClient,
  table: string,
  emailColumn: string,
  email: string | null,
  perEmailPerDay: number,
  totalPerHour: number
): Promise<boolean> {
  const dayAgo = new Date(Date.now() - 86_400_000).toISOString();
  const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
  const { count: total } = await db.from(table).select("id", { count: "exact", head: true }).gte("created_at", hourAgo);
  if ((total ?? 0) >= totalPerHour) return true;
  if (!email) return false;
  const { count: mine } = await db
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq(emailColumn, email)
    .gte("created_at", dayAgo);
  return (mine ?? 0) >= perEmailPerDay;
}

async function contactSubmit(db: SupabaseClient, cfg: Config, b: Json): Promise<Response> {
  if (isBot(b)) return json({ ok: true });
  const name = str(b.name, 120);
  const email = str(b.email, 200).toLowerCase();
  const subject = str(b.subject, 200) || "Demande générale";
  const message = str(b.message, 5000);
  if (!name || !EMAIL_RE.test(email) || !message) return json({ error: "invalid" }, 400);
  if (await rateLimited(db, "contact_messages", "email", email, 5, 30)) return json({ error: "rate_limited" }, 429);

  const { error } = await db.from("contact_messages").insert({ name, email, subject, message });
  if (error) throw error;
  const mail = adminContactEmail({ name, email, subject, message, locale: locale(b.locale) });
  if (!(await sendMail(cfg, { to: cfg.adminEmail, ...mail, replyTo: email }))) return json({ error: "mail_failed" }, 502);
  return json({ ok: true });
}

const REPORT_FIELDS = new Set(["dates", "lieu", "site_web", "description", "chiffres", "autre"]);

async function reportSubmit(db: SupabaseClient, cfg: Config, b: Json): Promise<Response> {
  if (isBot(b)) return json({ ok: true });
  const slug = str(b.salonSlug, 200);
  const field = str(b.field, 40);
  const correction = str(b.correction, 4000);
  const rawEmail = str(b.email, 200).toLowerCase();
  const email = rawEmail && EMAIL_RE.test(rawEmail) ? rawEmail : null;
  if (!slug || !REPORT_FIELDS.has(field) || !correction || (rawEmail && !email)) return json({ error: "invalid" }, 400);
  if (await rateLimited(db, "reports", "reporter_email", email, 10, 40)) return json({ error: "rate_limited" }, 429);

  const { data: salon, error: sErr } = await db
    .from("salons")
    .select("name, slug")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (sErr) throw sErr;
  if (!salon) return json({ error: "salon_not_found" }, 404);

  const { error } = await db.from("reports").insert({ salon_slug: slug, field, correction, reporter_email: email });
  if (error) throw error;
  const mail = adminReportEmail({ siteUrl: cfg.siteUrl, salonName: salon.name, salonSlug: slug, field, correction, email });
  if (!(await sendMail(cfg, { to: cfg.adminEmail, ...mail, ...(email ? { replyTo: email } : {}) }))) {
    return json({ error: "mail_failed" }, 502);
  }
  return json({ ok: true });
}

async function quoteSubmit(db: SupabaseClient, cfg: Config, b: Json): Promise<Response> {
  if (isBot(b)) return json({ ok: true });
  const providerId = str(b.providerId, 64);
  const company = str(b.company, 160);
  const contact = str(b.contact, 120);
  const email = str(b.email, 200).toLowerCase();
  const phone = optStr(b.phone, 40);
  const salonName = optStr(b.salonName, 200);
  const message = str(b.message, 4000);
  if (!providerId || !company || !contact || !EMAIL_RE.test(email) || !message || b.consent !== true) {
    return json({ error: "invalid" }, 400);
  }
  if (await rateLimited(db, "quotes", "email", email, 5, 40)) return json({ error: "rate_limited" }, 429);

  const { data: provider, error: pErr } = await db
    .from("providers")
    .select("id, slug, company_name, email")
    .eq("id", providerId)
    .maybeSingle();
  if (pErr) throw pErr;
  if (!provider) return json({ error: "provider_not_found" }, 404);

  const { data: quote, error } = await db.from("quotes").insert({
    provider_id: provider.id,
    company_name: company,
    contact_name: contact,
    email,
    phone,
    salon_name: salonName,
    message,
  }).select("id").single();
  if (error) throw error;

  const providerEmail = typeof provider.email === "string" && EMAIL_RE.test(provider.email.trim()) ? provider.email.trim() : null;
  // Sans adresse publique : adresse relevée sur le site du prestataire (contact_emails), sinon relais par l'admin
  let relay: { email: string; source_url: string } | null = null;
  if (!providerEmail) {
    const { data, error: cErr } = await db
      .from("contact_emails")
      .select("email, source_url")
      .eq("provider_id", provider.id)
      .eq("status", "active")
      .maybeSingle();
    if (cErr) throw cErr;
    relay = data;
  }
  const common = { company, contact, email, phone, salonName, message };
  const result = providerEmail
    ? await sendTrackedMail(cfg, { to: providerEmail, ...providerQuoteEmail({ providerName: provider.company_name, ...common }), replyTo: email })
    : relay
    ? await sendTrackedMail(cfg, {
        to: relay.email,
        ...providerQuoteEmail({ providerName: provider.company_name, ...common, relay: { sourceUrl: relay.source_url, adminEmail: cfg.adminEmail } }),
        replyTo: email,
      })
    : await sendTrackedMail(cfg, {
        to: cfg.adminEmail,
        ...adminQuoteFallbackEmail({ siteUrl: cfg.siteUrl, providerName: provider.company_name, providerSlug: provider.slug, ...common }),
        replyTo: email,
      });
  const sent = result.ok;
  // Copie interne pour le suivi quand la demande part chez le prestataire (le relais par l'admin arrive déjà à l'admin).
  const forwardedTo = providerEmail ?? relay?.email ?? null;
  if (forwardedTo) {
    await recordDelivery(db, { quote_id: quote.id }, forwardedTo, result);
    await sendMail(cfg, {
      to: cfg.adminEmail,
      ...adminForwardCopyEmail({
        kind: "devis",
        targetName: provider.company_name,
        targetUrl: `${cfg.siteUrl}/prestataires/${provider.slug}`,
        recipients: [{ email: forwardedTo, origin: providerEmail ? "adresse publique du prestataire" : "adresse relevée sur son site", sent }],
        ...common,
      }),
      replyTo: email,
    });
  }
  if (!sent) return json({ error: "mail_failed" }, 502);
  // Le navigateur ne reçoit jamais l'adresse du prestataire.
  return json({ ok: true });
}

// ---------------------------------------------------------------------------
// 6. Relecture horaire de l'état des envois (pg_cron), alerte en cas d'échec
// ---------------------------------------------------------------------------
type DeliveryRow = {
  id: string;
  recipient: string;
  message_id: string;
  status: string;
  detail: string | null;
  sent_at: string;
  alerted_at: string | null;
  exhibitor_requests: { company_name: string; contact_name: string; email: string; phone: string | null; salons: { name: string } | null } | null;
  quotes: { company_name: string; contact_name: string | null; email: string; phone: string | null; providers: { company_name: string } | null } | null;
};

const SYNC_DAYS = 14;
const EVENTS_PAGE = 2500;

/**
 * Tous les événements Brevo de la période, regroupés par message. Une lecture
 * groupée et non une par message : Brevo n'accepte que 5 appels par fenêtre sur
 * cette route, les envois les plus anciens n'auraient jamais été relus.
 * null si la lecture est incomplète : l'appelant ne doit alors rien conclure.
 */
async function brevoEvents(cfg: Config): Promise<Map<string, BrevoEvent[]> | null> {
  // Brevo raisonne en jours de Paris.
  const day = (ms: number) => new Date(ms).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
  const range = `startDate=${day(Date.now() - (SYNC_DAYS + 1) * 86_400_000)}&endDate=${day(Date.now())}`;
  const byMessage = new Map<string, BrevoEvent[]>();
  for (let page = 0; page < 4; page++) {
    const res = await fetch(
      `https://api.brevo.com/v3/smtp/statistics/events?${range}&limit=${EVENTS_PAGE}&offset=${page * EVENTS_PAGE}`,
      { headers: { "api-key": cfg.brevoKey, accept: "application/json" } }
    );
    if (!res.ok) {
      console.error("[brevo] événements illisibles", res.status, (await res.text()).slice(0, 200));
      return null;
    }
    const { events = [] } = (await res.json()) as { events?: (BrevoEvent & { messageId: string })[] };
    for (const e of events) byMessage.set(e.messageId, [...(byMessage.get(e.messageId) ?? []), e]);
    if (events.length < EVENTS_PAGE) return byMessage;
  }
  console.error("[brevo] trop d'événements pour une relecture complète");
  return null;
}

async function deliverySync(db: SupabaseClient, cfg: Config, token: string | null): Promise<Response> {
  const { data: allowed } = await db.rpc("agoris_cron_token_ok", { p_token: token ?? "" });
  if (allowed !== true) return json({ error: "unauthorized" }, 401);

  const { data, error } = await db
    .from("mail_deliveries")
    .select(
      "id, recipient, message_id, status, detail, sent_at, alerted_at, exhibitor_requests(company_name, contact_name, email, phone, salons(name)), quotes(company_name, contact_name, email, phone, providers(company_name))"
    )
    .neq("status", "opened")
    .not("message_id", "is", null)
    .gte("sent_at", new Date(Date.now() - SYNC_DAYS * 86_400_000).toISOString())
    .order("sent_at", { ascending: false })
    .limit(500);
  if (error) throw error;

  const rows = (data ?? []) as unknown as DeliveryRow[];
  if (rows.length === 0) return json({ ok: true, read: 0, changed: 0, alerted: 0 });

  // Brevo indisponible ou muet : on ne conclut rien, tout sera relu dans une heure.
  const events = await brevoEvents(cfg);
  if (!events || events.size === 0) return json({ error: "brevo_unreadable" }, 502);

  let changed = 0, alerted = 0;
  for (const row of rows) {
    const next = deliveryStatus(events.get(row.message_id) ?? [], new Date(row.sent_at), new Date());
    // Une remise déjà constatée ne redevient pas un échec.
    if (row.status === "delivered" && next.status !== "opened") continue;
    const patch: Json = { status: next.status, detail: next.detail, checked_at: new Date().toISOString() };

    if (next.status === "failed" && !row.alerted_at) {
      const r = row.exhibitor_requests ?? row.quotes;
      const ok = await sendMail(cfg, {
        to: cfg.adminEmail,
        ...adminDeliveryFailedEmail({
          kind: row.exhibitor_requests ? "exposant" : "devis",
          targetName: row.exhibitor_requests?.salons?.name ?? row.quotes?.providers?.company_name ?? "?",
          recipient: row.recipient,
          detail: next.detail,
          company: r?.company_name ?? "?",
          contact: r?.contact_name ?? "",
          email: r?.email ?? "",
          phone: r?.phone ?? null,
          adminUrl: `${cfg.siteUrl}/admin/${row.exhibitor_requests ? "demandes" : "devis"}`,
        }),
        ...(r?.email ? { replyTo: r.email } : {}),
      });
      if (ok) {
        patch.alerted_at = new Date().toISOString();
        alerted++;
      }
    }
    if (next.status !== row.status) changed++;
    const { error: uErr } = await db.from("mail_deliveries").update(patch).eq("id", row.id);
    if (uErr) throw uErr;
  }
  return json({ ok: true, read: rows.length, changed, alerted });
}

// ---------------------------------------------------------------------------
Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let body: Json;
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const cfg = await loadConfig(db);
    switch (body.action) {
      case "claim_submit":
        return await claimSubmit(db, cfg, body);
      case "claim_verify":
        return await claimVerify(db, cfg, body);
      case "exhibitor_submit":
        return await exhibitorSubmit(db, cfg, body);
      case "contact_submit":
        return await contactSubmit(db, cfg, body);
      case "report_submit":
        return await reportSubmit(db, cfg, body);
      case "quote_submit":
        return await quoteSubmit(db, cfg, body);
      case "claim_review":
        return await claimReview(db, cfg, body, req.headers.get("x-agoris-user-jwt"));
      case "delivery_sync":
        return await deliverySync(db, cfg, req.headers.get("x-agoris-cron-token"));
      default:
        return json({ error: "unknown_action" }, 400);
    }
  } catch (err) {
    console.error("[agoris-mail]", body.action, err);
    return json({ error: "server_error" }, 500);
  }
});
