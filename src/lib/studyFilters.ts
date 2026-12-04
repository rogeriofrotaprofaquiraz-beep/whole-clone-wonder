export type StudyFilters = {
  /** Vazio significa todas as disciplinas disponíveis para o aluno. */
  disciplines: string[];
  level?: string;
  difficulty?: number;
  gradeYear?: number;
};

export const EMPTY_STUDY_FILTERS: StudyFilters = { disciplines: [] };

export const GRADE_OPTIONS = [
  { value: 6, label: "6º ano" },
  { value: 7, label: "7º ano" },
  { value: 8, label: "8º ano" },
  { value: 9, label: "9º ano" },
  { value: 10, label: "1ª série do Ensino Médio" },
  { value: 11, label: "2ª série do Ensino Médio" },
  { value: 12, label: "3ª série do Ensino Médio" },
] as const;

export function levelForGrade(gradeYear?: number) {
  if (!gradeYear) return undefined;
  return gradeYear >= 10 ? "medio" : "fundamental";
}

/** Sugestão escolar aproximada pela idade; a turma cadastrada tem prioridade no painel. */
export function gradeFromBirth(birthDate?: string | null, today = new Date()) {
  if (!birthDate) return undefined;
  const birth = new Date(`${birthDate.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(birth.getTime()) || birth > today) return undefined;
  let age = today.getFullYear() - birth.getFullYear();
  const beforeBirthday = today.getMonth() < birth.getMonth()
    || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate());
  if (beforeBirthday) age -= 1;
  return Math.max(6, Math.min(12, age - 6));
}

export function questionMatchesFilters(question: {
  discipline?: string | null;
  difficulty?: number | null;
  school_level?: string | null;
  school_levels?: string[] | null;
  grade_year?: number | null;
}, filters: StudyFilters) {
  if (filters.disciplines.length && !filters.disciplines.includes(question.discipline ?? "")) return false;
  if (filters.difficulty && question.difficulty !== filters.difficulty) return false;
  if (filters.level) {
    const levels = question.school_levels?.length ? question.school_levels : [question.school_level];
    if (!levels.includes(filters.level)) return false;
  }
  // Questões sem série explícita continuam valendo para o nível de ensino escolhido.
  if (filters.gradeYear && question.grade_year != null && question.grade_year !== filters.gradeYear) return false;
  return true;
}

export function studySelectionLabel(filters: StudyFilters, disciplines: { key: string; label: string }[]) {
  const selected = filters.disciplines.length
    ? disciplines.filter((item) => filters.disciplines.includes(item.key)).map((item) => item.label)
    : ["Todas as disciplinas"];
  return selected.join(", ");
}
