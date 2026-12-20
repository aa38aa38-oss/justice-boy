// 三位頭目。共用:登場、走位、破綻(被重砲打)、倒地大哭
import * as THREE from 'three';
import { Person } from './people.js';
import { flatMat, glowMat, toon } from './gfx.js';
import { Batch, box, cyl, merge, plane } from './geo.js';
import img1 from './img/boss.png';
import img2 from './img/boss2.png';
import img3 from './img/boss3.png';
import img4 from './img/boss4.png';
import { textSign } from './city.js';
import { makeGang } from './gang.js';

const WALK = 1, CRY = 4, RAGE = 5, V = new THREE.Vector3(), rnd = (a) => (Math.random() - .5) * 2 * a;
const FLASH = new THREE.Color(0x6fb4ff), RED = new THREE.Color(0xff6a50);

class Boss extends Person {
  constructor(scene, o) { super(scene, { bad: 1, x: 0, z: 0, ...o }); this.hide(); }
  get alive() { return this.state === 'boss'; }
  get max() { return this.o.hp; }
  get round() { return Math.min(1, (this.max - this.hp) / (this.max / 2) | 0); } // 打掉一半血進入第二回合
  hide() { this.state = 'off'; this.root.visible = false; this.hp = this.max; this.shield = 1; }
  enter() { this.pos.set(this.o.x, 0, this.o.z); this.root.visible = true; this.state = 'pose'; this.hp = this.max; this.shield = 1; this.stun = 0; this.act = 'move'; this.at0 = 0; this.cd = 1.6; this.n = 0; this.flash = 0; this.said = ''; this.judged = false; this.took = 0; this.bite = 0; this.skid = 0; }
  fight() { this.state = 'boss'; this.go('move'); }
  go(a) { this.act = a; this.at0 = 0; this.n = 0; }
  down(line) { this.shield = 0; this.took = 0; this.go('stun'); this.stun = 5.2; this.say(line, 2.4); }
  recover() { this.go('shield'); this.say('shield', 2.2); }
  // 回傳 'block' 被擋、'wash' 有效果、'hit' 命中、'weak' 沒用、'down' 倒下
  take(kind, dir, fx) {
    if (this.state !== 'boss') return '';
    if (this.act !== 'stun') return this.guard(kind, dir, fx);
    if (kind !== 1) return 'weak';
    this.hp--; this.took++; this.flash = 1; this.vel.set(dir.x * 1.6, 0, dir.z * 1.6);
    if (this.hp <= 0) { this.judged = true; super.hit(dir.x, dir.z, 8, false); return 'down'; }
    if (this.took >= this.max / 2) this.recover();
    return 'hit';
  }
  update(dt, fx, eye) {
    if (this.state === 'off') return;
    if (this.state === 'fly' || this.state === 'cry') { if (this.state === 'cry') this.st = Math.min(this.st, 5); return super.update(dt, fx, eye); }
    this.t += dt; this.at0 += dt; this.sayT -= dt; if (this.sayT <= 0) this.said = ''; this.face(eye);
    const me = this.mesh, p = this.pos, t = this.t, go = (dx, dz) => { let hit = false; if (fx.arena(p.x + dx, p.z, .6)) p.x += dx; else hit = true; if (fx.arena(p.x, p.z + dz, .6)) p.z += dz; else hit = true; return hit; };
    this.bite -= dt; this.flash = Math.max(0, this.flash - dt * 4);
    if (this.state === 'pose') { this.cell(0); me.scale.y = 1 + Math.sin(t * 2) * .01; }
    else if (this.act === 'stun') {
      this.cell(CRY); me.rotation.z = Math.sin(t * 18) * .03; go(this.vel.x * dt, this.vel.z * dt); this.vel.multiplyScalar(1 - Math.min(1, dt * 6)); if ((this.stun -= dt) <= 0) this.recover();
    } else if (this.act === 'move') {
      const s = t * 2.4 % 2 | 0; this.cell(WALK + (s ? 5 : 0)); me.position.y = Math.abs(Math.sin(t * 2.4 * Math.PI)) * .03;
      const want = this.dist > 7.5 ? 1 : this.dist < 4.5 ? -.8 : 0, sp = (1.7 + this.round * .5) * dt, side = Math.sin(t * .55) > 0 ? 1 : -1;
      go((this.vx * want + this.rx * side * .8) * sp, (this.vz * want + this.rz * side * .8) * sp);
      if ((this.cd -= dt) <= 0) { const a = this.o.moves.filter(m => m !== this.last2), n = a[Math.random() * a.length | 0]; this.last2 = n; this.go(n); this.say(n, 2); if (n === 'charge' || n === 'ring') fx.warn(); }
    } else this.play(this.act, this.at0, this.round, dt, fx, go);
    if (this.state === 'boss' || this.state === 'pose') this.aura(dt, fx);
    me.material.color.set(0xf4e6e6); if (this.flash > 0) me.material.color.lerp(FLASH, this.flash); else if (this.act === 'charge') me.material.color.lerp(RED, .35);
  }
  // 直線衝撞:先抖動預告,再鎖定方向衝出去。回傳 true 表示撞到東西
  rush(a, k, dt, fx, go, speed) {
    const me = this.mesh, t = this.t, p = this.pos; this.cell(RAGE);
    if (a < .95) { me.position.x = Math.sin(t * 60) * .03; this.cx = this.vx; this.cz = this.vz; return false; }
    me.position.x = 0; me.position.y = Math.abs(Math.sin(t * 14)) * .12; const sp = speed * dt; if (Math.random() < dt * 40) fx.smoke(V.set(p.x, .15, p.z), 2);
    if (this.dist < 1.35 && this.bite <= 0) { this.bite = 1.2; fx.hurt(10, this); this.bumped = true; }
    return go(this.cx * sp, this.cz * sp) && a > 1.1;
  }
  aura() {} rest(cd) { this.cd = cd; this.go('move'); }
}

// ---------- 第一關 菸霸阿北:煙霧護身,先用水柱沖散 ----------
export class Boss1 extends Boss {
  constructor(scene) { super(scene, { img: img1, hp: 6, x: -3.6, z: -89, h: 2.2, eyeY: 114, moves: ['throw', 'bomb', 'charge'], lines: {
    throw: ['吃我的藍白拖!', '這雙跟我三十年了!', '拖鞋連發!'], bomb: ['請你抽菸啦!哈哈哈!', '菸蒂炸彈!', '遍地開花!'], charge: ['恁爸衝過去啦——!', '閃邊!不然撞飛你!'], shield: ['再點五根!', '呼——看你怎麼打!'],
    stun: ['咳咳咳!我的煙!', '咳…眼睛…睜不開…', '咳!菸都濕了!'], crash: ['哎唷!我的腰!', '誰把香爐放這裡!'], cry: ['我的菸…我的面子…嗚哇啊啊!'], beat: ['我的菸…我的面子…嗚哇啊啊!'] } }); }
  get status() { return this.act === 'stun' ? ['破綻!重砲轟他', 1] : ['煙霧護身:用水柱沖', 0]; }
  get tips() { return ['煙太濃!先用水柱沖散(Q)', '趁現在換重砲轟他!(Q)']; }
  guard(kind) { if (kind === 1) return 'block'; if (this.act !== 'shield') { this.shield -= 1 / 36; if (this.shield <= 0) this.down('stun'); } return 'wash'; }
  play(act, a, k, dt, fx, go) {
    const me = this.mesh, t = this.t;
    if (act === 'shield') { this.cell(0); this.shield = Math.min(1, this.shield + dt / 1.1); me.scale.setScalar(1 + Math.sin(t * 30) * .01); if (a > 1.2) this.rest(.8); }
    if (act === 'throw') { this.cell(RAGE); me.rotation.z = Math.sin(t * 16) * .05; if (a > .55 + this.n * .42 && this.n < 1 + k) { this.n++; fx.toss(this.at(70, 40).clone(), 'slipper', this); } if (a > 1.1 + k * .42) this.rest(1.7 - k * .35); }
    if (act === 'bomb') { this.cell(0); if (a > .5 && !this.n) { this.n = 1; for (let i = 0; i < 2 + k; i++) fx.toss(this.at(80, 88).clone(), 'butt', this, i ? 3.2 : 0); } if (a > 1.2) this.rest(1.6 - k * .3); }
    if (act === 'charge') { if (this.rush(a, k, dt, fx, go, 8.5 + k * 1.2)) { fx.crash(this.pos); this.shield = Math.max(0, this.shield - .5); if (this.shield <= 0) this.down('crash'); else { this.say('crash', 2); this.rest(1.5); } } else if (a > 2.5) this.rest(1.3); }
  }
  aura(dt, fx) { const sh = this.shield, p = this.pos; if (sh > 0 && Math.random() < dt * 70 * sh) { const q = Math.random() * 6.28, h = Math.random() * 1.9; fx.smoke(V.set(p.x + Math.cos(q) * .75, h + .1, p.z + Math.sin(q) * .75), 2.6 * sh + .6, new THREE.Vector3(-Math.sin(q) * .9 + rnd(.1), .35, Math.cos(q) * .9)); } }
}

// ---------- 第二關 插隊大媽:菜籃車擋水,等她衝撞失控 ----------
const SKID = 18;
export class Boss2 extends Boss {
  constructor(scene) { super(scene, { img: img2, hp: 6, x: 3, z: -78, h: 2, eyeY: 118, moves: ['charge', 'throw', 'cut', 'charge2'], lines: {
    charge: ['借過借過!我趕時間!', '讓開!菜籃車沒煞車喔!', '前面的閃邊啦——!'], charge2: ['再來一趟!', '我先來的啦——!'], throw: ['高麗菜一顆五十,送你!', '蘿蔔也拿去!', '吃菜啦!'], cut: ['欸那個我先問一下~', '我只買一樣而已啦!', '我跟他一起的!'],
    shield: ['年輕人不懂敬老!', '我插隊三十年沒輸過!', '菜籃車,擋!'], crash: ['哎唷喂呀!我的蘿蔔!', '誰把柱子種在這裡!'], slip: ['地板怎麼這麼滑——!', '煞不住了啦啊啊啊!'], cry: ['我排…我排就是了…嗚哇啊啊!'], beat: ['我排…我排就是了…嗚哇啊啊!'] } }); }
  get status() { return this.act === 'stun' ? ['破綻!重砲轟她', 1] : this.act.startsWith('charge') ? ['用水柱沖到她打滑', 0] : ['菜籃車護身', 0]; }
  get tips() { return ['菜籃車擋住了!等她衝撞失控', '趁現在換重砲轟她!(Q)']; }
  guard(kind) { if (kind === 1) return 'block'; if (this.act.startsWith('charge')) { this.shield = 1 - ++this.skid / SKID; if (this.skid >= SKID) { this.skid = 0; this.down('slip'); } } return 'wash'; }
  go(a) { super.go(a); if (a === 'move') { this.skid = 0; this.shield = 1; } this.bumped = false; this.root.visible = true; }
  play(act, a, k, dt, fx, go) {
    const me = this.mesh, t = this.t, p = this.pos;
    if (act === 'shield') { this.cell(0); this.shield = 1; this.skid = 0; if (a > .9) this.rest(.7); }
    if (act === 'charge' || act === 'charge2') { if (this.rush(a, k, dt, fx, go, 9 + k * 1.3)) { fx.crash(p); for (let i = 0; i < 4; i++) fx.junk('cabbage', V.set(p.x, 1, p.z).clone(), new THREE.Vector3(rnd(2.6), 2.4, rnd(2.6))); this.down('crash'); } else if (this.bumped && a > 1.4 || a > 3) this.rest(1.1); }
    if (act === 'throw') { this.cell(0); me.rotation.z = Math.sin(t * 14) * .04; if (a > .5 + this.n * .45 && this.n < 2 + k) { this.n++; fx.toss(this.at(150, 110).clone(), 'cabbage', this, this.n > 1 ? 1.4 : 0); } if (a > 1.5 + k * .4) this.rest(1.4 - k * .3); }
    if (act === 'cut') { // 一溜煙不見,突然插到你旁邊
      this.cell(a < .5 ? WALK : RAGE); if (a > .5 && !this.n) { this.n = 1; for (let i = 0; i < 16; i++) fx.smoke(V.set(p.x + rnd(.4), Math.random() * 1.8, p.z + rnd(.4)), 1.8); this.root.visible = false; }
      if (a > 1 && this.n === 1) { this.n = 2; const s = Math.random() < .5 ? 1 : -1; for (const q of [s, -s, 0]) { const x = p.x + this.vx * (this.dist - 1.9) + this.rx * q * 1.5, z = p.z + this.vz * (this.dist - 1.9) + this.rz * q * 1.5; if (fx.arena(x, z, .6)) { p.x = x; p.z = z; break; } } this.root.visible = true; for (let i = 0; i < 10; i++) fx.smoke(V.set(p.x + rnd(.4), Math.random() * 1.8, p.z + rnd(.4)), 1.6); }
      if (a > 1.65 && this.n === 2) { this.n = 3; if (this.dist < 2.2) fx.hurt(7, this, '被大媽擠開了!'); } if (a > 2.1) this.rest(1.3 - k * .3); }
  }
}

// ---------- 第三關 噪音天王:先打爆喇叭,麥克風回授會讓他自己暈 ----------
const SPK = [[[-7, -73], [7, -73]], [[-8.6, -80], [8.6, -80], [0, -70]]];
export class Boss3 extends Boss {
  constructor(scene) {
    super(scene, { img: img3, hp: 4, x: 0, z: -80, h: 2.1, eyeY: 122, moves: ['ring', 'note', 'ring2'], lines: {
      ring: ['啊~~~~~~♪', '聽我的真音——!', '這個音,全里都聽得到!'], ring2: ['副歌來了——!', '再高八度!'], note: ['音符送給你!', '點歌!點你!', '安可!安可!'], shield: ['備用喇叭!推出來!', '表演還沒結束!'],
      stun: ['回授!回授啦!我的耳朵!', '吱——!誰把喇叭弄壞的!'], cry: ['我只是…想要有人聽我唱歌…嗚嗚!'], beat: ['我只是…想要有人聽我唱歌…嗚嗚!'] } });
    const on = merge([0, 1].map(i => cyl(.36 - i * .1, .3 - i * .08, .06, i ? 0x9fe9ff : 0xff5fa2, 0, i ? 1.62 : .72, .46, Math.PI / 2, 0, 0, undefined, 20))), body = merge([box(1.15, 2.1, .85, 0x2b2350, 0, 1.12, 0), box(1.22, .1, .92, 0xffc53a, 0, 2.2, 0), box(1.22, .12, .92, 0x4b4470, 0, .06, 0), cyl(.46, .46, .05, 0x6a6393, 0, .72, .43, Math.PI / 2, 0, 0, undefined, 20), cyl(.34, .34, .05, 0x6a6393, 0, 1.62, .43, Math.PI / 2, 0, 0, undefined, 20)]);
    this.parts = [0, 1, 2].map(() => { const g = new THREE.Group(), c = new THREE.Mesh(on, glowMat), b = new THREE.Mesh(body, flatMat); b.castShadow = true; g.add(b, c); g.visible = false; scene.add(g); return { g, c, hp: 0, pos: g.position, r: .75, h: 2.3, fall: 0 }; });
  }
  get status() { return this.act === 'stun' ? ['破綻!重砲轟他', 1] : [`先打壞喇叭 剩 ${this.live} 台`, 0]; }
  get tips() { return ['喇叭還在響!先打壞喇叭', '趁現在換重砲轟他!(Q)']; }
  get live() { return this.parts ? this.parts.filter(q => q.hp > 0).length : 0; }
  hide() { super.hide(); if (this.parts) for (const q of this.parts) { q.g.visible = false; q.hp = 0; } }
  enter() { super.enter(); this.setup(); }
  setup() { const a = SPK[this.round]; this.parts.forEach((q, i) => { q.hp = a[i] ? 6 : 0; q.g.visible = !!a[i]; q.fall = 0; if (a[i]) { q.g.position.set(a[i][0], 0, a[i][1]); q.g.rotation.set(0, Math.atan2(-a[i][0], -62 - a[i][1]), 0); q.c.visible = true; } }); this.total = a.length * 6; this.shield = 1; }
  guard(kind) { return kind === 1 ? 'block' : 'wash'; }
  struck(q, kind, fx) { // 喇叭被打
    if (q.hp <= 0 || this.state !== 'boss') return; q.hp -= kind === 1 ? 2 : .14; q.shake = .25; this.shield = Math.max(0, this.parts.reduce((s, o) => s + Math.max(0, o.hp), 0) / this.total);
    if (q.hp <= 0) { q.hp = 0; q.c.visible = false; fx.boom(q.pos); if (!this.live) this.down('stun'); }
  }
  play(act, a, k, dt, fx) {
    const me = this.mesh, t = this.t;
    if (act === 'shield') { this.cell(RAGE); if (a > .7 && !this.n) { this.n = 1; this.setup(); for (const q of this.parts) if (q.hp) for (let i = 0; i < 12; i++) fx.smoke(V.set(q.pos.x + rnd(.7), Math.random() * 2, q.pos.z + rnd(.7)), 2); } if (a > 1.4) this.rest(1); }
    if (act === 'ring' || act === 'ring2') { this.cell(0); me.scale.setScalar(1 + Math.sin(t * 34) * .015); if (a > .8 + this.n * .95 && this.n < 1 + k) { this.n++; fx.ring(this.pos.x, this.pos.z); } if (a > 1.5 + k * .95) this.rest(1.6 - k * .3); }
    if (act === 'note') { this.cell(RAGE); me.rotation.z = Math.sin(t * 12) * .06; if (a > .5 + this.n * .4 && this.n < 2 + k) { this.n++; fx.toss(this.at(90, 60).clone(), 'note', this, this.n > 1 ? 1.5 : 0); } if (a > 1.4 + k * .4) this.rest(1.5 - k * .3); }
  }
  aura(dt, fx) { this.wv = (this.wv || 0) - dt; const beat = this.wv < 0; if (beat) this.wv = .55; for (const q of this.parts) { if (!q.g.visible) continue; q.shake = Math.max(0, (q.shake || 0) - dt); if (q.hp > 0) { q.g.rotation.x = q.shake ? Math.sin(this.t * 50) * .03 : 0; q.c.scale.setScalar(1 + (this.wv > .35 ? .02 : 0)); if (beat) fx.wave(V.set(q.pos.x + Math.sin(q.g.rotation.y) * .6, 1.5, q.pos.z + Math.cos(q.g.rotation.y) * .6), 1, 1.7); } else { q.fall = Math.min(1, q.fall + dt * 2.4); q.g.rotation.x = -1.45 * q.fall * q.fall; if (Math.random() < dt * 5) fx.smoke(V.set(q.pos.x, .6, q.pos.z), 1.6); } } }
}

// ---------- 大結局 里長:叫出三關所有違規者助陣;先洗掉金身,再打爛競選看板 ----------
const WAVES = [[0], [1, 2, 3]]; // 開場:抽菸大隊;剩一半血:其他所有人
const GOLD = new THREE.Color(0xffc21f);
export class Boss4 extends Boss {
  constructor(scene, casts) {
    super(scene, { img: img4, hp: 6, x: 0, z: -80, h: 2.25, eyeY: 120, moves: ['paper', 'butt', 'ring', 'charge'], lines: {
      paper: ['公文給你!慢慢看!', '這個要蓋三十個章!', '退件!退件!再退件!'], butt: ['這包菸算我請的!', '里民福利,人人有份!'], ring: ['各位親愛的里民——!', '大聲公,最大聲!', '里長廣播!里長廣播!'], charge: ['里長先過!不用排隊!', '借過!我跑攤啦!', '讓開!我要剪綵!'],
      call: ['好鄰居們!給我上!', '抽菸的先上!罰單我吃掉!'], call2: ['剩下的全部給我上!', '插隊的!吵鬧的!一起來!'], order: ['上啊!便當算我的!', '打贏的發獎金!', '不要怕水!'], alone: ['怎麼都跑光了?!', '一群沒用的…我自己來!'],
      shield: ['看板!把我的看板推出來!', '民調我第一名啦!'], gold: ['我有金身護體啦!', '面子!我還有面子!'], stun: ['我的金身!掉漆了!', '面子…我的面子啊!'], crash: ['哎唷!這誰放的!…喔,我放的。', '我的腰!叫救護車!插隊叫!'], cry: ['我辭職!我辭職就是了!嗚哇啊啊!'], beat: ['我辭職!我辭職就是了!嗚哇啊啊!'] } });
    this.ghost = true; this.crew = makeGang(scene, casts); this.gang = this.crew.all; this.parts = ['拜託', '支持', '凍蒜'].map((s, i) => {
      const g = new THREE.Group(), K = new Batch(), m = textSign(s, 110, 170, ['#c81e3a', '#1f58c8', '#0f7c50'][i], '#ffe36a', { v: 1, bw: 5 });
      K.add(flatMat, box(1.16, 1.76, .1, 0xffc53a, 0, 1.3, 0), box(.09, .5, .09, 0x5a5080, 0, .22, 0), box(.8, .08, .5, 0x3a3364, 0, .04, 0)); K.add(m, plane(1.04, 1.64, 0, 1.3, .07), plane(1.04, 1.64, 0, 1.3, -.07, 0, Math.PI)); K.build(g); g.visible = false; scene.add(g);
      return { g, hp: 0, pos: g.position, r: .62, h: 2.3, fall: 0 };
    });
  }
  get live() { return this.parts ? this.parts.filter(q => q.hp > 0).length : 0; }
  get squad() { return this.calls ? WAVES[this.calls - 1].flatMap(i => this.crew.squads[i].list) : []; }
  get foes() { return this.squad.filter(p => p.left).length; }
  get status() { return this.act === 'crowd' ? [`${this.squadName || '違規大隊'} 還有 ${this.foes} 人`, 0] : this.act === 'stun' ? ['破綻!重砲轟他', 1] : this.round ? [`打爛競選看板 剩 ${this.live} 面`, 0] : ['金身護體:用水柱洗掉', 0]; }
  get tips() { return this.act === 'crowd' ? ['他有人擋著!先制裁跳下台的人', ''] : this.round ? ['看板擋住了!先把看板打爛', '趁現在換重砲轟他!(Q)'] : ['金身太厚!先用水柱洗掉(Q)', '趁現在換重砲轟他!(Q)']; }
  hide() { super.hide(); this.calls = 0; for (const q of this.parts || []) { q.g.visible = false; q.hp = 0; } if (this.crew) { this.crew.step.visible = false; for (const p of this.gang) p.off(); } }
  fresh() { for (const p of this.gang) p.done = false; } // 重打里長時,制裁過的人不會再來
  enter() { this.hide(); super.enter(); this.spin = 0; this.ram = 0; this.crew.step.visible = true; for (const p of this.gang) p.line(); }
  fight() { this.state = 'boss'; this.summon(); }
  summon() { this.calls++; this.squadName = ''; this.next = 1.2; this.toss = 4; this.shield = 1; this.went = new Set(); if (!this.foes) return this.calls === 2 ? this.go('shield') : this.go('move'); this.go('crowd'); this.say(this.calls === 1 ? 'call' : 'call2', 2.6); }
  // 一次最多三、四個人圍上來,倒一個補一個
  crowd(dt, fx, go) {
    const p = this.pos, me = this.mesh, t = this.t, dx = -p.x, dz = -82.6 - p.z, d = Math.hypot(dx, dz), list = this.squad, left = list.filter(g => g.left);
    if (d > .3) { const s = t * 3 % 2 | 0; this.cell(WALK + (s ? 5 : 0)); go(dx / d * 3.4 * dt, dz / d * 3.4 * dt); } else { this.cell(Math.sin(t * 1.3) > .2 ? RAGE : 0); me.position.y = Math.abs(Math.sin(t * 6)) * .05; }
    this.shield = left.length / list.length; this.next -= dt; this.toss -= dt;
    const on = list.filter(g => g.state === 'leap' || g.state === 'rage').length, up = list.find(g => g.state === 'cheer');
    if (up && this.next < 0 && on < (this.calls === 1 ? 3 : 4)) { this.next = .7; const s = this.crew.squads.find(q => q.list.includes(up)); if (s.name !== this.squadName) { this.squadName = s.name; fx.shout(`${s.name} 上場!`); } up.leap(); }
    if (this.toss < 0) { this.toss = 5; this.say('order', 2); fx.toss(this.at(80, 60).clone(), 'paper', this, .6); }
    if (!left.length) { this.shield = 1; this.say('alone', 2.6); if (this.calls === 2) this.go('shield'); else this.rest(1.4); }
  }
  recover() { if (this.round && this.calls < 2) return this.summon(); this.go('shield'); this.say(this.round ? 'shield' : 'gold', 2.2); }
  guard(kind) { if (kind === 1 || this.round || this.act === 'crowd') return 'block'; if (this.act !== 'shield') { this.shield -= 1 / 34; if (this.shield <= 0) this.down('stun'); } return 'wash'; }
  struck(q, kind, fx) { // 競選看板被打
    if (q.hp <= 0 || this.state !== 'boss') return; q.hp -= kind === 1 ? 2 : .16; q.shake = .25; this.shield = Math.max(0, this.parts.reduce((s, o) => s + Math.max(0, o.hp), 0) / 12);
    if (q.hp <= 0) { q.hp = 0; fx.boom(q.pos); if (!this.live && this.act !== 'stun') this.down('stun'); }
  }
  play(act, a, k, dt, fx, go) {
    const me = this.mesh, t = this.t;
    if (act === 'crowd') return this.crowd(dt, fx, go);
    if (act === 'shield') {
      this.cell(0); me.scale.setScalar(1 + Math.sin(t * 30) * .01);
      if (!k) this.shield = Math.min(1, this.shield + dt / 1.1);
      else if (a > .6 && !this.n) { this.n = 1; this.shield = 1; for (const q of this.parts) { q.hp = 4; q.fall = 0; q.g.visible = true; for (let i = 0; i < 8; i++) fx.smoke(V.set(this.pos.x + rnd(1.8), Math.random() * 2, this.pos.z + rnd(1.8)), 2); } }
      if (a > 1.3) this.rest(.9);
    }
    if (act === 'paper') { this.cell(RAGE); me.rotation.z = Math.sin(t * 16) * .05; if (a > .5 + this.n * .38 && this.n < 2 + k) { this.n++; fx.toss(this.at(80, 60).clone(), 'paper', this, this.n > 1 ? 1.4 : 0); } if (a > 1.4 + k * .4) this.rest(1.5 - k * .3); }
    if (act === 'butt') { this.cell(0); if (a > .5 && !this.n) { this.n = 1; for (let i = 0; i < 2 + k; i++) fx.toss(this.at(80, 88).clone(), 'butt', this, i ? 3.2 : 0); } if (a > 1.2) this.rest(1.5 - k * .3); }
    if (act === 'ring') { this.cell(0); me.scale.setScalar(1 + Math.sin(t * 34) * .015); if (a > .8 + this.n * .95 && this.n < 1 + k) { this.n++; fx.ring(this.pos.x, this.pos.z); } if (a > 1.5 + k * .95) this.rest(1.6 - k * .3); }
    if (act === 'charge') {
      if (this.rush(a, k, dt, fx, go, 8.6 + k)) { fx.crash(this.pos); if (!k) this.shield = Math.max(0, this.shield - .5); if (this.shield <= 0) this.down('crash'); else { this.say('crash', 2); this.rest(1.6); } } else if (a > 2.4) this.rest(1.3);
    }
  }
  update(dt, fx, eye) {
    super.update(dt, fx, eye); if (this.state === 'off') return; for (const g of this.gang) g.update(dt, fx, eye); const p = this.pos; this.spin += dt * 1.25; this.ram -= dt;
    if (this.state === 'pose' || !this.round && this.state === 'boss' && this.act !== 'stun' && this.act !== 'charge') this.mesh.material.color.lerp(GOLD, .62 * Math.max(0, this.shield));
    this.parts.forEach((q, i) => {
      if (!q.g.visible) return; const a = this.spin + i * 2.094;
      if (q.hp > 0 && this.state === 'boss') { // 繞著里長轉
        q.pos.set(p.x + Math.cos(a) * 1.9, 0, p.z + Math.sin(a) * 1.9); q.shake = Math.max(0, (q.shake || 0) - dt); q.g.rotation.set(0, Math.PI / 2 - a, q.shake ? Math.sin(this.t * 50) * .06 : 0);
        if (this.ram <= 0 && Math.hypot(q.pos.x - eye.x, q.pos.z - eye.z) < .8) { this.ram = 1.4; fx.hurt(5, this, '被看板搧到!'); }
      } else { q.fall = Math.min(1, q.fall + dt * 2.6); q.g.rotation.x = -1.5 * q.fall * q.fall; }
    });
  }
  aura(dt, fx) { if (!this.round && this.shield > 0 && Math.random() < dt * 55 * this.shield) { const q = Math.random() * 6.28; fx.gold(V.set(this.pos.x + Math.cos(q) * .7, .1 + Math.random() * 1.9, this.pos.z + Math.sin(q) * .7)); } }
}
