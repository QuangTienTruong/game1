// Luật tiến lên miền Nam cho 2 đến 4 người và cách đánh của máy. Không đụng tới màn hình hay mạng,
// nên máy nào có cùng chuỗi nước đi cũng tính ra đúng một kết quả.
import { combo, beats, A52 } from './minigame.js';

export function chia(seed, n) { // chia bài từ một số, mỗi người 13 lá
  let a = seed >>> 0; const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, d = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return Array.from({ length: n }, (_, i) => d.slice(i * 13, i * 13 + 13).sort((x, y) => x - y));
}
export const go = c => [...c].sort((x, y) => x - y).map(v => A52[v]).join(''); // các lá thành chữ của nước đi
// log: chuỗi nước đi, '-' là bỏ lượt. nhat: ghế về nhất ván trước, -1 là ván đầu (ai cầm lá nhỏ nhất đi trước và phải đánh lá đó)
export function xem(log, seed, n, nhat = -1) {
  const h = chia(seed, n), low = Math.min(...h.map(x => x[0])), dau = nhat < 0;
  const s = { n, h, low, dau, turn: dau ? h.findIndex(x => x[0] === low) : nhat, last: null, cards: [], by: -1, bo: Array(n).fill(false), hang: [], end: false, first: true, act: Array(n).fill(''), chat: false };
  const con = i => h[i].length > 0, ke = i => { do i = (i + 1) % n; while (!con(i)); return i; };
  for (const m of log) {
    if (s.end) return null; const w = s.turn; s.chat = false;
    if (m === '-') { if (!s.last) return null; s.bo[w] = true; s.act[w] = '-'; }
    else {
      const c = [...m].map(v => A52.indexOf(v)), k = combo(c); if (!k || c.some(v => !h[w].includes(v)) || !beats(s.last, k) || s.dau && s.first && !c.includes(low)) return null;
      if (!s.last) s.act.fill(''); s.chat = !!s.last && s.last.t !== k.t; h[w] = h[w].filter(v => !c.includes(v)); s.last = k; s.cards = c.sort((x, y) => x - y); s.by = w; s.first = false; s.act[w] = m;
      if (!h[w].length) { s.hang.push(w); if (s.hang.length === n - 1) { s.hang.push(h.findIndex(x => x.length)); s.end = true; break; } }
    }
    // người kế tiếp còn bài và chưa bỏ lượt; không còn ai thì hết vòng, người đánh sau cùng đi tiếp (đã hết bài thì người ngồi kế hưởng sái)
    let t = -1; for (let i = 1; i < n; i++) { const q = (w + i) % n; if (q !== s.by && con(q) && !s.bo[q]) { t = q; break; } }
    if (t >= 0) s.turn = t; else { s.turn = con(s.by) ? s.by : ke(s.by); s.last = null; s.cards = []; s.bo.fill(false); }
  }
  return s;
}
// điểm mỗi ván theo thứ hạng
export const DIEM = { 2: [1, -1], 3: [2, 0, -2], 4: [3, 1, -1, -3] };

/* ---------- máy đánh bài ---------- */
// mọi bộ có thể đánh từ tay bài
export function moiBo(hand) {
  const o = [], by = Array.from({ length: 13 }, () => []); for (const c of hand) by[c >> 2].push(c);
  for (const g of by) { for (const c of g) o.push([c]); for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) o.push([g[i], g[j]]); if (g.length > 2) for (let k = 0; k < g.length; k++) { const t = g.filter((_, i) => i !== k); if (g.length === 4) o.push(t); else { o.push([...g]); break; } } if (g.length === 4) o.push([...g]); }
  for (let a = 0; a < 12; a++) { // sảnh: các lá dưới lấy lá nhỏ, lá cuối thử mọi chất
    const L = []; for (let b = a; b < 12 && by[b].length; b++) { if (L.length >= 2) for (const c of by[b]) o.push([...L, c]); L.push(by[b][0]); }
    const D = []; for (let b = a; b < 12 && by[b].length > 1; b++) { const g = by[b]; if (D.length >= 4) o.push([...D, g[0], g[g.length - 1]]); D.push(g[0], g[1]); }
  }
  return o;
}
// ước chừng còn bao nhiêu lượt nữa mới hết bài: gỡ sảnh trước hay gỡ đôi ba trước, lấy cách ít lượt hơn. Heo và át dễ cầm cái nên tính nhẹ
function luot(hand) {
  const dem = () => { const n = Array(13).fill(0); for (const c of hand) n[c >> 2]++; return n; }, nhe = r => r === 12 ? .35 : r === 11 ? .75 : 1;
  const nhom = n => n.reduce((s, v, r) => s + (v ? v === 4 ? .2 : nhe(r) : 0), 0), go1 = (n, min) => { let t = 0; for (;;) { let b = null; for (let a = 0; a < 12; a++) { let e = a; while (e < 12 && n[e] > 0) e++; if (e - a >= min && (!b || e - a > b[1] - b[0])) b = [a, e]; } if (!b) return t; for (let i = b[0]; i < b[1]; i++) n[i]--; t++; } };
  let best = nhom(dem()); for (const min of [3, 4, 5]) { const n = dem(), t = go1(n, min); best = Math.min(best, t + nhom(n)); } return best;
}
// s: ván đang đánh; trả về nước đi của người đang tới lượt
export function nghi(s) {
  const w = s.turn, H = s.h[w], A = moiBo(H).filter(c => { const k = combo(c); return k && beats(s.last, k) && !(s.dau && s.first && !c.includes(s.low)); }); if (!A.length) return '-';
  const doi = Math.min(...s.h.filter((x, i) => i !== w && x.length).map(x => x.length)), ke = (() => { for (let i = 1; i < s.n; i++) { const q = (w + i) % s.n; if (s.h[q].length) return s.h[q].length; } return 13; })(), gap = doi <= 3, T0 = luot(H);
  let best = null, bd = 1e9; for (const c of A) {
    const k = combo(c), R = H.filter(v => !c.includes(v)); if (!R.length) return go(c); let d = luot(R) + (k.hi >> 2) * .045; const bom = k.t === 'tu' || k.t === 'thong';
    if (!s.last) { d -= k.n * .06; if (bom) d += 1.5; if (c.some(v => v >> 2 === 12)) d += R.length > 3 ? .9 : .1; if (ke === 1 && k.t === 'le') d += 1.2 - (k.hi >> 2) * .1; }
    else { if (k.t === 'le' && k.hi >> 2 === 12) d += gap ? -.3 : .55; if (bom) d -= 2.4; if (gap) d -= .5; }
    if (d < bd) { bd = d; best = c; }
  }
  if (s.last && bd > T0 + (H.length > 9 ? .55 : .8) && !gap) return '-'; return go(best); // đánh ra mà vỡ bộ quá thì nhịn
}
