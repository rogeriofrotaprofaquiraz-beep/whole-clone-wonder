import { describe, expect, it } from "vitest";
import { CHEMISTRY_ERAS } from "./chemistryEras";
import { PERIODIC_CELLS } from "./periodicDiscoveries";
import { ELEMENT_HISTORY, adventureRoundQuestion, answerSlot, miningHits, revealElements, roundNumber, tableComplete } from "./adventureProgress";

describe("Aventura sem limite de rodadas", () => {
  it("cobre exatamente os 118 elementos da tabela", () => {
    const symbols = ELEMENT_HISTORY.map((item) => item.symbol);
    expect(new Set(symbols).size).toBe(118);
    expect([...symbols].sort()).toEqual(PERIODIC_CELLS.map((cell) => cell.symbol).sort());
  });

  it("só termina quando a tabela inteira foi revelada", () => {
    let revealed: string[] = [];
    let rounds = 0;
    while (!tableComplete(revealed)) {
      revealed = revealElements(revealed, CHEMISTRY_ERAS[rounds % CHEMISTRY_ERAS.length], true);
      rounds += 1;
    }
    expect(revealed).toHaveLength(118);
    expect(rounds).toBeGreaterThan(CHEMISTRY_ERAS.length); // passa do primeiro ciclo
  });

  it("acerto revela mais elementos que erro", () => {
    const era = CHEMISTRY_ERAS[0];
    expect(revealElements([], era, true)).toHaveLength(3);
    expect(revealElements([], era, false)).toHaveLength(2);
  });

  it("nunca insere o elemento de uma era futura fora da sequência histórica", () => {
    const ultimaEra = CHEMISTRY_ERAS[CHEMISTRY_ERAS.length - 1];
    expect(revealElements([], ultimaEra, true)).toEqual(["C", "S", "Cu"]);
    expect(revealElements(["C", "S", "Cu"], ultimaEra, false)).toEqual(["C", "S", "Cu", "Au", "Ag"]);
  });

  it("a partir do segundo ciclo as perguntas mudam e a resposta fica onde o servidor espera", () => {
    CHEMISTRY_ERAS.forEach((era, index) => {
      for (const cycle of [0, 1, 2, 3]) {
        const question = adventureRoundQuestion(era, cycle);
        expect(question.options).toHaveLength(4);
        expect(new Set(question.options).size).toBe(4);
        expect(question.answer).toBe(answerSlot(index, cycle));
      }
      expect(adventureRoundQuestion(era, 1).question).not.toBe(adventureRoundQuestion(era, 0).question);
    });
    expect(roundNumber(1, 3)).toBe(18);
  });

  it("garimpar com a pedra pede mais golpes que a picareta e fica mais difícil a cada ciclo", () => {
    expect(miningHits("stone", 0)).toBeGreaterThan(miningHits("pick", 0));
    expect(miningHits("stone", 1)).toBeGreaterThan(miningHits("stone", 0));
  });
});
