/** Presentation-only reactions: never change score, XP, inventory or wallet. */
export type GameReaction = "welcome" | "correct" | "retry" | "phase" | "level" | "thinking" | "experiment";
export const GAME_FEEDBACK_EVENT = "game-feedback";
export function showGameFeedback(reaction: GameReaction, message?: string) {
  window.dispatchEvent(new CustomEvent(GAME_FEEDBACK_EVENT, { detail: { reaction, message } }));
}
export function resultReaction(right: number, wrong: number): GameReaction {
  if (right === 0 && wrong > 0) return "retry";
  return right + wrong === 1 ? "correct" : "phase";
}