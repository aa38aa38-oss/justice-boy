// 傑尼龜的雙手、重裝正義水槍砲,以及墨鏡笑臉頭像
import * as THREE from 'three';
import { flatMat, glowMat } from './gfx.js';
import { loft, ball, box, cyl, tube, merge, place, newId } from './geo.js';

const SK = 0x6cc4ea, SKD = 0x4a9fd4;

export function makeWeapon() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(52, 1, .01, 10);
  scene.add(new THREE.HemisphereLight(0xffc4e4, 0x5a3fa0, 2));
  const l = new THREE.DirectionalLight(0xffe2c0, 3.2); l.position.set(-2, 4, 2.5); scene.add(l);
  const g = new THREE.Group(); scene.add(g);
  const add = (p, gs, mat = flatMat) => { const m = new THREE.Mesh(merge(gs), mat); m.frustumCulled = false; p.add(m); return m; };
  const fwd = (gs, x, y, z) => gs.map(q => place(q, x, y, z, -Math.PI / 2)); // Y 軸轉成朝前(-Z)

  const blue = 0x2f62dc, blueD = 0x2140a4, or = 0xff9a2a, met = 0xb9bfe0, dk = 0x322c5c;
  const gun = new THREE.Group(); g.add(gun);
  // 主機身
  add(gun, [
    ...fwd([loft([[-.6, .1, .105], [-.14, .106, .11], [.16, .112, .115], [.22, .1, .1], [.24, .085, .085]], blue, undefined, 26)], 0, 0, 0),
    ...fwd([loft([[-.16, .118, .121], [-.1, .118, .121]], dk, undefined, 26)], 0, 0, 0),
    ...fwd([loft([[-.02, .119, .122], [.02, .121, .124]], or, undefined, 18), loft([[.17, .118, .121], [.205, .113, .116]], or, undefined, 18)], 0, 0, 0),
    box(.05, .06, .3, blueD, 0, .115, -.02), box(.03, .03, .22, or, 0, .155, -.02),
    box(.022, .05, .16, blueD, -.112, .0, -.07), box(.022, .05, .16, blueD, .112, 0, -.07),
    ...[0, 1, 2].map(i => box(.014, .046, .02, 0xffd45a, -.126, 0, -.025 - i * .042)),
    box(.07, .17, .07, dk, .02, -.17, .06, -.3),
  ]);
  // 砲管
  const barrel = new THREE.Group(); gun.add(barrel);
  add(barrel, [
    ...fwd([loft([[.22, .07, .07], [.5, .07, .07]], met, undefined, 18), loft([[.28, .082, .082], [.31, .082, .082]], dk, undefined, 18), loft([[.36, .082, .082], [.39, .082, .082]], dk, undefined, 18)], 0, 0, 0),
    ...fwd([loft([[.46, .075, .075], [.49, .112, .112], [.59, .122, .122], [.61, .112, .112], [.611, .086, .086], [.56, .075, .075]], blue, undefined, 20), loft([[.515, .124, .124], [.545, .126, .126]], or, undefined, 20)], 0, 0, 0),
    ...fwd([cyl(.08, .08, .01, 0x1a1740, 0, 0, 0)], 0, 0, -.595),
    ...[0, 1, 2, 3, 4, 5].map(i => { const a = i / 6 * 6.283; return ball(.013, .013, .012, 0xe9ecff, Math.cos(a) * .1, Math.sin(a) * .1, -.61, undefined, 6); }),
  ]);
  // 雙水瓶:水量看得見
  const tanks = [];
  for (const s of [-1, 1]) {
    add(gun, [...fwd([loft([[-.112, .03, .03], [-.11, .043, .043], [-.08, .046, .046]], dk, undefined, 14), loft([[.07, .046, .046], [.1, .043, .043], [.125, .02, .02]], met, undefined, 14), cyl(.012, .012, .04, or, 0, -.125, 0)], s * .058, .138, .03), tube([s * .058, .138, -.09], [s * .045, .05, -.25], .016, 0xff5a6a)]);
    const w = add(gun, [...fwd([loft([[0, .041, .041], [.15, .041, .041]], 0x1ba2e6, undefined, 14)], 0, 0, 0), box(.01, .008, .15, 0x9fe9ff, -.016, .037, -.075)], glowMat);
    w.position.set(s * .058, .138, .11); tanks.push(w);
  }
  // 壓力表
  add(gun, [...fwd([], 0, 0, 0), cyl(.034, .034, .03, met, 0, .185, .15, Math.PI / 2), cyl(.027, .027, .032, 0xfff6e0, 0, .185, .151, Math.PI / 2)]);
  const needle = add(gun, [box(.006, .024, .004, 0xe02040, 0, .01, 0)]); needle.position.set(0, .185, .17);

  // 圓胖的龜手:三指、淡藍
  const hand = (id) => [loft([[.05, .048, .048], [0, .062, .056], [-.06, .064, .05], [-.085, .045, .035]], SK, id, 14)];
  const finger = (x, y, z, rx, id, rz = 0) => place(loft([[.01, .022, .022], [-.04, .026, .026], [-.068, .02, .02], [-.078, .006, .006]], SK, id, 10), x, y, z, rx, 0, rz);
  const rId = newId(), right = new THREE.Group(); gun.add(right);
  add(right, [...hand(rId).map(q => place(q, .05, -.15, .1, -.9, 0, .3)), finger(.015, -.15, .025, -1.5), finger(.03, -.2, .035, -1.5), finger(.09, -.12, .04, -1.2),
    loft([[-.62, .115, .115, .36, .42], [-.4, .095, .095, .24, .3], [-.2, .062, .062, .08, .14]], SK, rId, 16), loft([[-.335, .098, .098, .19, .25], [-.295, .092, .092, .165, .225]], 0xf4f0ff, undefined, 16), loft([[-.31, .1, .1, .175, .235], [-.3, .1, .1, .168, .228]], 0xe8394f, undefined, 16)]);
  const lId = newId(), left = this_left(); gun.add(left);
  function this_left() {
    const q = new THREE.Group();
    add(q, [place(loft([[.07, .04, .06], [.04, .058, .075], [-.04, .062, .075], [-.09, .05, .055]], SK, lId, 16), -.1, -.01, -.35, 0, 0, -.35), finger(-.075, .045, -.3, 0, undefined, 1.75), finger(-.075, .05, -.35, 0, undefined, 1.75), finger(-.075, .045, -.4, 0, undefined, 1.75),
      loft([[-.66, .125, .125, -.62, .2], [-.42, .1, .1, -.42, -.06], [-.08, .055, .055, -.14, -.35]], SK, lId, 16), loft([[-.36, .098, .098, -.365, -.12], [-.31, .093, .093, -.318, -.165]], 0xf4f0ff, undefined, 16), loft([[-.34, .102, .102, -.345, -.138], [-.327, .102, .102, -.333, -.15]], 0xe8394f, undefined, 16),
      place(tagShade(), 0, 0, 0)]);
    return q;
  }
  function tagShade() { return ball(.012, .006, .012, SKD, -.13, -.03, -.36, lId, 6); }
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0, -.62); gun.add(muzzle);

  g.position.set(.275, -.24, -.8); g.rotation.set(.05, .16, 0);
  const base = g.position.clone();
  let kick = 0, spin = 0, spinT = 0;
  return {
    scene, cam, muzzle,
    shoot(p) { kick = Math.min(1.2, kick + p); }, swap() { spinT += Math.PI * 2; },
    update(dt, t, bob, water, look, stream) {
      kick += (0 - kick) * Math.min(1, dt * 9); spin += (spinT - spin) * Math.min(1, dt * 9); barrel.rotation.z = spin;
      const j = stream ? (Math.random() - .5) * .008 : 0;
      g.position.set(base.x + Math.sin(bob) * .011 - look.x * .02 + j, base.y - Math.abs(Math.cos(bob)) * .012 + Math.sin(t * 1.7) * .003 + look.y * .02 + j, base.z + kick * .15);
      g.rotation.x = .07 + kick * .2; g.rotation.z = Math.sin(bob) * .012;
      for (const w of tanks) w.scale.z = Math.max(.02, water); needle.rotation.z = 1.6 - water * 3.2;
    },
  };
}

// ---------- 墨鏡+猥瑣笑臉頭像 ----------
const PAL = ['#1a1238', '#6cc4ea', '#a4e4f8', '#4595cf', '#2f6fae', '#ffffff', '#d5d9f0', '#e8394f', '#8c1f42', '#ffd04a', '#ff8fa4', '#2b2547', '#5a4b9a', '#8a6cd8', '#3fd0ff', '#c8743c', '#e9a35a', '#7a3f34'].map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5), 16)]);
const cache = {};
export function portrait(mood, size = 84) {
  const key = mood + size; if (cache[key]) return cache[key];
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(size / 100, size / 100); g.lineJoin = g.lineCap = 'round';
  const O = '#1a1238', sh = (path, fill, lw = 3) => { g.beginPath(); path(); g.fillStyle = fill; g.fill(); if (lw) { g.strokeStyle = O; g.lineWidth = lw; g.stroke(); } };
  const ell = (x, y, a, b, r = 0) => () => g.ellipse(x, y, a, b, r, 0, 7);
  // 龜殼與肩膀
  sh(ell(50, 104, 45, 30), '#c8743c', 3); sh(ell(50, 107, 35, 25), '#e9a35a', 2.5);
  sh(() => { g.moveTo(34, 74); g.lineTo(66, 74); g.lineTo(70, 100); g.lineTo(30, 100); }, '#4595cf');
  // 頭:上圓下寬的大餅臉
  const head = () => { g.moveTo(50, 5); g.bezierCurveTo(78, 5, 89, 25, 89, 46); g.bezierCurveTo(95, 60, 90, 78, 72, 85); g.bezierCurveTo(60, 90, 40, 90, 28, 85); g.bezierCurveTo(10, 78, 5, 60, 11, 46); g.bezierCurveTo(11, 25, 22, 5, 50, 5); };
  sh(head, '#6cc4ea', 0);
  g.save(); g.beginPath(); head(); g.clip();
  g.fillStyle = '#4595cf'; g.beginPath(); g.rect(0, 0, 100, 100); g.ellipse(45, 41, 45, 43, 0, 0, 7, true); g.fill('evenodd');
  g.fillStyle = '#a4e4f8'; g.beginPath(); g.ellipse(35, 17, 14, 7, -.45, 0, 7); g.fill();
  g.restore(); g.beginPath(); head(); g.strokeStyle = O; g.lineWidth = 3.4; g.stroke();
  const bad = mood === 'oops', cry = mood === 'cry', smug = mood === 'smug', judge = mood === 'judge';
  // 眼睛
  const eye = (x, s) => {
    if (cry) { g.strokeStyle = O; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x - 10, 45); g.quadraticCurveTo(x, 36, x + 10, 45); g.stroke(); sh(() => { g.moveTo(x - 6, 47); g.lineTo(x + 6, 47); g.lineTo(x + 9, 86); g.lineTo(x - 9, 86); }, '#3fd0ff', 2); g.fillStyle = '#ffffff'; g.fillRect(x - 3, 50, 3, 32); return; }
    sh(ell(x, 45, 13, bad ? 14 : 10), '#ffffff', 2.6); const px = x + (bad ? 0 : judge ? -4 : 3), py = bad ? 46 : 47;
    sh(ell(px, py, bad ? 3.5 : 6, bad ? 4 : 6.5), '#8c1f42', 0); sh(ell(px + .5, py, bad ? 2 : 3.4, bad ? 2.2 : 4), O, 0); g.fillStyle = '#fff'; g.fillRect(px - 3, py - 4, 3, 3);
    if (!bad) { g.save(); g.beginPath(); g.ellipse(x, 45, 14, 11, 0, 0, 7); g.clip(); g.fillStyle = '#4595cf'; g.fillRect(x - 16, 30, 32, judge ? 14 : 11); g.restore(); g.strokeStyle = O; g.lineWidth = 3; g.beginPath(); const y = judge ? 44 : 41; g.moveTo(x - 14, y + s * (judge ? -2.5 : 1.5)); g.lineTo(x + 14, y - s * (judge ? -2.5 : 1.5)); g.stroke(); g.strokeStyle = '#2f6fae'; g.lineWidth = 2; g.beginPath(); g.arc(x, 50, 11, .5, 2.6); g.stroke(); }
  };
  eye(31, -1); eye(69, 1);
  // 鼻孔與臉頰
  g.fillStyle = O; g.fillRect(45, 55, 3, 2.5); g.fillRect(53, 55, 3, 2.5);
  if (!cry) { g.fillStyle = '#ff8fa4'; g.beginPath(); g.ellipse(17, 60, 6, 3.5, 0, 0, 7); g.ellipse(83, 60, 6, 3.5, 0, 0, 7); g.fill(); }
  // 嘴
  if (cry) { sh(() => { g.moveTo(34, 78); g.quadraticCurveTo(50, 54, 66, 78); g.quadraticCurveTo(50, 84, 34, 78); }, '#8c1f42', 3); sh(ell(50, 77, 8, 3.5), '#ff8fa4', 0); }
  else if (bad) { sh(() => { g.moveTo(31, 72); for (let i = 0; i <= 8; i++) g.lineTo(31 + i * 4.75, i % 2 ? 66 : 71); g.lineTo(69, 79); for (let i = 8; i >= 0; i--) g.lineTo(31 + i * 4.75, i % 2 ? 76 : 80); }, '#ffffff', 3); sh(() => { g.moveTo(88, 14); g.quadraticCurveTo(96, 28, 88, 31); g.quadraticCurveTo(80, 28, 88, 14); }, '#3fd0ff', 2.4); }
  else if (judge) { g.strokeStyle = O; g.lineWidth = 3.6; g.beginPath(); g.moveTo(34, 74); g.quadraticCurveTo(52, 64, 68, 75); g.stroke(); }
  else { // 招牌露齒笑
    const m = () => { g.moveTo(14, 57); g.quadraticCurveTo(50, smug ? 70 : 68, 86, 57); g.quadraticCurveTo(84, 85, 50, 85); g.quadraticCurveTo(16, 85, 14, 57); };
    sh(m, '#ffffff', 0); g.save(); g.beginPath(); m(); g.clip(); g.fillStyle = '#d5d9f0'; g.fillRect(0, 79, 100, 10); g.strokeStyle = O; g.lineWidth = 1.7;
    for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(50 + i * 8, 54); g.quadraticCurveTo(50 + i * 7.6, 72, 50 + i * 6.2, 88); g.stroke(); } g.beginPath(); g.moveTo(12, 64); g.quadraticCurveTo(50, 84, 88, 64); g.stroke(); g.restore();
    g.beginPath(); m(); g.strokeStyle = O; g.lineWidth = 3.4; g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(10, 52); g.quadraticCurveTo(12, 60, 17, 61); g.moveTo(90, 52); g.quadraticCurveTo(88, 60, 83, 61); g.stroke();
  }
  // 墨鏡:平常推在額頭,得意時戴上,闖禍時滑落
  g.save(); if (smug) g.translate(0, 23); else if (bad) { g.translate(6, 8); g.rotate(.22); } else if (cry) { g.translate(-3, -1); g.rotate(-.1); }
  const lens = (x) => () => { g.moveTo(x - 17, 13); g.lineTo(x + 17, 13); g.quadraticCurveTo(x + 18, 32, x + 3, 33); g.quadraticCurveTo(x - 16, 33, x - 17, 13); };
  if (!bad) { g.strokeStyle = O; g.lineWidth = 4; g.beginPath(); g.moveTo(13, 17); g.lineTo(smug ? 8 : 18, 22); g.moveTo(87, 17); g.lineTo(smug ? 92 : 82, 22); g.stroke(); }
  for (const x of [31, 69]) { sh(lens(x), '#2b2547', 3.4); g.save(); g.beginPath(); lens(x)(); g.clip(); g.fillStyle = '#5a4b9a'; g.beginPath(); g.moveTo(x - 10, 12); g.lineTo(x - 1, 12); g.lineTo(x - 13, 34); g.lineTo(x - 22, 34); g.fill(); g.fillStyle = '#8a6cd8'; g.beginPath(); g.moveTo(x + 4, 12); g.lineTo(x + 8, 12); g.lineTo(x - 4, 34); g.lineTo(x - 8, 34); g.fill(); g.restore(); }
  g.strokeStyle = O; g.lineWidth = 5; g.beginPath(); g.moveTo(44, 16); g.lineTo(56, 16); g.stroke(); g.fillStyle = '#ffd04a'; g.fillRect(14, 12, 5, 3); g.fillRect(81, 12, 5, 3);
  if (smug) { g.fillStyle = '#ffffff'; g.beginPath(); const x = 84, y = 14; g.moveTo(x, y - 12); g.lineTo(x + 2.5, y - 2.5); g.lineTo(x + 12, y); g.lineTo(x + 2.5, y + 2.5); g.lineTo(x, y + 12); g.lineTo(x - 2.5, y + 2.5); g.lineTo(x - 12, y); g.lineTo(x - 2.5, y - 2.5); g.fill(); }
  g.restore();
  // 收斂到固定色盤 → 乾淨像素
  const d = g.getImageData(0, 0, size, size), a = d.data;
  for (let i = 0; i < a.length; i += 4) { if (a[i + 3] < 120) { a[i + 3] = 0; continue; } let b = 1e9, k = 0; for (let q = 0; q < PAL.length; q++) { const e = (a[i] - PAL[q][0]) ** 2 + (a[i + 1] - PAL[q][1]) ** 2 + (a[i + 2] - PAL[q][2]) ** 2; if (e < b) { b = e; k = q; } } a[i] = PAL[k][0]; a[i + 1] = PAL[k][1]; a[i + 2] = PAL[k][2]; a[i + 3] = 255; }
  g.putImageData(d, 0, 0); return (cache[key] = c);
}
