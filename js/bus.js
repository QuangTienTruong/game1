// Xe buýt: gọi xe tại trạm, chọn điểm đến, xe tới đón rồi chạy đúng tuyến đường thật tới trạm của điểm đó.
import * as THREE from '../vendor/three.module.min.js';
import { Builder, M } from './geo.js';
import { pos, segs, signal, hitAt } from './net.js';
import { curve, ring, line, along } from './traffic.js';
import { CarView } from './actors.js';
import { lift, grade } from './spans.js';
import { trams } from './city.js';
import * as BR from './bridge.js';

export const FARE = 7000, GROUPS = [['cho', 'Chợ và mua sắm', '#2f8a4a', 'C'], ['vien', 'Bệnh viện', '#d8322a', '+'], ['truong', 'Trường học', '#2b6fd0', 'T'], ['choi', 'Công viên và tham quan', '#c98a1c', '★'], ['ben', 'Bến xe, vòng xoay, bến tàu', '#33506f', '↺']];
const LEN = 4.15, WID = 1.12, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- thân xe ---------- */
const FONT = { X: '101101010101101', E: '111100110100111', B: '110101110101110', U: '101101101101111', Y: '101101010010010', T: '111010010010010', M: '101111111101101', O: '111101101101111', H: '101101111101101', ' ': '000000000000000' };
function text(b, t, s, x, y, z, k, c) { [...t].forEach((ch, i) => { const f = FONT[ch]; for (let j = 0; j < 15; j++) if (f[j] === '1') b.box(x, y - Math.floor(j / 3) * k, z - s * (i * 4 + j % 3) * k, .02, k * 1.02, k * 1.02, c);  const m = ch === 'Y' && (t[i - 1] === 'M' ? [[0, 1.5], [1, 2], [2, 1.5]] : [[1, 1.4], [1.7, 2.1]]); if (m) for (const [u, v] of m) b.box(x, y + v * k, z - s * (i * 4 + u) * k, .02, k * .8, k * .9, c); }); }
let geo = null;
export function busGeo() {
  if (geo) return geo; const b = new Builder(true), G = '#1f9a5a', W = '#f4f4ec', K = '#17171c', GL = '#22303c', Y = '#ffd24a';
  b.rbox(0, .42, 0, WID * 2, .95, LEN * 2, .08, G, M.GLOSS); b.box(0, .3, 0, WID * 1.9, .16, LEN * 1.94, K); b.box(0, 1.3, 0, WID * 2.01, .12, LEN * 2.01, Y); b.box(0, 1.4, 0, WID * 1.95, 1.05, LEN * 1.97, GL); b.rbox(0, 2.42, 0, WID * 2, .42, LEN * 2, .08, W, M.GLOSS); b.box(0, 2.84, -.9, 1.3, .2, 2.6, '#d5d9d6');
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) b.box(s * WID * .99, 1.4, -LEN + .12 + i * (LEN * 2 - .24) / 6, .05, 1.06, .13, W); for (let i = 0; i < 5; i++) { b.box(s * WID * .985, 1.5, -LEN + .85 + i * 1.32, .02, .55, .1, '#7fa8bc', 0, .3); }
    for (let i = 0; i < 5; i++) { b.box(s * .62, 1.42, -3.1 + i * 1.25, .5, .42, .3, ['#5a6a8c', '#c8743a', '#5a6a8c', '#8a4f6a', '#5a6a8c'][i]); if (i !== 2) b.blob(s * .62, 2.02, -3.05 + i * 1.25, .17, .19, .17, ['#e9c39b', '#26262c', '#e9c39b', '#d0a37a', '#26262c'][(i + (s > 0 ? 1 : 0)) % 5]); }
    for (const z of [-2.35, 2.45]) { b.tube(s * (WID - .2), .46, z, s * (WID + .012), .46, z, .56, K, 0, 1, 12); }
    b.box(s * (WID + .005), .6, 0, .02, .1, LEN * 1.6, W); text(b, 'XE BUYT MY THO', s, s * (WID + .012), 1.16, s * 1.95, .078, W); b.rbox(s * (WID + .14), 1.75, LEN - .1, .12, .4, .1, .03, K);
    b.rbox(s * .78, .6, LEN + .0, .42, .2, .08, .03, '#fff6d8', M.LAMP); b.rbox(s * .84, .75, -LEN - .01, .26, .5, .08, .03, '#ff2a1e', M.LAMP); b.box(s * .84, 1.28, -LEN - .03, .24, .1, .05, '#ffb03a', M.LAMP);
  }
  b.box(0, 1.28, LEN + .005, WID * 1.86, 1.1, .03, GL); b.tube(-.5, 1.32, LEN + .03, .1, 1.95, LEN + .03, .02, K); b.rbox(0, 2.44, LEN + .01, 1.7, .32, .06, .02, K); for (let i = 0; i < 9; i++) for (const y of [0, 1, 2]) if ((i * 7 + y * 3) % 4) b.box(-.62 + i * .155, 2.5 + y * .07, LEN + .05, .1, .05, .02, '#ffb03a', M.LAMP);
  b.box(0, .5, LEN + .02, .55, .14, .03, '#f4f4ee'); b.box(0, .5, -LEN - .02, .55, .14, .03, '#f4f4ee'); b.box(0, 1.5, -LEN - .005, 1.6, .75, .03, GL); for (let i = 0; i < 4; i++) b.box(0, .75 + i * .1, -LEN - .02, 1, .04, .03, K);
  // giá chở xe máy sau đuôi
  for (const s of [-1, 1]) b.box(s * .55, .42, -LEN - .45, .09, .09, .95, '#3a3d44'); b.box(0, .4, -LEN - .45, 2.3, .07, .42, '#5a5f68'); for (const x of [-1.1, 1.1]) b.box(x, .45, -LEN - .45, .06, .22, .4, Y);
  const door = new Builder(true); door.box(0, .48, 0, .05, 1.85, .62, GL); for (const e of [-1, 1]) door.box(0, .45, e * .32, .07, 1.95, .06, Y); door.box(0, .45, 0, .07, .3, .66, G);
  const ax = new Builder(true); for (const s of [-1, 1]) { ax.tube(s * (WID - .26), 0, 0, s * (WID + .02), 0, 0, .46, '#15151a', 0, 1, 16); ax.tube(s * (WID - .1), 0, 0, s * (WID + .03), 0, 0, .28, '#c9ced4', 0, 1, 10); for (let i = 0; i < 5; i++) { const a = i * 1.257; ax.tube(s * (WID + .03), Math.cos(a) * .17, Math.sin(a) * .17, s * (WID + .05), Math.cos(a) * .17, Math.sin(a) * .17, .035, '#3a3d44', 0, 1, 4); } }
  return geo = { body: b.build(), door: door.build(), axle: ax.build(), ax: [-2.35, 2.45], r: .46, len: LEN, w: WID };
}

/* ---------- tuyến đường: đi bên phải, tới trạm đúng chiều ---------- */
function chain(A, B) { // các đoạn đường nối từ A tới B, không quay đầu giữa đường
  if (A.g === B.g && B.s > A.s + 1) return [A.g]; const d = new Map([[A.g, 0]]), from = new Map(), done = new Set();
  for (; ;) {
    let g = null, m = 1e9; for (const [k, v] of d) if (!done.has(k) && v < m) { m = v; g = k; } if (!g) return null; done.add(g);
    let o = g.b.out.filter(h => h !== g.rev); if (!o.length) o = [g.rev];
    for (const h of o) { if (h === B.g) { const r = [h]; let k = g; while (k !== A.g) { r.unshift(k); k = from.get(k); } r.unshift(A.g); return r; } const v = m + (g === A.g ? g.L - A.s : g.L) + 4; if (h !== A.g && v < (d.get(h) ?? 1e9)) { d.set(h, v); from.set(h, g); } }
  }
}
export const plan = (A, B) => { if (A.isle) return outIsle(B); const g = chain(A, B); return g && (B.isle ? toIsle(g, A) : path(g, A.s, B.s, true, true)); };
/* tuyến qua cầu Rạch Miễu: làn phải trên mặt cầu rồi vòng quanh đảo ở cồn. (s, o) là hệ tọa độ dọc và ngang cầu */
const BL = 2.6, TH = Math.PI / 2, isleRing = (a, b) => { const p = []; for (let t = a; t <= b + .001; t += .09) { const r = 8.5 + 1.4 * Math.exp(-(((t - TH) / .5) ** 2)); p.push(BR.at(BR.RING - Math.cos(t) * r, -Math.sin(t) * r)); } return p; };
const deck = (a, b, o) => { const p = [], n = Math.ceil(Math.abs(b - a) / 5); for (let i = 0; i <= n; i++) p.push(BR.at(a + (b - a) * i / n, o)); return p; }, IN = isleRing(.62, TH), OUT = isleRing(TH, Math.PI * 2 - .62);
const lenOf = P => { let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return l; };
function toIsle(gs, A) { // từ trạm A trong phố ra cồn
  const f = gs[gs.length - 1], B = path(gs, A.s, f.L - 12, true, false), q = pos(f, f.L - 12, lane(f), {}), e = BR.at(5, -BL), d = Math.sin(BR.dirYaw), c = Math.cos(BR.dirYaw), P = [...B.p, ...curve(q.x, q.z, q.dx, q.dz, ...e, d, c).p.slice(1)], b0 = lenOf(P); P.push(...deck(9, BR.LEN - 2, -BL)); const b1 = lenOf(P); P.push(...IN); const R = speeds(P); R.nodes = B.nodes; R.br = [b0 - 4, b1 + 3]; return R;
}
function outIsle(B, far) { // từ cồn về trạm B; không có B thì chỉ chạy lên cầu một đoạn
  const P = [...OUT, ...deck(BR.LEN - 2, B ? 5 : BR.LEN - 74, BL)], b0 = lenOf(OUT); if (!B) { const R = speeds(P); R.nodes = []; R.br = [b0 - 1, 1e9]; return R; }
  const f = trams.find(t => t.isle).g.rev, gs = chain({ g: f, s: 12 }, B); if (!gs) return null; const T = path(gs, 12, B.s, false, true), q = pos(f, 12, lane(f), {}), e = BR.at(5, BL), b1 = lenOf(P); P.push(...curve(...e, -Math.sin(BR.dirYaw), -Math.cos(BR.dirYaw), q.x, q.z, q.dx, q.dz).p.slice(1)); const k = lenOf(P); P.push(...T.p.slice(1)); const R = speeds(P); R.nodes = T.nodes.map(n => ({ g: n.g, s: n.s + k })); R.br = [b0 - 1, b1 + 4]; return R;
}
const callIsle = () => { const P = [...deck(BR.LEN - 46, BR.LEN - 2, -BL), ...IN], R = speeds(P); R.nodes = []; R.br = [0, 47]; return R; };
const lane = g => clamp(g.half * .5, 1.5, g.half - 1.5), curb = g => g.half - 1.45;
function path(gs, s0, s1, stop0, stop1) { // đường cong liền qua các đoạn, tấp vào lề ở hai đầu
  const P = [], put = (x, z) => { const l = P[P.length - 1]; if (!l || Math.hypot(l[0] - x, l[1] - z) > .05) P.push([x, z]); };
  gs.forEach((g, i) => {
    const a = i ? g.boxA : s0, z = i < gs.length - 1 ? g.L - g.boxB : s1, L = lane(g), C = curb(g), off = s => { let k = 0; if (!i && stop0) k = Math.max(k, 1 - (s - a - 4) / 14); if (i === gs.length - 1 && stop1) k = Math.max(k, 1 - (z - 5 - s) / 14); k = clamp(k, 0, 1); return L + (C - L) * k * k * (3 - 2 * k); };
    const n = Math.max(1, Math.ceil(Math.abs(z - a) / 2.5)); if (z > a) for (let j = 0; j <= n; j++) { const s = a + (z - a) * j / n, q = pos(g, s, off(s), {}); put(q.x, q.z); }
    if (i < gs.length - 1) { const h = gs[i + 1], e = pos(g, Math.max(a, z), off(Math.max(a, z)), {}), f = pos(h, h.boxA, lane(h), {}), c = g.b.round ? ring(g.b, e.x, e.z, e.dx, e.dz, f.x, f.z, f.dx, f.dz, 4.2) : curve(e.x, e.z, e.dx, e.dz, f.x, f.z, f.dx, f.dz); for (const [x, y] of c.p) put(x, y); }
  });
  const R = speeds(P); R.nodes = []; let s = 0; gs.forEach((g, i) => { s += (i < gs.length - 1 ? g.L : s1) - (i ? 0 : s0); if (i < gs.length - 1) R.nodes.push({ g, s }); }); return R;
}
function speeds(P) { // tốc độ tối đa tại từng điểm theo độ cong
  P = P.filter((p, i) => !i || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > .05); const R = line(P); R.v = P.map((p, i) => { const a = P[Math.max(0, i - 2)], c = P[Math.min(P.length - 1, i + 2)], t = Math.atan2(c[0] - p[0], c[1] - p[1]) - Math.atan2(p[0] - a[0], p[1] - a[1]), k = Math.abs(Math.atan2(Math.sin(t), Math.cos(t))); return i < 2 || i > P.length - 3 ? 99 : clamp(6.5 / Math.sqrt(k + .02), 7, 99); });
  return R;
}
export const near = P => { let b = null, d = 1e9; for (const t of trams) { const e = Math.hypot(t.wx - P.x, t.wz - P.z); if (e < d) { d = e; b = t; } } return b && { t: b, d }; };

export class Bus {
  // c: { P, say, snd, traffic, arrive(tram), board() }
  constructor(scene, mat, c) { this.c = c; this.scene = scene; this.st = null; this.want = null; this.x = this.z = 1e6; this.v = 0; this.l = LEN + .3; this.w = WID; this.id = 0; this.isBus = true; const o = busGeo(); this.view = new CarView(scene, mat, o); this.doors = [1.15, 1.8].map(z => { const m = new THREE.Mesh(o.door, mat); m.position.set(-WID, 0, z); this.view.lean.add(m); return m; }); this.view.g.visible = false; }
  get riding() { return this.st === 'chay' || this.st === 'toi'; }
  get busy() { return !!this.st && this.st !== 'di'; }
  call(from, to) { // xe từ đầu đường chạy tới trạm
    if (from.isle || to.isle) { const R = plan(from, to); if (!R) return false; this.ride = R; } else this.ride = null; if (from.isle) { this.from = from; this.to = to; this.start(callIsle(), 'den'); this.v = 9; this.open = 0; return true; }
    const gs = chain(from, to); if (!gs) return false; const g = from.g, a = Math.max(g.boxA, from.s - 38); this.from = from; this.to = to; this.gs = gs; this.start(path([g], a, from.s, false, true), 'den'); this.v = 9; this.open = 0; return true;
  }
  start(L, st) { this.L = L; this.s = 0; this.st = st; this.t = 0; this.hold = 0; this.view.g.visible = true; this.c.traffic.bus = this; along(L, 0, this); this.yaw = Math.atan2(this.dx, this.dz); this.place(0); }
  skip() { if (this.st === 'chay') { this.s = Math.max(this.s, this.L.len - 16); this.v = Math.min(this.v, 8); along(this.L, this.s, this); this.yaw = Math.atan2(this.dx, this.dz); this.place(0); } }
  get left() { return this.L ? Math.max(0, this.L.len - this.s) : 0; }
  end() { this.st = null; this.view.g.visible = false; this.c.traffic.bus = null; this.x = this.z = 1e6; }
  place(dt) {
    const f = along(this.L, Math.min(this.L.len, this.s + 2.4), {}), r = along(this.L, Math.max(0, this.s - 2.4), {}); let ty = Math.atan2(f.x - r.x, f.z - r.z); if (this.s < 2.4 || !dt) ty = this.s < 2.4 ? Math.atan2(this.dx, this.dz) : ty; const d = Math.atan2(Math.sin(ty - this.yaw), Math.cos(ty - this.yaw)); this.yaw += dt ? d * Math.min(1, dt * 9) : d; this.x = (f.x + r.x) / 2; this.z = (f.z + r.z) / 2; if (this.s < 2.4) { this.x = along(this.L, this.s, {}).x; this.z = along(this.L, this.s, {}).z; }
    this.dx = Math.sin(this.yaw); this.dz = Math.cos(this.yaw); const b = this.L.br, on = this.up = !!b && this.s > b[0] && this.s < b[1], q = on ? BR.along(this.x, this.z).s : 0, dir = this.dz > 0 ? 1 : -1; this.y = on ? BR.deckY(q) : this.z > 600 ? .17 : lift(this.x, this.z); this.deck = on ? { s: q, d: dir, v: this.v } : null; this.view.pose(this.x, this.y, this.z, this.yaw, clamp(d * 3, -.5, .5), 0, on ? -Math.atan(BR.slope(q)) * dir : -grade(this.x, this.z, this.dx, this.dz)); this.doors.forEach((m, i) => { m.position.z = 1.45 + (i ? 1 : -1) * (.33 + this.open * .5); m.position.x = -WID - .01 - this.open * .06; });
  }
  drive(dt, vmax) { // tăng tốc, chậm lại ở khúc cua, nhường và lách xe phía trước, đèn xanh ưu tiên
    const L = this.L, left = L.len - this.s; let want = Math.min(vmax, Math.sqrt(2 * 5 * Math.max(0, left)) + .25);
    for (let i = 0; i < L.p.length; i++) { const d = L.cum[i] - this.s; if (d < -2) continue; if (d > 40) break; want = Math.min(want, Math.sqrt(L.v[i] ** 2 + 2 * 6 * Math.max(0, d))); }
    for (const n of L.nodes || []) { const d = n.s - this.s; if (d > 0 && d < 60 && n.g.b.lit && signal(n.g.b, n.g.grp, this.c.traffic.time) !== 'g') { const k = n.g.grp ? 13 : 0, now = this.c.traffic.time; n.g.b.phase = ((-now - k) % 26 + 26) % 26; } }
    let gap = 99, who = null; for (const a of this.c.traffic.list) {
      if (a.slot || a.parked) continue; const X = a.x - this.x, Z = a.z - this.z, lg = X * this.dx + Z * this.dz, lt = -X * this.dz + Z * this.dx, need = WID + a.w + .35; if (lg < -LEN || lg > 30 || Math.abs(lt) > need) continue; if (Math.abs(lg) < LEN + a.l * .6) { if (Math.abs(lt) < WID + a.w * .6) this.c.traffic.kill(a); continue; }
      if (a.mode === 'seg') { const sg = a.dx * this.dx + a.dz * this.dz > 0 ? 1 : -1, h = a.seg.half, e = Math.sign(lt || 1) * sg, to = clamp(a.off + e * 5 * dt, .5 + a.seg.med, h - .4); if (Math.abs(to - a.off) > 1e-4) { a.off = to; a.tOff = to; } }
      if (Math.abs(lt) < WID + a.w && lg - LEN - a.l < gap) { gap = lg - LEN - a.l; who = a; }
    }
    if (who) { want = Math.min(want, Math.max(who.v * .9, Math.sqrt(2 * 5 * Math.max(0, gap - .8)))); if (this.v < 1.5 && gap < 3) { this.hold += dt; if (this.hold > .7) { this.c.traffic.kill(who); this.hold = 0; } } }
    this.v += clamp(want - this.v, -12 * dt, 5.5 * dt); this.s = Math.min(L.len, this.s + this.v * dt); along(L, this.s, this); this.place(dt); return left < .12 || (left < .6 && this.v < .5);
  }
  update(dt) {
    if (!this.st) return; const { P, snd } = this.c; this.t += dt; const slide = to => { this.open += clamp(to - this.open, -2.4 * dt, 2.4 * dt); };
    if (this.st === 'den') { if (this.drive(dt, 11)) { this.st = 'mo'; this.t = 0; this.v = 0; snd.door?.(); } }
    else if (this.st === 'mo') { // mở cửa, người chơi bước lên
      slide(1); this.place(0); const g = this.from.g, d = this.from.isle ? { x: this.x + this.dx * 1.45 - this.dz * 1.8, z: this.z + this.dz * 1.45 + this.dx * 1.8 } : pos(g, this.from.s + 1.45, g.half + .35, {}); if (this.t > .5) { const X = d.x - P.x, Z = d.z - P.z, D = Math.hypot(X, Z), k = Math.min(1, 3.4 * dt / (D || 1)); P.x += X * k; P.z += Z * k; if (D > .05) P.yaw = Math.atan2(X, Z); this.step = D > .1; if (D < .15 || this.t > 4) { this.step = false; this.st = 'chay'; this.t = 0; snd.door?.(); this.c.board(); const L = this.ride || path(this.gs, this.from.s, this.to.s, true, true); this.L = L; this.s = 0; this.hold = 0; } } }
    else if (this.st === 'chay') { slide(0); if (this.t > .5 && this.drive(dt, 27)) { this.st = 'toi'; this.t = 0; this.v = 0; snd.door?.(); } }
    else if (this.st === 'toi') { slide(1); this.place(0); if (this.t > .7) { const t = this.to, n = t.g.b.out.filter(h => h !== t.g.rev), h = n[Math.floor(Math.random() * n.length)]; this.c.arrive(t); this.L = t.isle ? outIsle(null) : h ? path([t.g, h], t.s, h.L - h.boxB, true, false) : path([t.g], t.s, t.g.L - t.g.boxB, true, false); this.s = 0; this.st = 'di'; this.t = 0; } }
    else if (this.st === 'di') { slide(0); if (this.t > 1.6 && (this.drive(dt, 10) || Math.hypot(this.x - P.x, this.z - P.z) > 70)) this.end(); }
  }
}
