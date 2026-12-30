// Dòng xe không theo làn: mỗi xe tự tìm khe trống theo phương ngang, kẹt thì leo lề.
import * as THREE from '../vendor/three.module.min.js';
import { nodes, samples, signal, pos, kind as gk, hitAt, findNode, postsNear, VH, quaRao } from './net.js';
import { lift, grade } from './spans.js';
import { depot } from './city.js';
import { BikeView, WalkView, CarView, randomRig, carGeo, baGacGeo, BAGAC, artCar, OTO, BRANDS, brandRider, MODELS, PEDS, POLICE } from './actors.js';

const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angd = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
const CARS = { sedan: [3, '#f0f0ec', '#2a2d36', '#b01f2a', '#8d949c', '#1f3f7a'], hatch: [3, '#e8402c', '#f2c12e', '#3fb0c8', '#f0f0ec', '#6fae3f'], suv: [3, '#2f4a3a', '#c4282f', '#f0f0ec', '#3a4250', '#a86a2c'], dien: [3, '#2f7fd8', '#e9edf0', '#d8362c', '#2fa88a', '#3a3d48'], mpv: [2, '#b9bcc4', '#f0f0ec', '#5a2430', '#2c3a55'], pickup: [1.4, '#e06a1f', '#2456a8', '#26272e', '#f0f0ec'], van: [.9, '#f0f0ec', '#b9bcc4'], tai: [1.2, '#2f7fc4', '#2f9a5f', '#d8412f'], taxi: [2.2, '#2fa35a', '#f0c21c', '#f4f4ee'] };
const CT = Object.values(CARS).reduce((n, c) => n + c[0], 0);
function pickCar() { if (Math.random() < .5) { const m = OTO[Math.random() < .45 ? 0 : 1]; return artCar(m.id, m.paints[Math.random() < .3 ? 0 : Math.floor(Math.random() * m.paints.length)]); } let r = Math.random() * CT; for (const [k, [w, ...cs]] of Object.entries(CARS)) if ((r -= w) <= 0) { const c = cs[Math.floor(Math.random() * cs.length)]; return k === 'taxi' ? carGeo(Math.random() < .5 ? 'mpv' : 'sedan', c, true) : carGeo(k, c); } return carGeo('sedan', '#f0f0ec'); }
let uid = 1;
const pt = (g, s, off) => pos(g, s, off, {});
// đường cong mềm từ (x0,z0,hướng d0) tới (x1,z1,hướng d1)
export function curve(x0, z0, d0x, d0z, x1, z1, d1x, d1z) {
  const D = Math.hypot(x1 - x0, z1 - z0), dt = d0x * d1z - d0z * d1x; let cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, p = [];
  if (Math.abs(dt) > .2) { const t = ((x1 - x0) * d1z - (z1 - z0) * d1x) / dt; if (t > 0 && t < D * 1.5) { cx = x0 + d0x * t; cz = z0 + d0z * t; } }
  const uturn = d0x * d1x + d0z * d1z < -.7; if (uturn) { cx += d0x * D * .9; cz += d0z * D * .9; }
  for (let i = 0; i <= 14; i++) { const t = i / 14, u = 1 - t; p.push([u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * z0 + 2 * u * t * cz + t * t * z1]); } return line(p);
}
export function line(p) { const cum = [0]; for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, cum, len: cum[cum.length - 1] }; }
export function along(L, s, o) { let i = 0; while (i < L.p.length - 2 && L.cum[i + 1] < s) i++; const a = L.p[i], b = L.p[i + 1], l = L.cum[i + 1] - L.cum[i] || 1, t = clamp((s - L.cum[i]) / l, 0, 1); o.x = a[0] + (b[0] - a[0]) * t; o.z = a[1] + (b[1] - a[1]) * t; o.dx = (b[0] - a[0]) / l; o.dz = (b[1] - a[1]) / l; return o; }
// đi vòng xoay ngược chiều kim đồng hồ quanh đảo
export function ring(n, x0, z0, d0x, d0z, x1, z1, d1x, d1z, lane) {
  const a0 = Math.atan2(z0 - n.z, x0 - n.x); let sw = a0 - Math.atan2(z1 - n.z, x1 - n.x); sw = ((sw % 6.2832) + 6.2832) % 6.2832; if (sw < .3) sw += 6.2832; const r = n.round.r + lane, m = Math.min(.55, sw * .45), A = a0 - m, B = a0 - sw + m, on = a => [n.x + Math.cos(a) * r, n.z + Math.sin(a) * r], [ex, ez] = on(A), [fx, fz] = on(B), p = [...curve(x0, z0, d0x, d0z, ex, ez, Math.sin(A), -Math.cos(A)).p], k = Math.ceil((A - B) * 6);
  for (let i = 1; i < k; i++) p.push(on(A - (A - B) * i / k)); p.push(...curve(fx, fz, Math.sin(B), -Math.cos(B), x1, z1, d1x, d1z).p); return line(p.filter((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > .02));
}
// lưu lượng theo giờ: 1 là cao điểm. [giờ, mức]
const FLOW = [[0, .05], [4.5, .06], [5.7, .35], [6.5, 1], [7.9, 1], [8.7, .5], [10.6, .38], [11.2, .72], [12.2, .62], [13.3, .32], [15.6, .42], [16.6, 1], [18.3, 1], [19.3, .58], [20.8, .36], [22.3, .14], [24, .05]];
export function flow(h) { let i = 0; while (i < FLOW.length - 2 && FLOW[i + 1][0] <= h) i++; const [a, x] = FLOW[i], [b, y] = FLOW[i + 1]; return x + (y - x) * (h - a) / (b - a); }
const DENS = { 5: 3.8, 4: 2.8, 3: 2.8, 2: 1.6, 1: .7 };

export class Traffic {
  constructor(scene, mat) {
    this.scene = scene; this.mat = mat; this.list = []; this.time = 0; this.max = 150; this.flow = .5; this.radius = 52; this.events = () => {};
    this.stats = { jam: 0, climb: 0 };
    this.initPolice(); this.initDepot(); this.initPeds();
  }
  /* ---- sinh và hủy xe quanh người xem ---- */
  addAt(seg, s, kind = 'bike', rig) {
    const car = kind !== 'bike', a = { id: uid++, kind, seg, s, mode: 'seg', v: 5, w: kind === 'car' ? .92 : car ? .7 : .37, l: kind === 'car' ? 2.05 : car ? 1.7 : 1.02, v0: car ? rnd(5.5, 7.5) : rnd(6, 10.5), climber: !car && Math.random() < .3, creep: Math.random() < .45 ? rnd(.6, 3.4) : 0, off: 0, tOff: 0, think: Math.random() * .3, stuck: 0, lean: 0, steer: 0, yaw: 0, y: 0, ghost: 0 };
    this.route(a); a.off = a.tOff = clamp(a.pref, ...this.range(a)); this.place(a); a.yaw = Math.atan2(a.dx, a.dz);
    if (kind === 'bike') a.view = new BikeView(this.scene, this.mat, rig || randomRig());
    else { const o = kind === 'car' ? pickCar() : { body: baGacGeo(), driver: BAGAC }; if (o.len) { a.l = o.len + .1; a.w = o.w + .02; } a.view = new CarView(this.scene, this.mat, o); }
    this.list.push(a); return a;
  }
  kill(a) { this.scene.remove(a.view.g); a.dead = true; }
  populate(cx, cz, first) {
    const R = this.radius;
    for (const a of this.list) if (!a.slot && Math.hypot(a.x - cx, a.z - cz) > R + 14) this.kill(a);
    this.list = this.list.filter(a => !a.dead);
    if (!this.near || first || Math.hypot(cx - this.nx, cz - this.nz) > 8) { this.nx = cx; this.nz = cz; this.near = samples.filter(q => Math.hypot(q.x - cx, q.z - cz) < R && q.s > q.g.boxA + 2 && q.s < q.g.L - q.g.boxB - 8); this.cap = Math.min(this.max, this.near.reduce((n, q) => n + DENS[q.g.k], 0)) * .3; }
    const lim = Math.max(1, Math.round(this.cap * this.flow)); if (this.list.length > lim * 1.08 + 1) { let n = 0; for (const a of this.list) if (n < 2 && !a.slot && !a.fine && Math.hypot(a.x - cx, a.z - cz) > R - 16) { this.kill(a); n++; } if (n) this.list = this.list.filter(a => !a.dead); }
    if (this.near.length) for (let t = 0; t < (first ? 900 : 8) && this.list.length < lim; t++) {
      const q = this.near[Math.floor(Math.random() * this.near.length)], seg = q.g; if (Math.random() * 3.8 > DENS[seg.k]) continue;
      const s = q.s + rnd(0, 6), { x, z, dx, dz } = pt(seg, s, 0), d = Math.hypot(x - cx, z - cz);
      if (d > R || (!first && d < R - 14)) continue; if (!first && (x - cx) * dx + (z - cz) * dz > 0 && Math.random() < .75) continue;
      const r = Math.random(), kind = r < .15 && seg.k > 1 ? 'car' : r < .18 ? 'bagac' : 'bike';
      if (this.list.some(o => Math.hypot(o.x - x, o.z - z) < (kind === 'bike' ? 3.2 : 6))) continue;
      this.addAt(seg, s, kind);
    }
  }
  route(a) { // chọn hướng ở nút giao kế tiếp
    const g = a.seg, h = g.half, e = pt(g, g.L, 0); let o = g.b.out.filter(s => s !== g.rev); if (!o.length) o = [g.rev];
    const D = o.map(s => { const q = pt(s, 0, 0); return [q.dx * e.dx + q.dz * e.dz, q.dx * e.rx + q.dz * e.rz]; }), w = o.map((s, i) => (D[i][0] > .5 ? 3.4 : D[i][1] > 0 ? 1.7 : 1.3) * (s.half - 3));
    let k = Math.random() * w.reduce((x, y) => x + y, 0), i = 0; while (i < w.length - 1 && (k -= w[i]) > 0) i++;
    a.next = o[i]; const r = D[i][1]; a.turn = g.b.round ? 2 : a.next === g.rev ? -1 : r > .5 ? 1 : r < -.5 ? -1 : 0; a.pref = a.turn === 1 ? rnd(h * .62, h - .7) : a.turn < 0 ? rnd(.8 + g.med, h * .42) : rnd(1 + g.med, h - .8);
  }
  range(a) { const h = a.seg.half, m = a.w + .28; return [m + a.seg.med, h - m]; }
  place(a) { if (a.mode === 'seg') pos(a.seg, a.s, a.off, a); else along(a.path, a.s, a); }
  startTurn(a) {
    const g = a.seg, n = a.next, h = n.half, lo = a.w + .3 + n.med; let o2 = clamp(a.turn === 1 ? rnd(h * .5, h - .9) : a.turn < 0 ? rnd(h * .2, h * .7) : a.turn === 2 ? rnd(h * .3, h - .8) : a.off * h / g.half, lo, h - lo);
    for (let t = 0; t < 4; t++) { const q = pt(n, n.boxA, o2); a.path = g.b.round ? ring(g.b, a.x, a.z, a.dx, a.dz, q.x, q.z, q.dx, q.dz, clamp(6 - a.off * .5 + t, 1.8, 6)) : curve(a.x, a.z, a.dx, a.dz, q.x, q.z, q.dx, q.dz); if (!a.path.p.some(([x, z]) => gk(x, z) !== 1)) break; o2 = Math.max(lo, o2 * .72); }
    a.path.o2 = o2; a.mode = 'turn'; a.s = 0;
  }
  policed(g) { return this.cops.some(c => c.seg === g); }

  /* ---- bước mô phỏng ---- */
  update(dt, player, cx, cz) {
    this.time += dt; this.populate(cx, cz);
    const all = this.list, extra = player ? [player] : []; if (this.bus) extra.push(this.bus); let jam = 0, climb = 0;
    for (const n of nodes) n.jam = 0; for (const a of all) if (a.mode === 'turn' && a.stuck > .8) a.seg.b.jam++; // nút đang kẹt thì chờ sau vạch
    for (const a of all) this.step(a, dt, all, extra, player);
    for (const a of all) { if (a.v < .6) jam++; if (a.climb) climb++; }
    this.stats.jam = jam; this.stats.climb = climb;
    this.list = all.filter(a => !a.dead);
    this.updatePolice(dt, player); this.updateDepot(dt, cx, cz); this.updatePeds(dt, player, cx, cz);
  }
  step(a, dt, all, extra, player) {
    if (a.parked) return;
    const g = a.seg, dx = a.dx, dz = a.dz, rx = -dz, rz = dx, near = [];
    const see = (o) => {
      if (o === a || o.parked) return; const X = o.x - a.x, Z = o.z - a.z; if (X * X + Z * Z > 144) return;
      const lg = X * dx + Z * dz, lt = X * rx + Z * rz; near.push({ o, lg, lt, al: o.dx * dx + o.dz * dz, len: a.l + (o.l || .4), wid: a.w + (o.w || .35) });
    };
    for (const o of all) see(o); for (const o of extra) see(o); if (a.climb) for (const o of this.peds) see(o);
    const seg = a.mode === 'seg', stopS = g.L - g.boxB - a.l - .7;
    const free = d => { // khoảng trống phía trước nếu lệch ngang d
      let f = 14;
      for (const n of near) {
        if (n.lg < .25 || Math.abs(n.lt - d) > n.wid + .1) continue;
        if (!seg && n.o.isPlayer && a.ghost > 0) continue; if (!seg && !n.o.isPlayer) { if (a.ghost > 0) continue; if (Math.abs(n.al) < .6 && n.o.id > a.id && n.lg > 1) continue; if (n.al < -.6 && n.o.id > a.id) continue; }
        if (seg && n.al < -.5 && n.o.mode === 'seg' && !n.o.isPlayer) continue;
        const along = Math.abs(n.al) > .6 ? n.len : a.l + Math.max(n.o.w || .4, (n.o.l || .4) * .6);
        f = Math.min(f, n.lg - along);
      } return f;
    };
    let gap, vmax = a.v0;
    if (seg) {
      let [lo, hi] = this.range(a); const walk = g.half + 2.9;
      if (a.climb) { lo = g.half + 2.2; hi = g.half + 3.4; if (a.s > stopS - 2.5 || gk(a.x + dx * 3 + rx * (walk - a.off), a.z + dz * 3 + rz * (walk - a.off)) !== 3) { a.climb = false; lo = .6 + g.med; hi = walk; } }
      if (a.slotGo) { lo = 0; hi = 99; }
      a.think -= dt;
      if (a.think <= 0) {
        a.think = rnd(.2, .4); let best = -1e9, bo = a.off;
        const opts = a.kind === 'bike' ? [0, -.55, .55, -1.1, 1.1, -1.8, 1.8] : [0, -.8, .8];
        for (const d of opts) {
          const o = a.off + d; if (o < lo - .01 || o > hi + .01) continue;
          if (d && near.some(n => Math.abs(n.lg) < n.len * .85 && (n.lt * d > 0) && Math.abs(n.lt) < Math.abs(d) + n.wid)) continue;
          const f = Math.min(free(d), 11), sc = f - Math.abs(d) * .5 - Math.abs(o - a.pref) * (a.climb ? 0 : .42) - (a.fine ? Math.abs(o - (g.half - .6)) * 3 : 0); if (sc > best) { best = sc; bo = o; }
        }
        a.tOff = clamp(bo, lo, hi);
        if (a.off < lo - .3 || a.off > hi + .3) a.tOff = clamp(a.off, lo, hi);
        // leo lề khi kẹt: 30% người lái, chỉ khi không có CSGT
        if (a.climber && !a.climb && a.stuck > .9 && !a.fine && a.off > g.half - 3 && a.s > g.boxA + 4 && a.s < stopS - 5.5 && !this.policed(g) && g.b.lit) {
          const bx = a.x + dx * 1.6 + rx * (g.half + 1 - a.off), bz = a.z + dz * 1.6 + rz * (g.half + 1 - a.off);
          if (gk(bx, bz) === 3 && gk(bx + dx * 9 + rx * 2, bz + dz * 9 + rz * 2) === 3 && !hitAt(bx, bz, 1.1) && !near.some(n => n.lt > .2 && n.lt < 3.4 && Math.abs(n.lg - .5) < 1.7 && n.o.kind)) { a.climb = true; a.stuck = 0; a.tOff = walk; }
        }
      }
      gap = free(0);
      const crossing = a.climb && a.off < g.half + 2; if (crossing) gap = Math.max(gap, 3);
      const sg = signal(g.b, g.grp, this.time), cop = this.policed(g), line = stopS + (cop ? 0 : a.creep);
      if (g.b.lit && (sg === 'r' || (sg === 'y' && line - a.s > a.v * a.v / 9)) && a.s < line + .6) gap = Math.min(gap, line - a.s);
      if (g.b.jam > 3 && a.s < stopS + .3) gap = Math.min(gap, stopS - a.s);
      if (a.climb) vmax = 4.2; if (a.fine) gap = Math.min(gap, a.fine.s - a.s);
      if (a.slotGo) { const r = a.slotGo.s - a.s; a.tOff = r < 9 ? a.slotGo.off : g.half - .7; vmax = clamp(r * .9, .9, 6); if (r < 9) gap = Math.max(gap, r); if (r < .12) { a.v = 0; a.off += (a.slotGo.off - a.off) * Math.min(1, dt * 5); if (Math.abs(a.off - a.slotGo.off) < .12) { this.arrive(a); return; } } }
      // giữ khoảng cách hai bên hông
      for (const n of near) if (Math.abs(n.lg) < n.len * .8 && Math.abs(n.lt) < n.wid + .06 && Math.abs(n.lt) > .02 && !a.slotGo) a.off -= Math.sign(n.lt) * dt * .45;
      if (!a.climb && !a.slotGo && a.off < g.half) a.off = clamp(a.off, .5 + g.med, g.half - .4);
      const rate = Math.max(crossing || a.slotGo ? .9 : 0, Math.min(1.7, a.v * .4)); a.off += clamp(a.tOff - a.off, -rate * dt, rate * dt);
    } else { gap = free(0); vmax = a.turn ? 5.4 : a.v0; a.ghost -= dt; }
    const want = Math.min(vmax, gap <= .3 ? 0 : Math.sqrt(2 * 3.2 * (gap - .3))), pv = a.v;
    a.v += clamp(want - a.v, -9 * dt, 2.6 * dt); if (a.v < .02) a.v = 0; a.s += a.v * dt;
    a.stuck = a.v < .5 ? a.stuck + dt : 0; if (!seg && a.stuck > 2) { a.ghost = 1.6; a.stuck = 0; }
    if (a.mode === 'seg') {
      if (a.s >= g.L - g.boxB - .6) { a.climb = false; this.place(a); this.startTurn(a); }
    } else if (a.s >= a.path.len) { const p = a.path; a.s = a.next.boxA + (a.s - p.len); a.seg = a.next; a.mode = 'seg'; a.off = a.tOff = p.o2; this.route(a); }
    const ox = a.x, oz = a.z; this.place(a);
    // góc xe theo hướng chuyển động thật, bánh trước xoay trước rồi thân theo sau
    const mx = a.x - ox, mz = a.z - oz, mv = Math.hypot(mx, mz); let ty = a.yaw; if (mv > dt * .25) ty = Math.atan2(mx, mz);
    const d = angd(ty, a.yaw), turn = clamp(d, -2.6 * dt, 2.6 * dt) * Math.min(1, .25 + a.v / 3); a.yaw += turn;
    a.steer += (clamp(d * 2.4, -.7, .7) - a.steer) * Math.min(1, dt * 9); a.lean += (clamp(-turn / dt * a.v * .055, -.45, .45) - a.lean) * Math.min(1, dt * 6);
    const up = a.mode === 'seg' && a.off > a.seg.half ? .15 : 0; a.y += (up - a.y) * Math.min(1, dt * 12);
    a.view.pose(a.x, a.y + lift(a.x, a.z), a.z, a.yaw, a.steer, a.lean, clamp((pv - a.v) / dt * .012, -.05, .07) - grade(a.x, a.z, a.dx, a.dz));
  }

  /* ---- CSGT ---- */
  initPolice() {
    this.cops = [];
    for (const [a, b, r] of [['Hùng Vương', 'Nguyễn Trãi', 'Hùng Vương'], ['Hùng Vương', 'Ngô Quyền', 'Hùng Vương'], ['Hùng Vương', 'Thủ Khoa Huân', 'Hùng Vương'], ['Hùng Vương', 'Lê Văn Nghề', 'Hùng Vương'], ['Lê Lợi', '30 Tháng 4', 'Lê Lợi'], ['Ấp Bắc', 'Trần Hưng Đạo', 'Ấp Bắc'], ['Lê Lợi', 'Nguyễn Trãi', 'Lê Lợi'], ['Ấp Bắc', 'Nguyễn Thị Thập', 'Ấp Bắc'], ['Ấp Bắc', 'Lý Thường Kiệt', 'Ấp Bắc'], ['Nguyễn Trung Trực', 'Nguyễn Huỳnh Đức', 'Nguyễn Trung Trực'], ['Đinh Bộ Lĩnh', 'Trưng Trắc', 'Đinh Bộ Lĩnh']]) {
      const n = findNode(a, b); if (!n || !n.lit) continue; const g = n.out.filter(s => s.name === r).map(s => s.rev).sort((x, y) => { const f = s => { const q = pt(s, s.L, 0); return q.rx + q.rz; }; return f(x) - f(y); })[0]; if (!g || g.L < 44) continue;
      const s = g.L - g.boxB - 6.4, h = pt(g, s, g.half + 2.1); if (gk(h.x, h.z) !== 3) continue; const yaw = Math.atan2(-h.rx, -h.rz), v = new BikeView(this.scene, this.mat, { model: 'ex150', paint: '#e4e4e4', rider: null }), m = pt(g, s - 4, g.half + 3.4); v.pose(m.x, .15, m.z, yaw + .5, .4, .08); n.police = true;
      this.cops.push({ node: n, seg: g, s, hx: h.x, hz: h.z, x: h.x, z: h.z, rx: h.rx, rz: h.rz, yaw, st: 'idle', t: 0, cool: 4, view: new WalkView(this.scene, this.mat, POLICE) });
    }
  }
  updatePolice(dt, player) {
    for (const c of this.cops) {
      c.cool -= dt; let sp = 0, tx = c.hx, tz = c.hz;
      if (c.st === 'idle' && c.cool < 0) { // bắt lỗi xe không đội nón bảo hiểm hoặc bị chọn kiểm tra
        const a = this.list.find(a => a.kind === 'bike' && !a.slot && a.mode === 'seg' && a.seg === c.seg && a.s < c.s - 7 && a.s > c.s - 20 && a.off > c.seg.half * .4 && a.v > 1.5 && (a.view.rig.noHelmet || Math.random() < .02));
        if (a) { a.fine = { s: c.s - 1.2 }; c.st = 'call'; c.a = a; c.t = 0; this.events('whistle', c); }
      }
      if (c.st === 'call') { c.t += dt; if (c.a.dead || c.t > 14) { if (c.a.fine) c.a.fine = null; c.st = 'idle'; c.cool = 6; } else if (c.a.v < .2 && c.t > 1 && Math.abs(c.a.s - c.a.fine.s) < 2.5) { c.st = 'write'; c.t = 0; } }
      if (c.st === 'write') { c.t += dt; tx = c.a.x + c.rx * .95; tz = c.a.z + c.rz * .95; if (c.t > 2 && !c.told) { c.told = true; this.events('fineAI', c); } if (c.t > 6 || c.a.dead) { c.a.fine = null; c.st = 'idle'; c.cool = rnd(14, 26); c.told = false; } }
      if (c.st === 'player' && player) { const d = Math.hypot(player.x - c.x, player.z - c.z); if (d > 1.7) { tx = player.x; tz = player.z; } else { tx = c.x; tz = c.z; c.yaw = Math.atan2(player.x - c.x, player.z - c.z); } }
      const X = tx - c.x, Z = tz - c.z, D = Math.hypot(X, Z); if (D > .15) { sp = c.st === 'player' ? 3 : 1.6; const k = Math.min(1, sp * dt / D); c.x += X * k; c.z += Z * k; c.yaw = Math.atan2(X, Z); } else if (c.st === 'idle') c.yaw = Math.atan2(-c.rx, -c.rz); else if (c.st === 'write') c.yaw = Math.atan2(c.a.x - c.x, c.a.z - c.z);
      c.view.pose(c.x, gk(c.x, c.z) === 1 ? 0 : .15, c.z, c.yaw, sp, dt);
    }
  }

  /* ---- bãi xe công nghệ trước quán hủ tiếu ---- */
  initDepot() {
    const g = depot.g; this.slots = BRANDS.map((b, i) => ({ i, brand: b.id, seg: g, s: depot.s0 + i * 1.75, off: g.half + 3.1, st: 'empty', t: 1 + i * .7 }));
    for (const sl of this.slots) { const o = brandRider(sl.brand), w = { ...o }; delete w.cargo; delete w.mask; delete w.helmet; sl.walkO = w; sl.helmO = { ...w, helmet: o.helmet, mask: o.mask }; sl.wv = new WalkView(this.scene, this.mat, w); sl.wv.g.visible = false; this.fillSlot(sl); }
  }
  slotRig(sl, rider) { const m = MODELS[(sl.i * 3) % MODELS.length]; return { model: m.id, paint: BRANDS[sl.i].c, rider: rider ? brandRider(sl.brand) : null, brand: sl.brand }; }
  fillSlot(sl) {
    const a = this.addAt(sl.seg, sl.s, 'bike', this.slotRig(sl, false)); a.slot = sl; a.parked = true; a.off = sl.off; this.place(a); a.v = 0; a.climber = false; a.creep = 0; a.y = .15; a.yaw = Math.atan2(-a.rx, -a.rz) + .5; a.view.pose(a.x, .15, a.z, a.yaw, .4, .08);
    a.pref = 2.5; sl.a = a; sl.st = 'parked'; sl.t = rnd(3, 5) + sl.i * 1.1;
  }
  arrive(a) { const sl = a.slot; a.parked = true; a.slotGo = null; a.v = 0; sl.st = 'off'; sl.t = 1.1; a.view.pose(a.x, .15, a.z, a.yaw, .3, 0); }
  updateDepot(dt, cx, cz) {
    for (const sl of this.slots) {
      const g = sl.seg, a = sl.a; sl.t -= dt; const dq = pt(g, depot.s0 + 4 + sl.i * .4, g.half + VH + .1), door = [dq.x, dq.z], bx = a ? a.x + a.rx * .75 : 0, bz = a ? a.z + a.rz * .75 : 0;
      const go = (x, z) => { const X = x - sl.wx, Z = z - sl.wz, D = Math.hypot(X, Z), k = Math.min(1, 1.5 * dt / (D || 1)); sl.wx += X * k; sl.wz += Z * k; if (D > .05) sl.wyaw = Math.atan2(X, Z); sl.wv.pose(sl.wx, .15, sl.wz, sl.wyaw || 0, D > .08 ? 1.5 : 0, dt); return D < .1; };
      if (sl.st === 'parked' && sl.t < 0) { sl.st = 'out'; [sl.wx, sl.wz] = door; sl.wv.set(sl.walkO); sl.wv.g.visible = true; }
      else if (sl.st === 'out') { if (go(bx, bz)) { sl.st = 'helmet'; sl.t = 1.1; } }
      else if (sl.st === 'helmet') { if (sl.t < .6) sl.wv.set(sl.helmO); if (sl.t < 0) { sl.wv.g.visible = false; a.view.set(this.slotRig(sl, true)); a.parked = false; a.slot = null; a.tOff = g.half - .8; a.climb = false; a.v = .8; a.stuck = 0; sl.a = null; sl.st = 'empty'; sl.t = rnd(7, 14); } }
      else if (sl.st === 'empty' && sl.t < 0) { if (Math.hypot(dq.x - cx, dq.z - cz) > 75) this.fillSlot(sl); else { const b = this.addAt(g, Math.max(g.boxA + 2, depot.s0 - 34), 'bike', this.slotRig(sl, true)); b.slot = sl; b.slotGo = sl; b.climber = false; sl.a = b; sl.st = 'coming'; } }
      else if (sl.st === 'coming' && a.dead) { sl.a = null; sl.st = 'empty'; sl.t = 3; }
      else if (sl.st === 'off' && sl.t < 0) { a.view.set(this.slotRig(sl, false)); sl.wx = bx; sl.wz = bz; sl.wv.set(sl.helmO); sl.wv.g.visible = true; sl.st = 'unhelm'; sl.t = .8; }
      else if (sl.st === 'unhelm') { go(bx, bz); if (sl.t < 0) { sl.wv.set(sl.walkO); sl.st = 'in'; } }
      else if (sl.st === 'in') { if (go(...door)) { sl.wv.g.visible = false; sl.st = 'parked'; sl.t = rnd(6, 13); } }
    }
  }

  /* ---- người đi bộ trên vỉa hè quanh người chơi ---- */
  initPeds() {
    for (const n of nodes) n.fan = [...n.out].sort((a, b) => { const f = g => { const q = pt(g, 0, 0); return Math.atan2(q.dz, q.dx); }; return f(a) - f(b); });
    this.peds = Array.from({ length: matchMedia('(pointer:coarse)').matches ? 26 : 46 }, (_, i) => ({ g: null, s: 0, d: 1, o: 0, sp: rnd(.7, 1.25), w: .3, l: .3, wait: 0, view: new WalkView(this.scene, this.mat, PEDS[i % 5 === 0 ? i / 5 % 4 : Math.floor(Math.random() * PEDS.length)]), x: 1e6, z: 1e6, dx: 0, dz: 1, v: 1, sx: 0 }));
  }
  updatePeds(dt, player, cx, cz) {
    const R = 56;
    const act = Math.round(this.peds.length * Math.min(1, .16 + 1.1 * this.flow)); let pi = 0;
    for (const p of this.peds) {
      if (pi++ >= act) { if (p.g && Math.hypot(p.x - cx, p.z - cz) < 34) ; else { p.g = null; p.x = p.z = 1e6; p.view.g.visible = false; continue; } }
      if (!p.g || Math.hypot(p.x - cx, p.z - cz) > R + 6) { // sinh lại ở mép tầm nhìn
        p.view.g.visible = false; if (!this.near.length) continue; const far = this.pedInit !== undefined && Math.hypot(cx - this.pedInit[0], cz - this.pedInit[1]) < 40; let ok = false;
        for (let t = 0; t < 4 && !ok; t++) { const q = this.near[Math.floor(Math.random() * this.near.length)], o = q.g.half + rnd(2.3, VH - 1.9), e = pt(q.g, q.s, o), d = Math.hypot(e.x - cx, e.z - cz); if (d > R || (far && d < 38) || gk(e.x, e.z) !== 3 || hitAt(e.x, e.z, .4)) continue; Object.assign(p, { g: q.g, s: q.s, d: Math.random() < .5 ? 1 : -1, o: o - q.g.half, path: null, x: e.x, z: e.z, sx: 0 }); ok = true; } if (!ok) { p.g = null; p.x = 1e6; continue; } p.view.g.visible = true;
      }
      p.wait -= dt; if (Math.random() < dt * .03) p.wait = rnd(1, 4);
      if (player && Math.hypot(player.x - p.x, player.z - p.z) < 1.5 && player.v > 1 && p.wait < .3) { p.wait = 1.4; this.events('scare', p); }
      const v = p.wait > 0 ? 0 : p.sp; let q;
      if (p.path) { p.t += v * dt; q = along(p.path, p.t, {}); if (p.t >= p.path.len) { p.g = p.ng; p.s = p.ns; p.path = null; } }
      else {
        const g = p.g; p.s += p.d * v * dt; q = pt(g, p.s, g.half + p.o); q.dx *= p.d; q.dz *= p.d;
        if (v && !p.lui && this.chan(p.x, p.z, q.x + q.dx * .5, q.z + q.dz * .5)) { p.d *= -1; p.lui = 1.2; p.wait = rnd(.3, 1); q.dx *= -1; q.dz *= -1; } p.lui = Math.max(0, (p.lui || 0) - dt);
        if (p.d > 0 ? p.s > g.L - g.cutB - 1 : p.s < g.cutA + 1) { // tới góc phố thì rẽ theo vỉa hè
          const n = p.d > 0 ? g.b : g.a, F = n.fan, i = F.indexOf(p.d > 0 ? g.rev : g), h = p.d > 0 ? F[(i - 1 + F.length) % F.length] : F[(i + 1) % F.length].rev; p.ng = h; p.ns = p.d > 0 ? h.cutA + 1.2 : h.L - h.cutB - 1.2; const e = pt(h, p.ns, h.half + p.o); p.path = curve(q.x, q.z, q.dx, q.dz, e.x, e.z, e.dx * p.d, e.dz * p.d); p.t = 0;
          let a = q; for (let t = .5; t < p.path.len; t += .5) { const c = along(p.path, t, {}); if (this.chan(a.x, a.z, c.x, c.z)) { p.path = null; p.d *= -1; p.lui = 1.2; p.s += p.d * .6; q.dx *= -1; q.dz *= -1; break; } a = c; } // góc này vướng lan can hay mép nước thì quay lại
        }
      }
      p.dx = q.dx; p.dz = q.dz; let sx = 0; for (const c of postsNear(q.x, q.z)) if (c.r) { const X = c.x - q.x, Z = c.z - q.z, lg = X * p.dx + Z * p.dz, lt = -X * p.dz + Z * p.dx; if (lg > -c.r - .4 && lg < c.r + 1.2 && Math.abs(lt) < c.r + .35) { sx = lt > 0 ? lt - c.r - .4 : lt + c.r + .4; break; } }
      p.sx += (sx - p.sx) * Math.min(1, dt * 3); if (p.sx && this.chan(q.x, q.z, q.x - p.dz * p.sx, q.z + p.dx * p.sx)) p.sx = 0; p.x = q.x - p.dz * p.sx; p.z = q.z + p.dx * p.sx; p.v = v; p.view.pose(p.x, (gk(p.x, p.z) === 1 ? 0 : .15) + lift(p.x, p.z), p.z, Math.atan2(p.dx, p.dz), v, dt);
    }
    this.pedInit = [cx, cz];
  }
  chan(ax, az, bx, bz) { return gk(bx, bz) === 2 || quaRao(ax, az, bx, bz); }
}
