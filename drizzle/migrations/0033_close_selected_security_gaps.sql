ALTER TABLE public.class_members ALTER COLUMN status SET DEFAULT 'pending';
DROP POLICY IF EXISTS "student self-join" ON public.class_members;
CREATE POLICY "student self-join" ON public.class_members FOR INSERT TO authenticated
WITH CHECK ((user_id = auth.uid() AND status = 'pending' AND role = 'student') OR EXISTS (SELECT 1 FROM public.classes c JOIN public.schools s ON s.id=c.school_id WHERE c.id=class_members.class_id AND (s.owner_id=auth.uid() OR public.has_role(auth.uid(),'admin'))));

DROP POLICY IF EXISTS "own certificate insert" ON public.certificates;
DROP POLICY IF EXISTS "own attempts insert" ON public.assessment_attempts;
DROP POLICY IF EXISTS "certificates public validation" ON public.certificates;
CREATE POLICY "certificates own or staff" ON public.certificates FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_staff(auth.uid()));
CREATE OR REPLACE FUNCTION public.validate_certificate(_code text)
RETURNS TABLE(code text, student_name text, course_title text, hours integer, score numeric, issued_at timestamptz, course_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
 SELECT c.code,c.student_name,c.course_title,c.hours,c.score,c.issued_at,c.course_id FROM public.certificates c WHERE c.code = btrim(_code) AND length(_code) <= 40 LIMIT 1 $$;
REVOKE ALL ON FUNCTION public.validate_certificate(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.validate_certificate(text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.can_take_assessment(_course uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
 SELECT auth.uid() IS NOT NULL AND (public.is_staff(auth.uid()) OR EXISTS (SELECT 1 FROM public.course_enrollments e JOIN public.courses c ON c.id=e.course_id WHERE e.course_id=_course AND e.user_id=auth.uid() AND c.published)) $$;

DO $$ DECLARE src text; BEGIN
 FOR src IN SELECT pg_get_functiondef(p.oid) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='submit_assessment' LOOP
  EXECUTE replace(src, 'IF _uid IS NULL THEN RAISE EXCEPTION ''Não autenticado''; END IF;', 'IF _uid IS NULL THEN RAISE EXCEPTION ''Não autenticado''; END IF; IF NOT public.can_take_assessment(_course_id) THEN RAISE EXCEPTION ''Sem acesso a esta avaliação''; END IF;');
 END LOOP; END $$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT (auth.uid() IS NULL OR _user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('admin','teacher','coordinator','director','moderator')))
 AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;

CREATE OR REPLACE FUNCTION public.award_team_coins(_user_ids uuid[], _amount integer)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$ DECLARE n int; BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'teacher')) THEN RAISE EXCEPTION 'Apenas professores podem premiar equipes'; END IF;
  IF _amount < 1 OR _amount > 200 THEN RAISE EXCEPTION 'Valor inválido'; END IF;
  IF array_length(_user_ids, 1) > 60 THEN RAISE EXCEPTION 'Equipe grande demais'; END IF;
  IF NOT public.has_role(auth.uid(),'admin') AND EXISTS (SELECT 1 FROM unnest(_user_ids) u WHERE NOT EXISTS (
     SELECT 1 FROM public.class_members m JOIN public.classes c ON c.id=m.class_id JOIN public.schools s ON s.id=c.school_id
     WHERE m.user_id=u AND m.status='approved' AND s.owner_id=auth.uid())) THEN
    RAISE EXCEPTION 'Só é possível premiar alunos das suas turmas'; END IF;
  UPDATE public.player_wallet SET coins = coins + _amount, lifetime_coins = lifetime_coins + _amount WHERE user_id = ANY(_user_ids);
  GET DIAGNOSTICS n = ROW_COUNT; RETURN n; END $$;

CREATE OR REPLACE FUNCTION public.answer_team_question(_team uuid, _question uuid, _answer text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$ DECLARE q public.chem_questions; ok boolean; correct text; uid uuid; BEGIN
 IF NOT public.is_staff(auth.uid()) OR length(_answer)>4000 THEN RAISE EXCEPTION 'Acesso negado'; END IF;
 IF NOT public.has_role(auth.uid(),'admin') AND NOT EXISTS (SELECT 1 FROM public.class_teams t JOIN public.classes c ON c.id=t.class_id JOIN public.schools s ON s.id=c.school_id WHERE t.id=_team AND s.owner_id=auth.uid()) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
 SELECT * INTO q FROM public.chem_questions WHERE id=_question; correct:=coalesce(q.options->>q.correct_index,q.answer_text,''); ok:=lower(btrim(_answer))=lower(btrim(correct));
 FOR uid IN SELECT user_id FROM public.class_team_members WHERE team_id=_team LOOP
  UPDATE public.student_question_history SET answered_at=now(),answer=_answer,correct_answer=correct,is_correct=ok,points=CASE WHEN ok THEN 4 ELSE 1 END WHERE user_id=uid AND question_id=_question AND answered_at IS NULL;
  IF FOUND THEN INSERT INTO public.game_question_log(user_id,game,question,answer,correct_answer,is_correct) VALUES(uid,'Sala de Equipes',q.question,_answer,correct,ok); END IF;
 END LOOP; END $$;

DROP POLICY IF EXISTS "self complete" ON public.lesson_completions;
CREATE OR REPLACE FUNCTION public.complete_course_lesson(_lesson uuid) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE l public.course_lessons; c public.courses; reward int := 0;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Não autenticado'; END IF;
 SELECT * INTO l FROM public.course_lessons WHERE id=_lesson; IF l.id IS NULL THEN RAISE EXCEPTION 'Aula não encontrada'; END IF;
 SELECT * INTO c FROM public.courses WHERE id=l.course_id;
 IF EXISTS (SELECT 1 FROM public.lesson_completions WHERE lesson_id=_lesson AND user_id=auth.uid()) THEN RETURN 0; END IF;
 INSERT INTO public.lesson_completions(lesson_id,user_id) VALUES(_lesson,auth.uid());
 IF c.published AND c.author_id IS DISTINCT FROM auth.uid() THEN
  reward := LEAST(GREATEST(coalesce(l.coin_reward,0),0),20);
  IF reward > 0 THEN
   INSERT INTO public.player_wallet(user_id,coins,lifetime_coins) VALUES(auth.uid(),reward,reward)
   ON CONFLICT (user_id) DO UPDATE SET coins=player_wallet.coins+reward, lifetime_coins=player_wallet.lifetime_coins+reward;
  END IF;
 END IF;
 RETURN reward; END $$;
REVOKE ALL ON FUNCTION public.complete_course_lesson(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_course_lesson(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "authenticated read classes" ON public.classes;
CREATE POLICY "classes visible to staff, owner, members" ON public.classes FOR SELECT TO authenticated USING (
 public.is_staff(auth.uid()) OR EXISTS (SELECT 1 FROM public.schools s WHERE s.id=classes.school_id AND s.owner_id=auth.uid())
 OR EXISTS (SELECT 1 FROM public.class_members m WHERE m.class_id=classes.id AND m.user_id=auth.uid()));
CREATE OR REPLACE FUNCTION public.registration_classes() RETURNS TABLE(id uuid, name text, school_id uuid, grade_year smallint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$ SELECT c.id,c.name,c.school_id,c.grade_year FROM public.classes c WHERE auth.uid() IS NOT NULL ORDER BY c.name $$;
REVOKE ALL ON FUNCTION public.registration_classes() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.registration_classes() TO authenticated, service_role;

DROP POLICY IF EXISTS "authenticated read schools" ON public.schools;
CREATE POLICY "signed-in users read schools" ON public.schools FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "All read promotions" ON public.credit_promotions;
CREATE POLICY "relevant promotions readable" ON public.credit_promotions FOR SELECT TO authenticated USING (
 public.is_staff(auth.uid()) OR class_id IS NULL OR EXISTS (SELECT 1 FROM public.class_members m WHERE m.class_id=credit_promotions.class_id AND m.user_id=auth.uid() AND m.status='approved'));

DROP POLICY IF EXISTS "Disciplinas visíveis" ON public.question_disciplines;
CREATE POLICY "Disciplinas visíveis" ON public.question_disciplines FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Anyone reads economy" ON public.economy_settings;
CREATE POLICY "Signed-in users read economy" ON public.economy_settings FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);