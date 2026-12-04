import { describe, expect, it } from "vitest";
import { checkpointCacheKey, decodeCheckpoint, encodeCheckpoint, seededRandom, shuffleWith } from "./gameCheckpoint";
import { discoveryTimeline, ELEMENT_EXPLANATIONS, resourceClues } from "./adventureDiscoveries";
import { CHEMISTRY_ERAS } from "./chemistryEras";

describe("individual game snapshots", () => {
  it("keeps each participant and each game separate", () => {
    expect(checkpointCacheKey("aluno-a", "eras")).not.toBe(checkpointCacheKey("aluno-b", "eras"));
    expect(checkpointCacheKey("aluno-a", "eras")).not.toBe(checkpointCacheKey("aluno-a", "quiz"));
  });
  it("restores resources, naval shots and nested bingo marks", () => {
    const snapshot = { collected: new Set(["galho", "silex"]), shots: new Map([[4, { hit: true }]]), marks: { 0: new Set([2, 5]) }, position: { x: -6, z: -4 }, answer: 0 };
    const restored = decodeCheckpoint<typeof snapshot>(encodeCheckpoint(snapshot));
    expect(restored.collected.has("galho")).toBe(true);
    expect(restored.shots.get(4)?.hit).toBe(true);
    expect(restored.marks[0].has(5)).toBe(true);
    expect(restored.position).toEqual({ x: -6, z: -4 });
    expect(restored.answer).toBe(0);
  });
  it("rebuilds the same question order from a saved seed", () => {
    const items = Array.from({ length: 20 }, (_, i) => i);
    const original = shuffleWith(items, seededRandom(98));
    expect(shuffleWith(items, seededRandom(98))).toEqual(original);
    expect(shuffleWith(items, seededRandom(99))).not.toEqual(original);
  });
});

describe("discovery journal", () => {
  it("adds only discovered milestones in chronological journey order", () => {
    expect(discoveryTimeline(["bronze", "fogo", "fogo"]).map((era) => era.id)).toEqual(["fogo", "bronze"]);
    expect(discoveryTimeline([])).toEqual([]);
  });
  it("provides an explanation for every discoverable element", () => {
    expect(new Set(CHEMISTRY_ERAS.map((era) => era.element.symbol)).size).toBe(13);
    for (const era of CHEMISTRY_ERAS) expect(ELEMENT_EXPLANATIONS[era.element.symbol]?.length).toBeGreaterThan(50);
  });
  it("shows clues only for missing resources", () => {
    expect(resourceClues(CHEMISTRY_ERAS[0], new Set(["galho", "silex"]))).toEqual(["🌾 Capim seco: procure ao sul (abaixo do ponto inicial)."]);
    expect(resourceClues(CHEMISTRY_ERAS[0], new Set(["galho", "silex", "capim"]))).toEqual([]);
  });
});