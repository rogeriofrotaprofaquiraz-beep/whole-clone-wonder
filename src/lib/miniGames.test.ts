import { describe, it, expect } from "vitest";
import { coinsFor, cellVoltage, sameAtoms, rounds, norm, CELLS } from "./miniGames";

describe("minijogos", () => {
  it("4 moedas por acerto e 1 por erro", () => { expect(coinsFor(3, 2)).toBe(14); });
  it("pilha Zn/Cu dá 1,10 V", () => {
    expect(cellVoltage(CELLS.find(c => c.metal === "Zn")!, CELLS.find(c => c.metal === "Cu")!)).toBe(1.1);
  });
  it("H2O reconhecida", () => { expect(sameAtoms({ H: 2, O: 1 }, { O: 1, H: 2 })).toBe(true); expect(sameAtoms({ H: 1 }, { H: 2 })).toBe(false); });
  it("15 rodadas mesmo com lista menor", () => { expect(rounds([1, 2, 3], 15)).toHaveLength(15); });
  it("CO₂ e co2 são iguais", () => { expect(norm("CO₂")).toBe(norm("co2")); });
});

import { analyzeStructure, cycleBond, type Bond, type PlacedAtom } from "./miniGames";
const at = (id: number, el: string): PlacedAtom => ({ id, el, x: 0, y: 0 });

describe("ligações estáveis", () => {
  it("CO₂ com duas ligações duplas é estável", () => {
    const atoms = [at(1, "C"), at(2, "O"), at(3, "O")];
    const bonds: Bond[] = [{ a: 1, b: 2, order: 2 }, { a: 1, b: 3, order: 2 }];
    expect(analyzeStructure(atoms, bonds, { C: 1, O: 2 }).ok).toBe(true);
  });
  it("CO₂ com ligações simples avisa que faltam 2 no C e 1 em cada O", () => {
    const atoms = [at(1, "C"), at(2, "O"), at(3, "O")];
    const r = analyzeStructure(atoms, [{ a: 1, b: 2, order: 1 }, { a: 1, b: 3, order: 1 }], { C: 1, O: 2 });
    expect(r.ok).toBe(false);
    expect(r.messages).toContain("C1: faltam 2 ligações (faz 4)");
    expect(r.messages).toContain("O1: falta 1 ligação (faz 2)");
  });
  it("H com ligação dupla avisa que sobra 1", () => {
    const r = analyzeStructure([at(1, "O"), at(2, "H")], [{ a: 1, b: 2, order: 2 }]);
    expect(r.messages).toContain("H1: sobra 1 ligação (faz só 1)");
  });
  it("avisa átomos faltando e sobrando", () => {
    const r = analyzeStructure([at(1, "C"), at(2, "H")], [], { C: 1, O: 2 });
    expect(r.messages).toContain("Faltam 2 átomos de O");
    expect(r.messages).toContain("Sobra 1 átomo de H");
  });
  it("benzeno com duplas alternadas é estável", () => {
    const atoms: PlacedAtom[] = [];
    const bonds: Bond[] = [];
    for (let i = 1; i <= 6; i++) { atoms.push(at(i, "C"), at(i + 6, "H")); bonds.push({ a: i, b: i + 6, order: 1 }, { a: i, b: (i % 6) + 1, order: i % 2 ? 2 : 1 }); }
    expect(analyzeStructure(atoms, bonds, { C: 6, H: 6 }).ok).toBe(true);
  });
  it("partes soltas não são estáveis", () => {
    const r = analyzeStructure([at(1, "H"), at(2, "H"), at(3, "H"), at(4, "H")], [{ a: 1, b: 2, order: 1 }, { a: 3, b: 4, order: 1 }]);
    expect(r.connected).toBe(false);
    expect(r.ok).toBe(false);
  });
  it("tocar na ligação troca simples → dupla → tripla → remove", () => {
    let b = cycleBond([], 1, 2);
    expect(b[0].order).toBe(1);
    b = cycleBond(b, 2, 1); expect(b[0].order).toBe(2);
    b = cycleBond(b, 1, 2); expect(b[0].order).toBe(3);
    expect(cycleBond(b, 1, 2)).toHaveLength(0);
  });
});
