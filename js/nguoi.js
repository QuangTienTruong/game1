// Nhân vật pixel: mỗi dáng được chấm thành một khung hình nhỏ (một ô bằng hai điểm của cảnh), tám hướng nhìn,
// mảng màu phẳng ba bậc, viền đậm. Khung nào chấm rồi thì cất lại dùng tiếp.
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, UPV, TOCAM, U } from './render.js';

const S = 64, OX = 32, OY = 37, DEN = 27, INK = [27, 20, 30]; // khung 64 ô, hông ở (32, 37), 27 ô cho mỗi đơn vị cảnh
const SKIN = ['#f3c096', '#d99c66', '#a96a40', '#e6ded2'], isC = c => typeof c === 'string' && c[0] === '#';
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, lum = c => (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255;
const cl = v => Math.max(0, Math.min(255, Math.round(v)));
// ba bậc màu: bóng ngả lạnh, sáng ngả ấm
const ramps = new Map();
function ramp(h) {
  let r = ramps.get(h); if (r) return r; let c = rgb(h); const l = lum(c); if (l < .15) c = c.map((v, i) => v + [26, 26, 34][i] * (1 - l / .15) * .9);
  const w = l > .8; r = [[c[0] * (w ? .74 : .6), c[1] * (w ? .77 : .57), c[2] * (w ? .88 : .7)].map(cl), c.map(cl), [c[0] + (255 - c[0]) * .26, c[1] + (250 - c[1]) * .22, c[2] + (225 - c[2]) * .14].map(cl), [c[0] * .38, c[1] * .34, c[2] * .46].map(cl)];
  ramps.set(h, r); return r;
}
const dim = (h, k) => '#' + rgb(h).map(v => cl(v * k).toString(16).padStart(2, '0')).join('');

/* ---------- khung đang chấm ---------- */
const C = new Uint8Array(S * S * 3), Z = new Float32Array(S * S), Pt = new Uint8Array(S * S); // màu, độ gần, khúc nào
const put = (x, y, c, z, p) => { if (x < 1 || y < 1 || x > S - 2 || y > S - 2) return; const i = y * S + x; if (z < Z[i]) return; Z[i] = z; Pt[i] = p; C[i * 3] = c[0]; C[i * 3 + 1] = c[1]; C[i * 3 + 2] = c[2]; };
const tone = (nx, ny) => { const d = -nx * .62 + ny * .55 + .5 * Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)); return d < .02 ? 0 : d > .86 ? 2 : 1; };
// khúc tròn thuôn từ a tới b; f(t, u) đổi màu theo vị trí dọc và ngang
function cap(a, b, ra, rb, col, p, f) {
  const R = Math.max(ra, rb) + 1, x0 = Math.floor(Math.min(a[0], b[0]) - R), x1 = Math.ceil(Math.max(a[0], b[0]) + R), y0 = Math.floor(Math.min(a[1], b[1]) - R), y1 = Math.ceil(Math.max(a[1], b[1]) + R), dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1e-6;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + .5 - a[0], py = y + .5 - a[1], t = Math.max(0, Math.min(1, (px * dx + py * dy) / l2)), r = ra + (rb - ra) * t, qx = px - dx * t, qy = py - dy * t, d = Math.hypot(qx, qy); if (d > r) continue; const c = f ? f(t, x, y) || col : col; put(x, y, c[tone(qx / r, -qy / r)], a[2] + (b[2] - a[2]) * t + Math.sqrt(r * r - d * d) * .8, p); }
}
// tấm thân: quét từ trên xuống, bề ngang thay đổi; f(t, u, x, y) trả về dải màu
function slab(a, b, hw, bul, col, p, f) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-4, ux = dx / l, uy = dy / l, R = 11, x0 = Math.floor(Math.min(a[0], b[0]) - R), x1 = Math.ceil(Math.max(a[0], b[0]) + R), y0 = Math.floor(Math.min(a[1], b[1]) - R), y1 = Math.ceil(Math.max(a[1], b[1]) + R);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + .5 - a[0], py = y + .5 - a[1], s = px * ux + py * uy, t = s / l; if (t < 0 || t > 1) continue; const w = hw(t), v = (-px * uy + py * ux) / w; if (Math.abs(v) > 1) continue; const sg = uy >= 0 ? -v : v, c = f?.(t, sg, x, y) || col; if (c === 1) continue; put(x, y, c.length === 3 ? c : c[sg > .52 ? 0 : sg < -.55 && t < .5 ? 2 : 1], a[2] + (b[2] - a[2]) * t + Math.sqrt(1 - v * v) * bul, p); }
}

/* ---------- đầu, tóc, nón: chấm tay theo từng góc nhìn ---------- */
// v: 0 thẳng mặt, 1 chéo trước, 2 ngang, 3 chéo sau, 4 sau lưng; luôn vẽ quay sang phải rồi lật gương
const ROW = [3, 4, 5, 5, 5, 5, 5, 5, 4, 4, 3], sk = (x, y) => y >= 0 && y < 11 && Math.abs(x) <= ROW[y];
const KIEU = { // m: mái tính từ trái sang phải; w: tóc phủ tai; d, s: chân tóc sau gáy và hai bên; t: lọn chĩa trên đỉnh theo ba góc; r: đường ngôi
  nam: { m: [5, 5, 4, 5, 4, 4, 5, 4, 4], d: 8, s: 6, t: [[[-1, -3], [2, -3], [3, -3]], [[0, -3], [1, -3], [4, -2]], [[-1, -3], [1, -3]]] },
  short: { m: [5, 4, 5, 4, 5, 4, 5, 4, 5], d: 8, s: 6, t: [[[-3, -3], [0, -3], [3, -3], [-6, 0], [5, -2]], [[-2, -3], [1, -3], [4, -3], [6, 0]], [[-3, -3], [0, -3], [3, -3]]] },
  under: { m: [4, 3, 3, 3, 3, 3, 3, 4, 4], d: 8, s: 6, t: [[[-3, -3], [-2, -3], [-1, -4, 2], [0, -4, 2], [1, -4], [2, -4], [3, -3], [4, -3], [-1, -3], [0, -3], [1, -3], [2, -3]], [[0, -3], [1, -3], [2, -3], [3, -3], [4, -3], [2, -4, 2], [3, -4], [4, -4], [5, -3], [6, -2], [6, -1]], [[-2, -3], [-1, -3], [0, -3], [1, -3], [2, -3]]] },
  part: { m: [7, 6, 5, 4, 3, 4, 5, 6, 7], d: 9, s: 7, r: 0, t: [[], [], []] },
  goc: { m: [6, 6, 5, 5, 5, 4, 4, 3, 3], d: 8, s: 6, r: 3, t: [[[-2, -3], [-1, -3], [0, -3]], [[-1, -3], [0, -3], [1, -3]], [[-1, -3], [0, -3]]] },
  bob: { m: [5, 5, 5, 4, 5, 5, 4, 5, 5], w: 1, d: 10, s: 10, c: 1 }, long: { m: [7, 6, 5, 4, 3, 3, 4, 5, 7], w: 1, d: 10, s: 10, l: 18, r: 0 },
  pony: { m: [6, 5, 4, 4, 3, 4, 4, 5, 6], d: 8, s: 8 }, bun: { m: [5, 4, 3, 3, 3, 3, 3, 4, 5], d: 8, s: 7, b: 1 }, layer: { m: [6, 5, 4, 5, 4, 5, 4, 5, 6], d: 8, s: 8, b: 2 },
};
function head(o, v, dot) {
  const K = ramp(SKIN[o.skin || 0]), hc = ramp(isC(o.hair) ? o.hair : o.fem ? '#3b2622' : '#2a2228'), fem = !!o.fem, bk = v > 2, F = [[-4, 4], [-2, 5], [1, 5], [4, 5], [9, 9]][v];
  let hs = o.hs || (o.bun ? 'bun' : o.long ? 'long' : fem ? 'bob' : ['nam', 'short', 'under', 'part'][((o.shirt || '#000').charCodeAt(2) + (o.pants || '#0000').charCodeAt(3)) % 4]);
  const hat = o.helmet ? 'helmet' : o.non ? 'non' : o.hard ? 'hard' : isC(o.cap) ? 'cap' : o.bucket ? 'bucket' : o.beanie ? 'beanie' : o.chef ? 'chef' : o.man ? 'man' : o.khandong ? 'khan' : o.beret ? 'beret' : o.phot ? 'phot' : o.vanh ? 'vanh' : '';
  for (let y = 0; y < 11; y++) for (let x = -5; x <= 5; x++) if (sk(x, y)) dot(x, y, K[(x > 3 && v < 2) || y > 9 || (v > 1 && x < 0 && y > 8) ? 0 : 1], 5);
  if (o.mnq) return; // ma nơ canh
  // tóc: k là kiểu; m là mái (hàng cuối của từng cột, 3 là để lộ trán); d là chân tóc phía sau, s là tóc mai hai bên
  const k = KIEU[hs] || KIEU.nam, H = (x, y, n, z = 6) => { if (hat && (y < 1 || y < 5 && Math.abs(x) > 6)) return; dot(x, y, hc[n], z); }, ZB = bk ? 7.4 : 6;
  const to = k.w ? [4, 5, 6, 6, 6, 6, 6, 6, 6, 6, 5, 5] : [3, 5, 5, 6, 6, 6, 5, 5, 4, 3, 3, 3]; // nửa bề ngang mái tóc, bắt đầu từ hàng -2
  const sang = (x, y) => (y === 0 || y === 1) && x > -5 && x < 2 - y && (x + 9) % 4 !== y ? 2 : x > 3 + (y < 2 ? 1 : 0) || y > 3 && (x + 12 + (bk ? y >> 2 : 0)) % 3 === 0 || y === k.d ? 0 : 1; // vệt bóng trên đỉnh, lọn tóc phía dưới
  const mai = x => { const i = v === 0 ? x + 4 : v === 1 ? x + 3 : x + 3; return k.m[Math.max(0, Math.min(8, i))]; };
  for (let y = -2; y <= Math.min(9, k.d); y++) for (let x = -7; x <= 7; x++) { const w = to[y + 2] - (!k.w && y === k.d ? 1 : 0); if (Math.abs(x) > w) continue;
    let h; if (v === 4) h = true; else if (v === 3) h = x < 4 || y < 4 || k.w && x > 5 && y < 9; else { const [a, b] = F; h = x >= a && x <= b ? y <= mai(x) : x < a ? v === 0 ? y <= k.s : v === 1 ? y <= (x === a - 1 ? k.s : k.d) : y <= (x > -2 ? k.s : k.d) : y <= (v === 0 ? k.s : v === 1 ? k.w ? k.s : 5 : 4); }
    if (!h) continue; const vien = v < 3 && x >= F[0] && x <= F[1] && y === mai(x) && y > 2;
    if (hs === 'under' && y > 3 && (bk ? y > 4 : x < F[0] || x > F[1])) { dot(x, y, [0, 1, 2].map(i => cl(hc[0][i] * .62 + K[0][i] * .38)), ZB); continue; } H(x, y, vien ? 0 : sang(x, y), ZB); }
  if (k.r !== undefined && v < 2 && !hat) for (let y = -1; y < 3; y++) H(k.r + (v ? 2 : 0) + (y < 1 ? 0 : 0), y, 3); // đường ngôi
  if (!hat && k.t) for (const [x, y, n = 1] of k.t[bk ? 2 : v ? 1 : 0]) H(x, y, n);
  if (!k.w && v > 0 && v < 4) { const e = [0, -2, -1, 3][v]; for (const y of [6, 7]) for (const x of [e - 1, e]) dot(x, y, K[x === e && y === 6 ? 1 : 0], 7.6); if (v < 3) H(e + 1, 5, 0, 6.2); }
  // tóc dài thả sau lưng, hai lọn trước vai
  if (k.l) for (let y = 9; y < 20; y++) for (let x = -7; x <= 7; x++) { const e = k.l - ((x * 5 + 40) % 3), w = y > 16 ? 5 : 6; if (y > e || Math.abs(x) > w) continue; const n = y > e - 1 || (x + 12) % 3 === 0 ? 0 : 1;
    if (v === 0) { if (Math.abs(x) > 4 && y < e - 2) H(x, y, x > 0 && y > 10 ? 0 : n, 7); } else if (v === 1) { if (x < -3) H(x, y, n, 6); else if (x > 4 && y < 14) H(x, y, 0, 2); } else if (v === 2) { if (x < -1) H(x, y, n, 6); else if (x < 1 && y < 11) H(x, y, 0, 6); } else if (v === 3 ? x < 5 : true) H(x, y, n, ZB); }
  if (k.c) for (const y of [9, 10]) for (let x = -7; x <= 7; x++) { const w = y > 9 ? 5 : 6; if (Math.abs(x) > w) continue; if (v === 0 ? Math.abs(x) > 4 - (y > 9 ? 1 : 0) : v === 1 ? x < F[0] - (y > 9 ? 0 : 1) || x > 5 : v === 2 ? x < 1 + (y > 9 ? 1 : 0) : v === 3 ? x < 4 : true) H(x, y, y > 9 || (x + 12) % 3 === 0 ? 0 : 1, bk ? 7.4 : 6.5); }
  if (hs === 'pony') { // đuôi ngựa: dây buộc, thân phồng, ngọn thon
    const T = [2, 2, 3, 3, 3, 3, 2, 2, 2, 1, 1], X = [7, -8, -9, -4, 0][v], z = bk ? 7.8 : 4; if (v === 0) for (let y = 5; y < 13; y++) for (let x = 6; x < 9 - (y > 10 || y < 6 ? 1 : 0); x++) H(x, y, x > 6 ? 0 : 1, 3);
    else { T.forEach((n, i) => { const c = X + (v === 4 ? 0 : i < 2 ? 1 : i > 7 ? 1 : 0); for (let x = -(n >> 1) - (bk ? 1 : 0); x <= (n >> 1); x++) H(c + x, i + 2 + (hat ? 3 : 0), bk && (x === -(n >> 1) - 1 || x === n >> 1) ? 3 : x < 0 && i > 1 && i < 5 ? 2 : i > 8 || x > 0 ? 0 : 1, z); }); if (!hat) for (const q of [-1, 0, 1]) dot((v === 4 ? 0 : X + 2) + q * (v === 2 || v === 1 ? 0 : 1), 1 + (v === 2 || v === 1 ? q : 0), [214, 72, 92], z + .1); } }
  if (k.b) { const P = k.b === 1 ? [[1, -4], [-2, -4], [-4, -3], [-2, -4], [0, -3]] : [null, [-7, 4], [-8, 5], [-3, 5], [0, 5]], c = P[v]; if (c && !(hat && k.b === 1)) { for (let y = -2; y <= 2; y++) for (let x = -3; x <= 3; x++) if (Math.abs(x) + Math.abs(y) * 1.2 < 4.3) dot(c[0] + x, c[1] + y, hc[x === 0 && y > -2 && y < 1 || x === 1 && y === 1 ? 0 : x < 0 && y < 0 ? 2 : x > 1 || y > 1 ? 0 : 1], bk ? 7.8 : 4); if (!hat) for (const q of [-1, 0, 1]) if (k.b === 1) dot(c[0] + q + (v ? 1 : 0), c[1] + 2, [214, 72, 92], bk ? 7.85 : 6.2); } }
  // mặt
  const E = [[-2, 2], [1, 4], [4], [], []][v], ink = isC(o.eyeC) ? rgb(o.eyeC) : [38, 26, 34], d = (x, y, c) => dot(x, y, c, 7);
  if (v === 2) dot(6, 7, K[1], 5); for (const x of E) { d(x, 6, INK); d(x, 7, ink); { const w = v === 0 ? (x < 0 ? x - 1 : x + 1) : x - 1; d(w, 7, [250, 246, 240]); } if (fem) d(x + (x < 1 && v === 0 ? -1 : 1), 6, INK); else d(x, 5, hc[0]); if (v < 2 && fem) d(x + (v === 0 && x > 0 ? 1 : v ? 0 : -1), 8, isC(o.blush) ? rgb(o.blush) : [240, 160, 140]); }
  if (v < 3) { const m = v === 0 ? [0] : v === 1 ? [3] : [5]; for (const x of m) d(x, 9, isC(o.lip) ? rgb(o.lip) : fem ? [206, 90, 92] : K[3]); if (v < 2 && (o.lip || fem)) d(m[0] - (v ? 1 : -1) * 1, 9, isC(o.lip) ? rgb(o.lip) : [206, 90, 92]); }
  if (o.beard && v < 3) for (let y = 8; y < 11; y++) for (let x = F[0]; x <= F[1]; x++) if (sk(x, y) && (o.beard === 'mus' ? y === 8 && Math.abs(x - [0, 3, 5][v]) < 2 : o.beard === 'goat' ? y === 10 && Math.abs(x - [0, 3, 4][v]) < 2 : y !== 9 || Math.abs(x - [0, 3, 5][v]) > 1)) d(x, y, hc[1]);
  if (o.glasses && v < 3) { const g = o.glasses === 'dark', a = v === 0 ? -4 : v === 1 ? -1 : 2; for (let x = a; x <= F[1]; x++) d(x, 6, INK); if (g) { for (const x of E) for (const q of [-1, 0, 1]) if (x + q <= 5) d(x + q, 7, INK); d(E[0] - 1, 6, [90, 100, 130]); } else for (const x of E) { d(x, 7, [196, 226, 240]); d(x + 1 > 5 ? x - 1 : x + 1, 7, INK); } }
  if (o.mask && v < 4) { const m = ramp(isC(o.mask) ? o.mask : '#9fc4d8'); for (let y = 8; y < 11; y++) for (let x = F[0]; x <= F[1] + (v === 2 ? 1 : 0); x++) if (sk(x, y) || v === 2 && x === 6 && y < 10) { dot(x, y, m[y === 10 || x > 4 && v < 2 ? 0 : y === 8 && x < 3 ? 2 : 1], 7.2); } if (v === 1 || v === 2) dot(F[0] - 1, 8, m[0], 7); }
  // nón mũ
  const dome = (c, y0, y1, w, z = 8) => { const r = ramp(c); for (let y = y0; y <= y1; y++) { const t = (y - y0) / (y1 - y0 + 1), hw = Math.round(w * Math.sqrt(1 - (1 - t) ** 2 * .82)); for (let x = -hw; x <= hw; x++) dot(x, y, r[x > hw * .45 || y === y1 && x > -2 ? 0 : x < -1 && x > -hw + 1 && y > y0 && y < y0 + 3 ? 2 : 1], z); } return r; };
  const khum = (c, W, y0) => { const r = ramp(c); W.forEach((w, i) => { const y = y0 + i; for (let x = -w; x <= w; x++) dot(x, y, r[x > w * .5 || i === W.length - 1 && x > 0 ? 0 : i > 0 && i < 3 && x < -1 && x > -w ? 2 : 1], 8); }); return r; }; // vòm nón theo bề ngang từng hàng
  if (hat === 'helmet') { const r = dome(o.helmet, -3, 4, 7), up = [-9, -3, -1, 3, 9][v]; for (let y = 5; y < 9; y++) for (let x = -7; x <= 7; x++) { const w = y > 7 ? 5 : y > 6 ? 6 : 7; if (Math.abs(x) <= w && (v === 0 ? Math.abs(x) > 5 && y < 7 : v === 4 ? y < 9 : x <= up)) dot(x, y, r[x > 2 || y > 7 ? 0 : 1], 8); }
    if (isC(o.stripe)) { const s = rgb(o.stripe), X = [0, 2, 0, -2, 0][v]; for (let y = -3; y < 4; y++) for (const x of v === 2 ? [] : [X, X + 1]) dot(x + (v === 1 ? y > 0 ? 1 : 0 : 0), y, s, 8.2); if (v === 2) for (let x = -6; x < 7; x++) dot(x, Math.abs(x) > 5 ? 0 : Math.abs(x) > 4 ? -1 : Math.abs(x) > 2 ? -2 : -3, s, 8.2); }
    if (v < 3) { for (let x = [-5, -2, 0][v]; x <= 7 - (v === 0 ? 2 : 0); x++) dot(x, 5, r[3], 8.3); if (o.visor) for (const y of [6, 7]) for (let x = F[0]; x <= 6; x++) if (Math.abs(x) < 6 || v) dot(x, y, y === 6 && x < 2 ? [190, 224, 240] : [104, 150, 180], 8.2); dot([4, -1, 1][v], 9, INK, 8); dot([4, 0, 2][v], 10, INK, 8); } }
  else if (hat === 'non') { const r = ramp('#ecd08a'), R3 = ramp('#8a6a35'); for (let y = -7; y < 5; y++) { const hw = Math.min(10, Math.round((y + 7) * 1.05 + .5)); for (let x = -hw; x <= hw; x++) dot(x, y, r[x > hw * .42 ? 0 : (y + 8) % 3 === 0 && (x & 1) ? 0 : x < -hw * .25 && x > -hw * .75 ? 2 : 1], 9); } for (let x = -9; x <= 9; x++) dot(x, 5, R3[Math.abs(x) > 6 ? 1 : 0], 8.5); if (v < 4) for (let y = 6; y < 11; y++) dot([-5, -3, -1, 3][v] + (y > 8 && v < 3 ? 1 : 0), y, [178, 52, 66], 7.4); if (v === 0) for (let y = 6; y < 11; y++) dot(5 - (y > 8 ? 1 : 0), y, [178, 52, 66], 7.4); }
  else if (hat === 'cap') { // vòm sáu múi, lưỡi trai cong; sau gáy có quai cài
    const r = khum(o.cap, [3, 5, 6, 6, 6, 6, 6], -3), b = isC(o.band) ? ramp(o.band) : r; for (const X of [[-3, 3], [-1, 4], [0], [-4, 1], [-3, 3]][v]) for (let y = -2; y < 3; y++) dot(X + (y < 0 && X ? -Math.sign(X) : 0), y, r[0], 8.2);
    if (o.band) for (let x = -6; x <= 6; x++) dot(x, 3, b[x > 3 ? 0 : 1], 8.25); const lg = lum(r[1]) > .55 ? [60, 58, 72] : [244, 222, 140]; if (v === 0) for (const [x, y] of [[-1, 0], [0, 0], [1, 0], [0, 1]]) dot(x, y, lg, 8.3); if (v === 1) for (const [x, y] of [[2, 0], [3, 0], [3, 1]]) dot(x, y, lg, 8.3);
    const B = [[[-5, 5, 4], [-4, 4, 5]], [[1, 9, 4], [3, 8, 5]], [[4, 10, 3], [5, 10, 4]], [[6, 8, 3]], []][v]; B.forEach(([a, c, y], i) => { for (let x = a; x <= c; x++) dot(x, y, b[i ? 3 : x > c - 2 || o.band ? 0 : 1], 8.4); }); if (v < 2) for (let x = F[0]; x <= F[1]; x++) if (!B[1] || x < B[1][0] || x > B[1][1]) dot(x, 5, K[0], 6.9);
    if (v === 4) { for (const [x, y] of [[-1, 1], [0, 1], [1, 1], [-2, 2], [-1, 2], [0, 2], [1, 2], [2, 2]]) dot(x, y, hc[1], 8.35); } }
  else if (hat === 'bucket') { const r = khum(o.bucket, [4, 5, 6, 6, 6], -3); for (let x = -6; x <= 6; x++) dot(x, 1, r[3], 8.3); for (const [y, w] of [[2, 7], [3, 8], [4, 8]]) for (let x = -w; x <= w; x++) dot(x, y, r[x > 4 || y === 3 && (x & 1) ? 0 : y === 2 && x < 0 ? 2 : 1], 8.3); for (let x = -6; x <= 6; x++) dot(x, 5, r[3], 8.2); }
  else if (hat === 'beret') { const r = ramp(o.beret), X = [-1, -1, -2, 1, 1][v]; [[4, -5], [6, -4], [7, -3], [8, -2], [8, -1], [7, 0]].forEach(([w, y], i) => { for (let x = -w; x <= w; x++) dot(x + X, y + (x < -3 ? 1 : 0), r[x > w * .45 || i === 5 ? 0 : x < -1 && x > -w + 1 && i > 0 && i < 4 ? 2 : 1], 8); }); dot(X, -6, r[0], 8); for (let x = -6; x <= 6; x++) dot(x, 1, r[3], 7.9); }
  else if (hat === 'phot' || hat === 'vanh') { const V = hat === 'vanh', c = V ? o.vanh : o.phot, r = khum(c, V ? [4, 5, 6, 6, 6] : [4, 6, 6, 6, 6], V ? -4 : -5), n = ramp(isC(o.day) ? o.day : '#22222a'); if (!V) for (let x = -2; x <= 2; x++) dot(x, -5, r[0], 8.2); for (const y of V ? [0, 1] : [-1, 0]) for (let x = -6; x <= 6; x++) dot(x, y, n[x > 3 ? 0 : 1], 8.3); const B = V ? [[1, 9], [2, 11], [3, 11], [4, 9]] : [[1, 8], [2, 9], [3, 7]]; B.forEach(([y, w], i) => { for (let x = -w; x <= w; x++) if (i < B.length - 1 || Math.abs(x) > 3) dot(x, y, r[i === B.length - 1 ? 3 : x > w * .4 ? 0 : i === 0 && x < 0 ? 2 : 1], 8.4); }); }
  else if (hat === 'hard') { // nón công trình: ba gân dọc, vành ngắn, lưỡi che phía trước
    const c = isC(o.hard) ? o.hard : '#f0c23c', r = khum(c, [3, 5, 6, 6, 7, 7], -4), X = [0, 2, 1, -2, 0][v]; for (let y = -4; y < 2; y++) { dot(X, y, r[2], 8.3); dot(X + 1, y, r[0], 8.3); if (v !== 2) for (const e of [-3, 4]) if (y > -3) dot(X + e, y, r[0], 8.25); } if (v === 2) for (let x = -5; x < 6; x++) dot(x, -3, r[2], 8.3);
    const B = [[-7, 7], [-7, 9], [-7, 10], [-8, 7], [-7, 7]][v]; for (let x = B[0]; x <= B[1]; x++) dot(x, 2, r[x > 4 ? 0 : 1], 8.4); for (let x = B[0] + 1; x < B[1]; x++) dot(x, 3, r[3], 8.35); if (v < 3) for (const y of [6, 7, 8, 9]) dot([-5, -3, 0][v], y, [58, 56, 66], 7.4); }
  else if (hat === 'beanie') { const r = khum(o.beanie, [3, 5, 6, 6, 6], -4); for (let y = -3; y < 1; y++) for (let x = -6; x <= 6; x++) if ((x + 12) % 3 === 0 && Math.abs(x) < [5, 6, 6, 6][y + 3]) dot(x, y, r[0], 8.2); for (const y of [1, 2, 3]) for (let x = -6; x <= 6; x++) dot(x, y, r[y === 1 ? 2 : x & 1 ? 0 : x > 3 ? 0 : 1], 8.3); for (let y = -7; y < -3; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) < 2 || y > -7 && y < -4) dot(x, y, (x + y) & 1 ? [250, 244, 230] : x > 0 ? [206, 198, 196] : [232, 224, 212], 8.3); }
  else if (hat === 'chef') { const r = ramp('#f7f5ee'), Wd = [4, 6, 7, 7, 7, 6]; Wd.forEach((w, i) => { const y = i - 6; for (let x = -w; x <= w; x++) dot(x, y, r[x > 4 || i === 5 || i > 1 && (x + 20) % 4 === 0 ? 0 : 1], 8.3); }); for (let y = 0; y < 3; y++) for (let x = -5; x <= 5; x++) dot(x, y, r[x > 3 || y === 2 ? 0 : 1], 8.4); }
  else if (hat === 'man' || hat === 'khan') { // vành khăn quấn nhiều lớp, nhìn từ trên thấy lòng khăn và tóc
    const mn = hat === 'man', r = ramp(o.man || o.khandong), A = mn ? 9 : 7, B = mn ? 5.2 : 4, cy = mn ? -1.6 : -.6, a = mn ? 4.6 : 4, b = mn ? 1.7 : 1.3, c2 = mn ? -3.6 : -2.2;
    for (let y = -8; y < 5; y++) for (let x = -A; x <= A; x++) { const q = Math.hypot(x / A, (y - cy) / B); if (q > 1) continue; const e = Math.hypot(x / a, (y - c2) / b); if (e < 1) { dot(x, y, hc[y < c2 ? 0 : x < 0 ? 2 : 1], 8); continue; } if (y > 2 && !bk && Math.abs(x) < 4) continue; const t = (q - e * 0) * (mn ? 6 : 5); dot(x, y, r[e < 1.35 && y < c2 ? 0 : Math.floor(t + .4) % 2 && y > c2 ? 0 : x < -1 && x > -A + 1 && y < 1 ? 2 : 1], 8.1); }
    if (!mn && v < 2) for (let i = 0; i < 4; i++) for (const e of [-1, 1]) dot((v ? 2 : 0) + e * i, i - 1, r[3], 8.3); }
  if (!hat && o.vm) { const r = ramp(o.vm); for (let x = -5; x <= 5; x++) { dot(x, -1, r[x > 2 ? 0 : 1], 8.4); dot(x, -2, r[x > 2 ? 0 : 2], 8.4); if (x % 2 === 0) { dot(x, -3, r[1], 8.4); if (x % 4 === 0) dot(x, -4, r[2], 8.4); } } for (const [x, c] of [[0, [226, 60, 90]], [-4, [90, 190, 230]], [4, [90, 190, 230]]]) dot(x, -2, c, 8.5); }
  if (!hat && o.no) { const r = ramp(o.no), X = [4, 1, -3, -4, -4][v], Y = -2; for (const e of [-1, 1]) for (let i = 1; i < 5; i++) for (let y = -Math.min(2, i - 1); y <= Math.min(2, i - 1) + (i > 2 ? 1 : 0); y++) dot(X + e * i, Y + y, r[i === 4 ? 1 : y > 0 ? 0 : i === 2 ? 2 : 1], 8.4); for (const y of [-1, 0, 1]) dot(X, Y + y, r[0], 8.5); }
}

/* ---------- chấm cả người ---------- */
const HUY = { de: ['#.#', '###', '.#.'], tet: ['###', '.#.', '.#.'], two: ['#.#', '#.#', '#.#'] };
const pal = o => { // chọn vải cho từng khúc
  const st = o.shirt || '#e8e2d2', long = !(o.shorts || o.skirt), sl = !!(o.sleeve || o.coat || o.aodai || o.hood || o.zip), wide = long && !!(o.aodai || o.lua || o.non && !o.shorts || sl && o.buttons && !o.collar && o.fem);
  return { K: ramp(SKIN[o.skin || 0]), T: ramp(st), st, P: ramp(o.pants || '#3b4a68'), Sh: ramp(o.shoes || (o.non ? '#6a4a34' : '#d9d6cf')), long, sl, wide, G: o.gloves ? ramp(isC(o.gloves) ? o.gloves : '#33343c') : null, flip: !!(o.flip || o.non || wide && !o.shoes) };
};
// J: các khớp đã chiếu ra ô (x sang phải, y đi xuống, z về phía người xem)
function draw(o, J) {
  C.fill(0); Z.fill(-1e4); Pt.fill(0); const { K, T, st, P, Sh, long, sl, wide, G, flip } = pal(o), fem = !!o.fem, up = J.up, k = J.k, v = J.v, m = J.m, front = v < 2, Hb = [(J.H0[0] + J.H1[0]) / 2, (J.H0[1] + J.H1[1]) / 2, J.H[2]], mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const uc = J.fx * (v === 0 ? 0 : 1); // giữa ngực nằm lệch về phía đang quay mặt
  const pk = isC(o.pcaro) ? rgb(o.pcaro) : null, pke = pk && long ? (x, y) => (x + 40) % 4 === 0 || y % 4 === 0 ? [pk, pk, pk] : null : null;
  // chân
  for (const s of [0, 1]) { const h = J['H' + s], kn = J['K' + s], f = J['F' + s], tt = J['T' + s], r = fem ? 2.25 : 2.5, p = 2 + s; const sho = o.shorts, th = long || sho || o.skirt ? null : K;
    cap(h, kn, r * k + .25, (wide ? 2.6 : 2.1) * k, long ? P : K, p, (t, x, y) => sho && t < .82 ? pke?.(x, y) || P : pke?.(x, y)); if (o.rach && long) for (const [x, y] of [[-1, 1], [0, 1], [1, 1], [0, 2], [1, 2], [-1, -2], [0, -2]]) put(Math.floor(kn[0]) + x, Math.floor(kn[1]) + y, y === 1 ? P[2] : K[1], kn[2] + 5, p); if (o.pst && isC(o.pst)) { const c = rgb(o.pst); for (let t = 0; t < 1; t += .06) { const a = mix(h, kn, t), b = mix(kn, f, t); for (const q of [a, b]) put(Math.floor(q[0] + (s ? 1 : -1) * 1.4 * (v % 4 ? .6 : 1)), Math.floor(q[1]), c, q[2] + 3, p); } }
    cap(kn, f, (wide ? 2.6 : 2.05) * k, (wide ? 3 : 1.6) * k, long ? P : K, p + 8, pke && ((t, x, y) => pke(x, y))); if (o.cao) cap(mix(kn, f, .12), f, 2.35 * k, 2 * k, Sh, p + 8); if (long && !wide) cap(mix(kn, f, .9), f, 1.9 * k, 1.9 * k, [P[3], P[0], P[1], P[3]], p + 8);
    const a = [f[0], f[1] + .5, f[2] + .6], sole = flip ? K : Sh; cap(a, [tt[0], tt[1] + .5, tt[2] + .8], 1.75 * k, 1.45 * k, sole, p + 4); if (flip) cap(mix(a, tt, .55), mix(a, tt, .75), 1.5, 1.5, Sh, p + 4); else if (lum(Sh[1]) > .5 && !o.boot) cap([a[0], a[1] - .8, a[2] + 1], [a[0], a[1] - .8, a[2] + 1], 1.2, 1.2, [Sh[0], Sh[1], Sh[1]], p + 4); if (o.got) cap([f[0], f[1] + 1, f[2]], [f[0], f[1] + 2.6, f[2]], .8, .7, [Sh[0], Sh[0], Sh[1]], p + 4); if (o.coc) cap(mix(kn, f, .74), f, 2, 2, Sh, p + 4, t => t < .2 ? [Sh[2], Sh[2], Sh[2]] : null); if (o.boot) cap(mix(kn, f, .6), f, 2.2, 2.1, Sh, p + 4); }
  // thân
  const sx = Math.abs(J.sx), fx = Math.abs(J.fx), W = (fem ? 4.9 : 5.6) * k, D = (fem ? 3.3 : 3.5) * k, Nk = J.N, hw = t => { const w = t < .1 ? W * (.6 + t * 4) : fem ? W * (1 - .2 * Math.sin(Math.min(1, (t - .1) / .75) * Math.PI) + (t > .8 ? .1 : 0)) : W * (1 - .1 * t); return Math.max(2.4, Math.hypot(w * sx, (t < .1 ? D * (.7 + t * 3) : D) * fx)); }, low = mix(Hb, Nk, sl || o.hood ? -.09 : -.04), hem = o.coat ? 1.2 : 1;
  const V = c => isC(c) ? ramp(c) : null, bib = V(o.bib), apr = V(o.apron), und = V(o.under), clr = V(o.collar), but = isC(o.buttons) ? rgb(o.buttons) : o.buttons ? T[3] : null, str = V(o.stripes) || V(o.side), vest = V(o.vest), gam = isC(o.gam) ? rgb(o.gam) : null, hoa = isC(o.hoa) ? rgb(o.hoa) : null, nl = Math.hypot(low[0] - Nk[0], low[1] - Nk[1]), pant = P;
  const qc = isC(o.caro) ? rgb(o.caro) : null, ke = isC(o.ke) ? rgb(o.ke) : null, kim = isC(o.kim) ? rgb(o.kim) : null, lo = o.loang ? o.loang.map(rgb) : null, bi = isC(o.bi) ? rgb(o.bi) : null, TC = isC(o.tayC) ? ramp(o.tayC) : T, ph = V(o.phoi), vi = V(o.vien), tie = V(o.tie), nc = V(o.noco), ve = V(o.ve);
  const cloth = (x, y) => qc ? (x + 40) % 5 === 0 || y % 5 === 0 ? (x + 40) % 5 === 0 && y % 5 === 0 ? T[3] : qc : (x + 40) % 5 === 2 && y % 5 !== 2 ? T[0] : null : ke ? (x + 40) % 3 === 0 ? ke : null : bi ? (x + (y >> 1 & 1) * 2) % 4 === 0 && y % 2 === 0 ? bi : null : kim ? (x * 7 + y * 11) % 13 === 0 ? kim : (x * 5 + y * 3) % 7 === 0 ? T[2] : (x + y * 2) % 5 === 0 ? T[0] : null : lo ? lo[Math.floor((Math.sin(x * .55 + y * .3) + Math.sin(y * .7 - x * .25) + 2) / 4 * lo.length * .999)] : gam ? (x + (y >> 2) * 2) % 4 === 0 && y % 4 < 1 || (x + (y >> 2) * 2) % 4 === 0 && y % 4 === 2 ? gam : null : hoa ? ((x * 5 + y * 3) % 17 === 0 || (x * 5 + y * 3 + 5) % 17 === 0) && y % 3 !== 1 ? hoa : null : null;
  slab(Nk, mix(low, Nk, 1 - hem), hw, 3.2 * k, T, 12, (t, u, x, y) => {
    t *= hem; const r = Math.round(t * nl), c = front ? (u * hw(t) - uc * 2.6) : 9, ac = Math.abs(c), dn = u > .52 ? 0 : 1; if (!sl && !o.hood && t > .97) return pant;
    if (o.colo && r < 2) return ac < 9 || !front ? T[r ? 0 : 1] : null; if (vi && (r < 3 || t > .9 * hem)) return vi[(x * 3 + y * 5) % 4 ? 1 : (x + y) % 2 ? 0 : 2]; if (tie && front && ac < .8 && r > 0 && r < 11) return tie[r === 1 ? 0 : r > 8 && ac > .4 ? 0 : 1]; if (nc && front && r < (ve ? 3 : 4) && r > 0 && (ac < 2.9 && Math.abs(r - 2) <= ac * .7 || !ve && r === 2 && ac < 3)) return nc[ac < .6 ? 0 : 1];
    if (ve && front) { const w = 2.9 - r * .26; if (r < 9 && ac < w) return ve[u > .3 ? 0 : 1]; if (r < 10 && ac < w + 1.4) return T[r % 9 > 6 ? 3 : 0]; if (r > 10 && r % 4 === 3 && ac < .6) return T[3]; } if (ph && t > .5) return ph[dn]; if (o.lua && o.shirt && typeof o.lua === 'string' && t > .66 - ((x * 7) % 5) * .05) return rgb(t > .86 ? '#ffd24a' : o.lua);
    if (o.so && front && r > 3 && r < 10) { const c0 = rgb(o.so), X = Math.round(c) + 3, g = ['##.##', '#.#..', '###.#', '#.###', '###.#', '#.#.#'][r - 4]; const D8 = ['###.###', '#.#.#..', '###.###', '#.#.#.#', '###.###']; if (r < 9 && D8[r - 4][X] === '#') return c0; }
    if (r === 0 && ac < 2.4 && !clr && !o.hood && !o.aodai) return K; if (clr && r < 2) return clr; if (o.aodai && r < 1) return T[0]; if (o.hood && r < 2) return T[0];
    if (o.belt && t > .84 && t < .95) return front && ac < 1 ? [226, 190, 96] : ramp(o.belt); if (bib && (t > .42 && ac < 4.4 || t > .74 || r > 0 && Math.abs(ac - 3) < .8) ) return bib; if (!front && bib && (t > .7 || Math.abs(Math.abs(u) - .4) < .16)) return bib;
    if (apr && (front ? t > .3 && ac < 4.6 : t > .7 && t < .82)) return apr; if (und && front && ac < 1.6) return und; if (und && front && ac < 2.5) return T[0];
    if (o.dots) return (x + 40) % 4 === 0 || y % 4 === 0 ? T[(x + 40) % 4 === 0 && y % 4 === 0 ? 3 : 0] : null; if (str && r > 3 && r < 6) return str; if (o.stripes && !str && y % 3 === 0) return [240, 238, 226];
    if (vest) { if (r === 5) return [240, 238, 214]; if (r === 6) return [196, 200, 186]; if (front && ac < .6) return T[3]; if (Math.abs(u) > .78 && r > 1) return vest; }
    if (o.zip && front && ac < .6) return T[3]; if (o.mark && front && isC(o.mark[1])) { const g = HUY[o.mark[0]] || ['##.', '.##', '...'], q = g[r - 4]?.[Math.round(c) + 1]; if (q === '#') return rgb(o.mark[1]); } if (but && front && ac < .6) return r % 3 === 2 ? but : T[0];
    const cl_ = cloth(x, y); if (cl_) return cl_; if (t > .62 && t < .72 && u > .1 && !gam) return T[0]; return null; });
  if (o.badge && front) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) put(Math.round(Nk[0] + uc * 2.6 * m * 0 + 1 + i), Math.round(Nk[1] + 7 + j), j ? [250, 248, 238] : [47, 111, 184], Nk[2] + 6, 12);
  // tà áo, váy, vạt áo khoác
  if (o.skirt || o.aodai || o.coat) { const L = (o.skirt ? o.skL || 11 : o.coat ? 9 : 14.5) * k, kn = [J.K0, J.K1], q = J.sit; const dx = ((kn[0][0] + kn[1][0]) / 2 - Hb[0]), dy = ((kn[0][1] + kn[1][1]) / 2 - Hb[1]), l = Math.hypot(dx, dy) || 1, col = o.skirt ? P : T, sp = Math.min(4, Math.abs(kn[0][0] - kn[1][0]) * .5), e = q ? [Hb[0] + dx / l * L * .8, Hb[1] + dy / l * L * .8 + 2, Hb[2] + 7] : [Hb[0] + dx * .35, Hb[1] + L, Hb[2] + (front ? 2.5 : 2.5)];
    slab(mix(Hb, Nk, .1), e, t => hw(.95) + .2 + t * (o.skirt ? (o.skW ?? 2.4) + sp : 1.1 + sp * .55), 3.6 * k, col, 13, (t, u, x, y) => { if (o.coat && front && Math.abs(u * 5 - uc * 2.6) < .9 + t) return und && t < .3 ? und : t > .3 ? 1 : pant; if (o.aodai && !q && Math.abs(u) > .8 - t * .1 && t > .12 && v > 0 && v < 4) return pant; if (o.dam && vi && t > .88) return vi[(x + y) % 3 ? 1 : 0]; if (t > .93) return col[0]; if (o.skirt && !o.dam && !o.tron && (Math.round(u * 6) + 12) % 3 === 0) return col[0]; if (o.aodai && Math.abs(u - .15) < .1 && t > .2) return col[0]; if (o.skirt && !o.dam) return pk ? (x + 40) % 4 === 0 || y % 4 === 0 ? pk : null : null; return cloth(x, y); }); }
  // tay
  for (const s of [0, 1]) { const a = J['A' + s], e = J['E' + s], w = J['W' + s], r = (fem ? 1.75 : 2.05) * k, p = 14 + s, S1 = o.tay0 ? K : TC, chk = o.dots ? (t, x, y) => (x + 40) % 4 === 0 || y % 4 === 0 ? [T[0], T[0], T[1]] : null : gam || hoa || qc || ke || kim || lo || bi ? (t, x, y) => { const c = cloth(x, y); return c && [c, c, c]; } : null, half = !sl;
    cap(a, e, r + .25, r, S1, p, half ? (t, x, y) => o.tay0 ? t < .12 ? T : K : t > .62 ? K : t > .5 ? [TC[0], TC[0], TC[0]] : chk?.(t, x, y) : (t, x, y) => vest && t > .35 && t < .6 ? [[196, 200, 186], [240, 238, 214], [240, 238, 214]] : chk?.(t, x, y)); cap(e, w, r, r * .82, sl ? S1 : K, p, sl ? (t, x, y) => vi && t > .7 ? vi : t > .84 && o.tayC ? [TC[3], TC[0], TC[1]] : t > .84 ? [T[3], T[0], T[1]] : chk?.(t, x, y) : null); const hd = mix(e, w, 1.18); cap([w[0], w[1], w[2] + .3], [hd[0], hd[1], hd[2] + .4], 1.55 * k, 1.45 * k, G || K, p + 2); if (isC(o.watch) && s === 0) { const c = ramp(o.watch); cap(mix(e, w, .86), mix(e, w, .9), 1.7, 1.7, c, p); }
    if (o.ink && half && 'ca song rong'.includes(o.ink) && s) { const c = rgb(o.ink === 'ca' ? '#c8442f' : o.ink === 'song' ? '#2f64b0' : '#2a7a55'); for (let t = .1; t < .9; t += .1) { const q = mix(e, w, t); put(Math.floor(q[0] + Math.sin(t * 20) * 1.2), Math.floor(q[1]), c, q[2] + 3, p); } } }
  // đồ đeo
  const line = (x0, y0, x1, y1, c, z) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); if (x > 0 && y > 0 && x < S && y < S && Pt[y * S + x] === 12) put(x, y, c, Z[y * S + x] + .1, 12); } }, bk = J.back, nx = Nk[0], ny = Nk[1];
  if (o.bag) { const c = ramp(isC(o.bag) ? o.bag : '#2f6fc4'), s = Math.min(1.35, o.bagS || 1), a = [nx + bk[0] * 4.4, ny + 2.5 + bk[1] * 3, Nk[2] + bk[2] * 4.5], b = [a[0], a[1] + 10.5 * s, a[2]]; slab(a, b, t => Math.max(2.4, Math.hypot(4.3 * sx, 2.6 * fx)) * s, 2.6, c, 18, (t, u) => t < .1 && Math.abs(u) > .7 ? 1 : t > .58 && t < .66 ? c[0] : t > .12 && t < .2 && isC(o.bagM) ? rgb(o.bagM) : null); if (front) for (const e of [-1, 1]) line(nx + e * 3 * Math.max(.5, sx), ny + 1, nx + e * 3.4 * Math.max(.5, sx), ny + 9, c[0]); }
  if (o.satchel) { const c = ramp(o.satchel), e = m * (front ? 1 : -1); line(nx - e * 3, ny + 1, nx + e * 5, ny + nl * .85, c[0]); const x = nx + e * 5.2 * Math.max(.4, sx), y = Hb[1] - 1; slab([x, y - 2, Hb[2] + 3.5], [x, y + 5, Hb[2] + 3.5], () => 3, 2, c, 19, t => t > .4 && t < .55 ? c[0] : null); }
  if (o.scarf || o.khan) { const c = isC(o.scarf) ? ramp(o.scarf) : null, q = (x, y) => c || ((x + y) & 1 ? [44, 42, 52] : [240, 236, 224]); slab([nx, ny - 1.5, Nk[2] + 1], [nx, ny + 1.5, Nk[2] + 1], () => 3.6, 4, T, 20, (t, u, x, y) => q(x, y)); if (front) slab([nx + uc * 2.4, ny + 1, Nk[2] + 2], [nx + uc * 2.8, ny + (c ? 6 : 9), Nk[2] + 2], t => c ? 1 + t : 1.4, 3.6, T, 20, (t, u, x, y) => q(x, y)); else if (c) slab([nx, ny + 1, Nk[2] + 2], [nx, ny + 5, Nk[2] + 2], t => 4 - t * 3.4, 3.4, c, 20); }
  const X = Math.round(nx + uc * 2.6), Y = Math.round(ny), top = (x, y, c) => put(x, y, c, 60, 12); if (front) { if (o.steth) { for (let y = 1; y < 6; y++) { top(X - 2, Y + y, INK); top(X + 2, Y + y, INK); } top(X + 1, Y + 6, INK); top(X, Y + 7, [200, 206, 214]); } if (o.camera) { for (let i = -2; i < 3; i++) for (let j = 6; j < 9; j++) top(X + i, Y + j, i === 0 && j === 7 ? [150, 190, 214] : [44, 46, 56]); line(X - 2, Y + 1, X - 2, Y + 6, INK); line(X + 2, Y + 1, X + 2, Y + 6, INK); } if (isC(o.chain) || isC(o.kieng)) { const c = rgb(o.chain || o.kieng); for (const [a, b] of [[-2, 1], [-1, 2], [0, 2], [1, 2], [2, 1]]) top(X + a, Y + b, c); if (o.chain) top(X, Y + 3, c); } }
  // cổ và đầu
  const hd = J.N, cx = Math.round(hd[0] + up[0] * 7.2 + J.hx * 1.1), cy = Math.round(hd[1] + up[1] * 7.2), a90 = Math.abs(up[0]) > .72 ? Math.sign(up[0]) : up[1] > .72 ? 2 : 0; cap([hd[0], hd[1] + .5, hd[2] - .5], [hd[0] + up[0] * 2.5, hd[1] + up[1] * 2.5, hd[2] - .5], 1.7, 1.7, [K[0], K[0], K[0]], 21);
  head(o, v, (x, y, c, z) => { x *= m; y -= 5; const X = a90 === 1 ? -y : a90 === -1 ? y : a90 === 2 ? -x : x, Y = a90 === 1 ? x : a90 === -1 ? -x : a90 === 2 ? -y : y; put(cx + X, cy + Y, c, hd[2] + (z - 5) * 1.6 + 2.5, z < 5 ? 23 : z > 7.9 ? 24 : 22); });
}
// viền đậm quanh người, nét mảnh giữa các khúc chồng lên nhau, rồi gói màu kèm độ gần
function finish() {
  const D = new Uint8Array(S * S * 4), nb = [1, -1, S, -S];
  for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) { const i = y * S + x, p = Pt[i], j = i * 4; let z = Z[i];
    if (!p) { let q = -1e4; for (const n of nb) if (Pt[i + n]) q = Math.max(q, Z[i + n]); if (q < -9e3) continue; D[j] = INK[0]; D[j + 1] = INK[1]; D[j + 2] = INK[2]; z = q - 1; }
    else { let e = 0; for (const n of nb) { const k = i + n; if (Pt[k] && Pt[k] !== p && Z[k] > z + 1.5) e = 1; } const c = i * 3, k = e ? .42 : 1; D[j] = C[c] * k; D[j + 1] = C[c + 1] * k; D[j + 2] = C[c + 2] * k; }
    D[j + 3] = Math.max(1, Math.min(255, Math.round(128 + z * 2.4))); }
  return D;
}

/* ---------- kho khung hình ---------- */
const kho = new Map(), looks = new Map(); let lookN = 0; const HAN = 900;
function frame(o, id, J, key) {
  key = id + key; let e = kho.get(key); if (e) { kho.delete(key); kho.set(key, e); return e; } draw(o, J); const t = new THREE.DataTexture(finish(), S, S, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; kho.set(key, t);
  if (kho.size > HAN) { let n = 60; for (const [k, x] of kho) { if (n-- < 0) break; x.dispose(); kho.delete(k); } } return t;
}
const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
function mat() {
  const uniforms = { map: { value: null }, uLight: U.uLight, uNight: U.uNight, uMenu: U.uMenu };
  const m = new THREE.ShaderMaterial({ uniforms, side: THREE.DoubleSide, vertexShader: VS, fragmentShader: `uniform sampler2D map; uniform vec3 uLight; uniform float uNight,uMenu; varying vec2 u;
    void main(){ vec4 s=texture2D(map,u); if(s.a<.002) discard; vec3 c=s.rgb; c=mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); float l=dot(uLight,vec3(.3,.59,.11)); gl_FragColor=vec4(c*mix(mix(vec3(l),uLight,.35+.65*uNight)*1.12,vec3(1.),uMenu*.6*uNight),.515); gl_FragDepth=gl_FragCoord.z-(s.a*255.-128.)/2.4/${DEN.toFixed(1)}/419.; }` });
  m.userData.depth = new THREE.ShaderMaterial({ uniforms, side: THREE.DoubleSide, vertexShader: VS, fragmentShader: '#include <packing>\nuniform sampler2D map; varying vec2 u; void main(){ if(texture2D(map,u).a<.002) discard; gl_FragColor=packDepthToRGBA(gl_FragCoord.z); }' }); return m;
}

/* ---------- đặt bộ xương ---------- */
const q0 = .00439, inv = new THREE.Matrix4(), V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), ax = (m, s = 1) => { const e = m.matrixWorld.elements; return new THREE.Vector3(e[4], e[5], e[6]).normalize().multiplyScalar(s); }, axX = m => { const e = m.matrixWorld.elements; return new THREE.Vector3(e[0], e[1], e[2]).normalize(); };
const HAI = [[-1, 0], [1, 1]];
export class Fig {
  constructor(parent) {
    const g = new THREE.BufferGeometry(); this.p = new Float32Array(12); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 2, 1, 1, 2, 3]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .8, 0), 2.4);
    this.m = new THREE.Mesh(g, mat()); this.m.customDepthMaterial = this.m.material.userData.depth; this.m.castShadow = true; parent.add(this.m); this.hand = [V(), V()]; this.k = 1; this.ang = null;
  }
  set(o) { const s = JSON.stringify(o); let id = looks.get(s); if (!id) looks.set(s, id = '#' + ++lookN + '|'); this.o = JSON.parse(s); this.id = id; }
  // hướng nhìn của khung hình: tám hướng, có độ trễ nhỏ để không nhấp nháy giữa hai hướng
  face(fx, fz) { const r = fx * RIGHT.x + fz * RIGHT.z, t = fx * TOCAM.x + fz * TOCAM.z, a = Math.atan2(r, t / Math.hypot(TOCAM.x, TOCAM.z)), q = Math.PI / 4; if (this.ang === null || Math.abs(Math.atan2(Math.sin(a - this.ang), Math.cos(a - this.ang))) > q * .58) this.ang = Math.round(a / q) * q; const n = Math.round(Math.atan2(Math.sin(this.ang), Math.cos(this.ang)) / q); this.v = Math.abs(n); this.mir = n < 0 ? -1 : 1; }
  // hip: điểm hông; T: hướng lưng; sb, sh: trục ngang của vai và hông; tay chân là hướng từng khúc, hoặc đích đến khi có reach
  solve(hip, T, arms, legs, sb, sh, reach) {
    const k = this.k, q = q0 * k, dp = DEN, px = (v, z = 1) => [v.dot(RIGHT) * dp, v.dot(UPV) * -dp, v.dot(TOCAM) * dp], ip = (v) => { const p = px(v); return [Math.round(OX + p[0]) + .01, Math.round(OY + p[1]) + .01, Math.round(p[2])]; };
    const N = T.clone().multiplyScalar(.665 * k), fr = V().crossVectors(sb, T), J = { k, v: this.v, m: this.mir }, key = [this.v * this.mir + (this.mir < 0 ? 9 : 0)], fem = this.o.fem ? .92 : 1; const set = (n, v) => { const p = J[n] = ip(v); key.push(p[0] | 0, p[1] | 0, p[2]); return v; };
    set('H', V()); set('N', N);
    for (const [e, n] of HAI) {
      const A = N.clone().addScaledVector(T, -.1 * k).addScaledVector(sb, e * .185 * fem * k), a = arms[n]; let E, W; if (reach) { W = a.to.clone().sub(hip); E = bend(A, W, 70 * q, 64 * q, a.pole); } else { E = A.clone().addScaledVector(a[0], 68 * q); W = E.clone().addScaledVector(a[1], 58 * q); this.hand[n].copy(W).addScaledVector(a[1], 14 * q).add(hip); }
      set('A' + n, A); set('E' + n, E); set('W' + n, W);
      const h = sh.clone().multiplyScalar(e * .082 * fem * k), G = legs[n]; let Kn, F, u; const ff = V().crossVectors(sh, UP); if (reach) { F = G.to.clone().sub(hip); Kn = bend(h, F, 88 * q, 74 * q, G.pole); u = ff.clone(); } else { Kn = h.clone().addScaledVector(G[0], 86 * q); F = Kn.clone().addScaledVector(G[1], 72 * q); const w = G[1]; u = V().crossVectors(sh, w.clone().negate()); if (Math.abs(T.y) > .5 && w.y < -.6) { u.y *= .8; } u.normalize(); }
      set('H' + n, h); set('K' + n, Kn); set('F' + n, F); set('T' + n, F.clone().addScaledVector(u, .115 * k));
    }
    const up = px(T), l = Math.hypot(up[0], up[1]) || 1, sp = px(sb), fp = px(fr); J.up = [up[0] / l, up[1] / l]; const nn = [-J.up[1], J.up[0]], fq = Math.cos(this.ang ?? 0); J.sx = Math.max(.25, Math.abs(sp[0] * nn[0] + sp[1] * nn[1]) / dp); J.fx = (fp[0] * nn[0] + fp[1] * nn[1]) / dp; J.sx = Math.round(J.sx * 6) / 6; J.fx = Math.round(J.fx * 6) / 6; J.hx = J.fx > .3 ? 1 : J.fx < -.3 ? -1 : 0; J.back = [Math.round(-fp[0] / dp * 4) / 4, Math.round(-fp[1] / dp * 4) / 4, Math.round(-fp[2] / dp * 4) / 4]; J.sit = !!reach || legs[0][0].y > -.45 && legs[1][0].y > -.45 && T.y > .5; key.push(J.sx, J.fx, J.back[1], Math.round(J.up[0] * 6), J.sit ? 1 : 0);
    { const K = key.join(), mp = this.m.material.uniforms.map, now = performance.now(); if (!mp.value || this.idv !== this.id || kho.has(this.id + K) || now - this.at > 70) { mp.value = frame(this.o, this.id, J, K); this.at = now; this.idv = this.id; } } // khung chưa có sẵn thì mỗi người chấm mới nhiều nhất 14 lần một giây
    // tấm hình đặt đúng ô điểm ảnh, quay thẳng ra máy quay
    const s = 1 / 54, a = Math.round(hip.dot(RIGHT) / s) * s, b = Math.round(hip.dot(UPV) / s) * s, c = hip.dot(TOCAM), x0 = a - OX / dp, y0 = b + OY / dp, w = S / dp; inv.copy(this.m.matrixWorld).invert(); for (let i = 0; i < 4; i++) { const v = V().addScaledVector(RIGHT, x0 + (i & 1) * w).addScaledVector(UPV, y0 - (i >> 1) * w).addScaledVector(TOCAM, c).applyMatrix4(inv); this.p[i * 3] = v.x; this.p[i * 3 + 1] = v.y; this.p[i * 3 + 2] = v.z; } this.m.geometry.attributes.position.needsUpdate = true;
  }
  // dáng đi bộ: đọc góc từ các khớp của WalkView
  walk(v) {
    const e = v.g.matrixWorld.elements, b = v.body.matrixWorld.elements; this.k = v.g.scale.x / 1.1; const h = v.hip.matrixWorld.elements, hip = new THREE.Vector3(h[12], h[13], h[14]), lie = Math.abs(v.hip.rotation.x) > .7; if (lie) this.face(e[8], e[10]); else this.face(b[8], b[10]);
    const c = m => ax(m, -1); this.solve(hip, ax(v.body), [[c(v.aL), c(v.fL)], [c(v.aR), c(v.fR)]], [[c(v.tL), c(v.sL)], [c(v.tR), c(v.sR)]], axX(v.body), axX(v.hip));
    for (const n of [0, 1]) { const f = n ? v.fR : v.fL, g = n ? v.gR : v.gL; if (g.children.length) { inv.copy(f.matrixWorld).invert(); g.position.copy(this.hand[n]).applyMatrix4(inv).sub(D1.set(0, -.27, .02)); g.updateMatrixWorld(); } }
  }
}
const D1 = V(), D2 = V();
function bend(a, b, l1, l2, pole) { D1.copy(b).sub(a); let d = D1.length() || 1e-4; const L = (l1 + l2) * .999; if (d > L) { const s = d / L; l1 *= s; l2 *= s; d *= .9995; } D1.normalize(); const c = (l1 * l1 + d * d - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)); D2.copy(pole).addScaledVector(D1, -pole.dot(D1)).normalize(); return V().copy(a).addScaledVector(D1, c).addScaledVector(D2, h); }
