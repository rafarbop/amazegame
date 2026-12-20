import Phaser from 'phaser';
import { SoundManager } from '../../audio';

export class GameHUD {
  public static createHUD(
    scene: Phaser.Scene,
    screenWidth: number,
    hudHeight: number,
    currentLevel: number,
    optimalSteps: number,
    onHome: () => void,
    onRestart: () => void,
    totalLevels: number = 30,
    showKeyStatus: boolean = false
  ): {
    stepsText: Phaser.GameObjects.Text;
    starsText: Phaser.GameObjects.Text;
    timerText: Phaser.GameObjects.Text;
    keyStatusText?: Phaser.GameObjects.Text;
  } {
    const hudBg = scene.add.graphics();
    hudBg.fillStyle(0x1a202c, 0.95);
    hudBg.fillRect(0, 0, screenWidth, hudHeight);
    hudBg.lineStyle(2, 0x2d3748, 1);
    hudBg.strokeLineShape(new Phaser.Geom.Line(0, hudHeight, screenWidth, hudHeight));

    const homeBtn = scene.add
      .rectangle(55, 35, 80, 36, 0x334155, 1)
      .setInteractive({ useHandCursor: true });
    homeBtn.setStrokeStyle(1, 0x475569);

    scene.add
      .text(55, 35, '🏠 Fases', {
        fontSize: '13px',
        color: '#e2e8f0',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    homeBtn.on('pointerdown', () => {
      SoundManager.playButton();
      onHome();
    });

    scene.add
      .text(145, 35, `Fase ${currentLevel}/${totalLevels}`, {
        fontSize: '15px',
        color: '#38b2ac',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const stepsText = scene.add.text(225, 24, `👣 Passos: 0 / ${optimalSteps}`, {
      fontSize: '16px',
      color: '#cbd5e1',
      fontFamily: 'Segoe UI, sans-serif',
      fontStyle: 'bold',
    });

    const starsText = scene.add.text(430, 24, '⭐️⭐️⭐️', {
      fontSize: '16px',
      color: '#ecc94b',
      fontFamily: 'Segoe UI, sans-serif',
      fontStyle: 'bold',
    });

    const timerText = scene.add.text(screenWidth - 195, 24, '⏱️ 00:00', {
      fontSize: '16px',
      color: '#cbd5e1',
      fontFamily: 'Segoe UI, sans-serif',
      fontStyle: 'bold',
    });

    const keyStatusText = showKeyStatus
      ? scene.add.text(225, 50, '🔑 Vermelha: no labirinto', {
          fontSize: '12px',
          color: '#fbbf24',
          fontFamily: 'Segoe UI, sans-serif',
          fontStyle: 'bold',
        })
      : undefined;

    const btnX = screenWidth - 65;
    const btnY = 35;
    const btnBg = scene.add
      .rectangle(btnX, btnY, 80, 36, 0x3182ce, 1)
      .setInteractive({ useHandCursor: true });

    scene.add
      .text(btnX, btnY, '🔄 Reiniciar', {
        fontSize: '12px',
        color: '#ffffff',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    btnBg.on('pointerdown', () => {
      SoundManager.playButton();
      onRestart();
    });

    return { stepsText, starsText, timerText, keyStatusText };
  }
}
