// 畫面核心:卡通材質、低解析度像素化、描邊、光暈、天空
import * as THREE from 'three';

// 看不見的東西(別關的場景、沒在用的道具)不用每格重算位置
{ const U = THREE.Object3D.prototype.updateMatrixWorld; THREE.Object3D.prototype.updateMatrixWorld = function (f) { if (this.visible || f) U.call(this, f); }; }

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const ramp = new THREE.DataTexture(new Uint8Array([70, 70, 150, 215, 255]), 5, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;

// 每個材質同時輸出顏色,以及「法線/物件編號/距離」供描邊使用
export function patch(mat) {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute float aId; varying float vId; varying float vDist;\n' +
      s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vId=aId; vDist=-mvPosition.z;');
    s.fragmentShader = 'layout(location = 1) out highp vec4 gInfo; varying float vId; varying float vDist;\n' +
      s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gInfo=vec4(normalize(vNormal).xy*(gl_FrontFacing?1.:-1.),vId,vDist);');
  };
  mat.customProgramCacheKey = () => 'px';
  return mat;
}
export function toon(o = {}) { return patch(new THREE.MeshToonMaterial({ gradientMap: ramp, ...o })); }
export const flatMat = toon({ vertexColors: true });
export const glowMat = patch(new THREE.MeshToonMaterial({ gradientMap: ramp, color: 0, emissive: 0xffffff, vertexColors: false }));
// 用頂點色發光
glowMat.vertexColors = true;
{
  const base = glowMat.onBeforeCompile;
  glowMat.onBeforeCompile = (s) => { base(s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor.rgb*1.15;'); };
  glowMat.customProgramCacheKey = () => 'glow';
  glowMat.color.set(0xffffff);
}

export function canvasTex(w, h, draw, { repeat = false, snap = 0 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  draw(g, w, h);
  if (snap) { // 清掉半透明邊緣,維持銳利像素
    const d = g.getImageData(0, 0, w, h);
    for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0;
    g.putImageData(d, 0, 0);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const FSQ = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

export class PixelRenderer {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.r.autoClear = false; this.r.info.autoReset = false;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.BasicShadowMap;
    const o = { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    this.rt = new THREE.WebGLRenderTarget(4, 4, { ...o, count: 2 });
    const l = { type: THREE.HalfFloatType };
    this.b1 = new THREE.WebGLRenderTarget(4, 4, l); this.b2 = new THREE.WebGLRenderTarget(4, 4, l);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
    const mk = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: FSQ, fragmentShader: f, depthTest: false, depthWrite: false });
    this.bright = mk({ t: { value: null }, px: { value: new THREE.Vector2() } }, `varying vec2 vUv; uniform sampler2D t; uniform vec2 px;
      void main(){ vec3 s=vec3(0.); for(int x=0;x<4;x++)for(int y=0;y<4;y++){ vec3 c=min(texture2D(t,vUv+(vec2(x,y)-1.5)*px).rgb,vec3(1.6)); s+=c*smoothstep(.85,1.5,max(c.r,max(c.g,c.b))); } gl_FragColor=vec4(s/16.,1.); }`);
    this.blur = mk({ t: { value: null }, d: { value: new THREE.Vector2() } }, `varying vec2 vUv; uniform sampler2D t; uniform vec2 d;
      void main(){ vec3 s=vec3(0.); float w=0.; for(int i=-5;i<=5;i++){ float k=exp(-float(i*i)/14.); s+=texture2D(t,vUv+d*float(i)).rgb*k; w+=k; } gl_FragColor=vec4(s/w,1.); }`);
    this.post = mk({ c: { value: null }, g: { value: null }, b: { value: null }, flash: { value: 0 } }, `varying vec2 vUv; uniform sampler2D c,g,b; uniform float flash;
      vec4 G(ivec2 p){ return texelFetch(g,clamp(p,ivec2(0),textureSize(g,0)-1),0); }
      float bayer(ivec2 p){ int x=p.x&3,y=p.y&3; int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[y*4+x])+.5)/16.-.5; }
      void main(){
        ivec2 p=ivec2(vUv*vec2(textureSize(c,0))); vec3 col=texelFetch(c,p,0).rgb; vec4 o=G(p);
        float line=0., crease=0.;
        ivec2 D[4]=ivec2[4](ivec2(1,0),ivec2(0,-1),ivec2(-1,0),ivec2(0,1));
        for(int i=0;i<4;i++){ vec4 n=G(p+D[i]);
          if(n.z>.5 && abs(n.z-o.z)>.5 && o.w-n.w>.035+n.w*.012) line=max(line,1.-smoothstep(24.,75.,n.w));
          if(i<2 && n.z>.5 && o.z>.5 && abs(n.w-o.w)<.25+.02*o.w){ float k=length(n.xy-o.xy); crease=max(crease,smoothstep(.45,.8,k)*(1.-smoothstep(10.,34.,o.w))); }
        }
        col=mix(col,col*vec3(.36,.30,.48),crease*.75);
        col=mix(col,vec3(.010,.008,.035),line*.93);
        col+=texture2D(b,vUv).rgb*.5;
        col=mix(col,vec3(1.),flash);
        col=pow(clamp(col,0.,1.),vec3(1./2.2));
        float l=dot(col,vec3(.3,.59,.11)); col=mix(vec3(l),col,1.13); col=mix(col,col*col*(3.-2.*col),.28);
        col=floor(clamp(col+bayer(p)*.022,0.,1.)*36.+.5)/36.;
        gl_FragColor=vec4(col,1.); }`);
  }
  resize(w, h) {
    this.w = w; this.h = h; this.r.setPixelRatio(1); this.r.setSize(w, h, false);
    this.rt.setSize(w, h); this.b1.setSize(w >> 2, h >> 2); this.b2.setSize(w >> 2, h >> 2);
  }
  warm(scene, cam) { this.r.setRenderTarget(this.rt); this.r.compile(scene, cam); this.r.setRenderTarget(null); } // 進關卡時先把所有材質準備好,第一次噴水才不會頓一下
  pass(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.qs, this.qc); }
  render(scene, cam, vm, vmCam) {
    const r = this.r; r.info.reset();
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam);
    if (vm) { r.clearDepth(); r.render(vm, vmCam); }
    const [c, g] = this.rt.textures;
    this.bright.uniforms.t.value = c; this.bright.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.bright, this.b1);
    {
      this.blur.uniforms.t.value = this.b1.texture; this.blur.uniforms.d.value.set(5.5 / this.w, 0); this.pass(this.blur, this.b2);
      this.blur.uniforms.t.value = this.b2.texture; this.blur.uniforms.d.value.set(0, 5.5 / this.h); this.pass(this.blur, this.b1);
    }
    const u = this.post.uniforms; u.c.value = c; u.g.value = g; u.b.value = this.b1.texture; this.pass(this.post, null);
  }
}

// ---------- 手繪感晚霞 ----------
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
export function makeSky() {
  const W = 2400, H = 800, R = rng(77);
  const t = canvasTex(W, H, (g) => {
    // 天空漸層,用網點過渡
    const stops = [[0, 0x2a1468], [.22, 0x43189a], [.42, 0x7a22b4], [.58, 0xbb2fb6], [.72, 0xf0509e], [.84, 0xff8a86], [.94, 0xffc27c], [1, 0xffdf98]];
    const img = g.createImageData(W, H), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let v = y / (H * .86); v = Math.min(1, Math.floor(v * 34 + (B[(y & 3) * 4 + (x & 3)] / 16)) / 34);
      let i = 0; while (i < stops.length - 2 && v > stops[i + 1][0]) i++;
      const f = Math.min(1, (v - stops[i][0]) / (stops[i + 1][0] - stops[i][0])), a = hex(stops[i][1]), b = hex(stops[i + 1][1]), o = (y * W + x) * 4;
      for (let k = 0; k < 3; k++) img.data[o + k] = a[k] + (b[k] - a[k]) * f; img.data[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    g.fillStyle = '#e9c8ff'; for (let i = 0; i < 160; i++) g.fillRect(R() * W | 0, R() * H * .34 | 0, R() < .2 ? 2 : 1, 1);
    // 積雲:同一批圓,由暗到亮一層層往左上縮
    const cloud = (cx, cy, w, h, pal) => {
      const puffs = [];
      const n = 16 + w / 9 | 0;
      for (let i = 0; i < n; i++) { const u = R() * 2 - 1, top = Math.pow(1 - Math.abs(u), .7); const r = (10 + R() * 20) * (w / 190) * (.45 + top * .8); puffs.push([cx + u * w, cy - R() * h * top, r]); }
      for (let i = 0; i < w / 5; i++) { const u = R() * 2 - 1; puffs.push([cx + u * w * 1.15, cy + R() * 7, 5 + R() * 8]); }
      pal.forEach((c, k) => { g.fillStyle = c; for (const [x, y, r] of puffs) {
        if (k > 2 && y > cy - h * .3) continue; const rr = r * (1 - k * .085); if (rr < 1.5) continue; const ox = -k * r * .07, oy = -k * r * .15;
        for (let yy = -rr | 0; yy <= rr; yy += 1) { const half = Math.sqrt(rr * rr - yy * yy); for (const wrap of [0, W, -W]) { const x0 = x + ox - half + wrap; if (x0 < W && x0 + half * 2 > 0) g.fillRect(Math.round(x0), Math.round(y + oy + yy), Math.round(half * 2), 1); } } } });
    };
    const hi = ['#5a1f9c', '#8a2cae', '#c43fb4', '#f566ae', '#ff9dbb'], mid = ['#7a2aa8', '#b53ab2', '#ee5aa8', '#ff8fae', '#ffc9c2'], lo = ['#b23fae', '#e0559f', '#ff7f9c', '#ffaf9e', '#ffe0b8'];
    for (let i = 0; i < 11; i++) cloud(i * W / 11 + R() * 120, 190 + R() * 130, 90 + R() * 120, 60 + R() * 60, hi);
    for (let i = 0; i < 12; i++) cloud(i * W / 12 + R() * 120, 400 + R() * 70, 110 + R() * 130, 70 + R() * 75, mid);
    for (let i = 0; i < 16; i++) cloud(i * W / 16 + R() * 80, 535 + R() * 45, 60 + R() * 90, 20 + R() * 26, lo);
    for (let i = 0; i < 60; i++) { g.fillStyle = ['#d94bb0', '#ff86a8', '#8d2fb4'][i % 3]; const x = R() * W, y = 120 + R() * 430, l = 30 + R() * 110; for (let k = 0; k < 3; k++) g.fillRect(x + k * 9 | 0, y + k * 2 | 0, l - k * 18 | 0, 2); }
    // 遠山與城市剪影
    const ridge = (base, amp, col, s) => { g.fillStyle = col; for (let x = 0; x < W; x += 2) { const a = x / W * Math.PI * 2; const y = base - amp * (.5 + .28 * Math.sin(a * 5 + s) + .16 * Math.sin(a * 13 + s * 2) + .07 * Math.sin(a * 41 + s) + .04 * Math.sin(a * 97)); g.fillRect(x, y | 0, 2, H - y); } };
    ridge(650, 105, '#9a3fae', 1); ridge(668, 70, '#6b2f9c', 4);
    const city = (base, col, win, hmax) => { for (let x = 0; x < W;) { const w = 10 + R() * 24 | 0, h = hmax * (.3 + R() * .7) | 0; g.fillStyle = col; g.fillRect(x, base - h, w, H); if (R() < .4) g.fillRect(x + w / 2 | 0, base - h - 9, 1, 9); g.fillStyle = win; for (let yy = base - h + 4; yy < base; yy += 5) for (let xx = x + 2; xx < x + w - 2; xx += 4) if (R() < .33) g.fillRect(xx, yy, 2, 2); x += w + (R() * 7 | 0); } };
    city(690, '#4b2790', '#ff9ac0', 58); city(700, '#2f1c6b', '#ffcf7a', 44);
    // 節節高升的摩天樓(正前方偏右)
    const tx = 1268, tb = 690; g.fillStyle = '#3c2184';
    for (let i = 0; i < 8; i++) { const y = tb - 62 - i * 17; for (let k = 0; k < 17; k++) { const w = 15 + (17 - k) * -.25 + 5; g.fillRect(tx - w + (k > 13 ? 2 : 0), y - 17 + k, (w - (k > 13 ? 2 : 0)) * 2, 1); } g.fillStyle = '#7be0ff'; g.fillRect(tx - 15, y - 12, 30, 1); g.fillStyle = '#ffb3d0'; for (let q = -12; q < 13; q += 5) g.fillRect(tx + q, y - 7, 2, 3); g.fillStyle = '#3c2184'; }
    g.fillRect(tx - 22, tb - 64, 44, 80); g.fillRect(tx - 8, tb - 214, 16, 18); g.fillRect(tx - 2, tb - 252, 4, 40); g.fillStyle = '#ff5a7a'; g.fillRect(tx - 2, tb - 254, 4, 3);
  });
  t.generateMipmaps = false; t.minFilter = THREE.NearestFilter; t.wrapS = THREE.RepeatWrapping;
  const m = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: t }, tint: { value: new THREE.Vector3(1, 1, 1) } },
    vertexShader: 'out vec3 d; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); }',
    fragmentShader: `in vec3 d; uniform sampler2D t; uniform vec3 tint; layout(location=0) out vec4 c; layout(location=1) out vec4 gi;
      void main(){ vec3 n=normalize(d); float a=atan(n.x,-n.z)/6.2831853+.5; float e=n.y/length(n.xz); float v=.14+e*.62;
      c=vec4(textureLod(t,vec2(a,clamp(v,0.,.998)),0.).rgb*tint,1.); gi=vec4(0.,0.,0.,500.); }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), m); mesh.frustumCulled = false; mesh.renderOrder = -10;
  return mesh;
}
