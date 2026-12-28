import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { RequestFollowUp, type FollowUp } from "@/components/admin-request-follow-up";

// Demandes d'exposants transmises aux organisateurs : état réel de livraison
// (mail_deliveries, relu chez Brevo toutes les heures) et suivi humain.

export const dynamic = "force-dynamic";

type Delivery = { recipient: string; status: string; detail: string | null };
type RequestRow = FollowUp & {
  id: string;
  company_name: string;
  contact_name: string;
  email: string;
  phone: string | null;
  message: string;
  locale: string;
  created_at: string;
  followed_at: string | null;
  salons: { name: string; slug: string; start_date: string | null } | null;
  mail_deliveries: Delivery[];
};

const TABS: { key: string; label: string; match: (r: RequestRow) => boolean }[] = [
  { key: "a-trier", label: "À trier", match: (r) => r.triage === "new" },
  { key: "societes", label: "Sociétés", match: (r) => r.triage === "exhibitor" },
  { key: "non-livrees", label: "Non livrées", match: (r) => r.mail_deliveries.some((d) => d.status === "failed") },
  { key: "toutes", label: "Toutes", match: () => true },
];

const DELIVERY: Record<string, { label: string; className: string }> = {
  sent: { label: "Envoyé, remise non confirmée", className: "bg-gray-100 text-gray-800" },
  delivered: { label: "Livré", className: "bg-blue-100 text-blue-800" },
  opened: { label: "Ouvert", className: "bg-green-100 text-green-800" },
  failed: { label: "Non livré", className: "bg-red-100 text-red-800" },
};

const dateFr = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });

export default async function AdminDemandesPage({
  searchParams,
}: {
  searchParams: Promise<{ onglet?: string }>;
}) {
  const { onglet } = await searchParams;
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase
    .from("exhibitor_requests")
    .select(
      "id, company_name, contact_name, email, phone, message, locale, created_at, triage, organizer_replied, needs_stand_builder, follow_note, followed_at, salons(name, slug, start_date), mail_deliveries(recipient, status, detail)"
    )
    .order("created_at", { ascending: false })
    .limit(500);
  const all = (data ?? []) as unknown as RequestRow[];
  // Sans onglet demandé : ce qui reste à trier, sinon les sociétés à suivre.
  const tab = TABS.find((t) => t.key === onglet) ?? (all.some(TABS[0].match) ? TABS[0] : TABS[1]);
  const rows = all.filter(tab.match);

  return (
    <div>
      <h1 className="mb-2 font-serif text-2xl font-bold">Demandes d&apos;exposants</h1>
      <p className="mb-6 max-w-2xl text-sm text-muted">
        L&apos;organisateur répond directement au demandeur : la seule façon de savoir ce que devient une demande est
        de demander. « Ouvert » peut venir d&apos;un antivirus, pas toujours d&apos;une lecture. Le demandeur a accepté
        que ses coordonnées aillent à l&apos;organisateur, pas à un standiste : il faut son accord écrit avant de les
        transmettre à quelqu&apos;un d&apos;autre.
      </p>

      <nav className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <a
            key={t.key}
            href={`/admin/demandes?onglet=${t.key}`}
            aria-current={t.key === tab.key ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm ${t.key === tab.key ? "border-prune bg-prune text-papier" : "border-border text-prune hover:bg-ivoire"}`}
          >
            {t.label} ({all.filter(t.match).length})
          </a>
        ))}
      </nav>

      {error && <p className="text-sm text-error">Lecture impossible : {error.message}</p>}
      {!error && rows.length === 0 && <p className="text-sm text-muted">Aucune demande.</p>}

      <div className="flex flex-col gap-6">
        {rows.map((r) => (
          <article key={r.id} className="rounded-lg border border-border bg-white p-5">
            <p className="font-medium text-prune">
              {r.company_name} · {r.contact_name}
            </p>
            <p className="mt-1 flex flex-wrap gap-x-3 text-sm text-prune">
              <a href={`mailto:${r.email}`} className="underline">
                {r.email}
              </a>
              {r.phone && (
                <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="underline">
                  {r.phone}
                </a>
              )}
            </p>
            <p className="mt-1 text-xs text-muted">
              Reçue le {dateFr(r.created_at)}
              {r.salons && (
                <>
                  {" pour "}
                  <a href={`/salons/${r.salons.slug}`} target="_blank" rel="noopener" className="underline">
                    {r.salons.name}
                  </a>
                  {r.salons.start_date ? ` (${dateFr(r.salons.start_date)})` : ""}
                </>
              )}
              {r.followed_at ? ` · suivi mis à jour le ${dateFr(r.followed_at)}` : ""}
            </p>
            <p className="mt-3 whitespace-pre-line text-sm text-prune">{r.message}</p>
            <ul className="mt-3 flex flex-col gap-1 text-xs text-muted">
              {r.mail_deliveries.length === 0 && <li>Aucune trace d&apos;envoi.</li>}
              {r.mail_deliveries.map((d) => {
                const s = DELIVERY[d.status] ?? DELIVERY.sent;
                return (
                  <li key={d.recipient}>
                    <span className={`mr-2 inline-block rounded-full px-2 py-0.5 font-medium ${s.className}`}>
                      {s.label}
                    </span>
                    {d.recipient}
                    {d.detail ? ` · ${d.detail}` : ""}
                  </li>
                );
              })}
            </ul>
            <RequestFollowUp
              id={r.id}
              initial={{
                triage: r.triage,
                organizer_replied: r.organizer_replied,
                needs_stand_builder: r.needs_stand_builder,
                follow_note: r.follow_note,
              }}
            />
          </article>
        ))}
      </div>
    </div>
  );
}
