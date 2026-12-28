-- Suivi des demandes (tasks/suivi-demandes/progress.md, 2026-12-28).
--
-- exhibitor_requests.notified_count dit seulement que Brevo a accepté l'envoi.
-- mail_deliveries garde l'état réel, relu chez Brevo toutes les heures par
-- l'action `delivery_sync` de l'Edge Function agoris-mail.
--
-- Règle 15 : tables internes, aucun droit pour anon.

-- 1. Un envoi à un destinataire (organisateur ou prestataire) ----------------
CREATE TABLE IF NOT EXISTS public.mail_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exhibitor_request_id uuid REFERENCES public.exhibitor_requests(id) ON DELETE CASCADE,
  quote_id uuid REFERENCES public.quotes(id) ON DELETE CASCADE,
  recipient text NOT NULL,
  message_id text UNIQUE,
  status text NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'opened', 'failed')),
  detail text,
  sent_at timestamptz NOT NULL DEFAULT now(),
  checked_at timestamptz,
  alerted_at timestamptz,
  CHECK (num_nonnulls(exhibitor_request_id, quote_id) = 1)
);
CREATE INDEX IF NOT EXISTS mail_deliveries_request_idx ON public.mail_deliveries (exhibitor_request_id);
CREATE INDEX IF NOT EXISTS mail_deliveries_quote_idx ON public.mail_deliveries (quote_id);
CREATE INDEX IF NOT EXISTS mail_deliveries_sent_idx ON public.mail_deliveries (sent_at);

ALTER TABLE public.mail_deliveries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mail_deliveries FROM anon, authenticated;
GRANT SELECT ON public.mail_deliveries TO authenticated;
CREATE POLICY "Lecture admin mail_deliveries" ON public.mail_deliveries FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND (ur.role)::text IN ('admin', 'editor')));

-- 2. Suivi humain d'une demande d'exposant ----------------------------------
ALTER TABLE public.exhibitor_requests
  ADD COLUMN IF NOT EXISTS triage text NOT NULL DEFAULT 'new'
    CHECK (triage IN ('new', 'exhibitor', 'author', 'visitor', 'unclear')),
  ADD COLUMN IF NOT EXISTS organizer_replied boolean,
  ADD COLUMN IF NOT EXISTS needs_stand_builder boolean,
  ADD COLUMN IF NOT EXISTS follow_note text,
  ADD COLUMN IF NOT EXISTS followed_at timestamptz;

-- Écriture admin limitée aux colonnes de suivi : la demande elle-même reste intacte.
GRANT UPDATE (triage, organizer_replied, needs_stand_builder, follow_note, followed_at)
  ON public.exhibitor_requests TO authenticated;
CREATE POLICY "Suivi admin exhibitor_requests" ON public.exhibitor_requests FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND (ur.role)::text IN ('admin', 'editor')))
  WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND (ur.role)::text IN ('admin', 'editor')));

-- 3. Relecture horaire -------------------------------------------------------
-- Le jeton est tiré ici, rangé dans Vault, et n'apparaît nulle part ailleurs.
CREATE EXTENSION IF NOT EXISTS pg_net;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM vault.secrets WHERE name = 'agoris_cron_token') THEN
    PERFORM vault.create_secret(
      replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
      'agoris_cron_token',
      'Jeton de pg_cron vers agoris-mail (action delivery_sync)');
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.agoris_cron_token_ok(p_token text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, vault
AS $$
  SELECT EXISTS (
    SELECT 1 FROM vault.decrypted_secrets
     WHERE name = 'agoris_cron_token' AND decrypted_secret = p_token AND length(p_token) >= 64);
$$;
REVOKE ALL ON FUNCTION public.agoris_cron_token_ok(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.agoris_cron_token_ok(text) TO service_role;

-- L'adresse du projet et la clé publique ne sont pas écrites dans le repo : à
-- ranger une fois dans Vault sous agoris_functions_url
-- (https://<ref>.supabase.co/functions/v1) et agoris_anon_key, avec
-- scripts/setup-delivery-cron.ts. Tant qu'elles
-- manquent, la tâche ne fait rien.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'agoris-delivery-sync') THEN
    PERFORM cron.unschedule('agoris-delivery-sync');
  END IF;
  PERFORM cron.schedule(
    'agoris-delivery-sync',
    '23 * * * *',
    $job$
    WITH s AS (
      SELECT
        max(decrypted_secret) FILTER (WHERE name = 'agoris_functions_url') AS url,
        max(decrypted_secret) FILTER (WHERE name = 'agoris_anon_key') AS anon,
        max(decrypted_secret) FILTER (WHERE name = 'agoris_cron_token') AS token
      FROM vault.decrypted_secrets
    )
    SELECT net.http_post(
      url := s.url || '/agoris-mail',
      headers := jsonb_build_object(
        'content-type', 'application/json',
        'apikey', s.anon,
        'authorization', 'Bearer ' || s.anon,
        'x-agoris-cron-token', s.token),
      body := '{"action":"delivery_sync"}'::jsonb,
      timeout_milliseconds := 50000)
    FROM s WHERE s.url IS NOT NULL AND s.anon IS NOT NULL AND s.token IS NOT NULL
    $job$
  );
END;
$$;
