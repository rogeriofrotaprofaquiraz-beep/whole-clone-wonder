import { useGameState } from "@/components/game/GameCheckpoint";
import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { balancedGroups, drawStudent, parseStudentNames } from "@/lib/classroomGames";
import { playGameTone } from "@/lib/gameSound";

const SAMPLE = `Ana Clara
Bruno Henrique
Carla Vitória
Davi Lucas
Eduarda
Felipe Gabriel
Giovana
Guilherme
Isabela
João Pedro
Laura
Miguel
Rafaela
Thiago
Valentina`;

export default function StudentGroups() {
  const [text, setText] = useGameState("StudentGroups.StudentGroups.text", SAMPLE);
  const [absent, setAbsent] = useGameState<Set<string>>("StudentGroups.StudentGroups.absent", new Set());
  const [drawn, setDrawn] = useGameState<Set<string>>("StudentGroups.StudentGroups.drawn", new Set());
  const [selected, setSelected] = useGameState<string | null>("StudentGroups.StudentGroups.selected", null);
  const [groupCount, setGroupCount] = useGameState("StudentGroups.StudentGroups.groupCount", 4);
  const [groups, setGroups] = useGameState<string[][]>("StudentGroups.StudentGroups.groups", []);
  const [message, setMessage] = useGameState("StudentGroups.StudentGroups.message", "");
  const names = useMemo(() => parseStudentNames(text), [text]);
  const present = names.filter((name) => !absent.has(name));
  const remaining = present.filter((name) => !drawn.has(name));

  const updateText = (value: string) => {
    setText(value);
    setAbsent(new Set());
    setDrawn(new Set());
    setSelected(null);
    setGroups([]);
    setMessage("");
  };
  const toggleAbsent = (name: string) => {
    setAbsent((all) => {
      const next = new Set(all);
      if (next.has(name)) next.delete(name); else next.add(name);
      return next;
    });
    setGroups([]);
  };
  const draw = () => {
    const name = drawStudent(names, absent, drawn);
    if (!name) {
      setSelected(null);
      setMessage(present.length ? "Todos os presentes já foram sorteados. Zere o sorteio para começar um novo ciclo." : "Marque pelo menos um aluno como presente.");
      return;
    }
    setSelected(name);
    setDrawn((all) => new Set(all).add(name));
    setMessage(`${remaining.length - 1} presentes ainda não sorteados neste ciclo.`);
    playGameTone("draw");
  };
  const formGroups = () => {
    if (!present.length) {
      setMessage("Marque pelo menos um aluno como presente para formar grupos.");
      return;
    }
    setGroups(balancedGroups(names, absent, groupCount));
    setMessage("Grupos formados aleatoriamente entre os presentes.");
  };

  return (
    <div className="space-y-4">
      <Card className="space-y-3 p-5">
        <h2 className="text-xl font-bold text-foreground">🎲 Sorteador de Alunos e Grupos</h2>
        <p className="text-sm text-muted-foreground">Um nome por linha. Marque quem faltou, sorteie sem repetir no ciclo ou monte grupos equilibrados.</p>
        <label className="block space-y-1 text-sm font-semibold text-foreground">
          <span>Alunos da turma</span>
          <Textarea rows={8} value={text} onChange={(event) => updateText(event.target.value)} />
        </label>
        <p className="text-xs text-muted-foreground">{names.length} alunos · {present.length} presentes · {absent.size} ausentes</p>
      </Card>

      {names.length > 0 && (
        <Card className="p-4">
          <h3 className="mb-3 font-bold text-foreground">Chamada</h3>
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
            {names.map((name) => (
              <label key={name} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-card p-2 text-sm text-card-foreground">
                <input type="checkbox" className="h-4 w-4" checked={!absent.has(name)} onChange={() => toggleAbsent(name)} aria-label={`${name} está presente`} />
                <span className={absent.has(name) ? "line-through opacity-60" : ""}>{name}</span>
                <span className="ml-auto text-xs text-muted-foreground">{absent.has(name) ? "faltou" : "presente"}</span>
              </label>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-4 p-5 text-center">
          <h3 className="font-bold text-foreground">Sortear aluno</h3>
          <div className="flex min-h-28 items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted p-4" aria-live="polite">
            <p className="break-words text-3xl font-black text-foreground">{selected ?? "Quem será o próximo?"}</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button size="lg" onClick={draw} disabled={!remaining.length}>🔀 Sortear aluno</Button>
            <Button variant="outline" onClick={() => { setDrawn(new Set()); setSelected(null); setMessage("Novo ciclo: todos os presentes podem ser sorteados novamente."); }}>Zerar sorteio</Button>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <h3 className="text-center font-bold text-foreground">Formar grupos</h3>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-sm font-semibold text-foreground">Quantidade:</span>
            {[2, 3, 4, 5, 6].map((count) => <Button key={count} size="sm" variant={groupCount === count ? "default" : "outline"} onClick={() => setGroupCount(count)}>{count}</Button>)}
          </div>
          <Button className="w-full" onClick={formGroups}>👥 Montar grupos equilibrados</Button>
          {groups.length > 0 && (
            <div className="grid gap-2 sm:grid-cols-2">
              {groups.map((group, index) => (
                <section key={index} className="rounded-lg border border-border bg-card p-3" aria-label={`Grupo ${index + 1}`}>
                  <h4 className="font-bold text-card-foreground">Grupo {index + 1} <span className="text-xs font-normal text-muted-foreground">({group.length})</span></h4>
                  {group.length ? <ul className="mt-1 space-y-1 text-sm text-card-foreground">{group.map((name) => <li key={name}>• {name}</li>)}</ul> : <p className="text-sm text-muted-foreground">Sem alunos</p>}
                </section>
              ))}
            </div>
          )}
        </Card>
      </div>
      {message && <p className="text-center text-sm font-semibold text-muted-foreground" role="status">{message}</p>}
    </div>
  );
}
