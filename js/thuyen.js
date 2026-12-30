// Tour du thuyền: lên tàu ở Cảng du thuyền Mỹ Tho, chạy một vòng sông Tiền rồi về lại bến. Bạn bè lên cùng một chuyến được.
import * as THREE from '../vendor/three.module.min.js';
import { Builder, M } from './geo.js';
import { line, along } from './traffic.js';
import { WalkView, footShadow } from './actors.js';

export const GATE = { x: 183, z: 70.6 }, FARE = 60000, WAIT = 14; // chỗ đón khách trên bờ, giá vé, số giây chờ bạn bè
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), WATER = -1.2, TOP = 3.02, angd = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
// lối từ bờ ra mạn tàu: cầu dẫn, cầu tàu, rồi bước lên sàn
const GO = [[183, 72.4, .2], [183, 84.6, .2], [196.2, 84.9, .2]], BED = [199.3, 88.6];

/* ---------- lộ trình ---------- */
const PTS = [[199.3, 88.6], [199.5, 98], [204, 108], [222, 114], [270, 108], [320, 100], [346, 104], [356, 122], [338, 142], [290, 146], [230, 134], [165, 113], [110, 98], [30, 104], [-60, 120], [-160, 138], [-260, 162], [-345, 191], [-430, 223], [-520, 254], [-600, 286], [-655, 320], [-712, 368], [-775, 404], [-808, 440], [-790, 476], [-735, 468], [-675, 446], [-610, 484], [-560, 580], [-545, 670], [-490, 722], [-425, 716], [-365, 640], [-290, 540], [-170, 420], [-70, 290], [0, 196], [70, 148], [130, 132], [176, 119], [193, 112], [199, 104], [199.3, 88.6]];
const L = (() => { const P = [], n = PTS.length, g = i => PTS[clamp(i, 0, n - 1)]; for (let i = 0; i < n - 1; i++) { const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], k = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 4)); for (let j = 0; j < k; j++) { const t = j / k, q = m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t); P.push([q(0), q(1)]); } } P.push(PTS[n - 1]); return line(P); })();
export const LEN = L.len;
const sAt = (x, z) => { let b = 0, d = 1e9; L.p.forEach((p, i) => { const e = Math.hypot(p[0] - x, p[1] - z); if (e < d && i > 3 && i < L.p.length - 6) { d = e; b = L.cum[i]; } }); return b; };
// lời chú tài công: vị trí trên lộ trình, câu nói, điểm nên nhìn
export const TALE = [[222, 114, 'Chào mừng lên tàu! Mình chạy một vòng sông Tiền nha'], [310, 101, 'Hai cột hoa sen ở cửa sông Bảo Định đó, tối lên đèn đẹp lắm', 344, 62], [110, 98, 'Dọc bờ là đường 30 Tháng 4, gió sông mát rượi', 100, 66], [-385, 206, 'Hàng chữ Thành phố Mỹ Tho kìa, chụp hình liền đi!', -416, 186], [-690, 360, 'Mình sắp chui dưới cầu Rạch Miễu, cầu dây văng nối qua Bến Tre', -690, 400], [-560, 580, 'Phía trước là cồn Thới Sơn, vườn dừa xanh rì', -545, 760], [-290, 540, 'Sông Tiền mênh mông, phù sa đỏ quanh năm'], [0, 196, 'Sắp về tới bến rồi, bà con chuẩn bị lên bờ']].map(([x, z, t, X, Z]) => ({ s: sAt(x, z), t, at: X === undefined ? null : [X, Z] }));
const FAST = [sAt(-425, 716), sAt(70, 148)], HOME = LEN - 32;
const vmax = s => { if (s < 10) return 3; if (s > LEN - 24) return 2.6 + Math.max(0, LEN - 14 - s) * .5; const k = clamp((s - FAST[0]) / 60, 0, 1) * clamp((FAST[1] - s) / 90, 0, 1); return clamp(15 + 11 * k, 0, 3 + (LEN - 24 - s) * .2 + 5); };
const o1 = {}, o2 = {};
export function poseAt(s, out = {}) { // vị trí và hướng mũi; gần bến thì quay mũi ra sông rồi lùi vào
  s = clamp(s, 0, LEN); along(L, Math.min(LEN, s + 5), o1); along(L, Math.max(0, s - 5), o2); let yaw = Math.atan2(o1.x - o2.x, o1.z - o2.z); if (s < 5) yaw *= s / 5; if (s > HOME) { const a = along(L, HOME, {}), y0 = Math.atan2(a.dx, a.dz), k = clamp((s - HOME) / 20, 0, 1); yaw = y0 + angd(0, y0) * k * k * (3 - 2 * k); }
  along(L, s, out); out.yaw = yaw; return out;
}

/* ---------- con tàu gỗ hai tầng, treo đèn lồng và cờ Tết ---------- */
let geo;
function boatGeo() {
  if (geo) return geo; const b = new Builder(true), W = '#f3ecdc', R = '#b9281e', D = '#8a4a2a', Y = '#ffd24a', DK = '#c39a64', GL = '#3f6c80';
  const hull = (w, f, r) => [[-w, -r], [-w, f - 4], [-w * .72, f - 1.8], [0, f], [w * .72, f - 1.8], [w, f - 4], [w, -r], [0, -r - .25]];
  b.poly(hull(1.75, 6.9, 6), -.35, .55, '#7c2f22', M.WOOD); b.poly(hull(1.92, 7.3, 6.15), .5, .78, W, 0); b.poly(hull(1.98, 7.45, 6.2), .76, .9, R, 0); b.poly(hull(1.8, 7.0, 6.05), .9, .92, DK, M.WOOD);
  for (const s of [-1, 1]) { b.box(s * 1.42, .34, 5.35, .06, .34, .62, '#fdfaf0', 0, 0, s * -.42); b.blob(s * 1.46, .52, 5.4, .06, .11, .13, '#17171c'); } // mắt ghe
  // khoang dưới: cửa sổ kính, cột sơn đỏ
  b.box(0, .92, -.7, 3.0, 1.85, 9.2, W); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const z = -4.7 + i * 1.32; b.box(s * 1.51, 1.35, z, .04, 1, 1.02, GL, M.GLASS); b.box(s * 1.53, 1.35, z + .66, .07, 1.35, .13, R); b.box(s * 1.53, 1.28, z, .07, .08, 1.2, D); } b.box(0, 1.35, 3.92, 2.3, 1, .04, GL, M.GLASS); b.box(0, 1.0, -5.32, .9, 1.65, .05, D, M.WOOD);
  // sàn trên, lan can
  b.box(0, 2.76, .1, 3.7, .14, 11.3, R); b.box(0, 2.9, .1, 3.56, .1, 11.16, DK, M.WOOD); for (let i = 0; i < 11; i++) b.box(0, 3.0, -4.95 + i * 1.02, 3.5, .012, .05, D);
  const post = (x, z) => { b.box(x, 2.98, z, .09, .86, .09, W); b.blob(x, 3.9, z, .08, .08, .08, Y, 0); }; for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) post(s * 1.74, -5.3 + i * 1.36); for (const y of [3.3, 3.74]) b.box(s * 1.74, y, .14, .06, .06, 10.95, y > 3.5 ? R : W); } for (const y of [3.3, 3.74]) { b.box(0, y, 5.6, 3.5, .06, .06, y > 3.5 ? R : W); b.box(0, y, -5.36, 3.5, .06, .06, y > 3.5 ? R : W); } for (const x of [-.6, .6]) post(x, 5.6);
  // mái che phía sau với bánh lái, đèn lồng treo dọc mái
  for (const s of [-1, 1]) for (const z of [-5.0, -1.4]) b.box(s * 1.5, 3, z, .12, 2.35, .12, R); b.box(0, 5.35, -3.2, 3.7, .12, 4.4, D, M.WOOD); for (const s of [-1, 1]) b.box(s * .93, 5.6, -3.2, 2.1, .12, 4.7, '#c4452e', M.ROOF, 0, 0, s * -.3); b.box(0, 5.9, -3.2, .3, .16, 4.8, Y); for (const e of [-1, 1]) b.blob(0, 6.1, -3.2 + e * 2.3, .16, .2, .16, Y);
  b.box(0, 3, -3.9, .9, .95, .5, D, M.WOOD); b.push(0, 4.12, -3.55, Math.PI / 2); b.ring(0, 0, 0, .3, .8, '#5a3420'); b.pop(); b.box(0, 4.09, -3.55, .56, .05, .05, '#5a3420'); b.box(0, 3.84, -3.55, .05, .56, .05, '#5a3420');
  const lan = (x, y, z) => { b.box(x, y + .2, z, .02, .24, .02, '#2a1a16'); b.blob(x, y, z, .19, .2, .19, '#e2321f', M.LAMP); b.box(x, y + .17, z, .16, .05, .16, Y); b.box(x, y - .23, z, .16, .05, .16, Y); b.box(x, y - .4, z, .05, .17, .05, Y); };
  for (const s of [-1, 1]) for (const z of [-4.6, -3.2, -1.8]) lan(s * 1.85, 5.0, z); for (const x of [-.8, .8]) lan(x, 4.95, -1.0);
  // dây đèn từ mái ra cột mũi
  b.box(0, 3, 5.3, .1, 3, .1, W); for (const s of [-1, 1]) for (let i = 0; i <= 9; i++) { const t = i / 9, y = 5.5 + .4 * t - 1.1 * t * (1 - t); if (i < 9) { const u = (i + 1) / 9; b.tube(s * 1.7 * (1 - t), y + .06, -1 + 6.3 * t, s * 1.7 * (1 - u), 5.56 + .4 * u - 1.1 * u * (1 - u), -1 + 6.3 * u, .02, '#2a2a30', 0, 1, 3); } if (i % 3 === 1) lan(s * 1.7 * (1 - t), y - .3, -1 + 6.3 * t); else b.blob(s * 1.7 * (1 - t), y - .03, -1 + 6.3 * t, .07, .07, .07, i % 2 ? '#ffe08a' : '#ffb45a', M.LAMP); }
  // cờ đỏ sao vàng sau lái, hai chậu mai ở mũi, ghế dài
  b.box(0, 3, -5.5, .07, 3.9, .07, W); b.box(.62, 6.0, -5.5, 1.2, .8, .04, '#d8261c'); for (const z of [-5.47, -5.53]) for (const [u, v, w, h] of [[0, .14, .11, .4], [0, .37, .42, .1], [-.09, .2, .11, .14], [.09, .2, .11, .14]]) b.box(.62 + u, 6.05 + v, z, w, h, .02, Y);
  for (const s of [-1, 1]) { b.cyl(s * 1.3, 3, 5.0, .26, .42, '#c8622a', 0, 1.25, 9); b.tube(s * 1.3, 3.4, 5, s * 1.2, 4.2, 5, .05, '#5a4030', M.BARK, .6, 5); for (let i = 0; i < 17; i++) { const a = i * 2.4, r = .12 + (i % 5) * .09; b.blob(s * 1.22 + Math.cos(a) * r, 4 + (i % 6) * .13, 5 + Math.sin(a) * r, .1, .09, .1, i % 6 ? '#ffcf2e' : '#5f9a3a'); } b.box(s * 1.42, 3.36, .6, .42, .08, 2.6, D, M.WOOD); for (const z of [-.5, 1.7]) b.box(s * 1.42, 3, z, .36, .36, .1, W); }
  return geo = b.build();
}
const CREW = [[{ shirt: '#2f5f8c', sleeve: true, buttons: true, pants: '#26262c', cap: '#f4efe2', hs: 'short' }, 0, -4.45, 0, null], [{ fem: 1, shirt: '#d8323a', aodai: true, pants: '#f4efe2', hs: 'long', sleeve: true }, -1.15, 3.7, -1.2, 'xem'], [{ shirt: '#f0b323', pants: '#5f7f9c', bucket: '#e8dcc0', hs: 'part', camera: true, shorts: true }, 1.15, 2.6, 1.3, 'noi']];
class Boat {
  constructor(scene, mat) { this.g = new THREE.Group(); this.m = new THREE.Mesh(boatGeo(), mat); this.m.castShadow = this.m.receiveShadow = true; this.g.add(this.m); scene.add(this.g); this.scene = scene; this.crew = CREW.map(([o]) => new WalkView(scene, mat, o)); this.t = Math.random() * 9; }
  at(s, dt, show = true) { const p = this.p = poseAt(s, this.p || {}); this.t += dt; this.y = WATER + Math.sin(this.t * 1.15) * .05; this.roll = Math.sin(this.t * .8) * .012; this.g.visible = show; this.g.position.set(p.x, this.y, p.z); this.g.rotation.set(0, p.yaw, this.roll, 'YXZ'); this.crew.forEach((w, i) => { const [, x, z, r, act] = CREW[i], q = this.deck(x, z); w.g.visible = show; if (show) { w.pose(q[0], q[1], q[2], p.yaw + r, 0, dt); if (act) w.life(act, this.t, i); } }); }
  deck(x, z) { const p = this.p, c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [p.x + c * x + s * z, this.y + TOP, p.z - s * x + c * z]; }
  drop() { this.scene.remove(this.g, ...this.crew.map(w => w.g)); }
}

/* ---------- chuyến đi ---------- */
export class Tour {
  // c: { P, say, snd, part, input(), others(), pay(), done(), alone() }
  constructor(scene, mat, c) { this.c = c; this.scene = scene; this.mat = mat; this.st = null; this.s = 0; this.v = 0; this.boat = new Boat(scene, mat); this.oth = new Map(); this.boat.at(0, 0); }
  get busy() { return !!this.st; }
  get aboard() { return this.st === 'cho' || this.st === 'chay'; }
  get bank() { const p = this.boat.p, s = this.s; if (s < 380 || s > 1190) return null; return [p.x + 14, p.z - 30]; } // đoạn chạy sát bờ: máy quay ngả về phía phố
  get left() { return Math.max(0, LEN - this.s); }
  // chuyến của bạn bè đang chờ ở bến
  waiting() { return this.c.others().find(u => u.to.tau && u.to.tau[1] < 0) || null; }
  go(u) { // bắt đầu bước xuống cầu tàu
    this.host = u ? u.id : null; this.id = u ? u.to.tau[0] : 1 + Math.floor(Math.random() * 1.9e9); this.st = 'len'; this.i = 0; this.s = 0; this.v = 0; this.tale = 0; this.wait = u ? -u.to.tau[1] : this.c.alone() ? 2.2 : WAIT; this.lx = .5; this.lz = 1.4 + (this.id + (u ? 3 : 0)) % 4 * .8; this.ly = 0; this.dir = 0;
  }
  sail() { if (this.st === 'cho') { this.wait = 0; this.host = null; } }
  skip() { if (this.st !== 'chay') return; this.id = 1 + Math.floor(Math.random() * 1.9e9); this.host = null; this.s = Math.max(this.s, LEN - 46); this.v = 5; this.tale = TALE.length; }
  packet() { return this.aboard ? [this.id, Math.round((this.st === 'cho' ? -Math.max(.1, this.wait) : this.s) * 10) / 10, Math.round(this.lx * 100) / 100, Math.round(this.lz * 100) / 100] : 0; }
  update(dt) {
    const { P, say, snd } = this.c; this.view = null;
    if (this.st === 'len' || this.st === 'xuong') { // đi bộ theo cầu dẫn
      const W = this.st === 'len' ? [...GO, [198.2, 86.4, WATER + TOP]] : [[196.2, 84.9, .2], [183, 84.6, .2], [183, 72.4, .2], [GATE.x, GATE.z, .15]], q = W[this.i], X = q[0] - P.x, Z = q[1] - P.z, d = Math.hypot(X, Z), st = Math.min(d, 5.2 * dt); if (d > .01) { P.x += X / d * st; P.z += Z / d * st; P.yaw = Math.atan2(X, Z); P.dx = X / d; P.dz = Z / d; } P.y += clamp(q[2] - P.y, -6 * dt, 6 * dt); P.v = 0; P.stepping = true;
      if (d < .12) { this.i++; if (this.i === 1) snd.step?.(); if (this.i >= W.length) { if (this.st === 'len') { this.st = 'cho'; this.c.pay(); } else { this.st = null; this.c.done(); } } } this.boat.at(0, dt); return;
    }
    if (this.host) { const u = this.c.others().find(u => u.id === this.host), t = u?.to?.tau; if (!t || t[0] !== this.id) this.host = null; else if (t[1] < 0) this.wait = -t[1]; else if (this.st === 'cho') { this.wait = 0; this.s = t[1]; } else { const e = t[1] - this.s; if (Math.abs(e) > 25) this.s = t[1]; else if (Math.abs(e) > 1.5) this.s = clamp(this.s + e * Math.min(1, dt * .8), 0, LEN); } }
    if (this.st === 'cho') { this.wait -= dt; if (this.wait <= 0) { this.st = 'chay'; snd.horn(.12, .4); } }
    else if (this.st === 'chay') {
      this.v += clamp(vmax(this.s) - this.v, -5 * dt, 2.4 * dt); this.s = Math.min(LEN, this.s + this.v * dt); const n = TALE[this.tale]; if (n && this.s > n.s - 20) { say('Tài công: ' + n.t, '', 5); this.see = n.at ? { at: n.at, t: 9 } : null; this.tale++; }
      if (this.s >= LEN - .05) { this.st = 'xuong'; this.i = 0; this.s = 0; this.see = null; snd.horn(.12, .4); this.boat.at(0, dt); return; }
    }
    const b = this.st ? this.boat : null; if (!b) { this.s = 0; this.boat.at(0, dt, true); return; }
    b.at(this.s, dt); if (this.see && (this.see.t -= dt) <= 0) this.see = null; this.foam(b, dt);
    // đi lại trên sàn tàu
    const g = this.c.input(); P.stepping = false; if (g) { const c = Math.cos(b.p.yaw), s = Math.sin(b.p.yaw), k = 2.6 * dt; this.lx = clamp(this.lx + (g[0] * c - g[1] * s) * k, -1.05, 1.05); this.lz = clamp(this.lz + (g[0] * s + g[1] * c) * k, -2.9, 4.4); this.dir = Math.atan2(g[0], g[1]) - b.p.yaw; P.stepping = true; }
    const q = b.deck(this.lx, this.lz); P.x = q[0]; P.y = q[1]; P.z = q[2]; P.yaw = b.p.yaw + this.dir; P.dx = Math.sin(P.yaw); P.dz = Math.cos(P.yaw); P.v = 0; P.up = false;
  }
  foam(b, dt) { const v = b === this.boat ? this.v : 12; if (v < 3 || Math.random() > dt * 46) return; const p = b.p, c = Math.cos(p.yaw), s = Math.sin(p.yaw), bow = Math.random() < .5, e = Math.random() < .5 ? -1 : 1, x = e * (bow ? 1.2 : 1 * Math.random()), z = bow ? 5.6 : -6.4; this.c.part.add({ x: p.x + c * x + s * z, y: -1.08, z: p.z - s * x + c * z, vx: c * e * 1.5 - s * 1.5, vy: bow ? 1 : .35, vz: -s * e * 1.5 - c * 1.5, g: bow ? 3 : 1, s: .1 + Math.random() * .1, grow: .12, t: .9, y0: -1.15, col: Math.random() < .5 ? '#e9e4d0' : '#c9bf9c' }); }
  // tàu của người khác, và chỗ đứng của họ trên sàn; chạy sau khi crowd đã cập nhật
  crowd(dt, T) {
    const live = new Set(); for (const u of this.c.others()) { const t = u.to.tau; if (!t) { u.tau = false; continue; } let b; if (this.aboard && t[0] === this.id) b = this.boat; else { let o = this.oth.get(t[0]); if (!o) { o = new Boat(this.scene, this.mat); o.s = Math.max(0, t[1]); this.oth.set(t[0], o); } b = o; if (!live.has(t[0])) { live.add(t[0]); const e = Math.max(0, t[1]) - o.s; o.s = Math.abs(e) > 40 ? Math.max(0, t[1]) : o.s + e * (1 - Math.exp(-dt * 5)); o.at(o.s, dt); this.foam(o, dt); } }
      const lx = clamp(t[2], -1.1, 1.1), lz = clamp(t[3], -3, 4.5); u.lx = u.tau ? u.lx + (lx - u.lx) * Math.min(1, dt * 9) : lx; u.lz = u.tau ? u.lz + (lz - u.lz) * Math.min(1, dt * 9) : lz; u.tau = true; const q = b.deck(u.lx, u.lz); u.x = q[0]; u.y = q[1]; u.z = q[2]; u.up = true; u.walk.g.visible = true; u.walk.at(...q, u.yaw); u.walk.g.position.y = q[1]; }
    for (const [k, o] of this.oth) if (!live.has(k)) { o.drop(); this.oth.delete(k); }
    if (!this.st) { this.boat.g.visible = ![...this.oth.values()].some(o => o.s < 14); for (const w of this.boat.crew) w.g.visible = this.boat.g.visible; }
  }
  // ghe xuồng tránh đường: độ lệch ngang khi ở gần tàu
  dodge(x, z) { if (!this.aboard) return 0; const d = Math.hypot(this.boat.p.x - x, this.boat.p.z - z); return 17 * Math.exp(-((d / 26) ** 2)) * (z >= this.boat.p.z ? 1 : -1); }
}
