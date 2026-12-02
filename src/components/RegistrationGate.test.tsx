import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { RegistrationGate } from "./RegistrationGate";
const db = vi.hoisted(() => ({ rpc: vi.fn(), event: undefined as undefined | ((event: string, session: unknown) => void) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  auth: {
    getUser: async () => ({ data: { user: { id: "aluno-89", email: "aluno@example.com" } } }),
    onAuthStateChange: (callback: typeof db.event) => { db.event = callback; return { data: { subscription: { unsubscribe: vi.fn() } } }; },
    signOut: vi.fn(),
  },
  rpc: db.rpc,
  from: (table: string) => ({ select: () => ({
    order: async () => ({ data: [{ id: "escola-89", name: "Escola" }] }),
    eq: () => table === "profiles" ? { maybeSingle: async () => ({ data: { full_name: null, birth_date: null, guardian_email: null, registration_completed: false, approved: false } }) } : Promise.resolve({ data: [{ role: "student" }] }),
  }) }),
} }));
beforeEach(() => { localStorage.clear(); db.rpc.mockReset().mockResolvedValue({ data: [], error: null }); });
it("envia dados e convite juntos sem perder campos quando a sessão atualiza", async () => {
  render(<RegistrationGate><p>Área do aluno</p></RegistrationGate>);
  const name = await screen.findByLabelText("Nome completo");
  fireEvent.change(name, { target: { value: "Aluno teste" } });
  fireEvent.change(screen.getByLabelText("Data de nascimento"), { target: { value: "2012-04-15" } });
  fireEvent.change(screen.getByLabelText("E-mail do responsável"), { target: { value: "responsavel@example.com" } });
  fireEvent.change(screen.getByLabelText("Código de convite da turma"), { target: { value: "ABC123" } });
  db.event?.("TOKEN_REFRESHED", { user: { id: "aluno-89", email: "aluno@example.com" } });
  await waitFor(() => expect(name).toHaveValue("Aluno teste"));
  fireEvent.click(screen.getByRole("button", { name: "Enviar cadastro" }));
  await waitFor(() => expect(db.rpc).toHaveBeenCalledWith("submit_school_registration", {
    _name: "Aluno teste", _birth: "2012-04-15", _guardian: "responsavel@example.com", _class: null, _code: "ABC123",
  }));
});