import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { raceGameUrl, raceStandings, useRace } from "@/lib/teamRaces";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Check, X, Trophy, Play, Users } from "lucide-react";
import { toast } from "sonner";

export default function TeamRaceBoard({ id, compact = false }: { id: string; compact?: boolean }) {
  const query = useRace(id);
  const user = useQuery({ queryKey: ["race-user"], queryFn: async () => (await supabase.auth.getUser()).data.user?.id ?? null });
  const [objective, setObjective] = useState<number | null>(null);
  const [evidence, setEvidence] = useState("");
  const [busy, setBusy] = useState(false);
  async function action(kind: string, index?: number, player?: string) {
    setBusy(true);
    const { error } = await supabase.rpc("team_race_action", { _race: id, _action: kind, _objective: index ?? null, _evidence: kind === "claim" ? evidence : null, _player: player ?? null });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    if (kind === "claim") { setObjective(null); setEvidence(""); toast.success("Resultado enviado ao professor"); }
    await query.refetch();
  }
  if (query.isLoading) return <p role="status">Carregando disputa…</p>;
  if (!query.data) return <div role="alert" className="text-destructive">Disputa indisponível para sua conta. <Button variant="outline" onClick={() => void query.refetch()}>Tentar novamente</Button></div>;
  const { race, players, claims } = query.data;
  const teacher = race.teacher_id === user.data;
  const me = players.find(p => p.user_id === user.data);
  const objectives = Array.isArray(race.objectives) ? race.objectives.map(String) : [];
  const standings = raceStandings(players, claims);
  return <section aria-label="Disputa da equipe" className="space-y-4 border-b border-border pb-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0"><h2 className="text-lg font-bold break-words flex items-center gap-2"><Trophy className="shrink-0" size={20}/>{race.title}</h2><p className="text-sm text-muted-foreground">{race.status === "lobby" ? "Aguardando início" : race.status === "active" ? "Em andamento" : "Encerrada"} · {players.filter(p => p.joined_at).length}/{players.length} participantes</p></div>
      <div className="flex flex-wrap gap-2">
        {compact ? <Button asChild variant="outline" size="sm"><Link to={`/multiplayer?disputa=${id}`}>Classificação</Link></Button> : race.status === "active" && me?.joined_at ? <Button asChild><Link to={raceGameUrl(race.game_path, id)}><Play size={16} className="mr-2"/>Abrir jogo</Link></Button> : null}
        {race.status === "lobby" && me && !me.joined_at && <Button disabled={busy} onClick={() => void action("join")}><Users size={16} className="mr-2"/>Entrar na disputa</Button>}
        {teacher && race.status === "lobby" && <Button disabled={busy || players.filter(p => p.joined_at).length < 2} onClick={() => void action("start")}>Iniciar disputa</Button>}
        {teacher && race.status === "active" && <Button variant="outline" disabled={busy || claims.some(c => c.approved === null)} onClick={() => void action("close")}>Encerrar disputa</Button>}
      </div>
    </div>
    {!compact && <div className="space-y-2">
      <h3 className="font-bold">Classificação · pontos de velocidade</h3>
      {standings.map((p, i) => <div key={p.user_id} className="flex flex-wrap justify-between gap-2 border-b border-border py-2 text-sm"><span>{i + 1}. {p.display_name}{p.user_id === user.data ? " (você)" : ""}</span><span className="tabular-nums">{p.completed}/{objectives.length} objetivos · <strong>{p.points} pts</strong></span></div>)}
    </div>}
    <ol className="space-y-2">
      {objectives.map((title, i) => {
        const claim = claims.find(c => c.user_id === user.data && c.objective === i);
        return <li key={i} className="flex flex-wrap items-center justify-between gap-2 text-sm border-b border-border py-2"><span className="break-words min-w-0">{i + 1}. {title}</span>{me && <Button size="sm" variant={claim?.approved ? "secondary" : "outline"} disabled={busy || race.status !== "active" || !me.joined_at || (!!claim && claim.approved !== false)} onClick={() => { setObjective(i); setEvidence(""); }}>{claim?.approved === true ? "Confirmado" : claim?.approved === null ? "Aguardando professor" : claim?.approved === false ? "Enviar novamente" : "Concluí o objetivo"}</Button>}</li>;
      })}
    </ol>
    {teacher && !compact && <div className="space-y-3"><h3 className="font-bold">Conferência dos resultados</h3>{claims.filter(c => c.approved === null).map(c => <div key={`${c.user_id}:${c.objective}`} className="border border-border rounded-md p-3 space-y-2"><p className="font-semibold">{players.find(p => p.user_id === c.user_id)?.display_name} · Objetivo {c.objective + 1}</p><p className="text-sm break-words">{c.evidence}</p><p className="text-xs text-muted-foreground">Recebido em {new Date(c.submitted_at).toLocaleTimeString("pt-BR")}</p><div className="flex gap-2"><Button size="sm" disabled={busy} onClick={() => void action("approve", c.objective, c.user_id)}><Check size={16} className="mr-1"/>Confirmar</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => void action("reject", c.objective, c.user_id)}><X size={16} className="mr-1"/>Devolver</Button></div></div>)}{!claims.some(c => c.approved === null) && <p className="text-sm text-muted-foreground">Nenhum resultado pendente.</p>}</div>}
    <Dialog open={objective !== null} onOpenChange={open => { if (!open && !busy) setObjective(null); }}><DialogContent><DialogHeader><DialogTitle>Objetivo {objective === null ? "" : objective + 1}</DialogTitle></DialogHeader><p className="text-sm break-words">{objective === null ? "" : objectives[objective]}</p><Label htmlFor="race-evidence">Resultado para conferência</Label><Input id="race-evidence" value={evidence} maxLength={2000} onChange={e => setEvidence(e.target.value)}/><Button disabled={busy || evidence.trim().length < 3} onClick={() => { if (objective !== null) void action("claim", objective); }}>{busy ? "Enviando…" : "Enviar resultado"}</Button></DialogContent></Dialog>
  </section>;
}