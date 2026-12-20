// 第一關:正義老街
import s1 from './img/story_1.jpg';
import s2 from './img/story_2.jpg';
import s3 from './img/story_3.jpg';
import s4 from './img/story_4.jpg';
import { buildCity } from './city.js';
import { CAST } from './cast1.js';
import { Boss1 } from './boss.js';

export default {
  no: 1, name: '正義老街', goal: '制裁:抽菸、亂丟菸蒂、電子煙', careful: '棒棒糖、熱茶、拜拜的香不算', quota: 5, sniff: '那邊有菸味', done: '正義老街 可以正常呼吸了',
  build: buildCity, cast: CAST, Boss: Boss1, bossName: '菸霸阿北', gateName: '廟埕', gateSub: '源頭就在裡面', gateWait: '濃煙擋路!', gateGo: '前往街尾的廟埕!', gateSmoke: true,
  radio: [[-6.9, -9, 'video', .45], [6.9, -40, 'song', .4], [-6.9, -60, 'video', .45]], // 店裡傳出來的手機聲
  spawn: [.2, 5.2], gate: -73.4, enter: -78.4, bossAt: [0, -79.2], arena: -76.5, back: -77, lane: true, curb: true,
  env: { fog: [0xd0589f, 26, 120], hemi: [0xe69bea, 0x6a48a8, 2.1], sun: [0xffd0a4, 2.75], at: [-17, 27, 24], sky: [1, 1, 1], gun: null },
  junk: [[-1.5, -35.2], [-1.9, -35.1], [-1.2, -36], [-2.1, -36.3], [1, -38.2], [.8, -39], [1.2, -37.8], [-1.8, -60], [-1.6, -61], [-2, -4.2], [2.1, -10.2]].map(q => ['butt', ...q]),
  story: [
    [s1, '我當了二十年里幹事。\n寫過的勸導單,疊起來比我還高。'], [s2, '大家都說「好啦好啦」,\n然後繼續在公車站吞雲吐霧。'],
    [s3, '那天整理倉庫,\n我翻出一把消防隊淘汰的水砲。'], [s4, '舊窗簾當披風,墨鏡遮黑眼圈。\n勸導單沒用,那就用水。'],
  ],
  gateTalk: [{ who: 'hero', face: 'judge', t: '廟埕那團濃煙散了一點。\n看來源頭就在裡面。' }],
  meet: [
    { who: 'boss', f: 0, t: '喲,這不是里幹事嗎?\n今天又來送勸導單喔?' }, { who: 'hero', face: 'grin', t: '今天不送單。\n今天送水。' },
    { who: 'boss', f: 5, t: '這條街的煙都歸我管!\n恁爸一次抽五根,你打得到我?' }, { who: 'hero', face: 'judge', t: '先用強力水柱把煙沖散,\n再換重砲轟他。' },
  ],
  down: [
    { who: 'boss', f: 4, t: '別噴了別噴了!我戒!\n我連口香糖都戒!' }, { who: 'hero', face: 'judge', t: '這條街的罰單怎麼都沒開成?\n誰在罩你?' },
    { who: 'boss', f: 4, t: '是、是里長啦!\n他說罰單都幫我們「處理」掉了…' }, { who: 'hero', face: 'grin', t: '里長啊。\n……看來這把水砲,還不能收。' },
  ],
  cards: {
    smoke: { t: '違規:抽菸', ok: '手上有菸、嘴巴吐煙', no: '吸菸區、拜拜的香、熱茶' },
    litter: { t: '違規:亂丟菸蒂', ok: '把菸蒂彈到地上', no: '拿夾子撿菸蒂的志工' },
    vape: { t: '違規:電子煙', ok: '沒火光,但煙特別大團', no: '棒棒糖、珍奶吸管' },
  },
  tips: ['頭目有煙霧護身時,按住水柱 2 秒左右就能沖散', '丟過來的拖鞋和菸蒂,可以用水打下來', '引他衝去撞香爐或圓桌,煙霧會少一半'],
};
