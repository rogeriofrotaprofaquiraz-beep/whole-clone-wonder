import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import CourseModulePlayer from "./CourseModulePlayer";
import { deckRevision } from "@/lib/lessonQuestionBank";

const db = vi.hoisted(() => ({ rows: [] as any[], insert: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  auth: { getUser: async () => ({ data: { user: { id: "student" } } }) },
  from: () => { const query: any = { select: () => query, eq: () => query, in: () => query, order: async () => ({ data: db.rows }), insert: db.insert }; return query; },
} }));
vi.mock("./ActivityBuilder", () => ({ ActivityPlayer: ({ onDone, reviewMode }: any) => <button disabled={reviewMode} onClick={() => onDone(2, 80)}>Responder questionário de teste</button> }));
const modules = ["a", "b"].map(id => ({ id, title: id, content: [], questions: [{ id: `q-${id}`, type: "vf" as const, prompt: id, options: ["Sim", "Não"], correct: [0] }] }));
function mount(props = {}) { return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}><CourseModulePlayer slug="test" modules={modules} onFinish={vi.fn()} {...props} /></QueryClientProvider>); }
beforeEach(() => { db.rows = []; db.insert.mockReset().mockResolvedValue({ error: null }); localStorage.clear(); });
describe("notas do questionário por módulo", () => {
  it("recalcula a média com os pesos atuais sem apagar notas salvas", async () => {
    db.rows = modules.map(module => ({ action: "course_module_score", created_at: "2026-12-13T00:00:00Z", metadata: { moduleId: module.id, pct: module.id === "a" ? 100 : 0, revision: deckRevision(module.questions) } }));
    mount({ modules: modules.map(module => ({ ...module, weight: module.id === "a" ? 1 : 3 })) });
    expect(await screen.findByText("Média final: 2.50 / 10")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Concluir aula" }));
    await waitFor(() => expect(db.insert).toHaveBeenCalledTimes(1));
    expect(db.insert.mock.calls[0][0]).toMatchObject({ action: "deck_score", metadata: { pct: 25 } });
  });
  it("grava a nota exata, sem usar as estrelas, e só libera média depois dos dois módulos", async () => {
    mount();
    fireEvent.click(await screen.findByRole("button", { name: "Responder questionário de teste" }));
    await screen.findByRole("button", { name: "a · 8.00 / 10" });
    expect(db.insert.mock.calls[0][0].metadata.pct).toBe(80);
    expect(screen.getByText("Média final: aguardando todos os questionários")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "b · Pendente" }));
    fireEvent.click(screen.getByRole("button", { name: "Responder questionário de teste" }));
    expect(await screen.findByText("Média final: 8.00 / 10")).toBeInTheDocument();
  });
  it("recupera notas remotas, ignora notas anteriores ao reinício e não grava durante revisão", async () => {
    db.rows = modules.map(module => ({ action: "course_module_score", created_at: module.id === "a" ? "2026-12-12T00:00:00Z" : "2026-12-14T00:00:00Z", metadata: { moduleId: module.id, pct: 100, revision: deckRevision(module.questions) } }));
    mount({ resetAt: "2026-12-13T00:00:00Z", reviewMode: true });
    expect(await screen.findByRole("button", { name: "a · Pendente" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "b · 10.00 / 10" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Responder questionário de teste" })).toBeDisabled();
    expect(db.insert).not.toHaveBeenCalled();
  });
  it("mantém a nota pendente se a gravação falhar e permite tentar novamente", async () => {
    db.insert.mockResolvedValueOnce({ error: new Error("Falha de conexão") });
    mount();
    fireEvent.click(await screen.findByRole("button", { name: "Responder questionário de teste" }));
    await screen.findByRole("button", { name: "Salvar nota novamente" });
    expect(screen.getByRole("button", { name: "a · Pendente" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Salvar nota novamente" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "a · 8.00 / 10" })).toBeInTheDocument());
  });
});