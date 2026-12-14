import { flattenTree, subtopicLabel, type Subtopic } from "@/components/aula/subtopicTree";
import { ensureSubtopicSlides } from "./subtopicSlides";
import { checklistItems, saveChecklistItems, saveSubtopicChecklist, subtopicChecklist } from "./publishChecklist";
import { ensureChecklistSlides, type ConvertibleSlide } from "./checklistSlides";

/** Adopts old content without changing question IDs, payloads or media. */
export function unifiedStructure(tree: Subtopic[] = [], deck: ConvertibleSlide[] = [], settings?: Record<string, string> | null): Subtopic[] {
  // Only the persisted migration marker proves the whole structure was migrated.
  // A single unified node is not enough: mixed legacy trees must still import
  // their checklist entries and independent slides instead of silently hiding them.
  if (settings?.__course_structure === "1") return tree;
  const checklist = checklistItems(settings);
  const checklistIds = new Set(checklist.map(item => item.id));
  // Checklist entries are represented by the checklist source, not re-created as subtopics.
  // Remove already-projected checklist nodes before rebuilding them from settings,
  // otherwise reopening an unmigrated mixed tree duplicates each checklist item.
  const curricularNodes = tree.filter(node => !checklistIds.has(node.id));
  const slides = ensureChecklistSlides(ensureSubtopicSlides(deck, curricularNodes), checklist);
  const used = new Set<ConvertibleSlide>();
  const attach = (nodes: Subtopic[]): Subtopic[] => nodes.map(node => {
    const linked = slides.filter(slide => slide.sourceItemId === `subtopic:${node.id}`);
    linked.forEach(slide => used.add(slide));
    const material = linked.find(slide => slide.kind !== "atividade");
    return { ...node, content: node.content || material?.lines.join("\n") || "", image_url: node.image_url || material?.image, video_url: node.video_url || material?.videoUrl, unified: true, material, exercises: linked.filter(slide => slide.kind === "atividade"), children: attach(node.children ?? []) };
  });
  const result = attach(curricularNodes);
  for (const item of checklist) {
    const linked = slides.filter(slide => slide.sourceItemId === `checklist:${item.id}`);
    linked.forEach(slide => used.add(slide));
    const material = linked.find(slide => slide.kind !== "atividade");
    result.push({ id: item.id, title: item.label, content: material?.lines.join("\n") ?? "", image_url: material?.image, video_url: material?.videoUrl, material, exercises: linked.filter(slide => slide.kind === "atividade"), children: [], unified: true });
  }
  // Every independent item remains editable in the new tree, in its saved order.
  const independent: Subtopic[] = [];
  slides.forEach((slide, index) => {
    if (used.has(slide)) return;
    independent.push({ id: `material-${slide.id ?? index}`, title: slide.title || `Atividade ${index + 1}`, content: slide.kind === "atividade" ? "" : slide.lines.join("\n"), image_url: slide.image, video_url: slide.videoUrl, material: slide.kind === "atividade" ? undefined : slide, exercises: slide.kind === "atividade" ? [slide] : [], unified: true, children: [] });
  });
  return [...independent, ...result];
}

/** The lesson player consumes this projection; it is not another authoring surface. */
export function structureLesson(tree: Subtopic[]): ConvertibleSlide[] {
  return flattenTree(tree).flatMap(({ node, number }) => {
    const material = node.material;
    const content: ConvertibleSlide = {
      ...material, id: material?.id ?? `subtopic-${node.id}`, title: material?.title === node.title ? node.title : subtopicLabel(number, node.title),
      emoji: material?.emoji ?? "🌿", lines: node.content.split("\n"), image: node.image_url, videoUrl: node.video_url,
      kind: "conteudo", status: material?.status ?? "postado",
    };
    const exercises = node.exercises ?? [];
    const activityOnly = !material && !node.content && exercises.length > 0;
    return [...(activityOnly ? [] : [content]), ...exercises];
  });
}

export function unifiedSettings(tree: Subtopic[], settings?: Record<string, string> | null) {
  const completed = new Set([...subtopicChecklist(tree, settings).filter(item => item.done).map(item => item.id), ...checklistItems(settings).filter(item => item.done).map(item => item.id)]);
  return { ...saveSubtopicChecklist(saveChecklistItems(settings, []), flattenTree(tree).map(({ node }) => ({ id: node.id, done: completed.has(node.id) }))), __course_structure: "1" };
}
