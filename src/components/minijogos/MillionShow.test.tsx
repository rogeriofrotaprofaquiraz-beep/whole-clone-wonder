import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import MillionShow from "./MillionShow";

const bank = vi.hoisted(() => ({ batch: 0, select: vi.fn() }));
vi.mock("@/components/game/GameCheckpoint", async () => {
  const React = await import("react");
  return { useGameState: <T,>(_name: string, initial: T | (() => T)) => React.useState(initial), useGameFinish: <T extends unknown[]>(finish: (...args: T) => unknown) => finish };
});
vi.mock("@/components/game/StudyFiltersPanel", () => ({ StudyFiltersPanel: () => null, useStudyFilters: () => ({ filters: {}, setFilters: () => {}, disciplines: [], loading: false }) }));
vi.mock("@/lib/studentQuestions", () => ({ selectGameQuestions: bank.select }));
afterEach(cleanup);

it("continues after wrong answers and refills unique questions beyond fifteen rounds", async () => {
  bank.batch = 0;
  bank.select.mockReset().mockImplementation(async () => {
    const batch = bank.batch++;
    return [0, 1].map(index => ({ id: `${batch}-${index}`, question: `Questão ${batch}-${index}`, options: ["Certa", "Errada", "Outra", "Última"], correct_index: 0 }));
  });
  const reward = vi.fn();
  render(<MillionShow onFinish={reward} />);
  fireEvent.click(screen.getByRole("button", { name: /Começar valendo/ }));
  for (let round = 0; round < 21; round++) {
    fireEvent.click(await screen.findByRole("button", { name: "B) Errada" }));
    fireEvent.click(screen.getByRole("button", { name: "Próxima pergunta →" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "B) Errada" })).toBeEnabled());
  }
  expect(bank.select).toHaveBeenCalledTimes(11);
  expect(reward).toHaveBeenCalledTimes(21);
  expect(reward.mock.calls.every(args => args[0] === 0 && args[1] === 1)).toBe(true);
});