const STORAGE_KEY = 'amazegame_save_v1';

export interface LevelScore {
  stars: number;
  completed: boolean;
}

export interface PlayerSaveData {
  coins: number;
  // chave: "w1_l1", "w1_l2", etc.
  levels: Record<string, LevelScore>;
  highestUnlockedLevel: number; // para o Mundo 1: 1 a 15
}

const DEFAULT_SAVE: PlayerSaveData = {
  coins: 0,
  levels: {
    'w1_l1': { stars: 0, completed: false },
  },
  highestUnlockedLevel: 1,
};

export class SaveManager {
  private static cachedData: PlayerSaveData | null = null;

  public static load(): PlayerSaveData {
    if (this.cachedData) return this.cachedData;

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        this.cachedData = { ...DEFAULT_SAVE, ...JSON.parse(raw) };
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

    // Moedas: 100 por 1 estrela, 200 por 2, 350 por 3 estrelas
    const coinReward = stars === 3 ? 350 : stars === 2 ? 200 : 100;
    data.coins += coinReward;

    // Atualiza pontuação se foi melhor
    data.levels[key] = {
      stars: Math.max(previous.stars, stars),
      completed: true,
    };

    // Desbloqueia próximo nível do Mundo 1 (até 30)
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

  public static resetAllData(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignora erro
    }
    this.cachedData = { ...DEFAULT_SAVE, levels: { 'w1_l1': { stars: 0, completed: false } } };
  }
}
