import { describe, expect, it } from "vitest";
import { answerIndex, cleanOptions, hasLetterOnlyOption } from "../../supabase/functions/_shared/answerOptions";

describe("alternativas das perguntas", () => {
  const options = ["Membrana plasmática", "Citoplasma", "Mitocôndria", "Parede celular"];
  it("resposta em letra, número ou texto aponta para a mesma alternativa", () => {
    expect(answerIndex("D", options)).toBe(3);
    expect(answerIndex("d", options)).toBe(3);
    expect(answerIndex(3, options)).toBe(3);
    expect(answerIndex("3", options)).toBe(3);
    expect(answerIndex("Parede celular", options)).toBe(3);
  });
  it("resposta fora das alternativas não é aceita", () => {
    expect(answerIndex("E", options)).toBe(-1);
    expect(answerIndex(4, options)).toBe(-1);
    expect(answerIndex("Núcleo", options)).toBe(-1);
  });
  it("remove marcadores de letra e detecta alternativa que é só uma letra", () => {
    expect(cleanOptions(["A) Oxigênio", "b. Hélio", "(c) Neônio", "D - Argônio"])).toEqual(["Oxigênio", "Hélio", "Neônio", "Argônio"]);
    expect(hasLetterOnlyOption(["D", "Membrana plasmática", "Citoplasma", "Mitocôndria"])).toBe(true);
    expect(hasLetterOnlyOption(options)).toBe(false);
  });
});
