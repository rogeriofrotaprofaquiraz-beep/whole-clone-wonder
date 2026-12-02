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
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.courses_link_discipline() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.discipline_key IS NOT NULL THEN
    INSERT INTO public.course_question_disciplines(course_id, discipline_key) VALUES (NEW.id, NEW.discipline_key) ON CONFLICT DO NOTHING;
    IF TG_OP = 'UPDATE' AND NEW.title IS DISTINCT FROM OLD.title THEN
      UPDATE public.question_disciplines SET label = public.course_plain_title(NEW.title)
        WHERE key = NEW.discipline_key AND label IS DISTINCT FROM public.course_plain_title(NEW.title);
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS courses_link_discipline ON public.courses;
CREATE TRIGGER courses_link_discipline AFTER INSERT OR UPDATE OF title, discipline_key ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.courses_link_discipline();
REVOKE EXECUTE ON FUNCTION public.courses_ensure_discipline() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.courses_link_discipline() FROM PUBLIC, anon, authenticated;