import * as THREE from 'three';
import { PixelRenderer, makeSky, toon, patch, flatMat } from './gfx.js';
import { tag, loft, tube, merge } from './geo.js';
import { buildCity } from './city.js';
import { Person, CAST } from './people.js';
import { makeWeapon } from './hero.js';
import facesURL from './img/hero_faces.png';
import heroURL from './img/hero_title.png';

const FONT = '"Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif';
const $ = (id) => document.getElementById(id), clamp = THREE.MathUtils.clamp;
const pic = (u) => Object.assign(new Image(), { src: u }), faces = pic(facesURL), heroPic = pic(heroURL), MOODS = ['grin', 'smug', 'judge', 'oops', 'hurt', 'cry'];
const px = new PixelRenderer($('view')), hud = $('hud'), H2 = hud.getContext('2d');
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xd0589f, 26, 120);
const cam = new THREE.PerspectiveCamera(62, 1, .05, 400); cam.rotation.order = 'YXZ';
const sky = makeSky(); scene.add(sky);
scene.add(new THREE.HemisphereLight(0xe69bea, 0x6a48a8, 2.1));
const sun = new THREE.DirectionalLight(0xffd0a4, 2.75); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 110 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .03; scene.add(sun, sun.target);
const city = buildCity(scene), people = CAST.map(o => new Person(scene, o)), gun = makeWeapon();

// ---------- 粒子 ----------
class Pool {
  constructor(n, mat, id, seg) { this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ life: 0 })); const g = tag(new THREE.IcosahedronGeometry(1, seg), 0xffffff, id); this.m = new THREE.InstancedMesh(g, mat, n); this.m.frustumCulled = false; this.m.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(this.m); }
  add(o) { Object.assign(this.p[this.i = (this.i + 1) % this.n], { g: 0, grow: 0, drag: 0, len: 1, kind: 0, floor: false }, o, { max: o.life }); }
  update(dt, cb) {
    this.p.forEach((q, i) => {
      if (q.life > 0) {
        q.life -= dt; q.v.y -= q.g * dt; q.v.multiplyScalar(1 - q.drag * dt); q.x.addScaledVector(q.v, dt); if (cb) cb(q, dt); if (q.floor && q.x.y < .03) q.life = 0;
        const s = (q.s + q.grow * (q.max - q.life)) * Math.min(1, q.life / q.max * 3); D.position.copy(q.x); if (q.len > 1) D.lookAt(V1.copy(q.x).add(q.v)); else D.rotation.set(0, 0, 0); D.scale.set(s, s, s * q.len); D.updateMatrix(); this.m.setMatrixAt(i, D.matrix); this.m.setColorAt(i, q.c);
      } else { D.scale.setScalar(0); D.updateMatrix(); this.m.setMatrixAt(i, D.matrix); }
    });
    this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true;
  }
}
const D = new THREE.Object3D(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), rnd = (a = 1) => (Math.random() - .5) * 2 * a;
const WC = [0x2aa8ff, 0x5fd4ff, 0xb8f4ff, 0xffffff].map(c => new THREE.Color(c)), SC = [0xf6e4f4, 0xd9c0e4, 0xb99cd0].map(c => new THREE.Color(c));
const waterM = toon({ emissive: 0x2a6fb0 });
const smokeM = patch(new THREE.MeshBasicMaterial({}));
{ const b = smokeM.onBeforeCompile; // 煙用棋盤網點做半透明,16 位元遊戲的老招
  smokeM.onBeforeCompile = (s) => { b(s); s.vertexShader = s.vertexShader.replace(/vId=aId;/, 'vId=0.;'); s.fragmentShader = s.fragmentShader.replace('normalize(vNormal).xy*(gl_FrontFacing?1.:-1.)', 'vec2(0.)').replace('void main() {', 'void main() { if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5) discard;') + ''; if (!s.fragmentShader.includes('gInfo=')) s.fragmentShader = s.fragmentShader.replace(/}\s*$/, 'gInfo=vec4(0.,0.,0.,vDist);}'); };
  smokeM.customProgramCacheKey = () => 'smoke'; }
const drops = new Pool(420, waterM, 901, 1), shots = new Pool(70, waterM, 902, 2), smoke = new Pool(150, smokeM, 0, 1);
const pick = (a) => a[Math.random() * a.length | 0];
// 地上水漬
const puddles = []; { const m = toon({ color: 0x4a4aa8, emissive: 0x1c1c58 }); m.userData.noCast = 1; const hm = toon({ color: 0xffa8d8, emissive: 0x804070 }); for (let i = 0; i < 14; i++) { const g = tag(new THREE.CircleGeometry(1, 18), 0xffffff, 0); const q = new THREE.Mesh(g, m); q.rotation.x = -Math.PI / 2; q.visible = false; const hl = new THREE.Mesh(new THREE.RingGeometry(.62, .7, 20, 1, 1.9, 1.5), hm); tag(hl.geometry, 0xffffff, 0); hl.geometry.setAttribute('aId', new THREE.BufferAttribute(new Float32Array(hl.geometry.attributes.position.count), 1)); hl.position.z = .004; q.add(hl); scene.add(q); puddles.push(q); } }
let pi = 0; const puddle = (x, z, s) => { const q = puddles[pi = (pi + 1) % puddles.length]; q.position.set(x, .025 + pi * .0006, z); q.visible = true; q.userData = { s, t: 0 }; q.rotation.z = Math.random() * 6; };
const fx = {
  smoke(p, k, d) { smoke.add({ x: p.clone(), v: d ? d.clone().multiplyScalar(.75).add(V1.set(rnd(.1), .12, rnd(.1))) : new THREE.Vector3(rnd(.05), .32, rnd(.05)), life: 1.7, s: .022 * k + .008, grow: .05 * k, drag: .9, c: pick(SC) }); },
  tear(p, d) { drops.add({ x: p.clone(), v: d.clone().multiplyScalar(1.9 + Math.random() * .8), life: .9, s: .026, g: 7, c: pick(WC), floor: true, len: 1.8 }); },
  burst(p, n, pow, dir) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.random(); drops.add({ x: p.clone(), v: new THREE.Vector3(Math.cos(a) * pow * r + dir.x * pow * .35, pow * (.15 + Math.random() * .8), Math.sin(a) * pow * r + dir.z * pow * .35), life: .5 + Math.random() * .5, s: .035 + Math.random() * .075, g: 13, c: pick(WC), floor: true, len: 1.4 }); } },
  land(p) { this.burst(V2.copy(p).setY(.1), 22, 2.6, { x: 0, z: 0 }); puddle(p.x, p.z, 1.1); shake = Math.max(shake, .35); },
  blocked: (x, z, r) => blocked(x, z, r),
  hurt(n, p) { justice = Math.max(0, justice - n); hurtT = 1; shake = .8; snd('hurt'); setMood(justice ? 'hurt' : 'cry', 1.8); say(`被反擊了!正義值 -${n}`, '#ff8a6a'); },
  toss(from, kind, p) { const q = tossed.find(o => !o.visible) || tossed[0]; for (const c of q.children) c.visible = c.name === kind; q.position.copy(from); const T = .75, to = V2.copy(cam.position).addScaledVector(vel, .35).setY(1.3); q.userData.v = new THREE.Vector3((to.x - from.x) / T, (to.y - from.y) / T + 4 * T, (to.z - from.z) / T); q.userData.p = p; q.userData.kind = kind; q.visible = true; snd('swap', .7); },
};
// 路人丟過來的東西:藍白拖、珍奶。閃得掉,也能用水打掉
const tossed = Array.from({ length: 6 }, () => { const g = new THREE.Group(); g.visible = false;
  const a = new THREE.Mesh(merge([loft([[0, .055, .14], [.03, .055, .14]], 0xf6f6ff, undefined, 14), loft([[.03, .052, .05, 0, -.04], [.075, .035, .04, 0, -.04]], 0x2f6fe0, undefined, 12)]), flatMat); a.name = 'slipper'; a.scale.setScalar(1.25);
  const b = new THREE.Mesh(merge([loft([[-.1, .042, .042, 0, 0, 0x4a2a3a], [-.06, .046, .046, 0, 0, 0x4a2a3a], [-.055, .046, .046, 0, 0, 0xe2a871], [.07, .058, .058, 0, 0, 0xf0c08a], [.075, .06, .06, 0, 0, 0xffffff], [.09, .06, .06, 0, 0, 0xffffff]], 0xffffff, undefined, 12), tube([0, .08, 0], [.02, .2, 0], .012, 0xff5a8c)]), flatMat); b.name = 'tea'; b.scale.setScalar(1.15);
  g.add(a, b); scene.add(g); return g; });
function tossStep(dt) { for (const q of tossed) if (q.visible) { const u = q.userData; u.v.y -= 8 * dt; q.position.addScaledVector(u.v, dt); q.rotation.x += dt * 13; q.rotation.y += dt * 4;
  const dx = q.position.x - cam.position.x, dz = q.position.z - cam.position.z;
  if (Math.hypot(dx, dz) < .45 && q.position.y > .2 && q.position.y < cam.position.y + .3) { q.visible = false; fx.hurt(u.kind === 'tea' ? 6 : 8, u.p); }
  else if (q.position.y < .04) { q.visible = false; if (u.kind === 'tea') puddle(q.position.x, q.position.z, .5); } } }

// ---------- 音效 ----------
let AC; const audio = () => { AC = AC || new AudioContext(); AC.resume(); };
function snd(type, v = 1) {
  if (!AC) return; const t = AC.currentTime, out = AC.createGain(); out.connect(AC.destination);
  const osc = (w, f0, f1, d, g, at = 0) => { const o = AC.createOscillator(), a = AC.createGain(); o.type = w; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + d); a.gain.setValueAtTime(g * v, t + at); a.gain.exponentialRampToValueAtTime(.001, t + at + d); o.connect(a).connect(out); o.start(t + at); o.stop(t + at + d); };
  const noise = (d, f0, f1, g) => { const b = AC.createBuffer(1, AC.sampleRate * d, AC.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; const s = AC.createBufferSource(); s.buffer = b; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); const a = AC.createGain(); a.gain.setValueAtTime(g * v, t); a.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f).connect(a).connect(out); s.start(); };
  if (type === 'heavy') { osc('square', 190, 38, .26, .16); noise(.4, 5200, 300, .4); }
  if (type === 'stream') noise(.14, 3800, 1400, .1);
  if (type === 'hit') { noise(.5, 7000, 250, .5); osc('triangle', 120, 40, .3, .4); }
  if (type === 'good') [660, 880, 1320].forEach((f, i) => osc('square', f, f, .12, .05, i * .07));
  if (type === 'bad') [300, 220, 140].forEach((f, i) => osc('sawtooth', f, f * .9, .18, .07, i * .13));
  if (type === 'cry') for (let i = 0; i < 4; i++) osc('triangle', 760 - i * 60, 420, .26, .09, .25 + i * .33);
  if (type === 'hurt') { noise(.22, 1800, 120, .6); osc('square', 160, 60, .2, .14); }
  if (type === 'rage') [180, 240, 320].forEach((f, i) => osc('sawtooth', f, f * 1.3, .12, .06, i * .08));
  if (type === 'swap') { osc('square', 420, 900, .07, .05); osc('square', 900, 500, .07, .05, .08); }
}

// ---------- 狀態與操作 ----------
const pos = new THREE.Vector3(.2, 0, 5.2), vel = new THREE.Vector3(), key = {};
let yaw = 0, pitch = .02, vy = 0, py = 0, bob = 0, curbY = 0, shake = 0, freeze = 0, flash = 0, cool = 0, fire = false, mode = 'heavy', zoom = 0, aiming = false, started = false, score = 0, justice = 60, time = 0, mood = 'grin', moodT = 0, shown = 0, hurtT = 0;
const look = { x: 0, y: 0 }, pops = [];
// 設定:sway=鏡頭晃動(預設關閉)、fov=水平視角、sens=滑鼠靈敏度、guide=防暈定位框
const S = Object.assign({ fov: 90, sens: 100, sway: 0, guide: 1 }, (() => { try { return JSON.parse(localStorage.getItem('justice-set')) || {}; } catch { return {}; } })());
let paused = false, vfov = 60;
const setMood = (m, t) => { mood = m; moodT = t; };
const swap = () => { mode = mode === 'heavy' ? 'stream' : 'heavy'; gun.swap(); snd('swap'); };
addEventListener('keydown', (e) => { if (e.code === 'KeyQ' && !e.repeat) swap(); if (e.code === 'KeyO' && started && !e.repeat) { if (document.pointerLockElement) document.exitPointerLock(); else pause(!paused); } if (e.code === 'Space') e.preventDefault(); key[e.code] = 1; }); addEventListener('keyup', (e) => { key[e.code] = 0; });
addEventListener('blur', () => { for (const k in key) key[k] = 0; fire = aiming = false; });
async function lock() { try { await hud.requestPointerLock({ unadjustedMovement: true }); } catch { try { await hud.requestPointerLock(); } catch {} } }
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && started) pause(true); else if (document.pointerLockElement) pause(false); });
function pause(v) { paused = v; fire = aiming = false; for (const k in key) key[k] = 0; $('menu').hidden = !v; }
for (const id of ['fov', 'sens', 'sway', 'guide']) { const e = $('s-' + id), o = $('o-' + id), show = () => { if (o) o.textContent = S[id] + (id === 'fov' ? '°' : '%'); }; if (e.type === 'checkbox') e.checked = !!S[id]; else e.value = S[id]; show(); e.addEventListener('input', () => { S[id] = e.type === 'checkbox' ? +e.checked : +e.value; show(); try { localStorage.setItem('justice-set', JSON.stringify(S)); } catch {} resize(); }); }
$('resume').addEventListener('click', () => { pause(false); lock(); });
let last = null; const locked = () => document.pointerLockElement === hud;
hud.addEventListener('mousedown', (e) => { if (!started) { started = true; audio(); lock(); return; } audio(); if (!locked()) lock(); if (e.button === 0) fire = true; if (e.button === 2) aiming = true; });
addEventListener('mouseup', (e) => { if (e.button === 0) fire = false; if (e.button === 2) aiming = false; });
addEventListener('mousemove', (e) => { let dx = 0, dy = 0; if (locked()) { dx = e.movementX; dy = e.movementY; } else if (started && last && e.buttons) { dx = e.clientX - last[0]; dy = e.clientY - last[1]; } last = [e.clientX, e.clientY]; if (paused) return; const k = .0022 * S.sens / 100 * (1 - zoom * .5); yaw -= dx * k; pitch = clamp(pitch - dy * k, -1.3, 1.3); look.x = clamp(look.x + dx * .02, -1, 1); look.y = clamp(look.y + dy * .02, -1, 1); });
addEventListener('wheel', () => { const n = performance.now(); if (started && n - (swap.t || 0) > 250) { swap.t = n; swap(); } }, { passive: true });
addEventListener('contextmenu', (e) => e.preventDefault());

function shoot() {
  const heavy = mode === 'heavy'; cool = heavy ? .62 : .045;
  const d = new THREE.Vector3(0, 0, -1).applyEuler(cam.rotation), r = new THREE.Vector3(1, 0, 0).applyEuler(cam.rotation), u = new THREE.Vector3(0, 1, 0).applyEuler(cam.rotation);
  const x = cam.position.clone().addScaledVector(d, .95).addScaledVector(r, .2).addScaledVector(u, -.17);
  const aim = cam.position.clone().addScaledVector(d, 14).sub(x).normalize();
  if (heavy) { shots.add({ x, v: aim.multiplyScalar(34), life: 1.6, s: .17, len: 2.3, g: 1.5, c: WC[1], kind: 1 }); for (let i = 0; i < 16; i++) drops.add({ x: x.clone(), v: d.clone().multiplyScalar(4 + Math.random() * 7).add(new THREE.Vector3(rnd(2.2), rnd(2.2), rnd(2.2))), life: .35, s: .02 + Math.random() * .03, g: 6, c: pick(WC), len: 1.6 }); gun.shoot(1); shake = Math.max(shake, .3); snd('heavy'); }
  else { shots.add({ x, v: aim.multiplyScalar(30).add(new THREE.Vector3(rnd(.25), rnd(.25), rnd(.25))), life: 1.2, s: .065, len: 14, g: 2.5, c: pick([WC[1], WC[2], WC[0]]), kind: 2 }); if (Math.random() < .5) drops.add({ x: x.clone(), v: d.clone().multiplyScalar(9).add(new THREE.Vector3(rnd(1), rnd(1), rnd(1))), life: .5, s: .02, g: 8, c: WC[3] }); gun.shoot(.035); if (Math.random() < .4) snd('stream'); }
}
function say(t, c) { pops.push({ t, c, life: 2.2 }); if (pops.length > 3) pops.shift(); }
function judge(p, dir, kind) {
  const was = p.state; p.soak += kind === 1 ? 9 : 1; p.slow = .25; const at = V2.copy(p.pos).setY(1.1);
  fx.burst(at, kind === 1 ? 85 : 4, kind === 1 ? 6.5 : 2.6, dir);
  if (was === 'rage' && p.soak < p.need) { p.pos.addScaledVector(dir, kind === 1 ? .5 : .03); if (kind === 1) { freeze = .05; snd('hit', .7); } return; }
  if (p.soak < p.need) return;
  const pow = kind === 1 ? 7.5 : 4, good = p.o.bad; snd('hit'); puddle(p.pos.x, p.pos.z, 1); freeze = .1; shake = .9; flash = .08;
  if (was === 'rage') { // 打退發火的人
    const first = !p.judged; p.judged = true; p.hit(dir.x, dir.z, pow, false); snd('cry'); const n = good ? (first ? p.o.pts : 0) + 50 : first ? 30 : 0; score += n; if (good) justice = Math.min(100, justice + 6); setMood('smug', 2.6);
    say(n ? `反擊成功 +${n}` : '擋下反擊', '#8dff9a'); say(good ? '這次真的服氣了' : '但一開始是你不對…', '#ffffff'); snd('good'); return;
  }
  const mad = Math.random() < (p.o.fight || 0); p.judged = mad; p.hit(dir.x, dir.z, pow, mad); snd(mad ? 'rage' : 'cry'); score += p.o.pts;
  if (good) { justice = Math.min(100, justice + 8); setMood('smug', 2.6); say(`制裁成功 +${p.o.pts}`, '#8dff9a'); say(p.o.why, '#ffffff'); snd('good'); }
  else { justice = Math.max(0, justice - 18); setMood(justice ? 'oops' : 'cry', 3.2); say(`打錯人了 ${p.o.pts}`, '#ff6a7a'); say(p.o.why, '#ffffff'); snd('bad'); }
  if (mad) say('他火大了!小心反擊', '#ffb03a');
}
shots.m.castShadow = false;
function shotStep(q) {
  const dir = V1.copy(q.v).setY(0).normalize();
  for (const o of tossed) if (o.visible && o.position.distanceTo(q.x) < (q.kind === 1 ? .6 : .35)) { o.visible = false; q.life = 0; fx.burst(q.x, 14, 2.5, dir); say('擊落!', '#8fe6ff'); return; }
  for (const p of people) if (p.alive && Math.hypot(q.x.x - p.pos.x, q.x.z - p.pos.z) < (q.kind === 1 ? .55 : .42) && q.x.y > 0 && q.x.y < 1.95) { judge(p, dir.clone(), q.kind); q.life = 0; return; }
  if (q.x.y < .05 || Math.abs(q.x.x) > 6.5 || blocked(q.x.x, q.x.z, .05) && q.x.y < 1.6) { q.life = 0; fx.burst(q.x, q.kind === 1 ? 40 : 2, q.kind === 1 ? 4.5 : 1.8, { x: -dir.x, z: -dir.z }); if (q.kind === 1 && q.x.y < .3) puddle(q.x.x, q.x.z, .8); }
}
function blocked(x, z, r) { for (const c of city.col) if (x > c[0] - r && x < c[1] + r && z > c[2] - r && z < c[3] + r) return true; return false; }

function step(dt) {
  time += dt; cool -= dt; moodT -= dt; if (moodT <= 0) mood = justice <= 20 ? 'oops' : aiming ? 'judge' : 'grin';
  const f = (key.KeyW || key.ArrowUp || 0) - (key.KeyS || key.ArrowDown || 0), s = (key.KeyD || key.ArrowRight || 0) - (key.KeyA || key.ArrowLeft || 0);
  const sp = started ? (key.ShiftLeft ? 4.8 : 3.2) / (Math.hypot(f, s) || 1) : 0;
  V1.set((s * Math.cos(yaw) - f * Math.sin(yaw)) * sp, 0, (-s * Math.sin(yaw) - f * Math.cos(yaw)) * sp); vel.lerp(V1, Math.min(1, dt * 24));
  const nx = pos.x + vel.x * dt, nz = clamp(pos.z + vel.z * dt, -56, 22); if (!blocked(nx, pos.z, .3)) pos.x = nx; if (!blocked(pos.x, nz, .3)) pos.z = nz;
  if (key.Space && py === 0 && started) vy = 4.4; py += vy * dt; vy -= 13 * dt; if (py <= 0) { py = 0; vy = 0; }
  const spd = Math.hypot(vel.x, vel.z); if (!py) bob += spd * dt * 2.5;
  zoom += ((aiming ? 1 : 0) - zoom) * Math.min(1, dt * 12); look.x *= 1 - Math.min(1, dt * 8); look.y *= 1 - Math.min(1, dt * 8); shake *= 1 - Math.min(1, dt * 6);
  curbY += ((Math.abs(pos.x) > 4 ? .16 : 0) - curbY) * Math.min(1, dt * 8); const sk = S.sway ? shake : 0; cam.position.set(pos.x, 1.58 + py + curbY + (S.sway ? Math.sin(bob * 2) * .028 * Math.min(1, spd / 3) : 0), pos.z);
  cam.rotation.set(pitch + rnd(sk * .02), yaw + rnd(sk * .02), rnd(sk * .012)); cam.fov = vfov * (1 - zoom * .5); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const stream = fire && mode === 'stream'; if (started && fire && cool <= 0) shoot();
  freeze -= dt; const wd = freeze > 0 ? dt * .08 : dt; for (const p of people) p.update(wd, fx, cam.position); tossStep(wd); hurtT = Math.max(0, hurtT - dt * 1.8);
  shots.update(wd, shotStep); drops.update(wd); smoke.update(wd);
  for (const q of puddles) if (q.visible) { q.userData.t += dt; const k = Math.min(1, q.userData.t * 5) * q.userData.s * clamp((14 - q.userData.t) / 4, 0, 1); q.scale.set(k, k * .72, 1); if (k <= 0) q.visible = false; }
  sun.target.position.set(0, 0, pos.z - 14); sun.position.set(-17, 27, pos.z + 10); // 斜照:一側街屋亮、一側陷在紫影裡
  gun.update(dt, time, S.sway ? bob : 0, 1, look, stream);
  for (const p of pops) p.life -= dt; while (pops[0] && pops[0].life <= 0) pops.shift(); shown += (score - shown) * Math.min(1, dt * 8);
}

// ---------- HUD ----------
const tc = {};
function txt(s, size, col, line = '#1a1238') { // 文字先畫好再去反鋸齒,保持像素感
  const k = s + size + col + line; if (tc[k]) return tc[k]; const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); const f = `${size < 15 ? 700 : 900} ${size}px ${FONT}`; g.font = f; c.width = Math.ceil(g.measureText(s).width) + 8; c.height = size + 10;
  const lay = (color, off) => { const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const q = t.getContext('2d', { willReadFrequently: true }); q.font = f; q.textBaseline = 'middle'; q.fillStyle = color; q.fillText(s, 4, c.height / 2); const d = q.getImageData(0, 0, t.width, t.height); for (let i = 3; i < d.data.length; i += 4) d.data[i] = size < 17 ? Math.min(255, d.data[i] * 1.35) : d.data[i] > 105 ? 255 : 0; q.putImageData(d, 0, 0); for (const [x, y] of off) g.drawImage(t, x, y); };
  if (line) lay(line, [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1], [1, 2], [0, 2]]); lay(col, [[0, 0]]); return (tc[k] = c);
}
const R = (c, x, y, w, h) => { H2.fillStyle = c; H2.fillRect(x | 0, y | 0, w | 0, h | 0); };
const T = (s, x, y, z, c, a = 0, l) => { const t = txt(s, z, c, l); H2.drawImage(t, x - t.width * a | 0, y - t.height / 2 | 0); };
function panel(x, y, w, h) { // 斜角電子錶外框
  const cut = (i, c) => { H2.fillStyle = c; const k = 6; H2.beginPath(); H2.moveTo(x + i + k, y + i); H2.lineTo(x + w - i - k, y + i); H2.lineTo(x + w - i, y + i + k); H2.lineTo(x + w - i, y + h - i - k); H2.lineTo(x + w - i - k, y + h - i); H2.lineTo(x + i + k, y + h - i); H2.lineTo(x + i, y + h - i - k); H2.lineTo(x + i, y + i + k); H2.fill(); };
  cut(0, '#120c30'); cut(1, '#4f86ee'); cut(2, '#2c4fc0'); cut(4, '#120c30'); cut(5, '#17123f');
}
const SEG = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011'];
function digit(n, x, y, c, w = 13, h = 24) { const s = SEG[n], m = h / 2; [[2, 0, w - 4, 3], [0, 2, 3, m - 3], [w - 3, 2, 3, m - 3], [2, m - 1, w - 4, 3], [0, m + 1, 3, m - 3], [w - 3, m + 1, 3, m - 3], [2, h - 3, w - 4, 3]].forEach((r, i) => R(s[i] === '1' ? c : '#262058', x + r[0], y + r[1], r[2], r[3])); }
function bar(x, y, n, v, c1, c2) { for (let i = 0; i < n; i++) { const on = i / n < v; R(on ? c1 : '#262b5e', x + i * 8, y, 7, 10); R(on ? c2 : '#313873', x + i * 8, y, 7, 3); } }
function drawHud(W, H) {
  H2.clearRect(0, 0, W, H);
  // 對話泡泡
  for (const p of people) if (p.said) {
    V1.copy(p.pos).setY(p.pos.y + p.headY + .1).project(cam); if (V1.z > 1 || Math.abs(V1.x) > 1.1) continue; const t = txt(p.said, 16, '#2a1a48', ''), x = clamp((V1.x * .5 + .5) * W, 70, W - 70) | 0, y = clamp((-V1.y * .5 + .5) * H, 60, H - 120) | 0, w = t.width + 8, h = 25;
    let wob = Math.sin(time * 22) > 0 ? 1 : 0;
    if (p.state !== 'cry' && p.state !== 'rage') wob = 0; R('#1a1238', x - w / 2 - 1, y - h - 9 + wob, w + 2, h + 2); R('#1a1238', x - w / 2 - 3, y - h - 7 + wob, w + 6, h - 2); R('#ffffff', x - w / 2 - 1, y - h - 7 + wob, w + 2, h - 2); for (let i = 0; i < 7; i++) { R('#1a1238', x - 7 + i, y - 8 + i + wob, 15 - i * 2, 2); R('#ffffff', x - 5 + i, y - 10 + i + wob, 11 - i * 2, 2); } H2.drawImage(t, x - t.width / 2 | 0, y - h - 9 + wob);
    if (p.state === 'cry' && p.st > .35) { const q = p.o.bad ? ['罰單', '#e02440'] : ['誤判', '#5a3fb0']; R('#1a1238', x + w / 2 - 12, y - h - 24, 42, 22); R('#fff6dc', x + w / 2 - 10, y - h - 22, 38, 18); T(q[0], x + w / 2 + 9, y - h - 13, 15, q[1], .5, ''); }
  }
  if (!started) return title(W, H);
  if (hurtT > 0) { const g = H2.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, W * .6); g.addColorStop(0, '#ff204000'); g.addColorStop(1, `rgba(255,32,64,${hurtT * .6})`); H2.fillStyle = g; H2.fillRect(0, 0, W, H); }
  // 還在生氣、但不在畫面內的人:邊緣提醒
  for (const p of people) if (p.state === 'rage') { const a = Math.atan2(p.pos.x - pos.x, -(p.pos.z - pos.z)) + yaw, d = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(d) > .75) { const sx = d > 0 ? W - 22 : 12; T(d > 0 ? '▶' : '◀', sx, H / 2, 22, '#ff5a4a', 0); } }
  // 準心
  const cx = W / 2 | 0, cy = H / 2 | 0, g = mode === 'heavy' ? 8 + Math.max(0, cool) * 14 | 0 : 4; for (const [c, o] of [['#1a1238', 1], ['#ffffff', 0]]) { for (const s of [-1, 1]) { R(c, cx + s * g - (s < 0 ? 5 : 0) - o, cy - o, 6 + o * 2, 1 + o * 2); R(c, cx - o, cy + s * g - (s < 0 ? 5 : 0) - o, 1 + o * 2, 6 + o * 2); } R(c, cx - o, cy - o, 1 + o * 2, 1 + o * 2); }
  if (zoom > .5) { R('#120c3066', 0, 0, W, 34); R('#120c3066', 0, H - 34, W, 34); T('觀察中…他真的在抽菸嗎?', cx, 48, 16, '#ffffff', .5); }
  // 右上:分數
  const w = 150, x = W - w - 8; panel(x, 8, w, 76); T('正義分數', x + w / 2, 21, 13, '#ffd04a', .5); const n = Math.round(Math.abs(shown)), s = String(Math.min(9999, n)).padStart(4, '0'); R(shown < -.5 ? '#ff5a6a' : '#262058', x + 14, 45, 12, 4); [...s].forEach((d, i) => digit(+d, x + 36 + i * 25, 32, shown < -.5 ? '#ff8a94' : '#e2fbff', 18, 29)); bar(x + 12, 67, 16, justice / 100, justice > 30 ? '#f0a020' : '#e83048', justice > 30 ? '#ffdc60' : '#ff8a8a');
  // 左下:頭像、水量、模式
  { const z = 108, y = H - 42 - z, j = mood === 'hurt' && hurtT > .3 ? rnd(2) : 0; panel(8, y, z, z); H2.save(); H2.beginPath(); H2.rect(13, y + 5, z - 10, z - 10); H2.clip();
    R(mood === 'smug' ? '#b8702a' : mood === 'hurt' ? '#8a2440' : mood === 'grin' || mood === 'judge' ? '#2f4fa8' : '#3a2a70', 13, y + 5, z - 10, z - 10);
    if (faces.complete) { H2.imageSmoothingEnabled = true; H2.imageSmoothingQuality = 'high'; H2.drawImage(faces, MOODS.indexOf(mood) * 240, 0, 240, 240, 13 + j, y + 5, z - 10, z - 10); H2.imageSmoothingEnabled = false; } H2.restore(); }
  panel(8, H - 38, 132, 30); T(mode === 'heavy' ? '重砲' : '強力水柱', 18, H - 22, 15, '#ffffff'); T('Q 切換', 132, H - 22, 12, '#ffd04a', 1);
  if (S.guide) { const gx = H * .24 | 0, gy = H * .15 | 0; for (const a of [-1, 1]) for (const b of [-1, 1]) { R('#ffffff66', cx + a * gx - (a > 0 ? 9 : 0), cy + b * gy, 10, 1); R('#ffffff66', cx + a * gx, cy + b * gy - (b > 0 ? 9 : 0), 1, 10); } }
  pops.forEach((p, i) => T(p.t, cx, H * .17 + i * 22 - (p.life > 2 ? (p.life - 2) * 40 : 0), i % 2 ? 16 : 20, p.c, .5));
}
function title(W, H) {
  const cx = W / 2 | 0; R('#120c3059', 0, 0, W, H);
  H2.save(); for (let i = 0; i < 18; i++) { H2.fillStyle = i % 2 ? '#ff5f9a40' : '#ffd04a38'; H2.beginPath(); H2.moveTo(cx, H * .47); const a = i / 18 * 6.283 + time * .12; H2.lineTo(cx + Math.cos(a) * 900, H * .47 + Math.sin(a) * 900); H2.lineTo(cx + Math.cos(a + .35) * 900, H * .47 + Math.sin(a + .35) * 900); H2.fill(); } H2.restore();
  [[0, -255, 5], [5, 235, 5], [1, -160, 5], [2, 145, 5]].forEach(([i, dx, c], k) => { const p = people[i].img, z = 176, y = H * .78 - z + Math.abs(Math.sin(time * 4 + k)) * -5; if (p.complete) H2.drawImage(p, c % 4 * 288, (c >> 2) * 288, 288, 288, cx + dx - z / 2 | 0, y | 0, z, z); });
  if (heroPic.complete) { const h = Math.min(310, H - 84), w = h * 433 / 560; H2.drawImage(heroPic, cx - w * .42, H - 16 - h + Math.sin(time * 2) * 1.5, w, h); }
  const t = txt('正 義 俠', 62, '#ffdc4a', '#c01f48'); H2.drawImage(txt('正 義 俠', 62, '#1a1238', '#1a1238'), cx - t.width / 2 + 4 | 0, 21); H2.drawImage(t, cx - t.width / 2 | 0, 16);
  panel(cx - 165, H - 82, 330, 70); if (Math.sin(time * 5) > -.4) T('點一下開始制裁', cx, H - 63, 20, '#ffffff', .5); T('WASD 移動  左鍵射擊  右鍵觀察', cx, H - 42, 13, '#8fe6ff', .5); T('Q/滾輪 切換水砲  Esc 設定', cx, H - 25, 13, '#ffd04a', .5);
}

let HW = 640, HH = 360;
function resize() {
  const dpr = devicePixelRatio || 1, dw = Math.round(innerWidth * dpr), dh = Math.round(innerHeight * dpr), s = Math.max(1, Math.round(dh / 540)), w = Math.ceil(dw / s), h = Math.ceil(dh / s), k = Math.max(1, dh / 400);
  px.resize(w, h); const v = $('view'); v.style.width = w * s / dpr + 'px'; v.style.height = h * s / dpr + 'px';
  hud.width = dw; hud.height = dh; hud.style.width = innerWidth + 'px'; hud.style.height = innerHeight + 'px'; HW = dw / k; HH = dh / k; H2.setTransform(k, 0, 0, k, 0, 0); H2.imageSmoothingEnabled = false;
  const as = w / h; vfov = clamp(2 * Math.atan(Math.tan(S.fov * Math.PI / 360) / as) * 180 / Math.PI, 40, 85); cam.aspect = gun.cam.aspect = as; gun.cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
function frame(dt) { if (!paused) step(dt); flash = Math.max(0, flash - dt * 3); px.post.uniforms.flash.value = flash; px.render(scene, cam, started ? gun.scene : null, gun.cam); drawHud(HW, HH); }
let pt = performance.now(); function loop(n) { const dt = Math.min(.05, (n - pt) / 1000); pt = n; if (!window.__pause) frame(dt); requestAnimationFrame(loop); } requestAnimationFrame(loop);
// 開發檢查用
window.__g = { scene, cam, people, px, gun, frame, key, view(x, z, y = 0, p = 0) { pos.set(x, 0, z); yaw = y; pitch = p; }, start() { started = true; }, fire(v) { fire = v; }, swap, aim(v) { aiming = v; }, get s() { return { score, justice, mode, calls: px.r.info.render.calls, tris: px.r.info.render.triangles, w: px.w, h: px.h }; } };
