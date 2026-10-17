import Phaser from 'phaser';
import { MenuScene } from './scenes/MenuScene';
import { WorldGuideScene } from './scenes/WorldGuideScene';
import { LevelSelectScene } from './scenes/LevelSelectScene';
import { GameScene } from './scenes/GameScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 800,
  height: 650,
  parent: 'game-container',
  backgroundColor: '#0f172a',
  scene: [MenuScene, WorldGuideScene, LevelSelectScene, GameScene],
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
};

new Phaser.Game(config);
