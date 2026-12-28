// Traduction des événements Brevo d'un message en un état de livraison.
// Module pur (aucun import Deno) : testé par scripts/test-delivery-status.ts.

export type BrevoEvent = { event: string; date: string; reason?: string | null };
export type DeliveryStatus = "sent" | "delivered" | "opened" | "failed";

const HARD_FAILURES = new Set(["hardBounces", "blocked", "invalid", "error"]);
const SILENCE_MS = 24 * 3_600_000;

/**
 * Un message arrivé quelque part prime sur un rebond : une adresse qui
 * redistribue vers plusieurs boîtes peut délivrer ET rebondir (cas Solutions RH,
 * décembre 2026). Sans remise après 24 h, on considère l'envoi en échec.
 */
export function deliveryStatus(
  events: BrevoEvent[],
  sentAt: Date,
  now: Date
): { status: DeliveryStatus; detail: string | null } {
  const names = new Set(events.map((e) => e.event));
  const bounce = events.find((e) => HARD_FAILURES.has(e.event)) ?? events.find((e) => e.event === "softBounces");
  const reason = bounce ? `${bounce.event}${bounce.reason ? ` : ${bounce.reason}` : ""}`.slice(0, 300) : null;

  if (names.has("opened") || names.has("clicks")) return { status: "opened", detail: reason };
  if (names.has("delivered")) return { status: "delivered", detail: reason };
  if (events.some((e) => HARD_FAILURES.has(e.event))) return { status: "failed", detail: reason };
  if (now.getTime() - sentAt.getTime() > SILENCE_MS) {
    return { status: "failed", detail: reason ?? "aucune confirmation de remise après 24 h" };
  }
  return { status: "sent", detail: reason };
}
