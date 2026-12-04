import { useGameState, useGameMemo } from "@/components/game/GameCheckpoint";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  STOP_CATEGORIES, STOP_SECONDS, STOP_MIN_VALID, scoreStopRound, stopExamples,
  BALLOONS, maskWord, hangWrong, hangSolved, type HangWord,
  WHO_POINTS, whoPoints, whoMatches, type WhoItem,
  timelineCorrect, type TimelineEvent,
} from "@/lib/classroomGames";
import { shuffle } from "@/lib/miniGames";

type Answer = (ok: boolean, why?: string) => void;

// ───────── Stop · Adedonha ─────────
export function StopRound({ letter, onDone }: { letter: string; onDone: Answer }) {
  const [left, setLeft] = useGameState("ClassGames.StopRound.left", STOP_SECONDS);
  const [values, setValues] = useGameState<Record<string, string>>("ClassGames.StopRound.values", {});
  const [result, setResult] = useGameState<string[] | null>("ClassGames.StopRound.result", null);
  const valuesRef = useRef(values);
  valuesRef.current = values;

  const finish = () => {
    if (result) return;
    const { valid, ok } = scoreStopRound(letter, valuesRef.current);
    setResult(valid);
    const examples = stopExamples(letter);
    const missing = STOP_CATEGORIES.filter((c) => !valid.includes(c.key) && examples[c.key])
      .map((c) => `${c.label}: ${examples[c.key]}`).join(" · ");
    onDone(ok, `${valid.length} de ${STOP_CATEGORIES.length} respostas válidas (precisa de ${STOP_MIN_VALID}).${missing ? ` Exemplos com ${letter}: ${missing}` : ""}`);
  };

  useEffect(() => {
    if (result) return;
    if (left <= 0) { finish(); return; }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-center gap-6">
        <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-primary bg-card text-6xl font-black text-foreground" aria-label={`Letra ${letter}`}>{letter}</div>
        <div className={`text-4xl font-bold tabular-nums ${left <= 10 ? "text-destructive" : "text-foreground"}`} aria-label="Tempo restante">
          00:{String(Math.max(left, 0)).padStart(2, "0")}
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {STOP_CATEGORIES.map((c) => {
          const state = result ? (result.includes(c.key) ? "border-primary" : "border-destructive") : "";
          return (
            <label key={c.key} className="space-y-1 text-sm text-foreground">
              <span>{c.emoji} {c.label}</span>
              <Input className={state} value={values[c.key] ?? ""} disabled={!!result} placeholder={`Começa com ${letter}`}
                onChange={(e) => setValues((v) => ({ ...v, [c.key]: e.target.value }))} />
            </label>
          );
        })}
      </div>
      <Button size="lg" className="w-full text-lg font-black" onClick={finish} disabled={!!result}>✋ STOP!</Button>
    </div>
  );
}

// ───────── Força dos Balões ─────────
const BALLOON_COLORS = ["#3b82f6", "#f97316", "#22c55e", "#ef4444", "#a855f7", "#eab308"];
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export function BalloonHangman({ item, onDone }: { item: HangWord; onDone: Answer }) {
  const [guessed, setGuessed] = useGameState<Set<string>>("ClassGames.BalloonHangman.guessed", new Set());
  const [over, setOver] = useGameState("ClassGames.BalloonHangman.over", false);
  const wrong = hangWrong(item.word, guessed);

  const guess = (l: string) => {
    if (over || guessed.has(l)) return;
    const next = new Set(guessed).add(l);
    setGuessed(next);
    if (hangSolved(item.word, next)) { setOver(true); onDone(true, `A palavra era ${item.word}. Sobraram ${BALLOONS - hangWrong(item.word, next)} balões!`); }
    else if (hangWrong(item.word, next) >= BALLOONS) { setOver(true); onDone(false, `Todos os balões estouraram. A palavra era ${item.word}.`); }
  };

  return (
    <div className="space-y-4 text-center">
      <div className="flex justify-center gap-2" aria-label={`${BALLOONS - wrong} balões restantes`}>
        {BALLOON_COLORS.slice(0, BALLOONS).map((c, i) => (
          <svg key={i} viewBox="0 0 40 64" className={`h-16 w-10 transition ${i < wrong ? "scale-75 opacity-40" : "animate-bounce"}`} style={{ animationDelay: `${i * 120}ms` }}>
            {i < wrong ? (
              <text x="20" y="30" textAnchor="middle" fontSize="26">💥</text>
            ) : (
              <>
                <ellipse cx="20" cy="22" rx="16" ry="20" fill={c} />
                <ellipse cx="14" cy="14" rx="4" ry="6" fill="white" opacity="0.35" />
                <path d="M20 42 l-3 4 h6 z" fill={c} />
                <path d="M20 46 q4 8 0 16" stroke="hsl(var(--muted-foreground))" fill="none" />
              </>
            )}
          </svg>
        ))}
      </div>
      <div className="text-6xl" aria-hidden>{item.emoji}</div>
      <p className="text-sm text-muted-foreground">Dica: {item.hint}</p>
      <div className="flex flex-wrap justify-center gap-1.5" aria-label="Palavra secreta">
        {maskWord(item.word, guessed).map((ch, i) => ch === " "
          ? <span key={i} className="w-4" />
          : <span key={i} className="flex h-11 w-9 items-center justify-center rounded-md border-2 border-primary bg-card text-xl font-black text-foreground">{ch === "_" ? "" : ch}</span>)}
      </div>
      <div className="flex flex-wrap justify-center gap-1">
        {ALPHABET.map((l) => (
          <Button key={l} size="sm" variant={guessed.has(l) ? "secondary" : "outline"} disabled={guessed.has(l) || over}
            className="h-9 w-9 p-0 font-bold" onClick={() => guess(l)}>{l}</Button>
        ))}
      </div>
    </div>
  );
}

// ───────── Quem Sou Eu? ─────────
export function WhoAmI({ item, onDone }: { item: WhoItem; onDone: Answer }) {
  const [shown, setShown] = useGameState("ClassGames.WhoAmI.shown", 1);
  const [guess, setGuess] = useGameState("ClassGames.WhoAmI.guess", "");
  const [miss, setMiss] = useGameState<string | null>("ClassGames.WhoAmI.miss", null);
  const [over, setOver] = useGameState("ClassGames.WhoAmI.over", false);

  const lose = () => { setOver(true); onDone(false, `Eu sou ${item.answer}.`); };
  const submit = () => {
    if (over || !guess.trim()) return;
    if (whoMatches(guess, item)) {
      setOver(true);
      onDone(true, `Eu sou ${item.answer}! ${whoPoints(shown)} pontos com ${shown} ${shown === 1 ? "pista" : "pistas"}.`);
      return;
    }
    setMiss(guess); setGuess("");
    if (shown >= item.clues.length) lose(); else setShown(shown + 1);
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Categoria: <b className="text-foreground">{item.category}</b> · Vale agora <b className="text-primary">{whoPoints(shown)} pontos</b></p>
      <ol className="space-y-2">
        {item.clues.map((c, i) => (
          <li key={i} className={`flex items-center gap-3 rounded-lg border p-2 ${i < shown ? "border-border bg-card" : "border-dashed border-border opacity-50"}`}>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">{i + 1}</span>
            <span className="flex-1 text-sm text-foreground">{i < shown ? c : "Pista escondida"}</span>
            <span className="text-xs font-semibold text-muted-foreground">{WHO_POINTS[i]} pts</span>
          </li>
        ))}
      </ol>
      {miss && !over && <p className="text-sm text-destructive">"{miss}" não é a resposta. Nova pista revelada!</p>}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Input value={guess} onChange={(e) => setGuess(e.target.value)} placeholder="Quem sou eu?" aria-label="Seu palpite" disabled={over} />
        <Button type="submit" disabled={over}>Responder</Button>
      </form>
      <div className="flex gap-2">
        <Button variant="outline" disabled={over || shown >= item.clues.length} onClick={() => setShown(shown + 1)}>Mais uma pista</Button>
        <Button variant="ghost" disabled={over} onClick={lose}>Desistir</Button>
      </div>
    </div>
  );
}

// ───────── Linha do Tempo ─────────
export function TimelineOrder({ title, events, onDone }: { title: string; events: TimelineEvent[]; onDone: Answer }) {
  const start = useGameMemo("ClassGames.TimelineOrder.start", () => {
    let s = shuffle(events);
    for (let k = 0; k < 5 && timelineCorrect(events, s); k++) s = shuffle(events);
    return s;
  }, [events]);
  const [order, setOrder] = useGameState("ClassGames.TimelineOrder.order", start);
  const [checked, setChecked] = useGameState("ClassGames.TimelineOrder.checked", false);
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
  };
  const check = () => {
    setChecked(true);
    const ok = timelineCorrect(events, order);
    onDone(ok, `Ordem certa: ${events.map((e) => `${e.when} ${e.text}`).join(" → ")}`);
  };
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{title}: coloque do primeiro (em cima) ao último (embaixo).</p>
      <ol className="relative space-y-2 border-l-4 border-primary pl-4">
        {order.map((e, i) => {
          const right = checked && events[i].text === e.text;
          return (
            <li key={e.text} className={`flex items-center gap-2 rounded-lg border bg-card p-2 ${checked ? (right ? "border-primary" : "border-destructive") : "border-border"}`}>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{i + 1}</span>
              <span className="flex-1 text-sm text-foreground">{e.text}{checked && <b className="ml-2 text-primary">({e.when})</b>}</span>
              <Button size="icon" variant="outline" className="h-8 w-8" aria-label={`Subir ${e.text}`} disabled={i === 0 || checked} onClick={() => move(i, -1)}>↑</Button>
              <Button size="icon" variant="outline" className="h-8 w-8" aria-label={`Descer ${e.text}`} disabled={i === order.length - 1 || checked} onClick={() => move(i, 1)}>↓</Button>
            </li>
          );
        })}
      </ol>
      <Button onClick={check} disabled={checked}>Conferir ordem</Button>
    </div>
  );
}
