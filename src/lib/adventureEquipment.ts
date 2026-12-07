export type EquipmentPart = { id: string; name: string; role: string };
export type EquipmentMilestone = {
  id: string;
  name: string;
  date: string;
  year: number;
  symbols: string[];
  kind: "vessel" | "solar" | "xray" | "chip" | "battery" | "wire" | "history";
  history: string;
  variations: { date: string; name: string; detail: string }[];
  parts: EquipmentPart[];
  distractors: EquipmentPart[];
  result: string;
  source?: { label: string; url: string };
};

const part = (id: string, name: string, role: string): EquipmentPart => ({ id, name, role });
const wrong = (id: string, name: string): EquipmentPart => part(id, name, "Não participa deste modelo.");
const schott = { label: "História do vidro · SCHOTT", url: "https://www.schott.com/en-us/about-us/company/history/innovation-history" };

/** Datas são marcos da aplicação, não novas datas de descoberta dos elementos.
 * Montagens são modelos conceituais; radiação e armas têm somente registros históricos. */
export const EQUIPMENT_MILESTONES: EquipmentMilestone[] = [
  {
    id: "espelho-metalico", name: "Espelho metálico", date: "Antiguidade", year: -2000, symbols: ["Cu", "Sn"], kind: "wire",
    history: "Superfícies de bronze polido refletiam a luz muito antes dos espelhos de vidro modernos.",
    variations: [{ date: "Antiguidade", name: "Bronze polido", detail: "Cobre e estanho formam uma liga que pode ser polida." }, { date: "1835", name: "Espelho prateado", detail: "Justus von Liebig desenvolveu um processo de deposição de prata sobre vidro." }],
    parts: [part("liga", "Disco de bronze", "A liga fornece a superfície refletora."), part("polimento", "Superfície polida", "Uma superfície regular melhora a reflexão."), part("apoio", "Suporte", "Sustenta o espelho.")],
    distractors: [wrong("carvao", "Carvão poroso"), wrong("folha", "Folha vegetal")], result: "A luz é refletida pelo metal. Trata-se de um fenômeno físico, não de uma reação química.",
  },
  {
    id: "vidro-silica", name: "Recipiente de vidro", date: "c. 1500 a.C.", year: -1500, symbols: ["Si", "O", "Na", "Ca"], kind: "vessel",
    history: "O vidro existia muito antes de o silício ser isolado em 1824. Sílica e outros compostos formam uma rede vítrea; vidro não é silício metálico.",
    variations: [{ date: "c. 1500 a.C.", name: "Vasos de vidro", detail: "A fabricação de recipientes se difundiu no Egito e na Mesopotâmia." }, { date: "séc. I a.C.", name: "Vidro soprado", detail: "O sopro ampliou a variedade de recipientes." }, { date: "1959", name: "Vidro float", detail: "O processo industrial produz chapas planas de espessura uniforme." }],
    parts: [part("silica", "Rede de sílica", "Si e O são a base da estrutura."), part("modificadores", "Compostos de sódio e cálcio", "Modificam a rede e as propriedades do vidro."), part("forma", "Molde do recipiente", "Representa a forma final do objeto.")],
    distractors: [wrong("silicio-metal", "Chip de silício"), wrong("cobre", "Bobina de cobre")], result: "O modelo mostra um vidro sodocálcico, usado em garrafas e janelas. A montagem não simula um forno real.",
  },
  {
    id: "lente-optica", name: "Lente de vidro", date: "c. 1286", year: 1286, symbols: ["Si", "O"], kind: "vessel",
    history: "Os primeiros óculos europeus combinaram lentes de vidro e armações para corrigir a visão.",
    variations: [{ date: "c. 1286", name: "Óculos", detail: "Lentes convergentes ajudavam a leitura." }, { date: "1608", name: "Telescópio", detail: "Conjuntos de lentes ampliaram a observação de objetos distantes." }, { date: "1970", name: "Fibra óptica de baixa perda", detail: "Vidro de alta pureza permitiu transmitir luz por grandes distâncias." }],
    parts: [part("lente", "Vidro curvo", "Refrata a luz."), part("aro", "Armação", "Mantém a lente posicionada."), part("luz", "Feixe de luz", "Revela a mudança de direção da luz.")], distractors: [wrong("pilha", "Pilha elétrica"), wrong("ima", "Ímã")], result: "A refração muda a direção da luz ao atravessar a lente. A composição e a geometria alteram o comportamento óptico.",
  },
  {
    id: "grafite", name: "Lápis de grafite", date: "1795", year: 1795, symbols: ["C"], kind: "wire",
    history: "Nicolas-Jacques Conté combinou grafite e argila para produzir minas com diferentes durezas. A mina do lápis não é chumbo.",
    variations: [{ date: "1795", name: "Grafite e argila", detail: "A proporção dos materiais modifica a dureza." }, { date: "1954", name: "Diamante sintético", detail: "Outra estrutura do carbono, muito dura, foi produzida de forma reprodutível." }, { date: "2004", name: "Grafeno isolado", detail: "Uma camada de átomos de carbono abriu novas pesquisas em materiais." }],
    parts: [part("mina", "Grafite", "Suas camadas deixam marcas no papel."), part("argila", "Argila", "Ajusta a dureza da mina."), part("madeira", "Corpo de madeira", "Protege a mina.")], distractors: [wrong("chumbo", "Chumbo"), wrong("sal", "Sal de cozinha")], result: "Grafite, diamante e grafeno são formas estruturais do carbono. A estrutura explica propriedades diferentes do mesmo elemento.",
  },
  {
    id: "pilha-volta", name: "Pilha de Volta", date: "1800", year: 1800, symbols: ["Cu", "Zn"], kind: "battery",
    history: "Alessandro Volta mostrou que metais diferentes e um eletrólito podiam fornecer corrente elétrica contínua.",
    variations: [{ date: "1800", name: "Pilha empilhada", detail: "Discos metálicos alternados formaram as primeiras pilhas." }, { date: "1836", name: "Pilha de Daniell", detail: "O sistema cobre-zinco forneceu corrente mais estável." }],
    parts: [part("cu", "Eletrodo de cobre", "Representa um dos eletrodos."), part("zn", "Eletrodo de zinco", "Representa o metal que se oxida no modelo."), part("ele", "Separador com eletrólito", "Permite o transporte de íons.")], distractors: [wrong("vidro", "Lente de vidro"), wrong("madeira", "Madeira seca")], result: "Uma reação de oxirredução transforma energia química em elétrica. Este é um modelo de associação, sem manuseio de eletrólitos reais.",
  },
  {
    id: "motor-cobre", name: "Motor elétrico", date: "1821", year: 1821, symbols: ["Cu", "Fe"], kind: "wire",
    history: "Michael Faraday demonstrou rotação eletromagnética em 1821, um marco no desenvolvimento de motores.",
    variations: [{ date: "1821", name: "Rotação eletromagnética", detail: "Corrente e campo magnético produzem movimento." }, { date: "1888", name: "Motor de indução", detail: "Campos magnéticos variáveis passaram a movimentar máquinas industriais." }],
    parts: [part("bobina", "Bobina de cobre", "Conduz a corrente."), part("campo", "Ímã", "Produz o campo magnético."), part("eixo", "Eixo de ferro", "Representa a parte móvel.")], distractors: [wrong("areia", "Areia"), wrong("lente", "Lente")], result: "O motor converte energia elétrica em movimento por interação eletromagnética.",
  },
  {
    id: "aco-inox", name: "Instrumento de aço inoxidável", date: "1913", year: 1913, symbols: ["Fe", "Cr", "C"], kind: "wire",
    history: "O trabalho de Harry Brearley em 1913 foi um marco dos aços resistentes à corrosão; outras pesquisas contribuíram para suas variedades.",
    variations: [{ date: "1856", name: "Aço Bessemer", detail: "A produção em massa ampliou o uso do aço." }, { date: "1913", name: "Aço inoxidável", detail: "O cromo forma uma película protetora na superfície." }, { date: "séc. XX", name: "Inox com níquel", detail: "Variedades com níquel combinam resistência e facilidade de conformação." }],
    parts: [part("ferro", "Base de ferro", "É o principal componente."), part("cromo", "Cromo na liga", "Ajuda a formar a camada passivadora."), part("carbono", "Carbono na liga", "Participa do controle das propriedades do aço.")], distractors: [wrong("silicio", "Célula solar"), wrong("papel", "Papel")], result: "O aço é uma liga, não uma substância de fórmula única. Inoxidável significa resistente à corrosão, não indestrutível.",
  },
  {
    id: "solar-selenio", name: "Célula solar de selênio", date: "1883", year: 1883, symbols: ["Se", "Au"], kind: "solar",
    history: "Charles Fritts construiu células de selênio com uma fina camada de ouro; sua eficiência era inferior a 1%.",
    variations: [{ date: "1839", name: "Efeito fotovoltaico", detail: "Edmond Becquerel observou corrente produzida sob iluminação." }, { date: "1883", name: "Célula de selênio", detail: "Uma das primeiras células solares sólidas." }],
    parts: [part("se", "Camada de selênio", "Material fotossensível."), part("au", "Contato fino de ouro", "Representa o contato condutor."), part("luz", "Luz solar", "Fornece a energia de entrada.")], distractors: [wrong("carvao", "Carvão"), wrong("motor", "Motor a vapor")], result: "A luz pode gerar eletricidade sem combustão. As células de silício posteriores foram muito mais eficientes.", source: { label: "História das células solares · APS", url: "https://www.aps.org/apsnews/2009/04/bell-labs-silicon-solar-cell" },
  },
  {
    id: "borossilicato", name: "Vidraria de laboratório borossilicato", date: "Década de 1890", year: 1893, symbols: ["B", "Si", "O"], kind: "vessel",
    history: "Otto Schott desenvolveu vidros borossilicatos no fim do século XIX. Óxidos de boro e de silício formam um vidro com baixa expansão térmica.",
    variations: [{ date: "Década de 1890", name: "Vidro borossilicato", detail: "Resiste melhor ao choque térmico que o vidro comum." }, { date: "1915", name: "Vidraria e utensílios Pyrex", detail: "A marca popularizou aplicações de vidro resistente ao calor." }, { date: "Atualidade", name: "Béquer, Erlenmeyer e condensador", detail: "Formatos diferentes atendem a mistura, aquecimento e condensação; não suportam qualquer choque térmico." }],
    parts: [part("silica", "Rede de sílica", "Si e O estruturam o vidro."), part("boro", "Óxido de boro", "Modifica a rede e reduz a expansão térmica."), part("frasco", "Formato de Erlenmeyer", "Representa uma aplicação de laboratório.")], distractors: [wrong("boro-metal", "Boro puro como frasco"), wrong("cobre", "Fio de cobre")], result: "O recipiente é feito de compostos de boro e silício, não da mistura dos elementos puros. A baixa expansão térmica reduz tensões ao aquecer.", source: schott,
  },
  {
    id: "raios-x", name: "Máquina de raios X", date: "1895", year: 1895, symbols: ["W", "Cu", "Pb"], kind: "xray",
    history: "Wilhelm Röntgen descobriu os raios X em 1895. Tubos modernos usam alvos de tungstênio; cobre ajuda a dissipar calor e chumbo pode compor a proteção. Raios X não exigem rádio.",
    variations: [{ date: "1895", name: "Primeiras radiografias", detail: "A radiação revelou estruturas internas sem cirurgia." }, { date: "1913", name: "Tubo de Coolidge", detail: "O uso de tungstênio melhorou o controle da emissão." }, { date: "Década de 1970", name: "Tomografia computadorizada", detail: "Computadores reconstruíram cortes do corpo a partir de medidas de raios X." }],
    parts: [part("tubo", "Símbolo do tubo emissor", "Representa a origem da radiação; não é um circuito real."), part("detector", "Detector", "Registra a radiação transmitida."), part("protecao", "Barreira de proteção", "Representa a proteção radiológica.")], distractors: [wrong("radio", "Fonte de rádio obrigatória"), wrong("solar", "Painel solar")], result: "Modelo visual: tecidos atenuam os raios X de formas diferentes. Equipamentos reais exigem profissionais, controle de exposição e proteção; nenhuma radiação é produzida aqui.", source: { label: "História da radiologia · AIP", url: "https://physicstoday.aip.org/features/marie-curie-in-the-laboratory-and-on-the-battlefield" },
  },
  {
    id: "curie-descobertas", name: "Marie Curie: polônio e rádio", date: "1898", year: 1898, symbols: ["Po", "Ra"], kind: "history",
    history: "Marie e Pierre Curie anunciaram o polônio e o rádio em 1898, com Gustave Bémont no trabalho sobre o rádio. A pesquisa ampliou o estudo da radioatividade; Marie recebeu os Nobel de Física de 1903 e de Química de 1911.",
    variations: [{ date: "1898", name: "Polônio e rádio", detail: "Novos elementos identificados em pesquisas sobre minerais radioativos." }, { date: "1911", name: "Nobel de Química", detail: "Reconhecimento pelos estudos do rádio e do polônio." }, { date: "Atualidade", name: "Proteção radiológica", detail: "Os riscos à saúde exigem controle profissional. Produtos antigos com rádio não são exemplos de uso seguro." }],
    parts: [], distractors: [], result: "Registro histórico: sem extração, manipulação ou montagem de fontes radioativas.", source: { label: "Marie Curie · AIP", url: "https://history.aip.org/exhibits/curie/war1.htm" },
  },
  {
    id: "curie-radiologia", name: "Unidade móvel de radiologia de Curie", date: "1914", year: 1914, symbols: ["W", "Cu", "Pb", "Fe"], kind: "xray",
    history: "Durante a Primeira Guerra Mundial, Marie Curie organizou veículos de radiologia, conhecidos como petites Curies, e formou operadores. Ela não descobriu os raios X: aplicou a descoberta para salvar vidas.",
    variations: [{ date: "1914", name: "Petites Curies", detail: "A radiografia chegava aos hospitais próximos ao front." }, { date: "Atualidade", name: "Radiologia móvel digital", detail: "Detectores digitais permitem exames à beira do leito." }],
    parts: [part("veiculo", "Veículo de atendimento", "Transporta a unidade."), part("imagem", "Módulo simbólico de radiografia", "Representa o exame de imagem."), part("equipe", "Equipe e proteção", "Representa o uso profissional e seguro.")], distractors: [wrong("radio", "Rádio como combustível"), wrong("bomba", "Armamento")], result: "A unidade permite localizar fraturas e fragmentos. O modelo representa um serviço médico, sem emitir radiação ou ensinar circuitos de alta tensão.", source: { label: "Curie na guerra · AIP", url: "https://history.aip.org/exhibits/curie/war1.htm" },
  },
  {
    id: "nuclear-historia", name: "Bomba atômica: história e consequências", date: "1945", year: 1945, symbols: ["U", "Pu"], kind: "history",
    history: "Em 1945, armas nucleares foram usadas em Hiroshima e Nagasaki, causando destruição, mortes e efeitos duradouros. A energia da fissão não é uma reação química. Este objetivo trata da responsabilidade científica e do desarmamento.",
    variations: [{ date: "1938", name: "Fissão nuclear", detail: "A descoberta e sua interpretação transformaram a física nuclear." }, { date: "1945", name: "Hiroshima e Nagasaki", detail: "As consequências humanitárias motivam o debate ético." }, { date: "1968", name: "Tratado de Não Proliferação", detail: "Marco internacional de não proliferação e usos pacíficos da energia nuclear." }],
    parts: [], distractors: [], result: "Somente registro histórico e ético. Não há receita, componentes, quantidades ou montagem de arma nuclear.",
  },
  {
    id: "transistor-ge", name: "Transistor de germânio", date: "1947", year: 1947, symbols: ["Ge", "Au"], kind: "chip",
    history: "Bardeen, Brattain e Shockley desenvolveram o transistor nos Bell Labs. O primeiro transistor funcional de contato pontual usou germânio.",
    variations: [{ date: "1947", name: "Contato pontual", detail: "Um pequeno dispositivo podia amplificar sinais." }, { date: "1954", name: "Transistor de silício", detail: "O silício ampliou as possibilidades de fabricação e operação." }],
    parts: [part("ge", "Semicondutor de germânio", "Representa o material ativo."), part("contatos", "Contatos condutores", "Conectam o dispositivo."), part("sinal", "Sinal elétrico", "Representa a informação a controlar.")], distractors: [wrong("vidro", "Béquer"), wrong("carvao", "Carvão")], result: "Semicondutores permitem controlar a passagem de corrente. O transistor pode atuar como amplificador ou interruptor.",
  },
  {
    id: "solar-silicio", name: "Painel solar de silício", date: "1954", year: 1954, symbols: ["Si", "B", "P", "Cu"], kind: "solar",
    history: "Chapin, Fuller e Pearson demonstraram nos Bell Labs a primeira célula solar prática de silício em 1954. Dopantes como boro e fósforo modificam seu comportamento elétrico.",
    variations: [{ date: "1954", name: "Célula prática de silício", detail: "Cerca de 6% de eficiência no marco dos Bell Labs." }, { date: "1958", name: "Energia solar em satélite", detail: "O Vanguard 1 utilizou células solares." }, { date: "Atualidade", name: "Mono, policristalino e filmes finos", detail: "As estruturas diferem; silício amorfo é usado em alguns filmes finos. Nem todo painel solar usa silício." }],
    parts: [part("celula", "Células de silício", "Convertem luz em corrente."), part("dopagem", "Regiões com boro e fósforo", "Representam regiões semicondutoras de propriedades diferentes."), part("contatos", "Contatos de cobre", "Conduzem a corrente ao circuito.")], distractors: [wrong("carvao", "Queima de carvão"), wrong("radio", "Rádio")], result: "O efeito fotovoltaico transforma energia luminosa em elétrica. A montagem é conceitual: não representa proporções ou fabricação de semicondutores.", source: { label: "Célula solar de silício · APS", url: "https://www.aps.org/apsnews/2009/04/bell-labs-silicon-solar-cell" },
  },
  {
    id: "chip-silicio", name: "Circuito integrado de silício", date: "1959", year: 1959, symbols: ["Si", "Al", "Cu"], kind: "chip",
    history: "Após o circuito de germânio de Jack Kilby em 1958, Robert Noyce propôs em 1959 uma abordagem de circuito integrado em silício que favoreceu a fabricação em escala.",
    variations: [{ date: "1959", name: "Circuito integrado de silício", detail: "Vários componentes no mesmo suporte semicondutor." }, { date: "1971", name: "Microprocessador comercial", detail: "Funções de processamento foram integradas num chip." }, { date: "Atualidade", name: "Chips multicamadas", detail: "Muitos dispositivos interligados em estruturas cada vez menores." }],
    parts: [part("si", "Base de silício", "Suporta os dispositivos semicondutores."), part("transistores", "Conjunto de transistores", "Controla sinais."), part("trilhas", "Interligações metálicas", "Conectam os componentes.")], distractors: [wrong("vidro", "Frasco borossilicato"), wrong("madeira", "Tronco")], result: "O chip organiza e processa sinais. Silício semicondutor e vidro de sílica têm composições e funções diferentes.",
  },
  {
    id: "bateria-litio", name: "Bateria de íons de lítio", date: "1991", year: 1991, symbols: ["Li", "C", "Co"], kind: "battery",
    history: "A comercialização em 1991 consolidou pesquisas de Whittingham, Goodenough e Yoshino. Íons de lítio se deslocam entre os eletrodos durante carga e descarga.",
    variations: [{ date: "1991", name: "Lítio-cobalto e carbono", detail: "Uma combinação usada na primeira geração comercial." }, { date: "1997", name: "Fosfato de ferro-lítio", detail: "Outra química de eletrodo, com características diferentes." }, { date: "Atualidade", name: "Famílias LFP e NMC", detail: "Diferem em materiais, densidade de energia e estabilidade; não são intercambiáveis sem projeto adequado." }],
    parts: [part("anodo", "Eletrodo de carbono", "Representa um local de armazenamento de íons."), part("catodo", "Eletrodo com lítio e cobalto", "Representa o outro eletrodo desta variedade."), part("separador", "Separador e eletrólito", "Permitem movimento de íons sem contato direto dos eletrodos.")], distractors: [wrong("agua", "Reservatório de água"), wrong("vidro", "Lente")], result: "A bateria armazena energia química e pode ser recarregada. Não abra, aqueça ou monte uma bateria real: há risco de incêndio.",
  },
].sort((a, b) => a.year - b.year) as EquipmentMilestone[];

export const missingEquipmentElements = (item: EquipmentMilestone, revealed: string[]) => item.symbols.filter((symbol) => !revealed.includes(symbol));
export const equipmentAvailable = (item: EquipmentMilestone, revealed: string[]) => missingEquipmentElements(item, revealed).length === 0;
export function assemblyMatches(item: EquipmentMilestone, selected: string[]) {
  return item.kind !== "history" && selected.length === item.parts.length && new Set(selected).size === selected.length && item.parts.every((entry) => selected.includes(entry.id));
}
export function completeEquipment(completed: string[], item: EquipmentMilestone, revealed: string[], selected: string[]) {
  if (!equipmentAvailable(item, revealed) || completed.includes(item.id)) return completed;
  if (item.kind !== "history" && !assemblyMatches(item, selected)) return completed;
  return [...completed, item.id];
}