// 大結局的大集合:三關出現過的違規者加上三位頭目,在廣場四周各自違規。
// 他們不會攻擊主角;被制裁後跪下反省,再自己離開。全部解決才能打里長
import * as THREE from 'three';
import { Person } from './people.js';
import { flatMat } from './gfx.js';
import { Batch, box, cyl, plane } from './geo.js';
import { textSign } from './city.js';
import img1 from './img/boss.png';
import img2 from './img/boss2.png';
import img3 from './img/boss3.png';

const V = new THREE.Vector3(), rnd = (a) => (Math.random() - .5) * 2 * a, WALK = 1;
// 站的位置、反省的話(順序和人物表一樣)
const SMOKE = [[-5.6, -65.6, '我阿公也叫我戒…我今天就戒…'], [-10.8, -67, '邊走邊抽害大家吸二手菸,對不起'], [-8.4, -72.6, '禁菸牌我看得懂啦…我錯了'], [-11.3, -71.4, '菸蒂我撿…整條路的我都撿…'], [-11, -76.2, '拿菸的手不該煮麵,我去洗手'], [-8, -80, '電子煙也是煙…我拿去回收'], [-11.2, -80.6, '菸蒂丟機車堆會失火…我不敢了']];
const CUT = [[9.2, -69.2, '時間是大家的…我去排最後面'], [9.3, -70.9, '我入境隨俗,乖乖排隊'], [9.2, -72.6, '練肌肉,也要練禮貌'], [5.6, -72.8, '垃圾桶就在旁邊…是我懶'], [11, -77.2, '杯子是我丟的,我承認,我撿'], [6.8, -80.8, '鐵罐會害人滑倒…我拿去回收']];
const LOUD = [[2.4, -74.6, '我去買耳機…短劇自己看就好'], [-2.6, -76.4, '我的業績,大家不想知道…對不起'], [7.2, -65.4, '音效關掉,隊友也不罵了']];
const CHIEFS = [
  { img: img1, h: 2.05, eyeY: 114, big: 1, tip: [80, 88], puff: 1, fat: 1.6, litter: [80, 100], why: '', lines: { idle: ['里長說這裡可以抽!', '戒三天了…再一根就好', '呼~自由的空氣'], drop: ['丟地上,里長會處理'] }, at: [-6.8, -75.4, '說好要戒的…這次我真的戒了'] },
  { img: img2, h: 1.95, eyeY: 118, big: 1, lines: { idle: ['便當我先拿!', '我只拿十個而已啦', '排隊?我幫里長拉票的欸'] }, at: [9.3, -67.4, '排隊很好,大家都拿得到便當'] },
  { img: img3, h: 2, eyeY: 122, big: 1, noise: [70, 60, 'song', .9], lines: { idle: ['安可場,免費的!', '啤~酒~肚~♪', '里長說這叫藝文活動!'] }, at: [2.4, -81, '我改唱搖籃曲…小小聲的那種'] },
];

class Goon extends Person {
  constructor(scene, o, [x, z, sorry], cut) { super(scene, { ...o, gang: 1, cut, path: null, walk: null, spots: null, touchy: 0, bad: 1, q: 0, x, z }); this.sorry = sorry; this.done = false; this.off(); }
  get need() { return this.o.big ? 18 : 9; }
  get left() { return !this.done; }
  get cutting() { return !!this.o.cut && this.state === 'idle'; }
  off() { this.state = 'off'; this.root.visible = false; this.said = ''; }
  line() { if (this.done) return this.off(); this.reset(); this.talk = 2 + Math.random() * 12; this.mesh.rotation.z = 0; }
  say(kind, t) { if (kind === 'cry' || kind === 'beat') { this.said = this.sorry; this.sayT = 9; } else super.say(kind, t); }
  update(dt, fx, eye) {
    if (this.state === 'off') return;
    if (this.state === 'cry' && this.st > 3.6) { this.state = 'leave'; this.st = 0; this.said = '對不起,我改!'; this.sayT = 3; }
    if (this.state === 'leave') { // 反省完,往場外走,不再回來
      this.t += dt; this.st += dt; this.lean = 0; this.step = Math.sin(this.t * 2.6 * Math.PI) * .42; this.spring(dt); this.face(eye); const s = this.t * 2.6 % 2 | 0, me = this.mesh; this.cell(WALK + (s ? 5 : 0)); me.rotation.z = 0; me.position.y = Math.abs(Math.sin(this.t * 2.6 * Math.PI)) * .03; me.material.color.set(0xd4dcf4); this.slide((this.pos.x < 0 ? -1 : 1) * 1.7 * dt, 0, fx);
      if (this.st > 1.8) { for (let i = 0; i < 10; i++) fx.smoke(V.set(this.pos.x + rnd(.5), Math.random() * 1.6, this.pos.z), 1.5); this.off(); } return;
    }
    super.update(dt, fx, eye);
    if (this.cutting) { this.mesh.rotation.z = Math.sin(this.t * 15 + this.o.z * 3) * .025; this.mesh.position.x = Math.sin(this.t * 3.1 + this.o.z * 2) * .16; } else this.mesh.position.x = 0; // 擠來擠去搶便當
  }
}

// casts:三關的人物表
export function makeGang(scene, casts) {
  const once = new Set(), uniq = (a) => a.filter(o => o.bad && !once.has(o.img) && once.add(o.img)), mk = (a, at) => a.map((o, i) => new Goon(scene, o, at[i], o.type === 'cut'));
  const list = [...mk(uniq(casts[0]), SMOKE), ...mk(uniq(casts[1]), CUT), ...mk(uniq(casts[2]), LOUD), ...CHIEFS.map((o, i) => new Goon(scene, o, o.at, i === 1))];
  // 里長的免費便當攤:插隊的人全擠在這裡
  const stand = new THREE.Group(), K = new Batch(); K.add(flatMat, box(1.1, .9, 4.6, 0xc81e3a, 11.2, .45, -70), box(1.3, .08, 4.8, 0xffe07a, 11.2, .94, -70), ...[-71.9, -68.1].map(z => cyl(.05, .05, 2.6, 0x8f98c0, 11.5, 1.3, z)));
  for (let i = 0; i < 6; i++) for (let k = 0; k < 1 + i % 3; k++) K.add(flatMat, box(.62, .14, .5, k % 2 ? 0xfff4e4 : 0xd8a86a, 11.1, 1.06 + k * .16, -71.7 + i * .68));
  K.add(textSign('里長請吃便當', 260, 60, '#c01f48', '#ffe36a', { bw: 4 }), plane(4.4, 1, 11.35, 2.7, -70, 0, -Math.PI / 2)); K.build(stand); stand.visible = false; scene.add(stand);
  return { list, stand };
}
