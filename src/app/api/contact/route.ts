import { NextResponse } from "next/server";
import { callAgorisMail } from "@/lib/agoris-mail";

// Formulaire de contact : message transmis à l'équipe (reply-to = l'expéditeur).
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
    action: "contact_submit",
    name: body.name,
    email: body.email,
    subject: body.subject,
    message: body.message,
    locale: body.locale,
    website: body.website,
    elapsedMs: body.elapsedMs,
  });
  return NextResponse.json(out, { status });
}
