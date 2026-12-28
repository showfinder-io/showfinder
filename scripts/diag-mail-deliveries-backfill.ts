/**
 * Reprise unique : crée les lignes mail_deliveries des demandes d'exposants
 * antérieures au suivi, à partir de l'historique Brevo (destinataire et heure).
 * Les envois de moins de 14 jours en échec sont laissés à « sent » : la tâche
 * horaire les relit et envoie l'alerte. Les plus anciens sont repris tels quels.
 * Usage : ./node_modules/.bin/tsx --env-file=.env.local scripts/diag-mail-deliveries-backfill.ts [--apply]
 */
import { createClient } from "@supabase/supabase-js";
import { deliveryStatus, type BrevoEvent } from "../supabase/functions/agoris-mail/delivery";

const APPLY = process.argv.includes("--apply");
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
type Ev = BrevoEvent & { email: string; subject?: string; messageId: string };

(async () => {
  const { data, error } = await sb
    .from("exhibitor_requests")
    .select("id, created_at, salons(slug), mail_deliveries(id)")
    .order("created_at");
  if (error) throw new Error(error.message);
  const todo = (data ?? []).filter((r) => (r.mail_deliveries as unknown[]).length === 0);
  if (todo.length === 0) return console.log("Rien à reprendre.");

  const day = (d: Date) => d.toISOString().slice(0, 10);
  const events: Ev[] = [];
  for (let offset = 0; ; offset += 500) {
    const res = await fetch(
      `https://api.brevo.com/v3/smtp/statistics/events?startDate=${todo[0].created_at.slice(0, 10)}&endDate=${day(new Date())}&limit=500&offset=${offset}`,
      { headers: { "api-key": process.env.BREVO_API_KEY! } }
    );
    if (!res.ok) throw new Error(`Brevo ${res.status}`);
    const page = ((await res.json()) as { events?: Ev[] }).events ?? [];
    events.push(...page);
    if (page.length < 500) break;
  }

  const byMessage = new Map<string, Ev[]>();
  for (const e of events) byMessage.set(e.messageId, [...(byMessage.get(e.messageId) ?? []), e]);
  const rows = [];
  for (const r of todo) {
    const at = new Date(r.created_at).getTime();
    const slug = (r.salons as unknown as { slug: string } | null)?.slug;
    // Le message le plus proche dans le temps : deux demandes peuvent se suivre à une minute.
    const best = [...byMessage.values()]
      .map((list) => ({ list, req: list.find((e) => e.event === "requests") }))
      .filter(({ req }) => !!req && (req.subject ?? "").startsWith("Demande d'exposant pour"))
      .map(({ list, req }) => ({ list, gap: Math.abs(new Date(req!.date).getTime() - at) }))
      .sort((a, b) => a.gap - b.gap)[0];
    if (!best || best.gap > 60_000) {
      console.log(`${slug} ${r.created_at.slice(0, 16)} : aucun message trouvé, ignorée`);
      continue;
    }
    const list = best.list;
    const now = new Date();
    const s = deliveryStatus(list, new Date(at), now);
    const recent = now.getTime() - at < 14 * 86_400_000;
    const leave = s.status === "failed" && recent;
    console.log(`${slug} ${r.created_at.slice(0, 16)} : ${s.status}${leave ? " (laissé à la tâche horaire)" : ""}${s.detail ? ` | ${s.detail.slice(0, 60)}` : ""}`);
    rows.push({
      exhibitor_request_id: r.id,
      recipient: list[0].email,
      message_id: list[0].messageId,
      status: leave ? "sent" : s.status,
      detail: leave ? null : s.detail,
      sent_at: r.created_at,
      checked_at: leave ? null : now.toISOString(),
      alerted_at: s.status === "failed" && !leave ? now.toISOString() : null,
    });
  }
  console.log(`${rows.length}/${todo.length} lignes à créer`);
  if (!APPLY) return console.log("Simulation. Ajouter --apply pour écrire.");
  const { error: iErr } = await sb.from("mail_deliveries").insert(rows);
  if (iErr) throw new Error(iErr.message);
  console.log("Écrit.");
})().catch((e) => { console.error(e.message ?? e); process.exit(1); });
