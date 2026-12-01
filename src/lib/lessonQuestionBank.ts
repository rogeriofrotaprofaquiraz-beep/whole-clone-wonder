import { ACTIVITY_TYPES, newQuestion, type Question } from "./activities";

export type BankQuestion = {
  id?: string; area: string; discipline: string | null; topic: string | null; lesson?: string | null; subcategory: string | null;
  difficulty: number; question: string; options: unknown; correct_index: number; answer_text: string | null;
  school_level: string; games: string[]; hint: string | null; explanation: string | null; time_limit: number;
  qtype?: string; extra?: unknown; image_url?: string | null;
};
export const BANK_FIELDS = "id,area,discipline,topic,lesson,subcategory,difficulty,question,options,correct_index,answer_text,school_level,games,hint,explanation,time_limit,qtype,extra,image_url";
export function bankToActivity(b: BankQuestion): Question {
  const extra = b.extra as { question?: Question } | null;
  if (extra?.question) return { ...structuredClone(extra.question), explanation: extra.question.explanation || b.explanation || undefined };
  const type = ACTIVITY_TYPES.find(t => t.key === b.qtype)?.key || "multipla";
  const options = Array.isArray(b.options) ? b.options.map(String) : [];
  return { ...newQuestion(type), prompt: b.question, options, correct: [b.correct_index], answer: b.answer_text || undefined, image: b.image_url || undefined, explanation: b.explanation || undefined };
}
export function bankQuestionSlide(b: BankQuestion, topic: string) {
  return { id: crypto.randomUUID(), title: b.question, emoji: "🎯", lines: [] as string[], kind: "atividade" as const,
    status: "nao_editado" as const, bankQuestionId: b.id, bankTopic: b.topic || b.lesson || topic,
    bankDiscipline: b.discipline, activity: { questions: [{ ...bankToActivity(b), id: crypto.randomUUID() }] } };
}
export function insertSequence<T>(slides: T[], position: number, items: T[]): T[] {
  const at = Math.max(0, Math.min(position, slides.length));
  return [...slides.slice(0, at), ...items, ...slides.slice(at)];
}
export function deckRevision(slides: unknown[]): string {
  let hash = 2166136261;
  for (const c of JSON.stringify(slides)) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return (hash >>> 0).toString(36);
}
