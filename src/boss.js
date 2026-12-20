// 第一關頭目:菸霸阿北。煙霧護身時重砲打不動,要先用強力水柱沖散
import * as THREE from 'three';
import { Person } from './people.js';
import img from './img/boss.png';

const WALK = 1, CRY = 4, RAGE = 5, HP = 12, V = new THREE.Vector3(), rnd = (a) => (Math.random() - .5) * 2 * a;
const LINES = {
  throw: ['吃我的藍白拖!', '這雙跟我三十年了!', '拖鞋連發!'],
  bomb: ['請你抽菸啦!哈哈哈!', '菸蒂炸彈!', '遍地開花!'],
  charge: ['恁爸衝過去啦——!', '閃邊!不然撞飛你!'],
  shield: ['再點五根!', '呼——看你怎麼打!'],
  stun: ['咳咳咳!我的煙!', '咳…眼睛…睜不開…', '咳!菸都濕了!'],
  crash: ['哎唷!我的腰!', '誰把香爐放這裡!'],
  idle: ['來啊,里幹事'], cry: ['我的菸…我的面子…嗚哇啊啊!'], beat: ['我的菸…我的面子…嗚哇啊啊!'],
};

export class Boss extends Person {
  constructor(scene) { super(scene, { img, x: 0, z: -91, h: 2.2, bad: 1, eyeY: 114, lines: LINES }); this.hide(); }
  get alive() { return this.state === 'boss'; }
  get max() { return HP; }
  get round() { return Math.min(2, (HP - this.hp) / 3 | 0); }
  hide() { this.state = 'off'; this.root.visible = false; this.hp = HP; this.shield = 1; }
  enter() { this.pos.set(-3.6, 0, -89); this.root.visible = true; this.state = 'pose'; this.hp = HP; this.shield = 1; this.stun = 0; this.act = 'move'; this.at0 = 0; this.cd = 1.6; this.n = 0; this.flash = 0; this.said = ''; this.judged = false; this.took = 0; this.bite = 0; }
  fight() { this.state = 'boss'; this.go('move'); }
  go(a) { this.act = a; this.at0 = 0; this.n = 0; }

  // 回傳 'smoke' 被煙擋、'wash' 沖煙、'hit' 命中、'weak' 沒用、'down' 倒下
  take(kind, dir, fx) {
    if (this.state !== 'boss') return '';
    if (this.act === 'stun') {
      if (kind !== 1) return 'weak';
      this.hp--; this.took++; this.flash = 1; this.vel.set(dir.x * 1.6, 0, dir.z * 1.6);
      if (this.hp <= 0) { this.judged = true; super.hit(dir.x, dir.z, 8, false); return 'down'; }
      if (this.took >= 3) { this.go('shield'); this.say('shield', 2.2); }
      return 'hit';
    }
    if (kind === 1) return 'smoke';
    if (this.act === 'shield') return 'wash';
    this.shield -= 1 / (44 + this.round * 8); if (this.shield <= 0) this.down('stun'); return 'wash';
  }
  down(line) { this.shield = 0; this.took = 0; this.go('stun'); this.stun = 4.6 - this.round * .4; this.say(line, 2.4); }

  update(dt, fx, eye) {
    if (this.state === 'off') return;
    if (this.state === 'fly' || this.state === 'cry') { if (this.state === 'cry') this.st = Math.min(this.st, 5); return super.update(dt, fx, eye); }
    this.t += dt; this.at0 += dt; this.sayT -= dt; if (this.sayT <= 0) this.said = ''; this.face(eye);
    const me = this.mesh, p = this.pos, t = this.t, a = this.at0, k = this.round, go = (dx, dz) => { let hit = false; if (fx.arena(p.x + dx, p.z, .6)) p.x += dx; else hit = true; if (fx.arena(p.x, p.z + dz, .6)) p.z += dz; else hit = true; return hit; };
    this.bite -= dt; this.flash = Math.max(0, this.flash - dt * 4);
    if (this.state === 'pose') { this.cell(0); me.scale.y = 1 + Math.sin(t * 2) * .01; }
    else if (this.act === 'stun') {
      this.cell(CRY); me.rotation.z = Math.sin(t * 18) * .03; go(this.vel.x * dt, this.vel.z * dt); this.vel.multiplyScalar(1 - Math.min(1, dt * 6));
      if ((this.stun -= dt) <= 0) { this.go('shield'); this.say('shield', 2.2); }
    } else if (this.act === 'shield') { // 重新點菸
      this.cell(0); this.shield = Math.min(1, this.shield + dt / 1.1); me.scale.setScalar(1 + Math.sin(t * 30) * .01); if (a > 1.2) { this.cd = .8; this.go('move'); }
    } else if (this.act === 'move') {
      const s = t * 2.4 % 2 | 0; this.cell(WALK + (s ? 5 : 0)); me.position.y = Math.abs(Math.sin(t * 2.4 * Math.PI)) * .03;
      const want = this.dist > 7.5 ? 1 : this.dist < 4.5 ? -.8 : 0, sp = (1.7 + k * .5) * dt, side = Math.sin(t * .55) > 0 ? 1 : -1;
      go((this.vx * want + this.rx * side * .8) * sp, (this.vz * want + this.rz * side * .8) * sp);
      if ((this.cd -= dt) <= 0) { const r = Math.random(), n = this.last2 === 'charge' ? (r < .5 ? 'throw' : 'bomb') : r < .4 ? 'throw' : r < .7 ? 'bomb' : 'charge'; this.last2 = n; this.go(n); this.say(n, 2); if (n === 'charge') fx.warn(); }
    } else if (this.act === 'throw') {
      this.cell(RAGE); me.rotation.z = Math.sin(t * 16) * .05; if (a > .55 + this.n * .42 && this.n < 1 + k) { this.n++; fx.toss(this.at(70, 40).clone(), 'slipper', this); } if (a > 1.1 + k * .42) { this.cd = 1.7 - k * .35; this.go('move'); }
    } else if (this.act === 'bomb') {
      this.cell(0); if (a > .5 && !this.n) { this.n = 1; for (let i = 0; i < 2 + k; i++) fx.toss(this.at(80, 88).clone(), 'butt', this, i ? 3.2 : 0); } if (a > 1.2) { this.cd = 1.6 - k * .3; this.go('move'); }
    } else if (this.act === 'charge') {
      this.cell(RAGE); if (a < .95) { me.position.x = Math.sin(t * 60) * .03; this.cx = this.vx; this.cz = this.vz; } else {
        me.position.x = 0; me.position.y = Math.abs(Math.sin(t * 14)) * .12; const sp = (8.5 + k * 1.2) * dt; if (Math.random() < dt * 40) fx.smoke(V.set(p.x, .15, p.z), 2);
        if (this.dist < 1.35 && this.bite <= 0) { this.bite = 1.2; fx.hurt(12, this); }
        if (go(this.cx * sp, this.cz * sp) && a > 1.1) { fx.crash(p); this.shield = Math.max(0, this.shield - .5); if (this.shield <= 0) this.down('crash'); else { this.cd = 1.5; this.say('crash', 2); this.go('move'); } } else if (a > 2.5) { this.cd = 1.3; this.go('move'); } }
    }
    // 煙霧護罩
    const sh = this.shield; if (sh > 0 && Math.random() < dt * 70 * sh) { const q = Math.random() * 6.28, h = Math.random() * 1.9; fx.smoke(V.set(p.x + Math.cos(q) * .75, h + .1, p.z + Math.sin(q) * .75), 2.6 * sh + .6, new THREE.Vector3(-Math.sin(q) * .9 + rnd(.1), .35, Math.cos(q) * .9)); }
    me.material.color.set(0xf4e6e6); if (this.flash > 0) me.material.color.lerp(V2, this.flash); else if (this.act === 'charge') me.material.color.lerp(RED, .35);
  }
}
const V2 = new THREE.Color(0x6fb4ff), RED = new THREE.Color(0xff6a50);
