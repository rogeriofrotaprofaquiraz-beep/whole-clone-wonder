/**
 * Plano pedagógico de referência para Química Geral 2027.
 * Dados estáticos e seguros: não criam nem alteram registros do Supabase.
 * Os 42 tópicos abaixo são uma proposta curricular para orientar o editor;
 * não representam auditoria nem substituição dos 42 registros existentes.
 */
export type QuimicaTopic2027 = {
  id: string;
  title: string;
  objective: string;
  curiosity: string;
  everydayApplication: string;
  activity: string;
};

export type QuimicaModule2027 = {
  id: string;
  order: number;
  title: string;
  objective: string;
  bnccSkills: string[];
  topics: QuimicaTopic2027[];
  assessment: string;
  complementaryMaterial: string[];
};

export const QUIMICA_GERAL_2027: QuimicaModule2027[] = [
  {
    id: "qg27-m01", order: 1, title: "Fundamentos e história da Química",
    objective: "Compreender a Química como ciência que investiga a matéria, suas propriedades, composição e transformações, reconhecendo a construção histórica do conhecimento científico.",
    bnccSkills: ["EM13CNT301", "EM13CNT302", "EM13CNT303"],
    topics: [
      { id: "qg27-m01-t01", title: "O que é Química e o que ela estuda?", objective: "Identificar o objeto de estudo da Química e relacioná-lo a fenômenos observáveis.", curiosity: "A palavra Química tem uma história ligada a práticas antigas de transformação de materiais.", everydayApplication: "Cozinhar, limpar, conservar alimentos e fabricar medicamentos envolvem conhecimentos químicos.", activity: "Fotografe ou liste cinco situações do cotidiano em que ocorre uma transformação química ou física e justifique." },
      { id: "qg27-m01-t02", title: "Da alquimia à ciência moderna", objective: "Reconhecer contribuições históricas e mudanças nos métodos de investigação.", curiosity: "A balança foi essencial para transformar a medição quantitativa em parte central da Química.", everydayApplication: "O controle de qualidade de alimentos e remédios depende de medidas e evidências.", activity: "Monte uma linha do tempo com quatro marcos da história da Química." },
      { id: "qg27-m01-t03", title: "Método científico, medidas e segurança", objective: "Formular perguntas, hipóteses e procedimentos seguros de investigação.", curiosity: "Uma hipótese científica precisa poder ser confrontada com observações e resultados.", everydayApplication: "Rótulos, pictogramas e instruções de segurança orientam o uso responsável de produtos domésticos.", activity: "Analise um rótulo de produto de limpeza e identifique alertas, composição e cuidados." },
    ],
    assessment: "Questionário diagnóstico, interpretação de rótulos e explicação de fenômenos cotidianos.",
    complementaryMaterial: ["Linha do tempo da Química", "Glossário de termos científicos", "Guia de segurança em laboratório"],
  },
  {
    id: "qg27-m02", order: 2, title: "Matéria, corpo, objeto, energia e propriedades",
    objective: "Diferenciar matéria, corpo e objeto e classificar propriedades gerais e específicas, relacionando matéria e energia.",
    bnccSkills: ["EM13CNT101", "EM13CNT301", "EM13CNT307"],
    topics: [
      { id: "qg27-m02-t01", title: "Matéria, corpo e objeto", objective: "Distinguir conceitos por meio de exemplos e critérios.", curiosity: "Um mesmo material pode formar objetos com funções e formatos muito diferentes.", everydayApplication: "Uma garrafa, uma panela e uma janela podem ser feitas de materiais com propriedades distintas.", activity: "Classifique dez itens da sala como matéria, corpo e objeto, explicando o critério." },
      { id: "qg27-m02-t02", title: "Propriedades gerais e específicas", objective: "Comparar massa, volume, densidade, temperatura e outras propriedades.", curiosity: "A densidade ajuda a explicar por que alguns materiais flutuam em determinados líquidos.", everydayApplication: "A escolha de materiais para embalagens, construções e utensílios considera propriedades específicas.", activity: "Compare a massa e o volume de objetos diferentes e discuta o que a densidade revela." },
      { id: "qg27-m02-t03", title: "Matéria, energia e transformações", objective: "Reconhecer transferências e transformações de energia em sistemas materiais.", curiosity: "Energia pode mudar de forma sem deixar de obedecer aos princípios de conservação.", everydayApplication: "Aquecedores, geladeiras e lâmpadas envolvem transferências e conversões de energia.", activity: "Desenhe o fluxo de energia em um aparelho doméstico e identifique as transformações." },
    ],
    assessment: "Mapa conceitual e resolução de situações-problema sobre propriedades da matéria.",
    complementaryMaterial: ["Tabela de propriedades físicas", "Roteiro de densidade", "Simulação de transferência de energia"],
  },
  {
    id: "qg27-m03", order: 3, title: "Estados físicos, transformações e sistemas materiais",
    objective: "Explicar estados físicos, mudanças de estado e métodos de separação de misturas com base nas propriedades dos materiais.",
    bnccSkills: ["EM13CNT101", "EM13CNT301", "EM13CNT307"],
    topics: [
      { id: "qg27-m03-t01", title: "Estados físicos e modelo de partículas", objective: "Relacionar organização e movimento das partículas aos estados físicos.", curiosity: "No estado gasoso, as partículas estão muito mais afastadas, em média, do que nos sólidos.", everydayApplication: "O comportamento da água no gelo, no copo e no vapor aparece em processos domésticos e naturais.", activity: "Crie um modelo visual de partículas para sólido, líquido e gás." },
      { id: "qg27-m03-t02", title: "Mudanças de estado e diagramas", objective: "Interpretar fusão, vaporização, condensação, solidificação e sublimação.", curiosity: "A pressão pode alterar temperaturas de mudança de estado, como ocorre em panelas de pressão.", everydayApplication: "Refrigeração, secagem de roupas e formação de chuva envolvem mudanças de estado.", activity: "Construa um gráfico qualitativo de aquecimento da água e identifique os patamares." },
      { id: "qg27-m03-t03", title: "Substâncias, misturas e separação", objective: "Classificar sistemas e selecionar métodos de separação adequados.", curiosity: "A destilação é usada tanto em laboratórios quanto na produção de bebidas e combustíveis.", everydayApplication: "Tratamento de água, reciclagem e preparo de café usam processos de separação.", activity: "Escolha um método para separar cada mistura apresentada e justifique pela propriedade explorada." },
    ],
    assessment: "Classificação de sistemas materiais e escolha justificada de técnicas de separação.",
    complementaryMaterial: ["Fluxograma de separação de misturas", "Simulador de mudanças de estado", "Experimento de filtração"],
  },
  {
    id: "qg27-m04", order: 4, title: "Estrutura atômica e modelos atômicos",
    objective: "Compreender a evolução dos modelos atômicos e relacionar partículas subatômicas, número atômico, massa e isótopos.",
    bnccSkills: ["EM13CNT201", "EM13CNT301", "EM13CNT303"],
    topics: [
      { id: "qg27-m04-t01", title: "Evolução dos modelos atômicos", objective: "Comparar modelos de Dalton, Thomson, Rutherford e Bohr como representações históricas.", curiosity: "Modelos científicos são aperfeiçoados quando novas evidências surgem.", everydayApplication: "Tecnologias de imagem e materiais dependem de modelos sobre a estrutura da matéria.", activity: "Monte um quadro comparativo dos modelos atômicos e suas evidências." },
      { id: "qg27-m04-t02", title: "Prótons, nêutrons e elétrons", objective: "Identificar cargas, localização e funções das partículas subatômicas.", curiosity: "A maior parte do volume do átomo corresponde à região ocupada pela eletrosfera.", everydayApplication: "A eletricidade e as propriedades dos materiais dependem do comportamento dos elétrons.", activity: "Represente átomos neutros e íons usando cartões de partículas." },
      { id: "qg27-m04-t03", title: "Número atômico, massa e isótopos", objective: "Interpretar Z, A, íons e relações entre átomos isotópicos.", curiosity: "Isótopos de um elemento têm o mesmo número de prótons e diferentes números de nêutrons.", everydayApplication: "Isótopos são usados em exames médicos, datação e pesquisas ambientais.", activity: "Resolva problemas de identificação de prótons, nêutrons e elétrons." },
    ],
    assessment: "Problemas de representação atômica, íons e interpretação de modelos.",
    complementaryMaterial: ["Tabela de partículas subatômicas", "Linha histórica dos modelos", "Simulador de construção de átomos"],
  },
  {
    id: "qg27-m05", order: 5, title: "Tabela periódica e propriedades periódicas",
    objective: "Interpretar a organização da tabela periódica e explicar tendências de propriedades dos elementos.",
    bnccSkills: ["EM13CNT201", "EM13CNT307", "EM13CNT303"],
    topics: [
      { id: "qg27-m05-t01", title: "Organização da tabela periódica", objective: "Localizar elementos por período, grupo e número atômico.", curiosity: "A organização periódica permitiu prever propriedades de elementos ainda não descobertos.", everydayApplication: "A composição de ligas, fertilizantes e componentes eletrônicos orienta-se pelas propriedades dos elementos.", activity: "Localize elementos presentes em objetos e alimentos e identifique seus grupos." },
      { id: "qg27-m05-t02", title: "Famílias e classificação dos elementos", objective: "Diferenciar metais, ametais, semimetais e famílias representativas.", curiosity: "Elementos de uma mesma família apresentam semelhanças químicas importantes.", everydayApplication: "Cobre em fios, alumínio em embalagens e silício em eletrônicos ilustram usos de diferentes elementos.", activity: "Crie cartões de elementos com símbolo, família, propriedades e aplicação." },
      { id: "qg27-m05-t03", title: "Raio atômico, eletronegatividade e energia de ionização", objective: "Comparar tendências periódicas e usá-las para prever comportamentos.", curiosity: "A eletronegatividade ajuda a interpretar como os átomos compartilham elétrons em ligações.", everydayApplication: "Tendências periódicas ajudam a compreender reatividade, corrosão e formação de compostos.", activity: "Ordene conjuntos de elementos segundo tendências periódicas e justifique." },
    ],
    assessment: "Leitura orientada da tabela e resolução de comparações periódicas.",
    complementaryMaterial: ["Tabela periódica interativa", "Cartas de elementos", "Mapa das tendências periódicas"],
  },
  {
    id: "qg27-m06", order: 6, title: "Ligações químicas, geometria e polaridade",
    objective: "Explicar ligações iônicas, covalentes e metálicas e relacioná-las à estrutura e às propriedades das substâncias.",
    bnccSkills: ["EM13CNT201", "EM13CNT307", "EM13CNT301"],
    topics: [
      { id: "qg27-m06-t01", title: "Estabilidade e ligações químicas", objective: "Relacionar elétrons de valência e formação de ligações.", curiosity: "A regra do octeto é um modelo útil, mas existem exceções e estruturas mais complexas.", everydayApplication: "A ligação química influencia dureza, condutividade e solubilidade dos materiais.", activity: "Use diagramas de Lewis para representar moléculas e íons simples." },
      { id: "qg27-m06-t02", title: "Ligações iônica, covalente e metálica", objective: "Comparar modelos de ligação e propriedades resultantes.", curiosity: "Metais conduzem eletricidade porque possuem elétrons deslocalizados.", everydayApplication: "Sal de cozinha, água e fios metálicos ilustram diferentes tipos de ligação.", activity: "Associe amostras e propriedades ao modelo de ligação mais adequado." },
      { id: "qg27-m06-t03", title: "Geometria molecular e polaridade", objective: "Prever geometrias simples e analisar distribuição de cargas.", curiosity: "Uma molécula pode ter ligações polares e ainda ser apolar no conjunto, dependendo da geometria.", everydayApplication: "Polaridade ajuda a explicar mistura de líquidos, limpeza e solubilidade.", activity: "Monte modelos moleculares e compare polaridade e geometria." },
    ],
    assessment: "Representação de Lewis, previsão de geometria e análise de polaridade.",
    complementaryMaterial: ["Modelos moleculares 3D", "Tabela de eletronegatividade", "Experimento de miscibilidade"],
  },
  {
    id: "qg27-m07", order: 7, title: "Funções inorgânicas e aplicações",
    objective: "Reconhecer ácidos, bases, sais e óxidos, interpretar propriedades e relacioná-los a usos e cuidados.",
    bnccSkills: ["EM13CNT104", "EM13CNT301", "EM13CNT307"],
    topics: [
      { id: "qg27-m07-t01", title: "Ácidos e bases", objective: "Identificar características, modelos e indicadores ácido-base.", curiosity: "Indicadores naturais, como o extrato de repolho roxo, mudam de cor conforme o meio.", everydayApplication: "Antiácidos, alimentos e produtos de limpeza apresentam comportamentos ácido-base.", activity: "Investigue indicadores naturais com soluções domésticas seguras e identificadas." },
      { id: "qg27-m07-t02", title: "Sais e óxidos", objective: "Reconhecer fórmulas, nomenclatura básica e reações características.", curiosity: "Óxidos estão presentes em minerais, ferrugem e gases atmosféricos.", everydayApplication: "Sais aparecem em alimentos e fertilizantes; óxidos em pigmentos e materiais de construção.", activity: "Classifique fórmulas e relacione cada função a um uso real." },
      { id: "qg27-m07-t03", title: "pH, neutralização e segurança", objective: "Interpretar escala de pH e compreender neutralização sem misturar produtos perigosos.", curiosity: "A escala de pH é logarítmica: uma unidade representa mudança de dez vezes na concentração de H+.", everydayApplication: "Piscinas, solo agrícola e aquários exigem controle de pH.", activity: "Interprete dados de pH de diferentes contextos e proponha cuidados adequados." },
    ],
    assessment: "Classificação de funções, interpretação de pH e análise de situações de segurança.",
    complementaryMaterial: ["Escala de pH", "Guia de indicadores", "Ficha de segurança e pictogramas"],
  },
  {
    id: "qg27-m08", order: 8, title: "Reações químicas, leis ponderais e estequiometria",
    objective: "Representar reações, balancear equações e aplicar relações quantitativas entre reagentes e produtos.",
    bnccSkills: ["EM13CNT101", "EM13CNT301", "EM13CNT302"],
    topics: [
      { id: "qg27-m08-t01", title: "Evidências e representação das reações", objective: "Reconhecer evidências de transformação química e representar reagentes e produtos.", curiosity: "Mudança de cor isolada não prova necessariamente que ocorreu uma reação química.", everydayApplication: "Combustão, fermentação e corrosão são transformações químicas comuns.", activity: "Analise registros de fenômenos e classifique evidências de reação." },
      { id: "qg27-m08-t02", title: "Leis de conservação e balanceamento", objective: "Aplicar conservação dos átomos no balanceamento de equações.", curiosity: "O balanceamento ajusta coeficientes, não altera as fórmulas das substâncias.", everydayApplication: "Equações balanceadas ajudam a controlar processos industriais e ambientais.", activity: "Balanceie equações simples usando modelos de partículas." },
      { id: "qg27-m08-t03", title: "Mol, massa molar e estequiometria", objective: "Resolver relações entre quantidade de matéria, massa e proporções reacionais.", curiosity: "O mol conecta a escala microscópica de partículas às medidas feitas em laboratório.", everydayApplication: "Dosagens, produção de fertilizantes e controle de processos dependem de proporções.", activity: "Resolva um problema contextualizado de reagente limitante e rendimento." },
    ],
    assessment: "Lista progressiva de balanceamento e cálculos estequiométricos contextualizados.",
    complementaryMaterial: ["Calculadora de mol", "Roteiro de balanceamento", "Problemas de rendimento"],
  },
  {
    id: "qg27-m09", order: 9, title: "Soluções, solubilidade e propriedades coligativas",
    objective: "Caracterizar soluções, calcular concentrações e explicar fatores que influenciam solubilidade e propriedades coligativas.",
    bnccSkills: ["EM13CNT101", "EM13CNT301", "EM13CNT307"],
    topics: [
      { id: "qg27-m09-t01", title: "Soluções e solubilidade", objective: "Diferenciar soluto, solvente, solução saturada e insaturada.", curiosity: "A solubilidade depende da natureza das substâncias e das condições do sistema.", everydayApplication: "Açúcar em bebidas, salmoura e preparo de medicamentos envolvem soluções.", activity: "Compare a dissolução de um soluto em diferentes condições controladas." },
      { id: "qg27-m09-t02", title: "Concentração comum, molaridade e diluição", objective: "Calcular e interpretar concentrações em diferentes unidades.", curiosity: "Diluir aumenta o volume da solução e reduz a concentração, sem alterar a quantidade de soluto transferida.", everydayApplication: "Rótulos de produtos, soro e soluções de laboratório informam concentrações.", activity: "Resolva cálculos de preparo e diluição com unidades explícitas." },
      { id: "qg27-m09-t03", title: "Propriedades coligativas", objective: "Relacionar propriedades de soluções à quantidade de partículas dissolvidas.", curiosity: "O sal usado em estradas geladas altera a temperatura de congelamento da água.", everydayApplication: "Anticongelantes e conservação de alimentos exploram efeitos coligativos.", activity: "Explique por que adicionar soluto pode alterar congelamento e ebulição." },
    ],
    assessment: "Cálculos de concentração e interpretação de fenômenos coligativos.",
    complementaryMaterial: ["Tabela de unidades de concentração", "Simulador de diluição", "Experimento de solubilidade"],
  },
  {
    id: "qg27-m10", order: 10, title: "Gases e transformações gasosas",
    objective: "Interpretar variáveis de estado e aplicar modelos e leis dos gases em situações contextualizadas.",
    bnccSkills: ["EM13CNT101", "EM13CNT102", "EM13CNT301"],
    topics: [
      { id: "qg27-m10-t01", title: "Variáveis de estado e modelo cinético", objective: "Relacionar pressão, volume, temperatura e quantidade de gás.", curiosity: "A pressão atmosférica diminui com a altitude porque a coluna de ar acima fica menor.", everydayApplication: "Pneus, balões, mergulho e respiração envolvem comportamento dos gases.", activity: "Identifique variáveis de estado em situações cotidianas." },
      { id: "qg27-m10-t02", title: "Leis de Boyle, Charles e Gay-Lussac", objective: "Analisar relações entre variáveis em transformações gasosas.", curiosity: "Manter a temperatura constante é uma condição importante para aplicar a lei de Boyle.", everydayApplication: "Seringas e recipientes aquecidos ajudam a visualizar relações entre pressão e volume.", activity: "Interprete gráficos e resolva problemas de transformações gasosas." },
      { id: "qg27-m10-t03", title: "Equação geral e gás ideal", objective: "Aplicar a equação de estado e reconhecer limites do modelo ideal.", curiosity: "Gases reais podem se afastar do comportamento ideal, especialmente em alta pressão e baixa temperatura.", everydayApplication: "Cilindros, processos industriais e meteorologia exigem modelos de gases.", activity: "Resolva um estudo de caso com unidades e conversões de temperatura." },
    ],
    assessment: "Interpretação de gráficos e resolução de problemas com gases.",
    complementaryMaterial: ["Simulador de gases", "Tabela de conversões", "Roteiro de análise de pressão"],
  },
  {
    id: "qg27-m11", order: 11, title: "Termoquímica e energia nas reações",
    objective: "Analisar trocas de energia em processos físicos e químicos, interpretar entalpia e aplicar cálculos termoquímicos.",
    bnccSkills: ["EM13CNT101", "EM13CNT102", "EM13CNT103"],
    topics: [
      { id: "qg27-m11-t01", title: "Calor, temperatura e energia interna", objective: "Diferenciar calor e temperatura e descrever transferências de energia.", curiosity: "Calor é energia em trânsito devido a uma diferença de temperatura.", everydayApplication: "Isolamento térmico, panelas e climatização envolvem transferência de calor.", activity: "Compare materiais isolantes e condutores usando dados ou simulação." },
      { id: "qg27-m11-t02", title: "Processos endotérmicos e exotérmicos", objective: "Interpretar sinais de variação de entalpia e diagramas energéticos.", curiosity: "Uma reação exotérmica libera energia para o ambiente, mas isso não significa que sempre ocorre rapidamente.", everydayApplication: "Combustíveis, bolsas térmicas e reações de neutralização envolvem trocas de energia.", activity: "Classifique processos e desenhe diagramas de energia." },
      { id: "qg27-m11-t03", title: "Calorimetria e Lei de Hess", objective: "Resolver problemas de calorimetria e combinar equações termoquímicas.", curiosity: "A Lei de Hess decorre do fato de a entalpia ser uma função de estado.", everydayApplication: "Balanços energéticos ajudam a comparar combustíveis e processos.", activity: "Resolva um problema de calorimetria com dados fornecidos e análise de unidades." },
    ],
    assessment: "Problemas de calorimetria, diagramas energéticos e Lei de Hess.",
    complementaryMaterial: ["Simulador de calorimetria", "Tabela de entalpias", "Mapa de processos energéticos"],
  },
  {
    id: "qg27-m12", order: 12, title: "Cinética e equilíbrio químico",
    objective: "Explicar fatores que influenciam a velocidade das reações e analisar sistemas em equilíbrio químico.",
    bnccSkills: ["EM13CNT101", "EM13CNT301", "EM13CNT302"],
    topics: [
      { id: "qg27-m12-t01", title: "Velocidade das reações", objective: "Interpretar velocidade média e fatores que alteram a rapidez das reações.", curiosity: "Catalisadores oferecem caminhos reacionais alternativos e não são consumidos globalmente.", everydayApplication: "Conservação de alimentos, catalisadores automotivos e enzimas envolvem cinética.", activity: "Planeje uma investigação sobre temperatura ou superfície de contato e velocidade." },
      { id: "qg27-m12-t02", title: "Teoria das colisões e energia de ativação", objective: "Relacionar colisões efetivas, orientação e energia de ativação.", curiosity: "Nem toda colisão entre partículas produz reação química.", everydayApplication: "Refrigeração reduz a velocidade de muitos processos de degradação.", activity: "Use diagramas para explicar o efeito de temperatura e catalisador." },
      { id: "qg27-m12-t03", title: "Equilíbrio químico e princípio de Le Chatelier", objective: "Interpretar equilíbrio dinâmico e prever respostas a perturbações.", curiosity: "No equilíbrio dinâmico, as reações direta e inversa continuam ocorrendo.", everydayApplication: "Produção industrial de substâncias depende do controle de condições de equilíbrio.", activity: "Preveja o deslocamento de equilíbrios em cenários com mudanças de concentração, pressão e temperatura." },
    ],
    assessment: "Interpretação de gráficos cinéticos e previsões qualitativas de equilíbrio.",
    complementaryMaterial: ["Simulador de colisões", "Gráficos de velocidade", "Estudos de equilíbrio industrial"],
  },
  {
    id: "qg27-m13", order: 13, title: "Oxirredução e eletroquímica",
    objective: "Identificar transferência de elétrons, determinar números de oxidação e explicar pilhas, eletrólise e corrosão.",
    bnccSkills: ["EM13CNT101", "EM13CNT106", "EM13CNT301"],
    topics: [
      { id: "qg27-m13-t01", title: "Número de oxidação e reações redox", objective: "Determinar NOX e reconhecer oxidação e redução.", curiosity: "Oxidação e redução sempre ocorrem em conjunto, com transferência de elétrons.", everydayApplication: "Ferrugem, metabolismo e funcionamento de baterias envolvem reações redox.", activity: "Determine NOX em compostos e identifique espécies oxidadas e reduzidas." },
      { id: "qg27-m13-t02", title: "Pilhas e potencial eletroquímico", objective: "Explicar conversão de energia química em elétrica em células galvânicas.", curiosity: "A diferença de potencial depende das semirreações e das condições do sistema.", everydayApplication: "Pilhas e baterias alimentam celulares, controles e veículos.", activity: "Desenhe uma pilha, identifique ânodo, cátodo e fluxo de elétrons." },
      { id: "qg27-m13-t03", title: "Eletrólise, corrosão e proteção", objective: "Analisar processos eletrolíticos e estratégias de prevenção da corrosão.", curiosity: "A galvanização protege metais ao aplicar uma camada que reduz a corrosão.", everydayApplication: "Revestimentos metálicos, reciclagem e tratamento de superfícies usam eletroquímica.", activity: "Compare estratégias de proteção contra corrosão em diferentes ambientes." },
    ],
    assessment: "Identificação de NOX, esquemas de pilhas e interpretação de processos eletrolíticos.",
    complementaryMaterial: ["Modelo de pilha", "Tabela de potenciais padrão", "Estudo de corrosão"],
  },
  {
    id: "qg27-m14", order: 14, title: "Química nuclear, ambiental e sustentabilidade",
    objective: "Compreender fenômenos nucleares e avaliar impactos, riscos e soluções químicas em contextos ambientais e tecnológicos.",
    bnccSkills: ["EM13CNT103", "EM13CNT104", "EM13CNT105", "EM13CNT106", "EM13CNT309"],
    topics: [
      { id: "qg27-m14-t01", title: "Radioatividade e transformações nucleares", objective: "Diferenciar fenômenos nucleares e interpretar aplicações e cuidados.", curiosity: "Radioisótopos podem ser utilizados em diagnóstico e tratamento, sob controle especializado.", everydayApplication: "Medicina nuclear, pesquisa e controle industrial utilizam radiações de forma regulamentada.", activity: "Analise um texto informativo sobre aplicação médica e identifique benefícios e medidas de proteção." },
      { id: "qg27-m14-t02", title: "Química ambiental e ciclos da matéria", objective: "Relacionar processos químicos a ciclos naturais, poluição e tratamento ambiental.", curiosity: "A química da atmosfera e dos oceanos está conectada por ciclos globais da matéria.", everydayApplication: "Tratamento de água, qualidade do ar e manejo de resíduos dependem de processos químicos.", activity: "Elabore um mapa de fontes, transformações e impactos de um poluente local." },
      { id: "qg27-m14-t03", title: "Materiais, consumo e sustentabilidade", objective: "Avaliar escolhas tecnológicas considerando ciclo de vida, eficiência e impactos.", curiosity: "Reciclar é importante, mas reduzir o consumo e prolongar a vida útil também diminuem impactos.", everydayApplication: "Baterias, plásticos, embalagens e fertilizantes exigem decisões responsáveis de produção e descarte.", activity: "Proponha uma intervenção escolar para reduzir resíduos e defina como medir resultados." },
    ],
    assessment: "Projeto de investigação socioambiental, comunicação científica e avaliação de soluções.",
    complementaryMaterial: ["Infográfico de ciclos biogeoquímicos", "Guia de descarte responsável", "Projeto de sustentabilidade escolar"],
  },
];

export const QUIMICA_GERAL_2027_RESOURCE_TEMPLATES = [
  { id: "texto", title: "Texto de estudo", fields: ["ideia principal", "definição formal", "explicação passo a passo", "exemplo resolvido", "síntese"] },
  { id: "imagem", title: "Imagem ou infográfico", fields: ["título", "imagem", "legenda", "fonte", "pergunta de interpretação"] },
  { id: "video", title: "Vídeo ou animação", fields: ["título", "URL", "duração", "objetivo de visualização", "pergunta de verificação"] },
  { id: "atividade", title: "Atividade investigativa", fields: ["problema", "hipótese", "materiais", "procedimento seguro", "observações", "conclusão"] },
  { id: "quiz", title: "Questionário", fields: ["enunciado", "alternativas", "resposta correta", "comentário pedagógico", "habilidade BNCC", "nível de dificuldade"] },
  { id: "jogo", title: "Desafio ou jogo", fields: ["missão", "regras", "etapas", "pontuação", "feedback", "recompensa pedagógica"] },
  { id: "revisao", title: "Revisão e avaliação", fields: ["objetivos avaliados", "questões", "gabarito comentado", "autoavaliação", "retomada sugerida"] },
] as const;

export function validateQuimicaGeral2027Structure() {
  const ids = QUIMICA_GERAL_2027.flatMap(module => [module.id, ...module.topics.map(topic => topic.id)]);
  return {
    moduleCount: QUIMICA_GERAL_2027.length,
    topicCount: QUIMICA_GERAL_2027.reduce((sum, module) => sum + module.topics.length, 0),
    uniqueIds: new Set(ids).size === ids.length,
    orderedModules: QUIMICA_GERAL_2027.every((module, index) => module.order === index + 1),
    allTopicsHaveLearningElements: QUIMICA_GERAL_2027.every(module => module.topics.every(topic =>
      !!topic.objective && !!topic.curiosity && !!topic.everydayApplication && !!topic.activity)),
  };
}
