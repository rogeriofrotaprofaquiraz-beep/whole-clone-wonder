import { beforeEach, describe, expect, it } from "vitest";
import { earnExperience, experienceProgress, readExperience, xpForNextLevel } from "./gameExperience";

beforeEach(() => localStorage.clear());
describe("continuous game experience", () => {
  it("uses the chosen 20 + level squared times 10 total XP milestones", () => {
    expect([1, 2, 3, 4, 5].map(xpForNextLevel)).toEqual([30, 60, 110, 180, 270]);
  });
  it("levels automatically at exactly the threshold, without spending XP", () => {
    expect(experienceProgress(29).level).toBe(1);
    expect(experienceProgress(30)).toMatchObject({ xp: 30, level: 2, next: 60, remaining: 30, percent: 0 });
    expect(experienceProgress(60).level).toBe(3);
  });
  it("supports levels beyond any fixed roster", () => {
    expect(experienceProgress(xpForNextLevel(10000)).level).toBe(10001);
  });
  it("shows current points, points remaining and progress in the current level", () => {
    expect(experienceProgress(45)).toMatchObject({ xp: 45, level: 2, remaining: 15, percent: 50 });
  });
  it("persists locally by player and deduplicates resumed result events", () => {
    earnExperience("student-a", 4, "round-1");
    earnExperience("student-a", 4, "round-1");
    earnExperience("student-a", 1, "round-2");
    expect(readExperience("student-a").xp).toBe(5);
    expect(readExperience("student-b").xp).toBe(0);
    expect(readExperience("student-a").events).toEqual({ "round-1": 4, "round-2": 1 });
  });
});