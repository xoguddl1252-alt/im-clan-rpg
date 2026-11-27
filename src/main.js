import { BootScene } from './scenes/BootScene.js';
import { CutsceneScene } from './scenes/CutsceneScene.js';
import { WorldScene } from './scenes/WorldScene.js';
import { UIScene } from './scenes/UIScene.js';

const startGame = () => {
  new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: 1280,
    height: 720,
    resolution: Math.min(window.devicePixelRatio || 2, 3),
    render: { antialias: true, roundPixels: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'arcade', arcade: { debug: false } },
    scene: [BootScene, CutsceneScene, WorldScene, UIScene]
  });
};

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(startGame);
} else {
  startGame();
}
