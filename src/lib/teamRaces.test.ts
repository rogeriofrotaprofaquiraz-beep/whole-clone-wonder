import { describe, expect, it } from "vitest";
import { raceStandings, raceGameUrl, type RaceClaim } from "./teamRaces";
const players = ["ana", "bia"].map(user_id => ({ user_id, display_name: user_id, joined_at: "2026-12-04T20:00:00Z" }));
const claim = (user_id: string, submitted_at: string, approved: boolean | null = true): RaceClaim => ({ user_id, submitted_at, approved, objective: 0, evidence: "Objetivo concluído" });
describe("disputa da equipe", () => {
  it("quem atinge o mesmo objetivo primeiro ganha mais pontos", () => {
    const result = raceStandings(players, [claim("bia", "2026-12-04T20:02:00Z"), claim("ana", "2026-12-04T20:01:00Z")]);
    expect(result[0].user_id).toBe("ana");
    expect(result[0].points).toBeGreaterThan(result[1].points);
  });
  it("pedido pendente ou recusado não dá pontos", () => {
    expect(raceStandings(players, [claim("ana", "2026-12-04T20:01:00Z", null), claim("bia", "2026-12-04T20:02:00Z", false)]).map(p => p.points)).toEqual([0, 0]);
  });
  it("empates no horário têm a mesma pontuação", () => {
    const result = raceStandings(players, players.map(p => claim(p.user_id, "2026-12-04T20:01:00Z")));
    expect(result[0].points).toBe(result[1].points);
  });
  it("mantém a seleção do jogo ao abrir a disputa", () => {
    expect(raceGameUrl("/minijogos?jogo=eras", "abc")).toBe("/minijogos?jogo=eras&disputa=abc");
  });
});