/**
 * Régression : état de livraison d'une demande transmise.
 * Le premier cas est l'incident d'origine (Human DAY, décembre 2026) : l'ancien
 * critère (« Brevo a accepté l'envoi ») le comptait comme transmis.
 * Usage : ./node_modules/.bin/tsx scripts/test-delivery-status.ts
 */
import { deliveryStatus, type BrevoEvent } from "../supabase/functions/agoris-mail/delivery";

const sentAt = new Date("2026-12-11T14:15:00Z");
const h = (n: number) => new Date(sentAt.getTime() + n * 3_600_000);
const ev = (...names: string[]): BrevoEvent[] => names.map((event) => ({ event, date: sentAt.toISOString() }));
let failed = 0;
function check(label: string, events: BrevoEvent[], now: Date, expected: string) {
  const got = deliveryStatus(events, sentAt, now).status;
  console.log(`${got === expected ? "OK  " : "FAIL"} ${label} : ${got}`);
  if (got !== expected) failed++;
}

const humanDay = ev("requests", "hardBounces");
check("adresse inexistante (Human DAY)", humanDay, h(1), "failed");
const oldCriterion = humanDay.some((e) => e.event === "requests");
console.log(`${oldCriterion ? "OK  " : "FAIL"} sanity : l'ancien critère comptait ce cas comme transmis`);
if (!oldCriterion) failed++;

check("adresse bloquée après un premier rebond", ev("requests", "blocked"), h(1), "failed");
check("alias qui délivre et rebondit (Solutions RH)", ev("requests", "delivered", "hardBounces", "opened"), h(1), "opened");
check("délivré puis rebond, sans ouverture", ev("requests", "delivered", "hardBounces"), h(1), "delivered");
check("délivré, non ouvert", ev("requests", "delivered"), h(1), "delivered");
check("préchargement d'image seul ne vaut pas ouverture", ev("requests", "delivered", "loadedByProxy"), h(1), "delivered");
check("boîte pleine, moins de 24 h", ev("requests", "softBounces"), h(3), "sent");
check("boîte pleine, plus de 24 h", ev("requests", "softBounces"), h(25), "failed");
check("aucun événement, tout juste envoyé", [], h(0.1), "sent");
check("aucun événement après 24 h", [], h(25), "failed");
process.exit(failed ? 1 : 0);
