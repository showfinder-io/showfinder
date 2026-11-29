/* eslint-disable @typescript-eslint/no-explicit-any -- JSON intermédiaire de la chaîne (jugements, retenues), relu sans schéma TS ; les champs utilisés sont contrôlés en code et les lignes insérées passent les garde-fous de contact-emails-apply.mts */
// Collecte d'adresses e-mail : jugement des candidats par Claude (remplace Jev, décision Julien 2026-11-29).
// Usage : ANTHROPIC_API_KEY=... node scripts/diag-collecte-emails-judge.mts <candidats-fusion.json> <jugements.json>
// Sans crédits API : JUDGE_EXPORT=<fichier.jsonl> écrit les demandes de jugement (une par ligne) pour des
// sous-agents qui appliquent la même consigne (SYSTEM) et le même schéma ; JUDGE_ANSWERS=<fichier.jsonl>
// relit leurs réponses ({"key", "answer"}) et applique la même décision en code.
// Le modèle ne fait que juger des adresses relevées sur les pages : il ne peut rien proposer d'autre
// (le schéma n'accepte que des identifiants de candidats). La décision finale reste en code.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const KEY = process.env.ANTHROPIC_API_KEY;
const EXPORT = process.env.JUDGE_EXPORT;
const ANSWERS = process.env.JUDGE_ANSWERS;
if (!KEY && !EXPORT && !ANSWERS) throw new Error("ANTHROPIC_API_KEY manquante");
const exported: { key: string; payload: unknown }[] = [];
const answers = new Map<string, any>(
  ANSWERS ? readFileSync(ANSWERS, "utf8").split("\n").filter(Boolean).map((l) => { const o = JSON.parse(l); return [o.key, o.answer]; }) : [],
);
class Exported extends Error {}
const MODEL = "claude-opus-5-5";
const CONCURRENCY = Number(process.env.CONCURRENCY ?? 4);
const PLACEHOLDER = /@(xyz|example|exemple|domain|domaine|email|votre-?domaine|test)\.(com|fr|org)$/;

type Cand = { email: string; url: string; context: string; via: string; excluded_prefix: boolean; origin?: string };
type Ent = {
  type: "provider" | "organizer";
  id?: string;
  key?: string;
  slug?: string;
  name: string;
  category?: string;
  salons?: { id?: string; slug: string; name: string; site: string }[];
  sites: { site: string; origin?: string; candidates: Cand[] }[];
};

const SYSTEM = `Tu aides Agoris, un annuaire de salons professionnels, à relever des adresses e-mail professionnelles GÉNÉRIQUES que les entreprises publient elles-mêmes, pour leur transmettre des demandes de visiteurs (devis pour un prestataire, demande d'exposant pour un organisateur).
Tu juges uniquement les adresses candidates fournies, à partir du texte relevé autour de chacune sur la page indiquée. Tu n'inventes et ne complètes aucune adresse.
Pour chaque candidat :
- generic : boîte d'organisation (contact, info, accueil, commercial, exposants, service, ou nommée d'après un salon), et non la boîte personnelle d'un individu (prénom, nom, initiales).
- named_person : le texte présente l'adresse comme celle d'une personne nommée (nom ou fonction placés directement avec elle), même si l'adresse ressemble à une boîte de service.
- excluded_purpose : l'adresse sert à un usage exclu (délégué à la protection des données, données personnelles, recrutement, presse, désinscription, webmaster, support d'un autre produit sans lien).
- attached : le texte publie l'adresse comme contact de l'entité elle-même (ou, pour un organisateur, de l'un de ses salons listés), et non d'un tiers (agence de réservation d'hôtel, agence de presse, partenaire, lieu d'accueil, autre filiale ou bureau étranger d'un groupe, autre événement d'une autre société, exemple de formulaire).
- salon_slug : si l'adresse est dédiée à un salon précis de la liste (boîte au nom du salon, ou contact exposants publié sur le site de ce seul salon par un organisateur qui a plusieurs salons), donne son slug ; sinon null.
Puis choisis organizer_best : la meilleure adresse générale de l'entité pour transmettre une demande commerciale, ou "none" si aucune ne convient. Indique confidence (high, medium, low) sur ce choix.
Sois strict : en cas de doute sur le rattachement à l'entité, attached = false.`;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["candidates", "organizer_best", "confidence", "note"],
  properties: {
    candidates: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "generic", "named_person", "excluded_purpose", "attached", "salon_slug"],
        properties: {
          id: { type: "string" },
          generic: { type: "boolean" },
          named_person: { type: "boolean" },
          excluded_purpose: { type: "boolean" },
          attached: { type: "boolean" },
          salon_slug: { type: ["string", "null"] },
        },
      },
    },
    organizer_best: { type: "string" },
    confidence: { type: "string", enum: ["high", "medium", "low"] },
    note: { type: "string" },
  },
};

const usage = { input: 0, output: 0 };

async function callClaude(userContent: string, attempt = 0): Promise<any> {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": KEY!,
      "anthropic-version": "2023-06-01",
      "anthropic-beta": "server-side-fallback-2026-07-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 16000,
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      system: SYSTEM,
      messages: [{ role: "user", content: userContent }],
    }),
  });
  if ((r.status === 429 || r.status >= 500) && attempt < 5) {
    await new Promise((res) => setTimeout(res, 2000 * 2 ** attempt));
    return callClaude(userContent, attempt + 1);
  }
  if (!r.ok) throw new Error(`Claude ${r.status} ${await r.text()}`);
  const msg = await r.json();
  usage.input += msg.usage?.input_tokens ?? 0;
  usage.output += msg.usage?.output_tokens ?? 0;
  if (msg.stop_reason === "refusal") throw new Error(`refus : ${JSON.stringify(msg.stop_details)}`);
  const text = msg.content.find((b: { type: string }) => b.type === "text")?.text;
  return JSON.parse(text);
}

async function judge(e: Ent, kept: Cand[], tierKey: "primary" | "all") {
  const entity =
    e.type === "provider"
      ? { type: "prestataire de services pour salons", name: e.name, category: e.category, official_site: e.sites[0]?.site }
      : { type: "organisateur de salons", name: e.name, salons: e.salons!.map((s) => ({ slug: s.slug, name: s.name, official_site: s.site })) };
  const payload = {
    entity,
    candidates: kept.map((c, i) => ({ id: `c${i}`, email: c.email, page_url: c.url, text_around_address: c.context.slice(0, 700) })),
  };
  const key = `${e.slug ?? e.name}|${tierKey}`;
  let ans: any;
  if (EXPORT) {
    exported.push({ key, payload });
    throw new Exported(key);
  } else if (ANSWERS) {
    ans = answers.get(key);
    if (!ans) throw new Error(`réponse manquante pour ${key}`);
  } else ans = await callClaude(JSON.stringify(payload, null, 1));
  const byId = new Map<string, any>(ans.candidates.map((c: any) => [c.id, c]));
  const judged = kept.map((c, i) => {
    const a = byId.get(`c${i}`) ?? {};
    const valid = a.generic === true && a.named_person === false && a.excluded_purpose === false && a.attached === true;
    // Un salon_slug n'est accepté que s'il désigne un salon de l'entité
    const salonSlug = e.salons?.some((s) => s.slug === a.salon_slug) ? a.salon_slug : null;
    return { email: c.email, url: c.url, context: c.context, origin: c.origin, ...a, salon_slug: salonSlug, valid };
  });
  const best = ans.organizer_best === "none" ? null : judged[Number(String(ans.organizer_best).slice(1))] ?? null;
  let decision: { email: string; source_url: string; source_excerpt: string } | null = null;
  let reason: string;
  if (!best) reason = judged.some((j) => j.valid) ? "arbitrage humain : « aucune » choisie, mais une adresse passe les contrôles" : "aucune adresse générique de l'entité";
  else if (!best.valid) reason = `arbitrage humain : choix ${best.email} qui ne passe pas les contrôles`;
  else if (ans.confidence === "low") reason = `arbitrage humain : ${best.email}, confiance basse (${ans.note})`;
  else {
    decision = { email: best.email, source_url: best.url, source_excerpt: best.context };
    reason = "retenue";
  }
  // Adresses dédiées à un salon (décision 3) : valides, rattachées à un salon précis, autres que la générale
  const salonSpecific = judged
    .filter((j) => j.valid && j.salon_slug && j.email !== decision?.email)
    .filter((j, i, arr) => arr.findIndex((x) => x.salon_slug === j.salon_slug) === i)
    .map((j) => ({ salon_slug: j.salon_slug, email: j.email, source_url: j.url, source_excerpt: j.context }));
  return { judged, model_answer: { organizer_best: ans.organizer_best, confidence: ans.confidence, note: ans.note }, decision, salonSpecific, reason };
}

const [inPath, outPath] = process.argv.slice(2);
const ents: Ent[] = JSON.parse(readFileSync(inPath, "utf8"));
// Reprise : les entités déjà jugées dans le fichier de sortie ne sont pas rejouées
const previous = existsSync(outPath) ? JSON.parse(readFileSync(outPath, "utf8")).results : [];
const doneKeys = new Set(previous.filter((r: any) => !r.error).map((r: any) => r.entity));
const results: any[] = previous.filter((r: any) => !r.error);
let next = 0;

async function processEntity(e: Ent) {
  const ent = e.slug ?? e.name;
  const all = e.sites.flatMap((s) => s.candidates.map((c) => ({ ...c, origin: s.origin ?? "site_officiel" })));
  const seen = new Set<string>();
  const kept: Cand[] = [];
  const dropped: { email: string; reason: string }[] = [];
  for (const c of all) {
    if (seen.has(c.email)) continue;
    seen.add(c.email);
    if (c.excluded_prefix) dropped.push({ email: c.email, reason: "préfixe exclu (DPO, RH, données…)" });
    else if (PLACEHOLDER.test(c.email)) dropped.push({ email: c.email, reason: "adresse d'exemple d'un formulaire" });
    else kept.push(c);
  }
  const base = { entity: ent, type: e.type, id: e.id, key: e.key, dropped, sites_lus: e.sites.map((s) => s.site) };
  if (!kept.length) return { ...base, tier: null, decision: null, salonSpecific: [], reason: "aucune adresse candidate" };
  // Preuve la plus proche d'abord ; le site propre de l'organisateur n'est jugé qu'en second recours
  const primary = kept.filter((c) => c.origin !== "organizer_domain");
  if (EXPORT) {
    // Les deux niveaux sont exportés d'avance : le second ne servira que si le premier ne retient rien
    if (primary.length) await judge(e, primary, "primary").catch((x) => { if (!(x instanceof Exported)) throw x; });
    if (primary.length < kept.length) await judge(e, kept, "all").catch((x) => { if (!(x instanceof Exported)) throw x; });
    return { ...base, exported: true, reason: "exporté" } as any;
  }
  let r = primary.length ? await judge(e, primary, "primary") : null;
  let tier = "site officiel";
  if ((!r || !r.decision) && primary.length < kept.length) {
    r = await judge(e, kept, "all");
    tier = "repli : site de l'organisateur";
  }
  return { ...base, tier, ...r! };
}

async function worker() {
  while (next < ents.length) {
    const e = ents[next++];
    const ent = e.slug ?? e.name;
    if (doneKeys.has(ent)) continue;
    try {
      const r = await processEntity(e);
      results.push(r);
      console.log(`${results.length}/${ents.length}\t${ent}\t${r.reason}${r.decision ? " : " + r.decision.email : ""}${r.salonSpecific?.length ? ` (+${r.salonSpecific.length} par salon)` : ""}`);
    } catch (err) {
      results.push({ entity: ent, type: e.type, error: String(err) });
      console.log(`ERREUR\t${ent}\t${err}`);
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
if (EXPORT) {
  writeFileSync(EXPORT, exported.map((x) => JSON.stringify(x)).join("\n") + "\n");
  writeFileSync(EXPORT.replace(/\.jsonl$/, "") + ".system.txt", SYSTEM);
  writeFileSync(EXPORT.replace(/\.jsonl$/, "") + ".schema.json", JSON.stringify(SCHEMA, null, 1));
  console.log("exportés", exported.length);
  process.exit(0);
}
writeFileSync(outPath, JSON.stringify({ judged_at: new Date().toISOString(), model: MODEL, usage, results }, null, 1));
console.log("usage", usage);
