import { useState } from "react";
import { Check, LockKeyhole, Wrench, BookOpen, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { elementInfo } from "@/lib/adventureProgress";
import { EQUIPMENT_MILESTONES, assemblyMatches, equipmentAvailable, missingEquipmentElements, type EquipmentMilestone } from "@/lib/adventureEquipment";

/** Ilustrações locais por objeto; não representam instruções de fabricação. */
function EquipmentDrawing({ item }: { item: EquipmentMilestone }) {
  const metal = "hsl(var(--world-metal))", wood = "hsl(var(--world-wood))", glass = "hsl(var(--world-water))", dark = "hsl(var(--foreground))", energy = "hsl(var(--primary))";
  const id = item.id;
  return <svg viewBox="0 0 280 150" role="img" aria-label={`Ilustração de ${item.name}`} className="h-36 w-full text-foreground" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="140" cy="133" rx="88" ry="6" fill="hsl(var(--muted))" stroke="none" />
    {id === "grafite" ? <g transform="rotate(-20 140 75)">
      <path d="M45 63h174v24H45Z" fill={wood}/><path d="M45 63h174v8H45Z" fill="hsl(var(--world-fire-core))"/><path d="M45 79h174v8H45Z" fill="hsl(var(--world-fire))"/>
      <path d="m219 63 35 12-35 12Z" fill="hsl(var(--world-skin))"/><path d="m243 71 11 4-11 4Z" fill={dark}/><path d="M29 63h16v24H29Z" fill={metal}/><path d="M19 63h10v24H19Z" fill="hsl(var(--destructive))"/>
      <path d="M62 75h107" stroke="hsl(var(--world-label))"/><path d="M45 63v24M35 63v24"/>
    </g> : id === "motor-cobre" ? <>
      <path d="M61 113h156l15 14H45Z" fill={metal}/><path d="M86 99v14m108-14v14" strokeWidth="8"/>
      <path d="M91 43h89q25 0 25 30t-25 30H91Z" fill={metal}/><ellipse cx="91" cy="73" rx="25" ry="30" fill="hsl(var(--muted))"/><circle cx="91" cy="73" r="15" fill={dark}/><path d="M91 73H43" stroke={metal} strokeWidth="10"/>
      {[115,125,135,145,155,165].map(x=><path key={x} d={`M${x} 47v52`} stroke={wood} strokeWidth="5"/>)}<path d="M160 43V29h25v14" fill={dark}/><path d="M183 30q36-17 47 7" stroke={energy}/>
    </> : id === "espelho-metalico" ? <><ellipse cx="140" cy="62" rx="46" ry="51" fill={wood}/><ellipse cx="140" cy="62" rx="38" ry="43" fill={metal}/><path d="m118 49 33-22m-34 42 47-31" stroke="hsl(var(--world-label))" strokeWidth="6"/><path d="M135 112v14h10v-14" fill={wood}/><path d="M109 130h62" strokeWidth="5"/></> : id === "lente-optica" ? <><circle cx="114" cy="63" r="42" fill={metal}/><circle cx="114" cy="63" r="34" fill={glass} fillOpacity="0.35"/><path d="m144 96 37 36" stroke={wood} strokeWidth="15"/><path d="m93 47 30-15m-37 31 27-15" stroke="hsl(var(--world-label))" strokeWidth="5"/></> : item.kind === "vessel" ? <>
      <path d="M105 20h34v38l30 58q6 12-8 12H78q-14 0-8-12l35-58Z" fill={glass} fillOpacity="0.18" stroke={metal}/><path d="M82 93h76l11 23q6 12-8 12H78q-14 0-8-12Z" fill={glass} fillOpacity="0.55"/><path d="M109 25v35l-22 43m47-72h-13m13 14h-10m23 40h-17" stroke="hsl(var(--world-label))" strokeWidth="3"/>
      {id === "borossilicato" && <><path d="M193 51h48v67q0 10-10 10h-28q-10 0-10-10Z" fill={glass} fillOpacity="0.18" stroke={metal}/><path d="M195 91h44v28h-44Z" fill={energy} fillOpacity="0.35"/><path d="M231 65h-12m12 12h-8"/></>}
    </> : item.kind === "solar" ? <>
      <path d="m72 23 135 12 28 75-169-10Z" fill={metal}/><path d="m78 29 123 11 23 63-150-9Z" fill="hsl(var(--world-sky))"/>
      {[0,1,2,3,4].map(n=><path key={n} d={`m${82+n*24} ${31+n*2} ${-3+n*2} 62`} stroke="hsl(var(--world-label))"/>)}<path d="m78 50 132 12M74 71l143 12" stroke="hsl(var(--world-label))"/><path d="m99 103-11 24m111-15 12 15M79 128h142" stroke={metal} strokeWidth="5"/>
      <circle cx="36" cy="32" r="13" fill="hsl(var(--world-fire-core))" stroke="hsl(var(--world-fire))"/><path d="M36 9V4m0 51v5M13 32H7m52 0h6M20 16l-5-5m37 37 5 5" stroke="hsl(var(--world-fire))"/>
    </> : id === "pilha-volta" ? <>
      {[0,1,2,3,4,5].map(n=><g key={n}><ellipse cx="140" cy={116-n*15} rx="36" ry="10" fill={n%2 ? wood : metal}/><path d={`M104 ${111-n*15}v5m72-5v5`} strokeWidth="3"/></g>)}<path d="M110 35q-27-30-47 4v54m97-66q32-20 46 7v59" stroke={energy} strokeWidth="3"/><circle cx="63" cy="96" r="5" fill={metal}/><circle cx="206" cy="96" r="5" fill={wood}/>
    </> : item.kind === "battery" ? <>
      <path d="M90 37h106v87H90Z" fill={metal}/><path d="M90 37h106v24H90Z" fill={dark}/><path d="M106 27h19v10h-19m55-10h19v10h-19" fill={wood}/><path d="M112 82h20m-10-10v20m32-10h20" stroke={energy} strokeWidth="4"/><path d="M101 112h83" stroke="hsl(var(--world-label))" strokeWidth="3"/>
    </> : id === "aco-inox" ? <><path d="M53 65q71-44 158-5l-36 19q-58-5-88 15Z" fill={metal}/><path d="m87 94-33 27q-14 7-19-3t7-14l29-25" fill={metal}/><path d="m87 68 99-4" stroke="hsl(var(--world-label))" strokeWidth="5"/></> : item.kind === "chip" ? <>
      {[0,1,2,3,4,5].map(n=><g key={n} stroke={metal} strokeWidth="5"><path d={`M${100+n*16} 32V19m0 96v15`}/><path d={`M82 ${44+n*12}H65m136 0h17`}/></g>)}<rect x="82" y="32" width="120" height="83" rx="5" fill={dark}/><rect x="100" y="48" width="84" height="51" rx="2" fill={metal}/><path d="M111 58h61v29h-61Zm10 10h42" stroke={energy}/>
      {id === "transistor-ge" && <path d="M109 96v-31l31-18 31 18v31" stroke={wood} strokeWidth="4"/>}
    </> : item.kind === "xray" ? <>
      {id === "curie-radiologia" ? <><path d="M40 81V53h109l35 28h49v34H40Z" fill={metal}/><path d="M154 60h-37v22h65Z" fill={glass}/><circle cx="74" cy="116" r="16" fill={dark}/><circle cx="203" cy="116" r="16" fill={dark}/><path d="M90 65v22m-11-11h22" stroke="hsl(var(--destructive))" strokeWidth="5"/><path d="M53 43h95" strokeWidth="5"/></> : <><path d="M59 121V24h66v13H75v84" fill={metal}/><rect x="112" y="26" width="42" height="31" rx="7" fill={metal}/><path d="m131 57 27 26m-14-26 28 20" stroke={energy} strokeDasharray="4 5"/><path d="M111 94h99v11h-99Z" fill={metal}/><path d="M125 105v21m68-21v21" strokeWidth="6"/><rect x="203" y="35" width="29" height="51" rx="3" fill={dark}/><path d="M218 86v43" stroke={metal} strokeWidth="5"/></>}
    </> : <>
      <path d="M140 35q-31-17-75-7v93q44-10 75 7 31-17 75-7V28q-44-10-75 7Z" fill="hsl(var(--background))" stroke={metal}/><path d="M140 35v93M81 77h40m-40 13h40m-40 13h32m40-26h40m-40 13h40m-40 13h32" stroke={metal}/>
      {id === "curie-descobertas" ? <><circle cx="101" cy="51" r="13" fill="hsl(var(--world-skin))"/><path d="M86 49q1-24 30-5l-4 6" fill={dark}/><path d="M81 71q20-24 40 0" fill={metal}/><circle cx="179" cy="55" r="17" stroke={energy}/><circle cx="179" cy="55" r="4" fill={energy}/></> : <><path d="M164 44h30m-30 12h30" stroke="hsl(var(--destructive))"/><path d="m89 63 10-19 10 19Z" fill="hsl(var(--world-fire-core))"/><path d="M99 49v5m0 5v1" stroke={dark}/></>}
    </>}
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
        <EquipmentDrawing item={item} />
        <h4 className="min-h-12 text-base font-bold text-foreground">{item.name}</h4>
        <div className="my-3 flex flex-wrap gap-1">{item.symbols.map((symbol) => <Badge key={symbol} variant={revealedElements.includes(symbol) ? "default" : "outline"}>{symbol}{revealedElements.includes(symbol) ? " ✓" : " 🔒"}</Badge>)}</div>
        <Button variant={done || !unlocked ? "outline" : "default"} className="mt-auto h-auto whitespace-normal py-2" onClick={() => open(item)}>{done ? "Rever descoberta" : !unlocked ? "Ver objetivo histórico" : item.kind === "history" ? "Estudar marco histórico" : "Montar modelo"}<ArrowRight className="h-4 w-4 shrink-0" /></Button>
      </article>;
    })}</div>
    <Dialog open={active !== null} onOpenChange={(openDialog) => { if (!openDialog) setActive(null); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        {active && <><DialogHeader><DialogTitle className="pr-6 leading-snug">{active.name}</DialogTitle></DialogHeader>
          <Badge className="w-fit" variant="secondary">{active.date} · Marco de aplicação</Badge>
          <EquipmentDrawing item={active} />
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