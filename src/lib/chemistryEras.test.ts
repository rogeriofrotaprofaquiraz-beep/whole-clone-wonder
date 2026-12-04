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
