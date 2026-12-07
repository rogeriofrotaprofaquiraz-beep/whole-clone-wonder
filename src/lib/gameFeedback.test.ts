import { describe, expect, it, vi } from "vitest";
import { GAME_FEEDBACK_EVENT, resultReaction, showGameFeedback } from "./gameFeedback";
import { readExperience } from "./gameExperience";

describe("professor reactions", () => {
  it("distinguishes an incorrect answer, a correct answer and a completed stage", () => {
    expect(resultReaction(0, 1)).toBe("retry");
    expect(resultReaction(1, 0)).toBe("correct");
    expect(resultReaction(3, 1)).toBe("phase");
    expect(resultReaction(0, 4)).toBe("retry");
  });
  it("experiment stickers dispatch feedback without awarding experience", () => {
    const listener = vi.fn();
    const before = readExperience("sticker-test").xp;
    window.addEventListener(GAME_FEEDBACK_EVENT, listener);
    showGameFeedback("experiment");
    expect(listener).toHaveBeenCalledTimes(1);
    expect((listener.mock.calls[0][0] as CustomEvent).detail).toEqual({ reaction: "experiment", message: undefined });
    expect(readExperience("sticker-test").xp).toBe(before);
    window.removeEventListener(GAME_FEEDBACK_EVENT, listener);
  });
});