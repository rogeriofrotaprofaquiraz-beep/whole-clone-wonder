import { simplify } from "./classroomGames";

export type WheelPhrase = { category: string; phrase: string };
export const WHEEL_SEGMENTS = [100, 150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800] as const;
export const WHEEL_SAMPLE = `ELEMENTO | Oxigênio participa da combustão
LABORATÓRIO | A proveta mede volumes
TABELA PERIÓDICA | Mendeleev previu novos elementos
ÁTOMO | O elétron tem carga negativa
MISTURAS | O papel de filtro retém a areia
QUÍMICA VERDE | Reduzir reutilizar e reciclar
ÁCIDOS E BASES | A água pura tem pH sete
CINETÍSTICA | O catalisador acelera a reação
ELETROQUÍMICA | A pilha transforma energia química
ORGÂNICA | O carbono forma quatro ligações
GASES | O neônio é um gás nobre
METAIS | O ferro reage com oxigênio e água
MODELOS ATÔMICOS | Rutherford descobriu o núcleo
SEPARAÇÃO | A destilação separa líquidos
QUÍMICA MODERNA | Lavoisier mediu a conservação da massa`;

export function parseWheelPhrases(text: string): WheelPhrase[] {
  const seen = new Set<string>();
  return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const [category, ...rest] = line.split("|");
    return rest.length ? { category: category.trim(), phrase: rest.join("|").trim() } : { category: "QUÍMICA", phrase: line };
  }).filter((item) => {
    const key = simplify(item.phrase);
    if (item.phrase.length < 5 || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const baseLetter = (letter: string) => letter.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
export const letterCount = (phrase: string, letter: string) => [...phrase].filter((char) => baseLetter(char) === baseLetter(letter)).length;
export function maskWheelPhrase(phrase: string, guessed: Set<string>) {
  return [...phrase].map((char) => {
    if (!/[A-Za-zÀ-ÿ]/.test(char)) return char;
    return guessed.has(baseLetter(char)) ? char : "_";
  }).join("");
}
export const wheelSolved = (phrase: string, guessed: Set<string>) => [...new Set([...phrase].filter((char) => /[A-Za-zÀ-ÿ]/.test(char)).map(baseLetter))].every((letter) => guessed.has(letter));
export const wheelAnswer = (guess: string, phrase: string) => simplify(guess) === simplify(phrase);
export const wheelWinners = (scores: number[]) => {
  const best = Math.max(...scores);
  return scores.map((score, index) => score === best ? index : -1).filter((index) => index >= 0);
};
