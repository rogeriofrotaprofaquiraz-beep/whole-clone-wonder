import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, CornerDownRight, IndentDecrease, IndentIncrease, Plus, Trash2 } from "lucide-react";
import {
  type Subtopic, addChild, addSiblingAfter, blank, cleanTree, flattenTree, indentNode, moveNode, outdentNode, removeNode, updateNode,
} from "./subtopicTree";

export type { Subtopic } from "./subtopicTree";

const countAll = (l: Subtopic[] = []): number => l.reduce((s, n) => s + 1 + countAll(n.children), 0);

export default function SubtopicsDialog({ open, onClose, slug, title, lesson, upload }: {
  open: boolean; onClose: () => void; slug: string; title: string; lesson: string;
  upload: (f: File) => Promise<string | null>;
}) {
  const [items, setItems] = useState<Subtopic[]>([]);
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    supabase.from("topic_overrides").select("subtopics").eq("slug", slug).maybeSingle()
      .then(({ data }) => setItems(((data as any)?.subtopics as Subtopic[]) ?? []));
  }, [open, slug]);

  const toggle = (id: string) => setOpenIds(s => { const c = new Set(s); c.has(id) ? c.delete(id) : c.add(id); return c; });

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from("topic_overrides")
      .upsert({ slug, title, lesson, subtopics: cleanTree(items) } as any, { onConflict: "slug" });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Estrutura salva");
    onClose();
  };

  const renderRow = (node: Subtopic, path: number[], number: string): JSX.Element => {
    const depth = path.length - 1;
    const expanded = openIds.has(node.id);
    const kids = node.children ?? [];
    return (
      <div key={node.id} style={{ marginLeft: depth * 20 }} className="space-y-1">
        <div className={`flex items-center gap-1 rounded-md border px-2 py-1 ${depth === 0 ? "bg-violet-50 border-violet-200" : "bg-white border-slate-200"}`}>
          <button type="button" title="Mostrar conteúdo" onClick={() => toggle(node.id)} className="p-1 text-slate-500">
            {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
          <span className="text-xs font-bold text-violet-800 min-w-8">{number}</span>
          <Input className="h-8 flex-1" value={node.title} placeholder={depth === 0 ? "Nome do subtópico" : "Nome do subnível"}
            onChange={e => setItems(l => updateNode(l, path, { title: e.target.value }))} />
          <Button size="icon" variant="ghost" className="h-7 w-7" title="Adicionar subnível dentro" onClick={() => { setItems(l => addChild(l, path)); }}><CornerDownRight size={14} /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" title="Adicionar item abaixo" onClick={() => setItems(l => addSiblingAfter(l, path))}><Plus size={14} /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" title="Subir" onClick={() => setItems(l => moveNode(l, path, -1))}><ArrowUp size={14} /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" title="Descer" onClick={() => setItems(l => moveNode(l, path, 1))}><ArrowDown size={14} /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" title="Virar subnível do item acima" disabled={path[path.length - 1] === 0} onClick={() => setItems(l => indentNode(l, path))}><IndentIncrease size={14} /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" title="Subir um nível" disabled={depth === 0} onClick={() => setItems(l => outdentNode(l, path))}><IndentDecrease size={14} /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7 text-red-600" title="Excluir"
            onClick={() => {
              const extra = countAll(kids);
              if (confirm(`Excluir "${node.title || "item"}"${extra ? ` e ${extra} subnível(is)` : ""}?`)) setItems(l => removeNode(l, path));
            }}><Trash2 size={14} /></Button>
        </div>
        {expanded && (
          <div className="ml-8 space-y-2 rounded-md border border-dashed border-slate-300 p-2">
            <Textarea rows={3} value={node.content} placeholder="Conteúdo (opcional)" onChange={e => setItems(l => updateNode(l, path, { content: e.target.value }))} />
            <div className="flex flex-wrap items-center gap-2">
              <Input className="flex-1 min-w-[180px] h-8" value={node.image_url ?? ""} placeholder="URL da imagem (opcional)" onChange={e => setItems(l => updateNode(l, path, { image_url: e.target.value }))} />
              <label className="text-xs px-2 py-1 rounded border bg-white cursor-pointer">
                Enviar imagem
                <input type="file" accept="image/*" className="hidden" onChange={async e => {
                  const f = e.target.files?.[0]; if (!f) return;
                  const url = await upload(f); if (url) setItems(l => updateNode(l, path, { image_url: url }));
                }} />
              </label>
              <Input className="flex-1 min-w-[180px] h-8" value={node.video_url ?? ""} placeholder="Link do vídeo (opcional)" onChange={e => setItems(l => updateNode(l, path, { video_url: e.target.value }))} />
            </div>
            {node.image_url && <img src={node.image_url} alt="" className="h-16 rounded border" />}
          </div>
        )}
        {kids.map((k, i) => renderRow(k, [...path, i], `${number}.${i + 1}`))}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white text-slate-900">
        <DialogHeader><DialogTitle>🌿 Estrutura — {title}</DialogTitle></DialogHeader>
        <p className="text-xs text-slate-500">
          Use <CornerDownRight size={12} className="inline" /> para criar um subnível dentro do item, <Plus size={12} className="inline" /> para um item no mesmo nível
          e <IndentIncrease size={12} className="inline" /> / <IndentDecrease size={12} className="inline" /> para mudar o nível. Toque na seta para editar o conteúdo.
        </p>
        {items.length === 0 && <p className="text-sm italic text-slate-500">Nenhum subtópico ainda.</p>}
        <div className="space-y-1">
          {items.map((s, i) => renderRow(s, [i], `${i + 1}`))}
        </div>
        <div className="flex justify-between pt-2">
          <Button variant="outline" onClick={() => setItems(a => [...a, blank()])}>
            <Plus size={14} className="mr-1" /> Adicionar subtópico
          </Button>
          <Button onClick={save} disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const embed = (u: string) => {
  const m = u.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : u;
};

function ViewNode({ s, number, first }: { s: Subtopic; number: string; first: boolean }) {
  return (
    <details open={first} className="rounded-lg border border-violet-100 p-3">
      <summary className="cursor-pointer font-semibold text-violet-800">{number}. {s.title}</summary>
      {s.content && <p className="mt-2 whitespace-pre-line text-slate-800">{s.content}</p>}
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
    <section className="rounded-xl p-4 bg-white border border-violet-200 space-y-4">
      <h3 className="font-bold text-violet-900">🌿 Subtópicos</h3>
      {items.map((s, i) => <ViewNode key={s.id} s={s} number={`${i + 1}`} first={i === 0} />)}
    </section>
  );
}

export { flattenTree };
