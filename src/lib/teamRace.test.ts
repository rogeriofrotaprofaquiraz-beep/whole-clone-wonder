import { describe, it, expect } from "vitest";
import { RACE_FINISH, RACE_SPECIAL, RACE_QUESTIONS, raceStep, rollDie, raceOver, raceWinners } from "./teamRace";

describe("Corrida das Equipes", () => {
  it("avança o valor do dado numa casa comum", () => {
    expect(raceStep(0, 2)).toMatchObject({ landed: 2, final: 2, extraRoll: false });
  });
  it("casa estrela avança, tropeço volta e sorte dá outra jogada", () => {
    expect(raceStep(0, 3).final).toBe(5);
    expect(raceStep(5, 4).final).toBe(7);
    expect(raceStep(4, 2)).toMatchObject({ final: 6, extraRoll: true });
  });
  it("nenhum efeito de casa especial cai em outra casa especial", () => {
    for (const [k, sq] of Object.entries(RACE_SPECIAL)) expect(RACE_SPECIAL[Number(k) + sq.delta] && sq.delta !== 0).toBeFalsy();
  });
  it("não passa da chegada", () => {
    expect(raceStep(RACE_FINISH - 1, 6).final).toBe(RACE_FINISH);
  });
  it("dado vai de 1 a 6", () => {
    expect(rollDie(() => 0)).toBe(1);
    expect(rollDie(() => 0.999)).toBe(6);
  });
  it("termina ao chegar ou ao acabar as perguntas de todas as equipes", () => {
    expect(raceOver([RACE_FINISH, 3], 1, 5)).toBe(true);
    expect(raceOver([4, 3], 9, 5)).toBe(false);
    expect(raceOver([4, 3], 10, 5)).toBe(true);
  });
  it("vence quem foi mais longe, com empate", () => {
    expect(raceWinners([4, 9, 2])).toEqual([1]);
    expect(raceWinners([9, 9])).toEqual([0, 1]);
  });
  it("todas as perguntas têm uma alternativa correta válida", () => {
    for (const q of RACE_QUESTIONS) expect(q.options[q.answer]).toBeTruthy();
  });
});
