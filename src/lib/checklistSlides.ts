import type { CanvasSlide, SlideHeader } from "@/components/aula/SlideCanvas";
import { newQuestion } from "./activities";

export type LessonSourceItem = {
  id: string;
  kind: "checklist" | "subtopic";
  title: string;
  content?: string;
  image?: string;
  videoUrl?: string;
};

export type ConvertibleSlide = CanvasSlide & {
  id?: string;
  status?: "nao_editado" | "editando" | "postado" | "concluido" | "revisado";
  sourceItemId?: string;
  sourceItemKind?: LessonSourceItem["kind"];
};

type SourceKind = LessonSourceItem["kind"];
type IdPart = "content" | "activity" | "question";
type ChecklistSource = { id: string; label: string; done?: boolean };

const defaultId = () => globalThis.crypto?.randomUUID?.() ?? String(Math.random());
export const lessonSourceId = (item: Pick<LessonSourceItem, "kind" | "id">) => `${item.kind}:${item.id}`;
const questionTitle = (item: LessonSourceItem) => `Questão · ${item.title}`;
const questionPrompt = (item: LessonSourceItem) => `Explique com suas palavras: ${item.title}`;
const isContent = (slide: ConvertibleSlide) => slide.kind !== "atividade";
const hasKind = (slide: ConvertibleSlide, kind: SourceKind) =>
  slide.sourceItemKind === kind || slide.sourceItemId?.startsWith(`${kind}:`);
const isLinked = (slide: ConvertibleSlide, item: LessonSourceItem) =>
  hasKind(slide, item.kind) && slide.sourceItemId === lessonSourceId(item);

function automaticId(item: LessonSourceItem, part: IdPart) {
  if (part === "content") return `${item.kind}-${item.id}`;
  if (part === "activity") return `${item.kind}-questao-${item.id}`;
  return `${item.kind}-questao-${item.id}-item`;
}

function matchesLegacy(slide: ConvertibleSlide, item: LessonSourceItem) {
  return item.kind === "subtopic" && isContent(slide) && !slide.sourceItemId &&
    slide.title === item.title && slide.lines.join("\n") === (item.content ?? "");
}

function materialContent(item: LessonSourceItem, previous?: ConvertibleSlide): ConvertibleSlide {
  const sourceLines = [item.content ?? ""];
  const lines = item.kind === "checklist" && previous ? previous.lines : sourceLines;
  const contentChanged = item.kind === "subtopic" && !!previous && previous.lines.join("\n") !== sourceLines.join("\n");
  return {
    ...previous,
    id: previous?.id || automaticId(item, "content"),
    title: item.title,
    emoji: previous?.emoji || (item.kind === "subtopic" ? "🌿" : "📌"),
    lines,
    image: item.kind === "checklist" && previous ? previous.image : item.image,
    videoUrl: item.kind === "checklist" && previous ? previous.videoUrl : item.videoUrl,
    kind: "conteudo",
    status: previous?.status || "postado",
    sourceItemId: lessonSourceId(item),
    sourceItemKind: item.kind,
    text: previous?.text && contentChanged ? { ...previous.text, html: undefined } : previous?.text,
  };
}

function isDefaultQuestion(slide: ConvertibleSlide, item: LessonSourceItem) {
  const questions = slide.activity?.questions;
  const question = questions?.[0];
  return slide.title === questionTitle(item) && questions?.length === 1 && question?.type === "aberta" &&
    question.prompt === questionPrompt(item) && (question.explanation || undefined) === (item.content?.trim() || undefined);
}

function materialQuestion(item: LessonSourceItem, previous?: ConvertibleSlide, previousItem?: LessonSourceItem): ConvertibleSlide {
  const automaticallyManaged = !previous || previous.sourceAutoQuestion === true ||
    (previous.sourceAutoQuestion !== false && !!previousItem && isDefaultQuestion(previous, previousItem));
  if (previous && !automaticallyManaged) return previous;

  const oldQuestions = previous?.activity?.questions || [];
  const first = oldQuestions[0] || { ...newQuestion("aberta"), id: automaticId(item, "question") };
  const question = {
    ...first,
    type: "aberta" as const,
    prompt: questionPrompt(item),
    explanation: item.content?.trim() || undefined,
  };
  return {
    ...previous,
    id: previous?.id || automaticId(item, "activity"),
    title: questionTitle(item),
    emoji: previous?.emoji || "🎯",
    lines: previous?.lines || [],
    kind: "atividade",
    status: previous?.status || "postado",
    sourceItemId: lessonSourceId(item),
    sourceItemKind: item.kind,
    sourceAutoQuestion: true,
    activity: { questions: [question, ...oldQuestions.slice(1)] },
  };
}

/**
 * Acrescenta um slide e uma questão aberta, ambos editáveis. O item de origem e
 * todos os slides anteriores permanecem intactos; uma nova conversão abre o par
 * existente em vez de criar duplicatas.
 */
export function convertItemToSlides(
  slides: ConvertibleSlide[],
  item: LessonSourceItem,
  header?: SlideHeader,
  createId: (part: IdPart) => string = defaultId,
  status: ConvertibleSlide["status"] = "nao_editado",
): { slides: ConvertibleSlide[]; activeIndex: number; added: number } {
  const sourceItemId = lessonSourceId(item);
  const next = [...slides];
  let contentIndex = next.findIndex(slide => isContent(slide) && isLinked(slide, item));
  let added = 0;
  const inheritedHeader = header?.image ? { image: header.image, show: true } : undefined;

  if (contentIndex < 0) contentIndex = next.findIndex(slide => matchesLegacy(slide, item));
  if (contentIndex < 0) {
    next.push({ ...materialContent(item), id: createId("content"), status, header: inheritedHeader });
    contentIndex = next.length - 1;
    added += 1;
  } else if (!isLinked(next[contentIndex], item)) {
    next[contentIndex] = { ...next[contentIndex], sourceItemId, sourceItemKind: item.kind };
  }

  const hasQuestion = next.some(slide => !isContent(slide) && isLinked(slide, item));
  if (!hasQuestion) {
    const questionSlide = materialQuestion(item);
    next.splice(contentIndex + 1, 0, {
      ...questionSlide,
      id: createId("activity"),
      status,
      sourceAutoQuestion: true,
      header: inheritedHeader,
      activity: { questions: [{ ...questionSlide.activity!.questions[0], id: createId("question") }] },
    });
    added += 1;
  }

  return added ? { slides: next, activeIndex: contentIndex, added } : { slides, activeIndex: contentIndex, added };
}

/** Garante o par slide + questão para cada item sem alterar o conteúdo já existente. */
export function ensureLessonSourceSlides(
  slides: ConvertibleSlide[],
  items: LessonSourceItem[],
  status: ConvertibleSlide["status"] = "postado",
): ConvertibleSlide[] {
  let next = slides;
  for (const item of items) {
    next = convertItemToSlides(next, item, undefined, part => automaticId(item, part), status).slides;
  }
  return next;
}

/**
 * Faz os slides vinculados acompanharem inclusões, edições, reordenações e exclusões
 * da origem. Slides independentes e questões personalizadas pelo professor são mantidos.
 */
export function syncLessonSourceSlides(
  slides: ConvertibleSlide[],
  items: LessonSourceItem[],
  previousItems: LessonSourceItem[],
  kind: SourceKind,
): ConvertibleSlide[] {
  const previousById = new Map(previousItems.map(item => [item.id, item]));
  const consumed = new Set<number>();
  const blocks: ConvertibleSlide[][] = [];
  slides.forEach((slide, index) => { if (hasKind(slide, kind)) consumed.add(index); });

  for (const item of items) {
    let contentIndex = slides.findIndex(slide => isContent(slide) && isLinked(slide, item));
    if (contentIndex < 0) contentIndex = slides.findIndex((slide, index) => !consumed.has(index) && matchesLegacy(slide, item));
    const previousItem = previousById.get(item.id);
    if (contentIndex < 0 && previousItem) {
      contentIndex = slides.findIndex((slide, index) => !consumed.has(index) && matchesLegacy(slide, previousItem));
    }

    const content = materialContent(item, contentIndex >= 0 ? slides[contentIndex] : undefined);
    if (contentIndex >= 0) consumed.add(contentIndex);
    const linkedActivities = slides.filter(slide => !isContent(slide) && isLinked(slide, item));
    const activities = linkedActivities.length
      ? linkedActivities.map(slide => materialQuestion(item, slide, previousItem))
      : [materialQuestion(item)];
    blocks.push([content, ...activities]);
  }

  const preserved = slides.filter((_, index) => !consumed.has(index));
  if (!items.length) return preserved;
  const firstConsumed = consumed.size ? Math.min(...consumed) : slides.length;
  const insertion = slides.slice(0, firstConsumed).filter((_, index) => !consumed.has(index)).length;
  return [...preserved.slice(0, insertion), ...blocks.flat(), ...preserved.slice(insertion)];
}

const checklistSources = (items: ChecklistSource[]): LessonSourceItem[] =>
  items.map(item => ({ id: item.id, kind: "checklist", title: item.label }));

export function ensureChecklistSlides(slides: ConvertibleSlide[], items: ChecklistSource[]): ConvertibleSlide[] {
  return ensureLessonSourceSlides(slides, checklistSources(items));
}

export function syncChecklistSlides(
  slides: ConvertibleSlide[],
  items: ChecklistSource[],
  previousItems: ChecklistSource[] = [],
): ConvertibleSlide[] {
  return syncLessonSourceSlides(slides, checklistSources(items), checklistSources(previousItems), "checklist");
}
