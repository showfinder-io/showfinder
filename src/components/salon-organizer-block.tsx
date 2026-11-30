"use client";

// Bloc « Exposer à ce salon » + « Vous organisez ce salon ? » de la fiche.
// - Fiche revendiquée : formulaire de demande d'exposant, transmis par e-mail
//   à l'organisateur validé.
// - Fiche non revendiquée mais adresse de l'organisateur connue (contact_emails,
//   interne) : même formulaire, transmis à cette adresse par agoris-mail.
// - Fiche non revendiquée : lien vers le site officiel, mesuré dans GA4
//   (exhibit_intent_click), sans collecte de données personnelles.

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, BadgeCheck, CheckCircle, Loader2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { trackEvent } from "@/lib/analytics";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

type Props = {
  slug: string;
  name: string;
  websiteUrl: string | null;
  isClaimed: boolean;
  hasOrganizerContact: boolean;
};

const inputClass =
  "w-full rounded-md border border-border bg-white px-3 py-2 text-sm text-prune outline-none focus:ring-2 focus:ring-prune/20";
const labelClass = "block text-sm font-medium text-prune";

export function SalonOrganizerBlock({ slug, name, websiteUrl, isClaimed, hasOrganizerContact }: Props) {
  const t = useTranslations("salon-detail.organizer");
  const [open, setOpen] = useState(false);

  // Formulaire si l'organisateur est joignable (fiche revendiquée ou adresse connue)
  const canRequest = isClaimed || hasOrganizerContact;
  // Rien à proposer à l'exposant sans site officiel ni organisateur joignable.
  const showExhibit = canRequest || !!websiteUrl;

  return (
    <section className="mt-12 rounded-lg border border-border bg-papier p-6 md:p-8">
      {isClaimed && (
        <p className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-prune/15 bg-ivoire px-3 py-1 text-xs font-medium text-prune">
          <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {t("managedBadge")}
        </p>
      )}

      {showExhibit && (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <h2 className="font-serif text-xl font-semibold tracking-tight text-prune">
              {t("exhibitTitle")}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {isClaimed ? t("exhibitBodyClaimed") : canRequest ? t("exhibitBodyRelay") : t("exhibitBodyUnclaimed")}
            </p>
          </div>
          {canRequest ? (
            <button
              type="button"
              onClick={() => {
                trackEvent("exhibit_intent_click", { slug, mode: isClaimed ? "form" : "form_relay" });
                setOpen(true);
              }}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-prune px-4 py-2.5 text-sm font-medium text-papier transition-opacity hover:opacity-90"
            >
              {t("exhibitCta")}
            </button>
          ) : (
            <a
              href={websiteUrl!}
              target="_blank"
              rel="noopener"
              onClick={() => trackEvent("exhibit_intent_click", { slug, mode: "official_site" })}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-prune px-4 py-2.5 text-sm font-medium text-papier transition-opacity hover:opacity-90"
            >
              {t("exhibitCtaOfficial")}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </div>
      )}

      <p className={`text-sm text-muted ${showExhibit ? "mt-6 border-t border-border pt-5" : ""}`}>
        {t("claimQuestion")}{" "}
        <Link
          href={`/organisateurs/revendiquer/${slug}`}
          onClick={() => trackEvent("claim_cta_click", { slug, source: "salon_page" })}
          className="font-medium text-prune underline decoration-prune/30 underline-offset-2 transition-colors hover:decoration-prune"
          rel="nofollow"
        >
          {isClaimed ? t("joinLink") : t("claimLink")}
        </Link>
      </p>

      {canRequest && <ExhibitorRequestSheet slug={slug} name={name} open={open} onOpenChange={setOpen} />}
    </section>
  );
}

function ExhibitorRequestSheet({
  slug,
  name,
  open,
  onOpenChange,
}: {
  slug: string;
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("salon-detail.organizer");
  const locale = useLocale();
  const openedAt = useRef<number>(0);
  const [status, setStatus] = useState<"idle" | "submitting" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) openedAt.current = Date.now();
  }, [open]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    setStatus("submitting");
    try {
      const res = await fetch("/api/exhibitor-requests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          salonSlug: slug,
          company: fd.get("company"),
          contact: fd.get("contact"),
          email: fd.get("email"),
          phone: fd.get("phone"),
          message: fd.get("message"),
          consent: fd.get("consent") === "on",
          website: fd.get("website"),
          locale,
          elapsedMs: Date.now() - openedAt.current,
        }),
      });
      if (res.ok) {
        trackEvent("exhibitor_request_submit", { slug });
        setStatus("done");
        return;
      }
      setError(
        res.status === 400 ? t("errorInvalid") : res.status === 429 ? t("errorRateLimited") : t("errorGeneric")
      );
    } catch {
      setError(t("errorGeneric"));
    }
    setStatus("idle");
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[90vh] overflow-y-auto rounded-t-xl bg-sable text-prune sm:mx-auto sm:max-w-lg"
      >
        <SheetHeader>
          <SheetTitle className="font-serif text-2xl text-prune">{t("formTitle")}</SheetTitle>
          <SheetDescription>{t("formDescription", { name })}</SheetDescription>
        </SheetHeader>

        <div className="px-4 pb-8">
          {status === "done" ? (
            <div className="flex items-start gap-3 rounded-lg border border-border bg-papier p-5">
              <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
              <div>
                <p className="font-medium text-prune">{t("successTitle")}</p>
                <p className="mt-1 text-sm text-muted">{t("successBody")}</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {/* Champ piège anti-robot, invisible pour les humains */}
              <div className="hidden" aria-hidden="true">
                <label>
                  Website
                  <input type="text" name="website" tabIndex={-1} autoComplete="off" />
                </label>
              </div>
              <label className={labelClass}>
                {t("company")}
                <input name="company" required maxLength={160} autoComplete="organization" className={`${inputClass} mt-1`} />
              </label>
              <label className={labelClass}>
                {t("contact")}
                <input name="contact" required maxLength={120} autoComplete="name" className={`${inputClass} mt-1`} />
              </label>
              <label className={labelClass}>
                {t("email")}
                <input name="email" type="email" required maxLength={200} autoComplete="email" className={`${inputClass} mt-1`} />
              </label>
              <label className={labelClass}>
                {t("phone")}
                <input name="phone" type="tel" maxLength={40} autoComplete="tel" className={`${inputClass} mt-1`} />
              </label>
              <label className={labelClass}>
                {t("message")}
                <textarea
                  name="message"
                  required
                  rows={4}
                  maxLength={4000}
                  placeholder={t("messagePlaceholder")}
                  className={`${inputClass} mt-1`}
                />
              </label>
              <label className="flex items-start gap-2 text-sm text-prune">
                <input name="consent" type="checkbox" required className="mt-1 accent-prune" />
                <span>
                  {t("consent", { name })}{" "}
                  <Link href="/confidentialite" className="underline decoration-prune/30 underline-offset-2">
                    {t("privacyLink")}
                  </Link>
                </span>
              </label>
              {error && <p className="text-sm text-error">{error}</p>}
              <button
                type="submit"
                disabled={status === "submitting"}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-prune px-4 py-2.5 text-sm font-medium text-papier transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {status === "submitting" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {status === "submitting" ? t("submitting") : t("submit")}
              </button>
            </form>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
