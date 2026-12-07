import type { ChemistryEra } from "./chemistryEras";

export type EraStory = {
  when: string;
  story: string;
  impact: string;
  improvements: string;
  curiosity: string;
};

export type EraTool = {
  id: string;
  name: string;
  icon: string;
  description: string;
  action: string;
  observation: string;
  model: "torch" | "axe" | "pick" | "sword" | "vessel" | "book" | "lens" | "balance" | "cards" | "tube" | "magnet" | "detector";
};

export const ERA_STORIES: Record<string, EraStory> = {
  fogo: {
    when: "Há vestígios antigos de uso do fogo, mas seu uso habitual se firmou há cerca de 400 mil anos.",
    story: "Grupos humanos aprenderam a conservar brasas e, depois, a produzir fogo por atrito ou por faíscas. Galhos serviam de combustível, o capim seco ajudava a iniciar a chama e pedras como o sílex podiam produzir faíscas ao serem golpeadas.",
    impact: "O fogo deu calor, iluminou a noite, afastou animais e permitiu cozinhar. Os alimentos ficaram mais seguros e fáceis de digerir, e as pessoas puderam viver em lugares mais frios.",
    improvements: "Das brasas transportadas às lareiras, fornos, lamparinas e tochas, cada técnica tornou o calor e a luz mais controláveis.",
    curiosity: "Uma tocha não acende só porque tem um galho: ela precisa de uma fonte de calor ou faísca, combustível e oxigênio.",
  },
  cobre: {
    when: "O cobre nativo já era usado há mais de 9 mil anos; a metalurgia em fornos se desenvolveu milênios depois.",
    story: "Pessoas observaram que certas pedras tinham veios metálicos. Primeiro martelaram o cobre encontrado na natureza; depois aprenderam a aquecer minérios e a moldar o metal.",
    impact: "Contas, agulhas, cinzéis e machados ficaram mais resistentes e puderam ser reparados ou derretidos para ganhar nova forma.",
    improvements: "Fornos melhores, moldes e o controle da temperatura prepararam o caminho para a produção de ligas metálicas.",
    curiosity: "O símbolo Cu vem de cuprum, nome latino associado à ilha de Chipre, importante fonte de cobre no mundo antigo.",
  },
  bronze: {
    when: "A produção de bronze se espalhou por diferentes regiões a partir de aproximadamente 3.500 a.C.",
    story: "Ao combinar cobre com estanho, artesãos obtiveram uma liga mais dura que o cobre puro. A receita exigia conhecer os materiais, as proporções e o aquecimento.",
    impact: "Ferramentas, armas, vasos e peças agrícolas mais duráveis mudaram o trabalho, o comércio e a organização das comunidades.",
    improvements: "Moldes fechados e peças com formas padronizadas aumentaram a qualidade e a variedade dos objetos produzidos.",
    curiosity: "Bronze não é um elemento: é uma mistura chamada liga metálica, geralmente formada principalmente por cobre e estanho.",
  },
  ferro: {
    when: "A metalurgia do ferro se ampliou em várias regiões a partir de cerca de 1.200 a.C.",
    story: "O ferro exigia fornos mais eficientes e técnicas diferentes das usadas com o cobre. O fole ajudava a levar mais ar ao carvão e a elevar a temperatura.",
    impact: "Como os minérios de ferro eram relativamente abundantes, arados, foices e outras ferramentas puderam ser produzidos em maior quantidade.",
    improvements: "A forja, a têmpera e, muito depois, a produção do aço permitiram controlar dureza e resistência.",
    curiosity: "O aço também não é um elemento: é principalmente ferro com uma pequena quantidade controlada de carbono.",
  },
  destilacao: {
    when: "Técnicas de destilação foram desenvolvidas por diferentes culturas e ganharam aparelhos mais elaborados nos primeiros séculos.",
    story: "Ao aquecer uma mistura, parte dela vaporizava. Quando esse vapor encontrava uma superfície fria, condensava e podia ser recolhido separadamente.",
    impact: "A destilação ajudou a purificar água, preparar perfumes e essências e separar líquidos com diferentes temperaturas de ebulição.",
    improvements: "Alambiques, condensadores e o controle da temperatura tornaram a separação mais eficiente e segura.",
    curiosity: "Destilar não destrói a água: ela muda de líquido para vapor e volta ao estado líquido ao resfriar.",
  },
  polvora: {
    when: "Registros chineses do século IX descrevem misturas precursoras da pólvora.",
    story: "Alquimistas chineses misturaram salitre, enxofre e materiais carbonosos durante suas investigações. A combinação revelou uma reação muito rápida, com grande liberação de gases e calor.",
    impact: "A descoberta transformou fogos de artifício, mineração e guerra, mostrando a importância de registrar proporções e riscos.",
    improvements: "O estudo químico posterior substituiu tentativas perigosas por medidas, normas de segurança e controle de reações.",
    curiosity: "Nesta aventura a pólvora é apenas um tema histórico: nunca tente reproduzir essa mistura fora de uma orientação profissional.",
  },
  alquimia: {
    when: "Entre os séculos XII e XV, textos e práticas de alquimia circularam amplamente pela Europa e pelo mundo islâmico.",
    story: "Alquimistas aqueciam, dissolviam, destilavam e purificavam substâncias enquanto buscavam transformações materiais. Muitas interpretações eram místicas, mas as técnicas deixaram um legado prático.",
    impact: "Vidrarias, cadinhos, registros e procedimentos de purificação ajudaram a formar o laboratório químico.",
    improvements: "A comunicação dos resultados e a repetição dos experimentos tornaram as investigações cada vez mais verificáveis.",
    curiosity: "A palavra álgebra e a palavra alquimia guardam influências históricas do árabe, língua importante na transmissão do conhecimento científico medieval.",
  },
  boyle: {
    when: "Robert Boyle publicou O Químico Cético em 1661.",
    story: "Boyle criticou explicações baseadas apenas na tradição e defendeu experimentos cuidadosos. Discutiu elementos como substâncias que não podiam ser decompostas pelos métodos então disponíveis.",
    impact: "A química ganhou força como ciência experimental, com hipóteses avaliadas por evidências e não por autoridade.",
    improvements: "Balanças, vidrarias e descrições detalhadas permitiram comparar resultados entre investigadores.",
    curiosity: "O conceito de elemento continuou mudando depois de Boyle; a ciência revisa ideias quando surgem novas evidências.",
  },
  oxigenio: {
    when: "Carl Scheele e Joseph Priestley obtiveram oxigênio independentemente no início da década de 1770; Priestley publicou seus experimentos de 1774.",
    story: "Experimentos com gases mostraram que uma parte do ar sustentava melhor a combustão e a respiração. Lavoisier depois explicou seu papel nas reações de oxidação.",
    impact: "A antiga teoria do flogístico perdeu espaço, e a combustão passou a ser compreendida como uma reação química.",
    improvements: "Campânulas, coleta de gases e medidas quantitativas tornaram possível estudar substâncias invisíveis.",
    curiosity: "O ar não é oxigênio puro: cerca de 21% do ar seco ao nível do mar é oxigênio e a maior parte é nitrogênio.",
  },
  lavoisier: {
    when: "Em 1789, Lavoisier organizou em sua obra ideias e medidas que marcaram a Revolução Química.",
    story: "Com balanças e recipientes fechados, Lavoisier comparou a massa antes e depois das reações estudadas. A massa total permanecia constante quando nada entrava nem saía.",
    impact: "A conservação da massa tornou-se uma base para equacionar reações e prever quantidades de reagentes e produtos.",
    improvements: "Medidas mais precisas e a linguagem química sistemática facilitaram a reprodução dos experimentos.",
    curiosity: "Ao queimar uma vela aberta, parte dos produtos se espalha pelo ar; por isso a massa visível parece desaparecer.",
  },
  dalton: {
    when: "John Dalton apresentou sua teoria atômica no início do século XIX, com a obra publicada em 1808.",
    story: "As proporções fixas e múltiplas observadas nas reações levaram Dalton a imaginar elementos formados por átomos com massas características.",
    impact: "O modelo explicou por que substâncias se combinam em proporções definidas e deu uma representação para as reações.",
    improvements: "Modelos posteriores acrescentaram elétrons, núcleo e orbitais; a esfera maciça foi útil, mas não era a imagem completa.",
    curiosity: "Modelos são representações úteis, não fotografias: Dalton não viu bolinhas, ele inferiu átomos a partir de medidas.",
  },
  ureia: {
    when: "Friedrich Wöhler relatou a síntese da ureia em 1828.",
    story: "Ao aquecer cianato de amônio, Wöhler obteve ureia, uma substância conhecida de organismos vivos. O resultado contrariou a ideia de que ela só poderia surgir por uma força vital.",
    impact: "A química orgânica passou a investigar e produzir compostos presentes nos seres vivos em laboratório.",
    improvements: "A síntese orgânica evoluiu para medicamentos, corantes, polímeros e muitos outros materiais.",
    curiosity: "Orgânico, em química, não significa natural ou livre de agrotóxicos: o termo se refere principalmente a compostos do carbono.",
  },
  periodica: {
    when: "Dmitri Mendeleev publicou uma versão marcante de sua tabela periódica em 1869.",
    story: "Mendeleev organizou elementos por propriedades e massas atômicas. Deixou lacunas e previu características de elementos ainda desconhecidos, como o gálio.",
    impact: "A tabela passou a reunir padrões de comportamento químico e a orientar previsões, em vez de ser apenas uma lista.",
    improvements: "A descoberta dos números atômicos e os modelos eletrônicos explicaram a organização em períodos e grupos.",
    curiosity: "O gálio foi descoberto em 1875 e tinha propriedades próximas das previstas por Mendeleev para o chamado eka-alumínio.",
  },
  eletron: {
    when: "J. J. Thomson apresentou em 1897 experimentos decisivos sobre partículas nos raios catódicos.",
    story: "Um feixe em um tubo sob baixa pressão era desviado por campos elétricos e magnéticos. As medidas indicaram partículas negativas presentes em diferentes materiais.",
    impact: "O átomo deixou de ser imaginado como indivisível e passou a ter estrutura interna nos modelos científicos.",
    improvements: "Tubos de raios catódicos impulsionaram pesquisas que levaram a televisores antigos, osciloscópios e novas tecnologias de vácuo.",
    curiosity: "A luz que aparecia em algumas telas antigas vinha da interação dos elétrons com um material fosforescente.",
  },
  nucleo: {
    when: "Ernest Rutherford propôs o modelo nuclear em 1911, interpretando experimentos de sua equipe.",
    story: "Partículas alfa atravessaram uma lâmina finíssima de ouro. A maioria passou quase sem desvio, mas algumas voltaram ou mudaram muito de direção.",
    impact: "Os resultados indicaram um núcleo muito pequeno, denso e positivo, com grande parte do átomo ocupada por espaço vazio.",
    improvements: "Bohr e, depois, a mecânica quântica aperfeiçoaram a descrição dos elétrons e da energia no átomo.",
    curiosity: "A lâmina precisava ser extremamente fina para que as partículas alfa pudessem atravessá-la e revelar os desvios.",
  },
};

export const ERA_TOOLS: Record<string, EraTool> = {
  fogo: { id: "tocha-galho", name: "Tocha de galho", icon: "🔦", description: "Um galho com material seco na ponta para levar a luz da fogueira.", action: "Acender na fogueira", observation: "A tocha ilumina o caminho, aquece e afasta predadores enquanto tiver combustível.", model: "torch" },
  cobre: { id: "machado-cobre", name: "Machado de cobre", icon: "🪓", description: "Cabo de madeira e lâmina de cobre moldada.", action: "Cortar árvores", observation: "Com o machado equipado, chegue perto de uma árvore e golpeie (tecla E ou botão Golpear) 3 vezes: ela cai e rende 2 galhos.", model: "axe" },
  bronze: { id: "picareta-bronze", name: "Picareta de bronze", icon: "⛏️", description: "Uma ferramenta resistente para trabalhar pedras e minérios.", action: "Procurar minérios", observation: "Com a picareta equipada, pedras, metais e cristais precisam de menos golpes para serem garimpados.", model: "pick" },
  ferro: { id: "espada-ferro", name: "Espada de ferro", icon: "🗡️", description: "Uma lâmina forjada para defesa durante a exploração.", action: "Empunhar para defesa", observation: "Com a espada equipada, os predadores mantêm distância mesmo fora da luz.", model: "sword" },
  destilacao: { id: "alambique-campo", name: "Alambique", icon: "⚗️", description: "Recipiente aquecido, serpentina e frasco para recolher o condensado.", action: "Observar a destilação", observation: "No alambique, o vapor resfria e volta ao estado líquido no recipiente de coleta.", model: "vessel" },
  polvora: { id: "almofariz", name: "Almofariz e pistilo", icon: "🥣", description: "Utensílios históricos para estudar texturas e misturas sem acender os materiais.", action: "Examinar os materiais", observation: "O almofariz permite observar partículas e texturas; misturas energéticas nunca devem ser acesas neste experimento.", model: "vessel" },
  alquimia: { id: "cadinho-purificacao", name: "Cadinho de purificação", icon: "🏺", description: "Recipiente resistente ao calor usado para aquecer pequenas amostras.", action: "Aquecer uma amostra", observation: "O cadinho segura a amostra enquanto o calor ajuda a separar ou transformar substâncias.", model: "vessel" },
  boyle: { id: "vidraria-experimental", name: "Vidraria experimental", icon: "🧪", description: "Frascos para testar hipóteses e registrar evidências.", action: "Testar uma hipótese", observation: "O experimento organizado compara o que se esperava com o que realmente aconteceu.", model: "vessel" },
  oxigenio: { id: "lente-oxigenio", name: "Lente de investigação", icon: "🔍", description: "Lente e campânula para observar os experimentos com gases.", action: "Observar o gás", observation: "A lente amplia os detalhes do aparelho; o gás continua invisível, mas seus efeitos podem ser medidos.", model: "lens" },
  lavoisier: { id: "balanca-precisao", name: "Balança de precisão", icon: "⚖️", description: "Instrumento para comparar massas antes e depois de uma reação.", action: "Medir a massa", observation: "Em um sistema fechado, os dois pratos indicam a conservação da massa total.", model: "balance" },
  dalton: { id: "esferas-dalton", name: "Modelo de esferas", icon: "⚪", description: "Esferas de diferentes massas para representar os átomos de Dalton.", action: "Montar o modelo", observation: "As esferas representam átomos diferentes e ajudam a visualizar proporções de combinação.", model: "book" },
  ureia: { id: "frasco-sintese", name: "Frasco de síntese", icon: "🧪", description: "Frasco para acompanhar a formação e a cristalização da ureia.", action: "Observar os cristais", observation: "Ao resfriar a solução, cristais de ureia podem se formar e ser separados.", model: "vessel" },
  periodica: { id: "cartas-elementos", name: "Cartas dos elementos", icon: "🃏", description: "Cartas com símbolos, massas e propriedades para organizar os elementos.", action: "Organizar as cartas", observation: "As cartas formam períodos e grupos, deixando espaços para elementos ainda desconhecidos.", model: "cards" },
  eletron: { id: "tubo-catodico", name: "Tubo de raios catódicos", icon: "💡", description: "Tubo de baixa pressão para observar o desvio do feixe de elétrons.", action: "Ligar o tubo", observation: "O feixe muda de direção na presença de campos elétricos e magnéticos.", model: "tube" },
  nucleo: { id: "detector-alfa", name: "Detector de partículas", icon: "📟", description: "Detector para registrar a direção das partículas alfa após atravessarem a lâmina.", action: "Registrar os desvios", observation: "Pequenos pontos no detector revelam que poucas partículas sofrem desvios muito grandes.", model: "detector" },
};

export function eraStory(era: ChemistryEra | string): EraStory {
  const id = typeof era === "string" ? era : era.id;
  const story = ERA_STORIES[id];
  if (!story) throw new Error(`História não cadastrada para a era ${id}`);
  return story;
}

export function eraTool(era: ChemistryEra | string): EraTool {
  const id = typeof era === "string" ? era : era.id;
  const tool = ERA_TOOLS[id];
  if (!tool) throw new Error(`Ferramenta não cadastrada para a era ${id}`);
  return tool;
}
