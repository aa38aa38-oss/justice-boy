// 第二關:正義夜市
import s1 from './img/story_5.jpg';
import s2 from './img/story_6.jpg';
import s3 from './img/story_7.jpg';
import s4 from './img/story_8.jpg';
import sales from './img/sales.png';
import tourist from './img/tourist.png';
import gym from './img/gym.png';
import eater from './img/eater.png';
import lady from './img/lady.png';
import chief from './img/chief.png';
import intern from './img/intern.png';
import squid from './img/squid.png';
import lolli from './img/lolli.png';
import grandma from './img/grandma.png';
import dogman from './img/dogman.png';
import tea from './img/tea.png';
import grandpa from './img/grandpa.png';
import phone from './img/phone.png';
import volunteer from './img/volunteer.png';
import quiet from './img/quiet.png';
import insure from './img/insure.png';
import dancer from './img/dancer.png';
import gamer from './img/gamer.png';
import video from './img/video.png';
import uncle from './img/uncle.png';
import punk from './img/punk.png';
import office from './img/office.png';
import vape from './img/vape.png';
import worker from './img/worker.png';
import { buildMarket } from './market.js';
import { Boss2 } from './boss.js';

// 三條隊伍:[x, 隊頭 z]。隊伍往 +z 排,每 1.2 公尺站一個人
const Q1 = [5.9, -12], Q2 = [-5.9, -28], Q3 = [5.9, -44], cutter = ([x, z], s) => [[x - s * 3.6, z - 4.5, 3.5, 'plan'], [x - s * 1.5, z - 1.5, .8], [x - s * .2, z - .75, 8, 'cut'], [x - s * 3.2, z - 2.4, 1], [x - s * 3.8, z + 3, 1.5]];
const line = ([x, z], i) => ({ x: x + (i % 2 ? .12 : -.08), z: z + i * 1.2 });
const wait = '他乖乖在排隊', nag = ['欸!後面排隊啦!', '有沒有看到我們在排?!', '插什麼隊啊!'];
const CAST = [
  { img: sales, x: 0, z: 0, path: cutter(Q1, 1), q: 1, bad: 1, sneak: 1, type: 'cut', why: '假裝講電話,直接鑽到最前面', pts: 200, fight: .55, speed: 3.6, eyeY: 122, lines: {
    plan: ['喂?我快到了,前面人不多', '嗯嗯,我人面很廣啦'], cut: ['借過,我跟老闆很熟', '不好意思喔,我趕時間', '我先幫客戶買一下'], idle: ['王董你等我三分鐘', '這個案子我穩的啦'],
    cry: ['我的西裝是租的啊!', '合約!合約都濕了!', '王董你聽我解釋!'], rage: ['你知道我年收多少嗎!', '公事包是真皮的喔!打下去會痛!', '我認識你們里長!'], beat: ['我回去隊伍最後面…', '名片給你…拜託別講出去…'], win: ['時間就是金錢,再見!', '改天請你喝咖啡。哼!'] } },
  { img: tourist, x: 0, z: 0, path: cutter(Q2, -1), q: 2, bad: 1, sneak: 1, type: 'cut', why: '自拍拍一拍就插進隊伍裡', pts: 200, fight: .4, speed: 3.4, eyeY: 124, lines: {
    plan: ['哇!這個要打卡!', '等等,我換個角度'], cut: ['拍一張就走~順便買一份', '哎呀我不知道要排隊耶', '我是觀光客啦,沒關係吧?'], idle: ['家人們看過來!', '這家網路五顆星!'],
    cry: ['我的相機有防潑水…沒有防水砲!', '直播斷了啦!', '我要給這個夜市一顆星!'], rage: ['自拍棒伸縮攻擊!', '我要開直播公審你!', '觀光客也是有脾氣的!'], beat: ['好嘛…入境隨俗,我排隊…', '這段不要剪進去…'], win: ['素材夠了,下一攤!', '哈!這集一定爆紅!'] } },
  { img: gym, x: 0, z: 0, path: cutter(Q3, 1), q: 3, bad: 1, sneak: 1, type: 'cut', why: '靠肌肉把別人擠開', pts: 250, fight: .8, speed: 4, eyeY: 122, lines: {
    plan: ['練完三十分鐘內要補蛋白質', '人好多,用背肌開路'], cut: ['借過,這叫引體向「前」', '我站一下,不佔空間', '雞胸肉先給我'], idle: ['今天練胸', '這杯是分離乳清'],
    cry: ['我的乳清變淡了!', '水阻訓練也不是這樣啦!', '肌肉也是會難過的!'], rage: ['啞鈴二十公斤,接好!', '今天加練,練你!', '瘦皮猴也敢噴我?!'], beat: ['我練了身體…沒練到品格…', '我去排隊,順便站樁…'], win: ['心率夠了,收操。', '組間休息到了,先放過你。'] } },
  { img: eater, x: -2.6, z: -6.5, litter: [268, 144], junk: 'cup', bad: 1, type: 'trash', spots: [[3.2, -21.5], [-3, -40]], why: '吃完紙杯直接往地上丟', pts: 150, fight: .4, speed: 3, eyeY: 126, lines: {
    idle: ['第七攤,還吃得下!', '竹籤怎麼都沒地方丟', '再來一份大的!'], drop: ['反正等等有人會掃', '丟這邊就好,桶子太遠'], cry: ['我的雞排軟掉了啦!', '胡椒粉都被沖掉了!', '我才吃到一半!'],
    rage: ['雞排之盾!', '打擾我吃東西不可原諒!', '吃我這片比臉大的!'], beat: ['我撿…我撿就是了…', '嗝…我吃不下了…'], win: ['氣到又餓了,走!', '那邊還有章魚燒!'] } },
  { img: lady, x: 3, z: -33, h: 1.68, litter: [88, 148], junk: 'cup', bad: 1, type: 'trash', spots: [[-3, -14], [2.8, -50]], why: '裝沒事,手一鬆就把飲料杯放生', pts: 200, fight: .5, speed: 3.3, eyeY: 124, lines: {
    idle: ['這裡燈光拍起來好美', '包包不能碰到油煙', '喝完了,手好黏喔'], drop: ['咦?不是我的喔', '哎呀,自己掉下去的'], cry: ['我的頭髮吹了一小時耶!', '這件只能乾洗!', '眼線!我的眼線!'],
    rage: ['名牌包攻擊!限量的!', '你賠得起嗎你!', '高跟鞋也能跑很快!'], beat: ['好啦我撿…用兩根手指撿…', '下次我自備環保杯…'], win: ['哼,回家卸妝!', '我的司機來了。'] } },
  { img: chief, x: -2.8, z: -48.5, litter: [26, 144], junk: 'can', bad: 1, type: 'trash', spots: [[2.8, -8], [-3, -22]], why: '鐵罐亂丟,會害人滑倒', pts: 150, fight: .6, speed: 2.9, eyeY: 124, lines: {
    idle: ['嗝…我沒醉,沙士而已', '今天升官…沒升到…', '再喝一罐舒跑!'], drop: ['看我投籃!…沒進', '鏘!好聽!'], cry: ['我醒了!我醒了!', '領帶是結婚紀念日的…', '老婆我對不起你!'],
    rage: ['麥克風給我!我要發言!', '當主管的都沒在怕!', '我要開會檢討你!'], beat: ['罐子…可以回收…我知道了…', '明天…還要上班…'], win: ['續攤!續攤!', '嗝…算你…過關…'] } },
  { img: intern, x: 0, z: 0, path: [[-2.6, -34, 2, 'idle'], [-4.6, -29, 2.6, 'ticket'], [-4.2, -23.2, 0], [-5.8, -23.1, 7, 'queue'], [-3.6, -23.4, 0]], why: '他只是去前面抽號碼牌', pts: -200, fight: .3, speed: 3.3, eyeY: 126, lines: {
    idle: ['同事要五份,我要寫下來', '前輩說要先抽號碼牌'], ticket: ['抽到了!八十七號!', '我只是抽號碼牌,馬上回去排'], queue: ['八十七號…現在叫到三十二…', '好,回來排隊'],
    cry: ['號碼牌糊掉了啦!', '我真的有要去排啊!', '我才實習第三天…'], rage: ['背包裡有三台筆電喔!', '我也是有底線的!', '八十七號!記住這個號碼!'], beat: ['我回去寫檢討報告…', '同事的章魚燒…沒了…'], win: ['叫到我了!掰掰!', '對、對不起我太大聲了!'] } },
  { img: squid, x: 6.1, z: -24.5, why: '她是認真做生意的攤販', pts: -200, fight: .6, speed: 3.2, eyeY: 124, lines: {
    idle: ['烤魷魚喔~現烤的!', '帥哥,來一支啦!', '垃圾桶在旁邊,謝謝喔!'], cry: ['炭火熄了啦!我的生意!', '魷魚又游回海裡了!', '我有繳攤位費欸!'],
    rage: ['夾子很燙喔!', '敢砸我的攤!', '我刷的是醬,打的是你!'], beat: ['今天白做工了…', '沙茶醬…都稀掉了…'], win: ['客人來了,不跟你計較!', '下次來買要算貴一點!'] } },
  { img: volunteer, x: 2.6, z: -17.5, h: 1.6, why: '志工媽媽是在撿垃圾', pts: -250, fight: .5, speed: 3.2, eyeY: 107, lines: {
    idle: ['又一個紙杯!撿不完啦', '地上這些不是我丟的喔', '夜市也要乾乾淨淨'], cry: ['我加班來撿欸!', '袋子又破了啦!'], rage: ['把你當大型垃圾回收!', '掃把伺候!'], beat: ['你來撿,你來撿啦…', '我要換去圖書館當志工…'], win: ['那邊又有人亂丟,先走!', '哼!'] } },
  { img: lolli, ...line(Q1, 0), q: 1, h: 1.64, why: '她乖乖在排雞排', pts: -150, fight: .4, speed: 3.4, eyeY: 130, lines: {
    idle: ['排三十分鐘了,腳好痠', '棒棒糖先墊肚子'], nag, cry: ['又噴我?!我在排隊欸!', '雞排…快輪到我了說…'], rage: ['包包裡還是那本磚頭書!', '乖乖排隊也有事?!'], beat: ['當好人好難…'], win: ['哼!害我要重排!', '算了,繼續排。'] } },
  { img: grandma, ...line(Q1, 1), q: 1, h: 1.5, why: '阿嬤幫孫子排雞排', pts: -200, fight: .6, speed: 3, eyeY: 124, lines: {
    idle: ['阮孫愛吃切塊的', '不要辣,要切'], nag: ['少年仔,排隊啦!', '後壁排啦,沒禮貌!'], cry: ['夭壽喔,又是你!', '我只是要買雞排啦!'], rage: ['雞毛撢子有帶喔!', '我打你這個不肖孫!'], beat: ['阿嬤跟你認識第二次了…'], win: ['排隊要緊!', '去給我罰站!'] } },
  { img: tea, ...line(Q2, 0), q: 2, h: 1.66, why: wait, pts: -150, fight: .4, throws: 'tea', speed: 3.2, eyeY: 128, lines: {
    idle: ['章魚燒配珍奶,完美', '快輪到我了!'], nag, cry: ['又噴我!又是我!', '我排了四十分鐘欸!'], rage: ['珍珠砲彈第二彈!', '排隊的人最兇你知不知道!'], beat: ['我跟水真的沒有緣…'], win: ['我要回去排了!', '下次帶雨傘!'] } },
  { img: dogman, ...line(Q2, 1), q: 2, why: wait, pts: -150, fight: .4, speed: 3.3, eyeY: 122, lines: {
    idle: ['嘟嘟乖,等等分你一顆', '我家狗都比較會排隊'], nag, cry: ['嘟嘟快跑!', '我守規矩又被噴?!'], rage: ['牽繩飛索!', '嚇到我家嘟嘟了!'], beat: ['守規矩的人…命好苦…'], win: ['排隊排隊,重新排。', '嘟嘟,不要學他。'] } },
  { img: grandpa, ...line(Q3, 0), q: 3, h: 1.62, why: wait, pts: -200, fight: .4, speed: 2.8, eyeY: 120, lines: {
    idle: ['臭豆腐要配熱茶', '慢慢排,不急'], nag: ['年輕人,要排隊。', '插隊折壽喔。'], cry: ['我的茶…又涼了…', '八十歲了還要被噴兩次…'], rage: ['太極拳第二式!', '不敬老!'], beat: ['唉…世風日下…'], win: ['罷了,繼續排。'] } },
  { img: phone, ...line(Q3, 1), q: 3, h: 1.7, why: '他邊排隊邊玩手機而已', pts: -150, fight: .4, speed: 3.8, eyeY: 121, lines: {
    idle: ['排隊剛好解每日任務', '抽到了!啊,是鐵的'], nag: ['欸欸欸,排隊!', '插隊掉線喔!'], cry: ['手機才剛修好啊!', '差一抽就保底了!'], rage: ['現實 PVP 第二回合!', '賠我三萬二加修理費!'], beat: ['GG…我回城…'], win: ['體力滿了,先解任務。'] } },
  // ---- 加長隊伍 ----
  { img: quiet, ...line(Q1, 2), q: 1, why: wait, pts: -150, fight: .25, speed: 3, eyeY: 124, lines: {
    idle: ['老婆,前面剩兩個…小聲點', '我連排隊都不敢咳嗽'], nag: ['不、不好意思…後面…', '那個…我們在排隊…'], cry: ['我連插隊都不敢…', '我已經很小聲了…'], rage: ['我、我也是會生氣的!', '忍你很久了喔!'], beat: ['對不起,我不該生氣…'], win: ['我…我贏了嗎?'] } },
  { img: insure, ...line(Q1, 3), q: 1, h: 1.66, why: '她只是嗓門大,有乖乖排隊', pts: -150, fight: .6, speed: 3.4, eyeY: 124, lines: {
    idle: ['排隊險了解一下?', '排最後面也要有尊嚴!'], nag: ['前面那個!我有錄影喔!', '插隊不理賠啦!'], cry: ['意外險!我要申請意外險!', '我的妝要五千塊!'], rage: ['這叫不可抗力!', '我打人也有保險!'], beat: ['理賠…要等三個月…'], win: ['下次先簽約再噴!'] } },
  { img: dancer, ...line(Q2, 2), q: 2, h: 1.68, why: wait, pts: -150, fight: .35, speed: 4, eyeY: 124, lines: {
    idle: ['排隊也可以練舞步', '前進一步~再一步~'], nag: ['嘿!排隊有排隊的節奏!', '你踩到我的拍子了!'], cry: ['耳機進水了!', '我的節奏斷了啦!'], rage: ['街舞格鬥!', '大風車踢!'], beat: ['安靜…謝幕…'], win: ['完美落幕!'] } },
  { img: video, ...line(Q3, 2), q: 3, why: '他排隊看影片,而且是靜音', pts: -200, fight: .4, speed: 2.8, eyeY: 124, lines: {
    idle: ['我有開靜音喔', '臭豆腐教學,學起來'], nag: ['少年欸!隊尾在後面!', '我拍下來傳群組喔!'], cry: ['我的早安圖都沒了!', '老花眼鏡起霧了!'], rage: ['我傳長輩圖罵你!', '把你貼到里民群組!'], beat: ['群組…已退出…'], win: ['認同請分享!'] } },
  { img: gamer, ...line(Q3, 3), q: 3, why: wait, pts: -150, fight: .6, speed: 4, eyeY: 126, lines: {
    idle: ['排隊中,勿密', '前面三個,比配對還久'], nag: ['檢舉!這個人開外掛!', '插隊仔!回報!'], cry: ['我掛機被扣分了啦!', '誰亂放大絕!'], rage: ['開大!', '你被我鎖定了!'], beat: ['打不贏…投降…'], win: ['MVP 就是我!'] } },
  // ---- 抽菸的人 ----
  { img: uncle, x: -4.3, z: -9.6, tip: [95, 86], puff: 1, bad: 1, type: 'smoke', spots: [[3.4, -36], [-3.4, -52]], why: '站在禁菸牌旁邊,煙都飄到攤位上', pts: 150, fight: .7, throws: 'slipper', speed: 3.2, eyeY: 116, lines: {
    idle: ['夜市的煙那麼多,不差我這根', '這是烤肉的煙啦,跟我無關', '飯前一根菸,快樂似神仙'], cry: ['我的菸掉進蚵仔煎了!', '上次在老街你也噴我!', '我戒!這次真的戒!'], rage: ['又是你!拖鞋準備好了!', '逛個夜市也不得安寧!'], beat: ['兩條街都輸你…', '我以後只吃烤香腸…'], win: ['哼!去別攤抽!', '拖鞋無敵!'] } },
  { img: punk, x: 4, z: -22, tip: [190, 90], bad: 1, type: 'smoke', spots: [[-3.4, -32], [3.6, -51]], touchy: 1, why: '在人擠人的夜市裡抽菸', pts: 150, fight: .8, speed: 4, eyeY: 127, lines: {
    idle: ['煙霧效果,懂嗎', '這樣拍照比較有氣氛'], stare: ['看什麼,沒看過帥哥喔?', '再看收費喔'], cry: ['我剛補染的頭髮!', '不要在烤魷魚阿姨面前噴我!'], rage: ['滑板第二代!更硬!', '今天沒帶媽媽,誰怕誰!'], beat: ['好啦我熄掉…', '烤魷魚阿姨…不要笑…'], win: ['記住,我叫阿凱!', '帥哥退場。'] } },
  { img: office, x: 2.9, z: -30, walk: [-40, -16], tip: [129, 104], puff: 1, bad: 1, type: 'smoke', why: '邊走邊抽,煙燻整排攤位', pts: 200, fight: .4, speed: 3.6, eyeY: 131, lines: {
    idle: ['加班到九點,抽一根不過分', '雞排配菸,人生低谷'], cry: ['我襯衫才剛送洗!', '我請特休出來逛街的!'], rage: ['公事包加重版!', '今天 KPI 就是你!'], beat: ['我回公司加班好了…'], win: ['舒壓完畢。', '打卡下班!'] } },
  { img: vape, x: -3.6, z: -45, h: 1.66, tip: [98, 120], puff: 1, fat: 1.7, bad: 1, type: 'smoke', spots: [[3.4, -5], [-3.4, -20]], why: '電子煙也是違法的,草莓味也一樣', pts: 250, fight: .55, speed: 3.9, eyeY: 108, lines: {
    idle: ['這是草莓味,跟糖葫蘆一樣啦', '人家以為我在蒸包子'], cry: ['主機進水了!', '我的草莓口味!'], rage: ['大霧來襲!', '我只是在蒸包子!'], beat: ['我改吃真的草莓…'], win: ['掰掰~草莓味的風~'] } },
  { img: worker, x: -5.6, z: -15.4, tip: [214, 96], puff: 1, why: '他乖乖站在吸菸區', pts: -150, fight: .5, speed: 3.3, eyeY: 130, lines: {
    idle: ['夜市也有吸菸區,讚啦', '抽完再去吃章魚發燒'], cry: ['又是你!我又站在框框裡!', '綠色的線!看一下綠色的線!'], rage: ['同一個錯誤犯兩次!', '我這次有帶水平尺!'], beat: ['守法的人…又被噴…'], win: ['看清楚綠框再噴!'] } },
];

export default {
  no: 2, name: '正義夜市', goal: '制裁:插隊、亂丟垃圾、抽菸', careful: '乖乖排隊、抽號碼牌、在吸菸區的不算', quota: 5, sniff: '那邊有人沒規矩', done: '正義夜市 隊伍排得整整齊齊',
  build: buildMarket, cast: CAST, Boss: Boss2, bossName: '插隊大媽', gateName: '舞台廣場', gateSub: '大媽就在裡面', gateWait: '垃圾山擋路!', gateGo: '垃圾車來收了!去後面的舞台廣場',
  radio: [[6.2, -8, 'video', .5], [-6.2, -36, 'song', .4], [6.2, -50, 'video', .5]], // 攤販老闆在滑手機
  spawn: [0, 10.5], gate: -56, enter: -63.5, bossAt: [0, -65], arena: -62, back: -62.6,
  env: { fog: [0x2c1a62, 24, 105], hemi: [0xb79cf4, 0x7a3f9a, 1.75], sun: [0x8fa4ff, 1.15], at: [-12, 30, 12], sky: [.3, .26, .55], gun: '#d6c4f4' },
  junk: [['cup', 2.2, -3], ['stick', -2.4, -9], ['cup', -3.4, -17], ['can', 3.6, -19], ['stick', 2.6, -26], ['cup', -2.6, -36], ['can', -3.8, -43], ['cup', 3.4, -47], ['stick', 1.2, -53], ['cup', -1.4, -54], ['can', .4, -55], ['stick', -3, -52]],
  story: [
    [s1, '阿北說罰單是里長壓下來的。\n要查事情,先填飽肚子。'], [s2, '結果夜市變成這樣。\n排隊的在罵人,垃圾比人還多。'],
    [s3, '有位大媽推著菜籃車,\n三十年來沒排過一次隊。'], [s4, '我雞排排了四十分鐘。\n這件事,不能就這樣算了。'],
  ],
  gateTalk: [{ who: 'hero', face: 'judge', t: '垃圾山清掉了。\n後面傳來菜籃車的輪子聲……' }],
  meet: [
    { who: 'boss', f: 0, t: '少年仔借過一下,\n我只買一樣東西而已。' }, { who: 'hero', face: 'judge', t: '妳剛剛撞飛了整條隊伍。' },
    { who: 'boss', f: 5, t: '排隊?里長說我不用排!\n給我閃邊——!' }, { who: 'hero', face: 'grin', t: '菜籃車會擋水。\n等她衝過來:閃開讓她撞,或用水柱沖到打滑。' },
  ],
  down: [
    { who: 'boss', f: 4, t: '好啦好啦我排隊!\n我從號碼牌一號開始抽!' }, { who: 'hero', face: 'judge', t: '里長為什麼讓妳不用排?' },
    { who: 'boss', f: 4, t: '我幫他拉票啦…他還說要辦演唱會,\n喇叭都搬到捷運公園了!' }, { who: 'hero', face: 'grin', t: '難怪我最近都睡不好。\n走,去關喇叭。' },
  ],
  cards: {
    cut: { t: '違規:插隊', ok: '從旁邊直接鑽到最前面', no: '抽號碼牌後回去排的' },
    smoke: { t: '違規:抽菸', ok: '在攤位間吞雲吐霧', no: '綠框吸菸區、攤位的熱氣' },
    trash: { t: '違規:亂丟垃圾', ok: '杯子、鐵罐往地上丟', no: '拿夾子撿垃圾的志工' },
  },
  tips: ['大媽衝過來時往旁邊閃,她會自己撞上柱子', '大媽衝刺時用水柱沖,她會打滑跌倒', '丟過來的高麗菜可以用水打下來'],
};
