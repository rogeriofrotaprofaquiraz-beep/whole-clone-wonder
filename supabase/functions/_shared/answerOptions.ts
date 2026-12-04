/** Regras comuns para alternativas de perguntas: nunca guardar uma letra solta como alternativa. */

const LETTER = /^[a-e]$/i;
const PREFIX = /^\s*(?:\(?[a-e]\)|[a-e]\s*[.)\-:–])\s+/i;

/** Remove marcadores como "A) ", "b. " ou "(c) " do começo de cada alternativa. */
export function cleanOptions(raw: unknown[]): string[] {
  return raw.map((item) => String(item ?? "").replace(PREFIX, "").trim()).filter(Boolean);
}

/** Verdadeiro quando alguma alternativa é só uma letra (A–E), sinal de dado quebrado. */
export function hasLetterOnlyOption(options: string[]): boolean {
  return options.some((option) => LETTER.test(option.trim()));
}

/** Índice da resposta certa a partir de número (0..n-1), letra (A–E) ou texto da alternativa; -1 se não achar. */
export function answerIndex(raw: unknown, options: string[]): number {
  if (typeof raw === "number" && Number.isInteger(raw)) return raw >= 0 && raw < options.length ? raw : -1;
  const value = String(raw ?? "").trim();
  if (!value) return -1;
  if (/^\d+$/.test(value)) { const index = Number(value); return index < options.length ? index : -1; }
  if (LETTER.test(value)) { const index = value.toUpperCase().charCodeAt(0) - 65; return index < options.length ? index : -1; }
  const fold = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  return options.findIndex((option) => fold(option) === fold(value.replace(PREFIX, "")));
}
