-- Alinha a sequência didática do curso Química Geral 2027.
-- Migração aditiva: não exclui aulas, materiais, avaliações ou conclusões.
-- Usa o ID explícito do curso 2027 para não alterar outros cursos.
DO $$
DECLARE
  cid uuid := '002e70d6-2c79-4664-b179-945dc25a770e';
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.courses WHERE id = cid) THEN
    RAISE NOTICE 'Curso Química Geral 2027 não encontrado; nenhuma alteração realizada.';
    RETURN;
  END IF;

  WITH mapping(title, module_order, module_title, lesson_order) AS (
    VALUES
      ('O que é Química?', 1, 'Módulo 01 — Introdução à Química', 1),
      ('Química, sociedade e história', 1, 'Módulo 01 — Introdução à Química', 2),
      ('Áreas da Química e método científico', 1, 'Módulo 01 — Introdução à Química', 3),
      ('As primeiras reações da humanidade', 1, 'Módulo 01 — Introdução à Química', 4),
      ('O que a Química estuda e como investiga', 1, 'Módulo 01 — Introdução à Química', 5),

      ('Matéria e suas propriedades', 2, 'Módulo 02 — Matéria, Energia e Transformações', 1),
      ('Estados físicos e teoria cinético-particulada', 2, 'Módulo 02 — Matéria, Energia e Transformações', 2),
      ('Propriedades gerais e específicas da matéria', 2, 'Módulo 02 — Matéria, Energia e Transformações', 3),
      ('Evolução histórica e questionamentos sobre a matéria', 2, 'Módulo 02 — Matéria, Energia e Transformações', 4),
      ('Transformações físicas e químicas', 2, 'Módulo 02 — Matéria, Energia e Transformações', 5),
      ('Misturas e sistemas materiais', 2, 'Módulo 02 — Matéria, Energia e Transformações', 6),
      ('Separação de misturas', 2, 'Módulo 02 — Matéria, Energia e Transformações', 7),
      ('Energia e transformações da matéria', 2, 'Módulo 02 — Matéria, Energia e Transformações', 8),

      ('Átomo e modelos atômicos', 3, 'Módulo 03 — Estrutura Atômica', 1),
      ('Íons, distribuição eletrônica e estabilidade', 3, 'Módulo 03 — Estrutura Atômica', 2),

      ('Tabela Periódica', 4, 'Módulo 04 — Tabela Periódica', 1),
      ('Tendências periódicas', 4, 'Módulo 04 — Tabela Periódica', 2),

      ('Ligações químicas', 5, 'Módulo 05 — Ligações Químicas', 1),

      ('Geometria molecular e polaridade', 6, 'Módulo 06 — Geometria e Interações Moleculares', 1),
      ('Forças intermoleculares e propriedades físicas', 6, 'Módulo 06 — Geometria e Interações Moleculares', 2),

      ('Funções inorgânicas: ácidos e bases', 7, 'Módulo 07 — Funções Inorgânicas', 1),
      ('Sais, óxidos e aplicações inorgânicas', 7, 'Módulo 07 — Funções Inorgânicas', 2),

      ('Reações químicas e balanceamento', 8, 'Módulo 08 — Reações Químicas', 1),

      ('Leis ponderais e conservação', 9, 'Módulo 09 — Estequiometria', 1),
      ('Mol, massa molar e estequiometria', 9, 'Módulo 09 — Estequiometria', 2),

      ('Soluções e concentração', 10, 'Módulo 10 — Soluções', 1),
      ('Solubilidade e propriedades coligativas', 10, 'Módulo 10 — Soluções', 2),

      ('Estudo dos gases', 11, 'Módulo 11 — Estudo dos Gases', 1),

      ('Termoquímica e energia nas reações', 12, 'Módulo 12 — Termoquímica', 1),

      ('Cinética química e catalisadores', 13, 'Módulo 13 — Cinética e Equilíbrio Químico', 1),
      ('Equilíbrio químico e princípio de Le Chatelier', 13, 'Módulo 13 — Cinética e Equilíbrio Químico', 2),

      ('Oxirredução e número de oxidação', 14, 'Módulo 14 — Eletroquímica e Radioatividade', 1),
      ('Pilhas, eletrólise e aplicações', 14, 'Módulo 14 — Eletroquímica e Radioatividade', 2),
      ('Química nuclear e radioatividade', 14, 'Módulo 14 — Eletroquímica e Radioatividade', 3),
      ('Química ambiental, materiais e sustentabilidade', 14, 'Módulo 14 — Eletroquímica e Radioatividade', 4)
  )
  UPDATE public.course_lessons l
  SET module_order = m.module_order,
      module_title = m.module_title,
      lesson_order = m.lesson_order,
      updated_at = now()
  FROM mapping m
  WHERE l.course_id = cid
    AND lower(trim(l.title)) = lower(trim(m.title));

  INSERT INTO public.course_lessons
    (course_id, title, content, order_index, module_title, module_order, lesson_order, xp_reward, coin_reward)
  SELECT
    cid,
    v.title,
    v.content,
    COALESCE((SELECT MAX(order_index) FROM public.course_lessons WHERE course_id = cid), 0) + v.offset,
    v.module_title,
    v.module_order,
    v.lesson_order,
    25,
    12
  FROM (VALUES
    (
      'Energia e transformações da matéria',
      'Módulo 02 — Matéria, Energia e Transformações',
      2, 8, 1,
      E'# Energia e transformações da matéria\n\n## Objetivos de aprendizagem\n- Reconhecer diferentes formas de energia envolvidas em fenômenos físicos e químicos.\n- Diferenciar transferência e transformação de energia.\n- Relacionar energia, matéria e conservação em sistemas.\n\n## Desenvolvimento\nEnergia é uma grandeza associada à capacidade de produzir mudanças e realizar trabalho. Em fenômenos químicos e físicos, a energia pode ser transferida entre sistema e vizinhança ou transformada de uma modalidade em outra. Entre as formas estudadas estão energia térmica, química, elétrica, luminosa, sonora, cinética e potencial.\n\nEm uma transformação química, a energia pode ser absorvida ou liberada. Uma reação exotérmica transfere energia para a vizinhança; uma reação endotérmica absorve energia do entorno. A classificação depende da fronteira escolhida para o sistema.\n\n## Sistema e vizinhança\nSistema é a parte do universo escolhida para estudo. Vizinhança é tudo o que está fora dele. Sistemas abertos trocam matéria e energia; sistemas fechados trocam energia, mas não matéria; sistemas isolados idealmente não trocam nem matéria nem energia.\n\n## Cotidiano\nUma pilha transforma energia química em elétrica. Um fogão transforma energia química do combustível em energia térmica. Na fotossíntese, energia luminosa é convertida em energia química armazenada em moléculas.\n\n## Curiosidade\nA energia não desaparece durante uma transformação: ela é transferida ou convertida. O desafio científico é identificar as formas envolvidas e delimitar corretamente o sistema.\n\n## Para refletir\nAo deixar um cubo de gelo derreter sobre a mesa, de onde vem a energia que provoca a mudança de estado?'
    ),
    (
      'Forças intermoleculares e propriedades físicas',
      'Módulo 06 — Geometria e Interações Moleculares',
      6, 2, 2,
      E'# Forças intermoleculares e propriedades físicas\n\n## Objetivos de aprendizagem\n- Diferenciar ligações químicas intramoleculares e interações intermoleculares.\n- Reconhecer forças de dispersão de London, interações dipolo-dipolo e ligações de hidrogênio.\n- Relacionar intensidade das interações a propriedades físicas.\n\n## Desenvolvimento\nAs forças intermoleculares são atrações entre moléculas ou partículas. São geralmente mais fracas que as ligações covalentes, iônicas ou metálicas que mantêm as estruturas internas das substâncias, mas influenciam fortemente propriedades como ponto de ebulição, viscosidade, tensão superficial e solubilidade.\n\nAs forças de dispersão de London surgem de dipolos instantâneos e estão presentes em todas as partículas. Interações dipolo-dipolo ocorrem entre moléculas polares. Ligações de hidrogênio são interações especialmente intensas quando o hidrogênio está ligado diretamente a flúor, oxigênio ou nitrogênio e interage com par eletrônico de outra espécie.\n\n## Relação com propriedades\nEm séries de moléculas semelhantes, interações mais intensas costumam elevar os pontos de ebulição. A solubilidade depende da compatibilidade entre as interações do soluto e do solvente, resumida didaticamente pela ideia de que semelhantes tendem a dissolver semelhantes, sem que isso seja uma regra absoluta.\n\n## Cotidiano\nA elevada tensão superficial da água, a formação de gotas, a capilaridade e parte de seu comportamento térmico estão relacionados às ligações de hidrogênio entre moléculas.\n\n## Curiosidade\nA água apresenta ponto de ebulição relativamente alto para uma molécula tão pequena, em grande parte devido às ligações de hidrogênio.\n\n## Para refletir\nPor que água e óleo formam camadas distintas quando misturados? Considere a polaridade e as interações entre as partículas.'
    )
  ) AS v(title, module_title, module_order, lesson_order, offset, content)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.course_lessons l
    WHERE l.course_id = cid AND lower(trim(l.title)) = lower(trim(v.title))
  );
END $$;
