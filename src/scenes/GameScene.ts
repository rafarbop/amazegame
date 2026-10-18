import Phaser from 'phaser';
import { generateChallengingMaze, FineMazeData } from '../maze';
import { SaveManager, AVAILABLE_SKINS, AVAILABLE_THEMES } from '../save';
import { SoundManager } from '../audio';
import { GameHUD } from './game/GameHUD';
import { GameModals } from './game/GameModals';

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

  preload() {
    this.load.image('marble_floor', 'data/cobblestone_piso_256x256_seed374039.png');
  }

  create() {
    this.hasWon = false;
    this.canMove = true;
    this.isGameActive = false;
    this.steps = 0;
    this.elapsedTime = 0;

    const screenWidth = this.cameras.main.width;
    const screenHeight = this.cameras.main.height;

    this.mazeData = generateChallengingMaze(this.currentLevel);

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

    const saveData = SaveManager.load();
    const skin = AVAILABLE_SKINS.find((s) => s.id === saveData.equippedSkin) || AVAILABLE_SKINS[0];
    const theme = AVAILABLE_THEMES.find((t) => t.id === saveData.equippedTheme) || AVAILABLE_THEMES[0];

    // HUD
    const hud = GameHUD.createHUD(
      this,
      screenWidth,
      hudHeight,
      this.currentLevel,
      this.mazeData.optimalSteps,
      () => {
        if (this.timerEvent) this.timerEvent.destroy();
        this.scene.start('LevelSelectScene');
      },
      () => this.restartGame()
    );
    this.stepsText = hud.stepsText;
    this.starsText = hud.starsText;
    this.timerText = hud.timerText;

    // Floor
    const floorGraphics = this.add.graphics();
    floorGraphics.fillStyle(theme.floorColor, 1);
    floorGraphics.fillRect(offsetX, offsetY, mazePixelWidth, mazePixelHeight);

    if (theme.id === 'marble' && this.textures.exists('marble_floor')) {
      this.add.tileSprite(
        offsetX + mazePixelWidth / 2,
        offsetY + mazePixelHeight / 2,
        mazePixelWidth,
        mazePixelHeight,
        'marble_floor'
      );
    } else if (theme.id === 'marble') {
      floorGraphics.fillStyle(0xf4f1ea, 1);
      floorGraphics.fillRect(offsetX, offsetY, mazePixelWidth, mazePixelHeight);
    }

    // Walls
    const effectiveWallThickness = theme.id === 'marble' ? Math.max(6, Math.floor(this.cellSize * 0.28)) : this.wallThickness;
    const wallGraphics = this.add.graphics();

    if (theme.id === 'marble') {
      const halfT = effectiveWallThickness / 2;
      const bricksPerCell = 4;
      const brickSize = this.cellSize / bricksPerCell;

      const drawWallLine = (startX: number, startY: number, length: number, isVertical: boolean) => {
        const count = Math.round(length / brickSize);
        for (let i = 0; i < count; i++) {
          const bx = isVertical ? startX : startX + i * brickSize;
          const by = isVertical ? startY + i * brickSize : startY;

          // Shadow
          for (let s = 3; s >= 1; s--) {
            wallGraphics.fillStyle(0x000000, 0.05 * s);
            wallGraphics.fillRect(bx + s, by + s, brickSize, effectiveWallThickness);
          }

          // Mortar background
          wallGraphics.fillStyle(0x1a0505, 1);
          wallGraphics.fillRect(bx, by, brickSize, effectiveWallThickness);

          // Brick face
          wallGraphics.fillStyle(0x991b1b, 1);
          wallGraphics.fillRect(bx + 0.5, by + 0.5, brickSize - 1, effectiveWallThickness - 1);

          // Outline
          wallGraphics.lineStyle(0.5, 0x450a0a, 0.9);
          wallGraphics.strokeRect(bx, by, brickSize, effectiveWallThickness);
        }
      };

      for (let r = 0; r < this.mazeData.rows; r++) {
        for (let c = 0; c < this.mazeData.cols; c++) {
          const cell = this.mazeData.cells[r][c];
          const x = offsetX + c * this.cellSize;
          const y = offsetY + r * this.cellSize;

          if (cell.top) {
            drawWallLine(x, y - halfT, this.cellSize, false);
          }
          if (cell.bottom) {
            drawWallLine(x, y + this.cellSize - halfT, this.cellSize, false);
          }
          if (cell.left) {
            const count = Math.round(this.cellSize / brickSize);
            for (let i = 0; i < count; i++) {
              const bx = x - halfT;
              const by = y + i * brickSize;

              for (let s = 3; s >= 1; s--) {
                wallGraphics.fillStyle(0x000000, 0.05 * s);
                wallGraphics.fillRect(bx + s, by + s, effectiveWallThickness, brickSize);
              }

              wallGraphics.fillStyle(0x1a0505, 1);
              wallGraphics.fillRect(bx, by, effectiveWallThickness, brickSize);

              wallGraphics.fillStyle(0x991b1b, 1);
              wallGraphics.fillRect(bx + 0.5, by + 0.5, effectiveWallThickness - 1, brickSize - 1);

              wallGraphics.lineStyle(0.5, 0x450a0a, 0.9);
              wallGraphics.strokeRect(bx, by, effectiveWallThickness, brickSize);
            }
          }
          if (cell.right) {
            const count = Math.round(this.cellSize / brickSize);
            for (let i = 0; i < count; i++) {
              const bx = x + this.cellSize - halfT;
              const by = y + i * brickSize;

              for (let s = 3; s >= 1; s--) {
                wallGraphics.fillStyle(0x000000, 0.05 * s);
                wallGraphics.fillRect(bx + s, by + s, effectiveWallThickness, brickSize);
              }

              wallGraphics.fillStyle(0x1a0505, 1);
              wallGraphics.fillRect(bx, by, effectiveWallThickness, brickSize);

              wallGraphics.fillStyle(0x991b1b, 1);
              wallGraphics.fillRect(bx + 0.5, by + 0.5, effectiveWallThickness - 1, brickSize - 1);

              wallGraphics.lineStyle(0.5, 0x450a0a, 0.9);
              wallGraphics.strokeRect(bx, by, effectiveWallThickness, brickSize);
            }
          }
        }
      }

      // Add distinctive concrete/stone columns ONLY at wall intersections (junctions/corners)
      for (let r = 0; r <= this.mazeData.rows; r++) {
        for (let c = 0; c <= this.mazeData.cols; c++) {
          const cells = this.mazeData.cells;
          let wallCount = 0;
          
          // Check surrounding cells to see if walls meet at vertex (r, c)
          const hasTop = r < this.mazeData.rows && c < this.mazeData.cols && cells[r][c].top;
          const hasBottom = r > 0 && c < this.mazeData.cols && cells[r - 1][c].top;
          const hasLeft = r < this.mazeData.rows && c < this.mazeData.cols && cells[r][c].left;
          const hasRight = r < this.mazeData.rows && c > 0 && cells[r][c - 1].left;

          if (hasTop) wallCount++;
          if (hasBottom) wallCount++;
          if (hasLeft) wallCount++;
          if (hasRight) wallCount++;

          // If multiple walls meet (intersection / corner), render concrete column
          if (wallCount >= 2) {
            const vx = offsetX + c * this.cellSize;
            const vy = offsetY + r * this.cellSize;

            for (let s = 3; s >= 1; s--) {
              wallGraphics.fillStyle(0x000000, 0.08 * s);
              wallGraphics.fillRect(vx - halfT + s, vy - halfT + s, effectiveWallThickness, effectiveWallThickness);
            }
            // Concrete base color
            wallGraphics.fillStyle(0x334155, 1);
            wallGraphics.fillRect(vx - halfT, vy - halfT, effectiveWallThickness, effectiveWallThickness);
            // Concrete inner face
            wallGraphics.fillStyle(0x64748b, 1);
            wallGraphics.fillRect(vx - halfT + 0.5, vy - halfT + 0.5, effectiveWallThickness - 1, effectiveWallThickness - 1);
            wallGraphics.lineStyle(0.5, 0x1e293b, 0.9);
            wallGraphics.strokeRect(vx - halfT, vy - halfT, effectiveWallThickness, effectiveWallThickness);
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

          if (cell.top) wallGraphics.strokeLineShape(new Phaser.Geom.Line(x, y, x + this.cellSize, y));
          if (cell.right) wallGraphics.strokeLineShape(new Phaser.Geom.Line(x + this.cellSize, y, x + this.cellSize, y + this.cellSize));
          if (cell.bottom) wallGraphics.strokeLineShape(new Phaser.Geom.Line(x, y + this.cellSize, x + this.cellSize, y + this.cellSize));
          if (cell.left) wallGraphics.strokeLineShape(new Phaser.Geom.Line(x, y, x, y + this.cellSize));
        }
      }
    }

    // Exit
    const endPixelX = offsetX + this.mazeData.endX * this.cellSize + this.cellSize / 2;
    const endPixelY = offsetY + this.mazeData.endY * this.cellSize + this.cellSize / 2;
    const exitMarker = this.add.circle(endPixelX, endPixelY, this.cellSize * 0.35, theme.exitColor);
    this.tweens.add({ targets: exitMarker, scale: 1.25, yoyo: true, repeat: -1, duration: 600 });

    // Player
    this.playerPos = { x: this.mazeData.startX, y: this.mazeData.startY };
    const playerPixelX = offsetX + this.playerPos.x * this.cellSize + this.cellSize / 2;
    const playerPixelY = offsetY + this.playerPos.y * this.cellSize + this.cellSize / 2;

    this.playerAura = this.add.circle(playerPixelX, playerPixelY, this.cellSize * 0.46, skin.auraColor, 0.45);
    this.playerContainer = this.createDistinctPlayerAvatar(playerPixelX, playerPixelY, this.cellSize * 0.38, skin.id, skin.color);

    // Controls
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = this.input.keyboard.addKeys({
        W: Phaser.Input.Keyboard.KeyCodes.W,
        A: Phaser.Input.Keyboard.KeyCodes.A,
        S: Phaser.Input.Keyboard.KeyCodes.S,
        D: Phaser.Input.Keyboard.KeyCodes.D,
      }) as typeof this.wasd;
    }

    GameModals.showReadyModal(this, screenWidth, screenHeight, this.currentLevel, this.mazeData.optimalSteps, () => {
      this.startGameSession();
    });
  }

  private createDistinctPlayerAvatar(x: number, y: number, size: number, skinId: string, color: number): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);
    const gfx = this.add.graphics();
    gfx.fillStyle(color, 1);
    gfx.lineStyle(2.5, 0xffffff, 0.95);
    gfx.fillCircle(0, 0, size);
    gfx.strokeCircle(0, 0, size);
    container.add(gfx);
    return container;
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
    this.starsText.setText('⭐️'.repeat(stars));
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
    return `${mins < 10 ? `0${mins}` : mins}:${secs < 10 ? `0${secs}` : secs}`;
  }

  update() {
    if (!this.isGameActive || this.hasWon || !this.canMove || !this.cursors) return;

    let dx = 0;
    let dy = 0;

    if (this.cursors.left.isDown || this.wasd.A.isDown) dx = -1;
    else if (this.cursors.right.isDown || this.wasd.D.isDown) dx = 1;
    else if (this.cursors.up.isDown || this.wasd.W.isDown) dy = -1;
    else if (this.cursors.down.isDown || this.wasd.S.isDown) dy = 1;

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
      this.time.delayedCall(this.moveDelay, () => { this.canMove = true; });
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
      this.time.delayedCall(this.moveDelay, () => { this.canMove = true; });

      if (this.playerPos.x === this.mazeData.endX && this.playerPos.y === this.mazeData.endY) {
        this.handleWin();
      }
    }
  }

  private handleWin() {
    this.hasWon = true;
    this.isGameActive = false;
    if (this.timerEvent) this.timerEvent.destroy();
    SoundManager.playVictory();

    const finalStars = this.calculateCurrentStars();
    const result = SaveManager.recordVictory(this.currentWorld, this.currentLevel, finalStars);
    const screenWidth = this.cameras.main.width;
    const screenHeight = this.cameras.main.height;

    const overlay = this.add.rectangle(screenWidth / 2, screenHeight / 2, screenWidth, screenHeight, 0x000000, 0.75);
    const modalBox = this.add.rectangle(screenWidth / 2, screenHeight / 2, 470, 310, 0x1a202c, 1);
    modalBox.setStrokeStyle(3, 0x48bb78);

    const title = this.add.text(screenWidth / 2, screenHeight / 2 - 105, '🎉 Fase Concluída!', {
      fontSize: '26px', color: '#48bb78', fontFamily: 'Segoe UI, sans-serif', fontStyle: 'bold',
    }).setOrigin(0.5);

    const starsDisplay = this.add.text(screenWidth / 2, screenHeight / 2 - 65, '⭐️'.repeat(finalStars), { fontSize: '28px' }).setOrigin(0.5);

    const statsInfo = this.add.text(
      screenWidth / 2,
      screenHeight / 2 - 5,
      `👣 Seus Passos: ${this.steps} (Ótimo: ${this.mazeData.optimalSteps})\n⏱️ Tempo: ${this.formatTime(this.elapsedTime)}\n🪙 Recompensa: +${result.coinsEarned} Maze Coins!`,
      { fontSize: '16px', color: '#e2e8f0', fontFamily: 'Segoe UI, sans-serif', align: 'center', lineSpacing: 8 }
    ).setOrigin(0.5);

    const hasNextLevel = this.currentLevel < 30;
    const btnY = screenHeight / 2 + 85;
    const btnWidth = hasNextLevel ? 135 : 170;

    const listBtn = this.add.rectangle(hasNextLevel ? screenWidth / 2 - 148 : screenWidth / 2 - 95, btnY, btnWidth, 42, 0x334155, 1).setInteractive({ useHandCursor: true });
    this.add.text(listBtn.x, btnY, '🏰 Fases', { fontSize: '14px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5);
    listBtn.on('pointerdown', () => { SoundManager.playButton(); this.scene.start('LevelSelectScene'); });

    const retryBtn = this.add.rectangle(hasNextLevel ? screenWidth / 2 : screenWidth / 2 + 95, btnY, btnWidth, 42, 0x3182ce, 1).setInteractive({ useHandCursor: true });
    this.add.text(retryBtn.x, btnY, '🔄 Repetir', { fontSize: '14px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5);
    retryBtn.on('pointerdown', () => { SoundManager.playButton(); this.restartGame(); });

    if (hasNextLevel) {
      const nextBtn = this.add.rectangle(screenWidth / 2 + 148, btnY, btnWidth, 42, 0x38a169, 1).setInteractive({ useHandCursor: true });
      this.add.text(nextBtn.x, btnY, 'Próxima ➔', { fontSize: '14px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5);
      nextBtn.on('pointerdown', () => { SoundManager.playButton(); this.scene.start('GameScene', { level: this.currentLevel + 1, world: this.currentWorld }); });
    }
  }

  private restartGame() {
    if (this.timerEvent) this.timerEvent.destroy();
    this.scene.restart({ level: this.currentLevel, world: this.currentWorld });
  }
}
