// Dòng xe không theo làn: mỗi xe tự tìm khe trống theo phương ngang, kẹt thì leo lề.
import * as THREE from '../vendor/three.module.min.js';
import { segs, nodes, signal, circles, N, segBetween } from './city.js';
import { BikeView, WalkView, randomRig, carGeo, baGacGeo, BRANDS, brandRider, MODELS, PEDS, POLICE, SCALE } from './actors.js';

const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angd = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
const CARS = ['#e8e8e6', '#2a2c34', '#b9bcc4', '#7a1f28', '#2fa35a'];
let uid = 1;

export class Traffic {
  constructor(scene, mat) {
    this.scene = scene; this.mat = mat; this.list = []; this.time = 0; this.max = 150; this.radius = 52; this.events = () => {};
    this.stats = { jam: 0, climb: 0 };
    this.initPolice(); this.initDepot(); this.initPeds();
  }
  /* ---- sinh và hủy xe quanh người xem ---- */
  addAt(seg, s, kind = 'bike', rig) {
    const car = kind !== 'bike', a = { id: uid++, kind, seg, s, mode: 'seg', v: 5, w: kind === 'car' ? .92 : car ? .7 : .37, l: kind === 'car' ? 2.05 : car ? 1.7 : 1.02, v0: car ? rnd(5.5, 7.5) : rnd(6, 10.5), climber: !car && Math.random() < .3, creep: Math.random() < .45 ? rnd(.6, 3.4) : 0, off: 0, tOff: 0, think: Math.random() * .3, stuck: 0, lean: 0, steer: 0, yaw: Math.atan2(seg.ux, seg.uz), y: 0, ghost: 0 };
    this.route(a); a.off = a.tOff = clamp(a.pref, ...this.range(a)); this.place(a);
    if (kind === 'bike') a.view = new BikeView(this.scene, this.mat, rig || randomRig());
    else { const m = new THREE.Mesh(kind === 'car' ? carGeo(CARS[a.id % 5], a.id % 5 === 4) : baGacGeo(), this.mat); m.castShadow = m.receiveShadow = true; this.scene.add(m); a.view = { g: m, pose: (x, y, z, yaw) => { m.position.set(x, y, z); m.rotation.y = Math.round(yaw * 32 / Math.PI) * Math.PI / 32; } }; }
    this.list.push(a); return a;
  }
  kill(a) { this.scene.remove(a.view.g); a.dead = true; }
  populate(cx, cz, first) {
    const R = this.radius;
    for (const a of this.list) if (!a.slot && Math.hypot(a.x - cx, a.z - cz) > R + 14) this.kill(a);
    this.list = this.list.filter(a => !a.dead);
    for (let t = 0; t < (first ? 1500 : 24) && this.list.length < this.max; t++) {
      const seg = segs[Math.floor(Math.random() * segs.length)]; if (seg.b.edge && Math.random() < .5) continue;
      if (Math.random() > (seg.half - 2) / 5) continue;
      const s = rnd(seg.boxA + 2, seg.L - seg.boxB - 2), x = seg.a.x + seg.ux * s, z = seg.a.z + seg.uz * s, d = Math.hypot(x - cx, z - cz);
      if (d > R || (!first && d < R - 16)) continue; if (!first && (x - cx) * seg.ux + (z - cz) * seg.uz > 0 && Math.random() < .75) continue;
      const r = Math.random(), kind = r < .05 ? 'car' : r < .075 ? 'bagac' : 'bike';
      if (this.list.some(o => Math.hypot(o.x - x, o.z - z) < (kind === 'bike' ? 3.2 : 6))) continue;
      this.addAt(seg, s, kind);
    }
  }
  route(a) { // chọn hướng ở ngã tư kế tiếp
    const o = a.seg.b.out.filter(s => s.b !== a.seg.a);
    if (!o.length) { a.next = null; a.pref = rnd(1, a.seg.half - .8); return; }
    const w = o.map(s => { const c = a.seg.ux * s.ux + a.seg.uz * s.uz, r = a.seg.rx * s.ux + a.seg.rz * s.uz; return (c > .5 ? 3.4 : r > 0 ? 1.7 : 1.3) * (s.half - 3); });
    let k = Math.random() * w.reduce((x, y) => x + y, 0), i = 0; while (i < w.length - 1 && (k -= w[i]) > 0) i++;
    a.next = o[i]; const r = a.seg.rx * a.next.ux + a.seg.rz * a.next.uz, h = a.seg.half;
    a.turn = r > .5 ? 1 : r < -.5 ? -1 : 0; a.pref = a.turn > 0 ? rnd(h * .62, h - .7) : a.turn < 0 ? rnd(.8, h * .42) : rnd(1, h - .8);
  }
  range(a) { const h = a.seg.half, m = a.w + .28; return [m, h - m]; }
  place(a) {
    if (a.mode === 'seg') { const g = a.seg; a.x = g.a.x + g.ux * a.s + g.rx * a.off; a.z = g.a.z + g.uz * a.s + g.rz * a.off; a.dx = g.ux; a.dz = g.uz; }
    else { const p = a.path, t = clamp(a.s / p.len, 0, 1), u = 1 - t; a.x = u * u * p.x0 + 2 * u * t * p.cx + t * t * p.x1; a.z = u * u * p.z0 + 2 * u * t * p.cz + t * t * p.z1; let dx = u * (p.cx - p.x0) + t * (p.x1 - p.cx), dz = u * (p.cz - p.z0) + t * (p.z1 - p.cz); const l = Math.hypot(dx, dz) || 1; a.dx = dx / l; a.dz = dz / l; }
  }
  startTurn(a) {
    const g = a.seg, n = a.next, h = n.half, lo = a.w + .3, o2 = clamp(a.turn > 0 ? rnd(h * .55, h - .8) : a.turn < 0 ? rnd(h * .2, h * .7) : a.off * h / g.half, lo, h - lo);
    const x1 = n.a.x + n.ux * n.boxA + n.rx * o2, z1 = n.a.z + n.uz * n.boxA + n.rz * o2;
    let cx, cz; if (a.turn === 0) { cx = (a.x + x1) / 2; cz = (a.z + z1) / 2; } else { const t = (x1 - a.x) * g.ux + (z1 - a.z) * g.uz; cx = a.x + g.ux * t; cz = a.z + g.uz * t; }
    const D = Math.hypot(x1 - a.x, z1 - a.z), len = (D + 1 * (Math.hypot(cx - a.x, cz - a.z) + Math.hypot(x1 - cx, z1 - cz))) / 2;
    a.path = { x0: a.x, z0: a.z, cx, cz, x1, z1, len, o2 }; a.mode = 'turn'; a.s = 0;
  }
  policed(g) { return this.cops.some(c => c.seg === g); }

  /* ---- bước mô phỏng ---- */
  update(dt, player, cx, cz) {
    this.time += dt; this.populate(cx, cz);
    const all = this.list, extra = player ? [player] : []; let jam = 0, climb = 0;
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
        if (!seg && !n.o.isPlayer) { if (a.ghost > 0) continue; if (Math.abs(n.al) < .6 && n.o.id > a.id && n.lg > 1) continue; if (n.al < -.6 && n.o.id > a.id) continue; }
        if (seg && n.al < -.5 && n.o.mode === 'seg' && !n.o.isPlayer) continue;
        const along = Math.abs(n.al) > .6 ? n.len : a.l + Math.max(n.o.w || .4, (n.o.l || .4) * .6);
        f = Math.min(f, n.lg - along);
      } return f;
    };
    let gap, vmax = a.v0;
    if (seg) {
      let [lo, hi] = this.range(a); const walk = g.half + 2.9;
      if (a.climb) { lo = g.half + 2.2; hi = g.half + 3.7; if (a.s > stopS - 2.5) { a.climb = false; } }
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
          if (!circles.some(c => Math.hypot(c.x - bx, c.z - bz) < c.r + 1.1) && !near.some(n => n.lt > .2 && n.lt < 3.4 && Math.abs(n.lg - .5) < 1.7 && n.o.kind)) { a.climb = true; a.stuck = 0; a.tOff = walk; }
        }
      }
      gap = free(0);
      const crossing = a.climb && a.off < g.half + 2; if (crossing) gap = Math.max(gap, 3);
      const sg = signal(g.b, g.axis, this.time), cop = this.policed(g), line = stopS + (cop ? 0 : a.creep);
      if (g.b.lit && (sg === 'r' || (sg === 'y' && line - a.s > a.v * a.v / 9)) && a.s < line + .6) gap = Math.min(gap, line - a.s);
      if (a.climb) vmax = 4.2; if (a.fine) gap = Math.min(gap, a.fine.s - a.s);
      if (a.slotGo) { const r = a.slotGo.s - a.s; a.tOff = r < 9 ? a.slotGo.off : g.half - .7; vmax = clamp(r * .9, .9, 6); if (r < 9) gap = Math.max(gap, r); if (r < .12) { a.v = 0; a.off += (a.slotGo.off - a.off) * Math.min(1, dt * 5); if (Math.abs(a.off - a.slotGo.off) < .12) { this.arrive(a); return; } } }
      // giữ khoảng cách hai bên hông
      for (const n of near) if (Math.abs(n.lg) < n.len * .8 && Math.abs(n.lt) < n.wid + .06 && Math.abs(n.lt) > .02 && !a.slotGo) a.off -= Math.sign(n.lt) * dt * .45;
      if (!a.climb && !a.slotGo && a.off < g.half) a.off = clamp(a.off, .5, g.half - .4);
      const rate = Math.max(crossing || a.slotGo ? .9 : 0, Math.min(1.7, a.v * .4)); a.off += clamp(a.tOff - a.off, -rate * dt, rate * dt);
    } else { gap = free(0); vmax = a.turn ? 5.2 : a.v0; a.ghost -= dt; }
    const want = Math.min(vmax, gap <= .3 ? 0 : Math.sqrt(2 * 3.2 * (gap - .3))), pv = a.v;
    a.v += clamp(want - a.v, -9 * dt, 2.6 * dt); if (a.v < .02) a.v = 0; a.s += a.v * dt;
    a.stuck = a.v < .5 ? a.stuck + dt : 0; if (!seg && a.stuck > 2) { a.ghost = 1.6; a.stuck = 0; }
    if (a.mode === 'seg') {
      if (!a.next) { if (a.s > g.L - 2) { this.kill(a); return; } }
      else if (a.s >= g.L - g.boxB - .6) { a.climb = false; this.place(a); this.startTurn(a); }
    } else if (a.s >= a.path.len) { const p = a.path; a.s = a.next.boxA + (a.s - p.len); a.seg = a.next; a.mode = 'seg'; a.off = a.tOff = p.o2; this.route(a); }
    const ox = a.x, oz = a.z; this.place(a);
    // góc xe theo hướng chuyển động thật, bánh trước xoay trước rồi thân theo sau
    const mx = a.x - ox, mz = a.z - oz, mv = Math.hypot(mx, mz); let ty = a.yaw; if (mv > dt * .25) ty = Math.atan2(mx, mz);
    const d = angd(ty, a.yaw), turn = clamp(d, -2.6 * dt, 2.6 * dt) * Math.min(1, .25 + a.v / 3); a.yaw += turn;
    a.steer += (clamp(d * 2.4, -.7, .7) - a.steer) * Math.min(1, dt * 9); a.lean += (clamp(-turn / dt * a.v * .055, -.45, .45) - a.lean) * Math.min(1, dt * 6);
    const up = a.mode === 'seg' && a.off > a.seg.half ? .15 : 0; a.y += (up - a.y) * Math.min(1, dt * 12);
    a.view.pose(a.x, a.y, a.z, a.yaw, a.steer, a.lean, clamp((pv - a.v) / dt * .012, -.05, .07));
  }

  /* ---- CSGT ---- */
  initPolice() {
    const S = (n, seg, s) => { const o = seg.half + 1.4, x = seg.a.x + seg.ux * s + seg.rx * o, z = seg.a.z + seg.uz * s + seg.rz * o; return { node: n, seg, s, hx: x, hz: z, x, z, yaw: Math.atan2(-seg.rx, -seg.rz), st: 'idle', t: 0, cool: 4, view: new WalkView(this.scene, this.mat, POLICE) }; };
    const at = (a, b) => { const s = segBetween(a, b); return S(b, s, s.L - s.boxB - 6.4); };
    this.cops = [at(N(1, 1), N(1, 0)), at(N(0, 2), N(1, 2)), at(N(2, 0), N(3, 0))];
    for (const c of this.cops) { c.node.police = true; const g = c.seg, v = new BikeView(this.scene, this.mat, { model: 'con', paint: '#e8e8e6', rider: null }); v.pose(c.hx + g.ux * -4 + g.rx * 1.8, .15, c.hz + g.uz * -4 + g.rz * 1.8, c.yaw + .5, .4, .08); }
  }
  updatePolice(dt, player) {
    for (const c of this.cops) {
      c.cool -= dt; let sp = 0, tx = c.hx, tz = c.hz;
      if (c.st === 'idle' && c.cool < 0) { // bắt lỗi xe không đội nón bảo hiểm hoặc bị chọn kiểm tra
        const a = this.list.find(a => a.kind === 'bike' && !a.slot && a.mode === 'seg' && a.seg === c.seg && a.s < c.s - 7 && a.s > c.s - 20 && a.off > c.seg.half * .4 && a.v > 1.5 && (a.view.rig.noHelmet || Math.random() < .02));
        if (a) { a.fine = { s: c.s - 1.2 }; c.st = 'call'; c.a = a; c.t = 0; this.events('whistle', c); }
      }
      if (c.st === 'call') { c.t += dt; if (c.a.dead || c.t > 14) { if (c.a.fine) c.a.fine = null; c.st = 'idle'; c.cool = 6; } else if (c.a.v < .2 && c.t > 1 && Math.abs(c.a.s - c.a.fine.s) < 2.5) { c.st = 'write'; c.t = 0; } }
      if (c.st === 'write') { c.t += dt; const g = c.seg; tx = c.a.x + g.rx * .95; tz = c.a.z + g.rz * .95; if (c.t > 2 && !c.told) { c.told = true; this.events('fineAI', c); } if (c.t > 6 || c.a.dead) { c.a.fine = null; c.st = 'idle'; c.cool = rnd(14, 26); c.told = false; } }
      if (c.st === 'player' && player) { const d = Math.hypot(player.x - c.x, player.z - c.z); if (d > 1.7) { tx = player.x; tz = player.z; } else { tx = c.x; tz = c.z; c.yaw = Math.atan2(player.x - c.x, player.z - c.z); } }
      const X = tx - c.x, Z = tz - c.z, D = Math.hypot(X, Z); if (D > .15) { sp = c.st === 'player' ? 3 : 1.6; const k = Math.min(1, sp * dt / D); c.x += X * k; c.z += Z * k; c.yaw = Math.atan2(X, Z); } else if (c.st === 'idle') c.yaw = Math.atan2(-c.seg.rx, -c.seg.rz); else if (c.st === 'write') c.yaw = Math.atan2(c.a.x - c.x, c.a.z - c.z);
      const off = (c.x - c.seg.a.x) * c.seg.rx + (c.z - c.seg.a.z) * c.seg.rz; c.view.pose(c.x, Math.abs(off) > c.seg.half ? .15 : 0, c.z, c.yaw, sp, dt);
    }
  }

  /* ---- bãi xe công nghệ trước quán hủ tiếu ---- */
  initDepot() {
    const g = segBetween(N(1, 1), N(0, 1)); this.slots = BRANDS.map((b, i) => ({ i, brand: b.id, seg: g, s: 50 + i * 1.75, off: g.half + 3.1, st: 'empty', t: 1 + i * .7 }));
    for (const sl of this.slots) { const o = brandRider(sl.brand), w = { ...o }; delete w.brand; delete w.mask; delete w.helmet; sl.walkO = w; sl.helmO = { ...w, helmet: o.helmet, mask: o.mask }; sl.wv = new WalkView(this.scene, this.mat, w); sl.wv.g.visible = false; this.fillSlot(sl); }
  }
  slotRig(sl, rider) { const m = MODELS[(sl.i * 3) % 5]; return { model: m.id, paint: BRANDS[sl.i].c, rider: rider ? brandRider(sl.brand) : null, brand: sl.brand }; }
  fillSlot(sl) {
    const a = this.addAt(sl.seg, sl.s, 'bike', this.slotRig(sl, false)); a.slot = sl; a.parked = true; a.off = sl.off; this.place(a); a.v = 0; a.climber = false; a.creep = 0; a.y = .15; a.yaw = Math.atan2(-sl.seg.rx, -sl.seg.rz) + .5; a.view.pose(a.x, .15, a.z, a.yaw, .4, .08);
    a.pref = 2.5; sl.a = a; sl.st = 'parked'; sl.t = rnd(3, 5) + sl.i * 1.1;
  }
  arrive(a) { const sl = a.slot; a.parked = true; a.slotGo = null; a.v = 0; sl.st = 'off'; sl.t = 1.1; a.view.pose(a.x, .15, a.z, a.yaw, .3, 0); }
  updateDepot(dt, cx, cz) {
    for (const sl of this.slots) {
      const g = sl.seg, a = sl.a; sl.t -= dt; const door = [g.a.x + g.ux * (55 + sl.i * .4) + g.rx * (g.half + 5.9), g.a.z + g.uz * 55 + g.rz * (g.half + 5.9)], bx = a ? a.x + g.rx * .75 : 0, bz = a ? a.z + g.rz * .75 : 0;
      const go = (x, z) => { const X = x - sl.wx, Z = z - sl.wz, D = Math.hypot(X, Z), k = Math.min(1, 1.5 * dt / (D || 1)); sl.wx += X * k; sl.wz += Z * k; if (D > .05) sl.wyaw = Math.atan2(X, Z); sl.wv.pose(sl.wx, .15, sl.wz, sl.wyaw || 0, D > .08 ? 1.5 : 0, dt); return D < .1; };
      if (sl.st === 'parked' && sl.t < 0) { sl.st = 'out'; [sl.wx, sl.wz] = door; sl.wv.set(sl.walkO); sl.wv.g.visible = true; }
      else if (sl.st === 'out') { if (go(bx, bz)) { sl.st = 'helmet'; sl.t = 1.1; } }
      else if (sl.st === 'helmet') { if (sl.t < .6) sl.wv.set(sl.helmO); if (sl.t < 0) { sl.wv.g.visible = false; a.view.set(this.slotRig(sl, true)); a.parked = false; a.slot = null; a.tOff = g.half - .8; a.climb = false; a.v = .8; a.stuck = 0; sl.a = null; sl.st = 'empty'; sl.t = rnd(7, 14); } }
      else if (sl.st === 'empty' && sl.t < 0) { const s0 = 30; if (Math.hypot(g.a.x + g.ux * s0 - cx, g.a.z - cz) > 75) this.fillSlot(sl); else { const b = this.addAt(g, g.boxA + 2, 'bike', this.slotRig(sl, true)); b.slot = sl; b.slotGo = sl; b.climber = false; sl.a = b; sl.st = 'coming'; } }
      else if (sl.st === 'coming' && a.dead) { sl.a = null; sl.st = 'empty'; sl.t = 3; }
      else if (sl.st === 'off' && sl.t < 0) { a.view.set(this.slotRig(sl, false)); sl.wx = bx; sl.wz = bz; sl.wv.set(sl.helmO); sl.wv.g.visible = true; sl.st = 'unhelm'; sl.t = .8; }
      else if (sl.st === 'unhelm') { go(bx, bz); if (sl.t < 0) { sl.wv.set(sl.walkO); sl.st = 'in'; } }
      else if (sl.st === 'in') { if (go(...door)) { sl.wv.g.visible = false; sl.st = 'parked'; sl.t = rnd(6, 13); } }
    }
  }

  /* ---- người đi bộ quanh các khối phố ---- */
  initPeds() {
    const B = [[-74.5, -63, -7.5, -6], [7.5, -63, 74.5, -6], [-74.5, 6, -7.5, 63.5], [7.5, 6, 74.5, 63.5], [112.5, -63, 154.5, -6]], I = 2.9; this.peds = [];
    for (let i = 0; i < 46; i++) { const b = B[i % 5], r = { x0: b[0] + I + rnd(-.5, .7), z0: b[1] + I + rnd(-.5, .7), x1: b[2] - I + rnd(-.7, .5), z1: b[3] - I + rnd(-.7, .5) }; const kind = i % 5 === 2 && i < 26 ? i % 4 : Math.floor(Math.random() * PEDS.length); this.peds.push({ r, p: Math.random() * 2 * (r.x1 - r.x0 + r.z1 - r.z0), dir: Math.random() < .5 ? 1 : -1, sp: rnd(.7, 1.25), w: .3, l: .3, wait: 0, view: new WalkView(this.scene, this.mat, PEDS[kind]), yaw: 0, x: 0, z: 0, dx: 0, dz: 1, v: 1 }); }
    for (let i = 0; i < 8; i++) { const r = { x0: -70, z0: 78.6, x1: 78, z1: 79 }; this.peds.push({ r, p: rnd(0, 290), dir: i % 2 ? 1 : -1, sp: rnd(.6, 1), w: .3, l: .3, wait: 0, view: new WalkView(this.scene, this.mat, PEDS[(i * 3) % PEDS.length]), yaw: 0, x: 0, z: 0, dx: 0, dz: 1, v: 1 }); }
  }
  updatePeds(dt, player) {
    for (const p of this.peds) {
      const r = p.r, W = r.x1 - r.x0, H = r.z1 - r.z0, T = 2 * (W + H); p.wait -= dt; if (Math.random() < dt * .03) p.wait = rnd(1, 4);
      if (player && Math.hypot(player.x - p.x, player.z - p.z) < 1.5 && player.v > 1 && p.wait < .3) { p.wait = 1.4; this.events('scare', p); }
      const v = p.wait > 0 ? 0 : p.sp; p.p = (p.p + p.dir * v * dt + T) % T; let q = p.p, x, z, dx = 0, dz = 0;
      if (q < W) { x = r.x0 + q; z = r.z0; dx = 1; } else if ((q -= W) < H) { x = r.x1; z = r.z0 + q; dz = 1; } else if ((q -= H) < W) { x = r.x1 - q; z = r.z1; dx = -1; } else { q -= W; x = r.x0; z = r.z1 - q; dz = -1; }
      p.dx = dx * p.dir; p.dz = dz * p.dir; let sx = 0, sz = 0; for (const c of circles) { const X = x - c.x, Z = z - c.z; if (Math.abs(X) < c.r + .5 && Math.abs(Z) < c.r + .5) { sx = -p.dz * (c.r + .45); sz = p.dx * (c.r + .45); break; } }
      p.sx = (p.sx || 0) + (sx - (p.sx || 0)) * Math.min(1, dt * 3); p.sz = (p.sz || 0) + (sz - (p.sz || 0)) * Math.min(1, dt * 3); p.x = x + p.sx; p.z = z + p.sz; p.v = v; p.view.pose(p.x, .15, p.z, Math.atan2(p.dx, p.dz), v, dt);
    }
  }
}
