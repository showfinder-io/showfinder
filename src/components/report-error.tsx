"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle, Flag, Loader2 } from "lucide-react";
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

const FIELDS = ["dates", "lieu", "site_web", "description", "chiffres", "autre"] as const;

const inputClass =
  "mt-1 w-full rounded-md border border-border bg-white px-3 py-2 text-sm text-prune outline-none focus:ring-2 focus:ring-prune/20";
const labelClass = "block text-sm font-medium text-prune";

/**
 * Sheet « Signaler une erreur » : le signalement est enregistré et transmis à
 * l'équipe par e-mail (via /api/reports et l'Edge Function agoris-mail).
 * Aucune correction n'est publiée sans vérification humaine (règle 13).
 */
export function ReportErrorSheet({
  salonSlug,
  open,
  onOpenChange,
}: {
  salonSlug: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("salon-detail.report");
  const { status, error, submit } = usePublicForm("/api/reports", open);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const field = String(fd.get("field") ?? "");
    const ok = await submit({
      salonSlug,
      field,
      correction: fd.get("correction"),
      email: fd.get("email"),
      website: fd.get(HONEYPOT_NAME),
    });
    if (ok) trackEvent("report_submit", { slug: salonSlug, field });
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto rounded-t-xl sm:mx-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{t("title")}</SheetTitle>
          <SheetDescription>{t("description")}</SheetDescription>
        </SheetHeader>

        <div className="px-4 pb-8">
          {status === "done" ? (
            <div className="flex items-start gap-3 rounded-lg border border-border bg-white p-5">
              <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
              <div>
                <p className="font-medium text-prune">{t("successTitle")}</p>
                <p className="mt-1 text-sm text-muted">{t("successBody")}</p>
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
                {t("field")}
                <select name="field" required defaultValue="" className={inputClass}>
                  <option value="" disabled>
                    {t("fieldPlaceholder")}
                  </option>
                  {FIELDS.map((f) => (
                    <option key={f} value={f}>
                      {t(`fields.${f}`)}
                    </option>
                  ))}
                </select>
              </label>
              <label className={labelClass}>
                {t("correction")}
                <textarea
                  name="correction"
                  required
                  rows={4}
                  maxLength={4000}
                  placeholder={t("correctionPlaceholder")}
                  className={inputClass}
                />
              </label>
              <label className={labelClass}>
                {t("email")}
                <input name="email" type="email" maxLength={200} autoComplete="email" className={inputClass} />
                <span className="mt-1 block text-xs font-normal text-muted">{t("emailHint")}</span>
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

/** Wrapper legacy : bouton trigger inline + sheet auto-geree. */
export function ReportError({ salonSlug }: { salonSlug: string }) {
  const [open, setOpen] = useState(false);
  const t = useTranslations("salon-detail.report");
  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          render={
            <button className="mt-8 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink transition-colors cursor-pointer" />
          }
        >
          <Flag className="h-3.5 w-3.5" />
          {t("legacyTrigger")}
        </SheetTrigger>
      </Sheet>
      <ReportErrorSheet
        salonSlug={salonSlug}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
