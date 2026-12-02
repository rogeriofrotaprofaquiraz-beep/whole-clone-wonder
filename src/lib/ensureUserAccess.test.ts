import { beforeEach, expect, it, vi } from "vitest";
import { ensureUserAccess } from "./ensureUserAccess";
const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: mocks.rpc } }));
vi.mock("@/lib/playerEconomy", () => ({ loadAvatar: vi.fn(), loadWallet: vi.fn() }));
beforeEach(() => mocks.rpc.mockReset());
it.each(["teacher", "moderator", "coordinator", "director"])("reconhece %s na gestão escolar", async role => {
  mocks.rpc.mockResolvedValue({ data: [{ role }], error: null });
  expect(await ensureUserAccess({ id: "teacher-id" })).toBe("teacher");
});
it("não transforma aluno em professor", async () => {
  mocks.rpc.mockResolvedValue({ data: [{ role: "student" }], error: null });
  expect(await ensureUserAccess({ id: "student-id" })).toBe("user");
});