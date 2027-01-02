// Luật hai trò chơi nhỏ, tách khỏi giao diện để hai máy cùng tính ra một kết quả.
// Mỗi ván là một chuỗi nước đi. Người chơi 0 là người mời, 1 là người được mời.
export const N = 13, A36 = '0123456789abcdefghijklmnopqrstuvwxyz', A52 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

/* ---------- caro: đủ 5 quân liền là thắng ---------- */
export const caro = {
  play(log, seed, round) {
    const b = new Int8Array(N * N).fill(-1), s = { b, turn: round % 2, win: -1, line: null, last: -1, end: false };
    for (const m of log) {
      const x = A36.indexOf(m[0]), y = A36.indexOf(m[1]); if (s.end || m.length !== 2 || x < 0 || y < 0 || x >= N || y >= N || b[y * N + x] >= 0) return null;
      const w = s.turn; b[y * N + x] = w; s.last = y * N + x; s.turn = 1 - w;
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const L = [y * N + x]; for (const e of [1, -1]) for (let i = 1; i < N; i++) { const u = x + dx * i * e, v = y + dy * i * e; if (u < 0 || v < 0 || u >= N || v >= N || b[v * N + u] !== w) break; L.push(v * N + u); } if (L.length >= 5) { s.win = w; s.line = L; s.end = true; } }
      if (b.every(v => v >= 0)) s.end = true;
    } return s;
  },
  move: i => A36[i % N] + A36[Math.floor(i / N)],
};

/* ---------- tiến lên miền Nam, hai người, mỗi người 13 lá ---------- */
// lá 0..51: bậc = lá >> 2 (0 là 3, 12 là heo), chất = lá & 3 (bích, chuồn, rô, cơ)
export function deal(seed, round) { let a = (seed + round * 7919) >>> 0; const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, d = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } const up = (x, y) => x - y; return [d.slice(0, 13).sort(up), d.slice(13, 26).sort(up)]; }
export function combo(cards) {
  const c = [...cards].sort((x, y) => x - y), n = c.length, R = c.map(v => v >> 2), hi = c[n - 1]; if (!n || new Set(c).size !== n) return null;
  if (R.every(v => v === R[0])) return n <= 4 ? { t: ['', 'le', 'doi', 'sam', 'tu'][n], n, hi } : null;
  if (n >= 3 && R[n - 1] < 12 && R.every((v, i) => !i || v === R[i - 1] + 1)) return { t: 'sanh', n, hi };
  if (n >= 6 && n % 2 === 0 && R[n - 1] < 12 && R.every((v, i) => i % 2 ? v === R[i - 1] : !i || v === R[i - 1] + 1)) return { t: 'thong', n, hi };
  return null;
}
export function beats(p, c) {
  if (!c) return false; if (!p) return true; if (p.t === c.t && p.n === c.n) return c.hi > p.hi; const heo = p.hi >> 2 === 12;
  if (heo && p.t === 'le') return c.t === 'tu' || c.t === 'thong'; if (heo && p.t === 'doi') return c.t === 'tu' || c.t === 'thong' && c.n >= 8;
  if (p.t === 'thong' && p.n === 6) return c.t === 'tu' || c.t === 'thong' && c.n > 6; if (p.t === 'tu') return c.t === 'thong' && c.n >= 8; return p.t === 'thong' && c.t === 'thong' && c.n > p.n;
}
export const bai = {
  // nhat: người về nhất ván trước được đi trước và đánh gì cũng được; ván đầu thì ai cầm lá nhỏ nhất đi trước và phải đánh lá đó
  play(log, seed, round, nhat = -1) {
    const h = deal(seed, round), low = Math.min(h[0][0], h[1][0]), dau = nhat !== 0 && nhat !== 1, s = { h, low, dau, turn: !dau ? nhat : h[0][0] === low ? 0 : 1, last: null, cards: [], by: -1, pass: false, win: -1, end: false, first: true };
    for (const m of log) {
      if (s.end) return null; const w = s.turn;
      if (m === '-') { if (!s.last) return null; s.last = null; s.cards = []; s.pass = true; s.turn = 1 - w; continue; }
      const c = [...m].map(v => A52.indexOf(v)), k = combo(c); if (!k || c.some(v => !h[w].includes(v)) || !beats(s.last, k) || (dau && s.first && !c.includes(low))) return null;
      h[w] = h[w].filter(v => !c.includes(v)); s.last = k; s.cards = [...c].sort((x, y) => x - y); s.by = w; s.pass = false; s.first = false; s.turn = 1 - w; if (!h[w].length) { s.win = w; s.end = true; }
    } return s;
  },
  move: c => [...c].sort((x, y) => x - y).map(v => A52[v]).join(''),
};
