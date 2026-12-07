import ContinuousRound from "@/components/game/ContinuousRound";
import { useGameState, useGameMemo, useGameFinish, GameScope } from "@/components/game/GameCheckpoint";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import TeamGameSetup from "./TeamGameSetup";
import { generateNavalFleet, navalAllSunk, navalShipAt, navalShipSunk } from "@/lib/classroomGames";
import { RACE_QUESTIONS } from "@/lib/teamRace";
import { coinsFor, rounds } from "@/lib/miniGames";

const BOARD_SIZE = 6;
const LETTERS = "ABCDEF".split("");
type Shot = { hit: boolean; team: number };

function Game({ names, perTeam, onFinish, onExit }: {
  names: string[]; perTeam: number; onFinish: (right: number, wrong: number) => void; onExit: () => void;
}) {
  const finishGame = useGameFinish(onFinish);
  const questions = useGameMemo("KnowledgeNaval.Game.questions", () => rounds(RACE_QUESTIONS, perTeam * names.length), [perTeam, names.length]);
  const fleet = useGameMemo("KnowledgeNaval.Game.fleet", () => generateNavalFleet(BOARD_SIZE), []);
  const [turn, setTurn] = useGameState("KnowledgeNaval.Game.turn", 0);
  const [picked, setPicked] = useGameState<number | null>("KnowledgeNaval.Game.picked", null);
  const [canShoot, setCanShoot] = useGameState("KnowledgeNaval.Game.canShoot", false);
  const [shots, setShots] = useGameState<Map<number, Shot>>("KnowledgeNaval.Game.shots", new Map());
  const [message, setMessage] = useGameState("KnowledgeNaval.Game.message", "");
  const [points, setPoints] = useGameState("KnowledgeNaval.Game.points", () => names.map(() => 0));
  const [score, setScore] = useGameState("KnowledgeNaval.Game.score", { right: 0, wrong: 0 });
  const [done, setDone] = useGameState("KnowledgeNaval.Game.done", false);
  const team = turn % names.length;
  const question = questions[turn % questions.length];
  const hits = useMemo(() => new Set([...shots].filter(([, shot]) => shot.hit).map(([cell]) => cell)), [shots]);

  const answer = (index: number) => {
    if (picked !== null) return;
    const ok = index === question.answer;
    setPicked(index);
    setScore((all) => ({ right: all.right + (ok ? 1 : 0), wrong: all.wrong + (ok ? 0 : 1) }));
    setCanShoot(ok);
    setMessage(ok ? "✅ Resposta certa! Escolha uma coordenada para atirar. +4⚛" : `❌ Tiro perdido. Resposta: ${question.options[question.answer]}. ${question.why} +1⚛`);
  };
  const shoot = (cell: number) => {
    if (!canShoot || shots.has(cell)) return;
    const ship = navalShipAt(fleet, cell);
    const hit = !!ship;
    const nextShots = new Map(shots).set(cell, { hit, team });
    const nextHits = new Set([...nextShots].filter(([, shot]) => shot.hit).map(([index]) => index));
    const sunk = !!ship && navalShipSunk(ship, nextHits);
    const earned = hit ? (sunk ? 300 : 100) : 0;
    setShots(nextShots);
    if (earned) setPoints((all) => all.map((value, index) => index === team ? value + earned : value));
    const coordinate = `${LETTERS[cell % BOARD_SIZE]}${Math.floor(cell / BOARD_SIZE) + 1}`;
    setMessage(`${coordinate}: ${hit ? "🎯 Acertou um navio! +100 pontos." : "🌊 Água!"}${sunk ? " Afundou o navio: +200 pontos de bônus!" : ""}`);
    setCanShoot(false);
  };
  const next = () => {
    if (navalAllSunk(fleet, hits)) setDone(true);
    else { setTurn((value) => value + 1); setPicked(null); setCanShoot(false); setMessage(""); }
  };
  useEffect(() => {
    if (done) finishGame(score.right, score.wrong);
    // paga uma única vez, ao abrir o resultado
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  if (done) {
    const best = Math.max(...points);
    const winners = names.filter((_, index) => points[index] === best);
    return (
      <Card className="space-y-4 p-6 text-center">
        <div className="text-6xl">🚢</div>
        <h2 className="text-2xl font-bold text-foreground">{winners.length > 1 ? "Empate na batalha!" : `🏆 ${names[0] === winners[0] ? names[0] : winners[0]} venceu!`}</h2>
        <p className="text-xl font-bold text-primary">{names.map((name, index) => `${name}: ${points[index]}`).join(" · ")}</p>
        <p className="text-foreground">{hits.size} partes de navio atingidas · ✅ {score.right} acertos · ❌ {score.wrong} erros · +{coinsFor(score.right, score.wrong)}⚛</p>
        <Button onClick={onExit}>Jogar de novo</Button>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2">{names.map((name, index) => <Card key={name} className={`p-3 text-center ${index === team ? "border-primary" : ""}`}><span className="font-bold text-foreground">{name}</span><p className="text-2xl font-black text-primary">{points[index]} <span className="text-sm font-normal text-muted-foreground">pontos</span></p></Card>)}</div>
      <Card className="space-y-4 p-4">
        <p className="text-sm text-muted-foreground">Rodada {turn + 1} · ∞ · Vez da <b className="text-foreground">{names[team]}</b> · {hits.size}/{fleet.flatMap((ship) => ship.cells).length} partes atingidas</p>
        <h2 className="text-lg font-bold text-foreground">{question.question}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {question.options.map((option, index) => {
            const variant = picked === null ? "outline" : index === question.answer ? "default" : index === picked ? "destructive" : "outline";
            return <Button key={option} variant={variant} className="h-auto justify-start whitespace-normal py-3 text-left" disabled={picked !== null} onClick={() => answer(index)}><b className="mr-2">{String.fromCharCode(65 + index)})</b>{option}</Button>;
          })}
        </div>
        {message && <p className="text-sm font-semibold text-foreground" role="status">{message}</p>}
        {picked !== null && !canShoot && <Button onClick={next}>{navalAllSunk(fleet, hits) ? "Ver resultado" : "Próxima equipe →"}</Button>}
      </Card>
      <Card className="p-3">
        <div className="mx-auto grid max-w-xl grid-cols-7 gap-1" aria-label="Tabuleiro da Batalha Naval">
          <span />
          {LETTERS.map((letter) => <span key={letter} className="flex h-8 items-center justify-center text-xs font-bold text-muted-foreground">{letter}</span>)}
          {Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, cell) => {
            const row = Math.floor(cell / BOARD_SIZE);
            const column = cell % BOARD_SIZE;
            const shot = shots.get(cell);
            const coordinate = `${LETTERS[column]}${row + 1}`;
            return (
              <div key={cell} className="contents">
                {column === 0 && <span className="flex h-12 items-center justify-center text-xs font-bold text-muted-foreground">{row + 1}</span>}
                <button type="button" disabled={!canShoot || !!shot} onClick={() => shoot(cell)} aria-label={`${coordinate}${shot ? shot.hit ? ", navio atingido" : ", água" : ""}`} className={`flex h-12 items-center justify-center rounded-md border text-lg font-bold ${shot?.hit ? "border-destructive bg-destructive/15" : shot ? "border-border bg-muted" : canShoot ? "border-primary bg-primary/10" : "border-border bg-card"}`}>{shot ? shot.hit ? "💥" : "🌊" : coordinate}</button>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-center text-xs text-muted-foreground">Navio: 100 pontos por parte · Navio afundado: +200 de bônus</p>
      </Card>
    </div>
  );
}

export default function KnowledgeNaval({ onFinish }: { onFinish: (right: number, wrong: number) => void }) {
  const [game, setGame] = useGameState<{ names: string[]; perTeam: number; id: number } | null>("KnowledgeNaval.KnowledgeNaval.game", null);
  if (!game) return <TeamGameSetup title="Batalha Naval do Conhecimento" emoji="🚢" description="Acertou a pergunta? Escolha a coordenada. A frota muda a cada partida e afundar um navio rende bônus." onStart={(names, perTeam) => setGame({ names, perTeam, id: Date.now() })} />;
  return <GameScope id={game.id}><ContinuousRound><Game key={game.id} names={game.names} perTeam={game.perTeam} onFinish={onFinish} onExit={() => setGame(null)} /></ContinuousRound></GameScope>;
}
