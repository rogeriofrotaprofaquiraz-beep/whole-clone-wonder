-- Apaga por completo o curso e módulos antigos de Química Geral 2027 e recria do zero com todos os módulos, tópicos e subtópicos.

DO $$
DECLARE
  old_cid uuid;
  new_cid uuid := '002e70d6-2c79-4664-b179-945dc25a770e';
BEGIN
  -- Remove registros vinculados ao ID anterior ou título correspondente
  DELETE FROM public.courses WHERE id = new_cid OR lower(title) LIKE '%química geral 2027%';

  -- Cria o novo curso com ID fixo
  INSERT INTO public.courses (id, title, description, area, level, hours, published)
  VALUES (
    new_cid,
    'Química Geral 2027',
    'Curso completo e reformulado de Química Geral 2027, estruturado em 14 módulos progressivos com tópicos, subtópicos, avaliações modulares e atividades práticas.',
    'geral',
    'medio',
    140,
    true
  );

  -- Inserção dos 14 Módulos com seus Tópicos e Subtópicos estruturados como aulas completas
  -- MÓDULO 01 — Introdução à Química
  INSERT INTO public.course_lessons (course_id, title, content, order_index, module_title, module_order, lesson_order, xp_reward, coin_reward)
  VALUES
  (new_cid, 'O que é Química?', E'# O que é Química?

## Tópico 1.1 — Conceito e Objeto de Estudo
- A Química como ciência central.
- Matéria, energia e transformações.

## Tópico 1.2 — Importância no Cotidiano
- Alimentos, medicamentos, materiais e sustentabilidade.', 1, 'Módulo 01 — Introdução à Química', 1, 1, 25, 12),
  (new_cid, 'História da Química e Alquimia', E'# História da Química e Alquimia

## Tópico 2.1 — Da Antiguidade à Alquimia
- Técnicas metalúrgicas, cerâmicas e tintas.
- O papel dos alquimistas na vidraria e nos métodos laboratoriais.

## Tópico 2.2 — A Revolução Científica
- Lavoisier e a conservação da massa.', 2, 'Módulo 01 — Introdução à Química', 1, 2, 25, 12),

  -- MÓDULO 02 — Matéria, Energia e Transformações
  (new_cid, 'Propriedades da Matéria', E'# Propriedades da Matéria

## Tópico 1.1 — Conceitos Gerais
- Massa, volume e inércia.

## Tópico 1.2 — Propriedades Específicas
- Ponto de fusão, ebulição, densidade e solubilidade.', 3, 'Módulo 02 — Matéria, Energia e Transformações', 2, 1, 25, 12),
  (new_cid, 'Estados Físicos e Mudanças de Fase', E'# Estados Físicos e Mudanças de Fase

## Tópico 2.1 — Sólido, Líquido e Gasoso
- Teoria cinético-particulada.

## Tópico 2.2 — Diagramas de Fase e Curvas de Aquecimento
- Fusão, ebulição, sublimação e condensação.', 4, 'Módulo 02 — Matéria, Energia e Transformações', 2, 2, 25, 12),

  -- MÓDULO 03 — Estrutura Atômica
  (new_cid, 'Modelos Atômicos', E'# Modelos Atômicos

## Tópico 1.1 — Evolução dos Modelos
- Dalton, Thomson, Rutherford e Bohr.

## Tópico 1.2 — O Átomo Moderno
- Prótons, nêutrons e elétrons.', 5, 'Módulo 03 — Estrutura Atômica', 3, 1, 25, 12),
  (new_cid, 'Número Atômico, Massa e Íons', E'# Número Atômico, Massa e Íons

## Tópico 2.1 — Semelhanças Atômicas
- Isótopos, isóbaros e isótonos.

## Tópico 2.2 — Íons e Distribuição Eletrônica
- Cátions, ânions e diagrama de Pauling.', 6, 'Módulo 03 — Estrutura Atômica', 3, 2, 25, 12),

  -- MÓDULO 04 — Tabela Periódica
  (new_cid, 'Organização da Tabela Periódica', E'# Organização da Tabela Periódica

## Tópico 1.1 — Histórico e Estrutura Atual
- Períodos e grupos (famílias).

## Tópico 1.2 — Classificação dos Elementos
- Metais, ametais, semimetais e gases nobres.', 7, 'Módulo 04 — Tabela Periódica', 4, 1, 25, 12),

  -- MÓDULO 05 — Ligações Químicas
  (new_cid, 'Ligações Iônica e Covalente', E'# Ligações Iônica e Covalente

## Tópico 1.1 — Ligação Iônica
- Transferência de elétrons e reticulado cristalino.

## Tópico 1.2 — Ligação Covalente
- Compartilhamento de pares eletrônicos e fórmulas estruturais.', 8, 'Módulo 05 — Ligações Químicas', 5, 1, 25, 12),

  -- MÓDULO 06 — Geometria e Interações Moleculares
  (new_cid, 'Geometria Molecular e Polaridade', E'# Geometria Molecular e Polaridade

## Tópico 1.1 — Teoria VSEPR
- Formas geométricas: linear, angular, trigonal e tetraédrica.

## Tópico 1.2 — Polaridade das Moléculas
- Momento dipolo e solubilidade.', 9, 'Módulo 06 — Geometria e Interações Moleculares', 6, 1, 25, 12),

  -- MÓDULO 07 — Funções Inorgânicas
  (new_cid, 'Ácidos, Bases, Sais e Óxidos', E'# Funções Inorgânicas

## Tópico 1.1 — Ácidos e Bases
- Teorias de Arrhenius e ionização.

## Tópico 1.2 — Sais e Óxidos
- Classificação e reações de neutralização.', 10, 'Módulo 07 — Funções Inorgânicas', 7, 1, 25, 12),

  -- MÓDULO 08 — Reações Químicas
  (new_cid, 'Tipos de Reações e Balanceamento', E'# Reações Químicas

## Tópico 1.1 — Tipos de Reações
- Síntese, análise, simples troca e dupla troca.

## Tópico 1.2 — Balanceamento por Tentativas
- Conservação de átomos nas reações.', 11, 'Módulo 08 — Reações Químicas', 8, 1, 25, 12),

  -- MÓDULO 09 — Estequiometria
  (new_cid, 'Conceito de Mol e Cálculos Estequiométricos', E'# Estequiometria

## Tópico 1.1 — O Mol e Massa Molar
- Constante de Avogadro e volume molar.

## Tópico 1.2 — Cálculos Básicos
- Razões molares, reagente limitante e rendimento.', 12, 'Módulo 09 — Estequiometria', 9, 1, 25, 12),

  -- MÓDULO 10 — Soluções
  (new_cid, 'Concentração de Soluções', E'# Soluções

## Tópico 1.1 — Tipos de Concentração
- Comum, molaridade, título e porcentagem.

## Tópico 1.2 — Diluição e Misturas
- Fórmulas de diluição de soluções.', 13, 'Módulo 10 — Soluções', 10, 1, 25, 12),

  -- MÓDULO 11 — Estudo dos Gases
  (new_cid, 'Leis dos Gases', E'# Estudo dos Gases

## Tópico 1.1 — Variáveis de Estado
- Pressão, volume e temperatura absoluta.

## Tópico 1.2 — Equação Geral e Clapeyron
- PV = nRT.', 14, 'Módulo 11 — Estudo dos Gases', 11, 1, 25, 12),

  -- MÓDULO 12 — Termoquímica
  (new_cid, 'Entalpia e Reações Endotérmicas/Exotérmicas', E'# Termoquímica

## Tópico 1.1 — Variação de Entalpia
- Calor de reação e diagrama energético.

## Tópico 1.2 — Lei de Hess
- Soma de equações termoquímicas.', 15, 'Módulo 12 — Termoquímica', 12, 1, 25, 12),

  -- MÓDULO 13 — Cinética e Equilíbrio Químico
  (new_cid, 'Velocidade e Equilíbrio das Reações', E'# Cinética e Equilíbrio Químico

## Tópico 1.1 — Cinética Química
- Fatores que afetam a velocidade das reações.

## Tópico 1.2 — Equilíbrio Químico
- Constante Kc e Princípio de Le Chatelier.', 16, 'Módulo 13 — Cinética e Equilíbrio Químico', 13, 1, 25, 12),

  -- MÓDULO 14 — Eletroquímica e Radioatividade
  (new_cid, 'Oxirredução, Pilhas e Radioatividade', E'# Eletroquímica e Radioatividade

## Tópico 1.1 — Nox e Pilhas
- Semirreações, DDP e pilhas eletroquímicas.

## Tópico 1.2 — Radioatividade
- Emissões alfa, beta, gama e meia-vida.', 17, 'Módulo 14 — Eletroquímica e Radioatividade', 14, 1, 25, 12);
END $$;
