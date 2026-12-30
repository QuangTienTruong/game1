// Cá, cần câu, mồi câu: dữ liệu, phép tính và hình vẽ. Không đụng tới thế giới hay màn hình chơi.
// t: bậc hiếm (0..6), w: phần xuất hiện khi dùng cần tre mồi trùn, kg: nặng từ đến, g: giá mỗi ký
export const BAC = ['Phổ thông', 'Khá phổ biến', 'Có giá trị', 'Ít gặp', 'Quý hiếm', 'Cực kỳ quý hiếm', 'Huyền thoại'];
export const MAU = ['#a9b3a4', '#6fc46a', '#4fb0e8', '#b07af0', '#ff9a3a', '#ff5a4a', '#ffd24a'];
const C = (id, ten, t, w, a, b, g, ghi, ve) => ({ id, ten, t, w, kg: [a, b], g, ghi, ve });
export const CA = [
  C('rodong', 'Cá rô đồng', 0, 14, .1, .4, 50e3, 'Phổ thông', { l: 40, h: 17, up: [.35, .85, 1, .95, .75, .42], dn: [.3, .8, 1, .95, .7, .4], lg: '#4f5a34', c: '#7d8447', b: '#c9b878', duoi: 'tron', vay: '#5d6238', lung: [.28, .92, 5, 1], bung: [.55, .92, 4], cham: 1 }),
  C('loc', 'Cá lóc đồng', 0, 13, .25, .8, 32e3, 'Phổ thông', { l: 50, h: 11, up: [.45, .8, .95, 1, .9, .6], dn: [.4, .8, .95, 1, .9, .55], lg: '#2f2f28', c: '#55523c', b: '#d6cba6', duoi: 'tron', vay: '#45432f', lung: [.3, .97, 3], bung: [.5, .95, 3], van: 'loc' }),
  C('tre', 'Cá trê vàng', 0, 12, .2, .6, 48e3, 'Phổ thông', { l: 48, h: 11, up: [.5, .75, .9, 1, .85, .5], dn: [.45, .85, 1, 1, .8, .45], lg: '#5a4a1c', c: '#a98a34', b: '#e8d68c', duoi: 'tron', vay: '#7a6428', lung: [.3, .97, 3], bung: [.5, .97, 3], rau: 4 }),
  C('sac', 'Cá sặc rằn', 0, 11, .1, .25, 120e3, 'Phổ thông', { l: 38, h: 19, up: [.25, .75, 1, 1, .8, .38], dn: [.25, .8, 1, 1, .85, .4], lg: '#54603f', c: '#7f8c5c', b: '#c4c092', duoi: 'xe', vay: '#8a8f58', lung: [.5, .85, 5], bung: [.38, .95, 4], van: 'ran', to: 1 }),
  C('linh', 'Cá linh', 0, 10, .1, .3, 110e3, 'Phổ biến theo mùa', { l: 36, h: 10, up: [.4, .8, 1, .95, .7, .35], dn: [.35, .85, 1, .95, .65, .3], lg: '#5f7f8c', c: '#b9c9cf', b: '#f4f6f0', duoi: 'che', vay: '#d8b88a', lung: [.38, .56, 6], bung: [.66, .8, 4] }),
  C('chot', 'Cá chốt', 0, 9, .08, .25, 145e3, 'Phổ thông', { l: 42, h: 10, up: [.4, .8, 1, .9, .7, .4], dn: [.35, .8, .95, .9, .7, .4], lg: '#6a6238', c: '#b3a35a', b: '#ece2ba', duoi: 'che', vay: '#a8924a', lung: [.28, .44, 7], bung: [.62, .8, 4], van: 'soc', rau: 3, mo: 1 }),
  C('longtong', 'Cá lòng tong', 0, 8.5, .05, .2, 210e3, 'Phổ thông', { l: 34, h: 8, up: [.4, .8, 1, .95, .7, .4], dn: [.35, .85, 1, .9, .6, .35], lg: '#6a7a5a', c: '#c4cfc4', b: '#fbfbf2', duoi: 'che', vay: '#e0a070', lung: [.45, .6, 5], bung: [.62, .78, 4], van: 'ke' }),
  C('mevinh', 'Cá mè vinh', 1, 6.5, .3, 1, 70e3, 'Khá phổ biến', { l: 40, h: 18, up: [.25, .7, 1, .95, .7, .32], dn: [.3, .75, .95, .9, .65, .3], lg: '#7f8f8c', c: '#c9d2cc', b: '#f6f3e2', duoi: 'che', vay: '#e88a3a', lung: [.36, .6, 7], bung: [.62, .82, 5], vy: 1 }),
  C('rophi', 'Cá rô phi', 1, 6, .4, 1.4, 52e3, 'Khá phổ biến', { l: 42, h: 18, up: [.35, .85, 1, .95, .75, .4], dn: [.3, .75, .9, .9, .7, .4], lg: '#4a5560', c: '#8b979c', b: '#d6d4c4', duoi: 'bang', vay: '#6a757c', lung: [.24, .92, 6, 1], bung: [.6, .88, 5], van: 'dung' }),
  C('tra', 'Cá tra', 1, 5, 1, 4, 38e3, 'Phổ biến, được nuôi nhiều', { l: 50, h: 15, up: [.35, .75, 1, .9, .7, .38], dn: [.4, .85, 1, .85, .6, .32], lg: '#39434e', c: '#72808c', b: '#f2f2ec', duoi: 'che', vay: '#4d5964', lung: [.3, .42, 8], bung: [.6, .84, 5], rau: 2, mo: 1 }),
  C('hu', 'Cá hú', 2, 2.6, 1, 3, 78e3, 'Có giá trị kinh tế', { l: 46, h: 17, up: [.35, .8, 1, .9, .68, .36], dn: [.4, .9, 1.05, .9, .6, .3], lg: '#5a5f58', c: '#98a094', b: '#f7efdc', duoi: 'che', vay: '#c9a24a', lung: [.3, .42, 8], bung: [.6, .84, 5], rau: 2, mo: 1 }),
  C('basa', 'Cá basa', 2, 2.3, 1, 4, 66e3, 'Có giá trị kinh tế', { l: 46, h: 18, up: [.38, .75, .9, .82, .62, .34], dn: [.45, 1, 1.15, 1, .62, .3], lg: '#546a78', c: '#9fb4be', b: '#ffffff', duoi: 'che', vay: '#7f949e', lung: [.3, .42, 8], bung: [.6, .84, 5], rau: 2, mo: 1 }),
  C('he', 'Cá he', 2, 2, .5, 1.5, 180e3, 'Có giá trị kinh tế', { l: 40, h: 19, up: [.25, .7, 1, .95, .7, .32], dn: [.3, .75, 1, .92, .65, .3], lg: '#a87f34', c: '#e0c068', b: '#fbf0c8', duoi: 'che', vay: '#e2452b', lung: [.36, .6, 8], bung: [.62, .82, 5], vy: 1 }),
  C('ket', 'Cá kết', 2, 1.8, .5, 2, 160e3, 'Có giá trị kinh tế', { l: 52, h: 13, up: [.35, .7, .85, .8, .65, .35], dn: [.4, 1, 1.1, .85, .6, .3], lg: '#7f8f98', c: '#cfd9dc', b: '#ffffff', duoi: 'che', vay: '#aebcc2', bung: [.34, .98, 4], rau: 1 }),
  C('bonglau', 'Cá bông lau', 3, 1, 2, 7, 115e3, 'Giá trị cao', { l: 54, h: 15, up: [.32, .75, 1, .85, .62, .34], dn: [.38, .85, 1, .85, .58, .3], lg: '#3f5f7f', c: '#93b4c9', b: '#ffffff', duoi: 'che', vay: '#d8c060', lung: [.3, .42, 9], bung: [.6, .84, 6], rau: 2, mo: 1 }),
  C('duong', 'Cá duồng', 3, .7, 2, 6, 190e3, 'Giá trị cao, ít gặp', { l: 54, h: 13, up: [.4, .8, 1, .95, .7, .36], dn: [.35, .8, .95, .9, .65, .34], lg: '#6a5a6a', c: '#c2b9c0', b: '#f8eee8', duoi: 'che', vay: '#b0607a', lung: [.36, .55, 8], bung: [.66, .8, 5], vy: 1 }),
  C('suu', 'Cá sửu', 3, .6, 2, 8, 170e3, 'Giá trị cao, ít gặp', { l: 52, h: 14, up: [.3, .85, 1, .85, .62, .3], dn: [.35, .75, .85, .75, .5, .28], lg: '#8a7a5a', c: '#cdbf9a', b: '#fbf6e2', duoi: 'nhon', vay: '#e0b84a', lung: [.28, .92, 6, 1], bung: [.62, .74, 5], vy: 1 }),
  C('coc', 'Cá cóc', 3, .5, 1.5, 6, 250e3, 'Ít gặp, có giá trị', { l: 52, h: 13, up: [.3, .75, 1, .9, .66, .34], dn: [.3, .7, .85, .8, .58, .3], lg: '#4f6a4a', c: '#a8bf9a', b: '#f6f7e4', duoi: 'che', vay: '#e0704a', lung: [.4, .56, 9], bung: [.66, .8, 5], vy: 1 }),
  C('ho', 'Cá hô', 4, .1, 20, 90, 110e3, 'Quý hiếm, cần bảo tồn', { l: 56, h: 21, up: [.55, .95, 1, .9, .68, .38], dn: [.5, .9, 1, .9, .62, .34], lg: '#3d3a40', c: '#77707a', b: '#d9c8b4', duoi: 'che', vay: '#a8463a', lung: [.38, .6, 8], bung: [.66, .84, 6], vy: 2, dau: 1 }),
  C('tradau', 'Cá tra dầu', 5, .04, 80, 250, 95e3, 'Cực kỳ quý hiếm, nguy cấp', { l: 60, h: 20, up: [.55, .85, 1, .85, .6, .32], dn: [.5, .9, 1, .85, .55, .28], lg: '#4a525c', c: '#939da6', b: '#ffffff', duoi: 'che', vay: '#5f6a74', lung: [.3, .42, 9], bung: [.6, .82, 6], mo: 1, mat: 1 }),
  C('heo', 'Cá heo nước ngọt', 6, .02, 90, 150, 330e3, 'Huyền thoại sông Tiền', 'heo'),
  C('namcheo', 'Ông Năm Chèo', 6, .01, 300, 500, 200e3, 'Cá sấu năm chân trong truyền thuyết', 'sau'),
  C('thuongluong', 'Thuồng luồng', 6, .005, 400, 700, 280e3, 'Thủy quái dưới đáy sông', 'rong'),
];
export const LOAI = Object.fromEntries(CA.map(c => [c.id, c]));
// kg: sức cần, toc: tốc độ thu dây, may: số nhân cho mỗi bậc hiếm, gio: sức chứa giỏ cá, xa: ném xa thêm
export const CAN = [
  { id: 'tre', ten: 'Cần câu tre', gia: 120e3, kg: 4, toc: .95, may: 1, gio: 10, xa: 0, c: '#c9a24a', ghi: 'Nhẹ và rẻ, hợp cá đồng.' },
  { id: 'may', ten: 'Cần câu máy', gia: 1.2e6, kg: 30, toc: 1.3, may: 1.17, gio: 20, xa: 1.6, c: '#2f6fc4', ghi: 'Có máy quay, kéo được cá lớn vài chục ký.' },
  { id: 'pro', ten: 'Cần câu pro', gia: 4.8e6, kg: 300, toc: 1.7, may: 1.38, gio: 35, xa: 3, c: '#c8321f', ghi: 'Cần sợi than, đủ sức kéo cá tra dầu và thủy quái.' },
];
export const MOI = [
  { id: 'trun', ten: 'Trùn đất', gia: 15e3, n: 10, may: 1, cho: 1, c: '#c8706a', ghi: 'Cá nào cũng ăn.' },
  { id: 'thinh', ten: 'Mồi thính', gia: 45e3, n: 10, may: 1.07, cho: .72, c: '#d8a85a', ghi: 'Mùi thơm, cá tới nhanh hơn.' },
  { id: 'tep', ten: 'Tép sống', gia: 120e3, n: 10, may: 1.16, cho: .85, c: '#e8b0a0', ghi: 'Dụ được cá lớn và cá hiếm.' },
];
const by = (L, id) => L.find(x => x.id === id) || L[0];
export const canDung = p => by(CAN, p.can1), moiDung = p => by(MOI, p.moi1);
export function fixCa(p) { // bản lưu cũ chưa có đồ câu
  p.canCo = (Array.isArray(p.canCo) ? p.canCo : []).filter(i => CAN.some(c => c.id === i)); if (!p.canCo.includes(p.can1)) p.can1 = p.canCo.at(-1) || ''; const m = p.moi && typeof p.moi === 'object' ? p.moi : {}; p.moi = Object.fromEntries(MOI.map(x => [x.id, Math.max(0, Math.floor(+m[x.id]) || 0)])); if (!MOI.some(x => x.id === p.moi1)) p.moi1 = 'trun';
  p.ca = (Array.isArray(p.ca) ? p.ca : []).filter(x => x && LOAI[x.i] && x.kg > 0 && x.kg <= LOAI[x.i].kg[1]).slice(0, 60); const s = p.soCa && typeof p.soCa === 'object' ? p.soCa : {}; p.soCa = {}; for (const c of CA) if (Array.isArray(s[c.id]) && s[c.id][0] > 0) p.soCa[c.id] = [Math.floor(+s[c.id][0]), +s[c.id][1] || c.kg[0]]; return p;
}
// tỉ lệ từng loại với cần, mồi và tháng hiện tại (cá linh nhiều hơn mùa nước nổi)
export function tiLe(can, moi, thang = new Date().getMonth() + 1) { const k = can.may * moi.may, L = CA.map(c => c.w * k ** Math.max(0, c.t - 1) * (c.id === 'linh' && thang >= 8 && thang <= 11 ? 1.5 : 1)), s = L.reduce((a, b) => a + b, 0); return L.map(v => v / s); }
export function boc(can, moi, r = Math.random) { const L = tiLe(can, moi); let x = r(), i = 0; while (i < L.length - 1 && (x -= L[i]) > 0) i++; const c = CA[i], u = r() ** 1.6, kg = c.kg[0] + (c.kg[1] - c.kg[0]) * u; return { i: c.id, kg: kg < 10 ? Math.max(.01, Math.round(kg * 100) / 100) : Math.round(kg * 10) / 10 }; }
export const giaCa = x => Math.max(1000, Math.round(LOAI[x.i].g * x.kg / 1000) * 1000), tongCa = p => p.ca.reduce((s, x) => s + giaCa(x), 0);
export const sucCa = (x, can) => Math.min(1, .12 + LOAI[x.i].t * .085 + Math.max(0, Math.log2(x.kg / can.kg)) * .16); // cá khỏe cỡ nào so với cần
export const ky = kg => (kg < 1 ? Math.round(kg * 1000) + ' g' : String(kg).replace('.', ',') + ' kg'), phanTram = v => { v *= 100; return (v >= 1 ? v.toFixed(1) : v >= .1 ? v.toFixed(2) : v.toFixed(3)).replace('.', ',') + '%'; };
export function muaCan(p, id) { const c = by(CAN, id); if (p.canCo.includes(id)) { p.can1 = id; return ''; } if (p.money < c.gia) return 'Chưa đủ tiền, còn thiếu ' + (c.gia - p.money).toLocaleString('vi-VN') + 'đ'; p.money -= c.gia; p.canCo.push(id); p.can1 = id; return ''; }
export function muaMoi(p, id) { const m = by(MOI, id); if (p.money < m.gia) return 'Chưa đủ tiền, còn thiếu ' + (m.gia - p.money).toLocaleString('vi-VN') + 'đ'; p.money -= m.gia; p.moi[id] += m.n; p.moi1 = id; return ''; }
export function banCa(p, i) { const L = i === undefined ? p.ca.splice(0) : p.ca.splice(i, 1), v = L.reduce((s, x) => s + giaCa(x), 0); p.money += v; p.earned = (p.earned || 0) + v; return v; }

/* ---------- hình cá 72 × 36 điểm ảnh, đầu quay sang trái ---------- */
const W = 72, H = 36, INK = '#1b1820', kho = new Map();
const pha = (c, t, k) => { const a = parseInt(c.slice(1), 16), b = parseInt(t.slice(1), 16), f = s => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k).toString(16).padStart(2, '0'); return '#' + f(16) + f(8) + f(0); };
function giay() { // tờ giấy điểm ảnh: chấm, đường, mảng đa giác, viền đậm sau cùng
  const m = Array(W * H).fill(null), o = { m, d: (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 1 && y >= 1 && x < W - 1 && y < H - 1) m[y * W + x] = c; }, co: (x, y) => x >= 0 && y >= 0 && x < W && y < H && m[y * W + x], ke: (x0, y0, x1, y1, c, r = 0) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; for (let i = 0; i <= n; i++) for (let j = 0; j <= r; j++) o.d(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n + j, c); },
    mang: (P, c) => { const ys = P.map(p => p[1]); for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for (let x = 0; x < W; x++) { let k = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [e, f] = P[j]; if (b > y !== f > y && x < (e - a) * (y - b) / (f - b) + a) k = !k; } if (k) o.d(x, y, typeof c === 'function' ? c(x, y) : c); } },
    xong: () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = o.co(x, y) || (o.co(x - 1, y) || o.co(x + 1, y) || o.co(x, y - 1) || o.co(x, y + 1) ? INK : null); if (k) { g.fillStyle = k; g.fillRect(x, y, 1, 1); } } return c; } }; return o;
}
const noi = (A, t) => { const x = Math.max(0, Math.min(1, t)) * (A.length - 1), i = Math.min(A.length - 2, Math.floor(x)), f = x - i, k = f * f * (3 - 2 * f); return A[i] * (1 - k) + A[i + 1] * k; };
function veCa(s) {
  const g = giay(), x0 = Math.round((W - s.l - 10) / 2), y0 = 18, R = s.h / 2, up = t => noi(s.up, t) * R, dn = t => noi(s.dn, t) * R, X = t => x0 + t * s.l, F = s.vay, F2 = pha(F, '#000000', .28), xt = x0 + s.l - 1, pe = up(1), pd = dn(1);
  // đuôi
  const D = s.duoi, tl = Math.max(9, s.h * .62), tia = (x, y) => (x + (y > y0 ? y : -y)) % 3 === 0 ? F2 : F; if (D === 'che' || D === 'xe') { const e = D === 'che' ? tl * .72 : tl * .52, v = D === 'che' ? .42 : .68; g.mang([[xt - 1, y0 - pe], [xt + tl, y0 - e], [xt + tl * v, y0], [xt + tl, y0 + e], [xt - 1, y0 + pd]], tia); }
  else if (D === 'nhon') g.mang([[xt - 1, y0 - pe - 1], [xt + 4, y0 - pe - 3], [xt + tl, y0 + 1], [xt + 4, y0 + pd + 3], [xt - 1, y0 + pd]], tia); else { const e = Math.max(4.5, s.h * .4); g.mang([[xt - 1, y0 - pe], [xt + 3, y0 - e], [xt + 7, y0 - e + (D === 'tron' ? 1.5 : -.5)], [xt + (D === 'tron' ? 10 : 8), y0], [xt + 7, y0 + e - (D === 'tron' ? 1.5 : -.5)], [xt + 3, y0 + e], [xt - 1, y0 + pd]], tia); }
  // vây lưng, vây hậu môn, vây mỡ
  if (s.lung) { const [a, b, h, gai] = s.lung, n = Math.round((b - a) * s.l); for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n, q = i / n, k = b - a > .3 ? Math.min(1, q * 5) * (q > .85 ? (1 - q) * 5 + .25 : 1) : 1 - q * .85; const top = Math.round(h * k - (gai && i % 3 === 1 && q < .65 ? 2 : 0)); for (let j = 0; j <= top; j++) g.d(X(t) + (b - a > .3 ? j * .35 : j * .5), y0 - up(t) - j, i % 3 === 0 ? F2 : F); } }
  if (s.bung) { const [a, b, h] = s.bung, n = Math.round((b - a) * s.l); for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n, q = i / n, k = b - a > .3 ? Math.min(1, q * 6) * (q > .85 ? (1 - q) * 5 + .25 : 1) : 1 - q * .85; for (let j = 0; j <= Math.round(h * k); j++) g.d(X(t) + j * .45, y0 + dn(t) + j, i % 3 === 0 ? F2 : F); } }
  if (s.mo) g.mang([[X(.78), y0 - up(.78) + 1], [X(.84), y0 - up(.8) - 2.6], [X(.87), y0 - up(.87) + 1]], F);
  g.mang([[X(.42), y0 + dn(.42) - 1], [X(.5), y0 + dn(.45) + 4.5], [X(.52), y0 + dn(.52) - 1]], F); if (s.to) g.ke(X(.36), y0 + dn(.36), X(.72), y0 + dn(.5) + 5, F);
  // thân: lưng sẫm, hông, bụng sáng
  for (let x = 0; x < s.l; x++) { const t = x / (s.l - 1), a = Math.round(up(t)), b = Math.round(dn(t)); for (let y = -a; y <= b; y++) { const v = y < 0 ? y / Math.max(1, a) : y / Math.max(1, b); let c = v < -.62 ? s.lg : v < -.18 ? pha(s.lg, s.c, .55) : v < .3 ? s.c : v < .62 ? pha(s.c, s.b, .55) : s.b;
      const vy = s.vy && t > .24 && v > -.8 && v < .6 && (s.vy === 2 ? (x % 4 === 0 && (y + (x >> 2) * 2 & 3) !== 0) : ((x + (y & 1) * 2) % 4 === 0)); if (vy) c = pha(c, s.vy === 2 ? '#17141a' : '#ffffff', s.vy === 2 ? .32 : .4); if (v < -.05 && v > -.4 && t > .12 && t < .85 && x % 7 < 4 && y === -Math.round(a * .3)) c = pha(c, '#ffffff', .35);
      if (s.van === 'loc') { const q = (x + Math.abs(y) * 1.2) % 8; if (q < 3 && v < .55 && t > .22) c = pha(s.lg, '#000000', .25); if (v > .4 && (x * 3 + y) % 5 === 0) c = s.c; } if (s.van === 'ran' && (x * 1 + y * .8 + 40) % 6 < 2 && t > .2) c = pha(s.lg, '#000000', .12); if (s.van === 'dung' && x % 6 < 2 && t > .24 && v < .6) c = pha(c, s.lg, .55); if (s.van === 'soc' && t > .22 && (Math.abs(v + .3) < .14 || Math.abs(v - .2) < .12)) c = pha(s.lg, '#000000', .1); if (s.van === 'ke' && t > .14 && Math.abs(v) < .16) c = '#33404a';
      g.d(x0 + x, y0 + y, c); } }
  if (s.cham) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) g.d(X(.93) + i, y0 - 1 + j, '#22221c');
  // nắp mang, miệng, mắt, vây ngực, râu
  const gt = s.dau ? .32 : .23; for (let y = -Math.round(up(gt) * .55); y <= dn(gt) * .7; y++) g.d(X(gt) + (1 - (y / (s.h * .4)) ** 2) * 1.6, y0 + y, pha(s.lg, s.c, .25)); g.ke(X(0), y0 + 1.4, X(s.dau || s.van === 'loc' ? .1 : .07), y0 + 2, pha(s.lg, '#000000', .35));
  { const ex = Math.round(X(s.dau ? .15 : .115)), ey = Math.round(s.mat ? y0 + 2 : y0 - up(.13) * .35); g.d(ex, ey, '#fff8e0'); g.d(ex + 1, ey, '#141218'); g.d(ex, ey + 1, '#141218'); g.d(ex + 1, ey + 1, '#141218'); if (s.h > 14) { g.d(ex + 2, ey, '#141218'); g.d(ex + 2, ey + 1, pha(s.c, '#000000', .3)); } }
  g.mang([[X(gt + .02), y0 + dn(.3) * .3], [X(gt + .17), y0 + dn(.3) * .55], [X(gt + .14), y0 + dn(.3) * .95], [X(gt + .03), y0 + dn(.3) * .62]], F2);
  for (let i = 0; i < (s.rau || 0); i++) { const k = i % 2 ? 1 : -1, d = 5 + i * 2; g.ke(X(.03), y0 + 1 + k, X(.03) - d * .7, y0 + 1 + k * (2 + i * 1.6), s.lg); }
  return g.xong();
}
const DAC = {
  heo() { // cá heo nước ngọt: đầu tròn, mỏm ngắn, vây lưng nhỏ
    const g = giay(), L = '#5f7f94', S = '#8fb0c2', B = '#e6eef0'; g.mang([[52, 14], [60, 13], [69, 6], [68, 15], [70, 25], [60, 19], [52, 20]], (x, y) => y < 13 ? L : S); g.mang([[33, 9], [38, 4], [42, 5], [42, 10]], L);
    g.mang([[4, 17], [6, 11], [11, 8], [20, 7], [34, 7.6], [46, 10.5], [56, 14.4], [56, 18.6], [46, 23], [32, 26.6], [18, 27], [9, 24], [4, 21]], (x, y) => { const v = y - (x < 30 ? 8 : 8 + (x - 30) * .26); return v < 3.4 ? L : v < 9.5 ? S : v < 11 ? pha(S, B, .5) : B; }); g.mang([[20, 21], [29, 24], [30, 32], [24, 30]], L);
    g.ke(4, 19, 12, 20, '#3f5868'); g.ke(12, 20, 14, 18, '#3f5868'); g.ke(15, 14, 16, 14, '#141218'); g.d(16, 13, '#141218'); g.d(15, 13, '#ffffff'); g.ke(14, 9, 30, 9, pha(S, '#ffffff', .4)); g.d(18, 7, '#33495a'); return g.xong(); },
  sau() { // cá sấu năm chân: ba chân phía ngoài, hai chân phía trong
    const g = giay(), L = '#3f5a34', S = '#6a8a48', B = '#d8cf8e', D = '#2f4428'; const chan = (x, c, k) => { g.mang([[x, 20], [x + 6, 20], [x + 5 + k, 26], [x + 5 + k, 29], [x + 1 + k, 29], [x + 1 + k, 26]], c); for (let i = 0; i < 3; i++) g.d(x - 1 + k + i * 2, 30, '#efe6c0'); }; chan(28, D, 0); chan(40, D, 0);
    g.mang([[48, 14], [58, 14], [66, 10], [71, 4], [70, 11], [66, 17], [57, 21], [48, 22]], (x, y) => y < 15 - (x - 48) * .28 + 1 ? L : S); g.mang([[22, 13], [30, 11], [44, 11], [52, 14], [52, 21], [44, 24], [30, 24], [22, 22]], (x, y) => y < 14 ? L : y < 20 ? ((x + (y & 1) * 2) % 4 === 0 ? L : S) : B);
    g.mang([[1, 16], [10, 14.5], [15, 11], [20, 10], [25, 12], [25, 21], [16, 21], [1, 19]], (x, y) => y < 14 ? L : S); g.mang([[2, 20], [16, 21], [24, 21], [22, 24], [8, 23]], B); for (let i = 0; i < 7; i++) { g.d(3 + i * 2, 20, '#ffffff'); if (i % 2) g.d(3 + i * 2, 21, '#ffffff'); } g.d(2, 15, D); g.ke(17, 11, 19, 11, '#ffe04a'); g.d(18, 11, '#141218'); g.d(18, 12, '#ffe04a'); g.ke(15, 10, 20, 9, D);
    for (let i = 0; i < 10; i++) { const x = 25 + i * 4, y = x < 46 ? 11 : x < 58 ? 14 : 14 - (x - 58) * .6; g.d(x, y - 1, D); g.d(x + 1, y - 1, D); g.d(x, y - 2, D); } chan(22, S, 0); chan(34, S, 0); chan(46, S, 0); return g.xong(); },
  rong() { // thuồng luồng: thân rắn uốn khúc, mào đỏ, vây lưng, đầu có sừng
    const g = giay(), L = '#1f5a5a', S = '#2f9a8a', B = '#e8e0a0', R = '#d8412f', N = 150, P = Array.from({ length: N }, (_, i) => { const t = i / (N - 1); return [14 + t * 53, 18 + Math.sin(t * 9.6 + .5) * (8 - t * 2.6), 4.4 * (1 - t) ** .55 + .5]; });
    for (let i = N - 1; i >= 0; i--) { const [x, y, r] = P[i]; if (i % 7 < 3 && i > 6 && i < N - 14) { for (let j = 0; j < 3; j++) g.d(x + (j ? .6 : 0), y - r - 1 - j, j > 1 ? '#ff7a4a' : R); } } for (let i = N - 1; i >= 0; i--) { const [x, y, r] = P[i]; for (let q = -Math.round(r); q <= Math.round(r); q++) g.d(x, y + q, q < -r * .45 ? L : q > r * .45 ? B : (Math.round(x) + (q & 1) * 2) % 4 === 0 ? L : S); }
    g.mang([[64, 14], [70, 8], [69, 15], [71, 21], [64, 19]], R); g.mang([[3, 21], [5, 16], [11, 12], [19, 13], [20, 23], [12, 26], [5, 25]], (x, y) => y < 17 ? L : y < 22 ? S : B); g.ke(3, 22, 11, 22, '#7a1712'); for (const x of [4, 6, 8]) g.d(x, 23, '#ffffff'); g.ke(13, 12, 18, 5, '#f0d890', 1); g.ke(17, 12, 23, 7, '#f0d890', 1); g.ke(11, 16, 13, 16, '#ffe04a', 1); g.d(12, 17, '#141218'); g.d(12, 16, '#141218'); g.ke(4, 24, 1, 29, R); g.ke(7, 26, 5, 32, R); g.mang([[19, 14], [26, 11], [24, 17], [27, 22], [19, 23]], R); g.d(4, 18, '#0f3030'); return g.xong(); },
};
export function hinhCa(id) { if (!kho.has(id)) { const v = LOAI[id].ve; kho.set(id, typeof v === 'string' ? DAC[v]() : veCa(v)); } return kho.get(id); }
export function theCa(id, toi) { // bản sao để đặt vào bảng; toi: chưa câu được thì chỉ thấy bóng
  const s = hinhCa(id), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; c.className = 'cahinh'; g.drawImage(s, 0, 0); if (toi) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#5a4b60'; g.fillRect(0, 0, W, H); } return c;
}
