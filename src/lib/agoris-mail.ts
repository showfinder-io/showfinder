// Appel serveur de l'Edge Function Supabase `agoris-mail` (revendication de
// fiche, demandes d'exposants, modération). Server-only : les routes Next
// servent de façade, l'écriture et l'envoi d'e-mails se font côté Supabase,
// avec la clé Brevo rangée dans Vault (pas de variable Vercel nécessaire).

export type AgorisMailResult = {
  status: number;
  body: Record<string, unknown>;
};

export async function callAgorisMail(
  payload: Record<string, unknown>,
  userJwt?: string
): Promise<AgorisMailResult> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!base || !anon) {
    return { status: 500, body: { error: "config" } };
  }
  try {
    const res = await fetch(`${base}/functions/v1/agoris-mail`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        apikey: anon,
        authorization: `Bearer ${anon}`,
        ...(userJwt ? { "x-agoris-user-jwt": userJwt } : {}),
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return { status: res.status, body };
  } catch (err) {
    console.error("[agoris-mail] appel impossible:", err);
    return { status: 502, body: { error: "unreachable" } };
  }
}
