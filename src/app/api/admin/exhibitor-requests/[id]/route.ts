import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin";

const TRIAGE = ["new", "exhibitor", "author", "visitor", "unclear"];
const isTri = (v: unknown): v is boolean | null => v === null || typeof v === "boolean";

// Suivi humain d'une demande d'exposant. Les droits de la base limitent
// l'écriture aux colonnes de suivi (migration 20261228170000).
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (
    !body ||
    !TRIAGE.includes(String(body.triage)) ||
    !isTri(body.organizer_replied) ||
    !isTri(body.needs_stand_builder) ||
    typeof body.follow_note !== "string"
  ) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase
    .from("exhibitor_requests")
    .update({
      triage: body.triage,
      organizer_replied: body.organizer_replied,
      needs_stand_builder: body.needs_stand_builder,
      follow_note: body.follow_note.trim().slice(0, 2000) || null,
      followed_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Admin exhibitor-requests PATCH:", error);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (!data) return NextResponse.json({ error: "Demande introuvable" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
