import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CONNECTION_SAMPLE, buildConnectionDeck, parseConnectionPairs, type ConnectionPair } from "@/lib/classroomGames";
import { QUESTION_COUNTS, coinsFor, rounds } from "@/lib/miniGames";
import { RACE_TEAM_NAMES } from "@/lib/teamRace";

function Setup({ onStart }: { onStart: (pairs: ConnectionPair[], names: string[], explain: boolean) => void }) {
  const [text, setText] = useState(CONNECTION_SAMPLE);
  const [teams, setTeams] = useState(2);
  const [names, setNames] = useState(RACE_TEAM_NAMES);
  const [explain, setExplain] = useState(false);
  const pairs = useMemo(() => parseConnectionPairs(text), [text]);
  return (
    <Card className="space-y-4 p-5">
      <h2 className="text-xl font-bold text-foreground">🧠 Memória das Conexões</h2>
      <p className="text-sm text-muted-foreground">O par não é igual: una conceito e definição. Use os pares prontos ou escreva os seus.</p>
      <label className="block space-y-1 text-sm font-semibold text-foreground"><span>Um par por linha: conceito - definição</span><Textarea rows={8} value={text} onChange={(event) => setText(event.target.value)} /></label>
      <p className={`text-xs ${pairs.length < 3 ? "text-destructive" : "text-muted-foreground"}`}>{pairs.length} conexões prontas.</p>
      <div className="space-y-2 text-center"><p className="text-sm font-semibold text-foreground">Equipes</p><div className="flex justify-center gap-2">{[2, 3, 4].map((count) => <Button key={count} variant={teams === count ? "default" : "outline"} onClick={() => setTeams(count)}>{count}</Button>)}</div></div>
      <div className="grid gap-2 sm:grid-cols-2">{names.slice(0, teams).map((name, index) => <Input key={index} value={name} aria-label={`Nome da equipe ${index + 1}`} onChange={(event) => setNames((all) => all.map((item, i) => i === index ? event.target.value : item))} />)}</div>
      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 text-sm text-foreground"><input type="checkbox" className="mt-1 h-4 w-4" checked={explain} onChange={(event) => setExplain(event.target.checked)} /><span><b>Modo explicar a conexão</b><br /><span className="text-muted-foreground">O par só vale ponto depois que a equipe explicar a ligação em voz alta e o professor confirmar.</span></span></label>
      <div className="space-y-2 text-center"><p className="text-sm font-semibold text-foreground">Número de pares</p><div className="flex flex-wrap justify-center gap-2">{QUESTION_COUNTS.map((count) => <Button key={count} size="lg" disabled={pairs.length < count} onClick={() => onStart(pairs.slice(0, count), names.slice(0, teams).map((name, index) => name.trim() || RACE_TEAM_NAMES[index]), explain)}>{count}</Button>)}</div></div>
    </Card>
  );
}

function Game({ source, names, explain, onFinish, onExit }: {
  source: ConnectionPair[]; names: string[]; explain: boolean; onFinish: (right: number, wrong: number) => void; onExit: () => void;
}) {
  const pairs = useMemo(() => rounds(source, source.length), [source]);
  const deck = useMemo(() => buildConnectionDeck(pairs), [pairs]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState<string | null>(null);
  const [lock, setLock] = useState(false);
  const [turn, setTurn] = useState(0);
  const [teamScores, setTeamScores] = useState(() => names.map(() => 0));
  const [score, setScore] = useState({ right: 0, wrong: 0 });
  const [done, setDone] = useState(false);

  const settleMatch = (pairId: string, explained: boolean) => {
    const nextMatched = explained ? new Set(matched).add(pairId) : matched;
    if (explained) {
      setMatched(nextMatched);
      setTeamScores((all) => all.map((value, index) => index === turn ? value + 1 : value));
    }
    setScore((all) => ({ right: all.right + (explained ? 1 : 0), wrong: all.wrong + (explained ? 0 : 1) }));
    setPending(null);
    setFlipped([]);
    setLock(false);
    if (!explained) setTurn((value) => (value + 1) % names.length);
    if (nextMatched.size === pairs.length) setDone(true);
  };
  const choose = (index: number) => {
    const card = deck[index];
    if (lock || flipped.includes(index) || matched.has(card.pairId)) return;
    if (!flipped.length) { setFlipped([index]); return; }
    const first = flipped[0];
    const next = [first, index];
    setFlipped(next);
    setLock(true);
    if (deck[first].pairId === card.pairId) {
      if (explain) setPending(card.pairId);
      else settleMatch(card.pairId, true);
    } else {
      setScore((all) => ({ ...all, wrong: all.wrong + 1 }));
      window.setTimeout(() => { setFlipped([]); setLock(false); setTurn((value) => (value + 1) % names.length); }, 750);
    }
  };
  useEffect(() => {
    if (done) onFinish(score.right, score.wrong);
    // paga uma única vez, ao completar todos os pares
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  if (done) {
    const best = Math.max(...teamScores);
    const winners = names.filter((_, index) => teamScores[index] === best);
    return <Card className="space-y-4 p-6 text-center"><div className="text-6xl">🧠</div><h2 className="text-2xl font-bold text-foreground">{winners.length > 1 ? "Empate!" : `${winners[0]} venceu!`}</h2><p className="text-foreground">Todos os {pairs.length} pares foram conectados.</p><p className="text-foreground">✅ {score.right} conexões · ❌ {score.wrong} tentativas · +{coinsFor(score.right, score.wrong)}⚛</p><Button onClick={onExit}>Jogar de novo</Button></Card>;
  }

  return (
    <div className="space-y-4">
      <div className={`grid gap-2 ${names.length > 2 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>{names.map((name, index) => <Card key={name} className={`p-3 text-center ${index === turn ? "border-primary" : ""}`}><span className="text-sm font-bold text-foreground">{name}{index === turn && " ▶"}</span><p className="text-xl font-black text-primary">{teamScores[index]} pares</p></Card>)}</div>
      <p className="text-center text-sm text-muted-foreground">{matched.size} de {pairs.length} pares encontrados · Vez da <b className="text-foreground">{names[turn]}</b></p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4" aria-label="Cartas da memória das conexões">
        {deck.map((card, index) => {
          const visible = flipped.includes(index) || matched.has(card.pairId);
          return <button key={card.key} type="button" disabled={lock || matched.has(card.pairId)} onClick={() => choose(index)} aria-label={visible ? `${card.side === "concept" ? "Conceito" : "Definição"}: ${card.text}` : `Carta virada ${index + 1}`} className={`flex min-h-28 items-center justify-center break-words rounded-xl border-2 p-3 text-center text-sm font-semibold transition sm:min-h-32 ${matched.has(card.pairId) ? "border-primary bg-primary/10 text-foreground" : visible ? "border-primary bg-card text-card-foreground" : "border-border bg-muted text-2xl text-muted-foreground"}`}>{visible ? card.text : "?"}</button>;
        })}
      </div>
      {pending && (
        <Card className="space-y-3 border-primary p-4 text-center" role="status">
          <h3 className="font-bold text-foreground">A equipe explicou a conexão em voz alta?</h3>
          <p className="text-sm text-muted-foreground">O professor confirma para manter o par e marcar o ponto.</p>
          <div className="flex flex-wrap justify-center gap-2"><Button onClick={() => settleMatch(pending, true)}>✓ Explicou, vale o par</Button><Button variant="outline" onClick={() => settleMatch(pending, false)}>Ainda não, virar as cartas</Button></div>
        </Card>
      )}
    </div>
  );
}

export default function ConnectionMemory({ onFinish }: { onFinish: (right: number, wrong: number) => void }) {
  const [game, setGame] = useState<{ pairs: ConnectionPair[]; names: string[]; explain: boolean; id: number } | null>(null);
  if (!game) return <Setup onStart={(pairs, names, explain) => setGame({ pairs, names, explain, id: Date.now() })} />;
  return <Game key={game.id} source={game.pairs} names={game.names} explain={game.explain} onFinish={onFinish} onExit={() => setGame(null)} />;
}
