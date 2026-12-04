import Phaser from 'phaser';
import { buildTextures } from '../textures.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    buildTextures(this);
    this.createAnims();
    this.scene.start('Game');
    this.scene.launch('UI');
  }

  createAnims() {
    const a = this.anims;
    a.create({ key: 'p-idle', frames: a.generateFrameNumbers('player', { frames: [0, 1] }), frameRate: 2, repeat: -1 });
    a.create({ key: 'p-run', frames: a.generateFrameNumbers('player', { frames: [2, 3, 4, 5] }), frameRate: 12, repeat: -1 });
    a.create({ key: 'p-jump', frames: [{ key: 'player', frame: 6 }] });
    a.create({ key: 'p-fall', frames: [{ key: 'player', frame: 7 }] });
    a.create({ key: 'p-swing', frames: [{ key: 'player', frame: 8 }] });
    a.create({ key: 'p-hurt', frames: [{ key: 'player', frame: 9 }] });
    a.create({ key: 'p-throw', frames: [{ key: 'player', frame: 10 }] });
    a.create({ key: 'ghost', frames: a.generateFrameNumbers('ghost', { frames: [0, 1] }), frameRate: 4, repeat: -1 });
    a.create({ key: 'paper-walk', frames: a.generateFrameNumbers('paper', { frames: [0, 1] }), frameRate: 4, repeat: -1 });
    a.create({ key: 'fire', frames: a.generateFrameNumbers('ghostfire', { frames: [0, 1, 2, 1] }), frameRate: 8, repeat: -1 });
    a.create({ key: 'coin', frames: a.generateFrameNumbers('coin', { frames: [0, 1, 2, 3] }), frameRate: 5, repeat: -1 });
    a.create({ key: 'boss-idle', frames: a.generateFrameNumbers('boss', { frames: [0, 1] }), frameRate: 3, repeat: -1 });
    a.create({ key: 'slash', frames: a.generateFrameNumbers('slash', { frames: [0, 1, 2] }), frameRate: 30 });
    a.create({ key: 'shockwave', frames: a.generateFrameNumbers('shockwave', { frames: [0, 1] }), frameRate: 12, repeat: -1 });
  }
}
