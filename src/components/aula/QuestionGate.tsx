import { useGameLoad } from "@/components/game/GameCheckpoint";
import { useGameState } from "@/components/game/GameCheckpoint";
import { loadAnsweredQuestions, unansweredFirst, logGameQuestion } from "@/components/game/QuestionLog";
import { gameOrFilter } from "@/lib/linkedBank";
import { topicOrFilter } from "@/lib/questionTopics";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { selectGameQuestions } from "@/lib/studentQuestions";
import { earnExperience } from "@/lib/gameExperience";

type Q = { id: string; question: string; options: string[]; correct_index: number; difficulty: number; explanation: string | null };

/** Uma pergunta de nível (dificuldade) aleatório que libera a fase do jogo. Errou = não passa. */
export function QuestionGate({ area, level, phase, onPass, topic }: { area: string; level?: string; topic?: string; phase: number; onPass: () => void }) {
  const [q, setQ] = useGameState<Q | null>("QuestionGate.QuestionGate.q", null);
  const [loading, setLoading] = useState(true);
  const [picked, setPicked] = useGameState<number | null>("QuestionGate.QuestionGate.picked", null);
  const [nonce, setNonce] = useGameState("QuestionGate.QuestionGate.nonce", 0);

  useGameLoad("gate.question", [area, level, topic, phase, nonce], !!q, () => {
    let alive = true;
    (async () => {
      setLoading(true); setPicked(null); setQ(null);
      const data = await selectGameQuestions({ area, topic, level, game: "Campeonato", count: 1 }).catch(() => []);
      if (!alive) return;
      const list = data as unknown as Q[];
      const top = list[0];
      if (top) {
        const opts = top.options.map((o, i) => ({ o, ok: i === top.correct_index })).sort(() => Math.random() - 0.5);
        setQ({ ...top, options: opts.map((x) => x.o), correct_index: opts.findIndex((x) => x.ok) });
      } else setQ(null);
      setLoading(false);
    })();
    return () => { alive = false; };
  }, () => setLoading(false));

  if (loading) return <Card className="p-6 text-sm text-muted-foreground">Sorteando pergunta…</Card>;
  if (!q) return (
    <Card className="p-6 space-y-3">
      <div className="text-sm">Não há perguntas novas nos cursos atribuídos para esta seleção. Peça ao professor para conferir seus cursos e disciplinas.</div>
    </Card>
  );

  const answered = picked !== null;
  const right = picked === q.correct_index;
  const answer = (index: number, option: string) => {
    if (picked !== null) return;
    setPicked(index);
    logGameQuestion("Campeonato", q.question, option, String(q.options[q.correct_index]), index === q.correct_index).catch(() => {});
    supabase.auth.getSession().then(({ data }) => earnExperience(data.session?.user.id ?? "guest", index === q.correct_index ? 4 : 1, `gate:${q.id}`));
  };
  return (
    <Card className="p-6 space-y-4">
      <div className="flex justify-between text-xs font-bold text-muted-foreground">
        <span>🔐 Fase {phase} · responda para liberar o jogo</span>
        <span>{"★".repeat(q.difficulty)} nível {q.difficulty}</span>
      </div>
      <div className="text-lg font-bold">{q.question}</div>
      <div className="grid gap-2">
        {q.options.map((o, i) => {
          const cls = !answered ? "bg-card hover:bg-muted" : i === q.correct_index ? "bg-primary text-primary-foreground" : i === picked ? "bg-destructive text-destructive-foreground" : "bg-card opacity-60";
          return (
            <Button variant="outline" key={i} disabled={answered} onClick={() => answer(i, String(o))} className={`h-auto justify-start whitespace-normal text-left px-4 py-3 rounded-lg border-2 font-medium transition ${cls}`}>
              {String.fromCharCode(65 + i)}) {o}
            </Button>
          );
        })}
      </div>
      {answered && (
        <div className="space-y-3">
          <div className="font-bold">{right ? "✅ Acertou! O jogo está liberado." : "❌ Errou. Você não passa para a próxima fase."}</div>
          {q.explanation && <div className="text-sm text-muted-foreground">{q.explanation}</div>}
          {right ? <Button onClick={onPass}>🎮 Jogar fase {phase}</Button> : <Button variant="outline" onClick={() => setNonce((n) => n + 1)}>🔁 Tentar outra pergunta</Button>}
        </div>
      )}
    </Card>
  );
}
