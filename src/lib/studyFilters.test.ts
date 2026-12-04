import { describe, expect, it } from "vitest";
import { gradeFromBirth, levelForGrade, questionMatchesFilters } from "./studyFilters";

describe("Sugestão e filtros de estudo", () => {
  it("sugere a série pela idade e pela turma de Ensino Médio", () => {
    const today = new Date("2026-12-04T12:00:00");
    expect(gradeFromBirth("2013-12-05", today)).toBe(6);
    expect(gradeFromBirth("2013-12-04", today)).toBe(7);
    expect(levelForGrade(7)).toBe("fundamental");
    expect(levelForGrade(10)).toBe("medio");
  });
  it("aceita várias disciplinas e respeita dificuldade, nível e série explícita", () => {
    const question = { discipline: "quimica", difficulty: 2, school_level: "fundamental", school_levels: ["fundamental"], grade_year: 7 };
    expect(questionMatchesFilters(question, { disciplines: ["ciencias", "quimica"], difficulty: 2, level: "fundamental", gradeYear: 7 })).toBe(true);
    expect(questionMatchesFilters(question, { disciplines: ["fisica"] })).toBe(false);
    expect(questionMatchesFilters(question, { disciplines: [], difficulty: 3 })).toBe(false);
    expect(questionMatchesFilters(question, { disciplines: [], gradeYear: 8 })).toBe(false);
    expect(questionMatchesFilters({ ...question, grade_year: null }, { disciplines: [], gradeYear: 8 })).toBe(true);
  });
});
