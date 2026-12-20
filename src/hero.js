// 正義哥的雙手與重裝正義水槍砲
import * as THREE from 'three';
import { flatMat, glowMat } from './gfx.js';
import { loft, ball, box, cyl, tube, merge, place, newId } from './geo.js';

const SK = 0xc98a6c, SKD = 0xa5684e;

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

  // 真人的手:四指握把
  const hand = (id) => [loft([[.05, .048, .048], [0, .062, .056], [-.06, .064, .05], [-.085, .045, .035]], SK, id, 14)];
  const finger = (x, y, z, rx, id, rz = 0) => place(loft([[.01, .017, .018], [-.035, .019, .02], [-.065, .016, .016], [-.076, .005, .005]], SK, id, 10), x, y, z, rx, 0, rz);
  const rId = newId(), right = new THREE.Group(); gun.add(right);
  add(right, [...hand(rId).map(q => place(q, .05, -.15, .1, -.9, 0, .3)), finger(.012, -.135, .025, -1.5), finger(.02, -.172, .03, -1.5), finger(.03, -.208, .038, -1.5), finger(.09, -.12, .04, -1.2),
    loft([[-.62, .115, .115, .36, .42], [-.4, .095, .095, .24, .3], [-.2, .062, .062, .08, .14]], SK, rId, 16), loft([[-.335, .098, .098, .19, .25], [-.295, .092, .092, .165, .225]], 0xf4f0ff, undefined, 16), loft([[-.31, .1, .1, .175, .235], [-.3, .1, .1, .168, .228]], 0xe8394f, undefined, 16)]);
  const lId = newId(), left = this_left(); gun.add(left);
  function this_left() {
    const q = new THREE.Group();
    add(q, [place(loft([[.07, .04, .06], [.04, .058, .075], [-.04, .062, .075], [-.09, .05, .055]], SK, lId, 16), -.1, -.01, -.35, 0, 0, -.35), finger(-.075, .044, -.29, 0, undefined, 1.75), finger(-.075, .05, -.33, 0, undefined, 1.75), finger(-.075, .05, -.37, 0, undefined, 1.75), finger(-.075, .044, -.41, 0, undefined, 1.75),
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
