import type { RaceQuestion } from "./teamRace";
import { CHEMISTRY_ERAS, combinationQuestion, type ChemistryEra } from "./chemistryEras";
import { ERA_EXPERIMENTS } from "./eraExperiments";

/** Os 118 elementos em ordem aproximada de descoberta histórica. */
export const ELEMENT_HISTORY: { symbol: string; name: string; when: string }[] = ([
  ["C", "Carbono", "Antiguidade"], ["S", "Enxofre", "Antiguidade"], ["Cu", "Cobre", "Antiguidade"], ["Au", "Ouro", "Antiguidade"],
  ["Ag", "Prata", "Antiguidade"], ["Pb", "Chumbo", "Antiguidade"], ["Sn", "Estanho", "Antiguidade"], ["Fe", "Ferro", "Antiguidade"],
  ["Hg", "Mercúrio", "Antiguidade"], ["Zn", "Zinco", "Idade Média"], ["As", "Arsênio", "Idade Média"], ["Sb", "Antimônio", "Idade Média"],
  ["Bi", "Bismuto", "séc. XV"], ["P", "Fósforo", "1669"], ["Co", "Cobalto", "1735"], ["Pt", "Platina", "1735"],
  ["Ni", "Níquel", "1751"], ["Mg", "Magnésio", "1755"], ["H", "Hidrogênio", "1766"], ["N", "Nitrogênio", "1772"],
  ["O", "Oxigênio", "1774"], ["Cl", "Cloro", "1774"], ["Mn", "Manganês", "1774"], ["Mo", "Molibdênio", "1778"],
  ["Te", "Telúrio", "1782"], ["W", "Tungstênio", "1783"], ["U", "Urânio", "1789"], ["Zr", "Zircônio", "1789"],
  ["Ti", "Titânio", "1791"], ["Y", "Ítrio", "1794"], ["Cr", "Cromo", "1797"], ["Be", "Berílio", "1798"],
  ["V", "Vanádio", "1801"], ["Nb", "Nióbio", "1801"], ["Ta", "Tântalo", "1802"], ["Pd", "Paládio", "1802"],
  ["Ce", "Cério", "1803"], ["Os", "Ósmio", "1803"], ["Ir", "Irídio", "1803"], ["Rh", "Ródio", "1804"],
  ["K", "Potássio", "1807"], ["Na", "Sódio", "1807"], ["Ca", "Cálcio", "1808"], ["B", "Boro", "1808"],
  ["Ba", "Bário", "1808"], ["Sr", "Estrôncio", "1808"], ["I", "Iodo", "1811"], ["Li", "Lítio", "1817"],
  ["Cd", "Cádmio", "1817"], ["Se", "Selênio", "1817"], ["Si", "Silício", "1824"], ["Al", "Alumínio", "1825"],
  ["Br", "Bromo", "1826"], ["Th", "Tório", "1829"], ["La", "Lantânio", "1839"], ["Er", "Érbio", "1843"],
  ["Tb", "Térbio", "1843"], ["Ru", "Rutênio", "1844"], ["Cs", "Césio", "1860"], ["Rb", "Rubídio", "1861"],
  ["Tl", "Tálio", "1861"], ["In", "Índio", "1863"], ["He", "Hélio", "1868"], ["Ga", "Gálio", "1875"],
  ["Yb", "Itérbio", "1878"], ["Ho", "Hólmio", "1878"], ["Tm", "Túlio", "1879"], ["Sc", "Escândio", "1879"],
  ["Sm", "Samário", "1879"], ["Gd", "Gadolínio", "1880"], ["Pr", "Praseodímio", "1885"], ["Nd", "Neodímio", "1885"],
  ["Ge", "Germânio", "1886"], ["F", "Flúor", "1886"], ["Dy", "Disprósio", "1886"], ["Ar", "Argônio", "1894"],
  ["Kr", "Criptônio", "1898"], ["Ne", "Neônio", "1898"], ["Xe", "Xenônio", "1898"], ["Po", "Polônio", "1898"],
  ["Ra", "Rádio", "1898"], ["Ac", "Actínio", "1899"], ["Rn", "Radônio", "1899"], ["Eu", "Európio", "1901"],
  ["Lu", "Lutécio", "1907"], ["Pa", "Protactínio", "1913"], ["Hf", "Háfnio", "1923"], ["Re", "Rênio", "1925"],
  ["Tc", "Tecnécio", "1937"], ["Fr", "Frâncio", "1939"], ["At", "Astato", "1940"], ["Np", "Netúnio", "1940"],
  ["Pu", "Plutônio", "1940"], ["Cm", "Cúrio", "1944"], ["Am", "Amerício", "1944"], ["Pm", "Promécio", "1945"],
  ["Bk", "Berquélio", "1949"], ["Cf", "Califórnio", "1950"], ["Es", "Einstênio", "1952"], ["Fm", "Férmio", "1952"],
  ["Md", "Mendelévio", "1955"], ["No", "Nobélio", "1958"], ["Lr", "Laurêncio", "1961"], ["Rf", "Rutherfórdio", "1964"],
  ["Db", "Dúbnio", "1967"], ["Sg", "Seabórgio", "1974"], ["Bh", "Bóhrio", "1981"], ["Mt", "Meitnério", "1982"],
  ["Hs", "Hássio", "1984"], ["Ds", "Darmstádtio", "1994"], ["Rg", "Roentgênio", "1994"], ["Cn", "Copernício", "1996"],
  ["Fl", "Fleróvio", "1998"], ["Lv", "Livermório", "2000"], ["Og", "Oganessônio", "2002"], ["Nh", "Nihônio", "2003"],
  ["Mc", "Moscóvio", "2003"], ["Ts", "Tenessino", "2010"],
] as const).map(([symbol, name, when]) => ({ symbol, name, when }));

export const TOTAL_ELEMENTS = ELEMENT_HISTORY.length;
export const ERAS_PER_CYCLE = CHEMISTRY_ERAS.length;

export const roundNumber = (cycle: number, eraIndex: number) => cycle * ERAS_PER_CYCLE + eraIndex;

/** Posição da alternativa correta; o servidor usa a mesma regra em answer_adventure_round. */
export const answerSlot = (eraIndex: number, cycle: number) => (eraIndex + cycle) % 4;

/**
 * Elementos revelados ao concluir uma rodada: o elemento da era e os próximos
 * da história (2 se acertou, 1 se errou). A jornada só termina com os 118.
 */
export function revealElements(revealed: string[], era: ChemistryEra, correct: boolean): string[] {
  const next = [...revealed];
  if (!next.includes(era.element.symbol)) next.push(era.element.symbol);
  let extra = correct ? 2 : 1;
  for (const item of ELEMENT_HISTORY) {
    if (extra === 0) break;
    if (next.includes(item.symbol)) continue;
    next.push(item.symbol); extra -= 1;
  }
  return next;
}
export const tableComplete = (revealed: string[]) => ELEMENT_HISTORY.every((item) => revealed.includes(item.symbol));
export const elementInfo = (symbol: string) => ELEMENT_HISTORY.find((item) => item.symbol === symbol);

/** Perguntas mais difíceis do segundo ciclo (a primeira alternativa é a correta). */
const CHALLENGE: Record<string, [string, string[], string]> = {
  fogo: ["Na combustão completa do carvão (C), qual é o principal gás produzido?", ["Dióxido de carbono (CO₂)", "Hidrogênio (H₂)", "Nitrogênio (N₂)", "Hélio (He)"], "C + O₂ → CO₂: o carbono se combina com o oxigênio do ar."],
  cobre: ["Na metalurgia do cobre, o carvão atua principalmente como…", ["Agente redutor que retira oxigênio do minério", "Catalisador que não participa da reação", "Solvente do minério", "Isolante térmico do forno"], "O carbono retira oxigênio dos compostos de cobre, liberando o metal."],
  bronze: ["Por que o bronze é uma liga e não uma substância pura?", ["É uma mistura de metais em proporções variáveis", "Tem fórmula química fixa", "Contém apenas átomos de cobre", "É um composto iônico"], "Ligas são misturas: a proporção de estanho pode variar."],
  ferro: ["Em Fe₂O₃ + 3 C → 2 Fe + 3 CO, o ferro passa de…", ["Nox +3 para 0 (sofre redução)", "Nox 0 para +3 (sofre oxidação)", "Nox +2 para +3", "Não muda de nox"], "O ferro ganha elétrons: é reduzido de +3 a 0."],
  destilacao: ["A destilação simples separa principalmente…", ["Um sólido dissolvido em um líquido", "Dois sólidos insolúveis", "Gases nobres entre si", "Isótopos do mesmo elemento"], "O líquido evapora e condensa; o sólido dissolvido fica no frasco."],
  polvora: ["Na mistura histórica, o salitre (KNO₃) atua como…", ["Comburente (oxidante)", "Combustível", "Catalisador", "Produto da reação"], "O nitrato fornece oxigênio para a queima rápida do carvão e do enxofre."],
  alquimia: ["Para que serve um cadinho no laboratório?", ["Aquecer sólidos a temperaturas muito altas", "Medir volumes com precisão", "Condensar vapores", "Filtrar líquidos"], "Cadinhos de porcelana ou argila suportam calor intenso."],
  boyle: ["A lei de Boyle diz que, com temperatura constante, …", ["Pressão e volume de um gás são inversamente proporcionais", "Massa e volume de um sólido são iguais", "A temperatura muda a cor do gás", "A carga do elétron é constante"], "P · V = constante: dobrando a pressão, o volume cai pela metade."],
  oxigenio: ["Qual é a porcentagem aproximada de oxigênio no ar seco?", ["21%", "78%", "1%", "50%"], "O ar tem cerca de 78% de nitrogênio e 21% de oxigênio."],
  lavoisier: ["Queimando palha de aço em um frasco fechado, a massa total do sistema…", ["Permanece igual", "Aumenta", "Diminui", "Fica zero"], "Em sistema fechado nada entra nem sai: a massa se conserva."],
  dalton: ["Qual ideia de Dalton foi corrigida depois?", ["Átomos são indivisíveis", "Átomos se combinam em proporções definidas", "Cada elemento tem átomos característicos", "Reações rearranjam átomos"], "A descoberta do elétron mostrou que o átomo tem partes menores."],
  ureia: ["Cianato de amônio e ureia são isômeros porque…", ["Têm a mesma fórmula molecular e estruturas diferentes", "Têm massas molares diferentes", "São exatamente o mesmo composto", "Um é metal e o outro não"], "Ambos são CH₄N₂O, mas com os átomos ligados de formas diferentes."],
  periodica: ["Elementos do mesmo grupo da tabela periódica têm…", ["Propriedades químicas semelhantes", "A mesma massa atômica", "O mesmo número de prótons", "Sempre o mesmo estado físico"], "Mesma distribuição dos elétrons de valência gera comportamento parecido."],
  eletron: ["Thomson concluiu que os raios catódicos eram partículas negativas porque…", ["Eram desviados por campos elétricos e magnéticos", "Eram invisíveis", "Aqueciam o vidro", "Tinham cor verde"], "O sentido do desvio indicou carga negativa."],
  nucleo: ["Por que a maioria das partículas alfa atravessou a lâmina de ouro?", ["O átomo é formado principalmente por espaço vazio", "O ouro estava derretido", "As partículas alfa eram neutras", "A lâmina tinha furos"], "Só poucas partículas passaram perto do núcleo pequeno e denso."],
};

function placeAnswer(correct: string, distractors: string[], slot: number) {
  const options = distractors.slice(0, 3);
  options.splice(slot, 0, correct);
  return options;
}

/**
 * Pergunta da rodada: ciclo 1 pergunta o produto da combinação; ciclo 2 usa
 * perguntas mais difíceis; do ciclo 3 em diante pede a classificação da equação.
 */
export function adventureRoundQuestion(era: ChemistryEra, cycle: number): RaceQuestion {
  const eraIndex = Math.max(0, CHEMISTRY_ERAS.findIndex((item) => item.id === era.id));
  if (cycle <= 0) return combinationQuestion(era);
  const slot = answerSlot(eraIndex, cycle);
  if (cycle === 1) {
    const [text, [correct, ...distractors], why] = CHALLENGE[era.id];
    return { question: `⭐ Desafio: ${text}`, options: placeAnswer(correct, distractors, slot), answer: slot, why };
  }
  const experiment = ERA_EXPERIMENTS[era.id];
  const correct = experiment.classification;
  const distractors: string[] = [];
  for (let step = 1; step < CHEMISTRY_ERAS.length && distractors.length < 3; step++) {
    const other = ERA_EXPERIMENTS[CHEMISTRY_ERAS[(eraIndex + step + cycle * 4) % CHEMISTRY_ERAS.length].id].classification;
    if (other !== correct && !distractors.includes(other)) distractors.push(other);
  }
  return {
    question: `🔬 Especialista: como se classifica ${experiment.equation}?`,
    options: placeAnswer(correct, distractors, slot),
    answer: slot,
    why: experiment.learning,
  };
}

/** Golpes para garimpar um recurso mineral: a mão com pedra é lenta, a picareta é rápida, e cada ciclo pede mais. */
export function miningHits(tool: "stone" | "pick", cycle: number) {
  return (tool === "pick" ? 2 : 4) + Math.min(cycle, 3);
}
export const TREE_HITS = 3;
export const BRANCHES_PER_TREE = 2;
export const isMineral = (kind: string) => kind === "stone" || kind === "metal" || kind === "crystal";
