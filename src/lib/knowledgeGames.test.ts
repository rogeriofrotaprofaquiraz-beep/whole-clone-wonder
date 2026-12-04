import { describe, expect, it } from "vitest";
import {
  CONNECTION_SAMPLE, QUIZ_SHOW_CATEGORIES, QUIZ_VALUES, TRUE_FALSE_STATEMENTS, TUG_WIN_PULLS,
  balancedGroups, buildConnectionDeck, drawStudent, generateNavalFleet, navalAllSunk,
  navalShipAt, navalShipSunk, parseConnectionPairs, parseStudentNames, quizShowWinners, tugPosition, tugWinner,
} from "./classroomGames";
import { coinsFor } from "./miniGames";

const seeded = () => {
  let value = 42;
  return () => { value = (value * 1664525 + 1013904223) % 4294967296; return value / 4294967296; };
};

describe("Sorteador de Alunos e Grupos", () => {
  const names = parseStudentNames("Ana\nBruno\nAna\nCarla\nDavi\nEduarda\nFelipe\nGiovana\nHeitor\nIsabela\nJoão");
  it("remove linhas vazias e nomes repetidos", () => {
    expect(names).toHaveLength(10);
    expect(names[0]).toBe("Ana");
  });
  it("não sorteia ausente nem repete nome no mesmo ciclo", () => {
    const absent = new Set(["Ana"]);
    const drawn = new Set<string>();
    for (let index = 0; index < 9; index++) {
      const selected = drawStudent(names, absent, drawn, () => 0);
      expect(selected).not.toBe("Ana");
      expect(selected).not.toBeNull();
      drawn.add(selected!);
    }
    expect(drawn.size).toBe(9);
    expect(drawStudent(names, absent, drawn, () => 0)).toBeNull();
  });
  it("monta três grupos equilibrados e mantém ausentes de fora", () => {
    const groups = balancedGroups(names, new Set(["Ana"]), 3, seeded());
    expect(groups.map((group) => group.length)).toEqual([3, 3, 3]);
    expect(groups.flat()).toHaveLength(9);
    expect(groups.flat()).not.toContain("Ana");
    expect(Math.max(...groups.map((group) => group.length)) - Math.min(...groups.map((group) => group.length))).toBeLessThanOrEqual(1);
  });
});

describe("Memória das Conexões", () => {
  it("lê conceito e definição e cria exatamente duas cartas por par", () => {
    const pairs = parseConnectionPairs(CONNECTION_SAMPLE);
    expect(pairs).toHaveLength(15);
    const deck = buildConnectionDeck(pairs, seeded());
    expect(deck).toHaveLength(30);
    for (const pair of pairs) {
      const cards = deck.filter((card) => card.pairId === pair.id);
      expect(cards).toHaveLength(2);
      expect(new Set(cards.map((card) => card.side))).toEqual(new Set(["concept", "definition"]));
    }
  });
});

describe("Cabo de Guerra e Verdadeiro ou Falso", () => {
  it("somente o acerto puxa uma casa para o lado da equipe", () => {
    expect(tugPosition(0, 0, true)).toBe(-1);
    expect(tugPosition(0, 1, true)).toBe(1);
    expect(tugPosition(0, 0, true, 2)).toBe(-2);
    expect(tugPosition(0, 1, true, 2)).toBe(2);
    expect(tugPosition(2, 0, false)).toBe(2);
    expect(tugPosition(-TUG_WIN_PULLS, 0, true)).toBe(-TUG_WIN_PULLS);
    expect(tugWinner(-TUG_WIN_PULLS)).toBe(0);
    expect(tugWinner(TUG_WIN_PULLS)).toBe(1);
    expect(tugWinner(0)).toBeNull();
  });
  it("oferece 30 afirmações e mantém a recompensa de 4 por acerto e 1 por erro", () => {
    expect(TRUE_FALSE_STATEMENTS).toHaveLength(30);
    expect(coinsFor(2, 1)).toBe(9);
  });
});

describe("Quiz Show", () => {
  it("tem seis categorias, cinco valores e 30 perguntas sem repetição", () => {
    expect(QUIZ_SHOW_CATEGORIES).toHaveLength(6);
    expect(QUIZ_VALUES).toEqual([100, 200, 300, 400, 500]);
    const questions = QUIZ_SHOW_CATEGORIES.flatMap((category) => category.questions);
    expect(questions).toHaveLength(30);
    expect(new Set(questions.map((question) => question.question)).size).toBe(30);
  });
  it("reconhece vitória e empate no placar", () => {
    expect(quizShowWinners([500, 700])).toEqual([1]);
    expect(quizShowWinners([500, 500])).toEqual([0, 1]);
  });
});

describe("Batalha Naval do Conhecimento", () => {
  it("posiciona 12 casas sem sobreposição e reconhece navio e frota afundados", () => {
    const fleet = generateNavalFleet(6, seeded());
    const cells = fleet.flatMap((ship) => ship.cells);
    expect(cells).toHaveLength(12);
    expect(new Set(cells).size).toBe(12);
    expect(cells.every((cell) => cell >= 0 && cell < 36)).toBe(true);
    const ship = fleet[0];
    expect(navalShipAt(fleet, ship.cells[0])).toEqual(ship);
    expect(navalShipSunk(ship, new Set(ship.cells))).toBe(true);
    expect(navalAllSunk(fleet, new Set(cells))).toBe(true);
    expect(navalAllSunk(fleet, new Set(ship.cells))).toBe(false);
  });
});
