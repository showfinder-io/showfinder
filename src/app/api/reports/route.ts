import { NextResponse } from "next/server";
import { callAgorisMail } from "@/lib/agoris-mail";

// Signalement d'erreur sur une fiche salon : transmis à l'équipe pour vérification.
// Enregistrement et envoi par l'Edge Function agoris-mail (Brevo, clé dans
// Vault) depuis le 2026-11-29 : la clé Brevo de Vercel est désactivée.
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const { status, body: out } = await callAgorisMail({
    action: "report_submit",
    salonSlug: body.salonSlug,
    field: body.field,
    correction: body.correction,
    email: body.email,
    website: body.website,
    elapsedMs: body.elapsedMs,
  });
  return NextResponse.json(out, { status });
}
