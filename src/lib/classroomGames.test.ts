import { describe, it, expect } from "vitest";
import {
  STOP_CATEGORIES, stopLetters, validStopAnswer, scoreStopRound,
  maskWord, hangWrong, hangSolved, HANG_WORDS, BALLOONS,
  whoPoints, whoMatches, WHO_ITEMS, WHO_POINTS,
  TIMELINES, pickTimeline, timelineCorrect,
  DETECTIVE_CASES, remainingSuspects, memoryOk, KID_MOLECULES, KID_ATOMS,
  parseSecretWords, SECRET_WORD_SAMPLE, secretRoomProgress,
  bingoEntries, generateBingoCards, hasBingo, BINGO_CELLS,
} from "./classroomGames";

const cat = (k: string) => STOP_CATEGORIES.find((c) => c.key === k)!;

describe("Stop · Adedonha", () => {
  it("aceita resposta com acento e maiúscula na letra sorteada", () => {
    expect(validStopAnswer(cat("elemento"), "S", "Sódio")).toBe(true);
    expect(validStopAnswer(cat("laboratorio"), "B", "Béquer")).toBe(true);
  });
  it("recusa resposta com outra letra ou fora da categoria", () => {
    expect(validStopAnswer(cat("elemento"), "B", "Sódio")).toBe(false);
    expect(validStopAnswer(cat("elemento"), "B", "Banana")).toBe(false);
  });
  it("acerta a rodada com pelo menos 3 categorias válidas", () => {
    expect(scoreStopRound("C", { elemento: "cobre", substancia: "cafeína", laboratorio: "cadinho" }).ok).toBe(true);
    expect(scoreStopRound("C", { elemento: "cobre", substancia: "cafeína" }).ok).toBe(false);
  });
  it("só sorteia letras com resposta em pelo menos 4 categorias", () => {
    const letters = stopLetters();
    expect(letters.length).toBeGreaterThan(8);
    for (const l of letters) expect(STOP_CATEGORIES.filter((c) => c.words.some((w) => w.startsWith(l.toLowerCase()))).length).toBeGreaterThanOrEqual(4);
  });
});

describe("Força dos Balões", () => {
  it("a letra sem acento revela a letra acentuada", () => {
    expect(maskWord("ÁTOMO", new Set(["A"])).join("")).toBe("Á____");
  });
  it("cada letra errada estoura um balão e a palavra é resolvida com todas as letras", () => {
    expect(hangWrong("OURO", new Set(["O", "X", "Z"]))).toBe(2);
    expect(hangSolved("OURO", new Set(["O", "U", "R"]))).toBe(true);
    expect(BALLOONS).toBe(6);
  });
  it("espaços não precisam ser adivinhados", () => {
    expect(hangSolved("TABELA PERIÓDICA", new Set("TABELPRIODC".split("")))).toBe(true);
  });
  it("todas as palavras têm dica", () => { for (const w of HANG_WORDS) expect(w.hint.length).toBeGreaterThan(5); });
});

describe("Quem Sou Eu?", () => {
  it("100 pontos com 1 pista até 10 pontos com 6", () => {
    expect(whoPoints(1)).toBe(100);
    expect(whoPoints(3)).toBe(60);
    expect(whoPoints(6)).toBe(10);
  });
  it("aceita nome, símbolo e apelidos sem acento", () => {
    const he = WHO_ITEMS.find((w) => w.answer === "Hélio")!;
    expect(whoMatches("helio", he)).toBe(true);
    expect(whoMatches("He", he)).toBe(true);
    expect(whoMatches("hidrogenio", he)).toBe(false);
  });
  it("cada personagem tem uma pista para cada faixa de pontos", () => {
    for (const w of WHO_ITEMS) expect(w.clues).toHaveLength(WHO_POINTS.length);
  });
});

describe("Linha do Tempo", () => {
  it("mantém a ordem correta ao escolher 5 eventos", () => {
    const set = TIMELINES[0];
    const picked = pickTimeline(set);
    expect(picked).toHaveLength(5);
    const pos = picked.map((e) => set.events.indexOf(e));
    expect([...pos].sort((a, b) => a - b)).toEqual(pos);
  });
  it("só acerta com todos os eventos no lugar", () => {
    const ev = TIMELINES[2].events;
    expect(timelineCorrect(ev, [...ev])).toBe(true);
    expect(timelineCorrect(ev, [ev[1], ev[0], ...ev.slice(2)])).toBe(false);
  });
});

describe("Detetive da Turma", () => {
  it("com todas as pistas, sobra exatamente o culpado de cada caso", () => {
    for (const c of DETECTIVE_CASES) {
      const left = remainingSuspects(c, c.clues.map((_, i) => i));
      expect(left.map((s) => s.id)).toEqual([c.culprit]);
    }
  });
  it("nenhuma pista elimina o culpado", () => {
    for (const c of DETECTIVE_CASES) for (const cl of c.clues) expect(cl.eliminates).not.toContain(c.culprit);
  });
});

describe("Kit Química Kids", () => {
  it("memória aceita até o dobro de tentativas do número de pares", () => {
    expect(memoryOk(3, 6)).toBe(true);
    expect(memoryOk(3, 7)).toBe(false);
  });
  it("toda molécula usa átomos com cor definida", () => {
    for (const m of KID_MOLECULES) for (const el of Object.keys(m.atoms)) expect(KID_ATOMS[el]).toBeDefined();
  });
});

describe("Palavra Secreta", () => {
  it("lê palavra e três proibidas, sem repetir conceitos", () => {
    const words = parseSecretWords("Oxigênio - respirar, gás, O\nOxigênio - repetida\nÁtomo | partícula, pequeno");
    expect(words).toEqual([
      { word: "Oxigênio", forbidden: ["respirar", "gás", "O"], clue: "" },
      { word: "Átomo", forbidden: ["partícula", "pequeno"], clue: "" },
    ]);
  });
  it("a lista pronta tem pelo menos 15 palavras para a maior rodada", () => {
    expect(parseSecretWords(SECRET_WORD_SAMPLE).length).toBeGreaterThanOrEqual(15);
  });
});

describe("Sala Secreta", () => {
  it("abre um cadeado por acerto e só escapa com todos abertos", () => {
    expect(secretRoomProgress([true, false, true])).toEqual({ opened: 2, escaped: false });
    expect(secretRoomProgress([true, true, true])).toEqual({ opened: 3, escaped: true });
    expect(secretRoomProgress([]).escaped).toBe(false);
  });
});

describe("Bingo Escolar", () => {
  const entries = bingoEntries(parseSecretWords(SECRET_WORD_SAMPLE));
  it("gera cartelas 4×4 diferentes e sem palavra repetida dentro da mesma", () => {
    const cards = generateBingoCards(entries, 8);
    expect(cards).toHaveLength(8);
    expect(new Set(cards.map((card) => card.map((x) => x.word).join("|"))).size).toBe(8);
    for (const card of cards) {
      expect(card).toHaveLength(BINGO_CELLS);
      expect(new Set(card.map((x) => x.word)).size).toBe(BINGO_CELLS);
    }
  });
  it("exige 16 palavras diferentes para montar uma cartela", () => {
    expect(() => generateBingoCards(entries.slice(0, 15), 1)).toThrow("16 palavras diferentes");
  });
  it("reconhece linha, coluna e diagonal, mas não três marcações", () => {
    expect(hasBingo(new Set([0, 1, 2, 3]))).toBe(true);
    expect(hasBingo(new Set([1, 5, 9, 13]))).toBe(true);
    expect(hasBingo(new Set([0, 5, 10, 15]))).toBe(true);
    expect(hasBingo(new Set([0, 1, 2]))).toBe(false);
  });
});
