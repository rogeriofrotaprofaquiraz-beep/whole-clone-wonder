import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

export const RACE_GAMES = [
  ...[
    ["eras", "Aventura dos Elementos"], ["roda", "Roda a Roda Escolar"], ["milhao", "Show do Milhão"],
    ["quizshow", "Quiz Show"], ["verdadeiro", "Verdadeiro ou Falso"], ["cabo", "Cabo de Guerra"],
    ["conexoes", "Memória das Conexões"], ["naval", "Batalha Naval"], ["stop", "Stop"],
    ["baloes", "Força dos Balões"], ["quemsou", "Quem Sou Eu?"], ["linha", "Linha do Tempo"],
    ["detetive", "Detetive da Turma"], ["palavra", "Palavra Secreta"], ["sala", "Sala Secreta"],
    ["corrida", "Corrida das Equipes"], ["bingo", "Bingo Escolar"], ["atividades", "Caça-Palavras e Cruzadinha"],
    ["kids", "Kit Química Kids"], ["placar", "Placar da Turma"], ["sorteador", "Sorteador de Alunos e Grupos"],
    ["moleculas", "Montagem de Moléculas"], ["biologicas", "Moléculas Biológicas"], ["caca", "Caça aos Elementos"],
    ["planeta", "Salve o Planeta"], ["escape", "Escape Room"], ["pilhas", "Monte a Pilha"], ["temperatura", "Equilibre as Temperaturas"],
  ].map(([key, title]) => ({ title, path: `/minijogos?jogo=${key}` })),
  { title: "Desafio dos Elementos", path: "/?tab=battle" },
  { title: "Campeonato", path: "/?tab=quiz" },
  { title: "Treino Solo", path: "/aula/treino" },
  { title: "Laboratório Virtual", path: "/laboratorio" },
  { title: "Olimpíadas", path: "/olimpiadas" },
  { title: "Partidas ao vivo", path: "/partidas-ao-vivo" },
  { title: "Sala Virtual", path: "/sala-virtual" },
  { title: "Sala de Equipes", path: "/sala-equipes" },
];

export type RaceClaim = { user_id: string; objective: number; submitted_at: string; approved: boolean | null; evidence: string };
export type RacePlayer = { user_id: string; display_name: string; joined_at: string | null };

/** Only approved claims score. Equal server timestamps receive equal points. */
export function raceStandings(players: RacePlayer[], claims: RaceClaim[]) {
  return players.map(player => {
    const accepted = claims.filter(c => c.user_id === player.user_id && c.approved === true);
    const points = accepted.reduce((sum, claim) => {
      const earlier = claims.filter(c => c.approved === true && c.objective === claim.objective && c.submitted_at < claim.submitted_at).length;
      return sum + Math.max(10, 1000 - earlier * 10);
    }, 0);
    return { ...player, points, completed: accepted.length };
  }).sort((a, b) => b.points - a.points || a.display_name.localeCompare(b.display_name));
}

export function raceGameUrl(path: string, id: string) {
  const [base, query] = path.split("?");
  const params = new URLSearchParams(query);
  params.set("disputa", id);
  return `${base}?${params}`;
}

export function useRace(id: string | null) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["team-race", id], enabled: !!id,
    queryFn: async () => {
      if (!id) throw new Error("Disputa não selecionada");
      const [r, p, c] = await Promise.all([
        supabase.from("team_races").select("*").eq("id", id).single(),
        supabase.from("team_race_players").select("*").eq("race_id", id),
        supabase.from("team_race_claims").select("*").eq("race_id", id),
      ]);
      if (r.error || p.error || c.error) throw new Error(r.error?.message || p.error?.message || c.error?.message);
      return { race: r.data, players: p.data ?? [], claims: c.data ?? [] };
    },
    refetchOnWindowFocus: true,
    // Reconnect fallback; no background polling on hidden tabs.
    refetchInterval: 15000,
  });
  useEffect(() => {
    if (!id) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void client.invalidateQueries({ queryKey: ["team-race", id] }), 100);
    };
    const channel = supabase.channel(`team-race-${id}-${crypto.randomUUID()}`);
    for (const table of ["team_races", "team_race_players", "team_race_claims"]) {
      channel.on("postgres_changes", { event: table === "team_race_claims" ? "INSERT" : "UPDATE", schema: "public", table, filter: `${table === "team_races" ? "id" : "race_id"}=eq.${id}` }, refresh);
      if (table === "team_race_claims") channel.on("postgres_changes", { event: "UPDATE", schema: "public", table, filter: `race_id=eq.${id}` }, refresh);
    }
    channel.subscribe(status => { if (status === "SUBSCRIBED") refresh(); });
    return () => { clearTimeout(timer); void supabase.removeChannel(channel); };
  }, [id, client]);
  return query;
}