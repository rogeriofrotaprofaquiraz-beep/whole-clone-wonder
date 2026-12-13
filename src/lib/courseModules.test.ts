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
});