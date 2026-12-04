// Level layout: one continuous stage in four zones.
// 廟口 temple plaza → 夜市 night market → 後山墓仔埔 graveyard → 魔神仔 boss arena.
// Coordinates are in tiles (16 px). Row 0 is the top, row 16 the bottom.

export const T = { BRICK_TOP: 0, BRICK: 1, WOOD: 2, ROOF: 3, STONE_TOP: 4, STONE: 5, SLAB: 6, WALL: 7 };
export const SOLID = [T.BRICK_TOP, T.BRICK, T.STONE_TOP, T.STONE, T.SLAB, T.WALL];
export const ONE_WAY = [T.WOOD, T.ROOF];

export const LEVEL_W = 244;
export const LEVEL_H = 17;

export const ZONES = [
  { name: '廟口', from: 0, to: 55 },
  { name: '夜市', from: 56, to: 130 },
  { name: '後山墓仔埔', from: 131, to: 211 },
  { name: '魔神仔的巢', from: 212, to: LEVEL_W },
];

export const ARENA = { left: 212, right: 241, trigger: 215, bossX: 235 };

export function buildLevel() {
  const grid = Array.from({ length: LEVEL_H }, () => new Array(LEVEL_W).fill(-1));
  const objects = [];

  const STYLE = {
    slab: [T.SLAB, T.BRICK],
    brick: [T.BRICK_TOP, T.BRICK],
    stone: [T.STONE_TOP, T.STONE],
  };

  const ground = (x0, x1, top, style) => {
    const [topT, fillT] = STYLE[style];
    for (let x = x0; x <= x1; x++) for (let y = top; y < LEVEL_H; y++) grid[y][x] = y === top ? topT : fillT;
  };
  const block = (x0, x1, y0, y1, style) => {
    const [topT, fillT] = STYLE[style];
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) grid[y][x] = y === y0 ? topT : fillT;
  };
  const plat = (x0, y, w, kind = T.WOOD) => {
    for (let x = x0; x < x0 + w; x++) grid[y][x] = kind;
  };
  const wall = (x, y0, y1) => {
    for (let y = y0; y <= y1; y++) grid[y][x] = T.WALL;
  };
  const o = (type, x, y, extra = {}) => objects.push({ type, x, y, ...extra });
  const coins = (x0, x1, y) => {
    for (let x = x0; x <= x1; x++) o('coin', x, y);
  };

  /* ---------- zone 1: 廟口 temple plaza (tutorial) ---------- */
  wall(0, 0, 13);
  wall(1, 0, 13);
  ground(0, 34, 14, 'slab');
  o('temple', 3, 14);
  o('player', 6, 13);
  o('hint', 5, 13, { text: '← → 移動　Z / 空白鍵 跳躍' });
  o('lantern', 14, 6);
  coins(11, 15, 12);
  block(18, 21, 12, 13, 'slab');
  o('hint', 19, 11, { text: 'X 揮動令旗，驅趕遊魂' });
  o('ghost', 25, 10);
  plat(26, 11, 4);
  coins(26, 29, 9);
  o('lantern', 30, 6);
  o('hint', 31, 13, { text: '跳起來後在空中再按一次跳躍：二段跳' });
  // pit 35-37
  ground(38, 55, 14, 'slab');
  o('hint', 40, 13, { text: 'C 擲出符咒，遠距離收服殭屍' });
  coins(39, 41, 12);
  o('jiangshi', 46, 13);
  o('lantern', 44, 6);
  block(49, 51, 11, 13, 'slab');
  coins(49, 51, 9);
  o('heal', 50, 6);
  o('checkpoint', 53, 13, { text: '點燃香爐，記錄進度' });

  /* ---------- zone 2: 夜市 night market ---------- */
  ground(56, 66, 14, 'brick');
  o('stall', 57, 14);
  o('lantern', 60, 5);
  o('paper', 64, 13);
  // pit 67-71 with a roof ledge
  plat(68, 11, 3, T.ROOF);
  coins(68, 70, 9);
  ground(72, 80, 13, 'brick');
  o('stall', 73, 13);
  o('ghost', 77, 8);
  block(81, 86, 10, 12, 'brick');
  plat(82, 7, 5, T.ROOF);
  coins(82, 86, 5);
  o('lantern', 84, 2);
  o('hint', 85, 9, { text: '前方很寬，用二段跳飛過去' });
  // pit 87-92
  ground(93, 104, 12, 'brick');
  coins(94, 97, 10);
  o('paper', 99, 11);
  o('jiangshi', 103, 11);
  o('stall', 95, 12);
  // pit 105-112 with wooden platforms
  plat(106, 10, 3);
  plat(110, 8, 3);
  coins(106, 108, 8);
  coins(110, 112, 6);
  o('ghost', 109, 5);
  ground(113, 130, 12, 'brick');
  o('heal', 115, 10);
  o('stall', 116, 12);
  o('lantern', 120, 4);
  o('paper', 119, 11);
  o('ghost', 123, 7);
  o('jiangshi', 126, 11);
  coins(121, 124, 10);
  o('checkpoint', 129, 11);

  /* ---------- zone 3: 後山墓仔埔 mountain graveyard ---------- */
  ground(131, 140, 12, 'stone');
  o('hint', 133, 11, { text: '小心鬼火！它沒辦法被打倒' });
  o('grave', 134, 12);
  o('fire', 138, 11);
  block(141, 144, 9, 11, 'stone');
  ground(141, 144, 12, 'stone');
  block(145, 148, 6, 11, 'stone');
  ground(145, 148, 12, 'stone');
  coins(145, 148, 4);
  o('grave', 142, 9);
  // pit 149-154
  ground(155, 162, 13, 'stone');
  o('fire', 157, 12);
  o('fire', 158, 12);
  o('jiangshi', 161, 12);
  o('grave', 156, 13);
  // stepping stones over a long pit 163-176
  block(165, 166, 11, 12, 'stone');
  block(170, 171, 10, 11, 'stone');
  block(174, 175, 11, 12, 'stone');
  coins(165, 166, 9);
  coins(170, 171, 8);
  coins(174, 175, 9);
  o('ghost', 168, 6);
  o('ghost', 173, 5);
  ground(177, 190, 12, 'stone');
  o('grave', 179, 12);
  o('paper', 182, 11);
  o('jiangshi', 186, 11);
  o('grave', 184, 12);
  o('fire', 189, 11);
  block(191, 196, 9, 11, 'stone');
  ground(191, 196, 12, 'stone');
  o('heal', 193, 7);
  coins(192, 195, 7);
  ground(197, 211, 12, 'stone');
  o('ghost', 200, 8);
  o('ghost', 204, 7);
  o('jiangshi', 206, 11);
  o('grave', 202, 12);
  o('checkpoint', 209, 11, { text: '前方就是魔神仔的巢了' });

  /* ---------- zone 4: boss arena ---------- */
  ground(212, LEVEL_W - 1, 14, 'stone');
  wall(LEVEL_W - 1, 0, 13);
  wall(LEVEL_W - 2, 0, 13);
  plat(216, 10, 4);
  plat(225, 7, 4);
  plat(234, 10, 4);
  o('grave', 214, 14);
  o('grave', 238, 14);

  // post-pass: a "top" tile with something solid above it becomes a fill tile
  for (let y = 1; y < LEVEL_H; y++) {
    for (let x = 0; x < LEVEL_W; x++) {
      const above = grid[y - 1][x];
      if (!SOLID.includes(above)) continue;
      if (grid[y][x] === T.BRICK_TOP || grid[y][x] === T.SLAB) grid[y][x] = T.BRICK;
      if (grid[y][x] === T.STONE_TOP) grid[y][x] = T.STONE;
    }
  }

  return { grid, objects };
}
