import Phaser from 'phaser';
import { SaveManager } from '../save';
import { SoundManager } from '../audio';

export class MenuScene extends Phaser.Scene {
  private audioBtnText!: Phaser.GameObjects.Text;

  constructor() {
    super('MenuScene');
  }

  create() {
    const screenWidth = this.cameras.main.width;
    const screenHeight = this.cameras.main.height;

    // Fundo gradiente escuro estilizado
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0f172a, 0x0f172a, 0x1e293b, 0x1e293b, 1);
    bg.fillRect(0, 0, screenWidth, screenHeight);

    // Efeito decorativo sutil de linhas de labirinto ao fundo
    const decor = this.add.graphics();
    decor.lineStyle(1, 0x334155, 0.25);
    for (let i = 0; i < screenWidth; i += 40) {
      decor.strokeLineShape(new Phaser.Geom.Line(i, 0, i, screenHeight));
    }
    for (let j = 0; j < screenHeight; j += 40) {
      decor.strokeLineShape(new Phaser.Geom.Line(0, j, screenWidth, j));
    }

    // Top Bar - Botão Áudio Mute/Unmute
    const isMuted = SoundManager.isMuted();
    const audioBtn = this.add
      .rectangle(75, 35, 110, 36, 0x1e293b, 0.9)
      .setInteractive({ useHandCursor: true });
    audioBtn.setStrokeStyle(1, 0x475569);

    this.audioBtnText = this.add
      .text(75, 35, isMuted ? '🔇 Áudio: OFF' : '🔊 Áudio: ON', {
        fontSize: '13px',
        color: isMuted ? '#f87171' : '#94a3b8',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    audioBtn.on('pointerdown', () => {
      const active = SoundManager.toggleMute();
      SoundManager.playButton();
      this.audioBtnText.setText(!active ? '🔇 Áudio: OFF' : '🔊 Áudio: ON');
      this.audioBtnText.setColor(!active ? '#f87171' : '#94a3b8');
    });

    // Top Bar - Maze Coins
    const coins = SaveManager.getCoins();
    const coinBg = this.add.rectangle(screenWidth - 110, 35, 160, 36, 0x1e293b, 0.9);
    coinBg.setStrokeStyle(1, 0xd97706);

    this.add
      .text(screenWidth - 110, 35, `🪙 ${coins} Coins`, {
        fontSize: '15px',
        color: '#fbbf24',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // Título Principal
    const title = this.add
      .text(screenWidth / 2, 130, '🌀 A-MAZE GAME', {
        fontSize: '44px',
        color: '#38b2ac',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: title,
      scale: 1.03,
      yoyo: true,
      repeat: -1,
      duration: 1500,
      ease: 'Sine.easeInOut',
    });

    this.add
      .text(screenWidth / 2, 185, 'Desafie seus caminhos. Encontre sua saída.', {
        fontSize: '16px',
        color: '#94a3b8',
        fontFamily: 'Segoe UI, sans-serif',
      })
      .setOrigin(0.5);

    // Botões Centrais do Menu
    const startY = 250;
    const spacing = 62;

    // 1. Botão Modo Aventura
    this.createMenuButton(
      screenWidth / 2,
      startY,
      '🏰 Modo Aventura (Mundos & Fases)',
      0x319795,
      0x38b2ac,
      () => {
        SoundManager.playButton();
        this.scene.start('LevelSelectScene');
      }
    );

    // 2. Botão Guia Ilustrado dos Mundos
    this.createMenuButton(
      screenWidth / 2,
      startY + spacing,
      '📖 Guia dos Mundos & Relíquias',
      0x2563eb,
      0x3b82f6,
      () => {
        SoundManager.playButton();
        this.scene.start('WorldGuideScene');
      }
    );

    // 3. Botão Modo Contínuo (Túnel Infinito)
    this.createMenuButton(
      screenWidth / 2,
      startY + spacing * 2,
      '♾️ Modo Contínuo (Em Breve)',
      0x334155,
      0x475569,
      () => {
        SoundManager.playButton();
        this.showToast('O Modo Túnel Infinito chegará nas próximas etapas!');
      }
    );

    // 4. Botão Loja de Skins & Relíquias
    this.createMenuButton(
      screenWidth / 2,
      startY + spacing * 3,
      '🛍️ Loja de Skins & Relíquias',
      0x059669,
      0x10b981,
      () => {
        SoundManager.playButton();
        if (this.scene.get('ShopScene')) {
          this.scene.start('ShopScene');
        } else {
          this.showToast('A Loja Mística será conectada na Etapa 5.2!');
        }
      }
    );

    // 5. Botão Configurações (com áudio e reset)
    this.createMenuButton(
      screenWidth / 2,
      startY + spacing * 4,
      '⚙️ Configurações / Resetar Progresso',
      0x1e293b,
      0x334155,
      () => {
        SoundManager.playButton();
        this.showSettingsModal(screenWidth, screenHeight);
      }
    );

    // Rodapé de versão
    this.add
      .text(screenWidth / 2, screenHeight - 16, 'v0.4.5 • Spec-Driven Development', {
        fontSize: '12px',
        color: '#64748b',
        fontFamily: 'Segoe UI, sans-serif',
      })
      .setOrigin(0.5);
  }

  private showSettingsModal(screenWidth: number, screenHeight: number) {
    const overlay = this.add.rectangle(
      screenWidth / 2,
      screenHeight / 2,
      screenWidth,
      screenHeight,
      0x000000,
      0.75
    );

    const boxWidth = 460;
    const boxHeight = 290;
    const modalBox = this.add.rectangle(
      screenWidth / 2,
      screenHeight / 2,
      boxWidth,
      boxHeight,
      0x1a202c,
      1
    );
    modalBox.setStrokeStyle(2, 0x4a5568);

    const title = this.add
      .text(screenWidth / 2, screenHeight / 2 - 100, '⚙️ Painel de Configurações', {
        fontSize: '22px',
        color: '#f8fafc',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const desc = this.add
      .text(
        screenWidth / 2,
        screenHeight / 2 - 35,
        'Controle suas preferências e gerencie seus dados salvos.',
        {
          fontSize: '14px',
          color: '#94a3b8',
          fontFamily: 'Segoe UI, sans-serif',
          align: 'center',
        }
      )
      .setOrigin(0.5);

    // Botão Limpar Tudo (Vermelho)
    const resetBtn = this.add
      .rectangle(screenWidth / 2, screenHeight / 2 + 20, 240, 38, 0x991b1b, 1)
      .setInteractive({ useHandCursor: true });

    const resetText = this.add
      .text(screenWidth / 2, screenHeight / 2 + 20, '🗑️ Resetar Todo Progresso', {
        fontSize: '14px',
        color: '#ffffff',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // Botão Fechar Modal
    const closeBtn = this.add
      .rectangle(screenWidth / 2, screenHeight / 2 + 85, 140, 36, 0x334155, 1)
      .setInteractive({ useHandCursor: true });

    const closeText = this.add
      .text(screenWidth / 2, screenHeight / 2 + 85, 'Fechar', {
        fontSize: '14px',
        color: '#ffffff',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const modal = this.add.container(0, 0, [
      overlay,
      modalBox,
      title,
      desc,
      resetBtn,
      resetText,
      closeBtn,
      closeText,
    ]);

    closeBtn.on('pointerdown', () => {
      SoundManager.playButton();
      modal.destroy();
    });

    resetBtn.on('pointerdown', () => {
      SoundManager.playButton();
      modal.destroy();
      this.showResetConfirmationModal(screenWidth, screenHeight);
    });
  }

  private showResetConfirmationModal(screenWidth: number, screenHeight: number) {
    const overlay = this.add.rectangle(
      screenWidth / 2,
      screenHeight / 2,
      screenWidth,
      screenHeight,
      0x000000,
      0.8
    );

    const boxWidth = 440;
    const boxHeight = 250;
    const modalBox = this.add.rectangle(
      screenWidth / 2,
      screenHeight / 2,
      boxWidth,
      boxHeight,
      0x1a202c,
      1
    );
    modalBox.setStrokeStyle(2, 0xe53e3e);

    const title = this.add
      .text(screenWidth / 2, screenHeight / 2 - 75, '⚠️ Limpar Todo o Progresso?', {
        fontSize: '22px',
        color: '#fc8181',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const desc = this.add
      .text(
        screenWidth / 2,
        screenHeight / 2 - 15,
        'Isso apagará todas as fases concluídas,\nestrelas e Maze Coins acumuladas.\nVocê começará novamente da Fase 1.',
        {
          fontSize: '15px',
          color: '#cbd5e1',
          fontFamily: 'Segoe UI, sans-serif',
          align: 'center',
          lineSpacing: 6,
        }
      )
      .setOrigin(0.5);

    const cancelBtn = this.add
      .rectangle(screenWidth / 2 - 100, screenHeight / 2 + 65, 140, 40, 0x334155, 1)
      .setInteractive({ useHandCursor: true });

    const cancelText = this.add
      .text(screenWidth / 2 - 100, screenHeight / 2 + 65, 'Cancelar', {
        fontSize: '15px',
        color: '#ffffff',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const confirmBtn = this.add
      .rectangle(screenWidth / 2 + 100, screenHeight / 2 + 65, 140, 40, 0xc53030, 1)
      .setInteractive({ useHandCursor: true });

    const confirmText = this.add
      .text(screenWidth / 2 + 100, screenHeight / 2 + 65, '🗑️ Apagar Tudo', {
        fontSize: '15px',
        color: '#ffffff',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const modal = this.add.container(0, 0, [
      overlay,
      modalBox,
      title,
      desc,
      cancelBtn,
      cancelText,
      confirmBtn,
      confirmText,
    ]);

    cancelBtn.on('pointerdown', () => {
      SoundManager.playButton();
      modal.destroy();
    });

    confirmBtn.on('pointerdown', () => {
      SoundManager.playButton();
      SaveManager.resetAllData();
      modal.destroy();
      this.scene.restart();
    });
  }

  private createMenuButton(
    x: number,
    y: number,
    text: string,
    color: number,
    hoverColor: number,
    onClick: () => void
  ) {
    const btnWidth = 380;
    const btnHeight = 52;

    const bg = this.add
      .rectangle(x, y, btnWidth, btnHeight, color, 1)
      .setInteractive({ useHandCursor: true });
    bg.setStrokeStyle(1, 0x4a5568);

    const label = this.add
      .text(x, y, text, {
        fontSize: '17px',
        color: '#ffffff',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    bg.on('pointerover', () => {
      bg.setFillStyle(hoverColor);
      bg.setScale(1.03);
      label.setScale(1.03);
    });

    bg.on('pointerout', () => {
      bg.setFillStyle(color);
      bg.setScale(1);
      label.setScale(1);
    });

    bg.on('pointerdown', () => {
      onClick();
    });
  }

  private showToast(message: string) {
    const screenWidth = this.cameras.main.width;
    const toast = this.add
      .text(screenWidth / 2, 540, message, {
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
      y: 520,
      delay: 2000,
      duration: 600,
      onComplete: () => {
        toast.destroy();
      },
    });
  }
}
