/**
 * Donne à la tâche horaire agoris-delivery-sync l'adresse des Edge Functions et
 * la clé publique (rangées dans Vault). À relancer si l'une des deux change.
 * Usage : ./node_modules/.bin/tsx --env-file=.env.local scripts/setup-delivery-cron.ts
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const sb = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!);
(async () => {
  const { error } = await sb.rpc("agoris_set_cron_target", {
    p_functions_url: `${url.replace(/\/$/, "")}/functions/v1`,
    p_anon_key: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  });
  if (error) throw new Error(error.message);
  console.log("Tâche agoris-delivery-sync configurée.");
})().catch((e) => { console.error(e.message ?? e); process.exit(1); });
