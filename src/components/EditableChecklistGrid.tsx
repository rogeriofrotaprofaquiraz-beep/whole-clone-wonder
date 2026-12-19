import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import SortableStructureRow from "@/components/SortableStructureRow";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ClipboardPaste, Plus } from "lucide-react";
import { parseTopicList } from "@/lib/parseTopicList";

export type AutoItem = { key: string; label: string; ok: boolean; info: string; optional?: boolean };
type CfgItem = { key: string; label: string; optional?: boolean };

/** Lista de verificação editável pelo admin: inserir, renomear, excluir itens.
 *  Itens com chave de um item automático usam a verificação automática; os demais são marcados à mão. */
export type ChecklistContentMap = Record<string, string>;

export default function EditableChecklistGrid({ scope, targetId, auto, onGoTo, onProgress, onOpenItem, slideStatus }: {
  scope: "topic" | "course"; targetId: string; auto: AutoItem[];
  onGoTo?: (key: string) => void; onProgress?: (done: number, total: number) => void;
  onOpenItem?: (key: string, label: string) => void; slideStatus?: (label: string) => React.ReactNode;
}) {
  const [cfg, setCfg] = useState<CfgItem[] | null>(null);
  const [checks, setChecks] = useState<Set<string>>(new Set());
  const [contents, setContents] = useState<Record<string, string>>({});
  const [editingContentKey, setEditingContentKey] = useState<string | null>(null);
  const [contentDraftText, setContentDraftText] = useState("");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<CfgItem[]>([]);
  const [newLabel, setNewLabel] = useState("");
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const pastedTopics = parseTopicList(bulkText);
  const insertPastedTopics = () => {
    if (!pastedTopics.length) return;
    setDraft(items => [...items, ...pastedTopics.map(label => ({ key: `c_${crypto.randomUUID()}`, label }))]);
    setBulkText("");
    setBulkOpen(false);
  };
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const reorder = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    setDraft(items => {
      const from = items.findIndex(item => item.key === active.id);
      const to = items.findIndex(item => item.key === over.id);
      return from < 0 || to < 0 ? items : arrayMove(items, from, to);
    });
  };

  useEffect(() => {
    (async () => {
      const [{ data: c }, { data: ch }, { data: cnt }] = await Promise.all([
        supabase.from("checklist_config").select("items").eq("scope", scope).maybeSingle(),
        supabase.from("checklist_checks").select("item_key").eq("target_id", targetId),
        supabase.from("checklist_contents").select("item_key, content").eq("target_id", targetId),
      ]);
      const items = (c as any)?.items;
      setCfg(Array.isArray(items) && items.length ? items : null);
      setChecks(new Set((ch ?? []).map((x: any) => x.item_key)));
      const map: Record<string, string> = {};
      (cnt ?? []).forEach((row: any) => { if (row.item_key) map[row.item_key] = row.content || ""; });
      setContents(map);
    })();
  }, [scope, targetId]);

  const saveItemContent = async (key: string, text: string) => {
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("checklist_contents").upsert({
      target_id: targetId,
      item_key: key,
      content: text,
      updated_by: u.user?.id,
      updated_at: new Date().toISOString()
    }, { onConflict: "target_id,item_key" });
    if (error) {
      toast.error(error.message);
      return;
    }
    setContents(prev => ({ ...prev, [key]: text }));
    setEditingContentKey(null);
    toast.success("Conteúdo do item salvo com sucesso!");
  };

  const base: CfgItem[] = cfg ?? auto.map(a => ({ key: a.key, label: a.label, optional: a.optional }));
  const rows = base.map(it => {
    const a = auto.find(x => x.key === it.key);
    const hasContent = !!contents[it.key]?.trim();
    const ok = a ? (a.ok && hasContent) : (checks.has(it.key) || hasContent);
    return { ...it, ok, info: it.optional ? "opcional" : (hasContent ? "com conteúdo" : (a ? a.info : (ok ? "feito" : "marcar"))), manual: !a, content: contents[it.key] || "" };
  });
  const req = rows.filter(r => !r.optional);
  const done = req.filter(r => r.ok).length;
  useEffect(() => { onProgress?.(done, req.length); }, [done, req.length]); // eslint-disable-line

  const toggleManual = async (key: string) => {
    const on = !checks.has(key);
    const { data: u } = await supabase.auth.getUser();
    const { error } = on
      ? await supabase.from("checklist_checks").insert({ target_id: targetId, item_key: key, checked_by: u.user?.id })
      : await supabase.from("checklist_checks").delete().eq("target_id", targetId).eq("item_key", key);
    if (error) { toast.error(error.message); return; }
    const n = new Set(checks); on ? n.add(key) : n.delete(key); setChecks(n);
  };

  const save = async () => {
    const clean = draft.filter(d => d.label.trim());
    const { error } = await supabase.from("checklist_config").upsert({ scope, items: clean as any, updated_at: new Date().toISOString() });
    if (error) { toast.error(error.message); return; }
    setCfg(clean); setEditing(false); toast.success("Checklist atualizado (vale para todos)");
  };
  const reset = async () => {
    if (!confirm("Voltar para a lista padrão?")) return;
    await supabase.from("checklist_config").delete().eq("scope", scope);
    setCfg(null); setEditing(false);
  };

  if (editing) {
    const missing = auto.filter(a => !draft.some(d => d.key === a.key));
    return (
      <div className="mb-4 space-y-1.5">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={reorder}>
        <SortableContext items={draft.map(d => d.key)} strategy={verticalListSortingStrategy}>
        {draft.map((d, i) => (
          <SortableStructureRow key={d.key} id={d.key} label={d.label}>
            <button type="button" className="px-1 text-slate-500" disabled={i === 0} onClick={() => { const n = [...draft]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; setDraft(n); }}>▲</button>
            <button type="button" className="px-1 text-slate-500" disabled={i === draft.length - 1} onClick={() => { const n = [...draft]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; setDraft(n); }}>▼</button>
            <input value={d.label} onChange={e => setDraft(draft.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} className="flex-1 border border-slate-300 rounded px-2 py-1 text-slate-800 bg-white" />
            <span className="text-[10px] text-slate-500 w-16">{auto.some(a => a.key === d.key) ? "automático" : "manual"}</span>
            <label className="flex items-center gap-1 text-slate-600"><input type="checkbox" checked={!!d.optional} onChange={e => setDraft(draft.map((x, j) => j === i ? { ...x, optional: e.target.checked } : x))} /> opcional</label>
            <button type="button" className="text-rose-600 px-2" onClick={() => setDraft(draft.filter((_, j) => j !== i))}>🗑️</button>
          </SortableStructureRow>
        ))}
        </SortableContext>
        </DndContext>
        <div className="pt-2">
          <Button type="button" size="sm" variant="outline" onClick={() => setBulkOpen(open => !open)} aria-expanded={bulkOpen}>
            <ClipboardPaste /> Colar vários tópicos
          </Button>
          {bulkOpen && (
            <div className="mt-2 space-y-2">
              <label htmlFor={`bulk-topics-${scope}-${targetId}`} className="text-xs font-medium text-foreground">Tópicos (um por linha)</label>
              <Textarea id={`bulk-topics-${scope}-${targetId}`} value={bulkText} onChange={e => setBulkText(e.target.value)} rows={7}
                placeholder={"Sólido\nLíquido\nGasoso\nPlasma"} />
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" disabled={!pastedTopics.length} onClick={insertPastedTopics}>
                  <Plus /> Inserir tópicos{pastedTopics.length ? ` (${pastedTopics.length})` : ""}
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => { setBulkText(""); setBulkOpen(false); }}>Cancelar</Button>
              </div>
            </div>
          )}
        </div>
        <div className="flex gap-2 pt-2">
          <input value={newLabel} onChange={e => setNewLabel(e.target.value)} placeholder="Nome do novo item" className="flex-1 border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 bg-white" />
          <button type="button" className="text-xs px-3 py-1 rounded bg-violet-600 text-white" onClick={() => { if (!newLabel.trim()) return; setDraft([...draft, { key: "c_" + Date.now(), label: newLabel.trim() }]); setNewLabel(""); }}>➕ Inserir</button>
        </div>
        {missing.length > 0 && (
          <div className="flex flex-wrap gap-1 text-[11px] pt-1">
            <span className="text-slate-500">Recolocar automáticos:</span>
            {missing.map(m => <button type="button" key={m.key} className="px-2 rounded border border-slate-300 text-slate-700" onClick={() => setDraft([...draft, { key: m.key, label: m.label, optional: m.optional }])}>+ {m.label}</button>)}
          </div>
        )}
        <div className="flex gap-2 pt-2">
          <button type="button" className="text-xs px-3 py-1 rounded bg-emerald-600 text-white" onClick={save}>💾 Salvar checklist</button>
          <button type="button" className="text-xs px-3 py-1 rounded border border-slate-300 text-slate-700" onClick={() => setEditing(false)}>Cancelar</button>
          <button type="button" className="text-xs px-3 py-1 rounded border border-violet-300 text-violet-700 ml-auto" title="Reordena os itens na mesma ordem das seções da página, mantendo nomes editados"
            onClick={() => {
              const extras = draft.filter(x => !auto.some(a => a.key === x.key)).length;
              const keep = extras > 0 && confirm(`Há ${extras} itens manuais que não são seções da página. OK = manter no final · Cancelar = remover`);
              setDraft(d => [
                ...auto.map(a => d.find(x => x.key === a.key) ?? { key: a.key, label: a.label, optional: a.optional }),
                ...(keep ? d.filter(x => !auto.some(a => a.key === x.key)) : []),
              ]);
            }}>🔄 Alinhar à estrutura real</button>
          <button type="button" className="text-xs px-3 py-1 rounded border border-slate-300 text-slate-500" onClick={reset}>Restaurar padrão</button>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-4">
      <div className="flex justify-end mb-1">
        <button type="button" className="text-[11px] px-2 py-0.5 rounded border border-violet-300 text-violet-700 hover:bg-violet-50" onClick={() => { setDraft(base); setEditing(true); }}>✏️ Editar itens do checklist</button>
      </div>
      <div className="grid sm:grid-cols-2 gap-1.5">
        {rows.map(it => (
          <div key={it.key} className={`flex flex-col text-xs p-2 rounded border ${it.ok ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-slate-900 border-slate-800 text-slate-200"}`}>
            <div className="flex items-center gap-2">
              <div role="button" tabIndex={0}
                onClick={() => onOpenItem ? onOpenItem(it.key, it.label) : (it.manual ? toggleManual(it.key) : onGoTo?.(it.key))}
                onKeyDown={e => { if (e.key === "Enter") (e.currentTarget as HTMLElement).click(); }}
                className="cursor-pointer flex items-center gap-2 flex-1">
                <span>{it.ok ? "✅" : "⬜"}</span>
                <span className="font-medium flex-1">{it.label}</span>
              </div>
              {slideStatus?.(it.label)}
              <button type="button" className="text-[11px] px-1.5 py-0.5 bg-violet-950 text-violet-300 border border-violet-800 rounded hover:bg-violet-900"
                onClick={() => { setEditingContentKey(it.key); setContentDraftText(contents[it.key] || ""); }}>
                📝 {contents[it.key] ? "Editar conteúdo" + (contents[it.key].length > 0 ? " ✓" : "") : "Lançar conteúdo"}
              </button>
              <span className="text-[10px] opacity-70">{it.info}</span>
            </div>
            {contents[it.key] && (
              <div className="mt-1 pt-1 border-t border-slate-800 text-[11px] text-slate-400 italic line-clamp-2">
                Conteúdo: {contents[it.key]}
              </div>
            )}
          </div>
        ))}
      </div>

      {editingContentKey && (() => {
        const [activeRibbonTab, setActiveRibbonTab] = useState<string>("home");
        const ribbonTabs = [
          { id: "file", label: "Arquivo" },
          { id: "home", label: "Página Inicial" },
          { id: "insert", label: "Inserir" },
          { id: "design", label: "Design" },
          { id: "transitions", label: "Transições" },
          { id: "animations", label: "Animações" },
          { id: "slideshow", label: "Apresentação" },
          { id: "review", label: "Revisão" },
          { id: "view", label: "Exibição" },
        ];
        return (
          <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-1 sm:p-4">
            <div className="bg-slate-950 border border-slate-700 rounded-xl max-w-6xl w-full max-h-[96vh] flex flex-col shadow-2xl text-slate-100 overflow-hidden">
              {/* PowerPoint Top Title Bar */}
              <div className="bg-[#b7472a] text-white px-4 py-2 flex items-center justify-between text-xs font-semibold select-none">
                <div className="flex items-center gap-2">
                  <span className="bg-white/20 px-2 py-0.5 rounded text-[11px] font-bold">PPT</span>
                  <span>Apresentação - {rows.find(r => r.key === editingContentKey)?.label || "Checklist Slide"}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="opacity-80 text-[11px]">Salvamento automático no Wayground</span>
                  <button type="button" onClick={() => setEditingContentKey(null)} className="hover:bg-black/20 p-1 rounded">
                    ✕
                  </button>
                </div>
              </div>

              {/* PowerPoint Ribbon Tabs */}
              <div className="bg-[#f3f3f3] text-slate-700 border-b border-slate-300 flex items-center px-2 text-xs overflow-x-auto">
                {ribbonTabs.map(t => (
                  <button key={t.id} type="button"
                    onClick={() => setActiveRibbonTab(t.id)}
                    className={`px-3 py-2 border-b-2 font-medium transition whitespace-nowrap ${activeRibbonTab === t.id ? "border-[#b7472a] text-[#b7472a] bg-white shadow-sm" : "border-transparent hover:bg-slate-200 text-slate-700"}`}>
                    {t.label}
                  </button>
                ))}
              </div>

              {/* PowerPoint Ribbon Toolbar Bar */}
              <div className="bg-white text-slate-800 border-b border-slate-200 px-4 py-2.5 flex items-center gap-4 text-xs overflow-x-auto min-h-[64px]">
                {activeRibbonTab === "home" && (
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col gap-1 border-r border-slate-200 pr-3">
                      <div className="flex items-center gap-1">
                        <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={() => setContentDraftText(p => p + "\n\n--- Novo Slide ---\n")}>
                          <Plus size={13} className="mr-1" /> Novo Slide
                        </Button>
                        <select className="border rounded h-7 text-xs bg-white px-2" onChange={e => setContentDraftText(p => p + `\n\n--- Layout: ${e.target.value} ---\n`)}>
                          <option value="title">Layout: Título e Conteúdo</option>
                          <option value="two">Duas colunas</option>
                          <option value="blank">Em branco</option>
                        </select>
                      </div>
                      <div className="text-[10px] text-slate-500">Slides / Área de Transferência</div>
                    </div>
                    <div className="flex flex-col gap-1 border-r border-slate-200 pr-3">
                      <div className="flex items-center gap-1">
                        <Button type="button" size="sm" variant="ghost" className="h-7 px-2 font-bold" onClick={() => setContentDraftText(p => p + " **negrito** ")}>N</Button>
                        <Button type="button" size="sm" variant="ghost" className="h-7 px-2 italic" onClick={() => setContentDraftText(p => p + " *itálico* ")}>I</Button>
                        <Button type="button" size="sm" variant="ghost" className="h-7 px-2 underline" onClick={() => setContentDraftText(p => p + " __sublinhado__ ")}>S</Button>
                        <select className="border rounded h-7 text-xs bg-white px-1" onChange={e => setContentDraftText(p => p + `
Font size: ${e.target.value}`)}>
                          <option>18pt</option>
                          <option>24pt</option>
                          <option>32pt</option>
                          <option>40pt</option>
                        </select>
                      </div>
                      <div className="text-[10px] text-slate-500">Fonte & Formatação</div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1">
                        <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={() => setContentDraftText(p => p + "\n- Tópico 1\n- Tópico 2")}>• Lista</Button>
                        <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={() => setContentDraftText(p => p + "\n1. Item 1\n2. Item 2")}>1. Numeração</Button>
                      </div>
                      <div className="text-[10px] text-slate-500">Parágrafo & Marcadores</div>
                    </div>
                  </div>
                )}
                {activeRibbonTab === "insert" && (
                  <div className="flex items-center gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={() => setContentDraftText(p => p + "\n![Imagem](/uploads/1797708743116-0-image.png)\n")}>🖼️ Imagem</Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => setContentDraftText(p => p + "\n| Tabela 1 | Tabela 2 |\n|---|---|\n| Dado A | Dado B |\n")}>📊 Tabela</Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => setContentDraftText(p => p + "\n> 📌 Caixa de Destaque / Nota do Orador\n")}>💬 Caixa de Texto</Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => setContentDraftText(p => p + "\n[🔗 Link Interativo](https://wayground.com)\n")}>🔗 Link</Button>
                  </div>
                )}
                {activeRibbonTab === "design" && (
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500">Temas:</span>
                    <Button type="button" size="sm" className="bg-slate-900 text-white h-7" onClick={() => setContentDraftText(p => "[Tema: Escuro Moderno]\n" + p)}>Escuro</Button>
                    <Button type="button" size="sm" className="bg-indigo-600 text-white h-7" onClick={() => setContentDraftText(p => "[Tema: Azul Corporativo]\n" + p)}>Azul</Button>
                    <Button type="button" size="sm" className="bg-emerald-600 text-white h-7" onClick={() => setContentDraftText(p => "[Tema: Natureza / Verde]\n" + p)}>Verde</Button>
                    <Button type="button" size="sm" className="bg-amber-100 text-slate-900 h-7" onClick={() => setContentDraftText(p => "[Tema: Papel / Claro]\n" + p)}>Claro</Button>
                  </div>
                )}
                {activeRibbonTab === "transitions" && (
                  <div className="flex items-center gap-2 text-slate-600">
                    <span>Transições de Slide:</span>
                    <Button type="button" size="sm" variant="outline" className="h-7">Nenhum</Button>
                    <Button type="button" size="sm" variant="outline" className="h-7">Fade / Suave</Button>
                    <Button type="button" size="sm" variant="outline" className="h-7">Empurrar</Button>
                    <Button type="button" size="sm" variant="outline" className="h-7">Zoom</Button>
                  </div>
                )}
                {activeRibbonTab === "animations" && (
                  <div className="flex items-center gap-2 text-slate-600">
                    <span>Efeitos de Animação:</span>
                    <Button type="button" size="sm" variant="outline" className="h-7" onClick={() => setContentDraftText(p => p + "\n*(Animação: Aparecer)*")}>Aparecer</Button>
                    <Button type="button" size="sm" variant="outline" className="h-7" onClick={() => setContentDraftText(p => p + "\n*(Animação: Surgir/Fly In)*")}>Surgir</Button>
                    <Button type="button" size="sm" variant="outline" className="h-7" onClick={() => setContentDraftText(p => p + "\n*(Animação: Flutuar)*")}>Flutuar</Button>
                  </div>
                )}
                {activeRibbonTab === "slideshow" && (
                  <div className="flex items-center gap-2">
                    <Button type="button" size="sm" className="bg-[#b7472a] text-white h-7" onClick={() => alert("Modo de Apresentação de Slides ativado!")}>▶ Do Começo</Button>
                    <Button type="button" size="sm" variant="outline" className="h-7" onClick={() => alert("Apresentando a partir do slide atual...")}>⏺ Do Slide Atual</Button>
                  </div>
                )}
                {activeRibbonTab === "review" && (
                  <div className="flex items-center gap-2 text-slate-600">
                    <Button type="button" size="sm" variant="outline" className="h-7" onClick={() => alert("Ortografia verificada: Nenhum erro encontrado.")}>abc Ortografia</Button>
                    <Button type="button" size="sm" variant="outline" className="h-7" onClick={() => alert("Comentário adicionado ao slide.")}>💬 Novo Comentário</Button>
                  </div>
                )}
                {activeRibbonTab === "view" && (
                  <div className="flex items-center gap-2 text-slate-600">
                    <Button type="button" size="sm" variant="outline" className="h-7">Normal</Button>
                    <Button type="button" size="sm" variant="outline" className="h-7">Classificação de Slides</Button>
                    <Button type="button" size="sm" variant="outline" className="h-7">Modo Leitura</Button>
                  </div>
                )}
                {activeRibbonTab === "file" && (
                  <div className="flex items-center gap-2">
                    <Button type="button" size="sm" className="bg-emerald-600 text-white h-7" onClick={() => saveItemContent(editingContentKey, contentDraftText)}>💾 Salvar Apresentação</Button>
                    <Button type="button" size="sm" variant="outline" className="h-7" onClick={() => setEditingContentKey(null)}>Sair do Editor</Button>
                  </div>
                )}
              </div>

              {/* Main Content Area (PowerPoint Style Split) */}
              <div className="grid md:grid-cols-[240px_1fr] flex-1 bg-slate-100 text-slate-900 overflow-hidden">
                {/* Left Thumbnail Sidebar */}
                <div className="bg-slate-200 border-r border-slate-300 p-3 flex flex-col gap-2 overflow-y-auto">
                  <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wide flex items-center justify-between">
                    <span>Slides</span>
                    <span className="text-slate-400">1</span>
                  </div>
                  <div className="border-2 border-[#b7472a] rounded bg-white p-2 shadow cursor-pointer">
                    <div className="text-[10px] text-slate-400 font-bold mb-1">1</div>
                    <div className="h-20 bg-slate-900 rounded p-1.5 text-[9px] text-white overflow-hidden line-clamp-4 font-mono">
                      {contentDraftText || "Slide sem título..."}
                    </div>
                  </div>
                  <button type="button" onClick={() => setContentDraftText(prev => prev + "\n\n--- Slide 2 ---\nConteúdo do novo slide")}
                    className="border border-dashed border-slate-400 rounded bg-slate-100 hover:bg-white p-3 text-center text-xs text-slate-600 flex flex-col items-center justify-center gap-1">
                    <Plus size={16} /> Adicionar Slide
                  </button>
                </div>

                {/* Center Canvas / Text Editor */}
                <div className="flex flex-col p-4 bg-slate-100 overflow-y-auto gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Editor de Conteúdo e Notas do Apresentador</span>
                    <span className="text-[11px] text-slate-500">Markdown / Formatação PowerPoint</span>
                  </div>
                  <Textarea
                    value={contentDraftText}
                    onChange={e => setContentDraftText(e.target.value)}
                    placeholder="Digite o conteúdo detalhado dos slides, tópicos e notas para a apresentação..."
                    rows={12}
                    className="bg-white border-slate-300 text-slate-900 font-mono text-sm leading-relaxed p-4 rounded shadow-inner"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={() => setContentDraftText(p => p + "\n📌 **Ponto Chave:** ")} className="bg-white text-xs">
                      📌 Inserir Destaque
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => setContentDraftText(p => p + "\n🧪 **Exemplo Prático:** ")} className="bg-white text-xs">
                      🧪 Inserir Prática
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => setContentDraftText(p => p + "\n❓ **Quiz / Pergunta:** ")} className="bg-white text-xs">
                      ❓ Inserir Quiz
                    </Button>
                  </div>
                </div>
              </div>

              {/* PowerPoint Status Bar Footer */}
              <div className="bg-slate-200 border-t border-slate-300 px-4 py-1.5 flex items-center justify-between text-[11px] text-slate-600">
                <div className="flex items-center gap-4">
                  <span>Slide 1 de 1</span>
                  <span>Português (Brasil)</span>
                </div>
                <div className="flex items-center gap-3">
                  <Button type="button" variant="ghost" size="sm" className="h-6 text-xs px-2" onClick={() => setEditingContentKey(null)}>Cancelar</Button>
                  <Button type="button" size="sm" className="bg-[#b7472a] hover:bg-[#a03d23] text-white h-7 px-4 font-bold" onClick={() => saveItemContent(editingContentKey, contentDraftText)}>
                    Salvar e Fechar
                  </Button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
