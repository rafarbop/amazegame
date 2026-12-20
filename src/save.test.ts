import { beforeEach, describe, expect, it, vi } from 'vitest';

const storage = new Map<string, string>();

beforeEach(() => {
  storage.clear();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    },
  });
});

async function loadSaveManager() {
  vi.resetModules();
  const { SaveManager } = await import('./save');
  return SaveManager;
}

describe('SaveManager', () => {
  it('creates fresh default data after reset without leaking mutations', async () => {
    const SaveManager = await loadSaveManager();
    const firstSave = SaveManager.load();
    firstSave.unlockedSkins.push('ruby');
    firstSave.unlockedThemes.push('marble');
    firstSave.inventory.compass = 2;
    firstSave.levels.w1_l1.completed = true;

    SaveManager.resetAllData();

    expect(SaveManager.load()).toEqual({
      coins: 0,
      levels: { w1_l1: { stars: 0, completed: false } },
      highestUnlockedLevel: 1,
      highestUnlockedLevels: { '1': 1, '2': 1 },
      equippedSkin: 'cyan',
      unlockedSkins: ['cyan'],
      equippedTheme: 'classic',
      unlockedThemes: ['classic'],
      inventory: { compass: 0, extra_wing: 0, hourglass: 0 },
      equippedRelic: null,
      continuousBestScore: 0,
    });
  });

  it('normalizes malformed persisted values while preserving valid fields', async () => {
    const SaveManager = await loadSaveManager();
    storage.set(
      'amazegame_save_v1',
      JSON.stringify({
        coins: '500',
        levels: {
          w1_l2: { stars: 8, completed: true },
          w1_l3: { stars: 2, completed: 'yes' },
          invalid: { stars: 3, completed: true },
        },
        highestUnlockedLevel: 99,
        equippedSkin: 12,
        unlockedSkins: ['ruby', null],
        equippedTheme: 'marble',
        unlockedThemes: 'marble',
        inventory: { compass: '2', extra_wing: -1, hourglass: 3, unknown: 4 },
        equippedRelic: false,
        continuousBestScore: '100',
      })
    );

    expect(SaveManager.load()).toEqual({
      coins: 0,
      levels: {
        w1_l1: { stars: 0, completed: false },
        w1_l2: { stars: 3, completed: true },
      },
      highestUnlockedLevel: 30,
      highestUnlockedLevels: { '1': 30, '2': 1 },
      equippedSkin: 'cyan',
      unlockedSkins: ['cyan', 'ruby'],
      equippedTheme: 'marble',
      unlockedThemes: ['classic'],
      inventory: { compass: 0, extra_wing: 0, hourglass: 3, unknown: 4 },
      equippedRelic: null,
      continuousBestScore: 0,
    });
  });

  it('tracks World 2 unlock progress separately from the legacy World 1 field', async () => {
    const SaveManager = await loadSaveManager();
    storage.set(
      'amazegame_save_v1',
      JSON.stringify({
        highestUnlockedLevel: 8,
        levels: {
          w1_l1: { stars: 1, completed: true },
        },
      })
    );

    SaveManager.recordVictory(2, 1, 3);

    expect(SaveManager.load().highestUnlockedLevel).toBe(8);
    expect(SaveManager.load().highestUnlockedLevels).toEqual({ '1': 8, '2': 2 });
    expect(SaveManager.load().levels.w2_l2).toEqual({ stars: 0, completed: false });
  });

  it('does not unlock an unimplemented seventh World 2 phase', async () => {
    const SaveManager = await loadSaveManager();
    SaveManager.recordVictory(2, 6, 3);

    expect(SaveManager.load().highestUnlockedLevels['2']).toBe(1);
    expect(SaveManager.load().levels.w2_l7).toBeUndefined();
  });
});
