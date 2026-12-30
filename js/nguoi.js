// Nhân vật ghép từ hình vẽ: mặc đồ lên từng khúc tay chân, rồi đặt từng khúc theo bộ xương của dáng đang làm.
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, UPV, TOCAM } from './render.js';
import { artMat, nguoiA, nguoiW } from './anh.js';
import { LOP, KHUC } from './nguoi2d.js';

const TW = 256, TH = 192, CODE = { 255: 0, 215: 1, 175: 2, 135: 3, 95: 4 }, TONE = [[247, 199, 157], [226, 170, 112], [178, 118, 74]];
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, L = (r, g, b) => (r * .3 + g * .59 + b * .11) / 255;
const isC = c => typeof c === 'string' && c[0] === '#';
// tô màu theo độ sáng của nét vẽ gốc: nếp gấp và bóng vẫn nguyên
function tone(t, k, out) { const l = L(...t); if (k > 1) { const m = Math.min(.8, (k - 1) * (l < .25 ? .16 : .55)); for (let i = 0; i < 3; i++) out[i] = t[i] + (255 - t[i]) * m; } else { const f = l < .22 ? .35 + .65 * k : k; for (let i = 0; i < 3; i++) out[i] = t[i] * f; } }

/* ---------- chọn món theo ngoại hình ---------- */
function dress(o) {
  const A = [], fem = !!o.fem, body = fem ? 'nuT' : 'namT', long = !(o.shorts || o.skirt), sleeve = !!(o.sleeve || o.coat || o.aodai || o.hood), P = o.pants || '#3b4a68', S = o.shirt || '#e8e2d2';
  const wide = long && (o.aodai || o.lua || (sleeve && o.buttons && !o.collar && fem) || o.non && !o.shorts);
  const top = o.hood ? ['hoodie', S] : o.vest ? ['khoac', S] : o.coat ? ['mo', S, o.under || '#cfd8dc'] : o.dots ? ['plaid', S] : o.under && o.sleeve ? ['mo', S, o.under] : (o.zip || o.stripes) && o.sleeve ? ['khoac', S, null] : sleeve ? ['baba', S] : ['tee', S, isC(o.stripes) ? o.stripes : isC(o.side) ? o.side : isC(o.collar) && o.collar !== S ? o.collar : dim(S, .72)];
  A.push({ k: body, body: true, long, armIn: /baba|khoac|hoodie/.test(top[0]) });
  A.push({ k: o.skirt ? 'vay' : !long ? 'short' : wide ? 'rong' : 'jean', c1: P });
  const sh = o.shoes || (o.non ? '#4a3a2c' : '#3a3c44'), fl = o.flip || o.non || wide; A.push({ k: fl ? 'sandal' : o.boot || (o.shoes === '#5a3a24') ? 'da' : 'giay', c1: sh });
  A.push({ k: top[0], c1: top[1], c2: top[2] });
  const hat = o.helmet ? (o.visor ? ['n_kinh', o.helmet] : o.stripe ? ['n_soc', o.helmet, isC(o.stripe) ? o.stripe : null] : ['n_nua', o.helmet]) : o.non ? ['n_la'] : o.hard ? ['n_cung', isC(o.hard) ? o.hard : '#f0c23c'] : isC(o.cap) ? ['n_trai', o.cap] : o.bucket ? ['n_tai', o.bucket] : o.beanie ? ['n_len', o.beanie] : o.chef ? ['n_len', '#f7f5ee'] : null;
  let hs = { short: 'short', part: 'part', under: 'under', bob: 'bob', long: 'long', pony: 'pony', bun: 'bun', twin: 'bun2', layer: 'bun2', goc: 'nam' }[o.hs] || (o.bun ? 'bun' : o.long ? 'long' : fem ? 'bob' : ['nam', 'short', 'under', 'part'][(S.charCodeAt(2) + P.charCodeAt(3)) % 4]);
  if (hat && /bun|pony/.test(hs)) hs = hat[0] === 'n_la' ? 'bun' : hs === 'pony' ? 'long' : 'nam';
  return { A, top, hat, hs, fem, wide };
}
const dim = (h, k) => '#' + rgb(h).map(v => Math.round(v * k).toString(16).padStart(2, '0')).join('');
/* ---------- vẽ một bộ hoàn chỉnh ra tấm riêng ---------- */
const kho = new Map(); let tuoi = 0;
function sheetOf(o) {
  const key = JSON.stringify(o); let e = kho.get(key); if (e) { e.t = ++tuoi; return e; }
  const D = new Uint8Array(TW * 2 * TH * 4), S = dress(o), sk = TONE[o.skin || 0], q = [0, 0, 0], W = nguoiW;
  const px = (x, y, c, a = 255) => { x |= 0; y |= 0; const i = (y * TW * 2 + x) * 4; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = a; }, on = (x, y) => D[((y | 0) * TW * 2 + (x | 0)) * 4 + 3] > 0;
  const lay = (k, r = {}) => { const p = LOP[k]; if (!p) return; const hd = p.hd, w = hd ? 95 : TW, h = hd ? 90 : TH, c1 = r.c1 && rgb(r.c1), c2 = r.c2 && rgb(r.c2), hr = r.hair, ds = p.skin && L(...p.skin);
    for (let v = 0; v < 2; v++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = ((p.at[1] + y) * W + p.at[0] + v * (hd ? 95 : TW) + x) * 4, a = nguoiA[i + 3]; if (a < 20) continue; const c = CODE[a], R = nguoiA[i], G = nguoiA[i + 1], B = nguoiA[i + 2];
      if (r.body) { if (y < 118) { if (c !== 1 || y > 24) continue; } else if (x < 54) { if (c !== 1 || r.armIn) continue; } else if (x < 104) { if (r.armIn && y < 147) continue; } else if (x < 174) { if (c !== 1 || r.long) continue; } else if (r.long ? true : y > 153) continue; }
      if (c === 1) { for (let n = 0; n < 3; n++) q[n] = [R, G, B][n] * sk[n] / p.skin[n]; if (r.body && o.gloves && x >= 54 && x < 104 && y > 146) tone(rgb(o.gloves), L(R, G, B) / .8, q); }
      else if (c === 2 && hr) tone(hr, L(R, G, B) / (v ? p.hairb : p.hair), q); else if (c === 3 && c1) tone(c1, L(R, G, B) / p.ref, q); else if (c === 4 && c2) tone(c2, L(R, G, B) / (p.ref2 || .8), q); else { q[0] = R; q[1] = G; q[2] = B; }
      px(v * TW + x, y, q);
    } };
  for (const a of S.A) { lay(a.k, a); if (a === S.A[1] && isC(o.pst)) for (const v of [0, 1]) for (let y = 56; y < 118; y++) { let r = 151; while (r > 96 && !on(v * TW + r, y)) r--; if (r > 116) for (const d of [3, 4, 6, 7]) px(v * TW + r - d, y, rgb(o.pst)); } }
  extras(o, S, px, on, D);
  if (S.hat?.[0] === 'n_la') lay('n_las'); const hc = rgb(isC(o.hair) ? o.hair : S.hs === 'part' || S.hs === 'bun2' || S.hs === 'long' || S.hs === 'pony' ? '#4a3024' : '#2b2422');
  lay('h_' + S.hs, { hair: hc });
  if (o.blush || S.fem) for (const [x, y] of [[35, 52], [46, 53]]) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if (on(x + i, y + j)) { const c = rgb(isC(o.blush) ? o.blush : '#f09a88'), n = ((y + j) * TW * 2 + x + i) * 4, k = o.blush ? .5 : .28; for (let m = 0; m < 3; m++) D[n + m] = D[n + m] * (1 - k) + c[m] * k; }
  if (isC(o.eyeC)) for (const x of [34, 35, 36, 44, 45, 46, 47]) px(x, 45, rgb(o.eyeC)); lay(S.fem ? 'f_bob' : 'f_nam', { c1: isC(o.lip) ? o.lip : S.fem ? '#c85a58' : null });
  if (o.beard) for (let y = 53; y < 66; y++) for (let x = 30; x < 50; x++) { const m = o.beard === 'mus' ? y === 58 && x > 34 && x < 43 : o.beard === 'goat' ? y > 60 && x > 34 && x < 42 : y > 57 && !(y > 58 && y < 61 && x > 35 && x < 42); if (m && on(x, y)) { const n = (y * TW * 2 + x) * 4, k = o.beard === 'full' ? .6 : .8; if (D[n] > 90) for (let i = 0; i < 3; i++) D[n + i] = D[n + i] * (1 - k) + hc[i] * k; } }
  if (o.khandong || o.man) khanDong(o, px, on);
  if (o.mask) lay('n_kt', { c1: isC(o.mask) ? o.mask : '#9fc4d8' }); if (o.glasses) lay(o.glasses === 'dark' ? 'n_ram' : 'n_can'); if (S.hat) lay(S.hat[0], { c1: S.hat[1], c2: S.hat[2] });
  // khúc nào chạm mép ô thì chừa một điểm trống để lấy mẫu không dính khúc bên cạnh
  const tex = new THREE.DataTexture(D, TW * 2, TH, THREE.RGBAFormat); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.NoColorSpace; tex.needsUpdate = true;
  e = { m: artMat(tex), tex, fem: S.fem, sk: !!(o.skirt || o.aodai || o.coat), t: ++tuoi, n: 0 }; kho.set(key, e); return e;
}
// món nhỏ vẽ tay thêm: tà áo dài, tạp dề, yếm, balo, khăn, dây chuyền, túi chéo, thẻ tên
function extras(o, S, px, on, D) {
  const K = [20, 16, 20], T = [0, 0, 0], X0 = 96, cx = 28, box = (v, x0, y0, x1, y1, c, only = true, r = 0) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const X = v * TW + X0 + x; if (only && !on(X, y)) continue; if (r && ((x === x0 || x === x1) && (y < y0 + r || y > y1 - r))) continue; const e = y === y0 || y === y1 || x === x0 || x === x1; tone(c, x > x1 - (x1 - x0) * .25 ? .78 : 1, T); px(X, y, e ? K : T); } };
  if (o.aodai || o.coat) { const c = rgb(o.shirt), h = o.coat ? 42 : 92; for (let v = 0; v < 2; v++) for (let y = 0; y < h; y++) { const t = y / h, w = o.coat ? 23 + t * 3 : 21 + t * 6; for (let x = Math.floor(-w); x <= w; x++) { const X = v * TW + 153 + 32 + x; if (o.coat && !v && Math.abs(x + 3) < 4 + t * 3) continue; const e = Math.abs(x) > w - 1.2 || y === h - 1 || (o.coat && !v && Math.abs(Math.abs(x + 3) - 4 - t * 3) < 1); const f = !e && (Math.abs(x + 6 - t * 4) < .6 || Math.abs(x - 9 - t * 3) < .6) && y > 14; tone(c, x > w * .5 ? .8 : f ? .84 : 1, T); px(X, y, e ? K : T); } } }
  if (o.aodai) { // cổ đứng, vạt chéo cài nút, thân liền không túi
    const c = rgb(o.shirt), g = rgb(isC(o.gam) ? o.gam : isC(o.hoa) ? o.hoa : dim(o.shirt, .55)), dk = rgb(dim(o.shirt, .5)); for (const v of [0, 1]) for (let y = v ? 14 : 16; y < 106; y++) for (let x = 3; x < 53; x++) { const X = v * TW + X0 + x; if (!on(X, y) || !on(X - 1, y) || !on(X + 1, y) || y < 44 && (x < 12 || x > 42)) continue; if (!v && y < 22 && Math.abs(x - 24) < 9 - (y - 15)) continue; tone(c, (x > 40 ? .8 : x < 9 ? .9 : 1) * (y > 40 && y < 44 ? .93 : 1), T); px(X, y, T); }
    for (const v of [0, 1]) for (let y = 7; y < 15; y++) for (let x = 14; x < 38; x++) if (on(v * TW + X0 + x, y) && y > 7 + Math.abs(x - 26) * .12) px(v * TW + X0 + x, y, y === 14 || x === 15 ? dk : c); for (let i = 0; i < 17; i++) { const x = 25 + i, y = 14 + Math.round(i * i * .06); px(X0 + x, y, dk); if (i % 5 === 1) { px(X0 + x, y - 1, g); px(X0 + x + 1, y - 1, g); px(X0 + x, y, g); } } for (let y = 31; y < 60; y++) px(X0 + 42, y, dk); }
  // gấm chữ thọ, hoa mai thêu trên vải
  if (isC(o.gam) || isC(o.hoa)) { const c = rgb(o.shirt), g = rgb(o.gam || o.hoa), n0 = Math.hypot(...c) || 1, vai = i => { const r = D[i], q = D[i + 1], b = D[i + 2], n = Math.hypot(r, q, b); return n > 45 && (r * c[0] + q * c[1] + b * c[2]) / (n * n0) > .985; };
    const put = (X, y, col, k = .85) => { const i = (y * TW * 2 + X) * 4; if (D[i + 3] < 9 || !vai(i)) return; const l = Math.min(1, L(D[i], D[i + 1], D[i + 2]) / Math.max(.05, L(...c)) * .5 + .5); px(X, y, [0, 1, 2].map(m => D[i + m] * (1 - k) + col[m] * k * l)); }, area = [[X0, 14, 56, o.gam ? 92 : 40], [0, 118, 53, 48], [54, 118, 50, 28], [153, 0, 64, 92]];
    for (const v of [0, 1]) for (const [x0, y0, w, h] of area) { if (o.gam) for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const r = Math.floor((y - y0) / 13), X = (x - x0 + (r % 2) * 7) % 14 - 6, Y = (y - y0) % 13 - 6, d = Math.hypot(X, Y); if (d > 3.6 && d < 4.7 || Math.abs(X) < 1 && Math.abs(Y) < 3 || Math.abs(Y) < 1 && Math.abs(X) < 2) put(v * TW + x, y, g, .8); }
      else { const F = h > 60 ? [[14, 20, 3], [40, 34, 4], [20, 52, 4], [44, 64, 5], [22, 78, 5]] : w > 54 ? [[14, 8, 3], [36, 26, 3]] : [[12, 12, 2], [38, 20, 2]]; if (h > 60) for (let y = 14; y < 90; y++) { const x = 30 + Math.sin(y * .09) * 12; put(v * TW + x0 + Math.round(x), y, rgb('#6a4a34')); put(v * TW + x0 + Math.round(x) + 1, y, rgb('#6a4a34')); } for (const [a, b, r] of F) { for (let k = 0; k < 5; k++) { const t = k * 1.2566 - 1.57, A = Math.cos(t) * r * .95, B = Math.sin(t) * r * .95; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= r * r * .34) put(v * TW + x0 + Math.round(a + A + x), y0 + Math.round(b + B + y), g, .95); } put(v * TW + x0 + a, y0 + b, rgb('#c8412f'), 1); } } } }
  if (isC(o.kieng)) { const c = rgb(o.kieng); for (let i = 0; i < 19; i++) for (const d of [0, 1]) px(X0 + 15 + i, 14 + d + Math.round(6 - Math.pow((i - 9) / 9, 2) * 6), d ? rgb(dim(o.kieng, .7)) : c); }
  // sọc ống quần, túi hộp, dấu trên ngực, đồng hồ, hình xăm
  const lum = (X, y) => on(X, y) && !vien(X, y), vien = (X, y) => !on(X - 1, y) || !on(X + 1, y) || !on(X, y - 1) || !on(X, y + 1), LEG = o.skirt || S.wide ? [] : S.A[0].long ? [[104, 34, 206], [139, 34, 206], [174, 38, 190], [213, 42, 190]] : [[104, 34, 150], [139, 34, 150]];
  if (isC(o.pst)) for (const v of [0, 1]) for (const [x0, w, y1] of LEG) for (let y = 128; y < y1; y++) { let r = x0 + w - 1; while (r > x0 && !on(v * TW + r, y)) r--; if (r > x0 + 9) for (const d of [3, 4, 6, 7]) px(v * TW + r - d, y, rgb(o.pst)); }
  if (o.pockets) for (const v of [0, 1]) for (const x0 of [104, 139]) for (let y = 158; y < 176; y++) for (let x = x0 + 10; x < x0 + 25; x++) if (lum(v * TW + x, y)) { const e = y === 158 || y === 175 || y === 163 || x === x0 + 10 || x === x0 + 24; px(v * TW + x, y, rgb(dim(o.pants, e ? .5 : .88))); }
  if (o.mark && isC(o.mark[1])) { const c = rgb(o.mark[1]); if (HUY[o.mark[0]]) HUY[o.mark[0]].forEach((r, y) => [...r].forEach((k, x) => { if (k !== '.') px(X0 + 15 + x, 24 + y, k === '#' ? c : rgb('#5a2a1c')); })); else if (o.mark[0] === 'two') { for (let y = 28; y < 37; y++) for (const x of [32, 33, 36, 37]) px(X0 + x, y, c); } else for (let x = 0; x < 17; x++) for (const d of [0, 1, 5, 6]) px(X0 + 17 + x, 33 + d + Math.round(Math.sin(x * .75) * 1.6), c); }
  if (isC(o.watch)) for (const v of [0, 1]) for (let y = 141; y < 148; y++) for (let x = 79; x < 104; x++) if (on(v * TW + x, y)) px(v * TW + x, y, y === 141 || y === 147 || vien(v * TW + x, y) ? K : !v && x > 88 && x < 93 && y > 142 && y < 146 ? [240, 244, 240] : rgb(o.watch));
  if (o.ink) { const g = (X, y, h, k = .78) => { if (!lum(X, y)) return; const i = (y * TW * 2 + X) * 4, c = rgb(h); px(X, y, [0, 1, 2].map(n => D[i + n] * (1 - k) + c[n] * k)); }, arm = S.top[0] === 'tee';
    for (const v of [0, 1]) { if (arm && 'ca song rong'.includes(o.ink)) for (const x0 of o.ink === 'rong' ? [54, 79] : [79]) for (let y = 119; y < 143; y++) for (let x = 0; x < 25; x++) { const X = v * TW + x0 + x; if (o.ink === 'ca') { const q = (x + (y >> 2) % 2 * 3) % 6, r = y % 4; if (y < 137) g(X, y, r === 3 || q === 0 ? '#3a2a3a' : '#d8452f'); else g(X, y, '#2f5f8c', .6); } else if (o.ink === 'song') { const w = (y + Math.sin(x * .8) * 2.4 + 60) % 7; if (w < 3.6) g(X, y, w < 1.3 ? '#1c2f5c' : '#2f74c0'); } else { const w = (y + x * .9) % 13; g(X, y, w < 7 ? (w < 1.4 || w > 5.6 ? '#16221f' : (x + y) % 4 ? '#2a7a55' : '#d8a53a') : '#a8483a', w < 7 ? .85 : .45); } }
      if (o.ink === 'day' && !S.A[0].long) for (const [x0, w] of [[174, 38], [213, 42]]) for (let y = 118; y < 164; y++) for (let x = 0; x < w; x++) { const q = x - 17 - Math.sin(y * .3) * 5; if (Math.abs(q) < 1.6) g(v * TW + x0 + x, y, '#1f4a30', .9); else if (Math.abs(q) < 5 && y % 11 < 5) g(v * TW + x0 + x, y, '#3f8a4a', .8); } }
    if (o.ink === 'sen') for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) { const q = Math.abs(x - 6), r = 12 - y; if (r < 3 ? q < 2 : q < 6.5 - Math.abs(r - 5) * .9) g(X0 + 21 + x, y + 5, r < 3 ? '#2f7a4a' : (q + r) % 3 ? '#e0508a' : '#8a2a5a', .85); } }
  if (o.coat) { const c = rgb(o.shirt); for (const v of [0, 1]) for (let y = 58; y < 112; y++) for (let x = 0; x < 56; x++) { const X = v * TW + X0 + x; if (on(X, y) && on(X - 1, y) && on(X + 1, y) && (v || Math.abs(x - cx + 3) > 5 + (y - 58) * .06)) { tone(c, x > 40 ? .84 : 1, T); px(X, y, T); } } }
  if (o.bib) { const c = rgb(o.bib); box(0, 14, 32, 40, 66, c); for (const x of [16, 36]) box(0, x, 13, x + 2, 32, c); for (let y = 14; y < 62; y++) for (const x of [18, 19, 20, 35, 36, 37]) if (on(TW + X0 + x + (y - 14) * (x < 30 ? .12 : -.12), y)) { tone(c, .9, T); px(TW + X0 + x + (y - 14) * (x < 30 ? .12 : -.12), y, T); } }
  if (o.apron) { const c = rgb(o.apron); box(0, 15, 30, 41, 100, c, true, 1); box(0, 13, 60, 43, 62, c); box(1, 10, 60, 46, 62, c); }
  if (o.belt) for (const v of [0, 1]) for (let x = 6; x < 52; x++) if (on(v * TW + X0 + x, 66)) for (const y of [66, 67, 68]) if (on(v * TW + X0 + x, y)) px(v * TW + X0 + x, y, !v && x > 24 && x < 29 ? [214, 180, 90] : rgb(o.belt));
  if (o.scarf || o.khan) { const c = rgb(isC(o.scarf) ? o.scarf : '#f0ece0'); for (const v of [0, 1]) for (let y = 7; y < 15; y++) for (let x = 14; x < 42; x++) if (on(v * TW + X0 + x, y) && y > 8 - Math.abs(x - 28) * .1) px(v * TW + X0 + x, y, o.khan && ((x >> 1) + (y >> 1)) % 2 ? [38, 38, 46] : y > 13 ? K : c); for (let y = 14; y < 30; y++) for (let x = 24; x < 31; x++) if (Math.abs(x - 27) < (y < 22 ? 2 + (y - 14) * .1 : 3)) px(X0 + x, y, o.khan && ((x >> 1) + (y >> 1)) % 2 ? [38, 38, 46] : c); if (o.scarf) for (let y = 14; y < 26; y++) for (let x = 14 + (y - 14); x < 42 - (y - 14); x++) if (on(TW + X0 + x, y)) px(TW + X0 + x, y, c); }
  if (o.chain) { const c = rgb(o.chain); for (let i = 0; i < 15; i++) px(X0 + 17 + i, 14 + Math.round(9 - Math.pow((i - 7) / 7, 2) * 9), c); px(X0 + 24, 24, c); px(X0 + 24, 25, c); }
  if (o.steth) for (let y = 13; y < 40; y++) { px(X0 + 17 + (y - 13) * .12, y, [40, 44, 54]); if (y < 34) px(X0 + 37 - (y - 13) * .12, y, [40, 44, 54]); if (y > 36) for (let x = 19; x < 23; x++) px(X0 + x, y, [190, 196, 206]); }
  if (o.badge) { box(0, 21, 38, 29, 48, [250, 248, 238]); for (let y = 14; y < 38; y++) px(X0 + (y % 2 ? 22 : 28), y, [200, 60, 40]); for (let x = 22; x < 29; x++) for (const y of [39, 40]) px(X0 + x, y, [47, 111, 184]); }
  if (o.camera) { box(0, 18, 36, 34, 46, [48, 50, 58]); for (let y = 39; y < 44; y++) for (let x = 24; x < 29; x++) px(X0 + x, y, [150, 180, 200]); }
  if (o.satchel) { const c = rgb(o.satchel); for (const v of [0, 1]) for (let y = 12; y < 62; y++) for (let i = 0; i < 3; i++) { const x = v ? 42 - (y - 12) * .56 + i : 14 + (y - 12) * .56 + i; if (on(v * TW + X0 + x, y)) px(v * TW + X0 + x, y, i === 2 ? rgb(dim(o.satchel, .6)) : c); } box(0, 35, 58, 51, 76, c, false, 1); box(0, 35, 58, 51, 65, rgb(dim(o.satchel, .85)), false, 1); box(1, 6, 58, 20, 76, c, false, 1); }
  if (o.bag) { const c = rgb(isC(o.bag) ? o.bag : '#2f6fc4'), s = o.bagS || 1, w = Math.round(15 * Math.min(1.35, s)), y0 = Math.round(16 - (s - 1) * 14), y1 = Math.round(16 + 44 * Math.min(1.25, s)); box(1, cx - w, Math.max(1, y0), cx + w, y1, c, false, 3); box(1, cx - w + 4, y1 - 20, cx + w - 4, y1 - 4, rgb(dim(o.bag === true ? '#2f6fc4' : o.bag, .86)), false, 1); for (let x = cx - w + 3; x < cx + w - 3; x++) px(TW + X0 + x, y0 + 12, rgb(isC(o.bagM) ? o.bagM : '#f0e8d8')); if (o.roll) box(1, cx - w, 1, cx + w, 9, rgb(o.roll), false, 2); for (let y = 12; y < 46; y++) for (const x of [13, 14, 15, 37, 38, 39]) if (on(X0 + x, y)) { tone(c, x === 15 || x === 39 ? .5 : .9, T); px(X0 + x, y, T); } }
}

// hình in trên ngực áo: đầu dê năm Đinh Mùi, chữ Tết
const HUY = {
  de: ['.##............##.', '####..........####', '#..##........##..#', '#...##.####.##...#', '....##########....', '...############...', '.##############.#.', '#####x######x#####', '.##.##########.##.', '....##########....', '.....########.....', '.....##x##x##.....', '......######......', '.......####.......', '.......####.......', '........##........'],
  tet: ['..........##.', '.........##..', '#####.##.###.', '..#...#...#..', '..#..#.#..#..', '..#..###..#..', '..#..#....##.', '..#...##...#.'],
};
// khăn đóng nam, mấn nữ: vành vải xếp lớp ôm đầu
function khanDong(o, px, on) {
  const man = !!o.man, h = o.man || o.khandong, c = rgb(h), t = [0, 0, 0];
  for (const v of [0, 1]) { const cx = v ? 50 : 43, cy = man ? 28 : 31, rx = man ? 28 : 25, ry = man ? 19 : 15, iy = v ? 62 : man ? 40 : 45, ix = v ? 40 : man ? 21 : 24, jy = v ? 26 : man ? 13 : 11;
    for (let y = 4; y < 44; y++) for (let x = 8; x < 86; x++) { const d = Math.hypot((x - cx) / rx, (y - cy) / ry), e = Math.hypot((x - cx + (v ? 0 : 2)) / ix, (y - iy) / jy); if (d > 1 || e < 1 || y > cy + (v ? 6 : 8)) continue; const edge = Math.hypot((x - cx) / (rx - 1.2), (y - cy) / (ry - 1.2)) > 1 || Math.hypot((x - cx + (v ? 0 : 2)) / (ix + 1.1), (y - iy) / (jy + 1.1)) < 1, lop = Math.floor((1 - d) * (man ? 13 : 10)); tone(c, lop % 3 === 2 ? .66 : x > cx + rx * .45 ? .84 : 1.06, t); px(v * TW + x, y, edge ? [30, 20, 24] : t); } }
}

/* ---------- đặt các khúc theo xương ---------- */
export const CO = .0038; // đơn vị cảnh cho mỗi điểm của hình gốc: người đứng thẳng cao chừng 92 điểm ảnh
const q3 = CO / (Math.cos(Math.PI / 6)), PARTS = ['fa0', 'ua0', 'th0', 'sh0', 'th1', 'sh1', 'sk', 'to', 'hd', 'ua1', 'fa1'], IDX = Object.fromEntries(PARTS.map((p, i) => [p, i]));
const pj = (v, o) => { o[0] = v.x * RIGHT.x + v.z * RIGHT.z; o[1] = v.x * UPV.x + v.y * UPV.y + v.z * UPV.z; o[2] = v.x * TOCAM.x + v.y * TOCAM.y + v.z * TOCAM.z; return o; };
const inv = new THREE.Matrix4(), V = new THREE.Vector3(), W3 = new THREE.Vector3(), P0 = [0, 0, 0], ax = (m, s = 1) => { const e = m.matrixWorld.elements; return V.set(e[4], e[5], e[6]).normalize().multiplyScalar(s); };
export class Fig {
  constructor(parent) {
    const n = PARTS.length, g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 12); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); this.uv = new Float32Array(n * 8); g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2)); const ix = []; for (let i = 0; i < n; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .8, 0), 2.4);
    this.m = new THREE.Mesh(g); this.m.castShadow = true; parent.add(this.m); this.view = -1; this.fl = 1; this.hand = [new THREE.Vector3(), new THREE.Vector3()]; this.k = 1;
  }
  set(o) { const c = this.e; this.e = sheetOf(o); this.e.n++; if (c) c.n--; if (kho.size > 150) for (const [k, x] of [...kho].sort((a, b) => a[1].t - b[1].t).slice(0, 40)) if (x.n <= 0) { x.tex.dispose(); kho.delete(k); } this.m.material = this.e.m; this.m.customDepthMaterial = this.e.m.userData.depth; this.view = -1; }
  face(fx, fz) { // hướng mặt trên mặt đất
    const r = fx * RIGHT.x + fz * RIGHT.z, t = fx * TOCAM.x + fz * TOCAM.z, v = t > (this.view === 0 ? -.12 : .12) ? 0 : 1, s = v ? 1 : -1, fl = r * s > (this.fl === 1 ? -.08 : .08) ? 1 : -1;
    this.fl = fl; if (v !== this.view) { this.view = v; PARTS.forEach((p, i) => { const [x, y, hw, mt, ln, mb] = KHUC[p], u0 = (v * TW + x + .02) / (TW * 2), u1 = (v * TW + x + hw - .02) / (TW * 2), a = (y + .02) / TH, b = (y + (mt + ln + mb) / 2 - .02) / TH; this.uv.set([u0, a, u1, a, u0, b, u1, b], i * 8); }); this.m.geometry.attributes.uv.needsUpdate = true; }
    this.near = (v === 0) === (fl === 1) ? 1 : -1; // tay chân gần người xem nằm phía +x hay -x
  }
  quad(p, ax_, ay, ad, bx, by, bd, w = 1, lift = 0) {
    const [, , hw, mt, ln, mb] = KHUC[p], S = CO * this.k; let dx = bx - ax_, dy = by - ay, l = Math.hypot(dx, dy); if (l < 1e-4) { dx = 0; dy = -1; l = 1e-4; } else { dx /= l; dy /= l; }
    const px = -dy * this.fl, py = dx * this.fl, i = IDX[p] * 12, B = this.B ||= new Float32Array(PARTS.length * 12), nb = ln ? l : 0;
    for (let n = 0; n < 4; n++) { const c = (n & 1 ? 1 : -1) * hw * w * S, a = n < 2 ? -mt * S : ln ? nb + mb * S : mb * S, d = n < 2 ? ad : bd; B[i + n * 3] = ax_ + dx * a + px * c; B[i + n * 3 + 1] = ay + dy * a + py * c; B[i + n * 3 + 2] = d + (n < 2 ? 0 : lift); }
  }
  hide(p) { (this.B ||= new Float32Array(PARTS.length * 12)).fill(0, IDX[p] * 12, IDX[p] * 12 + 12); }
  // hip: điểm hông; T: hướng lưng; tay chân: [vai/hông hướng 1, hướng 2] hoặc đích đến. Mọi véc tơ ở hệ thế giới.
  solve(hip, T, arms, legs, reach) {
    const k = this.k, q = q3 * k, S = CO * k, f = this.fl, wd = this.e.fem ? .86 : 1, H = pj(hip, [0, 0, 0]), t = pj(T, [0, 0, 0]), len = Math.hypot(t[0], t[1]) || 1e-4, pn = [t[1] / len * f, -t[0] / len * f];
    const N = [H[0] + t[0] * 164 * q, H[1] + t[1] * 164 * q, H[2] + t[2] * 164 * q], at = (side, down) => [N[0] + pn[0] * side * S - t[0] * down * q, N[1] + pn[1] * side * S - t[1] * down * q];
    this.quad('to', ...N, H[0] - t[0] * 52 * q, H[1] - t[1] * 52 * q, H[2] - t[2] * 52 * q, wd, 0);
    { const u = [N[0] + pn[0] * -5 * S, N[1] + pn[1] * -5 * S]; this.quad('hd', u[0], u[1], N[2] + .07 * k, u[0] - t[0] / len * .1, u[1] - t[1] / len * .1, N[2] + .07 * k); }
    let sx = 0, sy = 0, sd = 0;
    for (const s of [0, 1]) { // 0 tay chân xa, 1 tay chân gần
      const J = s ? this.near : -this.near, n = J > 0 ? 1 : 0, A = at((s ? 49 : -49) * wd, 24), a = arms[n], dA = N[2] + (s ? .09 : -.09) * k; let E, W;
      if (reach) { W = pj(a.to, [0, 0, 0]); const sh = V.copy(hip).addScaledVector(T, 140 * q).addScaledVector(reach.side, J * .17 * k), e = bend(sh, a.to, 70 * q, 62 * q, a.pole); E = pj(e, [0, 0, 0]); const s0 = pj(sh, P0); E[0] += (A[0] - s0[0]) * .6; E[1] += (A[1] - s0[1]) * .6; }
      else { const u = pj(a[0], [0, 0, 0]), v = pj(a[1], [0, 0, 0]); E = [A[0] + u[0] * 70 * q, A[1] + u[1] * 70 * q, dA + u[2] * 70 * q]; W = [E[0] + v[0] * 62 * q, E[1] + v[1] * 62 * q, E[2] + v[2] * 62 * q]; const h = this.hand[n]; h.set(0, 0, 0).addScaledVector(RIGHT, W[0] + v[0] * 14 * q).addScaledVector(UPV, W[1] + v[1] * 14 * q).addScaledVector(TOCAM, W[2]); }
      this.quad('ua' + s, A[0], A[1], dA, E[0], E[1], E[2], wd); this.quad('fa' + s, E[0], E[1], E[2] + .012, W[0], W[1], W[2] + .02, wd);
      const G = legs[n], h = [H[0] + pn[0] * (s ? 22 : -23) * S * wd, H[1] + pn[1] * (s ? 22 : -23) * S * wd], dH = H[2] + (s ? -.015 : -.07) * k; let Kn, F;
      if (reach) { F = pj(G.to, [0, 0, 0]); const hp = V.copy(hip).addScaledVector(reach.side, J * .08 * k), e = bend(hp, G.to, 88 * q, 72 * q, G.pole); Kn = pj(e, [0, 0, 0]); const s0 = pj(hp, P0); Kn[0] += (h[0] - s0[0]) * .5; Kn[1] += (h[1] - s0[1]) * .5; }
      else { const u = pj(G[0], [0, 0, 0]), v = pj(G[1], [0, 0, 0]); Kn = [h[0] + u[0] * 88 * q, h[1] + u[1] * 88 * q, dH + u[2] * 88 * q]; F = [Kn[0] + v[0] * 72 * q, Kn[1] + v[1] * 72 * q, Kn[2] + v[2] * 72 * q]; sx += u[0]; sy += u[1]; sd += u[2]; }
      this.quad('th' + s, h[0], h[1], dH, Kn[0], Kn[1], Kn[2], wd); this.quad('sh' + s, Kn[0], Kn[1], Kn[2] - .006, F[0], F[1], F[2], wd, .15 * k); if (reach) { sx += Kn[0] - h[0]; sy += Kn[1] - h[1]; }
    }
    if (this.e.sk) { const l = Math.hypot(sx, sy) || 1, u = [H[0] + t[0] * 46 * q, H[1] + t[1] * 46 * q], m = reach ? .5 : 1; let dx = sx / l, dy = sy / l; if (Math.abs(dx) > .9 && !reach) dy -= .2; this.quad('sk', u[0], u[1], H[2] + .03 * k, u[0] + dx * .2, u[1] + dy * .2, H[2] + (reach ? .16 : .0) * k, wd * 1.02); } else this.hide('sk');
    inv.copy(this.m.matrixWorld).invert(); const e = inv.elements, B = this.B, p = this.p, n = B.length;
    for (let i = 0; i < n; i += 3) { const a = B[i], b = B[i + 1], c = B[i + 2]; if (!a && !b && !c) { p[i] = p[i + 1] = p[i + 2] = 0; continue; } const x = RIGHT.x * a + UPV.x * b + TOCAM.x * c, y = UPV.y * b + TOCAM.y * c, z = RIGHT.z * a + UPV.z * b + TOCAM.z * c; p[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; p[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; p[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    this.m.geometry.attributes.position.needsUpdate = true;
  }
  // dáng đi bộ: đọc góc từ các khớp của WalkView
  walk(v) {
    const e = v.g.matrixWorld.elements, b = v.body.matrixWorld.elements; this.k = v.g.scale.x / 1.1; const h = v.hip.matrixWorld.elements; W3.set(h[12], h[13], h[14]); const lie = Math.abs(v.hip.rotation.x) > .7; if (lie) this.face(e[8], e[10]); else this.face(b[8], b[10]);
    const c = (m, s = -1) => ax(m, s).clone(); this.solve(W3.clone(), c(v.body, 1), [[c(v.aL), c(v.fL)], [c(v.aR), c(v.fR)]], [[c(v.tL), c(v.sL)], [c(v.tR), c(v.sR)]]);
    for (const n of [0, 1]) { const f = n ? v.fR : v.fL, g = n ? v.gR : v.gL; if (g.children.length) { inv.copy(f.matrixWorld).invert(); g.position.copy(this.hand[n]).applyMatrix4(inv).sub(W3.set(0, -.27, .02)); g.updateMatrixWorld(); } }
  }
}
const D1 = new THREE.Vector3(), D2 = new THREE.Vector3();
function bend(a, b, l1, l2, pole) { D1.copy(b).sub(a); const d = Math.min(D1.length(), (l1 + l2) * .999) || 1e-4; D1.normalize(); const c = (l1 * l1 + d * d - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)); D2.copy(pole).addScaledVector(D1, -pole.dot(D1)).normalize(); return new THREE.Vector3().copy(a).addScaledVector(D1, c).addScaledVector(D2, h); }
