import { NextResponse } from "next/server";
import { callAgorisMail } from "@/lib/agoris-mail";

// Demande d'exposant depuis une fiche revendiquée : transmise par e-mail à
// l'organisateur validé (reply-to = l'exposant) par l'Edge Function.
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const { status, body: out } = await callAgorisMail({
    action: "exhibitor_submit",
    salonSlug: body.salonSlug,
    company: body.company,
    contact: body.contact,
    email: body.email,
    phone: body.phone,
    message: body.message,
    consent: body.consent,
    locale: body.locale,
    website: body.website,
    elapsedMs: body.elapsedMs,
  });
  return NextResponse.json(out, { status });
}
