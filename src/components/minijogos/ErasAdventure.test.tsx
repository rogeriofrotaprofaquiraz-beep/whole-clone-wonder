import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ChemistryEra, EraResource } from "@/lib/chemistryEras";
import ErasAdventure from "./ErasAdventure";

vi.mock("@/components/game/GameCheckpoint", async () => {
  const React = await import("react");
  return {
    useGameState: <T,>(_name: string, initial: T | (() => T)) => React.useState(initial),
    useGameFinish: <T extends unknown[]>(finish: (...args: T) => unknown) => finish,
  };
});
vi.mock("@/components/game/HeroPortrait", () => ({ HeroPortrait: () => null }));
vi.mock("./PeriodicDiscoveries", () => ({ default: () => null }));
vi.mock("./AdventureWorld", () => ({
  default: ({ era, onCollect }: { era: ChemistryEra; onCollect: (resource: EraResource) => void }) => (
    <div>{era.resources.map((resource) => <button key={resource.id} onClick={() => onCollect(resource)}>{resource.id}</button>)}</div>
  ),
}));
vi.mock("@/game/render/adventureModels", () => ({ resourceThumbnails: () => ({}) }));
vi.mock("@/lib/playerEconomy", () => ({ loadAvatar: async () => null }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getSession: async () => ({ data: { session: null } }) } } }));
vi.mock("sonner", () => ({ toast: { info: vi.fn(), success: vi.fn(), error: vi.fn() } }));

const scrollIntoView = vi.fn();
Object.defineProperty(Element.prototype, "scrollIntoView", { configurable: true, value: scrollIntoView });

beforeEach(() => scrollIntoView.mockClear());
afterEach(cleanup);

it("leva a tela ao desafio assim que os recursos são reunidos e bloqueia uma segunda abertura", async () => {
  render(<ErasAdventure onFinish={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Entrar na aventura" }));
  for (const id of ["galho", "silex", "capim"]) {
    fireEvent.click(await screen.findByRole("button", { name: id }));
  }

  await waitFor(() => expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "start" }));
  expect(screen.getByRole("region", { name: "Desafio da descoberta" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Responda ao desafio para continuar" })).toBeDisabled();
});

it("pede para juntar os recursos e pergunta o que a combinação produz", async () => {
  render(<ErasAdventure onFinish={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Entrar na aventura" }));
  for (const id of ["galho", "silex", "capim"]) fireEvent.click(await screen.findByRole("button", { name: id }));

  expect(screen.queryByText("Juntando Galhos secos + Sílex + Capim seco, o que você obtém?")).toBeNull();
  for (const name of ["Galhos secos", "Sílex", "Capim seco"]) fireEvent.click(screen.getByRole("button", { name: `Juntar ${name}` }));

  expect(screen.getByText("Juntando Galhos secos + Sílex + Capim seco, o que você obtém?")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Fogo (combustão)" }));
  expect(screen.getByText("✅ Acertou! +4⚛")).toBeVisible();
});
