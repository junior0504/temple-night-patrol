import Phaser from 'phaser';
import balance from '../../config/game-balance.json';
import { audio } from '../audio.js';
import { buildLevel, LEVEL_W, LEVEL_H, ZONES, ARENA, SOLID, ONE_WAY, T } from '../level.js';
import { updatePanel } from '../panel.js';

const TS = balance.world.tileSize;
const PB = balance.player;
const AB = balance.attack;
const EB = balance.enemies;
const BB = balance.boss;
const VIEW_W = 480;
const VIEW_H = 272;

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  init(data) {
    this.startOpts = data || {};
  }

  create() {
    this.state = 'title'; // title | play | paused | dying | won | lost
    this.clock = 0;
    this.hitstop = 0;
    this.score = 0;
    this.coinsGot = 0;
    this.deaths = 0;
    this.kills = 0;
    this.playTime = 0;
    this.zoneName = ZONES[0].name;
    this.bossActive = false;
    this.boss = null;
    this.toast = null;
    this.followGlows = [];

    const { grid, objects } = buildLevel();
    this.levelObjects = objects;

    this.createBackgrounds();
    this.createMap(grid);
    this.createEffects();

    this.enemies = this.physics.add.group();
    this.enemyShots = this.physics.add.group();
    this.playerShots = this.physics.add.group();
    this.items = this.physics.add.group({ allowGravity: false, immovable: true });
    this.hazards = this.physics.add.group({ allowGravity: false, immovable: true });
    this.checkpoints = this.physics.add.group({ allowGravity: false, immovable: true });
    this.hints = [];

    this.spawnObjects(objects);
    this.totalCoins = objects.filter((o) => o.type === 'coin').length;
    this.createPlayer();
    this.createColliders();
    this.createInput();

    const cam = this.cameras.main;
    cam.setZoom(2);
    cam.setBounds(0, 0, LEVEL_W * TS, LEVEL_H * TS);
    cam.startFollow(this.player, true, 0.12, 0.12);
    cam.setDeadzone(24, 40);
    cam.setRoundPixels(true);
    this.lookAhead = 0;

    this.events.once('shutdown', () => audio.stopMusic());

    if (this.startOpts.autostart) this.beginPlay();
  }

  /* =============================== setup =============================== */

  createBackgrounds() {
    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;
    this.add.image(cx, cy, 'bg_sky').setScrollFactor(0).setDepth(-100);
    this.bgMount = this.add.tileSprite(cx, cy, VIEW_W, VIEW_H, 'bg_mountains').setScrollFactor(0).setDepth(-90);
    this.bgTown = this.add.tileSprite(cx, cy, VIEW_W, VIEW_H, 'bg_town').setScrollFactor(0).setDepth(-80);
    this.bgForest = this.add.tileSprite(cx, cy, VIEW_W, VIEW_H, 'bg_forest').setScrollFactor(0).setDepth(-79).setAlpha(0);
    this.redVeil = this.add.rectangle(cx, cy, VIEW_W, VIEW_H, 0x8a0010, 0).setScrollFactor(0).setDepth(-70);
  }

  createMap(grid) {
    this.map = this.make.tilemap({ data: grid, tileWidth: TS, tileHeight: TS });
    const tileset = this.map.addTilesetImage('tiles', 'tiles', TS, TS, 0, 0);
    this.layer = this.map.createLayer(0, tileset, 0, 0).setDepth(0);
    this.refreshCollision();
  }

  refreshCollision() {
    this.layer.setCollision(SOLID, true, false);
    this.layer.forEachTile((t) => {
      if (ONE_WAY.includes(t.index)) t.setCollision(false, false, true, false, false);
    });
    this.layer.calculateFacesWithin(0, 0, LEVEL_W, LEVEL_H);
  }

  createEffects() {
    const base = { emitting: false, lifespan: 380, speed: { min: 50, max: 150 }, scale: { start: 1, end: 0 }, gravityY: 0 };
    this.fxSpark = this.add.particles(0, 0, 'spark', { ...base, tint: [0xffffff, 0xfff0a0, 0xf2c14e] }).setDepth(15);
    this.fxGold = this.add.particles(0, 0, 'spark', { ...base, lifespan: 450, speed: { min: 30, max: 90 }, tint: [0xf2c14e, 0xffe08a] }).setDepth(15);
    this.fxGhost = this.add.particles(0, 0, 'px', { ...base, lifespan: 600, gravityY: -60, tint: [0xcfeeff, 0x8fc3e8, 0xffffff] }).setDepth(15);
    this.fxAsh = this.add.particles(0, 0, 'px', { ...base, lifespan: 700, gravityY: 120, speed: { min: 40, max: 140 }, tint: [0xf2d75a, 0xc8333a, 0x2a2440, 0xf4efe4] }).setDepth(15);
    this.fxDust = this.add.particles(0, 0, 'smoke', { ...base, lifespan: 350, speed: { min: 10, max: 40 }, scale: { start: 0.7, end: 0 }, alpha: { start: 0.6, end: 0 }, tint: [0xb8b0c8, 0x8a8298] }).setDepth(9);
    this.fxSmoke = this.add.particles(0, 0, 'smoke', { ...base, lifespan: 900, gravityY: -30, speed: { min: 5, max: 30 }, scale: { start: 1.2, end: 2.5 }, alpha: { start: 0.45, end: 0 }, tint: [0x9a90a8, 0x6a6078] }).setDepth(14);
    this.fxFire = this.add.particles(0, 0, 'px', { ...base, lifespan: 500, gravityY: -80, speed: { min: 5, max: 25 }, tint: [0x7ff5dc, 0x2bc8b4] }).setDepth(7);
    this.fxTrail = this.add.particles(0, 0, 'px', { ...base, lifespan: 250, speed: { min: 0, max: 15 }, tint: [0xf2d75a, 0xffffff] }).setDepth(11);
    this.fxFlame = this.add.particles(0, 0, 'spark', { ...base, lifespan: 600, gravityY: -100, speed: { min: 20, max: 70 }, tint: [0xffb347, 0xff7a3a, 0xf2c14e] }).setDepth(15);
  }

  spawnObjects(objects) {
    for (const o of objects) {
      const cx = o.x * TS + TS / 2;
      const bottom = (o.y + 1) * TS;
      switch (o.type) {
        case 'player':
          this.spawnPoint = { x: cx, y: bottom - 12 };
          break;
        case 'temple':
          this.add.image(o.x * TS, o.y * TS, 'temple').setOrigin(0, 1).setDepth(-20);
          break;
        case 'stall':
          this.add.image(o.x * TS, o.y * TS, 'stall').setOrigin(0, 1).setDepth(-20);
          this.addGlow(o.x * TS + 28, o.y * TS - 22, 0xffa040, 0.9);
          break;
        case 'grave':
          this.add.image(o.x * TS, o.y * TS, 'grave').setOrigin(0, 1).setDepth(-20);
          break;
        case 'lantern': {
          const l = this.add.image(cx, o.y * TS, 'lantern').setOrigin(0.5, 0).setDepth(-15);
          this.tweens.add({ targets: l, angle: { from: -4, to: 4 }, duration: 1600 + Math.random() * 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
          this.addGlow(cx, o.y * TS + 10, 0xff6040, 0.8);
          break;
        }
        case 'coin': {
          const c = this.items.create(cx, o.y * TS + TS / 2, 'coin');
          c.setData('kind', 'coin').play('coin').setDepth(5);
          c.body.setSize(8, 10);
          this.tweens.add({ targets: c, y: c.y - 2, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: (o.x % 5) * 120 });
          break;
        }
        case 'heal': {
          const h = this.items.create(cx, o.y * TS + TS / 2, 'heal');
          h.setData('kind', 'heal').setDepth(5);
          this.tweens.add({ targets: h, y: h.y - 3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
          this.addGlow(cx, o.y * TS + TS / 2, 0xff4040, 0.45, h);
          break;
        }
        case 'checkpoint': {
          const b = this.checkpoints.create(cx, bottom, 'burner', 0).setOrigin(0.5, 1).setDepth(-5);
          b.body.setSize(20, 32).setOffset(0, -8);
          b.setData({ lit: false, text: o.text || '點燃香爐，記錄進度' });
          break;
        }
        case 'fire': {
          const f = this.hazards.create(cx, bottom, 'ghostfire').setOrigin(0.5, 1).play('fire').setDepth(7);
          f.body.setSize(8, 11).setOffset(2, 5);
          this.addGlow(cx, bottom - 6, 0x2bc8b4, 0.7);
          break;
        }
        case 'ghost':
          this.spawnGhost(cx, o.y * TS + TS / 2);
          break;
        case 'jiangshi':
          this.spawnJiangshi(cx, bottom);
          break;
        case 'paper':
          this.spawnPaper(cx, bottom);
          break;
        case 'hint':
          this.hints.push({ x: cx, y: bottom, text: o.text });
          break;
        default:
          break;
      }
    }
  }

  addGlow(x, y, color, alpha = 0.6, follow = null) {
    const g = this.add.image(x, y, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(color).setAlpha(alpha * 0.6).setDepth(-16);
    this.tweens.add({ targets: g, alpha: alpha, scale: { from: 0.9, to: 1.05 }, duration: 600 + Math.random() * 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    if (follow) {
      g.setDepth(4);
      this.followGlows.push({ g, follow });
    }
    return g;
  }

  createPlayer() {
    const sp = this.spawnPoint;
    this.player = this.physics.add.sprite(sp.x, sp.y, 'player', 0).setDepth(10);
    this.player.body.setSize(10, 20).setOffset(3, 4);
    this.player.body.setMaxVelocityY(PB.maxFallSpeed);
    this.player.play('p-idle');
    this.respawn = { x: sp.x, y: sp.y };
    Object.assign(this, {
      hp: PB.maxHp,
      lives: PB.lives,
      ammo: AB.talismanMax,
      facing: 1,
      lastGround: -9999,
      jumpBuffer: -9999,
      jumpsUsed: 0,
      wasAir: false,
      airStart: 0,
      invulnUntil: 0,
      meleeReady: 0,
      throwReady: 0,
      ammoTimer: 0,
      poseUntil: 0,
      pose: null,
      meleeUntil: 0,
      meleeHit: new Set(),
      dustTimer: 0,
      controlLock: 0,
    });
    this.playerGlow = this.add.image(sp.x, sp.y, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc070).setAlpha(0.18).setScale(1.4).setDepth(9);
  }

  createColliders() {
    this.physics.add.collider(this.player, this.layer);
    this.physics.add.collider(this.enemies, this.layer, null, (e) => e.getData('kind') !== 'ghost');
    this.physics.add.collider(this.enemyShots, this.layer, (s) => this.popShot(s), (s, tile) => SOLID.includes(tile.index));
    this.physics.add.collider(this.playerShots, this.layer, (s) => this.popShot(s, true), (s, tile) => SOLID.includes(tile.index));

    this.physics.add.overlap(this.player, this.enemies, (p, e) => {
      if (e.getData('dead')) return;
      this.hurtPlayer(e.getData('damage') || 1, e.x);
    });
    this.physics.add.overlap(this.player, this.enemyShots, (p, s) => {
      if (!s.active) return;
      this.hurtPlayer(1, s.x);
      if (!s.getData('pierce')) this.popShot(s);
    });
    this.physics.add.overlap(this.player, this.hazards, (p, h) => this.hurtPlayer(EB.ghostfire.contactDamage, h.x));
    this.physics.add.overlap(this.player, this.items, (p, it) => this.collect(it));
    this.physics.add.overlap(this.player, this.checkpoints, (p, c) => this.lightCheckpoint(c));
    this.physics.add.overlap(this.playerShots, this.enemies, (s, e) => {
      if (!s.active || e.getData('dead')) return;
      this.damageEnemy(e, AB.talismanDamage, s.x, s.body.velocity.x > 0 ? 1 : -1);
      this.popShot(s, true);
    });
  }

  createInput() {
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = this.input.keyboard.addKeys({
      left: K.LEFT, right: K.RIGHT, up: K.UP, down: K.DOWN,
      a: K.A, d: K.D, w: K.W,
      z: K.Z, space: K.SPACE, x: K.X, j: K.J, c: K.C, k: K.K,
      enter: K.ENTER, p: K.P, esc: K.ESC, r: K.R,
    });
    this.input.keyboard.on('keydown-ENTER', () => {
      if (this.state === 'title') this.beginPlay();
      else if (this.state === 'won' || this.state === 'lost') this.restart({ autostart: true });
    });
    this.input.keyboard.on('keydown-R', () => {
      if (this.state === 'won' || this.state === 'lost' || this.state === 'paused') this.restart({ autostart: true });
    });
    const togglePause = () => {
      if (this.state === 'play') this.setPaused(true);
      else if (this.state === 'paused') this.setPaused(false);
    };
    this.input.keyboard.on('keydown-P', togglePause);
    this.input.keyboard.on('keydown-ESC', togglePause);
  }

  /* =============================== flow =============================== */

  requestStart({ boss }) {
    if (boss) this.restart({ autostart: true, boss: true });
    else if (this.state === 'title') this.beginPlay();
    else this.restart({ autostart: true });
  }

  restart(opts) {
    audio.stopMusic();
    this.scene.restart(opts);
  }

  beginPlay() {
    audio.unlock();
    this.state = 'play';
    if (this.startOpts.boss) {
      // jump straight to the last checkpoint before the arena
      const cp = this.checkpoints.getChildren().find((c) => c.x > (ARENA.left - 6) * TS);
      if (cp) {
        this.player.setPosition(cp.x, cp.y - 14);
        this.lightCheckpoint(cp, true);
        this.cameras.main.centerOn(cp.x, cp.y);
      }
    }
    audio.playMusic('patrol');
    audio.play('select');
  }

  setPaused(p) {
    this.state = p ? 'paused' : 'play';
    if (p) {
      this.physics.world.pause();
      this.tweens.pauseAll();
      this.anims.pauseAll();
      this.time.paused = true;
    } else {
      this.physics.world.resume();
      this.tweens.resumeAll();
      this.anims.resumeAll();
      this.time.paused = false;
    }
  }

  /* =============================== update =============================== */

  update(time, delta) {
    const dt = Math.min(delta, 50);
    this.updateParallax();
    this.playerGlow.setPosition(this.player.x, this.player.y);
    for (const fg of this.followGlows) {
      if (fg.follow.active) fg.g.setPosition(fg.follow.x, fg.follow.y);
      else fg.g.setVisible(false);
    }
    updatePanel({ hp: this.hp, maxHp: PB.maxHp, ammo: this.ammo, maxAmmo: AB.talismanMax, zone: this.zoneName });

    if (this.state === 'title') {
      this.player.body.setVelocityX(0);
      return;
    }
    if (this.state === 'paused' || this.state === 'won' || this.state === 'lost') return;

    if (this.hitstop > 0) {
      this.hitstop -= dt;
      if (this.hitstop <= 0) this.physics.world.resume();
      return;
    }

    this.clock += dt;
    if (this.state === 'play') this.playTime += dt;

    if (this.state === 'play') {
      this.updatePlayer(dt);
      this.updateMelee();
      this.checkZoneAndHints();
      if (!this.bossActive && this.player.x > ARENA.trigger * TS) this.startBossFight();
    }
    this.updateEnemies(dt);
    this.updateShots(dt);
    if (this.boss) this.updateBoss(dt);
  }

  updateParallax() {
    const cam = this.cameras.main;
    this.bgMount.tilePositionX = cam.scrollX * 0.12;
    this.bgTown.tilePositionX = cam.scrollX * 0.3;
    this.bgForest.tilePositionX = cam.scrollX * 0.3;
    const fx = Phaser.Math.Clamp((cam.scrollX - 120 * TS) / (12 * TS), 0, 1);
    this.bgForest.setAlpha(fx);
    this.bgTown.setAlpha(1 - fx);
  }

  inputDir() {
    const k = this.keys;
    return (k.right.isDown || k.d.isDown ? 1 : 0) - (k.left.isDown || k.a.isDown ? 1 : 0);
  }

  updatePlayer(dt) {
    const p = this.player;
    const body = p.body;
    const k = this.keys;
    const s = dt / 1000;
    const onGround = this.isGrounded(body);
    const locked = this.clock < this.controlLock;
    const dir = locked ? 0 : this.inputDir();

    // --- horizontal movement with acceleration ---
    let vx = body.velocity.x;
    if (!locked) {
      const target = dir * PB.runSpeed;
      const accel = onGround ? PB.groundAccel : PB.airAccel;
      if (dir !== 0) {
        vx = approach(vx, target, accel * s * (Math.sign(vx) !== dir && vx !== 0 ? 1.6 : 1));
      } else {
        vx = approach(vx, 0, (onGround ? PB.groundDrag : PB.airAccel * 0.5) * s);
      }
      body.setVelocityX(vx);
    }
    if (dir !== 0) this.facing = dir;
    p.setFlipX(this.facing < 0);

    // --- jumping: coyote time, jump buffer, double jump, variable height ---
    if (onGround) {
      this.lastGround = this.clock;
      this.jumpsUsed = 0;
    }
    const jumpDown = !locked && [k.z, k.space, k.up, k.w].some((key) => Phaser.Input.Keyboard.JustDown(key));
    const jumpHeld = [k.z, k.space, k.up, k.w].some((key) => key.isDown);
    if (jumpDown) this.jumpBuffer = this.clock;

    if (this.clock - this.jumpBuffer <= PB.jumpBuffer) {
      if (this.jumpsUsed === 0 && this.clock - this.lastGround <= PB.coyoteTime) {
        body.setVelocityY(-PB.jumpVelocity);
        this.jumpsUsed = 1;
        this.jumpBuffer = -9999;
        this.lastGround = -9999;
        audio.play('jump');
        this.fxDust.explode(5, p.x, p.y + 11);
        this.squash(0.8, 1.2);
      } else if (this.jumpsUsed < 2 && !onGround) {
        body.setVelocityY(-PB.doubleJumpVelocity);
        this.jumpsUsed = 2;
        this.jumpBuffer = -9999;
        audio.play('djump');
        this.ringFx(p.x, p.y + 10, 0xf2c14e);
        this.fxGold.explode(8, p.x, p.y + 10);
        this.squash(0.8, 1.2);
      }
    }
    if (!jumpHeld && body.velocity.y < 0 && this.jumpsUsed > 0 && !locked) {
      body.setVelocityY(body.velocity.y * PB.jumpCutMultiplier);
    }

    // --- landing feedback (only after a real airtime, not ground jitter) ---
    if (!onGround && !this.wasAir) this.airStart = this.clock;
    if (onGround && this.wasAir && this.clock - this.airStart > 120) {
      this.fxDust.explode(6, p.x, p.y + 11);
      audio.play('land');
      this.squash(1.25, 0.8);
    }
    this.wasAir = !onGround;

    if (onGround && Math.abs(body.velocity.x) > 80) {
      this.dustTimer -= dt;
      if (this.dustTimer <= 0) {
        this.fxDust.explode(1, p.x - this.facing * 4, p.y + 11);
        this.dustTimer = 140;
      }
    }

    // --- attacks ---
    if (!locked && (Phaser.Input.Keyboard.JustDown(k.x) || Phaser.Input.Keyboard.JustDown(k.j)) && this.clock >= this.meleeReady) {
      this.doMelee();
    }
    if (!locked && (Phaser.Input.Keyboard.JustDown(k.c) || Phaser.Input.Keyboard.JustDown(k.k)) && this.clock >= this.throwReady) {
      if (this.ammo > 0) this.throwTalisman();
      else this.cameras.main.shake(60, 0.002);
    }

    // --- talisman regen ---
    if (this.ammo < AB.talismanMax) {
      this.ammoTimer += dt;
      if (this.ammoTimer >= AB.talismanRegen) {
        this.ammoTimer = 0;
        this.ammo++;
      }
    } else this.ammoTimer = 0;

    // --- invulnerability flicker ---
    const inv = this.clock < this.invulnUntil;
    p.setAlpha(inv ? (Math.floor(this.clock / 70) % 2 ? 0.35 : 1) : 1);

    // --- animation ---
    let anim;
    if (this.clock < this.poseUntil) anim = this.pose;
    else if (!onGround) anim = body.velocity.y < 0 ? 'p-jump' : 'p-fall';
    else anim = Math.abs(body.velocity.x) > 15 ? 'p-run' : 'p-idle';
    if (p.anims.currentAnim?.key !== anim) p.play(anim);

    // --- camera look-ahead ---
    this.lookAhead = Phaser.Math.Linear(this.lookAhead, this.facing * 36, 0.04);
    this.cameras.main.setFollowOffset(-this.lookAhead, 10);

    // --- falling into a pit ---
    if (p.y > LEVEL_H * TS + balance.world.fallDeathMargin) this.fallIntoPit();
  }

  // Arcade's blocked.down can flicker for a frame on slow machines;
  // also probe the tile right under the feet.
  isGrounded(body) {
    if (body.blocked.down || body.touching.down) return true;
    if (body.velocity.y < 0 || body.velocity.y > 120) return false;
    for (const fx of [body.left + 1, body.right - 1]) {
      const t = this.layer.getTileAtWorldXY(fx, body.bottom + 2);
      if (t && t.collideUp && body.bottom <= t.pixelY + 3) return true;
    }
    return false;
  }

  squash(sx, sy) {
    this.tweens.killTweensOf(this.player, ['scaleX', 'scaleY']);
    this.player.setScale(sx, sy);
    this.tweens.add({ targets: this.player, scaleX: 1, scaleY: 1, duration: 140, ease: 'Quad.out' });
  }

  ringFx(x, y, color) {
    const r = this.add.image(x, y, 'ring').setTint(color).setScale(0.3, 0.15).setDepth(14).setAlpha(0.9);
    this.tweens.add({ targets: r, scaleX: 1, scaleY: 0.45, alpha: 0, duration: 260, onComplete: () => r.destroy() });
  }

  /* =============================== combat =============================== */

  doMelee() {
    this.meleeReady = this.clock + AB.meleeCooldown;
    this.meleeUntil = this.clock + AB.meleeActiveTime;
    this.meleeHit.clear();
    this.pose = 'p-swing';
    this.poseUntil = this.clock + 160;
    audio.play('swing');
    const f = this.facing;
    const s = this.add.sprite(this.player.x + f * 12, this.player.y - 1, 'slash').setFlipX(f < 0).setDepth(13).setBlendMode(Phaser.BlendModes.ADD);
    s.play('slash');
    s.on('animationcomplete', () => s.destroy());
    this.slashSprite = s;
  }

  updateMelee() {
    if (this.slashSprite?.active) this.slashSprite.setPosition(this.player.x + this.facing * 12, this.player.y - 1);
    if (this.clock > this.meleeUntil) return;
    const f = this.facing;
    const x0 = f > 0 ? this.player.x + 2 : this.player.x - 2 - AB.meleeRangeX;
    const rect = new Phaser.Geom.Rectangle(x0, this.player.y - AB.meleeRangeY / 2 - 2, AB.meleeRangeX, AB.meleeRangeY);
    const targets = [...this.enemies.getChildren()];
    if (this.boss?.active) targets.push(this.boss);
    for (const e of targets) {
      if (e.getData('dead') || this.meleeHit.has(e)) continue;
      const b = e.body;
      const er = new Phaser.Geom.Rectangle(b.x, b.y, b.width, b.height);
      if (Phaser.Geom.Intersects.RectangleToRectangle(rect, er)) {
        this.meleeHit.add(e);
        if (e === this.boss) this.damageBoss(AB.meleeDamage, f);
        else this.damageEnemy(e, AB.meleeDamage, this.player.x, f);
      }
    }
    // the swing also cuts enemy projectiles out of the air
    for (const s of [...this.enemyShots.getChildren()]) {
      if (s.getData('pierce')) continue;
      if (Phaser.Geom.Rectangle.Contains(rect, s.x, s.y)) {
        this.fxSpark.explode(6, s.x, s.y);
        s.destroy();
      }
    }
  }

  throwTalisman() {
    this.ammo--;
    this.throwReady = this.clock + AB.talismanCooldown;
    this.pose = 'p-throw';
    this.poseUntil = this.clock + 180;
    audio.play('throw');
    const f = this.facing;
    const t = this.playerShots.create(this.player.x + f * 8, this.player.y - 2, 'talisman').setDepth(12);
    t.body.setAllowGravity(false);
    t.body.setSize(10, 6);
    t.setVelocityX(f * AB.talismanSpeed).setFlipX(f < 0);
    t.setData('born', this.clock);
  }

  popShot(s, friendly = false) {
    if (!s.active) return;
    (friendly ? this.fxGold : this.fxSpark).explode(5, s.x, s.y);
    s.destroy();
  }

  updateShots() {
    for (const t of [...this.playerShots.getChildren()]) {
      if (this.clock - t.getData('born') > AB.talismanLifetime) {
        this.popShot(t, true);
        continue;
      }
      if (Math.random() < 0.6) this.fxTrail.emitParticleAt(t.x - Math.sign(t.body.velocity.x) * 5, t.y);
      t.angle = Math.sin(this.clock / 40) * 8;
    }
    const camL = this.cameras.main.worldView.x - 64;
    const camR = this.cameras.main.worldView.right + 64;
    for (const s of [...this.enemyShots.getChildren()]) {
      const age = this.clock - (s.getData('born') || 0);
      if (age > (s.getData('life') || 3500) || s.x < camL || s.x > camR || s.y > LEVEL_H * TS + 20) {
        s.destroy();
        continue;
      }
      if (s.getData('spin')) s.angle += s.getData('spin');
      if (s.getData('kind') === 'leaf') s.rotation = Math.atan2(s.body.velocity.y, s.body.velocity.x);
    }
  }

  hurtPlayer(dmg, srcX) {
    if (this.state !== 'play' || this.clock < this.invulnUntil) return;
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnUntil = this.clock + PB.invincibleTime;
    const dir = this.player.x < srcX ? -1 : 1;
    this.player.body.setVelocity(dir * PB.knockbackX, -PB.knockbackY);
    this.controlLock = this.clock + 220;
    this.pose = 'p-hurt';
    this.poseUntil = this.clock + 300;
    this.jumpsUsed = 1;
    audio.play('hurt');
    this.cameras.main.shake(160, 0.006);
    this.events.emit('player-hurt');
    this.doHitstop(PB.hitstop + 30);
    this.fxSpark.explode(10, this.player.x, this.player.y);
    if (this.hp <= 0) this.die();
  }

  doHitstop(ms) {
    this.hitstop = ms;
    this.physics.world.pause();
  }

  fallIntoPit() {
    audio.play('fall');
    this.hp = Math.max(0, this.hp - 1);
    this.events.emit('player-hurt');
    if (this.hp <= 0) {
      this.die();
      return;
    }
    this.placeAtRespawn();
    this.invulnUntil = this.clock + 1200;
  }

  placeAtRespawn() {
    this.player.setPosition(this.respawn.x, this.respawn.y);
    this.player.body.setVelocity(0, 0);
    this.jumpsUsed = 0;
    this.cameras.main.centerOn(this.respawn.x, this.respawn.y);
  }

  die() {
    this.state = 'dying';
    this.deaths++;
    this.lives--;
    this.player.body.setVelocity(0, -200);
    this.player.body.checkCollision.none = true;
    this.player.play('p-hurt');
    this.player.setTint(0xff6060);
    this.tweens.add({ targets: this.player, angle: this.facing * -90, alpha: 0.2, duration: 700 });
    audio.play('lose');
    this.cameras.main.shake(250, 0.008);
    this.time.delayedCall(1300, () => {
      if (this.lives <= 0) {
        this.state = 'lost';
        this.physics.world.pause();
        audio.stopMusic();
        this.events.emit('game-over');
        return;
      }
      if (this.bossActive) this.resetBossFight();
      this.player.body.checkCollision.none = false;
      this.player.clearTint().setAngle(0).setAlpha(1);
      this.hp = PB.maxHp;
      this.ammo = AB.talismanMax;
      this.placeAtRespawn();
      this.invulnUntil = this.clock + 1500;
      this.state = 'play';
    });
  }

  damageEnemy(e, dmg, srcX, dir) {
    const hp = e.getData('hp') - dmg;
    e.setData('hp', hp);
    audio.play('hit');
    this.fxSpark.explode(6, e.x, e.y);
    this.doHitstop(PB.hitstop);
    e.setTintFill(0xffffff);
    this.time.delayedCall(70, () => e.active && e.clearTint());
    e.setData('stunUntil', this.clock + 220);
    const kind = e.getData('kind');
    if (kind === 'ghost') e.body.setVelocity(dir * AB.meleeKnockback, -30);
    else e.body.setVelocity(dir * AB.meleeKnockback * 0.7, -120);
    if (hp <= 0) this.killEnemy(e);
  }

  killEnemy(e) {
    const kind = e.getData('kind');
    e.setData('dead', true);
    this.kills++;
    this.score += EB[kind].score;
    audio.play('kill');
    this.cameras.main.shake(80, 0.003);
    if (kind === 'ghost') this.fxGhost.explode(18, e.x, e.y);
    else this.fxAsh.explode(18, e.x, e.y);
    this.fxSmoke.explode(4, e.x, e.y);
    this.floatText(e.x, e.y - 12, `+${EB[kind].score}`, '#f2c14e');
    if (!this.bossActive && Math.random() < balance.items.enemyHealDropChance) {
      const h = this.items.create(e.x, e.y - 4, 'heal').setData('kind', 'heal').setDepth(5);
      this.tweens.add({ targets: h, y: h.y - 3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    e.destroy();
  }

  floatText(x, y, str, color) {
    this.events.emit('float-text', { x, y, str, color });
  }

  collect(it) {
    if (!it.active) return;
    const kind = it.getData('kind');
    if (kind === 'coin') {
      this.coinsGot++;
      this.score += balance.items.coinScore;
      audio.play('coin');
      this.fxGold.explode(6, it.x, it.y);
    } else if (kind === 'heal') {
      if (this.hp >= PB.maxHp) return; // leave it for later
      this.hp = Math.min(PB.maxHp, this.hp + balance.items.healAmount);
      audio.play('heal');
      this.fxFlame.explode(10, it.x, it.y);
      this.floatText(it.x, it.y - 10, '平安', '#ff8a80');
    }
    it.destroy();
  }

  lightCheckpoint(c, silent = false) {
    if (c.getData('lit')) return;
    c.setData('lit', true);
    c.setFrame(1);
    this.respawn = { x: c.x, y: c.y - 14 };
    this.hp = PB.maxHp;
    this.ammo = AB.talismanMax;
    if (silent) return;
    audio.play('checkpoint');
    this.fxFlame.explode(16, c.x, c.y - 14);
    this.addGlow(c.x, c.y - 16, 0xffa040, 0.8);
    this.time.addEvent({ delay: 400, loop: true, callback: () => this.fxSmoke.emitParticleAt(c.x + Phaser.Math.Between(-3, 3), c.y - 22) });
    this.events.emit('toast', c.getData('text'));
  }

  checkZoneAndHints() {
    const tx = this.player.x / TS;
    const z = ZONES.find((zz) => tx >= zz.from && tx <= zz.to);
    if (z && z.name !== this.zoneName) {
      this.zoneName = z.name;
      this.events.emit('zone', z.name);
    }
    const near = this.hints.find((h) => Math.abs(h.x - this.player.x) < 40 && Math.abs(h.y - this.player.y) < 60);
    this.events.emit('hint', near ? near.text : null);
  }

  /* =============================== enemies =============================== */

  baseEnemy(e, kind, hp) {
    e.setData({ kind, hp, dead: false, stunUntil: 0, damage: EB[kind].contactDamage, homeX: e.x, homeY: e.y });
    e.setDepth(8);
    return e;
  }

  spawnGhost(x, y, aggro = false) {
    const g = this.enemies.create(x, y, 'ghost');
    this.baseEnemy(g, 'ghost', EB.ghost.hp).play('ghost').setAlpha(0.88);
    g.body.setAllowGravity(false);
    g.body.setSize(10, 11).setOffset(3, 3);
    g.setData({ phase: Math.random() * Math.PI * 2, aggro });
    return g;
  }

  spawnJiangshi(x, bottom) {
    const j = this.enemies.create(x, bottom - 12, 'jiangshi', 0);
    this.baseEnemy(j, 'jiangshi', EB.jiangshi.hp);
    j.body.setSize(10, 20).setOffset(3, 4);
    j.setData({ nextHop: 600 + Math.random() * 600, crouchUntil: 0 });
    return j;
  }

  spawnPaper(x, bottom) {
    const p = this.enemies.create(x, bottom - 12, 'paper', 0);
    this.baseEnemy(p, 'paper', EB.paper.hp).play('paper-walk');
    p.body.setSize(10, 22).setOffset(3, 2);
    p.setData({ dir: -1, nextShot: 1000 + Math.random() * 800, throwUntil: 0 });
    return p;
  }

  updateEnemies() {
    const px = this.player.x;
    const py = this.player.y;
    const view = this.cameras.main.worldView;
    for (const e of [...this.enemies.getChildren()]) {
      if (!e.active || e.getData('dead')) continue;
      // keep far-away enemies asleep
      if (e.x < view.x - 120 || e.x > view.right + 120) {
        if (e.getData('kind') !== 'ghost') e.body.setVelocityX(0);
        else e.body.setVelocity(0, 0);
        continue;
      }
      const stunned = this.clock < e.getData('stunUntil');
      const dx = px - e.x;
      const dist = Math.hypot(dx, py - e.y);
      const kind = e.getData('kind');

      if (kind === 'ghost') {
        const ph = e.getData('phase') + 0.004 * 16;
        e.setData('phase', ph);
        if (!stunned) {
          const aggro = e.getData('aggro') || dist < EB.ghost.aggroRange;
          if (aggro) {
            const ang = Math.atan2(py - 4 - e.y, dx);
            e.body.setVelocity(Math.cos(ang) * EB.ghost.speed, Math.sin(ang) * EB.ghost.speed + Math.sin(ph * 3) * 20);
          } else {
            e.body.setVelocity(Math.sin(ph) * 14, Math.cos(ph * 1.3) * 10);
          }
        }
        e.setFlipX(dx < 0);
      } else if (kind === 'jiangshi') {
        const onGround = e.body.blocked.down;
        e.setFlipX(dx < 0);
        if (onGround && !stunned) {
          e.body.setVelocityX(0);
          if (this.clock > e.getData('crouchUntil') && e.getData('crouching')) {
            e.setData('crouching', false);
            e.setFrame(0);
            const dir = Math.sign(dx) || 1;
            e.body.setVelocity(dir * EB.jiangshi.hopVelocityX, -EB.jiangshi.hopVelocityY);
          } else if (!e.getData('crouching') && this.clock > e.getData('nextHop') && dist < EB.jiangshi.aggroRange) {
            e.setData({ crouching: true, crouchUntil: this.clock + 160, nextHop: this.clock + EB.jiangshi.hopInterval });
            e.setFrame(1);
          }
          if (e.getData('wasAir')) this.fxDust.explode(3, e.x, e.y + 11);
        }
        e.setData('wasAir', !onGround);
      } else if (kind === 'paper') {
        if (this.clock < e.getData('throwUntil')) {
          e.body.setVelocityX(0);
          continue;
        }
        if (e.anims.currentAnim?.key !== 'paper-walk' || !e.anims.isPlaying) e.play('paper-walk');
        let dir = e.getData('dir');
        if (e.body.blocked.down && !stunned) {
          const aheadX = e.x + dir * 8;
          const below = this.layer.getTileAtWorldXY(aheadX, e.body.bottom + 4);
          if (!below || below.index < 0 || e.body.blocked.left || e.body.blocked.right || Math.abs(e.x - e.getData('homeX')) > 56) {
            dir = -dir;
            e.setData('dir', dir);
            e.x += dir * 2;
          }
          e.body.setVelocityX(dir * EB.paper.walkSpeed);
        }
        e.setFlipX(dir < 0);
        if (this.clock > e.getData('nextShot') && dist < EB.paper.shootRange && Math.abs(py - e.y) < 90) {
          e.setData({ nextShot: this.clock + EB.paper.shootInterval, throwUntil: this.clock + 380 });
          e.anims.stop();
          e.setFrame(2);
          e.setFlipX(dx < 0);
          e.setData('dir', Math.sign(dx) || 1);
          this.time.delayedCall(200, () => {
            if (!e.active || e.getData('dead')) return;
            const s = this.enemyShots.create(e.x + Math.sign(dx) * 6, e.y - 8, 'papermoney').setDepth(12);
            s.body.setSize(6, 6);
            s.body.setGravityY(-balance.world.gravity + 260);
            const t = Phaser.Math.Clamp(Math.abs(dx) / EB.paper.projectileSpeed, 0.5, 1.6);
            s.setVelocity(dx / t, (py - e.y) / t - 0.5 * 260 * t);
            s.setData({ born: this.clock, spin: 12, kind: 'paper' });
            audio.play('shoot');
          });
        }
      }
    }
  }

  /* =============================== boss =============================== */

  startBossFight() {
    this.bossActive = true;
    // seal the arena behind the player
    for (let y = 0; y < 14; y++) this.map.putTileAt(T.WALL, ARENA.left, y, true, this.layer);
    this.refreshCollision();
    this.gate = this.add.image(ARENA.left * TS, 14 * TS, 'gate').setOrigin(0, 1).setDepth(1).setScale(0.5, 1);
    this.cameras.main.setBounds(ARENA.left * TS, 0, (ARENA.right - ARENA.left + 1) * TS, LEVEL_H * TS);
    this.cameras.main.shake(300, 0.006);
    audio.play('slam');

    const b = this.physics.add.sprite(ARENA.bossX * TS, -40, 'boss', 0).setDepth(9);
    b.body.setSize(28, 34).setOffset(10, 14);
    b.setData({ hp: BB.hp, dead: false });
    this.boss = b;
    this.bossCollider = this.physics.add.collider(b, this.layer, null, (bb, tile) => SOLID.includes(tile.index));
    this.bossOverlap = this.physics.add.overlap(this.player, b, () => {
      if (!b.getData('dead')) this.hurtPlayer(BB.contactDamage, b.x);
    });
    this.bossShotOverlap = this.physics.add.overlap(b, this.playerShots, (o1, o2) => {
      const shot = o1 === b ? o2 : o1;
      if (!shot.active || b.getData('dead')) return;
      this.damageBoss(AB.talismanDamage, shot.body.velocity.x > 0 ? 1 : -1);
      this.popShot(shot, true);
    });
    this.bossState = 'intro';
    this.bossTimer = 0;
    this.bossPhase = 1;
    this.bossLeaps = 0;
    this.events.emit('boss-start', BB.name);
    audio.stopMusic();
  }

  resetBossFight() {
    this.bossActive = false;
    if (this.boss) {
      this.bossCollider.destroy();
      this.bossOverlap.destroy();
      this.bossShotOverlap.destroy();
      this.boss.destroy();
      this.boss = null;
    }
    for (const s of [...this.enemyShots.getChildren()]) s.destroy();
    for (const e of [...this.enemies.getChildren()]) if (e.x > ARENA.left * TS) e.destroy();
    for (let y = 0; y < 14; y++) this.map.removeTileAt(ARENA.left, y, true, true, this.layer);
    this.refreshCollision();
    this.gate?.destroy();
    this.cameras.main.setBounds(0, 0, LEVEL_W * TS, LEVEL_H * TS);
    this.redVeil.setFillStyle(0x8a0010, 0);
    this.events.emit('boss-end');
    audio.playMusic('patrol');
  }

  updateBoss(dt) {
    const b = this.boss;
    if (!b || !b.active) return;
    if (b.getData('dead')) return;
    const onGround = b.body.blocked.down;
    const dx = this.player.x - b.x;
    this.bossTimer -= dt;
    const p2 = this.bossPhase === 2;

    switch (this.bossState) {
      case 'intro':
        if (onGround && !b.getData('landed')) {
          b.setData('landed', true);
          this.cameras.main.shake(350, 0.01);
          audio.play('slam');
          this.fxDust.explode(16, b.x, b.body.bottom);
          b.setFrame(4);
          audio.play('roar');
          this.bossTimer = 1300;
          this.time.delayedCall(400, () => audio.playMusic('boss'));
        }
        if (b.getData('landed') && this.bossTimer <= 0) this.bossIdle();
        break;
      case 'idle':
        b.setFlipX(dx > 0);
        if (onGround) b.body.setVelocityX(0);
        if (this.bossTimer <= 0) this.bossChooseAttack();
        break;
      case 'crouch':
        b.x += Math.sin(this.clock / 20) * 0.6;
        if (this.bossTimer <= 0) {
          const g = balance.world.gravity;
          const air = (2 * BB.leapVelocityY) / g;
          const tx = Phaser.Math.Clamp(this.player.x, (ARENA.left + 2) * TS, (ARENA.right - 1) * TS);
          b.body.setVelocity(Phaser.Math.Clamp((tx - b.x) / air, -320, 320), -BB.leapVelocityY);
          b.setFrame(3);
          this.bossState = 'air';
          this.bossTimer = 200;
          audio.play('djump');
        }
        break;
      case 'air':
        if (onGround && this.bossTimer <= 0) {
          b.body.setVelocityX(0);
          b.setFrame(2);
          this.bossSlam();
          this.bossLeaps--;
          if (this.bossLeaps > 0) {
            this.bossState = 'crouch';
            this.bossTimer = 380;
          } else {
            this.bossTimer = 350;
            this.bossState = 'recover';
          }
        }
        break;
      case 'recover':
        if (this.bossTimer <= 0) this.bossIdle();
        break;
      case 'busy':
        if (onGround) b.body.setVelocityX(0);
        break;
      default:
        break;
    }
  }

  bossIdle() {
    this.bossState = 'idle';
    this.bossTimer = this.bossPhase === 2 ? BB.idleTimePhase2 : BB.idleTime;
    this.boss.play('boss-idle');
  }

  bossChooseAttack() {
    const b = this.boss;
    const ghosts = this.enemies.getChildren().filter((e) => e.getData('kind') === 'ghost' && e.x > ARENA.left * TS).length;
    const options = ['leap', 'leap', 'fan', 'fan'];
    if (ghosts < 3) options.push('summon');
    let pick = Phaser.Utils.Array.GetRandom(options);
    if (pick === this.lastBossAttack && Math.random() < 0.6) pick = Phaser.Utils.Array.GetRandom(options);
    this.lastBossAttack = pick;
    b.anims.stop();

    if (pick === 'leap') {
      this.bossState = 'crouch';
      this.bossTimer = 420;
      this.bossLeaps = this.bossPhase === 2 ? 2 : 1;
      b.setFrame(2);
      this.fxDust.explode(6, b.x, b.body.bottom);
    } else if (pick === 'fan') {
      this.bossState = 'busy';
      b.setFrame(4);
      b.setTint(0xffd080);
      const volleys = this.bossPhase === 2 ? 2 : 1;
      for (let v = 0; v < volleys; v++) {
        this.time.delayedCall(450 + v * 450, () => this.bossFan(v));
      }
      this.time.delayedCall(450 + volleys * 450 + 250, () => {
        if (!this.boss?.active || this.boss.getData('dead')) return;
        this.boss.clearTint();
        this.bossIdle();
      });
    } else {
      this.bossState = 'busy';
      b.setFrame(4);
      audio.play('roar');
      this.cameras.main.shake(300, 0.004);
      for (let i = 0; i < BB.summonCount; i++) {
        const x = Phaser.Math.Between((ARENA.left + 3) * TS, (ARENA.right - 3) * TS);
        const y = Phaser.Math.Between(3 * TS, 6 * TS);
        this.fxSmoke.explode(8, x, y);
        this.time.delayedCall(300, () => this.boss?.active && this.spawnGhost(x, y, true));
      }
      this.time.delayedCall(900, () => this.boss?.active && !this.boss.getData('dead') && this.bossIdle());
    }
  }

  bossSlam() {
    const b = this.boss;
    audio.play('slam');
    this.cameras.main.shake(220, 0.008);
    this.fxDust.explode(14, b.x, b.body.bottom);
    const y = b.body.bottom - 6;
    for (const dir of [-1, 1]) {
      const s = this.enemyShots.create(b.x + dir * 14, y, 'shockwave').setDepth(12).play('shockwave');
      s.body.setAllowGravity(false);
      s.body.setSize(10, 9).setOffset(2, 3);
      s.setVelocityX(dir * BB.shockwaveSpeed * (this.bossPhase === 2 ? 1.25 : 1));
      s.setFlipX(dir < 0);
      s.setData({ born: this.clock, life: 4000, pierce: true, kind: 'wave' });
    }
  }

  bossFan(volley) {
    const b = this.boss;
    if (!b?.active || b.getData('dead')) return;
    const n = this.bossPhase === 2 ? BB.fanCountPhase2 : BB.fanCount;
    const base = Math.atan2(this.player.y - (b.y - 6), this.player.x - b.x);
    const spread = Phaser.Math.DegToRad(this.bossPhase === 2 ? 70 : 55);
    const offset = volley % 2 ? spread / (n - 1) / 2 : 0;
    audio.play('throw');
    for (let i = 0; i < n; i++) {
      const a = base - spread / 2 + (spread * i) / (n - 1) + offset;
      const s = this.enemyShots.create(b.x, b.y - 6, 'leaf').setDepth(12);
      s.body.setAllowGravity(false);
      s.body.setSize(6, 4);
      s.setVelocity(Math.cos(a) * BB.fanSpeed, Math.sin(a) * BB.fanSpeed);
      s.setData({ born: this.clock, life: 3500, kind: 'leaf' });
    }
  }

  damageBoss(dmg, dir) {
    const b = this.boss;
    if (!b || b.getData('dead') || this.bossState === 'intro') return;
    const hp = b.getData('hp') - dmg;
    b.setData('hp', hp);
    audio.play('hit');
    this.fxSpark.explode(8, b.x - dir * 6, b.y);
    this.doHitstop(PB.hitstop);
    b.setTintFill(0xffffff);
    this.time.delayedCall(70, () => {
      if (!b.active) return;
      b.clearTint();
      if (this.bossState === 'busy' && b.frame.name === 4) b.setTint(0xffd080);
    });
    if (this.bossPhase === 1 && hp <= BB.hp * BB.phase2Threshold) {
      this.bossPhase = 2;
      audio.play('roar');
      this.cameras.main.flash(250, 160, 20, 30);
      this.redVeil.setFillStyle(0x8a0010, 0.18);
      this.events.emit('toast', '魔神仔發狂了！');
    }
    if (hp <= 0) this.killBoss();
  }

  killBoss() {
    const b = this.boss;
    b.setData('dead', true);
    b.body.setVelocity(0, 0);
    b.body.setAllowGravity(false);
    this.bossOverlap.destroy();
    this.bossShotOverlap.destroy();
    this.score += BB.score;
    audio.stopMusic();
    audio.play('bossdie');
    b.setFrame(4);
    for (const e of [...this.enemies.getChildren()]) {
      if (e.x < ARENA.left * TS) continue;
      this.fxGhost.explode(12, e.x, e.y);
      e.destroy();
    }
    for (const s of [...this.enemyShots.getChildren()]) s.destroy();
    this.events.emit('boss-end');
    this.redVeil.setFillStyle(0x8a0010, 0);
    this.state = 'dying';
    this.player.body.setVelocityX(0);
    for (let i = 0; i < 10; i++) {
      this.time.delayedCall(i * 140, () => {
        const x = b.x + Phaser.Math.Between(-18, 18);
        const y = b.y + Phaser.Math.Between(-18, 18);
        this.fxFlame.explode(12, x, y);
        this.fxAsh.explode(8, x, y);
        this.cameras.main.shake(100, 0.006);
      });
    }
    this.tweens.add({ targets: b, alpha: 0, scaleY: 0.2, y: b.y + 18, delay: 900, duration: 700, onComplete: () => b.destroy() });
    this.time.delayedCall(2300, () => this.win());
  }

  win() {
    this.state = 'won';
    this.physics.world.pause();
    audio.play('win');
    const secs = this.playTime / 1000;
    const ratio = this.coinsGot / this.totalCoins;
    const R = balance.rating;
    let rank = 'C';
    for (const r of ['S', 'A', 'B']) {
      if (secs <= R[r].maxTime && this.deaths <= R[r].maxDeaths && ratio >= R[r].minCoinRatio) {
        rank = r;
        break;
      }
    }
    const practice = !!this.startOpts.boss;
    const timeBonus = practice ? 0 : Math.max(0, Math.round((600 - secs) * 5));
    this.score += timeBonus;
    if (practice) rank = '—';
    const result = { secs, coins: this.coinsGot, totalCoins: this.totalCoins, deaths: this.deaths, kills: this.kills, score: this.score, rank, timeBonus, practice };
    if (!practice) try {
      const best = JSON.parse(localStorage.getItem('temple-night-patrol-best') || 'null');
      if (!best || result.score > best.score) localStorage.setItem('temple-night-patrol-best', JSON.stringify(result));
    } catch (e) {
      /* storage unavailable */
    }
    this.events.emit('victory', result);
  }
}

function approach(v, target, amount) {
  if (v < target) return Math.min(v + amount, target);
  if (v > target) return Math.max(v - amount, target);
  return v;
}
