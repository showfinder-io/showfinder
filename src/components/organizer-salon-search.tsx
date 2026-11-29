"use client";

// Recherche de sa fiche depuis /organisateurs : réutilise /api/salons.

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { trackEvent } from "@/lib/analytics";

type Result = { id: string; slug: string; name: string; edition_year: number | null; city: string | null };

export function OrganizerSalonSearch() {
  const t = useTranslations("organisateurs.landing");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[] | null>(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/salons?search=${encodeURIComponent(q)}`, { signal: controller.signal });
        const body = (await res.json()) as { salons?: Result[] };
        setResults((body.salons ?? []).slice(0, 8));
      } catch {
        // Requête annulée ou erreur réseau : on garde l'état précédent.
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // Moins de 2 caractères : pas de résultats affichés (dérivé, sans setState).
  const shown = query.trim().length >= 2 ? results : null;

  return (
    <div>
      <label htmlFor="organizer-search" className="block text-sm font-medium text-prune">
        {t("searchLabel")}
      </label>
      <div className="relative mt-2">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          id="organizer-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("searchPlaceholder")}
          autoComplete="off"
          className="w-full rounded-md border border-prune/30 bg-papier py-3 pl-10 pr-3 text-base text-prune outline-none focus:ring-2 focus:ring-prune/20"
        />
      </div>

      {shown && shown.length === 0 && <p className="mt-4 text-sm text-muted">{t("searchEmpty")}</p>}

      {shown && shown.length > 0 && (
        <ul className="mt-4 divide-y divide-border rounded-md border border-border bg-papier">
          {shown.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-prune">
                  {s.name}
                  {s.edition_year ? <span className="text-muted"> · {s.edition_year}</span> : null}
                </p>
                {s.city && <p className="text-xs text-muted">{s.city}</p>}
              </div>
              <Link
                href={`/organisateurs/revendiquer/${s.slug}`}
                onClick={() => trackEvent("claim_cta_click", { slug: s.slug, source: "organizers_page" })}
                rel="nofollow"
                className="shrink-0 rounded-md bg-prune px-3 py-1.5 text-xs font-medium text-papier transition-opacity hover:opacity-90"
              >
                {t("claimThis")}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
