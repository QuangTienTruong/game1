// Hình vẽ sẵn: nạp tấm hình, tô lại màu sơn, dựng hình phẳng thành tấm nổi để xoay được trong cảnh 3D.
import * as THREE from '../vendor/three.module.min.js';
import { U, RIGHT, TOCAM } from './render.js';
import { XE2D, TAM } from './xe2d.js';

const load = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = new URL(u, import.meta.url).href; });
export const texOf = im => { const t = new THREE.Texture(im); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = false; t.needsUpdate = true; return t; };
const xeIm = await load('hinh/xe.png'), xeT = texOf(xeIm);
// đọc điểm màu qua WebGL chứ không qua canvas 2D, vì canvas làm sai màu ở chỗ độ đục được dùng làm mã
const doc = im => { const c = document.createElement('canvas'), g = c.getContext('webgl2', { premultipliedAlpha: false }) || c.getContext('webgl'), t = g.createTexture(), f = g.createFramebuffer(), o = new Uint8Array(im.width * im.height * 4); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); g.readPixels(0, 0, im.width, im.height, g.RGBA, g.UNSIGNED_BYTE, o); g.getExtension('WEBGL_lose_context')?.loseContext(); return o; };
const xeA = doc(xeIm);

// Lấy trung bình màu trong phạm vi một điểm ảnh của game, nên thu nhỏ hay xoay vẫn giữ nét vẽ.
// Bánh xe: tâm và bán kính tính theo điểm chạm đất; trong vòng vành thì vẽ nan quay đè lên nan tĩnh của hình gốc.
// Độ đục trong tấm hình là mã: 1 giữ nguyên màu, .67 là nước sơn (đổi màu được), .33 là chân chống (ẩn khi chạy)
const TAP = /* glsl */`uniform sampler2D map; uniform vec3 paint; uniform float ref,park,quay,nhoe; uniform vec4 bx[2]; uniform vec4 tr; varying vec2 u;
  vec4 tap(vec2 q){ vec4 c=texture2D(map,q); if(c.a<.2) return vec4(0.); if(c.a<.5) return park>.5?vec4(c.rgb,1.):vec4(0.); if(c.a<.8&&ref>0.){ float k=dot(c.rgb,vec3(.3,.59,.11))/ref; float pl=dot(paint,vec3(.3,.59,.11)); c.rgb=k<1.?paint*mix(k,1.,pl<.2?.35:0.):mix(paint,vec3(1.),clamp((k-1.)*(pl<.2?.3:.5)*(ref>.6?1.6:.75),0.,.85)); } return vec4(c.rgb,1.); }
  vec4 lan(vec2 q, vec4 c){ if(quay<-90.||c.a<.5) return c; if(texture2D(map,q).a<.8) return c;
    for(int i=0;i<2;i++){ vec4 b=bx[i]; if(b.z<=0.) continue; vec2 d=(q-b.xy)*vec2(1024.,1168.)*2.; float a=d.x/tr.x, h=(a*tr.y-d.y)/tr.z; float r=length(vec2(a,h))/b.z; if(r>1.03) continue; if(b.w>0.&&abs(h+.01)<.075&&a>-.075) continue;
      float g=atan(h,a)+quay, k=dot(c.rgb,vec3(.3,.59,.11));
      if(r>.80){ if(k<.32) c.rgb*=mix(step(.5,fract(g*2.5465))*.75+.72,1.1,nhoe*.6); }
      else if(r>.70) { if(fract(g*.31831)<.22) c.rgb=mix(c.rgb,vec3(.95),.55); }
      else if(r>.26){ float f=abs(fract(g*tr.w/6.2832)-.5)*2., e=smoothstep(.50,.62,f+.10*(r-.45)); vec3 s=mix(vec3(.10,.10,.12),vec3(.80,.82,.86),e); s=mix(s,vec3(.36,.37,.40)+.10*e,nhoe); c.rgb=mix(c.rgb,s,.86); } }
    return c; }
  vec4 pick(){ vec2 a=dFdx(u),b=dFdy(u); vec4 s=vec4(0.); for(int i=0;i<9;i++){ vec2 q=u+a*(mod(float(i),3.)-1.)/3.+b*(floor(float(i)/3.)-1.)/3.; s+=lan(q,tap(q)); } return s; }`;
const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
export function artMat(tex, paint = null, ref = 0) {
  const uniforms = { map: { value: tex }, paint: { value: new THREE.Vector3() }, ref: { value: paint ? ref : 0 }, park: { value: 1 }, quay: { value: -99 }, nhoe: { value: 0 }, bx: { value: [new THREE.Vector4(), new THREE.Vector4()] }, tr: { value: new THREE.Vector4(1, 0, 1, 5) }, uLight: U.uLight, uNight: U.uNight };
  if (paint) { const n = parseInt(paint.slice(1), 16); uniforms.paint.value.set((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); }
  const m = new THREE.ShaderMaterial({ uniforms, side: THREE.DoubleSide, vertexShader: VS, fragmentShader: `uniform vec3 uLight; uniform float uNight; ${TAP}
    void main(){ vec4 s=pick(); if(s.a<4.5) discard; vec3 c=s.rgb/s.a; c=mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); float l=dot(uLight,vec3(.3,.59,.11)); gl_FragColor=vec4(c*mix(vec3(l),uLight,.35+.65*uNight)*1.12,.515); }` });
  m.userData.depth = new THREE.ShaderMaterial({ uniforms, side: THREE.DoubleSide, vertexShader: VS, fragmentShader: `#include <packing>\n${TAP} void main(){ if(tap(u).a<.5) discard; gl_FragColor=packDepthToRGBA(gl_FragCoord.z); }` });
  return m;
}

/* ---------- khối ướm: mỗi khối là các mặt phẳng [x, y, z, d] ---------- */
const hop = (x, y0, y1, z0, z1) => [[1, 0, 0, x], [-1, 0, 0, x], [0, 1, 0, y1], [0, -1, 0, -y0], [0, 0, 1, z1], [0, 0, -1, -z0]];
const nem = (p, x0, y0, x1, y1) => { const o = p.map(([z, y], i) => { const [z2, y2] = p[(i + 1) % p.length], a = y2 - y, b = z - z2, l = Math.hypot(a, b); return [0, b / l, a / l, (b * y + a * z) / l]; }); const k = (x0 - x1) / (y1 - y0), l = Math.hypot(1, k); for (const s of [1, -1]) o.push([s / l, k / l, 0, (x0 + k * y0) / l]); return o; };
const KHOI = {
  may: [hop(.045, 0, .62, -.92, -.32), hop(.045, 0, .62, .3, .9), hop(.13, .22, .7, -.95, -.05), hop(.12, .6, .84, -.95, -.1), hop(.14, .2, .32, -.2, .35), hop(.16, .3, .82, .2, .42), hop(.14, .78, 1.04, .2, .46), hop(.1, 1, 1.3, .2, .34)],
  vf: [nem([[-1.6, .25], [1.6, .25], [1.6, .85], [1.45, .98], [-1.6, .98]], .84, .25, .8, .98), nem([[-1.6, .9], [.72, .9], [.3, 1.6], [-1.5, 1.62]], .8, .9, .66, 1.62), hop(.84, 0, .68, .68, 1.4), hop(.84, 0, .68, -1.4, -.68)],
  vios: [nem([[-2.15, .25], [2.2, .25], [2.2, .6], [1.95, .78], [1, .92], [-1.6, .98], [-2.1, .95]], .87, .25, .8, .95), nem([[-1.95, .9], [1.3, .84], [.25, 1.4], [-.7, 1.44], [-1.1, 1.36]], .8, .9, .58, 1.45), hop(.86, 0, .62, .95, 1.6), hop(.86, 0, .62, -1.6, -.95)],
};
const tam = new Map();
// Trả về tấm nổi của một góc vẽ (0 nhìn từ trước, 1 nhìn từ sau). Nhìn đúng góc vẽ thì khớp hình gốc, xoay đi thì nổi khối.
function sheet(name, i) {
  const key = name + i; if (tam.has(key)) return tam.get(key); const e = XE2D[key], hv = 2, A = xeA, car = !!e.X, wb = { vf: 2.07, vios: 2.55 }[name] || 1.22, zr = e.zr ?? (car ? -wb / 2 : -.62);
  const Z = e.Z || [(e.F[0] - e.R[0]) / wb, (e.F[1] - e.R[1]) / wb], s = Math.abs(Z[0]) / 265, X = e.X || (i ? [-240 * s, -84 * s] : [240 * s, (Z[0] < 0 ? 84 : -84) * s]), V = e.V || Math.abs(Z[0]) * wb * 1.004, ox = e.o || 0, O = [e.R[0] - zr * Z[0] - ox * X[0], e.R[1] - zr * Z[1] - ox * X[1]];
  const det = Z[0] * X[1] - Z[1] * X[0], inv = (a, b) => [(Z[0] * b - Z[1] * a) / det, (a * X[1] - b * X[0]) / det], D = inv(0, V), S = KHOI[car ? name : 'may'], st = car ? 12 : 13, nx = Math.ceil(e.w / st), ny = Math.ceil(e.h / st), H = new Float32Array((nx + 1) * (ny + 1)), B = [];
  for (let b = 0; b <= ny; b++) for (let a = 0; a <= nx; a++) {
    const [x, z] = inv(a * st - O[0], b * st - O[1]); let hit = -99, near = 99, nt = 0;
    for (const P of S) { let lo = -40, hi = 40; const L = P.map(([p, q, r, d]) => { const k = p * D[0] + q + r * D[1], c = p * x + r * z - d; if (Math.abs(k) < 1e-6) { if (c > 0) hi = -99; } else if (k > 0) hi = Math.min(hi, -c / k); else lo = Math.max(lo, -c / k); return [k, c]; }); if (hi >= lo) { hit = Math.max(hit, hi); continue; } let u = -4, v = 4; const f = t => { let m = -99; for (const [k, c] of L) m = Math.max(m, k * t + c); return m; }; for (let n = 0; n < 26; n++) { const g = u + (v - u) / 3, h = v - (v - u) / 3; f(g) < f(h) ? v = h : u = g; } const m = f(u); if (m < near) { near = m; nt = u; } }
    H[b * (nx + 1) + a] = hit > -99 ? hit : nt; B.push([x, z]);
  }
  for (let n = 0; n < (car ? 4 : 3); n++) { const G = H.slice(); for (let b = 1; b < ny; b++) for (let a = 1; a < nx; a++) { const k = b * (nx + 1) + a; H[k] = (G[k] * 2 + G[k - 1] + G[k + 1] + G[k - nx - 1] + G[k + nx + 1]) / 6; } }
  const pos = [], uv = [], ix = [], [W, Hh] = TAM; B.forEach(([x, z], k) => { const t = H[k], a = k % (nx + 1), b = Math.floor(k / (nx + 1)); pos.push(x + D[0] * t, t, z + D[1] * t); uv.push((e.at[0] + Math.min(a * st, e.w - 1) / hv) / W, (e.at[1] + Math.min(b * st, e.h - 1) / hv) / Hh); });
  for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++) { let on = false; for (let y = 0; y <= st / hv && !on; y++) for (let x = 0; x <= st / hv; x++) { const p = e.at[0] + Math.floor(a * st / hv) + x, q = e.at[1] + Math.floor(b * st / hv) + y; if (p < W && q < Hh && A[(q * W + p) * 4 + 3] > 9) { on = true; break; } } if (!on) continue; const k = b * (nx + 1) + a; ix.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.3; const o = { g, s: Math.sign(Z[0]), ref: e.ref }; tam.set(key, o); return o;
}
const mats = new Map(), V3 = new THREE.Vector3();
// b.w = 1: bánh sau có ống bô hoặc hộp số che ngang, chừa phần đó ra
function banh(U, name, i) { const e = XE2D[name + i], car = !!e.X, wb = { vf: 2.07, vios: 2.55 }[name] || 1.22, zx = (e.F[0] - e.R[0]) / wb, zy = (e.F[1] - e.R[1]) / wb, V = e.V || Math.abs(zx) * wb * 1.004, [W, H] = TAM; [e.F, e.R].forEach((p, n) => { const gan = n === i, r = car ? (gan ? .33 : .31) : gan ? .27 : .238, x = p[0], y = p[1] - V * r; U.bx.value[n].set((e.at[0] + x / 2) / W, (e.at[1] + y / 2) / H, r, n && !car ? 1 : 0); }); U.tr.value.set(zx, zy, V, car ? 5 : name === 'wave' || name === 'sirius' ? 9 : 5); }
const paintMat = (name, i, c, pk) => { const k = name + i + c + pk; if (!mats.has(k)) { const m = artMat(xeT, c, XE2D[name + i].ref); m.uniforms.park.value = pk; banh(m.uniforms, name, i); mats.set(k, m); } return mats.get(k); };
export const coHinh = name => !!XE2D[name + 0];
// xe vẽ sẵn: tự chọn góc nhìn trước hay sau và lật gương theo hướng xe đang quay
export class ArtCar {
  constructor() { this.m = new THREE.Mesh(); this.m.castShadow = true; this.i = -1; this.pk = 1; this.a = 0; this.nh = 0; this.b = new THREE.Mesh(); this.b.scale.x = -1; this.b.visible = false; this.m.add(this.b); const t = this; this.m.onBeforeRender = this.b.onBeforeRender = function (r, s, c, g, mt) { if (!mt.uniforms?.quay) return; mt.uniforms.quay.value = t.a; mt.uniforms.nhoe.value = t.nh; mt.uniformsNeedUpdate = true; }; } // b: nửa bên kia, chỉ hiện khi nhìn dọc thân xe
  set(name, paint, goc) { this.name = name; this.paint = goc ? null : paint; this.i = -1; this.turn(0); }
  park(on) { on = on ? 1 : 0; if (on !== this.pk) { this.pk = on; this.i = -1; } }
  // mv: quãng đường vừa đi. Góc quay riêng từng xe dù nhiều xe dùng chung một chất liệu
  spin(mv) { const v = Math.min(mv / .3, .36); if (mv > .0005) this.a = (this.a + v) % 62.8318; this.nh = this.nh + ((mv > .0005 ? Math.min(1, mv / .32) * .62 : 0) - this.nh) * .1; }
  turn(yaw) {
    const x = Math.sin(yaw), z = Math.cos(yaw), t = x * TOCAM.x + z * TOCAM.z, r = x * RIGHT.x + z * RIGHT.z, i = t > (this.v === 0 ? -.06 : .06) ? 0 : 1, o = sheet(this.name, i), f = r * o.s > (this.f === 1 ? -.06 : .06) ? 1 : -1;
    if (i !== this.i || f !== this.f || this.i < 0) { this.i = this.v = i; this.f = f; const m = this.m; m.geometry = o.g; m.scale.x = f; m.material = paintMat(this.name, i, this.paint, this.pk); m.customDepthMaterial = m.material.userData.depth; this.b.geometry = o.g; this.b.material = m.material; this.b.position.z = i ? .03 : -.03; }
    this.b.visible = Math.abs(r) < .5 && this.name !== 'vf' && this.name !== 'vios';
  }
}
// xe đậu ven đường: đặt sẵn theo ma trận, không cần xoay lại
export function xeDau(name, paint, goc, mat) { const c = new ArtCar(), e = mat.elements; c.set(name, paint, goc); c.turn(Math.atan2(e[8], e[10])); const m = c.m, k = new THREE.Matrix4().makeScale(m.scale.x, 1, 1); m.matrixAutoUpdate = false; m.matrix.copy(mat).multiply(k); return m; }
