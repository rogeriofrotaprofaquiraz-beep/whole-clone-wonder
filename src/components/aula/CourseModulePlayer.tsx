import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { moduleAverage, type CourseModule } from "@/lib/courseModules";
import { deckRevision } from "@/lib/lessonQuestionBank";
import { isAfterReset, saveDeckScore } from "@/lib/deckScore";
import { Button } from "@/components/ui/button";
import { ActivityPlayer } from "./ActivityBuilder";
import TopicSlideDeck from "./TopicSlideDeck";

export default function CourseModulePlayer({ slug, modules, resetAt, reviewMode = false, preview = false, onFinish }: {
  slug: string; modules: CourseModule[]; resetAt?: string | null; reviewMode?: boolean; preview?: boolean; onFinish: () => void;
}) {
  const client = useQueryClient();
  const [selected, setSelected] = useState<string | null>(null);
  const [quiz, setQuiz] = useState(false);
  const [previewGrades, setPreviewGrades] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState<number | null>(null);
  const [finishError, setFinishError] = useState(false);
  const [restored, setRestored] = useState<unknown>(null);
  const revisions = Object.fromEntries(modules.map(module => [module.id, deckRevision(module.questions)]));
  const revision = deckRevision(modules.map(module => ({ id: module.id, revision: revisions[module.id] })));
  const queryKey = ["course-module-grades", slug, revision, resetAt];
  const results = useQuery({ queryKey, queryFn: async () => {
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!auth.user) throw new Error("Entre na sua conta para salvar as notas.");
    const { data, error } = await supabase.from("activity_logs").select("action,metadata,created_at").eq("user_id", auth.user.id).in("action", ["course_module_score", "course_module_attempt"]).eq("page", slug).order("created_at");
    if (error) throw error;
    const grades: Record<string, number> = {};
    const answers: Record<string, string> = {};
    for (const row of data ?? []) {
      const metadata = row.metadata as { moduleId?: string; pct?: number; revision?: string; answers?: string };
      if (metadata.moduleId && metadata.revision === revisions[metadata.moduleId] && isAfterReset(row.created_at, resetAt)) { if (row.action === "course_module_score" && Number.isFinite(metadata.pct)) grades[metadata.moduleId] = metadata.pct!; if (metadata.answers) answers[metadata.moduleId] = metadata.answers; }
    }
    return { userId: auth.user.id, grades, answers };
  }, enabled: !preview });
  const grades = preview ? previewGrades : results.data?.grades ?? {};
  const current = modules.find(module => module.id === selected) ?? modules.find(module => grades[module.id] === undefined) ?? modules[0];
  const average = moduleAverage(modules, grades);
  const save = useMutation({ mutationFn: async (pct: number) => {
    if (!results.data) throw new Error("Entre na sua conta para salvar a nota.");
    const answers = localStorage.getItem(`${slug}:module:${current.id}:${results.data.userId}:${resetAt ?? "original"}:${revisions[current.id]}:quiz`) ?? "{}";
    const { error } = await supabase.from("activity_logs").insert({ user_id: results.data.userId, action: "course_module_score", page: slug, metadata: { moduleId: current.id, moduleTitle: current.title, pct, revision: revisions[current.id], answers } });
    if (error) throw error;
    return pct;
  }, onSuccess: pct => {
    const answers = localStorage.getItem(`${slug}:module:${current.id}:${results.data!.userId}:${resetAt ?? "original"}:${revisions[current.id]}:quiz`) ?? "{}";
    client.setQueryData(queryKey, { ...results.data, grades: { ...grades, [current.id]: pct }, answers: { ...results.data?.answers, [current.id]: answers } });
    setSelected(current.id);
    setSubmitted(null);
  } });
  const progress = useMutation({ mutationFn: async (answers: string) => {
    if (!results.data) throw new Error("Entre na sua conta para salvar respostas.");
    const { error } = await supabase.from("activity_logs").insert({ user_id: results.data.userId, action: "course_module_attempt", page: slug, metadata: { moduleId: current.id, revision: revisions[current.id], answers } });
    if (error) throw error;
  } });
  useEffect(() => {
    if (!results.data) return;
    for (const [moduleId, answers] of Object.entries(results.data.answers ?? {})) {
      localStorage.setItem(`${slug}:module:${moduleId}:${results.data.userId}:${resetAt ?? "original"}:${revisions[moduleId]}:quiz`, answers);
    }
    setRestored(results.data);
  }, [results.data, slug, resetAt, revision]);
  if (!preview && (results.isPending || (!results.isError && restored !== results.data))) return <p className="rounded-lg bg-background p-4">Carregando notas dos módulos…</p>;
  if (results.isError) return <div className="rounded-lg bg-background p-4"><p>Não foi possível carregar suas notas.</p><Button onClick={() => results.refetch()}>Tentar novamente</Button></div>;
  const completed = grades[current.id] !== undefined;
  const scope = `${slug}:module:${current.id}:${preview ? "preview" : results.data?.userId}:${resetAt ?? "original"}:${revisions[current.id]}`;
  const finish = async () => {
    if (!preview && !reviewMode && average !== null) {
      const { error } = await supabase.from("activity_logs").insert({ user_id: results.data!.userId, action: "deck_score", page: slug, metadata: { slug, pct: average } });
      if (error) { setFinishError(true); return; }
      saveDeckScore(slug, average);
    }
    onFinish();
  };
  return <section className="space-y-4">
    <div className="rounded-xl bg-background text-foreground border border-border p-4 space-y-3">
      <h2 className="text-xl font-bold">Módulos e notas</h2>
      <p className="text-sm text-muted-foreground">Cada módulo termina com um questionário. A média final usa os pesos definidos pelo professor: soma das notas multiplicadas pelos pesos ÷ soma dos pesos.</p>
      <p className="text-sm text-muted-foreground">{modules.map(module => `${module.title}: peso ${module.weight ?? 1}`).join(" · ")}</p>
      <div className="flex flex-wrap gap-2">{modules.map((module, index) => <Button key={module.id} variant={module.id === current.id ? "default" : "outline"} disabled={!preview && !reviewMode && modules.slice(0, index).some(item => grades[item.id] === undefined)} onClick={() => { setSelected(module.id); setQuiz(false); setSubmitted(null); save.reset(); }}>{module.title} · {grades[module.id] === undefined ? "Pendente" : `${(grades[module.id] / 10).toFixed(2)} / 10`}</Button>)}</div>
      <p className="font-semibold">Média final: {average === null ? "aguardando todos os questionários" : `${(average / 10).toFixed(2)} / 10`}</p>
      {(average !== null || reviewMode) && <Button onClick={finish}>{reviewMode ? "Fechar revisão" : "Concluir aula"}</Button>}
      {finishError && <p role="alert">Não foi possível salvar a média final. Tente concluir novamente.</p>}
    </div>
    <div className="rounded-xl bg-background text-foreground p-4 space-y-3">
      <h2 className="text-xl font-bold">{current.title}</h2>
      {completed && !reviewMode ? <><p>Questionário encerrado · Nota: {(grades[current.id] / 10).toFixed(2)} / 10</p><Button variant="outline" onClick={() => setQuiz(value => !value)}>Revisar questionário</Button>{quiz && <ActivityPlayer key={scope} activity={{ questions: current.questions }} progressKey={`${scope}:quiz`} reviewMode onDone={() => {}} />}</> : !quiz && current.content.length ? <TopicSlideDeck key={scope} slug={scope} slides={current.content} contentOnly reviewMode={reviewMode} onFinish={() => setQuiz(true)} /> : <>
        <h3 className="font-semibold">Questionário de encerramento · {current.questions.length} questões</h3>
        {!current.questions.length ? <p>O professor ainda precisa publicar as questões deste módulo.</p> : <ActivityPlayer key={scope} activity={{ questions: current.questions }} progressKey={`${scope}:quiz`} reviewMode={reviewMode} onProgress={answers => { if (!preview && !reviewMode) progress.mutate(JSON.stringify(answers)); }} onDone={(_, pct) => { if (pct === undefined) return; if (preview) { setSelected(current.id); setPreviewGrades(previous => ({ ...previous, [current.id]: pct })); } else { setSubmitted(pct); save.mutate(pct); } }} />}
        {progress.isError && <p role="alert">Não foi possível sincronizar a última resposta. Ela permanece neste aparelho; ao concluir, tentaremos salvá-la com a nota.</p>}
        {save.isPending && <p role="status">Salvando nota…</p>}
        {save.isError && <div role="alert"><p>Não foi possível salvar a nota. Sua resposta foi mantida nesta tela.</p><Button onClick={() => submitted !== null && save.mutate(submitted)}>Salvar nota novamente</Button></div>}
      </>}
    </div>
  </section>;
}