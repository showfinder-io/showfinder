import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  // Chemin interne uniquement : refuse « //domaine » et « @domaine », qui
  // feraient sortir la redirection du site (redirection ouverte).
  const rawNext = searchParams.get("next") ?? "/";
  const next = /^\/(?![/\\@])/.test(rawNext) ? rawNext : "/";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // En cas d'erreur, rediriger vers la page de connexion avec un message
  return NextResponse.redirect(`${origin}/connexion?error=auth`);
}
