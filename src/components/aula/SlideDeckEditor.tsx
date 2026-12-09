import { useEffect, useRef, useState } from "react";
import { DndContext, PointerSensor, KeyboardSensor, TouchSensor, useSensor, useSensors, closestCenter } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, FileText, Library, ListChecks, Save, Eye, Pencil, Trash2, ImagePlus, ArrowUp, ArrowDown, Copy, FileUp } from "lucide-react";
import { applyGroupHeader, groupSlides } from "@/lib/slideGroups";
import { parsePowerPoint, type ImportedSlideObject } from "@/lib/powerPointImport";
import { ActivityEditor, ActivityPlayer, ActivityTypePicker } from "./ActivityBuilder";
import { newQuestion, type ActivityType } from "@/lib/activities";
import { bankQuestionSlide, insertSequence, type BankQuestion } from "@/lib/lessonQuestionBank";
import { convertItemToSlides, type LessonSourceItem } from "@/lib/checklistSlides";
import SlideCanvas, { type CanvasSlide } from "./SlideCanvas";
import SortableSlideItem from "./SortableSlideItem";
import LessonBankPicker from "./LessonBankPicker";

export type SlideStatus = "nao_editado" | "editando" | "postado" | "concluido" | "revisado";
export type DeckSlide = CanvasSlide & { id?: string; status?: SlideStatus; bankQuestionId?: string; bankTopic?: string; bankDiscipline?: string | null };
export const SLIDE_STATUS: { key: SlideStatus; label: string; cls: string }[] = [
  { key: "nao_editado", label: "Não editado", cls: "bg-quiz-game text-primary-foreground border-quiz-game" },
  { key: "editando", label: "Editando", cls: "bg-quiz-selected text-foreground border-quiz-game" },
  { key: "postado", label: "Postado", cls: "bg-quiz-green text-primary-foreground border-quiz-green" },
];
export const statusOf = (s?: { status?: SlideStatus }): SlideStatus => { const v = s?.status || "postado"; return v === "concluido" || v === "revisado" ? "editando" : v; };
export const norm = (t: string) => (t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
export const visibleToStudent = (s: DeckSlide) => statusOf(s) === "postado";

export default function SlideDeckEditor({ slug, title, lesson, courseId, initial, onSaved, onClose, onDraftChange, focusTitle, convertItem }: {
  slug: string; title: string; lesson?: string; courseId?: string; initial: DeckSlide[]; focusTitle?: string | null; convertItem?: LessonSourceItem | null;
  onSaved: (slides: DeckSlide[] | null) => void; onClose: () => void; onDraftChange?: (slides: DeckSlide[]) => void;
}) {
  const [slides, setSlides] = useState<DeckSlide[]>(() => initial.map(s => ({ ...s, id: s.id || crypto.randomUUID(), lines: [...s.lines] })));
  const [active, setActive] = useState(0);
  const [preview, setPreview] = useState(false);
  const [selectedObject, setSelectedObject] = useState<string | null>(null);
  const [bankOpen, setBankOpen] = useState(false);
  const [typeOpen, setTypeOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [importing, setImporting] = useState(false);
  const conversionRef = useRef<LessonSourceItem | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const s = slides[active];
  const groups = groupSlides(slides);
  const group = groups.find(g => g.idx.includes(active));
  useEffect(() => { onDraftChange?.(slides); }, [slides, onDraftChange]);
  useEffect(() => {
    if (!focusTitle) return;
    const f = norm(focusTitle);
    const found = slides.findIndex(sl => norm(sl.title) === f || norm(sl.title).includes(f));
    if (found >= 0) setActive(found);
    else { setSlides(a => [...a, { id: crypto.randomUUID(), title: focusTitle, emoji: "📌", lines: [""], status: "nao_editado" }]); setActive(slides.length); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusTitle]);
  useEffect(() => {
    if (!convertItem || conversionRef.current === convertItem) return;
    conversionRef.current = convertItem;
    const result = convertItemToSlides(slides, convertItem, s?.header);
    setSlides(result.slides);
    setActive(result.activeIndex);
    setPreview(false);
    setSelectedObject(null);
    if (result.added) toast.success(result.added === 2 ? "Slide e questão adicionados. Revise e salve." : "Questão adicionada ao slide existente. Revise e salve.");
    else toast.info("Este item já foi convertido. O slide e a questão foram abertos.");
    // A conversão ocorre uma vez por clique e nunca substitui a sequência atual.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [convertItem]);
  const update = (patch: Partial<DeckSlide>) => setSlides(a => a.map((sl, i) => {
    if (i !== active) return sl;
    const next = { ...sl, ...patch };
    if (sl.kind === "atividade" && sl.sourceItemId && (patch.title !== undefined || patch.activity !== undefined)) next.sourceAutoQuestion = false;
    if (patch.title !== undefined && next.source === "powerpoint") next.importedObjects = (next.importedObjects || []).map(object => object.role === "title" ? { ...object, text: patch.title } : object);
    return next;
  }));
  const insert = (items: DeckSlide[]) => { const at = s ? active + 1 : 0; setSlides(a => insertSequence(a, at, items)); setActive(at); setPreview(false); setMenuOpen(false); };
  const blank = (): DeckSlide => ({ id: crypto.randomUUID(), title: "Novo slide", emoji: "📌", lines: [""], kind: "conteudo", status: "nao_editado", header: s?.header?.image ? { image: s.header.image, show: true } : undefined });
  const insertQuestions = (rows: BankQuestion[]) => insert(rows.map(r => ({ ...bankQuestionSlide(r, title), header: s?.header?.image ? { image: s.header.image, show: true } : undefined })));
  const insertActivity = (t: ActivityType) => { insert([{ ...blank(), kind: "atividade", emoji: "🎯", title: `Questão · ${title}`, activity: { questions: [newQuestion(t, title)] } }]); setTypeOpen(false); };
  const move = (delta: number) => { const to = active + delta; if (to < 0 || to >= slides.length) return; setSlides(a => arrayMove(a, active, to)); setActive(to); };
  const removeAt = (index: number) => {
    const slide = slides[index];
    if (!slide || !confirm(`Excluir “${slide.title}” deste módulo?`)) return;
    const next = slides.filter((_, i) => i !== index);
    setSlides(next);
    setActive(current => Math.max(0, index < current ? current - 1 : Math.min(current, next.length - 1)));
    setSelectedObject(null);
  };
  const remove = () => removeAt(active);
  const save = async (value: DeckSlide[] | null) => {
    if (value?.some(sl => sl.kind === "atividade" && !sl.activity?.questions.length)) { toast.error("Adicione uma pergunta aos slides de questão vazios."); return; }
    setSaving(true);
    const clean = value?.map(sl => ({ ...sl, lines: sl.lines.map(l => l.trim()).filter(Boolean) })) ?? null;
    const { error } = await supabase.from("topic_overrides").upsert({ slug, title, lesson, slide_deck: clean as never }, { onConflict: "slug" });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(value ? "Slides e questões salvos" : "Slides voltaram ao automático"); onSaved(clean);
  };
  const storeImage = async (file: File) => {
    const path = `topicos/${slug}/slide-${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]+/g, "_")}`;
    const { error } = await supabase.storage.from("course-materials").upload(path, file); if (error) throw error;
    const { data, error: linkError } = await supabase.storage.from("course-materials").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
    if (linkError || !data?.signedUrl) throw linkError || new Error("Não foi possível abrir a imagem.");
    return data.signedUrl;
  };
  const upload = async (file: File, header = false) => {
    if (!s) return;
    const slideId = s.id; const indices = group?.idx || [active];
    setUploading(true);
    try {
      if (!file.type.startsWith("image/")) throw new Error("Selecione uma imagem.");
      const url = await storeImage(file);
      setSlides(a => header ? applyGroupHeader(a, indices, url) : a.map(sl => sl.id === slideId ? { ...sl, image: url } : sl));
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível enviar a imagem."); } finally { setUploading(false); }
  };
  const importPowerPoint = async (file: File) => {
    if (!/\.pptx$/i.test(file.name)) { toast.error("Selecione uma apresentação no formato .pptx."); return; }
    setImporting(true);
    try {
      const parsed = await parsePowerPoint(file);
      const imported: DeckSlide[] = [];
      for (const item of parsed) {
        const importedObjects: ImportedSlideObject[] = [];
        for (const object of item.objects || []) {
          if (object.kind === "image" && object.blob) {
            const src = await storeImage(new File([object.blob], object.imageName || "powerpoint.png", { type: object.blob.type }));
            importedObjects.push({ ...object, src, blob: undefined });
          } else importedObjects.push({ ...object, blob: undefined });
        }
        const image = importedObjects.find(object => object.kind === "image")?.src;
        imported.push({ id: crypto.randomUUID(), title: item.title, emoji: "", lines: item.lines, image, kind: "conteudo", status: "nao_editado", source: "powerpoint", importedBackground: item.background, importedWidth: item.width, importedHeight: item.height, importedObjects });
      }
      insert(imported);
      toast.success(`${imported.length} ${imported.length === 1 ? "lâmina importada" : "lâminas importadas"}. Revise o conteúdo e salve.`);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível importar o PowerPoint."); } finally { setImporting(false); }
  };
  return <section className="bg-background text-foreground mb-6 border-y border-border">
    <div className="flex items-center gap-2 flex-wrap p-4 border-b border-border">
      <h2 className="font-bold text-lg mr-auto">Slides e questões</h2>
      <Button variant="outline" onClick={() => setPreview(v => !v)}>{preview ? <Pencil className="h-4 w-4 mr-2"/> : <Eye className="h-4 w-4 mr-2"/>}{preview ? "Editar" : "Ver como aluno"}</Button>
      <Button variant="ghost" onClick={onClose}>Fechar</Button>
      <Button disabled={saving || uploading || importing} onClick={() => void save(slides)}><Save className="h-4 w-4 mr-2"/>{saving ? "Salvando…" : "Salvar slides"}</Button>
    </div>
    <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[230px_minmax(0,1fr)]">
      <aside aria-label="Sequência de slides" className="min-w-0 p-3 border-b md:border-b-0 md:border-r border-border space-y-3">
        <p className="text-xs text-muted-foreground">{slides.filter(sl => sl.kind !== "atividade").length} slides · {slides.filter(sl => sl.kind === "atividade").length} questões</p>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({ active: drag, over }) => { if (!over || drag.id === over.id) return; const from = slides.findIndex(sl => sl.id === drag.id); const to = slides.findIndex(sl => sl.id === over.id); const selectedId = s?.id; const reordered = arrayMove(slides, from, to); setSlides(reordered); setActive(Math.max(0, reordered.findIndex(sl => sl.id === selectedId))); }}>
          <SortableContext items={slides.map(sl => sl.id || "")} strategy={verticalListSortingStrategy}><div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-y-auto md:max-h-[680px]">{slides.map((sl, i) => <div key={sl.id} className="min-w-[180px] md:min-w-0"><SortableSlideItem id={sl.id || ""} title={sl.title} image={sl.image} activity={sl.kind === "atividade"} index={i} selected={active === i} onSelect={() => { setActive(i); setSelectedObject(null); }} onRemove={() => removeAt(i)}/></div>)}</div></SortableContext>
        </DndContext>
        <Popover open={menuOpen} onOpenChange={setMenuOpen}><PopoverTrigger asChild><Button variant="outline" className="w-full"><Plus className="h-4 w-4 mr-2"/>Adicionar</Button></PopoverTrigger><PopoverContent className="w-64 space-y-1">
          <Button variant="ghost" className="w-full justify-start" onClick={() => insert([blank()])}><FileText className="h-4 w-4 mr-2"/>Adicionar slide</Button>
          <Button asChild variant="ghost" className="w-full justify-start" disabled={importing}><label><FileUp className="h-4 w-4 mr-2"/>{importing ? "Importando…" : "Importar PowerPoint (.pptx)"}<input aria-label="Importar PowerPoint" type="file" accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation" className="sr-only" disabled={importing} onChange={e => { const file = e.target.files?.[0]; setMenuOpen(false); if (file) void importPowerPoint(file); e.target.value = ""; }}/></label></Button>
          <Button variant="ghost" className="w-full justify-start" onClick={() => { setMenuOpen(false); setBankOpen(true); }}><Library className="h-4 w-4 mr-2"/>Do banco de questões</Button>
          <Button variant="ghost" className="w-full justify-start" onClick={() => { setMenuOpen(false); setTypeOpen(true); }}><ListChecks className="h-4 w-4 mr-2"/>Questão nesta aula</Button>
        </PopoverContent></Popover>
        <Button variant="ghost" className="w-full text-xs" onClick={() => { if (confirm("Descartar a sequência salva e restaurar os slides automáticos?")) void save(null); }}>Restaurar automático</Button>
      </aside>
      <main className="min-w-0 p-4 space-y-4">
        {!s ? <p className="text-muted-foreground py-12 text-center">Nenhum slide nesta aula.</p> : <>
          <div className="flex gap-2 flex-wrap items-center"><span className="text-sm text-muted-foreground mr-auto">{active + 1} / {slides.length} · {s.kind === "atividade" ? "Questão" : "Slide"}</span>
            {!preview && <><Button size="icon" variant="ghost" title="Mover para cima" aria-label="Mover para cima" disabled={active === 0} onClick={() => move(-1)}><ArrowUp className="h-4 w-4"/></Button><Button size="icon" variant="ghost" title="Mover para baixo" aria-label="Mover para baixo" disabled={active === slides.length - 1} onClick={() => move(1)}><ArrowDown className="h-4 w-4"/></Button><Button size="icon" variant="ghost" title="Duplicar" aria-label="Duplicar slide" onClick={() => insert([{ ...structuredClone(s), id: crypto.randomUUID(), status: "nao_editado" }])}><Copy className="h-4 w-4"/></Button><Button size="sm" variant="outline" className="text-destructive" title="Excluir do módulo" aria-label="Excluir slide" onClick={remove}><Trash2 className="h-4 w-4 mr-1"/>Excluir slide</Button></>}
          </div>
          {!preview && <><Input aria-label="Título do slide" value={s.title} onChange={e => update({ title: e.target.value })}/><div className="flex flex-wrap gap-1">{SLIDE_STATUS.map(st => <Button key={st.key} size="sm" variant={statusOf(s) === st.key ? "default" : "outline"} onClick={() => update({ status: st.key })}>{st.label}</Button>)}</div></>}
          {s.bankQuestionId && <p className="text-xs text-muted-foreground">Banco de questões · {s.bankTopic}</p>}
          {s.kind === "atividade" && s.header?.image && s.header.show !== false && <img src={s.header.image} alt="Cabeçalho do módulo" className="block w-full h-auto object-contain"/>}
          {s.kind === "atividade" ? (preview ? <ActivityPlayer key={s.id} activity={s.activity || { questions: [] }} onDone={() => toast.success("Atividade concluída")}/> : <ActivityEditor activity={s.activity || { questions: [] }} about={title} onChange={activity => update({ activity })}/>) : <>
            <SlideCanvas key={s.id} slide={s} editable={!preview} selected={selectedObject} onSelect={setSelectedObject} onChange={update}/>
            {!preview && s.source !== "powerpoint" && <details><summary className="cursor-pointer text-sm font-medium">Texto e imagem do slide</summary><div className="space-y-2 mt-3"><textarea aria-label="Texto do slide" className="w-full border border-input bg-background rounded-md p-3 text-sm" rows={5} value={s.lines.join("\n")} onChange={e => update({ lines: e.target.value.split("\n"), text: { ...s.text, html: undefined } })}/><Input aria-label="Link da imagem" value={s.image || ""} placeholder="Link da imagem" onChange={e => update({ image: e.target.value })}/><Button asChild variant="outline" disabled={uploading}><label><ImagePlus className="h-4 w-4 mr-2"/>Enviar imagem<input type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file); e.target.value = ""; }}/></label></Button></div></details>}
          </>}
          {!preview && s.source !== "powerpoint" && <div className="border-t border-border pt-3 flex flex-wrap gap-2 items-center"><span className="text-sm mr-auto">Cabeçalho · {group?.label || title} · imagem completa</span><Button variant="outline" size="sm" asChild disabled={uploading}><label><ImagePlus className="h-4 w-4 mr-2"/>{uploading ? "Enviando…" : "Enviar cabeçalho"}<input aria-label="Enviar cabeçalho do grupo" className="sr-only" type="file" accept="image/*" disabled={uploading} onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file, true); e.target.value = ""; }}/></label></Button>{s.header?.image && <Button variant="ghost" size="icon" aria-label="Remover cabeçalho" title="Remover cabeçalho" onClick={() => setSlides(a => applyGroupHeader(a, group?.idx || [active], ""))}><Trash2 className="h-4 w-4"/></Button>}</div>}
        </>}
      </main>
    </div>
    <LessonBankPicker open={bankOpen} onOpenChange={setBankOpen} topic={title} courseId={courseId} onPick={insertQuestions}/>
    <Dialog open={typeOpen} onOpenChange={setTypeOpen}><DialogContent className="max-w-3xl max-h-[85vh] overflow-auto"><DialogHeader><DialogTitle>Adicionar questão · {title}</DialogTitle></DialogHeader><ActivityTypePicker onPick={insertActivity}/></DialogContent></Dialog>
  </section>;
}
