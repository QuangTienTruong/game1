// Màn hình mở đầu: chữ Mỹ Tho City vẽ từng điểm ảnh, cánh mai rơi, màn che dạng ô vuông, các cảnh thành phố chạy phía sau.
import { TET } from './tet.js';

export const NHE = matchMedia('(prefers-reduced-motion:reduce)').matches; // máy đặt giảm chuyển động thì cảnh đứng yên
const INK = '#211a26', TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* ---------- các cảnh quay ---------- */
// a, b: máy quay đi từ đâu tới đâu; h: giờ trong ngày; z: nấc phóng (1 rộng, 2 vừa)
export const CANH = [
  { n: 'Bến du thuyền Mỹ Tho', a: [172, 72], b: [186, 58], h: 17.5, z: 1 },
  { n: 'Quảng trường Trung tâm', a: [226, -1046], b: [246, -1066], h: 20.1, z: 1 },
  { n: 'Chùa Vĩnh Tràng', a: [510, -318], b: [524, -330], h: 7.4, z: 1 },
  { n: 'Chợ Mỹ Tho', a: [290, -118], b: [306, -130], h: 16.9, z: 1 },
  { n: 'Cầu Rạch Miễu', a: [-716, 322], b: [-716, 350], h: 17.9, z: 1 },
  { n: 'Nhà thờ Chánh Tòa', a: [203, -304], b: [217, -312], h: 19.6, z: 1 },
];
export const DAI = 11; // mỗi cảnh bao nhiêu giây

/* ---------- chữ tựa ---------- */
// mỗi chữ là một mảng điểm: w ngang, h cao, s bề dày nét
function chu(k, w, h, s) {
  const m = new Uint8Array(w * h), on = (x, y, v = 1) => { if (x >= 0 && y >= 0 && x < w && y < h) m[y * w + x] = v; }, box = (x, y, a, b, v) => { for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) on(x + i, y + j, v); };
  const goc = (x, y, a, b, c, v) => { for (let j = 0; j < b; j++) { const t = Math.min(j, b - 1 - j), d = t < c.length ? c[t] : 0; box(x + d, y + j, a - d * 2, 1, v); } }, big = h > 20, C1 = big ? [6, 4, 2, 1, 1] : [2, 1], C2 = big ? [2, 1] : [];
  if (k === 'T') { box(0, 0, w, s); box((w - s) >> 1, 0, s, h); }
  if (k === 'I') box(0, 0, w, h);
  if (k === 'H') { box(0, 0, s, h); box(w - s, 0, s, h); box(0, (h - s) >> 1, w, s - 1); }
  if (k === 'O' || k === 'C') { goc(0, 0, w, h, C1); goc(s, s, w - s * 2, h - s * 2, C2, 0); if (k === 'C') box(w - s, s + (big ? 2 : 0), s, h - s * 2 - (big ? 4 : 0), 0); }
  if (k === 'M') { box(0, 0, s, h); box(w - s, 0, s, h); const c = w / 2, n = Math.round(h * .66); for (let y = 0; y < n; y++) { const x = Math.round((c - s / 2) * y / (n - s)); if (x + s / 2 > c) { const q = y - (n - s); box(Math.round(c - s / 2 + q * .55), y, Math.max(2, s - Math.round(q * 1.1)), 1); continue; } box(x, y, s, 1); box(w - s - x, y, s, 1); } }
  if (k === 'Y') { const c = (w - s) / 2, n = Math.round(h * .56); for (let y = 0; y < n; y++) { const x = Math.round(c * y / (n - 1)); box(x, y, s, 1); box(w - s - x, y, s, 1); } box(Math.round(c), n, s, h - n); }
  return { m, w, h };
}
const NGA = ['..####.....##', '.######...###', '####.#######.', '##....#####..']; // dấu ngã
// tô một chữ: khối đổ xuống dưới, viền đậm, mặt chữ chia dải màu
function to(g0, dau) {
  const D = 5, R = 2, T = dau ? 9 : 0, W = g0.w + R * 2 + D, H = 9 + g0.h + R * 2 + D, m = new Uint8Array(W * H), at = (x, y) => x >= 0 && y >= 0 && x < W && y < H ? m[y * W + x] : 0;
  for (let y = 0; y < g0.h; y++) for (let x = 0; x < g0.w; x++) if (g0.m[y * g0.w + x]) m[(y + 9 + R) * W + x + R] = 1;
  if (T) NGA.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') m[(y + R + 1) * W + x + R + ((g0.w - r.length) >> 1)] = 1; }));
  const mk = f => { const c = canvas(W, H), g = c.getContext('2d'); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = f(x, y); if (k) { g.fillStyle = k; g.fillRect(x, y, 1, 1); } } return c; };
  const khoi = (x, y) => { for (let d = 1; d <= D; d++) if (at(x - (d >> 1), y - d) && (d < 3 || y - d > 9)) return d; return 0; }, day = (x, y) => at(x, y) || khoi(x, y);
  const nen = mk((x, y) => { if (at(x, y)) { const v = (y - 9 - R) / g0.h; if (!at(x, y - 1)) return '#fff8d6'; if (!at(x, y + 1)) return '#c8641a'; return v < .3 ? '#ffe57a' : v < .56 ? '#ffd24a' : v < .8 ? '#fbb52e' : '#f0942a'; } const d = khoi(x, y); if (d) return d < 4 ? '#a5281b' : '#7a1712'; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (Math.abs(i) + Math.abs(j) <= R + 1 && day(x + i, y + j)) return INK; return 0; });
  return { nen, sang: mk((x, y) => at(x, y) ? '#fffdf0' : 0), W, H };
}
export class Tua { // chữ rơi xuống từng cái rồi thỉnh thoảng có vệt sáng quét qua
  constructor(cv) {
    this.cv = cv; this.L = []; let x = 0; for (const [k, w, d] of [['M', 33], ['Y', 29, 1], [' ', 7], ['T', 26], ['H', 27], ['O', 28]]) { if (k === ' ') { x += w; continue; } const c = to(chu(k, w, 32, 9), d); this.L.push({ ...c, x }); x += w + 3; }
    this.W = x + 8; this.H = 9 + 32 + 9 + 17; cv.width = this.W; cv.height = this.H; this.bien = this.bang(); this.t = NHE ? 9 : 0; this.ve = -1;
  }
  bang() { // chữ CITY nằm trên tấm bảng tên đường
    const c = canvas(66, 21), g = c.getContext('2d'); g.fillStyle = INK; g.fillRect(1, 0, 64, 21); g.fillRect(0, 1, 66, 19); g.fillStyle = '#fff'; g.fillRect(2, 2, 62, 16); g.fillStyle = '#17439a'; g.fillRect(3, 3, 60, 14); g.fillStyle = '#0f2f70'; g.fillRect(3, 16, 60, 1); g.fillStyle = '#c9cfe0'; g.fillRect(2, 18, 62, 1);
    let x = 9; for (const [k, w] of [['C', 9], ['I', 3], ['T', 9], ['Y', 9]]) { const q = chu(k, w, 9, 3); g.fillStyle = '#fff'; for (let j = 0; j < q.h; j++) for (let i = 0; i < q.w; i++) if (q.m[j * q.w + i]) g.fillRect(x + i, 6 + j, 1, 1); x += w + 5; } return c;
  }
  lai() { if (!NHE) this.t = 0; }
  tick(dt) {
    this.t += dt; const f = Math.floor(this.t * 30); if (f === this.ve) return; this.ve = f; const g = this.cv.getContext('2d'); g.clearRect(0, 0, this.W, this.H);
    this.L.forEach((l, i) => { const t = this.t - .1 - i * .09; if (t < 0) return; const e = t < .26 ? -(1 - (t / .26) ** 2) * 60 : t < .46 ? -Math.sin((t - .26) / .2 * Math.PI) * 5 : 0; g.drawImage(l.nen, l.x, Math.round(e)); });
    const q = (this.t - 1.5) % 6.5, X = q * 260 - 40; if (this.t > 1.5 && X < this.W + 40) { g.save(); g.beginPath(); for (let y = 0; y < this.H; y += 2) { g.rect(Math.round(X - y * .5), y, 7, 2); g.rect(Math.round(X - y * .5) + 10, y, 2, 2); } g.clip(); for (const l of this.L) g.drawImage(l.sang, l.x, 0); g.restore(); }
    const b = this.t - .85; if (b > 0) { const s = b < .14 ? 1 - b / .14 : 0, x = this.W - 66, y = this.H - 21; g.drawImage(this.bien, x + Math.round(s * 46), y); }
  }
}

/* ---------- lớp phủ: nền tối dần kiểu chấm ô, cánh hoa, màn che ---------- */
const CANH_HOA = [['.##.', '####', '.###'], ['.##', '###', '##.'], ['##', '##', '.#'], ['###.', '####', '..##'], ['####', '.##.']];
const HOA = [['#ffe14a', '#e0a21c'], ['#ffd12e', '#c98a14'], ['#ffc4d6', '#e88aa8'], ['#f7a0bd', '#d0688c']];
export class Phu {
  constructor(cv, hoa) { this.cv = cv; this.g = cv.getContext('2d'); this.hoa = hoa && TET && !NHE; this.p = []; this.k = 0; this.huong = 0; this.xong = null; }
  co(kieu) { // kieu: 'trai' tối bên trái, 'duoi' tối phía dưới, rỗng thì không
    const s = this.s = Math.max(2, Math.round(Math.min(innerWidth, innerHeight) / 300)), W = Math.ceil(innerWidth / s), H = Math.ceil(innerHeight / s), key = [W, H, kieu].join(); if (key === this.key) return; this.key = key; Object.assign(this, { W, H }); this.cv.width = W; this.cv.height = H;
    this.nen = null; if (kieu) { const c = this.nen = canvas(W, H), g = c.getContext('2d'), d = g.createImageData(W, H), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = kieu === 'trai' ? 1 - x / (W * .62) : Math.max(1 - y / (H * .34), (y - H * .42) / (H * .4)), a = Math.floor(clamp(v, 0, 1) * 8 + B[(y & 3) * 4 + (x & 3)] / 16) / 8, i = (y * W + x) * 4; d.data[i] = 33; d.data[i + 1] = 26; d.data[i + 2] = 38; d.data[i + 3] = Math.min(1, a) * 205; } g.putImageData(d, 0, 0); }
    this.p = this.hoa ? Array.from({ length: Math.round(W * H / 3400) }, () => this.canh({}, rnd(0, H))) : []; this.do = [];
    const o = this.o = Math.max(10, Math.round(H / 14)), a = Math.ceil(W / o), b = Math.ceil(H / o); for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) this.do.push([i * o, j * o, ((i + (b - j)) / (a + b)) * .62 + Math.random() * .08]);
  }
  canh(o, y = -6) { const z = Math.random(); return Object.assign(o, { x: rnd(-20, this.W), y, z, v: 14 + z * 22, f: rnd(0, 5), w: rnd(2, 5), a: rnd(0, TAU), c: Math.random() < .68 ? Math.random() * 2 | 0 : 2 + Math.random() * 2 | 0 }); }
  // đóng màn rồi gọi f lúc đã kín, sau đó mở ra khi cho() trả về true
  che(f, cho = () => true) { this.huong = 1; this.f = f; this.cho = cho; if (NHE) this.k = 1; }
  kin(cho = () => true) { this.k = 1; this.huong = 1; this.f = null; this.cho = cho; } // đang kín sẵn, chỉ còn mở ra
  tick(dt) {
    if (!this.W) return; dt = Math.min(dt, .05); const g = this.g; g.clearRect(0, 0, this.W, this.H); if (this.nen) g.drawImage(this.nen, 0, 0);
    for (const o of this.p) { o.a += dt * 1.6; o.f += dt * o.w; o.x += (7 + 9 * Math.sin(o.a)) * dt; o.y += o.v * dt * (.8 + .35 * Math.cos(o.a * 1.7)); if (o.y > this.H + 4 || o.x > this.W + 6) this.canh(o); const F = CANH_HOA[Math.floor(o.f) % 5], c = HOA[o.c], x = o.x | 0, y = o.y | 0; for (let j = 0; j < F.length; j++) for (let i = 0; i < F[j].length; i++) if (F[j][i] === '#' && (o.z > .4 || (i < 3 && j < 2))) { g.fillStyle = j === F.length - 1 || o.z < .25 ? c[1] : c[0]; g.fillRect(x + i, y + j, 1, 1); } }
    if (this.huong > 0) { this.k = Math.min(1, this.k + dt / .42); if (this.k === 1) { if (this.f) { const f = this.f; this.f = null; f(); } else if (this.cho()) this.huong = -1; } } else if (this.huong < 0) { this.k = Math.max(0, this.k - dt / .55); if (!this.k) this.huong = 0; }
    if (this.k) { g.fillStyle = INK; const mo = this.huong < 0, q = mo ? 1 - this.k : this.k, o = this.o; if (this.k === 1) g.fillRect(0, 0, this.W, this.H); else for (const [x, y, d] of this.do) { const t = clamp((q - d) / .3, 0, 1), s = Math.round((mo ? 1 - t : t) * o); if (s) g.fillRect(x + ((o - s) >> 1), y + ((o - s) >> 1), s, s); } }
  }
}
// chép hình nhân vật đang đứng (64 × 64 điểm) ra khung chân dung
export function chanDung(cv, fig) { const t = fig.m.material.uniforms.map.value; if (!t || t === cv.t) return; cv.t = t; const d = t.image.data, o = new ImageData(64, 64); for (let i = 0; i < 4096; i++) { const j = i * 4; o.data[j] = d[j]; o.data[j + 1] = d[j + 1]; o.data[j + 2] = d[j + 2]; o.data[j + 3] = d[j + 3] ? 255 : 0; } cv.width = cv.height = 64; cv.getContext('2d').putImageData(o, 0, 0); }
