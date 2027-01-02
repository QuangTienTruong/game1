// Bộ dựng hình khối: gom nhiều khối nhỏ thành một mesh có màu theo đỉnh + mã chất liệu (aMat).
import * as THREE from '../vendor/three.module.min.js';

// Mã chất liệu, vẽ bằng hoa văn pixel trong shader (xem render.js)
export const M = { PLAIN: 0, ROOF: 1, BRICK: 2, LEAF: 3, FINE: 3.3, BARK: 4, METAL: 5, WALL: 6, GLASS: 7, LAMP: 8, GLOW: 9,
  ROAD: 10, WALK: 11, GRASS: 12, PAVER: 13, WATER: 14, TACTILE: 15, WOOD: 16, SOLID: 17, FLOWER: 18, GLOSS: 19, GUTTER: 20, CURB: 21, STONE: 22, PUDDLE: 23, FROND: 24, CLOTH: 25, RGB: 26, SIGN: 27, FLOOD: 28, LED: 29, GLASS2: 30, PANEL: 31, MARBLE: 32, BONG: 33, THAM: 34, LAM: 35 };

const cols = new Map();
export function col(hex) {
  let c = cols.get(hex);
  if (!c) { c = new THREE.Color(hex); cols.set(hex, c); }
  return c;
}
const flat = g => (g.index ? g.toNonIndexed() : g);
const BOX = flat(new THREE.BoxGeometry(1, 1, 1));
const BLOB = flat(new THREE.IcosahedronGeometry(1, 1)); BLOB.setAttribute('normal', BLOB.attributes.position.clone());
const BOX2 = flat(new THREE.BoxGeometry(1.7, 1.7, 1.7));
// thân thể, quần áo, vỏ xe: xếp nhiều vòng bầu dục chồng lên nhau, pháp tuyến mượt.
// vòng: [y, rx, rz trước, rz sau, lệch z, độ vuông]; độ vuông 2 là bầu dục, lớn hơn thì vuông vức hơn
const loftC = new Map();
export function loftGeo(rs, seg = 12) {
  const key = seg + '|' + rs.map(r => r.map(v => (+v).toFixed(3)).join()).join(';'); let g = loftC.get(key); if (g) return g;
  const p = [], ix = []; for (const [y, rx, f, bk = f, oz = 0, k = 2] of rs) for (let i = 0; i < seg; i++) { const a = (i + .5) / seg * Math.PI * 2, c = Math.sin(a), d = Math.cos(a), P = v => Math.sign(v) * Math.abs(v) ** (2 / k); p.push(P(c) * rx, y, oz + P(d) * (d > 0 ? f : bk)); }
  const n = rs.length; for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg, c = a + seg, d = b + seg; ix.push(a, b, d, a, d, c); }
  for (const [j, s] of [[0, 1], [n - 1, 0]]) { const r = rs[j], c = p.length / 3; p.push(0, r[0], r[4] || 0); for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; s ? ix.push(c, b, a) : ix.push(c, a, b); } }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); g = g.toNonIndexed(); loftC.set(key, g); return g;
}
const BUD = flat(new THREE.IcosahedronGeometry(1, 0)); BUD.setAttribute('normal', BUD.attributes.position.clone());
const BALL = flat(new THREE.IcosahedronGeometry(1, 2)); BALL.setAttribute('normal', BALL.attributes.position.clone());
const DOME = flat(new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2));
const cylCache = new Map();
function cylGeo(rt, seg) {
  const k = rt.toFixed(2) + '|' + seg;
  if (!cylCache.has(k)) cylCache.set(k, flat(new THREE.CylinderGeometry(rt, 1, 1, seg)));
  return cylCache.get(k);
}
const TYRE = flat(new THREE.TorusGeometry(1, .2, 6, 20)); TYRE.rotateY(Math.PI / 2);
const RIM = flat(new THREE.TorusGeometry(1, .07, 4, 18)); RIM.rotateY(Math.PI / 2);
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

// ---- bộ khối cạnh sắc cho người và xe: mặt phẳng, không bo tròn ----
const crisp = g => { const f = flat(g); f.deleteAttribute('normal'); if (f.attributes.uv) f.deleteAttribute('uv'); f.computeVertexNormals(); return f; };
// hộp vát cạnh: bx, by, bz là bề vát trên từng trục
function chamfer(w, h, d, bx, by, bz) {
  const X = w / 2, Y = h / 2, Z = d / 2, p = [], q = (...v) => { for (const i of [0, 1, 2, 0, 2, 3]) if (v[i]) p.push(...v[i]); }, t = (a, b, c) => p.push(...a, ...b, ...c);
  const fix = (v, n) => { const [a, b, c] = v, u = b.map((k, i) => k - a[i]), w2 = c.map((k, i) => k - a[i]); return (u[1] * w2[2] - u[2] * w2[1]) * n[0] + (u[2] * w2[0] - u[0] * w2[2]) * n[1] + (u[0] * w2[1] - u[1] * w2[0]) * n[2] < 0 ? v.reverse() : v; };
  for (const s of [-1, 1]) {
    q(...fix([[s * X, -Y + by, -Z + bz], [s * X, Y - by, -Z + bz], [s * X, Y - by, Z - bz], [s * X, -Y + by, Z - bz]], [s, 0, 0])); q(...fix([[-X + bx, s * Y, -Z + bz], [X - bx, s * Y, -Z + bz], [X - bx, s * Y, Z - bz], [-X + bx, s * Y, Z - bz]], [0, s, 0])); q(...fix([[-X + bx, -Y + by, s * Z], [X - bx, -Y + by, s * Z], [X - bx, Y - by, s * Z], [-X + bx, Y - by, s * Z]], [0, 0, s]));
    for (const e of [-1, 1]) {
      q(...fix([[s * X, e * (Y - by), -Z + bz], [s * X, e * (Y - by), Z - bz], [s * (X - bx), e * Y, Z - bz], [s * (X - bx), e * Y, -Z + bz]], [s, e, 0])); q(...fix([[s * X, -Y + by, e * (Z - bz)], [s * X, Y - by, e * (Z - bz)], [s * (X - bx), Y - by, e * Z], [s * (X - bx), -Y + by, e * Z]], [s, 0, e])); q(...fix([[-X + bx, s * Y, e * (Z - bz)], [X - bx, s * Y, e * (Z - bz)], [X - bx, s * (Y - by), e * Z], [-X + bx, s * (Y - by), e * Z]], [0, s, e]));
      for (const f of [-1, 1]) t(...fix([[s * X, e * (Y - by), f * (Z - bz)], [s * (X - bx), e * Y, f * (Z - bz)], [s * (X - bx), e * (Y - by), f * Z]], [s, e, f]));
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
const NUT = chamfer(2, 2, 2, .52, .52, .52), NUB = crisp(new THREE.OctahedronGeometry(1.12, 0)), CAP = crisp(new THREE.SphereGeometry(1.03, 8, 3, Math.PI / 8, Math.PI * 2, 0, Math.PI / 2)), HTYRE = crisp(new THREE.TorusGeometry(1, .2, 4, 14)), HRIM = crisp(new THREE.TorusGeometry(1, .08, 4, 14)); HTYRE.rotateY(Math.PI / 2); HRIM.rotateY(Math.PI / 2);
const hardC = new Map(); function hard(k, f) { let g = hardC.get(k); if (!g) hardC.set(k, g = f()); return g; }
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

// mảng số tự nới rộng, ghi nhanh hơn Array thường nhiều lần
const FREE = []; // dùng lại vùng nhớ cũ cho lần dựng sau
class Buf {
  constructor() { this.a = FREE.pop() || new Float32Array(12288); this.length = 0; }
  room(k) { const need = this.length + k; if (need > this.a.length) { const b = new Float32Array(Math.max(need, this.a.length * 2)); b.set(this.a.subarray(0, this.length)); this.a = b; } return this.a; }
  push(x, y, z) { if (y === undefined) { this.room(1)[this.length++] = x; return; } const a = this.room(3), i = this.length; a[i] = x; a[i + 1] = y; a[i + 2] = z; this.length = i + 3; }
  done() { const r = this.a.slice(0, this.length); if (FREE.length < 8) FREE.push(this.a); this.a = null; return r; }
}
export class Builder {
  constructor(sharp = false) { this.sharp = sharp; this.p = new Buf(); this.n = new Buf(); this.c = new Buf(); this.m = new Buf(); this.stack = []; this.mat = new THREE.Matrix4(); }
  push(x, y, z, ry = 0) {
    this.stack.push(this.mat.clone());
    this.mat.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z));
    return this;
  }
  pop() { this.mat = this.stack.pop(); return this; }
  geo(g, local, hex, mat) { m4.multiplyMatrices(this.mat, local); return this.emit(g, col(hex), mat); }
  emit(g, c, mat, C, D) { // chép đỉnh của g qua ma trận m4
    nm.getNormalMatrix(m4); const E = m4.elements, F = nm.elements, a = g.attributes.position.array, b = g.attributes.normal.array, k = a.length, p = this.p.room(k), n = this.n.room(k), o = this.c.room(k), t = this.m.room(k / 3), i0 = this.p.length, j0 = this.m.length;
    for (let i = 0, j = 0; i < k; i += 3, j++) {
      let x = a[i], y = a[i + 1], z = a[i + 2]; const u = i0 + i;
      p[u] = E[0] * x + E[4] * y + E[8] * z + E[12]; p[u + 1] = E[1] * x + E[5] * y + E[9] * z + E[13]; p[u + 2] = E[2] * x + E[6] * y + E[10] * z + E[14];
      x = b[i]; y = b[i + 1]; z = b[i + 2]; const X = F[0] * x + F[3] * y + F[6] * z, Y = F[1] * x + F[4] * y + F[7] * z, Z = F[2] * x + F[5] * y + F[8] * z, l = 1 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1);
      n[u] = X * l; n[u + 1] = Y * l; n[u + 2] = Z * l;
      if (C) { o[u] = C[i]; o[u + 1] = C[i + 1]; o[u + 2] = C[i + 2]; t[j0 + j] = D[j]; } else { o[u] = c.r; o[u + 1] = c.g; o[u + 2] = c.b; t[j0 + j] = mat; }
    }
    this.p.length += k; this.n.length += k; this.c.length += k; this.m.length += k / 3; return this;
  }
  // x,z là tâm; y là đáy của khối
  box(x, y, z, w, h, d, hex, mat = 0, rx = 0, ry = 0, rz = 0) {
    q.setFromEuler(e.set(rx, ry, rz));
    return this.geo(BOX, new THREE.Matrix4().compose(P.set(x, y + h / 2, z), q, S.set(w, h, d)), hex, mat);
  }
  // đùn mặt bên: pts là đường viền [z, y], bề ngang đổi theo chiều cao từ h0 (y0) tới h1 (y1)
  prof(pts, h0, h1, y0, y1, hex, mat = 0) {
    const k = 'p' + pts.join() + h0 + h1 + y0 + y1, g = hard(k, () => {
      const V = pts.map(([z, y]) => new THREE.Vector2(z, y)), cw = THREE.ShapeUtils.isClockWise(V), p = [], X = y => h0 + (h1 - h0) * Math.max(0, Math.min(1, (y - y0) / (y1 - y0))), at = (i, s) => [s * X(V[i].y), V[i].y, V[i].x];
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V, [])) for (const s of [-1, 1]) { const A = at(a, s), B = at(b, s), C = at(c, s), n = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]); p.push(...A, ...(n * s > 0 ? [...B, ...C] : [...C, ...B])); }
      for (let i = 0; i < V.length; i++) { const j = (i + 1) % V.length, a = at(i, -1), b = at(i, 1), c = at(j, 1), d = at(j, -1); p.push(...(!cw ? [...a, ...b, ...c, ...a, ...c, ...d] : [...a, ...c, ...b, ...a, ...d, ...c])); }
      const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.computeVertexNormals(); return o;
    });
    return this.geo(g, new THREE.Matrix4(), hex, mat);
  }
  // khối hộp thuôn: đáy w x d, đỉnh tw x td, đỉnh lệch oz
  trap(x, y, z, w, h, d, tw, td, oz, hex, mat = 0) {
    const k = [w, h, d, tw, td, oz].join(); let g = rboxCache.get(k);
    if (!g) { g = BOX.clone(); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const t = a.getY(i) > 0; a.setXYZ(i, a.getX(i) * (t ? tw : w), t ? h : 0, a.getZ(i) * (t ? td : d) + (t ? oz : 0)); } g.deleteAttribute('normal'); g.computeVertexNormals(); rboxCache.set(k, g); }
    return this.geo(g, new THREE.Matrix4().makeTranslation(x, y, z), hex, mat);
  }
  prism(x, y, z, w, h, d, hex, mat = M.ROOF, ry = 0) {
    q.setFromEuler(e.set(0, ry, 0));
    return this.geo(PRISM, new THREE.Matrix4().compose(P.set(x, y, z), q, S.set(w, h, d)), hex, mat);
  }
  cyl(x, y, z, r, h, hex, mat = 0, taper = 1, seg = 8) {
    return this.geo(this.cg(taper, seg), new THREE.Matrix4().compose(P.set(x, y + h / 2, z), q.identity(), S.set(r, h, r)), hex, mat);
  }
  cg(t, seg) { if (this.sharp === 2) return cylGeo(t, Math.min(12, Math.max(4, seg))); if (!this.sharp) return cylGeo(t, seg); const n = seg > 12 ? 12 : seg > 7 ? 8 : seg > 4 ? 4 : seg; return hard('c' + t.toFixed(2) + n, () => { const g = new THREE.CylinderGeometry(t, 1, 1, n); if (n === 4) g.rotateY(Math.PI / 4); return crisp(g); }); }
  tube(x1, y1, z1, x2, y2, z2, r, hex, mat = 0, taper = 1, seg = 6) {
    v.set(x2 - x1, y2 - y1, z2 - z1); const L = v.length();
    q.setFromUnitVectors(UP, v.normalize());
    return this.geo(this.cg(taper, seg), new THREE.Matrix4().compose(P.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2), q, S.set(r, L, r)), hex, mat);
  }
  blob(x, y, z, rx, ry, rz, hex, mat = 0, fine = false) {
    if (this.sharp === 2) return this.geo(fine && Math.max(rx, ry, rz) > .12 ? BALL : Math.max(rx, ry, rz) > .028 ? BLOB : BOX2, new THREE.Matrix4().compose(P.set(x, y, z), q.identity(), S.set(rx, ry, rz)), hex, mat);
    if (this.sharp) return this.geo(fine || Math.max(rx, ry, rz) > .05 ? NUT : Math.max(rx, ry, rz) > .03 ? NUB : BOX2, new THREE.Matrix4().compose(P.set(x, y, z), q.identity(), S.set(rx, ry, rz)), hex, mat);
    return this.geo(fine ? BALL : (mat === M.LEAF || mat === M.FINE) && rx < .2 ? BUD : BLOB, new THREE.Matrix4().compose(P.set(x, y, z), q.identity(), S.set(rx, ry, rz)), hex, mat);
  }
  nu(x, y, z, r, hex, mat = 0, ry = r) { return this.geo(BUD, new THREE.Matrix4().compose(P.set(x, y, z), q.identity(), S.set(r, ry, r)), hex, mat); } // nụ hoa, bóng đèn: ít mặt cho nhẹ máy
  dome(x, y, z, rx, ry, rz, hex, mat = 0) {
    return this.geo(this.sharp === true ? CAP : DOME, new THREE.Matrix4().compose(P.set(x, y, z), q.identity(), S.set(rx, ry, rz)), hex, mat);
  }
  // khối bo tròn: tâm đáy như box()
  rbox(x, y, z, w, h, d, r, hex, mat = 0, rx = 0, ry = 0, rz = 0) {
    q.setFromEuler(e.set(rx, ry, rz));
    if (this.sharp) { const e2 = Math.min(r * .75, w * .3, h * .3, d * .3); return e2 < .012 ? this.geo(BOX, new THREE.Matrix4().compose(P.set(x, y + h / 2, z), q, S.set(w, h, d)), hex, mat) : this.geo(hard([w, h, d, e2].map(k => k.toFixed(3)).join(), () => chamfer(w, h, d, e2, e2, e2)), new THREE.Matrix4().compose(P.set(x, y + h / 2, z), q, S.set(1, 1, 1)), hex, mat); }
    return this.geo(rboxGeo(w, h, d, r), new THREE.Matrix4().compose(P.set(x, y + h / 2, z), q, S.set(1, 1, 1)), hex, mat);
  }
  // tay chân: ống thuôn, hai đầu tròn
  limb(x1, y1, z1, x2, y2, z2, r1, r2, hex, mat = 0) {
    if (this.sharp) { const X = x2 - x1, Y = y2 - y1, Z = z2 - z1, l = Math.hypot(X, Y, Z) || 1, a = r1 * .55 / l, b = r2 * .55 / l; return this.tube(x1 - X * a, y1 - Y * a, z1 - Z * a, x2 + X * b, y2 + Y * b, z2 + Z * b, r1 * 1.12, hex, mat, r2 / r1, r1 > .045 ? 8 : 5); }
    this.tube(x1, y1, z1, x2, y2, z2, r1, hex, mat, r2 / r1, 10);
    this.blob(x1, y1, z1, r1, r1, r1, hex, mat); return this.blob(x2, y2, z2, r2, r2, r2, hex, mat);
  }
  // sharp = 2: khối mịn cho người, nón, vỏ xe đời mới
  loft(x, y, z, rs, hex, mat = 0, seg = 12, rx = 0, ry = 0, rz = 0) { seg = Math.max(6, Math.round(seg * .75)); q.setFromEuler(e.set(rx, ry, rz)); return this.geo(loftGeo(rs, seg), new THREE.Matrix4().compose(P.set(x, y, z), q, S.set(1, 1, 1)), hex, mat); }
  // đoạn tay chân từ A tới B, rs: [t, r, r trước sau]
  seg(A, B, rs, hex, mat = 0, seg = 10) { seg = Math.max(6, Math.round(seg * .75)); v.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]); const L = v.length(); q.setFromUnitVectors(UP, v.normalize()); return this.geo(loftGeo(rs.map(([t, r, f = r, k = 2]) => [t * L, r, f, f, 0, k]), seg), new THREE.Matrix4().compose(P.set(...A), q, S.set(1, 1, 1)), hex, mat); }
  // mảng lá quay mặt về camera (camera không bao giờ xoay): tâm và vành; aMat lẻ dần ra vành để shader cắt mép thành từng chiếc lá
  // N: hướng sáng chung của cả tán [x,y,z], fine: lá li ti
  pad(x, y, z, rx, ry, hex, N, fine = false, up = .75) {
    const E = this.mat.elements, X = E[0] * x + E[4] * y + E[8] * z + E[12], Y = E[1] * x + E[5] * y + E[9] * z + E[13], Z = E[2] * x + E[6] * y + E[10] * z + E[14], c = col(hex), m0 = fine ? 3.25 : 3, n = 8, dome = Math.min(rx, ry) * .45;
    const V = i => { if (i < 0) return [X + .612 * dome, Y + .5 * dome, Z + .612 * dome, 0, 0, 0]; const a = i / n * 6.2832 + .39, u = Math.cos(a) * rx, w = Math.sin(a) * ry; return [X + u * .7071 - w * .3536, Y + w * .866, Z - u * .7071 - w * .3536, Math.cos(a), Math.sin(a), 1]; };
    for (let i = 0; i < n; i++) for (const k of [-1, i, i + 1]) { const v = V(k), a = N[0] + v[3] * .35 - v[4] * .2, b = N[1] + v[4] * up + .12, d = N[2] - v[3] * .35 - v[4] * .2, l = 1 / (Math.hypot(a, b, d) || 1); this.p.push(v[0], v[1], v[2]); this.n.push(a * l, b * l, d * l); this.c.push(c.r, c.g, c.b); this.m.push(m0 + v[5] * .2); }
    return this;
  }
  rod(x1, y1, z1, x2, y2, z2, r1, r2, hex, mat = 0) { return this.tube(x1, y1, z1, x2, y2, z2, r1, hex, mat, r2 / r1, 5); } // que mảnh, không bịt đầu
  lathe(x, y, z, prof, sx, sz, hex, mat = 0, rx = 0) {
    q.setFromEuler(e.set(rx, 0, 0));
    return this.geo(this.sharp === true ? hard('l' + prof.join(), () => crisp(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(r, .001) * 1.05, y)), 8, Math.PI / 8))) : latheGeo(prof), new THREE.Matrix4().compose(P.set(x, y, z), q, S.set(sx, 1, sz)), hex, mat);
  }
  tyre(x, y, z, r, hex) {
    return this.geo(this.sharp === true ? HTYRE : TYRE, new THREE.Matrix4().compose(P.set(x, y, z), q.identity(), S.set(r, r, r)), hex, 0);
  }
  ring(x, y, z, r, th, hex, mat = 0) { // vành bánh mảnh
    return this.geo(this.sharp === true ? HRIM : RIM, new THREE.Matrix4().compose(P.set(x, y, z), q.identity(), S.set(th, r, r)), hex, mat);
  }
  // ghép một mesh đã dựng sẵn (có màu và chất liệu)
  merge(g, x, y, z, ry = 0, s = 1) {
    m4.multiplyMatrices(this.mat, new THREE.Matrix4().makeRotationY(ry).scale(v.set(s, s, s)).setPosition(x, y, z));
    return this.emit(g, null, 0, g.attributes.color.array, g.attributes.aMat.array);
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
    for (let i = 1; i < pts.length - 1; i++) for (const k of [0, i, i + 1]) put(pts[k][0], y1 + (pts[k][2] || 0), pts[k][1], 0, 1, 0);
    if (y1 > y0) for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
      for (const [p, y] of [[a, y0], [b, y0], [b, y1], [a, y0], [b, y1], [a, y1]]) put(p[0], y, p[1], nx, 0, nz);
    }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p.done(), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.n.done(), 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.c.done(), 3));
    g.setAttribute('aMat', new THREE.BufferAttribute(this.m.done(), 1));
    const a = g.attributes.position.array, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < a.length; i += 3) for (let k = 0; k < 3; k++) { const t = a[i + k]; if (t < lo[k]) lo[k] = t; if (t > hi[k]) hi[k] = t; }
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), a.length ? Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 : 0); return g;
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
// bông mai năm cánh in hai mặt cờ
export const bongMai = (b, x, y, z, R, c = '#ffd24a', n = '#c8321f', m = 0) => { for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 1.571; b.tube(x + Math.cos(a) * R * .58, y + Math.sin(a) * R * .58, z - .034, x + Math.cos(a) * R * .58, y + Math.sin(a) * R * .58, z + .034, R * .46, c, m, 1, 10); } b.tube(x, y, z - .044, x, y, z + .044, R * .24, n, m, 1, 8); };
