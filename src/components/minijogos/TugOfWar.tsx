import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import TeamGameSetup from "./TeamGameSetup";
import { TUG_WIN_PULLS, tugPosition, tugWinner } from "@/lib/classroomGames";
import { RACE_QUESTIONS } from "@/lib/teamRace";
import { coinsFor, rounds } from "@/lib/miniGames";

function Game({ names, perTeam, onFinish, onExit }: {
  names: string[]; perTeam: number; onFinish: (right: number, wrong: number) => void; onExit: () => void;
}) {
  const questions = useMemo(() => rounds(RACE_QUESTIONS, perTeam * names.length), [perTeam, names.length]);
  const [turn, setTurn] = useState(0);
  const [position, setPosition] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState({ right: 0, wrong: 0 });
  const [pulls, setPulls] = useState(() => names.map(() => 0));
  const [done, setDone] = useState(false);
  const team = turn % names.length;
  const question = questions[turn];

  const answer = (index: number) => {
    if (picked !== null) return;
    const ok = index === question.answer;
    setPicked(index);
    setScore((all) => ({ right: all.right + (ok ? 1 : 0), wrong: all.wrong + (ok ? 0 : 1) }));
    if (ok) {
      setPosition((value) => tugPosition(value, team, true));
      setPulls((all) => all.map((value, i) => i === team ? value + 1 : value));
    }
  };
  const next = () => {
    if (tugWinner(position) !== null || turn + 1 >= questions.length) setDone(true);
    else { setTurn((value) => value + 1); setPicked(null); }
  };
  useEffect(() => {
    if (done) onFinish(score.right, score.wrong);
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
        <p className="text-sm text-muted-foreground">Pergunta {turn + 1} de {questions.length} · Vez da <b className="text-foreground">{names[team]}</b></p>
        <h2 className="text-lg font-bold text-foreground">{question.question}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {question.options.map((option, index) => {
            const variant = picked === null ? "outline" : index === question.answer ? "default" : index === picked ? "destructive" : "outline";
            return <Button key={option} variant={variant} className="h-auto justify-start whitespace-normal py-3 text-left" disabled={picked !== null} onClick={() => answer(index)}><b className="mr-2">{String.fromCharCode(65 + index)})</b>{option}</Button>;
          })}
        </div>
        {picked !== null && (
          <div className="space-y-3" role="status">
            <p className={`font-semibold ${picked === question.answer ? "text-primary" : "text-destructive"}`}>{picked === question.answer ? `✅ Acertou! ${names[team]} puxou a corda. +4⚛` : `❌ Errou e a corda ficou parada. Resposta: ${question.options[question.answer]}. +1⚛`}</p>
            <p className="text-sm text-muted-foreground">{question.why}</p>
            <Button onClick={next}>{tugWinner(position) !== null || turn + 1 >= questions.length ? "Ver resultado" : "Próxima equipe →"}</Button>
          </div>
        )}
      </Card>
    </div>
  );
}

export default function TugOfWar({ onFinish }: { onFinish: (right: number, wrong: number) => void }) {
  const [game, setGame] = useState<{ names: string[]; perTeam: number; id: number } | null>(null);
  if (!game) return <TeamGameSetup title="Cabo de Guerra Escolar" emoji="🪢" description={`Duas equipes, uma corda. Cada acerto puxa a fita; ${TUG_WIN_PULLS} puxadas de vantagem vencem.`} onStart={(names, perTeam) => setGame({ names, perTeam, id: Date.now() })} />;
  return <Game key={game.id} names={game.names} perTeam={game.perTeam} onFinish={onFinish} onExit={() => setGame(null)} />;
}
