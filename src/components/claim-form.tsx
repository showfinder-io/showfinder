"use client";

// Formulaire de revendication de fiche, sans compte. L'adresse est prouvée par
// un lien de confirmation envoyé par e-mail (Edge Function agoris-mail).

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Loader2, MailCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { trackEvent } from "@/lib/analytics";

type OtherSalon = { slug: string; name: string; editionYear: number | null };

type Props = {
  slug: string;
  organizerName: string | null;
  otherSalons: OtherSalon[];
};

const inputClass =
  "mt-1 w-full rounded-md border border-border bg-white px-3 py-2 text-sm text-prune outline-none focus:ring-2 focus:ring-prune/20";
const labelClass = "block text-sm font-medium text-prune";

export function ClaimForm({ slug, organizerName, otherSalons }: Props) {
  const t = useTranslations("organisateurs.claim");
  const locale = useLocale();
  const startedAt = useRef<number>(0);
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "pending">("idle");
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState("");

  // Heure d'affichage du formulaire, pour le délai minimal anti-robot.
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") ?? "").trim();
    const extra = fd.getAll("otherSalons").map(String);
    setStatus("submitting");
    try {
      const res = await fetch("/api/claims", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          salonSlugs: [slug, ...extra],
          name: fd.get("name"),
          role: fd.get("role"),
          company: fd.get("company"),
          email,
          phone: fd.get("phone"),
          message: fd.get("message"),
          authorized: fd.get("authorized") === "on",
          website: fd.get("website"),
          locale,
          elapsedMs: Date.now() - startedAt.current,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { alreadyPending?: boolean };
      if (res.ok) {
        trackEvent("claim_submit", { slug, salons: 1 + extra.length });
        setSentTo(email);
        setStatus(body.alreadyPending ? "pending" : "done");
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

  if (status === "done" || status === "pending") {
    return (
      <div className="flex items-start gap-4 rounded-lg border border-border bg-papier p-6">
        <MailCheck className="mt-0.5 h-6 w-6 shrink-0 text-prune" aria-hidden="true" />
        <div>
          <p className="font-serif text-xl font-semibold text-prune">{t("successTitle")}</p>
          <p className="mt-2 text-sm leading-relaxed text-prune/85">
            {status === "pending" ? t("alreadyPending") : t("successBody", { email: sentTo })}
          </p>
          <Link
            href={`/salons/${slug}`}
            className="mt-4 inline-block text-sm font-medium text-prune underline decoration-prune/30 underline-offset-2"
          >
            {t("back")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 rounded-lg border border-border bg-papier p-6 md:p-8">
      {/* Champ piège anti-robot, invisible pour les humains */}
      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className={labelClass}>
          {t("name")}
          <input name="name" required maxLength={120} autoComplete="name" className={inputClass} />
        </label>
        <label className={labelClass}>
          {t("role")}
          <input name="role" required maxLength={120} autoComplete="organization-title" className={inputClass} />
        </label>
      </div>
      <label className={labelClass}>
        {t("company")}
        <input
          name="company"
          required
          maxLength={160}
          autoComplete="organization"
          defaultValue={organizerName ?? ""}
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        {t("email")}
        <input name="email" type="email" required maxLength={200} autoComplete="email" className={inputClass} />
        <span className="mt-1 block text-xs font-normal text-muted">{t("emailHint")}</span>
      </label>
      <label className={labelClass}>
        {t("phone")}
        <input name="phone" type="tel" maxLength={40} autoComplete="tel" className={inputClass} />
      </label>
      <label className={labelClass}>
        {t("message")}
        <textarea name="message" rows={4} maxLength={4000} className={inputClass} />
        <span className="mt-1 block text-xs font-normal text-muted">{t("messageHint")}</span>
      </label>

      {organizerName && otherSalons.length > 0 && (
        <fieldset>
          <legend className={labelClass}>{t("otherSalons", { organizer: organizerName })}</legend>
          <div className="mt-2 grid max-h-64 gap-2 overflow-y-auto rounded-md border border-border bg-ivoire p-3 sm:grid-cols-2">
            {otherSalons.map((s) => (
              <label key={s.slug} className="flex items-start gap-2 text-sm text-prune">
                <input type="checkbox" name="otherSalons" value={s.slug} className="mt-1 accent-prune" />
                <span>
                  {s.name}
                  {s.editionYear ? <span className="text-muted"> · {s.editionYear}</span> : null}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <label className="flex items-start gap-2 text-sm text-prune">
        <input name="authorized" type="checkbox" required className="mt-1 accent-prune" />
        <span>{t("authorized")}</span>
      </label>

      <p className="text-xs leading-relaxed text-muted">
        {t("privacy")}{" "}
        <Link href="/confidentialite" className="underline decoration-prune/30 underline-offset-2">
          {t("privacyLink")}
        </Link>
      </p>

      {error && <p className="text-sm text-error">{error}</p>}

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
