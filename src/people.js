// 路人:真人比例、會走動抽菸、被水砲打中會飛出去跪地痛哭
import * as THREE from 'three';
import { flatMat, glowMat } from './gfx.js';
import { loft, ball, box, tube, cyl, merge, newId, place } from './geo.js';

const HAIRS = { black: 0x2a2140, brown: 0x6b3a3a, grey: 0xc9c2d4, gold: 0xd9913f };

function mesh(gs, mat = flatMat) { const m = new THREE.Mesh(merge(gs), mat); m.castShadow = true; m.receiveShadow = false; return m; }
function joint(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }

export class Person {
  constructor(scene, o) {
    this.o = o; this.t = Math.random() * 9; this.state = 'idle'; this.soak = 0; this.vel = new THREE.Vector3();
    const { skin = 0xf2b48c, top = 0x4a7fd0, pants = 0x3b3a66, shoes = 0x2a2440, female, belly = 0, sleeve = 'short', shorts, skirt } = o;
    const hair = HAIRS[o.hair || 'black'], w = female ? .88 : 1, skinD = new THREE.Color(skin).multiplyScalar(.82).getHex();
    const topD = new THREE.Color(top).multiplyScalar(.75).getHex();
    const root = this.root = new THREE.Group(); scene.add(root); root.scale.setScalar(o.h || 1);
    const idB = newId(), idS = newId(), idL = newId(), idR = newId();
    const hips = this.hips = joint(root, 0, .92, 0);

    // 腿
    this.legs = [-1, 1].map((s) => {
      const id = s < 0 ? idL : idR, th = joint(hips, s * .095 * w, -.02, 0), sh = joint(th, 0, -.43, 0), bare = shorts || skirt;
      th.add(mesh([loft([[.05, .09 * w, .1], [-.12, .092 * w, .1], [-.3, .072 * w, .08], [-.44, .06 * w, .068]], bare ? skin : pants, id, 10),
        ...(shorts ? [loft([[.06, .1, .112], [-.2, .108, .115], [-.36, .112, .115]], pants, id, 10)] : [])]));
      const g = [loft([[.02, .06 * w, .067], [-.14, .062 * w, .07, 0, -.012], [-.34, .04 * w, .045], [-.4, .042, .05]], bare ? skin : pants, id, 10)];
      if (!bare) g.push(loft([[-.3, .055, .062], [-.42, .06, .075, 0, .01]], pants, id, 10));
      if (o.slippers) g.push(loft([[-.44, .05, .12, 0, .05], [-.4, .042, .1, 0, .04]], skin, id, 10), loft([[-.47, .062, .14, 0, .05], [-.445, .062, .14, 0, .05]], 0xf4f4ff, id, 10), box(.12, .045, .06, 0x2f6fe0, 0, -.41, .09, .35, 0, 0, id));
      else g.push(loft([[-.475, .056, .135, 0, .045], [-.44, .058, .135, 0, .045], [-.4, .05, .085, 0, .01], [-.37, .045, .05]], shoes, id, 10), loft([[-.48, .06, .14, 0, .045], [-.465, .06, .14, 0, .045]], 0xf2eee8, id, 10));
      sh.add(mesh(g)); return { th, sh };
    });
    const pel = [loft([[-.06, .15 * w, .105], [0, .156 * w, .11], [.05, .13 * w, .09]], skirt ? (o.skirtCol || pants) : pants, idB)];
    if (skirt) pel.push(loft([[-.4, .25, .22], [-.1, .185, .145], [.04, .142, .104]], o.skirtCol || pants, idB, 14));
    hips.add(mesh(pel));

    // 上半身
    const spine = this.spine = joint(hips, 0, .08, 0);
    const tz = belly * .07;
    const tg = [loft([[-.075, .168 * w + belly * .03, .122 + belly * .05, 0, tz], [.08, .15 * w + belly * .045, .112 + belly * .08, 0, tz * 1.4], [.2, .165 * w + belly * .02, .118 + belly * .04, 0, tz * .7], [.34, .19 * w, .12], [.44, .182 * w, .1], [.5, .11 * w, .075], [.53, .06, .058]], top, idB, 14)];
    if (o.stripe) for (const y of [.06, .18, .3]) tg.push(loft([[y, .166 * w + belly * .045, .122 + belly * .075, 0, tz], [y + .035, .17 * w + belly * .04, .124 + belly * .065, 0, tz]], o.stripe, idB, 14));
    if (o.tank) tg.push(loft([[.405, .192 * w, .112], [.45, .184 * w, .104], [.505, .112 * w, .079], [.535, .062, .06]], skin, idB, 14), box(.04, .16, .21, top, -.1, .44, 0, 0, 0, -.12, idB), box(.04, .16, .21, top, .1, .44, 0, 0, 0, .12, idB));
    if (o.tie) tg.push(loft([[.14, .028, .012, 0, .125], [.2, .038, .012, 0, .128], [.46, .018, .012, 0, .1]], o.tie, undefined, 6), box(.15, .03, .03, 0xffffff, 0, .495, .07, .4), box(.02, .46, .012, topD, 0, .2, .122, -.02, 0, 0, idB));
    if (o.hood) tg.push(loft([[.42, .14, .1, 0, -.06], [.5, .15, .11, 0, -.07], [.56, .1, .07, 0, -.08]], topD, idB), box(.24, .12, .03, topD, 0, .07, .125, 0, 0, 0, idB), tube([-.03, .48, .09], [-.04, .33, .13], .009, 0xffffff), tube([.03, .48, .09], [.04, .33, .13], .009, 0xffffff));
    if (o.collar) tg.push(box(.09, .05, .03, o.collar, -.05, .48, .085, .5, 0, .5), box(.09, .05, .03, o.collar, .05, .48, .085, .5, 0, -.5));
    if (o.bow) tg.push(ball(.05, .03, .02, o.bow, -.045, .42, .12), ball(.05, .03, .02, o.bow, .045, .42, .12), ball(.02, .02, .02, o.bow, 0, .42, .13));
    if (o.vest) tg.push(loft([[-.1, .175, .135], [.1, .172, .135], [.34, .2, .135], [.45, .18, .11]], o.vest, idB, 14));
    if (o.bag) tg.push(loft([[.02, .13, .07, 0, -.17], [.1, .15, .09, 0, -.18], [.36, .14, .08, 0, -.17], [.42, .09, .05, 0, -.15]], o.bag), tube([-.12, .45, .06], [-.13, .15, .1], .018, o.bag), tube([.12, .45, .06], [.13, .15, .1], .018, o.bag));
    spine.add(mesh(tg));

    // 手臂
    this.arms = [-1, 1].map((s) => {
      const id = newId(), up = joint(spine, s * .195 * w, .43, 0), fo = joint(up, 0, -.27, 0), ha = joint(fo, 0, -.25, 0);
      const bareUp = o.tank, long = sleeve === 'long';
      const ug = [loft([[.045, .045, .05], [0, .062, .066], [-.14, .052, .055], [-.28, .043, .046]], bareUp ? skin : long ? top : skin, id, 9)];
      if (!bareUp && !long) ug.push(loft([[.05, .05, .055], [0, .072, .076], [-.17, .072, .074]], top, id, 9));
      up.add(mesh(ug));
      fo.add(mesh([loft([[.02, .043, .046], [-.1, .042, .044], [-.22, .03, .033]], long ? top : skin, id, 9), ...(long ? [loft([[-.17, .042, .045], [-.21, .042, .045]], topD, id, 9)] : [])]));
      ha.add(mesh([loft([[.03, .028, .03], [-.03, .034, .042], [-.08, .03, .042], [-.12, .016, .026]], skin, id, 8), ball(.015, .035, .016, skin, 0, -.03, .045, id, 6)]));
      return { up, fo, ha };
    });

    // 頭
    const neck = joint(spine, 0, .53, 0); neck.add(mesh([loft([[-.06, .055, .055], [.08, .05, .052]], skinD, idS, 9)]));
    const head = this.head = joint(neck, 0, .07, .01);
    const hg = [loft([[-.015, .035, .04, 0, .05], [.01, .058, .07, 0, .03], [.05, .074, .09, 0, .012], [.1, .083, .1], [.16, .085, .104], [.21, .075, .094], [.25, .045, .058], [.26, .01, .012]], skin, idS, 16),
      loft([[.085, .011, .012, 0, .105], [.1, .017, .022, 0, .108], [.14, .009, .01, 0, .102]], skinD, idS, 6), ball(.014, .026, .02, skin, -.087, .115, 0, idS, 6), ball(.014, .026, .02, skin, .087, .115, 0, idS, 6)];
    for (const s of [-1, 1]) hg.push(ball(.019, .0135, .008, 0xffffff, s * .034, .135, .093, idS, 8), ball(.0105, .0135, .006, 0x1c1636, s * .033, .135, .1, idS, 8), box(.036, .009, .012, o.hair === 'grey' ? 0x9a90a8 : 0x2a2140, s * .035, .163, .097, 0, 0, s * (o.brow ?? -.12), idS));
    if (female) hg.push(ball(.02, .009, .006, 0xd8485e, 0, .052, .1, idS, 8), ball(.016, .009, .004, 0xff9a94, -.052, .1, .085, idS, 6), ball(.016, .009, .004, 0xff9a94, .052, .1, .085, idS, 6));
    else hg.push(box(.042, .008, .012, 0x9c4a4a, 0, .052, .097, 0, 0, 0, idS));
    if (o.beard) hg.push(loft([[-.02, .03, .036, 0, .052], [.01, .06, .073, 0, .03], [.035, .07, .085, 0, .018]], 0x8d7288, idS, 14), box(.05, .012, .01, 0x3a2a48, 0, .07, .104, 0, 0, 0, idS));
    if (o.glasses) for (const s of [-1, 1]) hg.push(tube([s * .012, .137, .108], [s * .062, .137, .102], .005, 0x2a2140), tube([s * .012, .117, .108], [s * .062, .117, .1], .004, 0x2a2140), tube([s * .062, .135, .1], [s * .088, .13, 0], .005, 0x2a2140));
    // 髮型
    const H = newId(), st = o.style || 'short';
    const cap = [loft([[.17, .092, .104, 0, -.012], [.215, .088, .105, 0, -.008], [.255, .068, .084, 0, -.006], [.28, .035, .042, 0, -.005], [.285, .006, .006]], hair, H, 16), loft([[.06, .07, .05, 0, -.062], [.1, .09, .07, 0, -.042], [.18, .093, .085, 0, -.03]], hair, H, 14)];
    if (st === 'short') { hg.push(...cap); for (let i = 0; i < 6; i++) hg.push(place(loft([[0, .022, .014], [.05, .004, .004]], hair, H, 6), -.06 + i * .024, .215, .085, 2.5, 0, (i - 2.5) * .18)); }
    if (st === 'spiky') { hg.push(...cap); for (let i = 0; i < 13; i++) { const a = i / 13 * 6.28; hg.push(place(loft([[0, .028, .028], [.075, .003, .003]], hair, H, 6), Math.cos(a) * .055, .24, Math.sin(a) * .065, Math.sin(a) * .7, 0, -Math.cos(a) * .7)); } }
    if (st === 'bald') hg.push(loft([[.07, .087, .06, 0, -.045], [.14, .093, .072, 0, -.036], [.165, .09, .07, 0, -.036]], hair, H, 14));
    if (st === 'long' || st === 'pony') {
      hg.push(...cap, loft([[.16, .05, .012, 0, .098], [.215, .075, .02, 0, .086], [.235, .07, .02, 0, .07]], hair, H, 12));
      for (const s of [-1, 1]) hg.push(loft([[st === 'long' ? -.06 : .04, .014, .022, s * .085, .04], [.1, .02, .035, s * .086, .05], [.2, .02, .03, s * .07, .05]], hair, H, 7));
      if (st === 'long') hg.push(loft([[-.2, .06, .028, 0, -.085], [-.1, .095, .05, 0, -.075], [.08, .1, .075, 0, -.045], [.2, .085, .07, 0, -.03]], hair, H, 14));
      else hg.push(loft([[-.12, .012, .012, 0, -.18], [-.02, .038, .038, 0, -.17], [.1, .042, .042, 0, -.15], [.19, .022, .022, 0, -.1]], hair, H, 9), ball(.028, .028, .028, 0xff5a7a, 0, .19, -.105, undefined, 8));
    }
    if (st === 'perm') for (let i = 0; i < 30; i++) { const a = i * 2.4, v = i / 30, r = .1 * Math.sqrt(1 - v * v * .85); if (Math.sin(a) > .35 && v < .42) continue; hg.push(ball(.034, .032, .034, hair, Math.cos(a) * r * .95, .115 + v * .15, Math.sin(a) * r - .012, H, 7)); }
    if (o.cap) hg.push(loft([[.18, .097, .112, 0, -.004], [.24, .086, .1], [.275, .05, .06], [.285, .01, .01]], o.cap, undefined, 14), loft([[.178, .07, .06, 0, .115], [.19, .07, .06, 0, .112]], new THREE.Color(o.cap).multiplyScalar(.7).getHex(), undefined, 12), ball(.02, .02, .008, 0xffffff, 0, .225, .098));
    head.add(mesh(hg));
    this.mouth = mesh([ball(.026, .03, .012, 0x6a1430, 0, 0, 0), ball(.016, .012, .008, 0xff7a8a, 0, -.012, .007)]); this.mouth.position.set(0, .046, .1); this.mouth.visible = false; head.add(this.mouth);

    // 手上的東西(稍微放大,低解析度下才認得出來)
    const hand = this.arms[1].ha;
    this.tip = null;
    const cig = (len) => { const g = new THREE.Group(); g.add(mesh([tube([0, 0, 0], [0, 0, len], .012, 0xffffff), tube([0, 0, 0], [0, 0, len * .3], .0125, 0xf2a44c)]), mesh([ball(.017, .017, .014, 0xff6a20, 0, 0, len + .004, undefined, 6)], glowMat)); this.tip = joint(g, 0, 0, len); return g; };
    if (o.prop === 'cig') { const g = this.prop = cig(.14); g.position.set(0, -.1, .03); g.rotation.x = .3; hand.add(g); }
    if (o.prop === 'mouthcig') { const g = this.prop = cig(.14); g.position.set(.02, .05, .1); g.rotation.set(.1, .25, 0); head.add(g); }
    if (o.prop === 'lolli') { const g = this.prop = new THREE.Group(); g.add(mesh([tube([0, 0, 0], [0, 0, .12], .008, 0xffffff), ball(.036, .036, .036, 0xff4f8e, 0, 0, .14), ball(.012, .012, .01, 0xffffff, -.012, .014, .17, undefined, 6)])); g.position.set(0, -.1, .02); g.rotation.x = .2; hand.add(g); }
    if (o.prop === 'tea') { const g = this.prop = new THREE.Group(); g.add(mesh([loft([[-.09, .036, .036, 0, 0, 0x4a2a3a], [-.055, .039, .039, 0, 0, 0x4a2a3a], [-.05, .039, .039, 0, 0, 0xe2a871], [.06, .048, .048, 0, 0, 0xf0c08a], [.065, .052, .052, 0, 0, 0xffffff], [.08, .052, .052, 0, 0, 0xffffff]], 0xffffff, undefined, 12), tube([0, .07, 0], [.015, .19, 0], .011, 0xff5a8c)])); g.position.set(0, -.07, .07); hand.add(g); }
    if (o.prop === 'incense') { const g = this.prop = new THREE.Group(); g.add(mesh([-.02, 0, .02].map(a => tube([a * .4, 0, 0], [a, .34, 0], .007, 0xb8264a))), mesh([-.02, 0, .02].map(a => ball(.012, .012, .012, 0xff7a30, a, .345, 0, undefined, 6)), glowMat)); g.position.set(-.04, -.08, .04); this.tip = joint(g, 0, .35, 0); hand.add(g); }
    if (o.prop === 'phone') { const g = this.prop = new THREE.Group(); g.add(mesh([box(.075, .14, .014, 0x2a2440, 0, 0, 0)]), mesh([box(.062, .12, .004, 0x8fe8ff, 0, 0, -.009)], glowMat)); g.position.set(0, -.08, .04); g.rotation.x = .6; hand.add(g); }

    this.pose = {}; this.reset();
  }

  reset() {
    const o = this.o;
    this.root.position.set(o.x, 0, o.z); this.root.rotation.set(0, o.ry || 0, 0); this.root.visible = true;
    this.state = o.walk ? 'walk' : 'idle'; this.soak = 0; this.mouth.visible = false; this.st = 0; this.dirZ = o.walk ? (o.walk[1] > o.z ? 1 : -1) : 0; this.said = '';
    if (this.prop) this.prop.visible = true;
  }
  get pos() { return this.root.position; }
  get alive() { return this.state === 'idle' || this.state === 'walk'; }

  hit(dx, dz, power) {
    this.state = 'fly'; this.st = 0; this.vel.set(dx * power, 2.6, dz * power);
    this.root.rotation.y = Math.atan2(-dx, -dz); this.mouth.visible = true;
    if (this.prop) this.prop.visible = false;
  }

  update(dt, fx) {
    this.t += dt; this.st += dt;
    const t = this.t, p = { hy: .92, hx: 0, sp: 0, spz: 0, hd: 0, hdy: 0, lt: 0, ls: .04, rt: 0, rs: .04, au: -.08, af: -.25, az: -.1, bu: -.08, bf: -.25, bz: .1 };
    const o = this.o, pos = this.root.position; let k = 10;
    if (this.state === 'walk') {
      const s = Math.sin(t * 5.2), sp = 1.15;
      pos.z += this.dirZ * sp * dt; const [a, b] = o.walk; if (pos.z > Math.max(a, b)) this.dirZ = -1; if (pos.z < Math.min(a, b)) this.dirZ = 1;
      this.root.rotation.y += ((this.dirZ > 0 ? 0 : Math.PI) - this.root.rotation.y) * Math.min(1, dt * 5);
      Object.assign(p, { lt: s * .5, rt: -s * .5, ls: .1 + Math.max(0, -Math.cos(t * 5.2)) * .75, rs: .1 + Math.max(0, Math.cos(t * 5.2)) * .75, au: -s * .42, bu: s * .42, hy: .905 + Math.abs(Math.cos(t * 5.2)) * .025, sp: .05 }); k = 18;
    }
    if (this.alive) {
      p.sp += Math.sin(t * 1.5) * .015; p.hdy = Math.sin(t * .55) * .35;
      if (o.prop === 'cig' || o.prop === 'lolli') { // 手在嘴邊與放下之間循環
        const c = (t * .23) % 1, up = c < .5;
        if (up) Object.assign(p, { bu: -.62, bf: -2.25, bz: -.28, hdy: 0 }); else Object.assign(p, { bu: -.35, bf: -1.25, bz: .14 });
      }
      if (o.prop === 'tea') Object.assign(p, { bu: -.5, bf: -1.95, bz: -.22, hd: .12, hdy: 0 });
      if (o.prop === 'phone') Object.assign(p, { bu: -.5, bf: -1.5, bz: -.15, hd: .4, hdy: 0 });
      if (o.prop === 'incense') { const b = Math.max(0, Math.sin(t * 1.3)); Object.assign(p, { bu: -.95, bf: -1.35, bz: -.42, au: -.95, af: -1.35, az: .42, sp: .1 + b * .42, hd: .15 + b * .2, hdy: 0 }); }
      if (o.hip) Object.assign(p, { au: .15, af: -1.5, az: -.75 });
      if (o.pocket) Object.assign(p, { au: .12, af: -.55, az: -.2 });
      if (this.tip && Math.random() < dt * 7) { const v = this.tip.getWorldPosition(new THREE.Vector3()); fx.smoke(v, .6); }
      if ((o.prop === 'cig' && (t * .23) % 1 > .52 && (t * .23) % 1 < .62 || o.prop === 'mouthcig' && (t * .3) % 1 < .12) && Math.random() < dt * 26) { const v = this.head.localToWorld(new THREE.Vector3(0, .05, .16)), d = new THREE.Vector3(0, .1, 1).transformDirection(this.head.matrixWorld); fx.smoke(v, 1.2, d); }
    }
    if (this.state === 'fly') {
      pos.addScaledVector(this.vel, dt); this.vel.y -= 12 * dt; this.vel.x *= 1 - dt * 1.6; this.vel.z *= 1 - dt * 1.6; pos.x = THREE.MathUtils.clamp(pos.x, -3.9, 3.9);
      Object.assign(p, { hy: .85, hx: -.75, sp: .5, hd: .3, lt: -1.1, rt: -.75, ls: .5, rs: .25, au: -1.9 + Math.sin(t * 30) * .3, bu: -1.9 - Math.sin(t * 30) * .3, af: -.3, bf: -.3, az: -.6, bz: .6 }); k = 22;
      if (pos.y < 0) { pos.y = 0; this.state = 'cry'; this.st = 0; this.said = this.o.cry || '我不敢了啦!'; fx.land(pos); }
    }
    if (this.state === 'cry') { // 跪坐、掩面、抽泣
      const s = Math.sin(t * 13);
      this.vel.multiplyScalar(1 - Math.min(1, dt * 7)); pos.x = THREE.MathUtils.clamp(pos.x + this.vel.x * dt, -3.9, 3.9); pos.z += this.vel.z * dt;
      const wail = this.st % 2.6 > 1.6;
      Object.assign(p, { hy: .27 + Math.abs(s) * .012, lt: -1.32, rt: -1.32, ls: 2.62, rs: 2.62, sp: .38 + s * .045, hd: .3 + s * .05, au: -1.45, af: -1.95, az: .42, bu: -1.45, bf: -1.95, bz: -.42 });
      if (wail) Object.assign(p, { sp: .02 + s * .05, hd: -.5, au: -.35 + s * .12, bu: -.35 - s * .12, af: -1.1, bf: -1.1, az: -.4, bz: .4 });
      this.mouth.scale.set(1.2, wail ? 1.5 + s * .4 : .7, 1); k = 12;
      if (Math.random() < dt * 34) for (const q of [-1, 1]) { const v = this.head.localToWorld(new THREE.Vector3(q * .05, .13, .11)), d = new THREE.Vector3(q * 1.1, 1.6, .9).transformDirection(this.root.matrixWorld); fx.tear(v, d); }
      if (this.st > 6.5) { this.state = 'run'; this.st = 0; this.said = ''; this.dirZ = -1; }
    }
    if (this.state === 'run') {
      const s = Math.sin(t * 14); pos.z -= 5.5 * dt; this.root.rotation.y = Math.PI;
      Object.assign(p, { lt: s * .95, rt: -s * .95, ls: .3 + Math.max(0, -Math.cos(t * 14)) * 1.3, rs: .3 + Math.max(0, Math.cos(t * 14)) * 1.3, au: -2.7 - s * .2, bu: -2.7 + s * .2, af: -.4, bf: -.4, az: -.3, bz: .3, sp: .2 }); k = 20;
      if (this.st > 6) { this.state = 'gone'; this.st = 0; this.root.visible = false; }
    }
    if (this.state === 'gone' && this.st > 5) this.reset();

    const c = this.pose, f = Math.min(1, dt * k); for (const n in p) c[n] = c[n] === undefined ? p[n] : c[n] + (p[n] - c[n]) * f;
    this.hips.position.y = c.hy; this.hips.rotation.x = c.hx; this.spine.rotation.set(c.sp, 0, c.spz); this.head.rotation.set(c.hd, c.hdy, 0);
    const [L, Rr] = this.legs; L.th.rotation.x = c.lt; L.sh.rotation.x = c.ls; Rr.th.rotation.x = c.rt; Rr.sh.rotation.x = c.rs;
    const [A, B] = this.arms; A.up.rotation.set(c.au, 0, c.az); A.fo.rotation.x = c.af; B.up.rotation.set(c.bu, 0, c.bz); B.fo.rotation.x = c.bf;
  }
}

// bad: 該不該制裁;why: 判斷理由
export const CAST = [
  { x: -2.15, z: -3.6, ry: .35, skin: 0xd98f66, top: 0xf7f3ea, tank: 1, pants: 0x4f7fb8, shorts: 1, slippers: 1, belly: 1, style: 'bald', beard: 1, prop: 'cig', hip: 1, brow: .25, bad: 1, why: '公車站禁止吸菸', pts: 100, cry: '哇啊啊我戒了啦!' },
  { x: .95, z: -13, walk: [-30, 4], skin: 0xf0b088, top: 0xf2f4ff, sleeve: 'long', tie: 0xd8304a, pants: 0x35376a, glasses: 1, prop: 'mouthcig', bad: 1, why: '邊走邊抽,煙飄整條街', pts: 200, cry: '我明天還要上班!' },
  { x: 2.55, z: -13.2, ry: -.35, skin: 0xe8a078, top: 0x8a3fd0, sleeve: 'long', hood: 1, pants: 0x2c2a4c, hair: 'gold', style: 'spiky', prop: 'cig', pocket: 1, brow: .3, bad: 1, why: '就站在禁菸牌旁邊抽', pts: 100, cry: '不要告訴我媽媽!' },
  { x: 2.75, z: -8.4, ry: -.3, skin: 0xe0a07a, top: 0x2fa08a, vest: 0xff8a2a, pants: 0x4a4468, cap: 0xffc52e, beard: 1, prop: 'cig', pocket: 1, why: '他乖乖站在吸菸區', pts: -100, cry: '我有站在框框裡欸!' },
  { x: -1.15, z: -9.6, ry: .2, h: .95, female: 1, skin: 0xffc9a4, top: 0xffffff, collar: 0x2f4fa8, bow: 0xe8394f, skirt: 1, skirtCol: 0x2f4fa8, style: 'pony', bag: 0xff7a4a, prop: 'lolli', why: '她吃的是棒棒糖', pts: -150, cry: '我的棒棒糖——!' },
  { x: -3.05, z: -11.35, ry: 2.6, h: .88, female: 1, skin: 0xeab08c, top: 0xc84a8a, stripe: 0xf7b0c8, sleeve: 'long', pants: 0x5a3f6e, hair: 'grey', style: 'perm', prop: 'incense', why: '阿嬤在拜拜!', pts: -200, cry: '夭壽喔——!' },
  { x: 1.55, z: -17.5, ry: -.1, h: .96, female: 1, skin: 0xffc49e, top: 0xffcf3a, pants: 0x4a78c0, hair: 'brown', style: 'long', prop: 'tea', pocket: 1, why: '她喝的是珍珠奶茶', pts: -150, cry: '我的珍奶啊啊!' },
  { x: -.9, z: -24, walk: [-34, -13], skin: 0xd89468, top: 0x2f9fd8, stripe: 0xffffff, pants: 0x6a5a4a, shorts: 1, prop: 'phone', why: '他只是在滑手機', pts: -150, cry: '我抽到五星了欸!' },
];
