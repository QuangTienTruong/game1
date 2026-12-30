// Không khí Tết Đinh Mùi 2027: cổng chào, đèn lồng, chợ hoa, linh vật dê, chậu mai trước nhà, múa lân, pháo hoa.
import * as THREE from '../vendor/three.module.min.js';
import { Builder, M, bongMai } from './geo.js';
import { segs, pos, kind, hitAt, addPost, addBox, onBridge, deckAt } from './net.js';
import { sign, quad, paint, FONT, rr as R, pick, spots, labels } from './city.js';
import { lantern } from './landmarks.js';
import { WalkView } from './actors.js';
import { TOCAM } from './render.js';
import * as SP from './spans.js';
import { TET } from './mua.js';
export { TET };

const NHE = matchMedia('(pointer:coarse)').matches ? .6 : .85; // điện thoại vẽ ít bông hơn cho nhẹ máy
const RED = '#c9241b', GOLD = '#ffd24a', MAI = ['#ffcf2e', '#ffe05a', '#f5b81e'], DAO = ['#f4a3bb', '#e8809f', '#f9c2d0'];
export const SAN = { x: 250.3, z: -1071.3 }, LAN = { x: 240.5, z: -1064.5 }; // linh vật dê và chỗ múa lân ở quảng trường

/* ---------- chậu hoa ---------- */
const chau = (b, x, z, k, c) => { b.cyl(x, 0, z, .3 * k, .42 * k, c, M.GLOSS, 1.25, 12); b.cyl(x, .4 * k, z, .4 * k, .07 * k, c, M.GLOSS, 1, 12); b.cyl(x, .44 * k, z, .34 * k, .04 * k, '#4a3626', 0, 1, 10); b.box(x, .16 * k, z + .33 * k, .2 * k, .2 * k, .03, GOLD, 0, -.15); };
export function cay(b, x, z, k = 1, t = 'mai') { // cây mai, đào, quất trong chậu
  chau(b, x, z, k, pick(['#b5391f', '#8a4a2a', '#2f5f8c', '#c98a2a'])); const C = t === 'dao' ? DAO : MAI, br = '#5a4334', y0 = .45 * k;
  if (t === 'quat') { const n1 = Math.round(40 * NHE), n2 = Math.round(32 * NHE); for (let i = 0; i < n1; i++) { const u = i / n1, a = i * 2.4, r = (.52 - u * .38) * k; b.blob(x + Math.cos(a) * r, y0 + (.25 + u * 1.25) * k, z + Math.sin(a) * r, .17 * k, .14 * k, .17 * k, pick(['#3f7a2e', '#4f8f38', '#2f6426']), M.LEAF); } for (let i = 0; i < n2; i++) { const u = (i + .5) / n2, a = i * 2.4 + .7, r = (.62 - u * .42) * k; b.nu(x + Math.cos(a) * r, y0 + (.2 + u * 1.22) * k, z + Math.sin(a) * r, .07 * k, pick(['#f28a1c', '#ffa62e', '#e8741a'])); } return; }
  if (t === 'cuc') { const n1 = Math.round(38 * NHE); for (let i = 0; i < n1; i++) { const a = i * 2.4, r = Math.sqrt(i / n1) * .56 * k; b.nu(x + Math.cos(a) * r, y0 + (.34 - (r / k) ** 2 * .7) * k, z + Math.sin(a) * r, .125 * k, i % 7 === 6 ? '#5f8f34' : pick(['#ffcf2e', '#f5b81e', '#ffdf6a']), 0, .09 * k); } return; }
  b.limb(x, y0, z, x + .08 * k, y0 + .7 * k, z, .07 * k, .055 * k, br, M.BARK); for (let i = 0; i < 7; i++) { const a = i * 2.4, h = (.45 + (i % 4) * .2) * k, X = x + Math.cos(a) * .62 * k * (1 - i * .07), Z = z + Math.sin(a) * .62 * k * (1 - i * .07), Y = y0 + h + .55 * k; b.limb(x + .06 * k, y0 + h, z, X, Y, Z, .035 * k, .02 * k, br, M.BARK); const m = Math.round(9 * NHE); for (let j = 0; j < m; j++) { const q = R() * 6.28, d = R() * .3 * k; b.nu(X + Math.cos(q) * d, Y + (R() - .4) * .34 * k, Z + Math.sin(q) * d, .108 * k, j === m - 1 ? '#7fae3f' : pick(C)); } } b.blob(x + .1 * k, y0 + 1.5 * k, z, .2 * k, .16 * k, .2 * k, pick(C)); if (R() < .5) for (const e of [-1, 1]) b.box(x + e * .4 * k, y0 + .75 * k, z + .1, .05, .17, .02, RED);
}
const dau = (b, x, y, z, k = 1) => { b.box(x, y, z, .34 * k, .34 * k, .03, RED, 0, 0, Math.PI / 4); b.box(x, y, z + .02, .22 * k, .22 * k, .02, GOLD, 0, 0, Math.PI / 4); };

/* ---------- trang trí gắn vào vật có sẵn trên phố ---------- */
export function treoCay(b, it, H, r) { const n = 3; for (let i = 0; i < n; i++) { const a = i * 2.1 + it.x, y = H - .5 - (i % 2) * .45, X = it.x + Math.cos(a) * r, Z = it.z + Math.sin(a) * r; b.box(X, y + .3, Z, .02, .9, .02, '#2a1a16'); lantern(b, X, y, Z, .85, i === 1 ? '#ffb52e' : '#e2321f'); } }
export function treoDen(b, h, z0) { // phướn đỏ và lồng đèn trên cột đèn; b đang ở hệ tọa độ của cột
  b.box(.36, h - 1.75, z0, .56, 1.7, .03, RED); b.box(.36, h - .05, z0, .66, .05, .05, '#7c7f88'); b.box(.36, h - 1.82, z0, .56, .08, .035, GOLD); bongMai(b, .36, h - .62, z0, .25); bongMai(b, .36, h - 1.3, z0, .15); lantern(b, -.4, h - .55, z0, 1.05); b.box(-.22, h - .05, z0, .5, .05, .05, '#7c7f88');
}
// các món nhỏ dùng chung cho mặt tiền
const MAUDEN = ['#ff5a3c', '#ffd24a', '#6fe08a', '#ff8ac0', '#7ac8ff'], CHUC = [['AN KHANG', 'THỊNH VƯỢNG'], ['VẠN SỰ', 'NHƯ Ý'], ['TẤN TÀI', 'TẤN LỘC'], ['XUÂN AN', 'KHANG'], ['PHÚC LỘC', 'ĐẦY NHÀ']];
const denNho = (b, x, y, z, k = 1, c = '#e2321f') => { b.nu(x, y, z, .21 * k, c, M.LED, .2 * k); b.box(x, y + .15 * k, z, .19 * k, .06 * k, .19 * k, GOLD); b.box(x, y - .4 * k, z, .06 * k, .24 * k, .06 * k, GOLD); };
const dayDen = (b, x0, x1, y, z, k = .8, buoc = 1.1, vong = 0) => { const n = Math.max(2, Math.round((x1 - x0) / buoc)); b.box((x0 + x1) / 2, y + .28 * k, z, x1 - x0, .03, .03, '#5a1a14'); for (let i = 0; i < n; i++) { const t = (i + .5) / n; denNho(b, x0 + (x1 - x0) * t, y - vong * 4 * t * (1 - t), z, k, i % 2 ? '#ffb52e' : '#e2321f'); } };
const vongHoa = (b, x0, x1, y, z, C, buoc = .27) => { const n = Math.round((x1 - x0) / buoc); for (let i = 0; i < n; i++) b.nu(x0 + (i + .5) * (x1 - x0) / n, y + (i % 2) * .07, z + (i % 3) * .04, .13 + (i % 3) * .02, i % 4 === 3 ? '#6f9f3a' : pick(C)); }; // dải hoa vắt trên bảng hiệu
const nhay = (b, x0, z0, x1, z1, y, s = 0) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / (NHE < .7 ? 1.05 : .62)); for (let i = 0; i < n; i++) { const t = (i + .5) / n; b.nu(x0 + (x1 - x0) * t, y - (i % 2) * .09, z0 + (z1 - z0) * t, .075, MAUDEN[(i + s) % 5], M.LED); } }; // đèn nháy
const co5 = (b, x0, x1, y, z, vong = .35) => { const n = Math.round((x1 - x0) / .42), Y = t => y - vong * 4 * t * (1 - t); for (let i = 0; i < n; i++) { const t = (i + .5) / n; b.box(x0 + (x1 - x0) * t, Y(t) - .26, z, .24, .24, .025, i % 3 === 1 ? GOLD : i % 6 === 2 ? '#2f9a5f' : '#d8261c', 0, 0, 0, .785); } b.tube(x0, y, z, (x0 + x1) / 2, Y(.5), z, .02, '#5a1a14', 0, 1, 3); b.tube((x0 + x1) / 2, Y(.5), z, x1, y, z, .02, '#5a1a14', 0, 1, 3); }; // dây cờ
const cauDoi = (b, x, y, z, i, e) => { const t = CHUC[i % CHUC.length][e].split(' '); b.box(x, y - .06, z - .03, .62, 2.02, .05, GOLD); quad(b, paint(.52, 1.9, (c, W, H) => { c.fillStyle = '#c4231c'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffe27a'; c.fillRect(0, 0, W, 2); c.fillRect(0, H - 2, W, 2); c.textAlign = 'center'; c.textBaseline = 'middle'; t.forEach((w, k) => { let f = 15; c.font = `800 ${f}px ${FONT}`; const m = c.measureText(w).width; if (m > W * .92) c.font = `800 ${f * W * .92 / m}px ${FONT}`; c.fillText(w, W / 2, H * (k + .5) / t.length); }); }, 40, 'doi' + i % CHUC.length + e), x, y, z, .52, 1.9); }; // câu đối đỏ hai bên cửa
const coTo = (b, x, y, z, k = 1) => { b.rod(x, y, z, x + .15, y + 1.5 * k, z + .95 * k, .03, .025, '#d8d2c4'); b.box(x + .15, y + .72 * k, z + .95 * k, .04, .72 * k, 1.05 * k, '#d8261c', M.CLOTH, .1); b.box(x + .175, y + .95 * k, z + .95 * k, .02, .28 * k, .28 * k, GOLD); };
// mặt tiền nhà ngày Tết: chậu hoa, câu đối, lồng đèn, dải hoa, dây cờ, đèn nháy; b đang ở hệ tọa độ của nhà
export function truocNha(b, w, plain, fl = 2, d = 8, thap = 0) {
  const v = R(), C = R() < .6 ? MAI : DAO, e = w / 2 - .5, t = pick(['mai', 'mai', 'quat', 'dao', 'cuc']), H0 = thap ? 4.6 : plain ? 3.4 : 3.6, F = thap ? 3 : plain ? 3 : 3.1, H = plain && !thap ? .4 + fl * 3 : H0 + (fl - 1) * F, i0 = Math.floor(R() * 5);
  if (!thap) { nhay(b, -w / 2, -d - .05, w / 2, -d - .05, H - .14, i0); for (const s of [-1, 1]) nhay(b, s * (w / 2 + .05), -d, s * (w / 2 + .05), 0, H - .14, i0 + 2); nhay(b, -w / 2, .1, w / 2, .1, H - .14, i0 + 1); }
  if (plain && !thap) { // nhà trong hẻm: gọn hơn
    if (v < .55) for (const s of [-1, 1]) cay(b, s * e, 1.5, .78, t); else cay(b, e, 1.5, .95, t); for (const s of [-1, 1]) denNho(b, s * (w * .48 - .3), 2.42, 1.08, 1.15); dayDen(b, -w * .3, w * .4, 2.45, 1.12, .7, .95); vongHoa(b, -w * .46, w * .46, 2.98, 1.16, C); for (const s of [0, 1]) if (w > 5.5) cauDoi(b, -w * .26 + (s ? .98 : -.98), .42, .12, i0, s); if (v > .35) coTo(b, w / 2 - .12, 3, .4); return;
  }
  if (v < .72) for (const s of [-1, 1]) cay(b, s * e, 1.25, .82, t); else for (const s of [-1, 1]) cay(b, s * e, 1.25, .95, s > 0 ? 'mai' : 'cuc');
  for (const s of [0, 1]) cauDoi(b, (s ? 1 : -1) * (w / 2 - .5), .42, .22, i0, s); const y1 = thap ? 3.05 : 2.24, z1 = thap ? 2.1 : .86;
  dayDen(b, -w / 2 + .3, w / 2 - .3, y1, z1, .82, 1.02); vongHoa(b, -w / 2 + .1, w / 2 - .1, thap ? 4.66 : 3.72, thap ? 2.1 : .36, C); for (const s of [-1, 1]) dau(b, s * (w / 2 - .3), thap ? 4.2 : 3.0, thap ? 2.24 : .4, 1.15);
  if (thap) { nhay(b, -w / 2 + .3, .5, w / 2 - .3, .5, H + .8, i0); return; }
  if (fl > 1) { const z2 = 1.12, y2 = H0 + F - .22; if (v < .5) co5(b, -w / 2 + .15, w / 2 - .15, y2, z2); else dayDen(b, -w / 2 + .3, w / 2 - .3, y2 - .1, z2, .85, 1.15, .3); if (i0 % 2 && w > 4.6) { b.box(0, H0 + 1.0, z2 - .02, 3.9, .66, .05, GOLD); sign(b, i0 > 2 ? 'CHÚC MỪNG NĂM MỚI' : 'XUÂN ĐINH MÙI 2027', 0, H0 + 1.05, z2 + .02, 3.8, .56, RED, '#ffe27a'); } }
  coTo(b, w / 2 - .1, 2.9, .1, 1.1); if (fl > 2) co5(b, -w / 2 + .15, w / 2 - .15, H - .2, 1.12, .3);
}
// sân thượng: chậu mai, cờ, dây lồng đèn giăng chéo, thấy được từ mọi phía
export function santhuong(b, w, h, d) { cay(b, w * .38, -.75, .8, 'mai'); const p = [[-w / 2 + .15, -.15], [w / 2 - .15, -d + .2]]; for (const [x, z] of p) b.box(x, 0, z, .07, 2.4, .07, '#b9281e'); const [a, c] = p; let q = null; for (let i = 0; i <= 8; i++) { const t = i / 8, x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t, y = 2.4 - 1.6 * t * (1 - t); if (q) b.tube(...q, x, y, z, .02, '#5a1a14', 0, 1, 3); q = [x, y, z]; if (i && i < 8) denNho(b, x, y - .28, z, .85, i % 2 ? '#e2321f' : '#ffb52e'); } }
// quán lớn, chợ, trường, cơ quan: b ở hệ tọa độ của ranh đất, mép đường là z = 0
export function trangTri(b, it) {
  const w = it.w, x = Math.min(w / 2 - .8, 11); if (it.t === 'house') { truocNha(b, w, false, it.fl || 2, it.d); return; } if (it.t === 'garden') return;
  if (it.t === 'cafe') { const a = (w - 1) / 2; b.push(0, 0, -5); dayDen(b, -a, a, 3.1, 1.25, .9, 1.05); vongHoa(b, -a, a, 4.82, .74, MAI); for (const s of [0, 1]) cauDoi(b, (s ? 1 : -1) * (a - .45), .5, .2, s + 1, s); co5(b, -a, a, 7.3, .5, .4); nhay(b, -a, .5, a, .5, 7.75); b.pop(); }
  if (it.t === 'mall') { b.push(0, 0, -6.4); dayDen(b, -w / 2 + 1.5, w / 2 - 6, 3.55, 1.15, 1.1, 1.5); vongHoa(b, -w / 2 + 1.5, w / 2 - 6, 4.62, .6, DAO, .32); nhay(b, -w / 2 + 1, .7, w / 2 - 6, .7, 14.2); b.pop(); }
  for (const s of [-1, 1]) { cay(b, s * Math.min(x - .6, 5.4), -1.1, 1.5, s > 0 ? 'mai' : 'dao'); b.box(s * x, 0, -.35, .13, 4.4, .13, '#b9281e'); b.nu(s * x, 4.5, -.35, .16, GOLD); b.box(s * x, 2.5, -.33, .5, 1.5, .03, RED); bongMai(b, s * x, 3.55, -.33, .2); bongMai(b, s * x, 2.95, -.33, .13); }
  const n = Math.max(4, Math.round(x * 2 / 1.3)); let q = null; for (let i = 0; i <= n; i++) { const t = i / n, X = -x + 2 * x * t, y = 4.35 - 2.6 * t * (1 - t); if (q) b.tube(...q, X, y, -.35, .022, '#5a1a14', 0, 1, 3); q = [X, y, -.35]; if (i && i < n) denNho(b, X, y - .3, -.35, 1.1, i % 2 ? '#e2321f' : '#ffb52e'); }
}
export const treoXe = b => { for (const s of [-1, 1]) denNho(b, s * .98, 1.5, .5, .72); vongHoa(b, -.85, .85, 1.84, .46, MAI, .2); }; // xe hàng rong
export const treoTram = b => { dayDen(b, -1.6, 1.6, 2.2, .78, .8, .8); vongHoa(b, -1.7, 1.7, 2.7, .7, DAO); }; // nhà chờ xe buýt

/* ---------- đặt chỗ ---------- */
const CHINH = /^(Hùng Vương|Ấp Bắc|Nam Kỳ Khởi Nghĩa|Lý Thường Kiệt|Lê Lợi|Nguyễn Trãi|Trần Hưng Đạo|Thủ Khoa Huân|30 Tháng 4|Lê Thị Hồng Gấm|Đinh Bộ Lĩnh|Rạch Gầm|Lê Đại Hành|Nguyễn Huệ|Trưng Trắc)$/;
export function plan(put) {
  if (!TET) return; const q = {}, seen = [];
  for (const g of segs) { // cổng chào ở đầu các phố chính, dây lồng đèn giữa phố
    if (g.id % 2 || !CHINH.test(g.name)) continue; for (let s = g.cutA + 13, i = g.id % 5; s < g.L - g.cutB - 12; s += 27, i++) {
      pos(g, s, 0, q); const x = q.x, z = q.z, ok = [-1, 1].every(e => { const p = pos(g, s, e * (g.half + .75), {}); return kind(p.x, p.z) === 3 && !hitAt(p.x, p.z, .3) && !deckAt(p.x, p.z); }); if (!ok || onBridge(g, s) || SP.inSpan(g, s) || SP.inSpan(g, s + 6) || SP.inSpan(g, s - 6)) continue;
      const big = seen.every(p => Math.hypot(p[0] - x, p[1] - z) > 150) && s > g.cutA + 16; if (big) seen.push([x, z]); for (const e of [-1, 1]) { const p = pos(g, s, e * (g.half + .75), {}); addPost(p.x, p.z, big ? .3 : .12); }
      put({ k: big ? 'congchao' : 'daylong', x, z, ry: Math.atan2(q.dx, q.dz) + (q.dx + q.dz > 0 ? 0 : Math.PI), h: g.half + .75, n: i }); }
  }
  put({ k: 'linhvat', ...SAN }); addBox(SAN.x, SAN.z, 8.6, 3.6, Math.PI / 4);
  // chợ hoa xuân trên dải cỏ ven sông đường 30 Tháng 4
  const bo = x => { let z = 60; while (z < 100 && kind(x, z) !== 2) z += .5; return z; }; let n = 0, first = null;
  for (let x = 44; x < 160; x += 6.2) for (const k of [3.2, 6.6]) { const z = bo(x) - k; if (kind(x, z) === 3 && k > 4 || [[0, 0], [2.4, 0], [-2.4, 0]].some(([a, c]) => hitAt(x + a, z + c, .8) || kind(x + a, z + c) === 1 || kind(x + a, z + c) === 2)) continue; put({ k: 'luonghoa', x, z, t: ['mai', 'cuc', 'dao', 'quat', 'mai', 'cuc'][n++ % 6], n }); addBox(x, z, 5, 1.6, 0); first ||= [x, z]; }
  if (n) { const mid = 118, z = bo(mid) - 9.6; for (const e of [-1, 1]) addPost(mid + e * 3.4, z, .25); put({ k: 'conghoa', x: mid, z }); labels.push({ name: 'Chợ hoa xuân', x: mid, z: z + 3, t: 'market' }); }
}
export const DRAWS = {
  daylong(b, it) { // dây lồng đèn và cờ đuôi nheo chăng ngang đường
    b.push(it.x, 0, it.z, it.ry); for (const e of [-1, 1]) { b.cyl(e * it.h, .1, 0, .07, 6.9, '#b9281e', 0, .8, 8); b.blob(e * it.h, 7.1, 0, .14, .14, .14, GOLD); } const n = Math.round(it.h * 2 / 1.5), y = t => 6.9 - 4 * 1.1 * t * (1 - t); for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n, m = (a + c) / 2, X = t => (t * 2 - 1) * it.h; b.tube(X(a), y(a), 0, X(c), y(c), 0, .022, '#2a1a16', M.SOLID, 1, 3); if (i % 2 === it.n % 2) lantern(b, X(m), y(m) - .5, 0, 1.15, i % 4 < 2 ? '#e2321f' : '#ffb52e'); else for (const d of [-.3, .3]) b.box(X(m) + d, y(m) - .42, 0, .32, .4, .02, pick(['#d8261c', GOLD, '#2f9a5f', '#e76a9c']), M.CLOTH, 0, 0, .785); } b.pop(); },
  congchao(b, it) { // cổng chào bắc ngang đường
    b.push(it.x, 0, it.z, it.ry); const h = it.h; for (const e of [-1, 1]) { b.rbox(e * h, .1, 0, .75, 6.6, .75, .05, RED, M.FLOOD); for (let i = 0; i < 5; i++) b.box(e * h, 1 + i * 1.2, 0, .8, .09, .8, GOLD); b.rbox(e * h, .1, 0, 1.1, .5, 1.1, .05, '#e8dcc0', M.STONE); lantern(b, e * (h - .95), 5.1, 0, 1.6); b.blob(e * h, 7.0, 0, .34, .34, .34, GOLD); }
    b.box(0, 5.75, 0, h * 2, .16, .5, GOLD); b.box(0, 5.9, 0, h * 2 - .5, 1.35, .3, RED, M.FLOOD); b.box(0, 7.25, 0, h * 2, .14, .5, GOLD); const w = Math.min(h * 2 - 1.4, 12); for (const f of [0, Math.PI]) { b.push(0, 0, 0, f); sign(b, it.n % 2 ? 'MỪNG XUÂN ĐINH MÙI 2027' : 'CHÚC MỪNG NĂM MỚI 2027', 0, 5.98, .17, w, 1.18, RED, '#ffe27a'); b.pop(); }
    for (let i = 0; i < 7; i++) { const x = (i - 3) * h * .27; b.box(x, 7.39, 0, .5 - Math.abs(i - 3) * .07, .8 - Math.abs(i - 3) * .15, .08, i % 2 ? '#e2452b' : GOLD, 0, 0, .785); if (i % 2) lantern(b, x, 5.2, 0, .9); }
    for (const e of [-1, 1]) for (let i = 0; i < 12; i++) b.blob(e * (h - .1) + Math.cos(i * 1.7) * .55, .7 + (i % 4) * .2, Math.sin(i * 1.7) * .55, .16, .13, .16, i % 4 ? pick(MAI) : '#5f8f34'); b.pop(); },
  luonghoa(b, it) { // một luống chậu hoa bán Tết, giàn tre và bảng giá
    b.push(it.x, .15, it.z); b.flat(-2.6, -.95, 2.6, .95, .02, '#b9a07a', M.PLAIN); const L = it.t === 'cuc' ? 5 : 4; for (let r = 0; r < 2; r++) for (let i = 0; i < L; i++) cay(b, (i - (L - 1) / 2) * 5 / L + (r ? .18 : -.1), r * 1.05 - .55, it.t === 'cuc' ? 1.05 : .95 + R() * .25, it.t); if (it.n % 2) { for (const e of [-1, 1]) b.cyl(e * 2.55, 0, -.9, .05, 2.6, '#c9a45a', M.WOOD, 1, 6); b.box(0, 2.5, -.9, 5.3, .06, .06, '#c9a45a', M.WOOD); for (let i = 0; i < 4; i++) lantern(b, -1.8 + i * 1.2, 2.15, -.9, .7, i % 2 ? '#ffb52e' : '#e2321f'); } else sign(b, { mai: 'MAI VÀNG', cuc: 'CÚC MÂM XÔI', dao: 'HOA ĐÀO', quat: 'QUẤT KIỂNG' }[it.t], 0, .2, 1.0, 2.2, .46, '#8c2f1c', '#ffe9b0'); b.pop(); },
  conghoa(b, it) { b.push(it.x, .15, it.z, Math.PI / 10); for (const e of [-1, 1]) { b.rbox(e * 3.4, 0, 0, .5, 4, .5, .05, RED); for (let i = 0; i < 16; i++) b.blob(e * 3.4 + Math.cos(i * 2.4) * .42, .3 + i * .24, Math.sin(i * 2.4) * .42, .2, .17, .2, i % 3 ? pick(MAI) : pick(DAO)); lantern(b, e * 2.4, 3.1, 0, 1.2); } b.box(0, 3.9, 0, 7.6, 1.1, .28, RED); b.box(0, 5, 0, 7.8, .12, .45, GOLD); b.box(0, 3.84, 0, 7.8, .1, .45, GOLD); sign(b, 'CHỢ HOA XUÂN', 0, 3.96, .16, 6.8, .98, RED, '#ffe27a'); for (let i = 0; i < 14; i++) b.blob(-3.5 + i * .54, 5.2 + (i % 2) * .14, 0, .24, .2, .24, i % 2 ? pick(DAO) : pick(MAI)); b.pop(); },
  linhvat(b, it) { // đại cảnh linh vật dê: dê bố, dê mẹ, dê con trên bệ hoa
    b.push(it.x, .15, it.z, Math.PI / 4); b.rbox(0, 0, 0, 8.6, .75, 3.6, .08, '#e8dcc0', M.FLOOD); b.box(0, .74, 0, 8.8, .1, 3.8, RED); sign(b, 'XUÂN ĐINH MÙI 2027', 0, .1, 1.83, 6.4, .58, RED, '#ffe27a'); for (let i = 0; i < 90; i++) { const u = (i % 30) / 29 * 8.2 - 4.1, r = Math.floor(i / 30); b.blob(u, .92, 1.62 - r * .22, .15, .13, .13, r === 1 ? pick(DAO) : pick(MAI), M.FLOWER); }
    const de = (x, z, k, W, H, f) => { b.push(x, .84, z, f); b.mat.scale(new THREE.Vector3(k, k, k)); const D = '#c98a1c'; for (const u of [-.55, .5]) for (const v of [-.26, .26]) { b.limb(u, .95, v, u + (u > 0 ? .06 : -.04), .1, v, .13, .09, W); b.rbox(u + (u > 0 ? .08 : -.02), 0, v, .22, .16, .2, .04, '#4a3626'); } b.blob(0, 1.25, 0, .88, .5, .46, W, M.FLOOD, true); for (let i = 0; i < 26; i++) { const a = i * 2.4, t = i / 26 * 1.5 - .75; b.blob(t, 1.28 + Math.sin(a) * .36, Math.cos(a) * .36, .2, .18, .18, i % 3 ? W : '#ffffff', M.FLOOD); } b.limb(.62, 1.4, 0, .98, 2.05, 0, .3, .22, W); b.blob(1.12, 2.2, 0, .32, .27, .24, W, M.FLOOD, true); b.rbox(1.42, 1.98, 0, .34, .26, .3, .08, '#f3dcc0'); b.box(1.6, 2.1, 0, .05, .08, .16, '#7a4a3a'); for (const s of [-1, 1]) { b.box(1.24, 2.26, s * .23, .1, .1, .04, '#17171c'); b.blob(.98, 2.24, s * .36, .1, .08, .2, W); let p = [1.02, 2.4, s * .12]; for (let i = 1; i < 9; i++) { const a = i * .42, n = [1.02 - Math.sin(a) * .52, 2.4 + (1 - Math.cos(a)) * .34 - .02 * i * i * .4 + .12, s * (.12 + i * .045)]; b.limb(...p, ...n, .1 - i * .008, .092 - i * .008, H); p = n; } } for (let i = 0; i < 4; i++) b.limb(1.4, 1.98, (i - 1.5) * .05, 1.34, 1.6, (i - 1.5) * .02, .05, .015, '#ffffff'); b.limb(-.85, 1.4, 0, -1.08, 1.62, 0, .13, .06, W); b.tube(.66, 1.52, 0, .8, 1.72, 0, .34, RED, 0, .92, 14); b.blob(.98, 1.4, 0, .13, .14, .13, GOLD, M.GLOSS, true); b.pop(); };
    de(-1.55, -.1, 1.28, '#fdf6e6', '#c98a1c', -.35); de(1.75, -.25, 1.08, '#ffe9c0', '#b5742a', Math.PI + .5); de(.35, .75, .6, '#ffffff', '#d8a53a', -.6); for (const e of [-1, 1]) { b.push(e * 3.75, .84, -.7); cay(b, 0, 0, 1.7, e > 0 ? 'mai' : 'dao'); b.pop(); } b.pop(); },
};

/* ---------- múa lân ---------- */
let gd, gt;
function dauLan() { if (gd) return gd; const b = new Builder(true); b.blob(0, .1, 0, .46, .4, .44, '#e2321f', 0, true); b.box(0, -.16, .34, .66, .12, .3, '#ffffff'); b.box(0, -.3, .3, .6, .1, .3, '#8c1a14'); b.box(0, -.06, .42, .5, .1, .2, GOLD); b.blob(0, .06, .5, .14, .11, .12, '#2f9a5f'); for (const s of [-1, 1]) { b.blob(s * .25, .24, .34, .16, .17, .13, '#ffffff', 0, true); b.blob(s * .25, .24, .45, .08, .09, .06, '#17171c'); b.box(s * .26, .43, .34, .3, .08, .14, '#f4f0e4', 0, 0, s * .3); b.blob(s * .46, .2, -.02, .08, .2, .16, GOLD); for (let i = 0; i < 4; i++) b.blob(s * .46, -.12 + i * .1, .18, .07, .07, .07, i % 2 ? '#ffffff' : GOLD); } b.limb(0, .42, .1, 0, .78, .02, .08, .04, GOLD); b.blob(0, .8, .02, .08, .08, .08, '#e2321f', M.LAMP); for (let i = 0; i < 9; i++) b.blob((i - 4) * .1, .46 - Math.abs(i - 4) * .04, -.16, .1, .1, .1, i % 2 ? '#ffffff' : GOLD); return gd = b.build(); }
function thanLan() { if (gt) return gt; const b = new Builder(true); for (let i = 0; i < 9; i++) { const z = -i * .17, y = Math.sin(i / 8 * Math.PI) * .1; b.tube(0, .02 + y, z, 0, .02 + y, z - .18, .42 - i * .012, i % 2 ? GOLD : '#e2321f', 0, 1, 12); for (const s of [-1, 1]) b.blob(s * .4, -.18 + y, z - .09, .07, .1, .1, '#ffffff'); b.blob(0, .44 + y, z - .09, .08, .1, .08, i % 2 ? '#2f9a5f' : '#ffffff'); } b.limb(0, .1, -1.55, 0, .55, -1.85, .09, .05, '#e2321f'); b.blob(0, .62, -1.88, .13, .13, .13, '#ffffff'); return gt = b.build(); }
export class Lan { // hai con lân, một người đánh trống; chỉ chạy khi người chơi ở gần
  constructor(scene, mat) { this.on = false; this.t = 0; this.b = 0; this.sc = scene; const mk = (o, x, z, yaw) => { const w = new WalkView(scene, mat, o); w.x = x; w.z = z; w.yaw0 = yaw; w.g.visible = false; return w; }; const D = c => ({ shirt: c, pants: c, sleeve: true, hs: 'short', shoes: '#26262c' });
    this.L = [0, 1].map(i => { const h = new THREE.Mesh(dauLan(), mat), t = new THREE.Mesh(thanLan(), mat); h.scale.setScalar(1.2); t.scale.setScalar(1.15); h.castShadow = t.castShadow = true; h.visible = t.visible = false; scene.add(h, t); return { h, t, a: mk(D('#e2321f'), 0, 0, 0), c: mk(D('#e8b13a'), 0, 0, 0), f: i * Math.PI }; });
    const g = new Builder(true); g.cyl(0, .45, 0, .5, .72, '#b9281e', M.GLOSS, 1, 16); g.cyl(0, 1.16, 0, .52, .05, '#f3e6c8', 0, 1, 16); for (const y of [.5, 1.08]) g.cyl(0, y, 0, .53, .06, GOLD, 0, 1, 16); for (let i = 0; i < 4; i++) { const a = i * 1.57 + .78; g.limb(Math.cos(a) * .45, .5, Math.sin(a) * .45, Math.cos(a) * .6, 0, Math.sin(a) * .6, .05, .05, '#5a3420'); } this.d = new THREE.Mesh(g.build(), mat); this.d.position.set(LAN.x - 6, .15, LAN.z - 4.4); this.d.castShadow = true; this.d.visible = false; scene.add(this.d); this.m = mk({ ...D('#c9241b'), scarf: '#ffd24a' }, LAN.x - 6.5, LAN.z - 5, Math.PI / 4); }
  update(dt, x, z, hour, snd, look) {
    const far = Math.hypot(LAN.x - x, LAN.z - z), on = TET && far < 60 && hour > 7 && hour < 22; if (on !== this.on) { this.on = on; for (const o of [this.d, this.m.g, ...this.L.flatMap(l => [l.h, l.t, l.a.g, l.c.g])]) o.visible = on; } if (!on) return; const T = this.t += dt;
    for (const l of this.L) { const a = T * .55 + l.f, r = 3.4 + Math.sin(T * .37 + l.f) * .8, X = LAN.x + Math.cos(a) * r, Z = LAN.z + Math.sin(a) * r, yaw = -a + Math.sin(T * 1.3) * .35, s = Math.sin(yaw), c = Math.cos(yaw), hop = Math.abs(Math.sin(T * 3.1 + l.f)), up = Math.max(0, Math.sin(T * .7 + l.f * 1.7) - .55) * 1.5; l.a.pose(X, .15 + hop * .1, Z, yaw, 2.4, dt); l.c.pose(X - s * 1.5, .15 + hop * .06, Z - c * 1.5, yaw, 2.4, dt); l.a.life?.('theduc', .9); l.h.position.set(X + s * .22, 1.62 + hop * .16 + up * .6, Z + c * .22); l.h.rotation.set(Math.sin(T * 6.2 + l.f) * .22 - up * .3, yaw + Math.sin(T * 4.1) * .25, Math.sin(T * 3.1) * .18, 'YXZ'); l.t.position.set(X - s * .15, 1.3 + hop * .08 + up * .22, Z - c * .15); l.t.rotation.set(-.08 - up * .28 + Math.sin(T * 5) * .05, yaw + Math.sin(T * 2.6) * .08, 0, 'YXZ'); }
    this.m.pose(this.m.x, .15, this.m.z, Math.PI / 4, 0, dt); const beat = 'x.xxx.x.xxxxx.x.'[Math.floor(T * 6.4) % 16], n = Math.floor(T * 6.4); this.m.life('vay', beat === 'x' ? T : 0); if (n !== this.b) { this.b = n; const v = Math.max(0, 1 - look / 32); if (v > 0) { if (beat === 'x') snd.trong?.(v * (n % 4 ? .6 : 1)); if (n % 8 === 0) snd.chap?.(v * .5); } }
  }
}

/* ---------- pháo hoa đêm: 19 giờ 30 tới 23 giờ ---------- */
export class Phao {
  constructor() { this.t = 2; this.q = []; }
  update(dt, x, z, hour, part, snd, H = 6.6) { // H: nửa chiều cao khung nhìn, để hoa nở ngay trong tầm mắt
    if (!TET) return; const on = hour > 19.5 && hour < 23; this.t -= dt; if (on && this.t < 0) { this.t = Math.random() < .3 ? .5 : 1.6 + Math.random() * 3.2; const f = H / 6.6, a = (Math.random() - .5) * 13 * f; this.q.push({ f, x: x + a - 1.5, z: z - a - 1.5, y: 1, top: (3.6 + Math.random() * 2) * f, c: pick([['#ffd24a', '#fff2c0'], ['#ff5a4a', '#ffd24a'], ['#6fe08a', '#e8ffd0'], ['#ff8ac0', '#ffe0f0'], ['#7ac8ff', '#ffffff']]) }); }
    const X = TOCAM.x * 16, Y = TOCAM.y * 16, Z = TOCAM.z * 16; // kéo về phía máy quay để không bị nhà cây che
    for (const o of this.q) { o.y += dt * 9 * o.f; part.add({ x: o.x + X, y: o.y + Y, z: o.z + Z, s: .1, t: .35, col: '#ffe9b0', lit: 1 }); if (o.y > o.top) { o.done = 1; snd.phao?.(.5 + Math.random() * .5); const n = 64, k = (2.6 + Math.random() * 1.2) * o.f; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.4; part.add({ x: o.x + X, y: o.y + Y, z: o.z + Z, vx: Math.cos(a) * r * k, vy: y * k + .8 * o.f, vz: Math.sin(a) * r * k, g: 1.6 * o.f, s: .15 * Math.sqrt(o.f), grow: -.06 * Math.sqrt(o.f), t: 1.5 + Math.random() * .5, col: o.c[i % 3 ? 0 : 1], lit: 1 }); } } } this.q = this.q.filter(o => !o.done);
  }
}
