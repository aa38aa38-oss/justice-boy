// 第一關:正義老街 —— 劇情、教學、分辨小卡、目標
import s1 from './img/story_1.jpg';
import s2 from './img/story_2.jpg';
import s3 from './img/story_3.jpg';
import s4 from './img/story_4.jpg';

export const QUOTA = 8;
export const STORY = [
  [s1, '我當了二十年里幹事。\n寫過的勸導單,疊起來比我還高。'],
  [s2, '大家都說「好啦好啦」,\n然後繼續在公車站吞雲吐霧。'],
  [s3, '那天整理倉庫,\n我翻出一把消防隊淘汰的水砲。'],
  [s4, '舊窗簾當披風,墨鏡遮黑眼圈。\n勸導單沒用,那就用水。'],
];

// who: hero 正義哥 / boss 菸霸阿北;face 是頭像表情
export const OPEN = [
  { who: 'hero', face: 'grin', t: '正義老街。以前這裡是滷肉飯的香味,\n現在只剩菸味。' },
  { who: 'hero', face: 'judge', t: '不急,先看清楚再出手。\n冒煙的不一定是菸。' },
];
export const GATE = [
  { who: 'hero', face: 'judge', t: '廟埕那團濃煙散了一點。\n看來源頭就在裡面。' },
];
export const MEET = [
  { who: 'boss', f: 0, t: '喲,這不是里幹事嗎?\n今天又來送勸導單喔?' },
  { who: 'hero', face: 'grin', t: '今天不送單。\n今天送水。' },
  { who: 'boss', f: 5, t: '這條街的煙都歸我管!\n恁爸一次抽五根,你打得到我?' },
  { who: 'hero', face: 'judge', t: '煙太濃,重砲打不穿。\n先用強力水柱沖散,再轟他。' },
];
export const DOWN = [
  { who: 'boss', f: 4, t: '別噴了別噴了!我戒!\n我連口香糖都戒!' },
  { who: 'hero', face: 'judge', t: '這條街的罰單怎麼都沒開成?\n誰在罩你?' },
  { who: 'boss', f: 4, t: '是、是里長啦!\n他說罰單都幫我們「處理」掉了…' },
  { who: 'hero', face: 'grin', t: '里長啊。\n……看來這把水砲,還不能收。' },
];

export const TUT = [
  '用 W A S D 在街上走走看',
  '按住右鍵觀察:先看清楚他在做什麼',
  '公車站的阿伯在抽菸,左鍵重砲制裁他!',
  '按 Q 或滾輪,換成強力水柱',
  '按住左鍵噴噴看',
];

export const CARDS = {
  smoke: { t: '違規:抽菸', ok: ['手上有菸、嘴巴吐煙', '站在禁菸區或邊走邊抽'], no: ['吸菸區裡的不算', '拜拜的香、熱茶也會冒煙'] },
  litter: { t: '違規:亂丟菸蒂', ok: ['會把菸蒂彈到地上', '多看幾秒就會露餡'], no: ['拿夾子和袋子的是志工', '腳邊有菸蒂不代表是他丟的'] },
  vape: { t: '違規:電子煙', ok: ['沒有火光,但煙特別大團', '在台灣是違法的'], no: ['棒棒糖、珍奶吸管不算', ''] },
};

export const TIPS = ['頭目有煙霧護身時,按住水柱 2 到 3 秒就能沖散', '丟過來的拖鞋和菸蒂,可以用水打下來', '引他衝去撞香爐或圓桌,煙霧會少一半', '打錯人扣 18 點正義值,先按右鍵看清楚'];

export function grade(s) {
  const acc = s.ok + s.bad ? s.ok / (s.ok + s.bad) : 1, p = Math.max(0, Math.round(100 - s.bad * 12 - s.hurt * 3 - Math.max(0, s.time - 300) / 12 - s.retry * 10));
  return { acc, p, g: p >= 90 ? 'S' : p >= 75 ? 'A' : p >= 55 ? 'B' : 'C' };
}
