import { describe, expect, it } from "vitest";
import { convertItemToSlides, ensureChecklistSlides, lessonSourceId, syncChecklistSlides, type ConvertibleSlide, type LessonSourceItem } from "./checklistSlides";

const ids = () => {
  let value = 0;
  return () => `new-${++value}`;
};

const item: LessonSourceItem = {
  id: "sub-1",
  kind: "subtopic",
  title: "1. Matéria",
  content: "Matéria é tudo que tem massa e ocupa lugar.",
  image: "https://example.com/materia.png",
};

describe("conversão do checklist e dos subtópicos", () => {
  it("cria um slide e uma questão editáveis com o conteúdo e a imagem originais", () => {
    const result = convertItemToSlides([], item, undefined, ids());

    expect(result.added).toBe(2);
    expect(result.activeIndex).toBe(0);
    expect(result.slides).toHaveLength(2);
    expect(result.slides[0]).toMatchObject({
      title: item.title,
      lines: [item.content],
      image: item.image,
      kind: "conteudo",
      status: "nao_editado",
      sourceItemId: "subtopic:sub-1",
    });
    expect(result.slides[1]).toMatchObject({ kind: "atividade", status: "nao_editado", sourceItemId: "subtopic:sub-1" });
    expect(result.slides[1].activity?.questions[0]).toMatchObject({
      type: "aberta",
      prompt: "Explique com suas palavras: 1. Matéria",
      explanation: item.content,
    });
  });

  it("preserva todos os slides já lançados e acrescenta o novo par ao final", () => {
    const existing: ConvertibleSlide[] = [
      { id: "old-1", title: "Ideia principal", emoji: "💡", lines: ["Texto já publicado"], status: "postado" },
      { id: "old-2", title: "Questão antiga", emoji: "🎯", lines: [], kind: "atividade", activity: { questions: [] }, status: "postado" },
    ];
    const result = convertItemToSlides(existing, { id: "custom-1", kind: "checklist", title: "Conferir ligações" }, undefined, ids());

    expect(result.slides.slice(0, 2)).toEqual(existing);
    expect(result.slides.slice(2)).toHaveLength(2);
    expect(result.slides[2]).toMatchObject({ title: "Conferir ligações", lines: [""], sourceItemId: "checklist:custom-1" });
  });

  it("não duplica o slide nem a questão quando o mesmo item é convertido novamente", () => {
    const first = convertItemToSlides([], item, undefined, ids());
    const second = convertItemToSlides(first.slides, item, undefined, ids());

    expect(second.added).toBe(0);
    expect(second.slides).toBe(first.slides);
    expect(second.activeIndex).toBe(0);
  });

  it("vincula um slide antigo de subtópico sem duplicar ou alterar seu conteúdo", () => {
    const legacy: ConvertibleSlide = { id: "legacy-1", title: item.title, emoji: "🌿", lines: [item.content!], status: "postado" };
    const result = convertItemToSlides([legacy], item, undefined, ids());

    expect(result.slides).toHaveLength(2);
    expect(result.slides[0]).toMatchObject({ id: "legacy-1", title: item.title, lines: [item.content], status: "postado", sourceItemId: "subtopic:sub-1" });
    expect(result.slides[1].kind).toBe("atividade");
  });

  it("aproveita um slide automático já vinculado e adiciona somente a questão", () => {
    const automatic: ConvertibleSlide = {
      id: "automatic-1",
      title: item.title,
      emoji: "🌿",
      lines: [item.content!],
      image: item.image,
      sourceItemId: lessonSourceId(item),
      sourceItemKind: item.kind,
    };
    const result = convertItemToSlides([automatic], item, undefined, ids());

    expect(result.added).toBe(1);
    expect(result.slides[0]).toBe(automatic);
    expect(result.slides).toHaveLength(2);
    expect(result.slides[1].kind).toBe("atividade");
  });

  it("cria automaticamente os pares dos itens personalizados, já visíveis para o aluno", () => {
    const result = ensureChecklistSlides([], [{ id: "custom-1", label: "Conferir referências", done: false }]);

    expect(result).toHaveLength(2);
    expect(result.map(slide => slide.id)).toEqual(["checklist-custom-1", "checklist-questao-custom-1"]);
    expect(result.every(slide => slide.status === "postado")).toBe(true);
    expect(result[1].activity?.questions[0].prompt).toBe("Explique com suas palavras: Conferir referências");
    expect(ensureChecklistSlides(result, [{ id: "custom-1", label: "Conferir referências", done: true }])).toBe(result);
  });

  it("sincroniza inclusão, renomeação, ordem e exclusão sem apagar personalizações", () => {
    const independent: ConvertibleSlide = { id: "base", title: "Base", emoji: "💡", lines: ["Conteúdo independente"], status: "postado" };
    const before = [{ id: "a", label: "Item A", done: false }, { id: "b", label: "Item B", done: false }];
    const saved = ensureChecklistSlides([independent], before);
    saved[1] = { ...saved[1], lines: ["Texto preparado pelo professor"], image: "imagem.png" };
    saved[2] = { ...saved[2], title: "Pergunta personalizada", sourceAutoQuestion: false };

    const renamed = syncChecklistSlides(saved, [{ ...before[0], label: "Item A renomeado" }, before[1]], before);
    expect(renamed[1]).toMatchObject({ title: "Item A renomeado", lines: ["Texto preparado pelo professor"], image: "imagem.png" });
    expect(renamed[2].title).toBe("Pergunta personalizada");

    const reordered = syncChecklistSlides(renamed, [before[1], { ...before[0], label: "Item A renomeado" }], [{ ...before[0], label: "Item A renomeado" }, before[1]]);
    expect(reordered.map(slide => slide.sourceItemId || slide.id)).toEqual(["base", "checklist:b", "checklist:b", "checklist:a", "checklist:a"]);

    const removed = syncChecklistSlides(reordered, [before[1]], [before[1], { ...before[0], label: "Item A renomeado" }]);
    expect(removed.map(slide => slide.sourceItemId || slide.id)).toEqual(["base", "checklist:b", "checklist:b"]);
  });
});
