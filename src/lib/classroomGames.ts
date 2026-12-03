// Regras e conteúdo dos jogos de sala adaptados à Química
// (Stop, Força dos Balões, Quem Sou Eu?, Linha do Tempo, Detetive e Kit Kids).

/** Normaliza para comparar respostas: sem acentos, minúsculas e espaços simples. */
export const simplify = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

// ───────────────────────── Stop · Adedonha ─────────────────────────
export type StopCategory = { key: string; label: string; emoji: string; words: string[] };
const list = (s: string) => s.split(",").map((w) => simplify(w)).filter(Boolean);

export const STOP_CATEGORIES: StopCategory[] = [
  { key: "elemento", label: "Elemento químico", emoji: "⚛️", words: list(
    "hidrogenio,helio,litio,berilio,boro,carbono,nitrogenio,azoto,oxigenio,fluor,neonio,neon,sodio,magnesio,aluminio,silicio,fosforo,enxofre,cloro,argonio,argon,potassio,calcio,escandio,titanio,vanadio,cromo,manganes,ferro,cobalto,niquel,cobre,zinco,galio,germanio,arsenio,selenio,bromo,criptonio,kriptonio,rubidio,estroncio,itrio,zirconio,niobio,molibdenio,tecnecio,rutenio,rodio,paladio,prata,cadmio,indio,estanho,antimonio,telurio,iodo,xenonio,xenon,cesio,bario,lantanio,cerio,praseodimio,neodimio,promecio,samario,europio,gadolinio,terbio,disprosio,holmio,erbio,tulio,iterbio,lutecio,hafnio,tantalo,tungstenio,renio,osmio,iridio,platina,ouro,mercurio,talio,chumbo,bismuto,polonio,astato,radonio,radon,francio,radio,actinio,torio,protactinio,uranio,netunio,plutonio,americio,curio,berquelio,californio,einstenio,fermio,mendelevio,nobelio,laurencio,rutherfordio,dubnio,seaborgio,bohrio,hassio,meitnerio,darmstadtio,roentgenio,copernicio,nihonio,flerovio,moscovio,livermorio,tenessino,oganessonio") },
  { key: "substancia", label: "Substância ou material", emoji: "🧴", words: list(
    "agua,amonia,acetona,acido sulfurico,acido cloridrico,acido nitrico,acido acetico,acido citrico,alcool,amido,acucar,aco,bicarbonato de sodio,benzeno,butano,borracha,bronze,cal,cal virgem,cloreto de sodio,cafeina,celulose,cimento,carvao,diamante,detergente,dioxido de carbono,etanol,eteno,etino,acetileno,ester,gas carbonico,glicose,gasolina,glicerina,gesso,grafite,hidroxido de sodio,hidroxido de calcio,hemoglobina,isopropanol,lactose,latao,metano,metanol,monoxido de carbono,nitrato de potassio,naftalina,nylon,nailon,ozonio,oxido de calcio,oleo,petroleo,propano,peroxido de hidrogenio,plastico,polietileno,querosene,quartzo,sal de cozinha,sacarose,soda caustica,sulfato de cobre,sabao,tolueno,ureia,vinagre,vidro,vaselina,frutose,ferrugem,leite de magnesia,naftaleno,salitre,talco,teflon,xilol,xileno,iodeto de potassio,ouro branco,uranio enriquecido,formol,fenol,fenolftaleina,ebonite,enxofre em po,esmalte") },
  { key: "laboratorio", label: "Material de laboratório", emoji: "🧪", words: list(
    "almofariz,agitador magnetico,anel de ferro,balanca,balao volumetrico,balao de fundo redondo,bequer,becker,bureta,bico de bunsen,bastao de vidro,cadinho,condensador,capela,centrifuga,chapa aquecedora,dessecador,erlenmeyer,espatula,estufa,funil,funil de decantacao,funil de buchner,garra,gral,jaleco,kitassato,luva,manta aquecedora,mufla,microscopio,oculos de protecao,pipeta,pipetador,pinca,proveta,pisseta,picnometro,papel de filtro,papel indicador,pistilo,phmetro,suporte universal,tubo de ensaio,termometro,tela de amianto,tela de ceramica,tripe,trompa de vacuo,vidro de relogio,vareta,ultrassom,lamparina,estante de tubos,rolha,densimetro,lupa,mascara,extintor,eletrodo") },
  { key: "processo", label: "Fenômeno ou processo", emoji: "🔥", words: list(
    "absorcao,adsorcao,acidificacao,catalise,catacao,centrifugacao,combustao,condensacao,corrosao,cristalizacao,calcinacao,decantacao,decomposicao,destilacao,dissolucao,diluicao,difusao,ebulicao,eletrolise,evaporacao,esterificacao,emulsificacao,filtracao,fusao,fermentacao,fotossintese,fissao,floculacao,galvanizacao,hidrolise,hidrogenacao,halogenacao,ionizacao,imantacao,liquefacao,levigacao,lixiviacao,metalizacao,neutralizacao,nitracao,oxidacao,oxirreducao,osmose,polimerizacao,precipitacao,peneiracao,reducao,respiracao,radioatividade,refino,sublimacao,solidificacao,saponificacao,sedimentacao,solubilizacao,titulacao,tamisacao,vaporizacao,ventilacao,volatilizacao,ustulacao,queima,quelacao") },
  { key: "cientista", label: "Cientista", emoji: "👩‍🔬", words: list(
    "avogadro,arrhenius,aristoteles,bohr,boyle,berzelius,bunsen,becquerel,born,curie,marie curie,cavendish,chadwick,charles,celsius,dalton,democrito,davy,einstein,faraday,fischer,fermi,franklin,rosalind franklin,gay lussac,gibbs,graham,haber,heisenberg,hess,hodgkin,joule,kekule,kelvin,lavoisier,le chatelier,lewis,lomonosov,mendeleev,mendeleiev,meyer,moseley,millikan,meitner,nobel,nernst,newlands,ostwald,oersted,pauling,pasteur,planck,priestley,proust,pauli,rutherford,raman,scheele,schrodinger,sorensen,thomson,torricelli,van der waals,volta,wohler,watt,zewail,yukawa") },
];

export const STOP_SECONDS = 60;
/** Respostas válidas por rodada para contar como acerto. */
export const STOP_MIN_VALID = 3;

/** Letras em que pelo menos 4 das 5 categorias têm resposta possível. */
export function stopLetters(): string[] {
  const letters = "abcdefghijlmnoprstuvz".split("");
  return letters.filter((l) => STOP_CATEGORIES.filter((c) => c.words.some((w) => w.startsWith(l))).length >= 4).map((l) => l.toUpperCase());
}

export function validStopAnswer(category: StopCategory, letter: string, value: string): boolean {
  const v = simplify(value);
  if (!v || !v.startsWith(letter.toLowerCase())) return false;
  return category.words.includes(v);
}

export function scoreStopRound(letter: string, answers: Record<string, string>) {
  const valid = STOP_CATEGORIES.filter((c) => validStopAnswer(c, letter, answers[c.key] ?? "")).map((c) => c.key);
  return { valid, ok: valid.length >= STOP_MIN_VALID };
}

/** Um exemplo aceito por categoria para mostrar depois da rodada. */
export function stopExamples(letter: string): Record<string, string | undefined> {
  const l = letter.toLowerCase();
  return Object.fromEntries(STOP_CATEGORIES.map((c) => [c.key, c.words.find((w) => w.startsWith(l))]));
}

// ───────────────────────── Força dos Balões ─────────────────────────
export const BALLOONS = 6;
export type HangWord = { word: string; hint: string; emoji: string };
export const HANG_WORDS: HangWord[] = [
  { word: "OXIGÊNIO", hint: "Gás que respiramos e que alimenta o fogo", emoji: "🫁" },
  { word: "HIDROGÊNIO", hint: "O elemento mais leve do universo", emoji: "🎈" },
  { word: "CARBONO", hint: "Elemento do grafite e do diamante", emoji: "✏️" },
  { word: "SÓDIO", hint: "Metal que faz parte do sal de cozinha", emoji: "🧂" },
  { word: "FERRO", hint: "Metal que enferruja com água e ar", emoji: "🔩" },
  { word: "OURO", hint: "Metal nobre e amarelo das medalhas", emoji: "🥇" },
  { word: "PROVETA", hint: "Vidraria usada para medir volumes", emoji: "🧪" },
  { word: "MOLÉCULA", hint: "Grupo de átomos ligados", emoji: "🧬" },
  { word: "ÁTOMO", hint: "Menor parte de um elemento químico", emoji: "⚛️" },
  { word: "ELÉTRON", hint: "Partícula de carga negativa", emoji: "⚡" },
  { word: "PRÓTON", hint: "Partícula positiva do núcleo", emoji: "➕" },
  { word: "NÊUTRON", hint: "Partícula sem carga do núcleo", emoji: "⚪" },
  { word: "COMBUSTÃO", hint: "Reação de queima com oxigênio", emoji: "🔥" },
  { word: "FILTRAÇÃO", hint: "Separa sólido de líquido com papel", emoji: "☕" },
  { word: "DESTILAÇÃO", hint: "Separa líquidos pelo ponto de ebulição", emoji: "⚗️" },
  { word: "ÁCIDO", hint: "Tem pH menor que 7, como o limão", emoji: "🍋" },
  { word: "BASE", hint: "Tem pH maior que 7, como o sabão", emoji: "🧼" },
  { word: "ISÓTOPO", hint: "Mesmo elemento, número de nêutrons diferente", emoji: "🔬" },
  { word: "CATALISADOR", hint: "Acelera a reação sem ser consumido", emoji: "🚀" },
  { word: "TABELA PERIÓDICA", hint: "Organiza todos os elementos", emoji: "📋" },
  { word: "FOTOSSÍNTESE", hint: "As plantas fazem glicose com luz e CO₂", emoji: "🌱" },
  { word: "EVAPORAÇÃO", hint: "A água do varal some assim", emoji: "☀️" },
];
const baseLetter = (ch: string) => ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
/** Letras distintas (sem acento) que precisam ser descobertas. */
export const hangLetters = (word: string) => new Set([...word].map(baseLetter).filter((c) => /[A-Z]/.test(c)));
export const maskWord = (word: string, guessed: Set<string>) =>
  [...word].map((ch) => (/\s/.test(ch) ? " " : guessed.has(baseLetter(ch)) ? ch : "_"));
export const hangWrong = (word: string, guessed: Set<string>) => [...guessed].filter((g) => !hangLetters(word).has(g)).length;
export const hangSolved = (word: string, guessed: Set<string>) => [...hangLetters(word)].every((l) => guessed.has(l));

// ───────────────────────── Quem Sou Eu? ─────────────────────────
export const WHO_POINTS = [100, 80, 60, 40, 20, 10];
export const whoPoints = (cluesShown: number) => WHO_POINTS[Math.min(Math.max(cluesShown, 1), WHO_POINTS.length) - 1];
export type WhoItem = { answer: string; aliases?: string[]; category: string; clues: string[] };
export const WHO_ITEMS: WhoItem[] = [
  { answer: "Oxigênio", aliases: ["O", "O2", "gas oxigenio"], category: "Elemento", clues: ["Fui descoberto no século XVIII por Priestley e Scheele.", "Pertenço à família dos calcogênios.", "Sou o elemento mais abundante na crosta terrestre.", "Meu número atômico é 8.", "Sem mim, o fogo não acontece.", "Você me respira agora mesmo."] },
  { answer: "Hidrogênio", aliases: ["H", "H2"], category: "Elemento", clues: ["Meu nome significa 'gerador de água'.", "Tenho três isótopos: prótio, deutério e trítio.", "Sou o combustível das estrelas.", "Fico no topo da coluna 1, mas não sou metal.", "Meu número atômico é 1.", "Sou o elemento mais leve de todos."] },
  { answer: "Carbono", aliases: ["C"], category: "Elemento", clues: ["Sou usado para descobrir a idade de fósseis.", "Faço quatro ligações.", "Formo o grafeno, um dos materiais mais finos do mundo.", "Sou a base da química orgânica.", "Estou no diamante e no grafite.", "Meu símbolo é C."] },
  { answer: "Ferro", aliases: ["Fe"], category: "Elemento", clues: ["Meu símbolo vem do latim ferrum.", "Estou no núcleo da Terra.", "Sou atraído por ímãs.", "Estou na hemoglobina do seu sangue.", "Sou o principal componente do aço.", "Enferrujo com água e oxigênio."] },
  { answer: "Ouro", aliases: ["Au"], category: "Elemento", clues: ["Meu símbolo vem do latim aurum.", "Quase não reajo com outras substâncias.", "Sou um ótimo condutor usado em eletrônicos.", "Sou medido em quilates.", "Sou amarelo e brilhante.", "Sou a medalha do primeiro lugar."] },
  { answer: "Hélio", aliases: ["He"], category: "Elemento", clues: ["Fui descoberto primeiro no Sol.", "Sou um gás nobre.", "Resfrio ímãs de aparelhos de ressonância.", "Sou o segundo elemento da tabela.", "Deixo a voz fininha.", "Faço os balões de festa flutuarem."] },
  { answer: "Sódio", aliases: ["Na"], category: "Elemento", clues: ["Meu símbolo vem do latim natrium.", "Sou um metal alcalino.", "Sou tão macio que posso ser cortado com faca.", "Reajo violentamente com a água.", "Dou cor amarela às lâmpadas de rua antigas.", "Estou no sal de cozinha junto com o cloro."] },
  { answer: "Mercúrio", aliases: ["Hg"], category: "Elemento", clues: ["Meu símbolo vem de hydrargyrum, 'prata líquida'.", "Tenho o nome de um planeta.", "Sou tóxico e muito denso.", "Já fui usado em termômetros.", "Sou um metal.", "Sou o único metal líquido à temperatura ambiente."] },
  { answer: "Cloro", aliases: ["Cl", "Cl2"], category: "Elemento", clues: ["Sou um halogênio.", "Sou um gás amarelo-esverdeado.", "Meu número atômico é 17.", "Formo o sal de cozinha com o sódio.", "Desinfeto a água que chega na sua casa.", "Deixo o cheiro característico da piscina."] },
  { answer: "Água", aliases: ["H2O", "agua"], category: "Substância", clues: ["Sou chamada de solvente universal.", "Minha molécula tem formato angular.", "Sou mais densa no estado líquido do que no sólido.", "Fervo a 100 °C ao nível do mar.", "Cubro cerca de 70% da Terra.", "Minha fórmula é H₂O."] },
  { answer: "Gás carbônico", aliases: ["CO2", "dioxido de carbono", "gas carbonico"], category: "Substância", clues: ["No estado sólido sou chamado de gelo-seco.", "Turvo a água de cal.", "Contribuo para o efeito estufa.", "As plantas me usam na fotossíntese.", "Sou liberado quando você expira.", "Minha fórmula é CO₂."] },
  { answer: "Sal de cozinha", aliases: ["NaCl", "cloreto de sodio", "sal"], category: "Substância", clues: ["Formo cristais cúbicos.", "Sou um composto iônico.", "Conduzo eletricidade quando estou dissolvido.", "Sou retirado da água do mar nas salinas.", "Minha fórmula é NaCl.", "Tempero a comida."] },
  { answer: "Vinagre", aliases: ["acido acetico"], category: "Substância", clues: ["Sou produzido por fermentação.", "Meu ácido principal tem fórmula CH₃COOH.", "Tenho pH ácido.", "Faço espuma com bicarbonato.", "Tenho cheiro forte e azedo.", "Tempero a salada."] },
  { answer: "Marie Curie", aliases: ["curie", "marie"], category: "Cientista", clues: ["Nasci na Polônia em 1867.", "Estudei a radioatividade.", "Descobri o polônio e o rádio.", "Fui a primeira mulher a ganhar um Prêmio Nobel.", "Ganhei o Nobel em Física e em Química.", "Meu sobrenome virou o nome do elemento cúrio."] },
  { answer: "Lavoisier", aliases: ["antoine lavoisier"], category: "Cientista", clues: ["Fui guilhotinado durante a Revolução Francesa.", "Expliquei o papel do oxigênio na combustão.", "Usava balanças muito precisas.", "Sou chamado de pai da química moderna.", "Sou francês.", "'Na natureza nada se cria, nada se perde, tudo se transforma.'"] },
  { answer: "Mendeleev", aliases: ["mendeleiev", "dmitri mendeleev"], category: "Cientista", clues: ["Nasci na Sibéria, na Rússia.", "Previ elementos que ainda não tinham sido descobertos.", "Deixei espaços vazios no meu trabalho.", "Organizei os elementos pela massa atômica.", "O elemento 101 tem meu nome.", "Criei a tabela periódica em 1869."] },
  { answer: "Dalton", aliases: ["john dalton"], category: "Cientista", clues: ["Fui professor na Inglaterra.", "Estudei o daltonismo, que eu mesmo tinha.", "Criei a lei das pressões parciais dos gases.", "Disse que os átomos de um elemento são iguais.", "Propus o primeiro modelo atômico moderno, em 1808.", "Meu modelo parece uma bola de bilhar."] },
];
export const whoMatches = (guess: string, item: WhoItem) => {
  const g = simplify(guess).replace(/ /g, "");
  if (!g) return false;
  return [item.answer, ...(item.aliases ?? [])].some((a) => simplify(a).replace(/ /g, "") === g);
};

// ───────────────────────── Linha do Tempo ─────────────────────────
export type TimelineEvent = { text: string; when: string };
export type TimelineSet = { title: string; kind: "história" | "processo"; events: TimelineEvent[] };
export const TIMELINES: TimelineSet[] = [
  { title: "Modelos atômicos", kind: "história", events: [
    { text: "Demócrito imagina o átomo indivisível", when: "≈ 400 a.C." },
    { text: "Dalton: átomo como bola maciça", when: "1808" },
    { text: "Thomson descobre o elétron (pudim de passas)", when: "1897" },
    { text: "Rutherford descobre o núcleo", when: "1911" },
    { text: "Bohr: elétrons em níveis de energia", when: "1913" },
    { text: "Schrödinger: modelo quântico (orbitais)", when: "1926" },
  ] },
  { title: "Grandes descobertas da Química", kind: "história", events: [
    { text: "Boyle publica 'O Químico Cético'", when: "1661" },
    { text: "Lavoisier: lei da conservação da massa", when: "1789" },
    { text: "Wöhler sintetiza a ureia em laboratório", when: "1828" },
    { text: "Mendeleev cria a tabela periódica", when: "1869" },
    { text: "Marie Curie descobre o polônio e o rádio", when: "1898" },
    { text: "Chadwick descobre o nêutron", when: "1932" },
  ] },
  { title: "Destilação simples", kind: "processo", events: [
    { text: "Colocar a mistura no balão de destilação", when: "1º" },
    { text: "Aquecer a mistura", when: "2º" },
    { text: "O vapor sobe e entra no condensador", when: "3º" },
    { text: "A água fria do condensador resfria o vapor", when: "4º" },
    { text: "O líquido destilado é recolhido no erlenmeyer", when: "5º" },
  ] },
  { title: "Tratamento de água", kind: "processo", events: [
    { text: "Captação da água do rio ou represa", when: "1º" },
    { text: "Coagulação e floculação (formam flocos)", when: "2º" },
    { text: "Decantação dos flocos", when: "3º" },
    { text: "Filtração em areia e carvão", when: "4º" },
    { text: "Desinfecção com cloro", when: "5º" },
    { text: "Distribuição para as casas", when: "6º" },
  ] },
  { title: "Do gelo ao vapor", kind: "processo", events: [
    { text: "Gelo a −10 °C esquenta", when: "1º" },
    { text: "Fusão a 0 °C", when: "2º" },
    { text: "Água líquida esquenta de 0 °C a 100 °C", when: "3º" },
    { text: "Ebulição a 100 °C", when: "4º" },
    { text: "Vapor d'água acima de 100 °C", when: "5º" },
  ] },
  { title: "Método científico", kind: "processo", events: [
    { text: "Observar um fenômeno", when: "1º" },
    { text: "Formular uma pergunta e uma hipótese", when: "2º" },
    { text: "Fazer o experimento", when: "3º" },
    { text: "Analisar os dados", when: "4º" },
    { text: "Tirar a conclusão e divulgar", when: "5º" },
  ] },
  { title: "Titulação ácido-base", kind: "processo", events: [
    { text: "Medir o ácido com a pipeta e colocar no erlenmeyer", when: "1º" },
    { text: "Adicionar gotas de fenolftaleína", when: "2º" },
    { text: "Encher a bureta com a base", when: "3º" },
    { text: "Gotejar a base agitando o erlenmeyer", when: "4º" },
    { text: "Parar quando a cor rosa persistir e anotar o volume", when: "5º" },
  ] },
];
/** Escolhe até 5 eventos mantendo a ordem correta. */
export function pickTimeline(set: TimelineSet, size = 5, rand = Math.random): TimelineEvent[] {
  if (set.events.length <= size) return [...set.events];
  const idx = set.events.map((_, i) => i).sort(() => rand() - 0.5).slice(0, size).sort((a, b) => a - b);
  return idx.map((i) => set.events[i]);
}
export const timelineCorrect = (correct: TimelineEvent[], order: TimelineEvent[]) =>
  order.length === correct.length && order.every((e, i) => e.text === correct[i].text);

// ───────────────────────── Detetive da Turma ─────────────────────────
export type Suspect = { id: string; name: string; emoji: string; profile: string };
export type Challenge = { question: string; options: string[]; answer: number };
export type Clue = { text: string; eliminates: string[]; challenge: Challenge };
export type DetectiveCase = { title: string; story: string; culprit: string; suspects: Suspect[]; clues: Clue[] };
export const DETECTIVE_CASES: DetectiveCase[] = [
  { title: "O frasco sem rótulo", story: "Alguém deixou um frasco sem rótulo na bancada do laboratório. Descubra qual substância está dentro dele.", culprit: "hcl",
    suspects: [
      { id: "hcl", name: "Ácido clorídrico", emoji: "🧪", profile: "Ácido forte, presente no suco gástrico." },
      { id: "naoh", name: "Soda cáustica", emoji: "🧴", profile: "Base forte usada para desentupir pias." },
      { id: "nacl", name: "Água com sal", emoji: "🧂", profile: "Solução de cloreto de sódio." },
      { id: "acucar", name: "Água com açúcar", emoji: "🍬", profile: "Solução de sacarose." },
      { id: "vinagre", name: "Vinagre", emoji: "🫙", profile: "Ácido fraco com cheiro forte." },
    ],
    clues: [
      { text: "A solução acende a lâmpada do teste de condutividade.", eliminates: ["acucar"], challenge: { question: "Qual partícula tem carga negativa?", options: ["Próton", "Elétron", "Nêutron"], answer: 1 } },
      { text: "O papel indicador mostrou pH 1.", eliminates: ["naoh", "nacl"], challenge: { question: "Uma solução com pH menor que 7 é…", options: ["Ácida", "Neutra", "Básica"], answer: 0 } },
      { text: "Não tem cheiro de vinagre e é um ácido forte.", eliminates: ["vinagre"], challenge: { question: "Qual é a fórmula da água?", options: ["CO₂", "H₂O", "NaCl"], answer: 1 } },
    ] },
  { title: "O metal misterioso", story: "Uma peça de metal sem identificação apareceu na oficina da escola. Qual é o metal?", culprit: "al",
    suspects: [
      { id: "fe", name: "Ferro", emoji: "🔩", profile: "Cinza, atraído por ímã, densidade 7,9 g/cm³." },
      { id: "cu", name: "Cobre", emoji: "🟠", profile: "Avermelhado, usado em fios elétricos." },
      { id: "au", name: "Ouro", emoji: "🥇", profile: "Amarelo, muito denso (19,3 g/cm³)." },
      { id: "al", name: "Alumínio", emoji: "🥫", profile: "Prateado e leve (2,7 g/cm³), usado em latas." },
      { id: "zn", name: "Zinco", emoji: "⚙️", profile: "Cinza-azulado, densidade 7,1 g/cm³." },
    ],
    clues: [
      { text: "O ímã não grudou na peça.", eliminates: ["fe"], challenge: { question: "Qual é o símbolo do ferro?", options: ["F", "Fe", "Fr"], answer: 1 } },
      { text: "A peça é prateada, não amarela nem avermelhada.", eliminates: ["cu", "au"], challenge: { question: "Qual metal é líquido à temperatura ambiente?", options: ["Mercúrio", "Prata", "Chumbo"], answer: 0 } },
      { text: "A densidade medida foi 2,7 g/cm³.", eliminates: ["zn"], challenge: { question: "Densidade é massa dividida por…", options: ["Tempo", "Volume", "Temperatura"], answer: 1 } },
    ] },
  { title: "O gás do balão", story: "Na festa de Ciências, um balão subiu até o teto. Qual gás estava dentro dele?", culprit: "he",
    suspects: [
      { id: "he", name: "Hélio", emoji: "🎈", profile: "Gás nobre, muito leve, não pega fogo." },
      { id: "h2", name: "Hidrogênio", emoji: "💥", profile: "O gás mais leve, mas muito inflamável." },
      { id: "o2", name: "Oxigênio", emoji: "🫁", profile: "Um pouco mais pesado que o ar." },
      { id: "co2", name: "Gás carbônico", emoji: "🌫️", profile: "Bem mais pesado que o ar." },
      { id: "ch4", name: "Metano", emoji: "🔥", profile: "Mais leve que o ar e inflamável." },
    ],
    clues: [
      { text: "O balão subiu rápido: o gás é bem mais leve que o ar.", eliminates: ["o2", "co2"], challenge: { question: "Qual destes é um gás nobre?", options: ["Neônio", "Cloro", "Nitrogênio"], answer: 0 } },
      { text: "Uma faísca chegou perto e nada aconteceu: o gás não é inflamável.", eliminates: ["h2", "ch4"], challenge: { question: "A queima precisa de combustível, calor e…", options: ["Água", "Oxigênio", "Hélio"], answer: 1 } },
    ] },
  { title: "O pó branco derrubado", story: "Alguém derrubou um pó branco na cozinha da escola. Descubra qual é o pó.", culprit: "acucar",
    suspects: [
      { id: "sal", name: "Sal de cozinha", emoji: "🧂", profile: "Composto iônico, dissolve bem em água." },
      { id: "acucar", name: "Açúcar", emoji: "🍬", profile: "Composto molecular, dissolve bem em água." },
      { id: "bicarbonato", name: "Bicarbonato de sódio", emoji: "🧁", profile: "Faz espuma com vinagre." },
      { id: "amido", name: "Amido de milho", emoji: "🌽", profile: "Quase não dissolve em água fria." },
      { id: "gesso", name: "Gesso", emoji: "🧱", profile: "Pouco solúvel em água." },
    ],
    clues: [
      { text: "O pó dissolveu totalmente em água fria.", eliminates: ["amido", "gesso"], challenge: { question: "Na mistura de água com açúcar, a água é o…", options: ["Soluto", "Solvente", "Precipitado"], answer: 1 } },
      { text: "Com vinagre, não fez espuma.", eliminates: ["bicarbonato"], challenge: { question: "Qual gás forma a espuma do bicarbonato com vinagre?", options: ["CO₂", "O₂", "H₂"], answer: 0 } },
      { text: "A solução não acendeu a lâmpada do teste de condutividade.", eliminates: ["sal"], challenge: { question: "Compostos iônicos dissolvidos em água…", options: ["Não conduzem corrente", "Conduzem corrente", "Viram gás"], answer: 1 } },
    ] },
];
/** Suspeitos ainda possíveis depois das pistas reveladas. */
export function remainingSuspects(c: DetectiveCase, revealed: number[]): Suspect[] {
  const out = new Set(revealed.flatMap((i) => c.clues[i]?.eliminates ?? []));
  return c.suspects.filter((s) => !out.has(s.id));
}

// ───────────────────────── Kit Química Kids ─────────────────────────
export type KidPicture = { emoji: string; word: string };
export const KID_PICTURES: KidPicture[] = [
  { emoji: "💧", word: "Água" }, { emoji: "🔥", word: "Fogo" }, { emoji: "🧲", word: "Ímã" },
  { emoji: "🧂", word: "Sal" }, { emoji: "🌡️", word: "Termômetro" }, { emoji: "🔬", word: "Microscópio" },
  { emoji: "🥽", word: "Óculos" }, { emoji: "🧊", word: "Gelo" }, { emoji: "🫧", word: "Bolha" },
  { emoji: "⚡", word: "Energia" }, { emoji: "🌱", word: "Planta" }, { emoji: "🍋", word: "Limão" },
  { emoji: "🧼", word: "Sabão" }, { emoji: "🪨", word: "Rocha" }, { emoji: "☀️", word: "Sol" },
  { emoji: "🧪", word: "Tubo" }, { emoji: "🎈", word: "Balão" }, { emoji: "🥛", word: "Leite" },
];
export const initialLetter = (word: string) => baseLetter(word[0]);
export type KidAtom = { symbol: string; name: string; color: string };
export const KID_ATOMS: Record<string, KidAtom> = {
  H: { symbol: "H", name: "hidrogênio", color: "#f8fafc" },
  O: { symbol: "O", name: "oxigênio", color: "#ef4444" },
  C: { symbol: "C", name: "carbono", color: "#1f2937" },
  N: { symbol: "N", name: "nitrogênio", color: "#3b82f6" },
};
export const KID_MOLECULES: { name: string; atoms: Record<string, number> }[] = [
  { name: "Água", atoms: { H: 2, O: 1 } },
  { name: "Gás carbônico", atoms: { C: 1, O: 2 } },
  { name: "Metano", atoms: { C: 1, H: 4 } },
  { name: "Amônia", atoms: { N: 1, H: 3 } },
  { name: "Oxigênio", atoms: { O: 2 } },
  { name: "Etanol", atoms: { C: 2, H: 6, O: 1 } },
];
/** Memória: acerto quando os pares são achados em até o dobro de tentativas do mínimo. */
export const memoryOk = (pairs: number, attempts: number) => attempts <= pairs * 2;

// ───────────────────────── Palavra Secreta ─────────────────────────
export type SecretWord = { word: string; forbidden: string[]; clue: string };

/** Uma palavra por linha; depois do primeiro “-” ou “|”, as proibidas separadas por vírgula. */
export function parseSecretWords(text: string): SecretWord[] {
  const seen = new Set<string>();
  const out: SecretWord[] = [];
  for (const line of text.split(/\r?\n/)) {
    const parts = line.split(/\s+(?:-|\|)\s+|\|/);
    const word = (parts.shift() ?? "").trim();
    const extras = (parts.join(" ") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    const key = simplify(word);
    if (!word || seen.has(key)) continue;
    seen.add(key);
    out.push({ word, forbidden: extras.slice(0, 3), clue: extras.slice(3).join(", ") });
  }
  return out;
}

export const SECRET_WORD_SAMPLE = `Microscópio - lente, pequeno, ver
Átomo - partícula, pequeno, matéria
Oxigênio - respirar, gás, O
Tabela Periódica - elementos, linhas, colunas
Destilação - aquecer, vapor, separar
Fotossíntese - planta, luz, clorofila
pH - ácido, base, escala
Molécula - átomos, ligação, grupo
Elétron - negativo, carga, órbita
Combustão - fogo, queima, oxigênio
Béquer - vidro, laboratório, líquido
Evaporação - vapor, aquecer, líquido
Catalisador - velocidade, reação, acelerar
Solução - mistura, soluto, solvente
Marie Curie - cientista, rádio, Nobel
Hidrogênio - elemento, leve, H
Cloro - piscina, gás, Cl
Filtração - filtro, separar, sólido
Nêutron - núcleo, neutro, carga
Sublimação - sólido, vapor, gelo-seco`;

// ───────────────────────── Sala Secreta ─────────────────────────
/** Cada acerto abre um cadeado; a porta só abre quando todos estiverem abertos. */
export function secretRoomProgress(answers: boolean[]) {
  const opened = answers.filter(Boolean).length;
  return { opened, escaped: answers.length > 0 && opened === answers.length };
}

// ───────────────────────── Bingo Escolar ─────────────────────────
export type BingoEntry = { word: string; clue: string };
export const BINGO_GRID = 4;
export const BINGO_CELLS = BINGO_GRID * BINGO_GRID;

/** Reaproveita o formato “palavra - proibidas” e usa a última parte como dica quando houver. */
export function bingoEntries(words: SecretWord[]): BingoEntry[] {
  return words.map((w) => ({ word: w.word, clue: w.clue || w.forbidden.join(", ") || "Explique sem dizer o nome" }));
}

function shuffled<T>(items: T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Cartelas 4×4 sem repetição interna e, sempre que possível, diferentes entre si. */
export function generateBingoCards(entries: BingoEntry[], count: number, rand: () => number = Math.random): BingoEntry[][] {
  if (entries.length < BINGO_CELLS) throw new Error(`O bingo precisa de pelo menos ${BINGO_CELLS} palavras diferentes.`);
  const cards: BingoEntry[][] = [];
  const signatures = new Set<string>();
  for (let n = 0; n < count; n++) {
    let card = shuffled(entries, rand).slice(0, BINGO_CELLS);
    for (let attempt = 0; attempt < 30 && signatures.has(card.map((x) => x.word).join("|")); attempt++) {
      card = shuffled(entries, rand).slice(0, BINGO_CELLS);
    }
    signatures.add(card.map((x) => x.word).join("|"));
    cards.push(card);
  }
  return cards;
}

/** Vitória por linha, coluna ou diagonal completa na cartela 4×4. */
export function hasBingo(marked: Set<number>): boolean {
  const lines: number[][] = [];
  for (let i = 0; i < BINGO_GRID; i++) {
    lines.push(Array.from({ length: BINGO_GRID }, (_, j) => i * BINGO_GRID + j));
    lines.push(Array.from({ length: BINGO_GRID }, (_, j) => j * BINGO_GRID + i));
  }
  lines.push([0, 5, 10, 15], [3, 6, 9, 12]);
  return lines.some((line) => line.every((i) => marked.has(i)));
}
