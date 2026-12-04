import { useGameState } from "@/components/game/GameCheckpoint";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { remainingSuspects, type DetectiveCase } from "@/lib/classroomGames";

type Status = "locked" | "won" | "lost";

export default function Detective({ data, onDone }: { data: DetectiveCase; onDone: (ok: boolean, why?: string) => void }) {
  const [status, setStatus] = useGameState<Status[]>("Detective.Detective.status", data.clues.map(() => "locked"));
  const [open, setOpen] = useGameState<number | null>("Detective.Detective.open", 0);
  const [crossed, setCrossed] = useGameState<Set<string>>("Detective.Detective.crossed", new Set());
  const [accused, setAccused] = useGameState<string | null>("Detective.Detective.accused", null);
  const [over, setOver] = useGameState("Detective.Detective.over", false);
  const revealed = status.flatMap((s, i) => (s === "won" ? [i] : []));
  const challengesDone = status.every((s) => s !== "locked");

  const solve = (i: number, choice: number) => {
    const next = [...status];
    next[i] = choice === data.clues[i].challenge.answer ? "won" : "lost";
    setStatus(next);
    const nextOpen = next.findIndex((s) => s === "locked");
    setOpen(nextOpen >= 0 ? nextOpen : null);
  };
  const toggle = (id: string) => setCrossed((c) => { const n = new Set(c); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const accuse = () => {
    if (!accused || over) return;
    setOver(true);
    const culprit = data.suspects.find((s) => s.id === data.culprit)!;
    const reasons = data.clues.map((c) => `${c.text} (elimina ${c.eliminates.map((id) => data.suspects.find((s) => s.id === id)?.name).join(", ")})`).join(" ");
    onDone(accused === data.culprit, `Solução: ${culprit.name}. ${reasons}`);
  };

  return (
    <div className="space-y-4">
      <p className="rounded-lg border border-border bg-muted p-3 text-sm text-foreground">🕵️ {data.story}</p>

      <section className="space-y-2">
        <h3 className="font-semibold text-foreground">🔎 Pistas — vença o desafio para revelar</h3>
        {data.clues.map((c, i) => (
          <div key={i} className="rounded-lg border border-border bg-card p-3">
            {status[i] === "won" && <p className="text-sm text-foreground">📌 <b>Pista {i + 1}:</b> {c.text}</p>}
            {status[i] === "lost" && <p className="text-sm text-muted-foreground">🔒 Pista {i + 1} perdida: o desafio não foi vencido.</p>}
            {status[i] === "locked" && (open === i ? (
              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">Desafio {i + 1}: {c.challenge.question}</p>
                <div className="flex flex-wrap gap-2">
                  {c.challenge.options.map((o, k) => <Button key={o} size="sm" variant="outline" onClick={() => solve(i, k)}>{o}</Button>)}
                </div>
              </div>
            ) : <p className="text-sm text-muted-foreground">🔒 Pista {i + 1} bloqueada</p>)}
          </div>
        ))}
      </section>

      <section className="space-y-2">
        <h3 className="font-semibold text-foreground">🧑‍🤝‍🧑 Suspeitos — toque em ✖ para eliminar e escolha o culpado</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {data.suspects.map((s) => {
            const out = crossed.has(s.id);
            return (
              <div key={s.id} className={`flex items-center gap-2 rounded-lg border p-2 ${accused === s.id ? "border-primary bg-muted" : "border-border bg-card"} ${out ? "opacity-40" : ""}`}>
                <span className="text-3xl" aria-hidden>{s.emoji}</span>
                <button type="button" className="flex-1 text-left" disabled={out || !challengesDone} onClick={() => setAccused(s.id)}>
                  <span className={`block font-semibold text-foreground ${out ? "line-through" : ""}`}>{s.name}</span>
                  <span className="block text-xs text-muted-foreground">{s.profile}</span>
                </button>
                <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={out ? `Trazer ${s.name} de volta` : `Eliminar ${s.name}`} onClick={() => { toggle(s.id); if (accused === s.id) setAccused(null); }}>{out ? "↺" : "✖"}</Button>
              </div>
            );
          })}
        </div>
        {challengesDone
          ? <p className="text-xs text-muted-foreground">Restam pelas pistas: {remainingSuspects(data, revealed).length} suspeito(s). Escolha um e acuse.</p>
          : <p className="text-xs text-muted-foreground">Termine os desafios para poder acusar.</p>}
      </section>

      <Button className="w-full" disabled={!accused || over || !challengesDone} onClick={accuse}>
        ⚖️ Acusar {accused ? data.suspects.find((s) => s.id === accused)?.name : ""}
      </Button>
    </div>
  );
}
