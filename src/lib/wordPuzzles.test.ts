import { describe, it, expect } from "vitest";
import { parsePuzzleWords, buildWordSearch, wordSearchSize } from "./wordPuzzles";

describe("Caça-palavras e cruzadinha", () => {
  it("lê uma palavra por linha com a dica depois do traço", () => {
    const { words } = parsePuzzleWords("Oxigênio - gás que respiramos\n2. Átomo: menor parte\nProveta");
    expect(words).toEqual([
      { word: "Oxigênio", answer: "OXIGENIO", clue: "gás que respiramos" },
      { word: "Átomo", answer: "ATOMO", clue: "menor parte" },
      { word: "Proveta", answer: "PROVETA", clue: "" },
    ]);
  });
  it("deixa de fora repetidas e palavras longas demais", () => {
    const { words, skipped } = parsePuzzleWords("Ferro\nferro\nX\nDesoxirribonucleico");
    expect(words.map((w) => w.answer)).toEqual(["FERRO"]);
    expect(skipped).toEqual(["ferro", "X", "Desoxirribonucleico"]);
  });
  it("a grade cabe a maior palavra", () => {
    expect(wordSearchSize(["CATALISADOR", "FERRO"])).toBeGreaterThanOrEqual(11);
  });
  it("cada palavra colocada aparece na grade nas casas marcadas", () => {
    const answers = ["OXIGENIO", "CARBONO", "ATOMO", "PROVETA", "SODIO"];
    const ws = buildWordSearch(answers);
    expect(ws.placed.length + ws.missing.length).toBe(answers.length);
    for (const p of ws.placed) expect(p.cells.map(([r, c]) => ws.letters[r][c]).join("")).toBe(p.answer);
  });
});
