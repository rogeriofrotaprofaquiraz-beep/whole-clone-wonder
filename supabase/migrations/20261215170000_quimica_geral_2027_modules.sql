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

GRANT SELECT ON public.course_module_assessments TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.course_module_assessments TO authenticated;
GRANT SELECT, INSERT ON public.course_module_assessment_attempts TO authenticated;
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
