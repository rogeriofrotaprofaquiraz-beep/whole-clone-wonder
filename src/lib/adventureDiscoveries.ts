import { CHEMISTRY_ERAS, type ChemistryEra } from "./chemistryEras";

export const ELEMENT_EXPLANATIONS: Record<string, string> = {
  C: "O carbono (número atômico 6) forma até quatro ligações. Está no carvão, no grafite, no diamante e nas moléculas dos seres vivos. Na queima do carvão, reage com oxigênio e libera energia.",
  Cu: "O cobre (número atômico 29) é um metal avermelhado, maleável e excelente condutor elétrico. Foi um dos primeiros metais trabalhados pela humanidade e hoje aparece em fios e circuitos.",
  Sn: "O estanho (número atômico 50) é um metal que, misturado ao cobre, forma o bronze. Também protege outros metais contra corrosão e participa de ligas usadas em soldas.",
  Fe: "O ferro (número atômico 26) é usado em estruturas e ferramentas. Com pequenas quantidades de carbono, forma o aço. Também faz parte da hemoglobina, que transporta oxigênio no sangue.",
  Hg: "O mercúrio (número atômico 80) é um metal líquido à temperatura ambiente. Seus vapores e compostos podem ser tóxicos: ele deve ser estudado sem manuseio e sem aquecimento em atividades escolares.",
  S: "O enxofre (número atômico 16) é um não metal frequentemente encontrado como sólido amarelo. Está em minerais e em proteínas, e é matéria-prima para a produção de ácido sulfúrico. Misturas energéticas não devem ser reproduzidas em casa.",
  Au: "O ouro (número atômico 79) é um metal muito maleável e resistente à corrosão. Pode formar lâminas finíssimas, como a usada no experimento de Rutherford, e também é empregado em contatos eletrônicos.",
  P: "O fósforo (número atômico 15) está nos fosfatos, no DNA e no ATP, molécula ligada à energia das células. Foi isolado por Hennig Brand em 1669. Algumas formas são muito reativas e não devem ser manuseadas por alunos.",
  O: "O oxigênio (número atômico 8) forma o gás O₂, cerca de 21% do ar. Participa da respiração e sustenta muitas combustões, mas não é um combustível. Também compõe a água e vários minerais.",
  N: "O nitrogênio (número atômico 7) forma o gás N₂, cerca de 78% do ar. Compõe proteínas, DNA e ureia. Plantas utilizam compostos nitrogenados para crescer, com participação do ciclo do nitrogênio.",
  H: "O hidrogênio (número atômico 1) é o elemento mais leve e abundante no Universo. Está na água e nas moléculas orgânicas. Foi estudado por Cavendish em 1766 e recebeu seu nome por sua relação com a formação de água.",
  Ga: "O gálio (número atômico 31) é um metal que derrete próximo de 30 °C. Sua descoberta em 1875 confirmou previsões de Mendeleev e mostrou a força da organização periódica. Seus compostos são usados em semicondutores.",
  He: "O hélio (número atômico 2) é um gás nobre pouco reativo. Foi identificado no espectro do Sol em 1868, antes de ser encontrado na Terra. É usado em balões e no resfriamento de equipamentos científicos.",
};

export function discoveryTimeline(ids: string[]): ChemistryEra[] {
  return CHEMISTRY_ERAS.filter((era) => ids.includes(era.id));
}

export function resourceClues(era: ChemistryEra, collected: Set<string>): string[] {
  const places = ["a noroeste (esquerda e acima do ponto inicial)", "a nordeste (direita e acima do ponto inicial)", "ao sul (abaixo do ponto inicial)"];
  return era.resources.flatMap((resource, index) => collected.has(resource.id) ? [] : [`${resource.icon} ${resource.name}: procure ${places[index]}.`]);
}