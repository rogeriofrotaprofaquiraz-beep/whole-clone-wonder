import { useGameState, useGameMemo, useGameFinish, GameScope } from "@/components/game/GameCheckpoint";
import { useEffect, useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { QUESTION_COUNTS, coinsFor, rounds } from "@/lib/miniGames";
import { parseSecretWords, SECRET_WORD_SAMPLE, type SecretWord } from "@/lib/classroomGames";
import { playGameTone } from "@/lib/gameSound";

type Result = { ok: boolean; reason: string };

function Setup({ onStart }: { onStart: (words: SecretWord[], count: number, seconds: number) => void }) {
  const [text, setText] = useGameState("SecretWord.Setup.text", SECRET_WORD_SAMPLE);
  const [seconds, setSeconds] = useGameState("SecretWord.Setup.seconds", 60);
  const words = useGameMemo("SecretWord.Setup.words", () => parseSecretWords(text), [text]);
  return (
    <Card className="space-y-4 p-5">
      <div>
        <h2 className="text-xl font-bold text-foreground">🤫 Prepare as palavras</h2>
        <p className="text-sm text-muted-foreground">Um aluno fica de costas para a tela. A equipe explica sem dizer a palavra nem as três proibidas.</p>
      </div>
      <label className="block space-y-1 text-sm font-semibold text-foreground">
        <span>Uma por linha: palavra - proibida, proibida, proibida</span>
        <Textarea rows={9} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <p className="text-xs text-muted-foreground">{words.length} palavras diferentes prontas.</p>
      <div className="space-y-2">
        <p className="text-sm font-semibold text-foreground">Tempo para cada palavra</p>
        <div className="flex flex-wrap gap-2">{[30, 60, 90].map((n) => <Button key={n} variant={seconds === n ? "default" : "outline"} onClick={() => setSeconds(n)}>{n} segundos</Button>)}</div>
      </div>
      <div className="space-y-2 text-center">
        <p className="text-sm font-semibold text-foreground">Quantas palavras?</p>
        <div className="flex flex-wrap justify-center gap-2">
          {QUESTION_COUNTS.map((n) => <Button key={n} size="lg" disabled={!words.length} onClick={() => onStart(words, n, seconds)}>{n}</Button>)}
        </div>
      </div>
    </Card>
  );
}

function Game({ source, count, seconds, onFinish, onExit }: {
  source: SecretWord[]; count: number; seconds: number;
  onFinish: (right: number, wrong: number) => void; onExit: () => void;
}) {
  const finishGame = useGameFinish(onFinish);
  const words = useGameMemo("SecretWord.Game.words", () => rounds(source, count), [source, count]);
  const [index, setIndex] = useGameState("SecretWord.Game.index", 0);
  const [left, setLeft] = useGameState("SecretWord.Game.left", seconds);
  const [result, setResult] = useGameState<Result | null>("SecretWord.Game.result", null);
  const [score, setScore] = useGameState("SecretWord.Game.score", { right: 0, wrong: 0 });
  const [done, setDone] = useGameState("SecretWord.Game.done", false);
  const [sound, setSound] = useGameState("SecretWord.Game.sound", true);
  const resultRef = useRef<Result | null>(result);
  const word = words[index];

  const settle = (ok: boolean, reason: string) => {
    if (resultRef.current) return;
    playGameTone(ok ? "right" : "wrong", sound);
    const next = { ok, reason };
    resultRef.current = next;
    setResult(next);
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), wrong: s.wrong + (ok ? 0 : 1) }));
  };

  useEffect(() => {
    if (result || done) return;
    if (left <= 0) { settle(false, "O tempo acabou."); return; }
    const timer = window.setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => window.clearTimeout(timer);
  });

  useEffect(() => {
    if (done) finishGame(score.right, score.wrong);
    // a recompensa é enviada uma única vez, ao abrir o resultado
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const next = () => {
    if (index + 1 >= words.length) { setDone(true); return; }
    setIndex((i) => i + 1);
    setLeft(seconds);
    resultRef.current = null;
    setResult(null);
  };

  if (done) return (
    <Card className="space-y-4 p-6 text-center">
      <div className="text-6xl">📣</div>
      <h2 className="text-2xl font-bold text-foreground">Fim da rodada!</h2>
      <p className="text-foreground">✅ {score.right} explicadas · ❌ {score.wrong} perdidas · +{coinsFor(score.right, score.wrong)}⚛</p>
      <Button onClick={onExit}>Jogar de novo</Button>
    </Card>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>Palavra {index + 1} de {words.length}</span>
        <div className="flex items-center gap-2">
          <span>✅ {score.right} · ❌ {score.wrong}</span>
          <Button size="sm" variant="ghost" aria-label={sound ? "Desligar som" : "Ligar som"} onClick={() => setSound((on) => !on)}>{sound ? "🔊" : "🔇"}</Button>
        </div>
      </div>
      <Card className="space-y-5 p-6 text-center">
        <div className={`text-4xl font-black tabular-nums ${left <= 10 ? "text-destructive" : "text-foreground"}`} aria-label={`${left} segundos restantes`}>
          {String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">A palavra é</p>
          <h2 className="break-words text-4xl font-black text-primary md:text-5xl">{word.word}</h2>
        </div>
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4">
          <p className="text-sm font-bold text-destructive">🚫 Não pode falar</p>
          <p className="mt-1 text-lg font-semibold text-foreground">{word.forbidden.length ? word.forbidden.join(" · ") : "A própria palavra e suas variações"}</p>
        </div>
        {result && <p className={`font-semibold ${result.ok ? "text-primary" : "text-destructive"}`} role="status">{result.ok ? "✅ Acertou! +4⚛" : "❌ Não valeu. +1⚛"} {result.reason}</p>}
        {!result ? (
          <div className="grid gap-2 sm:grid-cols-3">
            <Button size="lg" onClick={() => settle(true, "A equipe acertou.")}>✓ Acertou</Button>
            <Button size="lg" variant="secondary" onClick={() => settle(false, "Palavra pulada.")}>↷ Pular</Button>
            <Button size="lg" variant="destructive" onClick={() => settle(false, "Uma palavra proibida foi dita.")}>✕ Falou proibida</Button>
          </div>
        ) : <Button size="lg" className="w-full" onClick={next}>{index + 1 >= words.length ? "Ver resultado" : "Próxima palavra →"}</Button>}
      </Card>
      <p className="text-center text-xs text-muted-foreground">Mostre a tela apenas para quem explica. O professor confirma o resultado de cada rodada.</p>
    </div>
  );
}

export default function SecretWordGame({ onFinish }: { onFinish: (right: number, wrong: number) => void }) {
  const [game, setGame] = useGameState<{ words: SecretWord[]; count: number; seconds: number; id: number } | null>("SecretWord.SecretWordGame.game", null);
  if (!game) return <Setup onStart={(words, count, seconds) => setGame({ words, count, seconds, id: Date.now() })} />;
  return <GameScope id={game.id}><Game key={game.id} source={game.words} count={game.count} seconds={game.seconds} onFinish={onFinish} onExit={() => setGame(null)} /></GameScope>;
}
