import Phaser from 'phaser';
import { SaveManager } from '../save';
import { SoundManager } from '../audio';
import { isWorld2DebugSession, isWorld2Unlocked } from '../worldAccess';
import { WORLD_LEVEL_COUNTS } from '../worldConfig';

export class LevelSelectScene extends Phaser.Scene {
  private selectedWorld: number = 1;

  constructor() {
    super('LevelSelectScene');
  }

  init(data?: { world?: number }) {
    this.selectedWorld = data?.world || 1;
  }

  create() {
    const screenWidth = this.cameras.main.width;
    const screenHeight = this.cameras.main.height;

    // Fundo
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0f172a, 0x0f172a, 0x1e293b, 0x1e293b, 1);
    bg.fillRect(0, 0, screenWidth, screenHeight);

    // Botão Voltar para o Menu Principal
    const backBtn = this.add
      .rectangle(70, 35, 100, 36, 0x334155, 1)
      .setInteractive({ useHandCursor: true });
    backBtn.setStrokeStyle(1, 0x475569);

    this.add
      .text(70, 35, '⬅ Voltar', {
        fontSize: '14px',
        color: '#e2e8f0',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    backBtn.on('pointerdown', () => {
      SoundManager.playButton();
      this.scene.start('MenuScene');
    });

    // Botão Loja
    const shopBtn = this.add
      .rectangle(180, 35, 100, 36, 0xd97706, 1)
      .setInteractive({ useHandCursor: true });
    shopBtn.setStrokeStyle(1, 0xfbbf24);

    this.add
      .text(180, 35, '🛍️ Loja', {
        fontSize: '14px',
        color: '#ffffff',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    shopBtn.on('pointerdown', () => {
      SoundManager.playButton();
      this.scene.start('ShopScene');
    });

    // Maze Coins no topo
    const coins = SaveManager.getCoins();
    const coinBg = this.add.rectangle(screenWidth - 100, 35, 140, 36, 0x1e293b, 0.9);
    coinBg.setStrokeStyle(1, 0xd97706);
    this.add
      .text(screenWidth - 100, 35, `🪙 ${coins}`, {
        fontSize: '15px',
        color: '#fbbf24',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // Título
    this.add
      .text(screenWidth / 2, 85, '🏰 Seleção de Mundos & Fases', {
        fontSize: '28px',
        color: '#f8fafc',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // Seletor de Abas de Mundos (Mundo 1 a 4)
    this.createWorldTabs(screenWidth);

    // Renderiza a grade de fases do Mundo selecionado
    this.renderLevelGrid(screenWidth);
  }

  private createWorldTabs(screenWidth: number) {
    const saveData = SaveManager.load();
    const worlds = [
      { id: 1, name: 'Mundo 1: Raciocínio Puro', unlocked: true },
      { id: 2, name: 'Mundo 2: As Chaves Perdidas', unlocked: isWorld2Unlocked(saveData) },
      { id: 3, name: 'Mundo 3: Catacumbas Escuras 🔒', unlocked: false },
      { id: 4, name: 'Mundo 4: Labirinto Vivo 🔒', unlocked: false },
    ];

    const tabWidth = 175;
    const startX = screenWidth / 2 - (tabWidth * 3) / 2;
    const tabY = 140;

    worlds.forEach((w, index) => {
      const x = startX + index * (tabWidth + 8);
      const isSelected = w.id === this.selectedWorld;

      const tabBg = this.add
        .rectangle(
          x,
          tabY,
          tabWidth,
          36,
          isSelected ? 0x319795 : w.unlocked ? 0x1e293b : 0x0f172a,
          1
        )
        .setInteractive({ useHandCursor: w.unlocked });

      tabBg.setStrokeStyle(1, isSelected ? 0x38b2ac : 0x334155);

      this.add
        .text(x, tabY, `Mundo ${w.id}`, {
          fontSize: '13px',
          color: isSelected ? '#ffffff' : w.unlocked ? '#94a3b8' : '#64748b',
          fontFamily: 'Segoe UI, sans-serif',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);

      if (w.unlocked) {
        tabBg.on('pointerdown', () => {
          SoundManager.playButton();
          this.scene.restart({ world: w.id });
        });
      } else {
        tabBg.on('pointerdown', () => {
          SoundManager.playButton();
          this.showWorldLockedToast(w.id);
        });
      }
    });
  }

  private renderLevelGrid(screenWidth: number) {
    const saveData = SaveManager.load();
    const levelCount = WORLD_LEVEL_COUNTS[this.selectedWorld] ?? 30;
    const highestUnlocked =
      this.selectedWorld === 2 && isWorld2DebugSession(saveData)
        ? levelCount
        : saveData.highestUnlockedLevels[String(this.selectedWorld)] ??
          (this.selectedWorld === 1 ? saveData.highestUnlockedLevel : 1);

    const startX = (screenWidth - 6 * 78) / 2 + 39;
    const startY = 205;
    const cols = 6;
    const spacingX = 78;
    const spacingY = 75;

    for (let i = 1; i <= levelCount; i++) {
      const col = (i - 1) % cols;
      const row = Math.floor((i - 1) / cols);
      const x = startX + col * spacingX;
      const y = startY + row * spacingY;

      const isUnlocked = i <= highestUnlocked;
      const score = SaveManager.getLevelScore(this.selectedWorld, i);

      // Caixa da Fase mais compacta para caber 30 perfeitamente na tela
      const box = this.add
        .rectangle(x, y, 62, 58, isUnlocked ? 0x1e293b : 0x0f172a, 1)
        .setInteractive({ useHandCursor: isUnlocked });

      box.setStrokeStyle(2, isUnlocked ? 0x38b2ac : 0x334155);

      if (isUnlocked) {
        // Número da fase
        this.add
          .text(x, y - 10, `${i}`, {
            fontSize: '22px',
            color: '#f8fafc',
            fontFamily: 'Segoe UI, sans-serif',
            fontStyle: 'bold',
          })
          .setOrigin(0.5);

        // Estrelas
        const starStr = score.completed ? '⭐️'.repeat(score.stars) : '☆☆☆';
        this.add
          .text(x, y + 18, starStr, {
            fontSize: '11px',
            color: score.completed ? '#ecc94b' : '#64748b',
          })
          .setOrigin(0.5);

        box.on('pointerover', () => {
          box.setFillStyle(0x334155);
          box.setScale(1.06);
        });

        box.on('pointerout', () => {
          box.setFillStyle(0x1e293b);
          box.setScale(1);
        });

        box.on('pointerdown', () => {
          SoundManager.playButton();
          this.scene.start('GameScene', { level: i, world: this.selectedWorld });
        });
      } else {
        // Ícone de Cadeado
        this.add
          .text(x, y, '🔒', {
            fontSize: '22px',
          })
          .setOrigin(0.5);
      }
    }
  }

  private showWorldLockedToast(worldId: number) {
    const screenWidth = this.cameras.main.width;
    const msg = `O Mundo ${worldId} está em desenvolvimento e chegará nas próximas atualizações!`;

    const toast = this.add
      .text(screenWidth / 2, 530, msg, {
        fontSize: '14px',
        color: '#fef08a',
        backgroundColor: '#1e293b',
        padding: { x: 16, y: 8 },
        fontFamily: 'Segoe UI, sans-serif',
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: toast,
      alpha: 0,
      y: 510,
      delay: 2000,
      duration: 600,
      onComplete: () => {
        toast.destroy();
      },
    });
  }
}
