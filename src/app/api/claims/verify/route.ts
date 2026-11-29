import { NextResponse } from "next/server";
import { callAgorisMail } from "@/lib/agoris-mail";

// Lien reçu par e-mail : confirme l'adresse du demandeur puis renvoie vers la
// page de confirmation, dans la langue de la demande.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const token = searchParams.get("token") ?? "";
  const { body } = await callAgorisMail({ action: "claim_verify", token });

  const known = ["verified", "already", "expired", "invalid"];
  const status = typeof body.status === "string" && known.includes(body.status) ? body.status : "error";
  const prefix = body.locale === "en" ? "/en" : "";
  return NextResponse.redirect(`${origin}${prefix}/organisateurs/confirmation?statut=${status}`, 303);
}
