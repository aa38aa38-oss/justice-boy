// 大結局的大集合:三關出現過的違規者,加上三位頭目,全部站上舞台替里長助陣
import * as THREE from 'three';
import { Person } from './people.js';
import { flatMat } from './gfx.js';
import { box, merge } from './geo.js';
import img1 from './img/boss.png';
import img2 from './img/boss2.png';
import img3 from './img/boss3.png';

const V = new THREE.Vector3(), rnd = (a) => (Math.random() - .5) * 2 * a, WALK = 1, RAGE = 5;
const CHEER = ['里長好!', '里長萬歲!', '又是那個噴水的!', '這次我們人多!', '凍蒜!凍蒜!', '打他!打他!', '我要報仇!', '上次的帳一起算!'];
const CHIEFS = [
  { img: img1, h: 2.05, eyeY: 114, speed: 3.4, throws: 'slipper', big: 1, bite: 7, lines: { rage: ['恁爸戒菸三天了!火氣很大!', '藍白拖,復刻版!'], beat: ['我真的戒…這次真的…'] } },
  { img: img2, h: 1.95, eyeY: 118, speed: 3.9, big: 1, bite: 7, lines: { rage: ['打架我也要插隊!', '借過!我先打的!'], beat: ['我排…我從最後面排…'] } },
  { img: img3, h: 2, eyeY: 122, speed: 3.2, throws: 'note', big: 1, bite: 7, noise: [0, 0, 'song'], lines: { rage: ['安可場來了——!', '這次有和聲!'], beat: ['我改唱搖籃曲…氣音的…'] } },
];

class Goon extends Person {
  constructor(scene, o, home) { super(scene, { ...o, gang: 1, path: null, walk: null, spots: null, bite: o.bite || 5, x: home[0], z: home[2] }); this.home = home; this.done = false; this.off(); }
  get need() { return this.o.big ? 18 : 9; }
  get left() { return !this.done; }
  off() { this.state = 'off'; this.root.visible = false; this.said = ''; }
  line() { if (this.done) return this.off(); this.reset(); this.pos.set(...this.home); this.state = 'cheer'; this.talk = 3 + Math.random() * 40; this.judged = false; this.mesh.rotation.z = 0; }
  leap() { this.state = 'leap'; this.st = 0; this.said = ''; this.from = this.pos.clone(); this.land = new THREE.Vector3(Math.max(-8, Math.min(8, this.home[0] + rnd(1))), 0, -81.4 + rnd(.8)); }
  update(dt, fx, eye) {
    if (this.state === 'off') return; const o = this.o;
    if (this.state === 'cheer' || this.state === 'leap') {
      this.t += dt; this.st += dt; this.sayT -= dt; if (this.sayT <= 0) this.said = ''; this.face(eye); const t = this.t, me = this.mesh; me.material.color.set(0xf4e6e6);
      if (this.state === 'cheer') { // 在台上跳、叫囂、繼續違規
        this.cell(Math.sin(t * .9 + this.home[0]) > -.2 ? RAGE : 0); me.position.y = Math.abs(Math.sin(t * 5 + this.home[0] * 2)) * .14;
        if (o.tip && Math.random() < dt * 3) fx.smoke(this.at(o.tip[0], o.tip[1]), .9); if (o.noise && Math.random() < dt * .9) fx.wave(this.at(144, 100), .6);
        if ((this.talk -= dt) < 0) { this.talk = 30 + Math.random() * 30; this.said = CHEER[Math.random() * CHEER.length | 0]; this.sayT = 2; }
      } else { const k = Math.min(1, this.st / .75); this.cell(WALK); this.pos.lerpVectors(this.from, this.land, k); this.pos.y += Math.sin(k * Math.PI) * 1.5; if (k >= 1) { for (let i = 0; i < 6; i++) fx.smoke(V.set(this.pos.x + rnd(.5), .1, this.pos.z), 1.5); this.rage(); } }
      return;
    }
    if (this.state === 'rage') this.st = Math.min(this.st, 5); // 有里長撐腰,不會自己跑掉
    if (this.state === 'cry' && this.st > 2.3) { for (let i = 0; i < 12; i++) fx.smoke(V.set(this.pos.x + rnd(.5), Math.random() * 1.6, this.pos.z), 1.7); this.off(); return; }
    super.update(dt, fx, eye);
  }
}

// 回傳四個大隊,依序跳下台
export function makeGang(scene, casts) { // casts:三關的人物表
  const bad = (c) => c.filter(o => o.bad), once = new Set(), uniq = (a) => a.filter(o => !once.has(o.img) && once.add(o.img));
  const smoke = uniq(bad(casts[0])), rude = uniq(bad(casts[1])), loud = uniq(bad(casts[2])), row = (n, i) => (i - (n - 1) / 2) * (15.2 / Math.max(6, n - 1));
  const back = [...loud.slice(0, 2), ...CHIEFS, ...loud.slice(2)], mk = (a, all, y, z) => a.map(o => new Goon(scene, o, [row(all.length, all.indexOf(o)), y, z]));
  const step = new THREE.Mesh(merge([box(16.4, .5, 1.4, 0x7a2f6a, 0, 1.4, -87), box(16.4, 1, 1.5, 0x5a2a78, 0, 1.65, -88.4), box(16.4, .07, .08, 0xffd23a, 0, 1.66, -86.3), box(16.4, .07, .08, 0xffd23a, 0, 2.16, -87.65)]), flatMat); step.visible = false; scene.add(step);
  const squads = [['抽菸大隊', mk(smoke, smoke, 1.2, -85.3)], ['插隊亂丟大隊', mk(rude, rude, 1.68, -86.9)], ['手機噪音大隊', mk(loud, back, 2.18, -88.2)], ['頭目復仇隊', mk(CHIEFS, back, 2.18, -88.2)]].map(([name, list]) => ({ name, list }));
  return { squads, all: squads.flatMap(s => s.list), step };
}
