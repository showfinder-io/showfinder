// Collecte d'adresses e-mail : fetch des pages officielles et extraction déterministe.
// Usage : node scripts/diag-collecte-emails-fetch.mts <entites.json> <candidats.json> [capture-navigateur.json]
// Aucun LLM ici : fetch HTML brut, décodage Cloudflare / mailto / [at], regex, filtres fixes.
import { readFileSync, writeFileSync } from "node:fs";

type Entity = {
  type: "provider" | "organizer";
  slug?: string;
  name: string;
  sites?: string[];
  salons?: { slug: string; name: string; site: string }[];
};

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
const LINK_RE =
  /contact|nous-contacter|contactez|mentions|legal|l%C3%A9gal|impressum|exposer|exposant|exhibit|devenir|qui-sommes|about|a-propos|organisateur|organiser/i;
const MAX_PAGES_PER_SITE = 10;
const MAX_ORGANIZER_DOMAINS = 2;
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
// Préfixes exclus par le cadre RGPD du plan (§3)
const EXCLUDED_PREFIX =
  /^(dpo|privacy|rgpd|gdpr|donnees|données|data|careers|career|jobs|recrutement|recruitment|rh|hr|noreply|no-reply|webmaster|abuse|postmaster|unsubscribe|desabonnement)\b/i;
const FREE_MAIL = /^(gmail|yahoo|hotmail|outlook|orange|free|wanadoo|laposte|sfr|icloud|live)\./;
const ASSET_TLD =/\.(png|jpe?g|gif|svg|webp|css|js)$/i;

const today = new Date().toISOString().slice(0, 10);

function host(u: string): string | null {
  try {
    return new URL(u).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}
// Domaine enregistrable approximatif (deux derniers labels, trois pour co.uk etc.)
function regDomain(h: string): string {
  const parts = h.split(".");
  const two = parts.slice(-2).join(".");
  return /^(co|com|org|gouv)\.[a-z]{2}$/.test(two) ? parts.slice(-3).join(".") : two;
}

function decodeCf(hex: string): string {
  const key = parseInt(hex.slice(0, 2), 16);
  let out = "";
  for (let i = 2; i < hex.length; i += 2) out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key);
  return out;
}

function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#64;|&commat;/g, "@")
    .replace(/\s+/g, " ");
}

async function get(url: string): Promise<{ status: number; finalUrl: string; html: string } | { error: string }> {
  try {
    const r = await fetch(url, {
      headers: { "User-Agent": UA, "Accept-Language": "fr-FR,fr;q=0.9" },
      redirect: "follow",
      signal: AbortSignal.timeout(20000),
    });
    const ct = r.headers.get("content-type") ?? "";
    if (!ct.includes("html")) return { status: r.status, finalUrl: r.url, html: "" };
    return { status: r.status, finalUrl: r.url, html: await r.text() };
  } catch (e) {
    return { error: String((e as Error).message ?? e) };
  }
}

type Candidate = {
  email: string;
  url: string;
  context: string;
  via: "mailto" | "texte" | "cloudflare";
  domain_match: boolean;
  excluded_prefix: boolean;
};

function extract(html: string, url: string, siteReg: string): Candidate[] {
  const found = new Map<string, Candidate>();
  // Cloudflare : remplace les blocs protégés par l'adresse en clair
  let h = html.replace(/data-cfemail="([0-9a-f]+)"[^>]*>[^<]*</gi, (_m, hex) => `>${decodeCf(hex)}<`);
  h = h.replace(/\/cdn-cgi\/l\/email-protection#([0-9a-f]+)/gi, (_m, hex) => `mailto:${decodeCf(hex)}`);
  const text = htmlToText(h).replace(/\s*[\[(]\s*(at|arobase)\s*[\])]\s*/gi, "@").replace(/\s*[\[(]\s*(dot|point)\s*[\])]\s*/gi, ".");
  const add = (raw: string, via: Candidate["via"]) => {
    const email = decodeURIComponent(raw).trim().replace(/^mailto:/i, "").split("?")[0].toLowerCase().replace(/\.$/, "");
    if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email) || ASSET_TLD.test(email)) return;
    if (found.has(email)) return;
    const i = text.toLowerCase().indexOf(email);
    let context: string;
    if (i >= 0) context = text.slice(Math.max(0, i - 220), i + email.length + 120).trim();
    else {
      // Adresse seulement dans un lien mailto : texte du HTML autour du lien
      const j = h.toLowerCase().indexOf(`mailto:${email}`);
      // Texte avant le lien (220 caractères) et après (120), centré sur l'adresse
      const before = j >= 0 ? htmlToText(h.slice(Math.max(0, j - 3000), j)).trim().slice(-220) : "";
      const after = j >= 0 ? htmlToText(h.slice(j, j + 1500).replace(/^mailto:[^"'>\s]+/i, "")).trim().slice(0, 120) : "";
      context = before || after ? `${before} [lien mailto : ${email}] ${after}`.trim() : "[lien mailto, sans texte autour]";
    }
    const dom = email.split("@")[1];
    found.set(email, {
      email,
      url,
      context,
      via,
      domain_match: regDomain(dom) === siteReg,
      excluded_prefix: EXCLUDED_PREFIX.test(email.split("@")[0]),
    });
  };
  for (const m of h.matchAll(/mailto:([^"'?>\s]+)/gi)) add(m[1], "mailto");
  for (const m of text.matchAll(EMAIL_RE)) add(m[0], "texte");
  for (const m of html.matchAll(/data-cfemail="([0-9a-f]+)"/gi)) add(decodeCf(m[1]), "cloudflare");
  return [...found.values()];
}

async function crawlSite(start: string) {
  const log: { url: string; status: number | string }[] = [];
  const home = await get(start);
  if ("error" in home) return { site: start, log: [{ url: start, status: home.error }], candidates: [] as Candidate[] };
  log.push({ url: home.finalUrl, status: home.status });
  const siteHost = host(home.finalUrl) ?? host(start)!;
  const siteReg = regDomain(siteHost);
  const candidates: Candidate[] = extract(home.html, home.finalUrl, siteReg);
  const links = new Set<string>();
  for (const m of home.html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const label = htmlToText(m[2]);
    let abs: string;
    try {
      abs = new URL(m[1], home.finalUrl).toString();
    } catch {
      continue;
    }
    const hh = host(abs);
    if (!hh || regDomain(hh) !== siteReg || !/^https?:/.test(abs)) continue;
    if (LINK_RE.test(abs) || LINK_RE.test(label)) links.add(abs.split("#")[0]);
  }
  // Contact et mentions légales d'abord, puis pages exposants, puis le reste
  const rank = (u: string) =>
    /contact|contactez/i.test(u) ? 0 : /mentions|legal|l%C3%A9gal|impressum|cgu/i.test(u) ? 1 : /expos|exhibit/i.test(u) ? 2 : 3;
  const ordered = [...links].sort((a, b) => rank(a) - rank(b));
  for (const u of ordered.slice(0, MAX_PAGES_PER_SITE)) {
    const r = await get(u);
    if ("error" in r) {
      log.push({ url: u, status: r.error });
      continue;
    }
    log.push({ url: r.finalUrl, status: r.status });
    if (r.status >= 400) continue;
    for (const c of extract(r.html, r.finalUrl, siteReg)) if (!candidates.some((x) => x.email === c.email)) candidates.push(c);
  }
  return { site: home.finalUrl, siteReg, log, candidates };
}

const [inPath, outPath, capturePath] = process.argv.slice(2);
// Adresses déjà relevées au navigateur : servent seulement à repérer le domaine de l'organisateur
const captured: { entite: string; email: string }[] = capturePath ? JSON.parse(readFileSync(capturePath, "utf8")) : [];
const entities: Entity[] = JSON.parse(readFileSync(inPath, "utf8"));
const CONCURRENCY = Number(process.env.CONCURRENCY ?? 6);
const out: unknown[] = new Array(entities.length);
let next = 0;
async function processEntity(e: Entity) {
  const starts = e.type === "provider" ? e.sites! : [...new Set(e.salons!.map((s) => s.site))].slice(0, 3);
  const sites = [];
  for (const s of starts) sites.push(await crawlSite(s));
  if (e.type === "organizer") {
    // Site propre de l'organisateur : domaines des adresses relevées sur les sites des salons
    // (hors domaines des salons et messageries grand public), les plus fréquents d'abord.
    const salonRegs = new Set(sites.map((s) => s.siteReg).filter(Boolean));
    const counts = new Map<string, number>();
    const seenEmails = [
      ...sites.flatMap((s) => s.candidates.map((c) => c.email)),
      ...captured.filter((c) => c.entite === (e.slug ?? e.name)).map((c) => c.email),
    ];
    for (const email of seenEmails) {
      const d = regDomain(email.split("@")[1]);
      if (salonRegs.has(d) || FREE_MAIL.test(d)) continue;
      counts.set(d, (counts.get(d) ?? 0) + 1);
    }
    const extra = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, MAX_ORGANIZER_DOMAINS).map(([d]) => d);
    for (const d of extra) {
      const r = await crawlSite(`https://www.${d}/`);
      const site = r.candidates.length || r.log.some((l) => l.status === 200) ? r : await crawlSite(`https://${d}/`);
      sites.push({ ...site, origin: "organizer_domain" });
    }
  }
  return { ...e, collected_at: today, sites };
}
async function worker() {
  while (next < entities.length) {
    const i = next++;
    const e = entities[i];
    const r = (await processEntity(e)) as { sites: { candidates: unknown[] }[] };
    out[i] = r;
    const n = r.sites.reduce((a, s) => a + s.candidates.length, 0);
    console.log(`${i + 1}/${entities.length}\t${e.type}\t${e.slug ?? e.name}\t${n} adresse(s)`);
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
writeFileSync(outPath, JSON.stringify(out, null, 1));
