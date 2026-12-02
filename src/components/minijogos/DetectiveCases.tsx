import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Save } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DETECTIVE_CASES, type DetectiveCase } from "@/lib/classroomGames";
import { detectiveCaseSchema, readDetectiveCase, newDetectiveCase, newClue } from "@/lib/detectiveCases";
import type { Json } from "@/integrations/supabase/types";

type Saved = { id: string; created_by: string; data: DetectiveCase };
export default function DetectiveCases({ onChange }: { onChange: (cases: DetectiveCase[]) => void }) {
 const [saved, setSaved] = useState<Saved[]>([]);
 const [uid, setUid] = useState("");
 const [staff, setStaff] = useState(false);
 const [admin, setAdmin] = useState(false);
 const [loading, setLoading] = useState(true);
 const [error, setError] = useState(false);
 const [selected, setSelected] = useState("all");
 const [draft, setDraft] = useState<DetectiveCase | null>(null);
 const [editId, setEditId] = useState<string | null>(null);
 const [busy, setBusy] = useState(false);
 async function load() {
  setLoading(true); setError(false);
  const { data, error: err } = await supabase.from("detective_cases").select("id, created_by, content").order("created_at");
  if (err) { setError(true); setLoading(false); return; }
  setSaved((data ?? []).flatMap(row => { const c = readDetectiveCase(row.content); return c ? [{ id: row.id, created_by: row.created_by, data: c }] : []; }));
  setLoading(false);
 }
 useEffect(() => {
  void load();
  void supabase.auth.getUser().then(async ({ data }) => {
   if (!data.user) return;
   setUid(data.user.id);
   const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
   setStaff((roles ?? []).some(r => ["admin", "teacher", "coordinator", "director", "moderator"].includes(r.role)));
   setAdmin((roles ?? []).some(r => r.role === "admin"));
  });
 }, []);
 const entries = [...DETECTIVE_CASES.map((data, i) => ({ id: `builtin-${i}`, data })), ...saved];
 useEffect(() => {
  const all = [...DETECTIVE_CASES.map((data, i) => ({ id: `builtin-${i}`, data })), ...saved];
  onChange((selected === "all" ? all : all.filter(c => c.id === selected)).map(c => c.data));
 }, [saved, selected, onChange]);
 function start(c?: Saved) { setEditId(c?.id ?? null); setDraft(c ? structuredClone(c.data) : newDetectiveCase()); }
 async function save() {
  if (!draft || !uid) return;
  const result = detectiveCaseSchema.safeParse(draft);
  if (!result.success) { toast.error(result.error.issues[0]?.message); return; }
  setBusy(true);
  const content = result.data as unknown as Json;
  const { error: err } = editId
   ? await supabase.from("detective_cases").update({ content }).eq("id", editId)
   : await supabase.from("detective_cases").insert({ content, created_by: uid });
  setBusy(false);
  if (err) { toast.error("Não foi possível salvar o caso. Confira os campos e sua permissão."); return; }
  setDraft(null); await load(); toast.success("Caso salvo para os alunos.");
 }
 async function remove(c: Saved) {
  if (!window.confirm(`Excluir o caso “${c.data.title}”?`)) return;
  setBusy(true);
  const { error: err } = await supabase.from("detective_cases").delete().eq("id", c.id);
  setBusy(false);
  if (err) { toast.error("Não foi possível excluir o caso."); return; }
  if (selected === c.id) setSelected("all");
  await load(); toast.success("Caso excluído.");
 }
 const field = "w-full rounded-md border border-input bg-background p-2 text-foreground";
 return <section className="space-y-3">
  <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-semibold">Casos do Detetive</h2>{staff && <Button onClick={() => start()}><Plus className="mr-2 h-4 w-4"/>Criar caso</Button>}</div>
  {loading ? <p role="status">Carregando casos…</p> : error ? <div role="alert">Não foi possível carregar os casos. <Button variant="outline" onClick={load}>Tentar novamente</Button></div> : <>
   <label className="block space-y-1"><span className="text-sm">Caso para jogar</span><select aria-label="Caso para jogar" className={field} value={selected} onChange={e => setSelected(e.target.value)}><option value="all">Todos os casos ({entries.length})</option>{entries.map(c => <option key={c.id} value={c.id}>{c.data.title}</option>)}</select></label>
   {staff && saved.filter(c => admin || c.created_by === uid).map(c => <div key={c.id} className="flex items-center gap-2 border-b border-border py-2"><span className="min-w-0 flex-1 break-words">{c.data.title}</span><Button variant="ghost" size="icon" aria-label={`Editar ${c.data.title}`} onClick={() => start(c)}><Pencil className="h-4 w-4"/></Button><Button variant="ghost" size="icon" disabled={busy} aria-label={`Excluir ${c.data.title}`} onClick={() => remove(c)}><Trash2 className="h-4 w-4"/></Button></div>)}
  </>}
  <Dialog open={draft !== null} onOpenChange={open => { if (!open && !busy) setDraft(null); }}><DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>{editId ? "Editar caso" : "Criar caso do Detetive"}</DialogTitle></DialogHeader>{draft && <form className="space-y-5" onSubmit={e => { e.preventDefault(); void save(); }}>
   <label className="block space-y-1">Título<Input aria-label="Título do caso" value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })}/></label>
   <label className="block space-y-1">História<Textarea aria-label="História do caso" value={draft.story} onChange={e => setDraft({ ...draft, story: e.target.value })}/></label>
   <section className="space-y-3"><h3 className="font-semibold">Suspeitos</h3>{draft.suspects.map((s, i) => <fieldset key={s.id} className="space-y-2 border-b border-border pb-3"><legend className="text-sm">Suspeito {i + 1}</legend><div className="flex gap-2"><Input aria-label={`Nome do suspeito ${i+1}`} placeholder="Nome" value={s.name} onChange={e => setDraft({ ...draft, suspects: draft.suspects.map(x => x.id === s.id ? { ...x, name: e.target.value } : x) })}/><Input className="w-20" aria-label={`Emoji do suspeito ${i+1}`} value={s.emoji} onChange={e => setDraft({ ...draft, suspects: draft.suspects.map(x => x.id === s.id ? { ...x, emoji: e.target.value } : x) })}/><Button type="button" size="icon" variant="ghost" aria-label={`Excluir suspeito ${i+1}`} disabled={draft.suspects.length <= 2} onClick={() => setDraft({ ...draft, culprit: draft.culprit === s.id ? "" : draft.culprit, suspects: draft.suspects.filter(x => x.id !== s.id), clues: draft.clues.map(c => ({ ...c, eliminates: c.eliminates.filter(id => id !== s.id) })) })}><Trash2 className="h-4 w-4"/></Button></div><Textarea aria-label={`Descrição do suspeito ${i+1}`} placeholder="Descrição" value={s.profile} onChange={e => setDraft({ ...draft, suspects: draft.suspects.map(x => x.id === s.id ? { ...x, profile: e.target.value } : x) })}/></fieldset>)}<Button type="button" variant="outline" onClick={() => setDraft({ ...draft, suspects: [...draft.suspects, { id: crypto.randomUUID(), name: "", profile: "", emoji: "🧪" }] })}><Plus className="mr-2 h-4 w-4"/>Adicionar suspeito</Button></section>
   <label className="block space-y-1">Culpado<select aria-label="Culpado" className={field} value={draft.culprit} onChange={e => setDraft({ ...draft, culprit: e.target.value, clues: draft.clues.map(c => ({ ...c, eliminates: c.eliminates.filter(id => id !== e.target.value) })) })}><option value="">Selecione</option>{draft.suspects.map((s, i) => <option key={s.id} value={s.id}>{s.name || `Suspeito ${i+1}`}</option>)}</select></label>
   <section className="space-y-4"><h3 className="font-semibold">Pistas e desafios</h3>{draft.clues.map((c, i) => {
    const change = (patch: Partial<typeof c>) => setDraft({ ...draft, clues: draft.clues.map((x,k) => k === i ? { ...x, ...patch } : x) });
    return <fieldset key={i} className="space-y-3 border-b border-border pb-4"><legend className="flex items-center gap-2">Pista {i+1}<Button type="button" variant="ghost" size="icon" aria-label={`Excluir pista ${i+1}`} disabled={draft.clues.length <= 1} onClick={() => setDraft({ ...draft, clues: draft.clues.filter((_,k) => k !== i) })}><Trash2 className="h-4 w-4"/></Button></legend>
     <label className="block">Texto da pista<Textarea aria-label={`Texto da pista ${i+1}`} value={c.text} onChange={e => change({ text: e.target.value })}/></label>
     <div className="space-y-2"><p className="text-sm">Suspeitos eliminados</p>{draft.suspects.filter(s => s.id !== draft.culprit).map((s,k) => <label key={s.id} className="flex items-center gap-2 text-sm"><Checkbox checked={c.eliminates.includes(s.id)} onCheckedChange={v => change({ eliminates: v ? [...c.eliminates, s.id] : c.eliminates.filter(id => id !== s.id) })}/>{s.name || `Suspeito ${k+1}`}</label>)}</div>
     <label className="block">Pergunta do desafio<Input aria-label={`Desafio ${i+1}`} value={c.challenge.question} onChange={e => change({ challenge: { ...c.challenge, question: e.target.value } })}/></label>
     {c.challenge.options.map((o,k) => <label key={k} className="flex items-center gap-2"><input type="radio" name={`answer-${i}`} aria-label={`Resposta correta ${k+1} do desafio ${i+1}`} checked={c.challenge.answer === k} onChange={() => change({ challenge: { ...c.challenge, answer: k } })}/><Input aria-label={`Alternativa ${k+1} do desafio ${i+1}`} value={o} onChange={e => change({ challenge: { ...c.challenge, options: c.challenge.options.map((x,j) => j === k ? e.target.value : x) } })}/></label>)}
    </fieldset>;
   })}<Button type="button" variant="outline" onClick={() => setDraft({ ...draft, clues: [...draft.clues, newClue()] })}><Plus className="mr-2 h-4 w-4"/>Adicionar pista</Button></section>
   <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={() => setDraft(null)}>Cancelar</Button><Button type="submit" disabled={busy}><Save className="mr-2 h-4 w-4"/>{busy ? "Salvando…" : "Salvar caso"}</Button></div>
  </form>}</DialogContent></Dialog>
 </section>;
}
