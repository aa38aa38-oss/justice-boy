// 手機觸控:左手推桿移動、右手滑動看四周、按鈕噴水/跳/換水砲/看清楚
export const fit = (W, H) => ({ fire: [W - 78, H - 84, 40], jump: [W - 162, H - 40, 27], swap: [W - 158, H - 108, 27], aim: [W - 92, H - 168, 25], pause: [W - 185, 38, 22], full: [W - 234, 38, 22] });
const R = 46, HOLD = 1.5; // 推桿半徑;推超過 HOLD 倍就是跑步

// 全螢幕圖示:四個角,inward=離開
export function corners(c, x, y, inward) { c.fillStyle = '#ffd04a'; const k = inward ? -1 : 1; for (const a of [-1, 1]) for (const b of [-1, 1]) { const u = x + a * 7, v = y + b * 6; c.fillRect(u - (a * k > 0 ? 4 : 0), v - 1, 5, 2); c.fillRect(u - 1, v - (b * k > 0 ? 4 : 0), 2, 5); } }

export function makeTouch(el, g) { // g:遊戲提供的接口
  const stick = { x: 0, y: 0, run: false, on: false, ox: 0, oy: 0, px: 0, py: 0 }, T = new Map();
  const rest = () => Object.assign(stick, { x: 0, y: 0, run: false, on: false }), clear = () => { rest(); T.clear(); };
  const hit = (p) => { const b = fit(...g.size()); if (!g.canFull()) delete b.full; let best = null, bd = 1; for (const k in b) { const d = Math.hypot(p[0] - b[k][0], p[1] - b[k][1]) / (b[k][2] + (k === 'pause' ? 18 : 9)); if (d < bd) { bd = d; best = k; } } return best; };
  const move = (p) => { const dx = p[0] - stick.ox, dy = p[1] - stick.oy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / R), c = Math.min(d, R * 1.2); stick.x = dx / d * k; stick.y = dy / d * k; stick.run = d > R * HOLD; stick.px = stick.ox + dx / d * c; stick.py = stick.oy + dy / d * c; };
  const release = (t) => { if (t.role === 'stick') rest(); if (t.role === 'fire') g.fire(false); if (t.role === 'jump') g.jump(false); };
  el.addEventListener('touchstart', (e) => {
    e.preventDefault(); g.begin();
    for (const c of e.changedTouches) {
      const p = g.map(c.clientX, c.clientY), t = { role: 'tap', p, s: p }; T.set(c.identifier, t); if (!g.live()) continue; const b = hit(p), [W] = g.size();
      if (b === 'pause') { g.pause(); return; } if (b === 'full') t.role = b; else if (b === 'fire') { t.role = 'fire'; g.fire(true); } else if (b === 'jump') { t.role = 'jump'; g.jump(true); } else if (b === 'swap') { t.role = 'none'; g.swap(); } else if (b === 'aim') { t.role = 'look'; g.aim(); }
      else if (p[0] < W * .42 && !stick.on) { t.role = 'stick'; stick.on = true; stick.ox = stick.px = p[0]; stick.oy = stick.py = p[1]; } else t.role = 'look';
    }
  }, { passive: false });
  el.addEventListener('touchmove', (e) => { e.preventDefault(); for (const c of e.changedTouches) { const t = T.get(c.identifier); if (!t) continue; const p = g.map(c.clientX, c.clientY); if (t.role === 'stick') move(p); if (t.role === 'look' || t.role === 'fire') g.look(p[0] - t.p[0], p[1] - t.p[1]); t.p = p; } }, { passive: false });
  const end = (e) => {
    e.preventDefault(); for (const c of e.changedTouches) { const t = T.get(c.identifier); if (!t) continue; T.delete(c.identifier); release(t); if (e.type === 'touchend') { if (t.role === 'full') g.full(); if (t.role === 'tap' && Math.hypot(t.p[0] - t.s[0], t.p[1] - t.s[1]) < 24) g.tap(t.p); } }
    if (!e.touches.length) { clear(); g.fire(false); g.jump(false); }
  };
  el.addEventListener('touchend', end, { passive: false }); el.addEventListener('touchcancel', end, { passive: false });

  const ring = (c, x, y, r, fill, line, w = 2) => { c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fillStyle = fill; c.fill(); c.lineWidth = w + 2; c.strokeStyle = '#120c30a0'; c.stroke(); c.lineWidth = w; c.strokeStyle = line; c.stroke(); };
  const drop = (c, x, y, k) => { c.fillStyle = '#eafaff'; c.beginPath(); c.moveTo(x, y - 15 * k); c.quadraticCurveTo(x + 12 * k, y + k, x + 8 * k, y + 8 * k); c.quadraticCurveTo(x, y + 16 * k, x - 8 * k, y + 8 * k); c.quadraticCurveTo(x - 12 * k, y + k, x, y - 15 * k); c.fill(); };
  const draw = (c, W, H, s, text) => {
    const b = fit(W, H), ox = stick.on ? stick.ox : 92, oy = stick.on ? stick.oy : H - 88;
    ring(c, ox, oy, R, stick.on ? '#120c3060' : '#120c3038', stick.run ? '#ffd04a' : '#ffffff70'); ring(c, stick.on ? stick.px : ox, stick.on ? stick.py : oy, 21, stick.run ? '#ffd04ad0' : '#ffffff90', '#ffffffb0'); if (stick.run) text('跑', ox, oy - R - 13, 14, '#ffd04a', .5);
    let [x, y, r] = b.fire; ring(c, x, y, r - (s.fire ? 3 : 0), s.fire ? '#2aa8ffe0' : '#2a7fe0a0', '#ffffff', 3); drop(c, x, y - 6, 1.15); text(s.heavy ? '重砲' : '水柱', x, y + 23, 13, '#ffffff', .5);
    [x, y, r] = b.jump; ring(c, x, y, r, '#17123fa8', '#8dff9a'); text('跳', x, y, 18, '#ffffff', .5);
    [x, y, r] = b.swap; ring(c, x, y, r, '#17123fa8', '#ffd04a'); text('切換', x, y - 11, 11, '#ffd04a', .5); text(s.heavy ? '水柱' : '重砲', x, y + 6, 15, '#ffffff', .5); // 大鈕寫目前用的,這顆寫按下去會換成的
    [x, y, r] = b.aim; ring(c, x, y, r, s.aim ? '#ffd04ad0' : '#17123fa8', '#8fe6ff'); c.lineWidth = 3; c.strokeStyle = '#ffffff'; c.beginPath(); c.arc(x - 2, y - 8, 6, 0, 6.2832); c.moveTo(x + 3, y - 3); c.lineTo(x + 8, y + 2); c.stroke(); text('看', x - 1, y + 12, 12, '#ffffff', .5);
    [x, y, r] = b.pause; ring(c, x, y, r, '#17123fa8', '#ffffff90'); c.fillStyle = '#ffffff'; c.fillRect(x - 6, y - 7, 4, 14); c.fillRect(x + 2, y - 7, 4, 14);
    if (g.canFull()) { [x, y, r] = b.full; ring(c, x, y, r, '#17123fa8', '#ffd04a'); corners(c, x, y - 5, s.full); text(s.full ? '離開' : '全螢幕', x, y + 9, 10, '#ffffff', .5); }
  };
  return { stick, clear, draw };
}
