import { createContext, useContext, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Save, RotateCcw, Cloud, CloudOff } from "lucide-react";
import { checkpointCacheKey, decodeCheckpoint, encodeCheckpoint } from "@/lib/gameCheckpoint";
import GameExperience from "./GameExperience";
import { ContinuousContext } from "./ContinuousRound";
import { earnExperience } from "@/lib/gameExperience";
import { resultReaction, showGameFeedback } from "@/lib/gameFeedback";

type Store = { values: Record<string, unknown>; write: (key: string, value: unknown) => void; retire: () => void };
const StoreContext = createContext<Store | null>(null);
const ScopeContext = createContext("");

export function GameScope({ id, children }: { id: string | number; children: ReactNode }) {
  const parent = useContext(ScopeContext);
  return <ScopeContext.Provider key={`${parent}/${id}`} value={`${parent}/${id}`}>{children}</ScopeContext.Provider>;
}

/** Load only a fresh selection; an existing snapshot must not claim new questions on remount. */
export function useGameLoad(name: string, deps: unknown[], ready: boolean, load: () => void | (() => void), resume?: () => void) {
  const store = useContext(StoreContext);
  const scope = useContext(ScopeContext);
  const signature = encodeCheckpoint(deps);
  useEffect(() => {
    const key = `${scope}/${name}.selection`;
    if (store?.values[key] === signature && ready) { resume?.(); return; }
    store?.write(key, signature);
    return load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, scope, store]);
}

export function useChangedEffect(effect: () => void, deps: unknown[]) {
  const signature = encodeCheckpoint(deps);
  const previous = useRef(signature);
  useEffect(() => {
    if (previous.current === signature) return;
    previous.current = signature;
    effect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
}

export function useHasGameValue(name: string) {
  const store = useContext(StoreContext);
  const scope = useContext(ScopeContext);
  const present = useRef(!!store && `${scope}/${name}` in store.values);
  return present.current;
}

/** Explicit names, not hook order, identify each saved value. Outside a game this is ordinary state. */
export function useGameState<T>(name: string, initial: T | (() => T)): [T, Dispatch<SetStateAction<T>>] {
  const store = useContext(StoreContext);
  const scope = useContext(ScopeContext);
  const key = `${scope}/${name}`;
  const [value, setValue] = useState<T>(() => store && key in store.values
    ? store.values[key] as T : typeof initial === "function" ? (initial as () => T)() : initial);
  const current = useRef(value);
  current.current = value;
  useEffect(() => { if (store && !(key in store.values)) store.write(key, current.current); }, [store, key]);
  const update: Dispatch<SetStateAction<T>> = (action) => {
    const next = typeof action === "function" ? (action as (prev: T) => T)(current.current) : action;
    current.current = next;
    store?.write(key, next);
    // A deliberate new round may earn a new reward; restoring a completed round may not.
    if ((name.endsWith(".done") || name.endsWith(".over")) && next === false) store?.write(`${scope}/reward-delivered`, false);
    setValue(next);
  };
  return [value, update];
}

/** Random decks and question snapshots retain their original ordering. */
export function useGameMemo<T>(name: string, factory: () => T, deps: unknown[]): T {
  const store = useContext(StoreContext);
  const scope = useContext(ScopeContext);
  const key = `${scope}/${name}`;
  const signature = encodeCheckpoint(deps);
  return useMemo(() => {
    const saved = store?.values[key] as { signature: string; value: T } | undefined;
    if (saved?.signature === signature) return saved.value;
    const value = factory();
    if (store) {
      store.values[key] = { signature, value };
      // Initial state effects flush this memo together with the rest of the snapshot.
    }
    return value;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, signature, store]);
}

export function useGameFinish<T extends unknown[]>(finish: (...args: T) => unknown, identity?: string | number) {
  const store = useContext(StoreContext);
  const scope = useContext(ScopeContext);
  const completed = useContext(ContinuousContext);
  return (...args: T) => {
    const key = `${scope}/reward-delivered${identity === undefined ? "" : `:${identity}`}`;
    if (store?.values[key]) { completed?.(); return; }
    store?.write(key, true);
    const eventKey = `${key}/xp-event`;
    const eventId = crypto.randomUUID();
    store?.write(eventKey, eventId);
    const result = finish(...args);
    const [right, wrong] = args;
    if (typeof right === "number" && typeof wrong === "number") {
      supabase.auth.getSession().then(({ data }) => earnExperience(data.session?.user.id ?? "guest", right * 4 + wrong, eventId, resultReaction(right, wrong)));
    } else showGameFeedback("phase");
    completed?.();
    return result;
  };
}

export default function GameCheckpoint({ gameKey, children }: { gameKey: string; children: ReactNode }) {
  const [owner, setOwner] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setOwner(data.session?.user.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setOwner(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  if (owner === undefined) return <p className="p-4 text-muted-foreground" role="status">Carregando partida…</p>;
  if (!owner) return <div className="space-y-3"><GameExperience /><p className="text-sm text-muted-foreground">Entre na sua conta para guardar a partida.</p>{children}</div>;
  return <OwnedCheckpoint key={`${owner}:${gameKey}`} owner={owner} gameKey={gameKey}>{children}</OwnedCheckpoint>;
}

function OwnedCheckpoint({ owner, gameKey, children }: { owner: string; gameKey: string; children: ReactNode }) {
  const [store, setStore] = useState<Store | null>(null);
  const [status, setStatus] = useState<"loading" | "saving" | "saved" | "error">("loading");
  const [version, setVersion] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);
  const saveRef = useRef<() => Promise<void>>(async () => {});
  useEffect(() => {
    let active = true;
    let retired = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let revision = 0;
    let savedRevision = 0;
    let queue = Promise.resolve();
    const cacheKey = checkpointCacheKey(owner, gameKey);
    const values: Record<string, unknown> = {};
    function cache() {
      try { localStorage.setItem(cacheKey, encodeCheckpoint({ values, updatedAt: new Date().toISOString() })); } catch { /* Cloud still saves when storage is unavailable. */ }
    }
    async function flush() {
      clearTimeout(timer);
      if (retired) return queue;
      const nextRevision = revision;
      const snapshot = JSON.parse(encodeCheckpoint(values));
      queue = queue.then(async () => {
        if (retired) return;
        const { error } = await supabase.from("game_checkpoints").upsert({ user_id: owner, game_key: gameKey, state: snapshot, updated_at: new Date().toISOString() });
        if (error) { if (active) setStatus("error"); return; }
        savedRevision = nextRevision;
        if (active && revision === nextRevision) setStatus("saved");
      }).catch(() => { if (active) setStatus("error"); });
      return queue;
    }
    saveRef.current = flush;
    const write = (key: string, value: unknown) => {
      if (retired) return;
      values[key] = value;
      revision++;
      cache();
      if (!active) { void flush(); return; }
      if (active) setStatus("saving");
      clearTimeout(timer);
      timer = setTimeout(() => void flush(), 400);
    };
    async function load() {
      let cached: { values: Record<string, unknown>; updatedAt: string } | undefined;
      try { const raw = localStorage.getItem(cacheKey); if (raw) cached = decodeCheckpoint(raw); } catch { /* Ignore damaged local snapshots. */ }
      const { data, error } = await supabase.from("game_checkpoints").select("state,updated_at").eq("user_id", owner).eq("game_key", gameKey).maybeSingle();
      if (!active) return;
      const localNewer = cached && (!data || cached.updatedAt > data.updated_at);
      Object.assign(values, localNewer ? cached.values : data ? decodeCheckpoint(encodeCheckpoint(data.state)) : {});
      setStore({ values, write, retire: () => { retired = true; clearTimeout(timer); } });
      setStatus(error ? "error" : "saved");
      if (localNewer) { revision++; void flush(); }
    }
    void load().catch(() => { if (active) setStatus("error"); });
    const onLeave = () => { if (revision !== savedRevision) { cache(); void flush(); } };
    window.addEventListener("pagehide", onLeave);
    return () => { active = false; clearTimeout(timer); window.removeEventListener("pagehide", onLeave); if (revision !== savedRevision) void flush(); };
  }, [owner, gameKey, version]);

  async function reset() {
    if (!store) return;
    // Flush old writes before replacing the snapshot so a delayed write cannot restore it.
    await saveRef.current();
    store.retire();
    const { error } = await supabase.from("game_checkpoints").upsert({ user_id: owner, game_key: gameKey, state: {}, updated_at: new Date().toISOString() });
    if (error) { setStore(null); setStatus("error"); setVersion((n) => n + 1); return; }
    localStorage.removeItem(checkpointCacheKey(owner, gameKey));
    setConfirmReset(false); setStore(null); setStatus("loading"); setVersion((n) => n + 1);
  }
  if (!store) return <div className="p-4" role="status"><p className="text-muted-foreground">{status === "error" ? "Não foi possível abrir sua partida." : "Carregando sua partida…"}</p>{status === "error" && <Button variant="outline" onClick={() => setVersion((n) => n + 1)}>Tentar novamente</Button>}</div>;
  return <StoreContext.Provider value={store}><ScopeContext.Provider value="partida">
    <GameExperience />
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
      <span className="flex items-center gap-2 text-xs text-muted-foreground" role="status">{status === "error" ? <CloudOff size={16} /> : <Cloud size={16} />}{status === "saving" ? "Salvando partida…" : status === "error" ? "Partida no aparelho; falta sincronizar" : "Partida salva"}</span>
      <div className="flex gap-2"><Button size="icon" variant="ghost" title="Salvar partida" aria-label="Salvar partida" onClick={() => void saveRef.current()}><Save size={16} /></Button><Button size="icon" variant="ghost" title="Nova partida" aria-label="Nova partida" onClick={() => setConfirmReset(true)}><RotateCcw size={16} /></Button></div>
    </div>
    {confirmReset && <div className="mb-4 flex flex-wrap items-center gap-3 border border-border bg-muted p-3 text-sm"><span>Começar de novo e substituir esta partida?</span><Button size="sm" onClick={() => void reset()}>Começar de novo</Button><Button size="sm" variant="outline" onClick={() => setConfirmReset(false)}>Cancelar</Button></div>}
    {children}
  </ScopeContext.Provider></StoreContext.Provider>;
}