// Gabarits des e-mails transactionnels de la revendication de fiche (FR / EN).
// Texte simple, HTML minimal compatible clients mail. Pas de tiret long.

export type Locale = "fr" | "en";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const PRUNE = "#3B1F33";

function layout(body: string, footer: string): string {
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#EEE7D4;font-family:Inter,Arial,sans-serif;color:${PRUNE};">
<div style="max-width:560px;margin:0 auto;background:#FFFFFF;border-radius:8px;padding:32px;">
<p style="font-family:Georgia,serif;font-size:22px;font-weight:600;margin:0 0 24px;">Agoris</p>
${body}
<p style="margin:32px 0 0;font-size:12px;color:#6b5a66;">${footer}</p>
</div></body></html>`;
}

function button(href: string, label: string): string {
  return `<p style="margin:28px 0;"><a href="${escapeHtml(href)}" style="display:inline-block;background:${PRUNE};color:#FFFFFF;text-decoration:none;padding:12px 20px;border-radius:6px;font-weight:600;">${escapeHtml(label)}</a></p>`;
}

function salonList(names: string[]): string {
  return `<ul style="padding-left:20px;margin:12px 0;">${names.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}</ul>`;
}

const FOOTER: Record<Locale, string> = {
  fr: "Agoris, le forum des salons professionnels. Vous recevez cet e-mail suite à une action effectuée sur agoris.io.",
  en: "Agoris, the trade show forum. You are receiving this email following an action taken on agoris.io.",
};

export function claimConfirmEmail(p: {
  locale: Locale;
  name: string;
  salonNames: string[];
  verifyUrl: string;
}): { subject: string; html: string } {
  if (p.locale === "en") {
    return {
      subject: "Confirm your listing claim on Agoris",
      html: layout(
        `<p>Hello ${escapeHtml(p.name)},</p>
<p>You asked to manage the Agoris listing of:</p>${salonList(p.salonNames)}
<p>Please confirm your email address. Our team then checks your link with the show and gets back to you by email.</p>
${button(p.verifyUrl, "Confirm my email address")}
<p style="font-size:13px;">This link is valid for 7 days. If you did not make this request, simply ignore this email: nothing will happen.</p>`,
        FOOTER.en
      ),
    };
  }
  return {
    subject: "Confirmez votre demande de revendication sur Agoris",
    html: layout(
      `<p>Bonjour ${escapeHtml(p.name)},</p>
<p>Vous avez demandé à gérer la fiche Agoris de :</p>${salonList(p.salonNames)}
<p>Merci de confirmer votre adresse e-mail. Notre équipe vérifie ensuite votre lien avec le salon et revient vers vous par e-mail.</p>
${button(p.verifyUrl, "Confirmer mon adresse e-mail")}
<p style="font-size:13px;">Ce lien est valable 7 jours. Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet e-mail : rien ne sera fait.</p>`,
      FOOTER.fr
    ),
  };
}

export type AdminClaimRow = {
  salonName: string;
  salonSlug: string;
  websiteDomain: string | null;
  domainMatch: string;
};

export function adminClaimEmail(p: {
  siteUrl: string;
  name: string;
  role: string;
  company: string;
  email: string;
  phone: string | null;
  message: string | null;
  freeMail: boolean;
  rows: AdminClaimRow[];
}): { subject: string; html: string } {
  const first = p.rows[0]?.salonName ?? "?";
  const more = p.rows.length > 1 ? ` (+${p.rows.length - 1})` : "";
  const lines = p.rows
    .map(
      (r) =>
        `<li><a href="${escapeHtml(`${p.siteUrl}/salons/${r.salonSlug}`)}">${escapeHtml(r.salonName)}</a> : site ${escapeHtml(r.websiteDomain ?? "inconnu")}, domaine ${escapeHtml(r.domainMatch === "exact" ? "identique" : r.domainMatch === "subdomain" ? "sous-domaine" : "différent")}</li>`
    )
    .join("");
  return {
    subject: `[Agoris] Revendication à vérifier : ${first}${more}`,
    html: layout(
      `<p><strong>Adresse confirmée</strong> par ${escapeHtml(p.name)} (${escapeHtml(p.role)}, ${escapeHtml(p.company)})</p>
<p>E-mail : ${escapeHtml(p.email)}${p.freeMail ? " <strong>(messagerie gratuite)</strong>" : ""}<br>Téléphone : ${escapeHtml(p.phone ?? "non renseigné")}</p>
<ul style="padding-left:20px;">${lines}</ul>
${p.message ? `<p>Message :</p><blockquote style="border-left:3px solid #ccc;padding-left:12px;margin:8px 0;white-space:pre-wrap;">${escapeHtml(p.message)}</blockquote>` : ""}
${button(`${p.siteUrl}/admin/revendications`, "Ouvrir la file de modération")}`,
      "Notification interne Agoris."
    ),
  };
}

export function decisionEmail(p: {
  locale: Locale;
  decision: "approve" | "reject" | "revoke";
  name: string;
  salonNames: string[];
  reason: string | null;
  siteUrl: string;
}): { subject: string; html: string } {
  const en = p.locale === "en";
  const list = salonList(p.salonNames);
  if (p.decision === "approve") {
    return en
      ? {
          subject: "Your Agoris listing is now managed by you",
          html: layout(
            `<p>Hello ${escapeHtml(p.name)},</p>
<p>We have verified your link with the show. You now manage the Agoris listing of:</p>${list}
<p>What changes now:</p>
<ul style="padding-left:20px;">
<li>The listing shows that it is managed by the organizer.</li>
<li>Exhibitors can send you a request from the listing: it reaches this email address directly, and you reply to them directly.</li>
<li>To correct a date, a venue or a figure, simply reply to this email with the correction and a source (official website, press release). Agoris remains the publisher of the listings: every correction is checked by our team before going online.</li>
</ul>
${button(`${p.siteUrl}/en/organisateurs`, "About managing your listing")}`,
            FOOTER.en
          ),
        }
      : {
          subject: "Votre fiche Agoris est désormais gérée par vous",
          html: layout(
            `<p>Bonjour ${escapeHtml(p.name)},</p>
<p>Nous avons vérifié votre lien avec le salon. Vous gérez désormais la fiche Agoris de :</p>${list}
<p>Ce qui change :</p>
<ul style="padding-left:20px;">
<li>La fiche indique qu'elle est gérée par l'organisateur.</li>
<li>Les exposants peuvent vous écrire depuis la fiche : leur demande arrive directement à cette adresse, et vous leur répondez directement.</li>
<li>Pour corriger une date, un lieu ou un chiffre, répondez simplement à cet e-mail avec la correction et une source (site officiel, communiqué). Agoris reste l'éditeur des fiches : chaque correction est vérifiée par notre équipe avant publication.</li>
</ul>
${button(`${p.siteUrl}/organisateurs`, "En savoir plus sur la gestion de votre fiche")}`,
            FOOTER.fr
          ),
        };
  }
  if (p.decision === "reject") {
    return en
      ? {
          subject: "Your Agoris listing claim",
          html: layout(
            `<p>Hello ${escapeHtml(p.name)},</p>
<p>We could not confirm your link with the following show(s):</p>${list}
<p>Reason: ${escapeHtml(p.reason ?? "")}</p>
<p>If you think this is a mistake, reply to this email with an element that proves your link with the show (address on the organizer's domain, mention on the official website).</p>`,
            FOOTER.en
          ),
        }
      : {
          subject: "Votre demande de revendication sur Agoris",
          html: layout(
            `<p>Bonjour ${escapeHtml(p.name)},</p>
<p>Nous n'avons pas pu confirmer votre lien avec le ou les salons suivants :</p>${list}
<p>Motif : ${escapeHtml(p.reason ?? "")}</p>
<p>Si vous pensez qu'il s'agit d'une erreur, répondez à cet e-mail avec un élément qui atteste votre lien avec le salon (adresse sur le domaine de l'organisateur, mention sur le site officiel).</p>`,
            FOOTER.fr
          ),
        };
  }
  return en
    ? {
        subject: "Your Agoris listing access has ended",
        html: layout(
          `<p>Hello ${escapeHtml(p.name)},</p>
<p>You no longer manage the Agoris listing of:</p>${list}
${p.reason ? `<p>Reason: ${escapeHtml(p.reason)}</p>` : ""}
<p>Exhibitor requests are no longer forwarded to you. Reply to this email if you have any question.</p>`,
          FOOTER.en
        ),
      }
    : {
        subject: "Fin de la gestion de votre fiche Agoris",
        html: layout(
          `<p>Bonjour ${escapeHtml(p.name)},</p>
<p>Vous ne gérez plus la fiche Agoris de :</p>${list}
${p.reason ? `<p>Motif : ${escapeHtml(p.reason)}</p>` : ""}
<p>Les demandes d'exposants ne vous sont plus transmises. Répondez à cet e-mail pour toute question.</p>`,
          FOOTER.fr
        ),
      };
}

export function exhibitorRequestEmail(p: {
  locale: Locale;
  salonName: string;
  company: string;
  contact: string;
  email: string;
  phone: string | null;
  message: string;
}): { subject: string; html: string } {
  // La langue est celle de l'organisateur (locale de sa revendication).
  const en = p.locale === "en";
  const details = `<p><strong>${escapeHtml(p.company)}</strong><br>${escapeHtml(p.contact)}<br>${escapeHtml(p.email)}${p.phone ? `<br>${escapeHtml(p.phone)}` : ""}</p>
<blockquote style="border-left:3px solid #ccc;padding-left:12px;margin:8px 0;white-space:pre-wrap;">${escapeHtml(p.message)}</blockquote>`;
  return en
    ? {
        subject: `Exhibitor request for ${p.salonName} via Agoris`,
        html: layout(
          `<p>A company would like to exhibit at <strong>${escapeHtml(p.salonName)}</strong> and wrote to you from your Agoris listing.</p>
${details}
<p>Reply to this email to answer them directly: your reply goes to the exhibitor, not to Agoris.</p>`,
          FOOTER.en
        ),
      }
    : {
        subject: `Demande d'exposant pour ${p.salonName} via Agoris`,
        html: layout(
          `<p>Une entreprise souhaite exposer à <strong>${escapeHtml(p.salonName)}</strong> et vous a écrit depuis votre fiche Agoris.</p>
${details}
<p>Répondez à cet e-mail pour lui répondre directement : votre réponse part chez l'exposant, pas chez Agoris.</p>`,
          FOOTER.fr
        ),
      };
}

// ---------------------------------------------------------------------------
// Formulaires publics rebranchés le 2026-11-29 (contact, signalement, devis)
// ---------------------------------------------------------------------------

function quoteBlock(text: string): string {
  return `<blockquote style="border-left:3px solid #ccc;padding-left:12px;margin:8px 0;white-space:pre-wrap;">${escapeHtml(text)}</blockquote>`;
}

export function adminContactEmail(p: {
  name: string;
  email: string;
  subject: string;
  message: string;
  locale: Locale;
}): { subject: string; html: string } {
  return {
    subject: `[Agoris] Contact : ${p.subject}`,
    html: layout(
      `<p><strong>${escapeHtml(p.name)}</strong> (${escapeHtml(p.email)}) a écrit depuis la page contact (${p.locale.toUpperCase()}).</p>
<p>Objet : ${escapeHtml(p.subject)}</p>${quoteBlock(p.message)}
<p style="font-size:13px;">Répondez à cet e-mail pour lui répondre directement.</p>`,
      "Notification interne Agoris."
    ),
  };
}

export function adminReportEmail(p: {
  siteUrl: string;
  salonName: string;
  salonSlug: string;
  field: string;
  correction: string;
  email: string | null;
}): { subject: string; html: string } {
  return {
    subject: `[Agoris] Signalement sur ${p.salonName} (${p.field})`,
    html: layout(
      `<p>Signalement sur <a href="${escapeHtml(`${p.siteUrl}/salons/${p.salonSlug}`)}">${escapeHtml(p.salonName)}</a>.</p>
<p>Champ concerné : <strong>${escapeHtml(p.field)}</strong></p>${quoteBlock(p.correction)}
<p>${p.email ? `Contributeur : ${escapeHtml(p.email)} (répondez à cet e-mail pour lui écrire).` : "Aucune adresse laissée."}</p>
<p style="font-size:13px;">Toute correction de date ou de lieu passe par la vérification habituelle avant publication.</p>`,
      "Notification interne Agoris."
    ),
  };
}

// Copie interne d'une demande transmise à un organisateur ou à un prestataire, pour le suivi admin.
export function adminForwardCopyEmail(p: {
  kind: "exposant" | "devis";
  targetName: string;
  targetUrl: string;
  recipients: { email: string; origin: string; sent: boolean }[];
  company: string;
  contact: string;
  email: string;
  phone: string | null;
  salonName?: string | null;
  message: string;
}): { subject: string; html: string } {
  const label = p.kind === "exposant" ? "Demande d'exposant" : "Demande de devis";
  const delivered = p.recipients.some((r) => r.sent);
  const lines = p.recipients
    .map((r) => `<li>${escapeHtml(r.email)} (${escapeHtml(r.origin)})${r.sent ? "" : " : envoi refusé par Brevo"}</li>`)
    .join("");
  return {
    subject: `[Agoris] ${label} ${delivered ? "transmise" : "NON transmise"} : ${p.targetName}`,
    html: layout(
      `<p>${label} pour <a href="${escapeHtml(p.targetUrl)}">${escapeHtml(p.targetName)}</a>${p.salonName ? `, salon concerné : ${escapeHtml(p.salonName)}` : ""}.</p>
<p>Transmise à :</p><ul style="padding-left:20px;margin:8px 0;">${lines}</ul>
<p><strong>${escapeHtml(p.company)}</strong><br>${escapeHtml(p.contact)}<br>${escapeHtml(p.email)}${p.phone ? `<br>${escapeHtml(p.phone)}` : ""}</p>
${quoteBlock(p.message)}
<p style="font-size:13px;">Copie pour suivi : le destinataire répond directement au demandeur. Répondre à cet e-mail écrit au demandeur.</p>`,
      "Notification interne Agoris."
    ),
  };
}

// Alerte interne : une demande acceptée par Brevo n'est jamais arrivée.
export function adminDeliveryFailedEmail(p: {
  kind: "exposant" | "devis";
  targetName: string;
  recipient: string;
  detail: string | null;
  company: string;
  contact: string;
  email: string;
  phone: string | null;
  adminUrl: string;
}): { subject: string; html: string } {
  const label = p.kind === "exposant" ? "Demande d'exposant" : "Demande de devis";
  return {
    subject: `[Agoris] ${label} NON LIVRÉE : ${p.targetName}`,
    html: layout(
      `<p>${label} pour <strong>${escapeHtml(p.targetName)}</strong> : l'e-mail n'est pas arrivé à ${escapeHtml(p.recipient)}.</p>
<p style="font-size:13px;">Motif : ${escapeHtml(p.detail ?? "inconnu")}</p>
<p>Demandeur à ne pas perdre :<br><strong>${escapeHtml(p.company)}</strong><br>${escapeHtml(p.contact)}<br>${escapeHtml(p.email)}${p.phone ? `<br>${escapeHtml(p.phone)}` : ""}</p>
<p>À faire : trouver une adresse valide, transmettre la demande, puis corriger l'adresse enregistrée. Sans correction, les prochaines demandes seront perdues aussi.</p>
${button(p.adminUrl, "Ouvrir dans l'administration")}`,
      "Notification interne Agoris."
    ),
  };
}

// Adresses relevées sur le site de l'entreprise (table contact_emails) : le destinataire
// n'a rien demandé à Agoris, l'e-mail dit d'où vient son adresse et comment ne plus rien recevoir.
function relayNotice(sourceUrl: string, adminEmail: string): string {
  return `<p style="font-size:12px;color:#6b5a66;margin-top:24px;">Nous vous écrivons à l'adresse publiée sur votre site (${escapeHtml(sourceUrl)}). Pour ne plus recevoir de demandes transmises par Agoris, écrivez à ${escapeHtml(adminEmail)}.<br>We are writing to the address published on your website. To stop receiving requests forwarded by Agoris, write to ${escapeHtml(adminEmail)}.</p>`;
}

export function organizerForwardEmail(p: {
  salonName: string;
  claimUrl: string;
  sourceUrl: string;
  adminEmail: string;
  company: string;
  contact: string;
  email: string;
  phone: string | null;
  message: string;
}): { subject: string; html: string } {
  return {
    subject: `Demande d'exposant pour ${p.salonName} / Exhibitor request`,
    html: layout(
      `<p>Bonjour,</p>
<p>Un visiteur d'Agoris, l'annuaire des salons professionnels, souhaite exposer à <strong>${escapeHtml(p.salonName)}</strong> et nous a demandé de vous transmettre sa demande.</p>
<p><strong>${escapeHtml(p.company)}</strong><br>${escapeHtml(p.contact)}<br>${escapeHtml(p.email)}${p.phone ? `<br>${escapeHtml(p.phone)}` : ""}</p>
${quoteBlock(p.message)}
<p>Répondez à cet e-mail pour lui répondre directement : votre réponse part chez l'exposant, pas chez Agoris.</p>
<p style="font-size:13px;">A visitor of Agoris, the trade show directory, would like to exhibit at ${escapeHtml(p.salonName)}. Reply to this email to answer them directly.</p>
<p style="font-size:13px;">Vous organisez ce salon ? <a href="${escapeHtml(p.claimUrl)}">Revendiquez sa fiche</a> pour recevoir les demandes à l'adresse de votre choix.</p>
${relayNotice(p.sourceUrl, p.adminEmail)}`,
      FOOTER.fr
    ),
  };
}

export function providerQuoteEmail(p: {
  providerName: string;
  company: string;
  contact: string;
  email: string;
  phone: string | null;
  salonName: string | null;
  message: string;
  // Renseignée quand l'adresse vient de contact_emails (relevée sur le site du prestataire)
  relay?: { sourceUrl: string; adminEmail: string };
}): { subject: string; html: string } {
  return {
    subject: `Demande de devis via Agoris : ${p.company}`,
    html: layout(
      `<p>Bonjour,</p>
<p>Une entreprise a demandé un devis à <strong>${escapeHtml(p.providerName)}</strong> depuis votre fiche sur Agoris, l'annuaire des salons professionnels.</p>
<p><strong>${escapeHtml(p.company)}</strong><br>${escapeHtml(p.contact)}<br>${escapeHtml(p.email)}${p.phone ? `<br>${escapeHtml(p.phone)}` : ""}${p.salonName ? `<br>Salon concerné : ${escapeHtml(p.salonName)}` : ""}</p>
${quoteBlock(p.message)}
<p>Répondez à cet e-mail pour lui répondre directement : votre réponse part chez le demandeur, pas chez Agoris.</p>${p.relay ? relayNotice(p.relay.sourceUrl, p.relay.adminEmail) : ""}`,
      FOOTER.fr
    ),
  };
}

export function adminQuoteFallbackEmail(p: {
  siteUrl: string;
  providerName: string;
  providerSlug: string;
  company: string;
  contact: string;
  email: string;
  phone: string | null;
  salonName: string | null;
  message: string;
}): { subject: string; html: string } {
  return {
    subject: `[Agoris] Devis à relayer : ${p.providerName}`,
    html: layout(
      `<p><strong>Ce prestataire n'a pas d'adresse e-mail en base</strong> : la demande vous arrive pour la relayer.</p>
<p>Prestataire : <a href="${escapeHtml(`${p.siteUrl}/prestataires/${p.providerSlug}`)}">${escapeHtml(p.providerName)}</a></p>
<p><strong>${escapeHtml(p.company)}</strong><br>${escapeHtml(p.contact)}<br>${escapeHtml(p.email)}${p.phone ? `<br>${escapeHtml(p.phone)}` : ""}${p.salonName ? `<br>Salon concerné : ${escapeHtml(p.salonName)}` : ""}</p>
${quoteBlock(p.message)}`,
      "Notification interne Agoris."
    ),
  };
}
