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
  { id: 'blueprint', name: 'Jardim Botânico', price: 1500, floorColor: 0x143822, wallColor: 0x22c55e, exitColor: 0xfbbf24, desc: 'Piso de musgo vivo, paredes de vinhas e saída dourada.' },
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
  equippedSkin: string;
  unlockedSkins: string[];
  equippedTheme: string;
  unlockedThemes: string[];
  inventory: Record<string, number>;
  equippedRelic: string | null;
  continuousBestScore: number;
}

const DEFAULT_SAVE: PlayerSaveData = {
  coins: 0,
  levels: {
    'w1_l1': { stars: 0, completed: false },
  },
  highestUnlockedLevel: 1,
  equippedSkin: 'cyan',
  unlockedSkins: ['cyan'],
  equippedTheme: 'classic',
  unlockedThemes: ['classic'],
  inventory: { 'compass': 0, 'extra_wing': 0, 'hourglass': 0 },
  equippedRelic: null,
  continuousBestScore: 0,
};

export class SaveManager {
  private static cachedData: PlayerSaveData | null = null;

  public static load(): PlayerSaveData {
    if (this.cachedData) return this.cachedData;

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        this.cachedData = {
          ...DEFAULT_SAVE,
          ...parsed,
          inventory: { ...DEFAULT_SAVE.inventory, ...(parsed.inventory || {}) },
          unlockedSkins: Array.isArray(parsed.unlockedSkins) ? parsed.unlockedSkins : DEFAULT_SAVE.unlockedSkins,
          unlockedThemes: Array.isArray(parsed.unlockedThemes) ? parsed.unlockedThemes : DEFAULT_SAVE.unlockedThemes,
          levels: parsed.levels || DEFAULT_SAVE.levels,
        };
        return this.cachedData!;
      }
    } catch {
      // Ignora erro de storage desabilitado
    }

    this.cachedData = { ...DEFAULT_SAVE };
    return this.cachedData!;
  }

  public static save(data: PlayerSaveData): void {
    this.cachedData = data;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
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

    if (world === 1 && level >= data.highestUnlockedLevel && level < 30) {
      data.highestUnlockedLevel = level + 1;
      const nextKey = `w1_l${level + 1}`;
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
    this.cachedData = { ...DEFAULT_SAVE, levels: { 'w1_l1': { stars: 0, completed: false } } };
  }
}
