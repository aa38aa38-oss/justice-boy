// 第二關尾聲場景:高鐵車廂。座位朝向 +z(玩家從車頭往車尾走,正面看到乘客)
import * as THREE from 'three';
import { toon, glowMat, canvasTex, rng } from './gfx.js';
import { Batch, box, cyl, plane, place, newId } from './geo.js';
import { textSign, decal } from './city.js';

export const ROW = 1.78, XS = [-2.42, -1.73, -1.04, 1.04, 1.73]; // 靠窗、中間、走道 | 走道、靠窗
export const rowZ = (car, r) => (car ? -15.3 : 1.2) - r * ROW; // 每節 6 排
export const tilt = {}; // 椅背傾斜角:乘客改過自新後會變回 0
const L = -2.86, R = 2.18, H = 2.55, ROWS = 6, FRONT = 5.4, END1 = -8.8, IN2 = -13.4, END2 = -25.3;
const ZONES = [[L, R, END1, FRONT], [-.72, .72, IN2 - 1, END1 + 1], [-1.7, 1.5, IN2 + .7, END1 - .7], [L, R, END2, IN2]];
const isOpen = (x, z, r = 0) => ZONES.some(q => x > q[0] + r && x < q[1] - r && z > q[2] + r && z < q[3] - r);
const FONT = '"Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif';

export function buildTrain(scene, cast) {
  const rnd = rng(31), pick = (a) => a[rnd() * a.length | 0], B = new Batch(), col = [];
  const mat = toon({ vertexColors: true, emissive: 0x2a2440 }); mat.userData.noCast = 1; const F = (...g) => B.add(mat, ...g), G = (...g) => B.add(glowMat, ...g);
  const tex = (w, h, d, o = {}) => { const m = toon({ map: canvasTex(w, h, d, { repeat: true }), ...o }); m.userData.noCast = 1; return m; };
  const MID = (L + R) / 2, WIDE = R - L;

  // ---------- 地板、天花板、牆 ----------
  const span = (a, b) => [(a + b) / 2, Math.abs(a - b)];
  for (const [a, b] of [[FRONT, END1], [IN2, END2]]) {
    const [z, len] = span(a, b);
    F(box(WIDE, .1, len, 0x5a5f8c, MID, -.05, z), box(WIDE + .1, .1, len, 0xeceffc, MID, H + .05, z)); // 地板、天花板
    const carpet = tex(32, 32, (g) => { g.fillStyle = '#6a4fa0'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#7d62b8'; for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) if ((i + k) % 2) g.fillRect(i * 8 + 2, k * 8 + 2, 4, 4); g.fillStyle = '#ffa040'; g.fillRect(0, 0, 2, 32); g.fillRect(30, 0, 2, 32); });
    const c = plane(1.3, len, 0, 0, 0, -Math.PI / 2), u = c.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) * len / 1.3); B.add(carpet, place(c, 0, .012, z));
    G(box(.16, .04, len - .6, 0xfff4dc, -.62, H - .02, z), box(.16, .04, len - .6, 0xfff4dc, .62, H - .02, z));
    F(box(1, .06, len, 0xd4daf0, 0, H - .03, z));
    for (const [x, s] of [[L, 1], [R, -1]]) {
      F(box(.1, .92, len, 0xe4e8f8, x - s * .05, .46, z), box(.1, .72, len, 0xe4e8f8, x - s * .05, H - .36, z), box(.14, .08, len, 0xff8a2a, x, .9, z), box(.2, .16, len, 0x8f98c0, x + s * .08, .1, z));
      for (let k = 0; k <= ROWS; k++) { const q = Math.min(a, b) + .3 + k * (len - .6) / ROWS; F(box(.13, .96, .34, 0xf4f6ff, x - s * .04, 1.37, q)); }
      // 行李架與行李
      F(box(.62, .05, len - .4, 0xb8c0dc, x + s * .3, 1.98, z), box(.04, .12, len - .4, 0x8f98c0, x + s * .6, 2.02, z));
      for (let q = Math.min(a, b) + 1; q < Math.max(a, b) - .8; q += .75 + rnd() * .9) { const w = .4 + rnd() * .25, h = .24 + rnd() * .12; F(box(.42, h, w, pick([0xe8394f, 0x2f8fe0, 0xffc53a, 0x2fb094, 0x8a4fd8, 0x3a3364, 0xff8ac0]), x + s * .3, 2.01 + h / 2, q)); F(box(.05, .03, .14, 0x2a2048, x + s * .52, 2.03 + h * .5, q)); }
    }
  }
  // 隔間牆、自動門、車廂間走道
  const wall = (z, face) => {
    for (const [a, b] of [[L, -.66], [.66, R]]) { const [x, w] = span(a, b); F(box(w, H, .12, 0xf0f2fe, x, H / 2, z)); } F(box(1.4, H - 2.1, .12, 0xf0f2fe, 0, (H + 2.1) / 2, z));
    for (const s of [-1, 1]) F(box(.07, 2.1, .16, 0xff8a2a, s * .67, 1.05, z));
    F(box(1.2, .28, .08, 0x140f30, 0, 2.27, z + face * .08));
  };
  wall(END1, 1); wall(IN2, -1); wall(END2, 1);
  const led = (t, c, x, z, ry = 0) => { const m = textSign(t, 240, 50, '#140f30', c, { bw: 2, k: 1 }); m.userData.noCast = 1; if (m.emissive) m.emissiveIntensity = 1; B.add(m, plane(1.16, .25, x, 2.27, z, 0, ry)); };
  led('請將手機調成靜音', '#ffb04a', 0, END1 + .13); led('座位是一人一個', '#7dfcff', 0, END2 + .13); led('第 2 車 自由座', '#8dff9a', 0, IN2 - .13, Math.PI);
  { const [z, len] = span(END1, IN2); F(box(3.6, .1, len, 0x8088b0, -.1, -.05, z), box(3.6, .1, len, 0xdfe4f8, -.1, H + .05, z), box(.1, H, len, 0xd8def4, -1.75, H / 2, z), box(.1, H, len, 0xd8def4, 1.55, H / 2, z)); G(box(1.2, .04, .2, 0xfff4dc, 0, H - .02, z));
    F(box(.06, 1.9, 1, 0x9aa4cc, -1.67, .98, z), box(.06, 1.9, 1, 0x9aa4cc, 1.47, .98, z)); G(box(.07, .5, .4, 0x3a4a9a, -1.65, 1.45, z), box(.07, .5, .4, 0x3a4a9a, 1.45, 1.45, z));
    for (const [t, bg, x, ry] of [['講電話請到這裡', '#1c8a5c', -1.66, Math.PI / 2], ['洗手間', '#2c4fc0', 1.46, -Math.PI / 2]]) { const m = textSign(t, 180, 44, bg, '#ffffff', { bw: 3 }); m.userData.noCast = 1; B.add(m, plane(1.3, .32, x, 2.2, z, 0, ry)); } }
  F(box(1.3, 2.1, .06, 0x9aa4cc, 0, 1.05, END2 - .02), box(.03, 2.1, .08, 0x5a5f8c, 0, 1.05, END2), box(.3, .6, .08, 0x2a3f98, -.33, 1.45, END2), box(.3, .6, .08, 0x2a3f98, .33, 1.45, END2)); // 車尾的門關著
  // 車頭那面牆
  F(box(WIDE, H, .12, 0xf0f2fe, MID, H / 2, FRONT + .06), box(1.3, 2.1, .1, 0x9aa4cc, 0, 1.05, FRONT - .02)); { const m = textSign('正義高鐵', 200, 60, '#ff7a1a', '#ffffff', { bw: 4 }); m.userData.noCast = 1; B.add(m, plane(1.5, .45, 0, 2.3, FRONT - .02, 0, Math.PI)); }

  // ---------- 座椅 ----------
  const BLUE = 0x3a62d0, DARK = 0x2a3f98, moving = [];
  const taken = new Map(cast.filter(o => o.tilt).map(o => [o.x.toFixed(2) + '_' + o.row, o.tilt]));
  const back = (add, x, z) => add(box(.6, .8, .15, BLUE, x, .84, z), box(.44, .24, .09, 0xf4f6ff, x, 1.13, z + .06), box(.5, .42, .04, DARK, x, .8, z - .09), box(.46, .04, .05, 0xb8c0dc, x, .64, z - .12));
  for (const car of [0, 1]) for (let r = 0; r < ROWS; r++) { const z = rowZ(car, r);
    for (const x of XS) {
      F(box(.6, .16, .6, BLUE, x, .42, z + .3), box(.56, .1, .5, 0x4a4f78, x, .3, z + .28), box(.1, .3, .4, 0x5a5f8c, x, .14, z + .25));
      const key = taken.get(x.toFixed(2) + '_' + car + r);
      if (!key) back(F, x, z); else { const g = new THREE.Group(), K = new Batch(); g.userData.move = 1; g.position.set(x, .45, z); back((...q) => K.add(mat, ...q.map(e => place(e, -x, -.45, -z))), x, z); K.build(g); scene.add(g); moving.push([key, g]); }
    }
    for (const [a, b] of [[XS[0], XS[2]], [XS[3], XS[4]]]) { const x0 = a - .34, x1 = b + .34; for (let x = x0; x <= x1 + .01; x += .69) F(box(.07, .06, .46, 0xd8def4, x, .66, z + .26), box(.06, .3, .1, 0x8f98c0, x, .5, z + .1)); col.push([x0, x1, z - .1, z + .1, 1.15], [x0, x1, z + .1, z + .62, .5]); }
    const m = decal(40, 20, (g) => { g.fillStyle = '#2a2048'; g.fillRect(0, 0, 40, 20); g.fillStyle = '#ffe36a'; g.font = `900 15px ${FONT}`; g.textAlign = 'center'; g.fillText(r + 1 + (car ? ROWS : 0) + '排', 20, 16); }); for (const [x, s] of [[-.72, 1], [.72, -1]]) B.add(m, plane(.22, .11, x + s * .025, 1.0, z, 0, s * Math.PI / 2));
  }
  B.build(scene);

  // ---------- 窗外:夜景往後飛 ----------
  const strips = [], view = (w, h, d, x, y, hh, len, sp) => { const t = canvasTex(w, h, d, { repeat: true }); t.repeat.set(len / (hh * w / h), 1); for (const s of [-1, 1]) { const q = t.clone(); q.needsUpdate = true; q.repeat.copy(t.repeat); const m = toon({ map: q, emissiveMap: q, emissive: 0xffffff, color: 0, alphaTest: .5, fog: false }); m.userData.noCast = 1; const K = new Batch(); K.add(m, plane(len, hh, s * x, y, -10, 0, -s * Math.PI / 2)); K.build(scene); strips.push([q, s * sp / (hh * w / h)]); } };
  view(512, 128, (g) => { const k = g.createLinearGradient(0, 0, 0, 128); k.addColorStop(0, '#1b1450'); k.addColorStop(.6, '#7a2f8c'); k.addColorStop(1, '#ff7ab0'); g.fillStyle = k; g.fillRect(0, 0, 512, 128); g.fillStyle = '#fff2c8'; g.beginPath(); g.arc(120, 32, 12, 0, 7); g.fill(); for (let i = 0; i < 60; i++) { g.fillRect(rnd() * 512 | 0, rnd() * 60 | 0, 1, 1); } g.fillStyle = '#3a2470'; for (let x = 0; x < 512; x += 2) { const h = 26 + Math.sin(x / 512 * 6.283 * 2) * 12 + Math.sin(x / 512 * 6.283 * 5) * 6; g.fillRect(x, 128 - h, 2, h); } }, 26, 4, 17, 110, .8);
  view(512, 128, (g) => { for (let x = 0; x < 500;) { const w = 14 + rnd() * 30 | 0, h = 24 + rnd() * 78 | 0; g.fillStyle = pick(['#2a1f5c', '#33246a', '#241a50']); g.fillRect(x, 128 - h, w, h); for (let y = 128 - h + 4; y < 124; y += 6) for (let q = x + 3; q < x + w - 3; q += 5) if (rnd() < .5) { g.fillStyle = pick(['#ffe08a', '#ff9ad0', '#7de8ff', '#ffc060']); g.fillRect(q, y, 2, 3); } x += w + (rnd() * 8 | 0); } }, 15, 1.4, 6.5, 100, 9);
  view(256, 64, (g) => { g.fillStyle = '#c8d0ec'; g.fillRect(20, 0, 5, 64); g.fillStyle = '#4a4080'; g.fillRect(0, 50, 256, 14); g.fillStyle = '#ffa040'; g.fillRect(0, 50, 256, 2); for (let i = 0; i < 6; i++) { g.fillStyle = '#ffffff'; g.fillRect(rnd() * 200 | 0, 6 + i * 7, 40, 1); } }, 5, 1.1, 3.4, 90, 34);

  return { col, isOpen, update(dt) { for (const [t, v] of strips) t.offset.x = (t.offset.x + v * dt) % 1; for (const [k, g] of moving) g.rotation.x += ((tilt[k] || 0) - g.rotation.x) * Math.min(1, dt * 5); } };
}
