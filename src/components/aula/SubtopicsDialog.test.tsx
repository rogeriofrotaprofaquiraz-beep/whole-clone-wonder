import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import SubtopicsDialog from "./SubtopicsDialog";

const db = vi.hoisted(() => ({ maybeSingle: vi.fn(), upsert: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({ eq: vi.fn(() => ({ maybeSingle: db.maybeSingle })) })),
      upsert: db.upsert,
    })),
  },
}));

describe("estrutura de subtópicos do módulo", () => {
  beforeEach(() => {
    db.maybeSingle.mockReset().mockResolvedValue({ data: { subtopics: [] }, error: null });
    db.upsert.mockReset().mockResolvedValue({ error: null });
  });

  it("salva limites de módulo preservando questões publicadas e IDs", async () => {
    db.maybeSingle.mockResolvedValue({ data: { section_images: { __course_structure: "1" }, subtopics: [{ id: "a", title: "Matéria", content: "Texto", unified: true, exercises: [{ id: "ex", title: "Avaliação", emoji: "", lines: [], kind: "atividade", status: "postado", activity: { questions: [{ id: "q", type: "vf", prompt: "Pergunta", options: ["Sim", "Não"], correct: [0] }] } }] }] }, error: null });
    render(<SubtopicsDialog open onClose={vi.fn()} slug="quimica" title="Química" lesson="Introdução" upload={vi.fn()} />);
    fireEvent.click(await screen.findByLabelText("Iniciar módulo no subtópico 1"));
    fireEvent.change(screen.getByLabelText("Nome do módulo no subtópico 1"), { target: { value: "Fundamentos" } });
    fireEvent.change(screen.getByLabelText("Peso do módulo Fundamentos"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(db.upsert).toHaveBeenCalledTimes(1));
    expect(db.upsert.mock.calls[0][0].subtopics[0]).toMatchObject({ moduleStart: true, moduleTitle: "Fundamentos", moduleWeight: 3, exercises: [{ id: "ex", activity: { questions: [{ id: "q" }] } }] });
  });

  it("não salva peso zero ou negativo", async () => {
    db.maybeSingle.mockResolvedValue({ data: { section_images: { __course_structure: "1" }, subtopics: [{ id: "a", title: "Matéria", content: "Texto", unified: true, moduleStart: true, moduleTitle: "Fundamentos" }] }, error: null });
    render(<SubtopicsDialog open onClose={vi.fn()} slug="quimica" title="Química" lesson="Introdução" upload={vi.fn()} />);
    const weight = await screen.findByLabelText("Peso do módulo Fundamentos");
    for (const value of ["0", "-2"]) {
      fireEvent.change(weight, { target: { value } });
      fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
      expect(db.upsert).not.toHaveBeenCalled();
    }
  });

  it("abre cada item novo para edição e salva no módulo escolhido", async () => {
    render(<SubtopicsDialog open onClose={vi.fn()} slug="o-que-e-quimica" title="O que é Química" lesson="Módulo 1" courseTitle="Química Geral" upload={vi.fn()} />);

    expect(await screen.findByText("Nenhum subtópico ainda.")).toBeInTheDocument();
    expect(screen.getByText("Química Geral")).toBeInTheDocument();
    expect(screen.getByText("Módulo 1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Adicionar subtópico" }));
    fireEvent.change(screen.getByLabelText("Título do subtópico 1"), { target: { value: "Matéria" } });
    expect(screen.getByLabelText("Conteúdo do subtópico 1")).toBeVisible();
    fireEvent.change(screen.getByLabelText("Conteúdo do subtópico 1"), { target: { value: "Tudo que tem massa e ocupa lugar." } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(db.upsert).toHaveBeenCalledTimes(1));
    const payload = db.upsert.mock.calls[0][0];
    expect(payload.slug).toBe("o-que-e-quimica");
    expect(payload.lesson).toBe("Módulo 1");
    expect(payload.subtopics[0]).toMatchObject({ title: "Matéria", content: "Tudo que tem massa e ocupa lugar." });
  });

  it("incorpora conteúdo existente e salva novo subtópico na mesma estrutura", async () => {
    db.maybeSingle.mockResolvedValue({ data: {
      subtopics: [],
      slide_deck: [{ id: "base", title: "Ideia principal", emoji: "💡", lines: ["Base"], status: "postado" }],
    }, error: null });
    render(<SubtopicsDialog open onClose={vi.fn()} slug="quimica" title="Química" lesson="Introdução" upload={vi.fn()} />);
    await screen.findByDisplayValue("Ideia principal");
    fireEvent.click(screen.getByRole("button", { name: "Adicionar subtópico" }));
    fireEvent.change(screen.getByLabelText("Título do subtópico 2"), { target: { value: "Matéria" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(db.upsert).toHaveBeenCalledTimes(1));
    const payload = db.upsert.mock.calls[0][0];
    expect(payload.slide_deck).toHaveLength(2);
    expect(payload.slide_deck[0].id).toBe("base");
    expect(payload.slide_deck[1]).toMatchObject({ title: "2. Matéria", status: "postado" });
    expect(payload.subtopics).toHaveLength(2);
  });

  it("abre o subtópico selecionado no checklist e devolve a estrutura salva", async () => {
    db.maybeSingle.mockResolvedValue({ data: { subtopics: [{ id: "materia", title: "Matéria", content: "Conteúdo original" }] }, error: null });
    const onSaved = vi.fn();
    render(<SubtopicsDialog open onClose={vi.fn()} slug="quimica" title="Química" lesson="Introdução" upload={vi.fn()} initialFocusId="materia" onSaved={onSaved} />);
    const content = await screen.findByLabelText("Conteúdo do subtópico 1");
    fireEvent.change(content, { target: { value: "Novo conteúdo" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(onSaved.mock.calls[0][0][0]).toMatchObject({ id: "materia", title: "Matéria", content: "Novo conteúdo", unified: true });
    expect(onSaved.mock.calls[0][1][1].activity.questions[0].id).toBe("subtopic-questao-materia-item");
    expect(db.upsert.mock.calls[0][0].slug).toBe("quimica");
  });
});
