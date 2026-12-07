import type { GameReaction } from "./gameFeedback";

export const XP_RIGHT = 4;
export const XP_WRONG = 1;
export const experienceKey = (owner: string) => `game-experience:v1:${owner}`;

export const xpForNextLevel = (level: number) => 20 + level * level * 10;
// Start at level one; each milestone is a total, not a cost deducted from XP.
export function xpForLevel(level: number): number {
  return level <= 1 ? 0 : xpForNextLevel(level - 1);
}
export function experienceProgress(xp: number) {
  const total = Number.isFinite(xp) ? Math.max(0, Math.floor(xp)) : 0;
  const level = total < 30 ? 1 : Math.floor(Math.sqrt((total - 20) / 10)) + 1;
  const floor = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { xp: total, level, next, remaining: next - total, percent: 100 * (total - floor) / (next - floor) };
}

type Experience = { xp: number; events: Record<string, number> };
export function readExperience(owner: string): Experience {
  try {
    const saved = JSON.parse(localStorage.getItem(experienceKey(owner)) || "null");
    return { xp: experienceProgress(saved?.xp ?? 0).xp, events: saved?.events && typeof saved.events === "object" ? saved.events : {} };
  } catch { return { xp: 0, events: {} }; }
}
export function earnExperience(owner: string, points: number, eventId: string, reaction: GameReaction = points === 1 ? "retry" : points === 4 ? "correct" : "phase") {
  const saved = readExperience(owner);
  if (!Number.isFinite(points) || points <= 0 || eventId in saved.events) return experienceProgress(saved.xp);
  const progress = experienceProgress(saved.xp + Math.floor(points));
  try {
    localStorage.setItem(experienceKey(owner), JSON.stringify({ xp: progress.xp, events: { ...saved.events, [eventId]: points } }));
  } catch { return experienceProgress(saved.xp); }
  window.dispatchEvent(new CustomEvent("game-experience", { detail: { owner, previous: experienceProgress(saved.xp).level, level: progress.level, reaction } }));
  return progress;
}