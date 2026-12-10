import { useGameState, useGameFinish } from "@/components/game/GameCheckpoint";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CHEMISTRY_ERAS, eraProduct, eraReady, type EraResource } from "@/lib/chemistryEras";
import { ERAS_PER_CYCLE, TOTAL_ELEMENTS, adventureRoundQuestion, elementInfo, revealElements, roundNumber, tableComplete } from "@/lib/adventureProgress";
import { resourceThumbnails } from "@/game/render/adventureModels";
import { loadAvatar } from "@/lib/playerEconomy";
import { supabase } from "@/integrations/supabase/client";
import { HeroPortrait } from "@/components/game/HeroPortrait";
import AdventureWorld, { type AdventureAvatar, type AdventureDirection } from "./AdventureWorld";
import { ELEMENT_EXPLANATIONS, discoveryTimeline, resourceClues } from "@/lib/adventureDiscoveries";
import { Textarea } from "@/components/ui/textarea";
import PeriodicDiscoveries from "./PeriodicDiscoveries";
import { INITIAL_SURVIVAL, addBranches, applySurvivalAction, formatFuel, isNight, type SurvivalAction } from "@/game/sim/adventureSurvival";
import { historicalOutfit, equippedId } from "@/lib/adventureOutfits";
import AdventureWardrobe from "./AdventureWardrobe";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import EraStoryCard from "./EraStoryCard";
import { ERA_TOOLS, eraTool, type EraTool } from "@/lib/eraStories";
import { consumedResourceId, eraExperiment, preparationHints, sequenceClues, sequenceFeedback, sequenceMatches, type SequenceAttempt } from "@/lib/eraExperiments";
import { earnExperience } from "@/lib/gameExperience";
import { showGameFeedback } from "@/lib/gameFeedback";
import AdventureTechnologyTree from "./AdventureTechnologyTree";
import { TECHNOLOGY_TREE, nextTechnology } from "@/lib/adventureTechnology";
import AdventureEquipment from "./AdventureEquipment";
import { completeEquipment } from "@/lib/adventureEquipment";

const ZERO: AdventureDirection = { x: 0, z: 0 };

export default function ErasAdventure({ onFinish }: { onFinish: (right: number, wrong: number) => void }) {
  const finishGame = useGameFinish(() => onFinish(0, 0));
  const [runId, setRunId] = useGameState<string | null>("adventure.runId", null);
  const [guestRun] = useGameState("adventure.xpJourney", () => crypto.randomUUID());
  const [earned, setEarned] = useGameState("adventure.earned", 0);
  const [admin, setAdmin] = useState(false);
  const [wallet, setWallet] = useState(0);
  const [unlocked, setUnlocked] = useState<string[]>([]);
  const [equipped, setEquipped] = useState<Record<string, unknown>>({});
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState<string | null>(null);
  const [resetSequence, setResetSequence] = useState(0);
  const [failedMix, setFailedMix] = useState(false);
  const [sooty, setSooty] = useState(false);
  const [rewardMessage, setRewardMessage] = useState<string | null>(null);
  const [experimentStep, setExperimentStep] = useGameState("ErasAdventure.ErasAdventure.experimentStep", 0);
  const [sequenceChecked, setSequenceChecked] = useGameState("ErasAdventure.ErasAdventure.sequenceChecked", false);
  const [experimentDone, setExperimentDone] = useGameState("ErasAdventure.ErasAdventure.experimentDone", false);
  const [sequenceMessage, setSequenceMessage] = useGameState<string | null>("ErasAdventure.ErasAdventure.sequenceMessage", null);
  const answerBusy = useRef(false);
  const migratedElements = useRef(false);
  const [cycle, setCycle] = useGameState("adventure.cycle", 0);
  const [elements, setElements] = useGameState<string[]>("adventure.elements", []);
  const [lastReveal, setLastReveal] = useGameState<string[]>("adventure.lastReveal", []);
  const [hasStone, setHasStone] = useGameState("adventure.hasStone", false);
  const [combined, setCombined] = useGameState<string[]>("ErasAdventure.ErasAdventure.combined", []);
  const [attempts, setAttempts] = useGameState<SequenceAttempt[]>("ErasAdventure.ErasAdventure.attempts", []);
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
  const [craftedTools, setCraftedTools] = useGameState<string[]>("adventure.tools", []);
  const [activeToolId, setActiveToolId] = useGameState<string | null>("adventure.activeTool", null);
  const [toolMessage, setToolMessage] = useState<string | null>(null);
  const [completedTechnologies, setCompletedTechnologies] = useGameState<string[]>("adventure.technologies", []);
  const [technologyRound, setTechnologyRound] = useGameState<number | null>("adventure.technologyRound", null);
  const [completedEquipment, setCompletedEquipment] = useGameState<string[]>("adventure.equipment", []);
  const discoveryRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const era = CHEMISTRY_ERAS[eraIndex];
  const experiment = eraExperiment(era);
  const hints = preparationHints(experiment, attempts);
  const question = adventureRoundQuestion(era, cycle);
  const round = roundNumber(cycle, eraIndex);
  const product = eraProduct(era);
  const tool = eraTool(era);
  const activeTool = Object.values(ERA_TOOLS).find((item) => item.id === activeToolId && craftedTools.includes(item.id)) ?? null;
  const joinedAll = era.resources.every((item) => combined.includes(item.id));
  const currentTechnology = nextTechnology(completedTechnologies);
  const technologyReady = completedTechnologies.length === TECHNOLOGY_TREE.length || technologyRound === round;

  async function refreshCharacter() {
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) return;
    const [saved, balance, role] = await Promise.all([loadAvatar(uid), supabase.from("player_wallet").select("coins").eq("user_id", uid).maybeSingle(), supabase.rpc("has_role", { _user_id: uid, _role: "admin" })]);
    setAdmin(!!role.data); setWallet(balance.data?.coins ?? 0);
    if (saved) {
      const eq = saved.equipped ?? {};
      setEquipped(eq); setUnlocked(saved.unlocked ?? []);
      const outfit = equippedId(eq.outfit) ?? saved.outfit;
      const accessory = equippedId(eq.accessory);
      setAvatar({ ...saved, outfit, accessories: [...(saved.accessories ?? []), ...(accessory ? [accessory] : [])] });
    }
  }
  useEffect(() => { void refreshCharacter().catch(() => {}); }, []);
  useEffect(() => {
    if (migratedElements.current) return;
    migratedElements.current = true;
    if (elements.length || !discovered.length) return;
    setElements([...new Set(CHEMISTRY_ERAS.filter((item) => discovered.includes(item.id)).map((item) => item.element.symbol))]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [discovered.length]);
  useEffect(() => {
    if (!started) return;
    const frame = requestAnimationFrame(() => setThumbs(resourceThumbnails(era.resources)));
    return () => cancelAnimationFrame(frame);
  }, [started, era]);
  useEffect(() => {
    if (done) finishGame();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);
  useEffect(() => {
    if (!discoveryOpen) return;
    const frame = requestAnimationFrame(() => {
      discoveryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [discoveryOpen, eraIndex]);
  useEffect(() => {
    if (!sequenceChecked || experimentDone) return;
    const frame = requestAnimationFrame(() => worldRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
    return () => cancelAnimationFrame(frame);
  }, [sequenceChecked, experimentDone, eraIndex]);

  function clearExperiment() {
    setFailedMix(false); setSooty(false);
    setCombined([]); setSequenceChecked(false); setExperimentStep(0); setExperimentDone(false); setSequenceMessage(null); setAttempts([]);
  }
  function scrollToWorld() {
    requestAnimationFrame(() => worldRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }

  async function start() {
    setLoading(true);
    const { data: session } = await supabase.auth.getSession();
    if (session.session) {
      const { data, error } = await supabase.rpc("start_adventure_run");
      if (error) { setLoading(false); toast.error(error.message); return; }
      setRunId(data);
    }
    setEraIndex(0); setCycle(0); setElements([]); setLastReveal([]); setHasStone(false);
    setCollected(new Set()); clearExperiment(); setScore({ right: 0, wrong: 0 }); setEarned(0); setRewardMessage(null);
    setPosition(ZERO); setDiscovered([]); setShowClues(false); setSurvival(INITIAL_SURVIVAL);
    setCraftedTools([]); setActiveToolId(null); setToolMessage(null);
    setCompletedTechnologies([]); setTechnologyRound(null);
    setCompletedEquipment([]);
    setDone(false); setDiscoveryOpen(false); setSelected(null); setStarted(true); setLoading(false);
  }
  function join(resource: EraResource) {
    if (sequenceChecked) return;
    setCombined((current) => current.includes(resource.id) ? current : [...current, resource.id]);
  }
  function testSequence() {
    if (!joinedAll || sequenceChecked) return;
    const attempt: SequenceAttempt = { resourceIds: [...combined], ...sequenceClues(experiment, combined) };
    setAttempts((current) => [...current, attempt]);
    if (!sequenceMatches(experiment, combined)) {
      const consumedId = consumedResourceId(experiment, combined);
      const consumed = era.resources.find((item) => item.id === consumedId);
      const hint = sequenceFeedback(experiment, combined);
      if (consumedId) {
        setCollected((current) => { const next = new Set(current); next.delete(consumedId); return next; });
      }
      setCombined([]); setSequenceChecked(false); setExperimentDone(false); setExperimentStep(0); setDiscoveryOpen(false);
      setSequenceMessage(`${hint} ${consumed?.name ?? "Um recurso"} foi consumido; colete-o novamente para tentar outra ordem.`);
      setResetSequence((value) => value + 1);
      setFailedMix(true); setSooty(true); setShowClues(true);
      toast.error(`Sequência incorreta: ${consumed?.name ?? "um recurso"} foi consumido. Colete-o novamente.`);
      showGameFeedback("retry", "Ainda não! Reúna o recurso e experimente outra ordem.");
      scrollToWorld();
      return;
    }
    setSooty(false); setSequenceMessage(null); setSequenceChecked(true); setExperimentStep(0); setExperimentDone(false);
    toast.success("Sequência correta! Agora realize as três etapas com seu personagem.");
    showGameFeedback("experiment");
    scrollToWorld();
  }
  function advanceExperiment() {
    if (!sequenceChecked || experimentDone) return;
    if (experimentStep < experiment.steps.length - 1) {
      setExperimentStep((value) => value + 1);
      return;
    }
    setExperimentDone(true);
    showGameFeedback("phase", "Experimento realizado! Que descoberta incrível!");
    requestAnimationFrame(() => discoveryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  function replayExperiment() {
    setExperimentStep(0); setExperimentDone(false);
    scrollToWorld();
  }
  function collect(resource: EraResource) {
    if (collected.has(resource.id)) return;
    const next = new Set(collected).add(resource.id);
    setCollected(next);
    const baseBranches = resource.id === "galho" ? 3 : resource.id.startsWith("galho-extra-") ? 1 : 0;
    const branches = baseBranches > 0 && activeToolId === "machado-cobre" ? baseBranches + 1 : baseBranches;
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
  function craftTool(item: EraTool) {
    setCraftedTools((current) => current.includes(item.id) ? current : [...current, item.id]);
    setActiveToolId(item.id);
    setToolMessage(`${item.icon} ${item.name} montada e equipada. ${item.description}`);
    toast.success(`${item.icon} ${item.name} montada! Agora use-a no cenário.`);
  }
  function useTool(item: EraTool) {
    if (!craftedTools.includes(item.id)) return;
    setActiveToolId(item.id);
    if (item.model === "torch") {
      if (survival.wood < 1) {
        toast.error("Você tem a tocha, mas precisa coletar um galho para acendê-la.");
        return;
      }
      if (survival.torchLit) {
        toast.info(`Sua tocha já está acesa por mais ${formatFuel(survival.torchFuel)}.`);
        return;
      }
      setSurvival((current) => applySurvivalAction(current, "light-torch"));
      toast.success("🔦 Tocha acesa por 1 minuto: a noite ficou iluminada e os predadores se afastaram.");
    } else {
      toast.success(`${item.icon} ${item.action}: ferramenta equipada no cenário.`);
    }
    setToolMessage(item.observation);
  }
  function survivalAction(action: SurvivalAction) {
    if (action === "light-torch") {
      if (!craftedTools.includes("tocha-galho")) craftTool(eraTool("fogo"));
      const torch = eraTool("fogo");
      setActiveToolId(torch.id);
      if (survival.wood < 1) {
        toast.error("Procure e colete um galho antes.");
        return;
      }
      setSurvival((current) => applySurvivalAction(current, "light-torch"));
      setToolMessage(torch.observation);
      toast.success("🔦 Tocha montada e acesa por 1 minuto.");
      return;
    }
    if (survival.wood < 1) {
      toast.error("Procure e colete um galho antes.");
      return;
    }
    setSurvival((current) => applySurvivalAction(current, action));
    toast.success("🔥 Galho adicionado: mais 1 minuto de fogueira.");
  }
  async function answer(index: number) {
    if (selected !== null || answerBusy.current) return;
    answerBusy.current = true;
    let currentRun = runId;
    if (!currentRun) {
      const { data: session } = await supabase.auth.getSession();
      if (session.session) {
        const { data, error } = await supabase.rpc("start_adventure_run");
        if (error) { answerBusy.current = false; toast.error(error.message); return; }
        currentRun = data; setRunId(data);
      }
    }
    if (currentRun) {
      const { data, error } = await supabase.rpc("answer_adventure_round", { _run: currentRun, _round: round, _answer: index });
      if (error) { answerBusy.current = false; toast.error(error.message); return; }
      const result = data as { credited: number; coins: number };
      setWallet(result.coins);
      setEarned(value => value + result.credited);
      setRewardMessage(result.credited === 0 ? "Esta era já foi premiada nesta jornada." : `+${result.credited}⚛ na carteira`);
      if (result.credited > 0) {
        const { data: session } = await supabase.auth.getSession();
        if (session.session) earnExperience(session.session.user.id, result.credited, `adventure:${currentRun}:${round}`);
      }
    }
    setSelected(index);
    const ok = index === question.answer;
    if (!currentRun) earnExperience("guest", ok ? 4 : 1, `adventure:${guestRun}:${round}`);
    setScore((current) => ({ right: current.right + (ok ? 1 : 0), wrong: current.wrong + (ok ? 0 : 1) }));
    const next = revealElements(elements, era, ok);
    if (!tableComplete(elements) && tableComplete(next)) toast.success("Parabéns! Os 118 elementos foram revelados. Sua aventura continua!");
    setLastReveal(next.filter((symbol) => !elements.includes(symbol)));
    setElements(next);
    answerBusy.current = false;
  }
  function developTechnology() {
    if (selected === null || technologyRound === round || !currentTechnology) return;
    setCompletedTechnologies((current) => current.includes(currentTechnology.id) ? current : [...current, currentTechnology.id]);
    setTechnologyRound(round);
    setToolMessage(null);
    toast.success(`${currentTechnology.icon} Tecnologia ${currentTechnology.name} desenvolvida! Próxima etapa liberada.`);
    showGameFeedback("phase", "Nova tecnologia desenvolvida! A civilização avançou.");
  }
  function resetEra(target: number) {
    if (!admin) return;
    setEraIndex(target); setCollected(new Set()); clearExperiment(); setLastReveal([]);
    setDiscoveryOpen(false); setSelected(null); setDone(false); setStarted(true); setDirection(ZERO); setPosition(ZERO);
    setRewardMessage(null); setResetSequence(v => v + 1); setResetTarget(null);
  }
  const wardrobe = <Dialog open={wardrobeOpen} onOpenChange={setWardrobeOpen}><DialogContent><DialogHeader><DialogTitle>Roupas e acessórios</DialogTitle></DialogHeader><AdventureWardrobe admin={admin} coins={wallet} unlocked={unlocked} equipped={equipped} onChange={refreshCharacter}/></DialogContent></Dialog>;
  const attemptBoard = attempts.length > 0 && <section aria-label="Tabuleiro de tentativas" className="mt-3 space-y-2 rounded-xl border border-border bg-card p-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h4 className="text-sm font-black text-foreground">🎯 Tabuleiro de tentativas</h4>
      <p className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-full bg-foreground" aria-hidden />lugar certo</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-full border-2 border-foreground bg-background" aria-hidden />outra posição</span>
      </p>
    </div>
    <ol className="space-y-1">
      {attempts.map((attempt, index) => {
        const names = attempt.resourceIds.map((id) => era.resources.find((item) => item.id === id)?.name ?? id);
        const pins = [...Array(attempt.exact).fill("exact"), ...Array(attempt.misplaced).fill("misplaced")];
        while (pins.length < experiment.steps.length) pins.push("empty");
        return <li key={index} aria-label={`Tentativa ${index + 1}: ${names.join(", ")}. ${attempt.exact} no lugar certo e ${attempt.misplaced} em outra posição`} className="flex items-center gap-2 rounded-lg bg-muted/50 px-2 py-1">
          <span className="w-6 text-xs font-bold text-muted-foreground">{index + 1}</span>
          <span className="flex flex-1 flex-wrap items-center gap-1">
            {attempt.resourceIds.map((id, slot) => {
              const resource = era.resources.find((item) => item.id === id);
              return resource ? <ResourceThumb key={slot} resource={resource} src={thumbs[resource.id]} className="h-10 w-10" /> : null;
            })}
          </span>
          <span className="grid grid-cols-2 gap-1" aria-hidden>
            {pins.map((pin, slot) => <span key={slot} className={`h-3 w-3 rounded-full ${pin === "exact" ? "bg-foreground" : pin === "misplaced" ? "border-2 border-foreground bg-background" : "bg-border"}`} />)}
          </span>
        </li>;
      })}
    </ol>
  </section>;
  const adminControls = admin && <section className="flex flex-wrap gap-2 items-center border-y border-border py-3" aria-label="Controle do administrador"><Button variant="outline" onClick={() => setResetTarget(String(eraIndex))}>Reiniciar fase atual</Button><Select onValueChange={setResetTarget}><SelectTrigger className="w-60" aria-label="Reiniciar em outra era"><SelectValue placeholder="Reiniciar em outra era"/></SelectTrigger><SelectContent>{CHEMISTRY_ERAS.map((e,i) => <SelectItem key={e.id} value={String(i)}>{i+1}. {e.name}</SelectItem>)}</SelectContent></Select><Dialog open={resetTarget !== null} onOpenChange={open => { if (!open) setResetTarget(null); }}><DialogContent><DialogHeader><DialogTitle>Reiniciar {CHEMISTRY_ERAS[Number(resetTarget)]?.name}?</DialogTitle></DialogHeader><p>Os recursos desta fase serão limpos. As roupas, os Átomos e as descobertas serão mantidos.</p><Button onClick={() => resetEra(Number(resetTarget))}>Confirmar reinício</Button></DialogContent></Dialog></section>;
  function pickStone() {
    setHasStone(true);
    toast.success("✋🪨 Você pegou uma pedra de mão! Chegue perto de pedras e minérios e golpeie (E) para garimpar.");
  }
  function chopTree(branches: number) {
    setSurvival((current) => ({ ...addBranches(current, branches), revision: current.revision + 1 }));
    toast.success(`🌳 A árvore caiu! +${branches} galhos guardados.`);
  }
  function advance() {
    if (!technologyReady) return;
    showGameFeedback("welcome", "Uma nova era, novas descobertas!");
    setDone(false);
    if (eraIndex + 1 >= ERAS_PER_CYCLE) {
      setCycle((value) => value + 1); setEraIndex(0);
      toast.success(`🔁 Ciclo ${cycle + 2}: as eras recomeçam com perguntas mais difíceis e garimpo mais demorado.`);
    } else setEraIndex((value) => value + 1);
    setLastReveal([]); setCollected(new Set()); clearExperiment();
    setPosition(ZERO); setShowClues(false);
    setDiscoveryOpen(false); setSelected(null); setDirection(ZERO); setToolMessage(null);
  }

  if (!started) return (
    <div className="space-y-4">
      <Card className="space-y-4 p-6 text-center">
        <div className="text-6xl">🗿</div>
        <h2 className="text-2xl font-black text-foreground">Aventura dos Elementos</h2>
        <p className="text-muted-foreground">Explore um mundo 3D com seu herói de corpo inteiro. Reúna os recursos, descubra a ordem do preparo e realize cada etapa na bancada antes de avançar da Pré-História ao núcleo atômico.</p>
        <p className="text-sm text-foreground">Use <b>WASD ou as setas</b>; no celular, use o controle em oito direções. Descubra o fogo, guarde galhos, acenda tochas e proteja-se dos predadores à noite.</p>
        <p className="text-sm text-foreground">As rodadas não têm limite: revele os <b>{TOTAL_ELEMENTS} elementos</b> e continue explorando novos ciclos. Depois da última era, tudo recomeça com perguntas mais difíceis. Seu progresso fica salvo e você continua de onde parou.</p>
        <p className="text-sm text-muted-foreground">Na Pré-História, pegue primeiro uma <b>pedra de mão</b> para garimpar sílex e minérios, como faziam os primeiros humanos.</p>
        <Button size="lg" disabled={loading} onClick={start}>{loading ? "Construindo o mundo…" : "Entrar na aventura"}</Button>
      </Card>
    </div>
  );

  if (done) return (
    <Card className="space-y-4 p-6 text-center">
      <div className="text-6xl">🏆</div>
      <h2 className="text-2xl font-black text-foreground">Jornada concluída!</h2>
      <p className="text-foreground">{tableComplete(elements) ? <>Você revelou os {TOTAL_ELEMENTS} elementos da tabela periódica em {round + 1} rodadas!</> : <>Você chegou a <b>{era.name}</b> e revelou {elements.length} de {TOTAL_ELEMENTS} elementos.</>}</p>
      <p className="text-foreground">✅ {score.right} acertos · ❌ {score.wrong} erros · {earned}⚛ recebidos</p>
      <DiscoveryJournal ids={discovered} />
      <Button onClick={advance}>Continuar a aventura</Button>
      <Button variant={tableComplete(elements) ? "default" : "outline"} onClick={() => setStarted(false)}>Nova jornada</Button>
      {adminControls}
      <Button variant="outline" onClick={() => setWardrobeOpen(true)}>Personalizar personagem</Button>{wardrobe}
    </Card>
  );

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          {avatar.generated_url && <HeroPortrait src={avatar.generated_url} name="Seu herói" className="h-20 w-16 rounded-lg object-cover" />}
          <div><div className="flex flex-wrap gap-1"><Badge>Rodada {round + 1}</Badge><Badge variant={cycle > 0 ? "destructive" : "secondary"}>Ciclo {cycle + 1}{cycle > 0 ? " · difícil" : ""}</Badge><Badge variant="outline">{elements.length}/{TOTAL_ELEMENTS} elementos</Badge></div><h2 className="text-xl font-black text-foreground">{era.name}</h2><p className="text-sm text-muted-foreground">{era.period}</p></div>
        </div>
        <div className="text-right"><p className="text-sm font-bold text-primary">{era.element.symbol} · {era.element.name}</p><p className="text-xs text-muted-foreground">{era.element.when}</p></div>
      </Card>
      <PeriodicDiscoveries symbols={elements} />
      <div className="flex flex-wrap justify-between gap-2 items-center"><span className="text-sm text-muted-foreground">{historicalOutfit(eraIndex).label}</span><Button variant="outline" onClick={() => setWardrobeOpen(true)}>Personalizar personagem · {admin ? "∞" : wallet}⚛</Button></div>
      {wardrobe}{adminControls}
      <EraStoryCard era={era} />
      <AdventureTechnologyTree completedIds={completedTechnologies} revealedElements={elements} canDevelop={selected !== null} developedThisRound={technologyRound === round} onDevelop={developTechnology} />
      <AdventureEquipment revealedElements={elements} completedIds={completedEquipment} onComplete={(item, parts) => setCompletedEquipment((current) => completeEquipment(current, item, elements, parts))} />
      <Card className="space-y-3 p-3">
        <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-5">
          <div className="rounded-md bg-muted p-2"><b>{isNight(survival.worldTime) ? "🌙 Noite" : "🌞 Dia"}</b><p className="text-xs text-muted-foreground">O ciclo muda durante a exploração</p></div>
          <div className="rounded-md bg-muted p-2"><b>🪵 {survival.wood}/12</b><p className="text-xs text-muted-foreground">Galhos guardados</p></div>
          <div className="rounded-md bg-muted p-2"><b>🔥 {survival.fireFuel > 0 ? formatFuel(survival.fireFuel) : "Apagada"}</b><p className="text-xs text-muted-foreground">Fogueira</p></div>
          <div className="rounded-md bg-muted p-2"><b>🔦 {survival.torchLit ? formatFuel(survival.torchFuel) : "Apagada"}</b><p className="text-xs text-muted-foreground">Tocha</p></div>
          <div className="col-span-2 rounded-md bg-muted p-2 sm:col-span-1"><b>{survival.warm ? "🧡 Aquecido" : "🥶 Com frio"}</b><p className="text-xs text-muted-foreground">{survival.predatorThreat ? "Predadores próximos: busque a luz" : "A luz afasta predadores"}</p></div>
        </div>
        {survival.fireDiscovered && <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={survival.wood < 1 || survival.fireFuel >= 360} onClick={() => survivalAction("feed-fire")}>Adicionar galho à fogueira</Button><Button size="sm" variant="secondary" disabled={survival.wood < 1 || survival.torchLit} onClick={() => survivalAction("light-torch")}>{survival.torchLit ? `Tocha acesa · ${formatFuel(survival.torchFuel)}` : craftedTools.includes("tocha-galho") ? "Acender tocha (1 galho)" : "Montar e acender tocha (1 galho)"}</Button></div>}
        {eraIndex === 0 && !survival.fireDiscovered && <p className="text-sm text-muted-foreground">{hasStone ? "Com a pedra de mão, golpeie o sílex (tecla E ou botão Golpear) até soltá-lo. Colete também galhos e capim. Ao reunir tudo, monte a fogueira." : "Primeiro pegue a pedra de mão perto da fogueira: sem ela não dá para garimpar o sílex. Depois colete galhos e capim."}</p>}
      </Card>
      {craftedTools.length > 0 && <Card className="space-y-3 p-4" aria-label="Ferramentas montadas">
        <div><h3 className="font-bold text-foreground">🛠️ Ferramentas montadas</h3><p className="text-sm text-muted-foreground">Escolha uma ferramenta para equipar e usar no cenário.</p></div>
        <div className="flex flex-wrap gap-2">{craftedTools.map((id) => {
          const item = Object.values(ERA_TOOLS).find((candidate) => candidate.id === id);
          if (!item) return null;
          return <Button key={id} size="sm" variant={activeToolId === id ? "default" : "outline"} disabled={item.model === "torch" && (survival.wood < 1 || survival.torchLit)} onClick={() => useTool(item)}>{item.icon} {activeToolId === id ? "Equipada: " : "Usar: "}{item.name}</Button>;
        })}</div>
        {activeTool && <p className="text-sm text-foreground"><b>Na mão do personagem:</b> {activeTool.icon} {activeTool.name}</p>}
        {toolMessage && activeToolId !== tool.id && <p role="status" className="rounded-md bg-muted p-3 text-sm text-muted-foreground">{toolMessage}</p>}
      </Card>}
      <div ref={worldRef} className="scroll-mt-4">
        <AdventureWorld
          key={`${eraIndex}:${resetSequence}`}
          era={era}
          eraIndex={eraIndex}
          cycle={cycle}
          hasStone={hasStone}
          onPickStone={pickStone}
          onChop={chopTree}
          avatar={avatar}
          direction={direction}
          paused={discoveryOpen || failedMix}
          failedMix={failedMix}
          sooty={sooty}
          onReturnToCollection={() => setFailedMix(false)}
          onCollect={collect}
          collectedIds={collected}
          position={position}
          onPosition={setPosition}
          survival={survival}
          onSurvival={setSurvival}
          activeTool={activeTool}
          demonstration={sequenceChecked && !experimentDone ? {
            step: experimentStep,
            total: experiment.steps.length,
            action: experiment.steps[experimentStep].action,
            observation: experiment.steps[experimentStep].observation,
            resourceIds: experiment.steps.map((entry) => entry.resourceId),
            effect: experiment.effect,
            product,
            onAdvance: advanceExperiment,
          } : null}
        />
      </div>
      <div className="grid gap-4 md:grid-cols-[1fr_auto]">
        <Card className="p-4">
          <h3 className="font-bold text-foreground">Recursos para: {era.discovery}</h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {era.resources.map((resource) => <div key={resource.id} className={`flex items-center gap-2 rounded-md border p-2 text-sm ${collected.has(resource.id) ? "border-primary bg-primary/10 text-primary" : "border-border text-foreground"}`}><ResourceThumb resource={resource} src={thumbs[resource.id]} className={`h-12 w-12 ${collected.has(resource.id) ? "" : "opacity-60 grayscale"}`} /><span>{collected.has(resource.id) && "✅ "}{resource.name}</span></div>)}
          </div>
          {sequenceMessage && <p role="alert" className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-foreground">{sequenceMessage}</p>}
          {hints.length > 0 && <section aria-label="Pistas de preparo" className="mt-3 border-l-2 border-primary pl-3"><h4 className="text-sm font-bold text-primary">💡 Pistas de preparo</h4><ul className="mt-1 space-y-1 text-sm text-foreground">{hints.map(hint => <li key={hint}>{hint}</li>)}</ul></section>}
          {!discoveryOpen && attemptBoard}
          <Button className="mt-3 w-full" disabled={discoveryOpen || !eraReady(era, collected)} onClick={revealDiscovery}>{discoveryOpen ? "Conclua o experimento para continuar" : eraReady(era, collected) ? `🧪 Preparar experimento: ${era.discovery}` : `Explore e colete ${era.resources.filter((item) => !collected.has(item.id)).length} recurso(s)`}</Button>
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
          <div><Badge>🧪 Experimento interativo</Badge><h3 className="mt-2 text-xl font-black text-foreground">Descubra a sequência: {era.discovery}</h3><p className="text-sm text-muted-foreground">{sequenceChecked ? "Sequência confirmada. Realize as ações na bancada 3D e observe cada transformação." : joinedAll ? "Os três recursos estão na bancada. Teste a ordem escolhida." : "Toque nos recursos na ordem em que eles devem ser usados. Uma sequência incorreta consome um recurso."}</p></div>
          <div className="grid gap-2 sm:grid-cols-3">
            {era.resources.map((resource) => {
              const inside = combined.includes(resource.id);
              return <Button key={resource.id} type="button" variant={inside ? "secondary" : "outline"} disabled={inside || sequenceChecked} aria-label={inside ? `${resource.name} na bancada` : `Juntar ${resource.name}`} className="h-auto flex-col gap-1 whitespace-normal py-3 disabled:opacity-100" onClick={() => join(resource)}>
                <ResourceThumb resource={resource} src={thumbs[resource.id]} className="h-24 w-24" />
                <span className="font-semibold">{resource.name}</span>
                <span className="text-xs text-muted-foreground">{inside ? "✅ Na bancada" : "Juntar"}</span>
              </Button>;
            })}
          </div>
          <div aria-label="Sequência da mistura" className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/50 p-3 text-center">
            {experiment.steps.map((entry, index) => {
              const resource = era.resources.find((item) => item.id === combined[index]);
              return <span key={entry.resourceId} className="flex items-center gap-2">
                {index > 0 && <span className="text-2xl font-black text-muted-foreground">→</span>}
                <span className="flex min-w-20 flex-col items-center gap-1">
                  <span className="text-xs font-bold text-muted-foreground">Etapa {index + 1}</span>
                  {resource ? <><ResourceThumb resource={resource} src={thumbs[resource.id]} className="h-16 w-16" /><span className="max-w-28 text-xs font-semibold text-foreground">{resource.name}</span></> : <span className="flex h-16 w-16 items-center justify-center rounded-lg border-2 border-dashed border-border text-muted-foreground">?</span>}
                </span>
              </span>;
            })}
            <span className="text-2xl font-black text-primary">→</span>
            <span className="flex h-16 min-w-16 items-center justify-center rounded-lg bg-background px-3 text-3xl font-black text-primary">{selected !== null ? <span className="flex items-center gap-2">{product.icon}<span className="text-sm font-bold">{product.name}</span></span> : "❓"}</span>
          </div>
          {attemptBoard}
          {hints.length > 0 && <section aria-label="Pistas da sequência" className="border-l-2 border-primary pl-3"><h4 className="text-sm font-bold text-primary">💡 Pistas de preparo</h4>{hints.map(hint => <p key={hint} className="mt-1 text-sm text-foreground">{hint}</p>)}</section>}
          {combined.length > 0 && !sequenceChecked && <div className="flex flex-wrap justify-center gap-2"><Button variant="ghost" size="sm" onClick={() => setCombined([])}>Limpar e escolher outra ordem</Button></div>}
          {joinedAll && !sequenceChecked && <Button className="w-full" onClick={testSequence}>Testar esta sequência na bancada</Button>}
          {sequenceChecked && !experimentDone && <div className="space-y-3 rounded-lg border border-primary bg-primary/10 p-4" role="status">
            <p className="font-bold text-primary">✅ Ordem correta! Demonstração na etapa {experimentStep + 1} de {experiment.steps.length}.</p>
            <p className="text-sm text-foreground"><b>{experiment.steps[experimentStep].action}:</b> {experiment.steps[experimentStep].observation}</p>
            <Button variant="outline" onClick={scrollToWorld}>Ver o personagem na bancada 3D</Button>
          </div>}
          {experimentDone && <>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted p-3"><p className="text-sm font-semibold text-foreground">🔬 Demonstração concluída. Agora registre sua conclusão.</p><Button size="sm" variant="ghost" onClick={replayExperiment}>Assistir novamente</Button></div>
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
            {rewardMessage && <p className="text-sm text-muted-foreground">{rewardMessage}</p>}
            {lastReveal.length > 0 && <section aria-label="Elementos revelados" className="rounded-lg border border-primary/40 bg-primary/5 p-3">
              <p className="text-sm font-bold text-foreground">🧩 Novos elementos na sua tabela ({elements.length}/{TOTAL_ELEMENTS}):</p>
              <ul className="mt-2 flex flex-wrap gap-2">{lastReveal.map((symbol) => { const info = elementInfo(symbol); return <li key={symbol} className="rounded-md bg-background px-2 py-1 text-sm"><b className="text-primary">{symbol}</b> {info?.name} <span className="text-xs text-muted-foreground">({info?.when})</span></li>; })}</ul>
            </section>}
            <div><h3 className="text-lg font-black text-foreground">💡 Uma nova descoberta: {era.discovery}</h3><p className="text-sm text-muted-foreground">{question.why}</p></div>
            <section className="space-y-2 rounded-lg border border-primary/40 bg-primary/5 p-4" aria-label="Explicação do experimento">
              <Badge variant="outline">{experiment.classification}</Badge>
              <p className="font-mono text-sm font-bold text-foreground">{experiment.equation}</p>
              <p className="text-sm text-muted-foreground">{experiment.learning}</p>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-foreground">{experiment.steps.map((entry) => <li key={entry.resourceId}><b>{entry.action}:</b> {entry.observation}</li>)}</ol>
            </section>
            <section className="border-l-4 border-primary pl-4"><h4 className="font-bold text-primary">{era.element.symbol} · {era.element.name}</h4><p className="mt-1 text-sm text-foreground">{ELEMENT_EXPLANATIONS[era.element.symbol]}</p><p className="mt-2 text-xs text-muted-foreground">{era.element.when}</p></section>
            <section className="space-y-3 rounded-lg border border-border bg-muted/40 p-4" aria-label="Oficina da descoberta">
              <div><h4 className="font-bold text-foreground">{tool.icon} Monte e use: {tool.name}</h4><p className="mt-1 text-sm text-muted-foreground">{tool.description}</p></div>
              {craftedTools.includes(tool.id) ? <Button variant="secondary" disabled={tool.model === "torch" && (survival.wood < 1 || survival.torchLit)} onClick={() => useTool(tool)}>{survival.torchLit && tool.model === "torch" ? `Tocha acesa · ${formatFuel(survival.torchFuel)}` : `${tool.action} no cenário`}</Button> : <Button variant="secondary" onClick={() => craftTool(tool)}>Montar {tool.name}</Button>}
              {activeToolId === tool.id && toolMessage && <p role="status" className="text-sm text-foreground">{toolMessage}</p>}
            </section>
            <Button disabled={!technologyReady} onClick={advance}>{!technologyReady ? "Desenvolva a tecnologia desta rodada para viajar" : eraIndex + 1 >= ERAS_PER_CYCLE ? `Recomeçar as eras · Ciclo ${cycle + 2} (mais difícil) →` : `Viajar para ${CHEMISTRY_ERAS[eraIndex + 1].name} →`}</Button>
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
