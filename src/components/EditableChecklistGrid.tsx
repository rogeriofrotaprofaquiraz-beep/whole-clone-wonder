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

      {editingContentKey && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-2 sm:p-6">
          <div className="bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950 border border-indigo-500/30 rounded-2xl p-6 max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl text-white overflow-hidden">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-600/30 border border-indigo-400/40 text-indigo-300">
                  📊
                </div>
                <div>
                  <h3 className="text-lg font-black tracking-wide text-white flex items-center gap-2">
                    Editor Interativo PowerPoint & Wayground
                  </h3>
                  <p className="text-xs text-indigo-200/70">Crie slides dinâmicos, textos interativos e mídias para este tópico</p>
                </div>
              </div>
              <button type="button" onClick={() => setEditingContentKey(null)} className="p-2 rounded-lg bg-white/10 hover:bg-white/25 transition text-white/80">
                ✕
              </button>
            </div>
            <div className="grid md:grid-cols-[220px_1fr] gap-4 flex-1 overflow-y-auto py-4">
              <div className="flex flex-col gap-2 border-r border-white/10 pr-4">
                <div className="text-xs font-bold text-indigo-300 uppercase tracking-wider mb-1">Slides do Conteúdo</div>
                <button type="button" className="text-left px-3 py-2.5 rounded-xl bg-indigo-600/30 border border-indigo-500/50 text-xs font-semibold text-white shadow-sm flex items-center justify-between">
                  <span>Slide 1: Introdução</span>
                  <span className="text-[10px] bg-indigo-500/50 px-1.5 py-0.5 rounded">Ativo</span>
                </button>
                <button type="button" onClick={() => setContentDraftText(prev => prev + "\n\n--- Novo Slide ---\nTítulo: Tópico Avançado\n- Conceitos centrais\n- Exemplos práticos")}
                  className="text-left px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition text-xs text-slate-300 flex items-center gap-2">
                  <Plus size={14} /> Adicionar Slide
                </button>
                <div className="mt-auto p-3 rounded-xl bg-indigo-950/60 border border-indigo-500/20 text-[11px] text-indigo-200/80">
                  💡 Dica Wayground: Use formatação rica com tópicos e destaque de termos para maior engajamento dos alunos.
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <label className="text-xs font-bold text-indigo-200 uppercase tracking-wide">Conteúdo do Slide (Markdown / Editor Wayground)</label>
                <Textarea
                  value={contentDraftText}
                  onChange={e => setContentDraftText(e.target.value)}
                  placeholder="Digite o conteúdo detalhado, notas do orador, explicações ou bullet points..."
                  rows={10}
                  className="bg-slate-900/90 border-indigo-500/30 text-white font-mono text-sm leading-relaxed p-4 rounded-xl focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                />
                <div className="flex items-center gap-2 flex-wrap">
                  <Button type="button" size="sm" variant="secondary" onClick={() => setContentDraftText(p => p + "\n📌 **Destaque Importante:** ")} className="bg-white/10 hover:bg-white/20 text-xs">
                    ✨ Inserir Destaque
                  </Button>
                  <Button type="button" size="sm" variant="secondary" onClick={() => setContentDraftText(p => p + "\n🧪 **Experimento/Prática:** ")} className="bg-white/10 hover:bg-white/20 text-xs">
                    🧪 Inserir Prática
                  </Button>
                  <Button type="button" size="sm" variant="secondary" onClick={() => setContentDraftText(p => p + "\n❓ **Pergunta interativa:** ")} className="bg-white/10 hover:bg-white/20 text-xs">
                    ❓ Inserir Quiz
                  </Button>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between pt-4 border-t border-white/10">
              <span className="text-xs text-indigo-300/80">Sincronizado automaticamente com o banco de dados</span>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setEditingContentKey(null)} className="text-white/70 hover:bg-white/10">Cancelar</Button>
                <Button type="button" size="sm" className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold px-6 shadow-lg shadow-indigo-600/30" onClick={() => saveItemContent(editingContentKey, contentDraftText)}>
                  Salvar Conteúdo do Slide
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
