import { describe, expect, it } from "vitest";
import type { Subtopic } from "@/components/aula/subtopicTree";
import { ensureSubtopicSlides, syncSubtopicSlides, type SubtopicSlide } from "./subtopicSlides";

const tree: Subtopic[] = [
  { id: "a", title: "O que é Química Geral?", content: "Introdução à Química.", image_url: "capa.png", video_url: "https://youtu.be/abcdefghijk", children: [
    { id: "b", title: "Matéria", content: "", children: [] },
  ] },
];

describe("sincronização da estrutura com a aula do aluno", () => {
  it("inclui itens somente com título e mantém o conteúdo já existente", () => {
    const existing: SubtopicSlide[] = [{ id: "base", title: "Ideia principal", emoji: "💡", lines: ["Base"], status: "postado" }];
    const result = ensureSubtopicSlides(existing, tree);

    expect(result).toHaveLength(3);
    expect(result[0]).toBe(existing[0]);
    expect(result[1]).toMatchObject({ title: "1. O que é Química Geral?", lines: ["Introdução à Química."], image: "capa.png", videoUrl: "https://youtu.be/abcdefghijk", status: "postado", sourceItemId: "subtopic:a" });
    expect(result[2]).toMatchObject({ title: "1.1. Matéria", lines: [""], status: "postado", sourceItemId: "subtopic:b" });
  });

  it("não duplica itens nem sobrescreve um slide editado diretamente", () => {
    const edited: SubtopicSlide[] = [{ id: "editado", title: "Título personalizado", emoji: "🌿", lines: ["Texto personalizado"], sourceItemId: "subtopic:a", sourceItemKind: "subtopic", status: "postado" }];
    const result = ensureSubtopicSlides(edited, [tree[0]]);

    expect(result).toHaveLength(2);
    expect(result[0]).toBe(edited[0]);
    expect(result.filter(slide => slide.sourceItemId === "subtopic:a")).toHaveLength(1);
  });

  it("atualiza título, texto, imagem e vídeo ao salvar a estrutura", () => {
    const saved: SubtopicSlide[] = [{ id: "a-slide", title: "1. Título antigo", emoji: "🌿", lines: ["Texto antigo"], image: "antiga.png", text: { size: 22, html: "<p>Texto antigo</p>" }, sourceItemId: "subtopic:a", sourceItemKind: "subtopic", status: "editando" }];
    const changed: Subtopic[] = [{ ...tree[0], title: "Título novo", content: "Texto novo", image_url: "nova.png", children: [] }];
    const result = syncSubtopicSlides(saved, changed);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: "a-slide", title: "1. Título novo", lines: ["Texto novo"], image: "nova.png", videoUrl: "https://youtu.be/abcdefghijk", status: "editando", text: { size: 22, html: undefined } });
  });

  it("reconhece slides automáticos antigos mesmo depois de renomear o item", () => {
    const legacy: SubtopicSlide[] = [{ id: "legado", title: "1. Nome antigo", emoji: "🌿", lines: ["Conteúdo antigo"], status: "postado" }];
    const before: Subtopic[] = [{ id: "a", title: "Nome antigo", content: "Conteúdo antigo", children: [] }];
    const after: Subtopic[] = [{ id: "a", title: "Nome novo", content: "Conteúdo novo", children: [] }];
    const result = syncSubtopicSlides(legacy, after, before);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: "legado", title: "1. Nome novo", lines: ["Conteúdo novo"], sourceItemId: "subtopic:a" });
  });

  it("remove somente o slide e a questão ligados ao item excluído", () => {
    const saved: SubtopicSlide[] = [
      { id: "base", title: "Ideia principal", emoji: "💡", lines: ["Base"], status: "postado" },
      { id: "a-slide", title: "1. Item", emoji: "🌿", lines: ["Texto"], sourceItemId: "subtopic:a", sourceItemKind: "subtopic", status: "postado" },
      { id: "a-question", title: "Questão", emoji: "🎯", lines: [], kind: "atividade", sourceItemId: "subtopic:a", sourceItemKind: "subtopic", activity: { questions: [] }, status: "postado" },
      { id: "other", title: "Questão independente", emoji: "🎯", lines: [], kind: "atividade", activity: { questions: [] }, status: "postado" },
    ];
    const result = syncSubtopicSlides(saved, []);

    expect(result.map(slide => slide.id)).toEqual(["base", "other"]);
  });

  it("mantém as questões vinculadas e segue a nova ordem da estrutura", () => {
    const saved = ensureSubtopicSlides([], tree);
    const question: SubtopicSlide = { id: "q", title: "Questão", emoji: "🎯", lines: [], kind: "atividade", sourceItemId: "subtopic:a", sourceItemKind: "subtopic", activity: { questions: [] }, status: "postado" };
    const reordered: Subtopic[] = [{ ...tree[0], children: [] }, { ...tree[0].children![0], title: "Matéria e energia" }];
    const result = syncSubtopicSlides([saved[0], question, saved[1]], reordered);

    expect(result.map(slide => [slide.sourceItemId, slide.kind || "conteudo"])).toEqual([
      ["subtopic:a", "conteudo"], ["subtopic:a", "atividade"], ["subtopic:b", "conteudo"],
    ]);
    expect(result[2].title).toBe("2. Matéria e energia");
  });
});
