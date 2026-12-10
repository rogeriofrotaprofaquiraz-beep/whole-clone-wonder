import { describe, expect, it } from "vitest";
import { CHEMISTRY_ERAS } from "./chemistryEras";
import { ERA_EXPERIMENTS, consumedResourceId, eraExperiment, preparationHints, sequenceClues, sequenceFeedback, sequenceMatches } from "./eraExperiments";

describe("experimentos das eras", () => {
  it("libera a primeira pista somente após o primeiro erro e amplia com novos erros", () => {
    const item = eraExperiment("fogo");
    const wrong = { resourceIds: ["galho", "silex", "capim"], exact: 0, misplaced: 3 };
    expect(preparationHints(item, [])).toEqual([]);
    expect(preparationHints(item, [{ resourceIds: ["capim", "galho", "silex"], exact: 3, misplaced: 0 }])).toEqual([]);
    expect(preparationHints(item, [wrong])).toEqual([item.steps[0].hint]);
    expect(preparationHints(item, [wrong, wrong])).toEqual(item.steps.slice(0, 2).map(step => step.hint));
  });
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

  it("dá pistas estilo Senha sem revelar quais recursos estão certos", () => {
    const item = eraExperiment("destilacao");
    const resources = ["calor-dest", "agua-dest", "vidro-dest"];
    expect(sequenceClues(item, resources)).toEqual({ exact: 0, misplaced: 3 });
    expect(sequenceFeedback(item, resources)).toBe("Pistas: 0 recursos no lugar certo e 3 recursos certos em outra posição.");
    expect(resources).toEqual(["calor-dest", "agua-dest", "vidro-dest"]);
    const fire = eraExperiment("fogo");
    expect(sequenceClues(fire, ["capim", "silex", "galho"])).toEqual({ exact: 1, misplaced: 2 });
    expect(sequenceFeedback(fire, ["capim", "silex", "galho"])).toBe("Pistas: 1 recurso no lugar certo e 2 recursos certos em outra posição.");
    expect(sequenceClues(fire, ["capim", "galho", "silex"])).toEqual({ exact: 3, misplaced: 0 });
  });

  it("consome o recurso necessário na primeira etapa incorreta", () => {
    const item = eraExperiment("fogo");
    expect(consumedResourceId(item, ["galho", "silex", "capim"])).toBe("capim");
    expect(consumedResourceId(item, ["capim", "galho", "silex"])).toBeNull();
  });
});
