import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, CornerDownRight, IndentDecrease, IndentIncrease, Plus, Trash2 } from "lucide-react";
import { type SubtopicSlide } from "@/lib/subtopicSlides";
import { structureLesson, unifiedSettings, unifiedStructure } from "@/lib/courseStructure";
import { ActivityEditor } from "./ActivityBuilder";
import { newQuestion } from "@/lib/activities";
import LessonBankPicker from "./LessonBankPicker";
import { bankQuestionSlide } from "@/lib/lessonQuestionBank";
import { courseModules, validModuleWeight } from "@/lib/courseModules";
import {
  type Subtopic, addChild, addSiblingAfter, blank, cleanTree, flattenTree, hasOwnNumber, subtopicLabel, indentNode, moveNode, outdentNode, removeNode, updateNode,
} from "./subtopicTree";

export type { Subtopic } from "./subtopicTree";

const countAll = (l: Subtopic[] = []): number => l.reduce((s, n) => s + 1 + countAll(n.children), 0);

export default function SubtopicsDialog({ open, onClose, slug, title, lesson, courseTitle, upload, initialFocusId, onSaved, initialDeck, courseId }: {
  open: boolean; onClose: () => void; slug: string; title: string; lesson: string; courseTitle?: string;
  upload: (f: File) => Promise<string | null>;
  initialFocusId?: string; onSaved?: (items: Subtopic[], slides: SubtopicSlide[] | null, settings?: Record<string, string>) => void;
  initialDeck?: SubtopicSlide[]; courseId?: string;
}) {
  const [items, setItems] = useState<Subtopic[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [bankPath, setBankPath] = useState<number[] | null>(null);
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const [focusId, setFocusId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);\n  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setItems([]);
    setSettings({});
    setOpenIds(new Set(initialFocusId ? [initialFocusId] : []));
    setFocusId(initialFocusId ?? null);
    supabase.from("topic_overrides").select("subtopics,slide_deck,section_images").eq("slug", slug).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) toast.error(error.message);
        else {
          const loaded = unifiedStructure(((data as any)?.subtopics as Subtopic[]) ?? [], ((data as any)?.slide_deck as SubtopicSlide[]) ?? initialDeck ?? [], (data as any)?.section_images);
          setItems(loaded);
          setSettings((data as any)?.section_images ?? {});
        }
        setLoading(false);
      });
    return () => { active = false; };
  }, [open, slug, initialFocusId]);

  const toggle = (id: string) => setOpenIds(s => { const c = new Set(s); c.has(id) ? c.delete(id) : c.add(id); return c; });
  const reveal = (id: string) => {
    setOpenIds(current => new Set(current).add(id));
    setFocusId(id);
  };
  const insertRoot = () => {
    const node = { ...blank(), unified: true, exercises: [] };
    setItems(current => [...current, node]);
    reveal(node.id);
  };
  const insertChild = (path: number[]) => {
    const node = { ...blank(), unified: true, exercises: [] };
    setItems(current => addChild(current, path, node));
    reveal(node.id);
  };
  const insertSibling = (path: number[]) => {
    const node = { ...blank(), unified: true, exercises: [] };
    setItems(current => addSiblingAfter(current, path, node));
    reveal(node.id);
  };

  const save = async () => {
    const cleaned = cleanTree(items);
    const invalidWeight = courseModules(cleaned, false).find(module => !validModuleWeight(module.weight ?? 1));
    if (invalidWeight) { toast.error(`Defina um peso maior que zero para “${invalidWeight.title}”.`); return; }
    const emptyModule = courseModules(cleaned).find(module => !module.questions.length);
    if (emptyModule) { toast.error(`Adicione ao menos uma atividade postada ao questionário de “${emptyModule.title}”.`); return; }
    setSaving(true);
    const nextDeck = structureLesson(cleaned);
    const nextSettings = unifiedSettings(cleaned, settings);
    const { error } = await supabase.from("topic_overrides")
      .upsert({ slug, title, lesson, subtopics: cleaned, slide_deck: nextDeck as never, section_images: nextSettings } as any, { onConflict: "slug" });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`Estrutura e atividades atualizadas em ${lesson}`);
    onSaved?.(cleaned, nextDeck, nextSettings);
    onClose();
  };

  const renderRow = (node: Subtopic, path: number[], number: string): JSX.Element => {
    const depth = path.length - 1;
    const expanded = openIds.has(node.id);
    const kids = node.children ?? [];
    return (
      <div key={node.id} style={{ marginLeft: Math.min(depth * 12, 60) }} className="space-y-1">
        <div className={`flex flex-wrap items-center gap-1 rounded-md border px-2 py-1 ${depth === 0 ? "bg-accent border-border" : "bg-background border-border"}`}>
          <Button type="button" size="sm" variant="ghost" className="h-7 px-1.5 text-xs" aria-label={`Editar conteúdo do subtópico ${number}`} title="Editar conteúdo" onClick={() => toggle(node.id)}>
            {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}<span className="hidden md:inline">Editar</span>
          </Button>
          {!hasOwnNumber(node.title) && <span className="text-xs font-bold text-foreground min-w-8">{number}</span>}
          <Input aria-label={`Título do subtópico ${number}`} autoFocus={focusId === node.id} className="h-8 flex-1 min-w-[180px]" value={node.title} placeholder={depth === 0 ? "Nome do subtópico" : "Nome do subnível"}
            onChange={e => setItems(l => updateNode(l, path, { title: e.target.value }))} />
          <label className="flex items-center gap-1 text-xs"><input type="checkbox" aria-label={`Iniciar módulo no subtópico ${number}`} checked={!!node.moduleStart} onChange={event => setItems(current => updateNode(current, path, { moduleStart: event.target.checked }))} />Iniciar módulo aqui</label>
          {node.moduleStart && <Input aria-label={`Nome do módulo no subtópico ${number}`} className="h-8 w-48" placeholder="Nome do módulo" value={node.moduleTitle ?? ""} onChange={event => setItems(current => updateNode(current, path, { moduleTitle: event.target.value }))} />}
          <Button size="icon" variant="ghost" className="h-7 w-7" title="Adicionar subnível dentro" onClick={() => insertChild(path)}><CornerDownRight size={14} /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" title="Adicionar item abaixo" onClick={() => insertSibling(path)}><Plus size={14} /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" title="Subir" onClick={() => setItems(l => moveNode(l, path, -1))}><ArrowUp size={14} /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" title="Descer" onClick={() => setItems(l => moveNode(l, path, 1))}><ArrowDown size={14} /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" title="Virar subnível do item acima" disabled={path[path.length - 1] === 0} onClick={() => setItems(l => indentNode(l, path))}><IndentIncrease size={14} /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" title="Subir um nível" disabled={depth === 0} onClick={() => setItems(l => outdentNode(l, path))}><IndentDecrease size={14} /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" title="Excluir"
            onClick={() => {
              const extra = countAll(kids);
              if (confirm(`Excluir "${node.title || "item"}"${extra ? ` e ${extra} subnível(is)` : ""}?`)) setItems(l => removeNode(l, path));
            }}><Trash2 size={14} /></Button>
        </div>
        {expanded && (
          <div className="sm:ml-8 space-y-2 rounded-md border border-dashed border-border p-2">
            <label className="flex items-center gap-2 text-sm">Publicação do conteúdo
              <select aria-label={`Publicação do subtópico ${number}`} className="rounded border border-input bg-background p-1" value={node.material?.status ?? "postado"} onChange={event => setItems(current => updateNode(current, path, { material: { title: node.title, emoji: "🌿", lines: [], ...node.material, status: event.target.value as SubtopicSlide["status"] } }))}>
                <option value="nao_editado">Não editado</option><option value="editando">Editando</option><option value="postado">Postado</option>
              </select>
            </label>
            <section className="grid gap-3 rounded-md border border-border p-3 md:grid-cols-2" aria-label={`Planejamento pedagógico do subtópico ${number}`}>
              <div className="md:col-span-2"><h3 className="text-sm font-semibold">Planejamento pedagógico</h3><p className="text-xs text-muted-foreground">Campos opcionais salvos junto ao tópico.</p></div>
              <label className="space-y-1 text-xs font-medium">Objetivo de aprendizagem
                <Textarea rows={2} value={node.objective ?? ""} placeholder="O que o estudante deverá compreender?" onChange={e => setItems(l => updateNode(l, path, { objective: e.target.value }))} />
              </label>
              <label className="space-y-1 text-xs font-medium">Habilidades BNCC
                <Input value={(node.bnccSkills ?? []).join(", ")} placeholder="Ex.: EM13CNT101, EM13CNT301" onChange={e => setItems(l => updateNode(l, path, { bnccSkills: e.target.value.split(",").map(v => v.trim()).filter(Boolean) }))} />
              </label>
              <label className="space-y-1 text-xs font-medium">Curiosidade científica
                <Textarea rows={2} value={node.curiosity ?? ""} placeholder="Um fato interessante sobre o tema." onChange={e => setItems(l => updateNode(l, path, { curiosity: e.target.value }))} />
              </label>
              <label className="space-y-1 text-xs font-medium">Aplicação no cotidiano
                <Textarea rows={2} value={node.everydayApplication ?? ""} placeholder="Onde o conhecimento aparece na vida real?" onChange={e => setItems(l => updateNode(l, path, { everydayApplication: e.target.value }))} />
              </label>
              <label className="md:col-span-2 space-y-1 text-xs font-medium">Desafio ou atividade investigativa
                <Textarea rows={2} value={node.activityPrompt ?? ""} placeholder="Proponha uma pergunta ou situação-problema." onChange={e => setItems(l => updateNode(l, path, { activityPrompt: e.target.value }))} />
              </label>
            </section>
            <label className="block space-y-1 text-xs font-medium">Texto de estudo
              <Textarea aria-label={`Conteúdo do subtópico ${number}`} rows={5} value={node.content} placeholder="Explique o conteúdo com definições e exemplos." onChange={e => setItems(l => updateNode(l, path, { content: e.target.value }))} />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <Input className="flex-1 min-w-[180px] h-8" value={node.image_url ?? ""} placeholder="URL da imagem (opcional)" onChange={e => setItems(l => updateNode(l, path, { image_url: e.target.value }))} />
              <label className="text-xs px-2 py-1 rounded border bg-background cursor-pointer">
                Enviar imagem
                <input type="file" accept="image/*" className="hidden" onChange={async e => {
                  const f = e.target.files?.[0]; if (!f) return;
                  const url = await upload(f); if (url) setItems(l => updateNode(l, path, { image_url: url }));
                }} />
              </label>
              <Input className="flex-1 min-w-[180px] h-8" value={node.video_url ?? ""} placeholder="Link do vídeo (opcional)" onChange={e => setItems(l => updateNode(l, path, { video_url: e.target.value }))} />
            </div>
            {node.image_url && <img src={node.image_url} alt="" className="h-16 rounded border" />}
            <section aria-label={`Exercícios e atividades do subtópico ${number}`} className="space-y-3 border-t border-border pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Exercícios e atividades</h3>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setItems(current => updateNode(current, path, { exercises: [...(node.exercises ?? []), { id: crypto.randomUUID(), title: `Atividade · ${node.title}`, emoji: "🎯", lines: [], kind: "atividade", status: "postado", activity: { questions: [newQuestion("aberta", node.title)] } }] }))}><Plus size={14} className="mr-1" />Adicionar atividade</Button>
                  <Button size="sm" variant="outline" onClick={() => setBankPath(path)}>Banco de questões</Button>
                </div>
              </div>
              {(node.exercises ?? []).map((exercise, index) => <div key={exercise.id ?? index} className="space-y-2 border-b border-border pb-3">
                <div className="flex gap-2">
                  <Input aria-label={`Título da atividade ${index + 1} do subtópico ${number}`} value={exercise.title} onChange={event => setItems(current => updateNode(current, path, { exercises: node.exercises?.map((item, i) => i === index ? { ...item, title: event.target.value } : item) }))} />
                  <select aria-label={`Publicação da atividade ${index + 1} do subtópico ${number}`} className="min-w-0 rounded border border-input bg-background p-1" value={exercise.status ?? "postado"} onChange={event => setItems(current => updateNode(current, path, { exercises: node.exercises?.map((item, i) => i === index ? { ...item, status: event.target.value as SubtopicSlide["status"] } : item) }))}><option value="nao_editado">Não editado</option><option value="editando">Editando</option><option value="postado">Postado</option></select>
                  <Button size="icon" variant="ghost" title="Subir atividade" disabled={index === 0} onClick={() => { const next = [...(node.exercises ?? [])]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; setItems(current => updateNode(current, path, { exercises: next })); }}><ArrowUp size={14} /></Button>
                  <Button size="icon" variant="ghost" title="Excluir atividade" onClick={() => { if (confirm("Excluir esta atividade?")) setItems(current => updateNode(current, path, { exercises: node.exercises?.filter((_, i) => i !== index) })); }}><Trash2 size={14} /></Button>
                </div>
                <ActivityEditor activity={exercise.activity ?? { questions: [] }} about={node.title} onChange={activity => setItems(current => updateNode(current, path, { exercises: node.exercises?.map((item, i) => i === index ? { ...item, activity, sourceAutoQuestion: false } : item) }))} />
              </div>)}
            </section>
          </div>
        )}
        {kids.map((k, i) => renderRow(k, [...path, i], `${number}.${i + 1}`))}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-background text-foreground">
        <DialogHeader><DialogTitle>🌿 Estrutura — {title}</DialogTitle></DialogHeader>
        <div className="rounded-md border border-border bg-accent p-3 text-xs text-foreground space-y-1">
          {courseTitle && <p><strong>Disciplina:</strong> {courseTitle}</p>}
          <p><strong>Módulo:</strong> {lesson || "Não informado"}</p>
          <p><strong>Tópico em edição:</strong> {title}</p>
        </div>
        {loading && <p className="text-sm italic text-muted-foreground">Carregando estrutura deste módulo…</p>}
        {!loading && items.length === 0 && <p className="text-sm italic text-muted-foreground">Nenhum subtópico ainda.</p>}
        {!loading && <div className="grid grid-cols-3 gap-2 rounded-lg border border-border p-3 text-center text-xs">
          <div><strong className="block text-lg">{countAll(items)}</strong><span className="text-muted-foreground">Itens</span></div>
          <div><strong className="block text-lg text-emerald-600">{flattenTree(items).filter(({ node }) => node.material?.status === "postado").length}</strong><span className="text-muted-foreground">Postados</span></div>
          <div><strong className="block text-lg text-amber-600">{flattenTree(items).filter(({ node }) => !node.content.trim() || !node.objective?.trim()).length}</strong><span className="text-muted-foreground">Pendentes</span></div>
        </div>}
        <div className="space-y-1">
          {!loading && <p className="text-sm text-muted-foreground mb-3">Marque “Iniciar módulo aqui” no primeiro item de cada módulo. As atividades de cada grupo formam seu questionário de encerramento; a nota vem somente desse questionário. Sem marcações, a aula mantém o formato atual.</p>}
          {items.map((s, i) => renderRow(s, [i], `${i + 1}`))}
        </div>
        {!!courseModules(items, false).length && <section aria-label="Divisão em módulos" className="rounded-lg border border-border p-3 space-y-2"><h3 className="font-semibold">Módulos e questionários</h3>{courseModules(items, false).map(module => <div key={module.id} className="flex flex-wrap items-center justify-between gap-2 text-sm"><p>{module.title} · {module.content.length} slides · {module.questions.length} questões</p><label className="flex items-center gap-2">Peso na média<Input type="number" min="0.01" step="any" aria-label={`Peso do módulo ${module.title}`} className="h-8 w-24" value={module.weight ?? 1} onChange={event => {
          const entry = flattenTree(items).find(item => item.node.id === module.id);
          if (entry) setItems(current => updateNode(current, entry.number.split(".").map(part => Number(part) - 1), { moduleWeight: Number(event.target.value) }));
        }} /></label></div>)}<p className="text-xs text-muted-foreground">Média final = soma das notas multiplicadas pelos pesos ÷ soma dos pesos. Use pesos maiores que zero; módulos anteriores começam com peso 1.</p></section>}
        <div className="flex justify-end">
          <Button type="button" size="sm" variant="outline" onClick={() => setShowPreview(value => !value)}>{showPreview ? "Ocultar pré-visualização" : "Pré-visualizar conteúdo"}</Button>
        </div>
        {showPreview && <SubtopicsView items={items} />}
        <div className="flex justify-between gap-2 pt-2">
          <Button variant="outline" disabled={loading} onClick={insertRoot}>
            <Plus size={14} className="mr-1" /> Adicionar subtópico
          </Button>
          <Button onClick={save} disabled={saving || loading}>{saving ? "Salvando..." : "Salvar"}</Button>
        </div>
      </DialogContent>
      <LessonBankPicker open={bankPath !== null} onOpenChange={value => { if (!value) setBankPath(null); }} topic={title} courseId={courseId} onPick={rows => {
        if (!bankPath) return;
        const node = flattenTree(items).find(item => item.node.id === itemsAtPath(items, bankPath)?.id)?.node;
        if (!node) return;
        setItems(current => updateNode(current, bankPath, { exercises: [...(node.exercises ?? []), ...rows.map(row => ({ ...bankQuestionSlide(row, node.title), status: "postado" as const }))] }));
        setBankPath(null);
      }} />
    </Dialog>
  );
}

function itemsAtPath(items: Subtopic[], path: number[]): Subtopic | undefined {
  const node = items[path[0]];
  return path.length === 1 ? node : itemsAtPath(node?.children ?? [], path.slice(1));
}

const embed = (u: string) => {
  const m = u.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : u;
};

function ViewNode({ s, number, first }: { s: Subtopic; number: string; first: boolean }) {
  return (
    <details open={first} className="rounded-lg border border-border p-3">
      <summary className="cursor-pointer font-semibold text-foreground">{subtopicLabel(number, s.title)}</summary>
      {s.objective && <p className="mt-2 rounded-md bg-accent p-2 text-sm"><strong>Objetivo:</strong> {s.objective}</p>}
      {s.content && <p className="mt-2 whitespace-pre-line text-foreground">{s.content}</p>}
      {s.bnccSkills?.length ? <p className="mt-2 text-xs text-muted-foreground"><strong>BNCC:</strong> {s.bnccSkills.join(" · ")}</p> : null}
      {s.curiosity && <p className="mt-2 text-sm"><strong>Você sabia?</strong> {s.curiosity}</p>}
      {s.everydayApplication && <p className="mt-2 text-sm"><strong>No cotidiano:</strong> {s.everydayApplication}</p>}
      {s.activityPrompt && <p className="mt-2 rounded-md border border-dashed p-2 text-sm"><strong>Desafio:</strong> {s.activityPrompt}</p>}
      {s.image_url && <img src={s.image_url} alt={s.title} className="mt-2 max-h-80 rounded" />}
      {s.video_url && (
        <div className="mt-2 aspect-video"><iframe src={embed(s.video_url)} className="w-full h-full rounded" allowFullScreen title={s.title} /></div>
      )}
      {!!s.children?.length && (
        <div className="mt-2 ml-3 space-y-2">
          {s.children.map((c, i) => <ViewNode key={c.id} s={c} number={`${number}.${i + 1}`} first={false} />)}
        </div>
      )}
    </details>
  );
}

export function SubtopicsView({ items }: { items?: Subtopic[] }) {
  if (!items?.length) return null;
  return (
    <section className="rounded-xl p-4 bg-background border border-violet-200 space-y-4">
      <h3 className="font-bold text-foreground">🌿 Subtópicos</h3>
      {items.map((s, i) => <ViewNode key={s.id} s={s} number={`${i + 1}`} first={i === 0} />)}
    </section>
  );
}

export { flattenTree };
