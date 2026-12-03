// Gerador de caça-palavras e cruzadinha para imprimir com as palavras do professor.
import { cwClean } from "./crosswordLayout";

export type PuzzleWord = { word: string; answer: string; clue: string };
export const PUZZLE_MIN_LETTERS = 2;
export const PUZZLE_MAX_LETTERS = 15;
export const PUZZLE_MAX_WORDS = 20;

/**
 * Uma palavra por linha; a dica vem depois de "-", ":" ou "=" (ex.: "Oxigênio - gás que respiramos").
 * Palavras repetidas, curtas ou longas demais ficam de fora.
 */
export function parsePuzzleWords(text: string): { words: PuzzleWord[]; skipped: string[] } {
  const words: PuzzleWord[] = [];
  const skipped: string[] = [];
  const seen = new Set<string>();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^\s*(\d+[.)]|[-*•])\s+/, "").trim();
    if (!line) continue;
    const m = line.match(/^(.+?)\s*(?:\s[-–—]\s|:|=)\s*(.+)$/);
    const word = (m ? m[1] : line).trim();
    const clue = (m ? m[2] : "").trim();
    const answer = cwClean(word);
    if (answer.length < PUZZLE_MIN_LETTERS || answer.length > PUZZLE_MAX_LETTERS || seen.has(answer) || words.length >= PUZZLE_MAX_WORDS) {
      skipped.push(word);
      continue;
    }
    seen.add(answer);
    words.push({ word, answer, clue });
  }
  return { words, skipped };
}

/** Lado da grade: cabe a maior palavra e cresce com a quantidade de palavras. */
export function wordSearchSize(answers: string[]): number {
  const longest = Math.max(0, ...answers.map((a) => a.length));
  const byCount = answers.length <= 5 ? 10 : answers.length <= 10 ? 12 : 15;
  return Math.min(PUZZLE_MAX_LETTERS, Math.max(longest, byCount));
}

export type WordSearch = { size: number; letters: string[][]; placed: { answer: string; cells: [number, number][] }[]; missing: string[] };
// Horizontal, vertical e as duas diagonais de leitura para baixo/cima, sempre da esquerda para a direita.
const DIRS: [number, number][] = [[0, 1], [1, 0], [1, 1], [-1, 1]];

export function buildWordSearch(answers: string[], size = wordSearchSize(answers), rand = Math.random): WordSearch {
  const letters: string[][] = Array.from({ length: size }, () => Array(size).fill(""));
  const placed: WordSearch["placed"] = [];
  const missing: string[] = [];
  for (const w of [...answers].sort((a, b) => b.length - a.length)) {
    let done = false;
    for (let tries = 0; tries < 300 && !done; tries++) {
      const [dr, dc] = DIRS[Math.floor(rand() * DIRS.length)];
      const r0 = Math.floor(rand() * size), c0 = Math.floor(rand() * size);
      const r1 = r0 + dr * (w.length - 1), c1 = c0 + dc * (w.length - 1);
      if (r1 < 0 || r1 >= size || c1 < 0 || c1 >= size) continue;
      const cells: [number, number][] = [];
      let ok = true;
      for (let i = 0; i < w.length; i++) {
        const r = r0 + dr * i, c = c0 + dc * i;
        if (letters[r][c] && letters[r][c] !== w[i]) { ok = false; break; }
        cells.push([r, c]);
      }
      if (!ok) continue;
      cells.forEach(([r, c], i) => (letters[r][c] = w[i]));
      placed.push({ answer: w, cells });
      done = true;
    }
    if (!done) missing.push(w);
  }
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++)
    if (!letters[r][c]) letters[r][c] = String.fromCharCode(65 + Math.floor(rand() * 26));
  return { size, letters, placed, missing };
}

export const SAMPLE_PUZZLE_WORDS = [
  "Oxigênio - Gás que respiramos e que alimenta o fogo",
  "Carbono - Elemento do grafite e do diamante",
  "Átomo - Menor parte de um elemento químico",
  "Molécula - Grupo de átomos ligados",
  "Elétron - Partícula de carga negativa",
  "Próton - Partícula positiva do núcleo",
  "Ácido - Substância com pH menor que 7",
  "Filtração - Separa sólido de líquido com papel",
  "Proveta - Vidraria usada para medir volumes",
  "Sódio - Metal presente no sal de cozinha",
].join("\n");
