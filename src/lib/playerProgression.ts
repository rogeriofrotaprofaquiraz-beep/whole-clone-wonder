/**
 * Progressão global do jogador ELEMENTAL HEROES.
 *
 * XP e Átomos são recursos diferentes:
 * - profiles.xp mede experiência e determina o nível.
 * - player_wallet.coins é o saldo que pode ser gasto na loja.
 * - player_wallet.lifetime_coins é o total histórico de Átomos recebidos,
 *   não deve ser usado como XP.
 *
 * Este módulo contém regras puras; a concessão persistente de recompensas
 * deve ocorrer por RPC transacional e idempotente no banco.
 */

export const XP_PER_LEVEL = 250;
export const MAX_PLAYER_LEVEL = 100;

export type PlayerProgress = {
  xp: number;
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
};

export function getPlayerProgress(totalXp: number): PlayerProgress {
  const safeXp = Math.max(0, Math.floor(Number.isFinite(totalXp) ? totalXp : 0));
  const level = Math.min(MAX_PLAYER_LEVEL, Math.floor(safeXp / XP_PER_LEVEL) + 1);
  const currentLevelXp = level === MAX_PLAYER_LEVEL ? XP_PER_LEVEL : safeXp % XP_PER_LEVEL;

  return {
    xp: safeXp,
    level,
    currentLevelXp,
    nextLevelXp: XP_PER_LEVEL,
    progressPercent: level === MAX_PLAYER_LEVEL
      ? 100
      : Math.min(100, (currentLevelXp / XP_PER_LEVEL) * 100),
  };
}

export type LearningReward = {
  xp: number;
  atoms: number;
};

/** Valores-base; o servidor deve validar os eventos e impedir crédito duplicado. */
export const LEARNING_REWARDS = {
  lessonCompleted: { xp: 20, atoms: 5 },
  activityCompleted: { xp: 30, atoms: 8 },
  challengeCompleted: { xp: 50, atoms: 12 },
  moduleAssessmentPassed: { xp: 100, atoms: 30 },
  moduleCompleted: { xp: 150, atoms: 50 },
  courseCompleted: { xp: 500, atoms: 200 },
} satisfies Record<string, LearningReward>;

export function getLearningReward(
  kind: keyof typeof LEARNING_REWARDS,
): LearningReward {
  return { ...LEARNING_REWARDS[kind] };
}

/** Nível mínimo para liberar uma faixa de itens cosméticos. */
export function getAvatarTier(level: number): "starter" | "apprentice" | "explorer" | "specialist" | "master" | "legend" {
  if (level >= 51) return "legend";
  if (level >= 31) return "master";
  if (level >= 21) return "specialist";
  if (level >= 11) return "explorer";
  if (level >= 6) return "apprentice";
  return "starter";
}
