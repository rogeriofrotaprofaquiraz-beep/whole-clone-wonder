CREATE TABLE public.detective_cases (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_by uuid NOT NULL DEFAULT auth.uid(),
 content jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.detective_cases TO authenticated;
GRANT ALL ON public.detective_cases TO service_role;
ALTER TABLE public.detective_cases ENABLE ROW LEVEL SECURITY;
CREATE POLICY detective_read ON public.detective_cases FOR SELECT TO authenticated USING (true);
CREATE POLICY detective_create ON public.detective_cases FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid() AND public.is_staff(auth.uid()));
CREATE POLICY detective_update ON public.detective_cases FOR UPDATE TO authenticated USING ((created_by = auth.uid() AND public.is_staff(auth.uid())) OR public.has_role(auth.uid(), 'admin')) WITH CHECK ((created_by = auth.uid() AND public.is_staff(auth.uid())) OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY detective_delete ON public.detective_cases FOR DELETE TO authenticated USING ((created_by = auth.uid() AND public.is_staff(auth.uid())) OR public.has_role(auth.uid(), 'admin'));
CREATE FUNCTION public.validate_detective_case() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE s jsonb; c jsonb; opt jsonb; ids text[] := ARRAY[]::text[]; eliminated text;
BEGIN
 IF TG_OP = 'UPDATE' AND NEW.created_by <> OLD.created_by THEN RAISE EXCEPTION 'O autor do caso não pode ser alterado.'; END IF;
 IF jsonb_typeof(NEW.content) IS DISTINCT FROM 'object' OR coalesce(length(trim(NEW.content->>'title')),0)=0 OR coalesce(length(trim(NEW.content->>'story')),0)=0 THEN RAISE EXCEPTION 'Preencha título e história.'; END IF;
 IF jsonb_typeof(NEW.content->'suspects') IS DISTINCT FROM 'array' OR jsonb_typeof(NEW.content->'clues') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Suspeitos e pistas inválidos.'; END IF;
 IF jsonb_array_length(NEW.content->'suspects') < 2 OR jsonb_array_length(NEW.content->'clues') < 1 THEN RAISE EXCEPTION 'Inclua suspeitos e pistas.'; END IF;
 FOR s IN SELECT value FROM jsonb_array_elements(NEW.content->'suspects') LOOP
 IF coalesce(length(trim(s->>'id')),0)=0 OR coalesce(length(trim(s->>'name')),0)=0 OR coalesce(length(trim(s->>'profile')),0)=0 OR (s->>'id') = ANY(ids) THEN RAISE EXCEPTION 'Suspeito inválido ou duplicado.'; END IF;
 ids := array_append(ids,s->>'id');
 END LOOP;
 IF NOT coalesce((NEW.content->>'culprit')=ANY(ids),false) THEN RAISE EXCEPTION 'Escolha o culpado.'; END IF;
 FOR c IN SELECT value FROM jsonb_array_elements(NEW.content->'clues') LOOP
 IF coalesce(length(trim(c->>'text')),0)=0 OR coalesce(length(trim(c->'challenge'->>'question')),0)=0 OR jsonb_typeof(c->'challenge'->'options') IS DISTINCT FROM 'array' OR jsonb_typeof(c->'eliminates') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Preencha pista e desafio.'; END IF;
 IF jsonb_array_length(c->'challenge'->'options') < 2 OR coalesce(c->'challenge'->>'answer','') !~ '^[0-9]+$' THEN RAISE EXCEPTION 'Alternativas inválidas.'; END IF;
 IF (c->'challenge'->>'answer')::integer >= jsonb_array_length(c->'challenge'->'options') THEN RAISE EXCEPTION 'Escolha a alternativa correta.'; END IF;
 FOR opt IN SELECT value FROM jsonb_array_elements(c->'challenge'->'options') LOOP
 IF jsonb_typeof(opt) IS DISTINCT FROM 'string' OR length(trim(opt #>> '{}'))=0 THEN RAISE EXCEPTION 'Preencha as alternativas.'; END IF;
 END LOOP;
 FOR eliminated IN SELECT jsonb_array_elements_text(c->'eliminates') LOOP
 IF NOT eliminated=ANY(ids) OR eliminated=NEW.content->>'culprit' THEN RAISE EXCEPTION 'A pista não pode eliminar o culpado ou suspeitos inexistentes.'; END IF;
 END LOOP;
 END LOOP;
 NEW.updated_at := now();
 RETURN NEW;
END $$;
CREATE TRIGGER validate_detective_case BEFORE INSERT OR UPDATE ON public.detective_cases FOR EACH ROW EXECUTE FUNCTION public.validate_detective_case();