// 第二關尾聲:正義高鐵。沒有頭目,把整列車的違規乘客全部找出來
import s1 from './img/story_19.jpg';
import s2 from './img/story_20.jpg';
import s3 from './img/story_21.jpg';
import s4 from './img/story_22.jpg';
import spread from './img/hsr_spread.png';
import young from './img/hsr_young.png';
import recline from './img/hsr_recline.png';
import auntie from './img/hsr_auntie.png';
import call from './img/hsr_call.png';
import gossip from './img/hsr_gossip.png';
import video from './img/hsr_video.png';
import karaoke from './img/hsr_karaoke.png';
import student from './img/hsr_student.png';
import laptop from './img/hsr_laptop.png';
import nurse from './img/hsr_nurse.png';
import bento from './img/hsr_bento.png';
import sleepy from './img/hsr_sleepy.png';
import reader from './img/hsr_reader.png';
import whisper from './img/hsr_whisper.png';
import dad from './img/hsr_dad.png';
import { buildTrain, rowZ, XS } from './train.js';

// 座位:車廂、第幾排、第幾個位子(0 靠窗 1 中間 2 走道 | 3 走道 4 靠窗)
const seat = (car, r, i) => ({ seat: 1, row: `${car}${r}`, x: XS[i], z: rowZ(car, r) + .72 }), lie = (car, r, i) => ({ ...seat(car, r, i), tilt: `${XS[i].toFixed(2)}_${car}${r}` });
const CAST = [
  // ---- 雙腳大開 ----
  { img: spread, id: 'spread', ...seat(0, 1, 2), bad: 1, type: 'spread', why: '一個人坐兩個人的位子', pts: 200, fight: .5, speed: 2.8, eyeY: 126, lines: {
    idle: ['我腿比較粗,要通風', '男人就是要開闊', '合起來會不舒服啦', '妳瘦瘦的,坐一半就夠了'], cry: ['我合起來!膝蓋黏在一起了!', '我的大腿內側好冷!'], rage: ['我這叫下盤穩!', '腿開不開干你什麼事!'], beat: ['報告,腿已收好…', '原來坐一個位子也坐得下…'], win: ['哼,腿麻了,休息。'], good: ['我夾緊了,真的', '原來椅子這麼寬'] } },
  { img: young, id: 'young', ...seat(1, 1, 3), bad: 1, type: 'spread', why: '手肘越過扶手,擠到隔壁', pts: 200, fight: .7, speed: 3.6, eyeY: 126, lines: {
    idle: ['扶手先到先贏啦', '我手長,沒辦法', '這樣坐比較帥', '借放一下手而已'], cry: ['我的膝蓋褲進水了!', '手手收回來了啦!'], rage: ['我坐姿是有版權的!', '懂不懂穿搭空間感!'], beat: ['我縮小了…我很小…', '扶手給你,都給你…'], win: ['算了,拍起來不帥。'], good: ['我現在很小一隻', '扶手一人一半,感情不會散'] } },
  // ---- 椅背躺平 ----
  { img: recline, id: 'recline', ...lie(0, 3, 3), bad: 1, type: 'recline', why: '椅背倒到底,後面的人被壓扁', pts: 250, fight: .5, speed: 2.8, eyeY: 126, lines: {
    idle: ['啊~跟家裡沙發一樣', '椅子能倒,就是要給人倒的', '呼…zzz…老闆…不要…', '後面的,忍一下就到了'], cry: ['我的襪子!濕襪子最難過了!', '我豎起來!我馬上豎起來!'], rage: ['我買的是整個躺平!', '吵醒我,業績你賠!'], beat: ['椅背…已歸位…', '下次倒之前我會先問…'], win: ['太累了,我要回去睡。'], good: ['椅背豎直,比空服員還標準', '要倒之前,先問後面一聲'] } },
  { img: auntie, id: 'auntie', ...lie(1, 2, 2), bad: 1, type: 'recline', why: '沒問就躺平,後面便當都翻了', pts: 250, fight: .6, speed: 3, eyeY: 126, lines: {
    idle: ['眼罩戴上,誰都不認識', '我花錢買的,躺好躺滿', '後面有人嗎?我看不到~', '這個角度對頸椎最好'], cry: ['我的蒸氣眼罩變冰敷了!', '頸枕吸水了,好重!'], rage: ['我美容覺睡到一半!', '頸枕迴旋攻擊!'], beat: ['我坐正…我坐正比較年輕…', '後面的,對不起啦…'], win: ['哼,皺紋都氣出來了。'], good: ['坐正核心才會有力', '後面的,這樣可以嗎?'] } },
  // ---- 大聲講電話 ----
  { img: call, id: 'call', ...seat(0, 2, 3), noise: [113, 112, 'call', .55], bad: 1, type: 'call', why: '整節車廂都知道他的報價了', pts: 200, fight: .7, speed: 3.2, eyeY: 126, lines: {
    idle: ['喂!喂!我在高鐵上!聽得到嗎!', '報價三百萬!對!三!百!萬!', '這是機密!我只跟你講!', '什麼?過山洞!你大聲一點!'], cry: ['喂?喂?手機在冒泡泡!', '客戶聽到我哭了啦!'], rage: ['三百萬的案子你賠啊!', '我聲音大是天生的!'], beat: ['我去車廂中間講…', '(小聲)喂…我等等回你…'], win: ['我還有電話要接!'], good: ['(用傳訊息的)', '噓…訊號很好,不用吼'] } },
  { img: gossip, id: 'gossip', ...seat(1, 0, 2), noise: [117, 126, 'call', .5], bad: 1, type: 'call', why: '八卦講給一百個人聽', pts: 200, fight: .5, speed: 3.6, eyeY: 126, lines: {
    idle: ['妳不要跟別人說喔!她離婚了!', '蛤!!真的假的!!', '等一下我開擴音給妳聽!', '沒關係啦,旁邊的人又不認識'], cry: ['八卦還沒講完啦!', '我的指甲剛做的!'], rage: ['你偷聽我講電話!', '我要跟全公司講你!'], beat: ['我傳訊息…用打字的…', '那個…她沒有離婚啦…'], win: ['我要去廁所繼續講!'], good: ['(打字中)…然後呢?', '原來安靜可以聽到引擎聲'] } },
  // ---- 手機外放 ----
  { img: video, id: 'video', ...seat(0, 4, 2), noise: [129, 150, 'video', .6], bad: 1, type: 'loud', why: '影片開喇叭,全車陪他看', pts: 200, fight: .5, speed: 3, eyeY: 126, lines: {
    idle: ['哈哈哈哈!這隻貓會後空翻!', '耳機?忘記帶啦', '大家一起聽比較熱鬧', '再滑一支就好'], cry: ['我的演算法!剛養好的!', '貓咪…貓咪不見了…'], rage: ['你憑什麼幫我按靜音!', '我要把你拍成短影音!'], beat: ['耳機…其實在口袋裡…', '我戴,我現在就戴…'], win: ['沒電了啦,哼!'], good: ['戴耳機,重低音更讚', '(無聲大笑)'] } },
  { img: karaoke, id: 'karaoke', ...seat(1, 4, 3), noise: [140, 188, 'song', .6], bad: 1, type: 'loud', why: '收音機放到最大聲還跟著唱', pts: 250, fight: .4, speed: 2.6, eyeY: 126, lines: {
    idle: ['愛~拚~才~會~贏~', '下一首!還有下一首!', '這節車廂回音不錯', '年輕人,跟著唱啊!'], cry: ['我的收音機跟了我四十年!', '副歌還沒到啊!'], rage: ['沒有人可以切我的歌!', '吃我一記抖音!'], beat: ['關掉了…我用哼的可以嗎…', '不行?好…'], win: ['散場!安可不加場!'], good: ['我在心裡唱', '(嘴巴動,沒有聲音)'] } },
  // ---- 受害者:制裁完欺負他們的人,他們就會鬆一口氣 ----
  { img: student, by: 'spread', ...seat(0, 1, 1), why: '她已經被擠得很可憐了', pts: -200, fight: .3, speed: 3.2, eyeY: 126, lines: {
    idle: ['我只剩三分之一張椅子…', '他的膝蓋一直碰到我…', '不敢動…'], thanks: ['可以呼吸了!謝謝!', '我有一整張椅子耶!'], cry: ['被擠還要被噴?!', '我的報告!'], rage: ['我忍很久了!', '今天誰都別想好過!'], beat: ['我只是想回家…'], win: ['我要去站著了!'] } },
  { img: nurse, by: 'young', ...seat(1, 1, 4), h: 1.66, why: '她下大夜班,還被擠在窗邊', pts: -200, fight: .4, speed: 3.2, eyeY: 126, lines: {
    idle: ['他的手肘在我的肋骨上…', '我剛下大夜班…', '扶手借我一公分就好'], thanks: ['終於可以睡了,謝謝', '這才叫一個人的位子'], cry: ['我值班十二小時欸!', '讓我睡覺啦!'], rage: ['我打針很痛喔!', '要幫你掛急診嗎!'], beat: ['我連生氣的力氣都沒有…'], win: ['下班時間,不處理。'] } },
  { img: laptop, by: 'recline', ...seat(0, 4, 3), why: '他的筆電快被椅背夾斷了', pts: -200, fight: .4, speed: 3.2, eyeY: 126, lines: {
    idle: ['螢幕…要斷了…', '我的膝蓋不見了…', '先生…先生你有聽到嗎…'], thanks: ['膝蓋回來了!謝謝你!', '終於可以改簡報了'], cry: ['我還沒存檔啊!', '前面壓我,你還噴我!'], rage: ['檔案是明天早上要的!', '工程師也是會爆炸的!'], beat: ['我重開機…'], win: ['算了,我去寫程式。'] } },
  { img: bento, by: 'auntie', ...seat(1, 3, 2), why: '他只是想好好吃便當', pts: -200, fight: .4, speed: 3.2, eyeY: 126, lines: {
    idle: ['我的排骨…貼到椅背上了…', '便當打不開,拿不出來…', '她的頭在我的飯上面…'], thanks: ['可以吃飯了!謝謝大哥!', '排骨還是熱的!'], cry: ['便當變湯飯了!', '一百塊的便當欸!'], rage: ['吃飯皇帝大!', '還我排骨!'], beat: ['我餓著肚子跟你打…'], win: ['飯涼了,先吃。'] } },
  // ---- 守規矩的乘客 ----
  { img: whisper, ...seat(0, 3, 1), h: 1.66, why: '她摀著嘴小小聲講,沒吵到人', pts: -250, fight: .3, speed: 3.2, eyeY: 126, lines: {
    idle: ['(小聲)我等等打給你', '(小聲)我在車上,先不說喔'], cry: ['我有摀嘴巴啊…', '我講不到十秒欸…'], rage: ['小聲的人不好欺負!', '我要申訴!'], beat: ['我下次用傳的…'], win: ['(小聲)哼!'] } },
  { img: dad, ...seat(1, 5, 1), why: '他有戴耳機,一點聲音都沒有', pts: -250, fight: .3, speed: 3.2, eyeY: 126, lines: {
    idle: ['(戴耳機偷笑)', '(看影片,沒聲音)'], cry: ['我有戴耳機啊!看這條線!', '孩子的畢業影片啦!'], rage: ['戴耳機也有事?!', '爸爸要生氣了!'], beat: ['守規矩好難…'], win: ['繼續看,不理你。'] } },
  { img: sleepy, ...seat(0, 5, 0), h: 1.52, why: '阿嬤睡著了,連打呼都沒有', pts: -250, fight: .3, speed: 2.6, eyeY: 126, lines: {
    idle: ['zzz…', '…到站叫我…'], cry: ['下雨了?!車裡下雨了?!', '我的粿都濕了!'], rage: ['夭壽骨!', '吵醒老人家會遭報應!'], beat: ['我再睡一下…'], win: ['睏啦睏啦。'] } },
  { img: reader, ...seat(1, 3, 4), why: '他安安靜靜在看書', pts: -250, fight: .3, speed: 3.2, eyeY: 126, lines: {
    idle: ['(翻頁)', '(點頭)'], cry: ['我借的書!要賠啦!', '兇手是誰都糊掉了!'], rage: ['書有五百頁,很重喔!', '知識就是力量!'], beat: ['我回圖書館好了…'], win: ['看到第幾頁了…'] } },
];

// 這關沒有頭目:放一個不會動的替身,讓流程照常跑;結尾由被擠的女學生代表乘客說話
class Nobody { constructor() { this.img = Object.assign(new Image(), { src: student }); this.root = { visible: false }; this.state = 'off'; this.said = ''; this.alive = false; this.st = 0; } update() {} hide() {} }

export default {
  no: 2, name: '正義高鐵', sub: '下一站:捷運公園', song: 'train', par: 420, goal: '找出 8 個違規乘客', careful: '戴耳機、小聲講、被壓扁的不算', quota: CAST.filter(o => o.bad).length, sniff: '那邊有人很超過', done: '夜市排好隊了,高鐵也安靜了',
  build: buildTrain, cast: CAST, Boss: Nobody, bossName: '被擠扁的女同學',
  spawn: [0, 4], gate: -999, enter: -9999, bossAt: [0, 0], arena: -999, back: 0,
  env: { fog: [0x5a4a90, 18, 60], hemi: [0xf2ecff, 0x8a7ac0, 2.5], sun: [0xfff0dc, .9], at: [-4, 30, 14], sky: [.3, .26, .55], gun: '#efe8ff' },
  junk: [],
  story: [
    [s1, '捷運公園在另一個城市。\n要追里長,搭高鐵最快。'], [s2, '結果一上車,\n有人腿開開,有人躺平,有人對手機用吼的。'], [s3, '一張票,一個位子。\n這裡是車廂,不是你家客廳。'],
  ],
  down: [
    { who: 'boss', f: 2, t: '謝謝你……\n我第一次坐到一整張椅子。' }, { who: 'hero', face: 'smug', t: '票上寫幾個位子,\n就坐幾個位子。' },
    { who: 'boss', f: 2, t: '你好帥喔。\n可是大叔,你的水滴到我了。' }, { who: 'hero', face: 'oops', t: '……抱歉。\n我去車廂中間滴。' },
  ],
  ending: [[s4, '車廂安靜下來了。\n原來高鐵上,可以好好睡一覺。'], [s4, '下一站,捷運公園。\n里長的喇叭,還在等我。']],
  cards: {
    spread: { t: '違規:坐姿霸道', ok: '腿張很開、手肘擠隔壁', no: '縮在旁邊被擠的人' },
    recline: { t: '違規:椅背躺平', ok: '椅背倒到底壓到後面', no: '後面被壓扁的人' },
    call: { t: '違規:大聲講電話', ok: '對著手機用吼的', no: '摀嘴小聲講的' },
    loud: { t: '違規:手機外放', ok: '聲音開喇叭放出來', no: '戴耳機的' },
  },
  tips: ['慢慢走,聽聲音找人'],
};
