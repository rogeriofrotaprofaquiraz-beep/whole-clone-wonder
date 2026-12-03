import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import TeamGameSetup from "./TeamGameSetup";
import { TRUE_FALSE_STATEMENTS } from "@/lib/classroomGames";
import { coinsFor, rounds } from "@/lib/miniGames";

function Game({ names, perTeam, onFinish, onExit }: {
  names: string[]; perTeam: number; onFinish: (right: number, wrong: number) => void; onExit: () => void;
}) {
  const statements = useMemo(() => rounds(TRUE_FALSE_STATEMENTS, perTeam * names.length), [perTeam, names.length]);
  const [turn, setTurn] = useState(0);
  const [picked, setPicked] = useState<boolean | null>(null);
  const [score, setScore] = useState({ right: 0, wrong: 0 });
  const [teamScores, setTeamScores] = useState(() => names.map(() => 0));
  const [done, setDone] = useState(false);
  const team = turn % names.length;
  const current = statements[turn];

  const answer = (value: boolean) => {
    if (picked !== null) return;
    const ok = value === current.answer;
    setPicked(value);
    setScore((all) => ({ right: all.right + (ok ? 1 : 0), wrong: all.wrong + (ok ? 0 : 1) }));
    if (ok) setTeamScores((all) => all.map((points, index) => index === team ? points + 1 : points));
  };
  const next = () => {
    if (turn + 1 >= statements.length) setDone(true);
    else { setTurn((value) => value + 1); setPicked(null); }
  };
  useEffect(() => {
    if (done) onFinish(score.right, score.wrong);
    // paga uma única vez, ao abrir o resultado
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  if (done) {
    const best = Math.max(...teamScores);
    const winners = names.filter((_, index) => teamScores[index] === best);
    return (
      <Card className="space-y-4 p-6 text-center">
        <div className="text-6xl">⚖️</div>
        <h2 className="text-2xl font-bold text-foreground">{winners.length > 1 ? "Empate!" : `${winners[0]} venceu!`}</h2>
        <p className="text-foreground">✅ {score.right} acertos · ❌ {score.wrong} erros · +{coinsFor(score.right, score.wrong)}⚛</p>
        <Button onClick={onExit}>Jogar de novo</Button>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2">
        {names.map((name, index) => <Card key={name} className={`p-3 text-center ${index === team ? "border-primary" : ""}`}><span className="font-bold text-foreground">{name}</span><p className="text-2xl font-black text-primary">{teamScores[index]} <span className="text-sm font-normal text-muted-foreground">acertos</span></p></Card>)}
      </div>
      <Card className="space-y-5 p-6 text-center">
        <p className="text-sm text-muted-foreground">Afirmação {turn + 1} de {statements.length} · Vez da <b className="text-foreground">{names[team]}</b></p>
        <h2 className="text-xl font-bold text-foreground md:text-2xl">{current.statement}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {[true, false].map((value) => {
            const variant = picked === null ? "outline" : value === current.answer ? "default" : value === picked ? "destructive" : "outline";
            return <Button key={String(value)} size="lg" variant={variant} disabled={picked !== null} onClick={() => answer(value)}>{value ? "✓ VERDADEIRO" : "✕ FALSO"}</Button>;
          })}
        </div>
        {picked !== null && (
          <div className="space-y-3" role="status">
            <p className={`font-bold ${picked === current.answer ? "text-primary" : "text-destructive"}`}>{picked === current.answer ? "✅ Verdade! +4⚛" : "❌ Não foi dessa vez. +1⚛"}</p>
            <p className="text-sm text-muted-foreground">A afirmação é <b>{current.answer ? "verdadeira" : "falsa"}</b>. {current.why}</p>
            <Button onClick={next}>{turn + 1 >= statements.length ? "Ver resultado" : "Próxima afirmação →"}</Button>
          </div>
        )}
      </Card>
    </div>
  );
}

export default function TrueFalseGame({ onFinish }: { onFinish: (right: number, wrong: number) => void }) {
  const [game, setGame] = useState<{ names: string[]; perTeam: number; id: number } | null>(null);
  if (!game) return <TeamGameSetup title="Verdadeiro ou Falso" emoji="⚖️" description="A turma decide em ritmo rápido. Cada resposta vem com explicação." onStart={(names, perTeam) => setGame({ names, perTeam, id: Date.now() })} />;
  return <Game key={game.id} names={game.names} perTeam={game.perTeam} onFinish={onFinish} onExit={() => setGame(null)} />;
}
