/** JSON-safe snapshots; collections must retain their runtime types on resume. */
export function encodeCheckpoint(value: unknown): string {
  return JSON.stringify(value, (_key, item) => item instanceof Set
    ? { __checkpoint: "set", values: [...item] }
    : item instanceof Map ? { __checkpoint: "map", values: [...item] } : item);
}

export function decodeCheckpoint<T>(value: string): T {
  return JSON.parse(value, (_key, item) => item?.__checkpoint === "set"
    ? new Set(item.values) : item?.__checkpoint === "map" ? new Map(item.values) : item) as T;
}

export const checkpointCacheKey = (user: string, game: string) => `game-checkpoint:v1:${user}:${game}`;

export function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function shuffleWith<T>(items: T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}