"use client";

import { CheckCircle, Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { trackEvent } from "@/lib/analytics";
import { HONEYPOT_NAME, usePublicForm } from "@/lib/use-public-form";

const inputClass =
  "mt-1 w-full rounded-md border border-border bg-white px-3 py-2 text-sm text-prune outline-none focus:ring-2 focus:ring-prune/20";
const labelClass = "block text-sm font-medium text-prune";

/**
 * Formulaire de contact. Le message est enregistré et transmis à l'équipe par
 * e-mail (reply-to = l'expéditeur) via /api/contact et l'Edge Function
 * agoris-mail. Remplace le mailto installé le 2026-06-03.
 */
export function ContactForm() {
  const t = useTranslations("contact.form");
  const locale = useLocale();
  const { status, error, submit } = usePublicForm("/api/contact");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const ok = await submit({
      name: fd.get("name"),
      email: fd.get("email"),
      subject: fd.get("subject"),
      message: fd.get("message"),
      website: fd.get(HONEYPOT_NAME),
      locale,
    });
    if (ok) trackEvent("contact_form_submit", { method: "form" });
  }

  if (status === "done") {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-border bg-white p-6">
        <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
        <div>
          <p className="font-medium text-prune">{t("successTitle")}</p>
          <p className="mt-1 text-sm text-muted">{t("successBody")}</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-lg border border-border bg-white p-6">
      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input type="text" name={HONEYPOT_NAME} tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          {t("name")}
          <input name="name" required maxLength={120} autoComplete="name" className={inputClass} />
        </label>
        <label className={labelClass}>
          {t("email")}
          <input name="email" type="email" required maxLength={200} autoComplete="email" className={inputClass} />
        </label>
      </div>
      <label className={labelClass}>
        {t("subject")}
        <input name="subject" maxLength={200} className={inputClass} />
      </label>
      <label className={labelClass}>
        {t("message")}
        <textarea name="message" required rows={5} maxLength={5000} placeholder={t("messagePlaceholder")} className={inputClass} />
      </label>
      {error && <p className="text-sm text-error">{t(`error_${error}`)}</p>}
      <button
        type="submit"
        disabled={status === "submitting"}
        className="inline-flex items-center justify-center gap-2 self-start rounded-md bg-prune px-5 py-2.5 text-sm font-medium text-papier transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {status === "submitting" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {status === "submitting" ? t("submitting") : t("submit")}
      </button>
    </form>
  );
}
