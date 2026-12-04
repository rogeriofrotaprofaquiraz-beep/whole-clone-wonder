import { useGameState, useGameMemo } from "@/components/game/GameCheckpoint";
import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { BINGO_CELLS, SECRET_WORD_SAMPLE, bingoEntries, generateBingoCards, hasBingo, parseSecretWords, type BingoEntry } from "@/lib/classroomGames";
import { playGameTone } from "@/lib/gameSound";

function BingoCard({ card, number, called, marked, onMark }: {
  card: BingoEntry[]; number: number; called: Set<string>; marked: Set<number>; onMark: (index: number) => void;
}) {
  const winner = hasBingo(marked);
  return (
    <section className={`break-inside-avoid rounded-xl border-2 p-3 ${winner ? "border-primary bg-primary/5" : "border-border bg-card"}`} aria-label={`Cartela ${number}`}>
      <div className="mb-2 flex items-center justify-between border-b border-border pb-2">
        <h3 className="font-black text-card-foreground">⚛ BINGO · {String(number).padStart(2, "0")}</h3>
        {winner && <span className="font-black text-primary">BINGO!</span>}
      </div>
      <div className="grid grid-cols-4 gap-1">
        {card.map((entry, i) => {
          const canMark = called.has(entry.word);
          const isMarked = marked.has(i);
          return (
            <button key={`${entry.word}-${i}`} type="button" disabled={!canMark} onClick={() => onMark(i)}
              className={`flex min-h-16 items-center justify-center rounded-md border p-1 text-center text-[11px] font-bold leading-tight transition sm:min-h-20 sm:text-xs ${isMarked ? "border-primary bg-primary text-primary-foreground" : canMark ? "border-primary bg-primary/10 text-card-foreground" : "border-border bg-card text-card-foreground"}`}
              aria-label={`${entry.word}${isMarked ? ", marcado" : canMark ? ", sorteado" : ", ainda não sorteado"}`}>
              {isMarked ? "✓ " : ""}{entry.word}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[10px] text-muted-foreground print:hidden">Nome: __________________________</p>
    </section>
  );
}

export default function SchoolBingo() {
  const [text, setText] = useGameState("SchoolBingo.SchoolBingo.text", SECRET_WORD_SAMPLE);
  const [amount, setAmount] = useGameState("SchoolBingo.SchoolBingo.amount", 4);
  const [seed, setSeed] = useGameState("SchoolBingo.SchoolBingo.seed", 0);
  const [started, setStarted] = useGameState("SchoolBingo.SchoolBingo.started", false);
  const [sound, setSound] = useGameState("SchoolBingo.SchoolBingo.sound", true);
  const entries = useMemo(() => bingoEntries(parseSecretWords(text)), [text]);
  const cards = useGameMemo("SchoolBingo.SchoolBingo.cards", () => {
    if (!started || entries.length < BINGO_CELLS) return [];
    return generateBingoCards(entries, amount);
    // seed cria cartelas novas somente quando solicitado
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, amount, seed]);
  const [deck, setDeck] = useGameState<BingoEntry[]>("SchoolBingo.SchoolBingo.deck", []);
  const [called, setCalled] = useGameState<BingoEntry[]>("SchoolBingo.SchoolBingo.called", []);
  const [revealed, setRevealed] = useGameState("SchoolBingo.SchoolBingo.revealed", false);
  const [marks, setMarks] = useGameState<Record<number, Set<number>>>("SchoolBingo.SchoolBingo.marks", {});
  const calledWords = new Set(called.map((x) => x.word));
  const current = called.at(-1);
  const remaining = deck.filter((entry) => !calledWords.has(entry.word));

  const start = () => {
    if (entries.length < BINGO_CELLS) return;
    setStarted(true);
    setSeed((s) => s + 1);
    setDeck([...entries].sort(() => Math.random() - 0.5));
    setCalled([]);
    setRevealed(false);
    setMarks({});
  };
  const draw = () => {
    if (!remaining.length) return;
    const next = remaining[Math.floor(Math.random() * remaining.length)];
    playGameTone("draw", sound);
    setCalled((all) => [...all, next]);
    setRevealed(false);
  };
  const mark = (cardIndex: number, cell: number) => {
    setMarks((all) => {
      const next = new Set(all[cardIndex] ?? []);
      if (next.has(cell)) next.delete(cell); else next.add(cell);
      return { ...all, [cardIndex]: next };
    });
  };

  return (
    <div className="space-y-4">
      <Card className="space-y-3 p-4 print:hidden">
        <h2 className="text-xl font-bold text-foreground">🔔 Bingo Escolar de Química</h2>
        <p className="text-sm text-muted-foreground">Imprima uma cartela para cada aluno ou equipe. Sorteie a dica, revele a palavra e marquem juntos.</p>
        <label className="block space-y-1 text-sm font-semibold text-foreground">
          <span>Palavras e dicas, uma por linha (mínimo {BINGO_CELLS})</span>
          <Textarea rows={7} value={text} onChange={(e) => { setText(e.target.value); setStarted(false); }} />
        </label>
        <p className={`text-xs ${entries.length < BINGO_CELLS ? "text-destructive" : "text-muted-foreground"}`}>{entries.length} palavras diferentes. {entries.length < BINGO_CELLS && `Faltam ${BINGO_CELLS - entries.length}.`}</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-foreground">Cartelas:</span>
          {[4, 8, 12, 20].map((n) => <Button key={n} size="sm" variant={amount === n ? "default" : "outline"} onClick={() => { setAmount(n); setStarted(false); }}>{n}</Button>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button disabled={entries.length < BINGO_CELLS} onClick={start}>▶ {started ? "Nova partida e cartelas" : "Preparar bingo"}</Button>
          {started && <Button variant="outline" onClick={() => window.print()}>🖨️ Imprimir cartelas</Button>}
        </div>
      </Card>

      {started && cards.length > 0 && (
        <>
          <Card className="space-y-4 p-5 text-center print:hidden">
            <p className="text-sm text-muted-foreground">{called.length} de {entries.length} palavras sorteadas</p>
            {current ? (
              <div className="space-y-3">
                <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-primary text-3xl font-black text-primary-foreground">{called.length}</div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Dica sorteada</p>
                  <p className="text-xl font-bold text-foreground">{current.clue}</p>
                  {revealed && <p className="mt-2 text-3xl font-black text-primary">{current.word}</p>}
                </div>
              </div>
            ) : <p className="text-lg font-semibold text-foreground">Cartelas prontas. Faça o primeiro sorteio!</p>}
            <div className="flex flex-wrap justify-center gap-2">
              {current && !revealed && <Button variant="secondary" onClick={() => setRevealed(true)}>👁 Revelar palavra</Button>}
              <Button onClick={draw} disabled={!remaining.length || (!!current && !revealed)}>🎲 {current ? "Sortear próxima" : "Sortear palavra"}</Button>
              <Button variant="ghost" aria-label={sound ? "Desligar som" : "Ligar som"} onClick={() => setSound((on) => !on)}>{sound ? "🔊 Som" : "🔇 Sem som"}</Button>
            </div>
            {!remaining.length && <p className="font-semibold text-primary">Todas as palavras foram sorteadas.</p>}
          </Card>

          <div className="print-area grid gap-4 md:grid-cols-2">
            {cards.map((card, cardIndex) => <BingoCard key={cardIndex} card={card} number={cardIndex + 1} called={calledWords} marked={marks[cardIndex] ?? new Set()} onMark={(cell) => mark(cardIndex, cell)} />)}
          </div>
        </>
      )}
    </div>
  );
}
