export const CHECKLIST_ITEMS_KEY = "__publish_checklist";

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
