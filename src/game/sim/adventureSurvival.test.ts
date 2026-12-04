import { describe, expect, it } from "vitest";
import { INITIAL_SURVIVAL, SURVIVAL, addBranches, applySurvivalAction, cameraRelativeMovement, isNight, stepSurvival, survivalProtection } from "./adventureSurvival";
import { PERIODIC_CELLS, visibleElement } from "@/lib/periodicDiscoveries";

it("screen arrows follow the flattened camera direction and diagonals stay normalized", () => {
  expect(cameraRelativeMovement({ x: 0, z: -1 }, { x: 0, z: -1 })).toEqual({ x: 0, z: -1 });
  expect(cameraRelativeMovement({ x: 1, z: 0 }, { x: 0, z: -1 })).toEqual({ x: 1, z: 0 });
  const diagonal = cameraRelativeMovement({ x: 1, z: -1 }, { x: 0, z: -1 });
  expect(Math.hypot(diagonal.x, diagonal.z)).toBeCloseTo(1);
  expect(cameraRelativeMovement({ x: 0, z: -1 }, { x: 1, z: 0 }).x).toBeCloseTo(1);
});

it("branches are stored up to twelve and each one feeds the fire for sixty seconds", () => {
  const stocked = addBranches(INITIAL_SURVIVAL, 20);
  expect(stocked.wood).toBe(12);
  const lit = applySurvivalAction(stocked, "discover-fire");
  const fed = applySurvivalAction(lit, "feed-fire");
  expect(fed.wood).toBe(11);
  expect(fed.fireFuel - lit.fireFuel).toBe(60);
});

it("a torch costs one branch, burns for sixty seconds and goes out", () => {
  const lit = applySurvivalAction({ ...INITIAL_SURVIVAL, fireDiscovered: true, wood: 2 }, "light-torch");
  expect(lit.wood).toBe(1);
  expect(lit.torchFuel).toBe(SURVIVAL.torchSeconds);
  const burned = stepSurvival({ ...lit, torchFuel: 0.01 }, 0.05);
  expect(burned.torchLit).toBe(false);
  expect(burned.torchFuel).toBe(0);
});

it("um galho acende a tocha durante a noite e protege longe da fogueira", () => {
  const night = { ...INITIAL_SURVIVAL, fireDiscovered: true, wood: 1, worldTime: SURVIVAL.nightStartsAt + 1 };
  const lit = applySurvivalAction(night, "light-torch");
  expect(isNight(lit.worldTime)).toBe(true);
  expect(lit.wood).toBe(0);
  expect(lit.torchLit).toBe(true);
  expect(survivalProtection(lit, 20)).toMatchObject({ warm: true, predatorThreat: false });
});

it("fire warms and repels predators nearby; a carried torch protects away from it", () => {
  const night = { ...INITIAL_SURVIVAL, fireDiscovered: true, fireFuel: 10, worldTime: SURVIVAL.nightStartsAt + 1 };
  expect(isNight(night.worldTime)).toBe(true);
  expect(survivalProtection(night, 4)).toMatchObject({ warm: true, predatorThreat: false });
  expect(survivalProtection(night, 20)).toMatchObject({ warm: false, predatorThreat: true });
  expect(survivalProtection({ ...night, torchLit: true, torchFuel: 10 }, 20)).toMatchObject({ warm: true, predatorThreat: false });
});

describe("blank discovery table", () => {
  it("contains every element once in its correct period and group", () => {
    expect(PERIODIC_CELLS).toHaveLength(118);
    expect(new Set(PERIODIC_CELLS.map((cell) => cell.number)).size).toBe(118);
    expect(PERIODIC_CELLS.find((cell) => cell.symbol === "C")).toMatchObject({ number: 6, row: 2, column: 14 });
    expect(PERIODIC_CELLS.find((cell) => cell.symbol === "Au")).toMatchObject({ number: 79, row: 6, column: 11 });
    expect(PERIODIC_CELLS.find((cell) => cell.symbol === "Og")).toMatchObject({ number: 118, row: 7, column: 18 });
  });
  it("shows only discovered symbols", () => {
    const carbon = PERIODIC_CELLS.find((cell) => cell.symbol === "C")!;
    expect(visibleElement(carbon, [])).toBe("");
    expect(visibleElement(carbon, ["fogo"])).toBe("");
    expect(visibleElement(carbon, ["C"])).toBe("C");
  });
});
