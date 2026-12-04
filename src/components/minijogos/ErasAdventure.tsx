import { useGameState, useGameFinish } from "@/components/game/GameCheckpoint";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { QUESTION_COUNTS, coinsFor } from "@/lib/miniGames";
import { CHEMISTRY_ERAS, combinationQuestion, eraProduct, eraReady, type EraResource } from "@/lib/chemistryEras";
import { resourceThumbnails } from "@/game/render/adventureModels";
import { loadAvatar } from "@/lib/playerEconomy";
import { supabase } from "@/integrations/supabase/client";
import { HeroPortrait } from "@/components/game/HeroPortrait";
import AdventureWorld, { type AdventureAvatar, type AdventureDirection } from "./AdventureWorld";
import { ELEMENT_EXPLANATIONS, discoveryTimeline, resourceClues } from "@/lib/adventureDiscoveries";
import { Textarea } from "@/components/ui/textarea";
import PeriodicDiscoveries from "./PeriodicDiscoveries";
import { INITIAL_SURVIVAL, addBranches, applySurvivalAction, formatFuel, isNight, type SurvivalAction } from "@/game/sim/adventureSurvival";

const ZERO: AdventureDirection = { x: 0, z: 0 };

export default function ErasAdventure({ onFinish }: { onFinish: (right: number, wrong: number) => void }) {
  const finishGame = useGameFinish(onFinish);
  const [count, setCount] = useGameState("ErasAdventure.ErasAdventure.count", 5);
  const [combined, setCombined] = useGameState<string[]>("ErasAdventure.ErasAdventure.combined", []);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [avatar, setAvatar] = useState<AdventureAvatar & { generated_url?: string | null }>({});
  const [started, setStarted] = useGameState("ErasAdventure.ErasAdventure.started", false);
  const [loading, setLoading] = useState(false);
  const [eraIndex, setEraIndex] = useGameState("ErasAdventure.ErasAdventure.eraIndex", 0);
  const [collected, setCollected] = useGameState<Set<string>>("ErasAdventure.ErasAdventure.collected", new Set());
  const [direction, setDirection] = useState<AdventureDirection>(ZERO);
  const [discoveryOpen, setDiscoveryOpen] = useGameState("ErasAdventure.ErasAdventure.discoveryOpen", false);
  const [selected, setSelected] = useGameState<number | null>("ErasAdventure.ErasAdventure.selected", null);
  const [score, setScore] = useGameState("ErasAdventure.ErasAdventure.score", { right: 0, wrong: 0 });
  const [done, setDone] = useGameState("ErasAdventure.ErasAdventure.done", false);
  const [discovered, setDiscovered] = useGameState<string[]>("adventure.discoveries", []);
  const [position, setPosition] = useGameState<AdventureDirection>("adventure.position", ZERO);
  const [notes, setNotes] = useGameState("adventure.notes", "");
  const [showClues, setShowClues] = useGameState("adventure.showClues", false);
  const [survival, setSurvival] = useGameState("adventure.survival", INITIAL_SURVIVAL);
  const discoveryRef = useRef<HTMLDivElement>(null);
  const era = CHEMISTRY_ERAS[eraIndex];
  const question = combinationQuestion(era);
  const product = eraProduct(era);
  const joinedAll = era.resources.every((item) => combined.includes(item.id));

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const uid = data.session?.user.id;
      if (uid) loadAvatar(uid).then((saved) => { if (saved) setAvatar(saved); }).catch(() => {});
    });
  }, []);
  useEffect(() => {
    if (!started) return;
    const frame = requestAnimationFrame(() => setThumbs(resourceThumbnails(era.resources)));
    return () => cancelAnimationFrame(frame);
  }, [started, era]);
  useEffect(() => {
    if (done) finishGame(score.right, score.wrong);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);
  useEffect(() => {
    if (!discoveryOpen) return;
    const frame = requestAnimationFrame(() => {
      discoveryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [discoveryOpen, eraIndex]);

  function start() {
    setLoading(true);
    setEraIndex(0); setCollected(new Set()); setCombined([]); setScore({ right: 0, wrong: 0 });
    setPosition(ZERO); setDiscovered([]); setShowClues(false); setSurvival(INITIAL_SURVIVAL);
    setDone(false); setDiscoveryOpen(false); setSelected(null); setStarted(true); setLoading(false);
  }
  function join(resource: EraResource) {
    setCombined((current) => current.includes(resource.id) ? current : [...current, resource.id]);
  }
  function collect(resource: EraResource) {
    if (collected.has(resource.id)) return;
    const next = new Set(collected).add(resource.id);
    setCollected(next);
    const branches = resource.id === "galho" ? 3 : resource.id.startsWith("galho-extra-") ? 1 : 0;
    if (branches) {
      setSurvival((current) => ({ ...addBranches(current, branches), revision: current.revision + 1 }));
      toast.success(`🪵 +${branches} galho(s) guardado(s)`);
    } else {
      const total = era.resources.filter((item) => next.has(item.id)).length;
      toast.success(`${resource.icon} ${resource.name} coletado (${total}/${era.resources.length})`);
    }
    if (eraReady(era, next)) revealDiscovery();
  }
  function revealDiscovery() {
    setDiscovered((ids) => ids.includes(era.id) ? ids : [...ids, era.id]);
    if (era.id === "fogo") {
      setSurvival((current) => applySurvivalAction(current, "discover-fire"));
      toast.success("🔥 Você reuniu os materiais e acendeu a fogueira! Ela aquece e afasta predadores.");
    }
    setDiscoveryOpen(true);
  }
  function survivalAction(action: SurvivalAction) {
    if (action !== "discover-fire" && survival.wood < 1) {
      toast.error("Procure e colete um galho antes.");
      return;
    }
    setSurvival((current) => applySurvivalAction(current, action));
    toast.success(action === "feed-fire" ? "🔥 Galho adicionado: mais 1 minuto de fogueira." : "🔦 Tocha acesa por 1 minuto.");
  }
  function answer(index: number) {
    if (selected !== null) return;
    setSelected(index);
    const ok = index === question.answer;
    setScore((current) => ({ right: current.right + (ok ? 1 : 0), wrong: current.wrong + (ok ? 0 : 1) }));
  }
  function advance() {
    if (eraIndex + 1 >= count) { setDone(true); return; }
    setEraIndex((value) => value + 1); setCollected(new Set()); setCombined([]);
    setPosition(ZERO); setShowClues(false);
    setDiscoveryOpen(false); setSelected(null); setDirection(ZERO);
  }

  if (!started) return (
    <div className="space-y-4">
      <Card className="space-y-4 p-6 text-center">
        <div className="text-6xl">🗿</div>
        <h2 className="text-2xl font-black text-foreground">Aventura dos Elementos</h2>
        <p className="text-muted-foreground">Explore um mundo 3D com seu herói de corpo inteiro. Reúna os recursos, junte-os na bancada para fazer descobertas e avance cronologicamente da Pré-História ao núcleo atômico.</p>
        <p className="text-sm text-foreground">Use <b>WASD ou as setas</b>; no celular, use o controle em oito direções. Descubra o fogo, guarde galhos, acenda tochas e proteja-se dos predadores à noite.</p>
        <p className="text-sm font-semibold text-foreground">Quantas descobertas nesta jornada?</p>
        <div className="flex flex-wrap justify-center gap-2">{QUESTION_COUNTS.map((value) => <Button key={value} variant={count === value ? "default" : "outline"} onClick={() => setCount(value)}>{value}</Button>)}</div>
        <Button size="lg" disabled={loading} onClick={start}>{loading ? "Construindo o mundo…" : "Entrar na aventura"}</Button>
      </Card>
    </div>
  );

  if (done) return (
    <Card className="space-y-4 p-6 text-center">
      <div className="text-6xl">🏆</div>
      <h2 className="text-2xl font-black text-foreground">Jornada concluída!</h2>
      <p className="text-foreground">Você realizou {count} descobertas e chegou a <b>{era.name}</b>.</p>
      <p className="text-foreground">✅ {score.right} acertos · ❌ {score.wrong} erros · +{coinsFor(score.right, score.wrong)}⚛</p>
      <DiscoveryJournal ids={discovered} />
      <Button onClick={() => setStarted(false)}>Nova jornada</Button>
    </Card>
  );

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          {avatar.generated_url && <HeroPortrait src={avatar.generated_url} name="Seu herói" className="h-20 w-16 rounded-lg object-cover" />}
          <div><Badge>{eraIndex + 1}/{count}</Badge><h2 className="text-xl font-black text-foreground">{era.name}</h2><p className="text-sm text-muted-foreground">{era.period}</p></div>
        </div>
        <div className="text-right"><p className="text-sm font-bold text-primary">{era.element.symbol} · {era.element.name}</p><p className="text-xs text-muted-foreground">{era.element.when}</p></div>
      </Card>
      <PeriodicDiscoveries discoveredIds={discovered} />
      <Card className="space-y-3 p-3">
        <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-5">
          <div className="rounded-md bg-muted p-2"><b>{isNight(survival.worldTime) ? "🌙 Noite" : "🌞 Dia"}</b><p className="text-xs text-muted-foreground">O ciclo muda durante a exploração</p></div>
          <div className="rounded-md bg-muted p-2"><b>🪵 {survival.wood}/12</b><p className="text-xs text-muted-foreground">Galhos guardados</p></div>
          <div className="rounded-md bg-muted p-2"><b>🔥 {survival.fireFuel > 0 ? formatFuel(survival.fireFuel) : "Apagada"}</b><p className="text-xs text-muted-foreground">Fogueira</p></div>
          <div className="rounded-md bg-muted p-2"><b>🔦 {survival.torchLit ? formatFuel(survival.torchFuel) : "Apagada"}</b><p className="text-xs text-muted-foreground">Tocha</p></div>
          <div className="col-span-2 rounded-md bg-muted p-2 sm:col-span-1"><b>{survival.warm ? "🧡 Aquecido" : "🥶 Com frio"}</b><p className="text-xs text-muted-foreground">{survival.predatorThreat ? "Predadores próximos: busque a luz" : "A luz afasta predadores"}</p></div>
        </div>
        {survival.fireDiscovered && <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={survival.wood < 1 || survival.fireFuel >= 360} onClick={() => survivalAction("feed-fire")}>Adicionar galho à fogueira</Button><Button size="sm" variant="secondary" disabled={survival.wood < 1 || survival.torchLit} onClick={() => survivalAction("light-torch")}>{survival.torchLit ? "Tocha acesa" : "Acender tocha (1 galho)"}</Button></div>}
        {eraIndex === 0 && !survival.fireDiscovered && <p className="text-sm text-muted-foreground">Colete galhos, sílex e capim. Ao reunir tudo, seu personagem monta e acende a fogueira.</p>}
      </Card>
      <AdventureWorld era={era} eraIndex={eraIndex} avatar={avatar} direction={direction} paused={discoveryOpen} onCollect={collect} collectedIds={collected} position={position} onPosition={setPosition} survival={survival} onSurvival={setSurvival} />
      <div className="grid gap-4 md:grid-cols-[1fr_auto]">
        <Card className="p-4">
          <h3 className="font-bold text-foreground">Recursos para: {era.discovery}</h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {era.resources.map((resource) => <div key={resource.id} className={`flex items-center gap-2 rounded-md border p-2 text-sm ${collected.has(resource.id) ? "border-primary bg-primary/10 text-primary" : "border-border text-foreground"}`}><ResourceThumb resource={resource} src={thumbs[resource.id]} className={`h-12 w-12 ${collected.has(resource.id) ? "" : "opacity-60 grayscale"}`} /><span>{collected.has(resource.id) && "✅ "}{resource.name}</span></div>)}
          </div>
          <Button className="mt-3 w-full" disabled={discoveryOpen || !eraReady(era, collected)} onClick={revealDiscovery}>{discoveryOpen ? "Responda ao desafio para continuar" : eraReady(era, collected) ? `💡 Realizar: ${era.discovery}` : `Explore e colete ${era.resources.filter((item) => !collected.has(item.id)).length} recurso(s)`}</Button>
        </Card>
        <Card className="p-3 text-center">
          <p className="mb-2 text-xs font-semibold text-muted-foreground">Setas seguem a câmera</p>
          <div className="grid grid-cols-3 gap-1" aria-label="Controle de movimento em oito direções">
            <MoveButton label="↖" direction={{ x: -1, z: -1 }} setDirection={setDirection} /><MoveButton label="↑" direction={{ x: 0, z: -1 }} setDirection={setDirection} /><MoveButton label="↗" direction={{ x: 1, z: -1 }} setDirection={setDirection} />
            <MoveButton label="←" direction={{ x: -1, z: 0 }} setDirection={setDirection} /><Button type="button" variant="ghost" className="h-16 w-16" aria-label="Parar" onClick={() => setDirection(ZERO)}>●</Button><MoveButton label="→" direction={{ x: 1, z: 0 }} setDirection={setDirection} />
            <MoveButton label="↙" direction={{ x: -1, z: 1 }} setDirection={setDirection} /><MoveButton label="↓" direction={{ x: 0, z: 1 }} setDirection={setDirection} /><MoveButton label="↘" direction={{ x: 1, z: 1 }} setDirection={setDirection} />
          </div>
        </Card>
      </div>
      {discoveryOpen && (
        <Card ref={discoveryRef} role="region" aria-label="Desafio da descoberta" className="scroll-mt-4 space-y-4 border-primary p-5">
          <div><Badge>⚗️ Bancada de combinação</Badge><h3 className="mt-2 text-xl font-black text-foreground">Junte os recursos para: {era.discovery}</h3><p className="text-sm text-muted-foreground">{joinedAll ? "Tudo reunido! Descubra o que essa combinação produz." : "Toque em cada recurso para colocá-lo na bancada."}</p></div>
          <div className="grid gap-2 sm:grid-cols-3">
            {era.resources.map((resource) => {
              const inside = combined.includes(resource.id);
              return <Button key={resource.id} type="button" variant={inside ? "secondary" : "outline"} disabled={inside} aria-label={inside ? `${resource.name} na bancada` : `Juntar ${resource.name}`} className="h-auto flex-col gap-1 whitespace-normal py-3 disabled:opacity-100" onClick={() => join(resource)}>
                <ResourceThumb resource={resource} src={thumbs[resource.id]} className="h-24 w-24" />
                <span className="font-semibold">{resource.name}</span>
                <span className="text-xs text-muted-foreground">{inside ? "✅ Na bancada" : "Juntar"}</span>
              </Button>;
            })}
          </div>
          <div aria-label="Combinação" className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/50 p-3 text-center">
            {era.resources.map((resource, index) => <span key={resource.id} className="flex items-center gap-2">
              {index > 0 && <span className="text-2xl font-black text-muted-foreground">+</span>}
              {combined.includes(resource.id) ? <ResourceThumb resource={resource} src={thumbs[resource.id]} className="h-16 w-16" /> : <span className="flex h-16 w-16 items-center justify-center rounded-lg border-2 border-dashed border-border text-muted-foreground">?</span>}
            </span>)}
            <span className="text-2xl font-black text-primary">→</span>
            <span className="flex h-16 min-w-16 items-center justify-center rounded-lg bg-background px-3 text-3xl font-black text-primary">{selected !== null ? <span className="flex items-center gap-2">{product.icon}<span className="text-sm font-bold">{product.name}</span></span> : "❓"}</span>
          </div>
          {joinedAll && <>
            <h4 className="font-bold text-foreground">{question.question}</h4>
            <div className="grid gap-2 sm:grid-cols-2">
              {question.options.map((option, index) => {
                const variant = selected === null ? "outline" : index === question.answer ? "default" : index === selected ? "destructive" : "outline";
                return <Button key={option} variant={variant} disabled={selected !== null} className="h-auto whitespace-normal py-3" onClick={() => answer(index)}>{option}</Button>;
              })}
            </div>
          </>}
          {selected !== null && <div className="space-y-3" role="status">
            <p className={selected === question.answer ? "font-bold text-primary" : "font-bold text-destructive"}>{selected === question.answer ? "✅ Acertou! +4⚛" : `❌ Errou. Resposta: ${question.options[question.answer]}. +1⚛`}</p>
            <div><h3 className="text-lg font-black text-foreground">💡 Uma nova descoberta: {era.discovery}</h3><p className="text-sm text-muted-foreground">{question.why}</p></div>
            <section className="border-l-4 border-primary pl-4"><h4 className="font-bold text-primary">{era.element.symbol} · {era.element.name}</h4><p className="mt-1 text-sm text-foreground">{ELEMENT_EXPLANATIONS[era.element.symbol]}</p><p className="mt-2 text-xs text-muted-foreground">{era.element.when}</p></section>
            <Button onClick={advance}>{eraIndex + 1 >= count ? "Concluir jornada" : `Viajar para ${CHEMISTRY_ERAS[eraIndex + 1].name} →`}</Button>
          </div>}
        </Card>
      )}
      <section className="space-y-3 border-t border-border pt-4">
        <div className="flex items-center justify-between gap-2"><h3 className="font-bold text-foreground">🔎 Caderno de pistas</h3><Button variant="outline" onClick={() => setShowClues((value) => !value)}>{showClues ? "Recolher pistas" : "Ver pistas"}</Button></div>
        {showClues && <ul className="space-y-2 text-sm text-muted-foreground">{resourceClues(era, collected).map((clue) => <li key={clue}>{clue}</li>)}<li>💡 {era.description}</li></ul>}
        <Textarea aria-label="Minhas pistas e anotações" placeholder="Minhas pistas e anotações…" value={notes} onChange={(event) => setNotes(event.target.value)} />
      </section>
      <DiscoveryJournal ids={discovered} />
    </div>
  );
}

function DiscoveryJournal({ ids }: { ids: string[] }) {
  const timeline = discoveryTimeline(ids);
  return <section className="space-y-4 border-t border-border pt-4 text-left">
    <h3 className="text-lg font-bold text-foreground">📅 Linha do tempo das minhas descobertas <span className="text-sm font-normal text-muted-foreground">({timeline.length})</span></h3>
    {!timeline.length ? <p className="text-sm text-muted-foreground">Nenhuma descoberta ainda.</p> : <ol className="space-y-5 border-l-2 border-primary pl-4">{timeline.map((item) => <li key={item.id} className="space-y-1"><p className="text-xs font-semibold text-primary">{item.period} · {item.name}</p><h4 className="font-bold text-foreground">{item.discovery} · {item.element.symbol}</h4><p className="text-sm text-muted-foreground">{item.description}</p><details className="text-sm text-foreground"><summary className="cursor-pointer font-semibold">Sobre {item.element.name}</summary><p className="mt-2">{ELEMENT_EXPLANATIONS[item.element.symbol]}</p><p className="mt-1 text-xs text-muted-foreground">{item.element.when}</p></details></li>)}</ol>}
  </section>;
}

function MoveButton({ label, direction, setDirection }: { label: string; direction: AdventureDirection; setDirection: (value: AdventureDirection) => void }) {
  return <Button type="button" variant="secondary" className="h-16 w-16 touch-none p-0 text-xl" aria-label={`Mover ${label}`} onPointerDown={() => setDirection(direction)} onPointerUp={() => setDirection(ZERO)} onPointerCancel={() => setDirection(ZERO)} onPointerLeave={() => setDirection(ZERO)}>{label}</Button>;
}

function ResourceThumb({ resource, src, className = "" }: { resource: EraResource; src?: string; className?: string }) {
  return src
    ? <img src={src} alt={resource.name} className={`shrink-0 object-contain drop-shadow-md ${className}`} />
    : <span aria-hidden className={`flex shrink-0 items-center justify-center text-3xl ${className}`}>{resource.icon}</span>;
}
