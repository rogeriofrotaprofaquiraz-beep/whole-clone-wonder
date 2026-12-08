import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { GripVertical, FileText, ListChecks, Trash2 } from "lucide-react";
export default function SortableSlideItem({ id, title, image, activity, index, selected, onSelect, onRemove }: {
  id: string; title: string; image?: string; activity: boolean; index: number; selected: boolean; onSelect: () => void; onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  return <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`flex items-center gap-1 border rounded-md p-1 ${selected ? "border-primary bg-accent" : "border-border bg-background"}`}>
    <Button variant="ghost" size="icon" className="h-8 w-7 shrink-0 touch-none" aria-label={`Mover slide ${index + 1}`} title="Arrastar para reordenar" {...attributes} {...listeners}><GripVertical className="h-4 w-4"/></Button>
    <Button variant="ghost" className="h-auto min-h-20 flex-1 min-w-0 flex-col items-start gap-1 text-left whitespace-normal" onClick={onSelect} aria-label={`Selecionar slide ${index + 1}`} aria-pressed={selected}>
      <span className="flex gap-2 items-center text-xs text-muted-foreground">{activity ? <ListChecks className="h-4 w-4"/> : <FileText className="h-4 w-4"/>}{index + 1} · {activity ? "Questão" : "Slide"}</span>
      {image && <img src={image} alt="" className="w-full aspect-video object-contain rounded bg-muted"/>}
      <span className="text-sm line-clamp-2 break-words w-full">{title || "Sem título"}</span>
    </Button>
    <Button variant="ghost" size="icon" className="h-8 w-7 shrink-0 text-destructive" aria-label={`Excluir slide ${index + 1}`} title="Excluir do módulo" onClick={onRemove}><Trash2 className="h-4 w-4"/></Button>
  </div>;
}
