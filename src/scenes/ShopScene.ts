import Phaser from 'phaser';
import { SaveManager, AVAILABLE_SKINS, AVAILABLE_THEMES, AVAILABLE_RELICS } from '../save';
import { SoundManager } from '../audio';

export class ShopScene extends Phaser.Scene {
  private activeTab: 'skins' | 'themes' | 'relics' = 'skins';
  private coinText!: Phaser.GameObjects.Text;

  constructor() {
    super('ShopScene');
  }

  create() {
    const screenWidth = this.cameras.main.width;
    const screenHeight = this.cameras.main.height;

    // Fundo
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0f172a, 0x0f172a, 0x1e293b, 0x1e293b, 1);
    bg.fillRect(0, 0, screenWidth, screenHeight);

    // Botão Voltar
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

    // Maze Coins no topo
    const coins = SaveManager.getCoins();
    const coinBg = this.add.rectangle(screenWidth - 100, 35, 140, 36, 0x1e293b, 0.9);
    coinBg.setStrokeStyle(1, 0xd97706);
    this.coinText = this.add
      .text(screenWidth - 100, 35, `🪙 ${coins}`, {
        fontSize: '15px',
        color: '#fbbf24',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // Título
    this.add
      .text(screenWidth / 2, 35, '🛍️ Loja Mística & Coleções', {
        fontSize: '24px',
        color: '#f8fafc',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // Abas
    this.createTabs(screenWidth);

    // Conteúdo da Loja
    this.renderShopContent(screenWidth);
  }

  private createTabs(screenWidth: number) {
    const tabs = [
      { id: 'skins', label: '✨ Orbes (Skins)' },
      { id: 'themes', label: '🎨 Temas' },
      { id: 'relics', label: '🎒 Relíquias & Itens' },
    ];

    const tabWidth = 180;
    const startX = screenWidth / 2 - (tabWidth * 3) / 2 + tabWidth / 2;
    const tabY = 90;

    tabs.forEach((t, idx) => {
      const x = startX + idx * (tabWidth + 10);
      const isSelected = this.activeTab === t.id;

      const btn = this.add
        .rectangle(x, tabY, tabWidth, 36, isSelected ? 0x319795 : 0x1e293b, 1)
        .setInteractive({ useHandCursor: true });
      btn.setStrokeStyle(1, isSelected ? 0x38b2ac : 0x334155);

      this.add
        .text(x, tabY, t.label, {
          fontSize: '13px',
          color: isSelected ? '#ffffff' : '#94a3b8',
          fontFamily: 'Segoe UI, sans-serif',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);

      btn.on('pointerdown', () => {
        SoundManager.playButton();
        this.activeTab = t.id as any;
        this.scene.restart();
      });
    });
  }

  private renderShopContent(screenWidth: number) {
    const saveData = SaveManager.load();
    const startY = 150;
    const itemHeight = 70;

    if (this.activeTab === 'skins') {
      AVAILABLE_SKINS.forEach((skin, idx) => {
        const y = startY + idx * (itemHeight + 10);
        this.renderSkinRow(screenWidth, y, skin, saveData);
      });
    } else if (this.activeTab === 'themes') {
      AVAILABLE_THEMES.forEach((theme, idx) => {
        const y = startY + idx * (itemHeight + 10);
        this.renderThemeRow(screenWidth, y, theme, saveData);
      });
    } else if (this.activeTab === 'relics') {
      AVAILABLE_RELICS.forEach((relic, idx) => {
        const y = startY + idx * (itemHeight + 10);
        this.renderRelicRow(screenWidth, y, relic, saveData);
      });
    }
  }

  private renderSkinRow(screenWidth: number, y: number, skin: any, saveData: any) {
    const rowBg = this.add.rectangle(screenWidth / 2, y, screenWidth - 100, 64, 0x1e293b, 1);
    rowBg.setStrokeStyle(1, 0x334155);

    const isUnlocked = saveData.unlockedSkins.includes(skin.id);
    const isEquipped = saveData.equippedSkin === skin.id;

    // Preview com Avatar Geométrico Distinto idêntico ao GameScene
    const previewX = screenWidth / 2 - 320;
    
    // Aura de fundo
    this.add.circle(previewX, y, 23, skin.auraColor, 0.4);

    // Desenho do Avatar Geométrico
    const gfx = this.add.graphics();
    gfx.setPosition(previewX, y);
    gfx.fillStyle(skin.color, 1);
    gfx.lineStyle(2, 0xffffff, 0.95);

    const size = 16;
    if (skin.id === 'cyan') {
      gfx.fillCircle(0, 0, size);
      gfx.strokeCircle(0, 0, size);
      gfx.lineStyle(1.5, 0x81e6d9, 0.8);
      gfx.strokeCircle(0, 0, size * 1.3);
      gfx.fillStyle(0xffffff, 0.7);
      gfx.fillCircle(-size * 0.3, -size * 0.3, size * 0.25);
    } else if (skin.id === 'ruby') {
      gfx.beginPath();
      gfx.moveTo(0, -size * 1.35);
      gfx.lineTo(size * 1.1, 0);
      gfx.lineTo(0, size * 1.35);
      gfx.lineTo(-size * 1.1, 0);
      gfx.closePath();
      gfx.fillPath();
      gfx.strokePath();

      gfx.fillStyle(0xff8787, 0.9);
      gfx.fillCircle(0, 0, size * 0.45);
      gfx.fillStyle(0xffffff, 0.8);
      gfx.fillCircle(0, -size * 0.3, size * 0.2);
    } else if (skin.id === 'gold') {
      gfx.fillCircle(0, 0, size * 0.75);
      gfx.strokeCircle(0, 0, size * 0.75);
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2;
        gfx.lineStyle(3, skin.color, 1);
        gfx.lineBetween(
          Math.cos(angle) * size * 0.3,
          Math.sin(angle) * size * 0.3,
          Math.cos(angle) * size * 1.45,
          Math.sin(angle) * size * 1.45
        );
      }
      gfx.fillStyle(0xffffff, 0.95);
      gfx.fillCircle(0, 0, size * 0.35);
    } else if (skin.id === 'amethyst') {
      const sides = 6;
      gfx.beginPath();
      for (let i = 0; i < sides; i++) {
        const angle = (i * 2 * Math.PI) / sides;
        const px = Math.cos(angle) * size;
        const py = Math.sin(angle) * size;
        if (i === 0) gfx.moveTo(px, py);
        else gfx.lineTo(px, py);
      }
      gfx.closePath();
      gfx.fillPath();
      gfx.strokePath();

      gfx.lineStyle(1.5, 0xe9d8fd, 0.9);
      gfx.strokeCircle(0, 0, size * 0.55);
      gfx.fillStyle(0xd6bcfa, 0.9);
      gfx.fillCircle(0, 0, size * 0.25);
    } else if (skin.id === 'emerald') {
      const sides = 8;
      gfx.beginPath();
      for (let i = 0; i < sides; i++) {
        const angle = (i * 2 * Math.PI) / sides + Math.PI / 8;
        const px = Math.cos(angle) * size;
        const py = Math.sin(angle) * size;
        if (i === 0) gfx.moveTo(px, py);
        else gfx.lineTo(px, py);
      }
      gfx.closePath();
      gfx.fillPath();
      gfx.strokePath();

      gfx.lineStyle(2, 0xc6f6d5, 0.8);
      gfx.strokeCircle(0, 0, size * 0.65);
      gfx.fillStyle(0x9ae6b4, 0.9);
      gfx.fillCircle(0, 0, size * 0.3);
    } else {
      gfx.fillCircle(0, 0, size);
      gfx.strokeCircle(0, 0, size);
    }

    this.add
      .text(screenWidth / 2 - 280, y - 12, skin.name, {
        fontSize: '16px',
        color: '#f8fafc',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5);

    this.add
      .text(screenWidth / 2 - 280, y + 12, skin.desc, {
        fontSize: '12px',
        color: '#94a3b8',
        fontFamily: 'Segoe UI, sans-serif',
      })
      .setOrigin(0, 0.5);

    const btn = this.add
      .rectangle(screenWidth / 2 + 320, y, 120, 36, isEquipped ? 0x2f855a : isUnlocked ? 0x3182ce : 0xd69e2e, 1)
      .setInteractive({ useHandCursor: !isEquipped });

    const btnText = this.add
      .text(
        screenWidth / 2 + 320,
        y,
        isEquipped ? 'Equipado' : isUnlocked ? 'Equipar' : `🪙 ${skin.price}`,
        {
          fontSize: '13px',
          color: '#ffffff',
          fontFamily: 'Segoe UI, sans-serif',
          fontStyle: 'bold',
        }
      )
      .setOrigin(0.5);

    if (!isEquipped) {
      btn.on('pointerdown', () => {
        SoundManager.playButton();
        if (isUnlocked) {
          SaveManager.equipSkin(skin.id);
        } else {
          SaveManager.unlockSkin(skin.id, skin.price);
        }
        this.scene.restart();
      });
    }
  }

  private renderThemeRow(screenWidth: number, y: number, theme: any, saveData: any) {
    const rowBg = this.add.rectangle(screenWidth / 2, y, screenWidth - 100, 64, 0x1e293b, 1);
    rowBg.setStrokeStyle(1, 0x334155);

    const isUnlocked = saveData.unlockedThemes.includes(theme.id);
    const isEquipped = saveData.equippedTheme === theme.id;

    // Swatch / Preview de Cores do Tema
    const previewX = screenWidth / 2 - 320;
    const swatch = this.add.rectangle(previewX, y, 42, 42, theme.floorColor, 1);
    swatch.setStrokeStyle(2, theme.wallColor);

    if (theme.id === 'marble') {
      // Mini palace border preview matching our new majestic wall style
      const miniGfx = this.add.graphics();
      miniGfx.setPosition(previewX, y);
      miniGfx.fillStyle(0x7f1d1d, 1);
      miniGfx.fillRect(-21, -21, 42, 5); // top
      miniGfx.fillRect(-21, 16, 42, 5);  // bottom
      miniGfx.fillRect(-21, -21, 5, 42);  // left
      miniGfx.fillRect(16, -21, 5, 42);  // right
      miniGfx.fillStyle(0xfca5a5, 0.6);
      miniGfx.fillRect(-21, -21, 42, 1);  // highlight
    }

    const swatchExit = this.add.circle(previewX + 10, y + 10, 5, theme.exitColor);

    this.add
      .text(screenWidth / 2 - 280, y - 12, theme.name, {
        fontSize: '16px',
        color: '#f8fafc',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5);

    this.add
      .text(screenWidth / 2 - 280, y + 12, theme.desc, {
        fontSize: '12px',
        color: '#94a3b8',
        fontFamily: 'Segoe UI, sans-serif',
      })
      .setOrigin(0, 0.5);

    const btn = this.add
      .rectangle(screenWidth / 2 + 320, y, 120, 36, isEquipped ? 0x2f855a : isUnlocked ? 0x3182ce : 0xd69e2e, 1)
      .setInteractive({ useHandCursor: !isEquipped });

    const btnText = this.add
      .text(
        screenWidth / 2 + 320,
        y,
        isEquipped ? 'Equipado' : isUnlocked ? 'Equipar' : `🪙 ${theme.price}`,
        {
          fontSize: '13px',
          color: '#ffffff',
          fontFamily: 'Segoe UI, sans-serif',
          fontStyle: 'bold',
        }
      )
      .setOrigin(0.5);

    if (!isEquipped) {
      btn.on('pointerdown', () => {
        SoundManager.playButton();
        if (isUnlocked) {
          SaveManager.equipTheme(theme.id);
        } else {
          SaveManager.unlockTheme(theme.id, theme.price);
        }
        this.scene.restart();
      });
    }
  }

  private renderRelicRow(screenWidth: number, y: number, relic: any, saveData: any) {
    const rowBg = this.add.rectangle(screenWidth / 2, y, screenWidth - 100, 64, 0x1e293b, 1);
    rowBg.setStrokeStyle(1, 0x334155);

    const stock = saveData.inventory[relic.id] || 0;

    this.add
      .text(screenWidth / 2 - 280, y - 12, `${relic.name} (Estoque: ${stock}/${relic.maxStock})`, {
        fontSize: '16px',
        color: '#f8fafc',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5);

    this.add
      .text(screenWidth / 2 - 280, y + 12, relic.desc, {
        fontSize: '12px',
        color: '#94a3b8',
        fontFamily: 'Segoe UI, sans-serif',
      })
      .setOrigin(0, 0.5);

    const canBuy = stock < relic.maxStock;
    const btn = this.add
      .rectangle(screenWidth / 2 + 320, y, 120, 36, canBuy ? 0xd69e2e : 0x4a5568, 1)
      .setInteractive({ useHandCursor: canBuy });

    const btnText = this.add
      .text(screenWidth / 2 + 320, y, canBuy ? `🪙 ${relic.price}` : 'Cheio', {
        fontSize: '13px',
        color: '#ffffff',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    if (canBuy) {
      btn.on('pointerdown', () => {
        SoundManager.playButton();
        SaveManager.buyRelic(relic.id, relic.price, relic.maxStock);
        this.scene.restart();
      });
    }
  }
}
