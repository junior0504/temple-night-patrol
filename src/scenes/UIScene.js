import Phaser from 'phaser';
import balance from '../../config/game-balance.json';

const SERIF = '"Noto Serif TC", "PMingLiU", "MingLiU", "Songti TC", serif';
const SANS = '"Noto Sans TC", "Microsoft JhengHei", "PingFang TC", sans-serif';

export class UIScene extends Phaser.Scene {
  constructor() {
    super('UI');
  }

  create() {
    this.gs = this.scene.get('Game');
    const W = this.scale.width;
    const H = this.scale.height;

    // --- vitals ---
    this.hearts = [];
    for (let i = 0; i < balance.player.maxHp; i++) {
      this.hearts.push(this.add.image(28 + i * 30, 28, 'hud_heart').setScale(2.5));
    }
    this.tals = [];
    for (let i = 0; i < balance.attack.talismanMax; i++) {
      this.tals.push(this.add.image(24 + i * 18, 62, 'hud_tal').setScale(1.8));
    }
    this.livesIcon = this.add.image(26, 98, 'player', 0).setScale(1.3);
    this.livesText = this.text(42, 98, '× 3', 18).setOrigin(0, 0.5);

    // --- right side stats ---
    this.add.image(W - 150, 28, 'coin', 0).setScale(2.2);
    this.coinText = this.text(W - 132, 28, '0 / 0', 18).setOrigin(0, 0.5);
    this.scoreText = this.text(W - 24, 56, '0', 16, '#e9e4d6').setOrigin(1, 0.5);
    this.timeText = this.text(W - 24, 80, '00:00', 14, '#a39f94').setOrigin(1, 0.5);

    // --- toasts ---
    this.zoneText = this.add.text(W / 2, 112, '', { fontFamily: SERIF, fontSize: '40px', color: '#f2c14e', stroke: '#3a0a10', strokeThickness: 6 }).setOrigin(0.5).setAlpha(0);
    this.toastText = this.text(W / 2, 166, '', 20, '#fff2c8').setOrigin(0.5).setAlpha(0);
    this.hintBox = this.add.rectangle(W / 2, H - 46, 520, 40, 0x0b0d1a, 0.78).setStrokeStyle(1, 0xf2c14e, 0.6).setAlpha(0);
    this.hintText = this.text(W / 2, H - 46, '', 17, '#f4efe4').setOrigin(0.5).setAlpha(0);
    this.currentHint = null;

    // --- boss bar ---
    this.bossBox = this.add.container(W / 2, H - 34).setAlpha(0);
    const barW = 560;
    this.bossBarW = barW;
    this.bossBox.add(this.add.rectangle(0, 0, barW + 8, 18, 0x0b0d1a, 0.9).setStrokeStyle(2, 0xf2c14e));
    this.bossBar = this.add.rectangle(-barW / 2, 0, barW, 10, 0xc8333a).setOrigin(0, 0.5);
    this.bossBarLag = this.add.rectangle(-barW / 2, 0, barW, 10, 0xf2d75a).setOrigin(0, 0.5);
    this.bossBox.add([this.bossBarLag, this.bossBar]);
    this.bossName = this.add.text(-barW / 2, -24, '', { fontFamily: SERIF, fontSize: '22px', color: '#f2c14e', stroke: '#3a0a10', strokeThickness: 5 }).setOrigin(0, 0.5);
    this.bossBox.add(this.bossName);

    // --- hurt flash ---
    this.hurtFlash = this.add.rectangle(W / 2, H / 2, W, H, 0xc8000a, 0).setDepth(50);

    // --- overlay ---
    this.overlay = this.add.container(0, 0).setDepth(100);

    // --- events from the game scene ---
    const ge = this.gs.events;
    ge.on('create', () => this.reset());
    ge.on('zone', (name) => this.showZone(name));
    ge.on('toast', (t) => this.showToast(t));
    ge.on('hint', (t) => this.setHint(t));
    ge.on('player-hurt', () => {
      this.hurtFlash.setAlpha(0.35);
      this.tweens.add({ targets: this.hurtFlash, alpha: 0, duration: 300 });
    });
    ge.on('float-text', (d) => this.floatText(d));
    ge.on('boss-start', (name) => {
      this.bossName.setText(`${name}　後山之主`);
      this.tweens.add({ targets: this.bossBox, alpha: 1, duration: 600, delay: 600 });
      this.showZone('魔神仔的巢');
    });
    ge.on('boss-end', () => this.tweens.add({ targets: this.bossBox, alpha: 0, duration: 400 }));
    ge.on('game-over', () => this.showGameOver());
    ge.on('victory', (r) => this.showVictory(r));

    this.reset();
  }

  text(x, y, str, size, color = '#f4efe4') {
    return this.add.text(x, y, str, { fontFamily: SANS, fontSize: `${size}px`, color, stroke: '#0b0d1a', strokeThickness: 4 });
  }

  reset() {
    this.overlay.removeAll(true);
    this.bossBox.setAlpha(0);
    this.zoneText.setAlpha(0);
    this.toastText.setAlpha(0);
    this.setHint(null);
    this.shownState = null;
  }

  update() {
    const gs = this.gs;
    if (!gs || !gs.player) return;
    this.hearts.forEach((h, i) => h.setTexture(i < gs.hp ? 'hud_heart' : 'hud_heart_empty'));
    this.tals.forEach((t, i) => t.setTexture(i < gs.ammo ? 'hud_tal' : 'hud_tal_empty'));
    this.livesText.setText(`× ${Math.max(0, gs.lives)}`);
    this.coinText.setText(`${gs.coinsGot} / ${gs.totalCoins}`);
    this.scoreText.setText(`分數 ${gs.score}`);
    const s = Math.floor(gs.playTime / 1000);
    this.timeText.setText(`${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`);

    if (gs.boss && gs.boss.active) {
      const ratio = Math.max(0, gs.boss.getData('hp') / balance.boss.hp);
      this.bossBar.width = this.bossBarW * ratio;
      this.bossBarLag.width = Phaser.Math.Linear(this.bossBarLag.width, this.bossBar.width, 0.06);
    }

    if (gs.state !== this.shownState) {
      const prev = this.shownState;
      this.shownState = gs.state;
      if (gs.state === 'title') this.showTitle();
      else if (gs.state === 'paused') this.showPaused();
      else if (gs.state === 'play' && (prev === 'title' || prev === 'paused')) {
        this.overlay.removeAll(true);
        if (prev === 'title') this.showZone(gs.zoneName);
      }
    }
  }

  /* ---------------- toasts ---------------- */

  showZone(name) {
    this.zoneText.setText(`— ${name} —`);
    this.tweens.killTweensOf(this.zoneText);
    this.zoneText.setAlpha(0).setY(124);
    this.tweens.add({ targets: this.zoneText, alpha: 1, y: 112, duration: 400, ease: 'Quad.out', hold: 1600, yoyo: true });
  }

  showToast(t) {
    this.toastText.setText(t);
    this.tweens.killTweensOf(this.toastText);
    this.toastText.setAlpha(1).setScale(1.15);
    this.tweens.add({ targets: this.toastText, scale: 1, duration: 200 });
    this.tweens.add({ targets: this.toastText, alpha: 0, delay: 1800, duration: 500 });
  }

  setHint(t) {
    if (t === this.currentHint) return;
    this.currentHint = t;
    this.tweens.killTweensOf([this.hintBox, this.hintText]);
    if (t) {
      this.hintText.setText(t);
      this.hintBox.width = Math.max(320, this.hintText.width + 48);
      this.hintBox.setOrigin(0.5);
      this.tweens.add({ targets: [this.hintBox, this.hintText], alpha: 1, duration: 200 });
    } else {
      this.tweens.add({ targets: [this.hintBox, this.hintText], alpha: 0, duration: 300 });
    }
  }

  floatText({ x, y, str, color }) {
    const cam = this.gs.cameras.main;
    const sx = (x - cam.worldView.x) * cam.zoom;
    const sy = (y - cam.worldView.y) * cam.zoom;
    const t = this.text(sx, sy, str, 16, color).setOrigin(0.5);
    this.tweens.add({ targets: t, y: sy - 36, alpha: 0, duration: 800, ease: 'Quad.out', onComplete: () => t.destroy() });
  }

  /* ---------------- overlays ---------------- */

  panel(h = 300) {
    const W = this.scale.width;
    const H = this.scale.height;
    this.overlay.removeAll(true);
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x05060f, 0.55);
    const box = this.add.rectangle(W / 2, H / 2, 560, h, 0x0b0d1a, 0.92).setStrokeStyle(2, 0xc8333a);
    const inner = this.add.rectangle(W / 2, H / 2, 548, h - 12, 0x000000, 0).setStrokeStyle(1, 0xf2c14e, 0.5);
    this.overlay.add([dim, box, inner]);
    return { cx: W / 2, top: H / 2 - h / 2 };
  }

  big(x, y, str, size, color = '#f2c14e') {
    const t = this.add.text(x, y, str, { fontFamily: SERIF, fontSize: `${size}px`, color, stroke: '#3a0a10', strokeThickness: Math.round(size / 7) }).setOrigin(0.5);
    this.overlay.add(t);
    return t;
  }

  line(x, y, str, size = 17, color = '#e9e4d6') {
    const t = this.text(x, y, str, size, color).setOrigin(0.5);
    this.overlay.add(t);
    return t;
  }

  blink(t) {
    this.tweens.add({ targets: t, alpha: 0.35, duration: 600, yoyo: true, repeat: -1 });
  }

  showTitle() {
    const { cx, top } = this.panel(330);
    this.big(cx, top + 70, '廟口夜巡', 64);
    this.line(cx, top + 132, '鬼門提早開了一道縫，廟裡只剩你這個見習小將。', 17);
    this.line(cx, top + 160, '從廟口巡到後山，把魔神仔請回去。', 17);
    this.line(cx, top + 206, '← → 移動　Z 跳躍（可二段跳）　X 令旗　C 符咒', 15, '#f2c14e');
    this.blink(this.line(cx, top + 254, '按 Enter 開始巡境', 22, '#ffffff'));
    try {
      const best = JSON.parse(localStorage.getItem('temple-night-patrol-best') || 'null');
      if (best) this.line(cx, top + 296, `最佳紀錄　評價 ${best.rank}　分數 ${best.score}`, 14, '#a39f94');
    } catch (e) {
      /* ignore */
    }
  }

  showPaused() {
    const { cx, top } = this.panel(200);
    this.big(cx, top + 70, '暫停', 48);
    this.line(cx, top + 130, 'P / Esc 繼續　　R 重新開始', 17);
  }

  showGameOver() {
    const { cx, top } = this.panel(260);
    this.big(cx, top + 76, '香火已盡', 56, '#c8333a');
    this.line(cx, top + 140, `巡到了「${this.gs.zoneName}」　收服 ${this.gs.kills} 隻　分數 ${this.gs.score}`, 17);
    this.blink(this.line(cx, top + 200, '按 Enter 從頭再巡一次', 20, '#ffffff'));
  }

  showVictory(r) {
    const { cx, top } = this.panel(380);
    this.big(cx, top + 60, '巡境圓滿', 52);
    this.line(cx, top + 108, '魔神仔回到了山林深處。今晚，街坊可以安心入睡。', 16);
    const rankColor = { S: '#f2c14e', A: '#ff8a60', B: '#9fd0ff', C: '#c8c0b0' }[r.rank] || '#a39f94';
    const rank = this.big(cx, top + 178, r.rank, 80, rankColor);
    rank.setScale(2.5).setAlpha(0);
    this.tweens.add({ targets: rank, scale: 1, alpha: 1, duration: 450, ease: 'Back.out', delay: 300 });
    const mm = Math.floor(r.secs / 60);
    const ss = Math.floor(r.secs % 60);
    this.line(cx, top + 244, `時間 ${mm}分${String(ss).padStart(2, '0')}秒　金紙 ${r.coins}/${r.totalCoins}　倒下 ${r.deaths} 次　收服 ${r.kills} 隻`, 16);
    if (r.practice) this.line(cx, top + 274, '直接挑戰模式：不計評價與紀錄，按「開始巡境」走完整趟吧！', 16, '#a39f94');
    else this.line(cx, top + 274, `總分 ${r.score}（時間加分 ${r.timeBonus}）`, 18, '#f2c14e');
    this.blink(this.line(cx, top + 330, '按 Enter 再巡一次', 20, '#ffffff'));
  }
}
