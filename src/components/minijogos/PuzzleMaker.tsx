import { useGameState, useGameMemo } from "@/components/game/GameCheckpoint";
import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { buildCrossword, cwLabelKey, type CwLayout } from "@/lib/crosswordLayout";
import { parsePuzzleWords, buildWordSearch, SAMPLE_PUZZLE_WORDS, PUZZLE_MAX_WORDS, type PuzzleWord, type WordSearch } from "@/lib/wordPuzzles";

type Show = "ambos" | "caca" | "cruzadinha";

function SearchGrid({ data, words, answers }: { data: WordSearch; words: PuzzleWord[]; answers: boolean }) {
  const hit = new Set(answers ? data.placed.flatMap((p) => p.cells.map(([r, c]) => `${r},${c}`)) : []);
  return (
    <section className="space-y-3 break-inside-avoid" aria-label="Caça-palavras">
      <h3 className="text-lg font-bold text-slate-900">🔎 Caça-palavras</h3>
      <div className="mx-auto grid w-fit border-2 border-slate-800" style={{ gridTemplateColumns: `repeat(${data.size}, 1.9rem)` }}>
        {data.letters.flatMap((row, r) => row.map((ch, c) => (
          <span key={`${r},${c}`} className={`flex h-[1.9rem] items-center justify-center border border-slate-300 font-mono text-base font-bold ${hit.has(`${r},${c}`) ? "bg-yellow-300 text-slate-900" : "text-slate-900"}`}>{ch}</span>
        )))}
      </div>
      <p className="text-center text-sm font-semibold uppercase tracking-wide text-slate-700">
        {words.filter((w) => !data.missing.includes(w.answer)).map((w) => w.word).join(" · ")}
      </p>
      {data.missing.length > 0 && <p className="text-center text-xs text-red-700 print:hidden">Não couberam: {data.missing.join(", ")}. Clique em “Gerar de novo”.</p>}
    </section>
  );
}

function CrossGrid({ data, answers }: { data: CwLayout<PuzzleWord>; answers: boolean }) {
  const cells = new Map<string, string>();
  data.words.forEach((w) => [...w.answer].forEach((ch, i) => cells.set(`${w.row + (w.dir === "down" ? i : 0)},${w.col + (w.dir === "across" ? i : 0)}`, ch)));
  const labels = new Map<string, number[]>();
  data.words.forEach((w) => { const k = cwLabelKey(w); labels.set(k, [...(labels.get(k) ?? []), w.number]); });
  const clue = (w: CwLayout<PuzzleWord>["words"][0]) => w.item.clue || `${w.answer.length} letras`;
  const list = (dir: "across" | "down") => data.words.filter((w) => w.dir === dir).sort((a, b) => a.number - b.number);
  return (
    <section className="space-y-3 break-inside-avoid" aria-label="Cruzadinha">
      <h3 className="text-lg font-bold text-slate-900">✏️ Cruzadinha</h3>
      <div className="mx-auto grid w-fit" style={{ gridTemplateColumns: `repeat(${data.cols}, 1.9rem)` }}>
        {Array.from({ length: data.rows * data.cols }, (_, n) => {
          const key = `${Math.floor(n / data.cols)},${n % data.cols}`;
          const ch = cells.get(key);
          if (ch) return <span key={key} className="flex h-[1.9rem] items-center justify-center border border-slate-800 bg-white font-mono text-base font-bold text-slate-900">{answers ? ch : ""}</span>;
          const nums = labels.get(key);
          return <span key={key} className="flex h-[1.9rem] items-center justify-center text-[10px] font-bold text-blue-800">{nums?.join("/")}</span>;
        })}
      </div>
      <div className="grid gap-3 text-sm text-slate-800 sm:grid-cols-2">
        {(["across", "down"] as const).map((dir) => (
          <div key={dir} className="rounded-lg border border-slate-300 p-2">
            <p className="font-bold">{dir === "across" ? "Horizontais" : "Verticais"}</p>
            <ol className="space-y-0.5">{list(dir).map((w) => <li key={w.number}><b>{w.number}.</b> {clue(w)}</li>)}</ol>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function PuzzleMaker() {
  const [title, setTitle] = useGameState("PuzzleMaker.PuzzleMaker.title", "Atividade de Química");
  const [text, setText] = useGameState("PuzzleMaker.PuzzleMaker.text", SAMPLE_PUZZLE_WORDS);
  const [seed, setSeed] = useGameState("PuzzleMaker.PuzzleMaker.seed", 0);
  const [show, setShow] = useGameState<Show>("PuzzleMaker.PuzzleMaker.show", "ambos");
  const [answers, setAnswers] = useGameState("PuzzleMaker.PuzzleMaker.answers", false);
  const { words, skipped } = useMemo(() => parsePuzzleWords(text), [text]);
  const puzzles = useGameMemo("puzzles.layout", () => {
    if (words.length === 0) return null;
    const search = buildWordSearch(words.map((w) => w.answer));
    const cross = buildCrossword(words, (w) => w.answer, words.length);
    return { search, cross };
    // seed força uma nova distribuição ao clicar em "Gerar de novo"
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words, seed]);
  const outside = puzzles ? words.filter((w) => !puzzles.cross.words.some((c) => c.answer === w.answer)) : [];

  return (
    <div className="space-y-4">
      <Card className="space-y-3 p-4 print:hidden">
        <label className="block space-y-1 text-sm font-semibold text-foreground">
          <span>Título da atividade</span>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="block space-y-1 text-sm font-semibold text-foreground">
          <span>Palavras (uma por linha, até {PUZZLE_MAX_WORDS}). Para a cruzadinha, escreva a dica depois do traço: “Oxigênio - gás que respiramos”.</span>
          <Textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <p className="text-xs text-muted-foreground">{words.length} palavras prontas.{skipped.length > 0 && ` Fora da atividade (repetidas, com menos de 2 ou mais de 15 letras, ou acima do limite): ${skipped.join(", ")}.`}</p>
        <div className="flex flex-wrap gap-2">
          {([["ambos", "Os dois"], ["caca", "Só caça-palavras"], ["cruzadinha", "Só cruzadinha"]] as const).map(([k, l]) => (
            <Button key={k} size="sm" variant={show === k ? "default" : "outline"} onClick={() => setShow(k)}>{l}</Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setSeed((s) => s + 1)} disabled={!words.length}>▶ Gerar de novo</Button>
          <Button variant="outline" onClick={() => window.print()} disabled={!words.length}>🖨️ Imprimir</Button>
          <Button variant={answers ? "secondary" : "outline"} onClick={() => setAnswers((a) => !a)} disabled={!words.length}>
            🔍 {answers ? "Esconder respostas" : "Mostrar respostas"}
          </Button>
        </div>
      </Card>

      {puzzles ? (
        <div className="print-area space-y-6 rounded-xl bg-white p-6 text-slate-900 shadow">
          <header className="space-y-2 border-b border-slate-300 pb-3">
            <h2 className="text-center text-2xl font-black">{title || "Atividade"}{answers && " — Gabarito"}</h2>
            <div className="flex gap-4 text-sm"><span className="flex-1">Nome: ______________________________</span><span>Turma: ________</span><span>Data: ___/___</span></div>
          </header>
          {show !== "cruzadinha" && <SearchGrid data={puzzles.search} words={words} answers={answers} />}
          {show !== "caca" && (puzzles.cross.words.length > 0
            ? <CrossGrid data={puzzles.cross} answers={answers} />
            : <p className="text-sm text-slate-600">Para a cruzadinha, as palavras precisam ter letras em comum.</p>)}
          {show !== "caca" && outside.length > 0 && <p className="text-xs text-slate-600 print:hidden">Sem cruzamento na cruzadinha: {outside.map((w) => w.word).join(", ")}. Clique em “Gerar de novo” ou troque as palavras.</p>}
        </div>
      ) : (
        <Card className="p-6 text-center text-muted-foreground">Digite pelo menos uma palavra para gerar a atividade.</Card>
      )}
    </div>
  );
}
