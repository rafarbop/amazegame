import Phaser from 'phaser';
import { generateMaze, MazeData, CellType } from '../maze';

export class GameScene extends Phaser.Scene {
  private mazeData!: MazeData;
  private cellSize: number = 28;
  private playerPos = { x: 0, y: 0 };
  private playerGraphics!: Phaser.GameObjects.Arc;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };
  private canMove: boolean = true;
  private moveDelay: number = 140; // ms de delay suave entre passos contínuos
  private hasWon: boolean = false;
  private statusText!: Phaser.GameObjects.Text;

  constructor() {
    super('GameScene');
  }

  create() {
    this.hasWon = false;
    this.canMove = true;

    // Dimensões do labirinto (linhas x colunas ímpares)
    const mazeRows = 21;
    const mazeCols = 25;
    this.mazeData = generateMaze(mazeRows, mazeCols);

    // Ajusta o tamanho da célula para caber confortavelmente na tela
    const screenWidth = this.cameras.main.width;
    const screenHeight = this.cameras.main.height - 60; // reserva espaço pro cabeçalho
    this.cellSize = Math.min(
      Math.floor(screenWidth / this.mazeData.cols),
      Math.floor(screenHeight / this.mazeData.rows)
    );

    const offsetX = (screenWidth - this.mazeData.cols * this.cellSize) / 2;
    const offsetY = 50 + (screenHeight - this.mazeData.rows * this.cellSize) / 2;

    // Renderiza o labirinto
    const graphics = this.add.graphics();
    for (let r = 0; r < this.mazeData.rows; r++) {
      for (let c = 0; c < this.mazeData.cols; c++) {
        const x = offsetX + c * this.cellSize;
        const y = offsetY + r * this.cellSize;

        if (this.mazeData.grid[r][c] === CellType.WALL) {
          graphics.fillStyle(0x2d3748, 1); // Parede escura estilosa
          graphics.fillRect(x, y, this.cellSize, this.cellSize);
        } else {
          graphics.fillStyle(0x1a202c, 1); // Caminho
          graphics.fillRect(x, y, this.cellSize, this.cellSize);
        }
      }
    }

    // Saída (canto superior direito) em verde neon pulsante
    const endPixelX = offsetX + this.mazeData.endX * this.cellSize + this.cellSize / 2;
    const endPixelY = offsetY + this.mazeData.endY * this.cellSize + this.cellSize / 2;
    const exitMarker = this.add.circle(endPixelX, endPixelY, this.cellSize * 0.38, 0x48bb78);
    this.tweens.add({
      targets: exitMarker,
      scale: 1.25,
      yoyo: true,
      repeat: -1,
      duration: 600,
    });

    // Posição inicial do jogador (canto inferior esquerdo)
    this.playerPos = { x: this.mazeData.startX, y: this.mazeData.startY };
    const playerPixelX = offsetX + this.playerPos.x * this.cellSize + this.cellSize / 2;
    const playerPixelY = offsetY + this.playerPos.y * this.cellSize + this.cellSize / 2;

    this.playerGraphics = this.add.circle(
      playerPixelX,
      playerPixelY,
      this.cellSize * 0.35,
      0x38b2ac // Ciano vibrante
    );

    // Controles (Setas + WASD)
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = this.input.keyboard.addKeys({
        W: Phaser.Input.Keyboard.KeyCodes.W,
        A: Phaser.Input.Keyboard.KeyCodes.A,
        S: Phaser.Input.Keyboard.KeyCodes.S,
        D: Phaser.Input.Keyboard.KeyCodes.D,
      }) as typeof this.wasd;
    }

    // Texto de status / instruções
    this.statusText = this.add
      .text(screenWidth / 2, 24, 'Use as Setas ou W,A,S,D para mover a bolinha até a saída!', {
        fontSize: '16px',
        color: '#e2e8f0',
        fontFamily: 'Segoe UI, sans-serif',
      })
      .setOrigin(0.5);

    // Salva referências úteis
    this.data.set('offsetX', offsetX);
    this.data.set('offsetY', offsetY);
  }

  update() {
    if (this.hasWon || !this.canMove || !this.cursors) return;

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
    const nextX = this.playerPos.x + dx;
    const nextY = this.playerPos.y + dy;

    // Verifica se é um caminho válido
    if (
      nextY >= 0 &&
      nextY < this.mazeData.rows &&
      nextX >= 0 &&
      nextX < this.mazeData.cols &&
      this.mazeData.grid[nextY][nextX] === CellType.PATH
    ) {
      this.playerPos.x = nextX;
      this.playerPos.y = nextY;

      const offsetX = this.data.get('offsetX') as number;
      const offsetY = this.data.get('offsetY') as number;
      const targetPixelX = offsetX + this.playerPos.x * this.cellSize + this.cellSize / 2;
      const targetPixelY = offsetY + this.playerPos.y * this.cellSize + this.cellSize / 2;

      // Animação suave de transição entre blocos
      this.tweens.add({
        targets: this.playerGraphics,
        x: targetPixelX,
        y: targetPixelY,
        duration: 90,
        ease: 'Linear',
      });

      this.canMove = false;
      this.time.delayedCall(this.moveDelay, () => {
        this.canMove = true;
      });

      // Checa se alcançou a saída
      if (this.playerPos.x === this.mazeData.endX && this.playerPos.y === this.mazeData.endY) {
        this.handleWin();
      }
    }
  }

  private handleWin() {
    this.hasWon = true;
    this.statusText.setText('🎉 Parabéns! Você encontrou a saída! Clique para gerar outro labirinto.');
    this.statusText.setColor('#48bb78');

    this.input.once('pointerdown', () => {
      this.scene.restart();
    });
  }
}
