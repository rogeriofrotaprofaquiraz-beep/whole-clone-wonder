import { describe, expect, it } from "vitest";
import type { Subtopic } from "@/components/aula/subtopicTree";
import { ensureSubtopicSlides, syncSubtopicSlides, type SubtopicSlide } from "./subtopicSlides";

const tree: Subtopic[] = [
  { id: "a", title: "O que é Química Geral?", content: "Introdução à Química.", image_url: "capa.png", video_url: "https://youtu.be/abcdefghijk", children: [
    { id: "b", title: "Matéria", content: "", children: [] },
  ] },
];

describe("sincronização da estrutura com a aula do aluno", () => {
  it("converte automaticamente cada item em slide e questão, inclusive somente com título", () => {
    const existing: SubtopicSlide[] = [{ id: "base", title: "Ideia principal", emoji: "💡", lines: ["Base"], status: "postado" }];
    const result = ensureSubtopicSlides(existing, tree);

    expect(result).toHaveLength(5);
    expect(result[0]).toBe(existing[0]);
    expect(result[1]).toMatchObject({ title: "1. O que é Química Geral?", lines: ["Introdução à Química."], image: "capa.png", videoUrl: "https://youtu.be/abcdefghijk", status: "postado", sourceItemId: "subtopic:a" });
    expect(result[2]).toMatchObject({ kind: "atividade", status: "postado", sourceItemId: "subtopic:a", sourceAutoQuestion: true });
    expect(result[2].activity?.questions[0]).toMatchObject({ type: "aberta", prompt: "Explique com suas palavras: 1. O que é Química Geral?", explanation: "Introdução à Química." });
    expect(result[3]).toMatchObject({ title: "1.1. Matéria", lines: [""], status: "postado", sourceItemId: "subtopic:b" });
    expect(result[4]).toMatchObject({ kind: "atividade", sourceItemId: "subtopic:b" });
  });

  it("não duplica itens nem sobrescreve um slide editado diretamente ao apenas abrir a aula", () => {
    const edited: SubtopicSlide[] = [{ id: "editado", title: "Título personalizado", emoji: "🌿", lines: ["Texto personalizado"], sourceItemId: "subtopic:a", sourceItemKind: "subtopic", status: "postado" }];
    const result = ensureSubtopicSlides(edited, [{ ...tree[0], children: [] }]);

    expect(result).toHaveLength(2);
    expect(result[0]).toBe(edited[0]);
    expect(result.filter(slide => slide.sourceItemId === "subtopic:a")).toHaveLength(2);
    expect(result[1].kind).toBe("atividade");
  });

  it("atualiza título, texto, imagem, vídeo e a pergunta automática ao salvar a estrutura", () => {
    const saved = ensureSubtopicSlides([], [{ ...tree[0], children: [] }]);
    saved[0] = { ...saved[0], id: "a-slide", status: "editando", text: { size: 22, html: "<p>Texto antigo</p>" } };
    const changed: Subtopic[] = [{ ...tree[0], title: "Título novo", content: "Texto novo", image_url: "nova.png", children: [] }];
    const result = syncSubtopicSlides(saved, changed, [{ ...tree[0], children: [] }]);

    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({ id: "a-slide", title: "1. Título novo", lines: ["Texto novo"], image: "nova.png", videoUrl: "https://youtu.be/abcdefghijk", status: "editando", text: { size: 22, html: undefined } });
    expect(result[1].title).toBe("Questão · 1. Título novo");
    expect(result[1].activity?.questions[0]).toMatchObject({ prompt: "Explique com suas palavras: 1. Título novo", explanation: "Texto novo" });
  });

  it("reconhece slides automáticos antigos mesmo depois de renomear o item", () => {
    const legacy: SubtopicSlide[] = [{ id: "legado", title: "1. Nome antigo", emoji: "🌿", lines: ["Conteúdo antigo"], status: "postado" }];
    const before: Subtopic[] = [{ id: "a", title: "Nome antigo", content: "Conteúdo antigo", children: [] }];
    const after: Subtopic[] = [{ id: "a", title: "Nome novo", content: "Conteúdo novo", children: [] }];
    const result = syncSubtopicSlides(legacy, after, before);

    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({ id: "legado", title: "1. Nome novo", lines: ["Conteúdo novo"], sourceItemId: "subtopic:a" });
    expect(result[1].kind).toBe("atividade");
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

  it("mantém os pares e segue a nova ordem da estrutura", () => {
    const saved = ensureSubtopicSlides([], tree);
    const reordered: Subtopic[] = [{ ...tree[0], children: [] }, { ...tree[0].children![0], title: "Matéria e energia" }];
    const result = syncSubtopicSlides(saved, reordered, tree);

    expect(result.map(slide => [slide.sourceItemId, slide.kind || "conteudo"])).toEqual([
      ["subtopic:a", "conteudo"], ["subtopic:a", "atividade"], ["subtopic:b", "conteudo"], ["subtopic:b", "atividade"],
    ]);
    expect(result[2].title).toBe("2. Matéria e energia");
  });

  it("preserva uma questão personalizada pelo professor", () => {
    const before = [{ ...tree[0], children: [] }];
    const saved = ensureSubtopicSlides([], before);
    saved[1] = {
      ...saved[1],
      title: "Questão preparada pelo professor",
      sourceAutoQuestion: false,
      activity: { questions: [{ ...saved[1].activity!.questions[0], prompt: "Compare matéria e energia." }] },
    };
    const result = syncSubtopicSlides(saved, [{ ...before[0], title: "Novo nome" }], before);

    expect(result[1].title).toBe("Questão preparada pelo professor");
    expect(result[1].activity?.questions[0].prompt).toBe("Compare matéria e energia.");
  });
});
