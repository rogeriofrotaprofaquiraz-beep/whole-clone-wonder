// Corrida das Equipes: as equipes respondem, jogam o dado e avançam no tabuleiro.

/** Casa da chegada; o tabuleiro vai da casa 0 (Início) até ela. */
export const RACE_FINISH = 24;
export const RACE_TEAM_COLORS = ["#2563eb", "#dc2626", "#16a34a", "#eab308"];
export const RACE_TEAM_NAMES = ["Equipe Azul", "Equipe Vermelha", "Equipe Verde", "Equipe Amarela"];

export type RaceSquare = { kind: "star" | "back" | "again"; emoji: string; label: string; delta: number };
const STAR: RaceSquare = { kind: "star", emoji: "⭐", label: "Estrela: avance 2 casas", delta: 2 };
const BACK: RaceSquare = { kind: "back", emoji: "↩️", label: "Tropeço: volte 2 casas", delta: -2 };
const AGAIN: RaceSquare = { kind: "again", emoji: "🎲", label: "Sorte: jogue o dado de novo", delta: 0 };
/** Casas especiais. Nenhum efeito leva a outra casa especial. */
export const RACE_SPECIAL: Record<number, RaceSquare> = {
  3: STAR, 6: AGAIN, 9: BACK, 11: STAR, 14: AGAIN, 17: BACK, 19: STAR, 23: BACK,
};

export type RaceStep = { landed: number; final: number; square?: RaceSquare; extraRoll: boolean };
/** Move a equipe pelo valor do dado e aplica a casa especial onde ela parar. */
export function raceStep(pos: number, roll: number): RaceStep {
  const landed = Math.min(pos + roll, RACE_FINISH);
  const square = landed < RACE_FINISH ? RACE_SPECIAL[landed] : undefined;
  const final = square ? Math.max(0, Math.min(RACE_FINISH, landed + square.delta)) : landed;
  return { landed, final, square, extraRoll: square?.kind === "again" };
}

export const rollDie = (rand = Math.random) => 1 + Math.floor(rand() * 6);

/** O jogo termina quando alguém chega ou quando todas as equipes usaram suas perguntas. */
export const raceOver = (positions: number[], turnsTaken: number, roundsPerTeam: number) =>
  positions.some((p) => p >= RACE_FINISH) || turnsTaken >= roundsPerTeam * positions.length;

/** Equipes vencedoras: quem chegou ou, se ninguém chegou, quem foi mais longe (empates contam). */
export function raceWinners(positions: number[]): number[] {
  const best = Math.max(...positions);
  return positions.map((p, i) => (p === best ? i : -1)).filter((i) => i >= 0);
}

export type RaceQuestion = { question: string; options: string[]; answer: number; why: string };
export const RACE_QUESTIONS: RaceQuestion[] = [
  { question: "Qual é a fórmula da água?", options: ["CO₂", "H₂O", "O₂", "NaCl"], answer: 1, why: "Dois hidrogênios e um oxigênio: H₂O." },
  { question: "Qual partícula tem carga negativa?", options: ["Próton", "Nêutron", "Elétron", "Núcleo"], answer: 2, why: "O elétron é negativo; o próton é positivo." },
  { question: "Qual é o símbolo do sódio?", options: ["S", "So", "Na", "Sd"], answer: 2, why: "Na vem do latim natrium." },
  { question: "Uma solução com pH 2 é…", options: ["Ácida", "Neutra", "Básica", "Salina"], answer: 0, why: "pH menor que 7 indica solução ácida." },
  { question: "A passagem do líquido para o gás se chama…", options: ["Fusão", "Vaporização", "Solidificação", "Condensação"], answer: 1, why: "Vaporização: líquido → gás." },
  { question: "Qual gás as plantas liberam na fotossíntese?", options: ["Oxigênio", "Gás carbônico", "Hélio", "Metano"], answer: 0, why: "A fotossíntese libera O₂ e consome CO₂." },
  { question: "Qual elemento tem número atômico 1?", options: ["Hélio", "Hidrogênio", "Lítio", "Carbono"], answer: 1, why: "O hidrogênio tem 1 próton." },
  { question: "Qual vidraria mede volumes com precisão?", options: ["Béquer", "Proveta", "Pipeta volumétrica", "Funil"], answer: 2, why: "A pipeta volumétrica é a mais precisa da lista." },
  { question: "Sal de cozinha é o…", options: ["Cloreto de sódio", "Carbonato de cálcio", "Sulfato de cobre", "Bicarbonato"], answer: 0, why: "NaCl: cloreto de sódio." },
  { question: "Qual destes é um gás nobre?", options: ["Cloro", "Neônio", "Nitrogênio", "Flúor"], answer: 1, why: "O neônio está no grupo 18." },
  { question: "Separar areia da água usando papel é…", options: ["Destilação", "Filtração", "Evaporação", "Sublimação"], answer: 1, why: "O papel de filtro retém a areia." },
  { question: "A ferrugem é resultado de…", options: ["Fusão", "Oxidação", "Evaporação", "Diluição"], answer: 1, why: "O ferro reage com oxigênio e água e oxida." },
  { question: "Qual destes metais é líquido à temperatura ambiente?", options: ["Ferro", "Prata", "Mercúrio", "Cobre"], answer: 2, why: "O mercúrio derrete a −39 °C." },
  { question: "Quantos átomos há em uma molécula de CO₂?", options: ["2", "3", "4", "5"], answer: 1, why: "Um carbono e dois oxigênios." },
  { question: "O núcleo do átomo tem…", options: ["Prótons e nêutrons", "Só elétrons", "Elétrons e prótons", "Só nêutrons"], answer: 0, why: "Os elétrons ficam na eletrosfera." },
  { question: "Qual é o símbolo do ouro?", options: ["Ou", "Go", "Au", "Ag"], answer: 2, why: "Au vem do latim aurum; Ag é a prata." },
  { question: "Misturar ácido e base produz…", options: ["Sal e água", "Só gás", "Metal", "Óleo"], answer: 0, why: "É a reação de neutralização." },
  { question: "A queima precisa de combustível, calor e…", options: ["Água", "Oxigênio", "Hélio", "Sal"], answer: 1, why: "É o triângulo do fogo." },
  { question: "Quem organizou a tabela periódica por massas em 1869?", options: ["Dalton", "Mendeleev", "Bohr", "Lavoisier"], answer: 1, why: "Mendeleev até deixou espaços para elementos não descobertos." },
  { question: "Água e óleo formam uma mistura…", options: ["Homogênea", "Heterogênea", "Pura", "Gasosa"], answer: 1, why: "Dá para ver as duas fases." },
  { question: "Qual destes é um metal?", options: ["Enxofre", "Carbono", "Alumínio", "Oxigênio"], answer: 2, why: "O alumínio é um metal leve, usado em latas." },
  { question: "Qual unidade mede a quantidade de matéria?", options: ["Grama", "Mol", "Litro", "Kelvin"], answer: 1, why: "1 mol ≈ 6,02 × 10²³ partículas." },
  { question: "O gelo virando água é uma…", options: ["Fusão", "Ebulição", "Condensação", "Sublimação"], answer: 0, why: "Fusão: sólido → líquido." },
  { question: "Qual gás forma a espuma de bicarbonato com vinagre?", options: ["O₂", "H₂", "CO₂", "N₂"], answer: 2, why: "A reação libera gás carbônico." },
  { question: "O pH da água pura a 25 °C é…", options: ["0", "5", "7", "14"], answer: 2, why: "A água pura é neutra." },
  { question: "Isótopos têm o mesmo número de…", options: ["Nêutrons", "Prótons", "Massa", "Elétrons ganhos"], answer: 1, why: "Mudam apenas os nêutrons." },
  { question: "Qual é o principal gás do ar?", options: ["Oxigênio", "Nitrogênio", "Gás carbônico", "Argônio"], answer: 1, why: "O ar tem cerca de 78% de nitrogênio." },
  { question: "Um catalisador…", options: ["É consumido na reação", "Acelera a reação", "Para a reação", "Muda o produto"], answer: 1, why: "Ele acelera sem ser consumido." },
  { question: "Qual elemento forma o diamante e o grafite?", options: ["Silício", "Carbono", "Boro", "Ferro"], answer: 1, why: "São formas diferentes do carbono." },
  { question: "Bolinhas de naftalina que somem viram gás por…", options: ["Fusão", "Sublimação", "Condensação", "Filtração"], answer: 1, why: "Sublimação: sólido → gás direto." },
];
