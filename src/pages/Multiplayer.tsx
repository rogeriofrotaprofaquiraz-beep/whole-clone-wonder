import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { RACE_GAMES } from "@/lib/teamRaces";
import TeamRaceBoard from "@/components/game/TeamRaceBoard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus, Trophy } from "lucide-react";
import { toast } from "sonner";

export default function Multiplayer() {
  const [params, setParams] = useSearchParams();
  const selected = params.get("disputa");
  const client = useQueryClient();
  const [team, setTeam] = useState(params.get("equipe") ?? "");
  const [title, setTitle] = useState("");
  const [path, setPath] = useState(RACE_GAMES[0].path);
  const [objectives, setObjectives] = useState("");
  const [busy, setBusy] = useState(false);
  const query = useQuery({ queryKey: ["team-race-list"], queryFn: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Entre na sua conta para participar");
    const [r, t, roles] = await Promise.all([
      supabase.from("team_races").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("class_teams").select("id,name,class_id,classes(name)"),
      supabase.from("user_roles").select("role").eq("user_id", user.id),
    ]);
    if (r.error || t.error || roles.error) throw new Error(r.error?.message || t.error?.message || roles.error?.message);
    return { races: r.data ?? [], teams: t.data ?? [], staff: roles.data?.some(r => ["admin", "teacher", "coordinator", "director", "moderator"].includes(r.role)) };
  }});
  async function create() {
    setBusy(true);
    const items = objectives.split("\n").map(s => s.trim()).filter(Boolean);
    const { data, error } = await supabase.rpc("create_team_race", { _team: team, _title: title.trim(), _path: path, _objectives: items });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    await client.invalidateQueries({ queryKey: ["team-race-list"] });
    if (data) setParams({ disputa: data });
  }
  return <main className="min-h-screen bg-background text-foreground p-4 md:p-8"><div className="max-w-5xl mx-auto space-y-6">
    <header className="flex flex-wrap justify-between items-center gap-3"><h1 className="text-2xl font-bold flex gap-2 items-center"><Trophy/>Multiplayer da equipe</h1><Button asChild variant="outline"><Link to="/minijogos"><ArrowLeft size={16} className="mr-2"/>Jogos</Link></Button></header>
    {selected ? <><Button variant="ghost" onClick={() => { setParams({}); void query.refetch(); }}>Todas as disputas</Button><TeamRaceBoard key={selected} id={selected}/></> : <>
      {query.isLoading && <p role="status">Carregando equipes…</p>}
      {query.error && <p role="alert" className="text-destructive">{query.error.message}</p>}
      {query.data?.staff && <section aria-label="Nova disputa" className="space-y-4 border-b border-border pb-6"><h2 className="text-xl font-bold">Nova disputa</h2><div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-2"><Label>Equipe da turma</Label><Select value={team} onValueChange={setTeam}><SelectTrigger aria-label="Equipe da turma"><SelectValue placeholder="Selecione a equipe"/></SelectTrigger><SelectContent>{query.data.teams.map(t => <SelectItem key={t.id} value={t.id}>{t.name} · {t.classes?.name}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-2"><Label>Jogo</Label><Select value={path} onValueChange={setPath}><SelectTrigger aria-label="Jogo da disputa"><SelectValue/></SelectTrigger><SelectContent>{RACE_GAMES.map(g => <SelectItem key={g.path} value={g.path}>{g.title}</SelectItem>)}</SelectContent></Select></div>
      </div><div className="space-y-2"><Label htmlFor="race-title">Nome da disputa</Label><Input id="race-title" value={title} maxLength={120} onChange={e => setTitle(e.target.value)}/></div><div className="space-y-2"><Label htmlFor="race-objectives">Objetivos (um por linha)</Label><Textarea id="race-objectives" value={objectives} onChange={e => setObjectives(e.target.value)} rows={4}/></div><Button disabled={busy || !team || !title.trim() || !objectives.trim()} onClick={() => void create()}><Plus size={16} className="mr-2"/>{busy ? "Criando…" : "Criar disputa"}</Button><Button asChild variant="outline" className="ml-2"><Link to="/escola">Montar equipes</Link></Button></section>}
      <section className="space-y-3"><h2 className="text-xl font-bold">Disputas da equipe</h2>{query.data?.races.map(r => <Button key={r.id} variant="outline" className="w-full h-auto py-3 justify-between whitespace-normal gap-3" onClick={() => setParams({ disputa: r.id })}><span className="text-left break-words">{r.title}</span><span className="text-xs shrink-0">{r.status === "lobby" ? "Aguardando" : r.status === "active" ? "Em andamento" : "Encerrada"}</span></Button>)}{query.data && !query.data.races.length && <p className="text-muted-foreground">Nenhuma disputa disponível.</p>}</section>
    </>}
  </div></main>;
}