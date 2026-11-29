-- Demande de devis rebranchée (2026-11-29) : le formulaire collecte aussi le
-- nom du contact et un téléphone facultatif. Colonnes internes : aucune
-- lecture anon (policy « Lecture admin quotes » inchangée).
ALTER TABLE public.quotes ADD COLUMN IF NOT EXISTS contact_name varchar;
ALTER TABLE public.quotes ADD COLUMN IF NOT EXISTS phone varchar;
