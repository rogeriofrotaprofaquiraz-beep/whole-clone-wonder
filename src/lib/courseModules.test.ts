import { describe, expect, it } from "vitest";
import { courseModules, moduleAverage, questionnairePercent } from "./courseModules";
import type { Subtopic } from "@/components/aula/subtopicTree";

const node = (id: string, boundary = false): Subtopic => ({ id, title: id, content: `Texto ${id}`, moduleStart: boundary, unified: true, exercises: [{ id: `ex-${id}`, title: "Questão", emoji: "", lines: [], kind: "atividade", status: "postado", activity: { questions: [{ id: `q-${id}`, type: "vf", prompt: id, options: ["Sim", "Não"], correct: [0] }] } }] });
describe("módulos da estrutura", () => {
  it("não modifica o formato das aulas sem divisões", () => { expect(courseModules([node("a")])).toEqual([]); });
  it("divide em limites estáveis e mantém todas as questões no encerramento", () => {
    const modules = courseModules([node("a"), node("b"), { ...node("c", true), moduleTitle: "Reações" }]);
    expect(modules.map(module => module.id)).toEqual(["a", "c"]);
    expect(modules[0].content.map(slide => slide.id)).toEqual(["subtopic-a", "subtopic-b"]);
    expect(modules[0].questions.map(question => question.id)).toEqual(["q-a", "q-b"]);
    expect(modules[1].title).toBe("Reações");
  });
  it("mantém subníveis sem duplicar e respeita questões não publicadas", () => {
    const parent = { ...node("a", true), children: [node("b", true)] };
    parent.children[0].exercises![0].status = "editando";
    const modules = courseModules([parent]);
    expect(modules).toHaveLength(2);
    expect(modules.flatMap(module => module.content)).toHaveLength(2);
    expect(modules[1].questions).toEqual([]);
    expect(courseModules([parent], false)[1].questions[0].id).toBe("q-b");
  });
  it("calcula nota somente por acertos sem arredondar para estrelas", () => {
    expect(questionnairePercent(4, 5)).toBe(80);
    expect(questionnairePercent(2, 3)).toBe(66.67);
    expect(questionnairePercent(0, 5)).toBe(0);
  });
  it("dá peso igual a cada módulo, inclusive notas zero", () => {
    expect(moduleAverage([{ id: "a" }, { id: "b" }], { a: 80, b: 40 })).toBe(60);
    expect(moduleAverage([{ id: "a" }, { id: "b" }], { a: 100, b: 0 })).toBe(50);
  });
  it("não apresenta média final com módulos pendentes", () => {
    expect(moduleAverage([{ id: "a" }, { id: "b" }], { a: 100 })).toBeNull();
  });
  it("usa os pesos definidos pelo professor, inclusive notas zero e pesos decimais", () => {
    expect(moduleAverage([{ id: "a", weight: 1 }, { id: "b", weight: 3 }], { a: 100, b: 0 })).toBe(25);
    expect(moduleAverage([{ id: "a", weight: 0.5 }, { id: "b", weight: 1.5 }], { a: 80, b: 40 })).toBe(50);
  });
  it("preserva pesos de módulos aninhados e o peso padrão para módulos antigos", () => {
    const modules = courseModules([{ ...node("a"), children: [{ ...node("b", true), moduleWeight: 3 }] }]);
    expect(modules.map(module => module.weight)).toEqual([1, 3]);
    expect(modules.flatMap(module => module.questions).map(question => question.id)).toEqual(["q-a", "q-b"]);
  });
  it("não calcula média com pesos inválidos ou questionário pendente", () => {
    for (const weight of [0, -1, NaN, Infinity]) expect(moduleAverage([{ id: "a", weight }], { a: 100 })).toBeNull();
    expect(moduleAverage([{ id: "a", weight: 2 }, { id: "b", weight: 1 }], { a: 100 })).toBeNull();
  });
});