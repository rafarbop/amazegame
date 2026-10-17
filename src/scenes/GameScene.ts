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
  private isGameActive: boolean = false; // Só inicia ao clicar em "Estou pronto!"
  private moveDelay: number = 140; // ms de delay entre passos contínuos
  private hasWon: boolean = false;

  // Estatísticas / HUD
  private steps: number = 0;
  private elapsedTime: number = 0;
  private timerEvent?: Phaser.Time.TimerEvent;
  private timerText!: Phaser.GameObjects.Text;
  private stepsText!: Phaser.GameObjects.Text;

  constructor() {
    super('GameScene');
  }

  create() {
    this.hasWon = false;
    this.canMove = true;
    this.isGameActive = false;
    this.steps = 0;
    this.elapsedTime = 0;

    const screenWidth = this.cameras.main.width;
    const screenHeight = this.cameras.main.height;

    // Dimensões do labirinto
    const mazeRows = 21;
    const mazeCols = 25;
    this.mazeData = generateMaze(mazeRows, mazeCols);

    // Reserva 70px no topo para o HUD
    const hudHeight = 70;
    const availableHeight = screenHeight - hudHeight - 20;

    this.cellSize = Math.min(
      Math.floor((screenWidth - 40) / this.mazeData.cols),
      Math.floor(availableHeight / this.mazeData.rows)
    );

    const mazePixelWidth = this.mazeData.cols * this.cellSize;
    const mazePixelHeight = this.mazeData.rows * this.cellSize;
    const offsetX = (screenWidth - mazePixelWidth) / 2;
    const offsetY = hudHeight + (availableHeight - mazePixelHeight) / 2;

    this.data.set('offsetX', offsetX);
    this.data.set('offsetY', offsetY);

    // 1. Cria a barra do HUD no topo
    this.createHUD(screenWidth, hudHeight);

    // 2. Renderiza o labirinto
    const graphics = this.add.graphics();
    for (let r = 0; r < this.mazeData.rows; r++) {
      for (let c = 0; c < this.mazeData.cols; c++) {
        const x = offsetX + c * this.cellSize;
        const y = offsetY + r * this.cellSize;

        if (this.mazeData.grid[r][c] === CellType.WALL) {
          graphics.fillStyle(0x272f3d, 1); // Parede escura elegante
          graphics.fillRect(x, y, this.cellSize, this.cellSize);
        } else {
          graphics.fillStyle(0x13171f, 1); // Caminho
          graphics.fillRect(x, y, this.cellSize, this.cellSize);
        }
      }
    }

    // 3. Marcador de Saída (canto superior direito) em verde pulsante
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

    // 4. Jogador (canto inferior esquerdo)
    this.playerPos = { x: this.mazeData.startX, y: this.mazeData.startY };
    const playerPixelX = offsetX + this.playerPos.x * this.cellSize + this.cellSize / 2;
    const playerPixelY = offsetY + this.playerPos.y * this.cellSize + this.cellSize / 2;

    this.playerGraphics = this.add.circle(
      playerPixelX,
      playerPixelY,
      this.cellSize * 0.35,
      0x38b2ac // Ciano vibrante
    );

    // 5. Configuração de Controles (Setas e WASD)
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = this.input.keyboard.addKeys({
        W: Phaser.Input.Keyboard.KeyCodes.W,
        A: Phaser.Input.Keyboard.KeyCodes.A,
        S: Phaser.Input.Keyboard.KeyCodes.S,
        D: Phaser.Input.Keyboard.KeyCodes.D,
      }) as typeof this.wasd;
    }

    // 6. Modal / Pop-up inicial: "Pronto para se perder?"
    this.showReadyModal(screenWidth, screenHeight);
  }

  private showReadyModal(screenWidth: number, screenHeight: number) {
    // Fundo semitransparente escurecido
    const overlay = this.add.rectangle(
      screenWidth / 2,
      screenHeight / 2,
      screenWidth,
      screenHeight,
      0x000000,
      0.72
    );

    const boxWidth = 460;
    const boxHeight = 270;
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
      .text(screenWidth / 2, screenHeight / 2 - 80, '🌀 Pronto para se perder?', {
        fontSize: '26px',
        color: '#38b2ac',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const subtitle = this.add
      .text(
        screenWidth / 2,
        screenHeight / 2 - 20,
        '...ou quem sabe se achar na saída?\nO cronômetro começará assim que você clicar abaixo!',
        {
          fontSize: '15px',
          color: '#cbd5e1',
          fontFamily: 'Segoe UI, sans-serif',
          align: 'center',
          lineSpacing: 6,
        }
      )
      .setOrigin(0.5);

    // Botão interativo
    const btnWidth = 230;
    const btnHeight = 44;
    const startBtn = this.add
      .rectangle(screenWidth / 2, screenHeight / 2 + 65, btnWidth, btnHeight, 0x319795, 1)
      .setInteractive({ useHandCursor: true });

    const startBtnText = this.add
      .text(screenWidth / 2, screenHeight / 2 + 65, '🧭 Encontrar o Caminho!', {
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
      // Transição de fade suave e destruição do modal inicial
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

  private createHUD(screenWidth: number, hudHeight: number) {
    const hudBg = this.add.graphics();
    hudBg.fillStyle(0x1a202c, 0.95);
    hudBg.fillRect(0, 0, screenWidth, hudHeight);
    hudBg.lineStyle(2, 0x2d3748, 1);
    hudBg.strokeLineShape(new Phaser.Geom.Line(0, hudHeight, screenWidth, hudHeight));

    // Cronômetro
    this.timerText = this.add.text(30, 24, '⏱️ Tempo: 00:00', {
      fontSize: '18px',
      color: '#cbd5e1',
      fontFamily: 'Segoe UI, sans-serif',
      fontStyle: 'bold',
    });

    // Passos
    this.stepsText = this.add.text(260, 24, '👣 Passos: 0', {
      fontSize: '18px',
      color: '#cbd5e1',
      fontFamily: 'Segoe UI, sans-serif',
      fontStyle: 'bold',
    });

    // Botão "Novo Labirinto" interativo no HUD
    const btnX = screenWidth - 110;
    const btnY = 35;
    const btnWidth = 160;
    const btnHeight = 38;

    const btnBg = this.add
      .rectangle(btnX, btnY, btnWidth, btnHeight, 0x3182ce, 1)
      .setInteractive({ useHandCursor: true });

    const btnText = this.add
      .text(btnX, btnY, '🔄 Novo Labirinto', {
        fontSize: '14px',
        color: '#ffffff',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    btnBg.on('pointerover', () => {
      btnBg.setFillStyle(0x4299e1);
      btnBg.setScale(1.03);
      btnText.setScale(1.03);
    });

    btnBg.on('pointerout', () => {
      btnBg.setFillStyle(0x3182ce);
      btnBg.setScale(1);
      btnText.setScale(1);
    });

    btnBg.on('pointerdown', () => {
      this.restartGame();
    });
  }

  private formatTime(totalSeconds: number): string {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    const strMins = mins < 10 ? `0${mins}` : `${mins}`;
    const strSecs = secs < 10 ? `0${secs}` : `${secs}`;
    return `${strMins}:${strSecs}`;
  }

  private updateHUDText() {
    this.timerText.setText(`⏱️ Tempo: ${this.formatTime(this.elapsedTime)}`);
    this.stepsText.setText(`👣 Passos: ${this.steps}`);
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
    const nextX = this.playerPos.x + dx;
    const nextY = this.playerPos.y + dy;

    if (
      nextY >= 0 &&
      nextY < this.mazeData.rows &&
      nextX >= 0 &&
      nextX < this.mazeData.cols &&
      this.mazeData.grid[nextY][nextX] === CellType.PATH
    ) {
      this.playerPos.x = nextX;
      this.playerPos.y = nextY;
      this.steps++;
      this.updateHUDText();

      const offsetX = this.data.get('offsetX') as number;
      const offsetY = this.data.get('offsetY') as number;
      const targetPixelX = offsetX + this.playerPos.x * this.cellSize + this.cellSize / 2;
      const targetPixelY = offsetY + this.playerPos.y * this.cellSize + this.cellSize / 2;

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

    const screenWidth = this.cameras.main.width;
    const screenHeight = this.cameras.main.height;

    // Overlay escurecido
    const overlay = this.add.rectangle(
      screenWidth / 2,
      screenHeight / 2,
      screenWidth,
      screenHeight,
      0x000000,
      0.7
    );

    // Caixa de diálogo modal estilizada
    const boxWidth = 420;
    const boxHeight = 260;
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
      .text(screenWidth / 2, screenHeight / 2 - 80, '🎉 Você Se Achou!', {
        fontSize: '28px',
        color: '#48bb78',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const statsInfo = this.add
      .text(
        screenWidth / 2,
        screenHeight / 2 - 15,
        `⏱️ Tempo Total: ${this.formatTime(this.elapsedTime)}\n👣 Passos Dados: ${this.steps}`,
        {
          fontSize: '18px',
          color: '#e2e8f0',
          fontFamily: 'Segoe UI, sans-serif',
          align: 'center',
          lineSpacing: 8,
        }
      )
      .setOrigin(0.5);

    // Botão de Jogar Novamente
    const playAgainBtn = this.add
      .rectangle(screenWidth / 2, screenHeight / 2 + 70, 200, 44, 0x38a169, 1)
      .setInteractive({ useHandCursor: true });

    const playAgainText = this.add
      .text(screenWidth / 2, screenHeight / 2 + 70, 'Jogar Novamente ➔', {
        fontSize: '16px',
        color: '#ffffff',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    playAgainBtn.on('pointerover', () => {
      playAgainBtn.setFillStyle(0x48bb78);
      playAgainBtn.setScale(1.04);
      playAgainText.setScale(1.04);
    });

    playAgainBtn.on('pointerout', () => {
      playAgainBtn.setFillStyle(0x38a169);
      playAgainBtn.setScale(1);
      playAgainText.setScale(1);
    });

    playAgainBtn.on('pointerdown', () => {
      this.restartGame();
    });

    this.add.container(0, 0, [
      overlay,
      modalBox,
      title,
      statsInfo,
      playAgainBtn,
      playAgainText,
    ]);
  }

  private restartGame() {
    if (this.timerEvent) {
      this.timerEvent.destroy();
    }
    this.scene.restart();
  }
}
