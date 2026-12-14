import type { ConvertibleSlide } from "@/lib/checklistSlides";

export type Subtopic = { id: string; title: string; content: string; objective?: string; bnccSkills?: string[]; curiosity?: string; everydayApplication?: string; activityPrompt?: string; children?: Subtopic[]; image_url?: string; video_url?: string; material?: ConvertibleSlide; exercises?: ConvertibleSlide[]; unified?: boolean; moduleStart?: boolean; moduleTitle?: string; moduleWeight?: number };

export const newId = () => Math.random().toString(36).slice(2, 10);
export const blank = (): Subtopic => ({ id: newId(), title: "", content: "", children: [] });

type Path = number[];
const mapAt = (list: Subtopic[], path: Path, fn: (siblings: Subtopic[], i: number) => Subtopic[]): Subtopic[] => {
  if (path.length === 1) return fn(list, path[0]);
  const [h, ...rest] = path;
  return list.map((n, i) => (i === h ? { ...n, children: mapAt(n.children ?? [], rest, fn) } : n));
};

export const updateNode = (l: Subtopic[], p: Path, patch: Partial<Subtopic>) => mapAt(l, p, (s, i) => s.map((n, j) => (j === i ? { ...n, ...patch } : n)));
export const removeNode = (l: Subtopic[], p: Path) => mapAt(l, p, (s, i) => s.filter((_, j) => j !== i));
export const addChild = (l: Subtopic[], p: Path, node: Subtopic = blank()) => mapAt(l, p, (s, i) => s.map((n, j) => (j === i ? { ...n, children: [...(n.children ?? []), node] } : n)));
export const addSiblingAfter = (l: Subtopic[], p: Path, node: Subtopic = blank()) => mapAt(l, p, (s, i) => [...s.slice(0, i + 1), node, ...s.slice(i + 1)]);
export const moveNode = (l: Subtopic[], p: Path, d: number) => mapAt(l, p, (s, i) => {
  const j = i + d; if (j < 0 || j >= s.length) return s;
  const c = [...s]; [c[i], c[j]] = [c[j], c[i]]; return c;
});
/** Turns the item into a sub-level of the item above it. */
export const indentNode = (l: Subtopic[], p: Path) => mapAt(l, p, (s, i) => {
  if (i === 0) return s;
  const c = [...s]; const [n] = c.splice(i, 1);
  c[i - 1] = { ...c[i - 1], children: [...(c[i - 1].children ?? []), n] }; return c;
});
/** Moves the item one level up, right after its parent. */
export const outdentNode = (l: Subtopic[], p: Path): Subtopic[] => {
  if (p.length < 2) return l;
  const parentPath = p.slice(0, -1); const idx = p[p.length - 1];
  let moved: Subtopic | null = null;
  const without = mapAt(l, parentPath, (s, i) => s.map((n, j) => {
    if (j !== i) return n; const ch = [...(n.children ?? [])]; [moved] = ch.splice(idx, 1); return { ...n, children: ch };
  }));
  return mapAt(without, parentPath, (s, i) => [...s.slice(0, i + 1), moved!, ...s.slice(i + 1)]);
};

/** Removes empty titles at every depth. */
export const cleanTree = (l: Subtopic[]): Subtopic[] =>
  l.filter((n) => n.title.trim()).map((n) => ({ ...n, children: cleanTree(n.children ?? []) }));

/** Depth-first list with numbering like 1, 1.1, 1.1.1. */
export const flattenTree = (l: Subtopic[] = [], prefix = ""): { node: Subtopic; number: string; depth: number }[] =>
  l.flatMap((n, i) => {
    const number = prefix ? `${prefix}.${i + 1}` : `${i + 1}`;
    return [{ node: n, number, depth: number.split(".").length - 1 }, ...flattenTree(n.children ?? [], number)];
  });

/** True when the teacher already typed an outline number such as "1.1 Matéria". */
export const hasOwnNumber = (title = "") => /^\s*\d+(?:\.\d+)*\.?\s+\S/.test(title);

/** Label shown to students and in slides: keeps the typed number instead of adding a second one. */
export const subtopicLabel = (number: string, title = "") => (hasOwnNumber(title) ? title.trim() : `${number}. ${title}`);
