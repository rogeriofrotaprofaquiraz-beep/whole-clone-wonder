import { describe, expect, it } from "vitest";
import { eliminateTwo, millionPrizes } from "./millionGame";
import { letterCount, maskWheelPhrase, parseWheelPhrases, wheelAnswer, wheelSolved, wheelWinners, WHEEL_SAMPLE } from "./wheelGame";

describe("Roda a Roda Escolar", () => {
  it("aceita frases personalizadas sem linhas vazias ou repetidas", () => {
    expect(parseWheelPhrases("ÁTOMO | O elétron é negativo\n\nÁTOMO | O elétron é negativo")).toHaveLength(1);
    expect(parseWheelPhrases(WHEEL_SAMPLE).length).toBeGreaterThanOrEqual(15);
  });
  it("conta letras sem diferenciar acentos e revela somente as escolhidas", () => {
    expect(letterCount("Átomo", "A")).toBe(1);
    expect(maskWheelPhrase("Água", new Set(["A", "G"]))).toBe("Ág_a");
    expect(wheelSolved("Água", new Set(["A", "G", "U"]))).toBe(true);
    expect(wheelAnswer("agua!", "Água")).toBe(true);
  });
  it("reconhece vitória e empate das equipes", () => {
    expect(wheelWinners([500, 800, 800])).toEqual([1, 2]);
  });
});

describe("Show do Milhão Escolar", () => {
  it("mantém a escada progressiva no tamanho escolhido", () => {
    for (const count of [3, 5, 10, 15]) {
      const prizes = millionPrizes(count);
      expect(prizes).toHaveLength(count);
      expect(prizes.every((prize, index) => index === 0 || prize > prizes[index - 1])).toBe(true);
      expect(prizes.at(-1)).toBe(1000000);
    }
  });
  it("elimina exatamente duas alternativas erradas", () => {
    const removed = eliminateTwo(["A", "B", "C", "D"], 2, () => 0.2);
    expect(removed.size).toBe(2);
    expect(removed.has(2)).toBe(false);
  });
});
