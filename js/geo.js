// Bộ dựng hình khối: gom nhiều khối nhỏ thành một mesh có màu theo đỉnh + mã chất liệu (aMat).
import * as THREE from '../vendor/three.module.min.js';

// Mã chất liệu, vẽ bằng hoa văn pixel trong shader (xem render.js)
export const M = { PLAIN: 0, ROOF: 1, BRICK: 2, LEAF: 3, BARK: 4, METAL: 5, WALL: 6, GLASS: 7, LAMP: 8, GLOW: 9,
  ROAD: 10, WALK: 11, GRASS: 12, PAVER: 13, WATER: 14, TACTILE: 15, WOOD: 16, SOLID: 17, FLOWER: 18 };

const cols = new Map();
export function col(hex) {
  let c = cols.get(hex);
  if (!c) { c = new THREE.Color(hex); cols.set(hex, c); }
  return c;
}
const flat = g => (g.index ? g.toNonIndexed() : g);
const BOX = flat(new THREE.BoxGeometry(1, 1, 1));
const BLOB = flat(new THREE.IcosahedronGeometry(1, 1)); BLOB.setAttribute('normal', BLOB.attributes.position.clone());
const BALL = flat(new THREE.IcosahedronGeometry(1, 2)); BALL.setAttribute('normal', BALL.attributes.position.clone());
const DOME = flat(new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2));
const cylCache = new Map();
function cylGeo(rt, seg) {
  const k = rt.toFixed(2) + '|' + seg;
  if (!cylCache.has(k)) cylCache.set(k, flat(new THREE.CylinderGeometry(rt, 1, 1, seg)));
  return cylCache.get(k);
}
const TYRE = flat(new THREE.TorusGeometry(1, .2, 6, 20)); TYRE.rotateY(Math.PI / 2);
const PRISM = (() => { // mái dốc: đáy 1x1, cao 1, sống mái chạy theo trục x
  const p = [], n = [], s = Math.SQRT1_2;
  const t = (a, b, c, nn) => { p.push(...a, ...b, ...c); n.push(...nn, ...nn, ...nn); };
  const A = [-.5, 0, .5], B = [.5, 0, .5], C = [.5, 0, -.5], D = [-.5, 0, -.5], E = [-.5, 1, 0], F = [.5, 1, 0];
  t(A, B, F, [0, s, s]); t(A, F, E, [0, s, s]); t(C, D, E, [0, s, -s]); t(C, E, F, [0, s, -s]);
  t(B, C, F, [1, 0, 0]); t(D, A, E, [-1, 0, 0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  return g;
})();

// hộp bo tròn mọi cạnh, pháp tuyến mượt
const rboxCache = new Map();
function rboxGeo(w, h, d, r) {
  const k = [w, h, d, r].map(x => x.toFixed(3)).join(); if (rboxCache.has(k)) return rboxCache.get(k);
  r = Math.min(r, w / 2, h / 2, d / 2) * .999; const n = 5, g = flat(new THREE.BoxGeometry(2, 2, 2, n, n, n)), a = g.attributes.position, b = g.attributes.normal, H = [w / 2, h / 2, d / 2], v = [0, 0, 0];
  const map = (t, half) => { const s = Math.sign(t), u = Math.abs(t); return s * (u > .55 ? half - r + r * Math.tan((u - .55) / .45 * Math.PI / 4) : u / .55 * (half - r)); };
  for (let i = 0; i < a.count; i++) {
    for (let j = 0; j < 3; j++) v[j] = map(a.getComponent(i, j), H[j]);
    const c = v.map((t, j) => Math.max(-(H[j] - r), Math.min(H[j] - r, t))), e = v.map((t, j) => t - c[j]), l = Math.hypot(...e) || 1;
    a.setXYZ(i, c[0] + e[0] / l * r, c[1] + e[1] / l * r, c[2] + e[2] / l * r); b.setXYZ(i, e[0] / l, e[1] / l, e[2] / l);
  }
  rboxCache.set(k, g); return g;
}
const latheCache = new Map();
function latheGeo(prof) {
  const k = prof.join(); if (!latheCache.has(k)) latheCache.set(k, flat(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(r, .001), y)), 14)));
  return latheCache.get(k);
}

const m4 = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), q = new THREE.Quaternion(),
  e = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

export class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.stack = []; this.mat = new THREE.Matrix4(); }
  push(x, y, z, ry = 0) {
    this.stack.push(this.mat.clone());
    this.mat.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z));
    return this;
  }
  pop() { this.mat = this.stack.pop(); return this; }
  geo(g, local, hex, mat) {
    m4.multiplyMatrices(this.mat, local); nm.getNormalMatrix(m4);
    const a = g.attributes.position, b = g.attributes.normal, c = col(hex);
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(m4); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(b, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      this.c.push(c.r, c.g, c.b); this.m.push(mat);
    }
    return this;
  }
  // x,z là tâm; y là đáy của khối
  box(x, y, z, w, h, d, hex, mat = 0, rx = 0, ry = 0, rz = 0) {
    q.setFromEuler(e.set(rx, ry, rz));
    return this.geo(BOX, new THREE.Matrix4().compose(P.set(x, y + h / 2, z), q, S.set(w, h, d)), hex, mat);
  }
  prism(x, y, z, w, h, d, hex, mat = M.ROOF, ry = 0) {
    q.setFromEuler(e.set(0, ry, 0));
    return this.geo(PRISM, new THREE.Matrix4().compose(P.set(x, y, z), q, S.set(w, h, d)), hex, mat);
  }
  cyl(x, y, z, r, h, hex, mat = 0, taper = 1, seg = 8) {
    return this.geo(cylGeo(taper, seg), new THREE.Matrix4().compose(P.set(x, y + h / 2, z), q.identity(), S.set(r, h, r)), hex, mat);
  }
  tube(x1, y1, z1, x2, y2, z2, r, hex, mat = 0, taper = 1, seg = 6) {
    v.set(x2 - x1, y2 - y1, z2 - z1); const L = v.length();
    q.setFromUnitVectors(UP, v.normalize());
    return this.geo(cylGeo(taper, seg), new THREE.Matrix4().compose(P.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2), q, S.set(r, L, r)), hex, mat);
  }
  blob(x, y, z, rx, ry, rz, hex, mat = 0, fine = false) {
    return this.geo(fine ? BALL : BLOB, new THREE.Matrix4().compose(P.set(x, y, z), q.identity(), S.set(rx, ry, rz)), hex, mat);
  }
  dome(x, y, z, rx, ry, rz, hex, mat = 0) {
    return this.geo(DOME, new THREE.Matrix4().compose(P.set(x, y, z), q.identity(), S.set(rx, ry, rz)), hex, mat);
  }
  // khối bo tròn: tâm đáy như box()
  rbox(x, y, z, w, h, d, r, hex, mat = 0, rx = 0, ry = 0, rz = 0) {
    q.setFromEuler(e.set(rx, ry, rz));
    return this.geo(rboxGeo(w, h, d, r), new THREE.Matrix4().compose(P.set(x, y + h / 2, z), q, S.set(1, 1, 1)), hex, mat);
  }
  // tay chân: ống thuôn, hai đầu tròn
  limb(x1, y1, z1, x2, y2, z2, r1, r2, hex, mat = 0) {
    this.tube(x1, y1, z1, x2, y2, z2, r1, hex, mat, r2 / r1, 10);
    this.blob(x1, y1, z1, r1, r1, r1, hex, mat); return this.blob(x2, y2, z2, r2, r2, r2, hex, mat);
  }
  lathe(x, y, z, prof, sx, sz, hex, mat = 0, rx = 0) {
    q.setFromEuler(e.set(rx, 0, 0));
    return this.geo(latheGeo(prof), new THREE.Matrix4().compose(P.set(x, y, z), q, S.set(sx, 1, sz)), hex, mat);
  }
  tyre(x, y, z, r, hex) {
    return this.geo(TYRE, new THREE.Matrix4().compose(P.set(x, y, z), q.identity(), S.set(r, r, r)), hex, 0);
  }
  // tấm phẳng nằm ngang
  flat(x0, z0, x1, z1, y, hex, mat = M.PLAIN) {
    return this.poly([[x0, z0], [x0, z1], [x1, z1], [x1, z0]], y, y, hex, mat);
  }
  // đa giác lồi (ngược chiều kim đồng hồ nhìn từ trên), kèm thành bên nếu y0<y1
  poly(pts, y0, y1, hex, mat) {
    const c = col(hex), put = (x, y, z, nx, ny, nz) => {
      v.set(x, y, z).applyMatrix4(this.mat); this.p.push(v.x, v.y, v.z);
      v.set(nx, ny, nz).transformDirection(this.mat); this.n.push(v.x, v.y, v.z);
      this.c.push(c.r, c.g, c.b); this.m.push(mat);
    };
    for (let i = 1; i < pts.length - 1; i++) for (const k of [0, i, i + 1]) put(pts[k][0], y1, pts[k][1], 0, 1, 0);
    if (y1 > y0) for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
      for (const [p, y] of [[a, y0], [b, y0], [b, y1], [a, y0], [b, y1], [a, y1]]) put(p[0], y, p[1], nx, 0, nz);
    }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.m, 1));
    g.computeBoundingSphere();
    return g;
  }
}
export function roundRect(x0, z0, x1, z1, r) {
  const pts = [];
  for (const [cx, cz, a0] of [[x0 + r, z0 + r, 90], [x0 + r, z1 - r, 180], [x1 - r, z1 - r, 270], [x1 - r, z0 + r, 0]])
    for (let i = 0; i <= 4; i++) {
      const a = (a0 + i * 22.5) * Math.PI / 180;
      // góc đo theo (x, -z) để đi ngược chiều kim đồng hồ khi nhìn từ trên
      pts.push([cx + Math.cos(a) * r, cz - Math.sin(a) * r]);
    }
  return pts;
}
// Số ngẫu nhiên có hạt giống để thành phố luôn dựng giống nhau
export function rng(seed) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
