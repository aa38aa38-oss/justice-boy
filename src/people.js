// 路人:Gemini 繪製的立繪紙片,永遠面向玩家;會閒聊、走動、被打飛、跪哭、發火還手
import * as THREE from 'three';
import { tag, newId } from './geo.js';
import uncle from './img/uncle.png';
import office from './img/office.png';
import punk from './img/punk.png';
import worker from './img/worker.png';
import lolli from './img/lolli.png';
import grandma from './img/grandma.png';
import tea from './img/tea.png';
import phone from './img/phone.png';

const CELL = 288, FOOT = 14, TALL = 236, SUN = Math.atan2(-17, 24); // 與 tools/sprites.py 相同
const IDLE = 0, WALK = 1, BACK = 2, FLY = 3, CRY = 4, RAGE = 5;
const DRY = new THREE.Color(0xf4e6e6), WET = new THREE.Color(0x9fc0f4), MAD = new THREE.Color(0xffb0a0);
const V = new THREE.Vector3(), W = new THREE.Vector3(), clamp = THREE.MathUtils.clamp;

function spriteMat(tex, shadow) {
  const m = new THREE.MeshBasicMaterial({ map: tex, alphaTest: .5, side: THREE.DoubleSide, colorWrite: !shadow, depthWrite: !shadow });
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute float aId; varying float vId; varying float vDist;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vId=aId; vDist=-mvPosition.z;');
    s.fragmentShader = 'layout(location = 1) out highp vec4 gInfo; varying float vId; varying float vDist;\n' + s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gInfo=vec4(0.,0.,vId,vDist);');
  };
  m.customProgramCacheKey = () => 'sprite'; return m;
}

export class Person {
  constructor(scene, o) {
    this.o = o; this.t = Math.random() * 9; this.H = o.h || 1.72; this.m = this.H / TALL; this.vel = new THREE.Vector3(); this.last = {};
    const img = this.img = new Image(), tex = this.tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4;
    img.onload = () => { tex.needsUpdate = true; }; img.src = o.img;
    const s = CELL * this.m, g = this.geo = tag(new THREE.PlaneGeometry(s, s).translate(0, s / 2 - FOOT * this.m, 0), 0xffffff, newId()); this.uv0 = g.attributes.uv.array.slice();
    this.root = new THREE.Group(); this.mesh = new THREE.Mesh(g, spriteMat(tex)); this.mesh.rotation.order = 'YXZ';
    this.shade = new THREE.Mesh(g, spriteMat(tex, true)); this.shade.castShadow = true; this.shade.rotation.y = SUN;
    this.root.add(this.mesh, this.shade); scene.add(this.root); this.talk = 3 + Math.random() * 10; this.cell(IDLE); this.reset();
  }
  cell(i) { if (this.f === i) return; this.f = i; const a = this.geo.attributes.uv; for (let k = 0; k < a.count; k++) a.setXY(k, (this.uv0[k * 2] + i % 4) / 4, (this.uv0[k * 2 + 1] + 1 - (i >> 2)) / 2); a.needsUpdate = true; }
  reset() {
    const o = this.o; this.root.position.set(o.x, 0, o.z); this.root.visible = true; this.state = o.walk ? 'walk' : 'idle';
    this.soak = 0; this.st = 0; this.dirZ = o.walk ? (o.walk[1] > o.z ? 1 : -1) : 0; this.said = ''; this.sayT = 0; this.angry = false; this.stare = 0; this.slow = 0; this.cd = 0; this.stuck = 0; this.judged = false;
  }
  get pos() { return this.root.position; }
  get alive() { return this.state === 'idle' || this.state === 'walk' || this.state === 'rage'; }
  get need() { return this.state === 'rage' ? 18 : 9; }
  get headY() { return this.state === 'cry' ? this.H * .68 : this.H; }
  // 同一個人不會連續講同一句
  say(kind, t = 3) { const a = this.o.lines[kind]; if (!a) return; let i = Math.random() * a.length | 0; if (a.length > 1 && i === this.last[kind]) i = (i + 1) % a.length; this.last[kind] = i; this.said = a[i]; this.sayT = t; }

  hit(dx, dz, power, angry) { this.state = 'fly'; this.st = 0; this.soak = 0; this.angry = angry; this.vel.set(dx * power * (angry ? .6 : 1), angry ? 1.8 : 2.8, dz * power * (angry ? .6 : 1)); this.said = ''; this.sayT = 0; }
  rage() { this.state = 'rage'; this.st = 0; this.soak = 0; this.cd = .9; this.say('rage', 2.6); }

  update(dt, fx, eye) {
    this.t += dt; this.st += dt; this.sayT -= dt; if (this.sayT <= 0) this.said = '';
    const t = this.t, o = this.o, pos = this.pos, me = this.mesh; V.subVectors(eye, pos).setY(0); const dist = V.length();
    const yaw = Math.atan2(V.x, V.z), rx = Math.cos(yaw), rz = -Math.sin(yaw); me.rotation.set(0, yaw, 0); me.position.y = 0; me.scale.set(1, 1, 1); V.divideScalar(dist || 1);
    const at = (px, py) => W.set(pos.x + rx * (px - CELL / 2) * this.m, pos.y + (CELL - FOOT - py) * this.m, pos.z + rz * (px - CELL / 2) * this.m).addScaledVector(V, .03);
    const stride = (hz, dz, bob = .022) => { const s = t * hz % 2 | 0, back = dz * V.z < 0; this.cell((back ? BACK : WALK) + (s ? 5 : 0)); me.position.y = Math.abs(Math.sin(t * hz * Math.PI)) * bob; };

    if (this.state === 'walk') {
      pos.z += this.dirZ * 1.15 * dt; const [a, b] = o.walk; if (pos.z > Math.max(a, b)) this.dirZ = -1; if (pos.z < Math.min(a, b)) this.dirZ = 1; stride(2.1, this.dirZ);
    }
    if (this.state === 'idle') { this.cell(IDLE); me.scale.y = 1 + Math.sin(t * 1.7) * .006; }
    if (this.state === 'idle' || this.state === 'walk') {
      const back = this.f === BACK || this.f === BACK + 5, tip = o.tip;
      if (tip && !back && Math.random() < dt * 8) fx.smoke(at(tip[0], tip[1]), o.img === grandma ? .4 : .75, new THREE.Vector3(rx * (tip[0] < 144 ? -.15 : .15), .45, 0));
      if (o.puff && !back && t * .28 % 1 < .13 && Math.random() < dt * 26) fx.smoke(at(152, 100), .9, new THREE.Vector3(rx * .9 + V.x * .3, .25, rz * .9 + V.z * .3));
      if ((this.talk -= dt) < 0) { this.talk = 8 + Math.random() * 9; if (dist < 9) this.say('idle', 3); }
      if (o.touchy) { // 一直盯著他看,他會自己發火
        this.stare = dist < 2.8 ? this.stare + dt : 0; if (this.stare > 1.6 && this.stare - dt <= 1.6) this.say('stare', 2); if (this.stare > 4.2) this.rage();
      }
    }
    if (this.state === 'fly') {
      this.cell(FLY); pos.addScaledVector(this.vel, dt); this.vel.y -= 12 * dt; this.vel.x *= 1 - dt * 1.6; this.vel.z *= 1 - dt * 1.6; pos.x = clamp(pos.x, -3.9, 3.9); me.rotation.z = Math.sin(t * 26) * .07;
      if (pos.y < 0) { pos.y = 0; fx.land(pos); this.st = 0; if (this.angry) { this.state = 'up'; } else { this.state = 'cry'; this.say(this.judged ? 'beat' : 'cry', 5.2); } }
    }
    if (this.state === 'up') { this.cell(this.st < .5 ? CRY : RAGE); me.position.x = 0; me.rotation.z = this.st > .5 ? Math.sin(t * 45) * .03 : 0; if (this.st > 1.1) this.rage(); }
    if (this.state === 'rage') { // 衝向玩家;丟東西的人會保持距離
      this.cell(RAGE); this.cd -= dt; this.slow -= dt; const far = o.throws && dist < 6.5 && dist > 2.2, sp = (far ? 0 : o.speed || 3.5) * (this.slow > 0 ? .25 : 1);
      if (dist > 1.05 && sp) { const nx = clamp(pos.x + V.x * sp * dt, -5.2, 5.2), nz = pos.z + V.z * sp * dt; const ox = pos.x, oz = pos.z, hop = this.stuck > .35; if (hop || !fx.blocked(nx, pos.z, .2)) pos.x = nx; if (hop || !fx.blocked(pos.x, nz, .2)) pos.z = nz;
        if (hop ? fx.blocked(pos.x, pos.z, .25) : Math.hypot(pos.x - ox, pos.z - oz) < sp * dt * .4) this.stuck += dt; else this.stuck = 0; // 被桌子、機車卡住就直接跳過去
        me.position.y = hop ? .75 + Math.sin(t * 9) * .1 : Math.abs(Math.sin(t * 9)) * .07; }
      me.rotation.z = Math.sin(t * 9) * .05;
      if (this.cd <= 0 && dist < 1.35) { this.cd = 1.4; fx.hurt(8, this); this.say('rage', 1.6); }
      else if (this.cd <= 0 && far) { this.cd = 2.1; fx.toss(at(70, 40).clone(), o.throws, this); }
      if (this.cd > 1.1) { me.scale.setScalar(1.06); }
      if (this.st > 14) { this.state = 'run'; this.st = 0; this.say('win', 3); }
    }
    if (this.state === 'cry') {
      this.cell(CRY); this.vel.multiplyScalar(1 - Math.min(1, dt * 7)); pos.x = clamp(pos.x + this.vel.x * dt, -3.9, 3.9); pos.z += this.vel.z * dt;
      const s = Math.sin(t * 13); me.scale.set(1 - s * .012, 1 + s * .028, 1); me.rotation.z = Math.sin(t * 5) * .02;
      if (Math.random() < dt * 36) for (const q of [-1, 1]) { const e = at((o.eye || 144) + q * 9, o.eyeY || 140); fx.tear(e, new THREE.Vector3(rx * q * 1.1 + V.x * .4, 1.5, rz * q * 1.1 + V.z * .4)); }
      if (this.st > 6.5) { this.state = 'run'; this.st = 0; }
    }
    if (this.state === 'run') { pos.z -= 5.5 * dt; stride(6, -1, .06); if (this.st > 6) { this.state = 'gone'; this.st = 0; this.root.visible = false; } }
    if (this.state === 'gone' && this.st > 5) this.reset();
    me.material.color.copy(DRY).lerp(WET, clamp(this.soak / this.need, 0, 1) * .7); if (this.state === 'fly' || this.state === 'cry') me.material.color.lerp(WET, .45); if (this.state === 'rage' && this.slow <= 0) me.material.color.lerp(MAD, .25);
  }
}

// bad 該不該制裁;why 判斷理由;fight 被打後發火還手的機率;throws 遠距離丟的東西
export const CAST = [
  { img: uncle, x: -2.15, z: -3.6, tip: [95, 86], puff: 1, bad: 1, why: '公車站禁止吸菸', pts: 100, fight: .75, throws: 'slipper', speed: 3.2, eyeY: 116, lines: {
    idle: ['等公車抽一根剛剛好啦', '煙飄過去?你站遠一點嘛', '我抽四十年了,身體好好的!咳咳'],
    cry: ['哇啊啊我戒了啦!', '我阿公都沒這樣噴過我!', '藍白拖都沖走了啦!'],
    rage: ['恁爸的藍白拖沒在怕的!', '少年仔你混哪裡的!', '看我的拖鞋飛彈!'],
    beat: ['拖鞋丟完了…我認輸…', '好啦好啦我去旁邊抽…不是,我不抽了!'], win: ['哼!回家看八點檔!', '算你走運,公車來了!'] } },
  { img: office, x: .95, z: -13, walk: [-30, 4], tip: [129, 104], puff: 1, bad: 1, why: '邊走邊抽,煙飄整條街', pts: 200, fight: .4, speed: 3.6, eyeY: 131, lines: {
    idle: ['報表…還有三份報表…', '抽完這根就回去加班', '主管又已讀不回了'],
    cry: ['我明天還要上班!', '我的簡報全濕了!', '這件襯衫是貸款買的!'],
    rage: ['我忍主管十年了!輪到你!', '吃我的公事包啦!', '加班費算你頭上!'],
    beat: ['比開會還痛苦…', '幫我跟公司請假…'], win: ['舒壓完畢,回去打卡。', '痛快!比按摩還有效!'] } },
  { img: punk, x: 2.55, z: -13.2, tip: [190, 90], bad: 1, touchy: 1, why: '就站在禁菸牌旁邊抽', pts: 100, fight: .9, speed: 4, eyeY: 127, lines: {
    idle: ['禁菸牌?我不識字啦', '這根抽完再一根,怎樣', '我可是這條街最帥的'],
    stare: ['看什麼看?', '你是在瞄哪裡?'],
    cry: ['不要告訴我媽媽!', '我的髮型——!漂很貴欸!', '我只是想裝酷而已嗚嗚!'],
    rage: ['你完蛋了,我滑板超硬!', '敢噴我頭髮?!', '來啊!單挑啊!'],
    beat: ['滑板斷了…心也碎了…', '大哥對不起,我國中而已…才怪,我24…'], win: ['記住我的臉!', '嘖,帥哥不跟你計較。'] } },
  { img: worker, x: 2.75, z: -8.4, tip: [214, 96], puff: 1, why: '他乖乖站在吸菸區', pts: -100, fight: .5, speed: 3.3, eyeY: 130, lines: {
    idle: ['吸菸區抽才有水準', '休息十分鐘,等等還要灌漿', '菸蒂我都自己帶走喔'],
    cry: ['我有站在框框裡欸!', '我守法也要被噴?!', '我的便當泡湯了啦!'],
    rage: ['這裡是吸菸區!看清楚啦!', '三角錐不是擺好看的!', '跟我去看地上那條線!'],
    beat: ['守規矩的人最委屈…', '我要打 1999 申訴…'], win: ['下次看清楚再噴!', '好了,開工開工。'] } },
  { img: lolli, x: -1.15, z: -9.6, h: 1.64, why: '她吃的是棒棒糖', pts: -150, fight: .35, speed: 3.4, eyeY: 130, lines: {
    idle: ['草莓口味最棒了!', '舔~等朋友等好久喔', '這支是夜市買的!'],
    cry: ['我的棒棒糖——!', '這是糖果!糖果啦!', '我才剛剝開包裝紙欸!'],
    rage: ['還我草莓口味!', '包包攻擊!裡面有磚頭書!', '你眼睛長在水管上嗎!'],
    beat: ['嗚…你要賠我十支…', '我再也不相信大叔了…'], win: ['哼!我去買新的!', '朋友來了,先放過你。'] } },
  { img: grandma, x: -3.05, z: -11.35, h: 1.5, tip: [142, 122], why: '阿嬤在拜拜!', pts: -200, fight: .85, speed: 3, eyeY: 124, lines: {
    idle: ['保庇阮孫考上公務員…', '土地公啊,明牌報一下', '這香是檀香,很好的喔'],
    cry: ['夭壽喔——!', '我的香都熄去了啦!', '土地公你有看到齁!'],
    rage: ['沒大沒小!雞毛撢子伺候!', '我打你這個不肖孫!', '跪下!給土地公道歉!'],
    beat: ['阿嬤沒力氣了…金孫救我…', '你會被雷公劈啦…'], win: ['去給我擲筊懺悔!', '算了,阿嬤要回去煮飯。'] } },
  { img: tea, x: 1.55, z: -17.5, h: 1.66, why: '她喝的是珍珠奶茶', pts: -150, fight: .45, throws: 'tea', speed: 3.2, eyeY: 128, lines: {
    idle: ['微糖微冰,人生剛好', '排了四十分鐘才買到', '珍珠今天煮得好Q'],
    cry: ['我的珍奶啊啊!', '變成全糖全水了啦!', '那是最後一杯欸!'],
    rage: ['珍珠砲彈,發射!', '冒著煙的是冰塊啦!', '你知道我排多久嗎!'],
    beat: ['珍珠…一顆都不剩了…', '賠我一杯大杯加布丁…'], win: ['再去排一次啦,氣死!', '記得擦乾淨,會黏。'] } },
  { img: phone, x: -.9, z: -24, walk: [-34, -13], h: 1.7, why: '他只是在滑手機', pts: -150, fight: .4, speed: 3.8, eyeY: 121, lines: {
    idle: ['等等,這關快過了', '哇靠,又歪掉了', '電量剩 3% 還能撐'],
    cry: ['我抽到五星了欸!', '手機才剛買三天!', '我的連線啊——要掛網了!'],
    rage: ['你害我斷線!', '現實 PVP 來啊!', '賠我三萬二!'],
    beat: ['遊戲結束…我輸了…', '手機…拿去泡米…'], win: ['GG,下次組隊再打。', '先這樣,活動快結束了。'] } },
];
