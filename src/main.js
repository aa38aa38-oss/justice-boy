import * as THREE from 'three';
import { PixelRenderer, makeSky, toon, patch } from './gfx.js';
import { tag } from './geo.js';
import { buildCity } from './city.js';
import { Person, CAST } from './people.js';
import { makeWeapon, portrait } from './hero.js';

const FONT = '"Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif';
const $ = (id) => document.getElementById(id), clamp = THREE.MathUtils.clamp;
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
};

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
  if (type === 'swap') { osc('square', 420, 900, .07, .05); osc('square', 900, 500, .07, .05, .08); }
}

// ---------- 狀態與操作 ----------
const pos = new THREE.Vector3(.2, 0, 5.2), vel = new THREE.Vector3(), key = {};
let yaw = 0, pitch = .02, vy = 0, py = 0, bob = 0, shake = 0, freeze = 0, flash = 0, cool = 0, fire = false, mode = 'heavy', water = 1, zoom = 0, aiming = false, started = false, score = 0, justice = 60, time = 0, mood = 'grin', moodT = 0, shown = 0;
const look = { x: 0, y: 0 }, pops = [];
const setMood = (m, t) => { mood = m; moodT = t; };
const swap = () => { mode = mode === 'heavy' ? 'stream' : 'heavy'; gun.swap(); snd('swap'); };
addEventListener('keydown', (e) => { if (e.code === 'KeyQ' && !e.repeat) swap(); if (e.code === 'Space') e.preventDefault(); key[e.code] = 1; }); addEventListener('keyup', (e) => { key[e.code] = 0; });
addEventListener('blur', () => { for (const k in key) key[k] = 0; fire = aiming = false; });
let last = null; const locked = () => document.pointerLockElement === hud;
hud.addEventListener('mousedown', (e) => { if (!started) { started = true; audio(); hud.requestPointerLock?.()?.catch?.(() => {}); return; } audio(); if (!locked()) hud.requestPointerLock?.()?.catch?.(() => {}); if (e.button === 0) fire = true; if (e.button === 2) aiming = true; });
addEventListener('mouseup', (e) => { if (e.button === 0) fire = false; if (e.button === 2) aiming = false; });
addEventListener('mousemove', (e) => { let dx = 0, dy = 0; if (locked()) { dx = e.movementX; dy = e.movementY; } else if (started && last && e.buttons) { dx = e.clientX - last[0]; dy = e.clientY - last[1]; } last = [e.clientX, e.clientY]; const k = .0022 * (1 - zoom * .6); yaw -= dx * k; pitch = clamp(pitch - dy * k, -1.3, 1.3); look.x = clamp(look.x + dx * .02, -1, 1); look.y = clamp(look.y + dy * .02, -1, 1); });
addEventListener('wheel', () => { const n = performance.now(); if (started && n - (swap.t || 0) > 250) { swap.t = n; swap(); } }, { passive: true });
addEventListener('contextmenu', (e) => e.preventDefault());

function shoot() {
  const heavy = mode === 'heavy', cost = heavy ? .1 : .012; if (water < cost) { if (cool <= 0) { cool = .4; say('沒水了!去消防栓補水', '#ffd04a'); } return; }
  water -= cost; cool = heavy ? .62 : .045;
  const d = new THREE.Vector3(0, 0, -1).applyEuler(cam.rotation), r = new THREE.Vector3(1, 0, 0).applyEuler(cam.rotation), u = new THREE.Vector3(0, 1, 0).applyEuler(cam.rotation);
  const x = cam.position.clone().addScaledVector(d, .95).addScaledVector(r, .2).addScaledVector(u, -.17);
  const aim = cam.position.clone().addScaledVector(d, 14).sub(x).normalize();
  if (heavy) { shots.add({ x, v: aim.multiplyScalar(34), life: 1.6, s: .17, len: 2.3, g: 1.5, c: WC[1], kind: 1 }); for (let i = 0; i < 16; i++) drops.add({ x: x.clone(), v: d.clone().multiplyScalar(4 + Math.random() * 7).add(new THREE.Vector3(rnd(2.2), rnd(2.2), rnd(2.2))), life: .35, s: .02 + Math.random() * .03, g: 6, c: pick(WC), len: 1.6 }); gun.shoot(1); shake = Math.max(shake, .3); snd('heavy'); }
  else { shots.add({ x, v: aim.multiplyScalar(30).add(new THREE.Vector3(rnd(.25), rnd(.25), rnd(.25))), life: 1.2, s: .065, len: 14, g: 2.5, c: pick([WC[1], WC[2], WC[0]]), kind: 2 }); if (Math.random() < .5) drops.add({ x: x.clone(), v: d.clone().multiplyScalar(9).add(new THREE.Vector3(rnd(1), rnd(1), rnd(1))), life: .5, s: .02, g: 8, c: WC[3] }); gun.shoot(.035); if (Math.random() < .4) snd('stream'); }
}
function say(t, c) { pops.push({ t, c, life: 2.2 }); if (pops.length > 3) pops.shift(); }
function judge(p, dir, kind) {
  p.soak += kind === 1 ? 9 : 1; const at = V2.copy(p.pos).setY(1.1);
  fx.burst(at, kind === 1 ? 85 : 4, kind === 1 ? 6.5 : 2.6, dir);
  if (p.soak < 9) return;
  p.hit(dir.x, dir.z, kind === 1 ? 7.5 : 4); snd('hit'); snd('cry'); puddle(p.pos.x, p.pos.z, 1); freeze = .1; shake = .9; flash = .2; score += p.o.pts;
  if (p.o.bad) { justice = Math.min(100, justice + 8); setMood('smug', 2.6); say(`制裁成功 +${p.o.pts}`, '#8dff9a'); say(p.o.why, '#ffffff'); snd('good'); }
  else { justice = Math.max(0, justice - 18); setMood(justice ? 'oops' : 'cry', 3.2); say(`打錯人了 ${p.o.pts}`, '#ff6a7a'); say(p.o.why, '#ffffff'); snd('bad'); }
}
shots.m.castShadow = false;
function shotStep(q) {
  const dir = V1.copy(q.v).setY(0).normalize();
  for (const p of people) if (p.alive && Math.hypot(q.x.x - p.pos.x, q.x.z - p.pos.z) < (q.kind === 1 ? .55 : .42) && q.x.y > 0 && q.x.y < 1.95) { judge(p, dir.clone(), q.kind); q.life = 0; return; }
  if (q.x.y < .05 || Math.abs(q.x.x) > 6.5 || blocked(q.x.x, q.x.z, .05) && q.x.y < 1.6) { q.life = 0; fx.burst(q.x, q.kind === 1 ? 40 : 2, q.kind === 1 ? 4.5 : 1.8, { x: -dir.x, z: -dir.z }); if (q.kind === 1 && q.x.y < .3) puddle(q.x.x, q.x.z, .8); }
}
function blocked(x, z, r) { for (const c of city.col) if (x > c[0] - r && x < c[1] + r && z > c[2] - r && z < c[3] + r) return true; return false; }

function step(dt) {
  time += dt; cool -= dt; moodT -= dt; if (moodT <= 0) mood = justice <= 20 ? 'oops' : aiming ? 'judge' : 'grin';
  const f = (key.KeyW || key.ArrowUp || 0) - (key.KeyS || key.ArrowDown || 0), s = (key.KeyD || key.ArrowRight || 0) - (key.KeyA || key.ArrowLeft || 0);
  const sp = started ? (key.ShiftLeft ? 5.6 : 3.4) / (Math.hypot(f, s) || 1) : 0;
  V1.set((s * Math.cos(yaw) - f * Math.sin(yaw)) * sp, 0, (-s * Math.sin(yaw) - f * Math.cos(yaw)) * sp); vel.lerp(V1, Math.min(1, dt * 11));
  const nx = pos.x + vel.x * dt, nz = clamp(pos.z + vel.z * dt, -56, 22); if (!blocked(nx, pos.z, .3)) pos.x = nx; if (!blocked(pos.x, nz, .3)) pos.z = nz;
  if (key.Space && py === 0 && started) vy = 4.4; py += vy * dt; vy -= 13 * dt; if (py <= 0) { py = 0; vy = 0; }
  const spd = Math.hypot(vel.x, vel.z); if (!py) bob += spd * dt * 2.5;
  zoom += ((aiming ? 1 : 0) - zoom) * Math.min(1, dt * 12); look.x *= 1 - Math.min(1, dt * 8); look.y *= 1 - Math.min(1, dt * 8); shake *= 1 - Math.min(1, dt * 6);
  const curb = Math.abs(pos.x) > 4 ? .16 : 0; cam.position.set(pos.x, 1.58 + py + curb + Math.sin(bob * 2) * .028 * Math.min(1, spd / 3), pos.z);
  cam.rotation.set(pitch + rnd(shake * .02), yaw + rnd(shake * .02), rnd(shake * .012)); cam.fov = 62 - zoom * 36; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  if (Math.hypot(pos.x - city.hydrant[0], pos.z - city.hydrant[1]) < 1.7 && water < 1) { water = Math.min(1, water + dt * .55); if (Math.random() < dt * 30) fx.burst(V2.set(city.hydrant[0], .5, city.hydrant[1]), 1, 2, { x: 0, z: 0 }); }
  const stream = fire && mode === 'stream' && water > .012; if (started && fire && cool <= 0) shoot();
  for (const p of people) p.update(dt, fx);
  shots.update(dt, shotStep); drops.update(dt); smoke.update(dt);
  for (const q of puddles) if (q.visible) { q.userData.t += dt; const k = Math.min(1, q.userData.t * 5) * q.userData.s * clamp((14 - q.userData.t) / 4, 0, 1); q.scale.set(k, k * .72, 1); if (k <= 0) q.visible = false; }
  sun.target.position.set(0, 0, pos.z - 14); sun.position.set(-17, 27, pos.z + 10); // 斜照:一側街屋亮、一側陷在紫影裡
  gun.update(dt, time, bob, water, look, stream);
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
  for (const p of people) if (p.said && p.st > .25 && p.st < 5.5) {
    V1.copy(p.pos).setY(1.5).project(cam); if (V1.z > 1 || Math.abs(V1.x) > 1.1) continue; const t = txt(p.said, 16, '#2a1a48', ''), x = clamp((V1.x * .5 + .5) * W, 70, W - 70) | 0, y = clamp((-V1.y * .5 + .5) * H, 60, H - 120) | 0, w = t.width + 8, h = 25, wob = Math.sin(time * 22) > 0 ? 1 : 0;
    R('#1a1238', x - w / 2 - 1, y - h - 9 + wob, w + 2, h + 2); R('#1a1238', x - w / 2 - 3, y - h - 7 + wob, w + 6, h - 2); R('#ffffff', x - w / 2 - 1, y - h - 7 + wob, w + 2, h - 2); for (let i = 0; i < 7; i++) { R('#1a1238', x - 7 + i, y - 8 + i + wob, 15 - i * 2, 2); R('#ffffff', x - 5 + i, y - 10 + i + wob, 11 - i * 2, 2); } H2.drawImage(t, x - t.width / 2 | 0, y - h - 9 + wob);
    if (p.st > .6) { const q = p.o.bad ? ['罰單', '#e02440'] : ['誤判', '#5a3fb0']; R('#1a1238', x + w / 2 - 12, y - h - 24, 42, 22); R('#fff6dc', x + w / 2 - 10, y - h - 22, 38, 18); T(q[0], x + w / 2 + 9, y - h - 13, 15, q[1], .5, ''); }
  }
  if (!started) return title(W, H);
  // 準心
  const cx = W / 2 | 0, cy = H / 2 | 0, g = mode === 'heavy' ? 8 + Math.max(0, cool) * 14 | 0 : 4; for (const [c, o] of [['#1a1238', 1], ['#ffffff', 0]]) { for (const s of [-1, 1]) { R(c, cx + s * g - (s < 0 ? 5 : 0) - o, cy - o, 6 + o * 2, 1 + o * 2); R(c, cx - o, cy + s * g - (s < 0 ? 5 : 0) - o, 1 + o * 2, 6 + o * 2); } R(c, cx - o, cy - o, 1 + o * 2, 1 + o * 2); }
  if (zoom > .5) { R('#120c3066', 0, 0, W, 34); R('#120c3066', 0, H - 34, W, 34); T('觀察中…他真的在抽菸嗎?', cx, 48, 16, '#ffffff', .5); }
  // 右上:分數
  const w = 150, x = W - w - 8; panel(x, 8, w, 76); T('正義分數', x + w / 2, 21, 13, '#ffd04a', .5); const n = Math.round(Math.abs(shown)), s = String(Math.min(9999, n)).padStart(4, '0'); R(shown < -.5 ? '#ff5a6a' : '#262058', x + 14, 45, 12, 4); [...s].forEach((d, i) => digit(+d, x + 36 + i * 25, 32, shown < -.5 ? '#ff8a94' : '#e2fbff', 18, 29)); bar(x + 12, 67, 16, justice / 100, justice > 30 ? '#f0a020' : '#e83048', justice > 30 ? '#ffdc60' : '#ff8a8a');
  // 左下:頭像、水量、模式
  const py0 = H - 100; panel(8, py0, 92, 92); H2.drawImage(portrait(mood, 84), 12, py0 + 4 + (mood === 'oops' ? rnd(1) : 0)); panel(104, H - 54, 126, 46); T('水量', 112, H - 41, 13, '#8fe6ff'); for (let i = 0; i < 10; i++) { const on = i / 10 < water - .001; R(on ? '#2aa8ff' : '#262b5e', 146 + i * 7.6, H - 46, 6, 10); R(on ? '#b8f4ff' : '#313873', 146 + i * 7.6, H - 46, 6, 3); }
  T(mode === 'heavy' ? '重砲' : '強力水柱', 112, H - 21, 15, '#ffffff'); T('Q 切換', 222, H - 21, 12, '#ffd04a', 1);
  pops.forEach((p, i) => T(p.t, cx, H * .17 + i * 22 - (p.life > 2 ? (p.life - 2) * 40 : 0), i % 2 ? 16 : 20, p.c, .5));
}
function title(W, H) {
  const cx = W / 2 | 0; R('#120c3059', 0, 0, W, H); const im = portrait(Math.sin(time * 1.2) > .55 ? 'smug' : 'grin', 168);
  H2.save(); for (let i = 0; i < 18; i++) { H2.fillStyle = i % 2 ? '#ff5f9a40' : '#ffd04a38'; H2.beginPath(); H2.moveTo(cx, H * .47); const a = i / 18 * 6.283 + time * .12; H2.lineTo(cx + Math.cos(a) * 900, H * .47 + Math.sin(a) * 900); H2.lineTo(cx + Math.cos(a + .35) * 900, H * .47 + Math.sin(a + .35) * 900); H2.fill(); } H2.restore();
  H2.drawImage(im, cx - 84, H * .47 - 66 + Math.sin(time * 2) * 2 | 0); const t = txt('正 義 俠', 62, '#ffdc4a', '#c01f48'); H2.drawImage(txt('正 義 俠', 62, '#1a1238', '#1a1238'), cx - t.width / 2 + 4 | 0, 21); H2.drawImage(t, cx - t.width / 2 | 0, 16);
  panel(cx - 165, H - 82, 330, 70); if (Math.sin(time * 5) > -.4) T('點一下開始制裁', cx, H - 63, 20, '#ffffff', .5); T('WASD 移動  左鍵射擊  右鍵觀察', cx, H - 42, 13, '#8fe6ff', .5); T('Q/滾輪 切換水砲  空白鍵 跳躍', cx, H - 25, 13, '#ffd04a', .5);
}

function resize() { const s = Math.max(1, Math.round(innerHeight / 360)), w = Math.ceil(innerWidth / s), h = Math.ceil(innerHeight / s); px.resize(w, h); hud.width = w; hud.height = h; for (const c of [hud, $('view')]) { c.style.width = w * s + 'px'; c.style.height = h * s + 'px'; } cam.aspect = gun.cam.aspect = w / h; gun.cam.updateProjectionMatrix(); H2.imageSmoothingEnabled = false; }
addEventListener('resize', resize); resize();
function frame(dt) { if (freeze > 0) freeze -= dt; else step(dt); flash = Math.max(0, flash - dt * 3); px.post.uniforms.flash.value = flash; px.render(scene, cam, started ? gun.scene : null, gun.cam); drawHud(px.w, px.h); }
let pt = performance.now(); function loop(n) { const dt = Math.min(.05, (n - pt) / 1000); pt = n; if (!window.__pause) frame(dt); requestAnimationFrame(loop); } requestAnimationFrame(loop);
// 開發檢查用
window.__g = { people, px, gun, frame, key, view(x, z, y = 0, p = 0) { pos.set(x, 0, z); yaw = y; pitch = p; }, start() { started = true; }, fire(v) { fire = v; }, swap, aim(v) { aiming = v; }, get s() { return { score, justice, water, mode, calls: px.r.info.render.calls, tris: px.r.info.render.triangles, w: px.w, h: px.h }; } };
