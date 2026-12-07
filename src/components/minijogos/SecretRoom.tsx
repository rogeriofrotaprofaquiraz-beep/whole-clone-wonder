import ContinuousRound from "@/components/game/ContinuousRound";
import { useGameState, useGameFinish, GameScope } from "@/components/game/GameCheckpoint";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ESCAPE, coinsFor, norm, rounds, type Puzzle } from "@/lib/miniGames";
import { secretRoomProgress } from "@/lib/classroomGames";

function Locks({ answers, total }: { answers: boolean[]; total: number }) {
  return (
    <div className="flex flex-wrap justify-center gap-2" aria-label={`${answers.filter(Boolean).length} de ${total} cadeados abertos`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`flex h-12 w-12 items-center justify-center rounded-xl border-2 text-2xl ${answers[i] ? "border-primary bg-primary/10" : answers[i] === false ? "border-destructive bg-destructive/10" : "border-border bg-muted"}`}
          aria-label={answers[i] ? `Cadeado ${i + 1} aberto` : answers[i] === false ? `Cadeado ${i + 1} ainda fechado` : `Cadeado ${i + 1} não tentado`}>
          {answers[i] ? "🔓" : "🔒"}
        </span>
      ))}
    </div>
  );
}

function Room({ puzzles, onFinish, onExit }: { puzzles: Puzzle[]; onFinish: (right: number, wrong: number) => void; onExit: () => void }) {
  const finishGame = useGameFinish(onFinish);
  const [index, setIndex] = useGameState("SecretRoom.Room.index", 0);
  const [value, setValue] = useGameState("SecretRoom.Room.value", "");
  const [answers, setAnswers] = useGameState<boolean[]>("SecretRoom.Room.answers", []);
  const [feedback, setFeedback] = useGameState<boolean | null>("SecretRoom.Room.feedback", null);
  const [done, setDone] = useGameState("SecretRoom.Room.done", false);
  const right = answers.filter(Boolean).length;
  const wrong = answers.length - right;
  const puzzle = puzzles[index];

  useEffect(() => {
    if (done) finishGame(right, wrong);
    // paga somente quando a sala termina
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const answer = () => {
    if (feedback !== null || !value.trim()) return;
    const ok = norm(value) === norm(puzzle.answer);
    setAnswers((all) => [...all, ok]);
    setFeedback(ok);
  };
  const next = () => {
    if (index + 1 >= puzzles.length) { setDone(true); return; }
    setIndex((i) => i + 1);
    setValue("");
    setFeedback(null);
  };

  if (done) {
    const progress = secretRoomProgress(answers);
    return (
      <Card className="space-y-4 p-6 text-center">
        <div className="text-6xl">{progress.escaped ? "🚪✨" : "🔐"}</div>
        <h2 className="text-2xl font-bold text-foreground">{progress.escaped ? "A turma escapou!" : "A porta ainda está trancada"}</h2>
        <p className="text-muted-foreground">{progress.opened} de {answers.length} cadeados abertos. {progress.escaped ? "Trabalho em equipe concluído!" : "Joguem outra vez para abrir todos."}</p>
        <Locks answers={answers} total={answers.length} />
        <p className="text-foreground">✅ {right} acertos · ❌ {wrong} erros · +{coinsFor(right, wrong)}⚛</p>
        <Button onClick={onExit}>Jogar de novo</Button>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-4 border-primary/40 bg-primary/5 p-5 text-center">
        <div className="text-6xl" aria-hidden>🚪</div>
        <h2 className="text-xl font-bold text-foreground">Sala Secreta do Laboratório</h2>
        <p className="text-sm text-muted-foreground">Respondam juntos. Cada acerto destranca um cadeado; a porta abre somente com todos abertos.</p>
        <Locks answers={answers} total={puzzles.length} />
      </Card>
      <Card className="space-y-4 p-5">
        <p className="text-sm text-muted-foreground">Enigma {index + 1} de {puzzles.length}</p>
        <h3 className="text-lg font-bold text-foreground">{puzzle.clue}</h3>
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); answer(); }}>
          <Input autoFocus value={value} disabled={feedback !== null} onChange={(e) => setValue(e.target.value)} placeholder="Resposta da turma" aria-label="Resposta da turma" />
          <Button type="submit" disabled={feedback !== null || !value.trim()}>Tentar abrir</Button>
        </form>
        {feedback !== null && (
          <div className="space-y-3 rounded-lg border border-border bg-muted/50 p-3">
            <p className={`font-semibold ${feedback ? "text-primary" : "text-destructive"}`}>{feedback ? "🔓 Acertou! Um cadeado abriu. +4⚛" : `🔒 O cadeado continua fechado. Resposta: ${puzzle.answer}. +1⚛`}</p>
            <Button onClick={next}>{index + 1 >= puzzles.length ? "Ver a porta" : "Próximo enigma →"}</Button>
          </div>
        )}
      </Card>
    </div>
  );
}

export default function SecretRoom({ onFinish }: { onFinish: (right: number, wrong: number) => void }) {
  const [game, setGame] = useGameState<{ puzzles: Puzzle[]; id: number } | null>("SecretRoom.SecretRoom.game", null);
  if (!game) return (
    <Card className="space-y-4 p-6 text-center">
      <div className="text-5xl">🔐</div>
      <h2 className="text-xl font-bold text-foreground">Sala Secreta</h2>
      <p className="text-muted-foreground">A turma responde em conjunto. Cada acerto abre um cadeado; erro conta 1⚛ e segue para o próximo enigma.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={() => setGame({ puzzles: rounds(ESCAPE, 5), id: Date.now() })}>Começar</Button>
      </div>
    </Card>
  );
  return <GameScope id={game.id}><ContinuousRound><Room key={game.id} puzzles={game.puzzles} onFinish={onFinish} onExit={() => setGame(null)} /></ContinuousRound></GameScope>;
}
