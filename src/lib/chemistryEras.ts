import type { RaceQuestion } from "./teamRace";

export type EraResource = {
  id: string;
  name: string;
  icon: string;
  kind: "wood" | "stone" | "plant" | "metal" | "crystal" | "liquid" | "tool" | "energy";
};
export type ChemistryEra = {
  id: string;
  name: string;
  period: string;
  discovery: string;
  element: { symbol: string; name: string; when: string };
  description: string;
  resources: EraResource[];
  question: RaceQuestion;
};

const resource = (id: string, name: string, icon: string, kind: EraResource["kind"]): EraResource => ({ id, name, icon, kind });
const question = (text: string, options: string[], answer: number, why: string): RaceQuestion => ({ question: text, options, answer, why });

export const CHEMISTRY_ERAS: ChemistryEra[] = [
  { id: "fogo", name: "Pré-História", period: "cerca de 400 mil anos atrás", discovery: "Domínio do fogo", element: { symbol: "C", name: "Carbono", when: "Conhecido desde a Antiguidade" }, description: "Reunir material seco e atrito permitiu produzir calor, cozinhar e proteger o grupo.", resources: [resource("galho", "Galhos secos", "🪵", "wood"), resource("silex", "Sílex", "🪨", "stone"), resource("capim", "Capim seco", "🌾", "plant")], question: question("O que precisa estar presente para uma queima comum?", ["Oxigênio", "Hélio", "Nitrogênio", "Argônio"], 0, "A combustão precisa de combustível, calor e oxigênio.") },
  { id: "cobre", name: "Primeiros Metais", period: "cerca de 7.000 a.C.", discovery: "Metalurgia do cobre", element: { symbol: "Cu", name: "Cobre", when: "Usado há mais de 9 mil anos" }, description: "O cobre maleável foi aquecido e moldado para produzir ferramentas e ornamentos.", resources: [resource("minerio-cobre", "Minério de cobre", "🟠", "metal"), resource("carvao-cobre", "Carvão", "⬛", "stone"), resource("forno-cobre", "Forno de pedra", "🔥", "tool")], question: question("Qual é o símbolo do cobre?", ["C", "Co", "Cu", "Cb"], 2, "Cu vem do latim cuprum.") },
  { id: "bronze", name: "Idade do Bronze", period: "cerca de 3.500 a.C.", discovery: "Liga de bronze", element: { symbol: "Sn", name: "Estanho", when: "Usado na Idade do Bronze" }, description: "A mistura de cobre e estanho produziu um material mais resistente: o bronze.", resources: [resource("cobre-bronze", "Cobre", "🟠", "metal"), resource("estanho", "Estanho", "⚙️", "metal"), resource("carvao-bronze", "Carvão", "⬛", "stone")], question: question("O bronze é tradicionalmente uma liga de…", ["Cobre e estanho", "Ferro e carbono", "Ouro e prata", "Zinco e chumbo"], 0, "Cobre e estanho formam o bronze.") },
  { id: "ferro", name: "Idade do Ferro", period: "cerca de 1.200 a.C.", discovery: "Ferro forjado", element: { symbol: "Fe", name: "Ferro", when: "Produção metalúrgica desde a Idade do Ferro" }, description: "Fornos mais quentes tornaram possível trabalhar minérios de ferro e fabricar peças duráveis.", resources: [resource("hematita", "Hematita", "🪨", "stone"), resource("carvao-ferro", "Carvão", "⬛", "wood"), resource("fole", "Fole", "🌬️", "tool")], question: question("Qual é o símbolo do ferro?", ["F", "Fe", "Fr", "Fo"], 1, "Fe vem do latim ferrum.") },
  { id: "destilacao", name: "Antiguidade", period: "primeiros séculos", discovery: "Destilação", element: { symbol: "Hg", name: "Mercúrio", when: "Conhecido na Antiguidade" }, description: "Vaporizar e condensar líquidos ajudou a separar misturas e transformou a prática laboratorial.", resources: [resource("agua-dest", "Água", "💧", "liquid"), resource("vidro-dest", "Recipiente de vidro", "⚗️", "tool"), resource("calor-dest", "Fonte de calor", "🔥", "energy")], question: question("Na destilação, depois de vaporizar, o líquido é…", ["Congelado", "Condensado", "Filtrado", "Moído"], 1, "O vapor é resfriado e condensa.") },
  { id: "polvora", name: "China Medieval", period: "século IX", discovery: "Misturas energéticas", element: { symbol: "S", name: "Enxofre", when: "Conhecido desde a Antiguidade" }, description: "O estudo de misturas de salitre, carvão e enxofre revelou reações muito rápidas.", resources: [resource("salitre", "Salitre", "🧂", "crystal"), resource("carvao-polvora", "Carvão", "⬛", "wood"), resource("enxofre", "Enxofre", "🟡", "crystal")], question: question("O salitre usado historicamente contém principalmente…", ["Nitrato de potássio", "Cloreto de sódio", "Carbonato de cálcio", "Sulfato de cobre"], 0, "Nitrato de potássio é o salitre mais conhecido.") },
  { id: "alquimia", name: "Alquimia", period: "séculos XII a XV", discovery: "Métodos de laboratório", element: { symbol: "Au", name: "Ouro", when: "Conhecido desde a Antiguidade" }, description: "Apesar das metas místicas, alquimistas aperfeiçoaram vidrarias, aquecimento e purificação.", resources: [resource("alambique", "Alambique", "⚗️", "tool"), resource("cadinho", "Cadinho", "🏺", "tool"), resource("registro", "Anotações", "📜", "tool")], question: question("Qual prática da alquimia permanece essencial na ciência?", ["Guardar segredo absoluto", "Registrar experimentos", "Evitar medidas", "Nunca repetir testes"], 1, "Registros permitem revisar e repetir experimentos.") },
  { id: "boyle", name: "Revolução Científica", period: "1661", discovery: "Conceito moderno de elemento", element: { symbol: "P", name: "Fósforo", when: "Isolado em 1669" }, description: "Robert Boyle propôs testar ideias por experimentos e discutiu elementos de forma mais rigorosa.", resources: [resource("livro-boyle", "O Químico Cético", "📕", "tool"), resource("balanca-boyle", "Balança", "⚖️", "tool"), resource("vidraria-boyle", "Vidrarias", "🧪", "tool")], question: question("Uma hipótese científica deve ser avaliada principalmente por…", ["Experimentos e evidências", "Tradição", "Votação", "Aparência"], 0, "A ciência testa hipóteses com evidências.") },
  { id: "oxigenio", name: "Revolução Química", period: "1774", discovery: "Identificação do oxigênio", element: { symbol: "O", name: "Oxigênio", when: "Identificado em 1774" }, description: "Experimentos com gases explicaram a combustão sem a antiga teoria do flogístico.", resources: [resource("ar", "Ar", "🌬️", "energy"), resource("lente", "Lente", "🔍", "tool"), resource("campanula", "Campânula de vidro", "🔔", "tool")], question: question("Qual gás participa da respiração e da combustão?", ["Oxigênio", "Hélio", "Neônio", "Argônio"], 0, "O oxigênio participa desses processos.") },
  { id: "lavoisier", name: "Química Moderna", period: "1789", discovery: "Conservação da massa", element: { symbol: "N", name: "Nitrogênio", when: "Identificado em 1772" }, description: "Medidas cuidadosas mostraram que a massa total se conserva em uma reação em sistema fechado.", resources: [resource("balanca-lav", "Balança de precisão", "⚖️", "tool"), resource("frasco-lav", "Frasco fechado", "🧪", "tool"), resource("caderno-lav", "Tabela de massas", "📋", "tool")], question: question("Numa reação em sistema fechado, a massa total…", ["Desaparece", "Se conserva", "Sempre dobra", "Vira energia sem medida"], 1, "A soma das massas dos reagentes é igual à dos produtos.") },
  { id: "dalton", name: "Modelo de Dalton", period: "1808", discovery: "Teoria atômica moderna", element: { symbol: "H", name: "Hidrogênio", when: "Identificado como elemento em 1766" }, description: "Dalton explicou proporções das reações imaginando átomos com massas características.", resources: [resource("esferas", "Esferas de madeira", "⚪", "wood"), resource("massas", "Tabela de massas", "📋", "tool"), resource("balanca-dalton", "Balança", "⚖️", "tool")], question: question("No modelo de Dalton, o átomo era representado como…", ["Bola maciça", "Nuvem de probabilidade", "Pudim de passas", "Núcleo com órbitas"], 0, "Dalton imaginou esferas maciças e indivisíveis.") },
  { id: "ureia", name: "Química Orgânica", period: "1828", discovery: "Síntese da ureia", element: { symbol: "N", name: "Nitrogênio", when: "Presente na ureia e em muitos compostos orgânicos" }, description: "Wöhler sintetizou uma substância produzida por seres vivos a partir de compostos de laboratório.", resources: [resource("cianato", "Cianato de amônio", "🧂", "crystal"), resource("calor-ureia", "Aquecimento", "🔥", "energy"), resource("cristais", "Cristais de ureia", "💎", "crystal")], question: question("A síntese da ureia ficou associada a…", ["Wöhler", "Bohr", "Rutherford", "Moseley"], 0, "Friedrich Wöhler realizou essa síntese em 1828.") },
  { id: "periodica", name: "Era da Tabela Periódica", period: "1869", discovery: "Tabela periódica", element: { symbol: "Ga", name: "Gálio", when: "Descoberto em 1875, após previsão de Mendeleev" }, description: "Mendeleev organizou propriedades e massas, deixou lacunas e previu elementos ainda desconhecidos.", resources: [resource("cartas", "Cartas dos elementos", "🃏", "tool"), resource("massas-periodica", "Massas atômicas", "🔢", "tool"), resource("propriedades", "Propriedades", "📊", "tool")], question: question("Mendeleev deixou espaços vazios em sua tabela para…", ["Elementos ainda não descobertos", "Vidrarias", "Reações nucleares", "Substâncias sem átomos"], 0, "As lacunas representavam elementos previstos.") },
  { id: "eletron", name: "Física Atômica", period: "1897", discovery: "Descoberta do elétron", element: { symbol: "He", name: "Hélio", when: "Identificado no Sol em 1868" }, description: "Experimentos com tubos de raios catódicos revelaram partículas negativas muito menores que átomos.", resources: [resource("tubo", "Tubo de raios catódicos", "💡", "tool"), resource("iman", "Ímã", "🧲", "tool"), resource("fonte", "Fonte elétrica", "⚡", "energy")], question: question("Qual partícula tem carga negativa?", ["Próton", "Elétron", "Nêutron", "Núcleo"], 1, "O elétron tem carga elétrica negativa.") },
  { id: "nucleo", name: "Era do Núcleo Atômico", period: "1911", discovery: "Núcleo atômico", element: { symbol: "Au", name: "Ouro", when: "A lâmina de ouro foi central no experimento" }, description: "O desvio de partículas alfa em uma lâmina fina indicou um núcleo pequeno, denso e positivo.", resources: [resource("ouro", "Lâmina de ouro", "🟨", "metal"), resource("alfa", "Partículas alfa", "α", "energy"), resource("detector", "Detector", "📟", "tool")], question: question("O experimento de Rutherford revelou…", ["O núcleo atômico", "A fotossíntese", "O pH", "A destilação"], 0, "Os desvios das partículas alfa indicaram o núcleo.") },
];

export const eraReady = (era: ChemistryEra, collected: Set<string>) => era.resources.every((item) => collected.has(item.id));
export const nextEraIndex = (current: number, total: number) => Math.min(current + 1, Math.max(0, total - 1));
export const adventureWinners = (right: number, wrong: number) => right >= wrong ? "Descobridor concluído" : "Jornada concluída";

/** O que se obtém ao juntar os três recursos de cada era. */
export const ERA_PRODUCTS: Record<string, { name: string; icon: string }> = {
  fogo: { name: "Fogo (combustão)", icon: "🔥" },
  cobre: { name: "Ferramentas de cobre", icon: "🪓" },
  bronze: { name: "Bronze", icon: "🥉" },
  ferro: { name: "Ferro forjado", icon: "⚒️" },
  destilacao: { name: "Água destilada", icon: "💧" },
  polvora: { name: "Pólvora", icon: "💥" },
  alquimia: { name: "Substâncias purificadas", icon: "⚗️" },
  boyle: { name: "Elementos testados por experimentos", icon: "📘" },
  oxigenio: { name: "Gás oxigênio", icon: "🫧" },
  lavoisier: { name: "Lei da conservação da massa", icon: "⚖️" },
  dalton: { name: "Modelo atômico de Dalton", icon: "⚪" },
  ureia: { name: "Ureia sintética", icon: "💎" },
  periodica: { name: "Tabela periódica", icon: "🗂️" },
  eletron: { name: "Elétron", icon: "⚡" },
  nucleo: { name: "Núcleo atômico", icon: "⚛️" },
};

export const eraProduct = (era: ChemistryEra) => ERA_PRODUCTS[era.id] ?? { name: era.discovery, icon: "💡" };

/** Desafio da era: o aluno junta os recursos coletados e identifica o que eles produzem. */
export function combinationQuestion(era: ChemistryEra): RaceQuestion {
  const index = Math.max(0, CHEMISTRY_ERAS.findIndex((item) => item.id === era.id));
  const correct = eraProduct(era).name;
  const distractors: string[] = [];
  for (const step of [4, 7, 10, 2, 5, 8]) {
    const name = eraProduct(CHEMISTRY_ERAS[(index + step) % CHEMISTRY_ERAS.length]).name;
    if (name !== correct && !distractors.includes(name)) distractors.push(name);
    if (distractors.length === 3) break;
  }
  const answer = index % 4;
  const options = [...distractors];
  options.splice(answer, 0, correct);
  const joined = era.resources.map((item) => item.name).join(" + ");
  return {
    question: `Juntando ${joined}, o que você obtém?`,
    options,
    answer,
    why: `${joined} → ${correct}. ${era.description}`,
  };
}
