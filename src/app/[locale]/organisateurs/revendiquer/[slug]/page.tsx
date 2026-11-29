import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getOtherSalonsOfOrganizer, getSalonBySlug } from "@/lib/queries";
import { buildAlternates } from "@/lib/i18n-metadata";
import { SectionTitle } from "@/components/section-title";
import { ClaimForm } from "@/components/claim-form";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

type Props = { params: Promise<{ slug: string; locale: AppLocale }> };

// Rendu à la demande puis mis en cache (pas de pré-rendu des 457 formulaires).
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale } = await params;
  const salon = await getSalonBySlug(slug);
  const t = await getTranslations({ locale, namespace: "organisateurs.claim" });
  return {
    title: salon ? t("metaTitle", { name: salon.name }) : t("eyebrow"),
    // Formulaire : jamais indexé.
    robots: { index: false, follow: false },
    alternates: buildAlternates(`/organisateurs/revendiquer/${slug}`, locale),
  };
}

export default async function RevendiquerPage({ params }: Props) {
  const { slug, locale } = await params;
  setRequestLocale(locale);
  const salon = await getSalonBySlug(slug);
  if (!salon) notFound();
  const t = await getTranslations({ locale, namespace: "organisateurs.claim" });

  const otherSalons = salon.organizer_name
    ? await getOtherSalonsOfOrganizer(salon.organizer_name, slug)
    : [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:py-16">
      <nav className="mb-10 text-sm text-muted">
        <Link href={`/salons/${slug}`} className="transition-colors hover:text-prune">
          {t("back")}
        </Link>
      </nav>

      <SectionTitle as="h1" size="lg" eyebrow={t("eyebrow")}>
        {salon.name}
        {salon.edition_year ? <span className="text-muted"> · {salon.edition_year}</span> : null}
      </SectionTitle>
      <p className="mt-5 leading-relaxed text-prune/85">{t("intro", { name: salon.name })}</p>
      {salon.is_claimed && (
        <p className="mt-4 rounded-md border border-border bg-ivoire px-4 py-3 text-sm text-prune">
          {t("alreadyClaimed")}
        </p>
      )}

      <div className="mt-10">
        <ClaimForm slug={slug} organizerName={salon.organizer_name} otherSalons={otherSalons} />
      </div>
    </div>
  );
}
