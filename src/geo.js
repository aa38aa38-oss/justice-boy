// 幾何小工具:所有零件都帶頂點色與描邊編號
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let nid = 1;
export const newId = () => (nid = (nid * 7 + 13) % 1999 + 1);
const C = new THREE.Color();

export function tag(g, color = 0xffffff, id = newId()) {
  if (g.index) g = g.toNonIndexed();
  const n = g.attributes.position.count;
  if (!g.attributes.color) {
    C.set(color);
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  }
  g.setAttribute('aId', new THREE.BufferAttribute(new Float32Array(n).fill(id), 1));
  return g;
}

// 沿 Y 軸疊橢圓截面,用來捏身體、頭、四肢。rings: [y, rx, rz, cx, cz, color]
export function loft(rings, color, id, seg = 12) {
  const p = [], c = [], idx = [], uv = [];
  const add = (x, y, z, col) => { p.push(x, y, z); C.set(col ?? color); c.push(C.r, C.g, C.b); uv.push(0, 0); };
  for (const [y, rx, rz, cx = 0, cz = 0, col] of rings) {
    for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2; add(cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz, col); }
  }
  const up = rings[rings.length - 1][0] > rings[0][0];
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < seg; i++) {
    const a = r * seg + i, b = r * seg + (i + 1) % seg, d = a + seg, e = b + seg;
    if (up) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d);
  }
  for (const [r, s] of [[0, up], [rings.length - 1, !up]]) {
    const [y, , , cx = 0, cz = 0, col] = rings[r], k = p.length / 3;
    add(cx, y, cz, col);
    for (let i = 0; i < seg; i++) { const a = r * seg + i, b = r * seg + (i + 1) % seg; if (s) idx.push(k, a, b); else idx.push(k, b, a); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return tag(g, color, id);
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();
export function place(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  g.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S));
  return g;
}
export const box = (w, h, d, col, x, y, z, rx, ry, rz, id) => place(tag(new THREE.BoxGeometry(w, h, d), col, id), x, y, z, rx, ry, rz);
export const cyl = (r1, r2, h, col, x, y, z, rx, ry, rz, id, seg = 12) => place(tag(new THREE.CylinderGeometry(r1, r2, h, seg), col, id), x, y, z, rx, ry, rz);
export const ball = (rx, ry, rz, col, x, y, z, id, seg = 12) => place(tag(new THREE.SphereGeometry(1, seg, 9).scale(rx, ry, rz), col, id), x, y, z);
export const plane = (w, h, x, y, z, rx, ry, rz, id) => place(tag(new THREE.PlaneGeometry(w, h), 0xffffff, id), x, y, z, rx, ry, rz);
export const merge = (a) => mergeGeometries(a);

// 兩點之間的圓桿
export function tube(a, b, r, col, id) {
  const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = v.length();
  const g = tag(new THREE.CylinderGeometry(r, r, L, 6), col, id);
  g.applyMatrix4(M.compose(P.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()), S));
  return g;
}

// 依材質收集後一次合併,整條街只剩少量 draw call
export class Batch {
  constructor() { this.m = new Map(); }
  add(mat, ...gs) { if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(...gs); }
  build(scene) {
    for (const [mat, all] of this.m) { // 大的場景每 12 公尺切一段,看不到的那幾段顯示卡就不用畫
      const part = new Map(), big = all.reduce((n, g) => n + g.attributes.position.count, 0) > 9000;
      for (const g of all) { let k = 0; if (big) { g.computeBoundingBox(); const b = g.boundingBox; k = b.max.z - b.min.z > 24 ? 'long' : Math.floor((b.max.z + b.min.z) / 24); } if (!part.has(k)) part.set(k, []); part.get(k).push(g); }
      for (const gs of part.values()) { const me = new THREE.Mesh(merge(gs), mat); me.castShadow = !mat.userData.noCast; me.receiveShadow = true; me.matrixAutoUpdate = false; scene.add(me); }
    }
  }
}
