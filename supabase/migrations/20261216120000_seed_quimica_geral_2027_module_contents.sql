-- Conteúdo-base completo por módulo: Química Geral 2027.
-- Módulo 01 — Introdução à Química totalmente integrado e atualizado.
-- Idempotente: preserva aulas existentes e só insere títulos ainda ausentes.
-- Não publica cursos nem altera notas/históricos.
DO $$
DECLARE
  cid uuid := '002e70d6-2c79-4664-b179-945dc25a770e';
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.courses WHERE id = cid) THEN
    RAISE NOTICE 'Curso Química Geral 2027 não encontrado; nenhuma aula inserida.';
    RETURN;
  END IF;

  WITH lessons(title, module_order, module_title, lesson_order, content) AS (
    VALUES
    ('Química, sociedade e história',1,'Módulo 01 — Introdução à Química',1,$q$
# Química, sociedade e história
## Objetivos
- Reconhecer a construção histórica do conhecimento químico.
- Relacionar práticas antigas à ciência atual.
- Compreender observação, experimentação e evidências.

## Conteúdo
A Química foi construída ao longo de milhares de anos. Povos antigos desenvolveram técnicas de cerâmica, metalurgia, produção de vidro, pigmentos, fermentação, conservação de alimentos e preparação de medicamentos. Essas práticas eram baseadas em experiência acumulada, mesmo antes da existência da Química como ciência.

Na Antiguidade, filósofos procuraram explicar a constituição da matéria. Na Grécia, surgiram ideias sobre elementos e partículas; em outras civilizações, conhecimentos práticos avançaram na metalurgia, na mineração e na transformação de materiais. Na Idade Média, técnicas de laboratório e instrumentos foram aperfeiçoados. A alquimia contribuiu para o desenvolvimento de operações, vidrarias e métodos de preparação, embora misturasse objetivos filosóficos e experimentais.

A Química moderna consolidou-se com medições cuidadosas, linguagem quantitativa, experimentos reproduzíveis e leis de conservação. Antoine Lavoisier contribuiu para estabelecer a conservação da massa em sistemas fechados e para organizar a nomenclatura química. Posteriormente, a teoria atômica, a tabela periódica e os estudos sobre ligações explicaram regularidades da matéria.

## Ciência e sociedade
O conhecimento químico participa da produção de fertilizantes, vacinas, materiais, combustíveis, alimentos e tecnologias. Também ajuda a avaliar poluição, riscos e impactos ambientais. A ciência é coletiva, revisável e depende de evidências.

## Cotidiano e atividade
Investigue a história de um material presente em casa — vidro, sabão, alumínio ou plástico. Registre matéria-prima, transformação, utilidade e impactos ambientais.

## Habilidade BNCC relacionada
EM13CNT104 — avaliar benefícios e riscos de materiais e produtos considerando composição, toxicidade e reatividade.
$q$),
    ('Áreas da Química e método científico',1,'Módulo 01 — Introdução à Química',2,$q$
# Áreas da Química e método científico
## Objetivos
- Distinguir áreas de estudo da Química.
- Identificar etapas de uma investigação científica.
- Avaliar dados e conclusões com senso crítico.

## Conteúdo
A Química Geral estuda conceitos fundamentais da matéria, suas propriedades e transformações. A Química Orgânica investiga principalmente compostos de carbono; a Inorgânica estuda substâncias como sais, óxidos, ácidos, bases e metais; a Físico-Química relaciona fenômenos químicos a energia, velocidade e equilíbrio; a Analítica identifica e quantifica componentes; a Bioquímica estuda processos químicos dos seres vivos; e a Ambiental investiga processos e impactos no ambiente.

Uma investigação começa com observação e delimitação de um problema. Em seguida, formula-se uma pergunta, propõe-se uma hipótese testável, planeja-se um procedimento, coletam-se dados, analisam-se resultados e comunicam-se conclusões. Nem toda investigação segue uma sequência rígida: novas evidências podem exigir revisão das hipóteses.

É importante distinguir hipótese, teoria e lei. Hipótese é uma explicação provisória testável; teoria científica é uma explicação ampla sustentada por evidências; lei descreve uma regularidade observada. Uma teoria não se transforma simplesmente em lei.

## Segurança e qualidade dos dados
Experimentos exigem planejamento, identificação de riscos, uso de equipamentos de proteção e descarte correto. Medidas devem registrar unidades, instrumentos e condições. Repetições ajudam a avaliar variabilidade e confiabilidade.

## Atividade investigativa
Compare a dissolução de açúcar em água fria e morna, mantendo iguais a massa de açúcar e o volume de água. Registre o tempo de dissolução, identifique variáveis e explique por que o teste não demonstra que a quantidade máxima dissolvida seja necessariamente maior.

## Habilidade BNCC relacionada
EM13CNT301 — construir questões, elaborar hipóteses, previsões e estimativas, empregar instrumentos e interpretar modelos e resultados.
$q$),
    ('Matéria, propriedades e estados físicos',1,'Módulo 01 — Introdução à Química',3,$q$
# Matéria, propriedades e estados físicos
## Objetivos
- Definir matéria e reconhecer suas propriedades.
- Diferenciar propriedades gerais e específicas.
- Explicar os estados físicos pelo modelo de partículas.

## Conteúdo
Matéria é tudo aquilo que possui massa e ocupa lugar no espaço. Um corpo é uma porção limitada de matéria; objeto é um corpo produzido para determinada finalidade. Massa mede a quantidade de matéria de um corpo, enquanto volume representa o espaço ocupado.

Propriedades gerais são comuns a toda matéria (massa, volume, impenetrabilidade, divisibilidade). Propriedades específicas permitem identificar substâncias (densidade, ponto de fusão, ponto de ebulição, solubilidade).

Os estados físicos (sólido, líquido, gasoso) dependem da energia cinética das partículas e das forças de atração entre elas. No sólido, partículas vibram em posições fixas; no líquido, deslizam umas sobre as outras; no gasoso, movem-se livremente com alta energia.

## Mudanças de estado
Fusão (sólido para líquido), vaporização (líquido para gás), condensação (gás para líquido), solidificação (líquido para sólido), sublimação (sólido para gás).

## Habilidade BNCC relacionada
EM13CNT101 — analisar fenômenos naturais e processos tecnológicos com base nas interações e transformações de matéria e energia.
$q$),
    ('Substâncias puras e misturas',1,'Módulo 01 — Introdução à Química',4,$q$
# Substâncias puras e misturas
## Objetivos
- Diferenciar substâncias puras de misturas.
- Identificar sistemas homogêneos e heterogêneos.
- Reconhecer métodos de separação de misturas.

## Conteúdo
Substância pura possui composição fixa e propriedades constantes (PF, PE, densidade). Mistura é a união de duas ou mais substâncias, mantendo suas propriedades individuais.

Sistemas homogêneos apresentam uma única fase (ex: água salgada). Sistemas heterogêneos apresentam duas ou mais fases (ex: água e óleo).

## Separação de misturas
- Sólido-sólido: catação, ventilação, levigação, separação magnética, flotação.
- Sólido-líquido: filtração, decantação, centrifugação.
- Líquido-líquido: decantação (funil), destilação.
- Líquido-gás: destilação simples.

## Habilidade BNCC relacionada
EM13CNT104 — avaliar benefícios e riscos de materiais e produtos considerando composição, toxicidade e reatividade.
$q$)ses. A Físico-química estuda termodinâmica, cinética e eletroquímica, enquanto a Bioquímica investiga moléculas e processos biológicos.

O método científico envolve observação de fenômenos, formulação de perguntas, levantamento de hipóteses, planejamento e realização de experimentos com controle de variáveis, análise de evidências e formulação de conclusões. Modelos e teorias são propostos e testados continuamente.

## Investigação e segurança
A segurança em laboratório e no manuseio de produtos exige uso de EPIs, leitura de rótulos, descarte correto de resíduos e conhecimento sobre procedimentos de emergência.

## Habilidade BNCC relacionada
EM13CNT301 — elaborar hipóteses, controlar variáveis e interpretar resultados experimentais.
$q$),
    ('Áreas da Química e método científico',1,'Módulo 01 — Introdução à Química',4,$q$
# Áreas da Química e método científico
## Objetivos
- Distinguir áreas de estudo da Química.
- Identificar etapas de uma investigação científica.
- Avaliar dados e conclusões com senso crítico.

## Conteúdo
A Química Geral estuda conceitos fundamentais da matéria, suas propriedades e transformações. A Química Orgânica investiga principalmente compostos de carbono; a Inorgânica estuda substâncias como sais, óxidos, ácidos, bases e metais; a Físico-Química relaciona fenômenos químicos a energia, velocidade e equilíbrio; a Analítica identifica e quantifica componentes; a Bioquímica estuda processos químicos dos seres vivos; e a Ambiental investiga processos e impactos no ambiente.

Uma investigação começa com observação e delimitação de um problema. Em seguida, formula-se uma pergunta, propõe-se uma hipótese testável, planeja-se um procedimento, coletam-se dados, analisam-se resultados e comunicam-se conclusões. Nem toda investigação segue uma sequência rígida: novas evidências podem exigir revisão das hipóteses.

É importante distinguir hipótese, teoria e lei. Hipótese é uma explicação provisória testável; teoria científica é uma explicação ampla sustentada por evidências; lei descreve uma regularidade observada. Uma teoria não se transforma simplesmente em lei.

## Segurança e qualidade dos dados
Experimentos exigem planejamento, identificação de riscos, uso de equipamentos de proteção e descarte correto. Medidas devem registrar unidades, instrumentos e condições. Repetições ajudam a avaliar variabilidade e confiabilidade.

## Atividade investigativa
Compare a dissolução de açúcar em água fria e morna, mantendo iguais a massa de açúcar e o volume de água. Registre o tempo de dissolução, identifique variáveis e explique por que o teste não demonstra que a quantidade máxima dissolvida seja necessariamente maior.

## Habilidade BNCC relacionada
EM13CNT301 — construir questões, elaborar hipóteses, previsões e estimativas, empregar instrumentos e interpretar modelos e resultados.
$q$),

    ('Matéria, propriedades e estados físicos',2,'Módulo 02 — Matéria, Energia e Transformações',1,$q$
# Matéria, propriedades e estados físicos
## Objetivos
- Definir matéria e reconhecer suas propriedades.
- Diferenciar propriedades gerais e específicas.
- Explicar os estados físicos pelo modelo de partículas.

## Conteúdo
Matéria é tudo aquilo que possui massa e ocupa lugar no espaço. Um corpo é uma porção limitada de matéria; objeto é um corpo produzido para determinada finalidade. Massa mede a quantidade de matéria de um corpo, enquanto volume representa o espaço ocupado.

Propriedades gerais são comuns à matéria, como massa, volume, inércia, impenetrabilidade e divisibilidade. Propriedades específicas ajudam a identificar materiais: densidade, temperaturas de fusão e ebulição, solubilidade, dureza, condutividade e propriedades químicas.

No estado sólido, partículas ficam próximas e apresentam movimento de vibração, mantendo forma e volume definidos. No líquido, partículas permanecem próximas, mas deslizam umas em relação às outras; o líquido mantém volume e assume a forma do recipiente. No gás, partículas ficam mais afastadas, movimentam-se intensamente e ocupam o volume disponível.

## Mudanças de estado
Fusão é sólido para líquido; solidificação é líquido para sólido; vaporização é líquido para gás; condensação é gás para líquido; sublimação é sólido para gás; deposição é gás para sólido. Durante uma mudança de estado de substância pura sob pressão constante, a temperatura permanece constante enquanto coexistem as fases.

## Cotidiano
Gelo derretendo, água fervendo, gotas em um copo gelado e naftalina sublimando ilustram mudanças de estado.

## Habilidade BNCC relacionada
EM13CNT101 — analisar transformações e conservações em sistemas que envolvem matéria e energia.
$q$),
    ('Misturas, separação e transformações da matéria',2,'Módulo 02 — Matéria, Energia e Transformações',2,$q$
# Misturas, separação e transformações da matéria
## Objetivos
- Distinguir substâncias puras e misturas.
- Classificar sistemas homogêneos e heterogêneos.
- Selecionar métodos de separação adequados.

## Conteúdo
Substância pura apresenta composição química definida e propriedades características em condições especificadas. Mistura contém duas ou mais substâncias. Misturas homogêneas apresentam uma fase visível; heterogêneas apresentam duas ou mais fases. Fase é cada porção visualmente uniforme de um sistema.

Filtração separa sólido não dissolvido de fluido; decantação usa diferença de densidade; centrifugação acelera a separação; destilação simples pode separar líquido de sólido dissolvido; destilação fracionada separa líquidos miscíveis com diferentes temperaturas de ebulição; evaporação recupera o soluto; imantação separa materiais magnéticos; peneiração separa sólidos por tamanho.

Transformação física altera estado, forma ou tamanho sem produzir novas substâncias. Transformação química reorganiza átomos e forma novas substâncias. Evidências como formação de gás, precipitado, mudança de cor ou variação térmica podem indicar reação, mas devem ser interpretadas em conjunto.

## Energia e conservação
Em transformações físicas e químicas, matéria e energia obedecem a princípios de conservação. Em sistema fechado, a massa total permanece constante nas reações químicas. Energia pode ser transferida ou transformada; não é criada nem destruída.

## Prática
Planeje a separação de uma mistura de areia, sal e limalha de ferro. Justifique a ordem: imantação, dissolução, filtração e evaporação.

## Habilidade BNCC relacionada
EM13CNT105 — analisar ciclos biogeoquímicos e interpretar efeitos de fenômenos naturais e da ação humana.
$q$),

    ('Modelos atômicos e partículas subatômicas',3,'Módulo 03 — Estrutura Atômica',1,$q$
# Modelos atômicos e partículas subatômicas
## Objetivos
- Descrever a evolução dos modelos atômicos.
- Identificar prótons, nêutrons e elétrons.
- Interpretar número atômico e número de massa.

## Conteúdo
A ideia de átomo foi proposta na filosofia antiga, mas ganhou caráter científico com Dalton, que representou a matéria como constituída por átomos. Thomson identificou o elétron e propôs um modelo com cargas negativas distribuídas em uma região positiva. Rutherford, a partir do espalhamento de partículas, evidenciou um núcleo pequeno e positivo. Bohr propôs níveis de energia quantizados para explicar linhas espectrais do hidrogênio. O modelo quântico atual descreve regiões de probabilidade para encontrar elétrons, chamadas orbitais.

O átomo contém prótons positivos e nêutrons sem carga no núcleo, além de elétrons negativos na eletrosfera. O número atômico Z corresponde ao número de prótons. O número de massa A corresponde à soma de prótons e nêutrons. Em átomo neutro, número de prótons é igual ao de elétrons.

Isótopos possuem mesmo Z e diferentes números de nêutrons. Íons são formados quando átomos ou grupos de átomos perdem ou ganham elétrons: cátions têm carga positiva e ânions, negativa.

## Exemplo
Para um átomo com Z=11 e A=23: há 11 prótons, 12 nêutrons e, se neutro, 11 elétrons.

## Atividade
Represente dois isótopos de um mesmo elemento e explique por que pertencem ao mesmo elemento químico.

## Habilidade BNCC relacionada
EM13CNT201 — analisar modelos, teorias e leis propostos em diferentes épocas para explicar fenômenos.
$q$),
    ('Distribuição eletrônica e estabilidade',3,'Módulo 03 — Estrutura Atômica',2,$q$
# Distribuição eletrônica e estabilidade
## Objetivos
- Compreender níveis, subníveis e orbitais.
- Representar distribuições eletrônicas de átomos e íons.
- Relacionar elétrons de valência ao comportamento químico.

## Conteúdo
Os elétrons ocupam estados de energia descritos por números quânticos. Em representações escolares, os níveis são indicados por números e os subníveis por s, p, d e f. A ordem de preenchimento segue a energia dos orbitais, respeitando princípios como exclusão de Pauli e regra de Hund.

A camada mais externa ocupada é chamada camada de valência. Seus elétrons participam das ligações e ajudam a explicar semelhanças químicas entre elementos de uma mesma família. Átomos podem perder, ganhar ou compartilhar elétrons em processos de formação de ligações.

A distribuição eletrônica de íons deve considerar a carga. Cátions perdem elétrons; ânions ganham. Para metais de transição, a remoção de elétrons ocorre primeiro do nível de maior número quântico principal, conforme a convenção de preenchimento.

## Aplicações
A configuração eletrônica ajuda a explicar condutividade, formação de íons, reatividade, espectros e propriedades magnéticas.

## Exercício orientado
Escreva a distribuição eletrônica do sódio (Z=11) e do íon Na+. Compare as camadas de valência e explique a formação do cátion.

## Habilidade BNCC relacionada
EM13CNT202 — interpretar formas de manifestação da vida, matéria e energia por meio de modelos e representações.
$q$),

    ('Organização da Tabela Periódica',4,'Módulo 04 — Tabela Periódica',1,$q$
# Organização da Tabela Periódica
## Objetivos
- Localizar elementos por período e grupo.
- Interpretar número atômico e símbolo químico.
- Relacionar posição à configuração eletrônica.

## Conteúdo
A Tabela Periódica moderna organiza os elementos em ordem crescente de número atômico. As linhas são períodos e indicam o nível principal mais externo ocupado, em uma leitura introdutória. As colunas são grupos ou famílias e reúnem elementos com configurações de valência semelhantes e propriedades relacionadas.

Os elementos podem ser classificados, de modo geral, em metais, ametais e semimetais. Há também famílias conhecidas: metais alcalinos (grupo 1), alcalino-terrosos (grupo 2), halogênios (grupo 17) e gases nobres (grupo 18). Elementos de transição ocupam a região central.

O símbolo químico representa cada elemento e deriva de seu nome, frequentemente em latim ou em outros idiomas. O número atômico identifica o elemento; não deve ser confundido com a massa atômica média apresentada na tabela.

## Leitura da tabela
Observe símbolo, número atômico, massa atômica relativa, grupo e período. A posição fornece pistas sobre propriedades, mas não substitui dados experimentais.

## Atividade
Escolha um elemento usado em tecnologia e identifique sua família, período, caráter metálico e aplicação.

## Habilidade BNCC relacionada
EM13CNT201 — analisar e utilizar modelos científicos para explicar propriedades e transformações.
$q$),
    ('Propriedades periódicas e tendências',4,'Módulo 04 — Tabela Periódica',2,$q$
# Propriedades periódicas e tendências
## Objetivos
- Comparar raio atômico, energia de ionização e eletronegatividade.
- Explicar tendências periódicas por carga nuclear e camadas eletrônicas.
- Relacionar propriedades periódicas à reatividade.

## Conteúdo
O raio atômico tende a aumentar de cima para baixo em um grupo, pois são adicionadas camadas eletrônicas. Em geral, diminui da esquerda para a direita em um período, devido ao aumento da carga nuclear efetiva que atrai os elétrons.

Energia de ionização é a energia necessária para remover um elétron de um átomo isolado no estado gasoso. Em tendência geral, aumenta da esquerda para a direita e diminui ao descer um grupo. Eletronegatividade expressa a capacidade de um átomo atrair elétrons em uma ligação; tende a aumentar em direção ao flúor.

Afinidade eletrônica descreve a variação de energia associada à adição de elétron a uma espécie gasosa. Suas tendências apresentam exceções e dependem da configuração eletrônica.

## Aplicações
As tendências ajudam a prever formação de íons, polaridade de ligações e reatividade. São tendências gerais, não regras sem exceção.

## Atividade
Compare sódio, magnésio e cloro quanto ao caráter metálico e à tendência de formar íons. Justifique usando posição na tabela.

## Habilidade BNCC relacionada
EM13CNT101 — analisar transformações e propriedades em sistemas materiais.
$q$),

    ('Ligações iônicas, covalentes e metálicas',5,'Módulo 05 — Ligações Químicas',1,$q$
# Ligações iônicas, covalentes e metálicas
## Objetivos
- Diferenciar os principais modelos de ligação química.
- Relacionar elétrons de valência à formação de substâncias.
- Prever propriedades gerais a partir do tipo de ligação.

## Conteúdo
Ligações químicas resultam de interações eletrostáticas que estabilizam conjuntos de átomos. Na ligação iônica, há transferência de elétrons e atração entre cátions e ânions, formando redes cristalinas. Compostos iônicos frequentemente apresentam altos pontos de fusão e conduzem corrente quando fundidos ou dissolvidos em água, se seus íons estiverem móveis.

Na ligação covalente, átomos compartilham pares de elétrons. Pode haver ligações simples, duplas ou triplas e diferentes distribuições de densidade eletrônica. Substâncias covalentes moleculares podem ter pontos de fusão e ebulição variados; redes covalentes, como diamante e sílica, apresentam elevada dureza ou resistência.

Na ligação metálica, cátions metálicos organizam-se em rede com elétrons deslocalizados. Esse modelo ajuda a explicar condutividade elétrica e térmica, brilho, maleabilidade e ductilidade.

## Representações
Estruturas de Lewis mostram elétrons de valência e pares compartilhados ou não ligantes. Elas são modelos úteis, mas não representam literalmente a forma ou o movimento dos elétrons.

## Cotidiano
Sal de cozinha é composto iônico; água é molecular covalente; cobre é metálico e usado em fios elétricos.

## Habilidade BNCC relacionada
EM13CNT205 — interpretar propriedades de materiais e relacioná-las às interações entre partículas.
$q$),
    ('Polaridade e propriedades das substâncias',5,'Módulo 05 — Ligações Químicas',2,$q$
# Polaridade e propriedades das substâncias
## Objetivos
- Diferenciar ligações polares e apolares.
- Relacionar geometria molecular à polaridade total.
- Usar polaridade para interpretar solubilidade e interações.

## Conteúdo
Uma ligação covalente é polar quando os elétrons são compartilhados de forma desigual, devido à diferença de eletronegatividade. A polaridade de uma molécula depende da soma vetorial dos dipolos de ligação e de sua geometria. Assim, uma molécula pode ter ligações polares e ser globalmente apolar quando os dipolos se anulam por simetria.

A polaridade influencia interações entre partículas e miscibilidade. Água é polar; muitos óleos são formados por moléculas predominantemente apolares. Por isso, água e óleo geralmente não formam uma mistura homogênea. A regra “semelhante dissolve semelhante” é uma aproximação: a solubilidade também depende de temperatura, pressão e intensidade relativa das interações.

## Aplicação
Detergentes possuem regiões hidrofílicas e hidrofóbicas, permitindo interagir com água e gordura e favorecer a remoção de sujeira.

## Atividade
Compare CO2 e H2O: identifique a geometria e explique por que o comportamento de polaridade é diferente.

## Habilidade BNCC relacionada
EM13CNT307 — analisar propriedades dos materiais e adequar seu uso em diferentes contextos.
$q$),

    ('Geometria molecular e teoria VSEPR',6,'Módulo 06 — Geometria e Interações Moleculares',1,$q$
# Geometria molecular e teoria VSEPR
## Objetivos
- Interpretar estruturas de Lewis.
- Prever geometrias moleculares simples.
- Relacionar pares eletrônicos à forma molecular.

## Conteúdo
A geometria molecular descreve a disposição espacial dos átomos. O modelo VSEPR considera que regiões de densidade eletrônica ao redor do átomo central se afastam para minimizar repulsões. Pares não ligantes também ocupam espaço e podem alterar ângulos.

Geometrias comuns incluem linear, trigonal plana, tetraédrica, piramidal trigonal e angular. O metano apresenta geometria tetraédrica; a amônia é piramidal trigonal; a água é angular; o dióxido de carbono é linear.

A geometria ajuda a determinar polaridade, reatividade e propriedades físicas. O modelo VSEPR é uma ferramenta de previsão introdutória e não substitui modelos quânticos mais completos.

## Construção de modelos
Use bolas e varetas ou modelos digitais para comparar CH4, NH3, H2O e CO2. Registre geometria e ângulos aproximados.

## Habilidade BNCC relacionada
EM13CNT202 — analisar formas de manifestação e organização da matéria por meio de modelos.
$q$),
    ('Forças intermoleculares e propriedades físicas',6,'Módulo 06 — Geometria e Interações Moleculares',2,$q$
# Forças intermoleculares e propriedades físicas
## Objetivos
- Identificar dispersão de London, dipolo-dipolo e ligação de hidrogênio.
- Relacionar interações a pontos de ebulição e solubilidade.
- Distinguir forças intermoleculares de ligações intramoleculares.

## Conteúdo
Forças intermoleculares são atrações entre moléculas ou partículas. Dispersões de London surgem de dipolos instantâneos e estão presentes em todas as espécies. Interações dipolo-dipolo ocorrem entre moléculas polares. Ligações de hidrogênio são interações intensas quando H ligado a F, O ou N interage com par eletrônico de outra espécie.

Em moléculas de tamanhos semelhantes, interações mais intensas tendem a elevar temperaturas de ebulição e influenciar viscosidade e tensão superficial. A solubilidade depende da compatibilidade das interações entre soluto e solvente.

A água apresenta propriedades térmicas e tensão superficial relacionadas às ligações de hidrogênio. As forças intermoleculares não devem ser confundidas com as ligações covalentes que mantêm os átomos dentro da molécula.

## Atividade
Compare água, etanol e éter quanto à possibilidade de formar ligações de hidrogênio entre moléculas e relacione com propriedades observáveis.

## Habilidade BNCC relacionada
EM13CNT307 — analisar propriedades e aplicações de materiais.
$q$),

    ('Ácidos, bases e indicadores',7,'Módulo 07 — Funções Inorgânicas',1,$q$
# Ácidos, bases e indicadores
## Objetivos
- Reconhecer ácidos e bases em modelos introdutórios.
- Interpretar a escala de pH.
- Utilizar indicadores com segurança.

## Conteúdo
Pela definição de Arrhenius, ácido é a substância que em água aumenta a concentração de H3O+ e base aumenta a concentração de OH−. Pelo modelo de Brønsted-Lowry, ácido doa próton e base recebe próton. O modelo de Lewis amplia a descrição: ácido recebe par eletrônico e base doa par eletrônico.

O pH é uma medida relacionada à atividade dos íons hidrônio. Em soluções aquosas diluídas, a 25 °C, pH abaixo de 7 é ácido, pH 7 é neutro e acima de 7 é básico. A escala é logarítmica: uma unidade de pH corresponde a fator dez na atividade de H3O+.

Indicadores ácido-base mudam de cor em determinadas faixas de pH. Papel indicador e extrato de repolho roxo permitem estimativas, não substituindo medições calibradas.

## Segurança e cotidiano
Produtos de limpeza podem ser ácidos ou básicos e causar queimaduras. Nunca misture produtos de limpeza, especialmente água sanitária com ácidos ou amônia. Leia rótulos e siga orientações de segurança.

## Habilidade BNCC relacionada
EM13CNT104 — avaliar riscos e benefícios de materiais e produtos considerando suas propriedades.
$q$),
    ('Sais, óxidos e aplicações inorgânicas',7,'Módulo 07 — Funções Inorgânicas',2,$q$
# Sais, óxidos e aplicações inorgânicas
## Objetivos
- Classificar sais e óxidos em exemplos comuns.
- Relacionar composição e propriedades.
- Reconhecer aplicações e impactos ambientais.

## Conteúdo
Sais são compostos iônicos formados por cátions e ânions. Muitos podem ser obtidos em reações de neutralização entre ácidos e bases, embora existam outras rotas. O cloreto de sódio é usado na alimentação e em processos industriais; carbonatos aparecem em rochas e materiais de construção; nitratos e fosfatos são importantes em fertilizantes, cujo uso deve considerar impactos ambientais.

Óxidos são compostos binários em que o oxigênio se combina com outro elemento, em geral. Óxidos metálicos frequentemente apresentam caráter básico; muitos óxidos de ametais apresentam caráter ácido, mas há exceções. CO2 participa do ciclo do carbono e, em excesso na atmosfera, contribui para o aquecimento global. CaO é usado na produção de materiais e tratamento de alguns processos industriais.

A classificação depende da fórmula, estrutura e comportamento químico. Não se deve inferir risco apenas pelo nome da função: concentração, dose, exposição e contexto são fundamentais.

## Atividade
Pesquise rótulos de três produtos ou materiais e identifique sais ou óxidos presentes, função e cuidados de uso.

## Habilidade BNCC relacionada
EM13CNT104 — avaliar aplicações e riscos de substâncias e materiais.
$q$),

    ('Evidências e representação das reações químicas',8,'Módulo 08 — Reações Químicas',1,$q$
# Evidências e representação das reações químicas
## Objetivos
- Identificar evidências de transformações químicas.
- Interpretar equações químicas.
- Diferenciar reagentes e produtos.

## Conteúdo
Reação química é um processo em que átomos são reorganizados e novas substâncias são formadas. Evidências podem incluir formação de gás, precipitado, mudança persistente de cor, emissão ou absorção de energia. Uma evidência isolada nem sempre comprova reação; é necessário analisar o contexto.

Equações químicas representam reagentes à esquerda e produtos à direita. Fórmulas indicam a composição das substâncias e coeficientes indicam proporções em quantidade de matéria. Os índices das fórmulas não podem ser alterados para balancear uma equação, pois isso mudaria a identidade da substância.

As reações podem ser classificadas de diferentes formas: síntese, decomposição, simples troca e dupla troca são categorias didáticas; combustão, neutralização, precipitação e oxirredução descrevem outros aspectos.

## Conservação
Em reações químicas comuns, os átomos são conservados e apenas reorganizados. Por isso, equações devem apresentar o mesmo número de átomos de cada elemento nos dois lados.

## Atividade
Registre sinais observados em uma reação segura demonstrada pelo professor e formule uma equação representativa quando os reagentes e produtos forem conhecidos.

## Habilidade BNCC relacionada
EM13CNT101 — analisar transformações e conservação de matéria e energia.
$q$),
    ('Balanceamento e classificação das reações',8,'Módulo 08 — Reações Químicas',2,$q$
# Balanceamento e classificação das reações
## Objetivos
- Balancear equações pelo ajuste de coeficientes.
- Aplicar conservação dos átomos.
- Reconhecer padrões de reação.

## Conteúdo
Balancear uma equação significa escolher coeficientes estequiométricos que igualem a quantidade de átomos de cada elemento nos reagentes e produtos. Comece pelos elementos que aparecem em menor número de fórmulas, deixe H e O para o final quando conveniente e confira todos os átomos ao terminar. Os coeficientes devem ser reduzidos à menor proporção inteira.

Exemplo: 2 H2 + O2 → 2 H2O. Há quatro átomos de H e dois de O em cada lado. A equação representa proporções, não quantidades absolutas.

Na síntese, duas ou mais substâncias formam um produto; na decomposição, um reagente origina produtos; na simples troca, um elemento substitui outro; na dupla troca, íons trocam parceiros. Combustão envolve reação com agente oxidante, frequentemente oxigênio, e pode ser completa ou incompleta conforme condições.

## Prática
Balanceie: N2 + H2 → NH3; Fe + O2 → Fe2O3; HCl + NaOH → NaCl + H2O. Explique como a conservação dos átomos orientou cada ajuste.

## Habilidade BNCC relacionada
EM13CNT301 — elaborar procedimentos, analisar dados e comunicar resultados científicos.
$q$),

    ('Mol, constante de Avogadro e massa molar',9,'Módulo 09 — Estequiometria',1,$q$
# Mol, constante de Avogadro e massa molar
## Objetivos
- Definir quantidade de matéria e mol.
- Converter entre massa, mol e número de entidades.
- Calcular massa molar de substâncias.

## Conteúdo
O mol é a unidade SI de quantidade de matéria. Um mol contém exatamente 6,02214076 × 10²³ entidades elementares, valor da constante de Avogadro. As entidades podem ser átomos, moléculas, íons ou outras partículas especificadas.

Massa molar é a massa por quantidade de matéria, expressa normalmente em g/mol. Para uma substância molecular, calcula-se somando as massas atômicas relativas dos átomos da fórmula e expressando o resultado em g/mol. A relação fundamental é n = m/M, em que n é quantidade de matéria, m é massa e M é massa molar.

Para partículas, usa-se N = n × NA. Sempre identifique a entidade contada: um mol de moléculas de água contém um mol de moléculas, mas dois mols de átomos de hidrogênio e um mol de átomos de oxigênio.

## Exemplo
A massa molar da água é aproximadamente 18 g/mol. Assim, 36 g de água correspondem a cerca de 2 mol.

## Atividade
Calcule a quantidade de matéria em 44 g de CO2 e determine quantas moléculas isso representa, usando M=44 g/mol.

## Habilidade BNCC relacionada
EM13CNT101 — utilizar relações quantitativas para analisar transformações da matéria.
$q$),
    ('Cálculos estequiométricos e rendimento',9,'Módulo 09 — Estequiometria',2,$q$
# Cálculos estequiométricos e rendimento
## Objetivos
- Interpretar proporções em equações balanceadas.
- Calcular quantidades de reagentes e produtos.
- Avaliar reagente limitante e rendimento.

## Conteúdo
A estequiometria relaciona quantidades de reagentes e produtos a partir de uma equação balanceada. Os coeficientes indicam proporções em mol. Para resolver problemas, balanceie a equação, converta dados para mol, aplique a proporção e converta o resultado para a unidade solicitada.

Reagente limitante é aquele consumido primeiro e determina a quantidade máxima de produto. Os demais são reagentes em excesso. O rendimento percentual compara a quantidade real obtida com a quantidade teórica: rendimento (%) = (quantidade real / quantidade teórica) × 100.

Em processos reais, perdas, reações secundárias, impurezas e condições operacionais podem reduzir o rendimento. A análise deve considerar unidades, algarismos significativos e hipóteses do modelo.

## Exemplo orientado
Na reação 2 H2 + O2 → 2 H2O, dois mols de H2 reagem com um mol de O2 para formar dois mols de água. Se um reagente estiver em quantidade insuficiente, ele limita a produção.

## Atividade
Resolva um problema simples de produção de água a partir de quantidades dadas de H2 e O2, identificando o reagente limitante.

## Habilidade BNCC relacionada
EM13CNT302 — comunicar resultados e cálculos científicos com clareza e unidades adequadas.
$q$),

    ('Soluções, concentração e diluição',10,'Módulo 10 — Soluções',1,$q$
# Soluções, concentração e diluição
## Objetivos
- Identificar soluto, solvente e solução.
- Calcular concentração comum e concentração em quantidade de matéria.
- Compreender o processo de diluição.

## Conteúdo
Solução é uma mistura homogênea. Solvente é o componente que dissolve e soluto é o componente disperso. Concentração expressa a relação entre quantidade de soluto e quantidade de solução ou solvente, conforme a unidade escolhida.

Concentração comum: C = m/V, geralmente em g/L. Concentração em quantidade de matéria: c = n/V, em mol/L. A porcentagem pode ser expressa em massa/massa, volume/volume ou massa/volume; sempre observe a definição indicada.

Na diluição, adiciona-se solvente sem alterar a quantidade de soluto. Para soluções ideais no contexto escolar, C1V1 = C2V2 ou c1V1 = c2V2. Misturas e reações entre soluções exigem análise própria.

## Cotidiano e segurança
Soro de reidratação, bebidas e soluções de limpeza dependem de concentrações adequadas. Preparações químicas devem seguir orientações e não ser improvisadas com produtos domésticos.

## Atividade
Calcule a concentração em g/L de 10 g de soluto em 500 mL de solução. Converta o volume para litro antes do cálculo.

## Habilidade BNCC relacionada
EM13CNT301 — analisar dados quantitativos e elaborar soluções para problemas.
$q$),
    ('Solubilidade e propriedades das soluções',10,'Módulo 10 — Soluções',2,$q$
# Solubilidade e propriedades das soluções
## Objetivos
- Definir solubilidade e reconhecer soluções saturadas.
- Interpretar curvas de solubilidade.
- Relacionar soluções a fenômenos cotidianos.

## Conteúdo
Solubilidade é a quantidade máxima de soluto que pode se dissolver em determinada quantidade de solvente, sob condições especificadas de temperatura e pressão. Solução insaturada contém menos soluto que o limite; saturada está em equilíbrio com excesso de soluto, quando presente; supersaturada contém quantidade acima do equilíbrio e é instável.

A solubilidade de sólidos em líquidos geralmente aumenta com a temperatura, mas há exceções. Para gases dissolvidos em líquidos, a solubilidade geralmente diminui com o aumento da temperatura e aumenta com a pressão parcial do gás, conforme a lei de Henry em condições apropriadas.

Propriedades coligativas dependem do número de partículas de soluto em solução, em modelos ideais: diminuição da pressão de vapor, elevação do ponto de ebulição, abaixamento do ponto de congelamento e pressão osmótica. Eletrólitos podem produzir mais partículas efetivas devido à dissociação.

## Aplicações
Sal em estradas geladas, anticongelantes e conservação de alimentos ilustram efeitos de soluções. A aplicação depende de concentração e condições.

## Habilidade BNCC relacionada
EM13CNT105 — analisar ciclos, condições ambientais e efeitos de substâncias em sistemas naturais.
$q$),

    ('Variáveis de estado e leis dos gases',11,'Módulo 11 — Estudo dos Gases',1,$q$
# Variáveis de estado e leis dos gases
## Objetivos
- Identificar pressão, volume, temperatura e quantidade de gás.
- Aplicar relações simples entre variáveis.
- Utilizar temperatura absoluta nos cálculos.

## Conteúdo
O estado de uma amostra gasosa pode ser descrito por pressão (P), volume (V), temperatura absoluta (T) e quantidade de matéria (n). A temperatura em kelvin é obtida por T(K)=t(°C)+273,15.

A lei de Boyle relaciona pressão e volume inversamente a temperatura constante. A lei de Charles relaciona volume e temperatura diretamente a pressão constante. A lei de Avogadro relaciona volume e quantidade de matéria diretamente, sob pressão e temperatura constantes. Essas relações são aproximações para gases ideais.

A equação dos gases ideais é PV=nRT. Escolha R compatível com as unidades utilizadas e converta todas as grandezas antes de substituir.

## Cotidiano
Pneus, seringas, balões e recipientes pressurizados demonstram relações entre pressão, volume e temperatura. Recipientes fechados não devem ser aquecidos, pois a pressão pode aumentar perigosamente.

## Atividade
Explique o que ocorre com a pressão de um gás em recipiente rígido quando sua temperatura absoluta aumenta, mantendo a quantidade de gás constante.

## Habilidade BNCC relacionada
EM13CNT101 — analisar transformações e relações quantitativas em sistemas materiais.
$q$),
    ('Gases reais, atmosfera e aplicações',11,'Módulo 11 — Estudo dos Gases',2,$q$
# Gases reais, atmosfera e aplicações
## Objetivos
- Comparar o modelo ideal com o comportamento real.
- Reconhecer fatores que causam desvios.
- Relacionar gases à atmosfera e à tecnologia.

## Conteúdo
O modelo de gás ideal considera partículas pontuais, sem volume próprio significativo e sem forças intermoleculares, em movimento aleatório. Gases reais desviam desse modelo especialmente em altas pressões e baixas temperaturas, quando o volume das partículas e as interações tornam-se relevantes.

A atmosfera é uma mistura gasosa cuja composição influencia clima, respiração e proteção da vida. Nitrogênio e oxigênio são os principais componentes do ar seco; vapor de água e gases em menor proporção também são importantes. Dióxido de carbono e metano participam do efeito estufa natural, mas o aumento de suas concentrações por atividades humanas intensifica o aquecimento global.

Gases são utilizados em processos médicos, industriais, refrigeração e produção de energia. Armazenamento e transporte exigem recipientes certificados, controle de pressão e procedimentos de segurança.

## Atividade
Analise uma notícia ou dado sobre qualidade do ar e identifique o gás monitorado, a fonte possível e um efeito ambiental ou sanitário.

## Habilidade BNCC relacionada
EM13CNT306 — avaliar riscos e benefícios de materiais e processos considerando ambiente e saúde.
$q$),

    ('Calor, trabalho e entalpia',12,'Módulo 12 — Termoquímica',1,$q$
# Calor, trabalho e entalpia
## Objetivos
- Diferenciar calor e temperatura.
- Identificar processos endotérmicos e exotérmicos.
- Interpretar variações de entalpia.

## Conteúdo
Temperatura está relacionada à distribuição de energia cinética das partículas; calor é energia transferida devido a uma diferença de temperatura. Calor não é algo armazenado como substância: um corpo possui energia interna e pode trocar energia com a vizinhança.

Em pressão constante, a variação de entalpia (ΔH) corresponde ao calor trocado pelo sistema quando o único trabalho relevante é o de expansão/ compressão. Processo exotérmico libera calor para a vizinhança e apresenta ΔH negativo. Processo endotérmico absorve calor e apresenta ΔH positivo.

A primeira lei da Termodinâmica expressa conservação de energia: a variação da energia interna depende do calor e do trabalho trocados, conforme a convenção de sinais adotada. É essencial declarar a convenção utilizada.

## Cotidiano
Combustão de combustíveis é geralmente exotérmica; algumas dissoluções e mudanças de estado podem absorver calor. Sensação térmica não substitui medição.

## Atividade
Classifique uma transformação como endotérmica ou exotérmica a partir de dados de temperatura do sistema e da vizinhança, identificando claramente a fronteira do sistema.

## Habilidade BNCC relacionada
EM13CNT102 — realizar previsões e avaliar intervenções em sistemas térmicos considerando energia.
$q$),
    ('Calorimetria e Lei de Hess',12,'Módulo 12 — Termoquímica',2,$q$
# Calorimetria e Lei de Hess
## Objetivos
- Aplicar a relação de calor sensível.
- Interpretar calor específico.
- Utilizar a Lei de Hess em cálculos de entalpia.

## Conteúdo
Calorimetria estuda trocas de calor. Para aquecimento ou resfriamento sem mudança de estado, usa-se Q=m·c·ΔT, em que m é massa, c é calor específico e ΔT é variação de temperatura. A unidade deve ser coerente. Durante mudança de estado, o calor é calculado por Q=m·L, em que L é calor latente.

A Lei de Hess afirma que a variação de entalpia de uma reação depende apenas dos estados inicial e final, não do caminho. Ao inverter uma equação, inverte-se o sinal de ΔH; ao multiplicá-la por um fator, multiplica-se ΔH pelo mesmo fator. Somando equações, somam-se as entalpias.

Entalpias de formação padrão permitem calcular ΔH de reação pela diferença entre a soma das entalpias de formação dos produtos e a dos reagentes, ponderadas pelos coeficientes estequiométricos.

## Aplicação
A termoquímica ajuda a comparar combustíveis, processos industriais e eficiência energética, considerando também emissões e impactos.

## Atividade
Resolva um exercício de calor sensível e outro de soma de equações termoquímicas, registrando unidades e sinais.

## Habilidade BNCC relacionada
EM13CNT302 — interpretar dados e comunicar resultados de análises quantitativas.
$q$),

    ('Velocidade das reações e fatores cinéticos',13,'Módulo 13 — Cinética e Equilíbrio Químico',1,$q$
# Velocidade das reações e fatores cinéticos
## Objetivos
- Definir velocidade de reação.
- Analisar concentração, temperatura, superfície e catalisadores.
- Interpretar a teoria das colisões.

## Conteúdo
Cinética química estuda a velocidade das reações e os fatores que a influenciam. A velocidade pode ser expressa pela variação da concentração de reagentes ou produtos por intervalo de tempo. Para uma reação geral, os coeficientes estequiométricos relacionam as velocidades de consumo e formação.

A teoria das colisões propõe que partículas precisam colidir com orientação adequada e energia suficiente para reagir. A energia mínima necessária é chamada energia de ativação. Aumentar a temperatura geralmente eleva a frequência de colisões e a fração de partículas com energia suficiente. Aumentar concentração ou superfície de contato pode elevar a velocidade em muitos sistemas.

Catalisadores oferecem um caminho alternativo com menor energia de ativação e não são consumidos globalmente na reação. Eles não alteram a variação de entalpia nem a posição do equilíbrio; aceleram a chegada ao equilíbrio.

## Cotidiano
Refrigeração reduz a velocidade de processos de deterioração; enzimas catalisam reações biológicas; triturar um sólido pode aumentar sua superfície de contato.

## Atividade
Planeje uma investigação sobre efeito da temperatura na velocidade de dissolução ou de uma reação segura, mantendo controladas as demais variáveis.

## Habilidade BNCC relacionada
EM13CNT301 — elaborar hipóteses, controlar variáveis e interpretar resultados experimentais.
$q$),
    ('Equilíbrio químico e princípio de Le Chatelier',13,'Módulo 13 — Cinética e Equilíbrio Químico',2,$q$
# Equilíbrio químico e princípio de Le Chatelier
## Objetivos
- Explicar equilíbrio dinâmico.
- Interpretar constante de equilíbrio.
- Prever efeitos de alterações de concentração, pressão e temperatura.

## Conteúdo
Em reações reversíveis, reagentes formam produtos e produtos podem regenerar reagentes. No equilíbrio químico, as velocidades direta e inversa são iguais; as concentrações permanecem constantes no tempo, embora as reações continuem ocorrendo.

A constante de equilíbrio K expressa a relação entre atividades de produtos e reagentes, elevadas aos coeficientes estequiométricos. Em exercícios introdutórios, concentrações ou pressões parciais aproximam essas atividades. K depende da temperatura.

O princípio de Le Chatelier indica que um sistema em equilíbrio responde a uma perturbação de modo a reduzir seu efeito. Alterar concentração pode deslocar o equilíbrio; variar pressão afeta sistemas gasosos quando há diferença no número de mols gasosos; temperatura favorece o sentido endotérmico quando aumenta e o exotérmico quando diminui. Catalisador não desloca o equilíbrio.

## Aplicação
O processo Haber-Bosch utiliza equilíbrio na produção de amônia, com condições industriais escolhidas para conciliar rendimento, velocidade, custo e segurança.

## Atividade
Para uma reação gasosa em equilíbrio, analise qualitativamente o efeito de aumentar a pressão e explique quando essa alteração não deslocaria o sistema.

## Habilidade BNCC relacionada
EM13CNT101 — analisar equilíbrios e transformações em sistemas químicos.
$q$),

    ('Oxidação, redução e número de oxidação',14,'Módulo 14 — Eletroquímica e Radioatividade',1,$q$
# Oxidação, redução e número de oxidação
## Objetivos
- Definir oxidação e redução.
- Determinar números de oxidação em compostos simples.
- Identificar agentes oxidante e redutor.

## Conteúdo
Reações de oxirredução envolvem transferência de elétrons ou mudança nos números de oxidação. Oxidação corresponde ao aumento do número de oxidação e redução à diminuição. Os processos ocorrem simultaneamente.

O número de oxidação (NOX) é uma ferramenta formal de contabilidade eletrônica. Em substância simples, o NOX é zero. Em íon monoatômico, é igual à carga. Em compostos, a soma dos NOX é igual à carga total. Oxigênio geralmente apresenta −2 e hidrogênio geralmente +1, com exceções importantes.

Agente oxidante provoca oxidação de outra espécie e é reduzido; agente redutor provoca redução e é oxidado. O balanceamento de reações redox pode ser feito por métodos de variação de NOX ou semirreações, considerando conservação de massa e carga.

## Cotidiano
Corrosão, funcionamento de pilhas, branqueamento e metabolismo envolvem processos redox.

## Atividade
Determine o NOX do manganês em KMnO4 e explique por que o permanganato pode atuar como agente oxidante.

## Habilidade BNCC relacionada
EM13CNT107 — realizar previsões qualitativas e quantitativas sobre processos eletroquímicos.
$q$),
    ('Pilhas, eletrólise e aplicações',14,'Módulo 14 — Eletroquímica e Radioatividade',2,$q$
# Pilhas, eletrólise e aplicações
## Objetivos
- Diferenciar células galvânicas e eletrolíticas.
- Identificar ânodo, cátodo e fluxo de elétrons.
- Relacionar eletroquímica a tecnologias e impactos.

## Conteúdo
Eletroquímica estuda a relação entre reações redox e energia elétrica. Em uma pilha ou célula galvânica, uma reação espontânea converte energia química em elétrica. A oxidação ocorre no ânodo e a redução no cátodo. Os elétrons percorrem o circuito externo do ânodo para o cátodo; uma ponte salina ou separador permite o transporte de íons e mantém a neutralidade elétrica.

Na eletrólise, uma fonte externa fornece energia para promover uma reação não espontânea. A oxidação continua ocorrendo no ânodo e a redução no cátodo; os sinais dos eletrodos diferem em relação à pilha. A eletrólise é usada em galvanização, obtenção e purificação de metais e produção de substâncias.

Baterias armazenam energia por processos eletroquímicos. Descarte inadequado pode liberar materiais prejudiciais; coleta seletiva e reciclagem reduzem impactos.

## Atividade
Desenhe uma pilha simples, identifique ânodo, cátodo, sentido dos elétrons e função da ponte salina.

## Habilidade BNCC relacionada
EM13CNT107 — analisar dispositivos e processos eletroquímicos e suas aplicações.
$q$),
    ('Radioatividade, energia nuclear e sustentabilidade',14,'Módulo 14 — Eletroquímica e Radioatividade',3,$q$
# Radioatividade, energia nuclear e sustentabilidade
## Objetivos
- Diferenciar emissões alfa, beta e gama.
- Compreender meia-vida em decaimentos radioativos.
- Avaliar aplicações e cuidados relacionados à radiação.

## Conteúdo
Radioatividade é a transformação espontânea de núcleos instáveis, acompanhada de emissão de partículas ou radiação. Emissão alfa corresponde a um núcleo de hélio; beta envolve transformação nuclear com emissão de elétron ou pósitron; gama é radiação eletromagnética de alta energia. Cada processo altera o núcleo de modo característico.

Meia-vida é o tempo necessário para que metade dos núcleos radioativos de uma amostra decaia. Após n meias-vidas, a fração restante ideal é (1/2)^n. O decaimento é probabilístico para núcleos individuais, mas previsível estatisticamente em grandes amostras.

Radiações ionizantes possuem aplicações em diagnóstico e tratamento médico, esterilização, pesquisa e produção de energia. O uso exige controle de dose, tempo, distância, blindagem e protocolos técnicos. Risco depende do tipo de radiação, energia, dose e exposição.

## Sociedade e ambiente
A energia nuclear apresenta alta densidade energética e baixa emissão direta de gases de efeito estufa na operação, mas exige gestão rigorosa de resíduos, segurança e planejamento de longo prazo.

## Atividade
Calcule a fração restante de uma amostra após três meias-vidas e discuta uma aplicação médica da radioatividade.

## Habilidade BNCC relacionada
EM13CNT103 — utilizar conhecimentos sobre radiações para avaliar potencialidades e riscos.
$q$)
  )
  INSERT INTO public.course_lessons
    (course_id, title, content, order_index, module_title, module_order, lesson_order, xp_reward, coin_reward)
  SELECT
    cid, l.title, l.content,
    COALESCE((SELECT MAX(order_index) FROM public.course_lessons WHERE course_id = cid),0)
      + row_number() OVER (ORDER BY l.module_order, l.lesson_order),
    l.module_title, l.module_order, l.lesson_order, 25, 12
  FROM lessons l
  WHERE NOT EXISTS (
    SELECT 1 FROM public.course_lessons existing
    WHERE existing.course_id = cid
      AND lower(trim(existing.title)) = lower(trim(l.title))
  );
END $$;
