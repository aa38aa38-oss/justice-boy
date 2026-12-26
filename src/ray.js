// 瞄準判定:準心指到的那個像素是誰,就打到誰。人物看圖的輪廓,場景看真正的三角面
import * as THREE from 'three';

const CELL = 288, FOOT = 14, Q = 4, N = CELL / Q, SIZE = 1.5; // 輪廓圖用四分之一解析度;場景切成 1.5 公尺的格子
const I = new THREE.Matrix4(), O = new THREE.Vector3(), D = new THREE.Vector3();

// 把人物圖的透明度縮小存起來(同一張圖只算一次)
export function outline(tex) {
  if (tex.userData.mask) return tex.userData.mask; const img = tex.image; if (!img || !img.complete || !img.width) return null;
  const c = document.createElement('canvas'); c.width = N * 4; c.height = N * 2; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data, m = new Uint8Array(c.width * c.height); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 110 ? 1 : 0; return (tex.userData.mask = m);
}
// 視線和一個人的立繪:回傳 [距離, 離輪廓多遠(0=正中)],沒碰到回傳 null。slack 是容許的誤差(公尺)
export function onSprite(p, o, d, slack) {
  const me = p.mesh; me.updateWorldMatrix(true, false); I.copy(me.matrixWorld).invert(); O.copy(o).applyMatrix4(I); D.copy(d).transformDirection(I);
  const e = me.matrixWorld.elements, s = Math.hypot(e[0], e[1], e[2]); if (Math.abs(D.z) < 1e-4) return null; const k = -O.z / D.z; if (k <= 0) return null;
  const x = O.x + D.x * k, y = O.y + D.y * k, u = (x / p.m + CELL / 2) / Q, v = (CELL - FOOT - y / p.m) / Q, mask = outline(p.tex), r = slack / p.m / Q; if (u < -r || v < -r || u > N + r || v > N + r) return null;
  const cx = p.f % 4 * N, cy = (p.f >> 2) * N, at = (a, b) => a >= 0 && b >= 0 && a < N && b < N && (mask ? mask[(cy + (b | 0)) * N * 4 + cx + (a | 0)] : Math.abs(a - N / 2) < 12 && b > 14);
  if (at(u, v)) return [k * s, 0]; if (!slack) return null;
  for (let i = 1; i <= 4; i++) for (let j = 0; j < 12; j++) { const a = j * Math.PI / 6, q = r * i / 4; if (at(u + Math.cos(a) * q, v + Math.sin(a) * q)) return [k * s, slack * i / 4]; } return null;
}

// 場景的三角面放進格子,視線經過哪幾格就只算那幾格
export function solidGrid(root, skip) {
  root.updateMatrixWorld(true); const pos = [], cells = new Map(), P = new THREE.Vector3(); let n = 0;
  root.traverse((m) => { if (!m.isMesh || m.isInstancedMesh || m.material.alphaTest || m.material.transparent) return; for (let q = m; q; q = q.parent) if (q === skip || !q.visible || q.userData.move) return; const a = m.geometry.attributes.position, ix = m.geometry.index; pos.push([a, ix, m.matrixWorld]); n += (ix || a).count / 3; });
  const T = new Float32Array(n * 9); let t = 0;
  for (const [a, ix, M] of pos) for (let i = 0, c = (ix || a).count; i < c; i += 3, t++) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y1 = -1e9; for (let k = 0; k < 3; k++) { P.fromBufferAttribute(a, ix ? ix.getX(i + k) : i + k).applyMatrix4(M); T.set([P.x, P.y, P.z], t * 9 + k * 3); x0 = Math.min(x0, P.x); x1 = Math.max(x1, P.x); z0 = Math.min(z0, P.z); z1 = Math.max(z1, P.z); y1 = Math.max(y1, P.y); }
    if (y1 < .1) continue; // 地板另外算
    for (let gx = Math.floor(x0 / SIZE), ex = Math.floor(x1 / SIZE); gx <= ex; gx++) for (let gz = Math.floor(z0 / SIZE), ez = Math.floor(z1 / SIZE); gz <= ez; gz++) { const key = gx * 4096 + gz; let l = cells.get(key); if (!l) cells.set(key, l = []); l.push(t); }
  }
  return (o, d, max) => {
    if (d.y < -1e-4) max = Math.min(max, (o.y - .03) / -d.y); let gx = Math.floor(o.x / SIZE), gz = Math.floor(o.z / SIZE), at = 0; const sx = d.x > 0 ? 1 : -1, sz = d.z > 0 ? 1 : -1, ix = 1 / (Math.abs(d.x) || 1e-9), iz = 1 / (Math.abs(d.z) || 1e-9);
    let nx = (d.x > 0 ? (gx + 1) * SIZE - o.x : o.x - gx * SIZE) * ix, nz = (d.z > 0 ? (gz + 1) * SIZE - o.z : o.z - gz * SIZE) * iz;
    while (at < max) {
      const l = cells.get(gx * 4096 + gz), out = Math.min(nx, nz); if (l) for (const q of l) { const i = q * 9, ax = T[i], ay = T[i + 1], az = T[i + 2], ex = T[i + 3] - ax, ey = T[i + 4] - ay, ez = T[i + 5] - az, fx = T[i + 6] - ax, fy = T[i + 7] - ay, fz = T[i + 8] - az, hx = d.y * fz - d.z * fy, hy = d.z * fx - d.x * fz, hz = d.x * fy - d.y * fx, det = ex * hx + ey * hy + ez * hz; if (Math.abs(det) < 1e-9) continue;
        const f = 1 / det, wx = o.x - ax, wy = o.y - ay, wz = o.z - az, u = f * (wx * hx + wy * hy + wz * hz); if (u < 0 || u > 1) continue; const qx = wy * ez - wz * ey, qy = wz * ex - wx * ez, qz = wx * ey - wy * ex, v = f * (d.x * qx + d.y * qy + d.z * qz); if (v < 0 || u + v > 1) continue; const k = f * (fx * qx + fy * qy + fz * qz); if (k > .05 && k < max) max = k; }
      at = out; if (nx < nz) { gx += sx; nx += SIZE * ix; } else { gz += sz; nz += SIZE * iz; }
    } return max;
  };
}
