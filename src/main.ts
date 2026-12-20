import Phaser from 'phaser';
import { MenuScene } from './scenes/MenuScene';
import { WorldGuideScene } from './scenes/WorldGuideScene';
import { LevelSelectScene } from './scenes/LevelSelectScene';
import { ShopScene } from './scenes/ShopScene';
import { GameScene } from './scenes/GameScene';

// Render Phaser text at higher resolution so it stays crisp when scaled to full height
const textResolution = Math.max(2, Math.min(window.devicePixelRatio || 1, 3));
const originalTextFactory = Phaser.GameObjects.GameObjectFactory.prototype.text;
Phaser.GameObjects.GameObjectFactory.prototype.text = function (
  x: number,
  y: number,
  text: string | string[],
  style?: Phaser.Types.GameObjects.Text.TextStyle
) {
  return originalTextFactory.call(this, x, y, text, {
    resolution: textResolution,
    ...style,
  });
};

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 800,
  height: 650,
  parent: 'game-container',
  backgroundColor: '#0f172a',
  render: {
    antialias: true,
    roundPixels: false,
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.NO_CENTER,
    width: 800,
    height: 650,
  },
  scene: [MenuScene, WorldGuideScene, LevelSelectScene, ShopScene, GameScene],
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
};

new Phaser.Game(config);
