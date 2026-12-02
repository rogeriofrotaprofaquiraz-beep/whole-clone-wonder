import { z } from "zod";
import type { DetectiveCase } from "./classroomGames";
const text = z.string().trim().min(1, "Preencha todos os campos de texto.");
export const detectiveCaseSchema = z.object({
  title: text, story: text, culprit: text,
  suspects: z.array(z.object({ id: text, name: text, emoji: z.string(), profile: text })).min(2, "Inclua pelo menos dois suspeitos."),
  clues: z.array(z.object({ text, eliminates: z.array(z.string()), challenge: z.object({ question: text, options: z.array(text).min(2), answer: z.number().int().nonnegative() }) })).min(1, "Inclua pelo menos uma pista."),
}).superRefine((c, ctx) => {
  const ids = c.suspects.map(s => s.id);
  if (new Set(ids).size !== ids.length || !ids.includes(c.culprit)) ctx.addIssue({ code: "custom", message: "Escolha um culpado válido e suspeitos diferentes." });
  for (const clue of c.clues) {
    if (clue.challenge.answer >= clue.challenge.options.length) ctx.addIssue({ code: "custom", message: "Escolha a resposta correta do desafio." });
    if (clue.eliminates.some(id => !ids.includes(id) || id === c.culprit)) ctx.addIssue({ code: "custom", message: "Uma pista não pode eliminar o culpado." });
  }
});
export function readDetectiveCase(value: unknown): DetectiveCase | null {
  const result = detectiveCaseSchema.safeParse(value);
  return result.success ? result.data as DetectiveCase : null;
}
export function newDetectiveCase(): DetectiveCase {
  return { title: "", story: "", culprit: "", suspects: [1, 2].map(i => ({ id: crypto.randomUUID(), name: "", emoji: "🧪", profile: "" })), clues: [newClue()] };
}
export function newClue() { return { text: "", eliminates: [] as string[], challenge: { question: "", options: ["", "", "", ""], answer: 0 } }; }
