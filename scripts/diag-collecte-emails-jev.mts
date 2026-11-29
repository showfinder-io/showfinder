// Collecte d'adresses e-mail : jugements Jev sur les candidats extraits.
// Usage : TYPESAFE_API_KEY=... node scripts/diag-collecte-emails-jev.mts <candidats.json> <jugements.json>
// Code = filtres fixes et décision finale ; Jev = trois jugements typés par adresse + un choix par entité.
import { readFileSync, writeFileSync } from "node:fs";

const KEY = process.env.TYPESAFE_API_KEY;
if (!KEY) throw new Error("TYPESAFE_API_KEY manquante");

// Domaines d'exemple (placeholders de formulaire), jamais des adresses réelles
const PLACEHOLDER = /@(xyz|example|exemple|domain|domaine|email|votre-?domaine|test)\.(com|fr|org)$/;
const THRESHOLD = 0.8;

type Cand = { email: string; url: string; context: string; via: string; domain_match: boolean; excluded_prefix: boolean; origin?: string };
type Ent = { type: "provider" | "organizer"; slug?: string; name: string; category?: string; salons?: { name: string; site: string }[]; sites: { site: string; origin?: string; candidates: Cand[] }[] };

async function jev(state: unknown, questions: Record<string, unknown>) {
  const r = await fetch("https://api.typesafe.ai/v1/systemone", {
    method: "POST",
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "jev-latest", state, questions }),
  });
  if (!r.ok) throw new Error(`Jev ${r.status} ${await r.text()}`);
  return r.json();
}

const [inPath, outPath] = process.argv.slice(2);
const ents: Ent[] = JSON.parse(readFileSync(inPath, "utf8"));
const out = [];
let tokens = 0;

for (const e of ents) {
  // Les adresses du site propre de l'organisateur ne sont qu'un repli (voir plus bas)
  const all = e.sites.flatMap((s) => s.candidates.map((c) => ({ ...c, origin: s.origin ?? "salon_or_provider_site" })));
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
  if (kept.length === 0) {
    out.push({ entity: e.slug ?? e.name, type: e.type, kept: [], dropped, decision: null, reason: "aucune adresse candidate" });
    continue;
  }

  async function judge(kept: Cand[]) {
    const entity =
      e.type === "provider"
        ? { kind: "prestataire de services pour salons professionnels", name: e.name, category: e.category, official_site: e.sites[0].site }
        : { kind: "organisateur de salons professionnels", name: e.name, salons: e.salons!.map((s) => ({ name: s.name, official_site: s.site })) };
    const state = {
      entity,
      candidates: kept.map((c, i) => ({ id: `c${i}`, email: c.email, page_url: c.url, text_around_address: c.context })),
    };

    const q: Record<string, unknown> = {};
    kept.forEach((_c, i) => {
      q[`generic_c${i}`] = {
        type: "noul",
        instructions: `Is \`candidates[${i}].email\` a generic mailbox of an organisation (a role or department such as contact, info, accueil, commercial, exposants, client, service, or a mailbox named after an event), rather than the personal mailbox of an individual (first name, last name, initials, or a person named next to it in \`candidates[${i}].text_around_address\`)?`,
      };
      q[`named_c${i}`] = {
        type: "noul",
        instructions: `In \`candidates[${i}].text_around_address\`, is \`candidates[${i}].email\` presented as the mailbox of one specific named person (a person's name or job title placed directly with this address), even if the address itself looks like a role mailbox?`,
      };
      q[`attached_c${i}`] = {
        type: "noul",
        instructions: `Based on \`candidates[${i}].text_around_address\` and \`candidates[${i}].page_url\`, is \`candidates[${i}].email\` published as a contact address of \`entity.name\` itself${e.type === "organizer" ? " or of one of the salons listed in `entity.salons`" : ""}, rather than of a third party (hotel booking agency, press agency, partner company, venue, a different event of another company, or a form placeholder)?`,
      };
    });
    q.best = {
      type: "choice",
      instructions:
        e.type === "provider"
          ? "Agoris, a trade-show directory, wants one address to forward a business quote request from a visitor to this provider. Which candidate address is the most appropriate general business contact of the provider? Answer none if no candidate is a generic business contact of the provider."
          : "Agoris, a trade-show directory, wants one address to forward an exhibitor enquiry (a company wanting to exhibit) to this organiser. Which candidate address is the most appropriate generic business contact of the organiser (exhibitor sales or general contact)? Answer none if no candidate is a generic business contact of the organiser or of its salons.",
      criteria: Object.fromEntries([
        ...kept.map((c, i) => [`c${i}`, `${c.email} (found on ${c.url})`]),
        ["none", "None of the candidates is a suitable generic business contact of this entity"],
      ]),
    };

    const res = await jev(state, q);
    tokens += (res.usage?.input_tokens ?? 0) + (res.usage?.output_tokens ?? 0);
    const a = res.answers;
    const judged = kept.map((c, i) => ({
      email: c.email,
      url: c.url,
      context: c.context,
      domain_match_site: c.domain_match,
      p_generic: a[`generic_c${i}`].noul,
      p_attached: a[`attached_c${i}`].noul,
      p_named_person: a[`named_c${i}`].noul,
      origin: c.origin,
    }));

    // Décision en code. Une confiance basse entre plusieurs bonnes adresses est sans gravité :
    // ce qui compte, c'est que l'adresse choisie passe les deux nouls et que « aucune » reste improbable.
    const good = (j: (typeof judged)[number]) => j.p_generic >= THRESHOLD && j.p_attached >= THRESHOLD;
    const choice = a.best.choice as string;
    const pNone = a.best.probabilities.none ?? 0;
    const pick = choice === "none" ? null : judged[Number(choice.slice(1))];
    let decision: unknown = null;
    let reason = "";
    if (!pick)
      reason = judged.some(good)
        ? `arbitrage humain : Jev répond « aucune » mais ${judged.filter(good).map((j) => j.email).join(", ")} passe(nt) les deux contrôles`
        : "aucune adresse générique de l'entité";
    else if (pick.p_generic < 0.5)
      reason = judged.some(good)
        ? `arbitrage humain : choix nominatif (${pick.email}), alternatives génériques ${judged.filter(good).map((j) => j.email).join(", ")}`
        : `aucune adresse générique : seulement nominative(s) (${pick.email})`;
    else if (!good(pick) || pNone >= 0.3 || pick.p_named_person >= 0.5)
      reason = `arbitrage humain : ${pick.email} (générique ${pick.p_generic.toFixed(2)}, rattachée ${pick.p_attached.toFixed(2)}, personne nommée ${pick.p_named_person.toFixed(2)}, P(aucune) ${pNone.toFixed(2)})`;
    else {
      decision = { email: pick.email, source_url: pick.url, source_excerpt: pick.context };
      reason = "retenue";
    }
    return { judged, jev_best: a.best, decision, reason };
  }

  // Preuve la plus proche d'abord : sites des salons (ou du prestataire). Le site propre de
  // l'organisateur n'est jugé qu'en second recours, si la première passe ne retient rien.
  const primary = kept.filter((c) => c.origin !== "organizer_domain");
  let r = primary.length ? await judge(primary) : null;
  let tier = "sites des salons";
  if ((!r || !r.decision) && primary.length < kept.length) {
    r = await judge(kept);
    tier = "repli : site de l'organisateur";
  }
  out.push({ entity: e.slug ?? e.name, type: e.type, tier, kept: r!.judged, dropped, jev_best: r!.jev_best, decision: r!.decision, reason: r!.reason });
  console.log(`${e.type}\t${e.slug ?? e.name}\t[${tier}] ${r!.reason}${r!.decision ? " : " + (r!.decision as { email: string }).email : ""}`);
}
writeFileSync(outPath, JSON.stringify({ judged_at: new Date().toISOString(), tokens, threshold: THRESHOLD, results: out }, null, 1));
console.log("tokens", tokens);
