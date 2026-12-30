// Cầu Quay và Cầu Nguyễn Trãi: cầu vồng cao bắc dài qua rạch Bảo Định. Người, xe trên cầu lấy cao độ từ lift(x, z).
import { M, col } from './geo.js';
import { segs, pos, addBox, VH } from './net.js';

const H = 3.1, UP = 21, DOWN = 27, EDGE = VH - .25, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = t => (t = clamp(t, 0, 1)) * t * (3 - 2 * t);
const find = (road, x, z) => segs.filter(g => g.name === road && g.L > 150).sort((a, b) => Math.hypot(a.a.x - x, a.a.z - z) - Math.hypot(b.a.x - x, b.a.z - z))[0];
export const SPANS = [['Cầu Quay', 'Đinh Bộ Lĩnh', 323, -74, 10, 42, 1], ['Cầu Nguyễn Trãi', 'Nguyễn Văn Giác', 352, -283, 16, 48, 0]].map(([name, road, x, z, w0, w1, steel]) => {
  const g = find(road, x, z), a = g.cutA + 1, b = Math.max(a + UP + 12, w1) + DOWN, S = []; for (let s = a; s <= b; s += 2) S.push({ s, ...pos(g, s, 0, {}) });
  const X = S.map(p => p.x), Z = S.map(p => p.z), m = g.half + EDGE; return { name, g, a, b, w0, w1, steel, S, box: [Math.min(...X) - m, Math.min(...Z) - m, Math.max(...X) + m, Math.max(...Z) + m] };
});
export const rise = (p, s) => H * Math.min(sm((s - p.a) / UP), sm((p.b - s) / DOWN));
// điểm (x, z) nằm trên cầu nào: { p, s, off } hoặc null
export function on(x, z, more = 0) {
  for (const p of SPANS) { const [x0, z0, x1, z1] = p.box; if (x < x0 - more || x > x1 + more || z < z0 - more || z > z1 + more) continue; let b = null, bd = 1e9; for (const q of p.S) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) { bd = d; b = q; } } const s = b.s + (x - b.x) * b.dx + (z - b.z) * b.dz, off = (x - b.x) * b.rx + (z - b.z) * b.rz; if (s > p.a && s < p.b && Math.abs(off) < p.g.half + EDGE + more) return { p, s, off, q: b }; }
  return null;
}
export const lift = (x, z) => { const o = on(x, z); return o ? rise(o.p, o.s) : 0; };
// độ dốc theo hướng (dx, dz): dương là đang lên dốc
export function grade(x, z, dx, dz) { const o = on(x, z); return o ? (rise(o.p, o.s + .5) - rise(o.p, o.s - .5)) * (dx * o.q.dx + dz * o.q.dz) : 0; }
export const liftS = (g, s) => { for (const p of SPANS) { if (g === p.g) return rise(p, s); if (g === p.g.rev) return rise(p, g.L - s); } return 0; };
export const inSpan = (g, s) => SPANS.some(p => g === p.g ? s > p.a && s < p.b : g === p.g.rev && g.L - s > p.a && g.L - s < p.b);

export function plan(put, take) {
  for (const p of SPANS) {
    const { g } = p, q = {}; for (let s = p.a; s < p.b - .1; s += 4) { const e = Math.min(p.b, s + 4), m = (s + e) / 2; pos(g, m, 0, q); put({ k: 'span', x: q.x, z: q.z, p, s0: s, s1: e }); const ry = Math.atan2(q.dx, q.dz); for (const o of [-1, 1]) { pos(g, m, o * (g.half + EDGE - .15), q); addBox(q.x, q.z, .5, e - s + .3, ry); if (rise(p, m) > .3) { pos(g, m, o * (g.half + EDGE + 2.4), q); take(q.x, q.z, 5, e - s + 1, ry, 1); } } }
    for (const [s, o] of [[p.a + 5, 1], [p.b - 7, -1]]) { const c = [1, -1].map(k => { const q = pos(g, s, k * (g.half + EDGE - .7), {}); q.ry = Math.atan2(-k * q.rx, -k * q.rz); return q; }).sort((u, v) => v.rx * 0 + (u.x + u.z) - (v.x + v.z))[0]; put({ k: 'spanname', ry: c.ry, x: c.x, z: c.z, n: p.name, y: rise(p, s) }); }
  }
}
function quad(b, A, B, C, D, hex, mat, n) { // tứ giác bất kỳ, n là hướng nhìn thấy
  const c = col(hex), u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [D[0] - A[0], D[1] - A[1], D[2] - A[2]]; let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...N) || 1, P = [A, B, C, A, C, D]; if (N[0] * n[0] + N[1] * n[1] + N[2] * n[2] < 0) { l = -l; P = [A, C, B, A, D, C]; }
  for (const p of P) { b.p.push(...p); b.n.push(N[0] / l, N[1] / l, N[2] / l); b.c.push(c.r, c.g, c.b); b.m.push(mat); }
}
export const DRAWS = sign => ({
  span(b, { p, s0, s1 }) {
    const { g } = p, h = g.half, E = h + EDGE, CON = '#d8d1c0', RAIL = p.steel ? '#2f8a7c' : '#ece6d6', at = (s, o, y) => { const q = pos(g, s, o, {}); return [q.x, y, q.z]; };
    for (let s = s0; s < s1 - .01; s += 2) {
      const e = Math.min(s1, s + 2), y0 = rise(p, s), y1 = rise(p, e), m = (s + e) / 2, wet = m > p.w0 - 1 && m < p.w1 + 1, up = [0, 1, 0], n = pos(g, m, 0, {});
      quad(b, at(s, -h, y0 + .013), at(e, -h, y1 + .013), at(e, h, y1 + .013), at(s, h, y0 + .013), '#54525f', M.ROAD, up);
      for (const k of [-1, 1]) {
        const N = [n.rx * k, 0, n.rz * k], I = [-N[0], 0, -N[2]]; quad(b, at(s, k * h, y0 + .17), at(e, k * h, y1 + .17), at(e, k * E, y1 + .17), at(s, k * E, y0 + .17), '#a89a92', M.WALK, up); quad(b, at(s, k * h, y0), at(e, k * h, y1), at(e, k * h, y1 + .17), at(s, k * h, y0 + .17), '#e4ddcc', M.PLAIN, I); quad(b, at(s, k * h, y0 + .175), at(e, k * h, y1 + .175), at(e, k * (h + .3), y1 + .175), at(s, k * (h + .3), y0 + .175), '#e4ddcc', M.PLAIN, up);
        const lo = y => wet ? y - .75 : -.2; quad(b, at(s, k * E, lo(y0)), at(e, k * E, lo(y1)), at(e, k * E, y1 + .3), at(s, k * E, y0 + .3), CON, wet ? M.FLOOD : M.WALL, N); quad(b, at(s, k * (E - .3), y0 + .3), at(e, k * (E - .3), y1 + .3), at(e, k * E, y1 + .3), at(s, k * E, y0 + .3), CON, M.PLAIN, up); quad(b, at(s, k * (E - .3), y0 + .15), at(e, k * (E - .3), y1 + .15), at(e, k * (E - .3), y1 + .3), at(s, k * (E - .3), y0 + .3), CON, M.PLAIN, I);
        const A = at(s, k * (E - .15), y0), B = at(e, k * (E - .15), y1); b.box(A[0], A[1] + .3, A[2], .13, 1.02, .13, RAIL, M.METAL); b.tube(A[0], A[1] + 1.32, A[2], B[0], B[1] + 1.32, B[2], .075, RAIL, M.METAL, 1, 5);
        if (p.steel) { b.tube(A[0], A[1] + .85, A[2], B[0], B[1] + .85, B[2], .045, RAIL, M.METAL, 1, 4); b.tube(A[0], A[1] + .55, A[2], B[0], B[1] + .55, B[2], .045, RAIL, M.METAL, 1, 4);
          const V = s => { const t = clamp((s - p.w0 + 2) / (p.w1 - p.w0 + 4), 0, 1); return t > 0 && t < 1 ? Math.sin(t * Math.PI) * 4.4 : 0; }, u = V(s), v = V(e); if (u || v) { b.tube(A[0], A[1] + 1.2 + u, A[2], B[0], B[1] + 1.2 + v, B[2], .19, RAIL, M.METAL, 1, 6); if (u > .4) { b.tube(A[0], A[1] + 1.2, A[2], A[0], A[1] + 1.2 + u, A[2], .06, RAIL, M.METAL, 1, 4); if (v > .4) b.tube(A[0], A[1] + 1.3, A[2], B[0], B[1] + 1.1 + v, B[2], .045, RAIL, M.METAL, 1, 4); } } }
        else for (let i = 1; i < 6; i++) { const t = i / 6; b.box(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + .3, A[2] + (B[2] - A[2]) * t, .07, 1, .07, RAIL); }
      }
      // trụ cầu dưới nước và mố cầu hai đầu
      if (wet && Math.abs((m - p.w0) % 9 - 4.5) < 1.01) { const q = pos(g, m, 0, {}); b.push(q.x, 0, q.z, Math.atan2(q.dx, q.dz)); const y = (y0 + y1) / 2; for (const o of [-h * .75, h * .75]) b.rbox(o, -2.4, 0, 1.3, y + 1.3, 1.1, .2, '#b8b0a0', M.WALL); b.box(0, y - 1.5, 0, E * 1.9, .8, 1.5, '#c9c2b2', M.WALL); b.pop(); }
      if (Math.round((s - p.a) / 2) % 7 === 2) { const k = Math.round((s - p.a) / 14) % 2 ? 1 : -1, q = pos(g, s + 1, k * (E - .75), {}), y = (y0 + y1) / 2 + .17; b.push(q.x, y, q.z, Math.atan2(-q.rx * k, -q.rz * k)); b.cyl(0, 0, 0, .16, .5, '#3a4a52'); b.cyl(0, .4, 0, .075, 5, '#3a4a52', M.METAL, .8); b.limb(0, 5.35, 0, 0, 5.75, 1.5, .06, .05, '#3a4a52'); b.box(0, 5.66, 1.55, .32, .1, .8, '#3a4a52'); b.box(0, 5.6, 1.55, .24, .07, .66, '#fff0c4', M.LAMP); b.pop(); }
    }
  },
  spanname(b, { x, z, y, n, ry }) { b.push(x, y + .17, z, ry); const w = n.length * .24 + .5; for (const o of [-1, 1]) b.rbox(o * (w / 2 + .1), 0, 0, .16, 2.1, .18, .03, '#d8d1c0', M.WALL); b.rbox(0, 1.2, 0, w + .1, .8, .12, .03, '#17609a'); sign(b, n.toUpperCase(), 0, 1.25, .07, w, .7, '#17609a', '#ffffff', '#ffffff'); b.pop(); },
});
