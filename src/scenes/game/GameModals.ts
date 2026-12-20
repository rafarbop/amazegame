import Phaser from 'phaser';
import { SoundManager } from '../../audio';

export class GameModals {
  public static showReadyModal(
    scene: Phaser.Scene,
    screenWidth: number,
    screenHeight: number,
    level: number,
    optimalSteps: number,
    world: number,
    onStart: () => void
  ) {
    const overlay = scene.add.rectangle(
      screenWidth / 2,
      screenHeight / 2,
      screenWidth,
      screenHeight,
      0x000000,
      0.72
    );

    const boxWidth = 460;
    const boxHeight = 320;
    const modalBox = scene.add.rectangle(
      screenWidth / 2,
      screenHeight / 2,
      boxWidth,
      boxHeight,
      0x1a202c,
      1
    );
    modalBox.setStrokeStyle(3, 0x38b2ac);

    const title = scene.add
      .text(screenWidth / 2, screenHeight / 2 - 120, `🌀 Fase ${level} • Pronto?`, {
        fontSize: '24px',
        color: '#38b2ac',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const threeStarLimit = Math.floor(optimalSteps * 1.1);
    const worldDescription = world === 2
      ? 'Mundo 2: As Chaves Perdidas\n\n🔑 Colete a chave vermelha e atravesse a porta correspondente.'
      : 'Mundo 1: O Raciocínio Puro';
    const subtitle = scene.add
      .text(
        screenWidth / 2,
        screenHeight / 2 - 10,
        `${worldDescription}\n\n🎯 Rota Ótima: ${optimalSteps} passos\n⭐️⭐️⭐️ 3 Estrelas se concluir em até ${threeStarLimit} passos!`,
        {
          fontSize: '15px',
          color: '#cbd5e1',
          fontFamily: 'Segoe UI, sans-serif',
          align: 'center',
          lineSpacing: 6,
        }
      )
      .setOrigin(0.5);

    const startBtn = scene.add
      .rectangle(screenWidth / 2, screenHeight / 2 + 105, 220, 42, 0x319795, 1)
      .setInteractive({ useHandCursor: true });

    const startBtnText = scene.add
      .text(screenWidth / 2, screenHeight / 2 + 105, '🧭 Iniciar Desafio!', {
        fontSize: '16px',
        color: '#ffffff',
        fontFamily: 'Segoe UI, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const readyContainer = scene.add.container(0, 0, [
      overlay,
      modalBox,
      title,
      subtitle,
      startBtn,
      startBtnText,
    ]);

    startBtn.on('pointerdown', () => {
      SoundManager.playButton();
      scene.tweens.add({
        targets: readyContainer,
        alpha: 0,
        duration: 200,
        onComplete: () => {
          readyContainer.destroy();
          onStart();
        },
      });
    });
  }
}
