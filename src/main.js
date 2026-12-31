import * as THREE from 'three';
import { PixelRenderer, makeSky, toon, patch, flatMat, glowMat } from './gfx.js';
import { tag, loft, tube, cyl, ball, box, merge } from './geo.js';
import { Person } from './people.js';
import { makeWeapon } from './hero.js';
import { makeTouch, corners } from './touch.js';
import { makeDoor } from './door.js';
import { makeAudio } from './audio.js';
import { onSprite, outline, solidGrid } from './ray.js';
import L1 from './level1.js';
import L2 from './level2.js';
import L3 from './level3.js';
import RAIL from './rail.js';
import facesURL from './img/hero_faces.png';
import heroURL from './img/hero_title.png';

const FONT = '"Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif';
const $ = (id) => document.getElementById(id), clamp = THREE.MathUtils.clamp;
const pic = (u) => Object.assign(new Image(), { src: u }), faces = pic(facesURL), heroPic = pic(heroURL), MOODS = ['grin', 'smug', 'judge', 'oops', 'hurt', 'cry'];
const px = new PixelRenderer($('view')), hud = $('hud'), H2 = hud.getContext('2d');
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xd0589f, 26, 120);
const cam = new THREE.PerspectiveCamera(62, 1, .05, 400); cam.rotation.order = 'YXZ';
const sky = makeSky(); scene.add(sky);
const hemi = new THREE.HemisphereLight(0xe69bea, 0x6a48a8, 2.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffd0a4, 2.75); sun.castShadow = true; sun.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 110 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .03; scene.add(sun, sun.target);
// ---------- 關卡:第一次進入才蓋場景,之後切換顯示 ----------
const LEVELS = [L1, L2, L3], ALL = [...LEVELS, RAIL], gun = makeWeapon(); let L, world, people = [], boss, B, fin = 0, reel = null, kept = null; // kept:搭高鐵前的成績,下車再一起結算
L2.next = RAIL; RAIL.from = L2;
// 一關可以有兩位頭目:fin=1 是最後的大頭目
function setBoss(f) { fin = f; B = f ? L.final : L; boss = f ? L.boss2 : L.boss; }
const isOpen = (x, z, r) => world.isOpen(x, z, r);
function load(l) {
  if (!l.w) { const g = new THREE.Group(); scene.add(g); l.w = Object.assign(l.build(g, l.cast), { g }); l.ray = solidGrid(g, l.w.gate); if (l.w.gate) l.gateBox = new THREE.Box3().setFromObject(l.w.gate); l.people = l.cast.map(o => new Person(g, o)); l.boss = new l.Boss(g); if (l.final) l.boss2 = new l.final.Boss(g, LEVELS.map(q => q.cast)); l.pics = {}; for (const q of [...l.story, ...(l.final?.reel || []), ...(l.ending || [])]) l.pics[q[0]] = pic(q[0]); for (const p of l.people) if (p.o.by) p.o.victim = { get bad() { return l.people.find(c => c.o.id === p.o.by).state === 'idle'; } }; for (const p of l.people) if (p.o.path && p.o.q) p.o.crowd = l.people.filter(c => c.o.q === p.o.q && !c.o.path); }
  for (const o of ALL) if (o.w) o.w.g.visible = o === l; L = l; world = l.w; people = l.people; setBoss(0);
  { const use = new Set(people.map(p => p.tex)); for (const o of ALL) if (o.w && o !== l) for (const p of o.people) if (!use.has(p.tex)) p.tex.dispose(); for (const p of [...people, l.boss, ...(l.boss2 ? [l.boss2, ...l.boss2.gang] : [])]) if (p.tex) { const up = () => { outline(p.tex); if (L === l) px.r.initTexture(p.tex); }; if (p.img.complete && p.img.width) up(); else p.img.addEventListener('load', up, { once: true }); } } // 別關的人物圖先從顯示卡記憶體放掉,回去時會自動再載入
  const e = l.env; px.warm(scene, cam); for (const k in l.mark || {}) txt(l.mark[k], 16, '#ffe36a'); if (l.sniff) { txt(l.sniff, 14, '#e6d8ff'); for (let i = 0; i < 30; i++) txt(i + 'm', 14, '#e6d8ff'); } // 會一直變的字先畫好,走路時才不會頓 scene.fog.color.set(e.fog[0]); scene.fog.near = e.fog[1]; scene.fog.far = e.fog[2]; hemi.color.set(e.hemi[0]); hemi.groundColor.set(e.hemi[1]); hemi.intensity = e.hemi[2]; sun.color.set(e.sun[0]); sun.intensity = e.sun[1]; sky.material.uniforms.tint.value.set(...e.sky); gun.light(e.gun);
  for (const b of junks) b.visible = false; for (const [k, x, z] of l.junk) { const b = litter(k); b.position.set(x, .03, z); b.rotation.set(0, x * 9, Math.PI / 2); b.userData.v = null; b.visible = true; } for (const q of puddles) q.visible = false;
}

// 任何一段出錯都只跳過那一段,畫面不會停住;錯誤記在 __g.errs
const errs = {}, oops = (k, e) => { const m = k + ': ' + (e && e.message || e); if (!errs[m]) console.error(k, e); errs[m] = (errs[m] || 0) + 1; }, safe = (k, f) => { try { f(); } catch (e) { oops(k, e); } };

// ---------- 粒子 ----------
class Pool {
  constructor(n, mat, id, seg) { this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ life: 0 })); const g = tag(new THREE.IcosahedronGeometry(1, seg), 0xffffff, id); this.m = new THREE.InstancedMesh(g, mat, n); this.m.frustumCulled = false; this.m.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(this.m); }
  add(o) { Object.assign(this.p[this.i = (this.i + 1) % this.n], { g: 0, grow: 0, drag: 0, len: 1, kind: 0, floor: false }, o, { max: o.life }); }
  update(dt, cb) {
    let c = 0; for (const q of this.p) if (q.life > 0) {
        q.life -= dt; q.v.y -= q.g * dt; q.v.multiplyScalar(1 - q.drag * dt); q.x.addScaledVector(q.v, dt); if (cb) try { cb(q, dt); } catch (e) { q.life = 0; oops('shot', e); } if (q.floor && q.x.y < .03) q.life = 0;
        const s = (q.s + q.grow * (q.max - q.life)) * Math.min(1, q.life / q.max * 3); D.position.copy(q.x); if (q.len > 1) D.lookAt(V1.copy(q.x).add(q.v)); else D.rotation.set(0, 0, 0); D.scale.set(s, s, s * q.len); D.updateMatrix(); this.m.setMatrixAt(c, D.matrix); this.m.setColorAt(c++, q.c);
    }
    this.m.count = c; this.m.visible = c > 0; if (c) for (const [a, k] of [[this.m.instanceMatrix, 16], [this.m.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, c * k); a.needsUpdate = true; } // 只傳正在飛的
  }
}
const D = new THREE.Object3D(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), rnd = (a = 1) => (Math.random() - .5) * 2 * a;
const WC = [0x2aa8ff, 0x5fd4ff, 0xb8f4ff, 0xffffff].map(c => new THREE.Color(c)), SC = [0xf6e4f4, 0xd9c0e4, 0xb99cd0].map(c => new THREE.Color(c)), GC = [0xffd23a, 0xffb020, 0xfff3a0].map(c => new THREE.Color(c));
const waterM = toon({ emissive: 0x2a6fb0 });
const smokeM = patch(new THREE.MeshBasicMaterial({})), blobM = patch(new THREE.MeshBasicMaterial({ color: 0x160a3c }));
for (const M of [smokeM, blobM]) { const b = M.onBeforeCompile; // 煙用棋盤網點做半透明,16 位元遊戲的老招
  M.onBeforeCompile = (s) => { b(s); s.vertexShader = s.vertexShader.replace(/vId=aId;/, 'vId=0.;'); s.fragmentShader = s.fragmentShader.replace('normalize(vNormal).xy*(gl_FrontFacing?1.:-1.)', 'vec2(0.)').replace('void main() {', 'void main() { if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5) discard;') + ''; if (!s.fragmentShader.includes('gInfo=')) s.fragmentShader = s.fragmentShader.replace(/}\s*$/, 'gInfo=vec4(0.,0.,0.,vDist);}'); };
  M.customProgramCacheKey = () => 'smoke'; }
const drops = new Pool(420, waterM, 901, 1), shots = new Pool(70, waterM, 902, 2), smoke = new Pool(420, smokeM, 0, 1);
const pick = (a) => a[Math.random() * a.length | 0];
// 手機版:人物的影子改成腳下的網點圓影,場景的影子就不用一直重畫,每格花的時間才會一樣
const blobs = new THREE.InstancedMesh(tag(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), 0xffffff, 0), blobM, 48); blobs.frustumCulled = false; blobs.count = 0; scene.add(blobs);
function blob() {
  let c = 0; if (touch) for (const p of phase === 'boss' ? [...(boss.gang || []), boss] : people) if (p.root.visible && !p.sat && c < 48) { const x = p.pos.x, k = Math.max(.35, 1 - p.pos.y * .5) * (p.H / 1.72); D.position.set(x, .02 + (L.curb && Math.abs(x) > 4 && Math.abs(x) < 7 && p.pos.z > -75 ? .16 : 0), p.pos.z); D.rotation.set(0, 0, 0); D.scale.set(.42 * k, 1, .27 * k); D.updateMatrix(); blobs.setMatrixAt(c++, D.matrix); }
  blobs.count = c; blobs.visible = c > 0; blobs.instanceMatrix.needsUpdate = true; for (const p of [...people, ...(boss.gang || []), boss]) if (p.shade) p.shade.visible = !touch;
}
// 地上水漬
const puddles = []; { const m = toon({ color: 0x4a4aa8, emissive: 0x1c1c58 }); m.userData.noCast = 1; const hm = toon({ color: 0xffa8d8, emissive: 0x804070 }); for (let i = 0; i < 14; i++) { const g = tag(new THREE.CircleGeometry(1, 18), 0xffffff, 0); const q = new THREE.Mesh(g, m); q.rotation.x = -Math.PI / 2; q.visible = false; const hl = new THREE.Mesh(new THREE.RingGeometry(.62, .7, 20, 1, 1.9, 1.5), hm); tag(hl.geometry, 0xffffff, 0); hl.geometry.setAttribute('aId', new THREE.BufferAttribute(new Float32Array(hl.geometry.attributes.position.count), 1)); hl.position.z = .004; q.add(hl); scene.add(q); puddles.push(q); } }
let pi = 0; const puddle = (x, z, s) => { const q = puddles[pi = (pi + 1) % puddles.length]; q.position.set(x, .025 + pi * .0006, z); q.visible = true; q.userData = { s, t: 0 }; q.rotation.z = Math.random() * 6; };
const fx = {
  smoke(p, k, d) { smoke.add({ x: p.clone(), v: d ? d.clone().multiplyScalar(.75).add(V1.set(rnd(.1), .12, rnd(.1))) : new THREE.Vector3(rnd(.05), .32, rnd(.05)), life: 1.7, s: .022 * k + .008, grow: .05 * k, drag: .9, c: pick(SC) }); },
  tear(p, d) { drops.add({ x: p.clone(), v: d.clone().multiplyScalar(1.9 + Math.random() * .8), life: .9, s: .026, g: 7, c: pick(WC), floor: true, len: 1.8 }); },
  burst(p, n, pow, dir) { const z = clamp(p.distanceTo(cam.position) / 4.5, .22, 1); n = Math.ceil(n * (.35 + z * .65)); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.random(); drops.add({ x: p.clone(), v: new THREE.Vector3(Math.cos(a) * pow * r + dir.x * pow * .35, pow * (.15 + Math.random() * .8), Math.sin(a) * pow * r + dir.z * pow * .35), life: .5 + Math.random() * .5, s: (.035 + Math.random() * .075) * z, g: 13, c: pick(WC), floor: true, len: 1.4 }); } },
  land(p) { this.burst(V2.copy(p).setY(.1), 22, 2.6, { x: 0, z: 0 }); puddle(p.x, p.z, 1.1); shake = Math.max(shake, .35); },
  blocked: (x, z, r) => blocked(x, z, r), open: (x, z, r) => isOpen(x, z, r),
  arena: (x, z, r) => z < L.arena && isOpen(x, z, r) && !blocked(x, z, r * .6),
  get lane() { return L.lane; },
  junk(k, p, v) { const b = litter(k); b.position.copy(p); b.userData.v = v.clone(); b.visible = true; b.rotation.set(0, Math.random() * 6, Math.PI / 2); },
  spray(x, y, z, a, b, c) { drops.add({ x: new THREE.Vector3(x, y, z), v: new THREE.Vector3(a, b, c), life: 1.1, s: .05, g: 9, c: pick(WC), floor: true, len: 1.8 }); },
  wave(p, k, big = .62) { const q = waves[wi = (wi + 1) % waves.length]; q.position.copy(p); q.userData = { t: 0, k: big }; q.material = WM[wi % 3]; q.visible = true; },
  ring(x, z) { const q = rings.find(o => !o.visible) || rings[0]; q.position.set(x, .3, z); q.userData.r = 1; q.userData.hit = false; q.visible = true; snd('song', 1); snd('rage', .6); },
  boom(p) { shake = 1; snd('hit'); snd('rage', .5); score += 80; this.burst(V2.copy(p).setY(1), 40, 5, { x: 0, z: 0 }); for (let i = 0; i < 14; i++) this.smoke(V1.copy(p).setY(1 + rnd(.8)).clone(), 2.4); say(B.boom || '喇叭報銷!', '#8dff9a'); },
  gold(p) { smoke.add({ x: p.clone(), v: new THREE.Vector3(rnd(.2), .9, rnd(.2)), life: .8, s: .05, grow: -.02, drag: .4, c: pick(GC) }); },
  warn() { snd('rage'); }, shout(t) { say(t, '#ff8a4a'); snd('rage'); }, crash(p) { shake = 1; snd('hit'); this.burst(V2.copy(p).setY(.6), 10, 3, { x: 0, z: 0 }); say(B.crash || L.no === 2 ? '撞上去了!' : '他自己撞上去了!', '#ffd04a'); },
  hurt(n, p, why) { if (phase !== 'play' && phase !== 'boss') return; stat.hurt++; justice = Math.max(0, justice - n); hurtT = 1; shake = .8; snd('hurt'); setMood(justice ? 'hurt' : 'cry', 1.8); say(`${why || '被反擊了!'}正義值 -${n}`, '#ff8a6a'); },
  toss(from, kind, p, spread = 0) { const q = tossed.find(o => !o.visible) || tossed[0]; for (const c of q.children) c.visible = c.name === kind; q.position.copy(from); const T = .75, to = V2.copy(cam.position).addScaledVector(vel, .35).setY(kind === 'butt' ? .1 : 1.3); to.x += rnd(spread); to.z += rnd(spread); q.userData.v = new THREE.Vector3((to.x - from.x) / T, (to.y - from.y) / T + 4 * T, (to.z - from.z) / T); q.userData.p = p; q.userData.kind = kind; q.visible = true; snd('swap', .7); },
};
// 路人丟過來的東西:藍白拖、珍奶。閃得掉,也能用水打掉
const tossed = Array.from({ length: 8 }, () => { const g = new THREE.Group(); g.visible = false;
  const a = new THREE.Mesh(merge([loft([[0, .055, .14], [.03, .055, .14]], 0xf6f6ff, undefined, 14), loft([[.03, .052, .05, 0, -.04], [.075, .035, .04, 0, -.04]], 0x2f6fe0, undefined, 12)]), flatMat); a.name = 'slipper'; a.scale.setScalar(1.25);
  const b = new THREE.Mesh(merge([loft([[-.1, .042, .042, 0, 0, 0x4a2a3a], [-.06, .046, .046, 0, 0, 0x4a2a3a], [-.055, .046, .046, 0, 0, 0xe2a871], [.07, .058, .058, 0, 0, 0xf0c08a], [.075, .06, .06, 0, 0, 0xffffff], [.09, .06, .06, 0, 0, 0xffffff]], 0xffffff, undefined, 12), tube([0, .08, 0], [.02, .2, 0], .012, 0xff5a8c)]), flatMat); b.name = 'tea'; b.scale.setScalar(1.15);
  const c = new THREE.Mesh(merge([cyl(.035, .035, .16, 0xfff6e8, 0, 0, 0), cyl(.036, .036, .08, 0xf0943a, 0, .12, 0), cyl(.03, .03, .03, 0xff4a2a, 0, -.09, 0)]), flatMat); c.name = 'butt'; c.scale.setScalar(1.6);
  const d = new THREE.Mesh(merge([ball(.17, .15, .17, 0xb8e08a, 0, 0, 0, undefined, 10), ball(.13, .15, .13, 0x8cc860, .05, .03, .04, undefined, 9), cyl(.05, .05, .06, 0xf4f0dc, 0, -.15, 0)]), flatMat); d.name = 'cabbage'; d.scale.setScalar(1.25);
  const e = new THREE.Mesh(merge([ball(.11, .09, .07, 0xff5fa2, -.1, -.14, 0), ball(.11, .09, .07, 0xff5fa2, .16, -.1, 0), box(.035, .36, .035, 0xffe36a, -.01, .03, 0), box(.035, .36, .035, 0xffe36a, .25, .07, 0), box(.3, .07, .04, 0xffe36a, .12, .23, 0, 0, 0, .15)]), glowMat); e.name = 'note'; e.scale.setScalar(1.3);
  const p = new THREE.Mesh(merge([box(.36, .48, .05, 0xffe9b8, 0, 0, 0), box(.3, .4, .06, 0xffffff, 0, -.01, 0), box(.2, .03, .07, 0x5a5080, 0, .12, 0), box(.2, .03, .07, 0x5a5080, 0, .04, 0), box(.11, .11, .075, 0xe3203c, .07, -.11, 0)]), flatMat); p.name = 'paper';
  g.add(a, b, c, d, e, p); scene.add(g); return g; });
const JUNK = { butt: [cyl(.018, .018, .07, 0xfff6e8, 0, 0, 0, 0, 0, 0, 0, 7), cyl(.019, .019, .035, 0xf0943a, 0, .05, 0, 0, 0, 0, 0, 7)], cup: [cyl(.075, .055, .19, 0xfff4e8, 0, 0, 0, 0, 0, 0, undefined, 10), cyl(.077, .07, .06, 0xff5a8c, 0, .02, 0, 0, 0, 0, undefined, 10)],
  can: [cyl(.055, .055, .17, 0x8fd0e8, 0, 0, 0, 0, 0, 0, undefined, 10), cyl(.048, .048, .19, 0xe6ebf8, 0, 0, 0, 0, 0, 0, undefined, 10)], stick: [cyl(.01, .01, .34, 0xe8c890, 0, 0, 0, 0, 0, 0, 0, 5), cyl(.01, .01, .34, 0xd8b070, .05, 0, .04, 0, 0, .3, 0, 5)], cabbage: [ball(.15, .14, .15, 0xa8d878, 0, 0, 0, undefined, 9), cyl(.05, .05, .05, 0xf4f0dc, 0, -.13, 0)] };
const pool = {}, junks = []; for (const k in JUNK) { const g = merge(JUNK[k]); pool[k] = { i: 0, a: Array.from({ length: k === 'butt' ? 40 : 18 }, () => { const m = new THREE.Mesh(g, flatMat); m.visible = false; scene.add(m); junks.push(m); return m; }) }; }
const litter = (k) => { const p = pool[k]; return p.a[p.i = (p.i + 1) % p.a.length]; };
// 手機與喇叭的聲波圈、天王的貼地聲波
const WM = [0xff5fa2, 0x7de8ff, 0xffe36a].map(c => toon({ color: 0x201040, emissive: c, side: THREE.DoubleSide })); let wi = 0;
const waves = Array.from({ length: 48 }, (_, i) => { const m = new THREE.Mesh(tag(new THREE.RingGeometry(.86, 1, 26), 0xffffff, 0), WM[i % 3]); m.visible = false; scene.add(m); return m; });
const rings = Array.from({ length: 5 }, () => { const g = new THREE.Group(), a = new THREE.Mesh(tag(new THREE.CylinderGeometry(1, 1, .42, 64, 1, true), 0xffffff, 0), WM[0]), b = new THREE.Mesh(tag(new THREE.CylinderGeometry(.965, .965, .22, 64, 1, true), 0xffffff, 0), WM[1]); g.add(a, b); g.visible = false; scene.add(g); return g; });
function noise(dt) {
  for (const q of waves) if (q.visible) { const u = q.userData; u.t += dt; const k = u.t / .75; if (k > 1) { q.visible = false; continue; } q.lookAt(cam.position); q.scale.setScalar(.1 + k * u.k); }
  for (const q of rings) if (q.visible) { const u = q.userData; u.r += dt * 6.4; q.scale.set(u.r, 1 + Math.sin(u.r * 9) * .15, u.r); if (u.r > 17) { q.visible = false; continue; } const d = Math.hypot(pos.x - q.position.x, pos.z - q.position.z); if (!u.hit && Math.abs(d - u.r) < .3 && py < .28) { u.hit = true; fx.hurt(7, boss, '被聲波震到!空白鍵可以跳過。'); } }
}
// 菸蒂炸彈留下的煙
const clouds = []; let chokeT = 0, gateT = 0;
function hazard(dt) {
  for (const b of junks) if (b.visible && b.userData.v) { const v = b.userData.v; v.y -= 7 * dt; b.position.addScaledVector(v, dt); b.rotation.y += dt * 12; if (b.position.y < .03) { b.position.y = .03; b.userData.v = null; } }
  chokeT -= dt; for (const c of clouds) { c.t -= dt; if (Math.random() < dt * 24) smoke.add({ x: new THREE.Vector3(c.x + rnd(.9), .15 + Math.random() * .9, c.z + rnd(.9)), v: new THREE.Vector3(rnd(.15), .35, rnd(.15)), life: 1.5, s: .14, grow: .12, drag: .9, c: pick(SC) }); if (chokeT < 0 && Math.hypot(c.x - pos.x, c.z - pos.z) < 1.45) { chokeT = 1.3; fx.hurt(3, null, '嗆到了!'); } }
  while (clouds[0] && clouds[0].t <= 0) clouds.shift();
  // 廟埕入口的濃煙牆
  gateT -= dt; if (world.gate) world.gate.visible = !gateOpen || phase === 'boss'; if (!L.gateSmoke) return; if (!gateOpen && pos.z < -30 && phase !== 'title' || phase === 'boss') { const k = phase === 'boss' ? 22 : 75; if (Math.random() < dt * k) smoke.add({ x: new THREE.Vector3(rnd(4.3), .2 + Math.random() * 2.6, -75 + rnd(.6)), v: new THREE.Vector3(rnd(.3), .25, rnd(.1)), life: 2.6, s: .42, grow: .16, drag: .6, c: pick(SC) }); if (dt && Math.random() < dt * k) smoke.add({ x: new THREE.Vector3(rnd(4.3), .2 + Math.random() * 2.6, -75 + rnd(.6)), v: new THREE.Vector3(rnd(.3), .25, rnd(.1)), life: 2.6, s: .42, grow: .16, drag: .6, c: pick(SC) }); }
}
function tossStep(dt) { for (const q of tossed) if (q.visible) { const u = q.userData; u.v.y -= 8 * dt; q.position.addScaledVector(u.v, dt); q.rotation.x += dt * 13; q.rotation.y += dt * 4;
  const dx = q.position.x - cam.position.x, dz = q.position.z - cam.position.z;
  if (Math.hypot(dx, dz) < .45 && q.position.y > .2 && q.position.y < cam.position.y + .3) { q.visible = false; fx.hurt(u.kind === 'butt' ? 5 : u.kind === 'tea' || u.p === boss ? 6 : 8, u.p); }
  else if (q.position.y < .04) { q.visible = false; if (u.kind === 'tea') puddle(q.position.x, q.position.z, .5); if (u.kind === 'butt') clouds.push({ x: q.position.x, z: q.position.z, t: 4.2 }); } } }

// ---------- 音效 ----------
let song = 0, hiss = null; const audio = () => sound.wake(); addEventListener('pointerdown', audio, true); addEventListener('touchend', audio, true); addEventListener('keydown', audio, true);
function snd(type, v = 1) {
  const AC = sound.ac; if (!AC || AC.state !== 'running') return; const t = AC.currentTime, out = AC.createGain(); out.connect(sound.sfx);
  const osc = (w, f0, f1, d, g, at = 0) => { const o = AC.createOscillator(), a = AC.createGain(); o.type = w; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + d); a.gain.setValueAtTime(g * v, t + at); a.gain.exponentialRampToValueAtTime(.001, t + at + d); o.connect(a).connect(out); o.start(t + at); o.stop(t + at + d); };
  const noise = (d, f0, f1, g) => { if (!hiss) { hiss = AC.createBuffer(1, AC.sampleRate * 1.2, AC.sampleRate); const x = hiss.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } const s = AC.createBufferSource(); s.buffer = hiss; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); const a = AC.createGain(); a.gain.setValueAtTime(g * v, t); a.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f).connect(a).connect(out); s.start(t, Math.random() * .6, d); };
  if (type === 'heavy') { osc('square', 190, 38, .26, .16); noise(.4, 5200, 300, .4); }
  if (type === 'stream') noise(.14, 3800, 1400, .1);
  if (type === 'hit') { noise(.5, 7000, 250, .5); osc('triangle', 120, 40, .3, .4); }
  if (type === 'good') [660, 880, 1320].forEach((f, i) => osc('square', f, f, .12, .05, i * .07));
  if (type === 'bad') [300, 220, 140].forEach((f, i) => osc('sawtooth', f, f * .9, .18, .07, i * .13));
  if (type === 'cry') for (let i = 0; i < 4; i++) osc('triangle', 760 - i * 60, 420, .26, .09, .25 + i * .33);
  if (type === 'hurt') { noise(.22, 1800, 120, .6); osc('square', 160, 60, .2, .14); }
  if (type === 'rage') [180, 240, 320].forEach((f, i) => osc('sawtooth', f, f * 1.3, .12, .06, i * .08));
  if (type === 'beat') { osc('sine', 130, 40, .2, .5); osc('square', 1800, 900, .03, .03, .22); }
  if (type === 'song') { const m = [523, 587, 659, 784, 659, 587]; song = (song + 1) % 6; osc('sawtooth', m[song], m[song] * (Math.random() < .3 ? .8 : 1.03), .42, .05); osc('triangle', m[song] / 2, m[song] / 2, .4, .08); }
  if (type === 'swap') { osc('square', 420, 900, .07, .05); osc('square', 900, 500, .07, .05, .08); }
}

// ---------- 狀態與操作 ----------
const pos = new THREE.Vector3(.2, 0, 5.2), vel = new THREE.Vector3(), key = {};
let yaw = 0, pitch = .02, vy = 0, py = 0, bob = 0, curbY = 0, shake = 0, freeze = 0, flash = 0, cool = 0, fire = false, mode = 'heavy', zoom = 0, aiming = false, started = false, score = 0, justice = 60, time = 0, mood = 'grin', moodT = 0, shown = 0, hurtT = 0;
// 觸控模式:手機預設開啟;用了滑鼠就回到滑鼠模式
let touch = matchMedia('(pointer:coarse)').matches, lines = touch ? 420 : 540;
const look = { x: 0, y: 0 }, drag = { x: 0, y: 0 }, pops = []; // drag:手指滑動先收著,每格平均放出來,轉頭才不會一格快一格慢
// 設定:sway=鏡頭晃動(預設關閉)、fov=水平視角、sens=滑鼠靈敏度、guide=防暈定位框
const S = Object.assign({ music: 70, sound: 100, fov: 90, sens: 100, sway: 0, guide: 1, full: +matchMedia('(pointer:coarse)').matches }, (() => { try { return JSON.parse(localStorage.getItem('justice-set')) || {}; } catch { return {}; } })());
let paused = false, vfov = 60; const sound = makeAudio(S);
// 背景音樂跟著流程走;路上的手機聲跟著人走
const VOL = { title: .6, story: .5, load: .5, play: .5, boss: .62, result: .6, fail: .3 };
function listen() {
  const list = [], c = Math.cos(yaw), s = Math.sin(yaw), put = (key, kind, x, y, z, v) => { const a = x - pos.x, b = z - pos.z; if (a * a + b * b < 600) list.push({ key, kind, x: a * c - b * s, y, z: a * s + b * c, v }); };
  if (phase === 'boss') for (const p of boss.gang || []) if (p.o.noise && p.state === 'idle') put(p, p.o.noise[2], p.pos.x, -.3, p.pos.z, .8);
  if (phase === 'play') { for (const p of people) if (p.o.noise && (p.state === 'idle' || p.state === 'walk')) put(p, p.o.noise[2], p.pos.x, -.3, p.pos.z, 1); for (const r of L.radio || []) put(r, r[2], r[0], 0, r[1], r[3]); }
  sound.update({ song: phase === 'boss' ? 'boss' : started && L.song || 'main', soon: L.next && phase === 'boss' ? L.next.song : 'boss', vol: VOL[phase] * (dlg ? .6 : 1) * (paused ? .5 : 1), dull: paused || phase === 'fail', phones: !paused, hush: !!dlg, list });
}
// 流程:title → story → talk → play → talk → boss → talk → result(或 fail)
let phase = 'title', phT = 0, gateOpen = false, caught = 0, introT = 0, bossTry = false, dlg = null, card = null, idleT = 0, won = null, tip = 0, going = null, cheat = false;
const seen = {}, stat = { ok: 0, bad: 0, hurt: 0, time: 0, retry: 0 }, live = () => started && !dlg && !paused && (phase === 'play' || phase === 'boss');
const SAVE = (() => { try { return JSON.parse(localStorage.getItem('justice-save')) || {}; } catch { return {}; } })();
const to = (p) => { phase = p; phT = 0; fire = aiming = false; };
function talk(lines, done) { dlg = { lines, i: 0, t: 0, done }; fire = aiming = false; }
function next() { // 點擊或空白鍵
  if (phase === 'story') { const s = reel.a[reel.i][1]; if (phT * 22 < s.length) { phT = 99; return; } phT = 0; if (reel.i + 1 >= reel.a.length) reel.done(); else reel.i++; snd('swap', .5); return; }
  if (dlg) { const s = dlg.lines[dlg.i].t; if (dlg.t * 26 < s.length) { dlg.t = 99; return; } dlg.t = 0; snd('swap', .5); if (++dlg.i >= dlg.lines.length) endTalk(); return; }
  if (phT < 1.4) return; if (phase === 'fail') retry(); else if (phase === 'result') { const n = LEVELS[L.no]; if (n) travel(n); else vote(); }
}
const play = (a, done) => { reel = { a, i: 0, done }; to('story'); };
const travel = (l, then) => { going = { l, n: 0, then }; to('load'); }, home = () => { to('title'); started = false; if (document.pointerLockElement) document.exitPointerLock(); };
const best = (l) => SAVE['l' + l.no], newest = () => LEVELS.find(l => !best(l)) || L1;
function endTalk() { const d = dlg.done; dlg = null; if (d) d(); }
function skip() { if (phase === 'story') reel.done(); else if (dlg) endTalk(); }
function begin(again) { // 從頭開始這一關
  if (!L.from) { cheat = false; kept = null; }
  Object.assign(stat, { ok: 0, bad: 0, hurt: 0, time: 0, retry: 0 }); score = shown = caught = 0; if (kept) { Object.assign(stat, kept.stat); score = shown = kept.score; } justice = 60; gateOpen = bossTry = false; introT = again ? 0 : 7; idleT = 0; won = null; mode = 'heavy'; hurtT = 0; avg = 16; hold = 4000;
  pos.set(L.spawn[0], 0, L.spawn[1]); vel.set(0, 0, 0); yaw = 0; pitch = .02; clean(); card = null; for (const k in seen) delete seen[k]; for (const p of people) { p.si = 0; p.reset(); } L.boss2?.hide(); L.boss2?.fresh(); setBoss(0); boss.hide(); to('play'); if (again) say('重新巡邏!', '#ffd04a');
}
function clean() { pops.length = clouds.length = 0; for (const q of [...tossed, ...rings, ...waves]) q.visible = false; }
const replay = () => L.from ? travel(L.from, () => begin(true)) : begin(true); // 高鐵算在第二關裡,再玩一次從夜市開始
function board() { kept = { stat: { ...stat }, score }; travel(L.next, () => play(L.story, () => begin())); }
function retry() { tip++; if (kept) kept.stat.retry++; if (!bossTry) return begin(true); stat.retry++; justice = 60; hurtT = 0; clean(); startBoss(true); }
function startBoss(again) { bossTry = true; for (const p of people) if (p.state === 'rage') { p.state = 'run'; p.st = 0; } pos.set(L.bossAt[0], 0, L.bossAt[1]); yaw = 0; pitch = .02; vel.set(0, 0, 0); boss.enter(); justice = Math.max(80, justice); card = null; to('boss'); const go = () => { boss.fight(); say(`${B.bossName} 登場!`, '#ff8a4a'); snd('rage'); }; if (again) go(); else talk(B.meet, go); }
function flow(dt) {
  phT += dt; if (dlg) dlg.t += dt; if (!live()) return; stat.time += dt; idleT += dt;
  if (justice <= 0) { hurtT = 0; snd('bad'); to('fail'); return; }
  if (phase === 'play') {
    introT -= dt;
    // 第一次靠近某種違規:跳分辨小卡
    if (!card) for (const p of people) if (p.alive && introT <= 0 && p.o.type && !seen[p.o.type] && p.dist < (L.from ? 5 : 9.5)) { V1.copy(p.pos).setY(1.2).project(cam); if (V1.z < 1 && Math.abs(V1.x) < .8) { seen[p.o.type] = 1; card = { k: p.o.type, t: 6 }; snd('swap', .6); break; } }
    if (L.from) { if (caught >= L.quota && !gateOpen && !people.some(p => ['rage', 'fly', 'up', 'cry'].includes(p.state))) { gateOpen = true; talk(L.down, () => play(L.ending, () => finish()())); } }
    else if (caught >= L.quota && !gateOpen) { gateOpen = true; talk(L.gateTalk, () => say(L.gateGo, '#ffd04a')); }
    if (gateOpen && pos.z < L.enter) startBoss();
  }
  if (card && (card.t -= dt) < 0) card = null;
  if (phase === 'boss' && boss.state === 'cry' && boss.st > 1.9) { if (L.next) return talk(B.down, board); const end = finish();
    if (!fin && L.final) talk(L.down, () => play(L.final.reel, () => { L.boss.hide(); setBoss(1); startBoss(); })); else talk(B.down, () => L.ending ? play(L.ending, end) : end()); }
}
function finish() { const g = grade(stat); won = { ...g, ...stat, score: score + g.p * 5 };
    return () => { to('result'); snd('good'); const id = 'l' + L.no; if (!cheat && (!SAVE[id] || won.score > SAVE[id].score)) { SAVE[id] = { g: won.g, score: won.score }; try { localStorage.setItem('justice-save', JSON.stringify(SAVE)); } catch {} } };
}
function grade(s) {
  const acc = s.ok + s.bad ? s.ok / (s.ok + s.bad) : 1, p = Math.max(0, Math.round(100 - s.bad * 12 - s.hurt * (L.final ? 1.5 : 3) - Math.max(0, s.time - (L.par || 260)) / 12 - s.retry * 10));
  return { acc, p, g: p >= 90 ? 'S' : p >= 75 ? 'A' : p >= 55 ? 'B' : 'C' };
}
const setMood = (m, t) => { mood = m; moodT = t; };
const swap = () => { mode = mode === 'heavy' ? 'stream' : 'heavy'; gun.swap(); snd('swap'); };
addEventListener('keydown', (e) => { if (e.code === 'KeyQ' && !e.repeat) swap(); if (e.code === 'KeyO' && started && phase !== 'story' && phase !== 'load' && !e.repeat) { if (document.pointerLockElement) document.exitPointerLock(); else pause(!paused); } if (e.code === 'Space') e.preventDefault(); if (e.code === 'KeyM' && !e.repeat) { sound.mute = !sound.mute; if (started) say(sound.mute ? '靜音' : '聲音打開了', '#8fe6ff'); } if (e.code === 'KeyF' && !e.repeat) fullPref(!isFull()); if (e.code === 'Escape' && document.pointerLockElement) document.exitPointerLock(); if (started && !paused && !e.repeat && !live()) { if (e.code === 'Space' || e.code === 'Enter') next(); if (e.code === 'KeyX') skip(); } if (phase === 'result' && !e.repeat && phT > 1.4) { if (e.code === 'KeyR') replay(); if (e.code === 'KeyT') home(); } if (!started && !going && !e.repeat) { const l = LEVELS[+e.code.slice(5) - 1]; if (/^Digit/.test(e.code) && l) enter(l); if (e.code === 'Enter') enter(newest()); } key[e.code] = 1; }); addEventListener('keyup', (e) => { key[e.code] = 0; });
addEventListener('blur', () => { for (const k in key) key[k] = 0; fire = aiming = false; });
// 全螢幕:iPhone 的瀏覽器不支援,要從主畫面開
const root = document.documentElement, canFull = !!(root.requestFullscreen || root.webkitRequestFullscreen) && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled) !== false, isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement), standalone = navigator.standalone || matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches;
const save = () => { try { localStorage.setItem('justice-set', JSON.stringify(S)); } catch {} };
async function full(v) { if (!canFull || v === isFull()) return; try { if (v) { await (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen()); if (touch) await screen.orientation?.lock?.('landscape'); else await navigator.keyboard?.lock?.(['Escape']); } else await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen()); } catch {} }
function fullPref(v) { S.full = +v; $('s-full').checked = v; save(); return full(v); }
// 全螢幕按鈕:能切就直接切;iPhone 不開放網頁切換,改成教他加到主畫面
const showFull = () => canFull ? !standalone || isFull() : touch && !standalone;
const toggleFull = async () => { if (!canFull) return guide(true); const v = !isFull(); await fullPref(v); if (v && !isFull() && touch) setTimeout(() => isFull() || guide(true), 400); }; // 瀏覽器拒絕時也給說明
const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua), inLine = /\bLine\//i.test(ua), inApp = inLine || /FBAN|FBAV|Instagram|Threads|MicroMessenger/i.test(ua);
function guide(v) { if (started) pause(v); $('menu').hidden = true; $('tip').hidden = !v; }
{ const steps = ios ? ['按「分享」(方框加向上箭頭),看不到就先按「⋯」', '選「加入主畫面」', '回主畫面點「正義俠」,打開就是全螢幕'] : ['按右上角選單,選「加到主畫面」', '或用 Chrome 開啟,再按「全螢幕」'];
  if (inApp) steps.unshift(inLine ? '先按下面的黃色按鈕,換到手機的瀏覽器' : `按「⋯」選單,改用${ios ? ' Safari' : '瀏覽器'}開啟`);
  $('why').textContent = ios ? 'iPhone 不讓網頁自己切全螢幕,加到主畫面就可以:' : '這個瀏覽器不能切全螢幕,可以這樣做:';
  for (const t of steps) $('steps').append(Object.assign(document.createElement('li'), { textContent: t })); $('outside').hidden = !inLine; }
$('outside').addEventListener('click', () => { const u = new URL(location.href); u.searchParams.set('openExternalBrowser', '1'); location.href = u.href; }); // LINE 看到這個參數會改用外部瀏覽器開
$('tip-close').addEventListener('click', () => guide(false));
async function lock() { if (touch) return; try { await hud.requestPointerLock({ unadjustedMovement: true }); } catch { try { await hud.requestPointerLock(); } catch {} } }
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && started) pause(true); else if (document.pointerLockElement) pause(false); });
function pause(v) { paused = v; fire = aiming = false; for (const k in key) key[k] = 0; pad.clear(); $('menu').hidden = !v; $('to-door').hidden = !door.unlocked; }
for (const id of ['music', 'sound', 'fov', 'sens', 'sway', 'guide', 'full']) { const e = $('s-' + id), o = $('o-' + id), show = () => { if (o) o.textContent = S[id] + (id === 'fov' ? '°' : '%'); }; if (e.type === 'checkbox') e.checked = !!S[id]; else e.value = S[id]; show(); e.addEventListener('input', () => { S[id] = e.type === 'checkbox' ? +e.checked : +e.value; show(); save(); if (id === 'full') full(!!S.full); resize(); }); }
if (!canFull) $('l-full').hidden = true;
$('resume').addEventListener('click', () => { pause(false); lock(); if (S.full) full(true); });
$('quit').addEventListener('click', () => { pause(false); dlg = null; home(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && touch && live()) pause(true); });
let last = null; const locked = () => document.pointerLockElement === hud;
const inBox = (p, q) => p[0] > q[0] && p[0] < q[0] + q[2] && p[1] > q[1] && p[1] < q[1] + q[3];
let taps = 0, tapT = 0;
function menuTap(p) { if (going || door.open) return; if (showFull() && inBox(p, fullBox())) return toggleFull(); const c = chips(HW, HH).findIndex(q => inBox(p, q)); if (c >= 0 && !taps) return enter(LEVELS[c]);
  clearTimeout(tapT); if (++taps >= 9) { taps = 0; return door.show(); } // 連點 9 下開暗門;只點一兩下就照常開始
  tapT = setTimeout(() => { const n = taps; taps = 0; if (n < 3 && !started && !going && $('tip').hidden) enter(newest()); }, 600); }
const pad = makeTouch(hud, {
  size: () => [HW, HH], map: (x, y) => { const [a, b] = turned ? [y, sw() - x] : [x, y]; return [a / VH * HH - IN, b / VH * HH]; }, live, canFull: showFull, full: toggleFull,
  begin() { if (!touch) { touch = true; resize(); } audio(); }, fire(v) { fire = v; }, jump(v) { key.Space = +v; }, swap: () => swap(), aim() { aiming = !aiming; }, pause: () => pause(true),
  look(dx, dy) { drag.x += dx * VH / HH; drag.y += dy * VH / HH; },
  tap(p) {
    audio(); if (paused) return; if (!started) return menuTap(p);
    if (phase === 'result') { const n = LEVELS[L.no], i = ends(HW, HH).findIndex(q => inBox(p, q)); if (phT < 1.4 || i < 0) return; if (i === 1) replay(); else if (i === 0) n ? travel(n) : vote(); else home(); return; }
    if ((phase === 'story' || dlg) && inBox(p, skipBox(16))) return skip(); next();
  },
});
hud.addEventListener('mousedown', (e) => { if (touch) { touch = false; resize(); } if (!started) { menuTap([e.clientX / innerWidth * HW, e.clientY / innerHeight * HH]); return; } audio(); if (!locked()) lock(); if (!live()) { if (e.button === 0) next(); return; } if (e.button === 0) fire = true; if (e.button === 2) aiming = true; });
addEventListener('mouseup', (e) => { if (e.button === 0) fire = false; if (e.button === 2) aiming = false; });
addEventListener('mousemove', (e) => { let dx = 0, dy = 0; if (locked()) { dx = e.movementX; dy = e.movementY; } else if (started && last && e.buttons) { dx = e.clientX - last[0]; dy = e.clientY - last[1]; } last = [e.clientX, e.clientY]; if (!touch) turn(dx, dy, .0022); });
function turn(dx, dy, f) { if (paused || !live()) return; const k = f * S.sens / 100 * (1 - zoom * .5); yaw -= dx * k; pitch = clamp(pitch - dy * k, -1.3, 1.3); look.x = clamp(look.x + dx * .02, -1, 1); look.y = clamp(look.y + dy * .02, -1, 1); }
addEventListener('wheel', () => { const n = performance.now(); if (started && n - (swap.t || 0) > 250) { swap.t = n; swap(); } }, { passive: true });
addEventListener('contextmenu', (e) => e.preventDefault());

for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault());

// 暗門:跳到任何場景;看完劇情會回到選單。跳關打出來的分數不列入最佳紀錄
const door = makeDoor({
  closed() { if (started) pause(true); },
  jump(i, last, k) {
    pause(false); dlg = null; started = true; audio(); lock(); const back = () => { home(); door.show(); };
    travel(i === 'rail' ? RAIL : LEVELS[i], () => {
      if (k === 'story') return play(L.story, back); if (k === 'reel') return play(L.final.reel, back); if (k === 'ending') return play(L.ending, back);
      if (L.from) { kept = null; cheat = true; begin(); if (k === 'down') talk(L.down, back); return; }
      begin(); if (k === 'start') return; cheat = true; introT = 0;
      if (k === 'gate' || k === 'gateTalk') { caught = L.quota; gateOpen = true; pos.set(0, 0, L.gate + 2); if (k === 'gateTalk') talk(L.gateTalk, back); return; }
      setBoss(last ? 1 : 0); if (k === 'boss') return startBoss(true);
      if (k === 'result') { won = { ...grade(stat), ...stat, score: 0 }; return to('result'); }
      startBoss(true); clean(); if (k === 'down') { boss.state = 'cry'; boss.st = 2; } else boss.state = 'pose'; talk(B[k], back);
    });
  },
});
$('to-door').addEventListener('click', () => { $('menu').hidden = true; door.show(); });
function enter(l) { started = true; audio(); lock(); if (S.full) full(true); travel(l); }
// ---------- 瞄準:扣扳機的當下就決定打到誰,水只是飛過去給你看 ----------
const EYE = new THREE.Vector3(), AIM = new THREE.Vector3(), R3 = new THREE.Vector3(), PT = new THREE.Vector3();
const slackOf = (d, kind) => (kind === 1 ? .14 : .1) + d * (touch ? .045 : .014); // 稍微偏一點也算中;手機放寬一些
const canHit = (p) => p.root.visible && (p === boss ? boss.alive : phase === 'boss' ? p.state === 'idle' : p.alive);
function aimAt(kind, exact) { // 回傳 { p 人 | o 喇叭看板 | f 飛過來的東西, at 命中點, dist }
  EYE.copy(cam.position); AIM.set(0, 0, -1).applyEuler(cam.rotation); let wall = L.ray(EYE, AIM, 60);
  for (const c of world.col) if (c[4]) wall = slab(c[0], 0, c[2], c[1], c[4], c[3], wall); if (world.gate?.visible) { const b = L.gateBox; wall = slab(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z, wall); }
  let hit = null, best = 1e9; const put = (h, dist, gap) => { const s = dist + gap * 40; if (s < best) { best = s; hit = { ...h, dist }; } }; // 正中的優先,其次才是擦邊的
  for (const p of phase === 'boss' ? [...(boss.gang || []), boss] : people) if (canHit(p)) {
    const dx = p.pos.x - EYE.x, dz = p.pos.z - EYE.z, f = dx * AIM.x + dz * AIM.z, d = Math.hypot(dx, dz); if (f < -.3 || d > 45) continue; const flat = Math.hypot(AIM.x, AIM.z) || 1; if (Math.abs(dx * AIM.z - dz * AIM.x) / flat > p.H * .75 + 1) continue;
    const foe = p === boss || p.o.bad || p.o.gang || p.state === 'rage', h = onSprite(p, EYE, AIM, exact || !foe ? 0 : slackOf(d, kind) + (p.state === 'rage' ? .16 : 0)); // 無辜的人要真的指到才算
    if (h && h[0] < wall + .25) put({ p }, h[0], h[1]);
  }
  if (phase === 'boss' && boss.alive) for (const o of boss.parts || []) if (o.hp > 0) { const dx = o.pos.x - EYE.x, dz = o.pos.z - EYE.z, q = AIM.x * AIM.x + AIM.z * AIM.z || 1, k = (dx * AIM.x + dz * AIM.z) / q, y = EYE.y + AIM.y * k; if (k > 0 && k < wall + 1 && Math.hypot(AIM.x * k - dx, AIM.z * k - dz) < o.r + .1 && y > -.1 && y < o.h + .1) put({ o }, Math.max(.3, k - o.r * .6), 0); }
  if (!exact) for (const f of tossed) if (f.visible) { R3.copy(f.position).sub(EYE); const k = R3.dot(AIM); if (k > 0 && k < wall && R3.addScaledVector(AIM, -k).length() < .3 + slackOf(k, kind)) put({ f }, k, 0); }
  if (!hit) hit = { dist: wall }; hit.at = EYE.clone().addScaledVector(AIM, hit.dist); return hit;
}
function slab(x0, y0, z0, x1, y1, z1, max) { // 視線碰到方塊的距離
  let a = 0, b = max; for (const [o, d, p, q] of [[EYE.x, AIM.x, x0, x1], [EYE.y, AIM.y, y0, y1], [EYE.z, AIM.z, z0, z1]]) { if (Math.abs(d) < 1e-6) { if (o < p || o > q) return max; continue; } const u = (p - o) / d, v = (q - o) / d; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); } return a < b && a > .02 ? a : max;
}
let mark = 0, over = 0; // mark:打中時準心閃一下;over:準心正指著人
const POW = [0, 46, 38];
function shoot() {
  const heavy = mode === 'heavy', kind = heavy ? 1 : 2; cool = heavy ? .55 : .045;
  const h = aimAt(kind), d = AIM.clone(), mz = gun.muzzle(HW + IN * 2, HH), x = new THREE.Vector3(mz[0], mz[1], .5).unproject(cam).sub(cam.position).normalize().multiplyScalar(Math.min(1.15, h.dist * .45)).add(cam.position); // 人貼很近時,水從更靠近自己的地方出發
  const end = h.at.clone(), v = end.clone().sub(x), sp = POW[kind]; if (h.dist > 50) end.copy(x).addScaledVector(v.setLength(1), 50); v.setLength(sp);
  const off = h.p ? end.clone().sub(h.p.pos) : h.o ? end.clone().sub(h.o.pos) : null, base = { x, v, life: 1.6, hit: h, end, off, dir: d.setY(0).normalize(), kind };
  if (heavy) { shots.add({ ...base, s: .17, len: 2.3, c: WC[1] }); for (let i = 0; i < 16; i++) drops.add({ x: x.clone(), v: AIM.clone().multiplyScalar(4 + Math.random() * 7).add(new THREE.Vector3(rnd(2.2), rnd(2.2), rnd(2.2))), life: .35, s: .02 + Math.random() * .03, g: 6, c: pick(WC), len: 1.6 }); gun.shoot(1); shake = Math.max(shake, .3); snd('heavy'); }
  else { shots.add({ ...base, s: .065, len: 14, c: pick([WC[1], WC[2], WC[0]]) }); if (Math.random() < .5) drops.add({ x: x.clone(), v: AIM.clone().multiplyScalar(9).add(new THREE.Vector3(rnd(1), rnd(1), rnd(1))), life: .5, s: .02, g: 8, c: WC[3] }); gun.shoot(.035); if (Math.random() < .4) snd('stream'); }
}
function say(t, c) { const q = pops[pops.length - 1]; if (q && q.t === t) { q.life = 2.2; return; } pops.push({ t, c, life: 2.2 }); if (pops.length > 3) pops.shift(); }
function judge(p, dir, kind) {
  const was = p.state; p.soak += kind === 1 ? 9 : 1; p.slow = .25; const at = V2.copy(p.pos).setY(1.1);
  fx.burst(at, kind === 1 ? 85 : 4, kind === 1 ? 6.5 : 2.6, dir);
  p.flinch(kind === 1 ? .8 : .07);
  if (was === 'rage' && p.soak < p.need) { if (kind === 1) p.knock(dir, 6); else p.slide(dir.x * .03, dir.z * .03, fx); if (kind === 1) { snd("hit", .7); } return; }
  if (p.soak < p.need) return; sound.drown(p);
  const pow = kind === 1 ? 7.5 : 4, good = p.o.bad; snd('hit'); puddle(p.pos.x, p.pos.z, 1); shake = .9; flash = .08;
  if (was === 'rage') { // 打退發火的人
    const first = !p.judged; p.judged = true; p.hit(dir.x, dir.z, pow, false); snd('cry'); const n = good ? (first ? p.o.pts : 0) + 50 : first ? 30 : 0; score += n; if (good) justice = Math.min(100, justice + 6); setMood('smug', 2.6);
    say(n ? `反擊成功 +${n}` : '擋下反擊', '#8dff9a'); say(good ? '這次真的服氣了' : '但一開始是你不對…', '#ffffff'); snd('good'); if (first) count(p, good); return;
  }
  const mad = (caught > 0 || !good) && Math.random() < (p.o.fight || 0); count(p, good); p.judged = mad; p.hit(dir.x, dir.z, pow, mad); snd(mad ? 'rage' : 'cry'); score += p.o.pts;
  if (good) { justice = Math.min(100, justice + 8); setMood('smug', 2.6); say(`制裁成功 +${p.o.pts}`, '#8dff9a'); say(p.o.why, '#ffffff'); snd('good'); }
  else { justice = Math.max(0, justice - 18); setMood(justice ? 'oops' : 'cry', 3.2); say(`打錯人了 ${p.o.pts}`, '#ff6a7a'); say(p.o.why, '#ffffff'); snd('bad'); }
  if (mad) say('他火大了!小心反擊', '#ffb03a');
}
function count(p, good) { if (good) { caught++; stat.ok++; idleT = 0; } else stat.bad++; }
let hintT = 0;
function gangHit(p, dir, kind) { // 里長這邊的人全都在違規;打完只會反省,不會還手
  p.soak += kind === 1 ? 9 : 1; p.slow = .25; fx.burst(V2.copy(p.pos).setY(1.1), kind === 1 ? 60 : 4, kind === 1 ? 6 : 2.6, dir);
  p.flinch(kind === 1 ? .8 : .07); if (p.soak < p.need) { if (kind === 1) { p.slide(dir.x * .4, dir.z * .4, fx); snd('hit', .7); } return; }
  p.done = p.judged = true; sound.drown(p); p.hit(dir.x, dir.z, kind === 1 ? 7 : 4, false); snd('hit'); snd('cry', .6); shake = .5; score += p.o.big ? 150 : 60; justice = Math.min(100, justice + (p.o.big ? 6 : 4)); setMood('smug', 1.4); snd('good', .6); const n = boss.foes; say(n ? `反省了!還有 ${n} 人` : '全部都反省了!', '#8dff9a');
}
function bossHit(q, dir) {
  const a = boss.take(q.kind, dir, fx), heavy = q.kind === 1; fx.burst(q.x, heavy ? 40 : 4, heavy ? 5 : 2.4, dir); if (time > hintT && (a === 'block' || a === 'weak')) { hintT = time + 1.6; say(boss.tips[a === 'block' ? 0 : 1], '#ffd04a'); }
  if (a === 'hit' || a === 'down') { snd('hit'); shake = .7; flash = .05; score += 50; justice = Math.min(100, justice + 3); setMood('smug', 1.6); } if (a === 'down') { score += 500; freeze = .12; snd('good'); snd('cry'); for (const o of tossed) o.visible = false; for (const o of rings) o.visible = false; clouds.length = pops.length = 0; setMood('smug', 9); say(`${B.bossName} 倒下了!`, '#8dff9a'); }
}
shots.m.castShadow = false;
// 水飛到了才算打中;鎖定的人在動,水會跟著他
function shotStep(q, dt) {
  const h = q.hit, t = h.p || h.o, dir = q.dir; if (t && h.p && !canHit(h.p)) h.p = null; else if (t) q.end.copy(t.pos).add(q.off); else if (h.f) { if (h.f.visible) q.end.copy(h.f.position); else h.f = null; }
  PT.copy(q.x).addScaledVector(q.v, -dt); // 這一格的起點
  for (const o of tossed) if (o.visible && near(o.position, PT, q.x) < (q.kind === 1 ? .6 : .35)) { o.visible = false; q.life = 0; mark = 1; fx.burst(o.position, 14, 2.5, dir); say('擊落!', '#8fe6ff'); return; }
  if (!h.p && !h.o && !h.f) for (const p of phase === 'boss' ? [] : people) if (canHit(p) && !p.sat && (p.o.bad || p.state === 'rage') && Math.hypot(p.pos.x - EYE.x, p.pos.z - EYE.z) < h.dist + .3) { R3.copy(p.pos).setY(clamp(q.x.y, .2, p.H)); if (near(R3, PT, q.x) < .34) { h.p = p; q.end.copy(R3); q.off = R3.clone().sub(p.pos); break; } } // 沒瞄到人,但違規的人自己走進水裡
  R3.copy(q.end).sub(PT); const left = R3.length(), sp = POW[q.kind]; if (left > sp * dt + .05) { q.v.copy(R3).multiplyScalar(sp / left); q.x.copy(PT).addScaledVector(q.v, dt); return; }
  q.life = 0; q.x.copy(q.end); if (h.f) return;
  if (h.o) { if (h.o.hp > 0 && boss.alive) { mark = 1; fx.burst(q.x, q.kind === 1 ? 40 : 4, q.kind === 1 ? 5 : 2.4, { x: -dir.x, z: -dir.z }); if (q.kind === 1) snd('hit', .7); boss.struck(h.o, q.kind, fx); } return; }
  if (h.p) { mark = 1; if (h.p === boss) bossHit(q, dir.clone()); else if (phase === 'boss') gangHit(h.p, dir.clone(), q.kind); else judge(h.p, dir.clone(), q.kind); return; }
  if (h.dist > 50) return; fx.burst(q.x, q.kind === 1 ? 40 : 2, q.kind === 1 ? 4.5 : 1.8, { x: -dir.x, z: -dir.z }); if (q.kind === 1 && q.x.y < .3) puddle(q.x.x, q.x.z, .8);
}
const NA = new THREE.Vector3(), NB = new THREE.Vector3();
function near(p, a, b) { NA.copy(b).sub(a); const k = clamp(NB.copy(p).sub(a).dot(NA) / (NA.lengthSq() || 1), 0, 1); return NB.copy(a).addScaledVector(NA, k).distanceTo(p); } // 點到線段的距離
// 不能走進別人身體裡(往外走永遠可以,不會被人群困住)
function bumped(x, z) { for (const p of phase === 'boss' ? boss.gang || [] : people) if (p.root.visible && !p.sat && (p.alive || p.state === 'idle')) { const d = Math.hypot(x - p.pos.x, z - p.pos.z); if (d < .7 && d < Math.hypot(pos.x - p.pos.x, pos.z - p.pos.z)) return p; } return null; }
function blocked(x, z, r, y = 0) { for (const c of world.col) if (y < (c[4] || 9) && x > c[0] - r && x < c[1] + r && z > c[2] - r && z < c[3] + r) return true; const w = phase === 'boss' && boss.wall; if (w && x > w[0] - r && x < w[1] + r && z > w[2] - r && z < w[3] + r) return true; if (phase === 'boss' && boss.parts && !boss.ghost) for (const o of boss.parts) if (o.hp > 0 && Math.hypot(x - o.pos.x, z - o.pos.z) < .6 + r) return true; return false; }

function step(dt) {
  time += dt; cool -= dt; moodT -= dt; if (moodT <= 0) mood = justice <= 20 ? 'oops' : aiming ? 'judge' : 'grin';
  if (drag.x || drag.y) { const k = Math.min(1, dt * 30); turn(drag.x * k, drag.y * k, .0058); drag.x *= 1 - k; drag.y *= 1 - k; if (Math.abs(drag.x) + Math.abs(drag.y) < .02 || !live()) drag.x = drag.y = 0; }
  const f = (key.KeyW || key.ArrowUp || 0) - (key.KeyS || key.ArrowDown || 0) - pad.stick.y, s = (key.KeyD || key.ArrowRight || 0) - (key.KeyA || key.ArrowLeft || 0) + pad.stick.x;
  const on = live(), sp = on ? (key.ShiftLeft || pad.stick.run ? 4.8 : 3.2) / Math.max(1, Math.hypot(f, s)) : 0;
  V1.set((s * Math.cos(yaw) - f * Math.sin(yaw)) * sp, 0, (-s * Math.sin(yaw) - f * Math.cos(yaw)) * sp); vel.lerp(V1, Math.min(1, dt * 24));
  const nx = pos.x + vel.x * dt, nz = pos.z + vel.z * dt, can = (x, z) => !bumped(x, z) && isOpen(x, z, .3) && !blocked(x, z, .3) && !(phase === 'boss' ? z > L.back : !gateOpen && z < L.gate); if (can(nx, pos.z)) pos.x = nx; if (can(pos.x, nz)) pos.z = nz;
  const who = Math.hypot(vel.x, vel.z) > .5 && bumped(nx, nz); if (who) { const a = -vel.z, b = vel.x, k = ((pos.x - who.pos.x) * a + (pos.z - who.pos.z) * b >= 0 ? 2.2 : -2.2) * dt / Math.hypot(a, b); if (can(pos.x + a * k, pos.z)) pos.x += a * k; if (can(pos.x, pos.z + b * k)) pos.z += b * k; } // 迎面撞到人會順著繞過去,不會整個人卡住
  if (phase === 'play' && !gateOpen && nz < L.gate && gateT <= 0) { gateT = 3; say(`${L.gateWait}再制裁 ${L.quota - caught} 個違規者`, '#ffd04a'); }
  if (key.Space && py === 0 && on) vy = 4.4; py += vy * dt; vy -= 13 * dt; if (py <= 0) { py = 0; vy = 0; }
  const spd = Math.hypot(vel.x, vel.z); if (!py) bob += spd * dt * 2.5;
  zoom += ((aiming ? 1 : 0) - zoom) * Math.min(1, dt * 12); look.x *= 1 - Math.min(1, dt * 8); look.y *= 1 - Math.min(1, dt * 8); shake *= 1 - Math.min(1, dt * 6);
  curbY += ((L.curb && Math.abs(pos.x) > 4 && Math.abs(pos.x) < 7 && pos.z > -75 ? .16 : 0) - curbY) * Math.min(1, dt * 8); const sk = S.sway ? shake : 0; cam.position.set(pos.x, 1.58 + py + curbY + (S.sway ? Math.sin(bob * 2) * .028 * Math.min(1, spd / 3) : 0), pos.z);
  cam.rotation.set(pitch + rnd(sk * .02), yaw + rnd(sk * .02), rnd(sk * .012)); cam.fov = vfov * (1 - zoom * .5); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const stream = on && fire && mode === 'stream'; mark = Math.max(0, mark - dt * 5); over = on && aimAt(1, true).p || null; if (on && fire && cool <= 0) shoot();
  freeze -= dt; const wd = freeze > 0 ? dt * .08 : dt; const still = dlg && boss.state !== 'cry' ? 0 : phase === 'fail' || phase === 'story' || phase === 'load' ? 0 : wd; if (phase !== 'boss') for (const p of people) safe('person', () => p.update(still, fx, cam.position)); boss.update(dlg && boss.state === 'pose' ? wd : still, fx, cam.position); if (fin) L.boss.update(still, fx, cam.position); tossStep(still); noise(wd); hazard(wd); world.update?.(wd, time, fx, pos); flow(dt); hurtT = Math.max(0, hurtT - dt * 1.8);
  shots.update(wd, shotStep); drops.update(wd); smoke.update(wd);
  for (const q of puddles) if (q.visible) { q.userData.t += dt; const k = Math.min(1, q.userData.t * 5) * q.userData.s * clamp((14 - q.userData.t) / 4, 0, 1); q.scale.set(k, k * .72, 1); if (k <= 0) q.visible = false; }
  const sz = Math.round(pos.z / 2) * 2 - 14; sun.target.position.set(0, 0, sz); sun.position.set(L.env.at[0], L.env.at[1], sz + L.env.at[2]); // 影子兩公尺移一次,走路時邊緣才不會一直閃
  // 斜照:一側街屋亮、一側陷在紫影裡
  gun.update(dt, time, S.sway ? bob : bob * .35, look, stream, !live(), zoom);
  for (const p of pops) p.life -= dt; while (pops[0] && pops[0].life <= 0) pops.shift(); shown += (score - shown) * Math.min(1, dt * 8);
}

// ---------- HUD ----------
const tc = {}, KB = [['左鍵噴水   右鍵看清楚   Q 換水砲', '大圓鈕噴水   「看」放大   「切換」換水砲'], ['按右鍵看清楚', '按「看」看清楚'], ['按空白鍵', '按「跳」'], ['(Q)', '(按切換)']];
const kb = (s) => { if (touch) for (const [a, b] of KB) s = s.replace(a, b); return s; }; // 手機版把按鍵說明換成按鈕名稱
function txt(s, size, col, line = '#1a1238') { // 文字先畫好再去反鋸齒,保持像素感
  const k = s + size + col + line; if (tc[k]) return tc[k]; const c = document.createElement('canvas'), g = c.getContext('2d'); const f = `${size < 15 ? 700 : 900} ${size}px ${FONT}`; g.font = f; c.width = Math.ceil(g.measureText(s).width) + 8; c.height = size + 10;
  const lay = (color, off) => { const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const q = t.getContext('2d', { willReadFrequently: true }); q.font = f; q.textBaseline = 'middle'; q.fillStyle = color; q.fillText(s, 4, c.height / 2); const d = q.getImageData(0, 0, t.width, t.height); for (let i = 3; i < d.data.length; i += 4) d.data[i] = size < 17 ? Math.min(255, d.data[i] * 1.35) : d.data[i] > 105 ? 255 : 0; q.putImageData(d, 0, 0); for (const [x, y] of off) g.drawImage(t, x, y); };
  if (line) lay(line, [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1], [1, 2], [0, 2]]); lay(col, [[0, 0]]); return (tc[k] = c);
}
const R = (c, x, y, w, h) => { H2.fillStyle = c; if (IN && x === 0 && w === HW) { x = -IN - 1; w += IN * 2 + 2; } H2.fillRect(x | 0, y | 0, w | 0, h | 0); };
const T = (s, x, y, z, c, a = 0, l) => { const t = txt(kb(s), z, c, l); H2.drawImage(t, x - t.width * a | 0, y - t.height / 2 | 0); };
function panel(x, y, w, h) { // 斜角電子錶外框
  const cut = (i, c) => { H2.fillStyle = c; const k = 6; H2.beginPath(); H2.moveTo(x + i + k, y + i); H2.lineTo(x + w - i - k, y + i); H2.lineTo(x + w - i, y + i + k); H2.lineTo(x + w - i, y + h - i - k); H2.lineTo(x + w - i - k, y + h - i); H2.lineTo(x + i + k, y + h - i); H2.lineTo(x + i, y + h - i - k); H2.lineTo(x + i, y + i + k); H2.fill(); };
  cut(0, '#120c30'); cut(1, '#4f86ee'); cut(2, '#2c4fc0'); cut(4, '#120c30'); cut(5, '#17123f');
}
const SEG = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011'];
function digit(n, x, y, c, w = 13, h = 24) { const s = SEG[n], m = h / 2; [[2, 0, w - 4, 3], [0, 2, 3, m - 3], [w - 3, 2, 3, m - 3], [2, m - 1, w - 4, 3], [0, m + 1, 3, m - 3], [w - 3, m + 1, 3, m - 3], [2, h - 3, w - 4, 3]].forEach((r, i) => R(s[i] === '1' ? c : '#262058', x + r[0], y + r[1], r[2], r[3])); }
function bar(x, y, n, v, c1, c2) { for (let i = 0; i < n; i++) { const on = i / n < v; R(on ? c1 : '#262b5e', x + i * 8, y, 7, 10); R(on ? c2 : '#313873', x + i * 8, y, 7, 3); } }
function drawHud(W, H) {
  const WW = W + IN * 2; H2.clearRect(-IN - 1, 0, WW + 2, H);
  if (phase === 'load') return loading(W, H); if (phase === 'story') return story(W, H);
  if (started && phase !== 'title') gun.draw(H2, W + IN, H);
  // 對話泡泡
  if (!dlg && phase !== 'result' && phase !== 'fail') for (const p of [...people, ...(boss.gang || []), boss]) if (p.said && p.root.visible) {
    V1.copy(p.pos).setY(p.pos.y + p.headY + .1).project(cam); if (V1.z > 1 || Math.abs(V1.x) > 1.1) continue; const t = txt(p.said, 16, '#2a1a48', ''), x = clamp(W / 2 + V1.x * .5 * WW, 70, W - 70) | 0, y = clamp((-V1.y * .5 + .5) * H, 60, H - 120) | 0, w = t.width + 8, h = 25;
    let wob = Math.sin(time * 22) > 0 ? 1 : 0;
    if (p.state !== 'cry' && p.state !== 'rage') wob = 0; R('#1a1238', x - w / 2 - 1, y - h - 9 + wob, w + 2, h + 2); R('#1a1238', x - w / 2 - 3, y - h - 7 + wob, w + 6, h - 2); R('#ffffff', x - w / 2 - 1, y - h - 7 + wob, w + 2, h - 2); for (let i = 0; i < 7; i++) { R('#1a1238', x - 7 + i, y - 8 + i + wob, 15 - i * 2, 2); R('#ffffff', x - 5 + i, y - 10 + i + wob, 11 - i * 2, 2); } H2.drawImage(t, x - t.width / 2 | 0, y - h - 9 + wob);
    if (p.state === 'cry' && p.st > .35) { const q = p.o.gang ? ['反省', '#1c8a5c'] : p.o.bad ? ['罰單', '#e02440'] : ['誤判', '#5a3fb0']; R('#1a1238', x + w / 2 - 12, y - h - 24, 42, 22); R('#fff6dc', x + w / 2 - 10, y - h - 22, 38, 18); T(q[0], x + w / 2 + 9, y - h - 13, 15, q[1], .5, ''); }
  }
  if (live()) for (const p of phase === 'boss' ? boss.gang || [] : people) if (p.cutting && p.dist < 22 || p.shove > 0 && p.alive && p.dist < 14) { // 插隊的人頭上跳警示,後面排隊的人冒怒氣
    V1.copy(p.pos).setY(p.pos.y + p.headY + .12).project(cam); if (V1.z > 1 || Math.abs(V1.x) > 1) continue; const x = W / 2 + V1.x * .5 * WW | 0, y = (-V1.y * .5 + .5) * H - (p.said ? 52 : 14) - Math.abs(Math.sin(time * 7)) * 4 | 0;
    if (p.cutting) { R('#ffffff', x - 27, y - 13, 54, 26); R('#e3203c', x - 25, y - 11, 50, 22); T('插隊!', x + 2, y, 16, '#ffe36a', .5); } else if (!p.said) T('!!', x, y, 18, '#ff5a5a', .5); }
  if (live() && L.mark) for (const p of people) if (p.o.bad && p.sat && p.dist < 12) { // 高鐵:違規的人頭上掛紅牌子(遠的只有驚嘆號),改過的人打綠勾
    V1.copy(p.pos).setY(p.pos.y + p.headY + .12).project(cam); if (V1.z > 1 || Math.abs(V1.x) > 1) continue; const good = p.state === 'good', near = p.dist < 6.5, x = W / 2 + V1.x * .5 * WW | 0, y = Math.max(46, (-V1.y * .5 + .5) * H - (p.said ? 52 : 14) - (good ? 0 : Math.abs(Math.sin(time * 6)) * 4)) | 0, w = near ? 62 : 22;
    if (good) { if (near) T('✓', x, y, 18, '#8dff9a', .5); continue; } R('#ffffff', x - w / 2 - 2, y - 13, w + 4, 26); R('#e3203c', x - w / 2, y - 11, w, 22); T(near ? L.mark[p.o.type] : '!', x + (near ? 2 : 0), y, 16, '#ffe36a', .5); }
  if (!started) return title(W, H);
  if (dlg) return speech(W, H); if (phase === 'fail') return failed(W, H); if (phase === 'result') return result(W, H);
  if (hurtT > 0) { const g = H2.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, W * .6); g.addColorStop(0, '#ff204000'); g.addColorStop(1, `rgba(255,32,64,${hurtT * .6})`); H2.fillStyle = g; H2.fillRect(-IN - 1, 0, WW + 2, H); }
  // 還在生氣、但不在畫面內的人:邊緣提醒
  for (const p of people) if (p.state === 'rage') { const a = Math.atan2(p.pos.x - pos.x, -(p.pos.z - pos.z)) + yaw, d = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(d) > .75) { const sx = d > 0 ? W - 22 : 12; T(d > 0 ? '▶' : '◀', sx, H / 2, 22, '#ff5a4a', 0); } }
  // 準心
  const cx = W / 2 | 0, cy = H / 2 | 0, g = mode === 'heavy' ? 8 + Math.max(0, cool) * 14 | 0 : 4; for (const [c, o] of [['#1a1238', 1], [over ? '#ffe36a' : '#ffffff', 0]]) { for (const s of [-1, 1]) { R(c, cx + s * g - (s < 0 ? 5 : 0) - o, cy - o, 6 + o * 2, 1 + o * 2); R(c, cx - o, cy + s * g - (s < 0 ? 5 : 0) - o, 1 + o * 2, 6 + o * 2); } R(c, cx - o, cy - o, 1 + o * 2, 1 + o * 2); }
  if (mark > 0) for (let i = 0; i < 6; i++) for (const a of [-1, 1]) for (const b of [-1, 1]) R('#8dff9a', cx + a * (6 + i), cy + b * (6 + i), 2, 2); // 打中的記號
  if (zoom > .5) { R('#120c3066', 0, 0, W, 34); R('#120c3066', 0, H - 34, W, 34); const o = L.mark && over && over.sat && over.o; o ? T((o.bad ? '違規:' : '沒有違規:') + o.why, cx, H - 20, 16, o.bad ? '#ff9a8a' : '#8dff9a', .5) : T(L.mark ? '準心對著人,看他有沒有違規' : '觀察中…他真的違規了嗎?', cx, H - 20, 16, '#ffffff', .5); }
  // 右上:分數
  const w = 150, x = W - w - 8; panel(x, 8, w, 76); T('正義分數', x + w / 2, 21, 13, '#ffd04a', .5); const n = Math.round(Math.abs(shown)), s = String(Math.min(9999, n)).padStart(4, '0'); R(shown < -.5 ? '#ff5a6a' : '#262058', x + 14, 45, 12, 4); [...s].forEach((d, i) => digit(+d, x + 36 + i * 25, 32, shown < -.5 ? '#ff8a94' : '#e2fbff', 18, 29)); bar(x + 12, 67, 16, justice / 100, justice > 30 ? '#f0a020' : '#e83048', justice > 30 ? '#ffdc60' : '#ff8a8a');
  // 左下:頭像、水量、模式
  if (faces.complete) { const z = touch ? 62 : 74, ix = !touch ? 12 : phase === 'boss' ? 8 : 172, iy = touch ? 8 : H - 37 - z, j = mood === 'hurt' && hurtT > .3 ? rnd(2) : 0; H2.imageSmoothingEnabled = true; H2.imageSmoothingQuality = 'high'; H2.drawImage(faces, MOODS.indexOf(mood) * 240, 0, 240, 240, ix + j, iy, z, z); H2.imageSmoothingEnabled = false; }
  if (touch) pad.draw(H2, W, H, { fire, aim: aiming, heavy: mode === 'heavy', full: isFull() }, T); else { panel(8, H - 38, 132, 30); T(mode === 'heavy' ? '重砲' : '強力水柱', 18, H - 22, 15, '#ffffff'); T('Q 切換', 132, H - 22, 12, '#ffd04a', 1); }
  if (S.guide) { const gx = H * .24 | 0, gy = H * .15 | 0; for (const a of [-1, 1]) for (const b of [-1, 1]) { R('#ffffff66', cx + a * gx - (a > 0 ? 9 : 0), cy + b * gy, 10, 1); R('#ffffff66', cx + a * gx, cy + b * gy - (b > 0 ? 9 : 0), 1, 10); } }
  mission(W, H, cx);
  pops.forEach((p, i) => T(p.t, cx, H * (phase === 'boss' ? .23 : .17) + i * 22 - (p.life > 2 ? (p.life - 2) * 40 : 0), i % 2 ? 16 : 20, p.c, .5));
}
const clock = (t) => `${t / 60 | 0}:${String(t % 60 | 0).padStart(2, '0')}`;
const aimTo = (x, z) => { const a = Math.atan2(x - pos.x, -(z - pos.z)) + yaw, d = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(d) < .5 ? '▲' : Math.abs(d) > 2.4 ? '▼' : d > 0 ? '▶' : '◀'; };
function mission(W, H, cx) {
  if (phase === 'boss') { // 頭目血條
    const w = 250, x = Math.min(cx - w / 2, touch ? W - (showFull() ? 520 : 471) : W) | 0; panel(x - 8, 6, w + 16, 46); const st = boss.status; T(B.bossName, x + 2, 18, 15, '#ffd04a'); if (boss.hp > 0) T(st[0], x + w - 2, 18, 13, st[1] ? '#8dff9a' : '#cfe6ff', 1);
    for (let i = 0; i < boss.max; i++) { const q = w / boss.max; R(i < boss.hp ? '#e83048' : '#3a2050', x + i * q, 29, q - 2, 9); if (i < boss.hp) R('#ff8a8a', x + i * q, 29, q - 2, 3); } R('#3a3568', x, 41, w, 4); R('#d9c8ec', x, 41, w * Math.max(0, boss.shield), 4);
    if (boss.act === 'crowd' && live()) { let b = null; for (const p of boss.gang) if (p.state === 'idle' && (!b || p.dist < b.dist)) b = p; if (b && !(touch && pops.length)) T(`${aimTo(b.pos.x, b.pos.z)} 最近的違規者 ${b.dist | 0}m`, cx, 64, 14, '#ffe36a', .5); } return;
  }
  panel(8, 8, 158, 62); T(`第 ${L.no} 關 ${L.name}`, 18, 21, 13, '#ffd04a'); T(clock(stat.time), 156, 21, 13, '#8fe6ff', 1);
  if (gateOpen) { T(`${aimTo(0, L.enter - 2)} ${L.gateName} ${Math.max(0, pos.z - L.enter) | 0}m`, 18, 41, 17, '#ffffff'); T(L.gateSub, 18, 58, 13, '#c9c0f0'); }
  else { T('制裁違規', 18, 40, 16, '#ffffff'); T(`${caught}/${L.quota}`, 156, 40, 18, '#8dff9a', 1); for (let i = 0; i < L.quota; i++) R(i < caught ? '#58d878' : '#30386e', 18 + i * 139 / L.quota, 54, 139 / L.quota - 3, 7); }
  if (introT > 0 && phase === 'play') { // 開場只講三件事:打誰、別打誰、怎麼打
    const w = 372, k = Math.min(1, (7 - introT) * 4, introT * 4), x = cx - w / 2 | 0, y = Math.max(H * .2, touch ? 98 : 0) - (1 - k) * 190 | 0; panel(x, y, w, 88); T(L.goal, cx, y + 23, 19, '#ffd04a', .5); T(L.careful, cx, y + 46, 14, '#ffffff', .5); T('左鍵噴水   右鍵看清楚   Q 換水砲', cx, y + 68, 14, '#8fe6ff', .5); }
  else if (!gateOpen) { let b = null; for (const p of people) if (p.o.bad && p.alive && p.state !== 'rage' && (!b || p.dist < b.dist)) b = p; if (b && b.dist > (L.near || (L.from ? 3.5 : 11))) { const c = '#e6d8ff'; T(aimTo(b.pos.x, b.pos.z), 14, 82, 14, c); T(L.sniff, 32, 82, 14, c); T((b.dist | 0) + 'm', 32 + txt(L.sniff, 14, c).width, 82, 14, c); } }
  if (card) { const c = L.cards[card.k], k = Math.min(1, (6 - card.t) * 5, card.t * 5), a = txt(c.ok, 14, '#ffffff'), b = txt(c.no, 14, '#ffffff'), w = Math.max(a.width, b.width, 130) + 36, x = W - (w + 8) * k | 0, y = 92; panel(x, y, w, 76); T(c.t, x + 12, y + 17, 16, '#ffd04a'); T('○', x + 10, y + 38, 14, '#8dff9a'); H2.drawImage(a, x + 26, y + 38 - a.height / 2 | 0); T('×', x + 10, y + 58, 15, '#ff8a8a'); H2.drawImage(b, x + 26, y + 58 - b.height / 2 | 0); }
}
const type = (s, t, v) => { s = kb(s); const n = t * v | 0; return s.slice(0, n).split('\n'); };
const more = (W, H) => { if (Math.sin(time * 6) > -.3) T('點一下繼續 ▼', W - 26, H - 20, 13, '#8fe6ff', 1); if (touch) { const [x, y, w, h] = skipBox(0); panel(x, y, w, h); T('跳過', x + w / 2, y + h / 2, 15, '#ffffff', .5); } else T('X 跳過', 26, H - 20, 13, '#a8a0d8'); };
function story(W, H) {
  const p = L.pics[reel.a[reel.i][0]], s = reel.a[reel.i][1]; R('#0c0822', 0, 0, W, H); const k = Math.max((W + IN * 2) / 800, (H - 70) / 450) * (1.02 + Math.min(phT, 8) * .004), w = 800 * k, h = 450 * k;
  if (p.complete) { H2.imageSmoothingEnabled = true; H2.drawImage(p, (W - w) / 2, (H - 70 - h) / 2, w, h); H2.imageSmoothingEnabled = false; } R('#0c0822', 0, H - 92, W, 92); R('#4f86ee', 0, H - 93, W, 2); type(s, phT, 22).forEach((l, i) => T(l, W / 2, H - 70 + i * 26, 20, '#ffffff', .5)); more(W, H);
}
// 大集合:三關的違規者一排一排跳出來
function muster(W, H, t) {
  const g = boss.gang, q = [g.slice(13), g.slice(7, 13), g.slice(0, 7)]; R('#1a0618a0', 0, 0, W, H);
  for (let i = 0; i < 22; i++) { H2.fillStyle = i % 2 ? '#ff4a5a38' : '#ffd04a30'; const a = i / 22 * 6.283 + time * .15, x = W / 2, y = H * .42; H2.beginPath(); H2.moveTo(x, y); H2.lineTo(x + Math.cos(a) * 900, y + Math.sin(a) * 900); H2.lineTo(x + Math.cos(a + .14) * 900, y + Math.sin(a + .14) * 900); H2.fill(); }
  q.forEach((row, r) => { const z = H * (.35 + r * .045), w = Math.min(W * .98 / row.length, z * .86), y = H * (.3 + r * .15); row.forEach((p, i) => { const k = clamp(t * 3.2 - r * .9 - Math.abs(i - (row.length - 1) / 2) * .25, 0, 1); if (k <= 0 || !p.img.complete) return; const x = W / 2 + (i - (row.length - 1) / 2) * w, hop = Math.abs(Math.sin(time * 6 + i * 1.7 + r)) * 7; H2.drawImage(p.img, 0, 0, 288, 288, x - z / 2, y - z * .5 + (1 - k) * 90 - hop, z, z); }); });
}
function speech(W, H) {
  const l = dlg.lines[dlg.i], me = l.who === 'hero', z = 190, y = H - 84 - z + 12; R('#0c082266', 0, 0, W, H); H2.imageSmoothingEnabled = true; H2.imageSmoothingQuality = 'high';
  if (l.crowd && boss.gang) muster(W, H, l.crowd > 1 ? 9 : dlg.t);
  if (me) H2.drawImage(faces, MOODS.indexOf(l.face) * 240, 0, 240, 240, 24, y - 2, z, z); else { const c = l.f, q = 300; H2.drawImage(boss.img, c % 4 * 288, (c >> 2) * 288, 288, 288, W - q - 10, H - 84 - q + 78, q, q); } H2.imageSmoothingEnabled = false;
  panel(12, H - 92, W - 24, 84); const n = me ? '正義哥' : B.bossName, t = txt(n, 16, me ? '#ffd04a' : '#ff9a6a'); R('#120c30', me ? 26 : W - 46 - t.width, H - 104, t.width + 20, 24); R(me ? '#2c4fc0' : '#8a2440', me ? 28 : W - 44 - t.width, H - 102, t.width + 16, 20); H2.drawImage(t, me ? 36 : W - 36 - t.width, H - 92 - t.height / 2 | 0);
  type(l.t, dlg.t, 26).forEach((q, i) => T(q, 34, H - 64 + i * 25, 19, '#ffffff')); more(W, H);
}
const face = (m, x, y, z) => { H2.imageSmoothingEnabled = true; H2.drawImage(faces, MOODS.indexOf(m) * 240, 0, 240, 240, x, y, z, z); H2.imageSmoothingEnabled = false; };
function failed(W, H) {
  const cx = W / 2 | 0; R('#1a0618d0', 0, 0, W, H); panel(cx - 210, H / 2 - 112, 420, 210); face('cry', cx - 196, H / 2 - 62, 154); T('正義值歸零', cx + 66, H / 2 - 84, 28, '#ff8a8a', .5); T('正義哥被檢舉,停職調查中', cx + 72, H / 2 - 48, 17, '#ffffff', .5);
  T(bossTry ? `可以直接再戰${B.bossName}` : `這次制裁了 ${caught} 人`, cx + 72, H / 2 - 22, 14, '#c9c0f0', .5); T('小提醒', cx - 28, H / 2 + 10, 13, '#ffd04a'); const t = bossTry ? kb(B.tips[tip % B.tips.length]) : kb('打錯人扣 18 點正義值,先按右鍵看清楚'); T(t.slice(0, 14), cx - 28, H / 2 + 29, 14, '#ffffff'); T(t.slice(14), cx - 28, H / 2 + 47, 14, '#ffffff');
  if (phT > 1.4 && Math.sin(time * 5) > -.4) T('點一下重新來過', cx + 72, H / 2 + 76, 18, '#8fe6ff', .5);
}
function result(W, H) {
  const cx = W / 2 | 0, x = cx - 235, y = H / 2 - 138 | 0, w = won; R('#120c30b0', 0, 0, W, H); panel(x, y, 470, 276); T(L.final ? '大結局 全部破關!' : `第 ${L.no} 關 完成!`, x + 20, y + 26, 24, '#ffd04a'); T(L.done, x + 20, y + 52, 14, '#c9c0f0');
  [['命中率', `${w.acc * 100 | 0}%`], ['誤判', `${w.bad} 人`], ['被打', `${w.hurt} 次`], ['時間', clock(w.time)], ['總分', `${w.score}`]].forEach(([a, b], i) => { if (phT > .3 + i * .25) { T(a, x + 24, y + 84 + i * 27, 17, '#ffffff'); T(b, x + 210, y + 84 + i * 27, 19, '#8fe6ff', 1); R('#30386e', x + 24, y + 97 + i * 27, 186, 1); } });
  if (phT > 1.7) { const k = 1 + Math.max(0, 2 - phT) * 4, c = { S: '#ffdc4a', A: '#8dff9a', B: '#8fe6ff', C: '#d0c8f0' }[w.g], t = txt(w.g, 96, c, '#c01f48'); H2.drawImage(t, x + 282 - t.width * k / 2, y + 108 - t.height * k / 2, t.width * k, t.height * k); T('評等', x + 282, y + 38, 14, '#ffd04a', .5); } face(w.g === 'C' ? 'oops' : 'smug', x + 318, y + 122, 148);
  const n = LEVELS[L.no]; if (touch) { for (const [a, b, c, d, t, k] of ends(W, H)) { panel(a, b, c, d); T(t, a + c / 2, b + d / 2, 16, k ? '#ffd04a' : '#ffffff', .5); } } else if (phT > 2 && Math.sin(time * 5) > -.4) T(n ? `點一下前往 第 ${n.no} 關 ${n.name}` : '點一下 繼續選舉 ▶《政壇大亂鬥》', x + 24, y + 232, 16, '#ffd04a'); if (!touch) T('R 再玩一次   T 回標題', x + 24, y + 254, 13, '#ffffff');
}
const ends = (W, H) => { const x = (W / 2 | 0) - 221, y = (H / 2 - 138 | 0) + 220, n = LEVELS[L.no]; return [[x, y, 96, 42, n ? '下一關' : '繼續選舉', 1], [x + 101, y, 96, 42, '再玩一次'], [x + 202, y, 96, 42, '回標題']]; };
// 大結局之後「繼續選舉」:跳到另一款遊戲《政壇大亂鬥》
const vote = () => { if (document.pointerLockElement) document.exitPointerLock(); location.href = 'https://aa38aa38-oss.github.io/LF2-Game/'; };
const chips = (W, H) => LEVELS.map((l, i) => [(W / 2 | 0) - 237 + i * 160, H - 74, 154, 50]);
function loading(W, H) { const l = going.l; R('#0c0822', 0, 0, W, H); T(`第 ${l.no} 關`, W / 2, H / 2 - 26, 20, '#8fe6ff', .5); T(l.name, W / 2, H / 2 + 8, 36, '#ffd04a', .5); if (l.sub) T(l.sub, W / 2, H / 2 + 46, 18, '#ff8ac0', .5); going.n++; }
function title(W, H) {
  const cx = W / 2 | 0; R('#120c3059', 0, 0, W, H);
  H2.save(); for (let i = 0; i < 18; i++) { H2.fillStyle = i % 2 ? '#ff5f9a40' : '#ffd04a38'; H2.beginPath(); H2.moveTo(cx, H * .47); const a = i / 18 * 6.283 + time * .12; H2.lineTo(cx + Math.cos(a) * 900, H * .47 + Math.sin(a) * 900); H2.lineTo(cx + Math.cos(a + .35) * 900, H * .47 + Math.sin(a + .35) * 900); H2.fill(); } H2.restore();
  [[0, -255, 5], [5, 235, 5], [1, -160, 5], [2, 145, 5]].forEach(([i, dx, c], k) => { const p = L1.people[i].img, z = 176, y = H * .78 - z + Math.abs(Math.sin(time * 4 + k)) * -5; if (p.complete) H2.drawImage(p, c % 4 * 288, (c >> 2) * 288, 288, 288, cx + dx - z / 2 | 0, y | 0, z, z); });
  if (heroPic.complete) { const h = Math.min(310, H - 84), w = h * 433 / 560; H2.drawImage(heroPic, cx - w * .42, H - 16 - h + Math.sin(time * 2) * 1.5, w, h); }
  const t = txt('正 義 俠', 62, '#ffdc4a', '#c01f48'); H2.drawImage(txt('正 義 俠', 62, '#1a1238', '#1a1238'), cx - t.width / 2 + 4 | 0, 21); H2.drawImage(t, cx - t.width / 2 | 0, 16);
  chips(W, H).forEach(([x, y, w, h], i) => { const l = LEVELS[i], b = best(l), on = l === newest(); panel(x, y, w, h); if (on && Math.sin(time * 5) > -.2) { R('#ffd04a', x + 8, y + 4, w - 16, 2); R('#ffd04a', x + 8, y + h - 6, w - 16, 2); } T(`${l.no}  ${l.name}`, x + w / 2, y + 17, 17, on ? '#ffd04a' : '#ffffff', .5); T(b ? `最佳 ${b.g}  ${b.score} 分` : on ? '點一下開始' : l.sub || '還沒制裁', x + w / 2, y + 36, 12, b ? '#8dff9a' : '#8fe6ff', .5); });
  T(touch ? '左手推桿走路   右手滑動看四周   按鈕噴水' : 'WASD 移動  左鍵噴水  右鍵看清楚  Q 換水砲  空白鍵跳  F 全螢幕  M 靜音  Esc 設定', cx, H - 11, 12, '#ffffff', .5);
  if (showFull()) { const [x, y, w, h] = fullBox(), f = isFull(), k = f ? -1 : 1; panel(x, y, w, h); T(f ? '離開全螢幕' : '全螢幕', x + w - 10, y + h / 2, 14, '#ffffff', 1); corners(H2, x + 19, y + h / 2, f); }
}

const skipBox = (e) => dlg ? [HW - 96 - e, 10 - e, 84 + e * 2, 34 + e * 2] : [10 - e, HH - 42 - e, 84 + e * 2, 34 + e * 2];
const fullBox = () => { const w = isFull() ? 122 : 92; return [HW - w - 10, 10, w, 32]; };
let IN = 0, HW = 640, HH = 360, VW = 1, VH = 1, turned = false, size0 = ''; // 手機直拿時,整個畫面轉 90 度變橫的
const sw = () => root.clientWidth, sh = () => root.clientHeight, inset = (k) => parseFloat(root.style.getPropertyValue('--safe-' + k)) || 0; // IN:左右讓開瀏海的寬度,兩邊一樣寬準心才在正中間
const sizeKey = () => [sw(), sh(), inset('l'), inset('r'), inset('t'), inset('b'), devicePixelRatio, touch] + '';
function resize() {
  size0 = sizeKey(); turned = touch && sh() > sw(); VW = turned ? sh() : sw(); VH = turned ? sw() : sh();
  const dpr = devicePixelRatio || 1, dw = Math.round(VW * dpr), dh = Math.round(VH * dpr), s = Math.max(1, Math.round(dh / lines)), w = Math.ceil(dw / s), h = Math.ceil(dh / s);
  px.resize(w, h); const v = $('view'); v.style.width = w * s / dpr + 'px'; v.style.height = h * s / dpr + 'px';
  const hd = touch ? Math.min(2, dpr) : dpr; hud.width = Math.round(VW * hd); hud.height = Math.round(VH * hd); for (const e of [hud, $('menu'), $('tip'), $('door')]) { e.style.width = VW + 'px'; e.style.height = VH + 'px'; }
  for (const e of [v, hud, $('menu'), $('tip'), $('door')]) e.style.transform = turned ? `translateX(${sw()}px) rotate(90deg)` : '';
  const side = touch ? (turned ? Math.max(inset('t'), inset('b')) : Math.max(inset('l'), inset('r'))) * hd : 0, k = touch ? Math.min(hud.height / 360, (hud.width - side * 2) / 640) : Math.max(1, hud.height / 400); IN = side / k; HW = hud.width / k - IN * 2; HH = hud.height / k; H2.setTransform(k, 0, 0, k, side, 0); H2.imageSmoothingEnabled = false;
  const as = w / h; vfov = clamp(2 * Math.atan(Math.tan(S.fov * Math.PI / 360) / as) * 180 / Math.PI, 40, 85); cam.aspect = as;
}
load(L1); addEventListener('resize', resize); resize();
function frame(dt) { if (sizeKey() !== size0) resize(); if (going && going.n > 1) { const { l, then } = going; going = null; load(l); if (then) then(); else play(l.story, () => begin()); } if (!paused) safe('step', () => step(dt)); safe('sound', listen); flash = Math.max(0, flash - dt * 3); px.post.uniforms.flash.value = flash; safe('blob', blob); safe('render', () => px.render(scene, cam)); safe('hud', () => drawHud(HW, HH)); }
let shadeAt = '', pt = performance.now(), odd = 0, avg = 16, hold = 0, dtS = .016;
// 自動調整:電腦或手機跑不動時,降一點解析度
function loop(n) {
  requestAnimationFrame(loop); // 先排好下一格,這一格就算出錯也會繼續
  const raw = n - pt; pt = n; if (raw < 200 && live()) { avg += (raw - avg) * .03; hold -= raw; if (hold < 0 && avg > 24) { hold = 2500; if (lines > (touch ? 340 : 350)) { lines = Math.round(lines * .8); resize(); } avg = 16; } }
  const sm = px.r.shadowMap, at = phase + (boss.hp || 0) + L.no + L.name + sun.position.z + (L.w.gate ? L.w.gate.visible : ''); if (touch) { sm.autoUpdate = false; if (at !== shadeAt) { shadeAt = at; sm.needsUpdate = true; } } else { shadeAt = ''; sm.autoUpdate = !!(odd ^= 1); } // 手機:走了兩公尺才重畫場景影子;電腦:隔一格更新
  const dt = Math.min(.05, raw / 1000); dtS += (dt - dtS) * (Math.abs(dt - dtS) > .02 ? 1 : .3); if (!window.__pause) frame(dtS); } requestAnimationFrame(loop); // dtS:把忽快忽慢的時間差抹平,移動才不會一頓一頓
// 開發檢查用
window.__g = { errs, sound, scene, cam, px, gun, frame, key, LEVELS, load, get people() { return people; }, get boss() { return boss; }, get L() { return L; }, face(x, z, h = 1.1) { yaw = Math.atan2(-(x - pos.x), -(z - pos.z)); pitch = Math.atan2(h - 1.58, Math.hypot(x - pos.x, z - pos.z)); }, view(x, z, y = 0, p = 0) { pos.set(x, 0, z); yaw = y; pitch = p; }, start(n = 1) { started = true; travel(n === 'rail' ? RAIL : LEVELS[n - 1]); }, next, skip, begin, stat, pos, tossed, clouds, rings, startBoss, set(o) { if ('caught' in o) caught = o.caught; if ('justice' in o) justice = o.justice; if ('intro' in o) introT = o.intro; if ('mode' in o) mode = o.mode; }, fire(v) { fire = v; }, swap, pad, setBoss, aimAt, get mark() { return mark; }, get perf() { return { avg, lines }; }, get fin() { return fin; }, get hw() { return [HW, HH, VW, VH, turned, lines]; }, aim(v) { aiming = v; }, get s() { return { lv: L.no, phase, dlg: dlg && dlg.i, caught, gateOpen, card: card && card.k, score, justice, mode, py, calls: px.r.info.render.calls, tris: px.r.info.render.triangles, w: px.w, h: px.h }; } };
