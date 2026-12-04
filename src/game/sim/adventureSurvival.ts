export type AdventureDirection = { x: number; z: number };

export type AdventureSurvival = {
  fireDiscovered: boolean;
  wood: number;
  fireFuel: number;
  torchFuel: number;
  torchLit: boolean;
  worldTime: number;
  warm: boolean;
  predatorThreat: boolean;
  revision: number;
};

export type SurvivalAction = "discover-fire" | "feed-fire" | "light-torch";

export const SURVIVAL = {
  maxWood: 12,
  cycleSeconds: 180,
  nightStartsAt: 100,
  fireStartSeconds: 240,
  firePerBranchSeconds: 60,
  fireMaxSeconds: 360,
  torchSeconds: 60,
  fireSafeRadius: 8,
} as const;

export const INITIAL_SURVIVAL: AdventureSurvival = {
  fireDiscovered: false,
  wood: 0,
  fireFuel: 0,
  torchFuel: 0,
  torchLit: false,
  worldTime: 20,
  warm: true,
  predatorThreat: false,
  revision: 0,
};

export const isNight = (worldTime: number) => ((worldTime % SURVIVAL.cycleSeconds) + SURVIVAL.cycleSeconds) % SURVIVAL.cycleSeconds >= SURVIVAL.nightStartsAt;

export function addBranches(state: AdventureSurvival, amount: number): AdventureSurvival {
  return { ...state, wood: Math.min(SURVIVAL.maxWood, state.wood + Math.max(0, Math.floor(amount))) };
}

export function applySurvivalAction(state: AdventureSurvival, action: SurvivalAction): AdventureSurvival {
  const next = { ...state, revision: state.revision + 1 };
  if (action === "discover-fire") {
    return { ...next, fireDiscovered: true, fireFuel: Math.max(state.fireFuel, SURVIVAL.fireStartSeconds) };
  }
  if (!state.fireDiscovered) return next;
  if (action === "feed-fire" && state.wood > 0 && state.fireFuel < SURVIVAL.fireMaxSeconds) {
    return { ...next, wood: state.wood - 1, fireFuel: Math.min(SURVIVAL.fireMaxSeconds, state.fireFuel + SURVIVAL.firePerBranchSeconds) };
  }
  if (action === "light-torch" && state.wood > 0 && !state.torchLit) {
    return { ...next, wood: state.wood - 1, torchFuel: SURVIVAL.torchSeconds, torchLit: true };
  }
  return next;
}

export function stepSurvival(state: AdventureSurvival, delta: number): AdventureSurvival {
  const dt = Math.max(0, Math.min(delta, 0.05));
  const fireFuel = Math.max(0, state.fireFuel - dt);
  const torchFuel = Math.max(0, state.torchFuel - dt);
  return {
    ...state,
    worldTime: (state.worldTime + dt) % SURVIVAL.cycleSeconds,
    fireFuel,
    torchFuel,
    torchLit: state.torchLit && torchFuel > 0,
  };
}

/** Screen input: x points right, z points down. Forward is the camera's flattened facing. */
export function cameraRelativeMovement(input: AdventureDirection, cameraForward: AdventureDirection): AdventureDirection {
  const forwardLength = Math.hypot(cameraForward.x, cameraForward.z) || 1;
  const fx = cameraForward.x / forwardLength;
  const fz = cameraForward.z / forwardLength;
  const rx = -fz;
  const rz = fx;
  const x = fx * -input.z + rx * input.x;
  const z = fz * -input.z + rz * input.x;
  const length = Math.hypot(x, z);
        return length > 1 ? { x: x / length, z: z / length } : { x, z };
}

export function survivalProtection(state: AdventureSurvival, distanceToFire: number) {
  const fireBurning = state.fireDiscovered && state.fireFuel > 0;
  const nearFire = fireBurning && distanceToFire <= SURVIVAL.fireSafeRadius;
  const protectedFromPredators = nearFire || (state.torchLit && state.torchFuel > 0);
  const night = isNight(state.worldTime);
  return {
    night,
    fireBurning,
    nearFire,
    protectedFromPredators,
    warm: !night || protectedFromPredators,
    predatorThreat: night && !protectedFromPredators,
  };
}

export function formatFuel(seconds: number) {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}
