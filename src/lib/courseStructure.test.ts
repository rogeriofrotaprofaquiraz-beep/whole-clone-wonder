import { describe, expect, it } from "vitest";
import { structureLesson, unifiedSettings, unifiedStructure } from "./courseStructure";
import { checklistItems, saveChecklistItems, subtopicChecklist } from "./publishChecklist";

describe("estrutura única do curso", () => {
  it("mantém uma estrutura excluída vazia sem restaurar conteúdo automático", () => {
    const settings = unifiedSettings([], {});
    expect(unifiedStructure([], [{ id: "old", title: "Antigo", emoji: "", lines: [] }], settings)).toEqual([]);
    expect(structureLesson([])).toEqual([]);
  });
  it("reúne checklist e subtópicos sem duplicar ao reabrir", () => {
    const settings = saveChecklistItems({}, [{ id: "check", label: "Experimento", done: true }]);
    const tree = unifiedStructure([{ id: "sub", title: "Matéria", content: "Texto" }], [], settings);
    expect(tree.map(node => node.id)).toEqual(["sub", "check"]);
    expect(unifiedStructure(tree, structureLesson(tree), settings)).toEqual(tree);
    const nextSettings = unifiedSettings(tree, settings);
    expect(checklistItems(nextSettings)).toEqual([]);
    expect(subtopicChecklist(tree, nextSettings).find(item => item.id === "check")?.done).toBe(true);
  });
  it("preserva exercícios, IDs de respostas e mídia publicados", () => {
    const activity = { id: "ex", title: "Avaliação", emoji: "🎯", lines: [], kind: "atividade" as const, activity: { questions: [{ id: "q", type: "aberta" as const, prompt: "Explique", explanation: "Gabarito" }] } };
    const material = { id: "original", title: "Texto", emoji: "", lines: ["Original"], image: "imagem", header: { image: "capa" } };
    const tree = unifiedStructure([], [material, activity]);
    const deck = structureLesson(tree);
    expect(deck.find(slide => slide.id === "ex")).toEqual(activity);
    expect(deck.find(slide => slide.id === "original")).toMatchObject(material);
  });
  it("reordena e exclui somente os itens da estrutura com seus exercícios", () => {
    const tree = unifiedStructure([{ id: "a", title: "A", content: "A" }, { id: "b", title: "B", content: "B" }]);
    expect(structureLesson([tree[1], tree[0]]).map(slide => slide.id)).toEqual(["subtopic-b", "subtopic-questao-b", "subtopic-a", "subtopic-questao-a"]);
    expect(structureLesson([tree[1]]).map(slide => slide.id)).toEqual(["subtopic-b", "subtopic-questao-b"]);
  });
  it("migra árvores mistas sem ocultar checklist e slides legados", () => {
    const settings = saveChecklistItems({}, [{ id: "legacy-check", label: "Experimento antigo", done: true }]);
    const legacySlide = { id: "legacy-slide", title: "Texto preservado", emoji: "📘", lines: ["Conteúdo antigo"], kind: "conteudo" as const, image: "imagem-antiga" };
    const tree = unifiedStructure(
      [{ id: "partial", title: "Item já convertido", content: "Texto novo", unified: true }],
      [legacySlide],
      settings,
    );

    expect(tree.map(item => item.id)).toEqual(["material-legacy-slide", "partial", "legacy-check"]);
    expect(tree[0].material).toMatchObject({ id: "legacy-slide", image: "imagem-antiga", lines: ["Conteúdo antigo"] });
    expect(tree.find(item => item.id === "legacy-check")?.title).toBe("Experimento antigo");
    expect(structureLesson(tree).some(slide => slide.id === "legacy-slide")).toBe(true);
  });

  it("recupera texto e mídia de slides legados ao abrir uma árvore sem conteúdo local", () => {
    const legacyMaterial = {
      id: "legacy-material",
      title: "Texto legado",
      emoji: "📘",
      lines: ["Conteúdo que já estava salvo.", "Segunda parte do texto."],
      image: "https://example.test/quimica.png",
      videoUrl: "https://example.test/aula",
      kind: "conteudo" as const,
      status: "postado" as const,
      sourceItemId: "subtopic:legacy-topic",
      sourceItemKind: "subtopic" as const,
    };
    const tree = unifiedStructure(
      [{ id: "legacy-topic", title: "Matéria", content: "" }],
      [legacyMaterial],
    );

    expect(tree[0].content).toBe("Conteúdo que já estava salvo.\\nSegunda parte do texto.");
    expect(tree[0].image_url).toBe("https://example.test/quimica.png");
    expect(tree[0].video_url).toBe("https://example.test/aula");
    expect(structureLesson(tree)[0]).toMatchObject({
      id: "legacy-material",
      lines: ["Conteúdo que já estava salvo.", "Segunda parte do texto."],
      image: "https://example.test/quimica.png",
      videoUrl: "https://example.test/aula",
    });
  });

});