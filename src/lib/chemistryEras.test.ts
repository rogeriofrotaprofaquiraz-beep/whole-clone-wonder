import { describe, expect, it } from "vitest";
import { CHEMISTRY_ERAS, eraReady, nextEraIndex } from "./chemistryEras";

describe("Eras da Química", () => {
  it("oferece 15 descobertas cronológicas com três recursos e um desafio cada", () => {
    expect(CHEMISTRY_ERAS).toHaveLength(15);
    for (const era of CHEMISTRY_ERAS) {
      expect(era.resources).toHaveLength(3);
      expect(new Set(era.resources.map((resource) => resource.id)).size).toBe(3);
      expect(era.question.options).toHaveLength(4);
      expect(era.question.answer).toBeGreaterThanOrEqual(0);
      expect(era.question.answer).toBeLessThan(4);
    }
    expect(CHEMISTRY_ERAS[0].discovery).toBe("Domínio do fogo");
    expect(CHEMISTRY_ERAS[2].discovery).toBe("Liga de bronze");
    expect(CHEMISTRY_ERAS[14].discovery).toBe("Núcleo atômico");
  });
  it("só libera a descoberta depois de reunir todos os recursos", () => {
    const era = CHEMISTRY_ERAS[0];
    expect(eraReady(era, new Set())).toBe(false);
    expect(eraReady(era, new Set(era.resources.slice(0, 2).map((resource) => resource.id)))).toBe(false);
    expect(eraReady(era, new Set(era.resources.map((resource) => resource.id)))).toBe(true);
    expect(nextEraIndex(0, 15)).toBe(1);
  });
});

describe("desafio de juntar os recursos", () => {
  it("pergunta o que os três recursos produzem e marca o produto da era como resposta", async () => {
    const { combinationQuestion } = await import("./chemistryEras");
    const fire = combinationQuestion(CHEMISTRY_ERAS[0]);
    expect(fire.question).toBe("Juntando Galhos secos + Sílex + Capim seco, o que você obtém?");
    expect(fire.options[fire.answer]).toBe("Fogo (combustão)");
    const bronze = combinationQuestion(CHEMISTRY_ERAS[2]);
    expect(bronze.options[bronze.answer]).toBe("Bronze");
  });
  it("oferece quatro alternativas distintas, sem letras soltas, em todas as eras", async () => {
    const { combinationQuestion } = await import("./chemistryEras");
    for (const era of CHEMISTRY_ERAS) {
      const item = combinationQuestion(era);
      expect(new Set(item.options).size).toBe(4);
      expect(item.options.some((option) => /^[A-E]$/.test(option))).toBe(false);
    }
  });
});
