import type { PlayerSaveData } from './save';

export interface WorldAccessEnvironment {
  development: boolean;
  unlockAllWorlds?: string;
}

const viteEnvironment: WorldAccessEnvironment = {
  development: import.meta.env.DEV,
  unlockAllWorlds: import.meta.env.VITE_UNLOCK_ALL_WORLDS,
};

function hasDebugWorldUnlock(environment: WorldAccessEnvironment): boolean {
  return environment.development && environment.unlockAllWorlds === 'true';
}

export function isWorld2Unlocked(
  save: Pick<PlayerSaveData, 'levels'>,
  environment: WorldAccessEnvironment = viteEnvironment
): boolean {
  return save.levels.w1_l30?.completed === true || hasDebugWorldUnlock(environment);
}

export function isWorld2DebugSession(
  save: Pick<PlayerSaveData, 'levels'>,
  environment: WorldAccessEnvironment = viteEnvironment
): boolean {
  return (
    save.levels.w1_l30?.completed !== true &&
    hasDebugWorldUnlock(environment)
  );
}
