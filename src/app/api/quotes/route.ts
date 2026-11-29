import { NextResponse } from "next/server";
import { callAgorisMail } from "@/lib/agoris-mail";

// Demande de devis : transmise au prestataire s'il a une adresse, sinon à l'équipe.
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
    action: "quote_submit",
    providerId: body.providerId,
    company: body.company,
    contact: body.contact,
    email: body.email,
    phone: body.phone,
    salonName: body.salonName,
    message: body.message,
    consent: body.consent,
    website: body.website,
    elapsedMs: body.elapsedMs,
  });
  return NextResponse.json(out, { status });
}
