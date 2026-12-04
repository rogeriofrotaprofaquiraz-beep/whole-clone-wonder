import { describe, expect, it } from "vitest";
import { CHEMISTRY_ERAS } from "./chemistryEras";
import { ERA_EXPERIMENTS, consumedResourceId, eraExperiment, sequenceClues, sequenceFeedback, sequenceMatches } from "./eraExperiments";

describe("experimentos das eras", () => {
  it("oferece três ações usando cada recurso uma única vez em todas as fases", () => {
    for (const era of CHEMISTRY_ERAS) {
      const item = eraExperiment(era);
      expect(item.steps).toHaveLength(3);
      expect(new Set(item.steps.map((entry) => entry.resourceId))).toEqual(new Set(era.resources.map((entry) => entry.id)));
      expect(item.equation.length).toBeGreaterThan(10);
      expect(item.learning.length).toBeGreaterThan(40);
    }
    expect(Object.keys(ERA_EXPERIMENTS)).toHaveLength(CHEMISTRY_ERAS.length);
  });

  it("aceita somente a sequência correta do fogo", () => {
    const item = eraExperiment("fogo");
    expect(sequenceMatches(item, ["capim", "galho", "silex"])).toBe(true);
    expect(sequenceMatches(item, ["galho", "silex", "capim"])).toBe(false);
    expect(sequenceMatches(item, ["capim", "galho"])).toBe(false);
  });

  it("mostra uma pista da primeira etapa errada sem alterar a lista recebida", () => {
    const item = eraExperiment("destilacao");
    const resources = ["calor-dest", "agua-dest", "vidro-dest"];
    expect(sequenceFeedback(item, resources)).toBe("Etapa 1: Comece pelo líquido que será separado.");
    expect(resources).toEqual(["calor-dest", "agua-dest", "vidro-dest"]);
  });

  it("consome o recurso necessário na primeira etapa incorreta", () => {
    const item = eraExperiment("fogo");
    expect(consumedResourceId(item, ["galho", "silex", "capim"])).toBe("capim");
    expect(consumedResourceId(item, ["capim", "galho", "silex"])).toBeNull();
  });
});
