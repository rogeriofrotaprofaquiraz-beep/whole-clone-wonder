import { useGameState, useGameMemo, useGameFinish, GameScope } from "@/components/game/GameCheckpoint";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { QUESTION_COUNTS, coinsFor, rounds } from "@/lib/miniGames";
import {
  RACE_FINISH, RACE_SPECIAL, RACE_TEAM_COLORS, RACE_TEAM_NAMES, RACE_QUESTIONS,
  raceStep, rollDie, raceOver, raceWinners, type RaceQuestion,
} from "@/lib/teamRace";

const DIE = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
const SQUARE_TINTS = ["#fde68a", "#bfdbfe", "#bbf7d0", "#fecaca", "#ddd6fe", "#fed7aa"];
const COLS = 5;
/** Casas em serpentina: linha par da esquerda para a direita, linha ímpar ao contrário. */
const BOARD_ROWS = Array.from({ length: Math.ceil((RACE_FINISH + 1) / COLS) }, (_, r) => {
  const row = Array.from({ length: COLS }, (_, c) => r * COLS + c).filter((i) => i <= RACE_FINISH);
  return r % 2 ? row.reverse() : row;
});

type Phase = "answer" | "roll" | "moved" | "missed";

function Board({ positions, names }: { positions: number[]; names: string[] }) {
  return (
    <div className="grid gap-1.5" aria-label="Tabuleiro da corrida">
      {BOARD_ROWS.map((row, r) => (
        <div key={r} className="grid grid-cols-5 gap-1.5">
          {row.map((i) => {
            const special = RACE_SPECIAL[i];
            const here = positions.map((p, t) => (p === i ? t : -1)).filter((t) => t >= 0);
            const label = i === 0 ? "Início" : i === RACE_FINISH ? "Chegada" : String(i);
            return (
              <div key={i} title={special?.label} aria-label={`Casa ${label}${special ? `, ${special.label}` : ""}${here.length ? `, ${here.map((t) => names[t]).join(" e ")}` : ""}`}
                className="relative flex h-16 flex-col items-center justify-center rounded-lg border-2 border-border text-slate-800 shadow-sm"
                style={{ background: i === 0 ? "#86efac" : i === RACE_FINISH ? "#fca5a5" : SQUARE_TINTS[i % SQUARE_TINTS.length] }}>
                <span className="text-[11px] font-bold">{i === RACE_FINISH ? "🏁 Chegada" : i === 0 ? "🚩 Início" : label}</span>
                {special && <span className="text-lg leading-none">{special.emoji}</span>}
                {here.length > 0 && (
                  <div className="absolute bottom-0.5 flex gap-0.5">
                    {here.map((t) => <span key={t} className="h-4 w-4 rounded-full border-2 border-white shadow" style={{ background: RACE_TEAM_COLORS[t] }} />)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Setup({ onStart }: { onStart: (names: string[], perTeam: number) => void }) {
  const [teams, setTeams] = useGameState("TeamRace.Setup.teams", 2);
  const [names, setNames] = useGameState("TeamRace.Setup.names", RACE_TEAM_NAMES);
  return (
    <Card className="space-y-4 p-6 text-center">
      <h2 className="text-xl font-bold text-foreground">🏁 Corrida das Equipes</h2>
      <p className="text-muted-foreground">Acertou a pergunta? Jogue o dado e avance. Casas ⭐ avançam, ↩️ voltam e 🎲 dão outra jogada.</p>
      <div className="space-y-2">
        <p className="text-sm font-semibold text-foreground">Quantas equipes?</p>
        <div className="flex justify-center gap-2">
          {[2, 3, 4].map((n) => <Button key={n} variant={teams === n ? "default" : "outline"} onClick={() => setTeams(n)}>{n} equipes</Button>)}
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {names.slice(0, teams).map((n, i) => (
          <Input key={i} value={n} aria-label={`Nome da equipe ${i + 1}`} className="font-bold" style={{ borderLeft: `8px solid ${RACE_TEAM_COLORS[i]}` }}
            onChange={(e) => setNames((all) => all.map((x, j) => (j === i ? e.target.value : x)))} />
        ))}
      </div>
      <p className="text-sm font-semibold text-foreground">Perguntas por equipe</p>
      <div className="flex justify-center gap-3">
        {QUESTION_COUNTS.map((n) => (
          <Button key={n} size="lg" onClick={() => onStart(names.slice(0, teams).map((x, i) => x.trim() || RACE_TEAM_NAMES[i]), n)}>{n}</Button>
        ))}
      </div>
    </Card>
  );
}

function Race({ names, perTeam, onFinish, onExit }: { names: string[]; perTeam: number; onFinish: (right: number, wrong: number) => void; onExit: () => void }) {
  const finishGame = useGameFinish(onFinish);
  const questions = useGameMemo<RaceQuestion[]>("TeamRace.Race.questions", () => rounds(RACE_QUESTIONS, perTeam * names.length), [perTeam, names.length]);
  const [positions, setPositions] = useGameState("TeamRace.Race.positions", () => names.map(() => 0));
  const [turn, setTurn] = useGameState("TeamRace.Race.turn", 0);
  const [phase, setPhase] = useGameState<Phase>("TeamRace.Race.phase", "answer");
  const [picked, setPicked] = useGameState<number | null>("TeamRace.Race.picked", null);
  const [die, setDie] = useGameState<number | null>("TeamRace.Race.die", null);
  const [message, setMessage] = useGameState("TeamRace.Race.message", "");
  const [score, setScore] = useGameState("TeamRace.Race.score", { right: 0, wrong: 0 });
  const [over, setOver] = useGameState("TeamRace.Race.over", false);

  const team = turn % names.length;
  const q = questions[turn];

  const answer = (i: number) => {
    if (phase !== "answer") return;
    setPicked(i);
    if (i === q.answer) { setScore((s) => ({ ...s, right: s.right + 1 })); setPhase("roll"); setMessage(`✅ Acertou! ${q.why} Jogue o dado.`); }
    else { setScore((s) => ({ ...s, wrong: s.wrong + 1 })); setPhase("missed"); setMessage(`❌ Errou. Resposta: ${q.options[q.answer]}. ${q.why} A equipe fica parada.`); }
  };

  const roll = () => {
    const n = rollDie();
    const step = raceStep(positions[team], n);
    const next = positions.map((p, i) => (i === team ? step.final : p));
    setDie(n);
    setPositions(next);
    const where = step.landed >= RACE_FINISH ? "a Chegada" : `a casa ${step.landed}`;
    const extra = step.square ? ` ${step.square.emoji} ${step.square.label}${step.square.kind !== "again" ? ` → casa ${step.final}` : ""}.` : "";
    setMessage(`🎲 Tirou ${n} e foi para ${where}.${extra}`);
    if (step.final >= RACE_FINISH) { setOver(true); return; }
    setPhase(step.extraRoll ? "roll" : "moved");
  };

  const nextTurn = () => {
    const taken = turn + 1;
    if (raceOver(positions, taken, perTeam)) { setOver(true); return; }
    setTurn(taken); setPhase("answer"); setPicked(null); setDie(null); setMessage("");
  };

  useEffect(() => {
    if (over) finishGame(score.right, score.wrong);
    // paga uma vez, quando a corrida termina
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  const winners = raceWinners(positions);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
        <Card className="p-3"><Board positions={positions} names={names} /></Card>
        <Card className="space-y-2 p-3">
          <h3 className="font-bold text-foreground">Equipes</h3>
          {names.map((n, i) => (
            <div key={i} className={`flex items-center justify-between rounded-lg border-2 p-2 ${!over && i === team ? "border-primary" : "border-border"}`}
              style={{ borderLeft: `8px solid ${RACE_TEAM_COLORS[i]}` }}>
              <span className="font-semibold text-foreground">{n}{!over && i === team && " ▶"}</span>
              <span className="text-sm font-bold text-muted-foreground" aria-label={`Posição ${n}`}>{positions[i] >= RACE_FINISH ? "🏁 Chegou" : `Casa ${positions[i]}`}</span>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">Pergunta {Math.min(turn + 1, questions.length)} de {questions.length}</p>
        </Card>
      </div>

      {over ? (
        <Card className="space-y-3 p-6 text-center">
          <h2 className="text-2xl font-bold text-foreground">🏆 {winners.length > 1 ? "Empate!" : "Vencedora!"}</h2>
          <p className="text-xl font-bold text-primary">{winners.map((w) => names[w]).join(" e ")}</p>
          <p className="text-foreground">✅ {score.right} acertos · ❌ {score.wrong} erros · +{coinsFor(score.right, score.wrong)}⚛</p>
          <Button onClick={onExit}>Jogar de novo</Button>
        </Card>
      ) : (
        <Card className="space-y-4 p-5" style={{ borderTop: `8px solid ${RACE_TEAM_COLORS[team]}` }}>
          <p className="text-sm font-semibold text-muted-foreground">Vez da <b className="text-foreground">{names[team]}</b></p>
          <h2 className="text-lg font-bold text-foreground">{q.question}</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {q.options.map((o, i) => {
              const state = picked === null ? "outline" : i === q.answer ? "default" : i === picked ? "destructive" : "outline";
              return <Button key={o} variant={state} className="h-auto justify-start whitespace-normal py-3 text-left" disabled={phase !== "answer"} onClick={() => answer(i)}>
                <b className="mr-2">{String.fromCharCode(65 + i)})</b>{o}
              </Button>;
            })}
          </div>
          {message && <p className="text-sm text-foreground" role="status">{message}</p>}
          <div className="flex flex-wrap items-center gap-3">
            {die && <span className="text-5xl leading-none text-foreground" aria-label={`Dado: ${die}`}>{DIE[die - 1]}</span>}
            {phase === "roll" && <Button size="lg" onClick={roll}>🎲 Jogar o dado</Button>}
            {(phase === "moved" || phase === "missed") && <Button size="lg" onClick={nextTurn}>Próxima equipe →</Button>}
          </div>
        </Card>
      )}
    </div>
  );
}

export default function TeamRace({ onFinish }: { onFinish: (right: number, wrong: number) => void }) {
  const [game, setGame] = useGameState<{ names: string[]; perTeam: number; id: number } | null>("TeamRace.TeamRace.game", null);
  if (!game) return <Setup onStart={(names, perTeam) => setGame({ names, perTeam, id: Date.now() })} />;
  return <GameScope id={game.id}><Race key={game.id} names={game.names} perTeam={game.perTeam} onFinish={onFinish} onExit={() => setGame(null)} /></GameScope>;
}
