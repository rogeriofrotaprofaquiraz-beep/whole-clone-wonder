import { expect, it } from "vitest";
import { lessonSection, summaryEnabled, SUMMARY_HIDDEN_KEY } from "./lessonSummary";
import { bankToActivity, type BankQuestion } from "./lessonQuestionBank";

it("mantém texto excluído sem recriar conteúdo automático", () => {
  expect(lessonSection("", "Explicação automática")).toBe("");
});
it("mantém listas excluídas sem recriar exemplos", () => {
  expect(lessonSection([], ["Exemplo automático"])).toEqual([]);
});
it("remove a tela final de todos os módulos sem permitir recuperação", () => {
  expect(summaryEnabled()).toBe(false);
  expect(summaryEnabled({ [SUMMARY_HIDDEN_KEY]: "1", hero: "imagem" })).toBe(false);
  expect(summaryEnabled({ [SUMMARY_HIDDEN_KEY]: "0" })).toBe(false);
});
it("leva a explicação do banco para o gabarito da aula", () => {
  const row = { question: "Qual é sólido?", options: ["Gelo", "Vapor"], correct_index: 0, explanation: "O gelo é água no estado sólido." } as BankQuestion;
  expect(bankToActivity(row).explanation).toBe("O gelo é água no estado sólido.");
});