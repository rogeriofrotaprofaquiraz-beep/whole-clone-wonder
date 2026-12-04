import { useGameState, useGameMemo } from "@/components/game/GameCheckpoint";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { KID_ATOMS, KID_PICTURES, initialLetter, memoryOk, type KidPicture } from "@/lib/classroomGames";
import { shuffle } from "@/lib/miniGames";

type Answer = (ok: boolean, why?: string) => void;

/** Lê o texto em voz alta em português, quando o navegador permite. */
export function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "pt-BR";
  u.rate = 0.9;
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("pt"));
  if (voice) u.voice = voice;
  window.speechSynthesis.speak(u);
}

export function SpeakButton({ text }: { text: string }) {
  useEffect(() => { speak(text); }, [text]);
  return <Button type="button" variant="secondary" size="sm" onClick={() => speak(text)}>🔊 Ouvir</Button>;
}

const BigChoice = ({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label: string }) => (
  <button type="button" aria-label={label} onClick={onClick}
    className="flex h-24 min-w-24 items-center justify-center rounded-2xl border-4 border-border bg-card px-4 text-5xl font-black text-foreground transition hover:scale-105 hover:border-primary">
    {children}
  </button>
);

// Memória visual: figura ↔ nome
export function KidMemory({ pairs, onDone }: { pairs: KidPicture[]; onDone: Answer }) {
  const cards = useGameMemo("KidsKit.KidMemory.cards", () => shuffle(pairs.flatMap((p) => [{ id: `${p.word}-f`, key: p.word, face: p.emoji }, { id: `${p.word}-n`, key: p.word, face: p.word }])), [pairs]);
  const [flipped, setFlipped] = useGameState<string[]>("KidsKit.KidMemory.flipped", []);
  const [found, setFound] = useGameState<Set<string>>("KidsKit.KidMemory.found", new Set());
  const [attempts, setAttempts] = useGameState("KidsKit.KidMemory.attempts", 0);

  const flip = (id: string) => {
    if (flipped.length === 2 || flipped.includes(id)) return;
    const card = cards.find((c) => c.id === id);
    if (!card || found.has(card.key)) return;
    const now = [...flipped, id];
    setFlipped(now);
    if (now.length < 2) return;
    const tries = attempts + 1;
    setAttempts(tries);
  };

  useEffect(() => {
    if (flipped.length !== 2) return;
    const [a, b] = flipped.map((id) => cards.find((card) => card.id === id));
    if (!a || !b) return;
    const timer = setTimeout(() => {
      setFlipped([]);
      if (a.key !== b.key) return;
      speak(a.key);
      const done = new Set(found).add(a.key);
      setFound(done);
      if (done.size === pairs.length) onDone(memoryOk(pairs.length, attempts), `Você achou os ${pairs.length} pares em ${attempts} tentativas.`);
    }, 700);
    return () => clearTimeout(timer);
  }, [flipped]);

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">Encontre cada figura com o seu nome. Tentativas: {attempts}</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {cards.map((c) => {
          const open = flipped.includes(c.id) || found.has(c.key);
          return (
            <button key={c.id} type="button" onClick={() => flip(c.id)} aria-label={open ? c.face : "Carta virada"}
              className={`flex h-20 items-center justify-center rounded-xl border-4 text-center font-bold ${open ? "border-primary bg-card text-foreground" : "border-border bg-primary text-primary-foreground"} ${open && c.face.length > 3 ? "text-base" : "text-4xl"}`}>
              {open ? c.face : "?"}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Letra inicial
export function KidInitial({ item, onDone }: { item: KidPicture; onDone: Answer }) {
  const right = initialLetter(item.word);
  const options = useGameMemo("KidsKit.KidInitial.options", () => {
    const others = shuffle([...new Set(KID_PICTURES.map((p) => initialLetter(p.word)))].filter((l) => l !== right)).slice(0, 2);
    return shuffle([right, ...others]);
  }, [right]);
  return (
    <div className="space-y-3 text-center">
      <div className="text-8xl" aria-hidden>{item.emoji}</div>
      <SpeakButton text={`${item.word}. Com que letra começa ${item.word}?`} />
      <div className="flex justify-center gap-3">
        {options.map((l) => <BigChoice key={l} label={`Letra ${l}`} onClick={() => onDone(l === right, `${item.word} começa com a letra ${right}.`)}>{l}</BigChoice>)}
      </div>
    </div>
  );
}

// Contagem de átomos
export function KidCount({ molecule, symbol, onDone }: { molecule: { name: string; atoms: Record<string, number> }; symbol: string; onDone: Answer }) {
  const atom = KID_ATOMS[symbol];
  const total = molecule.atoms[symbol];
  const balls = useGameMemo("KidsKit.KidCount.balls", () => shuffle(Object.entries(molecule.atoms).flatMap(([el, n]) => Array.from({ length: n }, () => el))), [molecule]);
  const choices = [total, total + 1, total > 1 ? total - 1 : total + 2].sort((a, b) => a - b);
  const question = `Quantas bolinhas de ${atom.name} tem a molécula de ${molecule.name}?`;
  return (
    <div className="space-y-3 text-center">
      <div className="flex flex-wrap justify-center gap-2 rounded-2xl border border-border bg-muted p-4">
        {balls.map((el, i) => (
          <span key={i} className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-foreground/30 text-sm font-bold"
            style={{ background: KID_ATOMS[el].color, color: el === "H" ? "#111827" : "#ffffff" }}>{el}</span>
        ))}
      </div>
      <p className="text-foreground">Conte as bolinhas <b>{atom.symbol}</b> ({atom.name})</p>
      <SpeakButton text={question} />
      <div className="flex justify-center gap-3">
        {choices.map((n) => <BigChoice key={n} label={`${n}`} onClick={() => onDone(n === total, `A molécula de ${molecule.name} tem ${total} ${atom.name}.`)}>{n}</BigChoice>)}
      </div>
    </div>
  );
}

// Leitura com imagens e voz
export function KidRead({ item, onDone }: { item: KidPicture; onDone: Answer }) {
  const options = useGameMemo("KidsKit.KidRead.options", () => shuffle([item, ...shuffle(KID_PICTURES.filter((p) => p.word !== item.word)).slice(0, 2)]), [item]);
  return (
    <div className="space-y-3 text-center">
      <p className="text-5xl font-black tracking-widest text-foreground">{item.word.toUpperCase()}</p>
      <SpeakButton text={`Onde está: ${item.word}?`} />
      <div className="flex justify-center gap-3">
        {options.map((p) => <BigChoice key={p.word} label={p.word} onClick={() => onDone(p.word === item.word, `${item.word} é ${item.emoji}.`)}>{p.emoji}</BigChoice>)}
      </div>
    </div>
  );
}
