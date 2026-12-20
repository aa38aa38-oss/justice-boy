// 第三關場景:捷運公園與露天舞台
import * as THREE from 'three';
import { toon, flatMat, glowMat, canvasTex, rng } from './gfx.js';
import { Batch, box, cyl, ball, plane, loft, tube, newId, place } from './geo.js';
import { floorTile, facade, textSign, glowTex, scooter, decal, WALLS } from './city.js';

const FONT = '"Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif', EDGE = 8.6, END = -61, ARENA = 13, BACK = -85;
const ZONES = [[-EDGE, EDGE, END - 2, 13], [-ARENA, ARENA, BACK, END]];
const isOpen = (x, z, r = 0) => ZONES.some(q => x > q[0] + r && x < q[1] - r && z > q[2] + r && z < q[3] - r);

export function buildPark(scene) {
  const R = rng(31), pick = (a) => a[R() * a.length | 0], B = new Batch(), col = [], F = (...g) => B.add(flatMat, ...g), G = (...g) => B.add(glowMat, ...g);
  const solid = (x, z, w, d) => col.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
  const ground = (mat, w, d, x, z, y, ru, rv) => { const g = plane(w, d, 0, 0, 0, -Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * ru, u.getY(i) * rv); B.add(mat, place(g, x, y, z)); };
  const grass = toon({ map: canvasTex(128, 128, (g) => { g.fillStyle = '#4a9a68'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 1500; i++) { g.fillStyle = ['#3f8a5e', '#58ac72', '#357a56', '#6cc07c'][i % 4]; g.fillRect(R() * 128 | 0, R() * 128 | 0, 1, 2 + R() * 3 | 0); } }, { repeat: true }) });
  const pave = toon({ map: canvasTex(128, 128, (g) => { g.fillStyle = '#9088a8'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = ['#aaa2c0', '#9c94b4', '#a49cba', '#b2aac6'][R() * 4 | 0]; g.fillRect(x * 16 + (y % 2) * 8, y * 16, 15, 15); g.fillRect(x * 16 + (y % 2) * 8 - 128, y * 16, 15, 15); } }, { repeat: true }) });
  ground(grass, 90, 130, 0, -40, 0, 26, 38); ground(pave, EDGE * 2 + .4, 76, 0, -24.5, .015, 7, 30); ground(toon({ map: floorTile(), color: 0xc0a8dc }), ARENA * 2 + 1, 25, 0, -73, .02, 9, 8);
  // 導盲磚與草皮島
  const guide = toon({ color: 0xffd23a }); guide.userData.noCast = 1; B.add(guide, place(plane(.42, 70, 0, 0, 0, -Math.PI / 2), 2.9, .022, -24));

  // ---------- 樹、花圃、長椅、路燈 ----------
  const tree = (x, z, h = 1, pot = true) => {
    if (pot) { F(box(1.7, .42, 1.7, 0x9a86b4, x, .21, z), box(1.5, .1, 1.5, 0x5a4048, x, .4, z)); solid(x, z, 1.8, 1.8); }
    F(place(loft([[0, .2 * h, .2 * h], [.6, .13 * h, .13 * h], [2.2 * h, .1 * h, .1 * h, .1]], 0x7a4a4e, undefined, 8), x, .35, z));
    for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? .75 * h : 0; F(ball((.85 + R() * .35) * h, (.7 + R() * .3) * h, (.85 + R() * .35) * h, pick([0x3f9a6a, 0x4fb070, 0x2d7a60, 0x66c07a]), x + Math.cos(a) * r, (2.8 + (i % 3) * .45) * h, z + Math.sin(a) * r, undefined, 9)); }
  };
  const bench = (x, z, ry) => { const T = (g) => place(g, x, 0, z, 0, ry), id = newId(); F(...[0, 1, 2].map(i => T(box(1.9, .05, .13, 0xc87a4a, 0, .46, -.16 + i * .16, 0, 0, 0, id))), ...[0, 1].map(i => T(box(1.9, .13, .04, 0xc87a4a, 0, .68 + i * .18, -.27, -.15, 0, 0, id))), ...[-.8, .8].flatMap(a => [T(box(.07, .46, .46, 0x3a3364, a, .23, 0)), T(box(.07, .5, .06, 0x3a3364, a, .7, -.29))])); Math.abs(Math.sin(ry)) > .5 ? solid(x, z, .7, 2) : solid(x, z, 2, .7); };
  const lamp = (x, z) => { F(tube([x, 0, z], [x, 3.7, z], .055, 0x3a3364), cyl(.16, .2, .3, 0x3a3364, x, .15, z), cyl(.34, .1, .12, 0x3a3364, x, 4.05, z)); G(ball(.22, .24, .22, 0xfff0c0, x, 3.85, z)); solid(x, z, .25, .25); };
  for (const [x, z, h] of [[-7, 4, 1.1], [7, 1, 1], [-7.2, -14.5, 1.05], [7.2, -5.5, 1.1], [-7.2, -24.5, 1], [7.2, -33.5, 1.15], [-7.2, -43, 1.1], [7.2, -48, 1], [-7.2, -54, 1], [0, -8, .95], [0, -35.5, 1]]) tree(x, z, h);
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; tree(s > 0 ? 10.6 + R() * 1.5 : -10.4 - R(), 10 - i * 3.6, .9 + R() * .5, false); }
  for (const [x, z, r] of [[-7.6, -4, Math.PI / 2], [7.7, -10.5, -Math.PI / 2], [-7.7, -19.5, Math.PI / 2], [7.7, -26, -Math.PI / 2], [-7.7, -33, Math.PI / 2], [7.7, -41, -Math.PI / 2], [-7.7, -48, Math.PI / 2]]) bench(x, z, r);
  for (const [x, z] of [[-4.4, 1.5], [4.6, -3], [-4.6, -16.5], [4.7, -23.5], [-4.6, -36], [4.7, -46.5], [-4.6, -51]]) lamp(x, z);
  for (let i = 0; i < 60; i++) { const s = i % 2 ? 1 : -1; F(ball(.14, .12, .14, pick([0xff7fb2, 0xffd04a, 0xfff4e4, 0xff8a5a]), s * (9 + R() * 1.2), .16, 12 - R() * 72, undefined, 6)); }

  // ---------- 噴水池 ----------
  F(place(loft([[0, 2, 2], [.5, 2.05, 2.05], [.52, 1.75, 1.75], [.2, 1.7, 1.7]], 0xcbbbe0, undefined, 26), 0, 0, -22), place(loft([[.1, .3, .3], [1, .2, .2], [1.15, .8, .8], [1.3, .85, .85]], 0xcbbbe0, undefined, 18), 0, 0, -22)); G(cyl(1.72, 1.72, .02, 0x6ad0ff, 0, .42, -22, 0, 0, 0, undefined, 26)); solid(0, -22, 3.9, 3.9);

  // ---------- 左側:高架捷運與車站 ----------
  const X = -17; F(box(6.4, .9, 130, 0xb8aed0, X, 7.6, -40), box(.35, 1.1, 130, 0xd8d0e8, X + 3.1, 8.5, -40), box(.35, 1.1, 130, 0xd8d0e8, X - 3.1, 8.5, -40), box(.06, .25, 130, 0x2f8fe0, X + 3.3, 8.6, -40));
  for (let z = 14; z > -100; z -= 13) F(box(1.8, 7.2, 1.8, 0xa89cc4, X, 3.6, z), box(5, .9, 2.1, 0xa89cc4, X, 6.8, z));
  F(box(5.4, 3.5, 12, 0xe8e2f2, -13.2, 1.75, -30), box(6.2, .3, 13, 0x2f6fe0, -13, 3.7, -30)); B.add(textSign('捷運 正義站', 320, 60, '#1d4fa0', '#ffffff', { bw: 4, k: 1 }), plane(9, 1.5, -10.35, 4.5, -30, 0, Math.PI / 2)); F(box(.15, 1.7, 9.3, 0x2a2048, -10.46, 4.5, -30));
  B.add(glowTex(canvasTex(240, 70, (g) => { const f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; f('#dff0ff', 0, 0, 240, 70); for (let i = 0; i < 6; i++) { f('#8ac0e8', 6 + i * 39, 8, 33, 62); f('#f4fbff', 9 + i * 39, 11, 12, 59); } for (let i = 0; i < 7; i++) { f('#3a3364', 20 + i * 30, 46, 8, 24); f('#ff8a3c', 21 + i * 30, 42, 6, 4); } }), .85), plane(11, 3, -10.42, 1.55, -30, 0, Math.PI / 2));
  // ---------- 右側:街屋 ----------
  const fac = WALLS.flatMap((p, i) => [facade(p, i % 3), facade(p, (i + 1) % 3)]);
  for (let i = 0; i < 20; i++) for (let k = 0; k < 5; k++) if (k < 3 + (i * 5) % 3) B.add(fac[(i * 5 + k) % fac.length], plane(5, 3, 14.5, 1.5 + k * 3, 12 - i * 5, 0, -Math.PI / 2));
  const signs = [['補習班', '#ffd21f', '#c81e3a'], ['圖書館', '#0f7c50', '#fff0b0'], ['耳鼻喉科', '#f6fbff', '#1b7fd0'], ['安靜咖啡', '#7a3a2a', '#ffe9c0'], ['助聽器', '#1f58c8', '#ffffff']].map(([t, b, f]) => textSign(t, 200, 56, b, f, { bw: 4, k: 1 }));
  for (let i = 0; i < 10; i++) { const z = 8 - i * 8; F(box(.16, 1.3, 4.4, 0x2e2450, 14.35, 3.6, z)); B.add(signs[i % 5], plane(4.2, 1.16, 14.2, 3.6, z, 0, -Math.PI / 2)); }
  for (let i = -3; i < 4; i++) for (let k = 0; k < 3; k++) B.add(fac[(i + 7 + k) % fac.length], plane(5, 3, i * 5, 1.5 + k * 3, 15.5, 0, Math.PI));

  // ---------- 告示、販賣機、公共單車 ----------
  const sign = (s, x, z, ry) => { const m = glowTex(canvasTex(128, 150, (g) => { const f = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(a, b, w, h); }; f('#1d4fa0', 0, 0, 128, 150); f('#fffaf0', 6, 6, 116, 96); f('#3a3364', 40, 20, 30, 56); f('#8fe6ff', 44, 26, 22, 40); g.strokeStyle = '#3a3364'; g.lineWidth = 5; for (const r of [14, 24]) { g.beginPath(); g.arc(74, 46, r, -.8, .8); g.stroke(); } g.strokeStyle = '#e31f3a'; g.lineWidth = 9; g.beginPath(); g.arc(64, 54, 42, 0, 7); g.moveTo(34, 24); g.lineTo(94, 84); g.stroke(); g.font = `900 25px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.fillText(s, 64, 134); }), .9); F(place(box(1, 1.2, .06, 0x163a80, 0, 1.7, 0), x, 0, z, 0, ry), tube([x, 0, z], [x, 1.2, z], .05, 0x5a5080)); B.add(m, place(plane(.94, 1.1, 0, 1.7, .04), x, 0, z, 0, ry)); solid(x, z, .5, .4); };
  sign('請戴耳機', -3.6, -1.4, .2); sign('保持安靜', 4.9, -13.4, -.2); sign('請勿擴音', -4.4, -41, .2);
  for (const z of [-13, -14.3]) { F(box(.9, 1.9, 1.1, z === -13 ? 0xe8394f : 0x2f8fe0, 8.5, .95, z)); G(box(.04, .9, .8, 0xdff6ff, 8.02, 1.25, z)); for (let i = 0; i < 6; i++) F(cyl(.06, .06, .2, pick([0xff5a6e, 0xffd04a, 0x5ad1c8]), 7.99, 1.05 + (i / 3 | 0) * .35, z - .25 + (i % 3) * .25)); } solid(8.5, -13.6, 1.2, 2.6);
  for (let i = 0; i < 6; i++) for (const g of scooter(0xffc21f)) F(place(g, 5.4 - i * .8, 0, 12, 0, -.1)); solid(3.4, 12, 5.2, 1.6);

  // ---------- 露天舞台 ----------
  F(box(17, 1.1, 5, 0x4a3a8a, 0, .55, BACK - 2), box(17.4, .14, 5.3, 0xffc53a, 0, 1.14, BACK - 2), box(17, 6, .3, 0x1f1642, 0, 4.1, BACK - 4.3)); for (const x of [-8.4, 8.4]) { F(box(.6, 7.4, .6, 0x8f98c0, x, 3.7, BACK - .6)); for (let k = 0; k < 4; k++) F(box(1.7, 1.3, 1.1, 0x2b2350, x * 1.32, .65 + k * 1.32, BACK - .5), cyl(.45, .45, .06, 0x6a6393, x * 1.32, .65 + k * 1.32, BACK + .06, Math.PI / 2, 0, 0, undefined, 16)); } F(box(17.4, .6, .6, 0x8f98c0, 0, 7.3, BACK - .6));
  B.add(glowTex(canvasTex(380, 130, (g) => { for (let i = 0; i < 40; i++) { const h = 20 + Math.abs(Math.sin(i * .7) + Math.sin(i * 1.9)) * 46; for (let y = 0; y < h; y += 6) { g.fillStyle = y > 70 ? '#ff4f6a' : y > 40 ? '#ffc53a' : '#3ad8b0'; g.fillRect(i * 9.5, 130 - y, 7, 4); } } g.font = `900 46px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#1a1238'; g.fillText('噪音天王 個人演唱會', 194, 58, 360); g.fillStyle = '#ffe36a'; g.fillText('噪音天王 個人演唱會', 190, 54, 360); }), 1.05), plane(15.5, 5.3, 0, 4.1, BACK - 4.1));
  for (let i = 0; i < 10; i++) G(cyl(.18, .18, .12, [0xff5fa2, 0x7de8ff, 0xffe36a][i % 3], -7 + i * 1.55, 6.95, BACK - .3, Math.PI / 2));
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) tree(s * (ARENA + 1.3), END - 3 - i * 4.8, 1.3, false); for (let i = 0; i < 8; i++) F(box(.06, 1, 2.8, 0x8f98c0, s * (ARENA + .1), .6, END - 1.6 - i * 2.9), box(.1, .08, 2.8, 0xffc53a, s * (ARENA + .1), 1.1, END - 1.6 - i * 2.9)); }
  for (const s of [-1, 1]) F(box(4.4, 1.1, .12, 0x8f98c0, s * 10.9, .6, END - .1), box(4.4, .1, .16, 0xffc53a, s * 10.9, 1.15, END - .1));
  for (const [x, z] of [[-5, -68], [5, -68], [-4.6, -77.5], [4.6, -77.5]]) { F(box(1.5, .9, 1, 0x3a2a78, x, .45, z), box(1.56, .08, 1.06, 0x9aa4d0, x, .9, z), box(.1, .5, .9, 0xffc53a, x - .5, .45, z)); solid(x, z, 1.5, 1); col[col.length - 1][4] = .95; }
  // ---------- 舞台後方:里長辦公大樓(大結局的主人) ----------
  const TZ = -101, win = glowTex(canvasTex(260, 190, (g) => { const f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; f('#e0a82c', 0, 0, 260, 190); for (let j = 0; j < 5; j++) { f('#fff0a0', 0, j * 38, 260, 3); f('#b0741c', 0, j * 38 + 34, 260, 4); for (let i = 0; i < 9; i++) { const on = (i * 3 + j * 5) % 7; f('#7a4a1c', 6 + i * 28, j * 38 + 7, 24, 25); f(on > 1 ? '#fff6c8' : '#5a3a78', 8 + i * 28, j * 38 + 9, 20, 21); f('#ffffff', 8 + i * 28, j * 38 + 9, 6, 8); } } }), .8);
  F(box(27, 25, 6, 0xd79a24, 0, 12.5, TZ - 3.1), box(29, .8, 7.4, 0xffe07a, 0, 25.2, TZ - 3), box(20, 3, 5, 0xc81e3a, 0, 27, TZ - 3), box(23, .7, 6.4, 0xffe07a, 0, 28.7, TZ - 3)); for (const x of [-13.6, -6.6, 6.6, 13.6]) F(cyl(.55, .65, 25, 0xffe9a0, x, 12.5, TZ + .3, 0, 0, 0, undefined, 12));
  B.add(win, plane(26, 18, 0, 14.5, TZ)); B.add(textSign('里長辦公大樓', 420, 84, '#c01f48', '#ffe36a', { bw: 6, k: 1 }), plane(17, 3.4, 0, 22.4, TZ + 1.2)); F(box(17.5, 3.9, .5, 0xffd23a, 0, 22.4, TZ + .8));
  for (const [x, a, c] of [[-10, '服務里民', '#1f58c8'], [10, '連任十屆', '#0f7c50']]) B.add(textSign(a, 70, 250, c, '#ffffff', { v: 1, bw: 4 }), plane(2.3, 7.2, x, 15.7, TZ + 1.1));
  for (let i = 0; i < 9; i++) { const x = -12 + i * 3; G(ball(.5, .6, .5, 0xff4a3a, x, 19.6, TZ + 1.6, undefined, 9)); F(cyl(.2, .2, .2, 0xffd23a, x, 20.3, TZ + 1.6)); }
  B.build(scene);

  // ---------- 圍籬(達標後打開) ----------
  const gate = new THREE.Group(), K = new Batch(); for (let i = 0; i < 7; i++) { const x = -7.6 + i * 2.53; K.add(flatMat, box(2.4, .08, .08, 0xffc53a, x, 1.9, -59.5), box(2.4, .08, .08, 0xffc53a, x, .25, -59.5), ...[0, 1, 2, 3, 4, 5, 6].map(k => box(.05, 1.7, .05, 0x8f98c0, x - 1.1 + k * .36, 1.05, -59.5)), box(.5, .08, .8, 0x4b4470, x - 1.2, .04, -59.5)); }
  K.add(textSign('演唱會進行中 禁止打擾', 360, 60, '#c01f48', '#ffe36a', { bw: 4 }), plane(6.6, 1.1, 0, 1.35, -59.38)); K.build(gate); scene.add(gate);

  // ---------- 會跑的捷運列車 ----------
  const train = new THREE.Group(), T = new Batch(); for (let i = 0; i < 4; i++) { const z = i * 13; T.add(flatMat, box(2.8, 2.6, 12.6, 0xf2f2fb, 0, 1.6, z), box(2.86, .4, 12.62, 0x2f6fe0, 0, .75, z), box(2.5, .3, 12.4, 0xb8bcd8, 0, 3, z), box(2.2, .3, 12, 0x3a3364, 0, .2, z)); T.add(glowMat, ...[0, 1, 2, 3, 4].flatMap(k => [-1, 1].map(s => box(.05, .95, 1.7, 0xfff0c0, s * 1.42, 1.95, z - 5 + k * 2.5)))); } T.build(train); train.position.set(X, 8.1, -260); scene.add(train);
  let wait = 2;
  return { col, isOpen, gate, update(dt, t, fx, pos) { if ((wait -= dt) < 0) { train.position.z += dt * 24; if (train.position.z > 60) { train.position.z = -260; wait = 12; } } if (Math.abs(pos.z + 22) < 26) for (let i = 0; i < 2; i++) if (Math.random() < dt * 34) { const a = Math.random() * 6.28; fx.spray(Math.cos(a) * .1, 1.5, -22 + Math.sin(a) * .1, Math.cos(a) * 1.3, 3.4, Math.sin(a) * 1.3); } } };
}
