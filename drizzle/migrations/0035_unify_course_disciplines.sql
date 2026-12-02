ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS discipline_key text REFERENCES public.question_disciplines(key) ON UPDATE CASCADE ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS courses_discipline_key_idx ON public.courses(discipline_key);

CREATE OR REPLACE FUNCTION public.course_plain_title(_t text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT btrim(regexp_replace(coalesce(_t, ''), '^\s*\d+(\.\d+)*\.?\s*', ''))
$$;

CREATE OR REPLACE FUNCTION public.discipline_name_key(_t text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT regexp_replace(translate(lower(public.course_plain_title(_t)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc'), '[^a-z0-9]+', '', 'g')
$$;

CREATE OR REPLACE FUNCTION public.course_area_to_chem(_a text) RETURNS public.chem_area LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE
    WHEN _a IN ('organica','inorganica','geral','ambiental','farmacologia','ciencias') THEN _a::public.chem_area
    WHEN _a = 'farmaceutica' THEN 'farmacologia'::public.chem_area
    WHEN _a = 'bioquimica' THEN 'organica'::public.chem_area
    ELSE 'geral'::public.chem_area END
$$;

CREATE OR REPLACE FUNCTION public.new_discipline_key(_label text) RETURNS text LANGUAGE plpgsql SET search_path = public AS $$
DECLARE base text; k text; n int := 1;
BEGIN
  base := regexp_replace(translate(lower(public.course_plain_title(_label)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc'), '[^a-z0-9]+', '_', 'g');
  base := btrim(base, '_');
  IF base = '' THEN base := 'disciplina'; END IF;
  k := base;
  WHILE EXISTS (SELECT 1 FROM public.question_disciplines WHERE key = k) LOOP
    n := n + 1; k := base || '_' || n;
  END LOOP;
  RETURN k;
END $$;

-- Backfill: explicit pairs whose names differ, then name matches
UPDATE public.courses c SET discipline_key = m.k FROM (VALUES
  ('09.', 'materiais'), ('11.', 'farmacos'), ('14.', 'bio_quimica_das_drogas'), ('16.', 'quimica_do_universo')
) AS m(p, k)
WHERE c.discipline_key IS NULL AND c.title LIKE m.p || ' %' AND EXISTS (SELECT 1 FROM public.question_disciplines d WHERE d.key = m.k);

UPDATE public.courses c SET discipline_key = (
  SELECT d.key FROM public.question_disciplines d WHERE public.discipline_name_key(d.label) = public.discipline_name_key(c.title) ORDER BY d.sort LIMIT 1)
WHERE c.discipline_key IS NULL;

DO $$
DECLARE c record; k text;
BEGIN
  FOR c IN SELECT * FROM public.courses WHERE discipline_key IS NULL ORDER BY title LOOP
    k := public.new_discipline_key(c.title);
    INSERT INTO public.question_disciplines(key, label, area, sort) VALUES (k, public.course_plain_title(c.title), public.course_area_to_chem(c.area), 100);
    UPDATE public.courses SET discipline_key = k WHERE id = c.id;
  END LOOP;
END $$;

INSERT INTO public.courses(title, area, level, published, discipline_key)
SELECT d.label, CASE WHEN d.area = 'farmacologia' THEN 'farmaceutica' ELSE d.area::text END, 'medio', false, d.key
FROM public.question_disciplines d
WHERE NOT EXISTS (SELECT 1 FROM public.courses c WHERE c.discipline_key = d.key);

INSERT INTO public.course_question_disciplines(course_id, discipline_key)
SELECT id, discipline_key FROM public.courses WHERE discipline_key IS NOT NULL ON CONFLICT DO NOTHING;

-- Same order in both lists: numbered courses first
UPDATE public.question_disciplines d SET sort = sub.n FROM (
  SELECT DISTINCT ON (c.discipline_key) c.discipline_key, (substring(c.title from '^\s*(\d+)'))::int AS n
  FROM public.courses c WHERE c.title ~ '^\s*\d+' ORDER BY c.discipline_key, c.title
) sub WHERE d.key = sub.discipline_key;
UPDATE public.question_disciplines d SET sort = 100 + d.sort
WHERE NOT EXISTS (SELECT 1 FROM public.courses c WHERE c.discipline_key = d.key AND c.title ~ '^\s*\d+') AND d.sort < 100;

-- Triggers
CREATE OR REPLACE FUNCTION public.courses_ensure_discipline() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE k text;
BEGIN
  IF NEW.discipline_key IS NULL THEN
    SELECT d.key INTO k FROM public.question_disciplines d
      WHERE public.discipline_name_key(d.label) = public.discipline_name_key(NEW.title)
        AND NOT EXISTS (SELECT 1 FROM public.courses c WHERE c.discipline_key = d.key AND c.id <> NEW.id)
      ORDER BY d.sort LIMIT 1;
    IF k IS NULL THEN
      k := public.new_discipline_key(NEW.title);
      INSERT INTO public.question_disciplines(key, label, area, sort)
      VALUES (k, public.course_plain_title(NEW.title), public.course_area_to_chem(NEW.area),
              coalesce((substring(NEW.title from '^\s*(\d+)'))::int, 100 + (SELECT count(*) FROM public.question_disciplines)::int));
    END IF;
    NEW.discipline_key := k;
  ELSIF TG_OP = 'UPDATE' AND NEW.title IS DISTINCT FROM OLD.title THEN
    UPDATE public.question_disciplines SET label = public.course_plain_title(NEW.title)
      WHERE key = NEW.discipline_key AND label IS DISTINCT FROM public.course_plain_title(NEW.title);
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.courses_link_discipline() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.discipline_key IS NOT NULL THEN
    INSERT INTO public.course_question_disciplines(course_id, discipline_key) VALUES (NEW.id, NEW.discipline_key) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.courses_drop_discipline() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF OLD.discipline_key IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.courses WHERE discipline_key = OLD.discipline_key) THEN
    PERFORM set_config('app.course_discipline_drop', 'on', true);
    UPDATE public.chem_questions SET discipline = NULL WHERE discipline = OLD.discipline_key;
    DELETE FROM public.question_disciplines WHERE key = OLD.discipline_key;
    PERFORM set_config('app.course_discipline_drop', 'off', true);
  END IF;
  RETURN OLD;
END $$;

CREATE OR REPLACE FUNCTION public.disciplines_sync_course() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF pg_trigger_depth() > 1 OR EXISTS (SELECT 1 FROM public.courses WHERE discipline_key = NEW.key) THEN RETURN NEW; END IF;
    INSERT INTO public.courses(title, area, level, published, author_id, discipline_key)
    VALUES (NEW.label, CASE WHEN NEW.area = 'farmacologia' THEN 'farmaceutica' ELSE NEW.area::text END, 'medio', false, auth.uid(), NEW.key);
  ELSIF TG_OP = 'UPDATE' AND NEW.label IS DISTINCT FROM OLD.label THEN
    UPDATE public.courses
      SET title = coalesce(substring(title from '^\s*\d+(?:\.\d+)*\.?\s*'), '') || NEW.label
      WHERE discipline_key = NEW.key AND public.course_plain_title(title) IS DISTINCT FROM NEW.label;
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.disciplines_guard_delete() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF coalesce(current_setting('app.course_discipline_drop', true), 'off') <> 'on'
     AND EXISTS (SELECT 1 FROM public.courses WHERE discipline_key = OLD.key) THEN
    RAISE EXCEPTION 'Esta disciplina pertence a um curso. Exclua o curso em Material dos Cursos.';
  END IF;
  RETURN OLD;
END $$;

DROP TRIGGER IF EXISTS courses_ensure_discipline ON public.courses;
CREATE TRIGGER courses_ensure_discipline BEFORE INSERT OR UPDATE OF title, discipline_key ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.courses_ensure_discipline();
DROP TRIGGER IF EXISTS courses_link_discipline ON public.courses;
CREATE TRIGGER courses_link_discipline AFTER INSERT OR UPDATE OF discipline_key ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.courses_link_discipline();
DROP TRIGGER IF EXISTS courses_drop_discipline ON public.courses;
CREATE TRIGGER courses_drop_discipline AFTER DELETE ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.courses_drop_discipline();
DROP TRIGGER IF EXISTS disciplines_sync_course ON public.question_disciplines;
CREATE TRIGGER disciplines_sync_course AFTER INSERT OR UPDATE OF label ON public.question_disciplines
  FOR EACH ROW EXECUTE FUNCTION public.disciplines_sync_course();
DROP TRIGGER IF EXISTS disciplines_guard_delete ON public.question_disciplines;
CREATE TRIGGER disciplines_guard_delete BEFORE DELETE ON public.question_disciplines
  FOR EACH ROW EXECUTE FUNCTION public.disciplines_guard_delete();

-- Course's own discipline always stays linked
CREATE OR REPLACE FUNCTION public.set_course_question_disciplines(_course uuid, _disciplines text[])
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$ BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Apenas professores e gestores'; END IF;
  DELETE FROM public.course_question_disciplines WHERE course_id=_course;
  INSERT INTO public.course_question_disciplines(course_id,discipline_key)
    SELECT _course, k FROM unnest(_disciplines || ARRAY(SELECT discipline_key FROM public.courses WHERE id=_course AND discipline_key IS NOT NULL)) AS k
    ON CONFLICT DO NOTHING;
END $function$;

REVOKE EXECUTE ON FUNCTION public.courses_ensure_discipline() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.courses_link_discipline() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.courses_drop_discipline() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.disciplines_sync_course() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.disciplines_guard_delete() FROM PUBLIC, anon, authenticated;