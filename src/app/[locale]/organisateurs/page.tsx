import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckCircle2 } from "lucide-react";
import { getAllSalonSlugs } from "@/lib/queries";
import { buildAlternates } from "@/lib/i18n-metadata";
import { SectionTitle } from "@/components/section-title";
import { OrganizerSalonSearch } from "@/components/organizer-salon-search";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

type Props = { params: Promise<{ locale: AppLocale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "organisateurs.landing" });
  const title = t("metaTitle");
  const description = t("metaDescription");
  return {
    title,
    description,
    alternates: buildAlternates("/organisateurs", locale),
    openGraph: { title, description, type: "website" },
  };
}

export default async function OrganisateursPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "organisateurs.landing" });
  // Chiffre lu en base, jamais saisi à la main.
  const count = (await getAllSalonSlugs()).length;

  const steps = [
    { title: t("step1Title"), body: t("step1Body") },
    { title: t("step2Title"), body: t("step2Body") },
    { title: t("step3Title"), body: t("step3Body") },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 md:py-16">
      <header className="max-w-3xl">
        <SectionTitle as="h1" size="xl" eyebrow={t("eyebrow")}>
          {t("title")}
        </SectionTitle>
        <p className="mt-6 text-base leading-relaxed text-prune/85">{t("intro", { count })}</p>
      </header>

      <section className="mt-12 rounded-lg border border-border bg-papier p-6 md:p-8">
        <h2 className="font-serif text-2xl font-semibold tracking-tight text-prune">{t("searchTitle")}</h2>
        <div className="mt-5">
          <OrganizerSalonSearch />
        </div>
        <p className="mt-6 text-sm text-muted">
          {t("notListed")}{" "}
          <Link href="/contact" className="font-medium text-prune underline decoration-prune/30 underline-offset-2">
            {t("notListedCta")}
          </Link>
        </p>
      </section>

      <section className="mt-16">
        <h2 className="font-serif text-2xl font-semibold tracking-tight text-prune md:text-3xl">{t("stepsTitle")}</h2>
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="rounded-lg border border-border bg-papier p-6">
              <span className="font-serif text-3xl font-semibold text-prune/40 tabular-nums">{i + 1}</span>
              <h3 className="mt-3 font-serif text-lg font-semibold text-prune">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-prune/80">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-16 grid gap-6 md:grid-cols-2">
        <div className="rounded-lg bg-prune p-6 text-papier md:p-8">
          <h2 className="font-serif text-2xl font-semibold tracking-tight">{t("getTitle")}</h2>
          <ul className="mt-5 flex flex-col gap-3 text-sm leading-relaxed text-papier/85">
            {[t("get1"), t("get2"), t("get3")].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ocre" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border border-border bg-papier p-6 md:p-8">
          <h2 className="font-serif text-2xl font-semibold tracking-tight text-prune">{t("editorialTitle")}</h2>
          <p className="mt-5 text-sm leading-relaxed text-prune/80">{t("editorialBody")}</p>
        </div>
      </section>
    </div>
  );
}
