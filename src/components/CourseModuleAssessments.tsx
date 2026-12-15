import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { CheckCircle2, ClipboardCheck, Loader2 } from "lucide-react";

type Question = { q: string; options: string[]; context?: string; explanation?: string; image_url?: string };
type ModuleAssessment = { id: string; module_order: number; module_title: string; title: string; passing_score: number; questions: Question[]; questions_per_attempt: number };

export default function CourseModuleAssessments({ courseId, userId, isAdmin }: { courseId: string; userId?: string; isAdmin: boolean }) {
  const [items, setItems] = useState<ModuleAssessment[]>([]);
  const [answers, setAnswers] = useState<Record<string, Record<number, number>>>({});
  const [attempts, setAttempts] = useState<Record<string, { score: number; passed: boolean; created_at: string }[]>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data, error } = await (supabase as any).from("course_module_assessments").select("id,module_order,module_title,title,passing_score,questions,questions_per_attempt").eq("course_id", courseId).order("module_order");
    if (error) { setItems([]); setLoading(false); return; }
    const rows = (data ?? []) as ModuleAssessment[];
    setItems(rows);
    if (userId && rows.length) {
      const { data: history } = await (supabase as any).from("course_module_assessment_attempts")
        .select("assessment_id,score,passed,created_at").eq("course_id", courseId).eq("user_id", userId).order("created_at", { ascending: false });
      const grouped: typeof attempts = {};
      (history ?? []).forEach((a: any) => { (grouped[a.assessment_id] ||= []).push(a); });
      setAttempts(grouped);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, [courseId, userId]);

  const submit = async (assessment: ModuleAssessment) => {
    if (!userId) { toast.error("Entre na sua conta para registrar a avaliação."); return; }
    const selected = answers[assessment.id] ?? {};
    if (Object.keys(selected).length !== assessment.questions.length) {
      toast.error("Responda a todas as questões antes de enviar."); return;
    }
    setBusy(assessment.id);
    const payload = assessment.questions.map((_, index) => ({ question_index: index, answer_index: selected[index] }));
    const { data, error } = await (supabase as any).rpc("submit_course_module_assessment", {
      _assessment_id: assessment.id, _answers: payload,
    });
    setBusy(null);
    if (error) { toast.error("Não foi possível registrar a avaliação: " + error.message); return; }
    const result = Array.isArray(data) ? data[0] : data;
    toast.success(`Avaliação registrada: ${Number(result?.score ?? 0).toFixed(1)}/10${result?.reward_granted ? " · +100 XP · +30 Átomos" : ""}`);
    await load();
  };

  if (loading) return <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="animate-spin" size={16}/>Carregando avaliações dos módulos…</div>;
  if (!items.length && !isAdmin) return null;

  return <section className="mt-8 space-y-4">
    <div className="flex items-center gap-2 text-white"><ClipboardCheck/><h2 className="text-xl font-black">Avaliações por módulo</h2></div>
    {items.map((a) => {
      const selected = answers[a.id] ?? {};
      const history = attempts[a.id] ?? [];
      const latest = history[0];
      return <Card key={a.id} className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><div className="text-xs font-bold uppercase tracking-wide text-violet-700">Módulo {String(a.module_order).padStart(2,"0")}</div>
          <h3 className="font-bold text-lg">{a.module_title}</h3><p className="text-sm text-slate-500">{a.title} · {a.questions.length} questões · aprovação: {a.passing_score}/10</p></div>
          {latest && <Badge variant={latest.passed ? "default" : "secondary"}>{latest.passed ? "Aprovado" : "Última tentativa"} · {Number(latest.score).toFixed(1)}/10</Badge>}
        </div>
        {a.questions.length === 0 ? <p className="text-sm text-amber-700">Avaliação ainda não cadastrada.</p> : <>
          {a.questions.map((q, index) => <div key={index} className="rounded-lg border p-3 space-y-2">
            <p className="font-semibold text-sm">{index + 1}. {q.q}</p>
            {q.context && <p className="text-sm text-slate-600">{q.context}</p>}
            <div className="grid gap-2">{q.options.map((option, oi) => <label key={oi} className={`flex items-start gap-2 rounded-md border p-2 text-sm cursor-pointer ${selected[index] === oi ? "border-violet-500 bg-violet-50" : "hover:bg-slate-50"}`}>
              <input type="radio" name={`${a.id}-${index}`} checked={selected[index] === oi} onChange={() => setAnswers(prev => ({ ...prev, [a.id]: { ...(prev[a.id] ?? {}), [index]: oi } }))}/>
              <span>{String.fromCharCode(65 + oi)}. {option}</span>
            </label>)}</div>
          </div>)}
          {userId && <Button onClick={() => submit(a)} disabled={busy === a.id || !userId}>{busy === a.id ? <Loader2 className="mr-2 animate-spin" size={16}/> : <CheckCircle2 className="mr-2" size={16}/>}Enviar avaliação</Button>}
        </>}
      </Card>;
    })}
  </section>;
}
