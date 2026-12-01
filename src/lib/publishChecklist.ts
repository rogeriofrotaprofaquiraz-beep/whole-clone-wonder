import { flattenTree, type Subtopic } from "@/components/aula/subtopicTree";

export const CHECKLIST_ITEMS_KEY = "__publish_checklist";
export const SUBTOPIC_CHECKLIST_KEY = "__subtopic_checklist";

export function subtopicChecklist(items: Subtopic[] = [], settings?: Record<string, string> | null) {
  let completed: string[] = [];
  try {
    const saved = JSON.parse(settings?.[SUBTOPIC_CHECKLIST_KEY] || "[]");
    if (Array.isArray(saved)) completed = saved.filter(id => typeof id === "string");
  } catch { /* Invalid legacy settings start unchecked. */ }
  return flattenTree(items).map(({ node, number, depth }) => ({
    id: node.id, label: node.title, number, depth, done: completed.includes(node.id),
  }));
}

export function saveSubtopicChecklist(settings: Record<string, string> | null | undefined, items: { id: string; done: boolean }[]): Record<string, string> {
  return { ...settings, [SUBTOPIC_CHECKLIST_KEY]: JSON.stringify(items.filter(item => item.done).map(item => item.id)) };
}

export type PublishChecklistItem = { id: string; label: string; done: boolean };

export function checklistItems(settings: Record<string, string> | null | undefined): PublishChecklistItem[] {
  try {
    const value = JSON.parse(settings?.[CHECKLIST_ITEMS_KEY] || "[]");
    return Array.isArray(value) ? value.filter(item => item && typeof item.id === "string" && typeof item.label === "string").map(item => ({ id: item.id, label: item.label, done: !!item.done })) : [];
  } catch { return []; }
}

export function saveChecklistItems(settings: Record<string, string> | null | undefined, items: PublishChecklistItem[]): Record<string, string> {
  const next: Record<string, string> = { ...(settings || {}) };
  next[CHECKLIST_ITEMS_KEY] = JSON.stringify(items);
  return next;
}

export function addChecklistItem(items: PublishChecklistItem[], label: string, id: string) {
  const clean = label.trim();
  return clean ? [...items, { id, label: clean, done: false }] : items;
}

export function renameChecklistItem(items: PublishChecklistItem[], id: string, label: string) {
  return items.map(item => item.id === id ? { ...item, label: label.trim() } : item);
}

export function removeChecklistItem(items: PublishChecklistItem[], id: string) {
  return items.filter(item => item.id !== id);
}
