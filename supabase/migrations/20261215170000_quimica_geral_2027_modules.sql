-- Química Geral 2027: suporte explícito à organização por módulos e avaliações modulares.
-- Migração aditiva: preserva registros existentes e não apaga nem reordena aulas.

ALTER TABLE public.course_lessons
  ADD COLUMN IF NOT EXISTS module_title text,
  ADD COLUMN IF NOT EXISTS module_order integer,
  ADD COLUMN IF NOT EXISTS lesson_order integer;

CREATE INDEX IF NOT EXISTS course_lessons_course_module_order_idx
  ON public.course_lessons (course_id, module_order, lesson_order, order_index);

COMMENT ON COLUMN public.course_lessons.module_title IS
  'Título do módulo ao qual a aula/tópico pertence.';
COMMENT ON COLUMN public.course_lessons.module_order IS
  'Posição do módulo na sequência didática do curso.';
COMMENT ON COLUMN public.course_lessons.lesson_order IS
  'Posição da aula/tópico dentro do módulo.';

-- Mantém course_assessments como avaliação geral/final do curso.
-- As avaliações individuais de cada módulo ficam em tabela própria.
CREATE TABLE IF NOT EXISTS public.course_module_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  module_order integer NOT NULL CHECK (module_order BETWEEN 1 AND 14),
  module_title text NOT NULL,
  title text NOT NULL DEFAULT 'Avaliação do módulo',
  passing_score numeric(5,2) NOT NULL DEFAULT 7.00 CHECK (passing_score BETWEEN 0 AND 10),
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  question_bank jsonb NOT NULL DEFAULT '[]'::jsonb,
  questions_per_attempt integer NOT NULL DEFAULT 10 CHECK (questions_per_attempt > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT course_module_assessments_course_module_key UNIQUE (course_id, module_order)
);

CREATE INDEX IF NOT EXISTS course_module_assessments_course_idx
  ON public.course_module_assessments (course_id, module_order);

CREATE TABLE IF NOT EXISTS public.course_module_assessment_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id uuid NOT NULL REFERENCES public.course_module_assessments(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  answers jsonb NOT NULL DEFAULT '[]'::jsonb,
  correct_count integer NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
  total_questions integer NOT NULL DEFAULT 0 CHECK (total_questions >= 0),
  score numeric(5,2) NOT NULL DEFAULT 0 CHECK (score BETWEEN 0 AND 10),
  passed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS course_module_assessment_attempts_user_course_idx
  ON public.course_module_assessment_attempts (user_id, course_id, created_at DESC);

CREATE INDEX IF NOT EXISTS course_module_assessment_attempts_assessment_idx
  ON public.course_module_assessment_attempts (assessment_id, user_id);

ALTER TABLE public.course_module_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_module_assessment_attempts ENABLE ROW LEVEL SECURITY;

REVOKE SELECT ON public.course_module_assessments FROM authenticated;
GRANT SELECT (id, course_id, module_order, module_title, title, passing_score, questions, questions_per_attempt) ON public.course_module_assessments TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.course_module_assessments TO authenticated;
GRANT SELECT ON public.course_module_assessment_attempts TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.course_module_assessment_attempts FROM authenticated;
GRANT ALL ON public.course_module_assessments TO service_role;
GRANT ALL ON public.course_module_assessment_attempts TO service_role;

CREATE POLICY "Authenticated users can read module assessments"
  ON public.course_module_assessments
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Admins manage module assessments"
  ON public.course_module_assessments
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Students read own module assessment attempts"
  ON public.course_module_assessment_attempts
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Students create own module assessment attempts"
  ON public.course_module_assessment_attempts
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER course_module_assessments_updated_at
  BEFORE UPDATE ON public.course_module_assessments
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

COMMENT ON TABLE public.course_module_assessments IS
  'Avaliações individuais vinculadas a cada módulo de um curso.';
COMMENT ON TABLE public.course_module_assessment_attempts IS
  'Histórico de tentativas e notas dos estudantes nas avaliações modulares.';


CREATE TABLE IF NOT EXISTS public.course_module_assessment_reward_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id uuid NOT NULL REFERENCES public.course_module_assessments(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  attempt_id uuid NOT NULL REFERENCES public.course_module_assessment_attempts(id) ON DELETE CASCADE,
  xp_awarded integer NOT NULL DEFAULT 0,
  atoms_awarded integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (assessment_id, user_id),
  UNIQUE (attempt_id)
);
ALTER TABLE public.course_module_assessment_reward_ledger ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.course_module_assessment_reward_ledger TO authenticated;
CREATE POLICY "Users read own module assessment rewards"
  ON public.course_module_assessment_reward_ledger FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- Recebe respostas sem confiar na nota calculada pelo navegador.
-- A correção e o registro da tentativa acontecem no banco.
CREATE OR REPLACE FUNCTION public.submit_course_module_assessment(
  _assessment_id uuid,
  _answers jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_assessment public.course_module_assessments%ROWTYPE;
  v_question jsonb;
  v_answer jsonb;
  v_index integer;
  v_choice integer;
  v_correct integer := 0;
  v_total integer;
  v_score numeric(5,2);
  v_passed boolean;
  v_seen integer[] := ARRAY[]::integer[];
  v_attempt_id uuid;
  v_rewarded boolean := false;
  v_new_xp integer;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Autenticação necessária';
  END IF;
  SELECT * INTO v_assessment
  FROM public.course_module_assessments
  WHERE id = _assessment_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Avaliação não encontrada'; END IF;
  IF jsonb_typeof(_answers) <> 'array' THEN
    RAISE EXCEPTION 'Formato de respostas inválido';
  END IF;

  v_total := jsonb_array_length(v_assessment.question_bank);
  IF v_total = 0 OR jsonb_array_length(_answers) <> v_total THEN
    RAISE EXCEPTION 'Responda a todas as questões';
  END IF;

  FOR v_answer IN SELECT value FROM jsonb_array_elements(_answers)
  LOOP
    v_index := (v_answer->>'question_index')::integer;
    v_choice := (v_answer->>'answer_index')::integer;
    IF v_index < 0 OR v_index >= v_total OR v_choice < 0 THEN
      RAISE EXCEPTION 'Resposta fora do intervalo permitido';
    END IF;
    IF v_index = ANY(v_seen) THEN RAISE EXCEPTION 'Questão respondida mais de uma vez'; END IF;
    v_seen := array_append(v_seen, v_index);
    v_question := v_assessment.question_bank->v_index;
    IF v_choice >= jsonb_array_length(v_question->'options') THEN
      RAISE EXCEPTION 'Alternativa inválida';
    END IF;
    IF v_choice = (v_question->>'correct')::integer THEN
      v_correct := v_correct + 1;
    END IF;
  END LOOP;

  v_score := round((v_correct::numeric / v_total::numeric) * 10, 2);
  v_passed := v_score >= v_assessment.passing_score;
  INSERT INTO public.course_module_assessment_attempts
    (assessment_id, course_id, user_id, answers, correct_count, total_questions, score, passed)
  VALUES
    (_assessment_id, v_assessment.course_id, v_user, _answers, v_correct, v_total, v_score, v_passed)
  RETURNING id INTO v_attempt_id;

  IF v_passed THEN
    INSERT INTO public.course_module_assessment_reward_ledger (assessment_id, user_id, attempt_id, xp_awarded, atoms_awarded)
    VALUES (_assessment_id, v_user, v_attempt_id, 100, 30)
    ON CONFLICT (assessment_id, user_id) DO NOTHING;
    v_rewarded := FOUND;
    IF v_rewarded THEN
      UPDATE public.profiles
      SET xp = COALESCE(xp, 0) + 100,
          level = LEAST(118, FLOOR((COALESCE(xp, 0) + 100)::numeric / 100)::integer + 1),
          updated_at = now()
      WHERE id = v_user;
      INSERT INTO public.player_wallet (user_id, coins, lifetime_coins)
      VALUES (v_user, 30, 30)
      ON CONFLICT (user_id) DO UPDATE
      SET coins = public.player_wallet.coins + 30,
          lifetime_coins = public.player_wallet.lifetime_coins + 30;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'attempt_id', v_attempt_id,
    'correct_count', v_correct,
    'total_questions', v_total,
    'score', v_score,
    'passed', v_passed,
    'reward_granted', v_rewarded,
    'xp_awarded', CASE WHEN v_rewarded THEN 100 ELSE 0 END,
    'atoms_awarded', CASE WHEN v_rewarded THEN 30 ELSE 0 END
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.submit_course_module_assessment(uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_course_module_assessment(uuid, jsonb) TO authenticated;
