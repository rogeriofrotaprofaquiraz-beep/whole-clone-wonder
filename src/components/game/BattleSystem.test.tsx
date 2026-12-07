import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { BattleSystem } from "./BattleSystem";
import { readExperience } from "@/lib/gameExperience";

vi.mock("@/components/game/GameCheckpoint", async () => {
  const React = await import("react");
  return { default: ({ children }: { children: React.ReactNode }) => children, useGameState: <T,>(_name: string, initial: T | (() => T)) => React.useState(initial) };
});
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: {
  getSession: async () => ({ data: { session: null } }),
  onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
} } }));
vi.mock("@/data/elements", () => ({ ELEMENTS_DATA: {
  A: { name: "Carta A", symbol: "A", heroName: "Herói A", attributes: [{ id: "mass", label: "Massa", value: "100", score: 10, justification: "Maior massa" }] },
  B: { name: "Carta B", symbol: "B", heroName: "Herói B", attributes: [{ id: "mass", label: "Massa", value: "10", score: 1, justification: "Menor massa" }] },
} }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it("continues beyond twenty battle rounds and awards XP without ending after five", async () => {
  localStorage.clear();
  let picks = 0;
  vi.spyOn(Math, "random").mockImplementation(() => picks++ % 2 ? 0.9 : 0.1);
  render(<BattleSystem />);
  fireEvent.click(screen.getByRole("button", { name: "VS COMPUTADOR" }));
  for (let round = 1; round <= 20; round++) {
    fireEvent.click(screen.getByRole("button", { name: /Massa/ }));
    fireEvent.click(screen.getByRole("button", { name: "PRÓXIMA RODADA" }));
    await waitFor(() => expect(screen.getByText(`RODADA ${round + 1} · ∞`)).toBeVisible());
  }
  expect(readExperience("guest").xp).toBe(80);
});