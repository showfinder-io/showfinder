import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin";
import { callAgorisMail } from "@/lib/agoris-mail";

// Modération d'une revendication (valider, refuser, révoquer). Le rôle est
// vérifié ici puis à nouveau dans l'Edge Function avec le jeton de session.
export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const { status, body: out } = await callAgorisMail(
    {
      action: "claim_review",
      decision: body.decision,
      claimIds: body.claimIds,
      note: body.note,
    },
    session.access_token
  );

  // La fiche statique affiche « gérée par l'organisateur » : on la régénère.
  if (status === 200 && Array.isArray(out.slugs)) {
    for (const slug of out.slugs) {
      if (typeof slug !== "string") continue;
      // Le middleware next-intl réécrit /salons/x en /fr/salons/x : on vise
      // les chemins rendus par la route [locale], plus l'URL publique FR.
      revalidatePath(`/fr/salons/${slug}`);
      revalidatePath(`/en/salons/${slug}`);
      revalidatePath(`/salons/${slug}`);
    }
  }
  return NextResponse.json(out, { status });
}
