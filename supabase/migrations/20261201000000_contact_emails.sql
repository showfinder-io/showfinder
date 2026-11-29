-- Adresses e-mail professionnelles relevées sur les sites officiels
-- (tasks/collecte-emails/plan.md, décisions de Julien du 2026-11-29).
--
-- Usage prévu : transmettre les demandes des visiteurs aux prestataires et aux
-- organisateurs. Aucun envoi n'est branché sur cette table : la prospection et
-- l'usage par l'Edge Function `agoris-mail` sont des décisions séparées.
--
-- Cadre : adresses génériques d'entreprise uniquement, publiées par l'entité
-- elle-même, avec l'URL source, la date de relevé et l'extrait de page.
--
-- Règle 15 : table interne, rien n'est lisible avec la clé anon. Ne pas
-- confondre avec salons.organizer_email et providers.email, qui sont publiques
-- et ne sont pas remplies par cette collecte.

CREATE TABLE IF NOT EXISTS public.contact_emails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- 'provider' : une ligne par prestataire ; 'salon' : une ligne par salon
  entity_type text NOT NULL CHECK (entity_type IN ('provider', 'salon')),
  provider_id uuid REFERENCES public.providers(id) ON DELETE CASCADE,
  salon_id uuid REFERENCES public.salons(id) ON DELETE CASCADE,
  -- 'organizer' : adresse générale de l'organisateur, valable pour tous ses salons ;
  -- 'salon' : adresse dédiée à ce salon ; 'provider' : adresse du prestataire
  scope text NOT NULL CHECK (scope IN ('provider', 'organizer', 'salon')),
  organizer_name text,
  email text NOT NULL CHECK (email = lower(email) AND email ~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$'),
  source_url text NOT NULL,
  source_excerpt text NOT NULL,
  collected_at date NOT NULL,
  verified_at date NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'rejected', 'opted_out')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (entity_type = 'provider' AND provider_id IS NOT NULL AND salon_id IS NULL AND scope = 'provider')
    OR (entity_type = 'salon' AND salon_id IS NOT NULL AND provider_id IS NULL AND scope IN ('organizer', 'salon'))
  ),
  -- Une adresse au plus par prestataire et par salon (les NULL ne se heurtent pas) :
  -- le script d'insertion fait un upsert sur ces contraintes.
  CONSTRAINT contact_emails_provider_uniq UNIQUE (provider_id),
  CONSTRAINT contact_emails_salon_uniq UNIQUE (salon_id)
);

ALTER TABLE public.contact_emails ENABLE ROW LEVEL SECURITY;

-- Aucun droit pour les rôles publics ; lecture des connectés filtrée par la policy admin/editor.
REVOKE ALL ON public.contact_emails FROM anon, authenticated;
GRANT SELECT ON public.contact_emails TO authenticated;

CREATE POLICY "Lecture admin contact_emails" ON public.contact_emails FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND (ur.role)::text IN ('admin', 'editor')));
-- Écritures : uniquement service_role (script d'insertion), qui contourne RLS.
