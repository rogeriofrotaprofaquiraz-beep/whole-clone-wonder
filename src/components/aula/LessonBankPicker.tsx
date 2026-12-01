import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Search, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { QuestionEditorDialog } from "./QuestionEditorDialog";
import { BANK_FIELDS, type BankQuestion } from "@/lib/lessonQuestionBank";
import { topicOrFilter } from "@/lib/questionTopics";
import type { Discipline } from "@/lib/questionImport";

export default function LessonBankPicker({ open, onOpenChange, topic, courseId, onPick }: {
  open: boolean; onOpenChange: (open: boolean) => void; topic: string; courseId?: string; onPick: (rows: BankQuestion[]) => void;
}) {
  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const [keys, setKeys] = useState<string[]>([]);
  const [discipline, setDiscipline] = useState("");
  const [subject, setSubject] = useState(topic);
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<BankQuestion[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [editor, setEditor] = useState(false);
  const [userId, setUserId] = useState("");
  useEffect(() => {
    if (!open) return;
    let active = true;
    setReady(false); setSelected([]); setSubject(topic); setSearch("");
    (async () => {
      const [ds, links, auth] = await Promise.all([
        supabase.from("question_disciplines").select("*").order("sort"),
        courseId ? supabase.from("course_question_disciplines").select("discipline_key").eq("course_id", courseId) : Promise.resolve({ data: [], error: null }),
        supabase.auth.getUser(),
      ]);
      if (!active) return;
      if (ds.error || links.error) { toast.error("Não foi possível carregar as disciplinas"); setLoading(false); return; }
      const k = (links.data || []).map(r => r.discipline_key);
      setDisciplines((ds.data || []) as Discipline[]); setKeys(k); setDiscipline(k.length === 1 ? k[0] : "");
      setUserId(auth.data.user?.id || ""); setReady(true);
    })();
    return () => { active = false; };
  }, [open, topic, courseId]);
  useEffect(() => {
    if (!open || !ready) return;
    let active = true;
    setLoading(true); setSelected([]);
    (async () => {
      const all: BankQuestion[] = [];
      for (let from = 0; ; from += 500) {
        let query = supabase.from("chem_questions").select(BANK_FIELDS).order("created_at", { ascending: false }).range(from, from + 499);
        if (discipline) query = query.eq("discipline", discipline);
        else if (keys.length) query = query.in("discipline", keys);
        if (subject.trim()) query = query.or(topicOrFilter(subject));
        const { data, error } = await query;
        if (!active) return;
        if (error) { toast.error("Não foi possível carregar as questões"); setRows([]); setLoading(false); return; }
        all.push(...(data || []) as unknown as BankQuestion[]);
        if (!data || data.length < 500) break;
      }
      setRows(all); setLoading(false);
    })();
    return () => { active = false; };
  }, [open, ready, discipline, subject, keys]);
  const available = useMemo(() => disciplines.filter(d => !keys.length || keys.includes(d.key)), [disciplines, keys]);
  const defaults = useMemo<BankQuestion>(() => ({ area: available.find(d => d.key === discipline)?.area || available[0]?.area || "geral", discipline: discipline || available[0]?.key || null,
    topic: subject.trim() || topic, subcategory: null, difficulty: 2, question: "", options: ["", "", "", ""], correct_index: 0,
    answer_text: "", school_level: "medio", games: [], hint: "", explanation: "", time_limit: 30 }), [available, discipline, subject, topic]);
  const filtered = rows.filter(r => r.question.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR")));
  return <>
    <Dialog open={open && !editor} onOpenChange={onOpenChange}><DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
      <DialogHeader><DialogTitle>Questões · {topic}</DialogTitle></DialogHeader>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm space-y-1">Disciplina<select aria-label="Disciplina do banco" className="w-full h-10 border border-input bg-background rounded-md px-2" value={discipline} onChange={e => setDiscipline(e.target.value)}><option value="">{keys.length ? "Disciplinas deste curso" : "Todas as disciplinas"}</option>{available.map(d => <option key={d.key} value={d.key}>{d.label}</option>)}</select></label>
        <label className="text-sm space-y-1">Assunto<Input aria-label="Assunto do banco" value={subject} onChange={e => setSubject(e.target.value)} /></label>
      </div>
      <div className="flex flex-wrap gap-2"><div className="flex items-center gap-2 flex-1"><Search className="h-4 w-4 shrink-0 text-muted-foreground"/><Input aria-label="Buscar questão" placeholder="Buscar questão" value={search} onChange={e => setSearch(e.target.value)} /></div><Button variant="outline" disabled={!ready || !userId} onClick={() => setEditor(true)}><Plus className="h-4 w-4 mr-1"/>Criar questão</Button></div>
      <div className="max-h-[45vh] overflow-y-auto space-y-2">
        {loading ? <Loader2 className="animate-spin mx-auto my-8"/> : !filtered.length ? <p className="text-muted-foreground py-8 text-center">Nenhuma questão encontrada para este assunto.</p> : filtered.map(r => <label key={r.id} className="flex items-start gap-3 border border-border rounded-md p-3 cursor-pointer hover:bg-accent"><input type="checkbox" className="mt-1" checked={selected.includes(r.id || "")} onChange={e => setSelected(s => e.target.checked ? [...s, r.id || ""] : s.filter(id => id !== r.id))}/><span className="min-w-0"><span className="block text-xs text-muted-foreground">{disciplines.find(d => d.key === r.discipline)?.label} · {r.topic || r.lesson} · {r.qtype || "multipla"}</span><span className="block font-medium break-words">{r.question}</span></span></label>)}
      </div>
      <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button><Button disabled={!selected.length || loading} onClick={() => { onPick(selected.flatMap(id => rows.filter(r => r.id === id))); onOpenChange(false); }}>Inserir {selected.length || ""} {selected.length === 1 ? "questão" : "questões"}</Button></div>
    </DialogContent></Dialog>
    <QuestionEditorDialog open={editor} onOpenChange={setEditor} value={defaults} disciplines={available} userId={userId} onSaved={q => { onPick([q]); onOpenChange(false); }} />
  </>;
}
