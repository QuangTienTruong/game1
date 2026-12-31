// Mạng đường thật của Mỹ Tho (đã thu nhỏ): nút giao, đoạn đường cong, đèn tín hiệu, tra cứu mặt đất.
import D from './mapdata.js';
export { D };
export const S = D.scale, VH = D.side, BOUNDS = D.bounds, real = (x, z) => [x * S, z * S];
export const nodes = D.nodes.map(([x, z], id) => ({ id, x, z, out: [], round: null, lit: false, phase: (id * 7.3) % 26, cut: 0 }));
for (const r of D.rounds) { const n = nodes[r.node]; n.round = r; n.name = r.name; }
export const segs = [];
for (const e of D.edges) {
  const pair = [];
  for (const rev of [false, true]) {
    const p = rev ? [...e.p].reverse() : e.p, n = p.length, g = { id: segs.length, a: nodes[rev ? e.b : e.a], b: nodes[rev ? e.a : e.b], name: e.n, k: e.k, half: D.half[e.k], med: e.k === 5 && e.n === 'Hùng Vương' ? 1 : 0, p, cum: [0], nx: [], nz: [] };
    for (let i = 1; i < n; i++) g.cum.push(g.cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; g.nx.push(-(b[1] - a[1]) / l); g.nz.push((b[0] - a[0]) / l); } // pháp tuyến phải
    g.L = g.cum[n - 1]; segs.push(g); pair.push(g); g.a.out.push(g);
  }
  pair[0].rev = pair[1]; pair[1].rev = pair[0];
}
// vị trí và hướng tại (s, lệch phải off)
export function pos(g, s, off, o = {}) {
  s = Math.max(0, Math.min(g.L, s)); const c = g.cum; let i = Math.min(c.length - 2, Math.floor(s / g.L * (c.length - 1))); while (i > 0 && c[i] > s) i--; while (i < c.length - 2 && c[i + 1] < s) i++;
  const t = (s - c[i]) / (c[i + 1] - c[i] || 1), a = g.p[i], b = g.p[i + 1]; let nx = g.nx[i] + (g.nx[i + 1] - g.nx[i]) * t, nz = g.nz[i] + (g.nz[i + 1] - g.nz[i]) * t; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
  o.x = a[0] + (b[0] - a[0]) * t + nx * off; o.z = a[1] + (b[1] - a[1]) * t + nz * off; o.rx = nx; o.rz = nz; o.dx = nz; o.dz = -nx; return o;
}
// khoảng lùi của từng nhánh tại nút giao
const outDir = g => { const q = pos(g, 0, 0); return Math.atan2(q.dz, q.dx); };
for (const n of nodes) {
  for (const g of n.out) {
    const a = outDir(g); let cut = 0;
    if (n.round) cut = n.round.r + 14; else for (const h of n.out) { if (h === g) continue; let t = Math.abs(Math.atan2(Math.sin(outDir(h) - a), Math.cos(outDir(h) - a))); if (t > 2.6) { cut = Math.max(cut, 2); continue; } cut = Math.max(cut, Math.min(28, (h.half + g.half * Math.cos(t)) / Math.max(.35, Math.sin(t)) + 1.6)); }
    g.cutA = g.rev.cutB = Math.min(cut, g.L * .36);
  }
  n.lit = !n.round && n.out.length >= 3 && n.out.some(g => g.k >= 3) && n.out.every(g => g.L > 40);
  const a0 = outDir(n.out.reduce((a, b) => b.k > a.k ? b : a)); for (const g of n.out) g.rev.grp = Math.abs(Math.cos(outDir(g) - a0)) > .7 ? 0 : 1;
}
for (const g of segs) { g.zebra = g.b.lit && g.L > 44; g.boxB = g.cutB + (g.zebra ? 4.6 : .8); g.boxA = g.cutA + (g.rev.b.lit && g.L > 44 ? 4.6 : .8); }
export function signal(n, grp, t) { if (!n.lit) return 'g'; const k = (t + n.phase + (grp ? 13 : 0)) % 26; return k < 10 ? 'g' : k < 12 ? 'y' : 'r'; }

/* ---------- lưới tra cứu đường gần nhất ---------- */
const CELL = 24, grid = new Map(), ck = (x, z) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
export const samples = [];
for (const g of segs) for (let s = 0; s < g.L; s += 6) { const q = pos(g, s, 0); samples.push({ g, s, x: q.x, z: q.z }); if (g.id % 2 === 0) { const k = ck(q.x, q.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push({ g, s, x: q.x, z: q.z }); } }
// đoạn đường gần nhất; hướng (hx,hz) để chọn chiều
export function locate(x, z, hx = 0, hz = 0, R = 1) {
  let b = null, bd = 1e9; const X = Math.floor(x / CELL), Z = Math.floor(z / CELL);
  for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (const q of grid.get((X + i) * 4096 + Z + j) || []) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) { bd = d; b = q; } }
  if (!b) return null; let g = b.g, s = b.s, q; for (let i = 0; i < 3; i++) { q = pos(g, s, 0); s += (x - q.x) * q.dx + (z - q.z) * q.dz; s = Math.max(0, Math.min(g.L, s)); }
  q = pos(g, s, 0); let off = (x - q.x) * q.rx + (z - q.z) * q.rz; if (hx * q.dx + hz * q.dz < 0) { g = g.rev; s = g.L - s; off = -off; q = pos(g, s, 0); }
  return { g, s, off, d: Math.hypot(x - q.x, z - q.z), q };
}

// cầu tàu du lịch: thân cầu nằm dọc bờ (z), hai cầu dẫn nối ra từ lối mở ở lan can bờ sông. ra: [x, z của lan can bờ]; len: chỗ bắc ván lên tàu
export const CAU = { x0: 159, x1: 197.2, z: 84.6, h: 1.5, w: 1.3, ra: [[165, 70.3], [184.8, 73.4]], go: 168.3 };
/* ---------- ảnh phân loại mặt đất: 0 đất, 1 đường, 2 nước, 3 vỉa hè ---------- */
const PX = 1.6, W = Math.ceil((BOUNDS[2] - BOUNDS[0]) * PX), H = Math.ceil((BOUNDS[3] - BOUNDS[1]) * PX);
export function drawPolys(c, list) { for (const poly of list) { c.beginPath(); for (const r of poly) { for (let i = 0; i < r.length; i += 2) i ? c.lineTo(r[i], r[i + 1]) : c.moveTo(r[0], r[1]); c.closePath(); } c.fill('evenodd'); } }
const kinds = (() => {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.scale(PX, PX); c.translate(-BOUNDS[0], -BOUNDS[1]);
  c.fillStyle = '#00f'; drawPolys(c, D.water); c.fillStyle = '#0f0'; drawPolys(c, D.walk); c.fillStyle = '#0f6'; drawPolys(c, D.deck); drawPolys(c, D.spand); c.fillStyle = '#f00'; drawPolys(c, D.road); drawPolys(c, D.spanr);
  const d = c.getImageData(0, 0, W, H).data, k = new Uint8Array(W * H); for (let i = 0; i < k.length; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; k[i] = r > 127 ? 1 : b > 127 ? 2 : g > 100 ? 3 : 0; if (k[i] === 3 && b > 60) k[i] = 7; }
  for (const [x0, z0, x1, z1] of [[CAU.x0, CAU.z - CAU.h, CAU.x1, CAU.z + CAU.h], ...CAU.ra.map(([x, z]) => [x - CAU.w, z - 1, x + CAU.w, CAU.z])]) for (let j = Math.floor((z0 - .2 - BOUNDS[1]) * PX); j <= (z1 + .2 - BOUNDS[1]) * PX; j++) for (let i = Math.floor((x0 - .2 - BOUNDS[0]) * PX); i <= (x1 + .2 - BOUNDS[0]) * PX; i++) if (k[j * W + i] === 2) k[j * W + i] = 11; // cầu tàu: đi bộ được
  return k;
})();
export const kind = (x, z) => kind8(x, z) & 3, kindBo = (x, z) => { const k = kind8(x, z); return k === 11 ? 2 : k & 3; }, // kindBo: coi như chưa có cầu tàu
   deckAt = (x, z) => kind8(x, z) === 7; // 7: vỉa hè trên mặt nước
function kind8(x, z) { const i = Math.floor((x - BOUNDS[0]) * PX), j = Math.floor((z - BOUNDS[1]) * PX); return i < 0 || j < 0 || i >= W || j >= H ? 0 : kinds[j * W + i]; }
export const onRoad = (x, z) => kind(x, z) === 1;
export function streetAt(x, z) { for (const n of nodes) if (n.round && Math.hypot(n.x - x, n.z - z) < n.round.r + 14) return n.name; const l = locate(x, z); return l && l.d < l.g.half + VH + 3.5 ? 'Đường ' + l.g.name.replace(/^Đường /, '').replace(/^huyện/, 'huyện') : 'Khu dân cư'; }
// đoạn đường nằm trên cầu: hai bên đều là vỉa hè trên mặt nước
export function onBridge(g, s) { const a = pos(g, s, g.half + 2.8), b = pos(g, s, -g.half - 2.8); return deckAt(a.x, a.z) && deckAt(b.x, b.z); }
export const findNode = (a, b) => nodes.find(n => n.out.some(g => g.name === a) && n.out.some(g => g.name === b));

/* ---------- vật cản xoay tùy ý, chia ô ---------- */
const col = new Map(), CC = 16, key = (x, z) => Math.floor(x / CC) * 8192 + Math.floor(z / CC);
export function addBox(x, z, w, d, ry) { const o = { x, z, hx: w / 2, hz: d / 2, c: Math.cos(ry), s: Math.sin(ry) }, R = Math.hypot(w, d) / 2 + 1; reg(o, x, z, R); }
export function addPost(x, z, r) { reg({ x, z, r }, x, z, r + 1); }
function reg(o, x, z, R) { for (let i = Math.floor((x - R) / CC); i <= Math.floor((x + R) / CC); i++) for (let j = Math.floor((z - R) / CC); j <= Math.floor((z + R) / CC); j++) { const k = i * 8192 + j; if (!col.has(k)) col.set(k, []); col.get(k).push(o); } }
export function hitAt(x, z, r) { for (const o of col.get(key(x, z)) || []) { const X = x - o.x, Z = z - o.z; if (o.r) { if (X * X + Z * Z < (o.r + r) ** 2) return o; } else if (Math.abs(X * o.c - Z * o.s) < o.hx + r && Math.abs(X * o.s + Z * o.c) < o.hz + r) return o; } return null; }
// lan can: đoạn thẳng không ai bước qua được
const rao = new Map(), RC = 8, rk = (x, z) => Math.floor(x / RC) * 8192 + Math.floor(z / RC);
export function addRail(x0, z0, x1, z1) { const o = [x0, z0, x1, z1]; for (const k of new Set([rk(x0, z0), rk(x1, z1), rk((x0 + x1) / 2, (z0 + z1) / 2)])) { if (!rao.has(k)) rao.set(k, []); rao.get(k).push(o); } }
// đi thẳng từ a tới b có cắt lan can nào không
export function quaRao(ax, az, bx, bz) {
  const X = bx - ax, Z = bz - az, x0 = Math.floor((Math.min(ax, bx) - 1.5) / RC), x1 = Math.floor((Math.max(ax, bx) + 1.5) / RC), z0 = Math.floor((Math.min(az, bz) - 1.5) / RC), z1 = Math.floor((Math.max(az, bz) + 1.5) / RC);
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) for (const r of rao.get(i * 8192 + j) || []) { const u = r[2] - r[0], v = r[3] - r[1], d = X * v - Z * u; if (Math.abs(d) < 1e-9) continue; const t = ((r[0] - ax) * v - (r[1] - az) * u) / d, s = ((r[0] - ax) * Z - (r[1] - az) * X) / d; if (t >= 0 && t <= 1 && s >= -.06 && s <= 1.06) return true; }
  return false;
}
export const postsNear = (x, z) => col.get(key(x, z)) || [];
