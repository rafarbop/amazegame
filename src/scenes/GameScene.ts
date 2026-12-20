import Phaser from 'phaser';
import { generateChallengingMaze, FineMazeData } from '../maze';
import { SaveManager, AVAILABLE_SKINS, AVAILABLE_THEMES } from '../save';
import { SoundManager } from '../audio';
import { isWorld2DebugSession } from '../worldAccess';
import { WORLD_LEVEL_COUNTS } from '../worldConfig';
import {
  generateWorld2Maze,
  getDoorCrossed,
  type KeyColor,
  type World2MazeData,
} from '../world2Maze';
import { GameHUD } from './game/GameHUD';
import { GameModals } from './game/GameModals';
import { MazeRenderer } from './game/MazeRenderer';

const KEY_COLOR_BITS: Record<KeyColor, number> = {
  red: 1,
  blue: 2,
  yellow: 4,
};

export class GameScene extends Phaser.Scene {
  private currentLevel: number = 1;
  private currentWorld: number = 1;

  private mazeData!: FineMazeData;
  private world2MazeData: World2MazeData | null = null;
  private playerKeysMask: number = 0;
  private doorVisuals = new Map<number, Phaser.GameObjects.Rectangle>();
  private keyVisuals = new Map<number, Phaser.GameObjects.Text>();
  private cellSize: number = 24;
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
  private touchDir = { dx: 0, dy: 0 };
  private swipeDir = { dx: 0, dy: 0 };
  private swipeOrigin: { x: number; y: number } | null = null;
  private swipeTouchId: number | null = null;
  private touchDpadEl: HTMLElement | null = null;

  private steps: number = 0;
  private elapsedTime: number = 0;
  private timerEvent?: Phaser.Time.TimerEvent;
  private timerText!: Phaser.GameObjects.Text;
  private stepsText!: Phaser.GameObjects.Text;
  private starsText!: Phaser.GameObjects.Text;
  private keyStatusText?: Phaser.GameObjects.Text;

  constructor() {
    super('GameScene');
  }

  init(data: { level?: number; world?: number }) {
    this.currentLevel = data.level || 1;
    this.currentWorld = data.world || 1;
  }

  preload() {
    this.load.svg('marble_floor', 'assets/marble-floor.svg', { width: 256, height: 256 });
  }

  create() {
    this.hasWon = false;
    this.canMove = true;
    this.isGameActive = false;
    this.touchDir = { dx: 0, dy: 0 };
    this.swipeDir = { dx: 0, dy: 0 };
    this.swipeOrigin = null;
    this.swipeTouchId = null;
    this.touchDpadEl = null;
    this.steps = 0;
    this.elapsedTime = 0;
    this.playerKeysMask = 0;
    this.world2MazeData = null;
    this.doorVisuals.clear();
    this.keyVisuals.clear();

    const screenWidth = this.cameras.main.width;
    const screenHeight = this.cameras.main.height;

    this.world2MazeData = this.currentWorld === 2 ? generateWorld2Maze(this.currentLevel) : null;
    this.mazeData = this.world2MazeData ?? generateChallengingMaze(this.currentLevel);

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
        this.scene.start('LevelSelectScene', { world: this.currentWorld });
      },
      () => this.restartGame(),
      WORLD_LEVEL_COUNTS[this.currentWorld] ?? 30,
      this.currentWorld === 2
    );
    this.stepsText = hud.stepsText;
    this.starsText = hud.starsText;
    this.timerText = hud.timerText;
    this.keyStatusText = hud.keyStatusText;

    // Floor
    const floorGraphics = this.add.graphics();
    floorGraphics.fillStyle(theme.floorColor, 1);
    floorGraphics.fillRect(offsetX, offsetY, mazePixelWidth, mazePixelHeight);

    if (theme.id === 'marble') {
      if (this.textures.exists('marble_floor')) {
        this.add.tileSprite(
          offsetX + mazePixelWidth / 2,
          offsetY + mazePixelHeight / 2,
          mazePixelWidth,
          mazePixelHeight,
          'marble_floor'
        ).setAlpha(0.9);
      } else {
        const tileSize = this.cellSize * 4;
        floorGraphics.lineStyle(1, 0xd1d5db, 0.7);
        for (let x = offsetX + tileSize; x < offsetX + mazePixelWidth; x += tileSize) {
          floorGraphics.lineBetween(x, offsetY, x, offsetY + mazePixelHeight);
        }
        for (let y = offsetY + tileSize; y < offsetY + mazePixelHeight; y += tileSize) {
          floorGraphics.lineBetween(offsetX, y, offsetX + mazePixelWidth, y);
        }
      }
    }

    // Render Walls using MazeRenderer
    MazeRenderer.renderMaze(this, this.mazeData, offsetX, offsetY, this.cellSize, theme);
    this.renderWorld2Features(offsetX, offsetY);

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

    this.setupTouchControls();

    GameModals.showReadyModal(
      this,
      screenWidth,
      screenHeight,
      this.currentLevel,
      this.mazeData.optimalSteps,
      this.currentWorld,
      () => this.startGameSession()
    );
  }

  private renderWorld2Features(offsetX: number, offsetY: number) {
    if (!this.world2MazeData) return;

    for (const door of this.world2MazeData.doors) {
      const vertical = door.direction === 'left' || door.direction === 'right';
      const x =
        offsetX +
        (door.x + (door.direction === 'right' ? 1 : vertical ? 0 : 0.5)) * this.cellSize;
      const y =
        offsetY +
        (door.y + (door.direction === 'bottom' ? 1 : vertical ? 0.5 : 0)) * this.cellSize;
      const visual = this.add
        .rectangle(
          x,
          y,
          vertical ? Math.max(5, this.cellSize * 0.18) : this.cellSize * 0.72,
          vertical ? this.cellSize * 0.72 : Math.max(5, this.cellSize * 0.18),
          0xef4444
        )
        .setDepth(10)
        .setStrokeStyle(1, 0xfef2f2);
      this.doorVisuals.set(door.id, visual);
    }

    for (const key of this.world2MazeData.keys) {
      const x = offsetX + (key.x + 0.5) * this.cellSize;
      const y = offsetY + (key.y + 0.5) * this.cellSize;
      const visual = this.add
        .text(x, y, '🔑', { fontSize: `${Math.max(12, this.cellSize * 0.7)}px` })
        .setOrigin(0.5)
        .setDepth(11);
      this.keyVisuals.set(key.id, visual);
    }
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
    this.updateKeyStatus();
  }

  private updateKeyStatus() {
    if (!this.keyStatusText || !this.world2MazeData) return;
    const key = this.world2MazeData.keys[0];
    const door = this.world2MazeData.doors.find((item) => item.color === key.color);
    const status = door?.isOpen ? 'consumida' : key.collected ? 'disponível' : 'no labirinto';
    const colorName = key.color === 'red' ? 'Vermelha' : key.color === 'blue' ? 'Azul' : 'Amarela';
    this.keyStatusText.setText(`🔑 ${colorName}: ${status}`);
  }

  private collectWorld2Key(x: number, y: number) {
    if (!this.world2MazeData) return;
    const key = this.world2MazeData.keys.find(
      (item) => !item.collected && item.x === x && item.y === y
    );
    if (!key) return;

    key.collected = true;
    this.playerKeysMask |= KEY_COLOR_BITS[key.color];
    this.keyVisuals.get(key.id)?.destroy();
    this.keyVisuals.delete(key.id);
    SoundManager.playKeyPickup();
  }

  private startGameSession() {
    this.isGameActive = true;
    this.setTouchDpadVisible(true);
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

  private setTouchDpadVisible(visible: boolean) {
    if (!this.touchDpadEl) return;
    if (visible && this.sys.game.device.input.touch) {
      this.touchDpadEl.classList.add('visible');
    } else {
      this.touchDpadEl.classList.remove('visible');
    }
  }

  private setupTouchControls() {
    const cleanups: Array<() => void> = [];

    // 1. Full-screen touch swipe / drag (works anywhere, including dark side margins)
    const onTouchStart = (e: TouchEvent) => {
      if (!this.isGameActive || this.hasWon) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.closest('#touch-dpad') || target.closest('#fullscreen-btn'))) return;
      if (this.swipeTouchId !== null) return;
      const touch = e.changedTouches[0];
      if (!touch) return;
      this.swipeTouchId = touch.identifier;
      this.swipeOrigin = { x: touch.clientX, y: touch.clientY };
      this.swipeDir = { dx: 0, dy: 0 };
    };

    const onTouchMove = (e: TouchEvent) => {
      if (this.swipeTouchId === null || !this.swipeOrigin) return;
      if (!this.isGameActive || this.hasWon) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        if (touch.identifier !== this.swipeTouchId) continue;

        const diffX = touch.clientX - this.swipeOrigin.x;
        const diffY = touch.clientY - this.swipeOrigin.y;
        const threshold = 18;

        if (Math.abs(diffX) >= threshold || Math.abs(diffY) >= threshold) {
          if (Math.abs(diffX) > Math.abs(diffY)) {
            this.swipeDir = { dx: diffX > 0 ? 1 : -1, dy: 0 };
          } else {
            this.swipeDir = { dx: 0, dy: diffY > 0 ? 1 : -1 };
          }
          // Re-anchor origin so changing direction mid-drag feels immediate
          this.swipeOrigin = { x: touch.clientX, y: touch.clientY };
        }
        break;
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (this.swipeTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.swipeTouchId) {
          this.swipeTouchId = null;
          this.swipeOrigin = null;
          this.swipeDir = { dx: 0, dy: 0 };
          break;
        }
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    cleanups.push(() => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
    });

    // 2. HTML Virtual D-pad on the left edge (outside the maze)
    const dpadEl = document.getElementById('touch-dpad');
    this.touchDpadEl = dpadEl;
    if (dpadEl && this.sys.game.device.input.touch) {
      const buttons = dpadEl.querySelectorAll<HTMLButtonElement>('button[data-dx][data-dy]');
      buttons.forEach((btn) => {
        const dx = Number(btn.dataset.dx || 0);
        const dy = Number(btn.dataset.dy || 0);

        const press = (ev: Event) => {
          ev.preventDefault();
          ev.stopPropagation();
          if (!this.isGameActive || this.hasWon) return;
          this.touchDir = { dx, dy };
          btn.classList.add('active');
        };

        const release = (ev: Event) => {
          ev.preventDefault();
          if (this.touchDir.dx === dx && this.touchDir.dy === dy) {
            this.touchDir = { dx: 0, dy: 0 };
          }
          btn.classList.remove('active');
        };

        btn.addEventListener('touchstart', press, { passive: false });
        btn.addEventListener('touchend', release, { passive: false });
        btn.addEventListener('touchcancel', release, { passive: false });
        btn.addEventListener('pointerdown', press);
        btn.addEventListener('pointerup', release);
        btn.addEventListener('pointerleave', release);
        btn.addEventListener('pointercancel', release);

        cleanups.push(() => {
          btn.removeEventListener('touchstart', press);
          btn.removeEventListener('touchend', release);
          btn.removeEventListener('touchcancel', release);
          btn.removeEventListener('pointerdown', press);
          btn.removeEventListener('pointerup', release);
          btn.removeEventListener('pointerleave', release);
          btn.removeEventListener('pointercancel', release);
          btn.classList.remove('active');
        });
      });
    }

    this.events.once('shutdown', () => {
      this.touchDir = { dx: 0, dy: 0 };
      this.swipeDir = { dx: 0, dy: 0 };
      this.swipeOrigin = null;
      this.swipeTouchId = null;
      this.setTouchDpadVisible(false);
      cleanups.forEach((fn) => fn());
    });
  }

  update() {
    if (!this.isGameActive || this.hasWon || !this.canMove) return;

    let dx = 0;
    let dy = 0;

    if (this.cursors && (this.cursors.left.isDown || this.wasd.A.isDown)) dx = -1;
    else if (this.cursors && (this.cursors.right.isDown || this.wasd.D.isDown)) dx = 1;
    else if (this.cursors && (this.cursors.up.isDown || this.wasd.W.isDown)) dy = -1;
    else if (this.cursors && (this.cursors.down.isDown || this.wasd.S.isDown)) dy = 1;
    else if (this.touchDir.dx !== 0 || this.touchDir.dy !== 0) {
      dx = this.touchDir.dx;
      dy = this.touchDir.dy;
    } else if (this.swipeDir.dx !== 0 || this.swipeDir.dy !== 0) {
      dx = this.swipeDir.dx;
      dy = this.swipeDir.dy;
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
      this.time.delayedCall(this.moveDelay, () => { this.canMove = true; });
      return;
    }

    const nextX = this.playerPos.x + dx;
    const nextY = this.playerPos.y + dy;

    if (nextX >= 0 && nextX < this.mazeData.cols && nextY >= 0 && nextY < this.mazeData.rows) {
      const door = this.world2MazeData
        ? getDoorCrossed(this.world2MazeData.doors, this.playerPos.x, this.playerPos.y, nextX, nextY)
        : undefined;
      if (door && !door.isOpen) {
        const keyBit = KEY_COLOR_BITS[door.color];
        if ((this.playerKeysMask & keyBit) === 0) {
          SoundManager.playWallHit();
          this.canMove = false;
          this.time.delayedCall(this.moveDelay, () => { this.canMove = true; });
          return;
        }

        this.playerKeysMask &= ~keyBit;
        door.isOpen = true;
        this.doorVisuals.get(door.id)?.destroy();
        this.doorVisuals.delete(door.id);
        SoundManager.playDoorOpen();
      }

      this.playerPos.x = nextX;
      this.playerPos.y = nextY;
      this.steps++;
      SoundManager.playStep();
      this.collectWorld2Key(nextX, nextY);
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
    this.touchDir = { dx: 0, dy: 0 };
    this.swipeDir = { dx: 0, dy: 0 };
    this.swipeOrigin = null;
    this.swipeTouchId = null;
    this.setTouchDpadVisible(false);
    if (this.timerEvent) this.timerEvent.destroy();
    SoundManager.playVictory();

    const finalStars = this.calculateCurrentStars();
    const debugWorld2Session =
      this.currentWorld === 2 && isWorld2DebugSession(SaveManager.load());
    const result = debugWorld2Session
      ? null
      : SaveManager.recordVictory(this.currentWorld, this.currentLevel, finalStars);
    const screenWidth = this.cameras.main.width;
    const screenHeight = this.cameras.main.height;

    this.add.rectangle(screenWidth / 2, screenHeight / 2, screenWidth, screenHeight, 0x000000, 0.75);
    const modalBox = this.add.rectangle(screenWidth / 2, screenHeight / 2, 470, 310, 0x1a202c, 1);
    modalBox.setStrokeStyle(3, 0x48bb78);

    this.add.text(screenWidth / 2, screenHeight / 2 - 105, '🎉 Fase Concluída!', {
      fontSize: '26px', color: '#48bb78', fontFamily: 'Segoe UI, sans-serif', fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(screenWidth / 2, screenHeight / 2 - 65, '⭐️'.repeat(finalStars), { fontSize: '28px' }).setOrigin(0.5);

    this.add.text(
      screenWidth / 2,
      screenHeight / 2 - 5,
      `👣 Seus Passos: ${this.steps} (Ótimo: ${this.mazeData.optimalSteps})\n⏱️ Tempo: ${this.formatTime(this.elapsedTime)}\n${
        debugWorld2Session
          ? '🧪 Modo de teste: progresso não salvo'
          : `🪙 Recompensa: +${result?.coinsEarned ?? 0} Maze Coins!`
      }`,
      { fontSize: '16px', color: '#e2e8f0', fontFamily: 'Segoe UI, sans-serif', align: 'center', lineSpacing: 8 }
    ).setOrigin(0.5);

    const hasNextLevel = this.currentLevel < (WORLD_LEVEL_COUNTS[this.currentWorld] ?? 30);
    const btnY = screenHeight / 2 + 85;
    const btnWidth = hasNextLevel ? 135 : 170;

    const listBtn = this.add.rectangle(hasNextLevel ? screenWidth / 2 - 148 : screenWidth / 2 - 95, btnY, btnWidth, 42, 0x334155, 1).setInteractive({ useHandCursor: true });
    this.add.text(listBtn.x, btnY, '🏰 Fases', { fontSize: '14px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5);
    listBtn.on('pointerdown', () => {
      SoundManager.playButton();
      this.scene.start('LevelSelectScene', { world: this.currentWorld });
    });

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
