-- Range dans Vault l'adresse d'appel de la tâche agoris-delivery-sync, sans
-- l'écrire dans le repo. Appelée une fois par scripts/setup-delivery-cron.ts.
CREATE OR REPLACE FUNCTION public.agoris_set_cron_target(p_functions_url text, p_anon_key text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, vault
AS $$
DECLARE
  v record;
  v_id uuid;
BEGIN
  IF p_functions_url !~ '^https://[a-z0-9]+\.supabase\.co/functions/v1$' OR length(coalesce(p_anon_key, '')) < 20 THEN
    RAISE EXCEPTION 'adresse ou clé invalide';
  END IF;
  FOR v IN SELECT * FROM (VALUES ('agoris_functions_url', p_functions_url), ('agoris_anon_key', p_anon_key)) t(name, value) LOOP
    SELECT id INTO v_id FROM vault.secrets WHERE name = v.name;
    IF v_id IS NULL THEN
      PERFORM vault.create_secret(v.value, v.name, 'Appel de agoris-mail par pg_cron');
    ELSE
      PERFORM vault.update_secret(v_id, v.value);
    END IF;
  END LOOP;
END;
$$;
REVOKE ALL ON FUNCTION public.agoris_set_cron_target(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.agoris_set_cron_target(text, text) TO service_role;
