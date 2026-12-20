import { describe, expect, it } from 'vitest';
import { isWorld2DebugSession, isWorld2Unlocked } from './worldAccess';

describe('World 2 access', () => {
  it('unlocks normally after completing World 1', () => {
    const save = { levels: { w1_l30: { stars: 1, completed: true } } };
    expect(isWorld2Unlocked(save, { development: false })).toBe(true);
    expect(isWorld2DebugSession(save, { development: true, unlockAllWorlds: 'true' })).toBe(false);
  });

  it('allows the test bypass only in development with an exact true flag', () => {
    const save = { levels: {} };

    expect(isWorld2Unlocked(save, { development: true, unlockAllWorlds: 'true' })).toBe(true);
    expect(isWorld2DebugSession(save, { development: true, unlockAllWorlds: 'true' })).toBe(true);
    expect(isWorld2Unlocked(save, { development: false, unlockAllWorlds: 'true' })).toBe(false);
    expect(isWorld2Unlocked(save, { development: true, unlockAllWorlds: '1' })).toBe(false);
  });
});
