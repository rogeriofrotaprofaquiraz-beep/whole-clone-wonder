import { describe, expect, it } from "vitest";
import { QUIMICA_GERAL_2027, QUIMICA_GERAL_2027_RESOURCE_TEMPLATES, validateQuimicaGeral2027Structure } from "./quimicaGeral2027";

describe("matriz pedagógica Química Geral 2027", () => {
  it("organiza 14 módulos em sequência e 42 tópicos propostos", () => {
    expect(validateQuimicaGeral2027Structure()).toEqual({
      moduleCount: 14,
      topicCount: 42,
      uniqueIds: true,
      orderedModules: true,
      allTopicsHaveLearningElements: true,
    });
  });

  it("inclui objetivos, habilidades BNCC, avaliação e materiais em todos os módulos", () => {
    for (const module of QUIMICA_GERAL_2027) {
      expect(module.objective.length).toBeGreaterThan(30);
      expect(module.bnccSkills.length).toBeGreaterThan(0);
      expect(module.assessment.length).toBeGreaterThan(10);
      expect(module.complementaryMaterial.length).toBeGreaterThan(0);
    }
  });

  it("oferece modelos para texto, mídia, investigação, quiz, jogo e revisão", () => {
    expect(QUIMICA_GERAL_2027_RESOURCE_TEMPLATES.map(item => item.id)).toEqual([
      "texto", "imagem", "video", "atividade", "quiz", "jogo", "revisao",
    ]);
  });
});
