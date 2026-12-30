// Hai du thuyền dựng bằng khối: tàu trắng ba tầng chở tour và tàu gỗ cổ điển. Vẽ thẳng ở độ phân giải của game nên xoay hướng nào nét vẫn sắc.
// Hệ tọa độ: +z là mũi tàu, y = 0 là mặt nước.
import * as THREE from '../vendor/three.module.min.js';
import { Builder, M, col, bongMai } from './geo.js';

const KINH = M.GLASS2, A3 = new THREE.Vector3(), B3 = new THREE.Vector3(), N3 = new THREE.Vector3();
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function tu(b, P, hex, m = 0) { // tứ giác a, b (dưới), c, d (trên), nhìn từ ngoài vào; pháp tuyến chung cho cả miếng để bậc sáng gọn
  const [a, , c] = P; A3.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); B3.set(P[3][0] - P[1][0], P[3][1] - P[1][1], P[3][2] - P[1][2]); N3.crossVectors(A3, B3).normalize().transformDirection(b.mat); const k = col(hex);
  for (const i of [0, 1, 2, 0, 2, 3]) { A3.set(...P[i]).applyMatrix4(b.mat); b.p.push(A3.x, A3.y, A3.z); b.n.push(N3.x, N3.y, N3.z); b.c.push(k.r, k.g, k.b); b.m.push(m); }
}
const vo = (b, A, B, hex, m = 0, kin = true) => { for (let i = 0; i < A.length - (kin ? 0 : 1); i++) { const j = (i + 1) % A.length; tu(b, [A[i], A[j], B[j], B[i]], hex, m); } };
const nap = (b, A, hex, m = 0, dy = 0) => b.poly(A.map(p => [p[0], p[2], p[1] + dy]), 0, 0, hex, m);
// viền mặt bằng của một tầng: đuôi vuông, mạn thẳng, mũi bo. n: số ô mỗi mạn, k: số ô vòng mũi
const vien = (y, zs, zf, w, nose, n = 6, k = 8, vu = 2.4) => { const o = []; for (let i = 0; i < n; i++) o.push([-w, y, zs + (zf - zs) * i / n]); for (let i = 0; i <= k; i++) { const a = i / k * Math.PI, c = -Math.cos(a), s = Math.sin(a), P = v => Math.sign(v) * Math.abs(v) ** (2 / vu); o.push([w * P(c), y, zf + nose * P(s)]); } for (let i = n - 1; i >= 0; i--) o.push([w, y, zs + (zf - zs) * i / n]); return o; };
// thân tàu: bề ngang thu dần về mũi, mạn nhô cao dần về mũi
const than = (Z, wf, yf) => { const o = Z.map(z => [-wf(z), yf(z), z]); return [...o, ...Z.slice().reverse().map(z => [wf(z), yf(z), z])]; };
// dải cửa kính chạy theo vách: mỗi ô một tấm, có vệt sáng chéo; bo: các ô bỏ trống
function kinh(b, A, B, t0, t1, i0, i1, o = {}) {
  const { le = .09, c = ['#27506f', '#3f7797', '#a9d3e2'], kh = '#dfe6ec', bo = [] } = o;
  for (let i = i0; i < i1; i++) {
    if (bo.includes(i)) continue; const j = (i + 1) % A.length, L = Math.hypot(A[j][0] - A[i][0], A[j][2] - A[i][2]) || 1, u0 = le / L, at = (u, t) => mix(mix(A[i], A[j], u), mix(B[i], B[j], u), t); if (L < .25) continue;
    const p = at(0, .5), q = at(1, .5), nx = -(q[2] - p[2]) / L, nz = (q[0] - p[0]) / L, O = (v, d) => [v[0] + nx * d, v[1] + .3 * d, v[2] + nz * d], w = (a, e, s, f, d, h, m) => tu(b, [O(at(a, s), d), O(at(e, s), d), O(at(e, f), d), O(at(a, f), d)], h, m), d = t1 - t0;
    if (kh) w(u0 * .3, 1 - u0 * .3, t0 - .035, t1 + .035, .02, kh, 0); w(u0, 1 - u0, t0, t1, .045, c[0], KINH); w(u0, 1 - u0, t0 + d * .55, t1, .06, c[1], KINH);
    const s = .12 + (i * .37 % .3), e = .13, X = v => u0 + (1 - 2 * u0) * v; tu(b, [O(at(X(s), t0 + d * .1), .075), O(at(X(s + e), t0 + d * .1), .075), O(at(X(s + e + .22), t1 - d * .08), .075), O(at(X(s + .22), t1 - d * .08), .075)], c[2], KINH);
  }
}
// lan can: trụ và tay vịn chạy theo một đường gấp khúc
function lan(b, P, h, c, o = {}) {
  const { b2 = .95, r = .045, hang = [1, .52], cr = c, song = 0, mr = 0 } = o;
  for (let i = 0; i < P.length - 1; i++) { const p = P[i], q = P[i + 1], L = Math.hypot(q[0] - p[0], q[2] - p[2]); if (L < .05) continue; for (const k of hang) b.tube(p[0], p[1] + h * k, p[2], q[0], q[1] + h * k, q[2], k === 1 ? r * 1.25 : r * .8, cr, mr, 1, 4);
    const n = Math.max(1, Math.round(L / b2)); for (let j = i ? 0 : 0; j < n; j++) { const t = mix(p, q, j / n); b.box(t[0], t[1], t[2], r * 1.9, h, r * 1.9, c); } if (song) { const m = Math.round(L / song), ry = Math.atan2(q[0] - p[0], q[2] - p[2]); for (let j = 1; j < m; j++) { const t = mix(p, q, j / m); b.box(t[0], t[1], t[2], .05, h * .92, .11, cr, 0, 0, ry); } } }
  const e = P[P.length - 1]; b.box(e[0], e[1], e[2], r * 1.9, h, r * 1.9, c);
}
// mặt sàn ván: từng tấm ván hai màu xen nhau, cắt theo bề ngang wf(z)
function san(b, z0, z1, wf, y, C, bv = .3) { const R = Math.max(...Array.from({ length: 9 }, (_, i) => wf(z0 + (z1 - z0) * i / 8))), n = Math.ceil(R * 2 / bv); for (let i = 0; i < n; i++) { const x0 = -R + i * bv, x1 = Math.min(R, x0 + bv), xm = Math.max(Math.abs(x0), Math.abs(x1)); let a = z1; while (a > z0 + .2 && wf(a) < xm) a -= .1; if (a < z0 + .25 || wf(z0) < xm - .16) continue; b.flat(x0, z0, x1, a, y, C[i % 2]); b.flat(x1 - .035, z0, x1, a, y + .006, C[2]); for (let z = z0 + .8 + (i * 1.37 % 1.9); z < a; z += 2.6) b.flat(x0, z, x1, z + .05, y + .008, C[2]); } }
const tam = (b, P, x0, x1, hex) => { const s = Math.sign(P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)), Q = s > 0 ? P : P.slice().reverse(), n = Q.length; for (let i = 1; i < n - 1; i++) { const f = (x, r) => { const T = [Q[0], Q[i], Q[i + 1]].map(p => [x, p[1], p[0]]); if (r) T.reverse(); tu(b, [T[0], T[1], T[2], T[2]], hex); }; f(x0, false); f(x1, true); } for (let i = 0; i < n; i++) { const p = Q[i], q = Q[(i + 1) % n]; tu(b, [[x1, p[1], p[0]], [x0, p[1], p[0]], [x0, q[1], q[0]], [x1, q[1], q[0]]].reverse(), hex); } };
const phao = (b, x, y, z, r, ry = Math.PI / 2) => { b.push(x, y, z, ry); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, e = a + Math.PI / 6; b.tube(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(e) * r, Math.sin(e) * r, 0, r * .27, i % 3 ? '#ef5a24' : '#fff6ea', 0, 1, 4); } b.pop(); };
const lop = (b, x, y, z, r) => { b.push(x, y, z, Math.PI / 2); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, e = a + Math.PI / 5; b.tube(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(e) * r, Math.sin(e) * r, 0, r * .36, '#2b2b33', 0, 1, 4); } b.pop(); b.box(x, y + r, z, .05, .7, .05, '#d8cdb0'); };
function co(b, x, y, z, h, k) { // cờ đỏ sao vàng trên cán, k: bề ngang lá cờ
  b.tube(x, y, z, x, y + h, z, .05, '#ece6d6', 0, 1, 4); b.blob(x, y + h + .05, z, .09, .09, .09, '#ffd24a'); b.push(x, y + h - k * .68, z - .05, 0); b.box(0, 0, -k / 2, .05, k * .66, k, '#dc2418'); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = i * 1.2566 + Math.PI / 2, R = k * .21, e = .62; b.push(0, k * .33, -k / 2); const p = (g, r) => [s * .045, Math.sin(g) * r, Math.cos(g) * r], q = [p(a, R), p(a - e, R * .42), [s * .045, 0, 0], p(a + e, R * .42)]; tu(b, s > 0 ? q.reverse().reverse() : q.reverse(), '#ffe03a', M.SOLID); tu(b, q.slice().reverse(), '#ffe03a', M.SOLID); b.pop(); } b.pop();
}
const bot = (b, wf, z0, z1, d) => { let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let z = z0; z < z1; z += .55) for (const e of [-1, 1]) for (let i = 0; i < 2; i++) if (r() < .4) b.flat(e * (wf(z) + d + r() * .5) - .05 - r() * .06, z + r() * .3, e * (wf(z) + d + r() * .5) + .05 + r() * .08, z + .3 + r() * .3, .06, r() < .5 ? '#efe8cf' : '#cdbf98', M.SOLID); };
const denTet = (b, x, y, z, k) => { b.box(x, y + .2 * k, z, .04, .2 * k, .04, '#2a1a16'); b.blob(x, y, z, .24 * k, .24 * k, .24 * k, '#e2321f', M.GLOW); b.box(x, y + .18 * k, z, .2 * k, .06 * k, .2 * k, '#ffd24a'); b.box(x, y - .26 * k, z, .2 * k, .06 * k, .2 * k, '#ffd24a'); b.box(x, y - .46 * k, z, .06 * k, .2 * k, .06 * k, '#ffd24a'); };

/* ---------- tàu trắng ba tầng ---------- */
function trang(b, tet) {
  const W = '#fbfcfd', W2 = '#e4eaf0', X = '#1f4f9e', X2 = '#17386f', GO = ['#c98a4c', '#b97a3e', '#8f5a2c'], INOX = '#e6edf3';
  const Z = [-9.6, -7.6, -5.4, -3, -.6, 1.8, 4, 5.8, 7.4, 8.8, 10, 10.9, 11.6], wf = z => z < 3 ? 3.2 : 3.2 * Math.sqrt(Math.max(.0004, 1 - ((z - 3) / 8.62) ** 2.3)), sheer = z => 1.95 + Math.max(0, z - 2) ** 1.6 * .032;
  const H = f => than(Z, z => wf(z) * f.w - (f.v || 0) * Math.max(0, z - 4) * .05, f.y), h0 = H({ w: .9, v: 1.5, y: () => -.45 }), h1 = H({ w: .97, v: 1, y: () => .42 }), h2 = H({ w: .98, v: .9, y: () => .58 }), h3 = H({ w: 1, y: sheer }), h4 = H({ w: 1.02, y: z => sheer(z) + .16 });
  vo(b, h0, h1, X); vo(b, h1, h2, '#8fb4dc'); vo(b, h2, h3, W); vo(b, h3, h4, W2);
  // sàn mũi, lan can mũi, tời neo, nắp hầm
  san(b, -9.6, 11, z => wf(z) - .1, 2.02, GO); for (let z = 5; z < 11; z += .6) for (const e of [-1, 1]) if (sheer(z) > 2.1) tu(b, e > 0 ? [[wf(z) * .97, 2, z], [wf(z + .6) * .97, 2, z + .6], [wf(z + .6) * 1.0, sheer(z + .6) + .14, z + .6], [wf(z), sheer(z) + .14, z]] : [[-wf(z + .6) * .97, 2, z + .6], [-wf(z) * .97, 2, z], [-wf(z), sheer(z) + .14, z], [-wf(z + .6), sheer(z + .6) + .14, z + .6]], W2);
  { const R = [3.4, 5, 6.4, 7.7, 8.9, 9.9, 10.7, 11.35]; lan(b, [...R.map(z => [-wf(z) * .97, sheer(z) + .14, z]), ...R.slice().reverse().map(z => [wf(z) * .97, sheer(z) + .14, z])], .82, INOX, { b2: .9 }); }
  b.box(-.75, 2.03, 7.4, .9, .12, .9, '#eef2f5'); b.box(-.75, 2.14, 7.4, .66, .05, .66, '#7fa6bd'); b.box(.8, 2.03, 6.7, .9, .12, .9, '#eef2f5'); b.box(.8, 2.14, 6.7, .66, .05, .66, '#7fa6bd'); b.cyl(0, 2.03, 9.1, .26, .34, '#8b959e', 0, .8); b.cyl(0, 2.36, 9.1, .32, .1, '#c5ced6'); for (const e of [-1, 1]) { b.cyl(e * 1, 2.03, 8.7, .1, .3, '#5c6670'); b.cyl(e * 1, 2.3, 8.7, .16, .08, '#8b959e'); }
  // ô cửa tròn, lỗ neo, vạch xanh dọc mạn
  for (const e of [-1, 1]) { for (const z of [-6.6, -4.8, -3, -1.2, 1.6, 3, 4.4]) { b.push(e * (wf(z) + .0), 1.12, z, e * Math.PI / 2); b.box(0, -.21, 0, .56, .42, .1, '#c9d6e0'); b.box(0, -.14, 0, .4, .28, .14, '#1f3f58', KINH); b.box(-.09, 0, .07, .1, .1, .02, '#a9d3e2', KINH); b.pop(); } for (let i = 0; i < 9; i++) { const z = -9.2 + i * 1.4, w = wf(z + .7) + .02; b.box(e * w, 1.62, z + .7, .03, .09, 1.41, X); } b.push(e * (wf(8.6) - .32), 1.7, 8.55, 0); b.box(0, 0, 0, .3, .34, .3, '#4c5963'); b.pop(); for (const z of [-7.9, -2.2, 3.4]) lop(b, e * (wf(z) + .2), .82, z, .36); }
  // đuôi tàu: bệ bơi, hai cầu thang, cửa khoang
  b.box(0, .1, -10.35, 5.9, .42, 1.6, W); b.box(0, -.4, -10.3, 5.6, .52, 1.4, X); san(b, -11.1, -9.62, () => 2.85, .54, GO); b.box(0, .54, -9.56, 3, 1.4, .12, W2); for (const x of [-.72, .72]) { b.box(x, .62, -9.64, 1.2, 1.12, .08, '#5f7f96'); b.box(x, .7, -9.69, 1, .94, .05, '#2b526e', KINH); }
  for (const e of [-1, 1]) { for (let i = 0; i < 5; i++) { b.box(e * 2.3, .54, -10.62 + i * .24, 1, .28 * (i + 1), .26, W); b.box(e * 2.3, .54 + .28 * (i + 1), -10.62 + i * .24, .96, .04, .24, GO[0]); } tam(b, [[-11, .54], [-9.5, .54], [-9.5, 2.5], [-10.1, 2.4]], e * 2.86 - .08, e * 2.86 + .08, W); }
  // sàn tầng một phía sau, bàn ghế
  lan(b, [[-1.7, 2.12, -9.5], [1.7, 2.12, -9.5]], .85, INOX); for (const x of [-1.1, 1.1]) { b.cyl(x, 2.13, -8.2, .07, .66, '#6b4a2c'); b.cyl(x, 2.78, -8.2, .52, .08, '#8a5c34', 0, 1, 12); for (const d of [-.75, .75]) { b.box(x + d, 2.13, -8.2, .42, .42, .46, '#e9dcc0'); b.box(x + d * 1.25, 2.5, -8.2, .1, .42, .46, '#e9dcc0'); } }
  // tầng một
  const a0 = vien(2.1, -7.2, 3.6, 2.72, 2.75, 9, 10), a1 = vien(4.12, -7.2, 3.1, 2.6, 1.75, 9, 10), nA = 9; vo(b, a0, a1, W); kinh(b, a0, a1, .27, .8, 1, a0.length - 2, { bo: [4, a0.length - 6] }); // ô bỏ trống là cửa ra mạn
  for (const e of [-1, 1]) { b.push(e * 2.68, 2.1, -1.8, e * Math.PI / 2); b.box(0, 0, 0, 1, 1.75, .1, '#c9a06a'); b.box(0, .06, .03, .8, 1.62, .1, '#8f5a2c'); b.box(0, .95, .07, .5, .55, .08, '#2b526e', KINH); b.pop(); }
  for (const x of [-1.3, 0, 1.3]) { b.box(x, 2.15, -7.24, 1.1, 1.75, .08, '#dfe6ec'); b.box(x, 2.22, -7.28, .94, 1.6, .06, '#2f5c7a', KINH); b.box(x - .2, 2.5, -7.32, .12, 1.1, .03, '#a9d3e2', KINH); }
  // tầng hai: sàn chìa ra, vách kính, lan can hai bên
  const t2 = vien(4.08, -9.2, 3.3, 3.12, 2.35, 9, 10), t2b = vien(4.42, -9.2, 3.2, 3.16, 2.3, 9, 10); vo(b, t2, t2b, W); nap(b, t2b, W); nap(b, t2.slice().reverse(), W2); san(b, -9.1, -5.2, () => 3, 4.46, GO); for (const e of [-1, 1]) b.box(e * 3.17, 4.2, -2.8, .03, .1, 12.4, X);
  const c0 = vien(4.42, -5.4, 1.5, 2.48, 2.3, 6, 10), c1 = vien(6.12, -5.4, 1.1, 2.38, 1.5, 6, 10); vo(b, c0, c1, W); kinh(b, c0, c1, .24, .8, 0, c0.length - 1);
  for (const x of [-1.2, 0, 1.2]) { b.box(x, 4.46, -5.44, 1, 1.5, .08, '#dfe6ec'); b.box(x, 4.52, -5.48, .84, 1.36, .06, '#2f5c7a', KINH); b.box(x - .2, 4.8, -5.52, .12, .9, .03, '#a9d3e2', KINH); }
  lan(b, [[-3.02, 4.42, -1.6], [-3.02, 4.42, -9.05], [3.02, 4.42, -9.05], [3.02, 4.42, -1.6]], .86, INOX);
  for (const e of [-1, 1]) { tam(b, [[-9.3, 2.1], [-8.3, 2.1], [-6.6, 4.15], [-7.9, 4.15]], e * 3.02 - .1, e * 3.02 + .1, W); tam(b, [[-7.4, 4.42], [-6.2, 4.42], [-4.6, 6.15], [-6, 6.15]], e * 2.95 - .1, e * 2.95 + .1, W); tam(b, [[-1.7, 4.42], [.6, 4.42], [2.6, 5.05], [.2, 5.3], [-1.1, 5.3]], e * 3.0 - .06, e * 3.0 + .06, W); }
  b.rbox(-1.7, 4.46, -8.1, 1.1, .5, .7, .1, '#ef6a22'); b.box(-1.7, 4.94, -8.1, 1.14, .06, .2, '#fff1dc'); b.rbox(1.7, 4.46, -8.1, 1.1, .5, .7, .1, '#ef6a22'); b.box(1.7, 4.94, -8.1, 1.14, .06, .2, '#fff1dc'); b.box(0, 4.46, -7.2, 1.4, .5, .6, '#8a5c34'); b.box(0, 4.95, -7.2, 1.6, .07, .8, '#b07a44');
  // sân thượng: sàn gỗ ở cao độ 6,42
  const d0 = vien(6.06, -9.6, 1.6, 3.04, 2.1, 9, 10), d1 = vien(6.4, -9.6, 1.5, 3.1, 2.05, 9, 10); vo(b, d0, d1, W); nap(b, d1, W); nap(b, d0.slice().reverse(), W2); san(b, -9.4, -1.0, () => 2.86, 6.415, GO); for (const e of [-1, 1]) b.box(e * 3.11, 6.17, -3.6, .03, .1, 11.6, X);
  lan(b, [[-2.96, 6.4, 1], [-2.96, 6.4, -9.45], [2.96, 6.4, -9.45], [2.96, 6.4, 1]], .9, INOX, { hang: [1, .68, .36] });
  for (const e of [-1, 1]) for (const z of [-7.7, -6.1, -4.5, -2.9]) { if (e > 0 && z < -7) continue; b.push(e * 2.25, 6.42, z, e * Math.PI / 2); for (const x of [-.22, .22]) for (const v of [-.5, .45]) b.box(x, 0, v, .06, .2, .06, '#9a6a3c'); b.box(0, .2, -.12, .58, .09, .95, '#fff3da'); b.box(0, .36, .5, .58, .09, .56, '#fff3da', 0, -.75); b.box(0, .29, -.3, .6, .02, .12, '#e0b36a'); b.pop(); }
  // buồng lái
  const e0 = vien(6.4, -.9, 1.1, 1.72, 1.35, 3, 8), e1 = vien(8.12, -.9, .7, 1.58, .85, 3, 8); vo(b, e0, e1, W); kinh(b, e0, e1, .36, .84, 1, e0.length - 2); b.box(0, 6.42, -.95, .8, 1.5, .08, '#c9d6e0'); b.box(0, 7.2, -1, .5, .6, .06, '#2b526e', KINH);
  const f0 = vien(8.08, -1.3, .95, 1.86, 1.25, 3, 8), f1 = vien(8.3, -1.35, .95, 1.94, 1.3, 3, 8), f2 = vien(8.52, -1, .7, 1.5, .85, 3, 8); vo(b, f0, f1, W); vo(b, f1, f2, W); nap(b, f2, W); nap(b, f0.slice().reverse(), W2);
  for (const e of [-1, 1]) phao(b, e * 1.86, 6.98, .35, .3); b.box(0, 8.5, -.35, .8, .35, .7, W); b.trap(0, 8.84, -.35, .5, 1.5, .5, .24, .24, -.2, W); b.box(0, 9.5, -.35, 1.9, .1, .22, '#dfe6ec'); b.box(0, 9.62, .05, 1.3, .16, .2, '#c4d0d9'); b.box(0, 10.2, -.5, 1.1, .09, .12, '#dfe6ec'); b.blob(-.85, 9.78, -.35, .2, .2, .2, W); b.box(.85, 9.6, -.35, .16, .2, .16, '#ff4a3a', M.LAMP); b.box(0, 10.3, -.55, .14, .18, .14, '#fff0b0', M.LAMP); b.blob(1.1, 8.78, .5, .3, .28, .3, W, 0, true); for (const [x, z, h] of [[-1.35, -.8, 2.6], [1.35, -.8, 2], [-.4, -.55, 2.9]]) b.tube(x, 8.4, z, x, 8.4 + h, z, .035, '#5f6b76', 0, 1, 3);
  for (const e of [-1, 1]) { b.box(e * 1.2, 8.5, 1.0, .3, .26, .2, '#8b959e'); b.box(e * 1.2, 8.54, 1.12, .22, .18, .05, '#fff3c4', M.LAMP); }
  co(b, 0, 6.42, -9.55, 2.5, 1.7); co(b, 0, sheer(11.3) + .1, 11.35, 1.7, .7); bot(b, z => z > 11 ? .6 : z < -9.6 ? 2.95 : wf(z) * .97, -11, 11.2, .1);
  if (tet) { for (let i = 0; i < 7; i++) for (const e of [-1, 1]) denTet(b, e * 3.06, 5.72, -8.6 + i * 1.6, .95); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) denTet(b, e * 2.95, 3.72, -4.2 + i * 1.75, .8); b.box(0, 4.44, 3.92, 2.6, .52, .08, '#d8261c'); for (const x of [-.8, 0, .8]) bongMai(b, x, 4.7, 3.97, .21); }
}

/* ---------- tàu gỗ cổ điển ---------- */
function go(b, tet) {
  const G = ['#9a5a30', '#8a4d28', '#5f3219'], N = '#7a4322', N2 = '#a8653a', K = '#f3ead6', L = '#6b3a1d', GL = { c: ['#24415c', '#3d6a8a', '#a9cfe0'], kh: '#5f3219', le: .2 };
  const Z = [-9.9, -8, -6, -4, -2, 0, 2, 4, 5.8, 7.3, 8.6, 9.6, 10.4, 11], wf = z => (z < 2 ? 2.72 : 2.72 * Math.sqrt(Math.max(.002, 1 - ((z - 2) / 9.05) ** 2.2))) - (z < -8 ? (-8 - z) * .12 : 0), sheer = z => 1.5 + Math.max(0, z - 3) ** 1.7 * .036;
  const H = (w, y, v = 0) => than(Z, z => wf(z) * w - v * Math.max(0, z - 4) * .05, y), S = [H(.86, () => -.45, 1.6), H(.92, () => .05, 1.2), H(.96, () => .4, .8), H(.985, z => .42 + (sheer(z) - .42) * .38, .5), H(1, z => .42 + (sheer(z) - .42) * .82, .15), H(1.02, sheer)];
  ['#6b371b', '#7a4322', '#8a4d28', '#f7f0de', '#8a4d28'].forEach((c, i) => vo(b, S[i], S[i + 1], c)); for (const e of [-1, 1]) for (let i = 0; i < Z.length - 1; i++) for (const [k, t] of [[1, .5], [2, .1]]) { const p = mix(S[k][e < 0 ? i : 2 * Z.length - 1 - i], S[k + 1][e < 0 ? i : 2 * Z.length - 1 - i], t), q = mix(S[k][e < 0 ? i + 1 : 2 * Z.length - 2 - i], S[k + 1][e < 0 ? i + 1 : 2 * Z.length - 2 - i], t); b.tube(p[0] + e * .01, p[1], p[2], q[0] + e * .01, q[1], q[2], .03, L, 0, 1, 3); }
  const top = H(1.03, z => sheer(z) + .12); vo(b, S[5], top, K); san(b, -9.7, 10.2, z => wf(z) - .14, 1.6, G); for (let z = 5.4; z < 10.4; z += .5) for (const e of [-1, 1]) { const p = [wf(z), z], q = [wf(z + .5), z + .5], A = [e * p[0] * .97, 1.58, p[1]], B = [e * q[0] * .97, 1.58, q[1]], C = [e * q[0], sheer(q[1]) + .1, q[1]], D = [e * p[0], sheer(p[1]) + .1, p[1]]; tu(b, e > 0 ? [A, B, C, D] : [B, A, D, C], N); }
  b.box(0, sheer(11) - 1.1, 10.95, .34, 1.9, .5, K, 0, .28); b.box(0, sheer(11) + .62, 11.2, .5, .3, .6, K); for (const e of [-1, 1]) { b.push(e * .95, 1.55, 9.95, e * .9); b.box(0, -.1, .1, .09, .7, .09, '#4c5560'); b.box(0, -.16, .1, .5, .1, .1, '#4c5560'); b.pop(); for (const z of [-7.2, -2.2, 2.8]) lop(b, e * (wf(z) + .2), .72, z, .38); }
  b.cyl(0, 1.6, 7.7, .34, .5, '#5a4a40', 0, .85); b.cyl(0, 2.08, 7.7, .42, .1, '#8a7562'); b.box(-1, 1.6, 6.9, .8, .4, .6, N2); b.box(1.05, 1.6, 7.0, .7, .5, .7, '#7f8a6a');
  // khoang dưới: vách ván đứng, cửa sổ, cửa ra vào
  const w1 = 2, z0 = -7.6, z1 = 5.0, y0 = 1.6, y1 = 3.8; b.box(0, y0, (z0 + z1) / 2, w1 * 2, y1 - y0, z1 - z0, N2); for (const e of [-1, 1]) { for (let z = z0 + .32; z < z1; z += .42) b.box(e * (w1 + .01), y0, z, .03, y1 - y0, .05, G[2]); b.box(e * (w1 + .03), y0 + .72, (z0 + z1) / 2, .06, .09, z1 - z0, L); for (const z of [-6.7, -5.2, -2.2, -.7, .8, 3.8]) { b.push(e * (w1 + .02), y0 + .92, z, e * Math.PI / 2); b.box(0, -.08, 0, .86, 1.02, .1, L); b.box(0, 0, .03, .68, .84, .1, GL.c[0], KINH); b.box(0, .42, .05, .68, .42, .1, GL.c[1], KINH); b.box(-.14, .1, .09, .1, .62, .05, GL.c[2], KINH); b.box(0, 0, .1, .05, .84, .05, L); b.pop(); } for (const z of [-3.7, 2.3]) { b.push(e * (w1 + .02), y0, z, e * Math.PI / 2); b.box(0, 0, 0, .96, 1.86, .1, L); b.box(0, .05, .03, .78, 1.72, .1, '#74401f'); b.box(0, 1, .07, .5, .6, .08, GL.c[0], KINH); b.box(.28, .8, .1, .07, .1, .05, '#ffd24a'); b.pop(); } }
  for (const [z, s] of [[z1, 1], [z0, -1]]) for (const x of [-1.2, 0, 1.2]) { b.push(x, y0, z, s > 0 ? 0 : Math.PI); b.box(0, x ? .8 : 0, .03, .8, x ? 1 : 1.86, .1, L); b.box(0, x ? .88 : .05, .06, .62, x ? .82 : 1.7, .1, x ? GL.c[0] : '#74401f', x ? KINH : 0); if (x) b.box(-.12, .96, .12, .1, .6, .04, GL.c[2], KINH); b.pop(); }
  const cot = [-9.2, -7.1, -5, -2.9, -.8, 1.3, 3.4, 5.4]; for (const z of cot) for (const e of [-1, 1]) b.box(e * (wf(z) - .2), 1.6, z, .16, 2.25, .16, L);
  { const P = cot.map(z => [wf(z) - .2, 1.62, z]); lan(b, [...P.slice().reverse().map(p => [-p[0], p[1], p[2]]), ...P], .8, L, { cr: N2, hang: [1, .12], song: .26, r: .05 }); }
  // tầng trên
  const d0 = vien(3.78, -9.5, 5.2, 2.66, .7, 6, 6, 4), d1 = vien(4.02, -9.5, 5.2, 2.72, .75, 6, 6, 4); vo(b, d0, d1, L); nap(b, d1, L); nap(b, d0.slice().reverse(), G[2]); san(b, -9.4, 5.6, () => 2.6, 4.04, G); { const P = vien(4.02, -9.4, 5.1, 2.58, .7, 7, 4, 4); lan(b, [...P, P[0]], .84, L, { cr: N2, hang: [1, .1], song: .26, r: .055 }); }
  for (const e of [-1, 1]) for (const z of [-7.6, -3.2, 2.6]) phao(b, e * 2.76, 4.5, z, .34);
  // mái ngói gỗ che chỗ ngồi
  for (const e of [-1, 1]) for (const z of [-8.6, -6.2, -3.8, -1.4]) b.box(e * 2.1, 4.04, z, .15, 2.1, .15, L); for (const e of [-1, 1]) { b.box(e * 2.1, 6.02, -5, .16, .16, 7.6, L); for (let i = 0; i < 17; i++) b.box(e * 2.48, 5.84 - (i % 2) * .05, -8.7 + i * .46, .04, .28, .44, i % 2 ? '#fff6e0' : '#d8a05a'); }
  for (const e of [-1, 1]) for (let i = 0; i < 24; i++) { const z = -9 + i * .335, c = ['#b0622f', '#a35628', '#bb6d38'][i * 7 % 3], P = [[e * 2.62, 6.02, z], [e * 2.62, 6.02, z + .335], [0, 7.05, z + .335], [0, 7.05, z]]; tu(b, e > 0 ? [P[1], P[0], P[3], P[2]].reverse().reverse() : P, c); tu(b, e > 0 ? P : [P[1], P[0], P[3], P[2]], c); b.tube(P[0][0], P[0][1] + .03, z, 0, 7.08, z, .035, '#74381a', 0, 1, 3); } b.box(0, 7.0, -4.98, .3, .16, 8.2, '#74381a'); for (const z of [-9.02, -.94]) b.box(0, 5.96, z, 5, .14, .1, L), tu(b, z < -5 ? [[2.5, 6.05, z], [-2.5, 6.05, z], [0, 7.02, z], [0, 7.02, z]] : [[-2.5, 6.05, z], [2.5, 6.05, z], [0, 7.02, z], [0, 7.02, z]], '#8a4d28');
  for (const z of [-7.6, -5.4, -3.2]) for (const x of [-1.15, 1.15]) { b.box(x, 4.04, z, .12, .66, .12, L); b.box(x, 4.7, z, .95, .08, .8, '#c98a4c'); for (const d of [-.68, .68]) { b.box(x, 4.04, z + d, .5, .42, .36, N2); b.box(x, 4.46, z + d * 1.25, .5, .42, .07, N2); } b.cyl(x, 4.78, z, .08, .16, '#fff3da'); }
  // buồng lái mái kem
  const wq = 1.72, za = .3, zb = 4.3; b.box(0, 4.04, (za + zb) / 2, wq * 2, 2.0, zb - za, N2); for (const e of [-1, 1]) { for (let z = za + .3; z < zb; z += .4) b.box(e * (wq + .01), 4.04, z, .03, 2, .05, G[2]); for (const z of [1.1, 2.3, 3.5]) { b.push(e * (wq + .02), 4.95, z, e * Math.PI / 2); b.box(0, -.08, 0, .9, .96, .1, L); b.box(0, 0, .03, .72, .78, .1, GL.c[0], KINH); b.box(0, .4, .05, .72, .38, .1, GL.c[1], KINH); b.box(-.16, .1, .09, .1, .56, .05, GL.c[2], KINH); b.pop(); } }
  for (const x of [-1.12, 0, 1.12]) for (const s of [1, -1]) { b.push(x, 4.95, s > 0 ? zb : za, s > 0 ? 0 : Math.PI); b.box(0, -.08, .02, .9, .96, .1, L); b.box(0, 0, .05, .72, .78, .1, GL.c[0], KINH); b.box(0, .4, .07, .72, .38, .1, GL.c[1], KINH); b.box(-.16, .1, .11, .1, .56, .05, GL.c[2], KINH); b.pop(); }
  const r0 = vien(6.0, -.1, 4.5, 2.06, .4, 3, 6, 4), r1 = vien(6.24, -.15, 4.5, 2.14, .45, 3, 6, 4), r2 = vien(6.42, .15, 4.3, 1.8, .3, 3, 6, 4); vo(b, r0, r1, K); vo(b, r1, r2, '#fff8e8'); nap(b, r2, '#fff8e8'); nap(b, r0.slice().reverse(), '#c9b994');
  b.box(0, 6.4, 1.9, .2, 2.3, .2, L); b.box(0, 7.7, 1.9, 1.3, .13, .13, L); b.box(0, 8.2, 1.9, .8, .1, .1, L); b.box(0, 8.68, 1.9, .16, .2, .16, '#fff0b0', M.LAMP); b.box(-1.1, 6.42, 1.2, .55, .22, .3, '#7a4322'); b.box(1.1, 6.42, 3.4, .55, .22, .3, '#7a4322'); b.cyl(.75, 6.42, 3.1, .09, .4, '#8b959e'); b.box(.75, 6.8, 3.15, .34, .28, .3, '#c5ced6'); b.box(.75, 6.84, 3.31, .24, .2, .04, '#fff3c4', M.LAMP);
  co(b, 0, 4.04, -9.45, 3.6, 1.5); bot(b, z => wf(z) * .94, -9.9, 10.2, .1);
  if (tet) { for (const e of [-1, 1]) { for (let i = 0; i < 6; i++) denTet(b, e * 2.5, 5.45, -8.2 + i * 1.35, .9); for (let i = 0; i < 6; i++) denTet(b, e * 2.45, 3.4, -6.2 + i * 2.05, .75); } }
}

const G2 = {}; // dựng một lần, mọi con tàu dùng chung
export function tauGeo(k, tet) { if (!G2[k]) { const b = new Builder(true); (k === 'go' ? go : trang)(b, tet); G2[k] = b.build(); } return G2[k]; }
