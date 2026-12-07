import ContinuousRound from "@/components/game/ContinuousRound";
import { useGameState, useGameFinish, GameScope } from "@/components/game/GameCheckpoint";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import TeamGameSetup from "./TeamGameSetup";
import { QUIZ_SHOW_CATEGORIES, QUIZ_VALUES, quizCellId, quizShowWinners } from "@/lib/classroomGames";
import { coinsFor } from "@/lib/miniGames";

type ActiveCell = { category: number; value: number };

function Game({ names, perTeam, onFinish, onExit }: {
  names: string[]; perTeam: number; onFinish: (right: number, wrong: number) => void; onExit: () => void;
}) {
  const finishGame = useGameFinish(onFinish);
  const totalTurns = perTeam * names.length;
  const [turn, setTurn] = useGameState("QuizShow.Game.turn", 0);
  const [active, setActive] = useGameState<ActiveCell | null>("QuizShow.Game.active", null);
  const [used, setUsed] = useGameState<Set<string>>("QuizShow.Game.used", new Set());
  const [picked, setPicked] = useGameState<number | null>("QuizShow.Game.picked", null);
  const [points, setPoints] = useGameState("QuizShow.Game.points", () => names.map(() => 0));
  const [score, setScore] = useGameState("QuizShow.Game.score", { right: 0, wrong: 0 });
  const [done, setDone] = useGameState("QuizShow.Game.done", false);
  const team = turn % names.length;
  const question = useMemo(() => active ? QUIZ_SHOW_CATEGORIES[active.category].questions[QUIZ_VALUES.indexOf(active.value as typeof QUIZ_VALUES[number])] : null, [active]);

  const openCell = (category: number, value: number) => {
    const id = quizCellId(category, value);
    if (active || used.has(id)) return;
    setUsed((all) => new Set(all).add(id));
    setActive({ category, value });
    setPicked(null);
  };
  const answer = (index: number) => {
    if (!question || !active || picked !== null) return;
    const ok = index === question.answer;
    setPicked(index);
    setScore((all) => ({ right: all.right + (ok ? 1 : 0), wrong: all.wrong + (ok ? 0 : 1) }));
    if (ok) setPoints((all) => all.map((value, i) => i === team ? value + active.value : value));
  };
  const next = () => {
    if (used.size >= QUIZ_SHOW_CATEGORIES.length * QUIZ_VALUES.length) setDone(true);
    else { setTurn((value) => value + 1); setActive(null); setPicked(null); }
  };
  useEffect(() => {
    if (done) finishGame(score.right, score.wrong);
    // paga uma única vez, ao abrir o resultado
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  if (done) {
    const winners = quizShowWinners(points);
    return (
      <Card className="space-y-4 p-6 text-center">
        <div className="text-6xl">🏆</div>
        <h2 className="text-2xl font-bold text-foreground">{winners.length > 1 ? "Empate no Quiz Show!" : `${names[winners[0]]} venceu!`}</h2>
        <p className="text-xl font-bold text-primary">{points.map((value, index) => `${names[index]}: ${value}`).join(" · ")}</p>
        <p className="text-foreground">✅ {score.right} acertos · ❌ {score.wrong} erros · +{coinsFor(score.right, score.wrong)}⚛</p>
        <Button onClick={onExit}>Jogar de novo</Button>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2">
        {names.map((name, index) => <Card key={name} className={`p-3 text-center ${index === team ? "border-primary" : ""}`}><span className="font-bold text-foreground">{name}</span><p className="text-2xl font-black text-primary">{points[index]} <span className="text-sm font-normal text-muted-foreground">pontos</span></p></Card>)}
      </div>
      <p className="text-center text-sm text-muted-foreground">Rodada {turn + 1} · ∞ · <b className="text-foreground">{names[team]}</b> escolhe categoria e valor</p>
      <Card className="overflow-x-auto p-3">
        <div className="grid min-w-[650px] grid-cols-6 gap-2" aria-label="Painel do Quiz Show">
          {QUIZ_SHOW_CATEGORIES.map((category) => <div key={category.name} className="flex min-h-16 items-center justify-center rounded-lg bg-primary p-2 text-center text-xs font-black uppercase text-primary-foreground">{category.name}</div>)}
          {QUIZ_VALUES.map((value) => QUIZ_SHOW_CATEGORIES.map((category, categoryIndex) => {
            const id = quizCellId(categoryIndex, value);
            const unavailable = used.has(id);
            return <Button key={id} variant={unavailable ? "secondary" : "default"} className="h-14 text-lg font-black" disabled={unavailable || !!active} onClick={() => openCell(categoryIndex, value)} aria-label={`${category.name}, ${value} pontos${unavailable ? ", já respondida" : ""}`}>{unavailable ? "✓" : value}</Button>;
          }))}
        </div>
      </Card>
      {active && question && (
        <Card className="space-y-4 border-primary p-5">
          <p className="text-sm font-semibold text-primary">{QUIZ_SHOW_CATEGORIES[active.category].name} · {active.value} pontos · {names[team]}</p>
          <h2 className="text-lg font-bold text-foreground">{question.question}</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {question.options.map((option, index) => {
              const variant = picked === null ? "outline" : index === question.answer ? "default" : index === picked ? "destructive" : "outline";
              return <Button key={option} variant={variant} className="h-auto justify-start whitespace-normal py-3 text-left" disabled={picked !== null} onClick={() => answer(index)}><b className="mr-2">{String.fromCharCode(65 + index)})</b>{option}</Button>;
            })}
          </div>
          {picked !== null && (
            <div className="space-y-3" role="status">
              <p className={`font-semibold ${picked === question.answer ? "text-primary" : "text-destructive"}`}>{picked === question.answer ? `✅ +${active.value} pontos para ${names[team]} e +4⚛` : `❌ Sem pontos nesta rodada. Resposta: ${question.options[question.answer]}. +1⚛`}</p>
              <p className="text-sm text-muted-foreground">{question.why}</p>
              <Button onClick={next}>{used.size >= 30 ? "Ver resultado" : "Voltar ao painel →"}</Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

export default function QuizShow({ onFinish }: { onFinish: (right: number, wrong: number) => void }) {
  const [game, setGame] = useGameState<{ names: string[]; perTeam: number; id: number } | null>("QuizShow.QuizShow.game", null);
  if (!game) return <TeamGameSetup title="Quiz Show" emoji="🎛️" description="Escolham uma categoria e um valor de 100 a 500. Cada acerto soma os pontos da casa." onStart={(names, perTeam) => setGame({ names, perTeam, id: Date.now() })} />;
  return <GameScope id={game.id}><ContinuousRound><Game key={game.id} names={game.names} perTeam={game.perTeam} onFinish={onFinish} onExit={() => setGame(null)} /></ContinuousRound></GameScope>;
}
