import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";

/**
 * Middleware next-intl : gere la negociation de locale et le routing /en.
 *
 * Avec localePrefix "as-needed", le FR reste a la racine (aucun /fr) et seul
 * l'EN porte le prefixe /en. Les URLs FR existantes ne sont donc pas touchees.
 */
const intlMiddleware = createMiddleware(routing);

/**
 * Pays bloques (403) avant tout rendu de page.
 *
 * SG : robot de navigateur automatise (diagnostic GA4 du 2026-12-12). Direct,
 * ecran 1280x1200, 0 session engagee, 556 sessions le 2026-12-11 dont 123 sur
 * /contact, sans aucun envoi de formulaire. Semaine du 4 au 10/12 : 411
 * sessions Singapour, 0 engagee, donc aucun visiteur reel perdu.
 *
 * Ne pas y ajouter US : Googlebot et les crawlers des assistants IA en viennent.
 * x-vercel-ip-country est pose par Vercel et ecrase toute valeur envoyee par
 * le client ; il est absent en local.
 */
const BLOCKED_COUNTRIES = new Set(["SG"]);

export default function proxy(request: NextRequest) {
  const country = request.headers.get("x-vercel-ip-country");
  if (country && BLOCKED_COUNTRIES.has(country.toUpperCase())) {
    return new NextResponse("Forbidden", {
      status: 403,
      headers: { "Cache-Control": "no-store" },
    });
  }
  return intlMiddleware(request);
}

/**
 * Le matcher EXCLUT volontairement :
 * - /api          : routes API (restent a la racine, hors i18n)
 * - /_next /_vercel : internes Next/Vercel
 * - les routes app-internes NON localisees qui vivent a la racine
 *   (/admin, /auth, /connexion, /inscription, /alertes)
 * - tout chemin contenant un "." (fichiers statiques : sitemap.xml,
 *   robots.txt, opengraph-image, favicon.ico, *.png, etc.)
 *
 * Resultat : le middleware ne s'execute que sur les pages publiques
 * localisables, sans jamais perturber l'infra existante.
 */
export const config = {
  matcher: [
    "/((?!api|_next|_vercel|admin|auth|connexion|inscription|alertes|.*\\..*).*)",
  ],
};
