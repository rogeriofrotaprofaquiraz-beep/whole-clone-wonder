import { flattenTree, subtopicLabel, type Subtopic } from "@/components/aula/subtopicTree";
import { structureLesson } from "./courseStructure";
import { visibleToStudent } from "./lessonVisibility";
import type { ConvertibleSlide } from "./checklistSlides";
import type { Question } from "./activities";

export type CourseModule = { id: string; title: string; content: ConvertibleSlide[]; questions: Question[] };

/** Boundaries use stable node IDs, including boundaries inside nested structures. */
export function courseModules(tree: Subtopic[], publishedOnly = true): CourseModule[] {
  if (!flattenTree(tree).some(({ node }) => node.moduleStart)) return [];
  const modules: CourseModule[] = [];
  for (const { node, number } of flattenTree(tree)) {
    if (!modules.length || node.moduleStart) {
      modules.push({ id: node.id, title: node.moduleTitle?.trim() || `Módulo ${modules.length + 1}`, content: [], questions: [] });
    }
    const current = modules[modules.length - 1];
    // Descendants are visited separately, never projected twice.
    for (const slide of structureLesson([{ ...node, children: [] }])) {
      if (publishedOnly && !visibleToStudent(slide)) continue;
      if (slide.kind === "atividade") current.questions.push(...(slide.activity?.questions ?? []));
      else current.content.push({ ...slide, title: subtopicLabel(number, node.title) });
    }
  }
  return modules;
}

/** All modules contribute equally; an unfinished module is not a final grade. */
export function moduleAverage(modules: Pick<CourseModule, "id">[], grades: Record<string, number>): number | null {
  if (!modules.length || modules.some(module => !Number.isFinite(grades[module.id]))) return null;
  return Math.round(modules.reduce((sum, module) => sum + grades[module.id], 0) / modules.length * 100) / 100;
}

export function questionnairePercent(correct: number, total: number) {
  return total > 0 ? Math.round(correct / total * 10000) / 100 : 0;
}