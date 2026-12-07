import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ChemistryEra, EraResource } from "@/lib/chemistryEras";
import ErasAdventure from "./ErasAdventure";
import { ELEMENT_HISTORY, adventureRoundQuestion } from "@/lib/adventureProgress";
import { CHEMISTRY_ERAS } from "@/lib/chemistryEras";

const account = vi.hoisted(() => ({ admin: false, signedIn: false, rpc: vi.fn(), restored: {} as Record<string, unknown> }));

vi.mock("@/components/game/GameCheckpoint", async () => {
  const React = await import("react");
  return {
    useGameState: <T,>(name: string, initial: T | (() => T)) => React.useState(name in account.restored ? account.restored[name] as T : initial),
    useGameFinish: <T extends unknown[]>(finish: (...args: T) => unknown) => finish,
  };
});
vi.mock("@/components/game/HeroPortrait", () => ({ HeroPortrait: () => null }));
vi.mock("./PeriodicDiscoveries", () => ({ default: () => null }));
vi.mock("./AdventureWorld", () => ({
  default: ({ era, onCollect, demonstration }: { era: ChemistryEra; onCollect: (resource: EraResource) => void; demonstration?: { step: number; total: number; action: string; observation: string; onAdvance: () => void } | null }) => (
    <div>
      {era.resources.map((resource) => <button key={resource.id} onClick={() => onCollect(resource)}>{resource.id}</button>)}
      {demonstration && <section aria-label="Demonstração da reação"><p>{demonstration.action}</p><p>{demonstration.observation}</p><button onClick={demonstration.onAdvance}>{demonstration.step + 1 >= demonstration.total ? "Ver resultado e responder" : "Realizar próxima etapa"}</button></section>}
    </div>
  ),
}));
vi.mock("@/game/render/adventureModels", () => ({ resourceThumbnails: () => ({}) }));
vi.mock("@/lib/playerEconomy", () => ({ loadAvatar: async () => null, SHOP_ITEMS: [] }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  auth: { getSession: async () => ({ data: { session: account.signedIn ? { user: { id: "tester" } } : null } }) },
  from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { coins: 0 } }) }) }) }),
  rpc: account.rpc,
} }));
vi.mock("sonner", () => ({ toast: { info: vi.fn(), success: vi.fn(), error: vi.fn() } }));

const scrollIntoView = vi.fn();
Object.defineProperty(Element.prototype, "scrollIntoView", { configurable: true, value: scrollIntoView });

beforeEach(() => {
  scrollIntoView.mockClear(); account.admin = false; account.signedIn = false;
  account.restored = {}; localStorage.clear();
  account.rpc.mockReset().mockImplementation(async (name: string) => ({ data: name === "has_role" ? account.admin : name === "start_adventure_run" ? "run-one" : { credited: 4, coins: 4 }, error: null }));
});
afterEach(cleanup);

async function collectFireResources() {
  for (const id of ["galho", "silex", "capim"]) fireEvent.click(await screen.findByRole("button", { name: id }));
}
async function performCorrectExperiment() {
  for (const name of ["Capim seco", "Galhos secos", "Sílex"]) fireEvent.click(screen.getByRole("button", { name: `Juntar ${name}` }));
  fireEvent.click(screen.getByRole("button", { name: "Testar esta sequência na bancada" }));
  expect(screen.getAllByText("Preparar o material inicial").length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: "Realizar próxima etapa" }));
  expect(screen.getAllByText("Montar a pequena fogueira").length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: "Realizar próxima etapa" }));
  expect(screen.getAllByText("Produzir uma faísca").length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: "Ver resultado e responder" }));
}

it("leva a tela ao desafio assim que os recursos são reunidos e bloqueia uma segunda abertura", async () => {
  render(<ErasAdventure onFinish={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Entrar na aventura" }));
  for (const id of ["galho", "silex", "capim"]) {
    fireEvent.click(await screen.findByRole("button", { name: id }));
  }

  await waitFor(() => expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "start" }));
  expect(screen.getByRole("region", { name: "Desafio da descoberta" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Conclua o experimento para continuar" })).toBeDisabled();
});

it("pede para juntar os recursos e pergunta o que a combinação produz", async () => {
  render(<ErasAdventure onFinish={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Entrar na aventura" }));
  for (const id of ["galho", "silex", "capim"]) fireEvent.click(await screen.findByRole("button", { name: id }));

  expect(screen.queryByText("Juntando Galhos secos + Sílex + Capim seco, o que você obtém?")).toBeNull();
  await performCorrectExperiment();

  expect(screen.getByText("Juntando Galhos secos + Sílex + Capim seco, o que você obtém?")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Fogo (combustão)" }));
  await waitFor(() => expect(screen.getByText("✅ Acertou! +4⚛")).toBeVisible());
});

it("sequência errada consome um recurso e exige reposição sem cobrar resposta", async () => {
  render(<ErasAdventure onFinish={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Entrar na aventura" }));
  await collectFireResources();
  for (const name of ["Galhos secos", "Sílex", "Capim seco"]) fireEvent.click(screen.getByRole("button", { name: `Juntar ${name}` }));
  fireEvent.click(screen.getByRole("button", { name: "Testar esta sequência na bancada" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Capim seco foi consumido; colete-o novamente");
  expect(screen.getByRole("alert")).toHaveTextContent("Pistas: 0 recursos no lugar certo e 3 recursos certos em outra posição.");
  const board = screen.getByRole("region", { name: "Tabuleiro de tentativas" });
  expect(within(board).getByLabelText("Tentativa 1: Galhos secos, Sílex, Capim seco. 0 no lugar certo e 3 em outra posição")).toBeVisible();
  expect(screen.queryByRole("region", { name: "Desafio da descoberta" })).toBeNull();
  expect(screen.getByRole("button", { name: "Explore e colete 1 recurso(s)" })).toBeDisabled();
  expect(account.rpc).not.toHaveBeenCalledWith("answer_adventure_round", expect.anything());

  fireEvent.click(screen.getByRole("button", { name: "capim" }));
  expect(await screen.findByRole("region", { name: "Desafio da descoberta" })).toBeVisible();
  await performCorrectExperiment();
  expect(screen.getByRole("button", { name: "Fogo (combustão)" })).toBeVisible();
});

it("monta a tocha na oficina e usa um galho para acendê-la no cenário", async () => {
  render(<ErasAdventure onFinish={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Entrar na aventura" }));
  for (const id of ["galho", "silex", "capim"]) fireEvent.click(await screen.findByRole("button", { name: id }));
  await performCorrectExperiment();
  fireEvent.click(screen.getByRole("button", { name: "Fogo (combustão)" }));
  fireEvent.click(await screen.findByRole("button", { name: "Montar Tocha de galho" }));
  fireEvent.click(screen.getByRole("button", { name: "Acender na fogueira no cenário" }));
  expect(await screen.findByText("🪵 2/12")).toBeVisible();
  expect(screen.getAllByText(/Tocha acesa · 1:00/).length).toBeGreaterThan(0);
  expect(screen.getByText(/A tocha ilumina o caminho, aquece e afasta predadores/)).toBeVisible();
});

it("administrador reinicia a fase sem criar outra jornada nem pagar novamente", async () => {
  account.admin = true; account.signedIn = true;
  render(<ErasAdventure onFinish={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Entrar na aventura" }));
  fireEvent.click(await screen.findByRole("button", { name: "galho" }));
  fireEvent.click(screen.getByRole("button", { name: "Reiniciar fase atual" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar reinício" }));
  expect(account.rpc.mock.calls.filter(([name]) => name === "start_adventure_run")).toHaveLength(1);
  expect(account.rpc.mock.calls.filter(([name]) => name === "answer_adventure_round")).toHaveLength(0);
  expect(screen.getByRole("button", { name: "Explore e colete 3 recurso(s)" })).toBeDisabled();
});

it("aluno não recebe controles de reinício de fase", async () => {
  account.signedIn = true;
  render(<ErasAdventure onFinish={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Entrar na aventura" }));
  await screen.findByRole("button", { name: "galho" });
  expect(screen.queryByRole("button", { name: "Reiniciar fase atual" })).toBeNull();
});

it("resposta correta credita quatro Átomos na era sem aguardar fim da jornada", async () => {
  account.signedIn = true;
  render(<ErasAdventure onFinish={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Entrar na aventura" }));
  for (const id of ["galho", "silex", "capim"]) fireEvent.click(await screen.findByRole("button", { name: id }));
  await performCorrectExperiment();
  fireEvent.click(screen.getByRole("button", { name: "Fogo (combustão)" }));
  await screen.findByText("+4⚛ na carteira");
  expect(account.rpc).toHaveBeenCalledWith("answer_adventure_round", { _run: "run-one", _round: 0, _answer: 0 });
});

it("depois de responder revela novos elementos da tabela e a jornada segue para a próxima era", async () => {
  render(<ErasAdventure onFinish={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Entrar na aventura" }));
  await collectFireResources();
  await performCorrectExperiment();
  fireEvent.click(screen.getByRole("button", { name: "Fogo (combustão)" }));
  const revealed = await screen.findByRole("region", { name: "Elementos revelados" });
  expect(within(revealed).getByText(/3\/118/)).toBeVisible();
  expect(within(revealed).getAllByRole("listitem").length).toBeGreaterThanOrEqual(2);
  const travel = screen.getByRole("button", { name: "Desenvolva a tecnologia desta rodada para viajar" });
  expect(travel).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "🧺 Desenvolver Coleta manual" }));
  expect(screen.getByRole("button", { name: /Viajar para Primeiros Metais/ })).toBeEnabled();
  expect(screen.getByText("1/38 tecnologias")).toBeVisible();
});

it("continua em um novo ciclo mesmo com todos os 118 elementos revelados", async () => {
  const finish = vi.fn();
  const era = CHEMISTRY_ERAS[14];
  account.restored = {
    "ErasAdventure.ErasAdventure.started": true,
    "ErasAdventure.ErasAdventure.eraIndex": 14,
    "adventure.cycle": 3,
    "adventure.technologyRound": 59,
    "adventure.elements": ELEMENT_HISTORY.map(item => item.symbol),
    "ErasAdventure.ErasAdventure.discoveryOpen": true,
    "ErasAdventure.ErasAdventure.selected": adventureRoundQuestion(era, 3).answer,
    "ErasAdventure.ErasAdventure.experimentDone": true,
  };
  render(<ErasAdventure onFinish={finish} />);
  fireEvent.click(screen.getByRole("button", { name: /Recomeçar as eras · Ciclo 5/ }));
  expect(screen.getByText("Rodada 61")).toBeVisible();
  expect(screen.getByText("118/118 elementos")).toBeVisible();
  expect(screen.getByText("Ciclo 5 · difícil")).toBeVisible();
  expect(finish).not.toHaveBeenCalled();
});
