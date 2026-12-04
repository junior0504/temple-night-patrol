// Procedural pixel-art generator.
// Every sprite, tile and background in the game is drawn here on canvases at boot,
// following the palette and size rules in ART_BIBLE.md.

export const PAL = {
  k: '#1a1420', // outline / black
  r: '#c8333a', // temple red
  d: '#7a1a24', // dark red
  g: '#f2c14e', // gold
  o: '#c98a2a', // dark gold
  s: '#f1c7a0', // skin
  w: '#f4efe4', // white
  b: '#2a2440', // pants
  n: '#2f3e6b', // qing robe navy
  f: '#a8c9a0', // jiangshi skin
  y: '#f2d75a', // talisman yellow
  c: '#3a6fb5', // paper blue
  p: '#e57aa0', // paper pink
  l: '#cfeeff', // ghost
  m: '#8fc3e8', // ghost shade
  t: '#6b4423', // wood
};

const pen = (ctx) => (x, y, w = 1, h = 1, c = '#fff') => {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
};

function drawRows(ctx, rows, ox = 0, oy = 0, pal = PAL) {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      ctx.fillStyle = pal[ch] || '#ff00ff';
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  });
}

function fillEllipse(P, cx, cy, rx, ry, c) {
  for (let y = -ry; y <= ry; y++) {
    for (let x = -rx; x <= rx; x++) {
      if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) P(Math.round(cx + x), Math.round(cy + y), 1, 1, c);
    }
  }
}

function canvasTex(scene, key, w, h, draw) {
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx, pen(ctx));
  tex.refresh();
  return tex;
}

function sheetTex(scene, key, fw, fh, n, drawFrame) {
  const tex = scene.textures.createCanvas(key, fw * n, fh);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  for (let i = 0; i < n; i++) {
    ctx.save();
    ctx.translate(i * fw, 0);
    ctx.beginPath();
    ctx.rect(0, 0, fw, fh);
    ctx.clip();
    drawFrame(ctx, pen(ctx), i);
    ctx.restore();
    tex.add(i, 0, i * fw, 0, fw, fh);
  }
  tex.refresh();
  return tex;
}

// deterministic random so backgrounds look the same every run
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* ---------------- player: 小將 ---------------- */

const PLAYER_HEAD = [
  '.......rr.......',
  '......rggr......',
  '....gggggggg....',
  '...goggggggog...',
  '....kkkkkkkk....',
  '....ksrrrssk....',
  '....kkkkwkwk....',
  '....ksrsssrk....',
  '....kssskkk.....',
  '.....kggggk.....',
  '....krrrrrrk....',
  '...krrddrrrrk...',
  '...krrdrrrrrk...',
  '...kggogggggk...',
  '...krrrddrrrk...',
  '...kdrrrrrrdk...',
];

const LEGS = {
  stand: [
    '....bbbbbbb.....',
    '.....bbb.bbb....',
    '.....bb...bb....',
    '.....bb...bb....',
    '.....ww...ww....',
    '.....ww...ww....',
    '.....kkk..kkk...',
    '.....kkk..kkk...',
  ],
  run0: [
    '....bbbbbbb.....',
    '.....bbbbbb.....',
    '....bbb..bbb....',
    '...bbb....bbb...',
    '...bb......bb...',
    '..ww........ww..',
    '..ww........ww..',
    '.kkk........kkk.',
  ],
  run1: [
    '....bbbbbbb.....',
    '.....bbbbb......',
    '.....bbbbbb.....',
    '.....bb.bbbb....',
    '.....bb..www....',
    '.....ww..kkk....',
    '.....ww.........',
    '.....kkk........',
  ],
  run3: [
    '....bbbbbbb.....',
    '.....bbbbb......',
    '....bbbbbb......',
    '...bbbb.bb......',
    '...www..bb......',
    '...kkk..ww......',
    '........ww......',
    '........kkk.....',
  ],
  jump: [
    '....bbbbbbb.....',
    '.....bbbbbb.....',
    '....bbb..bbb....',
    '....bb...bb.....',
    '....ww....ww....',
    '....kkk...kkk...',
    '................',
    '................',
  ],
  fall: [
    '....bbbbbbb.....',
    '.....bbb.bbb....',
    '.....bb...bb....',
    '.....bb....bb...',
    '.....ww....ww...',
    '.....ww....ww...',
    '....kkk....kkk..',
    '................',
  ],
};

function drawPlayerFrame(ctx, P, legs, opts = {}) {
  const dy = opts.bob || 0;
  drawRows(ctx, PLAYER_HEAD, 0, dy);
  drawRows(ctx, LEGS[legs], 0, 16);
  const arm = opts.arm || 'side';
  if (arm === 'side') {
    // 令旗 held upright behind the shoulder
    P(12, 3 + dy, 1, 12, PAL.t);
    P(13, 3 + dy, 3, 2, PAL.g);
    P(13, 5 + dy, 2, 1, PAL.g);
    P(13, 6 + dy, 1, 1, PAL.g);
    P(13, 3 + dy, 3, 1, PAL.r);
    P(10, 10 + dy, 2, 3, PAL.d);
    P(11, 13 + dy, 2, 1, PAL.s);
  } else if (arm === 'swing') {
    P(10, 10 + dy, 3, 2, PAL.d);
    P(13, 10 + dy, 1, 2, PAL.s);
    P(14, 10 + dy, 2, 1, PAL.t);
  } else if (arm === 'throw') {
    P(10, 9 + dy, 3, 2, PAL.d);
    P(13, 9 + dy, 1, 2, PAL.s);
    P(14, 8 + dy, 2, 4, PAL.y);
    P(14, 9 + dy, 2, 1, PAL.r);
  } else if (arm === 'up') {
    P(10, 6 + dy, 2, 5, PAL.d);
    P(10, 5 + dy, 2, 1, PAL.s);
    P(4, 6 + dy, 2, 5, PAL.d);
    P(4, 5 + dy, 2, 1, PAL.s);
  }
}

/* ---------------- enemies ---------------- */

const GHOST = [
  '................',
  '.....llllll.....',
  '....llwwllll....',
  '...lllwwlllll...',
  '...mllllllllll..',
  '...mlkkllkklll..',
  '...mlkkllkklll..',
  '...mllllllllll..',
  '...mllllkklllll.',
  '...mllllkklllll.',
  '...mllllllllll..',
  '...mllllllllll..',
  '...mllllllllll..',
  '...mllllllllll..',
];
const GHOST_TAIL = [
  ['...ml.lll.lll...', '...m...l...l....'],
  ['...mll.lll.ll...', '....l...l...l...'],
];

const JIANGSHI = [
  '.......rr.......',
  '.....kkkkkk.....',
  '....kkkkkkkk....',
  '...kkkkkkkkkk...',
  '....ffyyyyff....',
  '....kfyrryfk....',
  '....ffyyyyff....',
  '....ffyrryff....',
  '....ffyyyyff....',
  '.....fyyyyf.....',
  '....nnnnnnnnnnff',
  '....nnnggnnnnnff',
  '....nnnnnnn.....',
  '....nnnnnnn.....',
  '...nnngnnnnn....',
  '...nnngnnnnn....',
  '...nnngnnnnn....',
  '...nnngnnnnnn...',
  '...nnnnnnnnnn...',
  '....bbb..bbb....',
  '....bbb..bbb....',
  '....bbb..bbb....',
  '...kkkk.kkkk....',
  '...kkkk.kkkk....',
];

const PAPER = [
  '................',
  '......kkkk......',
  '.....kkkkkk.....',
  '....kkkkkkkk....',
  '....kwwwwwwk....',
  '....wkwwwkww....',
  '....wwwwwwww....',
  '....rwwwwwrw....',
  '....wwwrrwww....',
  '.....wwwwww.....',
  '....pppppppp....',
  '...cccccccccc...',
  '..wcccpcccccw...',
  '..wcccpcccccw...',
  '...cccpccccc....',
  '...cccpccccc....',
  '...gggggggggg...',
  '...cccccccccc...',
  '...cccccccccc...',
  '....cccccccc....',
];
const PAPER_LEGS = [
  ['.....kk..kk.....', '.....kk..kk.....', '.....kk..kk.....', '....kkk.kkk.....'],
  ['.....kk...kk....', '....kk....kk....', '....kk.....kk...', '...kkk....kkk...'],
];

/* ---------------- boss: 魔神仔 ---------------- */

function drawBoss(ctx, P, pose) {
  const hair = '#2b2a22';
  const hair2 = '#4a4636';
  const hair3 = '#1a1914';
  const face = '#c23b2a';
  const face2 = '#8a2418';
  const dy = pose === 'crouch' ? 5 : pose === 'idle1' ? 1 : 0;
  const armY = pose === 'jump' ? -8 : pose === 'roar' ? -4 : 0;

  // legs
  if (pose !== 'jump') {
    P(16, 41, 5, 7, hair3);
    P(27, 41, 5, 7, hair3);
    P(14, 46, 8, 2, '#111');
    P(26, 46, 8, 2, '#111');
  } else {
    P(15, 38, 6, 6, hair3);
    P(27, 38, 6, 6, hair3);
  }
  // shaggy body
  fillEllipse(P, 24, 27 + dy, 15, 16 - Math.floor(dy / 2), hair);
  // hair strands
  const R = rng(7);
  for (let i = 0; i < 40; i++) {
    const x = 10 + Math.floor(R() * 28);
    const y = 13 + dy + Math.floor(R() * 28);
    P(x, y, 1, 2 + Math.floor(R() * 3), R() > 0.5 ? hair2 : hair3);
  }
  // fringe at bottom
  for (let x = 10; x < 39; x += 3) P(x, 40 + dy - (x % 2), 2, 3, hair);
  // leaf crown
  const leaf = '#3f8f4a';
  const leaf2 = '#6cc160';
  [[14, 9], [19, 6], [25, 5], [31, 7], [35, 10]].forEach(([x, y], i) => {
    P(x, y + dy, 4, 3, i % 2 ? leaf : leaf2);
    P(x + 1, y + dy - 1, 2, 1, leaf2);
  });
  // arms (long, hanging)
  const ay = 22 + dy + armY;
  P(6, ay, 5, 18, hair);
  P(37, ay, 5, 18, hair);
  P(5, ay + 18, 2, 3, '#e8e0c0');
  P(8, ay + 18, 2, 3, '#e8e0c0');
  P(38, ay + 18, 2, 3, '#e8e0c0');
  P(41, ay + 18, 2, 3, '#e8e0c0');
  // face (facing left)
  fillEllipse(P, 21, 21 + dy, 8, 7, face);
  P(13, 24 + dy, 16, 1, face2);
  // eyes
  P(16, 18 + dy, 3, 3, '#ffe066');
  P(23, 18 + dy, 3, 3, '#ffe066');
  P(16, 19 + dy, 1, 1, '#111');
  P(23, 19 + dy, 1, 1, '#111');
  P(15, 16 + dy, 5, 1, hair3);
  P(22, 16 + dy, 5, 1, hair3);
  // nose & mouth
  P(19, 21 + dy, 2, 2, face2);
  if (pose === 'roar') {
    P(15, 24 + dy, 11, 5, '#3a0a08');
    for (let x = 15; x < 26; x += 2) P(x, 24 + dy, 1, 2, '#f4efe4');
    P(16, 28 + dy, 9, 1, '#f4efe4');
  } else {
    P(16, 25 + dy, 9, 1, '#3a0a08');
    P(17, 26 + dy, 1, 1, '#f4efe4');
    P(23, 26 + dy, 1, 1, '#f4efe4');
  }
}

/* ---------------- public: build all textures ---------------- */

export function buildTextures(scene) {
  // ---- player ----
  const pFrames = [
    ['stand', { arm: 'side' }],
    ['stand', { arm: 'side', bob: 1 }],
    ['run0', { arm: 'side' }],
    ['run1', { arm: 'side', bob: 1 }],
    ['run0', { arm: 'side' }],
    ['run3', { arm: 'side', bob: 1 }],
    ['jump', { arm: 'side' }],
    ['fall', { arm: 'up' }],
    ['stand', { arm: 'swing' }],
    ['jump', { arm: 'up' }],
    ['stand', { arm: 'throw' }],
  ];
  sheetTex(scene, 'player', 16, 24, pFrames.length, (ctx, P, i) => {
    const [legs, opts] = pFrames[i];
    drawPlayerFrame(ctx, P, legs, opts);
  });

  // ---- ghost ----
  sheetTex(scene, 'ghost', 16, 16, 2, (ctx, P, i) => {
    drawRows(ctx, GHOST);
    drawRows(ctx, GHOST_TAIL[i], 0, 14);
  });

  // ---- jiangshi (stand / crouch) ----
  sheetTex(scene, 'jiangshi', 16, 24, 2, (ctx, P, i) => {
    if (i === 0) drawRows(ctx, JIANGSHI);
    else {
      drawRows(ctx, JIANGSHI.slice(0, 19), 0, 2);
      drawRows(ctx, JIANGSHI.slice(21), 0, 21);
    }
  });

  // ---- paper effigy (walk0 / walk1 / throw) ----
  sheetTex(scene, 'paper', 16, 24, 3, (ctx, P, i) => {
    drawRows(ctx, PAPER);
    drawRows(ctx, PAPER_LEGS[i === 1 ? 1 : 0], 0, 20);
    if (i === 2) {
      P(13, 8, 2, 4, PAL.w);
      P(12, 7, 3, 2, PAL.g);
    }
  });

  // ---- ghost fire hazard ----
  sheetTex(scene, 'ghostfire', 12, 16, 3, (ctx, P, i) => {
    const sway = [0, 1, -1][i];
    fillEllipse(P, 6, 11, 4, 4, '#1f8f8a');
    fillEllipse(P, 6 + sway, 8, 3, 5, '#2bc8b4');
    fillEllipse(P, 6 + sway, 10, 2, 3, '#7ff5dc');
    P(6 + sway * 2, 1 + i, 1, 3, '#2bc8b4');
    P(5, 12, 2, 2, '#e8fff8');
  });

  // ---- boss ----
  const bossPoses = ['idle0', 'idle1', 'crouch', 'jump', 'roar'];
  sheetTex(scene, 'boss', 48, 48, bossPoses.length, (ctx, P, i) => drawBoss(ctx, P, bossPoses[i]));

  // ---- tiles ----
  // 0 brick top, 1 brick fill, 2 wood one-way, 3 roof one-way, 4 stone top, 5 stone fill, 6 plaza slab, 7 dark wall
  sheetTex(scene, 'tiles', 16, 16, 8, (ctx, P, i) => {
    const R = rng(100 + i);
    if (i === 0 || i === 1) {
      P(0, 0, 16, 16, '#5a1e22');
      for (let row = 0; row < 4; row++) {
        const off = row % 2 ? 4 : 0;
        for (let bx = -8; bx < 16; bx += 8) {
          const shade = ['#9c3a32', '#8a3029', '#a8443a'][Math.floor(R() * 3)];
          P(bx + off + 1, row * 4 + 1, 7, 3, shade);
          P(bx + off + 1, row * 4 + 1, 7, 1, '#b8584a');
        }
      }
      if (i === 0) {
        P(0, 0, 16, 4, '#cfc6b0');
        P(0, 3, 16, 1, '#8f8676');
        P(0, 0, 16, 1, '#ece4cf');
        for (let x = 2; x < 16; x += 5) P(x, 1, 2, 1, '#b5ac98');
      }
    } else if (i === 2) {
      P(0, 0, 16, 5, '#8a5a32');
      P(0, 0, 16, 1, '#c08850');
      P(0, 4, 16, 1, '#4a2c18');
      P(7, 1, 1, 3, '#5a3820');
      P(2, 5, 2, 4, '#5a3820');
      P(12, 5, 2, 4, '#5a3820');
    } else if (i === 3) {
      // glazed temple roof tiles
      for (let x = 0; x < 16; x += 4) {
        P(x, 0, 4, 7, '#2f7d5a');
        P(x, 0, 2, 7, '#4fb07a');
        P(x, 6, 4, 1, '#1d4a36');
      }
      P(0, 0, 16, 1, '#f2c14e');
      P(0, 7, 16, 1, '#a02a2a');
    } else if (i === 4 || i === 5) {
      P(0, 0, 16, 16, '#2c2a3e');
      for (let k = 0; k < 7; k++) {
        const x = Math.floor(R() * 13);
        const y = Math.floor(R() * 13);
        P(x, y, 3 + Math.floor(R() * 3), 2, R() > 0.5 ? '#3a3850' : '#24223a');
      }
      if (i === 4) {
        P(0, 0, 16, 4, '#3d2b2b');
        P(0, 0, 16, 2, '#4f7a3a');
        for (let x = 0; x < 16; x += 3) P(x, 2, 2, 1 + (x % 2), '#4f7a3a');
        P(1, 0, 3, 1, '#7fae5a');
        P(9, 0, 4, 1, '#7fae5a');
      }
    } else if (i === 6) {
      P(0, 0, 16, 16, '#6e6a72');
      P(0, 0, 16, 2, '#b8b2b8');
      P(0, 2, 16, 1, '#4a464e');
      P(7, 3, 1, 13, '#4a464e');
      P(0, 9, 16, 1, '#4a464e');
      for (let k = 0; k < 6; k++) P(Math.floor(R() * 15), 3 + Math.floor(R() * 12), 1, 1, '#858088');
    } else if (i === 7) {
      P(0, 0, 16, 16, '#24141a');
      P(0, 0, 2, 16, '#3a2028');
      P(14, 0, 2, 16, '#160c10');
      P(0, 7, 16, 2, '#4a1a20');
      P(6, 7, 4, 2, '#f2c14e');
    }
  });

  // ---- items ----
  sheetTex(scene, 'coin', 10, 12, 4, (ctx, P, i) => {
    const widths = [8, 7, 4, 7];
    const w = widths[i];
    const x = Math.floor((10 - w) / 2);
    P(x, 1, w, 10, '#f2c14e');
    P(x, 1, w, 1, '#ffe08a');
    if (w >= 7) {
      P(x + 1, 3, w - 2, 6, '#e0a830');
      P(x + Math.floor(w / 2) - 1, 4, 2, 4, '#c8333a');
    }
    P(x, 10, w, 1, '#a8741c');
  });
  canvasTex(scene, 'heal', 10, 12, (ctx, P) => {
    P(3, 0, 4, 2, '#f2c14e');
    P(1, 2, 8, 9, '#c8333a');
    P(1, 2, 8, 1, '#e65a52');
    P(3, 4, 4, 1, '#f2c14e');
    P(4, 5, 2, 4, '#f2c14e');
    P(1, 10, 8, 1, '#7a1a24');
  });
  sheetTex(scene, 'burner', 20, 24, 2, (ctx, P, i) => {
    // 香爐 incense burner. frame 1 = lit with incense sticks
    P(2, 12, 16, 3, '#8a6a3a');
    P(3, 15, 14, 6, '#a07a40');
    P(3, 15, 14, 1, '#d6a85a');
    P(4, 21, 3, 3, '#6a4e28');
    P(13, 21, 3, 3, '#6a4e28');
    P(1, 11, 18, 2, '#d6a85a');
    P(8, 16, 4, 3, i ? '#f2c14e' : '#6a4e28');
    if (i) {
      P(7, 4, 1, 8, '#a83a2a');
      P(10, 3, 1, 9, '#a83a2a');
      P(13, 5, 1, 7, '#a83a2a');
      P(7, 3, 1, 1, '#ffb347');
      P(10, 2, 1, 1, '#ffb347');
      P(13, 4, 1, 1, '#ffb347');
    }
  });

  // ---- projectiles ----
  canvasTex(scene, 'talisman', 12, 7, (ctx, P) => {
    P(0, 0, 12, 7, '#f2d75a');
    P(0, 0, 12, 1, '#fff2a0');
    P(2, 2, 8, 1, '#c8333a');
    P(5, 1, 1, 5, '#c8333a');
    P(3, 4, 6, 1, '#c8333a');
    P(11, 0, 1, 7, '#d8b840');
  });
  canvasTex(scene, 'papermoney', 7, 7, (ctx, P) => {
    P(0, 0, 7, 7, '#e8c860');
    P(2, 2, 3, 3, '#7a4a1a');
    P(3, 3, 1, 1, '#e8c860');
  });
  canvasTex(scene, 'leaf', 9, 5, (ctx, P) => {
    P(1, 1, 7, 3, '#4f9a3a');
    P(0, 2, 9, 1, '#2f6a2a');
    P(2, 0, 4, 1, '#8fd06a');
  });
  sheetTex(scene, 'shockwave', 14, 12, 2, (ctx, P, i) => {
    const c1 = i ? '#ffb347' : '#ff7a3a';
    fillEllipse(P, 7, 10, 6, 5 - i, c1);
    fillEllipse(P, 7, 10, 3, 3, '#fff0c0');
  });

  // ---- vfx ----
  sheetTex(scene, 'slash', 32, 28, 3, (ctx, P, i) => {
    // crescent arc of the 令旗 swing
    const r1 = 12 + i * 2;
    const r2 = r1 - 4;
    for (let y = -14; y < 14; y++) {
      for (let x = 0; x < 32; x++) {
        const dx = x - 6;
        const d = Math.sqrt(dx * dx + y * y);
        if (dx > 0 && d < r1 && d > r2) {
          const edge = d > r1 - 1.5;
          P(x, y + 14, 1, 1, edge ? '#fff6d0' : i === 2 ? 'rgba(242,193,78,0.55)' : '#f2c14e');
        }
      }
    }
  });
  canvasTex(scene, 'px', 2, 2, (ctx, P) => P(0, 0, 2, 2, '#ffffff'));
  canvasTex(scene, 'spark', 4, 4, (ctx, P) => {
    P(1, 0, 2, 4, '#ffffff');
    P(0, 1, 4, 2, '#ffffff');
  });
  canvasTex(scene, 'smoke', 8, 8, (ctx, P) => fillEllipse(P, 3.5, 3.5, 3, 3, '#ffffff'));
  canvasTex(scene, 'ring', 24, 24, (ctx) => {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(12, 12, 10, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  });
  canvasTex(scene, 'glow', 64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  });

  // ---- decor ----
  canvasTex(scene, 'lantern', 12, 20, (ctx, P) => {
    P(5, 0, 2, 3, '#3a2a1a');
    P(3, 3, 6, 2, '#f2c14e');
    fillEllipse(P, 5.5, 10, 5, 5, '#d8302f');
    P(1, 8, 10, 1, '#a01e22');
    P(1, 12, 10, 1, '#a01e22');
    P(3, 7, 2, 5, '#ff6a50');
    P(3, 15, 6, 2, '#f2c14e');
    P(5, 17, 2, 3, '#f2c14e');
  });
  canvasTex(scene, 'grave', 18, 18, (ctx, P) => {
    fillEllipse(P, 9, 7, 7, 6, '#6a6878');
    P(2, 7, 15, 10, '#6a6878');
    P(2, 7, 2, 10, '#858398');
    P(6, 5, 6, 10, '#55536a');
    P(8, 7, 2, 1, '#2a2838');
    P(8, 9, 2, 1, '#2a2838');
    P(8, 11, 2, 1, '#2a2838');
    P(0, 16, 18, 2, '#3a3848');
  });
  canvasTex(scene, 'stall', 56, 40, (ctx, P) => {
    // night market stall
    for (let x = 0; x < 56; x += 8) {
      P(x, 0, 4, 9, '#d8302f');
      P(x + 4, 0, 4, 9, '#f4efe4');
    }
    for (let x = 0; x < 56; x += 8) P(x, 9, 8, 2, x % 16 ? '#f4efe4' : '#d8302f');
    P(3, 11, 2, 29, '#4a2c18');
    P(51, 11, 2, 29, '#4a2c18');
    P(2, 26, 52, 14, '#6b4423');
    P(2, 26, 52, 2, '#8a5a32');
    P(10, 20, 10, 6, '#cfc6b0');
    P(24, 21, 8, 5, '#e8a040');
    P(36, 19, 12, 7, '#9a9aa8');
    P(38, 17, 8, 2, '#b8b8c8');
    P(14, 30, 28, 6, '#f2c14e');
    P(16, 32, 24, 2, '#c8333a');
  });
  canvasTex(scene, 'temple', 160, 112, (ctx, P) => {
    // temple facade with swallowtail roof (燕尾脊)
    const red = '#a82a2a';
    const dark = '#5a1418';
    P(10, 64, 140, 48, '#3a1418');
    P(14, 60, 132, 4, '#6a2a22');
    // columns
    [18, 50, 104, 136].forEach((x) => {
      P(x, 58, 6, 54, red);
      P(x, 58, 2, 54, '#d04a3a');
      P(x - 1, 106, 8, 6, '#8f8676');
    });
    // doors
    P(60, 70, 40, 42, '#7a1a1a');
    P(79, 70, 2, 42, dark);
    for (let y = 74; y < 108; y += 6) {
      for (let x = 63; x < 98; x += 6) if (x !== 78 && x !== 81) P(x, y, 2, 2, '#f2c14e');
    }
    // plaque
    P(66, 62, 28, 8, '#1a1420');
    P(67, 63, 26, 6, '#f2c14e');
    P(70, 65, 2, 2, '#1a1420');
    P(79, 65, 2, 2, '#1a1420');
    P(88, 65, 2, 2, '#1a1420');
    // roof body
    for (let y = 0; y < 22; y++) {
      const inset = Math.max(0, 22 - y) * 0.6;
      P(Math.floor(4 + inset), 38 + y, Math.ceil(152 - inset * 2), 1, y % 3 === 0 ? '#1d4a36' : '#2f7d5a');
    }
    P(0, 58, 160, 3, '#f2c14e');
    // ridge with swallowtail ends
    P(20, 34, 120, 5, '#c8333a');
    P(20, 34, 120, 1, '#f2c14e');
    for (let i = 0; i < 14; i++) {
      P(20 - i, 34 - Math.floor(i * i / 10), 3, 3, '#c8333a');
      P(137 + i, 34 - Math.floor(i * i / 10), 3, 3, '#c8333a');
    }
    // ridge ornaments: pearl & dragons (simplified)
    fillEllipse(P, 80, 28, 4, 4, '#f2c14e');
    P(78, 26, 2, 2, '#fff2a0');
    for (let i = 0; i < 18; i++) {
      P(52 + i, 32 - Math.floor(Math.sin(i / 3) * 3), 2, 2, '#3fa79a');
      P(108 - i - 2, 32 - Math.floor(Math.sin(i / 3) * 3), 2, 2, '#3fa79a');
    }
    // lanterns under eaves
    [36, 124].forEach((x) => {
      P(x + 3, 61, 1, 4, '#1a1420');
      fillEllipse(P, x + 3, 70, 5, 5, '#e8403a');
      P(x, 75, 7, 2, '#f2c14e');
    });
  });
  canvasTex(scene, 'gate', 32, 64, (ctx, P) => {
    // arena seal gate (dark wood with talisman)
    P(0, 0, 32, 64, '#24141a');
    for (let y = 0; y < 64; y += 8) P(0, y, 32, 1, '#3a2028');
    P(10, 14, 12, 30, '#f2d75a');
    P(12, 18, 8, 2, '#c8333a');
    P(15, 20, 2, 20, '#c8333a');
    P(12, 30, 8, 2, '#c8333a');
  });

  // ---- HUD icons ----
  canvasTex(scene, 'hud_heart', 11, 11, (ctx, P) => {
    // 平安符 shaped health icon
    P(3, 0, 5, 2, '#f2c14e');
    P(1, 2, 9, 9, '#c8333a');
    P(1, 2, 9, 1, '#ff6a60');
    P(4, 4, 3, 1, '#f2c14e');
    P(5, 5, 1, 4, '#f2c14e');
  });
  canvasTex(scene, 'hud_heart_empty', 11, 11, (ctx, P) => {
    P(3, 0, 5, 2, '#5a5060');
    P(1, 2, 9, 9, '#2a2438');
    P(2, 3, 7, 7, '#3a3450');
  });
  canvasTex(scene, 'hud_tal', 7, 11, (ctx, P) => {
    P(0, 0, 7, 11, '#f2d75a');
    P(1, 2, 5, 1, '#c8333a');
    P(3, 3, 1, 6, '#c8333a');
    P(1, 6, 5, 1, '#c8333a');
  });
  canvasTex(scene, 'hud_tal_empty', 7, 11, (ctx, P) => {
    P(0, 0, 7, 11, '#3a3450');
    P(1, 1, 5, 9, '#2a2438');
  });

  // ---- backgrounds ----
  buildBackgrounds(scene);
}

function buildBackgrounds(scene) {
  const W = 480;
  const H = 272;

  canvasTex(scene, 'bg_sky', W, H, (ctx, P) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#080a1e');
    g.addColorStop(0.55, '#1e1840');
    g.addColorStop(0.85, '#45204a');
    g.addColorStop(1, '#5a2848');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const R = rng(42);
    for (let i = 0; i < 110; i++) {
      const x = Math.floor(R() * W);
      const y = Math.floor(R() * H * 0.6);
      const b = R();
      P(x, y, 1, 1, b > 0.85 ? '#ffffff' : b > 0.5 ? '#c8c0e8' : '#7a70a8');
    }
    // moon
    const mg = ctx.createRadialGradient(380, 62, 10, 380, 62, 70);
    mg.addColorStop(0, 'rgba(255,230,170,0.35)');
    mg.addColorStop(1, 'rgba(255,230,170,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(300, 0, 160, 140);
    fillEllipse(P, 380, 62, 22, 22, '#f8e8b8');
    fillEllipse(P, 373, 56, 5, 4, '#e8d498');
    fillEllipse(P, 388, 70, 4, 3, '#e8d498');
    fillEllipse(P, 385, 52, 2, 2, '#e8d498');
  });

  canvasTex(scene, 'bg_mountains', W, H, (ctx, P) => {
    for (let x = 0; x < W; x++) {
      const t = (x / W) * Math.PI * 2;
      const h1 = 150 + Math.sin(t * 2) * 18 + Math.sin(t * 5 + 1) * 8 + Math.sin(t * 11) * 3;
      P(x, Math.floor(h1), 1, H, '#2a1f45');
      const h2 = 185 + Math.sin(t * 3 + 2) * 14 + Math.sin(t * 7) * 6;
      P(x, Math.floor(h2), 1, H, '#221a3a');
    }
  });

  canvasTex(scene, 'bg_town', W, H, (ctx, P) => {
    const R = rng(9);
    const base = '#170f26';
    const drawHouse = (x, w, top, wins) => {
      P(x, top, w, H - top, base);
      // swallowtail roof
      P(x - 3, top - 3, w + 6, 3, base);
      for (let i = 0; i < 5; i++) {
        P(x - 3 - i, top - 3 - Math.floor(i * i / 4), 2, 2, base);
        P(x + w + 1 + i, top - 3 - Math.floor(i * i / 4), 2, 2, base);
      }
      // windows (pre-rolled so a wrapped copy looks identical)
      wins.forEach(([dx, wy, col]) => P(x + dx, wy, 4, 5, col));
    };
    const rollWindows = (w, top) => {
      const out = [];
      for (let wy = top + 6; wy < H - 30; wy += 12) {
        for (let dx = 4; dx < w - 6; dx += 10) {
          if (R() > 0.55) out.push([dx, wy, R() > 0.3 ? '#f2b04e' : '#e8803a']);
        }
      }
      return out;
    };
    let x = 0;
    while (x < W) {
      const w = 30 + Math.floor(R() * 40);
      const top = 140 + Math.floor(R() * 50);
      const wins = rollWindows(w, top);
      drawHouse(x, w, top, wins);
      if (x + w + 8 > W) drawHouse(x - W, w, top, wins);
      if (x < 8) drawHouse(x + W, w, top, wins);
      x += w + 10 + Math.floor(R() * 20);
    }
    // lantern string
    for (let lx = 0; lx < W; lx++) {
      const ly = 128 + Math.floor(Math.sin((lx / W) * Math.PI * 6) * 6);
      P(lx, ly, 1, 1, '#2a1a20');
      if (lx % 24 === 0) {
        P(lx - 1, ly + 1, 4, 5, '#d8302f');
        P(lx, ly + 2, 1, 2, '#ff8a60');
      }
    }
  });

  canvasTex(scene, 'bg_forest', W, H, (ctx, P) => {
    const R = rng(77);
    const c = '#12101e';
    for (let i = 0; i < 26; i++) {
      const x = Math.floor(R() * W);
      const h = 60 + Math.floor(R() * 70);
      const top = H - h - 30;
      // bamboo / pine silhouettes; branch lengths fixed first so the wrapped copies match
      const lens = [];
      for (let y = top; y < H - 30; y += 9) lens.push(8 + Math.floor(R() * 8));
      for (const ox of [0, -W, W]) {
        P(x + ox, top, 3, H - top, c);
        lens.forEach((len, k) => {
          const y = top + k * 9;
          P(x + ox - len, y, len, 2, c);
          P(x + ox + 3, y + 4, len, 2, c);
        });
      }
    }
    P(0, H - 40, W, 40, c);
  });
}
