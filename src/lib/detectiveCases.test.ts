import { describe, it, expect } from "vitest";
import { DETECTIVE_CASES } from "./classroomGames";
import { readDetectiveCase } from "./detectiveCases";
describe("casos personalizados do Detetive", () => {
 it("preserva os quatro casos prontos", () => { expect(DETECTIVE_CASES).toHaveLength(4); for (const c of DETECTIVE_CASES) expect(readDetectiveCase(c)).toEqual(c); });
 it("aceita caso do professor com suspeitos pistas e desafios", () => { const c = { ...DETECTIVE_CASES[0], title: "Caso do professor" }; expect(readDetectiveCase(c)?.title).toBe("Caso do professor"); });
 it("rejeita culpado ausente", () => { expect(readDetectiveCase({ ...DETECTIVE_CASES[0], culprit: "ausente" })).toBeNull(); });
 it("rejeita pista que elimina o culpado", () => { const c = structuredClone(DETECTIVE_CASES[0]); c.clues[0].eliminates = [c.culprit]; expect(readDetectiveCase(c)).toBeNull(); });
 it("rejeita desafio sem resposta válida", () => { const c = structuredClone(DETECTIVE_CASES[0]); c.clues[0].challenge.answer = 9; expect(readDetectiveCase(c)).toBeNull(); });
});
