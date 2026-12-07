import ContinuousRound from "@/components/game/ContinuousRound";
import { useGameState, useGameMemo, useGameFinish, GameScope } from "@/components/game/GameCheckpoint";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import TeamGameSetup from "./TeamGameSetup";
import { TUG_WIN_PULLS, tugPosition, tugWinner } from "@/lib/classroomGames";
import { RACE_QUESTIONS, type RaceQuestion } from "@/lib/teamRace";
import { coinsFor, rounds } from "@/lib/miniGames";
import { selectGameQuestions } from "@/lib/studentQuestions";
import { StudyFiltersPanel, useStudyFilters } from "@/components/game/StudyFiltersPanel";

function Game({ names, perTeam, questionSet, onFinish, onExit }: {
  names: string[]; perTeam: number; questionSet: RaceQuestion[]; onFinish: (right: number, wrong: number) => void; onExit: () => void;
}) {
  const finishGame = useGameFinish(onFinish);
  const questions = useGameMemo("TugOfWar.Game.questions", () => rounds(questionSet, perTeam * names.length), [questionSet, perTeam, names.length]);
  const [turn, setTurn] = useGameState("TugOfWar.Game.turn", 0);
  const [position, setPosition] = useGameState("TugOfWar.Game.position", 0);
  const [picked, setPicked] = useGameState<number | null>("TugOfWar.Game.picked", null);
  const [score, setScore] = useGameState("TugOfWar.Game.score", { right: 0, wrong: 0 });
  const [pulls, setPulls] = useGameState("TugOfWar.Game.pulls", () => names.map(() => 0));
  const [extra, setExtra] = useGameState("TugOfWar.Game.extra", () => Math.random() < 0.22);
  const [done, setDone] = useGameState("TugOfWar.Game.done", false);
  const team = turn % names.length;
  const question = questions[turn % questions.length];

  const answer = (index: number) => {
    if (picked !== null) return;
    const ok = index === question.answer;
    setPicked(index);
    setScore((all) => ({ right: all.right + (ok ? 1 : 0), wrong: all.wrong + (ok ? 0 : 1) }));
    if (ok) {
      const houses = extra ? 2 : 1;
      setPosition((value) => tugPosition(value, team, true, houses));
      setPulls((all) => all.map((value, i) => i === team ? value + houses : value));
    }
  };
  const next = () => {
    if (tugWinner(position) !== null) setDone(true);
    else { setTurn((value) => value + 1); setPicked(null); setExtra(Math.random() < 0.22); }
  };
  useEffect(() => {
    if (done) finishGame(score.right, score.wrong);
    // paga uma única vez, ao abrir o resultado
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  if (done) {
    const ropeWinner = tugWinner(position);
    const winners = ropeWinner !== null ? [ropeWinner] : position < 0 ? [0] : position > 0 ? [1] : [];
    return (
      <Card className="space-y-4 p-6 text-center">
        <div className="text-6xl">🪢</div>
        <h2 className="text-2xl font-bold text-foreground">{winners.length ? `🏆 ${names[winners[0]]} venceu!` : "Empate no cabo de guerra!"}</h2>
        <p className="text-foreground">{names[0]}: {pulls[0]} puxadas · {names[1]}: {pulls[1]} puxadas</p>
        <p className="text-foreground">✅ {score.right} acertos · ❌ {score.wrong} erros · +{coinsFor(score.right, score.wrong)}⚛</p>
        <Button onClick={onExit}>Jogar de novo</Button>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-4 p-5">
        <div className="flex items-center justify-between gap-3 font-bold text-foreground"><span>💪 {names[0]}</span><span>{names[1]} 💪</span></div>
        <div className="grid grid-cols-11 items-center gap-1" aria-label={`Marcador da corda: posição ${position}`}>
          {Array.from({ length: TUG_WIN_PULLS * 2 + 1 }, (_, index) => index - TUG_WIN_PULLS).map((cell) => (
            <div key={cell} className={`flex h-10 items-center justify-center rounded-md border text-xs ${cell === position ? "border-primary bg-primary text-primary-foreground" : "border-border bg-muted text-muted-foreground"}`}>{cell === position ? "🎀" : "━"}</div>
          ))}
        </div>
        <div className="flex justify-between text-sm text-muted-foreground"><span>{pulls[0]} puxadas</span><span>{pulls[1]} puxadas</span></div>
      </Card>
      <Card className="space-y-4 p-5">
        <p className="text-sm text-muted-foreground">Pergunta {turn + 1} · ∞ · Vez da <b className="text-foreground">{names[team]}</b></p>
        {extra && <p className="rounded-md bg-secondary p-2 text-center text-sm font-bold text-secondary-foreground">⚡ Pergunta extra: o acerto vale 2 casas!</p>}
        <h2 className="text-lg font-bold text-foreground">{question.question}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {question.options.map((option, index) => {
            const variant = picked === null ? "outline" : index === question.answer ? "default" : index === picked ? "destructive" : "outline";
            return <Button key={option} variant={variant} className="h-auto justify-start whitespace-normal py-3 text-left" disabled={picked !== null} onClick={() => answer(index)}><b className="mr-2">{String.fromCharCode(65 + index)})</b>{option}</Button>;
          })}
        </div>
        {picked !== null && (
          <div className="space-y-3" role="status">
            <p className={`font-semibold ${picked === question.answer ? "text-primary" : "text-destructive"}`}>{picked === question.answer ? `✅ Acertou! ${names[team]} puxou ${extra ? "2 casas" : "a corda"}. +4⚛` : `❌ Errou e a corda ficou parada. Resposta: ${question.options[question.answer]}. +1⚛`}</p>
            <p className="text-sm text-muted-foreground">{question.why}</p>
            <Button onClick={next}>{tugWinner(position) !== null ? "Ver resultado" : "Próxima equipe →"}</Button>
          </div>
        )}
      </Card>
    </div>
  );
}

export default function TugOfWar({ onFinish }: { onFinish: (right: number, wrong: number) => void }) {
  const study = useStudyFilters();
  const [starting, setStarting] = useState(false);
  const [game, setGame] = useGameState<{ names: string[]; perTeam: number; questionSet: RaceQuestion[]; id: number } | null>("TugOfWar.TugOfWar.game", null);
  async function start(names: string[], perTeam: number) {
    if (starting) return;
    setStarting(true);
    const total = perTeam * names.length;
    const bank = await selectGameQuestions({ ...study.filters, count: total, game: "Cabo de Guerra Escolar" }).catch(() => []);
    const converted: RaceQuestion[] = bank.map((item) => ({ question: item.question, options: Array.isArray(item.options) ? item.options.map(String) : [], answer: item.correct_index, why: item.explanation ?? `Resposta: ${item.answer_text ?? ""}` }));
    const questionSet = Array.from({ length: total }, (_, index) => converted[index] ?? RACE_QUESTIONS[index % RACE_QUESTIONS.length]);
    setGame({ names, perTeam, questionSet, id: Date.now() });
    setStarting(false);
  }
  if (!game) return <div className="space-y-4"><StudyFiltersPanel value={study.filters} onChange={study.setFilters} disciplines={study.disciplines} suggestion={study.suggestion} /><TeamGameSetup title="Cabo de Guerra Escolar" emoji="🪢" description={`Duas equipes, uma corda. Perguntas extras valem 2 casas; ${TUG_WIN_PULLS} puxadas de vantagem vencem.`} onStart={start} />{starting && <Card className="p-4 text-center">Preparando as perguntas…</Card>}</div>;
  return <GameScope id={game.id}><ContinuousRound><Game key={game.id} names={game.names} perTeam={game.perTeam} questionSet={game.questionSet} onFinish={onFinish} onExit={() => setGame(null)} /></ContinuousRound></GameScope>;
}
