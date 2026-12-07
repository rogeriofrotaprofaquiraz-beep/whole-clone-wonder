import { useGameState, useGameFinish } from "@/components/game/GameCheckpoint";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { coinsFor } from "@/lib/miniGames";
import { selectGameQuestions, type StudentQuestion } from "@/lib/studentQuestions";
import { eliminateTwo, millionPrizes, millionPrizeLabel } from "@/lib/millionGame";
import { StudyFiltersPanel, useStudyFilters } from "@/components/game/StudyFiltersPanel";

export default function MillionShow({ onFinish }: { onFinish: (right: number, wrong: number) => void }) {
  const study = useStudyFilters();
  const [count, setCount] = useGameState("MillionShow.MillionShow.count", 15);
  const [questions, setQuestions] = useGameState<StudentQuestion[]>("MillionShow.MillionShow.questions", []);
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useGameState("MillionShow.MillionShow.started", false);
  const [round, setRound] = useGameState("MillionShow.MillionShow.round", 0);
  const [matchId, setMatchId] = useGameState("MillionShow.MillionShow.xpMatch", () => crypto.randomUUID());
  const finishGame = useGameFinish(onFinish, `${matchId}:${round}`);
  const [questionIndex, setQuestionIndex] = useGameState("MillionShow.MillionShow.questionIndex", 0);
  const [selected, setSelected] = useGameState<number | null>("MillionShow.MillionShow.selected", null);
  const [removed, setRemoved] = useGameState<Set<number>>("MillionShow.MillionShow.removed", new Set());
  const [skips, setSkips] = useGameState("MillionShow.MillionShow.skips", 1);
  const [eliminations, setEliminations] = useGameState("MillionShow.MillionShow.eliminations", 1);
  const [score, setScore] = useGameState("MillionShow.MillionShow.score", { right: 0, wrong: 0 });
  const [done, setDone] = useGameState("MillionShow.MillionShow.done", false);
  const prizes = millionPrizes(count);
  const question = questions[questionIndex];
  const options = question && Array.isArray(question.options) ? question.options.map(String) : [];

  async function start() {
    setLoading(true);
    try {
      const picked = await selectGameQuestions({ ...study.filters, count: count + 3, game: "Show do Milhão Escolar" });
      if (!picked.length) {
        toast.error("Não há perguntas novas para essa seleção. Tente outras disciplinas ou dificuldade.");
        return;
      }
      setQuestions(picked);
      setMatchId(crypto.randomUUID());
      setRound(0);
      setQuestionIndex(0);
      setSelected(null);
      setRemoved(new Set());
      setSkips(1);
      setEliminations(1);
      setScore({ right: 0, wrong: 0 });
      setDone(false);
      setStarted(true);
    } catch {
      toast.error("Não foi possível carregar as perguntas");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Responses are rewarded individually; pausing does not deliver another reward.
    // pagamento único ao abrir o resultado
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  function answer(index: number) {
    if (selected !== null || !question) return;
    setSelected(index);
    const ok = index === question.correct_index;
    setScore((current) => ({ right: current.right + (ok ? 1 : 0), wrong: current.wrong + (ok ? 0 : 1) }));
    finishGame(ok ? 1 : 0, ok ? 0 : 1);
  }

  async function next() {
    if (selected === null) return;
    if (questionIndex + 1 >= questions.length) {
      setLoading(true);
      try {
        const picked = await selectGameQuestions({ ...study.filters, count: 10, game: "Show do Milhão Escolar" });
        if (!picked.length) { toast.info("Não há perguntas inéditas nesta seleção. Escolha outras disciplinas para continuar."); setDone(true); return; }
        setQuestions(picked); setQuestionIndex(0);
      } catch { toast.error("Não foi possível carregar a próxima pergunta. Tente novamente."); return; }
      finally { setLoading(false); }
    } else {
      setQuestionIndex((value) => value + 1);
    }
    setRound((value) => value + 1);
    setSelected(null);
    setRemoved(new Set());
  }

  function skip() {
    if (!skips || questionIndex + 1 >= questions.length) return;
    setSkips(0);
    setQuestionIndex((value) => value + 1);
    setRemoved(new Set());
    setSelected(null);
  }

  if (!started) return (
    <div className="space-y-4">
      <StudyFiltersPanel value={study.filters} onChange={study.setFilters} disciplines={study.disciplines} suggestion={study.suggestion} />
      <Card className="space-y-4 p-6 text-center">
        <div className="text-5xl">💰</div>
        <h2 className="text-xl font-bold text-foreground">Show do Milhão Escolar</h2>
        <p className="text-muted-foreground">Suba a escada de prêmios com quatro alternativas. Você tem uma ajuda para pular e outra para eliminar duas.</p>
        <Button size="lg" disabled={loading || study.loading} onClick={start}>{loading ? "Preparando o programa…" : `Começar valendo ${millionPrizeLabel(prizes[0])}`}</Button>
      </Card>
    </div>
  );

  if (done) return (
    <Card className="space-y-4 p-6 text-center">
      <div className="text-6xl">🏆</div>
      <h2 className="text-2xl font-bold text-foreground">Fim do programa!</h2>
      <p className="text-foreground">Prêmio alcançado: <b>{millionPrizeLabel(prizes[Math.min(round, prizes.length - 1)])}</b></p>
      <p className="text-foreground">✅ {score.right} acertos · ❌ {score.wrong} erros · +{coinsFor(score.right, score.wrong)}⚛</p>
      <Button onClick={() => setStarted(false)}>Novo programa</Button>
    </Card>
  );

  if (!question) return <Card className="p-6 text-center">As perguntas acabaram. <Button className="ml-2" onClick={() => setDone(true)}>Ver resultado</Button></Card>;
  const correct = selected === question.correct_index;
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_220px]">
      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="outline">Pergunta {round + 1} · ∞</Badge>
          <Badge>Valendo {millionPrizeLabel(prizes[round % prizes.length])}</Badge>
        </div>
        <h2 className="text-xl font-bold text-foreground">{question.question}</h2>
        {question.image_url && <img src={question.image_url} alt="Imagem da pergunta" className="mx-auto max-h-52 rounded-lg" />}
        <div className="grid gap-2 sm:grid-cols-2">
          {options.map((option, index) => {
            const variant = selected === null ? "outline" : index === question.correct_index ? "default" : index === selected ? "destructive" : "outline";
            return (
              <Button key={`${index}-${option}`} variant={variant} disabled={selected !== null || removed.has(index)} onClick={() => answer(index)} className="h-auto justify-start whitespace-normal py-3 text-left">
                <b className="mr-2">{String.fromCharCode(65 + index)})</b>{option}
              </Button>
            );
          })}
        </div>
        {selected === null ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" disabled={!skips || questionIndex + 1 >= questions.length} onClick={skip}>Pular ({skips})</Button>
            <Button variant="secondary" disabled={!eliminations} onClick={() => { setRemoved(eliminateTwo(options, question.correct_index)); setEliminations(0); }}>Eliminar duas ({eliminations})</Button>
          </div>
        ) : (
          <div className="space-y-3" role="status">
            <p className={correct ? "font-semibold text-primary" : "font-semibold text-destructive"}>{correct ? "✅ Resposta certa! +4⚛" : `❌ Resposta errada. A correta era ${options[question.correct_index]}. +1⚛`}</p>
            {question.explanation && <p className="text-sm text-muted-foreground">{question.explanation}</p>}
            <Button disabled={loading} onClick={() => void next()}>{loading ? "Carregando…" : "Próxima pergunta →"}</Button>
          </div>
        )}
      </Card>
      <Card className="max-h-[560px] overflow-auto p-3">
        <h3 className="mb-2 text-center text-sm font-bold text-foreground">Escada de prêmios</h3>
        <ol className="space-y-1">
          {prizes.map((prize, index) => (
            <li key={prize} className={`rounded-md px-3 py-2 text-sm ${index === round ? "bg-primary font-bold text-primary-foreground" : index < round ? "bg-muted text-muted-foreground" : "text-foreground"}`}>
              {index + 1}. {millionPrizeLabel(prize)}
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
