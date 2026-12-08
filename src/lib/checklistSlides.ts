import type { CanvasSlide, SlideHeader } from "@/components/aula/SlideCanvas";
import { newQuestion } from "./activities";

export type LessonSourceItem = {
  id: string;
  kind: "checklist" | "subtopic";
  title: string;
  content?: string;
  image?: string;
};

export type ConvertibleSlide = CanvasSlide & {
  id?: string;
  status?: "nao_editado" | "editando" | "postado" | "concluido" | "revisado";
  sourceItemId?: string;
  sourceItemKind?: LessonSourceItem["kind"];
};

const defaultId = () => globalThis.crypto?.randomUUID?.() ?? String(Math.random());
export const lessonSourceId = (item: Pick<LessonSourceItem, "kind" | "id">) => `${item.kind}:${item.id}`;

/**
 * Acrescenta um slide e uma questão aberta, ambos editáveis. O item de origem e
 * todos os slides anteriores permanecem intactos; uma nova conversão abre o par
 * existente em vez de criar duplicatas.
 */
export function convertItemToSlides(
  slides: ConvertibleSlide[],
  item: LessonSourceItem,
  header?: SlideHeader,
  createId: () => string = defaultId,
): { slides: ConvertibleSlide[]; activeIndex: number; added: number } {
  const sourceItemId = lessonSourceId(item);
  const next = [...slides];
  let contentIndex = next.findIndex(slide => slide.sourceItemId === sourceItemId && slide.kind !== "atividade");
  let added = 0;
  const inheritedHeader = header?.image ? { image: header.image, show: true } : undefined;

  if (contentIndex < 0 && item.kind === "subtopic") {
    contentIndex = next.findIndex(slide => slide.kind !== "atividade" && slide.title === item.title && slide.lines.join("\n") === (item.content ?? ""));
    if (contentIndex >= 0) next[contentIndex] = { ...next[contentIndex], sourceItemId, sourceItemKind: item.kind };
  }

  if (contentIndex < 0) {
    const contentSlide: ConvertibleSlide = {
      id: createId(),
      title: item.title,
      emoji: item.kind === "subtopic" ? "🌿" : "📌",
      lines: [item.content ?? ""],
      image: item.image,
      kind: "conteudo",
      status: "nao_editado",
      sourceItemId,
      sourceItemKind: item.kind,
      header: inheritedHeader,
    };
    next.push(contentSlide);
    contentIndex = next.length - 1;
    added += 1;
  }

  const hasQuestion = next.some(slide => slide.sourceItemId === sourceItemId && slide.kind === "atividade");
  if (!hasQuestion) {
    const questionSlide: ConvertibleSlide = {
      id: createId(),
      title: `Questão · ${item.title}`,
      emoji: "🎯",
      lines: [],
      kind: "atividade",
      status: "nao_editado",
      sourceItemId,
      sourceItemKind: item.kind,
      header: inheritedHeader,
      activity: {
        questions: [{
          ...newQuestion("aberta"),
          id: createId(),
          prompt: `Explique com suas palavras: ${item.title}`,
          explanation: item.content?.trim() || undefined,
        }],
      },
    };
    next.splice(contentIndex + 1, 0, questionSlide);
    added += 1;
  }

  return added ? { slides: next, activeIndex: contentIndex, added } : { slides, activeIndex: contentIndex, added };
}
