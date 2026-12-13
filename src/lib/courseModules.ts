import { flattenTree, subtopicLabel, type Subtopic } from "@/components/aula/subtopicTree";
import { structureLesson } from "./courseStructure";
import { visibleToStudent } from "./lessonVisibility";
import type { ConvertibleSlide } from "./checklistSlides";
import type { Question } from "./activities";

export type CourseModule = { id: string; title: string; weight?: number; content: ConvertibleSlide[]; questions: Question[] };

export const validModuleWeight = (weight: number) => Number.isFinite(weight) && weight > 0;

/** Boundaries use stable node IDs, including boundaries inside nested structures. */
export function courseModules(tree: Subtopic[], publishedOnly = true): CourseModule[] {
  if (!flattenTree(tree).some(({ node }) => node.moduleStart)) return [];
  const modules: CourseModule[] = [];
  for (const { node, number } of flattenTree(tree)) {
    if (!modules.length || node.moduleStart) {
      modules.push({ id: node.id, title: node.moduleTitle?.trim() || `Módulo ${modules.length + 1}`, weight: node.moduleWeight ?? 1, content: [], questions: [] });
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

/** Legacy modules default to weight 1; unfinished or invalid modules have no final grade. */
export function moduleAverage(modules: Pick<CourseModule, "id" | "weight">[], grades: Record<string, number>): number | null {
  if (!modules.length || modules.some(module => !Number.isFinite(grades[module.id]) || !validModuleWeight(module.weight ?? 1))) return null;
  const totalWeight = modules.reduce((sum, module) => sum + (module.weight ?? 1), 0);
  return Math.round(modules.reduce((sum, module) => sum + grades[module.id] * (module.weight ?? 1), 0) / totalWeight * 100) / 100;
}

export function questionnairePercent(correct: number, total: number) {
  return total > 0 ? Math.round(correct / total * 10000) / 100 : 0;
}