import { describe, expect, it } from "vitest";
import { TECHNOLOGY_TREE, canDevelopTechnology, civilizationComplete, nextTechnology, technologyCode } from "./adventureTechnology";

describe("árvore de evolução da civilização", () => {
  it("começa na coleta e só permite a próxima tecnologia depois da anterior", () => {
    expect(nextTechnology([])?.id).toBe("coleta-manual");
    expect(canDevelopTechnology([], "pedra-lascada")).toBe(false);
    expect(canDevelopTechnology([], "coleta-manual")).toBe(true);
    expect(nextTechnology(["coleta-manual"])?.id).toBe("pedra-lascada");
    expect(canDevelopTechnology(["coleta-manual"], "pedra-lascada")).toBe(true);
  });

  it("termina no acelerador com todos os elementos superpesados pedidos", () => {
    const last = TECHNOLOGY_TREE.at(-1);
    expect(last?.id).toBe("acelerador-particulas");
    expect(last?.unlocks).toEqual(expect.arrayContaining(["Tecnécio", "Netúnio", "Plutônio", "Amerício", "Oganessônio"]));
    expect(civilizationComplete(TECHNOLOGY_TREE.map((item) => item.id))).toBe(true);
    expect(nextTechnology(TECHNOLOGY_TREE.map((item) => item.id))).toBeNull();
  });

  it("mantém quantidades e receitas importantes da especificação", () => {
    const corda = TECHNOLOGY_TREE.find((item) => item.id === "corda-vegetal");
    const cabana = TECHNOLOGY_TREE.find((item) => item.id === "cabana-madeira");
    const armadura = TECHNOLOGY_TREE.find((item) => item.id === "armadura-ferro");
    expect(corda?.materials).toEqual([{ name: "Fibras vegetais", amount: 10 }]);
    expect(cabana?.materials).toEqual(expect.arrayContaining([{ name: "Troncos", amount: 50 }, { name: "Cordas", amount: 25 }]));
    expect(armadura?.materials).toEqual(expect.arrayContaining([{ name: "Barras de ferro", amount: 40 }, { name: "Couros", amount: 15 }]));
  });

  it("numera as tecnologias em sequência sem itens duplicados", () => {
    expect(new Set(TECHNOLOGY_TREE.map((item) => item.id)).size).toBe(TECHNOLOGY_TREE.length);
    expect(technologyCode(0)).toBe("0001");
    expect(technologyCode(1)).toBe("0002");
    expect(technologyCode(2)).toBe("0003");
    expect(TECHNOLOGY_TREE.every((item) => item.unlocks.length > 0)).toBe(true);
  });
});
