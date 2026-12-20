// 黃昏的台灣老街
import * as THREE from 'three';
import { toon, flatMat, glowMat, canvasTex, rng } from './gfx.js';
import { Batch, box, cyl, ball, plane, loft, tube, newId, place, tag } from './geo.js';

const FONT = '"Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif';
let R = rng(2024); const pick = (a) => a[R() * a.length | 0];
export const glowTex = (t, k = .95) => toon({ map: t, emissiveMap: t, emissive: new THREE.Color(k, k, k), color: 0x555555 });
const WALL = 6.7, UP = 4.25, FLOOR = 3, U = 5, N = 20, Z0 = 25;
// 可走區域 [x0, x1, z0, z1]:老街、右巷(餐廳後門)、左巷(娃娃機)、盡頭廟埕
const ALLEYS = [{ s: 1, i: 7, z: -12.5, end: 24 }, { s: -1, i: 13, z: -42.5, end: 22 }], END = -75, PLAZA = 12.8, BACK = -95.2;
const ZONES = [[-6.5, 6.5, END - 2, 23.8], [-PLAZA, PLAZA, BACK, END], ...ALLEYS.map(a => a.s > 0 ? [3, a.end, a.z - 2.4, a.z + 2.4] : [-a.end, -3, a.z - 2.4, a.z + 2.4])];
const isOpen = (x, z, r = 0) => ZONES.some(q => x > q[0] + r && x < q[1] - r && z > q[2] + r && z < q[3] - r);

// ---------- 貼圖 ----------
function noise(g, w, h, cols, n, s = 1) {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(R() * w | 0, R() * h | 0, 1 + (R() * s | 0), 1 + (R() * s | 0)); }
}

export const asphalt = () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#5d5683'; g.fillRect(0, 0, w, h);
  noise(g, w, h, ['#564f7b', '#655e8e', '#524a75', '#6a6393'], 2600, 3);
  g.fillStyle = '#544d78'; g.fillRect(30, 60, 74, 120);
  g.strokeStyle = '#463e69'; g.strokeRect(30.5, 60.5, 74, 120);
  for (let k = 0; k < 5; k++) {
    g.beginPath(); let x = R() * w, y = R() * h; g.moveTo(x, y);
    for (let i = 0; i < 9; i++) g.lineTo(x += R() * 18 - 9, y += R() * 18 - 5);
    g.stroke();
  }
}, { repeat: true });

export const floorTile = () => canvasTex(64, 64, (g) => {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const o = (x + y) % 2;
    g.fillStyle = o ? '#c9928f' : '#9c5f7c'; g.fillRect(x * 16, y * 16, 16, 16);
    g.fillStyle = o ? '#dba9a0' : '#ad6f88'; g.fillRect(x * 16 + 1, y * 16 + 1, 14, 2);
    g.fillStyle = '#6f4468'; g.fillRect(x * 16, y * 16 + 15, 16, 1); g.fillRect(x * 16 + 15, y * 16, 1, 16);
  }
}, { repeat: true });

export const WALLS = [['#e9c9a8', '#d3ab90', '#f7dfc0'], ['#e6a7a4', '#c98390', '#f7c2b5'], ['#a9c6b8', '#84a5a3', '#c6dccb'],
  ['#d9d0dc', '#b4a6c4', '#efe8ea'], ['#c97a63', '#a65a58', '#dd9377'], ['#9fb3d6', '#7b8bbb', '#bccbe6']];

// 一層樓 5m x 3m;分顏色圖與發光圖
export function facade(pal, style) {
  const W = 200, H = 120, lit = [R() < .55, R() < .55];
  const draw = (em) => (g) => {
    const f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    f(em ? '#000' : pal[0], 0, 0, W, H);
    if (!em) {
      if (style === 0) {
        for (let y = 0; y < H; y += 5) for (let x = (y / 5 % 2) * 4 - 4; x < W; x += 8) {
          if (R() < .1) f(pal[2], x, y, 7, 4);
          f(pal[1], x, y + 4, 8, 1); f(pal[1], x + 7, y, 1, 5);
        }
      } else if (style === 1) {
        for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) f(R() < .22 ? pal[2] : R() < .2 ? pal[1] : pal[0], x, y, 3, 3);
      } else {
        for (let x = 0; x < W; x += 5) { f(pal[1], x, 0, 2, H); f(pal[2], x + 2, 0, 1, H); }
      }
      for (let i = 0; i < 9; i++) f(pal[1], R() * W | 0, R() * 40 | 0, 1 + (R() * 2 | 0), 15 + R() * 45 | 0);
      f(pal[2], 0, 0, W, 4); f(pal[1], 0, 4, W, 3); f(pal[1], 0, H - 4, W, 4);
    }
    [[16, 22, 74, 66], [110, 22, 74, 66]].forEach(([x, y, w, h], k) => {
      const L = lit[k];
      if (!em) {
        f('#3a2a58', x - 4, y - 4, w + 8, h + 9); f('#f3e3d0', x - 5, y + h + 2, w + 10, 4); f('#cdb7c8', x - 2, y - 2, w + 4, h + 4);
      }
      for (let i = 0; i < 2; i++) {
        const x0 = x + i * (w / 2) + 1, ww = w / 2 - 3;
        if (L) {
          f(em ? '#d98a3c' : '#ffc766', x0, y, ww, h); f(em ? '#f0b258' : '#ffe39c', x0, y, ww, h * .45 | 0);
          f(em ? '#8a4530' : '#e08a58', i ? x0 + ww - 11 : x0, y, 11, h); f(em ? '#a85a38' : '#f0a268', i ? x0 + ww - 8 : x0 + 3, y, 3, h);
        } else if (!em) {
          f('#4d4a8c', x0, y, ww, h);
          for (let q = 0; q < 12; q++) f('#7a6fc0', x0 + 5 + q, y + 26 - q * 2, 6, 2);
          f('#e07ab8', x0, y, ww, 5); f('#39356f', x0, y + h - 12, ww, 12);
        } else f('#000', x0, y, ww, h);
      }
    });
  };
  return toon({ map: canvasTex(W, H, draw(0)), emissiveMap: canvasTex(W, H, draw(1)), emissive: 0xffffff });
}

export function textSign(txt, w, h, bg, fg, opt = {}) {
  const t = canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = opt.border || fg; const b = opt.bw || 3;
    g.fillRect(0, 0, w, b); g.fillRect(0, h - b, w, b); g.fillRect(0, 0, b, h); g.fillRect(w - b, 0, b, h);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const ch = [...txt];
    const put = (s, x, y, fs) => {
      g.font = `900 ${fs}px ${FONT}`;
      if (opt.sh) { g.fillStyle = opt.sh; g.fillText(s, x + 2, y + 2); }
      g.fillStyle = fg; g.fillText(s, x, y);
    };
    if (opt.v) {
      const st = (h - 12) / ch.length, fs = Math.min(w * .82, st * .98);
      ch.forEach((c, i) => put(c, w / 2, 6 + st * (i + .53), fs));
    } else {
      put(txt, w / 2, h * (opt.ss ? .37 : opt.sub ? .42 : .54), Math.min(h * (opt.sub ? .6 : .74), w * .9 / ch.length));
      if (opt.sub) { g.font = `900 ${h * (opt.ss || .2) | 0}px ${FONT}`; g.fillStyle = opt.subc || fg; g.fillText(opt.sub, w / 2, h * (opt.ss ? .79 : .85)); }
    }
  });
  return glowTex(t, opt.k ?? .9);
}

// 店面 5m x 3.3m
export function shopFront(kind) {
  const W = 260, H = 166;
  const t = canvasTex(W, H, (g) => {
    const f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, Math.ceil(w), Math.ceil(h)); };
    const tx = (s, x, y, z, c) => { g.font = `900 ${z}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y); };
    const goods = ['#ff5a6e', '#ffd04a', '#5ad1c8', '#7a8bff', '#ff9b54', '#f4f0e4', '#8be06a', '#ff7fc0'];
    const shelf = (x, y, w, rows, rh) => {
      for (let r = 0; r < rows; r++) {
        f('#6b4a78', x, y + r * rh + rh - 3, w, 3);
        for (let q = x; q < x + w - 5;) {
          const ww = 4 + (R() * 4 | 0), hh = rh * (.4 + R() * .4) | 0;
          f(pick(goods), q, y + (r + 1) * rh - 3 - hh, ww, hh); f('#ffffff', q + 1, y + (r + 1) * rh - 1 - hh, 1, hh * .5);
          q += ww + 1;
        }
      }
    };
    if (kind === 'shutter') {
      f('#8f8bb0', 0, 0, W, H);
      for (let y = 0; y < H; y += 7) { f('#b6b0cc', 0, y, W, 3); f('#645c8c', 0, y + 6, W, 1); }
      f('#4a4270', 0, 0, 8, H); f('#4a4270', W - 8, 0, 8, H); f('#4a4270', 0, H - 8, W, 8);
      tx('正', 92, 88, 54, '#d8486a'); tx('義', 152, 92, 54, '#3a6fd0');
      f('#e8dcc0', 190, 104, 36, 22); tx('出租', 208, 116, 14, '#c02848');
    } else if (kind === 'store') {
      f('#dff7f4', 0, 0, W, H); f('#fffef0', 0, 0, W, 24);
      shelf(8, 32, 84, 5, 23); shelf(168, 32, 84, 5, 23);
      f('#b9e6e6', 96, 24, 68, H); f('#8ccfd8', 128, 24, 4, H); f('#e9fffb', 102, 34, 9, 96); f('#e9fffb', 138, 34, 9, 96);
      f('#2aa36b', 0, 24, W, 4); f('#ff7a2a', 0, 28, W, 2); f('#3b3560', 92, 24, 4, H); f('#3b3560', 164, 24, 4, H);
      f('#fffef0', 98, 140, 64, 16); tx('歡迎光臨', 130, 148, 14, '#e05030'); f('#3b3560', 0, H - 8, W, 8);
    } else if (kind === 'tea') {
      f('#ffe7a0', 0, 0, W, H);
      for (let i = 0; i < 4; i++) {
        f(i % 2 ? '#58c9a8' : '#ff8a5a', 8 + i * 62, 10, 56, 50); f('#fff8e0', 12 + i * 62, 14, 48, 42);
        for (let r = 0; r < 4; r++) { f('#7b5070', 16 + i * 62, 24 + r * 8, 24, 2); f('#e0405a', 46 + i * 62, 24 + r * 8, 9, 2); }
      }
      f('#c86a4a', 0, 64, W, 5);
      for (let i = 0; i < 7; i++) { const x = 16 + i * 34; f('#8a5a48', x, 82, 16, 24); f('#e8b878', x + 1, 80, 14, 15); f('#ffffff', x - 1, 78, 18, 3); f('#ff5a8a', x + 9, 68, 3, 11); }
      f('#2fa08a', 0, 106, W, 60); f('#57c9ac', 0, 106, W, 5); tx('珍奶半糖少冰', 130, 138, 30, '#fff2c0');
    } else if (kind === 'noodle') {
      f('#b85a3c', 0, 0, W, H); f('#ffcf7a', 0, 0, W, 34);
      for (let i = 0; i < 6; i++) { f('#d8283c', 10 + i * 42, 6, 34, 44); tx([...'牛肉麵滷肉飯'][i], 27 + i * 42, 28, 28, '#ffe9a8'); }
      f('#f0a860', 0, 56, W, 54);
      for (let i = 0; i < 5; i++) { f('#7a3030', 18 + i * 50, 80, 34, 6); f('#a84838', 22 + i * 50, 86, 26, 24); }
      f('#dfe4ee', 0, 108, W, 58); f('#ffffff', 0, 108, W, 5);
      for (let x = 0; x < W; x += 26) f('#a9b2ca', x, 113, 2, 53);
      for (let i = 0; i < 3; i++) { f('#8891b0', 30 + i * 80, 92, 44, 16); f('#fff2d8', 34 + i * 80, 88, 36, 6); }
    } else if (kind === 'temple') {
      f('#7a1f38', 0, 0, W, H); f('#ffb54a', 0, 0, W, 8);
      for (let i = 0; i < 5; i++) { f('#d02f42', 12 + i * 50, 16, 36, 92); f('#ff6a52', 14 + i * 50, 18, 5, 88); f('#ffd35a', 18 + i * 50, 26, 24, 36); tx([...'平安發大財'][i], 30 + i * 50, 45, 22, '#a81e34'); }
      f('#4a1636', 0, 114, W, 52);
      for (let i = 0; i < 12; i++) f(pick(['#ffd35a', '#ff8f4a', '#ffe9a0']), 8 + i * 21, 96 + R() * 8, 15, 22);
      f('#c23b3a', 0, 116, W, 5);
    } else if (kind === 'barber') {
      f('#cfe9f2', 0, 0, W, H); f('#f7fbf4', 12, 14, 100, 118); f('#8fc4da', 18, 20, 88, 70); f('#d4f0f6', 24, 24, 18, 60); f('#e0506a', 40, 92, 44, 30);
      f('#3b3560', 120, 10, 7, H); f('#7ab2cc', 136, 14, 110, 152); f('#bfe4ee', 144, 22, 94, 136);
      tx('剪髮', 190, 64, 34, '#d83a5a'); tx('一五〇', 190, 100, 26, '#3a4fb0'); f('#3b3560', 0, H - 8, W, 8); f('#ff8aa0', 0, 0, W, 8);
    } else {
      f('#5c4468', 0, 0, W, H); shelf(6, 10, 160, 5, 26); f('#ffd27a', 178, 8, 74, 60); tx('五金', 215, 38, 32, '#b0304a');
      for (let i = 0; i < 5; i++) f(pick(goods), 182 + i * 14, 80, 11, 70);
      f('#39294e', 0, 142, W, 24); for (let i = 0; i < 8; i++) f(pick(goods), 8 + i * 21, 136, 17, 24);
    }
  });
  return glowTex(t, kind === 'shutter' ? .12 : .72);
}

export function decal(w, h, draw) { const m = toon({ map: canvasTex(w, h, draw, { snap: 1 }), alphaTest: .5 }); m.userData.noCast = true; return m; }

// ---------- 機車 ----------
export function scooter(col) {
  const id = newId(), dk = 0x2b2547, g = [];
  for (const z of [-.58, .58]) g.push(cyl(.24, .24, .11, dk, 0, .24, z, 0, 0, Math.PI / 2, newId(), 14), cyl(.12, .12, .13, 0xc9c6dc, 0, .24, z, 0, 0, Math.PI / 2, undefined, 10));
  g.push(box(.3, .09, .6, dk, 0, .31, .1, 0, 0, 0, id));
  g.push(place(loft([[0, .17, .05], [.3, .21, .09, 0, -.02], [.55, .17, .09, 0, -.05], [.72, .1, .07, 0, -.08]], col), 0, .33, .52, -.1));
  g.push(place(loft([[-.4, .07, .09], [-.2, .15, .17], [.15, .18, .19], [.4, .14, .14]], col), 0, .56, -.33, Math.PI / 2));
  g.push(place(loft([[-.42, .1, .05], [-.1, .15, .07], [.3, .14, .06], [.42, .06, .04]], 0x3a2f58), 0, .79, -.3, Math.PI / 2));
  g.push(tube([0, .95, .42], [0, 1.06, .38], .05, dk, id), tube([-.3, 1.08, .34], [.3, 1.08, .34], .028, dk, id));
  g.push(ball(.11, .09, .08, col, 0, 1.04, .42), ball(.07, .06, .04, 0xfff3c4, 0, 1.03, .49));
  for (const s of [-1, 1]) g.push(tube([s * .2, 1.08, .34], [s * .27, 1.27, .3], .012, dk, id), box(.11, .08, .025, 0x8fd0e8, s * .28, 1.3, .3));
  g.push(box(.2, .11, .02, 0xf6f2e8, 0, .56, -.78, .2), ball(.09, .05, .03, 0xff3b4e, 0, .72, -.73), tube([.15, .28, -.3], [.17, .33, -.8], .045, 0xa9a6c4));
  return g;
}

export function buildCity(scene) {
  R = rng(2024);
  const B = new Batch(), col = [];
  const F = (...g) => B.add(flatMat, ...g), G = (...g) => B.add(glowMat, ...g);
  const solid = (x, z, w, d) => col.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);

  // ---------- 路面 ----------
  const road = plane(60, 170, 0, 0, -45, -Math.PI / 2);
  { const u = road.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 12, u.getY(i) * 34); }
  B.add(toon({ map: asphalt() }), road);
  const flat = (m, w, h, x, z, y = .012) => B.add(m, place(plane(w, h, 0, 0, 0, -Math.PI / 2), x, y, z));
  const white = toon({ color: 0xf4ecdf }), red = toon({ color: 0xe8364e });
  white.userData.noCast = red.userData.noCast = true;
  for (let z = 14; z > -72; z -= 5) flat(white, .13, 2.4, 0, z);
  for (const s of [-1, 1]) { flat(red, .12, 99, s * 2.9, -25); flat(white, .07, 99, s * 2.72, -25); }
  for (let i = 0; i < 9; i++) flat(white, .5, 3, -3.6 + i * .9, -14.5, .016);
  flat(decal(128, 220, (g) => {
    g.fillStyle = '#f4ecdf'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 124px ${FONT}`;
    g.save(); g.scale(1, 1.7); g.fillText('慢', 64, 66); g.restore();
    for (let i = 0; i < 420; i++) g.clearRect(R() * 128 | 0, R() * 220 | 0, 2, 2);
  }), 1.7, 3, 1.45, -5.5, .02);
  for (const [x, z] of [[-1.4, -2], [1.2, -20], [-.9, -31]]) F(cyl(.42, .42, .02, 0x3d3560, x, .012, z, 0, 0, 0, 0, 18), cyl(.34, .34, .02, 0x7d759e, x, .016, z, 0, 0, 0, 0, 18));

  // ---------- 騎樓與樓房 ----------
  const tileM = toon({ map: floorTile() });
  const facades = WALLS.flatMap((p, i) => [facade(p, i % 3), facade(p, i % 3)]);
  const shops = [
    ['noodle', '跪地牛肉麵', '#b5172e', '#ffe36a', '哭著也要吃完'], ['tea', '龜速手搖飲', '#118a74', '#fff3b8', '水量加大免費'],
    ['store', '正義便利店', '#f2fbf4', '#16955a', '二十四小時不打烊'], ['barber', '阿龜理髮廳', '#253a9c', '#ffd9ea', ''],
    ['shutter', '吉屋出租', '#ded2b8', '#c32645', ''], ['hardware', '不二心五金行', '#ffc21f', '#c01f3c', '水管 接頭 批發'],
    ['temple', '福氣香舖', '#8e1330', '#ffcf4f', '金紙 香 蠟燭'], ['tea', '好喝到哭', '#ff5a8c', '#fff6cf', '芋圓仙草豆花'],
    ['noodle', '阿嬤滷肉飯', '#e8641b', '#fff5cc', '祖傳五十年'],
  ].map(([k, n, bg, fg, sub]) => ({ front: shopFront(k), sign: textSign(n, 220, 56, bg, fg, { sub, sh: '#00000055' }) }));
  const vs = [['冷氣維修', '#1f58c8', '#fff'], ['當舖', '#e3203c', '#ffe86a'], ['補習班', '#ffd21f', '#c81e3a'], ['歡唱', '#6a1fb8', '#7dfcff'],
    ['中藥行', '#0f7c50', '#fff0b0'], ['牙醫', '#f6fbff', '#1b7fd0'], ['旅社', '#e0307e', '#fff6d0'], ['檳榔', '#12b870', '#fffbd0'],
    ['命理', '#54148a', '#ffd24a'], ['眼鏡行', '#ffffff', '#e02848'], ['宵夜', '#ff7a1a', '#fff8d8'], ['電器行', '#ffe53a', '#1b3fb0'],
  ].map(([t, b, f]) => ({ n: [...t].length, m: textSign(t, 56, 24 + [...t].length * 44, b, f, { v: 1, bw: 4, sh: '#00000044' }) }));
  const grid = decal(100, 60, (g) => {
    g.fillStyle = '#e9e2f0';
    for (let x = 0; x < 100; x += 8) g.fillRect(x, 0, 2, 60);
    for (let y = 0; y < 60; y += 14) g.fillRect(0, y, 100, 2);
    g.fillRect(98, 0, 2, 60); g.fillRect(0, 58, 100, 2);
    g.strokeStyle = '#e9e2f0'; g.lineWidth = 2;
    for (let x = 15; x < 100; x += 25) { g.beginPath(); g.arc(x, 29, 8, 0, 7); g.stroke(); }
  });

  let si = 0, vi = 0;
  for (const s of [-1, 1]) {
    const walk = plane(3.1, N * U, 0, 0, 0, -Math.PI / 2);
    { const u = walk.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2.2, u.getY(i) * 78); }
    B.add(tileM, place(walk, s * 5.5, .16, Z0 - N * U / 2));
    F(box(.18, .16, N * U, 0xd9c7d4, s * 4.02, .08, Z0 - N * U / 2));
    for (let i = 0; i < N; i++) {
      const z = Z0 - i * U - U / 2, pz = z + U / 2, face = -s * Math.PI / 2;
      const sh = shops[(si += s > 0 ? 4 : 5) % shops.length], wi = (i * 5 + (s > 0 ? 3 : 0)) % facades.length, wall = facades[wi], pal = WALLS[wi >> 1];
      const gap = ALLEYS.some(a => a.s === s && a.i === i);
      if (gap) { F(box(.5, 3.3, .42, pal[0], s * 4.5, 1.8, pz), box(.54, .5, .46, pal[1], s * 4.5, .4, pz)); solid(s * 4.5, pz, .5, .42); continue; }
      B.add(sh.front, plane(U, 3.3, s * WALL, 1.8, z, 0, face));
      F(box(.5, 3.3, .42, pal[0], s * 4.5, 1.8, pz), box(.54, .5, .46, pal[1], s * 4.5, .4, pz), box(2.5, .12, U, 0xb59bc0, s * 5.5, 3.42, z));
      solid(s * 4.5, pz, .5, .42);
      G(box(.5, .05, 1.3, 0xfff0c8, s * 5.5, 3.33, z, 0, 0, 0, 0));
      B.add(sh.sign, plane(U - .35, 1.12, s * 4.08, 3.98, z, 0, face));
      F(box(.14, 1.22, U - .22, 0x40305f, s * 4.17, 3.98, z));
      const fl = 2 + (R() * 2.6 | 0), top = 4.6 + fl * FLOOR, big = newId();
      F(box(6, fl * FLOOR + 1.2, U - .02, pal[1], s * (UP + 3.03), 3.4 + (fl * FLOOR + 1.2) / 2, z, 0, 0, 0, big));
      for (let k = 0; k < fl; k++) {
        const y = 4.6 + k * FLOOR + FLOOR / 2;
        B.add(wall, plane(U, FLOOR, s * UP, y, z, 0, face, 0, big));
        for (const q of [-1, 1]) {
          const wz = z + q * 1.18, r = R();
          if (r < .34) { // 鐵窗花+盆栽
            const id = newId();
            B.add(grid, plane(2, 1.5, s * (UP - .5), y + .1, wz, 0, face, 0, id), plane(.5, 1.5, s * (UP - .25), y + .1, wz + 1, 0, 0, 0, id));
            F(box(.55, .07, 2.05, 0x8d82ab, s * (UP - .27), y - .68, wz), box(.62, .07, 2.15, pick([0x3fae9c, 0xd8566a, 0x5e78c8]), s * (UP - .3), y + .9, wz, 0, 0, s * .12));
            for (let n = 0; n < 3; n++) if (R() < .75) {
              const z2 = wz - .65 + n * .6;
              F(cyl(.12, .09, .18, 0xc8643e, s * (UP - .28), y - .55, z2, 0, 0, 0, undefined, 8), ball(.18, .17, .18, pick([0x3f9a5a, 0x5cb85a, 0x2e7f62]), s * (UP - .28), y - .34, z2, undefined, 7));
            }
          } else if (r < .62) F(box(.85, .06, 2.1, pick([0xe25468, 0x38a893, 0xf0a13c, 0x4e6cc8]), s * (UP - .38), y + .82, wz, 0, 0, s * .34));
        }
        if (R() < .55) { // 冷氣
          const az = z + pick([0, 2.1, -2.1]);
          F(box(.5, .55, .75, 0xdcd8e6, s * (UP - .26), y - .95, az), cyl(.2, .2, .03, 0x4b4470, s * (UP - .52), y - .95, az, 0, 0, Math.PI / 2), box(.5, .05, .8, 0x6b5f8e, s * (UP - .26), y - 1.25, az));
        }
      }
      F(box(.35, .5, U, pal[2], s * (UP + .05), top + .2, z), tube([s * (UP - .06), 4.7, z + 2.36], [s * (UP - .06), top, z + 2.36], .05, 0x9a7fa4));
      // 屋頂:水塔、鐵皮加蓋、天線
      const r = R();
      if (r < .55) {
        const tx = s * (UP + 1.4), tz = z + (R() - .5) * 2;
        F(place(loft([[0, .55, .55], [1.1, .6, .6], [1.35, .45, .45], [1.5, .12, .12]], 0xd4d3ea, undefined, 14), tx, top + 1, tz));
        for (const [a, b] of [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]]) F(tube([tx + a, top, tz + b], [tx + a, top + 1, tz + b], .04, 0x584b7c));
        for (const yy of [.35, .75]) F(cyl(.6, .6, .04, 0x9a95c0, tx, top + 1 + yy, tz, 0, 0, 0, undefined, 14));
      } else if (r < .85) F(box(3, 1.9, 4, pick([0x4fa39a, 0xc0607a, 0x5f7fc0]), s * (UP + 2), top + 1.1, z), box(3.6, .12, 4.6, pick([0xe05a5a, 0x3c8f86, 0x6a86cf]), s * (UP + 1.9), top + 2.2, z, 0, 0, s * .12));
      const ax = s * (UP + 1);
      F(tube([ax, top, z + 1.8], [ax, top + 2.8, z + 1.8], .025, 0x43376a), tube([ax - .5, top + 2.6, z + 1.8], [ax + .5, top + 2.6, z + 1.8], .02, 0x43376a), tube([ax - .35, top + 2.3, z + 1.8], [ax + .35, top + 2.3, z + 1.8], .02, 0x43376a));
      // 直立招牌
      const add = (y, dz) => {
        const v = vs[(vi += 5) % vs.length], h = .35 + v.n * .78, w = .95, cx = s * (UP - .72), zz = z + dz, yy = y + h / 2, id = newId();
        F(box(w + .1, h + .1, .2, 0x2e2450, cx, yy, zz, 0, 0, 0, id));
        B.add(v.m, plane(w, h, cx, yy, zz + .105, 0, 0, 0, id), plane(w, h, cx, yy, zz - .105, 0, Math.PI, 0, id));
        for (const q of [-1, 1]) F(tube([s * UP, yy + q * h / 3, zz], [cx, yy + q * h / 3, zz], .03, 0x4b4470));
      };
      if (R() < .85) add(4.9 + R() * .8, 2.3);
      if (fl > 2 && R() < .6) add(8.4 + R(), -1.6);
    }
  }
  for (const s of [-1, 1]) { F(box(.5, 3.3, .42, 0xe9c9a8, s * 4.5, 1.8, END)); solid(s * 4.5, END, .5, .42); }
  backAlleys(); plaza();
  // 起點後方的橫街
  for (let i = -3; i < 3; i++) for (let k = 0; k < 4; k++) B.add(facades[(i + 9) % facades.length], plane(U, FLOOR, i * U + 2.5, 1.5 + k * FLOOR, 24, 0, Math.PI));

  // ---------- 機車陣 ----------
  const cols = [0xe8394f, 0x2f8fe0, 0xf6f0e4, 0xffb52e, 0x2fb094, 0x4a3f78, 0xff7fb2];
  const park = (s, z, n) => {
    for (let i = 0; i < n; i++) { const a = -s * Math.PI / 2 + s * .22 + (R() - .5) * .12; for (const g of scooter(pick(cols))) F(place(g, s * 3.42, 0, z - i * .78, 0, a)); }
    solid(s * 3.42, z - (n - 1) * .39, 1.5, n * .78);
  };
  park(1, 1.5, 5); park(-1, -6.5, 4); park(1, -19, 5); park(-1, -19, 5); park(1, -33, 4); park(-1, 9, 4); park(-1, -54, 4); park(1, -62, 4);
  taxi(3.15, -40.5); teaTable(2.9, -52.4);

  // ---------- 電線桿與電線 ----------
  const PZ = [8, -16.5, -34, -52, -70];
  PZ.forEach((z, i) => {
    const x = -3.85;
    F(cyl(.12, .17, 10, 0xa596ad, x, 5, z), box(1.9, .1, .1, 0x5a4b7c, x + .2, 9.2, z), box(1.5, .1, .1, 0x5a4b7c, x + .2, 8.5, z), cyl(.26, .26, .8, 0x8d93b8, x + .42, 7.3, z), cyl(.28, .28, .08, 0x5a5f8c, x + .42, 7.72, z));
    solid(x, z, .35, .35);
    for (let k = 0; k < 4; k++) F(cyl(.172, .176, .14, k % 2 ? 0xffc53a : 0x2b2547, x, .7 + k * .14, z, 0, 0, 0, 7));
    F(tube([x, 6.2, z], [x + 1.5, 6.6, z], .04, 0x5a4b7c), box(.6, .1, .24, 0x4b4470, x + 1.6, 6.62, z)); G(box(.5, .05, .18, 0xfff2b0, x + 1.6, 6.55, z, 0, 0, 0, 0));
    const n = PZ[i + 1];
    if (n !== undefined) for (const [dx, y] of [[-.6, 9.3], [.2, 9.3], [1.05, 9.3], [-.4, 8.6], [.8, 8.6]]) for (let k = 0; k < 8; k++) {
      const f = (t) => [x + dx, y - 3.2 * t * (1 - t), z + (n - z) * t];
      F(tube(f(k / 8), f((k + 1) / 8), .017, 0x2b2250, 5));
    }
  });

  // ---------- 跨街燈籠 ----------
  for (const z of [3.5, -8.5, -17, -38]) for (let k = 0; k < 14; k++) {
    const f = (t) => [-4.1 + 8.2 * t, 6.5 - 3.4 * t * (1 - t), z];
    F(tube(f(k / 14), f((k + 1) / 14), .015, 0x3a2350, 5));
    if (k % 2 === 0) continue;
    const [x, y] = f(k / 14);
    G(place(loft([[-.24, .1, .1, 0, 0, 0xc01836], [-.16, .22, .22, 0, 0, 0xe02a3c], [0, .27, .27, 0, 0, 0xff5a44], [.16, .22, .22, 0, 0, 0xe02a3c], [.24, .1, .1, 0, 0, 0xc01836]], 0xff4040, undefined, 10), x, y - .36, z));
    F(cyl(.11, .11, .06, 0xffcf4a, x, y - .1, z), cyl(.11, .11, .06, 0xffcf4a, x, y - .62, z), tube([x, y - .65, z], [x, y - .95, z], .025, 0xffcf4a));
  }

  // ---------- 老街牌樓 ----------
  const A = -27, rc = 0xd2283c;
  for (const x of [-3.6, 3.6]) {
    F(cyl(.3, .32, 6.4, rc, x, 3.4, A, 0, 0, 0, undefined, 16), cyl(.45, .55, .5, 0xd8cfe0, x, .25, A, 0, 0, 0, undefined, 16), cyl(.34, .34, .18, 0xffc53a, x, .62, A, 0, 0, 0, undefined, 16), cyl(.34, .34, .18, 0xffc53a, x, 5.9, A, 0, 0, 0, undefined, 16));
    solid(x, A, .9, .9);
  }
  F(box(8.4, .5, .5, rc, 0, 6.1, A), box(8.8, .28, .66, 0x1f7f86, 0, 6.5, A), box(8.4, .16, .7, 0xffc53a, 0, 6.72, A), box(6.2, .4, .42, 0x2a5fb0, 0, 5.3, A));
  for (let i = -5; i <= 5; i++) F(box(.3, .3, .5, i % 2 ? 0xffc53a : 0x2fa08a, i * .76, 6.98, A), box(.34, .22, .46, i % 2 ? 0x2fa08a : 0xe84a4a, i * .55, 5.3, A));
  const roofM = toon({ side: THREE.DoubleSide, map: canvasTex(16, 16, (g) => {
    const f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    f('#f08a2c', 0, 0, 16, 16); f('#ffb84a', 2, 0, 4, 16); f('#b84a2c', 11, 0, 5, 16); f('#8c3038', 0, 14, 16, 2);
  }, { repeat: true }) });
  const roof = (y, w, d, h, lift, A = -27) => {
    const p = [], uv = [], ix = [], nx = 28, nv = 6, up = (u) => Math.pow(Math.abs(u), 3.2) * lift;
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nx * 2 - 1, v = j / nv * 2 - 1;
      p.push(u * w / 2, y + h * Math.pow(1 - Math.abs(v), 1.4) + up(u), A + v * d / 2); uv.push(i / nx * w * 2.4, Math.abs(v) * 3);
    }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    B.add(roofM, tag(g));
    for (let i = 0; i < nx; i++) {
      const f = (u) => [u * w / 2, y + h + .06 + up(u), A], a = f(i / nx * 2 - 1), b = f((i + 1) / nx * 2 - 1);
      F(tube(a, b, .11, 0xffb52e, 11), tube([a[0], a[1] - h, A + d / 2], [b[0], b[1] - h, A + d / 2], .07, 0xffcf5a, 12));
    }
    for (const q of [-1, 1]) F(place(loft([[0, .12, .12], [.5, .09, .09, q * .18], [.95, .03, .03, q * .5]], 0x2fb0a0), q * w / 2, y + h + lift, A));
  };
  roof(7.1, 9.6, 2.3, .9, .9); F(box(4.4, 1.5, .4, rc, 0, 8.7, A)); roof(9.4, 5.8, 2, .8, .8);
  B.add(textSign('正義老街', 256, 72, '#173a8c', '#ffd75a', { border: '#ffc53a', bw: 5, sh: '#0008' }), plane(4, 1.15, 0, 8.65, A + .23));
  F(ball(.22, .22, .22, 0xff5a3c, 0, 10.6, A));

  // ---------- 公車站、標示 ----------
  const [bx, bz] = [-3.75, -1.6];
  F(tube([bx, 0, bz], [bx, 2.9, bz], .045, 0x3a3364), cyl(.2, .22, .1, 0x3a3364, bx, .05, bz), box(.66, 1.04, .05, 0x1d4fa0, bx, 2.35, bz));
  B.add(textSign('公車站', 72, 120, '#f8f4ea', '#1d62c4', { v: 1, bw: 5 }), plane(.62, 1, bx, 2.35, bz + .035));
  const icon = (g, bg, txt, ban) => {
    const f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    f(bg, 0, 0, 96, 128); f('#fffaf0', 5, 5, 86, 85);
    g.font = `900 24px ${FONT}`; g.textAlign = 'center'; g.fillText(txt, 48, 118);
    f('#3a2f50', 22, 46, 42, 10); f('#ff7a2c', 64, 46, 9, 10); f('#9a90b0', 66, 30, 4, 12); f('#9a90b0', 70, 20, 4, 12);
    if (ban) { g.strokeStyle = '#e31f3a'; g.lineWidth = 8; g.beginPath(); g.arc(48, 47, 35, 0, 7); g.moveTo(23, 22); g.lineTo(73, 72); g.stroke(); }
  };
  const noSmoke = glowTex(canvasTex(96, 128, (g) => icon(g, '#e31f3a', '禁止吸菸', true)), .75);
  const okSmoke = glowTex(canvasTex(96, 128, (g) => icon(g, '#1c8a5c', '吸菸區', false)), .75);
  const board = (x, z, m, ry, bg) => {
    F(place(box(.74, 1, .05, bg, 0, 1.45, 0), x, 0, z, 0, ry), tube([x, 0, z], [x, 1.1, z], .035, 0x5a5080), cyl(.2, .24, .07, 0x5a5080, x, .04, z));
    B.add(m, place(plane(.68, .92, 0, 1.45, .03), x, 0, z, 0, ry));
  };
  board(-2.95, -1.9, noSmoke, .25, 0xc01f38); board(3.7, -11.4, noSmoke, -.3, 0xc01f38); board(3.85, -9.5, okSmoke, -.15, 0x0f5c3e);
  flat(decal(128, 128, (g) => { g.fillStyle = '#ffd23a'; g.fillRect(0, 0, 128, 128); g.clearRect(7, 7, 114, 114); g.font = `900 36px ${FONT}`; g.textAlign = 'center'; g.fillText('吸菸區', 64, 112); }), 2.2, 2.2, 3.1, -8.2, .022);
  F(cyl(.16, .16, .75, 0xb9b4cc, 3.95, .38, -7.9), cyl(.18, .18, .05, 0x4b4470, 3.95, .77, -7.9));

  // ---------- 香案 ----------
  const [tx, tz] = [-3.2, -12.4];
  F(box(1.5, .08, .8, 0xd12c40, tx, .85, tz), box(1.44, .5, .03, 0xf0b63a, tx, .58, tz + .4), box(1.3, .34, .04, 0xd12c40, tx, .58, tz + .41));
  for (const a of [-.65, .65]) for (const b of [-.32, .32]) F(box(.07, .85, .07, 0x8a1c38, tx + a, .42, tz + b));
  solid(tx, tz, 1.6, .9);
  F(place(loft([[0, .1, .1], [.06, .17, .17], [.18, .19, .19], [.22, .21, .21]], 0xe2a83c), tx, .89, tz));
  for (const a of [-.05, 0, .05]) { F(tube([tx + a, 1.05, tz], [tx + a * 1.6, 1.42, tz], .012, 0xb8264a)); G(box(.03, .03, .03, 0xff8a3c, tx + a * 1.6, 1.43, tz, 0, 0, 0, 0)); }
  for (let i = 0; i < 3; i++) F(ball(.1, .1, .1, 0xff8f2e, tx + .5 - (i % 2) * .18, .98 + (i > 1 ? .14 : 0), tz + .05), ball(.09, .09, .09, 0xe8394f, tx - .5 + (i % 2) * .18, .98 + (i > 1 ? .13 : 0), tz + .05));

  // ---------- 街道雜物 ----------
  const hy = [3.6, -3.4];
  F(place(loft([[0, .2, .2], [.08, .2, .2], [.1, .13, .13], [.55, .13, .13], [.58, .18, .18], [.64, .17, .17], [.78, .08, .08], [.84, .05, .05]], 0xf03a48, undefined, 14), hy[0], 0, hy[1]),
    cyl(.07, .07, .42, 0xffd04a, hy[0], .42, hy[1], 0, 0, Math.PI / 2), cyl(.08, .08, .3, 0xffd04a, hy[0], .42, hy[1], Math.PI / 2));
  solid(hy[0], hy[1], .4, .4);
  for (const [x, z] of [[-2.3, -14], [-2.5, -15.2], [2.5, -23.5], [-2.6, 5]]) F(cyl(.04, .2, .62, 0xff6a2c, x, .34, z), cyl(.1, .135, .13, 0xfff4e4, x, .4, z), box(.46, .05, .46, 0xff6a2c, x, .03, z));
  for (const s of [-1, 1]) for (let z = 18; z > -73; z -= 5) {
    const zz = z + (R() - .5) * 2, x = s * 4.45, r = R(); if (ALLEYS.some(a => a.s === s && Math.abs(zz - a.z) < 3)) continue;
    if (r < .5) {
      F(cyl(.22, .16, .34, pick([0xc8643e, 0x3f7fb8, 0xd8c8b0]), x, .33, zz));
      for (let k = 0; k < 6; k++) F(ball(.15 + R() * .08, .19 + R() * .14, .15 + R() * .08, pick([0x3f9a5a, 0x58b45c, 0x2d7a60, 0x84cc5c]), x + (R() - .5) * .28, .62 + R() * .42, zz + (R() - .5) * .28, undefined, 7));
      solid(x, zz, .4, .4);
    } else if (r < .72) F(box(.44, .36, .4, 0xd09a62, x, .34, zz, 0, R()), box(.36, .3, .34, 0xe0b27a, x, .67, zz, 0, R()));
    else {
      for (const a of [-.14, .14]) for (const b of [-.14, .14]) F(tube([x + a * 1.2, .16, zz + b * 1.2], [x + a, .6, zz + b], .025, 0xe8394f));
      F(cyl(.21, .21, .05, 0xff4f5e, x, .62, zz));
    }
  }

  temple();
  B.build(scene);
  return { col, isOpen };

  // ---------- 兩條後巷 ----------
  function backAlleys() {
    const back = shopFront('shutter');
    for (const { s, z, end } of ALLEYS) {
      const L = end - WALL, n = Math.ceil(L / U);
      for (const q of [-1, 1]) for (let k = 0; k < n; k++) {
        const x = s * (WALL + U * (k + .5)), wz = z + q * 2.45, ry = q > 0 ? Math.PI : 0, m = facades[(k * 3 + (q > 0 ? 2 : 7) + (s > 0 ? 0 : 5)) % facades.length];
        B.add(k % 2 ? back : facades[(k + 4) % facades.length], plane(U, 3.4, x, 1.7, wz, 0, ry));
        for (let y = 0; y < 3; y++) B.add(m, plane(U, FLOOR, x, 4.9 + y * FLOOR, wz, 0, ry));
        F(box(U, .22, .3, 0xb59bc0, x, 3.42, wz - q * .1));
        const ax = x + (R() - .5) * 2; F(box(.8, .55, .5, 0xdcd8e6, ax, 4.3, wz - q * .28), cyl(.2, .2, .03, 0x4b4470, ax, 4.3, wz - q * .54, Math.PI / 2), tube([ax + 1.2, 0, wz - q * .12], [ax + 1.2, 9, wz - q * .12], .06, 0x9a7fa4));
        if (k % 2 === 0) { F(box(.3, .1, .5, 0x4b4470, x, 3.15, wz - q * .3)); G(box(.24, .05, .4, 0xfff2b0, x, 3.08, wz - q * .3, 0, 0, 0, 0)); }
      }
      for (let y = 0; y < 4; y++) B.add(facades[(y + 3) % facades.length], plane(U, y ? FLOOR : 3.4, s * end, y ? 1.9 + y * FLOOR : 1.7, z, 0, -s * Math.PI / 2));
      for (let k = 0; k < 4; k++) F(tube([s * (9 + k * 3.4), 5.6 + (k % 2) * .5, z - 2.4], [s * (9.6 + k * 3.4), 5.5, z + 2.4], .02, 0x2b2250)); // 曬衣繩與衣服
      for (let k = 0; k < 5; k++) F(box(.6, .75, .04, pick([0xe8394f, 0x5ad1c8, 0xffd04a, 0xf4f0e4, 0x7a8bff]), s * (9.2 + (k % 2) * 3.4), 5.15, z - 1.6 + k * .8, 0, Math.PI / 2));
    }
    { // 右巷:餐廳後門
      const z = -12.5; B.add(textSign('跪地牛肉麵 後門', 200, 44, '#b5172e', '#ffe36a'), plane(3, .66, 13.2, 2.75, z - 2.38));
      for (let k = 0; k < 3; k++) F(place(loft([[0, .19, .19], [.75, .19, .19], [.85, .12, .12], [.95, .12, .12]], 0x8fa4c8, undefined, 12), 10.4 + k * .46, 0, z - 2.05));
      F(box(1.1, 1, .8, 0x2fa08a, 18.6, .5, z + 1.9), box(1.16, .08, .86, 0x237a72, 18.6, 1.04, z + 1.9)); solid(18.6, z + 1.9, 1.2, .9);
      for (let k = 0; k < 4; k++) F(ball(.3, .26, .28, 0x3a3364, 17.2 - (k % 3) * .42, .24 + (k > 2 ? .3 : 0), z + 2));
      for (let k = 0; k < 3; k++) F(box(.5, .34, .4, pick([0xe8394f, 0x3f7fb8, 0xffc53a]), 8.6, .18 + k * .35, z + 2));
      solid(10.9, z - 2.05, 1.5, .45); solid(8.6, z + 2, .6, .5);
    }
    { // 左巷:夾娃娃機
      const z = -42.5, scr = ['#ff5fa2', '#5ad1ff', '#ffd04a', '#8be06a'].map((c, i) => glowTex(canvasTex(48, 64, (g) => { g.fillStyle = '#20183e'; g.fillRect(0, 0, 48, 64); g.fillStyle = c; g.fillRect(0, 0, 48, 10); g.fillStyle = '#e8fbff'; g.fillRect(3, 12, 42, 50); for (let k = 0; k < 16; k++) { g.fillStyle = ['#ff8ac0', '#ffd04a', '#7a8bff', '#8be06a', '#ff9b54'][(k + i) % 5]; g.fillRect(4 + (k % 5) * 8, 54 - (k / 5 | 0) * 8, 7, 7); } g.fillStyle = '#6a6393'; g.fillRect(23, 12, 2, 12); g.fillRect(19, 24, 10, 2); }), .85));
      for (let k = 0; k < 4; k++) { const x = -10.2 - k * 1.15; F(box(1, 2, .8, [0xe0307e, 0x2f8fe0, 0xffb52e, 0x2fb094][k], x, 1, z - 1.98)); B.add(scr[k], plane(.86, 1.15, x, 1.32, z - 1.57)); F(box(.86, .12, .2, 0xf6f0e4, x, .68, z - 1.5), ball(.05, .05, .05, 0xff3b4e, x - .2, .78, z - 1.48)); }
      solid(-11.95, z - 1.98, 4.6, .85); B.add(textSign('夾娃娃 保證取物', 200, 44, '#6a1fb8', '#7dfcff'), plane(3.6, .8, -11.9, 2.65, z - 2.36));
      for (let k = 0; k < 2; k++) { F(box(.55, .36, .5, 0xd09a62, -18 - k * .5, .18 + k * .36, z + 1.9)); } solid(-18.3, z + 1.9, 1.2, .6);
    }
  }
  function taxi(x, z) {
    const id = newId(), y0 = 0xffc21f, dk = 0x2b2547, gl = 0x5a78b8;
    F(box(1.62, .5, 4.1, y0, x, .56, z, 0, 0, 0, id), box(1.5, .14, 4.25, dk, x, .34, z), box(1.36, .5, 2, gl, x, 1.05, z + .15, 0, 0, 0, id), box(1.4, .09, 1.85, y0, x, 1.33, z + .15, 0, 0, 0, id), box(.6, .16, .24, 0xfff6e0, x, 1.45, z + .1));
    for (const a of [-1, 1]) { for (const b of [-1.3, 1.3]) F(cyl(.33, .33, .22, dk, x + a * .74, .33, z + b, 0, 0, Math.PI / 2, undefined, 14), cyl(.17, .17, .24, 0xc9c6dc, x + a * .74, .33, z + b, 0, 0, Math.PI / 2, undefined, 10)); F(box(.06, .5, .1, y0, x + a * .68, 1.05, z + .15)); G(box(.3, .13, .04, 0xfff3c4, x + a * .55, .62, z - 2.06), box(.3, .12, .04, 0xff3b4e, x + a * .55, .64, z + 2.06)); }
    solid(x, z, 1.7, 4.2);
  }
  function teaTable(x, z) {
    F(cyl(.42, .42, .05, 0x8a4a38, x, .62, z, 0, 0, 0, undefined, 16), cyl(.07, .12, .6, 0x5a3030, x, .3, z), ball(.13, .11, .13, 0x9c4a34, x, .74, z), cyl(.04, .03, .07, 0xf4e8d4, x + .22, .68, z + .1), cyl(.04, .03, .07, 0xf4e8d4, x - .2, .68, z + .14));
    for (const a of [-.75, .7]) F(cyl(.18, .16, .42, 0xc86a4a, x + a, .21, z + .25)); solid(x, z, .9, .9);
  }
  // ---------- 盡頭廟埕 ----------
  function plaza() {
    const g = plane(PLAZA * 2 + .6, END - BACK + 2, 0, 0, 0, -Math.PI / 2); { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 9, u.getY(i) * 7); }
    B.add(toon({ map: floorTile(), color: 0xd8c8e0 }), place(g, 0, .02, (END + BACK) / 2 - 1));
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const z = END - U * (i + .5), x = s * (PLAZA + .15), face = -s * Math.PI / 2, sh = shops[(i * 2 + (s > 0 ? 1 : 5)) % shops.length], m = facades[(i * 5 + (s > 0 ? 1 : 6)) % facades.length];
        B.add(sh.front, plane(U, 3.3, x, 1.65, z, 0, face)); B.add(sh.sign, plane(U - .35, 1.12, x - s * .25, 3.95, z, 0, face)); F(box(.2, 1.22, U - .22, 0x40305f, x - s * .12, 3.95, z), box(.4, .4, U, 0xf7dfc0, x, 10.6, z));
        for (let k = 0; k < 2; k++) B.add(m, plane(U, FLOOR, x, 6 + k * FLOOR, z, 0, face));
      }
      for (let k = 0; k < 4; k++) B.add(facades[(k + 8) % facades.length], plane(PLAZA - 6.4, k ? FLOOR : 3.4, s * (PLAZA + 6.6) / 2, k ? 1.9 + k * FLOOR : 1.7, END + .02, 0, Math.PI));
    }
    // 辦桌:打頭目時的掩體
    for (const [x, z] of [[-7, -82], [7, -81], [-7.6, -91], [7.4, -90.5]]) {
      F(cyl(.95, .95, .07, 0xe02a3c, x, .78, z, 0, 0, 0, undefined, 20), cyl(.97, .99, .3, 0xff6a7a, x, .62, z, 0, 0, 0, undefined, 20), cyl(.12, .3, .6, 0x5a3048, x, .3, z), cyl(.3, .22, .14, 0xf4f0ff, x, .88, z), ball(.1, .16, .1, 0x2fa06a, x + .45, .92, z + .2));
      for (let k = 0; k < 5; k++) { const a = k * 1.256 + .4; F(cyl(.17, .19, .44, 0xe8394f, x + Math.cos(a) * 1.35, .22, z + Math.sin(a) * 1.35)); } solid(x, z, 1.7, 1.7);
    }
    // 大香爐
    F(place(loft([[0, .7, .7], [.12, .7, .7], [.2, .45, .45], [.5, .5, .5], [.75, .95, .95], [1.15, 1.05, 1.05], [1.25, 1.12, 1.12], [1.32, .95, .95]], 0xc9862e, undefined, 20), 0, 0, -86.5), cyl(.94, .94, .03, 0x8a7a88, 0, 1.31, -86.5, 0, 0, 0, undefined, 20));
    for (const q of [-1, 1]) F(tube([q * 1, 1.15, -86.5], [q * 1.25, 1.65, -86.5], .07, 0xffc53a), tube([q * 1.25, 1.65, -86.5], [q * .95, 1.6, -86.5], .06, 0xffc53a));
    for (let k = 0; k < 9; k++) { const a = k * 2.4, x = Math.cos(a) * .1 * Math.sqrt(k) * 2, z = -86.5 + Math.sin(a) * .1 * Math.sqrt(k) * 2; F(tube([x, 1.3, z], [x * 1.2, 1.95, z], .015, 0xb8264a)); G(box(.035, .035, .035, 0xff8a3c, x * 1.2, 1.97, z, 0, 0, 0, 0)); }
    solid(0, -86.5, 2, 2);
  }
  function temple() {
    const z = BACK, w = 15, rc = 0xd2283c, wall = glowTex(canvasTex(300, 92, (g) => {
      const f = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(x, y, a, b); }; f('#7a1f38', 0, 0, 300, 92);
      for (let i = 0; i < 300; i += 10) for (let y = (i / 10 % 2) * 4; y < 92; y += 8) f('#8c2a42', i, y, 9, 3);
      for (const x of [40, 116, 192]) { f('#ffc53a', x - 3, 8, 74, 84); f('#b01c34', x, 11, 33, 81); f('#b01c34', x + 35, 11, 33, 81); for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) f('#ffd35a', x + 4 + c * 11 + (c > 2 ? 2 : 0), 18 + r * 11, 3, 3); }
      for (const x of [8, 268]) { f('#ffd35a', x, 20, 24, 34); f('#3a1230', x + 3, 23, 18, 28); for (let k = 0; k < 4; k++) f('#ffd35a', x + 6 + k * 4, 23, 1, 28); }
    }), .55);
    F(box(26, 3.2, .4, 0xc97a63, 0, 1.6, z - 2.4), box(26.4, .3, .7, 0xf08a2c, 0, 3.3, z - 2.4), box(w + 1.6, .42, 3.4, 0xd8cfe0, 0, .21, z - .6), box(w + .8, .2, .5, 0xb9aec8, 0, .1, z + 1.3));
    B.add(wall, plane(w, 4.4, 0, 2.6, z - 1.9));
    for (const x of [-6.6, -2.5, 2.5, 6.6]) F(cyl(.27, .3, 4.3, rc, x, 2.55, z + .5, 0, 0, 0, undefined, 16), cyl(.38, .46, .34, 0xd8cfe0, x, .55, z + .5), cyl(.32, .32, .16, 0xffc53a, x, 4.55, z + .5));
    F(box(w + .4, .5, .4, 0x1f7f86, 0, 4.85, z + .5), box(w + .4, .14, .5, 0xffc53a, 0, 5.15, z + .5), box(8, 1.5, .4, rc, 0, 7.3, z - .6));
    roof(5.3, w + 2.6, 4.6, 1.5, 1.3, z - .4); roof(8, 9.6, 3.2, 1.2, 1, z - .6); F(ball(.3, .3, .3, 0xff5a3c, 0, 9.7, z - .6));
    B.add(textSign('福德宮', 200, 70, '#173a8c', '#ffd75a', { border: '#ffc53a', bw: 5, sh: '#0008' }), plane(3.6, 1.2, 0, 7.35, z - .36));
    for (const x of [-4.55, 0, 4.55]) { G(place(loft([[-.34, .14, .14, 0, 0, 0xc01836], [-.2, .32, .32, 0, 0, 0xe02a3c], [0, .38, .38, 0, 0, 0xff5a44], [.2, .32, .32, 0, 0, 0xe02a3c], [.34, .14, .14, 0, 0, 0xc01836]], 0xff4040, undefined, 12), x, 4.05, z + .7)); F(cyl(.16, .16, .08, 0xffcf4a, x, 4.42, z + .7), cyl(.16, .16, .08, 0xffcf4a, x, 3.68, z + .7), tube([x, 4.4, z + .7], [x, 4.8, z + .7], .02, 0x3a2350)); }
  }
}
