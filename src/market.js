// 第二關場景:正義夜市與舞台廣場
import * as THREE from 'three';
import { toon, flatMat, glowMat, canvasTex, rng } from './gfx.js';
import { Batch, box, cyl, ball, plane, loft, tube, newId, place } from './geo.js';
import { asphalt, floorTile, facade, textSign, glowTex, scooter, decal, WALLS } from './city.js';

const FONT = '"Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif', EDGE = 6.85, END = -60, ARENA = 12.6, BACK = -84;
const ZONES = [[-EDGE, EDGE, END - 2, 13], [-ARENA, ARENA, BACK, END]];
const isOpen = (x, z, r = 0) => ZONES.some(q => x > q[0] + r && x < q[1] - r && z > q[2] + r && z < q[3] - r);
// 名稱、副標、招牌底色、字色、棚布兩色、食物樣式
const STALLS = [
  ['前男友雞排', '渣到掉渣', '#e3203c', '#ffe86a', 0xe8394f, 0xfff4e4, 'cutlet', '雞'], ['蚵仔煎熬', '等到你懷疑人生', '#118a74', '#fff3b8', 0x2fb094, 0xfff4e4, 'pan', '蚵'], ['珍珠奶奶茶', '阿嬤親手搖', '#ff5a8c', '#fff6cf', 0xff7fb2, 0xfff4e4, 'cup', '奶'],
  ['被炒魷魚', '老闆也失業過', '#e8641b', '#fff5cc', 0xff8a2e, 0x3a2f58, 'skewer', '魷'], ['射了就走', '射不中不要哭', '#2c4fc0', '#ffe36a', 0x2f8fe0, 0xffd04a, 'balloon', '射'], ['糖糊塗', '算錯錢不退', '#c01f48', '#ffffff', 0xe8394f, 0xffd04a, 'candy', '糖'],
  ['章魚發燒', '39 度半', '#ffc21f', '#c01f3c', 0xffc53a, 0xe8394f, 'ball', '燒'], ['地瓜求求你', '拜託買一包', '#6a1fb8', '#ffe36a', 0x8a4fd8, 0xfff4e4, 'ball', '瓜'], ['魯蛇滷味', '越魯越入味', '#7a2a1a', '#ffd98a', 0x9c4a2e, 0xffd04a, 'pan', '魯'],
  ['撈金不撈魚', '老闆只想撈錢', '#1b7fd0', '#ffffff', 0x5ad1ff, 0xfff4e4, 'fish', '撈'], ['比腳臭豆腐', '里長聞到搬家', '#3a7a2a', '#fff3b8', 0x58a848, 0xfff4e4, 'pan', '臭'], ['你很香腸', '烤到老闆失戀', '#b5172e', '#ffe36a', 0xd2283c, 0xffc53a, 'skewer', '腸'],
];

export function buildMarket(scene) {
  const R = rng(88), pick = (a) => a[R() * a.length | 0], B = new Batch(), col = [], F = (...g) => B.add(flatMat, ...g), G = (...g) => B.add(glowMat, ...g);
  const solid = (x, z, w, d) => col.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
  const road = plane(80, 150, 0, 0, -40, -Math.PI / 2); { const u = road.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 16, u.getY(i) * 30); } B.add(toon({ map: asphalt(), color: 0xc8b4e0 }), road);
  const flat = (m, w, h, x, z, y = .014) => B.add(m, place(plane(w, h, 0, 0, 0, -Math.PI / 2), x, y, z));
  // 地上的霓虹倒影
  for (let i = 0; i < 26; i++) { const m = toon({ color: pick([0x8a4a9c, 0x4a5ab0, 0xa8506a, 0x9c7040]), emissive: 0x1a0a30 }); m.userData.noCast = 1; const g = place(new THREE.CircleGeometry(.5 + R() * .7, 14).toNonIndexed(), 0, 0, 0, -Math.PI / 2); g.scale(1, 1, .5 + R() * .4); g.setAttribute('aId', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); B.add(m, place(g, (R() - .5) * 11, .012 + i * .0003, 8 - R() * 64)); }

  // ---------- 攤位 ----------
  const signs = STALLS.map(([n, sub, bg, fg, , , , ch]) => [textSign(n, 290, 88, bg, fg, { sub, sh: '#00000055', k: 1.05, ss: .27 }), textSign(ch, 64, 64, bg, fg, { bw: 4, k: 1 })]);
  const awn = {}, awning = (a, b) => awn[a + '_' + b] ||= toon({ side: THREE.DoubleSide, map: canvasTex(64, 16, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = '#' + (i % 2 ? a : b).toString(16).padStart(6, '0'); g.fillRect(i * 8, 0, 8, 16); } }), emissive: 0x3a2030 });
  const steam = [];
  const stall = (k, x, z, face) => { // face:攤位正面朝向的角度
    const [, , , , c1, c2, food] = STALLS[k], T = (g) => place(g, x, 0, z, 0, face), f = (...g) => F(...g.map(T)), gl = (...g) => G(...g.map(T)), id = newId();
    f(box(3.3, .92, .85, 0xb9c0da, 0, .46, 0, 0, 0, 0, id), box(3.4, .07, .98, 0xe6ebf8, 0, .95, 0, 0, 0, 0, id), box(3.3, .5, .03, c1, 0, .5, .45), box(3.3, .06, .04, c2, 0, .26, .46));
    for (const a of [-1.6, 1.6]) for (const b of [-.95, .45]) f(tube([a, 0, b], [a, 2.5, b], .035, 0x8f98c0));
    const cloth = new THREE.PlaneGeometry(3.6, 1.9); B.add(awning(c1, c2), T(place(tagAll(cloth), 0, 2.52, -.1, -Math.PI / 2 + .24)));
    for (let i = 0; i < 9; i++) f(cyl(.2, .2, .03, i % 2 ? c1 : c2, -1.6 + i * .4, 2.28, .82, Math.PI / 2, 0, 0, undefined, 10));
    B.add(signs[k][0], T(plane(3.3, 1, 0, 3.08, .5))); f(box(3.4, 1.1, .12, 0x2a2048, 0, 3.08, .42));
    gl(box(2.9, .05, .08, 0xfff0b8, 0, 2.26, .1, 0, 0, 0, 0)); f(box(3, .07, .14, 0x4b4470, 0, 2.32, .1));
    // 側招
    F(place(box(.09, .6, .6, 0x2a2048, 0, 0, 0), x + Math.sin(face) * .75 + Math.cos(face) * 1.75, 2.2, z + Math.cos(face) * .75 - Math.sin(face) * 1.75, 0, face)); for (const q of [-1, 1]) B.add(signs[k][1], place(plane(.54, .54, 0, 0, 0), x + Math.sin(face) * .75 + Math.cos(face) * 1.75 + Math.cos(face) * q * .05, 2.2, z + Math.cos(face) * .75 - Math.sin(face) * 1.75 - Math.sin(face) * q * .05, 0, face + q * Math.PI / 2));
    // 食物
    const at = (i, n) => -1.35 + i * 2.7 / (n - 1);
    if (food === 'cutlet') { gl(box(3, .04, .1, 0xffa040, 0, 1.62, -.1)); f(box(3, .04, .6, 0x8f98c0, 0, 1.6, -.1)); for (let i = 0; i < 7; i++) f(ball(.17, .05, .22, pick([0xe09038, 0xd07a28, 0xf0a848]), at(i, 7), 1.03, .1)); }
    if (food === 'pan') { for (const a of [-.95, 0, .95]) f(cyl(.4, .36, .12, 0x3a3364, a, 1.04, 0, 0, 0, 0, undefined, 16), cyl(.36, .36, .03, pick([0xf0c060, 0xa8582a, 0xe8d090]), a, 1.1, 0, 0, 0, 0, undefined, 16)); steam.push([x, 1.25, z]); }
    if (food === 'cup') for (let i = 0; i < 8; i++) f(cyl(.085, .065, .24, pick([0xe8b878, 0xd89868, 0xb8d878, 0xffc0d8]), at(i, 8), 1.1, .12), cyl(.09, .09, .03, 0xffffff, at(i, 8), 1.23, .12), tube([at(i, 8), 1.2, .12], [at(i, 8) + .04, 1.42, .12], .014, 0xff5a8c));
    if (food === 'skewer') { gl(box(2.9, .05, .5, 0xff6a30, 0, 1, .05)); for (let i = 0; i < 12; i++) f(tube([at(i, 12), 1.07, -.28], [at(i, 12), 1.07, .4], .05, pick([0xc0502a, 0xd87838, 0xa83a30])), tube([at(i, 12), 1.07, .4], [at(i, 12), 1.07, .6], .012, 0xe8d0a0)); steam.push([x, 1.2, z]); }
    if (food === 'ball') for (let i = 0; i < 22; i++) f(ball(.09, .09, .09, pick([0xf0a848, 0xd88830, 0xb868d8, 0xffc060]), -1.3 + (i % 11) * .26, 1.06, i > 10 ? -.12 : .16, undefined, 8));
    if (food === 'candy') { f(box(.5, .5, .4, 0xf6f0e4, -.9, 1.2, 0), box(.5, .5, .4, 0xf6f0e4, .9, 1.2, 0)); for (let i = 0; i < 12; i++) { const a = (i < 6 ? -.9 : .9) + (i % 6 - 2.5) * .12; for (let j = 0; j < 3; j++) f(ball(.065, .065, .065, 0xe8203c, a, 1.5 + j * .12, .05, undefined, 7)); } }
    if (food === 'balloon') { f(box(3.1, 1.5, .06, 0xf6f0e4, 0, 1.75, -.85)); for (let i = 0; i < 30; i++) f(ball(.12, .14, .08, pick([0xff5a6e, 0xffd04a, 0x5ad1c8, 0x7a8bff, 0xff9b54]), -1.35 + (i % 10) * .3, 1.35 + (i / 10 | 0) * .4, -.76, undefined, 8)); for (let i = 0; i < 3; i++) f(tube([-.8 + i * .8, 1.02, .1], [-.8 + i * .8, 1.02, .5], .035, 0x3a3364)); }
    if (food === 'fish') { f(box(3, .2, .9, 0x2f8fe0, 0, 1.02, .02)); gl(box(2.8, .02, .74, 0x6ad8ff, 0, 1.125, .02)); for (let i = 0; i < 10; i++) f(ball(.07, .03, .035, pick([0xff6a2c, 0xfff4e4, 0xff3b4e]), -1.2 + R() * 2.4, 1.14, -.2 + R() * .5, undefined, 7)); }
  };
  function tagAll(g) { g = g.toNonIndexed(); const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('aId', new THREE.BufferAttribute(new Float32Array(n).fill(newId()), 1)); return g; }
  const order = { r: [6, 5, 3, 4, 0, 7, 9, 2, 11, 8, 1, 10, 7, 5, 2], l: [2, 9, 7, 1, 5, 11, 8, 4, 6, 0, 3, 7, 9, 5, 8] }; // 排隊攤:右 z=-12 雞排、左 z=-28 章魚燒、右 z=-44 臭豆腐
  for (let i = 0; i < 15; i++) { const z = 4 - i * 4; stall(i === 4 ? 0 : i === 12 ? 10 : order.r[i] === 0 || order.r[i] === 10 ? 3 : order.r[i], 7.55, z, -Math.PI / 2); stall(i === 8 ? 6 : order.l[i] === 6 ? 3 : order.l[i], -7.55, z, Math.PI / 2); }

  // ---------- 攤位後方的樓房 ----------
  const fac = WALLS.flatMap((p, i) => [facade(p, i % 3), facade(p, (i + 1) % 3)]);
  for (const s of [-1, 1]) for (let i = 0; i < 17; i++) for (let k = 0; k < 4; k++) { const z = 12 - i * 5; if (k < 2 + (i * 7 + (s > 0 ? 3 : 0)) % 3) B.add(fac[(i * 5 + k * 2 + (s > 0 ? 4 : 0)) % fac.length], plane(5, 3, s * (z > END ? 10.6 : 14.4), 1.5 + k * 3, z, 0, -s * Math.PI / 2)); }
  const vs = [['歡唱', '#6a1fb8', '#7dfcff'], ['麻將', '#0f7c50', '#fff0b0'], ['按摩', '#e0307e', '#fff6d0'], ['宵夜', '#ff7a1a', '#fff8d8'], ['電玩', '#1b3fb0', '#ffe53a'], ['旅社', '#c01f48', '#ffd9ea']].map(([t, b, f]) => textSign(t, 56, 112, b, f, { v: 1, bw: 4, k: 1.1 }));
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = 6 - i * 7.2 + (s > 0 ? 2 : 0), y = 5.6 + (i % 3) * .7, x = s * 9.7; F(box(1.3, 2.5, .18, 0x2e2450, x, y, z)); for (const q of [-1, 1]) B.add(vs[(i + (s > 0 ? 2 : 0)) % vs.length], plane(1.2, 2.4, x, y, z + q * .1, 0, q > 0 ? 0 : Math.PI)); }
  for (let i = -2; i < 3; i++) for (let k = 0; k < 3; k++) B.add(fac[(i + 6 + k) % fac.length], plane(5, 3, i * 5, 1.5 + k * 3, 13.6, 0, Math.PI));

  // ---------- 中央走道:座位區與垃圾桶 ----------
  [-2, -9.5, -20, -36, -41, -51].forEach((z, i) => {
    for (const a of [-.75, .75]) { F(box(1.15, .05, 1.15, i % 2 ? 0xf6f0e4 : 0xffc53a, 0, .74, z + a * 1.35), tube([0, 0, z + a * 1.35], [0, .74, z + a * 1.35], .05, 0x6a6393), cyl(.15, .12, .09, pick([0xfff4e4, 0xff8a5a]), .2, .81, z + a * 1.35), cyl(.11, .09, .16, 0x5ad1c8, -.26, .84, z + a * 1.35 + .2)); for (const s of [-1, 1]) F(cyl(.17, .2, .44, 0xe8394f, s * .85, .22, z + a * 1.35)); }
    solid(0, z, 1.4, 3.2);
  });
  for (const [x, z] of [[0, -5.8], [0, -25], [0, -32], [0, -46]]) { // 垃圾桶,明明就在旁邊
    [[-.36, 0x2f8fe0], [.36, 0x2fb094]].forEach(([a, c]) => F(cyl(.3, .25, .85, c, x + a, .43, z, 0, 0, 0, undefined, 14), cyl(.32, .32, .08, 0x2b2547, x + a, .88, z, 0, 0, 0, undefined, 14))); solid(x, z, 1.3, .7);
    F(tube([x, 0, z], [x, 3.6, z], .05, 0x4b4470)); G(ball(.17, .17, .17, 0xfff0b8, x, 3.7, z));
  }
  B.add(textSign('垃圾桶在這', 160, 40, '#1c8a5c', '#ffffff', { bw: 3, k: .9 }), plane(1.3, .34, 0, 1.75, -5.72), plane(1.3, .34, 0, 1.75, -31.92), plane(1.3, .34, 0, 1.75, -45.92));
  // 號碼牌機
  F(box(.34, 1.1, .3, 0xe8394f, -5.1, .55, -29.6), box(.4, .3, .34, 0xfff4e4, -5.1, 1.2, -29.6)); solid(-5.1, -29.6, .4, .35);
  B.add(textSign('號碼牌', 96, 40, '#ffd23a', '#c01f3c', { bw: 3 }), place(plane(.7, .3, 0, 0, 0), -5.1, 1.55, -29.5));
  // 排隊線與告示
  [[5.9, -12, 4, '雞排'], [-5.9, -28, 3, '章魚燒'], [5.9, -44, 4, '臭豆腐']].forEach(([x, z, n, name]) => {
    const s = Math.sign(x), len = n * 1.2 + .4, px = x - s * .78, hh = len * 50 | 0;
    flat(decal(72, hh, (g) => { g.fillStyle = '#ffd23a'; g.fillRect(0, 0, 5, hh); g.fillRect(67, 0, 5, hh); g.fillRect(0, 0, 72, 7); g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < n; i++) { const y = 35 + i * 60; g.fillStyle = i ? '#ffd23a' : '#ff5a6e'; g.beginPath(); g.arc(36, y, 22, 0, 7); g.fill(); g.fillStyle = '#2a1a48'; g.font = `900 32px ${FONT}`; g.fillText(i + 1, 36, y + 2); } }), 1.44, len, x, z - .7 + len / 2, .024);
    // 紅龍柱與發亮的圍欄帶
    for (let i = 0; i <= n; i++) { const q = z + .35 + i * (len - 1) / n; F(cyl(.17, .2, .06, 0x8f7a3a, px, .03, q), cyl(.035, .035, .95, 0xffc53a, px, .5, q), ball(.07, .07, .07, 0xffe36a, px, 1, q)); if (i < n) G(box(.03, .09, (len - 1) / n, 0xff3b5e, px, .86, q + (len - 1) / n / 2)); }
    // 隊尾告示牌
    const tz = z + len + .1; F(cyl(.22, .26, .08, 0x4b4470, x, .04, tz), tube([x, 0, tz], [x, 2.1, tz], .04, 0xb9c0da), box(1.9, .8, .1, 0x2a2048, x, 2.5, tz));
    const b = textSign(name + '排隊', 190, 80, '#ffd23a', '#c01f3c', { sub: '▼ 隊尾在這裡 ▼', bw: 5, k: 1.1 }); B.add(b, plane(1.84, .76, x, 2.5, tz + .06), plane(1.84, .76, x, 2.5, tz - .06, 0, Math.PI)); solid(x, tz, .3, .3);
  });
  // 吸菸區
  flat(decal(128, 128, (g) => { g.fillStyle = '#58e08a'; g.fillRect(0, 0, 128, 128); g.clearRect(7, 7, 114, 114); g.font = `900 34px ${FONT}`; g.textAlign = 'center'; g.fillText('吸菸區', 64, 112); }), 2, 2, -5.6, -15.4, .024);
  F(tube([-6.4, 0, -16.2], [-6.4, 2.4, -16.2], .04, 0xb9c0da), box(1.1, .5, .08, 0x163a30, -6.4, 2.3, -16.2)); B.add(textSign('吸菸區', 110, 48, '#1c8a5c', '#ffffff', { bw: 3, k: 1 }), plane(1.06, .46, -6.4, 2.3, -16.15));
  // 夜市裡的禁菸牌
  for (const [x, z] of [[-4.9, -5.5], [5, -20.5], [-4.9, -38]]) { F(tube([x, 0, z], [x, 2, z], .04, 0xb9c0da), box(1.3, .54, .08, 0x5a1030, x, 2, z)); B.add(textSign('禁止吸菸', 130, 52, '#d2203c', '#ffffff', { bw: 3, k: 1 }), plane(1.26, .5, x, 2, z + .05)); solid(x, z, .25, .25); }

  // ---------- 跨街燈串、燈籠、入口牌樓 ----------
  for (let z = 6; z > -60; z -= 6) for (let k = 0; k < 14; k++) { const f = (t) => [-7 + 14 * t, 5.6 - 3 * t * (1 - t), z + Math.sin(z) * .5]; F(tube(f(k / 14), f((k + 1) / 14), .015, 0x2b1a40, 5)); const p = f(k / 14); if (z % 12) G(ball(.085, .1, .085, [0xffe9a0, 0xff7fb2, 0x7de8ff, 0xffb04a][k % 4], p[0], p[1] - .12, p[2], undefined, 7)); else if (k % 2) G(place(loft([[-.24, .1, .1, 0, 0, 0xc01836], [-.12, .25, .25, 0, 0, 0xf03a3c], [.12, .25, .25, 0, 0, 0xff5a44], [.24, .1, .1, 0, 0, 0xc01836]], 0xff4040, undefined, 10), p[0], p[1] - .34, p[2])); }
  for (const x of [-5.6, 5.6]) { F(box(.7, 6, .7, 0x3a2a78, x, 3, -1)); for (let k = 0; k < 7; k++) G(box(.74, .07, .74, k % 2 ? 0xff5fa2 : 0x5ad1ff, x, .6 + k * .85, -1)); solid(x, -1, .9, .9); }
  B.add(textSign('正義夜市', 320, 80, '#c01f48', '#ffe36a', { border: '#7dfcff', bw: 6, sh: '#0008', k: 1.15 }), plane(8.4, 2.1, 0, 6.6, -.6)); F(box(8.8, 2.4, .3, 0x2a1a50, 0, 6.6, -.8)); G(box(11.8, .12, .4, 0xff5fa2, 0, 5.3, -.9), box(11.8, .12, .4, 0x5ad1ff, 0, 7.95, -.9));

  // 停在入口的機車
  for (let i = 0; i < 6; i++) for (const g of scooter(pick([0xe8394f, 0x2f8fe0, 0xffb52e, 0x2fb094]))) F(place(g, -5.6 + i * .8, 0, 12.2, 0, .1));
  solid(-3.6, 12.2, 5.2, 1.6);

  // ---------- 舞台廣場 ----------
  const g = plane(ARENA * 2 + 1, END - BACK + 1, 0, 0, 0, -Math.PI / 2); { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 9, u.getY(i) * 8); } B.add(toon({ map: floorTile(), color: 0xa890d0 }), place(g, 0, .022, (END + BACK) / 2));
  F(box(15, 1.1, 4, 0x3a2a78, 0, .55, BACK - 1.8), box(15.4, .14, 4.3, 0xffc53a, 0, 1.14, BACK - 1.8), box(15, 5.4, .3, 0x1f1642, 0, 3.8, BACK - 3.6)); for (const x of [-7.4, 7.4]) F(box(.5, 6.4, .5, 0x8f98c0, x, 3.2, BACK - 1)); F(box(15.4, .5, .5, 0x8f98c0, 0, 6.4, BACK - 1));
  B.add(glowTex(canvasTex(360, 120, (g) => { for (let y = 0; y < 120; y += 4) for (let x = 0; x < 360; x += 4) { const v = Math.sin(x * .03 + y * .05) + Math.sin(y * .09 - x * .015); g.fillStyle = v > .7 ? '#ff4fa0' : v > 0 ? '#7a2ad8' : v > -.8 ? '#2a3ad0' : '#1a1a70'; g.fillRect(x, y, 3, 3); } g.font = `900 52px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#1a1238'; g.fillText('里長請你逛夜市', 183, 79); g.fillStyle = '#ffe36a'; g.fillText('里長請你逛夜市', 180, 76); }), 1), plane(13.5, 4.5, 0, 3.8, BACK - 3.42));
  for (let i = 0; i < 9; i++) G(cyl(.16, .16, .1, [0xff5fa2, 0x7de8ff, 0xffe36a][i % 3], -6 + i * 1.5, 6.1, BACK - .7, Math.PI / 2));
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z = END - 3 - i * 4.4; if (i < 5) stall([3, 7, 2, 11, 5][i], s * (ARENA + 1.1), z, -s * Math.PI / 2); }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) B.add(fac[(k + 5) % fac.length], plane(5.6, 3, s * 9.7, 1.5 + k * 3, END + .9, 0, Math.PI));
  // 燈柱(大媽會撞上去)
  for (const [x, z] of [[-6, -67.5], [6, -67.5], [-6, -78], [6, -78]]) { F(cyl(.3, .36, 5.4, 0xd2283c, x, 2.7, z, 0, 0, 0, undefined, 14), cyl(.5, .56, .5, 0x4b4470, x, .25, z, 0, 0, 0, undefined, 14)); for (let k = 0; k < 3; k++) F(cyl(.33, .345, .2, 0xffc53a, x, .9 + k * .5, z, 0, 0, 0, undefined, 14)); G(ball(.42, .42, .42, 0xfff0b8, x, 5.7, z)); solid(x, z, .9, .9); }
  for (const [x, z] of [[-10.4, -72], [10.4, -73]]) { for (let k = 0; k < 4; k++) F(box(.9, .5, .7, pick([0xffc53a, 0x2f8fe0, 0xe8394f]), x + (k % 2) * .95 - .45, .25 + (k > 1 ? .5 : 0), z)); solid(x, z, 2, .9); }
  B.build(scene);

  // ---------- 垃圾山(達標後清掉) ----------
  const gate = new THREE.Group(), K = new Batch(); for (let i = 0; i < 70; i++) { const u = R() * 2 - 1, h = R(); K.add(flatMat, ball(.4 + R() * .25, .34 + R() * .15, .4, pick([0x3a3364, 0x2b2547, 0x4a4a80, 0xf0f0ff, 0xff8ac0]), u * 6.6, .3 + h * 1.9 * (1 - Math.abs(u) * .35), -58 + (R() - .5) * 1.6, undefined, 8)); if (i < 24) K.add(flatMat, box(.5, .36, .4, pick([0xd09a62, 0xe0b27a]), (R() * 2 - 1) * 6.4, .2 + R() * 1.4, -57.2 + R() * .4, 0, R() * 3)); }
  K.add(textSign('垃圾不落地', 200, 50, '#ffd23a', '#c01f3c', { bw: 4 }), plane(3.4, .85, 0, 2.5, -56.9)); K.build(gate); scene.add(gate);

  // ---------- 遠方摩天輪 ----------
  const wheel = new THREE.Group(), far = toon({ vertexColors: true, fog: false }), W = []; const lit = glowMat.clone(); lit.fog = false; lit.onBeforeCompile = glowMat.onBeforeCompile; lit.customProgramCacheKey = () => 'glownf'; lit.vertexColors = true;
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, b = (i + 1) / 24 * 6.283; W.push(tube([Math.cos(a) * 15, Math.sin(a) * 15, 0], [Math.cos(b) * 15, Math.sin(b) * 15, 0], .16, i % 2 ? 0xff5fa2 : 0x9a6aff, 31)); if (i % 2) W.push(tube([0, 0, 0], [Math.cos(a) * 15, Math.sin(a) * 15, 0], .08, 0x5a6ae0, 31)); else W.push(ball(.75, .75, .5, [0xffe36a, 0x7de8ff, 0xff8ac0][i / 2 % 3], Math.cos(a) * 15.6, Math.sin(a) * 15.6, 0, undefined, 8)); }
  const wm = new Batch(); wm.add(lit, ...W); wm.build(wheel); wheel.position.set(13, 19, -112); const legs = new Batch(); legs.add(far, tube([13, 19, -112.5], [7, 0, -112], .35, 0x4a3a90), tube([13, 19, -112.5], [19, 0, -112], .35, 0x4a3a90)); legs.build(scene); scene.add(wheel);
  return { col, isOpen, gate, update(dt, t, fx, pos) { wheel.rotation.z += dt * .06; for (const s of steam) if (Math.abs(s[2] - pos.z) < 16 && Math.random() < dt * 2.2) fx.smoke(new THREE.Vector3(s[0] + (Math.random() - .5), s[1], s[2] + (Math.random() - .5)), 1.5); } };
}
