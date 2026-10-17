import Phaser from 'phaser';
import { generateChallengingMaze, FineMazeData } from '../maze';
import { SaveManager, AVAILABLE_SKINS, AVAILABLE_THEMES } from '../save';
import { SoundManager } from '../audio';

export class GameScene extends Phaser.Scene {
  private currentLevel: number = 1;
  private currentWorld: number = 1;

  private mazeData!: FineMazeData;
  private cellSize: number = 24;
  private wallThickness: number = 3;
  private playerPos = { x: 0, y: 0 };
  private playerContainer!: Phaser.GameObjects.Container;
  private playerAura!: Phaser.GameObjects.Arc;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };
  private canMove: boolean = true;
  private isGameActive: boolean = false;
  private moveDelay: number = 125;
  private hasWon: boolean = false;
  private equippedSkinId: string = 'cyan';

  // Estatísticas / HUD
  private steps: number = 0;
  private elapsedTime: number = 0;
  private timerEvent?: Phaser.Time.TimerEvent;
  private timerText!: Phaser.GameObjects.Text;
  private stepsText!: Phaser.GameObjects.Text;
  private starsText!: Phaser.GameObjects.Text;

  constructor() {
    super('GameScene');
  }

  init(data: { level?: number; world?: number }) {
    this.currentLevel = data.level || 1;
    this.currentWorld = data.world || 1;
  }

  create() {
    this.hasWon = false;
    this.canMove = true;
    this.isGameActive = false;
    this.steps = 0;
    this.elapsedTime = 0;

    const screenWidth = this.cameras.main.width;
    const screenHeight = this.cameras.main.height;

    // Gera labirinto desafiador calibrado com rota mínima garantida e bifurcações enganosas
    this.mazeData = generateChallengingMaze(this.currentLevel);

    // Reserva 70px no topo para o HUD
    const hudHeight = 70;
    const availableHeight = screenHeight - hudHeight - 25;

    this.cellSize = Math.min(
      Math.floor((screenWidth - 50) / this.mazeData.cols),
      Math.floor(availableHeight / this.mazeData.rows)
    );

    const mazePixelWidth = this.mazeData.cols * this.cellSize;
    const mazePixelHeight = this.mazeData.rows * this.cellSize;
    const offsetX = (screenWidth - mazePixelWidth) / 2;
    const offsetY = hudHeight + (availableHeight - mazePixelHeight) / 2;

    this.data.set('offsetX', offsetX);
    this.data.set('offsetY', offsetY);

    // Carrega dados salvos (Skin e Tema)
    const saveData = SaveManager.load();
    const skin = AVAILABLE_SKINS.find((s) => s.id === saveData.equippedSkin) || AVAILABLE_SKINS[0];
    const theme = AVAILABLE_THEMES.find((t) => t.id === saveData.equippedTheme) || AVAILABLE_THEMES[0];
    this.equippedSkinId = skin.id;

    // 1. Cria a barra de HUD no topo
    this.createHUD(screenWidth, hudHeight);

    // 2. Renderiza o chão do labirinto
    const floorGraphics = this.add.graphics();
    floorGraphics.fillStyle(theme.floorColor, 1);
    floorGraphics.fillRect(offsetX, offsetY, mazePixelWidth, mazePixelHeight);

    if (theme.id === 'marble') {
      // Base cerâmica elegante (tom bege/porcelanato clássico)
      floorGraphics.fillStyle(0xf1f5f9, 1);
      floorGraphics.fillRect(offsetX, offsetY, mazePixelWidth, mazePixelHeight);

      // Desenha grade 2x2 de cerâmicas detalhadas por célula com rejunte e textura interna
      for (let r = 0; r < this.mazeData.rows; r++) {
        for (let c = 0; c < this.mazeData.cols; c++) {
          const x = offsetX + c * this.cellSize;
          const y = offsetY + r * this.cellSize;
          const subSize = this.cellSize / 2;

          for (let sr = 0; sr < 2; sr++) {
            for (let sc = 0; sc < 2; sc++) {
              const sx = x + sc * subSize;
              const sy = y + sr * subSize;

              // Alterna levemente a tonalidade da cerâmica para efeito xadrez/porcelanato real
              const isAlternate = (r + c + sr + sc) % 2 === 0;
              floorGraphics.fillStyle(isAlternate ? 0xe2e8f0 : 0xf8fafc, 1);
              floorGraphics.fillRect(sx, sy, subSize, subSize);

              // Rejunte nítido
              floorGraphics.lineStyle(1, 0xccbdc5, 0.9);
              floorGraphics.strokeRect(sx, sy, subSize, subSize);

              // Brilho de cerâmica polida
              floorGraphics.fillStyle(0xffffff, 0.45);
              floorGraphics.fillRect(sx + 2, sy + 2, subSize * 0.3, subSize * 0.3);
            }
          }
        }
      }
    }

    // 3. Renderiza as Paredes
    const effectiveWallThickness = theme.id === 'marble' ? Math.max(8, Math.floor(this.cellSize * 0.32)) : this.wallThickness;
    const wallGraphics = this.add.graphics();

    if (theme.id === 'marble') {
      // Desenha fundo sólido da parede de tijolos
      wallGraphics.fillStyle(0x991b1b, 1);
      for (let r = 0; r < this.mazeData.rows; r++) {
        for (let c = 0; c < this.mazeData.cols; c++) {
          const cell = this.mazeData.cells[r][c];
          const x = offsetX + c * this.cellSize;
          const y = offsetY + r * this.cellSize;

          if (cell.top) {
            wallGraphics.fillRect(x, y - effectiveWallThickness / 2, this.cellSize, effectiveWallThickness);
          }
          if (cell.bottom) {
            wallGraphics.fillRect(x, y + this.cellSize - effectiveWallThickness / 2, this.cellSize, effectiveWallThickness);
          }
          if (cell.left) {
            wallGraphics.fillRect(x - effectiveWallThickness / 2, y, effectiveWallThickness, this.cellSize);
          }
          if (cell.right) {
            wallGraphics.fillRect(x + this.cellSize - effectiveWallThickness / 2, y, effectiveWallThickness, this.cellSize);
          }
        }
      }

      // Desenha linhas de argamassa e tijolos individuais aparentes
      wallGraphics.lineStyle(1.5, 0xfca5a5, 0.95);
      for (let r = 0; r < this.mazeData.rows; r++) {
        for (let c = 0; c < this.mazeData.cols; c++) {
          const cell = this.mazeData.cells[r][c];
          const x = offsetX + c * this.cellSize;
          const y = offsetY + r * this.cellSize;
          const halfT = effectiveWallThickness / 2;

          if (cell.top) {
            wallGraphics.strokeLineShape(new Phaser.Geom.Line(x + this.cellSize * 0.33, y - halfT, x + this.cellSize * 0.33, y + halfT));
            wallGraphics.strokeLineShape(new Phaser.Geom.Line(x + this.cellSize * 0.66, y - halfT, x + this.cellSize * 0.66, y + halfT));
          }
          if (cell.bottom) {
            wallGraphics.strokeLineShape(new Phaser.Geom.Line(x + this.cellSize * 0.33, y + this.cellSize - halfT, x + this.cellSize * 0.33, y + this.cellSize + halfT));
            wallGraphics.strokeLineShape(new Phaser.Geom.Line(x + this.cellSize * 0.66, y + this.cellSize - halfT, x + this.cellSize * 0.66, y + this.cellSize + halfT));
          }
          if (cell.left) {
            wallGraphics.strokeLineShape(new Phaser.Geom.Line(x - halfT, y + this.cellSize * 0.33, x + halfT, y + this.cellSize * 0.33));
            wallGraphics.strokeLineShape(new Phaser.Geom.Line(x - halfT, y + this.cellSize * 0.66, x + halfT, y + this.cellSize * 0.66));
          }
          if (cell.right) {
            wallGraphics.strokeLineShape(new Phaser.Geom.Line(x + this.cellSize - halfT, y + this.cellSize * 0.33, x + this.cellSize + halfT, y + this.cellSize * 0.33));
            wallGraphics.strokeLineShape(new Phaser.Geom.Line(x + this.cellSize - halfT, y + this.cellSize * 0.66, x + this.cellSize + halfT, y + this.cellSize * 0.66));
          }
        }
      }
    } else {
      wallGraphics.lineStyle(effectiveWallThickness, theme.wallColor, 1);
      for (let r = 0; r < this.mazeData.rows; r++) {
        for (let c = 0; c < this.mazeData.cols; c++) {
          const cell = this.mazeData.cells[r][c];
          const x = offsetX + c * this.cellSize;
          const y = offsetY + r * this.cellSize;

          if (cell.top) {
            wallGraphics.strokeLineShape(new Phaser.Geom.Line(x, y, x + this.cellSize, y));
          }
          if (cell.right) {
            wallGraphics.strokeLineShape(
              new Phaser.Geom.Line(x + this.cellSize, y, x + this.cellSize, y + this.cellSize)
            );
          }
          if (cell.bottom) {
            wallGraphics.strokeLineShape(
              new Phaser.Geom.Line(x, y + this.cellSize, x + this.cellSize, y + this.cellSize)
            );
          }
          if (cell.left) {
            wallGraphics.strokeLineShape(new Phaser.Geom.Line(x, y, x, y + this.cellSize));
          }
        }
      }
    }

    // 4. Marcador de Saída usando a cor do tema equipado
    const endPixelX = offsetX + this.mazeData.endX * this.cellSize + this.cellSize / 2;
    const endPixelY = offsetY + this.mazeData.endY * this.cellSize + this.cellSize / 2;
    const exitMarker = this.add.circle(endPixelX, endPixelY, this.cellSize * 0.35, theme.exitColor);
    this.tweens.add({
      targets: exitMarker,
      scale: 1.25,
      yoyo: true,
      repeat: -1,
      duration: 600,
    });

    // 5. Personagem / Avatar Exclusivo com a Skin Equipada
    this.playerPos = { x: this.mazeData.startX, y: this.mazeData.startY };
    const playerPixelX = offsetX + this.playerPos.x * this.cellSize + this.cellSize / 2;
    const playerPixelY = offsetY + this.playerPos.y * this.cellSize + this.cellSize / 2;

    this.playerAura = this.add.circle(
      playerPixelX,
      playerPixelY,
      this.cellSize * 0.46,
      skin.auraColor,
      0.45
    );

    this.playerContainer = this.createDistinctPlayerAvatar(playerPixelX, playerPixelY, this.cellSize * 0.38, skin.id, skin.color);

    // 6. Controles
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = this.input.keyboard.addKeys({
        W: Phaser.Input.Keyboard.KeyCodes.W,
        A: Phaser.Input.Keyboard.KeyCodes.A,
        S: Phaser.Input.Keyboard.KeyCodes.S,
        D: Phaser.Input.Keyboard.KeyCodes.D,
      }) as typeof this.wasd;
    }

    // 7. Modal inicial
    this.showReadyModal(screenWidth, screenHeight);
  }

  private createDistinctPlayerAvatar(x: number, y: number, size: number, skinId: string, color: number): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);
    const gfx = this.add.graphics();

    gfx.fillStyle(color, 1);
    gfx.lineStyle(2.5, 0xffffff, 0.95);

    if (skinId === 'cyan') {
      gfx.fillCircle(0, 0, size);
      gfx.strokeCircle(0, 0, size);
      gfx.lineStyle(1.5, 0x81e6d9, 0.8);
      gfx.strokeCircle(0, 0, size * 1.3);
      gfx.fillStyle(0xffffff, 0.7);
      gfx.fillCircle(-size * 0.3, -size * 0.3, size * 0.25);
    } else if (skinId === 'ruby') {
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
    } else if (skinId === 'gold') {
      gfx.fillCircle(0, 0, size * 0.75);
      gfx.strokeCircle(0, 0, size * 0.75);
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2;
        gfx.lineStyle(3, color, 1);
        gfx.lineBetween(
          Math.cos(angle) * size * 0.3,
          Math.sin(angle) * size * 0.3,
          Math.cos(angle) * size * 1.45,
          Math.sin(angle) * size * 1.45
        );
      }
      gfx.fillStyle(0xffffff, 0.95);
      gfx.fillCircle(0, 0, size * 0.35);
    } else if (skinId === 'amethyst') {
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
    } else if (skinId === 'emerald') {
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

    container.add(gfx);
    return container;
  }

  private createHUD(screenWidth: number, hudHeight: number) {
    const hudBg = this.add.graphics();
    hudBg.fillStyle(0x1a202c, 0.95);
    hudBg.fillRect(0, 0, screenWidth, hudHeight);
    hudBg.lineStyle(2, 0x2d3748, 1);
    hudBg.strokeLineShape(new Phaser.Geom.Line(0, hudHeight, screenWidth, hudHeight));

    // Botão Voltar (Menu / Seletor)
    const homeBtn = this.add
      .rectangle(55, 35, 80, 36, 0x334155, 1)
      .setInteractive({ useHandCursor: true });
    homeBtn.setStrokeStyle(1, 0x475569);

    this.add
      .text(55, 35, '🏠 Fases', {
        fontSize: '13px',
        color: '#e2e8f0',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    homeBtn.on('pointerdown', () => {
      SoundManager.playButton();
      if (this.timerEvent) this.timerEvent.destroy();
      this.scene.start('LevelSelectScene');
    });

    // Indicador da Fase Atual
    this.add
      .text(145, 35, `Fase ${this.currentLevel}/30`, {
        fontSize: '15px',
        color: '#38b2ac',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // Passos vs Rota Ótima
    this.stepsText = this.add.text(225, 24, `👣 Passos: 0 / ${this.mazeData.optimalSteps}`, {
      fontSize: '16px',
      color: '#cbd5e1',
      fontFamily: 'Segoe UI, sans-serif',
      fontStyle: 'bold',
    });

    // Indicador dinâmico de Estrelas
    this.starsText = this.add.text(430, 24, '⭐️⭐️⭐️', {
      fontSize: '16px',
      color: '#ecc94b',
      fontFamily: 'Segoe UI, sans-serif',
      fontStyle: 'bold',
    });

    // Cronômetro
    this.timerText = this.add.text(screenWidth - 195, 24, '⏱️ 00:00', {
      fontSize: '16px',
      color: '#cbd5e1',
      fontFamily: 'Segoe UI, sans-serif',
      fontStyle: 'bold',
    });

    // Botão "Reiniciar Fase"
    const btnX = screenWidth - 65;
    const btnY = 35;
    const btnBg = this.add
      .rectangle(btnX, btnY, 80, 36, 0x3182ce, 1)
      .setInteractive({ useHandCursor: true });

    this.add
      .text(btnX, btnY, '🔄 Reiniciar', {
        fontSize: '12px',
        color: '#ffffff',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    btnBg.on('pointerdown', () => {
      SoundManager.playButton();
      this.restartGame();
    });
  }

  private calculateCurrentStars(): number {
    const opt = this.mazeData.optimalSteps;
    const threeStarLimit = Math.floor(opt * 1.1);
    const twoStarLimit = Math.floor(opt * 1.4);

    if (this.steps <= threeStarLimit) return 3;
    if (this.steps <= twoStarLimit) return 2;
    return 1;
  }

  private updateHUDText() {
    this.timerText.setText(`⏱️ ${this.formatTime(this.elapsedTime)}`);
    this.stepsText.setText(`👣 Passos: ${this.steps} / ${this.mazeData.optimalSteps}`);

    const stars = this.calculateCurrentStars();
    if (stars === 3) {
      this.starsText.setText('⭐️⭐️⭐️');
    } else if (stars === 2) {
      this.starsText.setText('⭐️⭐️');
    } else {
      this.starsText.setText('⭐️');
    }
  }

  private showReadyModal(screenWidth: number, screenHeight: number) {
    const overlay = this.add.rectangle(
      screenWidth / 2,
      screenHeight / 2,
      screenWidth,
      screenHeight,
      0x000000,
      0.72
    );

    const boxWidth = 460;
    const boxHeight = 280;
    const modalBox = this.add.rectangle(
      screenWidth / 2,
      screenHeight / 2,
      boxWidth,
      boxHeight,
      0x1a202c,
      1
    );
    modalBox.setStrokeStyle(3, 0x38b2ac);

    const title = this.add
      .text(screenWidth / 2, screenHeight / 2 - 85, `🌀 Fase ${this.currentLevel} • Pronto?`, {
        fontSize: '24px',
        color: '#38b2ac',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const threeStarLimit = Math.floor(this.mazeData.optimalSteps * 1.1);
    const subtitle = this.add
      .text(
        screenWidth / 2,
        screenHeight / 2 - 20,
        `Mundo 1: O Raciocínio Puro\n\n🎯 Rota Ótima: ${this.mazeData.optimalSteps} passos\n⭐️⭐️⭐️ 3 Estrelas se concluir em até ${threeStarLimit} passos!`,
        {
          fontSize: '15px',
          color: '#cbd5e1',
          fontFamily: 'Segoe UI, sans-serif',
          align: 'center',
          lineSpacing: 6,
        }
      )
      .setOrigin(0.5);

    const startBtn = this.add
      .rectangle(screenWidth / 2, screenHeight / 2 + 75, 220, 42, 0x319795, 1)
      .setInteractive({ useHandCursor: true });

    const startBtnText = this.add
      .text(screenWidth / 2, screenHeight / 2 + 75, '🧭 Iniciar Desafio!', {
        fontSize: '16px',
        color: '#ffffff',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    startBtn.on('pointerover', () => {
      startBtn.setFillStyle(0x38b2ac);
      startBtn.setScale(1.04);
      startBtnText.setScale(1.04);
    });

    startBtn.on('pointerout', () => {
      startBtn.setFillStyle(0x319795);
      startBtn.setScale(1);
      startBtnText.setScale(1);
    });

    const readyContainer = this.add.container(0, 0, [
      overlay,
      modalBox,
      title,
      subtitle,
      startBtn,
      startBtnText,
    ]);

    startBtn.on('pointerdown', () => {
      SoundManager.playButton();
      this.tweens.add({
        targets: readyContainer,
        alpha: 0,
        duration: 200,
        onComplete: () => {
          readyContainer.destroy();
          this.startGameSession();
        },
      });
    });
  }

  private startGameSession() {
    this.isGameActive = true;
    this.timerEvent = this.time.addEvent({
      delay: 1000,
      callback: () => {
        if (!this.hasWon && this.isGameActive) {
          this.elapsedTime++;
          this.updateHUDText();
        }
      },
      loop: true,
    });
  }

  private formatTime(totalSeconds: number): string {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    const strMins = mins < 10 ? `0${mins}` : `${mins}`;
    const strSecs = secs < 10 ? `0${secs}` : `${secs}`;
    return `${strMins}:${strSecs}`;
  }

  update() {
    if (!this.isGameActive || this.hasWon || !this.canMove || !this.cursors) return;

    let dx = 0;
    let dy = 0;

    if (this.cursors.left.isDown || this.wasd.A.isDown) {
      dx = -1;
    } else if (this.cursors.right.isDown || this.wasd.D.isDown) {
      dx = 1;
    } else if (this.cursors.up.isDown || this.wasd.W.isDown) {
      dy = -1;
    } else if (this.cursors.down.isDown || this.wasd.S.isDown) {
      dy = 1;
    }

    if (dx !== 0 || dy !== 0) {
      this.tryMove(dx, dy);
    }
  }

  private tryMove(dx: number, dy: number) {
    const currentCell = this.mazeData.cells[this.playerPos.y][this.playerPos.x];

    if (
      (dx === -1 && currentCell.left) ||
      (dx === 1 && currentCell.right) ||
      (dy === -1 && currentCell.top) ||
      (dy === 1 && currentCell.bottom)
    ) {
      SoundManager.playWallHit();
      this.canMove = false;
      this.time.delayedCall(this.moveDelay, () => {
        this.canMove = true;
      });
      return;
    }

    const nextX = this.playerPos.x + dx;
    const nextY = this.playerPos.y + dy;

    if (nextX >= 0 && nextX < this.mazeData.cols && nextY >= 0 && nextY < this.mazeData.rows) {
      this.playerPos.x = nextX;
      this.playerPos.y = nextY;
      this.steps++;
      SoundManager.playStep();
      this.updateHUDText();

      const offsetX = this.data.get('offsetX') as number;
      const offsetY = this.data.get('offsetY') as number;
      const targetPixelX = offsetX + this.playerPos.x * this.cellSize + this.cellSize / 2;
      const targetPixelY = offsetY + this.playerPos.y * this.cellSize + this.cellSize / 2;

      this.tweens.add({
        targets: [this.playerContainer, this.playerAura],
        x: targetPixelX,
        y: targetPixelY,
        duration: 85,
        ease: 'Linear',
      });

      this.canMove = false;
      this.time.delayedCall(this.moveDelay, () => {
        this.canMove = true;
      });

      if (this.playerPos.x === this.mazeData.endX && this.playerPos.y === this.mazeData.endY) {
        this.handleWin();
      }
    }
  }

  private handleWin() {
    this.hasWon = true;
    this.isGameActive = false;
    if (this.timerEvent) {
      this.timerEvent.destroy();
    }

    SoundManager.playVictory();

    const finalStars = this.calculateCurrentStars();
    const starString = '⭐️'.repeat(finalStars);

    // Salva progresso e calcula moedas ganhas
    const result = SaveManager.recordVictory(this.currentWorld, this.currentLevel, finalStars);

    const screenWidth = this.cameras.main.width;
    const screenHeight = this.cameras.main.height;

    const overlay = this.add.rectangle(
      screenWidth / 2,
      screenHeight / 2,
      screenWidth,
      screenHeight,
      0x000000,
      0.75
    );

    const boxWidth = 470;
    const boxHeight = 310;
    const modalBox = this.add.rectangle(
      screenWidth / 2,
      screenHeight / 2,
      boxWidth,
      boxHeight,
      0x1a202c,
      1
    );
    modalBox.setStrokeStyle(3, 0x48bb78);

    const title = this.add
      .text(screenWidth / 2, screenHeight / 2 - 105, '🎉 Fase Concluída!', {
        fontSize: '26px',
        color: '#48bb78',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const starsDisplay = this.add
      .text(screenWidth / 2, screenHeight / 2 - 65, starString, {
        fontSize: '28px',
      })
      .setOrigin(0.5);

    const statsInfo = this.add
      .text(
        screenWidth / 2,
        screenHeight / 2 - 5,
        `👣 Seus Passos: ${this.steps} (Ótimo: ${this.mazeData.optimalSteps})\n⏱️ Tempo: ${this.formatTime(this.elapsedTime)}\n🪙 Recompensa: +${result.coinsEarned} Maze Coins!`,
        {
          fontSize: '16px',
          color: '#e2e8f0',
          fontFamily: 'Segoe UI, sans-serif',
          align: 'center',
          lineSpacing: 8,
        }
      )
      .setOrigin(0.5);

    const hasNextLevel = this.currentLevel < 30;
    const btnY = screenHeight / 2 + 85;

    // Layout com 3 botões ou 2 botões dependendo se é a última fase
    const btnWidth = hasNextLevel ? 135 : 170;
    const btnHeight = 42;

    // 1. Botão Fases
    const fasesX = hasNextLevel ? screenWidth / 2 - 148 : screenWidth / 2 - 95;
    const listBtn = this.add
      .rectangle(fasesX, btnY, btnWidth, btnHeight, 0x334155, 1)
      .setInteractive({ useHandCursor: true });

    const listText = this.add
      .text(fasesX, btnY, '🏰 Fases', {
        fontSize: '14px',
        color: '#ffffff',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    listBtn.on('pointerdown', () => {
      SoundManager.playButton();
      this.scene.start('LevelSelectScene');
    });

    // 2. Botão Jogar de Novo (tentar mais estrelas!)
    const retryX = hasNextLevel ? screenWidth / 2 : screenWidth / 2 + 95;
    const retryBtn = this.add
      .rectangle(retryX, btnY, btnWidth, btnHeight, 0x3182ce, 1)
      .setInteractive({ useHandCursor: true });

    const retryText = this.add
      .text(retryX, btnY, '🔄 Repetir', {
        fontSize: '14px',
        color: '#ffffff',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    retryBtn.on('pointerover', () => {
      retryBtn.setFillStyle(0x4299e1);
      retryBtn.setScale(1.03);
      retryText.setScale(1.03);
    });

    retryBtn.on('pointerout', () => {
      retryBtn.setFillStyle(0x3182ce);
      retryBtn.setScale(1);
      retryText.setScale(1);
    });

    retryBtn.on('pointerdown', () => {
      SoundManager.playButton();
      this.restartGame();
    });

    const elements: Phaser.GameObjects.GameObject[] = [
      overlay,
      modalBox,
      title,
      starsDisplay,
      statsInfo,
      listBtn,
      listText,
      retryBtn,
      retryText,
    ];

    // 3. Botão Próxima Fase (se houver)
    if (hasNextLevel) {
      const nextX = screenWidth / 2 + 148;
      const nextBtn = this.add
        .rectangle(nextX, btnY, btnWidth, btnHeight, 0x38a169, 1)
        .setInteractive({ useHandCursor: true });

      const nextText = this.add
        .text(nextX, btnY, 'Próxima ➔', {
          fontSize: '14px',
          color: '#ffffff',
          fontFamily: 'Segoe UI, sans-serif',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);

      nextBtn.on('pointerover', () => {
        nextBtn.setFillStyle(0x48bb78);
        nextBtn.setScale(1.03);
        nextText.setScale(1.03);
      });

      nextBtn.on('pointerout', () => {
        nextBtn.setFillStyle(0x38a169);
        nextBtn.setScale(1);
        nextText.setScale(1);
      });

      nextBtn.on('pointerdown', () => {
        SoundManager.playButton();
        this.scene.start('GameScene', { level: this.currentLevel + 1, world: this.currentWorld });
      });

      elements.push(nextBtn, nextText);
    } else {
      const endWorldNotice = this.add
        .text(
          screenWidth / 2,
          screenHeight / 2 + 35,
          '🏆 Você concluiu todas as 30 fases do Mundo 1!',
          {
            fontSize: '14px',
            color: '#fbbf24',
            fontFamily: 'Segoe UI, sans-serif',
            fontStyle: 'bold',
          }
        )
        .setOrigin(0.5);
      elements.push(endWorldNotice);
    }

    this.add.container(0, 0, elements);
  }

  private restartGame() {
    if (this.timerEvent) {
      this.timerEvent.destroy();
    }
    this.scene.restart({ level: this.currentLevel, world: this.currentWorld });
  }
}
