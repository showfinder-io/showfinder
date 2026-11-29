"use client";

import { useState } from "react";
import { CheckCircle, FileText, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { trackEvent } from "@/lib/analytics";
import { HONEYPOT_NAME, usePublicForm } from "@/lib/use-public-form";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";

const inputClass =
  "mt-1 w-full rounded-md border border-border bg-white px-3 py-2 text-sm text-prune outline-none focus:ring-2 focus:ring-prune/20";
const labelClass = "block text-sm font-medium text-prune";

/**
 * Demande de devis à un prestataire : enregistrée, puis transmise par e-mail
 * au prestataire (reply-to = le demandeur), ou à l'équipe Agoris si le
 * prestataire n'a pas d'adresse en base (`relayed` : le texte le dit alors).
 */
export function QuoteRequest({
  providerId,
  providerName,
  relayed = false,
}: {
  providerId: string;
  providerName: string;
  relayed?: boolean;
}) {
  const t = useTranslations("providers.quoteRequest");
  const [open, setOpen] = useState(false);
  const { status, error, submit } = usePublicForm("/api/quotes", open);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const ok = await submit({
      providerId,
      company: fd.get("company"),
      contact: fd.get("contact"),
      email: fd.get("email"),
      phone: fd.get("phone"),
      salonName: fd.get("salonName"),
      message: fd.get("message"),
      consent: fd.get("consent") === "on",
      website: fd.get(HONEYPOT_NAME),
    });
    if (ok) trackEvent("quote_request_submit", { provider_name: providerName });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-accent-hover cursor-pointer" />
        }
      >
        <FileText className="h-4 w-4" />
        {t("trigger")}
      </SheetTrigger>

      <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto rounded-t-xl sm:mx-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{t("title", { providerName })}</SheetTitle>
          <SheetDescription>{t(relayed ? "formDescriptionRelayed" : "formDescription", { providerName })}</SheetDescription>
        </SheetHeader>

        <div className="px-4 pb-8">
          {status === "done" ? (
            <div className="flex items-start gap-3 rounded-lg border border-border bg-white p-5">
              <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
              <div>
                <p className="font-medium text-prune">{t("successTitle")}</p>
                <p className="mt-1 text-sm text-muted">{t(relayed ? "successBodyRelayed" : "successBody", { providerName })}</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="hidden" aria-hidden="true">
                <label>
                  Website
                  <input type="text" name={HONEYPOT_NAME} tabIndex={-1} autoComplete="off" />
                </label>
              </div>
              <label className={labelClass}>
                {t("company")}
                <input name="company" required maxLength={160} autoComplete="organization" className={inputClass} />
              </label>
              <label className={labelClass}>
                {t("contact")}
                <input name="contact" required maxLength={120} autoComplete="name" className={inputClass} />
              </label>
              <label className={labelClass}>
                {t("email")}
                <input name="email" type="email" required maxLength={200} autoComplete="email" className={inputClass} />
              </label>
              <label className={labelClass}>
                {t("phone")}
                <input name="phone" type="tel" maxLength={40} autoComplete="tel" className={inputClass} />
              </label>
              <label className={labelClass}>
                {t("salonName")}
                <input name="salonName" maxLength={200} className={inputClass} />
              </label>
              <label className={labelClass}>
                {t("message")}
                <textarea
                  name="message"
                  required
                  rows={4}
                  maxLength={4000}
                  placeholder={t("messagePlaceholder")}
                  className={inputClass}
                />
              </label>
              <label className="flex items-start gap-2 text-sm text-prune">
                <input name="consent" type="checkbox" required className="mt-1 accent-prune" />
                <span>
                  {t("consent", { providerName })}{" "}
                  <Link href="/confidentialite" className="underline decoration-prune/30 underline-offset-2">
                    {t("privacyLink")}
                  </Link>
                </span>
              </label>
              {error && <p className="text-sm text-error">{t(`error_${error}`)}</p>}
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
