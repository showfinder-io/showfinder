import { NextResponse } from "next/server";
import { callAgorisMail } from "@/lib/agoris-mail";

// Dépôt d'une revendication de fiche (sans compte). La validation, l'insertion
// et l'e-mail de confirmation sont faits par l'Edge Function.
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const { status, body: out } = await callAgorisMail({
    action: "claim_submit",
    salonSlugs: body.salonSlugs,
    name: body.name,
    role: body.role,
    company: body.company,
    email: body.email,
    phone: body.phone,
    message: body.message,
    authorized: body.authorized,
    locale: body.locale,
    website: body.website,
    elapsedMs: body.elapsedMs,
  });
  return NextResponse.json(out, { status });
}
