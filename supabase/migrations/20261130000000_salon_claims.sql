-- Revendication de fiche salon par les organisateurs (plan v2 du 2026-11-29,
-- tasks/revendication-fiche/plan.md).
--
-- Principe : aucune écriture publique directe. Les formulaires passent par
-- l'Edge Function `agoris-mail` (clé de service), qui valide, insère et envoie
-- les e-mails Brevo. La clé Brevo vit dans Vault (`brevo_api_key`), lisible
-- uniquement par service_role via agoris_mail_config().
--
-- Règle 15 : rien de ces tables n'est lisible avec la clé anon. Seule la
-- colonne salons.is_claimed est publique (badge « Fiche gérée par
-- l'organisateur » et bouton « Demander à exposer »).

-- 1. Colonne publique sur salons -------------------------------------------
ALTER TABLE public.salons
  ADD COLUMN IF NOT EXISTS is_claimed boolean NOT NULL DEFAULT false;
GRANT SELECT (is_claimed) ON public.salons TO anon, authenticated;

-- 2. Demandes de revendication ---------------------------------------------
-- Une demande validée (status = 'approved') EST le lien organisateur <-> salon.
CREATE TABLE IF NOT EXISTS public.salon_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL,
  salon_id uuid NOT NULL REFERENCES public.salons(id) ON DELETE CASCADE,
  claimant_email text NOT NULL,
  claimant_name text NOT NULL,
  claimant_role text NOT NULL,
  company_name text NOT NULL,
  phone text,
  message text,
  locale text NOT NULL DEFAULT 'fr' CHECK (locale IN ('fr', 'en')),
  email_domain text NOT NULL,
  website_domain text,
  domain_match text NOT NULL CHECK (domain_match IN ('exact', 'subdomain', 'none')),
  free_mail boolean NOT NULL DEFAULT false,
  verify_token_hash text NOT NULL,
  verify_expires_at timestamptz NOT NULL,
  email_verified_at timestamptz,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'email_verified', 'approved', 'rejected', 'revoked')),
  proof_note text,
  rejection_reason text,
  reviewed_by uuid REFERENCES auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT salon_claims_approved_has_proof
    CHECK (status <> 'approved' OR (proof_note IS NOT NULL AND length(trim(proof_note)) > 0)),
  CONSTRAINT salon_claims_rejected_has_reason
    CHECK (status <> 'rejected' OR (rejection_reason IS NOT NULL AND length(trim(rejection_reason)) > 0))
);

CREATE INDEX IF NOT EXISTS salon_claims_salon_idx ON public.salon_claims (salon_id);
CREATE INDEX IF NOT EXISTS salon_claims_batch_idx ON public.salon_claims (batch_id);
CREATE INDEX IF NOT EXISTS salon_claims_token_idx ON public.salon_claims (verify_token_hash);
CREATE INDEX IF NOT EXISTS salon_claims_status_idx ON public.salon_claims (status, created_at DESC);
-- Pas deux demandes actives d'une même adresse pour un même salon.
CREATE UNIQUE INDEX IF NOT EXISTS salon_claims_active_unique
  ON public.salon_claims (salon_id, lower(claimant_email))
  WHERE status IN ('pending', 'email_verified', 'approved');

-- 3. Demandes d'exposants ---------------------------------------------------
CREATE TABLE IF NOT EXISTS public.exhibitor_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES public.salons(id) ON DELETE CASCADE,
  company_name text NOT NULL,
  contact_name text NOT NULL,
  email text NOT NULL,
  phone text,
  message text NOT NULL,
  locale text NOT NULL DEFAULT 'fr' CHECK (locale IN ('fr', 'en')),
  consent_at timestamptz NOT NULL,
  notified_at timestamptz,
  notified_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS exhibitor_requests_salon_idx ON public.exhibitor_requests (salon_id, created_at DESC);

-- 4. RLS et droits (règle 15) -----------------------------------------------
ALTER TABLE public.salon_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exhibitor_requests ENABLE ROW LEVEL SECURITY;

-- Aucun droit par défaut pour les rôles publics : on retire puis on accorde
-- seulement la lecture aux connectés, filtrée par la policy admin/editor.
REVOKE ALL ON public.salon_claims FROM anon, authenticated;
REVOKE ALL ON public.exhibitor_requests FROM anon, authenticated;
GRANT SELECT ON public.salon_claims TO authenticated;
GRANT SELECT ON public.exhibitor_requests TO authenticated;

CREATE POLICY "Lecture admin salon_claims" ON public.salon_claims FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND (ur.role)::text IN ('admin', 'editor')));
CREATE POLICY "Lecture admin exhibitor_requests" ON public.exhibitor_requests FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND (ur.role)::text IN ('admin', 'editor')));
-- Écritures : uniquement service_role (Edge Function), qui contourne RLS.

-- 5. is_claimed tenu à jour par trigger ------------------------------------
CREATE OR REPLACE FUNCTION public.sync_salon_is_claimed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_salon uuid := COALESCE(NEW.salon_id, OLD.salon_id);
BEGIN
  UPDATE public.salons s
     SET is_claimed = EXISTS (
       SELECT 1 FROM public.salon_claims c
        WHERE c.salon_id = v_salon AND c.status = 'approved')
   WHERE s.id = v_salon;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_salon_is_claimed() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS salon_claims_sync_is_claimed ON public.salon_claims;
CREATE TRIGGER salon_claims_sync_is_claimed
  AFTER INSERT OR UPDATE OF status OR DELETE ON public.salon_claims
  FOR EACH ROW EXECUTE FUNCTION public.sync_salon_is_claimed();

-- 6. Configuration de l'Edge Function, lue dans Vault ----------------------
-- Les secrets de fonction ne sont pas modifiables avec le rôle Developer :
-- la clé Brevo et l'adresse admin sont dans Vault, exposées à service_role seul.
-- Secrets attendus dans Vault : brevo_api_key, agoris_admin_email,
-- agoris_site_url (ex. https://www.agoris.io, sans slash final).
DROP FUNCTION IF EXISTS public.agoris_mail_config();
CREATE FUNCTION public.agoris_mail_config()
RETURNS TABLE (brevo_api_key text, admin_email text, site_url text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, vault
AS $$
  SELECT
    (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'brevo_api_key' LIMIT 1),
    (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'agoris_admin_email' LIMIT 1),
    (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'agoris_site_url' LIMIT 1);
$$;
REVOKE ALL ON FUNCTION public.agoris_mail_config() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.agoris_mail_config() TO service_role;

-- 7. Conservation : demandes d'exposants supprimées après 24 mois ----------
CREATE EXTENSION IF NOT EXISTS pg_cron;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'purge-exhibitor-requests') THEN
    PERFORM cron.unschedule('purge-exhibitor-requests');
  END IF;
  PERFORM cron.schedule(
    'purge-exhibitor-requests',
    '17 3 1 * *',
    $job$DELETE FROM public.exhibitor_requests WHERE created_at < now() - interval '24 months'$job$
  );
END;
$$;
