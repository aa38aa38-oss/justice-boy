// 第一人稱的雙手與正義水槍砲:Gemini 繪製的高解析立繪,直接畫在最上層
import url from './img/gun.png';

const W = 1100, H = 611, MX = 150, MY = 52; // 圖片尺寸與砲口位置
export function makeWeapon() {
  const raw = Object.assign(new Image(), { src: url }); let pic = raw, kick = 0, dip = 1, dipT = 0, swapT = 0, tint = null, small = null;
  const box = { x: 0, y: 0, w: 1, h: 1, r: 0 };
  const paint = () => { // 依關卡光線染色
    if (!tint || !raw.complete || !raw.width) { pic = raw; return; } const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.drawImage(raw, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = tint; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-in'; g.drawImage(raw, 0, 0); pic = c; };
  raw.addEventListener('load', paint);
  return {
    light(c) { tint = c; paint(); },
    shoot(p) { kick = Math.min(1.15, kick + p); }, swap() { swapT = .36; },
    update(dt, t, bob, look, stream, down, zoom) {
      kick += (0 - kick) * Math.min(1, dt * 10); swapT = Math.max(0, swapT - dt); dipT = down || swapT > .16 ? 1 : 0; dip += (dipT - dip) * Math.min(1, dt * (down ? 8 : 16));
      const j = stream ? Math.random() - .5 : 0; box.r = kick * .05 + look.x * .012;
      box.dx = kick * 24 - look.x * 12 + j * 2.4 + Math.sin(bob) * 5 + zoom * 34; box.dy = kick * 13 + look.y * 7 + j * 2 + Math.sin(t * 1.7) * 1.6 + Math.abs(Math.cos(bob)) * 3 + dip * 190 + zoom * 22;
    },
    layout(VW, VH) { box.h = VH * .48; box.w = box.h * W / H; box.x = VW - box.w + VH * .06 + (box.dx || 0) * VH / 400; box.y = VH - box.h + VH * .035 + (box.dy || 0) * VH / 400; return box; },
    muzzle(VW, VH) { const b = this.layout(VW, VH); return [(b.x + MX / W * b.w) / VW * 2 - 1, 1 - (b.y + MY / H * b.h) / VH * 2]; },
    draw(g, VW, VH) { if (!raw.complete || dip > .97) return; const b = this.layout(VW, VH); g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'low'; const w = Math.round(b.w * g.getTransform().a), h = Math.round(w * H / W); if (!small || small.src !== pic || small.width !== w) { small = document.createElement('canvas'); small.width = w; small.height = h; small.src = pic; const q = small.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(pic, 0, 0, w, h); } g.translate(b.x + b.w, b.y + b.h); g.rotate(b.r); g.drawImage(small, -b.w, -b.h, b.w, b.h); // 先縮好一張,不用每格重縮
      g.restore(); g.imageSmoothingEnabled = false; },
  };
}
