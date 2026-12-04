import { useGameState, useGameFinish, GameScope } from "@/components/game/GameCheckpoint";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { QUESTION_COUNTS, coinsFor } from "@/lib/miniGames";
import { RACE_TEAM_NAMES } from "@/lib/teamRace";
import {
  letterCount, maskWheelPhrase, parseWheelPhrases, WHEEL_SAMPLE, WHEEL_SEGMENTS,
  wheelAnswer, wheelSolved, wheelWinners, type WheelPhrase,
} from "@/lib/wheelGame";

const LETTERS = "QWERTYUIOPASDFGHJKLÇZXCVBNM".split("");
const VOWELS = new Set(["A", "E", "I", "O", "U"]);
const base = (letter: string) => letter.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();

function Game({ phrases, names, onFinish, onExit }: {
  phrases: WheelPhrase[];
  names: string[];
  onFinish: (right: number, wrong: number) => void;
  onExit: () => void;
}) {
  const finishGame = useGameFinish(onFinish);
  const [round, setRound] = useGameState("WheelGame.Game.round", 0);
  const [team, setTeam] = useGameState("WheelGame.Game.team", 0);
  const [scores, setScores] = useGameState("WheelGame.Game.scores", () => names.map(() => 0));
  const [guessed, setGuessed] = useGameState<Set<string>>("WheelGame.Game.guessed", new Set());
  const [wheel, setWheel] = useGameState<number | null>("WheelGame.Game.wheel", null);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useGameState("WheelGame.Game.rotation", 0);
  const [guess, setGuess] = useGameState("WheelGame.Game.guess", "");
  const [message, setMessage] = useGameState("WheelGame.Game.message", "Gire a roda e escolha uma consoante.");
  const [roundResult, setRoundResult] = useGameState<boolean | null>("WheelGame.Game.roundResult", null);
  const [score, setScore] = useGameState("WheelGame.Game.score", { right: 0, wrong: 0 });
  const [done, setDone] = useGameState("WheelGame.Game.done", false);
  const current = phrases[round];

  useEffect(() => {
    if (done) finishGame(score.right, score.wrong);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  function pass(text: string) {
    setTeam((value) => (value + 1) % names.length);
    setWheel(null);
    setMessage(text);
  }
  function spin() {
    if (spinning || wheel !== null || roundResult !== null) return;
    const index = Math.floor(Math.random() * WHEEL_SEGMENTS.length);
    setSpinning(true);
    setRotation((value) => value + 1440 + index * 30);
    window.setTimeout(() => {
      setWheel(WHEEL_SEGMENTS[index]);
      setSpinning(false);
      setMessage(`Valendo ${WHEEL_SEGMENTS[index]} pontos por letra. Escolha uma consoante!`);
    }, 800);
  }
  function finish(ok: boolean, text: string, bonus = 0) {
    if (bonus) setScores((all) => all.map((value, index) => index === team ? value + bonus : value));
    setScore((value) => ({ right: value.right + (ok ? 1 : 0), wrong: value.wrong + (ok ? 0 : 1) }));
    setRoundResult(ok);
    setMessage(text);
    setWheel(null);
  }
  function choose(letter: string) {
    const normalized = base(letter);
    if (guessed.has(normalized) || spinning || roundResult !== null) return;
    const vowel = VOWELS.has(normalized);
    if (vowel && scores[team] < 100) { setMessage("Comprar vogal custa 100 pontos."); return; }
    if (!vowel && wheel === null) { setMessage("Gire a roda antes de escolher uma consoante."); return; }
    const count = letterCount(current.phrase, normalized);
    const next = new Set(guessed).add(normalized);
    setGuessed(next);
    if (vowel) setScores((all) => all.map((value, index) => index === team ? value - 100 : value));
    if (count > 0) {
      if (!vowel && wheel !== null) setScores((all) => all.map((value, index) => index === team ? value + wheel * count : value));
      setWheel(null);
      if (wheelSolved(current.phrase, next)) finish(true, `🎉 ${names[team]} completou a frase! +4⚛`, 500);
      else setMessage(`${count} letra(s) ${normalized}! ${vowel ? "Vogal comprada." : "Pode girar de novo."}`);
    } else {
      pass(`Não há ${normalized}. Vez da próxima equipe.${vowel ? " A vogal custou 100 pontos." : ""}`);
    }
  }
  function solve() {
    if (!guess.trim()) return;
    if (wheelAnswer(guess, current.phrase)) finish(true, `🎉 ${names[team]} resolveu a frase! +4⚛`, 500);
    else { setScore((value) => ({ ...value, wrong: value.wrong + 1 })); setGuess(""); pass("Resposta incorreta (+1⚛). Vez da próxima equipe."); }
  }
  function nextRound() {
    if (round + 1 >= phrases.length) { setDone(true); return; }
    setRound((value) => value + 1);
    setGuessed(new Set()); setWheel(null); setGuess(""); setRoundResult(null);
    setTeam((value) => (value + 1) % names.length);
    setMessage("Nova frase! Gire a roda.");
  }

  if (done) {
    const winners = wheelWinners(scores);
    return (
      <Card className="space-y-4 p-6 text-center">
        <div className="text-6xl">🏆</div>
        <h2 className="text-2xl font-bold text-foreground">{winners.length === 1 ? `${names[winners[0]]} venceu!` : `${winners.map((index) => names[index]).join(" e ")} venceram!`}</h2>
        {names.map((name, index) => <p key={name} className="text-foreground">{name}: <b>{scores[index]} pontos</b></p>)}
        <p className="text-foreground">✅ {score.right} frases resolvidas · ❌ {score.wrong} erros · +{coinsFor(score.right, score.wrong)}⚛</p>
        <Button onClick={onExit}>Jogar de novo</Button>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="grid gap-2 sm:grid-cols-2">
          {names.map((name, index) => <Badge key={name} variant={index === team ? "default" : "outline"} className="justify-center p-2 text-sm">{name}: {scores[index]}</Badge>)}
        </div>
      </Card>
      <div className="grid items-center gap-4 md:grid-cols-[250px_1fr]">
        <Card className="p-4 text-center">
          <div className="relative mx-auto aspect-square w-48 rounded-full border-8 border-primary bg-card transition-transform duration-700" style={{ transform: `rotate(${rotation}deg)` }} aria-label="Roleta escolar">
            {WHEEL_SEGMENTS.map((value, index) => <span key={value} className="absolute left-1/2 top-1/2 text-xs font-black text-foreground" style={{ transform: `translate(-50%,-50%) rotate(${index * 30}deg) translateY(-72px)` }}>{value}</span>)}
            <div className="absolute inset-1/3 rounded-full bg-primary" />
          </div>
          <Button className="mt-4 w-full" disabled={spinning || wheel !== null || roundResult !== null} onClick={spin}>{spinning ? "Girando…" : wheel === null ? "🎡 Girar a roda" : `Vale ${wheel} por letra`}</Button>
        </Card>
        <Card className="space-y-4 p-5">
          <div className="flex justify-between gap-2 text-sm text-muted-foreground"><span>Frase {round + 1} de {phrases.length}</span><Badge variant="secondary">{current.category}</Badge></div>
          <div className="flex min-h-24 flex-wrap content-center justify-center gap-x-3 gap-y-2 rounded-lg bg-muted p-4" aria-label="Frase secreta">
            {maskWheelPhrase(current.phrase, roundResult !== null ? new Set(LETTERS.map(base)) : guessed).split(" ").map((word, wordIndex) => (
              <span key={wordIndex} className="flex gap-1">{[...word].map((letter, index) => <span key={index} className="min-w-5 border-b-2 border-primary text-center text-2xl font-black text-foreground">{letter === "_" ? "" : letter}</span>)}</span>
            ))}
          </div>
          <p className="text-center text-sm font-semibold text-primary" role="status">{message}</p>
          {roundResult === null ? (
            <>
              <div className="grid grid-cols-7 gap-1 sm:grid-cols-10">
                {LETTERS.map((letter) => <Button key={letter} size="sm" variant="outline" disabled={guessed.has(base(letter)) || spinning || (!VOWELS.has(letter) && wheel === null)} onClick={() => choose(letter)}>{letter}</Button>)}
              </div>
              <p className="text-xs text-muted-foreground">Vogais custam 100 pontos. Consoantes precisam do giro.</p>
              <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(event) => { event.preventDefault(); solve(); }}>
                <Input value={guess} onChange={(event) => setGuess(event.target.value)} placeholder="Resolver a frase inteira" aria-label="Resolver a frase" />
                <Button type="submit">Resolver</Button>
                <Button type="button" variant="ghost" onClick={() => finish(false, `A frase era: ${current.phrase}. +1⚛`)}>Revelar</Button>
              </form>
            </>
          ) : <Button className="w-full" onClick={nextRound}>{round + 1 >= phrases.length ? "Ver campeão" : "Próxima frase →"}</Button>}
        </Card>
      </div>
    </div>
  );
}

export default function WheelGame({ onFinish }: { onFinish: (right: number, wrong: number) => void }) {
  const [text, setText] = useGameState("WheelGame.WheelGame.text", WHEEL_SAMPLE);
  const [teams, setTeams] = useGameState("WheelGame.WheelGame.teams", 2);
  const [names, setNames] = useGameState("WheelGame.WheelGame.names", RACE_TEAM_NAMES);
  const [count, setCount] = useGameState("WheelGame.WheelGame.count", 5);
  const [game, setGame] = useGameState<{ phrases: WheelPhrase[]; id: number } | null>("WheelGame.WheelGame.game", null);
  const phrases = useMemo(() => parseWheelPhrases(text), [text]);
  if (game) return <GameScope id={game.id}><Game key={game.id} phrases={game.phrases} names={names.slice(0, teams)} onFinish={onFinish} onExit={() => setGame(null)} /></GameScope>;
  return (
    <Card className="space-y-4 p-6">
      <div className="text-center"><div className="text-5xl">🎡</div><h2 className="text-xl font-bold text-foreground">Roda a Roda Escolar</h2><p className="text-muted-foreground">Gire, escolha letras, compre vogais e descubra frases secretas. Você pode escrever suas próprias frases.</p></div>
      <div><Label htmlFor="wheel-phrases">Uma frase por linha. Use “Categoria | Frase”.</Label><textarea id="wheel-phrases" value={text} onChange={(event) => setText(event.target.value)} rows={7} className="w-full rounded-md border border-input bg-background p-3 text-sm text-foreground" /></div>
      <div><Label>Equipes</Label><div className="flex gap-2">{[2, 3, 4].map((value) => <Button key={value} variant={teams === value ? "default" : "outline"} onClick={() => setTeams(value)}>{value}</Button>)}</div></div>
      <div className="grid gap-2 sm:grid-cols-2">{names.slice(0, teams).map((name, index) => <Input key={index} aria-label={`Nome da equipe ${index + 1}`} value={name} onChange={(event) => setNames((all) => all.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} />)}</div>
      <div className="text-center"><p className="mb-2 text-sm font-semibold text-foreground">Número de frases ({phrases.length} disponíveis)</p><div className="flex flex-wrap justify-center gap-2">{QUESTION_COUNTS.map((value) => <Button key={value} variant={count === value ? "default" : "outline"} disabled={phrases.length < value} onClick={() => setCount(value)}>{value}</Button>)}</div></div>
      <Button className="w-full" size="lg" disabled={phrases.length < count} onClick={() => setGame({ phrases: phrases.slice(0, count), id: Date.now() })}>Começar Roda a Roda</Button>
    </Card>
  );
}
