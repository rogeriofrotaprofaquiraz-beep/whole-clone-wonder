import { useState } from "react";
import { Check, LockKeyhole, Wrench, BookOpen, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { elementInfo } from "@/lib/adventureProgress";
import { EQUIPMENT_MILESTONES, assemblyMatches, equipmentAvailable, missingEquipmentElements, type EquipmentMilestone } from "@/lib/adventureEquipment";

/** Diagramas educativos, não desenhos de fabricação. */
function EquipmentDrawing({ kind, ready = false }: { kind: EquipmentMilestone["kind"]; ready?: boolean }) {
  return <svg viewBox="0 0 240 120" role="img" aria-label="Modelo conceitual do equipamento" className={`h-28 w-full ${ready ? "text-primary" : "text-muted-foreground"}`} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    {kind === "vessel" && <><path d="M103 16h34m-30 0v36L76 98q-5 9 6 9h76q11 0 6-9l-31-46V16" /><path d="M88 83h64" /><path d="M115 60h10m-19 13h19m-9-38h10" /><circle cx="112" cy="95" r="3" /><circle cx="133" cy="91" r="2" /></>}
    {kind === "solar" && <><circle cx="39" cy="25" r="11" /><path d="M39 6V2m-19 23h-6m44 0h6M24 10l-4-4m34 4 4-4m-4 34 4 4" /><path d="m80 24-23 69h139l-23-69Zm-7 46h115M80 47h100m-74-23L95 93m38-69v69m14-69 15 69m-38 0v19m-17 0h34" /></>}
    {kind === "xray" && <><rect x="32" y="18" width="53" height="28" rx="4" /><path d="M44 46v57m-12 0h45m-18-57 41 31m-32-31 37 24m-26-24 34 18" strokeDasharray="5 6" /><path d="M106 88h65m-58-12h50m-45 12v18m39-18v18" /><rect x="180" y="20" width="31" height="72" rx="3" /><path d="M195 92v14m-13 0h26" /></>}
    {kind === "chip" && <><rect x="78" y="22" width="84" height="76" rx="5" /><rect x="95" y="38" width="50" height="44" rx="3" /><path d="M95 10v12m16-12v12m17-12v12m17-12v12m-50 76v12m16-12v12m17-12v12m17-12v12M62 38h16m-16 16h16m-16 16h16m-16 16h16m84-48h16m-16 16h16m-16 16h16m-16 16h16M105 50h29v19h-29Z" /></>}
    {kind === "battery" && <><rect x="58" y="29" width="120" height="64" rx="5" /><path d="M178 48h10v24h-10m-84-27v34m-16-17h32m25-19h24" /><path d="M64 100h109m-95 7h29m27 0h29" /></>}
    {kind === "wire" && <><circle cx="120" cy="59" r="30" /><circle cx="120" cy="59" r="13" /><path d="M49 59h41m60 0h41M73 94h94m-29-7 10 7m-46-7-10 7m8-60 40 54m-43-45 43 37m-43-21 34 8" /></>}
    {kind === "history" && <><path d="M120 27q-29-17-66-7v75q37-10 66 7 29-17 66-7V20q-37-10-66 7Zm0 0v75M69 36h30m-30 16h30m-30 16h30m41-32h30m-30 16h30m-30 16h30" /></>}
  </svg>;
}

type Props = { revealedElements: string[]; completedIds: string[]; onComplete: (item: EquipmentMilestone, selected: string[]) => void };

export default function AdventureEquipment({ revealedElements, completedIds, onComplete }: Props) {
  const [view, setView] = useState("available");
  const [active, setActive] = useState<EquipmentMilestone | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [attempted, setAttempted] = useState(false);
  const available = EQUIPMENT_MILESTONES.filter((item) => equipmentAvailable(item, revealedElements) && !completedIds.includes(item.id));
  const completed = EQUIPMENT_MILESTONES.filter((item) => completedIds.includes(item.id));
  const visible = view === "timeline" ? EQUIPMENT_MILESTONES : view === "completed" ? completed : available;
  const activeDone = active ? completedIds.includes(active.id) : false;
  function open(item: EquipmentMilestone) { setActive(item); setSelected([]); setAttempted(false); }
  function assemble() {
    if (!active || !equipmentAvailable(active, revealedElements)) return;
    setAttempted(true);
    if (active.kind === "history" || assemblyMatches(active, selected)) onComplete(active, selected);
  }
  return <section className="space-y-4 border-y border-border py-5" aria-label="Objetivos dos elementos descobertos">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-xs font-bold uppercase text-primary">Objetivos dos elementos</p><h3 className="text-lg font-black text-foreground">Oficina de descobertas</h3></div>
      <Badge variant="outline">{completed.length}/{EQUIPMENT_MILESTONES.length} objetivos concluídos</Badge>
    </header>
    <Tabs value={view} onValueChange={setView}><TabsList className="flex h-auto w-full flex-wrap justify-start"><TabsTrigger value="available">Disponíveis · {available.length}</TabsTrigger><TabsTrigger value="completed">Concluídos · {completed.length}</TabsTrigger><TabsTrigger value="timeline">Linha do tempo</TabsTrigger></TabsList></Tabs>
    {visible.length === 0 && <p className="text-sm text-muted-foreground">{view === "completed" ? "Nenhum objetivo concluído ainda." : "Novos objetivos aguardam a descoberta dos seus elementos."}</p>}
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{visible.map((item) => {
      const done = completedIds.includes(item.id);
      const unlocked = equipmentAvailable(item, revealedElements);
      return <article key={item.id} className="flex min-w-0 flex-col rounded-lg border border-border p-3">
        <div className="flex items-center justify-between gap-2"><Badge variant="secondary">{item.date}</Badge>{done ? <Check className="h-4 w-4 text-primary" aria-label="Concluído" /> : !unlocked ? <LockKeyhole className="h-4 w-4 text-muted-foreground" aria-label="Elementos ainda não descobertos" /> : <Wrench className="h-4 w-4 text-primary" />}</div>
        <EquipmentDrawing kind={item.kind} ready={done} />
        <h4 className="min-h-12 text-base font-bold text-foreground">{item.name}</h4>
        <div className="my-3 flex flex-wrap gap-1">{item.symbols.map((symbol) => <Badge key={symbol} variant={revealedElements.includes(symbol) ? "default" : "outline"}>{symbol}{revealedElements.includes(symbol) ? " ✓" : " 🔒"}</Badge>)}</div>
        <Button variant={done || !unlocked ? "outline" : "default"} className="mt-auto h-auto whitespace-normal py-2" onClick={() => open(item)}>{done ? "Rever descoberta" : !unlocked ? "Ver objetivo histórico" : item.kind === "history" ? "Estudar marco histórico" : "Montar modelo"}<ArrowRight className="h-4 w-4 shrink-0" /></Button>
      </article>;
    })}</div>
    <Dialog open={active !== null} onOpenChange={(openDialog) => { if (!openDialog) setActive(null); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        {active && <><DialogHeader><DialogTitle className="pr-6 leading-snug">{active.name}</DialogTitle></DialogHeader>
          <Badge className="w-fit" variant="secondary">{active.date} · Marco de aplicação</Badge>
          <EquipmentDrawing kind={active.kind} ready={activeDone} />
          <p className="text-sm text-foreground">{active.history}</p>
          <div className="flex flex-wrap gap-1">{active.symbols.map((symbol) => <Badge key={symbol} variant={revealedElements.includes(symbol) ? "default" : "outline"}>{symbol} · {elementInfo(symbol)?.name ?? symbol} · {elementInfo(symbol)?.when}</Badge>)}</div>
          {!equipmentAvailable(active, revealedElements) && <p role="status" className="text-sm font-semibold text-muted-foreground">Faltam descobrir: {missingEquipmentElements(active, revealedElements).map((symbol) => elementInfo(symbol)?.name ?? symbol).join(", ")}.</p>}
          {active.kind !== "history" && !activeDone && equipmentAvailable(active, revealedElements) && <fieldset className="space-y-2"><legend className="mb-2 text-sm font-bold text-foreground">Componentes do modelo</legend>
            {[...active.parts, ...active.distractors].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")).map((entry) => <label key={entry.id} className="flex cursor-pointer items-start gap-3 rounded-md border border-border p-3 text-sm text-foreground"><Checkbox checked={selected.includes(entry.id)} onCheckedChange={(checked) => { setSelected((current) => checked === true ? [...current, entry.id] : current.filter((id) => id !== entry.id)); setAttempted(false); }} aria-label={entry.name} /><span>{entry.name}</span></label>)}
          </fieldset>}
          {attempted && !activeDone && active.kind !== "history" && <p role="alert" className="text-sm font-semibold text-destructive">Essa combinação não corresponde ao equipamento. Reveja os materiais e tente novamente.</p>}
          {activeDone ? <div role="status" className="space-y-2 border-l-2 border-primary pl-3"><p className="font-bold text-primary">{active.kind === "history" ? "Marco histórico estudado" : "Modelo montado"} ✓</p><p className="text-sm text-foreground">{active.result}</p>{active.parts.map((entry) => <p key={entry.id} className="text-xs text-muted-foreground"><b>{entry.name}:</b> {entry.role}</p>)}</div> : <Button disabled={!equipmentAvailable(active, revealedElements)} onClick={assemble} className="h-auto whitespace-normal py-3">{active.kind === "history" ? <BookOpen className="h-4 w-4" /> : <Wrench className="h-4 w-4" />}{active.kind === "history" ? "Registrar estudo histórico" : "Montar equipamento"}</Button>}
          <section className="space-y-3 border-t border-border pt-3"><h4 className="text-sm font-bold text-foreground">Variações e marcos importantes</h4><ol className="space-y-3">{active.variations.map((variation) => <li key={`${variation.date}-${variation.name}`} className="border-l-2 border-border pl-3"><p className="text-xs font-bold text-primary">{variation.date}</p><p className="text-sm font-bold text-foreground">{variation.name}</p><p className="text-xs text-muted-foreground">{variation.detail}</p></li>)}</ol></section>
          {active.source && <a className="text-xs text-primary underline" href={active.source.url} target="_blank" rel="noreferrer">{active.source.label}</a>}
        </>}
      </DialogContent>
    </Dialog>
  </section>;
}