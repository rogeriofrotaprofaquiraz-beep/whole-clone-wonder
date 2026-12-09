import type { ConvertibleSlide } from "./checklistSlides";
import { flattenTree, subtopicLabel, type Subtopic } from "@/components/aula/subtopicTree";

export type SubtopicSlide = ConvertibleSlide;

const sourceId = (id: string) => `subtopic:${id}`;
const bodyOf = (node: Subtopic) => node.content || (node as Subtopic & { text?: string }).text || "";
const isContent = (slide: SubtopicSlide) => slide.kind !== "atividade";
const isLinked = (slide: SubtopicSlide, id?: string) =>
  (slide.sourceItemKind === "subtopic" || slide.sourceItemId?.startsWith("subtopic:")) &&
  (id === undefined || slide.sourceItemId === sourceId(id));

function matchesLegacy(slide: SubtopicSlide, node: Subtopic, number: string) {
  if (!isContent(slide) || isLinked(slide)) return false;
  return slide.title === subtopicLabel(number, node.title) && slide.lines.join("\n") === bodyOf(node);
}

function materialSlide(node: Subtopic, number: string, previous?: SubtopicSlide): SubtopicSlide {
  const lines = [bodyOf(node)];
  const contentChanged = !!previous && previous.lines.join("\n") !== lines.join("\n");
  return {
    ...previous,
    id: previous?.id || `subtopic-${node.id}`,
    title: subtopicLabel(number, node.title),
    emoji: previous?.emoji || "🌿",
    lines,
    image: node.image_url || undefined,
    videoUrl: node.video_url || undefined,
    kind: "conteudo",
    status: previous?.status || "postado",
    sourceItemId: sourceId(node.id),
    sourceItemKind: "subtopic",
    text: previous?.text && contentChanged ? { ...previous.text, html: undefined } : previous?.text,
  };
}

/** Adds missing structure slides without overwriting slides edited directly in the deck. */
export function ensureSubtopicSlides(slides: SubtopicSlide[], subtopics: Subtopic[] = []): SubtopicSlide[] {
  const next = [...slides];
  for (const { node, number } of flattenTree(subtopics)) {
    if (next.some(slide => isContent(slide) && isLinked(slide, node.id))) continue;
    const legacyIndex = next.findIndex(slide => matchesLegacy(slide, node, number));
    if (legacyIndex >= 0) next[legacyIndex] = materialSlide(node, number, next[legacyIndex]);
    else next.push(materialSlide(node, number));
  }
  return next;
}

/**
 * Makes a saved deck follow the edited structure. Other slides and all teacher-authored
 * questions stay in place; only slides linked to the structure are updated or removed.
 */
export function syncSubtopicSlides(
  slides: SubtopicSlide[],
  subtopics: Subtopic[] = [],
  previousSubtopics: Subtopic[] = [],
): SubtopicSlide[] {
  const desired = flattenTree(subtopics);
  const previous = new Map(flattenTree(previousSubtopics).map(item => [item.node.id, item]));
  const consumed = new Set<number>();
  const blocks: SubtopicSlide[][] = [];

  slides.forEach((slide, index) => { if (isLinked(slide)) consumed.add(index); });

  for (const item of desired) {
    const { node, number } = item;
    const linkedContentIndex = slides.findIndex(slide => isContent(slide) && isLinked(slide, node.id));
    let contentIndex = linkedContentIndex;
    if (contentIndex < 0) {
      contentIndex = slides.findIndex((slide, index) => {
        if (consumed.has(index) || !matchesLegacy(slide, node, number)) return false;
        return true;
      });
    }
    if (contentIndex < 0) {
      const old = previous.get(node.id);
      if (old) contentIndex = slides.findIndex((slide, index) => !consumed.has(index) && matchesLegacy(slide, old.node, old.number));
    }

    const content = materialSlide(node, number, contentIndex >= 0 ? slides[contentIndex] : undefined);
    if (contentIndex >= 0) consumed.add(contentIndex);
    const activities = slides.filter(slide => !isContent(slide) && isLinked(slide, node.id));
    blocks.push([content, ...activities]);
  }

  const preserved = slides.filter((_, index) => !consumed.has(index));
  if (!desired.length) return preserved;
  const firstConsumed = consumed.size ? Math.min(...consumed) : slides.length;
  const insertion = slides.slice(0, firstConsumed).filter((_, index) => !consumed.has(index)).length;
  return [...preserved.slice(0, insertion), ...blocks.flat(), ...preserved.slice(insertion)];
}
