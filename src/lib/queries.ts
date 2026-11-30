import { createStaticClient } from "@/lib/supabase/static";
import { slugifyCity } from "@/lib/format";
import { SALON_PUBLIC_COLUMNS } from "@/lib/salon-columns";

// Types helpers
export type SalonCategory =
  | "salon_professionnel"
  | "salon_grand_public"
  | "congres"
  | "autres";

export const SALON_CATEGORY_LABELS: Record<SalonCategory, string> = {
  salon_professionnel: "Salon professionnel",
  salon_grand_public: "Salon grand public",
  congres: "Congrès",
  autres: "Autres",
};

export type SalonRow = {
  id: string;
  slug: string;
  name: string;
  edition_year: number | null;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  city: string | null;
  venue: string | null;
  venue_lat: number | null;
  venue_lng: number | null;
  country: string;
  website_url: string | null;
  organizer_name: string | null;
  frequency: string | null;
  estimated_exhibitors: number | null;
  estimated_visitors: number | null;
  is_premium: boolean;
  status: string;
  logo_url: string | null;
  cover_image_url: string | null;
  seo_title: string | null;
  seo_description: string | null;
  // Optionnels jusqu'à regen des types Supabase post-migrations 20260512000002 + 20260512000003
  category?: SalonCategory | null;
  category_to_confirm?: boolean;
  dates_confirmed?: boolean;
  is_agoris_certified?: boolean;
  // Ajouté par migration 20261130000000 (revendication de fiche)
  is_claimed?: boolean;
  has_organizer_contact?: boolean;
  // Ajouté par migration 20260531200000 (separation orga / co-orga)
  co_organizer_name?: string | null;
  // Ajouté par migration 20260601400000 (numero d'edition humain)
  edition_number?: number | null;
  // Ajoutés par migration 20260601700000 (V5 workflow éditorial)
  locked_fields?: string[];
  notes_internes?: string | null;
  last_human_check_at?: string | null;
  last_ia_update_at?: string | null;
  alert_flag?: boolean;
  created_at: string;
  // Phase 2 i18n : colonnes _en (nulles par défaut, traduites hors bande)
  description_en?: string | null;
  seo_title_en?: string | null;
  seo_description_en?: string | null;
};

export type SectorRow = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  editorial_mdx?: string | null;
  editorial_updated_at?: string | null;
  // Phase 2 i18n
  name_en?: string | null;
  description_en?: string | null;
};

// Version legere pour les jointures (sans description)
export type SectorSummary = {
  id: string;
  slug: string;
  name: string;
};

export type SalonWithSectors = SalonRow & {
  sectors: SectorSummary[];
};

export type SalonTagRow = {
  id: string;
  label: string;
  category: string | null;
  color: string | null;
};

// Filtres pour la liste des salons
export type SalonFilters = {
  search?: string;
  sector?: string;
  city?: string;
  month?: string; // format "2026-03"
  period?: string; // "this-month" | "next-quarter" | "2026" | "2027"
  category?: SalonCategory;
  page?: number;
  pageSize?: number;
  sort?: "date" | "date-desc" | "visitors" | "name";
  upcoming?: boolean;
};

// Requetes
// ------------------------------------------------------------

/**
 * Colonnes des listes de salons (cartes, similaires, villes, lieux) lues dans
 * la vue salons_ordered. Tout sauf editorial_mdx (MDX complet, inutile aux
 * cartes) et les colonnes de recherche : mesuré le 2026-10-03, la requête de
 * liste était la plus coûteuse de la base (pg_stat_statements : 242 000 appels,
 * 37 % du temps SQL) et renvoyait 271 Ko pour 20 cartes, 60 Ko sans le MDX.
 * La vue n'expose pas les colonnes _en (s.* figé à sa création).
 */
const SALON_LIST_SELECT =
  "id, slug, name, edition_year, description, start_date, end_date, city, venue, venue_lat, venue_lng, country, website_url, organizer_name, organizer_email, frequency, estimated_exhibitors, estimated_visitors, is_premium, status, logo_url, cover_image_url, seo_title, seo_description, created_at, updated_at, venue_id, is_locked, source_url, last_scraped_at, is_agoris_certified, co_organizer_name, edition_number, last_human_check_at, last_ia_update_at, editorial_updated_at, category, category_to_confirm, dates_confirmed, salon_sectors(sector_id, sectors(id, slug, name))";

/**
 * Normalise une chaîne de recherche pour la rendre agnostique aux accents et à la casse.
 * Utilisée pour matcher contre les colonnes `name_search` et `description_search` de la view
 * `salons_ordered`, déjà stockées en lower(unaccent(...)).
 */
function normalizeSearch(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

export async function getSalons(filters: SalonFilters = {}) {
  const supabase = createStaticClient();
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 20;
  const offset = (page - 1) * pageSize;

  // View salons_ordered : expose un sort_key qui encode "upcoming ASC puis past DESC"
  let query = supabase
    .from("salons_ordered" as unknown as "salons")
    .select(SALON_LIST_SELECT, {
      count: "exact",
    })
    .eq("status", "published");

  // Filtre salons a venir uniquement
  if (filters.upcoming) {
    query = query.gte("start_date", new Date().toISOString().split("T")[0]);
  }

  // Recherche texte
  if (filters.search) {
    // Recherche agnostique aux accents / casse : on normalise l'input et on matche
    // contre name_search / description_search (colonnes lower(unaccent(...)) de la view).
    const q = normalizeSearch(filters.search);
    if (q.length > 0) {
      query = query.or(
        `name_search.ilike.%${q}%,description_search.ilike.%${q}%`
      );
    }
  }

  // Filtre ville
  if (filters.city) {
    query = query.eq("city", filters.city);
  }

  // Filtre catégorie
  if (filters.category) {
    query = query.eq("category" as never, filters.category as never);
  }

  // Filtre mois (format "2026-03")
  if (filters.month) {
    const [year, month] = filters.month.split("-");
    const startOfMonth = `${year}-${month}-01`;
    const endOfMonth = new Date(Number(year), Number(month), 0)
      .toISOString()
      .split("T")[0];
    query = query.gte("start_date", startOfMonth).lte("start_date", endOfMonth);
  }

  // Filtre période
  if (filters.period) {
    const now = new Date();
    if (filters.period === "this-month") {
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, "0");
      const startOfMonth = `${y}-${m}-01`;
      const endOfMonth = new Date(y, now.getMonth() + 1, 0)
        .toISOString()
        .split("T")[0];
      query = query
        .gte("start_date", startOfMonth)
        .lte("start_date", endOfMonth);
    } else if (filters.period === "next-quarter") {
      const today = now.toISOString().split("T")[0];
      const threeMonthsLater = new Date(now);
      threeMonthsLater.setMonth(threeMonthsLater.getMonth() + 3);
      const endDate = threeMonthsLater.toISOString().split("T")[0];
      query = query.gte("start_date", today).lte("start_date", endDate);
    } else if (/^\d{4}$/.test(filters.period)) {
      // Filtre par année (ex: "2026", "2027")
      query = query
        .gte("start_date", `${filters.period}-01-01`)
        .lte("start_date", `${filters.period}-12-31`);
    }
  }

  // Tri :
  //  - "date" (défaut) : sort_key (à venir ASC + passés DESC) via la view salons_ordered
  //  - "date-desc"     : start_date DESC, nulls last → contourne sort_key
  //  - "visitors"      : estimated_visitors DESC, nulls last
  //  - "name"          : name ASC (A-Z)
  if (filters.sort === "name") {
    query = query.order("name", { ascending: true });
  } else if (filters.sort === "date-desc") {
    query = query.order("start_date", { ascending: false, nullsFirst: false });
  } else if (filters.sort === "visitors") {
    query = query.order("estimated_visitors", {
      ascending: false,
      nullsFirst: false,
    });
  } else {
    query = query.order("sort_key" as never, { ascending: true });
  }

  // Pagination
  query = query.range(offset, offset + pageSize - 1);

  const { data, count, error } = await query;

  if (error) throw error;

  // Transformer la structure pour aplatir les secteurs
  const salons: SalonWithSectors[] = (data ?? []).map((salon) => {
    const sectors = (salon.salon_sectors as Array<{ sectors: SectorSummary }>)
      .map((ss) => ss.sectors)
      .filter(Boolean);
    const { salon_sectors: _, ...rest } = salon;
    return { ...rest, sectors } as SalonWithSectors;
  });

  return { salons, total: count ?? 0, page, pageSize };
}

// Filtre par secteur (multi-slug, séparés par virgule)
export async function getSalonsBySector(
  sectorSlug: string,
  filters: Omit<SalonFilters, "sector"> = {}
) {
  const slugs = sectorSlug.split(",").map((s) => s.trim()).filter(Boolean);
  if (slugs.length === 0) return { salons: [], total: 0, page: 1, pageSize: 20 };
  const supabase = createStaticClient();

  // Recuperer les IDs des secteurs
  const { data: sectorRows } = await supabase
    .from("sectors")
    .select("id")
    .in("slug", slugs);

  const sectorIds = (sectorRows ?? []).map((s) => s.id);
  if (sectorIds.length === 0) return { salons: [], total: 0, page: 1, pageSize: 20 };

  // Recuperer les salon_ids associes
  const { data: salonSectors } = await supabase
    .from("salon_sectors")
    .select("salon_id")
    .in("sector_id", sectorIds);

  const salonIds = (salonSectors ?? []).map((ss) => ss.salon_id);
  if (salonIds.length === 0)
    return { salons: [], total: 0, page: 1, pageSize: 20 };

  // Utiliser getSalons avec un filtre d'IDs
  return getSalonsById(salonIds, filters);
}

async function getSalonsById(
  ids: string[],
  filters: Omit<SalonFilters, "sector"> = {}
) {
  const supabase = createStaticClient();
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 20;
  const offset = (page - 1) * pageSize;

  let query = supabase
    .from("salons_ordered" as unknown as "salons")
    .select(SALON_LIST_SELECT, {
      count: "exact",
    })
    .eq("status", "published")
    .in("id", ids);

  if (filters.search) {
    // Recherche agnostique aux accents / casse : on normalise l'input et on matche
    // contre name_search / description_search (colonnes lower(unaccent(...)) de la view).
    const q = normalizeSearch(filters.search);
    if (q.length > 0) {
      query = query.or(
        `name_search.ilike.%${q}%,description_search.ilike.%${q}%`
      );
    }
  }

  if (filters.city) {
    query = query.eq("city", filters.city);
  }

  if (filters.category) {
    query = query.eq("category" as never, filters.category as never);
  }

  // Filtre période
  if (filters.period) {
    const now = new Date();
    if (filters.period === "this-month") {
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, "0");
      query = query
        .gte("start_date", `${y}-${m}-01`)
        .lte("start_date", new Date(y, now.getMonth() + 1, 0).toISOString().split("T")[0]);
    } else if (filters.period === "next-quarter") {
      const today = now.toISOString().split("T")[0];
      const later = new Date(now);
      later.setMonth(later.getMonth() + 3);
      query = query.gte("start_date", today).lte("start_date", later.toISOString().split("T")[0]);
    } else if (/^\d{4}$/.test(filters.period)) {
      query = query
        .gte("start_date", `${filters.period}-01-01`)
        .lte("start_date", `${filters.period}-12-31`);
    }
  }

  // Tri : aligné sur getSalons (date / date-desc / visitors / name)
  if (filters.sort === "name") {
    query = query.order("name", { ascending: true });
  } else if (filters.sort === "date-desc") {
    query = query.order("start_date", { ascending: false, nullsFirst: false });
  } else if (filters.sort === "visitors") {
    query = query.order("estimated_visitors", {
      ascending: false,
      nullsFirst: false,
    });
  } else {
    query = query.order("sort_key" as never, { ascending: true });
  }

  query = query.range(offset, offset + pageSize - 1);

  const { data, count, error } = await query;
  if (error) throw error;

  const salons: SalonWithSectors[] = (data ?? []).map((salon) => {
    const sectors = (salon.salon_sectors as Array<{ sectors: SectorSummary }>)
      .map((ss) => ss.sectors)
      .filter(Boolean);
    const { salon_sectors: _, ...rest } = salon;
    return { ...rest, sectors } as SalonWithSectors;
  });

  return { salons, total: count ?? 0, page, pageSize };
}

export async function getSalonBySlug(slug: string) {
  const supabase = createStaticClient();

  // Select avec `*` : retourne toutes les colonnes y compris les colonnes
  // _en de la Phase 2 i18n (description_en, seo_title_en, seo_description_en).
  // On cast le résultat vers SalonRow (qui les déclare comme optionnelles)
  // pour conserver le typage fort sans dépendre des types Supabase générés.
  const { data, error } = await supabase
    .from("salons")
    .select(
      `${SALON_PUBLIC_COLUMNS}, venues(slug), salon_sectors(sector_id, sectors(id, slug, name)), salon_tags(id, label, category, color)`
    )
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  // 0 ligne = fiche absente (404). Une erreur Supabase remonte : en SSG, un
  // notFound() sur erreur transitoire figerait un 404 jusqu'au déploiement suivant.
  if (error) throw error;
  if (!data) return null;

  // Cast en unknown d'abord : les types Supabase générés ne connaissent pas
  // encore les colonnes _en (description_en, seo_title_en, seo_description_en)
  // ajoutées par la Phase 2 i18n. Elles arrivent dans le payload runtime via `*`
  // mais l'inférence TS Supabase les ignore. Le cast final vers SalonRow + extras
  // garantit la sécurité de type pour le reste du code.
  const raw = data as unknown as Record<string, unknown>;

  const sectors = (raw.salon_sectors as Array<{ sectors: SectorSummary }>)
    .map((ss) => ss.sectors)
    .filter(Boolean);

  const tags = (raw.salon_tags ?? []) as SalonTagRow[];

  // Slug de la fiche lieu liée (R32 : lieu cliquable). Null si le salon n'a
  // pas de venue_id rattaché à une fiche venue.
  const venueSlug =
    (raw.venues as { slug: string } | null)?.slug ?? null;

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { salon_sectors, salon_tags, venues, ...rest } = raw;

  return { ...rest, sectors, tags, venue_slug: venueSlug } as SalonWithSectors & {
    tags: SalonTagRow[];
    venue_slug: string | null;
  };
}

export async function getSectors() {
  const supabase = createStaticClient();

  // On sélectionne aussi les colonnes _en (Phase 2 i18n) pour que la liste
  // /secteurs puisse afficher le contenu localisé. Le picking FR/EN se fait
  // côté page selon la locale.
  const { data, error } = await supabase
    .from("sectors")
    .select("id, slug, name, description, name_en, description_en")
    .order("name");

  if (error) throw error;
  // Cast via unknown : les types Supabase générés ne connaissent pas encore
  // les colonnes _en (Phase 2 i18n). Elles existent au runtime.
  return (data ?? []) as unknown as SectorRow[];
}

export async function getCities() {
  const supabase = createStaticClient();

  const { data, error } = await supabase
    .from("salons")
    .select("city")
    .eq("status", "published")
    .not("city", "is", null)
    .order("city");

  if (error) throw error;

  // Deduplicate
  const cities = [...new Set((data ?? []).map((s) => s.city).filter(Boolean))];
  return cities as string[];
}

// Hash FNV-1a 32 bits : départage stable des salons similaires
function stableHash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Salons similaires : à venir d'abord, puis le plus de secteurs partagés, puis
 * même ville, et un départage stable propre à chaque fiche. Avant le
 * 2026-10-29, le tri par date seule envoyait les liens de toutes les fiches
 * d'un secteur vers les 3 mêmes salons (80 liens pour l'un, 0 pour 182 fiches).
 */
export async function getSimilarSalons(
  salonId: string,
  sectorIds: string[],
  limit = 4,
  city: string | null = null
) {
  if (sectorIds.length === 0) return [];

  const supabase = createStaticClient();

  // Trouver les salons qui partagent au moins un secteur
  const { data: salonSectors } = await supabase
    .from("salon_sectors")
    .select("salon_id")
    .in("sector_id", sectorIds)
    .neq("salon_id", salonId);

  const sharedCount = new Map<string, number>();
  for (const ss of salonSectors ?? []) {
    sharedCount.set(ss.salon_id, (sharedCount.get(ss.salon_id) ?? 0) + 1);
  }

  if (sharedCount.size === 0) return [];

  const { data, error } = await supabase
    .from("salons_ordered" as unknown as "salons")
    .select(SALON_LIST_SELECT)
    .eq("status", "published")
    .in("id", [...sharedCount.keys()]);

  if (error) throw error;

  const today = new Date().toISOString().slice(0, 10);
  // Dates inconnues : édition à venir non datée
  const isUpcoming = (s: { start_date: string | null; end_date: string | null }) =>
    (s.end_date ?? s.start_date ?? today) >= today;

  return (data ?? [])
    .map((salon) => {
      const sectors = (salon.salon_sectors as Array<{ sectors: SectorSummary }>)
        .map((ss) => ss.sectors)
        .filter(Boolean);
      const { salon_sectors: _, ...rest } = salon;
      return { ...rest, sectors } as SalonWithSectors;
    })
    .map((s) => ({
      s,
      key: [
        isUpcoming(s) ? 0 : 1,
        -(sharedCount.get(s.id) ?? 0),
        city && s.city === city ? 0 : 1,
        stableHash(`${salonId}:${s.id}`),
      ],
    }))
    .sort((a, b) => {
      for (let i = 0; i < a.key.length; i++) {
        if (a.key[i] !== b.key[i]) return a.key[i] - b.key[i];
      }
      return 0;
    })
    .slice(0, limit)
    .map(({ s }) => s);
}

// Utilise le client statique (pas de cookies) pour generateStaticParams
export async function getAllSalonSlugs() {
  const supabase = createStaticClient();

  const { data, error } = await supabase
    .from("salons")
    .select("slug")
    .eq("status", "published");

  if (error) throw error;
  return (data ?? []).map((s) => s.slug);
}

// ============================================================
// Organisateurs (R32 : pages /organisateurs/[slug])
// ============================================================

/**
 * Slugs distincts d'organisateurs (dérivés de organizer_name via slugify).
 * Pour generateStaticParams → client statique (pas de cookies).
 */
export async function getAllOrganizerSlugs(): Promise<string[]> {
  const supabase = createStaticClient();
  const { data } = await supabase
    .from("salons")
    .select("organizer_name")
    .eq("status", "published")
    .not("organizer_name", "is", null);

  const slugs = new Set<string>();
  for (const row of data ?? []) {
    const name = (row as { organizer_name: string | null }).organizer_name;
    if (!name) continue;
    const slug = slugifyCity(name);
    if (slug) slugs.add(slug);
  }
  return [...slugs];
}

/**
 * Salons d'un organisateur (match sur slugify(organizer_name)).
 * Retourne le nom d'organisateur affichable + la liste des salons.
 * Null si aucun salon ne correspond au slug.
 */
/**
 * Autres salons publiés d'un même organisateur (formulaire de revendication :
 * un organisateur peut revendiquer plusieurs fiches en une demande).
 */
export async function getOtherSalonsOfOrganizer(organizerName: string, excludeSlug: string) {
  const supabase = createStaticClient();
  const { data, error } = await supabase
    .from("salons")
    .select("slug, name, edition_year")
    .eq("status", "published")
    .eq("organizer_name", organizerName)
    .neq("slug", excludeSlug)
    .order("name")
    .limit(50);
  if (error) throw error;
  return (data ?? []).map((s) => ({ slug: s.slug, name: s.name, editionYear: s.edition_year }));
}

export async function getSalonsByOrganizer(slug: string) {
  const supabase = createStaticClient();
  const { data, error } = await supabase
    .from("salons")
    .select("id, organizer_name")
    .eq("status", "published")
    .not("organizer_name", "is", null);
  if (error) throw error;

  const matching = (data ?? []).filter(
    (s) => slugifyCity((s as { organizer_name: string }).organizer_name) === slug
  );
  if (matching.length === 0) return null;

  const organizerName = (matching[0] as { organizer_name: string }).organizer_name;
  const ids = matching.map((s) => (s as { id: string }).id);
  const result = await getSalonsById(ids, { pageSize: 100 });
  return { organizerName, ...result };
}

// ============================================================
// Prestataires
// ============================================================

export type ProviderRow = {
  id: string;
  slug: string;
  company_name: string;
  category: string;
  description: string | null;
  // Phase 2 i18n : description traduite (nulle par défaut, remplie hors bande).
  description_en?: string | null;
  city: string | null;
  website_url: string | null;
  phone: string | null;
  email: string | null;
  logo_url: string | null;
  is_verified: boolean;
  subscription_tier: string;
  avg_rating: number;
  review_count: number;
  // Données éditoriales vérifiées (pipeline writer / reviewers, migration 20260921100000)
  postal_code?: string | null;
  department?: string | null;
  specialties?: string[];
  founded_year?: number | null;
  zone_intervention?: string | null;
  memberships?: string[];
  seo_indexable?: boolean;
  // Migration 20261113000000 : meta description dédiée et versions EN des spécialités / zone
  seo_description?: string | null;
  seo_description_en?: string | null;
  specialties_en?: string[];
  zone_intervention_en?: string | null;
};

export const PROVIDER_CATEGORY_LABELS: Record<string, string> = {
  standiste: "Standiste",
  traiteur: "Traiteur",
  av_technique: "Audiovisuel",
  photographe: "Photographe",
  transport: "Transport",
  hebergement: "Hébergement",
  location_mobilier: "Location de mobilier",
  autre: "Autre",
};

export type ProviderFilters = {
  category?: string;
  // Ancien filtre par ville exacte : plus proposé dans l'UI, conservé pour les anciens liens ?city=
  city?: string;
  // Proximité : tous les départements de la région de la zone (cf. src/lib/geo-fr.ts)
  departments?: string[];
};

export async function getProviders(filters: ProviderFilters = {}) {
  const supabase = createStaticClient();
  let query = supabase
    .from("providers")
    .select("*")
    .order("subscription_tier", { ascending: false })
    .order("is_verified", { ascending: false })
    .order("company_name");
  if (filters.category) query = query.eq("category", filters.category as never);
  if (filters.city) query = query.eq("city", filters.city);
  if (filters.departments) query = query.in("department", filters.departments);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as ProviderRow[];
}

export async function getProviderBySlug(slug: string) {
  const supabase = createStaticClient();
  const { data, error } = await supabase
    .from("providers")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return data as ProviderRow;
}

/**
 * Décision Nicolas 2026-09-21 : on ne rattache plus les prestataires aux salons, le drawer montre
 * tout le monde avec un filtre de proximité (getProviderDrawerData). Cette requête et
 * getSalonsByProvider ne sont plus appelées : elles restent pour le futur is_featured payant.
 */
export async function getProvidersBySalon(salonId: string) {
  const supabase = createStaticClient();
  const { data, error } = await supabase
    .from("salon_providers")
    .select("is_featured, providers(*)")
    .eq("salon_id", salonId)
    .order("is_featured", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((sp) => ({
    ...(sp.providers as unknown as ProviderRow),
    is_featured: sp.is_featured,
  }));
}

/** Salons publiés auxquels un prestataire est rattaché (maillage fiche prestataire vers fiches salon). */
export async function getSalonsByProvider(providerId: string) {
  const supabase = createStaticClient();
  const { data, error } = await supabase
    .from("salon_providers")
    .select("salons(slug, name, status)")
    .eq("provider_id", providerId);
  if (error) throw error;
  return (data ?? [])
    .map((sp) => sp.salons as unknown as { slug: string; name: string; status: string } | null)
    .filter((s): s is { slug: string; name: string; status: string } => s !== null && s.status === "published")
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
}

export async function getAllProviderSlugs() {
  const supabase = createStaticClient();
  const { data, error } = await supabase.from("providers").select("slug");
  if (error) throw error;
  return (data ?? []).map((p) => p.slug);
}

/** Départements qui comptent au moins un prestataire (régions proposées dans le filtre de zone). */
export async function getProviderDepartments() {
  const supabase = createStaticClient();
  const { data, error } = await supabase
    .from("providers")
    .select("department")
    .not("department", "is", null);
  if (error) throw error;
  return [...new Set((data ?? []).map((p) => p.department))] as string[];
}

export type DrawerProvider = Pick<
  ProviderRow,
  "id" | "slug" | "company_name" | "category" | "city" | "is_verified" | "subscription_tier"
> & { department: string | null };

/**
 * Données du drawer « Organiser mon stand » : tous les prestataires (version allégée) et le code
 * postal du lieu du salon, qui sert de préfiltre de proximité hors standistes. Pas de code postal
 * pour un salon étranger ou un lieu non renseigné : le drawer n'applique alors aucun préfiltre.
 */
export async function getProviderDrawerData(salonId: string) {
  const supabase = createStaticClient();
  const [providersRes, salonRes] = await Promise.all([
    supabase
      .from("providers")
      .select("id, slug, company_name, category, city, department, is_verified, subscription_tier"),
    supabase.from("salons").select("country, venues(postal_code)").eq("id", salonId).maybeSingle(),
  ]);
  if (providersRes.error) throw providersRes.error;
  const salon = salonRes.data as { country: string | null; venues: { postal_code: string | null } | null } | null;
  return {
    providers: (providersRes.data ?? []) as DrawerProvider[],
    venuePostalCode: salon?.country === "FR" ? salon.venues?.postal_code ?? null : null,
  };
}

// Tous les slugs de secteurs (pour generateStaticParams)
export async function getAllSectorSlugs() {
  const supabase = createStaticClient();

  const { data, error } = await supabase
    .from("sectors")
    .select("slug");

  if (error) throw error;
  return (data ?? []).map((s) => s.slug);
}

// Recuperer un secteur par slug
export async function getSectorBySlug(slug: string) {
  const supabase = createStaticClient();

  // Les colonnes _en (Phase 2 i18n) ne sont pas encore dans les types Supabase
  // générés : on utilise select("*") et on cast en SectorRow qui les déclare
  // comme optionnelles.
  const { data, error } = await supabase
    .from("sectors")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return data as unknown as SectorRow;
}

// Salons filtres par ville
export async function getSalonsByCity(city: string) {
  const supabase = createStaticClient();

  const { data, error } = await supabase
    .from("salons_ordered" as unknown as "salons")
    .select(SALON_LIST_SELECT)
    .eq("status", "published")
    .eq("city", city)
    .order("sort_key" as never, { ascending: true });

  if (error) throw error;

  return (data ?? []).map((salon) => {
    const sectors = (salon.salon_sectors as Array<{ sectors: SectorSummary }>)
      .map((ss) => ss.sectors)
      .filter(Boolean);
    const { salon_sectors: _, ...rest } = salon;
    return { ...rest, sectors } as SalonWithSectors;
  });
}

// Villes uniques avec leur nombre de salons publiés, triées par volume
// décroissant. Sert au maillage interne (bloc "autres villes") et au seuil
// d'indexabilité des pages ville.
export async function getCityCounts() {
  const supabase = createStaticClient();

  const { data, error } = await supabase
    .from("salons")
    .select("city")
    .eq("status", "published")
    .not("city", "is", null);

  if (error) throw error;

  const counts = new Map<string, number>();
  for (const row of data ?? []) {
    const city = row.city as string;
    counts.set(city, (counts.get(city) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city));
}

// Toutes les villes uniques avec leurs slugs (pour generateStaticParams)
export async function getAllCitySlugs() {
  const supabase = createStaticClient();

  const { data, error } = await supabase
    .from("salons")
    .select("city")
    .eq("status", "published")
    .not("city", "is", null);

  if (error) throw error;

  const cities = [...new Set((data ?? []).map((s) => s.city).filter(Boolean))];
  return cities as string[];
}

// ============================================================
// Venues (lieux d'exposition)
// ============================================================

export type VenueGalleryItem = {
  url: string;
  caption?: string;
};

export type VenueRow = {
  id: string;
  slug: string;
  name: string;
  city: string;
  address: string | null;
  postal_code: string | null;
  country: string;
  lat: number | null;
  lng: number | null;
  total_surface_sqm: number | null;
  website_url: string | null;
  description: string | null;
  photo_url: string | null;
  google_maps_url: string | null;
  // V6 — fiches lieux enrichies
  editorial_mdx?: string | null;
  editorial_updated_at?: string | null;
  halls_count?: number | null;
  gallery?: VenueGalleryItem[];
  created_at: string;
  // Phase 2 i18n : colonnes _en (fallback sur FR si null)
  description_en?: string | null;
  editorial_mdx_en?: string | null;
  seo_title_en?: string | null;
  seo_description_en?: string | null;
};

export async function getVenues() {
  const supabase = createStaticClient();

  const { data, error } = await supabase
    .from("venues")
    .select("*")
    .order("name");

  if (error) throw error;
  return (data ?? []) as VenueRow[];
}

// Lieux d'exposition d'une ville (maillage interne page ville → fiches lieu)
export async function getVenuesByCity(city: string) {
  const supabase = createStaticClient();

  const { data, error } = await supabase
    .from("venues")
    .select("id, slug, name, total_surface_sqm")
    .eq("city", city)
    .order("name");

  if (error) throw error;
  return (data ?? []) as Pick<
    VenueRow,
    "id" | "slug" | "name" | "total_surface_sqm"
  >[];
}

export async function getVenueBySlug(slug: string) {
  const supabase = createStaticClient();

  const { data, error } = await supabase
    .from("venues")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return data as VenueRow;
}

export async function getSalonsByVenue(venueId: string) {
  const supabase = createStaticClient();

  const { data, error } = await supabase
    .from("salons_ordered" as unknown as "salons")
    .select(SALON_LIST_SELECT)
    .eq("status", "published")
    .eq("venue_id", venueId)
    .order("sort_key" as never, { ascending: true });

  if (error) throw error;

  return (data ?? []).map((salon) => {
    const sectors = (salon.salon_sectors as Array<{ sectors: SectorSummary }>)
      .map((ss) => ss.sectors)
      .filter(Boolean);
    const { salon_sectors: _, ...rest } = salon;
    return { ...rest, sectors } as SalonWithSectors;
  });
}

export async function getAllVenueSlugs() {
  const supabase = createStaticClient();

  const { data, error } = await supabase
    .from("venues")
    .select("slug");

  if (error) throw error;
  return (data ?? []).map((v) => v.slug);
}

// ============================================================
// Reviews (avis)
// ============================================================

export type ReviewRow = {
  id: string;
  target_type: "salon" | "provider";
  target_id: string;
  user_id: string | null;
  rating: number;
  title: string | null;
  body: string | null;
  role: string | null;
  is_verified: boolean;
  created_at: string;
};

export async function getReviewsByTarget(
  targetType: "salon" | "provider",
  targetId: string
) {
  const supabase = createStaticClient();

  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .eq("target_type", targetType)
    .eq("target_id", targetId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as ReviewRow[];
}

export async function getAverageRating(
  targetType: "salon" | "provider",
  targetId: string
): Promise<{ average: number; count: number }> {
  const supabase = createStaticClient();

  const { data, error } = await supabase
    .from("reviews")
    .select("rating")
    .eq("target_type", targetType)
    .eq("target_id", targetId);

  if (error) throw error;

  const reviews = data ?? [];
  if (reviews.length === 0) return { average: 0, count: 0 };

  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  return { average: sum / reviews.length, count: reviews.length };
}
