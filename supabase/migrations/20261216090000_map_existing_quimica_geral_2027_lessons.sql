-- Associa os dois títulos já existentes no painel à sequência do Módulo 01.
-- Atualização aditiva: preserva conteúdo, arquivos, recompensas e histórico.
DO $$
DECLARE
  cid uuid := '002e70d6-2c79-4664-b179-945dc25a770e';
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.courses WHERE id = cid) THEN
    RAISE NOTICE 'Curso Química Geral 2027 não encontrado; nenhuma alteração realizada.';
    RETURN;
  END IF;

  UPDATE public.course_lessons
  SET module_title = 'Módulo 01 — Introdução à Química',
      module_order = 1,
      lesson_order = 1,
      updated_at = now()
  WHERE course_id = cid
    AND lower(trim(title)) = lower(trim('01. O que é Química?'));

  UPDATE public.course_lessons
  SET module_title = 'Módulo 01 — Introdução à Química',
      module_order = 1,
      lesson_order = 2,
      updated_at = now()
  WHERE course_id = cid
    AND lower(trim(title)) = lower(trim('02. A Química e sua importância no cotidiano'));
END $$;
