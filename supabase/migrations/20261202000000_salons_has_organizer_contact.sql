-- Indicateur public « une adresse de l'organisateur est connue » (sans l'adresse).
-- Permet d'afficher le formulaire « Demander à exposer » sur une fiche non
-- revendiquée : la demande est transmise par l'Edge Function agoris-mail à
-- l'adresse relevée dans contact_emails (table interne, jamais lisible en anon).
--
-- Règle 15 : seule cette colonne booléenne est accordée à anon ; l'adresse,
-- sa source et son statut restent internes.

ALTER TABLE public.salons
  ADD COLUMN IF NOT EXISTS has_organizer_contact boolean NOT NULL DEFAULT false;
GRANT SELECT (has_organizer_contact) ON public.salons TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.sync_salon_has_organizer_contact()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sid uuid;
BEGIN
  FOR sid IN SELECT DISTINCT x FROM unnest(ARRAY[
    CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN OLD.salon_id END,
    CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN NEW.salon_id END
  ]) AS x WHERE x IS NOT NULL
  LOOP
    UPDATE public.salons s
       SET has_organizer_contact = EXISTS (
         SELECT 1 FROM public.contact_emails c WHERE c.salon_id = sid AND c.status = 'active'
       )
     WHERE s.id = sid;
  END LOOP;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_salon_has_organizer_contact() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS contact_emails_sync_salon ON public.contact_emails;
CREATE TRIGGER contact_emails_sync_salon
  AFTER INSERT OR UPDATE OF salon_id, status OR DELETE ON public.contact_emails
  FOR EACH ROW EXECUTE FUNCTION public.sync_salon_has_organizer_contact();

-- Rattrapage des lignes déjà insérées
UPDATE public.salons s
   SET has_organizer_contact = EXISTS (
     SELECT 1 FROM public.contact_emails c WHERE c.salon_id = s.id AND c.status = 'active'
   );
