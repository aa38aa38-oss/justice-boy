// 暗門:標題畫面連點 9 下 → 輸入密碼 → 任意跳場景、看劇情
const CODE = '998877', TABS = ['第 1 關', '第 2 關', '高鐵', '第 3 關', '大結局'];
const PLAY = [['從頭開始', 'start'], ['頭目門口', 'gate'], ['頭目戰', 'boss']], SEE = [['開場動畫', 'story'], ['門口對話', 'gateTalk'], ['頭目登場', 'meet'], ['頭目求饒', 'down']];
const RAIL = [[['從頭開始', 'start']], [['上車動畫', 'story'], ['制裁完對話', 'down'], ['到站動畫', 'ending']]], AT = [0, 1, 'rail', 2, 2];
const LAST = [[['里長戰', 'boss'], ['結算畫面', 'result']], [['里長大樓', 'reel'], ['里長登場', 'meet'], ['里長求饒', 'down'], ['大結局動畫', 'ending']]];

export function makeDoor(g) { // g.jump(第幾關或 'rail', 是不是里長篇, 做什麼)、g.closed()
  const $ = (id) => document.getElementById(id), root = $('door'), btn = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.addEventListener('click', f); return b; };
  let code = '', tab = 0, unlocked = false;
  const dots = (t) => { $('pin-dots').textContent = t || '●'.repeat(code.length) + '○'.repeat(CODE.length - code.length); };
  const press = (n) => { if (code.length >= CODE.length) return; code += n; dots(); if (code.length < CODE.length) return; if (code === CODE) { unlocked = true; show(); } else { dots('密碼不對,再試一次'); code = ''; } };
  const close = () => { root.hidden = true; g.closed(); };
  function show() { // 還沒解鎖先問密碼
    code = ''; dots(); root.hidden = false; $('pin').hidden = unlocked; $('jump').hidden = !unlocked; if (!unlocked) return;
    const last = tab === 4, [a, b] = last ? LAST : tab === 2 ? RAIL : [PLAY, SEE], make = (q) => q.map(([t, k]) => btn(t, () => { root.hidden = true; g.jump(AT[tab], last, k); }));
    $('tabs').replaceChildren(...TABS.map((t, i) => { const e = btn(t, () => { tab = i; show(); }); e.setAttribute('aria-pressed', i === tab); return e; })); $('go-play').replaceChildren(...make(a)); $('go-see').replaceChildren(...make(b));
  }
  $('keys').append(...[...'1234567890'].map(n => btn(n, () => press(n)))); $('pin-clear').addEventListener('click', () => { code = ''; dots(); }); for (const id of ['pin-close', 'jump-close']) $(id).addEventListener('click', close);
  addEventListener('keydown', (e) => { // 開著時,鍵盤只給暗門用
    if (root.hidden) return; e.stopPropagation(); if (e.repeat) return; if (e.key === 'Escape') return close(); if (unlocked) return; if (/^[0-9]$/.test(e.key)) press(e.key); if (e.key === 'Backspace') { code = code.slice(0, -1); dots(); }
  }, true);
  return { show, get unlocked() { return unlocked; }, get open() { return !root.hidden; } };
}
