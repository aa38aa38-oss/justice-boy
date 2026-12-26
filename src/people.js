// 路人:Gemini 繪製的立繪紙片,永遠面向玩家;會閒聊、走動、被打飛、跪哭、發火還手
import * as THREE from 'three';
import { tag, newId } from './geo.js';
import { tilt } from './train.js';

const CELL = 288, FOOT = 14, TALL = 236, SUN = Math.atan2(-17, 24); // 與 tools/sprites.py 相同
export const IDLE = 0, WALK = 1, BACK = 2, FLY = 3, CRY = 4, RAGE = 5;
const DRY = new THREE.Color(0xf4e6e6), WET = new THREE.Color(0x9fc0f4), MAD = new THREE.Color(0xffb0a0);
const ART = {}; // 同一個人只載一次圖
const V = new THREE.Vector3(), W = new THREE.Vector3(), clamp = THREE.MathUtils.clamp;

function spriteMat(tex, move, tall, shadow) {
  const m = new THREE.MeshBasicMaterial({ map: tex, alphaTest: .5, side: THREE.DoubleSide, colorWrite: !shadow, depthWrite: !shadow });
  m.onBeforeCompile = (s) => {
    s.uniforms.uMove = { value: move }; s.uniforms.uTall = { value: tall }; // uMove:抬腳、前後傾、擺動、壓扁。讓單張圖也會連續動
    s.vertexShader = 'uniform vec4 uMove; uniform float uTall; attribute float aId; varying float vId; varying float vDist;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float h = clamp(transformed.y / uTall, 0., 1.2), leg = clamp(transformed.x / (uTall * .07), -1., 1.), low = clamp((.42 - h) / .42, 0., 1.);
        transformed.y += low * max(0., leg * uMove.x) * uTall; transformed.x += low * leg * uMove.x * uTall * .22 + (h * h) * uMove.z * uTall; transformed.z += h * uMove.y * uTall; transformed.y *= 1. - uMove.w; transformed.x *= 1. + uMove.w * .7; }`).replace('#include <project_vertex>', '#include <project_vertex>\n vId=aId; vDist=-mvPosition.z;');
    s.fragmentShader = 'layout(location = 1) out highp vec4 gInfo; varying float vId; varying float vDist;\n' + s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gInfo=vec4(0.,0.,vId,vDist);');
  };
  m.customProgramCacheKey = () => 'sprite'; return m;
}

export class Person {
  constructor(scene, o) {
    this.o = o; this.t = Math.random() * 9; this.H = o.h || 1.72; this.m = this.H / TALL; this.vel = new THREE.Vector3(); this.last = {};
    const old = ART[o.img], img = this.img = old ? old.image : new Image(), tex = this.tex = old || (ART[o.img] = new THREE.Texture(img)); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4;
    if (!old) { img.onload = () => { tex.needsUpdate = true; }; img.src = o.img; }
    const s = CELL * this.m, g = this.geo = tag(new THREE.PlaneGeometry(s, s, 6, 8).translate(0, s / 2 - FOOT * this.m, 0), 0xffffff, newId()); this.uv0 = g.attributes.uv.array.slice();
    this.root = new THREE.Group(); this.move = new THREE.Vector4(); this.jolt = 0; this.jv = 0; this.sway = 0; this.sv = 0; this.push = new THREE.Vector3(); this.wind = 0; this.stun = 0; this.mesh = new THREE.Mesh(g, spriteMat(tex, this.move, this.H)); this.mesh.rotation.order = 'YXZ';
    this.shade = new THREE.Mesh(g, spriteMat(tex, this.move, this.H, true)); this.shade.castShadow = true; this.shade.rotation.y = SUN;
    this.root.add(this.mesh, this.shade); scene.add(this.root); this.talk = 3 + Math.random() * 10; this.cell(IDLE); this.reset();
  }
  cell(i) { if (this.f === i) return; this.f = i; const a = this.geo.attributes.uv; for (let k = 0; k < a.count; k++) a.setXY(k, (this.uv0[k * 2] + i % 4) / 4, (this.uv0[k * 2 + 1] + 1 - (i >> 2)) / 2); a.needsUpdate = true; }
  reset() {
    const o = this.o, [x, z] = this.spot(); this.root.position.set(x, 0, z); this.root.visible = true; this.drop = 2 + Math.random() * 3; this.state = o.walk ? 'walk' : 'idle';
    this.soak = 0; this.st = 0; this.dirZ = o.walk ? (o.walk[1] > o.z ? 1 : -1) : 0; this.said = ''; this.sayT = 0; this.angry = false; this.stare = 0; this.slow = 0; this.wind = 0; this.stun = 0; this.push.set(0, 0, 0); this.cd = 0; this.stuck = 0; this.judged = false;
    if (o.path) { this.pi = 0; this.wait = o.path[0][2] * (.3 + Math.random()); this.state = 'idle'; } this.shove = 0; this.nz = Math.random() * 3; if (o.tilt) tilt[o.tilt] = -.95;
  }
  spot() { if (this.o.path) return this.o.path[0]; const a = this.o.spots; return a && this.si ? a[(this.si - 1) % a.length] : [this.o.x, this.o.z]; }
  get pos() { return this.root.position; }
  get alive() { return this.state === 'idle' || this.state === 'walk' || this.state === 'rage'; }
  get need() { return this.state === 'rage' ? 18 : 9; }
  get cutting() { const p = this.o.path; return !!(p && this.o.bad && (this.state === 'idle' || this.state === 'walk') && (p[this.pi][3] === 'cut' || p[this.pi][5])); }
  get headY() { return this.sat ? 1.36 : this.state === 'cry' ? this.H * .68 : this.H; }
  // 被水打到的反應:身體往後彈、壓扁再彈回來
  flinch(k, side = 0) { this.jv += k * 7; this.sv += side * k * 3; }
  // 發火的人被重砲打中:往後退、停一下,正要揮的那一下也會被打斷
  knock(dir, k) { this.push.set(dir.x * k, 0, dir.z * k); this.stun = .5; this.wind = 0; this.cd = Math.max(this.cd, .9); this.flinch(1, Math.random() < .5 ? -1 : 1); }
  spring(dt) { const n = Math.ceil(dt / .012) || 1, h = dt / n; for (let i = 0; i < n; i++) { this.jv += (-260 * this.jolt - 15 * this.jv) * h; this.jolt += this.jv * h; this.sv += (-190 * this.sway - 11 * this.sv) * h; this.sway += this.sv * h; } this.move.set(this.step * .1, clamp(this.jolt * -.25 + this.lean, -.3, .3), clamp(this.sway, -.2, .2), clamp(this.jolt * .3, -.14, .16)); }
  // 同一個人不會連續講同一句
  say(kind, t = 3) { const a = this.o.lines[kind]; if (!a) return; let i = Math.random() * a.length | 0; if (a.length > 1 && i === this.last[kind]) i = (i + 1) % a.length; this.last[kind] = i; this.said = a[i]; this.sayT = t; }

  hit(dx, dz, power, angry) { this.state = 'fly'; this.st = 0; this.soak = 0; this.angry = angry; this.flinch(.8); if (this.o.tilt) tilt[this.o.tilt] = 0; this.sx = this.pos.x; this.vel.set(dx * power * (angry ? .6 : 1), angry ? 1.8 : 2.8, dz * power * (angry ? .6 : 1)); this.said = ''; this.sayT = 0; }
  rage() { this.wind = 0; this.flinch(-.6); this.state = 'rage'; this.st = 0; this.soak = 0; this.cd = .9; this.say('rage', 2.6); }

  // 高鐵乘客:坐在椅子上、被打到走道、反省完坐回去坐好(good)
  get sat() { return this.o.seat && (this.state === 'idle' || this.state === 'good'); }
  sit(s) { const o = this.o; this.pos.set(o.x, 0, o.z); this.state = s; this.st = 0; this.soak = 0; this.said = ''; this.talk = 3 + Math.random() * 9; }
  poof(fx) { const p = this.pos; for (let i = 0; i < 12; i++) fx.smoke(V.set(p.x + (Math.random() - .5) * .6, Math.random() * 1.5, p.z), 1.6); }
  face(eye) { V.subVectors(eye, this.pos).setY(0); this.dist = V.length(); V.divideScalar(this.dist || 1); this.yaw = Math.atan2(V.x, V.z); if (this.sat) { this.yaw = clamp(this.yaw, -.35, .35); V.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); } this.vx = V.x; this.vz = V.z; this.rx = Math.cos(this.yaw); this.rz = -Math.sin(this.yaw); this.mesh.rotation.set(0, this.yaw, 0); this.mesh.position.y = 0; this.mesh.scale.set(1, 1, 1); if (this.sat) { this.mesh.rotation.x = this.o.tilt && this.state === 'idle' ? -.5 : -.2; this.mesh.scale.setScalar(.92); } }
  at(px, py) { const k = (px - CELL / 2) * this.m; return W.set(this.pos.x + this.rx * k + this.vx * .03, this.pos.y + (CELL - FOOT - py) * this.m, this.pos.z + this.rz * k + this.vz * .03); }
  // 在可走區域內移動;street 讓原本在馬路上的人不會摔進機車堆
  slide(dx, dz, fx) { const p = this.pos, lim = fx.lane && Math.abs(this.o.x) < 3.95 && Math.abs(p.x) < 3.95 && p.z > -74 ? 3.9 : 99, x = clamp(p.x + dx, -lim, lim), z = p.z + dz; if (fx.open(x, p.z, .35)) p.x = x; if (fx.open(p.x, z, .35)) p.z = z; }

  update(dt, fx, eye) {
    this.t += dt; this.st += dt; this.sayT -= dt; if (this.sayT <= 0) this.said = '';
    const t = this.t, o = this.o, pos = this.pos, me = this.mesh; this.step = this.lean = 0; this.face(eye); const { dist, rx, rz } = this, at = (x, y) => this.at(x, y);
    const stride = (hz, dz, bob = .022, dx = 0) => { const s = t * hz % 2 | 0, back = dz * V.z + dx * V.x < 0; this.cell((back ? BACK : WALK) + (s ? 5 : 0)); me.position.y = Math.abs(Math.sin(t * hz * Math.PI)) * bob; this.step = Math.sin(t * hz * Math.PI) * .42; };

    if (this.state === 'walk' && o.path) { // 照路線走:插隊、抽號碼牌
      const q = o.path[this.pi], dx = q[0] - pos.x, dz = q[1] - pos.z, d = Math.hypot(dx, dz), sp = (q[4] || 1.5) * dt;
      if (d < sp + .02) { pos.x = q[0]; pos.z = q[1]; this.state = 'idle'; this.wait = q[2]; if (q[3] === 'cut' && o.crowd) o.crowd.forEach((c, i) => { c.shove = q[2] + .8; c.said = ''; }); if (q[3] && dist < 17) { this.say(q[3], 2.8); if (q[3] === 'cut' && o.crowd) { const k = Math.random() * o.crowd.length | 0; [0, 1].forEach(i => { const c = o.crowd[(k + i * 2) % o.crowd.length]; if (c.state === 'idle') c.nag = 1 + i * 2; }); } } }
      else { pos.x += dx / d * sp; pos.z += dz / d * sp; stride(o.sneak ? 3 : 2.3, dz / d, .022, dx / d); }
    } else if (this.state === 'walk') {
      pos.z += this.dirZ * 1.15 * dt; const [a, b] = o.walk; if (pos.z > Math.max(a, b)) this.dirZ = -1; if (pos.z < Math.min(a, b)) this.dirZ = 1; stride(2.1, this.dirZ);
    }
    if (this.state === 'walk' && dist < 1) this.slide((-V.x * 2 + rx * 1.3) * dt, (-V.z * 2 + rz * 1.3) * dt, fx); // 走到你面前會繞開,不會穿過你
    if (this.state === 'idle') { if (o.q && !o.path) { this.shove -= dt; const d = (this.shove > 0 ? .65 : 0) + o.z - pos.z; if (Math.abs(d) > .01) pos.z += d * Math.min(1, dt * 4); if (this.shove > 0) me.rotation.z = Math.sin(t * 22) * .025; } if (o.path && (this.wait -= dt) < 0) { this.pi = (this.pi + 1) % o.path.length; this.state = 'walk'; } if (this.nag && (this.nag -= dt) <= 0) { this.nag = 0; this.say('nag', 2.2); } if (o.seat) { const calm = o.victim && !o.victim.bad; this.cell(calm ? 2 : t % 3.4 < 2 ? 0 : 1); if (o.noise) me.position.y = Math.abs(Math.sin(t * 9)) * .02; } else { this.cell(IDLE); me.scale.y = 1 + Math.sin(t * 1.7) * .006; } }
    if (this.state === 'good') { this.cell(2); if ((this.talk -= dt) < 0) { this.talk = 9 + Math.random() * 9; if (dist < 5) this.say('good', 3); } }
    if (this.state === 'idle' || this.state === 'walk') {
      const back = this.f === BACK || this.f === BACK + 5, tip = o.tip;
      if (tip && !back && Math.random() < dt * 8) fx.smoke(at(tip[0], tip[1]), o.faint ? .4 : .75, new THREE.Vector3(rx * (tip[0] < 144 ? -.15 : .15), .45, 0));
      if (o.puff && !back && t * .28 % 1 < .13 && Math.random() < dt * 26) fx.smoke(at(152, 100), .9 * (o.fat || 1), new THREE.Vector3(rx * .9 + V.x * .3, .25, rz * .9 + V.z * .3));
      if (o.litter && (this.drop -= dt) < 0) { this.drop = 4.5 + Math.random() * 4; if (dist < 26) { fx.junk(o.junk || 'butt', at(o.litter[0], o.litter[1]), new THREE.Vector3(-rx * 1.5 + V.x * .7, 1.5, -rz * 1.5 + V.z * .7)); if (dist < 9) this.say('drop', 2); } }
      if (o.noise) { // 手機開擴音:一直冒出聲波
        this.nz -= dt; if (!back && this.nz < 0) { this.nz = .5; if (dist < 30) fx.wave(at(o.noise[0], o.noise[1]), o.noise[3] || .62); }
      }
      if (o.dance) { me.position.y = Math.abs(Math.sin(t * 5)) * .07; me.rotation.z = Math.sin(t * 5) * .06; }
      if (!(this.shove > 0) && (this.talk -= dt) < 0) { this.talk = 8 + Math.random() * 9; if (dist < (o.seat ? 5.5 : 9)) this.say(o.victim && !o.victim.bad ? 'thanks' : 'idle', 3); }
      if (o.touchy) { // 一直盯著他看,他會自己發火
        this.stare = dist < 2.8 ? this.stare + dt : 0; if (this.stare > 1.6 && this.stare - dt <= 1.6) this.say('stare', 2); if (this.stare > 4.2) this.rage();
      }
    }
    if (this.state === 'fly') {
      this.cell(FLY); pos.y += this.vel.y * dt; this.slide(this.vel.x * dt, this.vel.z * dt, fx); this.vel.y -= 12 * dt; this.vel.x *= 1 - dt * 1.6; this.vel.z *= 1 - dt * 1.6; if (o.seat) pos.x += (Math.sign(this.sx) * .25 - pos.x) * Math.min(1, dt * 6); me.rotation.z = Math.sin(t * 26) * .07;
      if (pos.y < 0) { pos.y = 0; fx.land(pos); this.st = 0; if (this.angry) { this.state = 'up'; } else { this.state = 'cry'; this.say(this.judged ? 'beat' : 'cry', 5.2); } }
    }
    if (this.state === 'up') { this.cell(this.st < .5 ? CRY : RAGE); me.position.x = 0; me.rotation.z = this.st > .5 ? Math.sin(t * 45) * .03 : 0; if (this.st > 1.1) this.rage(); }
    if (this.state === 'rage') { // 衝向玩家;丟東西的人會保持距離
      this.cell(RAGE); this.cd -= dt; this.slow -= dt; this.stun -= dt; this.slide(this.push.x * dt, this.push.z * dt, fx); this.push.multiplyScalar(1 - Math.min(1, dt * 7)); const hold = this.stun > 0 || this.wind > 0, away = !hold && (dist < 1.25 || this.cd > .35 && dist < 2.3), was = pos.x + pos.z; const far = o.throws && dist < 6.5 && dist > 2.2, sp = (far ? 0 : o.speed || 3.5) * (this.slow > 0 ? .25 : 1);
      if (away) { const b = dist < 1.25 ? 3.2 : 1.7; this.slide(-V.x * b * dt, -V.z * b * dt, fx); } // 打完退開,不會一直貼在臉上
      if (!hold && !away && dist > 1.6 && sp) { const nx = pos.x + V.x * sp * dt, nz = pos.z + V.z * sp * dt; const ox = pos.x, oz = pos.z, hop = this.stuck > .35, ok = (x, z) => fx.open(x, z, .2) && (hop || !fx.blocked(x, z, .2)); if (ok(nx, pos.z)) pos.x = nx; if (ok(pos.x, nz)) pos.z = nz;
        if (hop ? fx.blocked(pos.x, pos.z, .25) : Math.hypot(pos.x - ox, pos.z - oz) < sp * dt * .4) this.stuck += dt; else this.stuck = 0; // 被桌子、機車卡住就直接跳過去
        me.position.y = hop ? .75 + Math.sin(t * 9) * .1 : Math.abs(Math.sin(t * 9)) * .07; }
      if (Math.abs(pos.x + pos.z - was) > dt * .3 && !hold) { this.step = Math.sin(t * 11) * .85; me.position.y = Math.max(me.position.y, Math.abs(Math.sin(t * 11)) * .05); me.rotation.z = Math.sin(t * 11) * .035; }
      if (this.stun > 0) me.rotation.z = Math.sin(t * 30) * .04 * this.stun * 2;
      if (this.wind > 0) { // 先往後仰(看得到預備動作),再揮下去;這時退開或打他都躲得掉
        this.wind -= dt; this.lean = this.wind > .12 ? -.12 : .2; if (this.wind <= 0) { this.wind = 0; this.cd = 1.7; this.flinch(-1); if (dist < 2.15) fx.hurt(o.bite || 8, this); } }
      else if (this.cd <= 0 && this.stun <= 0 && dist < 1.85) { this.wind = .5; this.say('rage', 1.6); }
      else if (this.cd <= 0 && this.stun <= 0 && far) { this.cd = 2.1; fx.toss(at(70, 40).clone(), o.throws, this); }
      if (this.st > 14) { this.state = 'run'; this.st = 0; this.say('win', 3); }
    }
    if (this.state === 'cry') {
      this.cell(CRY); this.vel.multiplyScalar(1 - Math.min(1, dt * 7)); this.slide(this.vel.x * dt, this.vel.z * dt, fx);
      const s = Math.sin(t * 13); me.scale.set(1 - s * .012, 1 + s * .028, 1); me.rotation.z = Math.sin(t * 5) * .02;
      if (Math.random() < dt * 36) for (const q of [-1, 1]) { const e = at((o.eye || 144) + q * 9, o.eyeY || 140); fx.tear(e, new THREE.Vector3(rx * q * 1.1 + V.x * .4, 1.5, rz * q * 1.1 + V.z * .4)); }
      if (this.st > (o.seat ? 4.2 : 6.5)) { this.state = 'run'; this.st = 0; }
    }
    if (this.state === 'run' && o.seat) { this.poof(fx); this.sit(o.bad ? 'good' : 'idle'); this.poof(fx); }
    if (this.state === 'run') { // 往遠離玩家的方向跑;在巷子裡就往巷底跑
      const side = Math.abs(pos.x) > 6.6, d = side ? Math.sign(pos.x) : V.z > 0 ? -1 : 1, nx = pos.x + (side ? d * 5.5 * dt : 0), nz = pos.z + (side ? 0 : d * 5.5 * dt); stride(6, side ? -Math.sign(V.z) || 1 : d, .06);
      const ok = fx.open(nx, nz, .2) && (side || Math.abs(nz + 75) > .5); if (ok) { pos.x = nx; pos.z = nz; }
      if (this.st > 4 || !ok) { for (let i = 0; i < 14; i++) fx.smoke(V.set(pos.x + (Math.random() - .5) * .6, Math.random() * 1.7, pos.z), 1.6); this.state = 'gone'; this.st = 0; this.root.visible = false; this.si = (this.si || 0) + 1; } }
    if (this.state === 'gone' && this.st > 6) { const [x, z] = this.spot(); if (Math.hypot(x - eye.x, z - eye.z) > 13) this.reset(); }
    me.material.color.copy(DRY).lerp(WET, clamp(this.soak / this.need, 0, 1) * .7); if (this.state === 'fly' || this.state === 'cry') me.material.color.lerp(WET, .45); if (this.state === 'rage' && this.slow <= 0) me.material.color.lerp(MAD, this.wind > 0 ? .6 : .25); this.spring(dt);
  }
}
