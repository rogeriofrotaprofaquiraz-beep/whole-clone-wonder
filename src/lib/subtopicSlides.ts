import {
  ensureLessonSourceSlides,
  syncLessonSourceSlides,
  type ConvertibleSlide,
  type LessonSourceItem,
} from "./checklistSlides";
import { flattenTree, subtopicLabel, type Subtopic } from "@/components/aula/subtopicTree";

export type SubtopicSlide = ConvertibleSlide;

const bodyOf = (node: Subtopic) => node.content || (node as Subtopic & { text?: string }).text || "";
const sources = (subtopics: Subtopic[]): LessonSourceItem[] => flattenTree(subtopics).map(({ node, number }) => ({
  id: node.id,
  kind: "subtopic",
  title: subtopicLabel(number, node.title),
  content: bodyOf(node),
  image: node.image_url || undefined,
  videoUrl: node.video_url || undefined,
}));

/** Garante slide e questão para toda a estrutura, inclusive itens somente com título. */
export function ensureSubtopicSlides(slides: SubtopicSlide[], subtopics: Subtopic[] = []): SubtopicSlide[] {
  return ensureLessonSourceSlides(slides, sources(subtopics));
}

/** Atualiza os pares vinculados e preserva slides e questões independentes. */
export function syncSubtopicSlides(
  slides: SubtopicSlide[],
  subtopics: Subtopic[] = [],
  previousSubtopics: Subtopic[] = [],
): SubtopicSlide[] {
  return syncLessonSourceSlides(slides, sources(subtopics), sources(previousSubtopics), "subtopic");
}
