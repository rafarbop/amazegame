import { WORLD_LEVEL_COUNTS } from './worldConfig';

const STORAGE_KEY = 'amazegame_save_v1';

export interface SkinItem {
  id: string;
  name: string;
  price: number;
  color: number;
  auraColor: number;
  desc: string;
}

export const AVAILABLE_SKINS: SkinItem[] = [
  { id: 'cyan', name: 'Orbe Turquesa', price: 0, color: 0x38b2ac, auraColor: 0x2c7a7b, desc: 'A esfera inicial de pura energia vítrea.' },
  { id: 'ruby', name: 'Orbe Carmesim', price: 500, color: 0xf56565, auraColor: 0xc53030, desc: 'Moldada no fogo vulcânico dos labirintos.' },
  { id: 'gold', name: 'Sol Dourado', price: 1200, color: 0xf6e05e, auraColor: 0xd69e2e, desc: 'Brilha com o resplendor das lendas.' },
  { id: 'amethyst', name: 'Cristal Noturno', price: 2500, color: 0x9f7aea, auraColor: 0x6b46c1, desc: 'Forjada em sombras cósmicas ancestrais.' },
  { id: 'emerald', name: 'Esmeralda Arcana', price: 5000, color: 0x48bb78, auraColor: 0x276749, desc: 'O ápice da mestria nos labirintos.' },
];

export interface MazeThemeItem {
  id: string;
  name: string;
  price: number;
  floorColor: number;
  wallColor: number;
  exitColor: number;
  desc: string;
}

export const AVAILABLE_THEMES: MazeThemeItem[] = [
  { id: 'classic', name: 'Ardósia Noturna', price: 0, floorColor: 0x13171f, wallColor: 0x4a5568, exitColor: 0x48bb78, desc: 'O tema escuro padrão do jogo.' },
  { id: 'matrix', name: 'Cyber Neon', price: 800, floorColor: 0x051408, wallColor: 0x10b981, exitColor: 0x34d399, desc: 'Paredes neon vibrantes no abismo.' },
  { id: 'marble', name: 'Palácio de Mármore', price: 1500, floorColor: 0xf1f5f9, wallColor: 0x991b1b, exitColor: 0xd97706, desc: 'Piso de porcelanato polido e paredes de tijolos reais.' },
];

export interface RelicItem {
  id: string;
  name: string;
  price: number;
  maxStock: number;
  desc: string;
  effect: 'compass' | 'extra_wing' | 'time_freeze';
}

export const AVAILABLE_RELICS: RelicItem[] = [
  { id: 'compass', name: 'Bússola de Dédalo', price: 250, maxStock: 3, desc: 'Mostra 6 passos da rota ideal.', effect: 'compass' },
  { id: 'extra_wing', name: 'Pena de Pégaso', price: 400, maxStock: 2, desc: 'Permite 1 salto sobre muro (trava fase em 2 estrelas).', effect: 'extra_wing' },
  { id: 'hourglass', name: 'Ampulheta Arcana', price: 300, maxStock: 3, desc: 'No Modo Contínuo, congela o tempo por 10 segundos.', effect: 'time_freeze' },
];

export interface LevelScore {
  stars: number;
  completed: boolean;
}

export interface PlayerSaveData {
  coins: number;
  levels: Record<string, LevelScore>;
  highestUnlockedLevel: number;
  highestUnlockedLevels: Record<string, number>;
  equippedSkin: string;
  unlockedSkins: string[];
  equippedTheme: string;
  unlockedThemes: string[];
  inventory: Record<string, number>;
  equippedRelic: string | null;
  continuousBestScore: number;
}

function createDefaultSave(): PlayerSaveData {
  return {
    coins: 0,
    levels: {
      'w1_l1': { stars: 0, completed: false },
    },
    highestUnlockedLevel: 1,
    highestUnlockedLevels: { '1': 1, '2': 1 },
    equippedSkin: 'cyan',
    unlockedSkins: ['cyan'],
    equippedTheme: 'classic',
    unlockedThemes: ['classic'],
    inventory: { 'compass': 0, 'extra_wing': 0, 'hourglass': 0 },
    equippedRelic: null,
    continuousBestScore: 0,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nonNegativeInteger(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : fallback;
}

function normalizeStringArray(value: unknown, requiredValue: string): string[] {
  const values = Array.isArray(value)
    ? [...new Set(value.filter((item): item is string => typeof item === 'string'))]
    : [];
  if (!values.includes(requiredValue)) values.unshift(requiredValue);
  return values;
}

function normalizeLevels(value: unknown, defaults: PlayerSaveData['levels']): PlayerSaveData['levels'] {
  if (!isRecord(value)) return defaults;

  const levels: PlayerSaveData['levels'] = {};
  for (const [key, score] of Object.entries(value)) {
    if (!/^w[1-9]\d*_l[1-9]\d*$/.test(key) || !isRecord(score)) continue;
    if (typeof score.completed !== 'boolean') continue;

    levels[key] = {
      stars: typeof score.stars === 'number' && Number.isInteger(score.stars)
        ? Math.max(0, Math.min(3, score.stars))
        : 0,
      completed: score.completed,
    };
  }
  if (!levels.w1_l1) levels.w1_l1 = defaults.w1_l1;
  return levels;
}

function normalizeHighestUnlockedLevels(
  value: unknown,
  legacyWorld1Level: number
): Record<string, number> {
  const highestUnlockedLevels: Record<string, number> = {
    '1': legacyWorld1Level,
    '2': 1,
  };
  if (!isRecord(value)) return highestUnlockedLevels;

  for (const [world, levelCount] of Object.entries(WORLD_LEVEL_COUNTS)) {
    highestUnlockedLevels[world] = Math.max(
      1,
      Math.min(
        levelCount,
        nonNegativeInteger(value[world], highestUnlockedLevels[world])
      )
    );
  }
  return highestUnlockedLevels;
}

function normalizeInventory(value: unknown, defaults: PlayerSaveData['inventory']): PlayerSaveData['inventory'] {
  const inventory = { ...defaults };
  if (!isRecord(value)) return inventory;

  for (const [key, stock] of Object.entries(value)) {
    if (typeof stock === 'number' && Number.isSafeInteger(stock) && stock >= 0) {
      inventory[key] = stock;
    }
  }
  return inventory;
}

function normalizeSave(value: unknown): PlayerSaveData {
  const defaults = createDefaultSave();
  if (!isRecord(value)) return defaults;

  const legacyWorld1Level = Math.max(
    1,
    Math.min(30, nonNegativeInteger(value.highestUnlockedLevel, defaults.highestUnlockedLevel))
  );
  const highestUnlockedLevels = normalizeHighestUnlockedLevels(
    value.highestUnlockedLevels,
    legacyWorld1Level
  );

  return {
    coins: nonNegativeInteger(value.coins, defaults.coins),
    levels: normalizeLevels(value.levels, defaults.levels),
    highestUnlockedLevel: highestUnlockedLevels['1'],
    highestUnlockedLevels,
    equippedSkin: typeof value.equippedSkin === 'string' ? value.equippedSkin : defaults.equippedSkin,
    unlockedSkins: normalizeStringArray(value.unlockedSkins, defaults.equippedSkin),
    equippedTheme: typeof value.equippedTheme === 'string' ? value.equippedTheme : defaults.equippedTheme,
    unlockedThemes: normalizeStringArray(value.unlockedThemes, defaults.equippedTheme),
    inventory: normalizeInventory(value.inventory, defaults.inventory),
    equippedRelic: typeof value.equippedRelic === 'string' ? value.equippedRelic : null,
    continuousBestScore: nonNegativeInteger(value.continuousBestScore, defaults.continuousBestScore),
  };
}

export class SaveManager {
  private static cachedData: PlayerSaveData | null = null;

  public static load(): PlayerSaveData {
    if (this.cachedData) return this.cachedData;

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        this.cachedData = normalizeSave(JSON.parse(raw));
        return this.cachedData;
      }
    } catch {
      // Ignora erro de storage desabilitado
    }

    this.cachedData = createDefaultSave();
    return this.cachedData;
  }

  public static save(data: PlayerSaveData): void {
    this.cachedData = normalizeSave(data);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.cachedData));
    } catch {
      // Falha silenciosa se storage cheio
    }
  }

  public static getLevelScore(world: number, level: number): LevelScore {
    const data = this.load();
    const key = `w${world}_l${level}`;
    return data.levels[key] || { stars: 0, completed: false };
  }

  public static recordVictory(world: number, level: number, stars: number): { coinsEarned: number } {
    const data = this.load();
    const key = `w${world}_l${level}`;
    const previous = data.levels[key] || { stars: 0, completed: false };

    const coinReward = stars === 3 ? 350 : stars === 2 ? 200 : 100;
    data.coins += coinReward;

    data.levels[key] = {
      stars: Math.max(previous.stars, stars),
      completed: true,
    };

    const levelCount = WORLD_LEVEL_COUNTS[world];
    const highestUnlockedLevel =
      data.highestUnlockedLevels[String(world)] ??
      (world === 1 ? data.highestUnlockedLevel : 1);
    if (levelCount && level >= highestUnlockedLevel && level < levelCount) {
      data.highestUnlockedLevels[String(world)] = level + 1;
      if (world === 1) data.highestUnlockedLevel = level + 1;
      const nextKey = `w${world}_l${level + 1}`;
      if (!data.levels[nextKey]) {
        data.levels[nextKey] = { stars: 0, completed: false };
      }
    }

    this.save(data);
    return { coinsEarned: coinReward };
  }

  public static getCoins(): number {
    return this.load().coins;
  }

  public static unlockSkin(skinId: string, price: number): boolean {
    const data = this.load();
    if (data.coins >= price && !data.unlockedSkins.includes(skinId)) {
      data.coins -= price;
      data.unlockedSkins.push(skinId);
      data.equippedSkin = skinId;
      this.save(data);
      return true;
    }
    return false;
  }

  public static equipSkin(skinId: string): boolean {
    const data = this.load();
    if (data.unlockedSkins.includes(skinId)) {
      data.equippedSkin = skinId;
      this.save(data);
      return true;
    }
    return false;
  }

  public static unlockTheme(themeId: string, price: number): boolean {
    const data = this.load();
    if (data.coins >= price && !data.unlockedThemes.includes(themeId)) {
      data.coins -= price;
      data.unlockedThemes.push(themeId);
      data.equippedTheme = themeId;
      this.save(data);
      return true;
    }
    return false;
  }

  public static equipTheme(themeId: string): boolean {
    const data = this.load();
    if (data.unlockedThemes.includes(themeId)) {
      data.equippedTheme = themeId;
      this.save(data);
      return true;
    }
    return false;
  }

  public static buyRelic(relicId: string, price: number, maxStock: number): boolean {
    const data = this.load();
    const currentStock = data.inventory[relicId] || 0;
    if (data.coins >= price && currentStock < maxStock) {
      data.coins -= price;
      data.inventory[relicId] = currentStock + 1;
      this.save(data);
      return true;
    }
    return false;
  }

  public static resetAllData(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignora erro
    }
    this.cachedData = createDefaultSave();
  }
}
