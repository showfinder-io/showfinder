import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { SectionTitle } from "@/components/section-title";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

type Props = {
  params: Promise<{ locale: AppLocale }>;
  searchParams: Promise<{ statut?: string }>;
};

const STATUSES = ["verified", "already", "expired", "invalid", "error"] as const;
type Status = (typeof STATUSES)[number];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "organisateurs.confirmation" });
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

export default async function ConfirmationPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "organisateurs.confirmation" });
  const raw = (await searchParams).statut;
  const status: Status = STATUSES.includes(raw as Status) ? (raw as Status) : "error";
  const ok = status === "verified" || status === "already";

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 md:py-24">
      <div className="rounded-lg border border-border bg-papier p-8">
        {ok ? (
          <CheckCircle2 className="h-8 w-8 text-success" aria-hidden="true" />
        ) : (
          <AlertCircle className="h-8 w-8 text-prune" aria-hidden="true" />
        )}
        <div className="mt-4">
          <SectionTitle as="h1" size="lg">
            {t(`${status}Title`)}
          </SectionTitle>
        </div>
        <p className="mt-4 leading-relaxed text-prune/85">{t(`${status}Body`)}</p>
        <Link
          href="/salons"
          className="mt-8 inline-block rounded-md bg-prune px-4 py-2.5 text-sm font-medium text-papier transition-opacity hover:opacity-90"
        >
          {t("cta")}
        </Link>
      </div>
    </div>
  );
}
