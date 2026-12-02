import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { CourseQuestionBank } from "./CourseQuestionBank";
const db = vi.hoisted(() => ({ rpc: vi.fn().mockResolvedValue({ error: null }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  rpc: db.rpc,
  from: (table: string) => ({ select: () => ({
    order: async () => ({ data: [{ key: "quimica", label: "Química" }, { key: "fisica", label: "Física" }] }),
    eq: async () => ({ data: [{ discipline_key: "quimica" }] }),
  }) }),
} }));
it("salva as disciplinas no vínculo compartilhado do curso", async () => {
  render(<CourseQuestionBank courseId="curso-1" />);
  await waitFor(() => expect(screen.getByRole("checkbox", { name: "Química" })).toBeChecked());
  fireEvent.click(screen.getByRole("checkbox", { name: "Física" }));
  fireEvent.click(screen.getByRole("button", { name: "Salvar disciplinas do curso" }));
  await waitFor(() => expect(db.rpc).toHaveBeenCalledWith("set_course_question_disciplines", { _course: "curso-1", _disciplines: ["quimica", "fisica"] }));
});