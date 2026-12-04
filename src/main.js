import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene.js';
import { GameScene } from './scenes/GameScene.js';
import { UIScene } from './scenes/UIScene.js';
import balance from '../config/game-balance.json';
import { audio } from './audio.js';

// The world is drawn at 480x272 and shown through a 2x camera zoom,
// so the HUD scene can render crisp Chinese text at full 960x544.
const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 960,
  height: 544,
  backgroundColor: '#07081a',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: balance.world.gravity }, debug: false, tileBias: 20 },
  },
  scene: [BootScene, GameScene, UIScene],
};

const game = new Phaser.Game(config);
window.__game = game;

// ---- side panel buttons ----
const $ = (id) => document.getElementById(id);
const gameScene = () => game.scene.getScene('Game');

$('btn-start').addEventListener('click', (e) => {
  e.currentTarget.blur();
  audio.unlock();
  gameScene()?.requestStart({ boss: false });
});
$('btn-boss').addEventListener('click', (e) => {
  e.currentTarget.blur();
  audio.unlock();
  gameScene()?.requestStart({ boss: true });
});
$('btn-sfx').addEventListener('click', (e) => {
  e.currentTarget.blur();
  audio.unlock();
  audio.setSfx(!audio.sfxOn);
  e.currentTarget.textContent = `音效：${audio.sfxOn ? '開' : '關'}`;
});
$('btn-music').addEventListener('click', (e) => {
  e.currentTarget.blur();
  audio.unlock();
  audio.setMusic(!audio.musicOn);
  e.currentTarget.textContent = `配樂：${audio.musicOn ? '開' : '關'}`;
});
