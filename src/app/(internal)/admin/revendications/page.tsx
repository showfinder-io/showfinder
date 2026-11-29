import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { ClaimReviewActions } from "@/components/admin-claim-review";

// File de modération des revendications de fiche. Lecture via la session
// admin (policy « Lecture admin salon_claims ») ; les décisions passent par
// /api/admin/claims puis l'Edge Function agoris-mail.

export const dynamic = "force-dynamic";

type ClaimRow = {
  id: string;
  batch_id: string;
  status: string;
  claimant_email: string;
  claimant_name: string;
  claimant_role: string;
  company_name: string;
  phone: string | null;
  message: string | null;
  locale: string;
  email_domain: string;
  website_domain: string | null;
  domain_match: string;
  free_mail: boolean;
  email_verified_at: string | null;
  proof_note: string | null;
  rejection_reason: string | null;
  reviewed_at: string | null;
  created_at: string;
  salons: { name: string; slug: string; organizer_name: string | null; website_url: string | null } | null;
};

const TABS = [
  { key: "a-traiter", label: "À traiter", statuses: ["email_verified", "pending"] },
  { key: "validees", label: "Validées", statuses: ["approved"] },
  { key: "closes", label: "Refusées et révoquées", statuses: ["rejected", "revoked"] },
] as const;

const STATUS_LABEL: Record<string, string> = {
  pending: "Adresse non confirmée",
  email_verified: "Adresse confirmée",
  approved: "Validée",
  rejected: "Refusée",
  revoked: "Révoquée",
};

const MATCH_LABEL: Record<string, string> = {
  exact: "Domaine identique au site",
  subdomain: "Sous-domaine du site",
  none: "Domaine différent du site",
};

function fmt(iso: string | null) {
  return iso ? new Date(iso).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "";
}

export default async function AdminRevendicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ onglet?: string }>;
}) {
  const tabKey = (await searchParams).onglet ?? "a-traiter";
  const tab = TABS.find((t) => t.key === tabKey) ?? TABS[0];

  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase
    .from("salon_claims")
    .select(
      "id, batch_id, status, claimant_email, claimant_name, claimant_role, company_name, phone, message, locale, email_domain, website_domain, domain_match, free_mail, email_verified_at, proof_note, rejection_reason, reviewed_at, created_at, salons(name, slug, organizer_name, website_url)"
    )
    .in("status", [...tab.statuses])
    .order("created_at", { ascending: false })
    .limit(200);

  const rows = (data ?? []) as unknown as ClaimRow[];

  // Regroupement par demande (une demande peut couvrir plusieurs salons).
  const batches = new Map<string, ClaimRow[]>();
  for (const r of rows) {
    const list = batches.get(r.batch_id) ?? [];
    list.push(r);
    batches.set(r.batch_id, list);
  }
  // Adresses confirmées en premier.
  const ordered = [...batches.values()].sort((a, b) => {
    const av = a.some((r) => r.status === "email_verified") ? 0 : 1;
    const bv = b.some((r) => r.status === "email_verified") ? 0 : 1;
    return av - bv;
  });

  return (
    <div>
      <h1 className="mb-2 font-serif text-2xl font-bold">Revendications de fiches</h1>
      <p className="mb-6 max-w-2xl text-sm text-muted">
        Validez seulement après avoir vérifié le lien du demandeur avec le salon (domaine de l&apos;adresse,
        mentions légales du site officiel, appel au standard). La preuve retenue est obligatoire et conservée.
      </p>

      <nav className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <a
            key={t.key}
            href={`/admin/revendications?onglet=${t.key}`}
            className={`rounded-full border px-3 py-1 text-sm ${t.key === tab.key ? "border-prune bg-prune text-papier" : "border-border text-prune hover:bg-ivoire"}`}
          >
            {t.label}
          </a>
        ))}
      </nav>

      {error && <p className="text-sm text-error">Lecture impossible : {error.message}</p>}
      {!error && ordered.length === 0 && <p className="text-sm text-muted">Aucune demande.</p>}

      <div className="flex flex-col gap-6">
        {ordered.map((group) => {
          const first = group[0];
          return (
            <article key={first.batch_id} className="rounded-lg border border-border bg-white p-5">
              <header className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-prune">
                    {first.claimant_name} · {first.claimant_role} · {first.company_name}
                  </p>
                  <p className="mt-1 text-sm text-prune">
                    {first.claimant_email}
                    {first.free_mail && (
                      <span className="ml-2 rounded bg-yellow-100 px-1.5 py-0.5 text-xs text-yellow-900">
                        messagerie gratuite
                      </span>
                    )}
                    {first.phone ? ` · ${first.phone}` : ""}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Déposée le {fmt(first.created_at)}
                    {first.email_verified_at ? ` · adresse confirmée le ${fmt(first.email_verified_at)}` : ""}
                    {` · langue ${first.locale.toUpperCase()}`}
                  </p>
                </div>
              </header>

              {first.message && (
                <blockquote className="mt-4 whitespace-pre-wrap border-l-2 border-border pl-3 text-sm text-prune/85">
                  {first.message}
                </blockquote>
              )}

              <ClaimReviewActions
                claims={group.map((c) => ({
                  id: c.id,
                  status: c.status,
                  statusLabel: STATUS_LABEL[c.status] ?? c.status,
                  salonName: c.salons?.name ?? "?",
                  salonSlug: c.salons?.slug ?? "",
                  organizerName: c.salons?.organizer_name ?? null,
                  websiteUrl: c.salons?.website_url ?? null,
                  matchLabel: MATCH_LABEL[c.domain_match] ?? c.domain_match,
                  domainMatch: c.domain_match,
                  note: c.proof_note ?? c.rejection_reason,
                  reviewedAt: fmt(c.reviewed_at),
                }))}
              />
            </article>
          );
        })}
      </div>
    </div>
  );
}
