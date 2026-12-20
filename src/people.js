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
import driver from './img/driver.png';
import chef from './img/chef.png';
import vape from './img/vape.png';
import rider from './img/rider.png';
import grandpa from './img/grandpa.png';
import volunteer from './img/volunteer.png';

const CELL = 288, FOOT = 14, TALL = 236, SUN = Math.atan2(-17, 24); // 與 tools/sprites.py 相同
export const IDLE = 0, WALK = 1, BACK = 2, FLY = 3, CRY = 4, RAGE = 5;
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
    const o = this.o, [x, z] = this.spot(); this.root.position.set(x, 0, z); this.root.visible = true; this.drop = 2 + Math.random() * 3; this.state = o.walk ? 'walk' : 'idle';
    this.soak = 0; this.st = 0; this.dirZ = o.walk ? (o.walk[1] > o.z ? 1 : -1) : 0; this.said = ''; this.sayT = 0; this.angry = false; this.stare = 0; this.slow = 0; this.cd = 0; this.stuck = 0; this.judged = false;
  }
  spot() { const a = this.o.spots; return a && this.si ? a[(this.si - 1) % a.length] : [this.o.x, this.o.z]; }
  get pos() { return this.root.position; }
  get alive() { return this.state === 'idle' || this.state === 'walk' || this.state === 'rage'; }
  get need() { return this.state === 'rage' ? 18 : 9; }
  get headY() { return this.state === 'cry' ? this.H * .68 : this.H; }
  // 同一個人不會連續講同一句
  say(kind, t = 3) { const a = this.o.lines[kind]; if (!a) return; let i = Math.random() * a.length | 0; if (a.length > 1 && i === this.last[kind]) i = (i + 1) % a.length; this.last[kind] = i; this.said = a[i]; this.sayT = t; }

  hit(dx, dz, power, angry) { this.state = 'fly'; this.st = 0; this.soak = 0; this.angry = angry; this.vel.set(dx * power * (angry ? .6 : 1), angry ? 1.8 : 2.8, dz * power * (angry ? .6 : 1)); this.said = ''; this.sayT = 0; }
  rage() { this.state = 'rage'; this.st = 0; this.soak = 0; this.cd = .9; this.say('rage', 2.6); }

  face(eye) { V.subVectors(eye, this.pos).setY(0); this.dist = V.length(); V.divideScalar(this.dist || 1); this.yaw = Math.atan2(V.x, V.z); this.vx = V.x; this.vz = V.z; this.rx = Math.cos(this.yaw); this.rz = -Math.sin(this.yaw); this.mesh.rotation.set(0, this.yaw, 0); this.mesh.position.y = 0; this.mesh.scale.set(1, 1, 1); }
  at(px, py) { const k = (px - CELL / 2) * this.m; return W.set(this.pos.x + this.rx * k + this.vx * .03, this.pos.y + (CELL - FOOT - py) * this.m, this.pos.z + this.rz * k + this.vz * .03); }
  // 在可走區域內移動;street 讓原本在馬路上的人不會摔進機車堆
  slide(dx, dz, fx) { const p = this.pos, lim = Math.abs(this.o.x) < 3.95 && Math.abs(p.x) < 3.95 && p.z > -74 ? 3.9 : 99, x = clamp(p.x + dx, -lim, lim), z = p.z + dz; if (fx.open(x, p.z, .35)) p.x = x; if (fx.open(p.x, z, .35)) p.z = z; }

  update(dt, fx, eye) {
    this.t += dt; this.st += dt; this.sayT -= dt; if (this.sayT <= 0) this.said = '';
    const t = this.t, o = this.o, pos = this.pos, me = this.mesh; this.face(eye); const { dist, rx, rz } = this, at = (x, y) => this.at(x, y);
    const stride = (hz, dz, bob = .022) => { const s = t * hz % 2 | 0, back = dz * V.z < 0; this.cell((back ? BACK : WALK) + (s ? 5 : 0)); me.position.y = Math.abs(Math.sin(t * hz * Math.PI)) * bob; };

    if (this.state === 'walk') {
      pos.z += this.dirZ * 1.15 * dt; const [a, b] = o.walk; if (pos.z > Math.max(a, b)) this.dirZ = -1; if (pos.z < Math.min(a, b)) this.dirZ = 1; stride(2.1, this.dirZ);
    }
    if (this.state === 'idle') { this.cell(IDLE); me.scale.y = 1 + Math.sin(t * 1.7) * .006; }
    if (this.state === 'idle' || this.state === 'walk') {
      const back = this.f === BACK || this.f === BACK + 5, tip = o.tip;
      if (tip && !back && Math.random() < dt * 8) fx.smoke(at(tip[0], tip[1]), o.faint ? .4 : .75, new THREE.Vector3(rx * (tip[0] < 144 ? -.15 : .15), .45, 0));
      if (o.puff && !back && t * .28 % 1 < .13 && Math.random() < dt * 26) fx.smoke(at(152, 100), .9 * (o.fat || 1), new THREE.Vector3(rx * .9 + V.x * .3, .25, rz * .9 + V.z * .3));
      if (o.litter && (this.drop -= dt) < 0) { this.drop = 4.5 + Math.random() * 4; if (dist < 26) { fx.butt(at(o.litter[0], o.litter[1]), new THREE.Vector3(-rx * 1.5 + V.x * .7, 1.5, -rz * 1.5 + V.z * .7)); if (dist < 9) this.say('drop', 2); } }
      if ((this.talk -= dt) < 0) { this.talk = 8 + Math.random() * 9; if (dist < 9) this.say('idle', 3); }
      if (o.touchy) { // 一直盯著他看,他會自己發火
        this.stare = dist < 2.8 ? this.stare + dt : 0; if (this.stare > 1.6 && this.stare - dt <= 1.6) this.say('stare', 2); if (this.stare > 4.2) this.rage();
      }
    }
    if (this.state === 'fly') {
      this.cell(FLY); pos.y += this.vel.y * dt; this.slide(this.vel.x * dt, this.vel.z * dt, fx); this.vel.y -= 12 * dt; this.vel.x *= 1 - dt * 1.6; this.vel.z *= 1 - dt * 1.6; me.rotation.z = Math.sin(t * 26) * .07;
      if (pos.y < 0) { pos.y = 0; fx.land(pos); this.st = 0; if (this.angry) { this.state = 'up'; } else { this.state = 'cry'; this.say(this.judged ? 'beat' : 'cry', 5.2); } }
    }
    if (this.state === 'up') { this.cell(this.st < .5 ? CRY : RAGE); me.position.x = 0; me.rotation.z = this.st > .5 ? Math.sin(t * 45) * .03 : 0; if (this.st > 1.1) this.rage(); }
    if (this.state === 'rage') { // 衝向玩家;丟東西的人會保持距離
      this.cell(RAGE); this.cd -= dt; this.slow -= dt; const far = o.throws && dist < 6.5 && dist > 2.2, sp = (far ? 0 : o.speed || 3.5) * (this.slow > 0 ? .25 : 1);
      if (dist > 1.05 && sp) { const nx = pos.x + V.x * sp * dt, nz = pos.z + V.z * sp * dt; const ox = pos.x, oz = pos.z, hop = this.stuck > .35, ok = (x, z) => fx.open(x, z, .2) && (hop || !fx.blocked(x, z, .2)); if (ok(nx, pos.z)) pos.x = nx; if (ok(pos.x, nz)) pos.z = nz;
        if (hop ? fx.blocked(pos.x, pos.z, .25) : Math.hypot(pos.x - ox, pos.z - oz) < sp * dt * .4) this.stuck += dt; else this.stuck = 0; // 被桌子、機車卡住就直接跳過去
        me.position.y = hop ? .75 + Math.sin(t * 9) * .1 : Math.abs(Math.sin(t * 9)) * .07; }
      me.rotation.z = Math.sin(t * 9) * .05;
      if (this.cd <= 0 && dist < 1.35) { this.cd = 1.4; fx.hurt(8, this); this.say('rage', 1.6); }
      else if (this.cd <= 0 && far) { this.cd = 2.1; fx.toss(at(70, 40).clone(), o.throws, this); }
      if (this.cd > 1.1) { me.scale.setScalar(1.06); }
      if (this.st > 14) { this.state = 'run'; this.st = 0; this.say('win', 3); }
    }
    if (this.state === 'cry') {
      this.cell(CRY); this.vel.multiplyScalar(1 - Math.min(1, dt * 7)); this.slide(this.vel.x * dt, this.vel.z * dt, fx);
      const s = Math.sin(t * 13); me.scale.set(1 - s * .012, 1 + s * .028, 1); me.rotation.z = Math.sin(t * 5) * .02;
      if (Math.random() < dt * 36) for (const q of [-1, 1]) { const e = at((o.eye || 144) + q * 9, o.eyeY || 140); fx.tear(e, new THREE.Vector3(rx * q * 1.1 + V.x * .4, 1.5, rz * q * 1.1 + V.z * .4)); }
      if (this.st > 6.5) { this.state = 'run'; this.st = 0; }
    }
    if (this.state === 'run') { // 往遠離玩家的方向跑;在巷子裡就往巷底跑
      const side = Math.abs(pos.x) > 6.6, d = side ? Math.sign(pos.x) : V.z > 0 ? -1 : 1, nx = pos.x + (side ? d * 5.5 * dt : 0), nz = pos.z + (side ? 0 : d * 5.5 * dt); stride(6, side ? -Math.sign(V.z) || 1 : d, .06);
      const ok = fx.open(nx, nz, .2) && (side || Math.abs(nz + 75) > .5); if (ok) { pos.x = nx; pos.z = nz; }
      if (this.st > 4 || !ok) { for (let i = 0; i < 14; i++) fx.smoke(V.set(pos.x + (Math.random() - .5) * .6, Math.random() * 1.7, pos.z), 1.6); this.state = 'gone'; this.st = 0; this.root.visible = false; this.si = (this.si || 0) + 1; } }
    if (this.state === 'gone' && this.st > 6) { const [x, z] = this.spot(); if (Math.hypot(x - eye.x, z - eye.z) > 13) this.reset(); }
    me.material.color.copy(DRY).lerp(WET, clamp(this.soak / this.need, 0, 1) * .7); if (this.state === 'fly' || this.state === 'cry') me.material.color.lerp(WET, .45); if (this.state === 'rage' && this.slow <= 0) me.material.color.lerp(MAD, .25);
  }
}

// bad 該不該制裁;why 判斷理由;fight 被打後發火還手的機率;throws 遠距離丟的東西
export const CAST = [
  { img: uncle, x: -2.15, z: -3.6, tip: [95, 86], puff: 1, bad: 1, type: 'smoke', spots: [[-2.3, -30.5], [2.4, -66]], why: '公車站禁止吸菸', pts: 100, fight: .75, throws: 'slipper', speed: 3.2, eyeY: 116, lines: {
    idle: ['等公車抽一根剛剛好啦', '煙飄過去?你站遠一點嘛', '我抽四十年了,身體好好的!咳咳'],
    cry: ['哇啊啊我戒了啦!', '我阿公都沒這樣噴過我!', '藍白拖都沖走了啦!'],
    rage: ['恁爸的藍白拖沒在怕的!', '少年仔你混哪裡的!', '看我的拖鞋飛彈!'],
    beat: ['拖鞋丟完了…我認輸…', '好啦好啦我去旁邊抽…不是,我不抽了!'], win: ['哼!回家看八點檔!', '算你走運,公車來了!'] } },
  { img: office, x: .95, z: -13, walk: [-30, 4], tip: [129, 104], puff: 1, bad: 1, type: 'smoke', why: '邊走邊抽,煙飄整條街', pts: 200, fight: .4, speed: 3.6, eyeY: 131, lines: {
    idle: ['報表…還有三份報表…', '抽完這根就回去加班', '主管又已讀不回了'],
    cry: ['我明天還要上班!', '我的簡報全濕了!', '這件襯衫是貸款買的!'],
    rage: ['我忍主管十年了!輪到你!', '吃我的公事包啦!', '加班費算你頭上!'],
    beat: ['比開會還痛苦…', '幫我跟公司請假…'], win: ['舒壓完畢,回去打卡。', '痛快!比按摩還有效!'] } },
  { img: punk, x: 2.55, z: -10.6, tip: [190, 90], bad: 1, type: 'smoke', spots: [[-19, -42.6], [2.5, -46.5]], touchy: 1, why: '就站在禁菸牌旁邊抽', pts: 100, fight: .9, speed: 4, eyeY: 127, lines: {
    idle: ['禁菸牌?我不識字啦', '這根抽完再一根,怎樣', '我可是這條街最帥的'],
    stare: ['看什麼看?', '你是在瞄哪裡?'],
    cry: ['不要告訴我媽媽!', '我的髮型——!漂很貴欸!', '我只是想裝酷而已嗚嗚!'],
    rage: ['你完蛋了,我滑板超硬!', '敢噴我頭髮?!', '來啊!單挑啊!'],
    beat: ['滑板斷了…心也碎了…', '大哥對不起,我國中而已…才怪,我24…'], win: ['記住我的臉!', '嘖,帥哥不跟你計較。'] } },
  { img: worker, x: 2.75, z: -8, tip: [214, 96], puff: 1, why: '他乖乖站在吸菸區', pts: -100, fight: .5, speed: 3.3, eyeY: 130, lines: {
    idle: ['吸菸區抽才有水準', '休息十分鐘,等等還要灌漿', '菸蒂我都自己帶走喔'],
    cry: ['我有站在框框裡欸!', '我守法也要被噴?!', '我的便當泡湯了啦!'],
    rage: ['這裡是吸菸區!看清楚啦!', '三角錐不是擺好看的!', '跟我去看地上那條線!'],
    beat: ['守規矩的人最委屈…', '我要打 1999 申訴…'], win: ['下次看清楚再噴!', '好了,開工開工。'] } },
  { img: lolli, x: -1.15, z: -9.6, h: 1.64, why: '她吃的是棒棒糖', pts: -150, fight: .35, speed: 3.4, eyeY: 130, lines: {
    idle: ['草莓口味最棒了!', '舔~等朋友等好久喔', '這支是夜市買的!'],
    cry: ['我的棒棒糖——!', '這是糖果!糖果啦!', '我才剛剝開包裝紙欸!'],
    rage: ['還我草莓口味!', '包包攻擊!裡面有磚頭書!', '你眼睛長在水管上嗎!'],
    beat: ['嗚…你要賠我十支…', '我再也不相信大叔了…'], win: ['哼!我去買新的!', '朋友來了,先放過你。'] } },
  { img: grandma, x: -3.05, z: -11.35, h: 1.5, tip: [142, 122], faint: 1, why: '阿嬤在拜拜!', pts: -200, fight: .85, speed: 3, eyeY: 124, lines: {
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
  // ---- 第一關新增 ----
  { img: driver, x: 1.35, z: -38.6, tip: [56, 108], litter: [50, 106], bad: 1, type: 'litter', spots: [[-2.2, -24.5], [2.3, -58]], why: '菸蒂直接彈到馬路上', pts: 200, fight: .6, speed: 3.6, eyeY: 111, lines: {
    idle: ['跑一天車,抽根菸提神', '客人說要去哪?我先抽完', '這條街我開三十年了'], drop: ['彈一下就好,有人會掃啦', '馬路這麼大,丟一根而已'],
    cry: ['我的計程車洗車免錢喔?!', '我毛巾不是拿來擦這個的!', '跳表!這個要跳表啦!'],
    rage: ['方向盤鎖看過沒有!', '我載過的流氓比你多!', '下車!單挑!'],
    beat: ['我回去乖乖裝菸灰缸…', '運匠認輸,車資免收…'], win: ['有客人叫車,先走!', '算你好運,綠燈了!'] } },
  { img: chef, x: 14.2, z: -13.6, tip: [120, 98], puff: 1, bad: 1, type: 'smoke', spots: [[-2.2, -46.5], [13.6, -11.6]], why: '煮麵的手,拿著菸在後門抽', pts: 200, fight: .65, speed: 3.1, eyeY: 111, lines: {
    idle: ['這鍋湯頭熬八小時…呼~', '菸灰掉進去叫提味', '後門而已,客人又看不到'],
    cry: ['我的高湯被稀釋了!', '衛生局不要來啊啊!', '帽子都濕了怎麼煮麵!'],
    rage: ['鐵鍋伺候!大火快炒你!', '今天加菜,就是你!', '敢鬧我廚房?!'],
    beat: ['我去洗手…洗三次…', '招牌要改成無菸牛肉麵了…'], win: ['麵要糊了,不跟你玩!', '出餐啦!'] } },
  { img: vape, x: -14.6, z: -41.6, h: 1.66, tip: [98, 120], puff: 1, fat: 1.7, bad: 1, type: 'vape', spots: [[2.3, -33], [-16.8, -43.4]], why: '電子煙在台灣也是違法的', pts: 250, fight: .55, speed: 3.9, eyeY: 108, lines: {
    idle: ['這是水蒸氣啦,葡萄口味', '再夾一次,這隻一定中', '電子煙又不是菸'],
    cry: ['我的限量機進水了啦!', '夾了兩千塊都沒這麼想哭!', '妝!我的妝!'],
    rage: ['雨傘開大絕!', '你懂不懂什麼叫潮!', '賠我葡萄口味!'],
    beat: ['原來…電子煙也不行喔…', '我戒,我改吃葡萄軟糖…'], win: ['無聊,我要去夾娃娃了。', '下次再吐個煙圈給你看!'] } },
  { img: rider, x: -2.2, z: -60.5, tip: [112, 100], litter: [46, 130], bad: 1, type: 'litter', spots: [[2.1, -28.5], [-2.2, -48.5]], why: '菸蒂丟進機車堆,會失火', pts: 200, fight: .45, speed: 4.1, eyeY: 124, lines: {
    idle: ['這單又要爬六樓…', '餐還沒好,先來一根', '取餐碼幾號啊…'], drop: ['丟這邊剛好,沒人看到', '水溝在哪?算了丟地上'],
    cry: ['餐點全泡湯了啊啊!', '客人要給我一顆星了!', '我的保溫箱變魚缸了!'],
    rage: ['保溫箱壓頂!', '你耽誤我接單!', '超時罰款你付啦!'],
    beat: ['我把菸蒂撿起來就是了…', '今天收工…不跑了…'], win: ['有新單!閃人!', '下次給你負評!'] } },
  { img: grandpa, x: 1.85, z: -52, h: 1.62, tip: [112, 98], faint: 1, why: '阿公只是在喝熱茶', pts: -200, fight: .5, speed: 2.8, eyeY: 120, lines: {
    idle: ['高山茶,慢慢喝才會回甘', '燙燙燙…吹一下', '少年仔,坐下來泡茶啦'],
    cry: ['我的春茶啊——!', '冒煙的是茶啦!是茶!', '八十歲了還被水噴…'],
    rage: ['茶壺也是會飛的!', '太極拳第一式!', '不敬老!不敬老啊!'],
    beat: ['唉…茶涼了,人也涼了…', '你這個年輕人沒有慧根…'], win: ['罷了,再泡一壺。', '哼,老夫不與你計較。'] } },
  { img: volunteer, x: -1.7, z: -35.8, h: 1.6, why: '志工媽媽在撿菸蒂', pts: -250, fight: .6, speed: 3.2, eyeY: 107, lines: {
    idle: ['又一根!今天第三百根了', '不是我丟的喔,我是撿的', '地上乾乾淨淨多好'],
    cry: ['我在做環保欸!', '袋子破了啦,又要重撿!', '好心被水沖!'],
    rage: ['掃把不是只會掃地!', '我連你一起回收!', '垃圾分類,你是哪一類!'],
    beat: ['志工時數我不要了…', '你來掃,你來掃啦…'], win: ['那邊還有菸蒂,先去忙!', '哼,下次找里長投訴你!'] } },
];
