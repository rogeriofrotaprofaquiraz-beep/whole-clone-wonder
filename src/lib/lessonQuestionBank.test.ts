import { describe, expect, it } from "vitest";
import { bankToActivity, bankQuestionSlide, insertSequence, deckRevision, type BankQuestion } from "./lessonQuestionBank";
const row: BankQuestion = { id: "q1", area: "geral", discipline: "ciencias6", topic: "Matéria", subcategory: null, question: "Qual é sólido?", options: ["Gelo", "Vapor", "Água", "Ar"], correct_index: 0, answer_text: "Gelo", school_level: "fundamental", games: [], hint: null, explanation: null, time_limit: 30, difficulty: 1 };
describe("sequência da aula com banco de questões", () => {
  it("insere questões entre slides sem alterar a ordem do conteúdo", () => { expect(insertSequence(["slide1", "slide2"], 1, ["q1", "q2"])).toEqual(["slide1", "q1", "q2", "slide2"]); });
  it("preserva enunciado, alternativas e gabarito do banco legado", () => { expect(bankToActivity(row)).toMatchObject({ prompt: "Qual é sólido?", options: ["Gelo", "Vapor", "Água", "Ar"], correct: [0] }); });
  it("mantém formato rico e não modifica a questão de origem ao editar o slide", () => { const original = { id: "rich", type: "combinar" as const, prompt: "Associe", pairs: [{ a: "H", b: "Hidrogênio" }] }; const q = bankToActivity({ ...row, extra: { question: original } }); if (q.pairs) q.pairs[0].b = "Outro"; expect(original.pairs[0].b).toBe("Hidrogênio"); expect(q.type).toBe("combinar"); });
  it("guarda vínculo com assunto e disciplina e sobrevive ao salvamento", () => { const slide = JSON.parse(JSON.stringify(bankQuestionSlide(row, "Outro"))); expect(slide).toMatchObject({ bankQuestionId: "q1", bankTopic: "Matéria", bankDiscipline: "ciencias6", kind: "atividade", activity: { questions: [{ prompt: "Qual é sólido?" }] } }); });
  it("invalida progresso quando a sequência muda", () => { expect(deckRevision(["s", "q"])).not.toBe(deckRevision(["q", "s"])); });
});
