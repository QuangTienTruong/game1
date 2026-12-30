// Nền cho nhiều người chơi. Tệp này lo gói trạng thái gửi đi và dựng người chơi khác từ gói nhận về.
// Đường truyền (máy chủ WebSocket, phòng chung...) chỉ cần gọi snapshot() để gửi và Crowd.receive() khi có tin.
import { BikeView, WalkView, CarView, playerLook, JOBS, MODELS, DOI } from './actors.js';
import { busGeo } from './bus.js';
import { lookPacket, readPacket } from './gear.js';

const r2 = n => Math.round(n * 100) / 100, num = (v, a, b) => Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : 0;
// trạng thái nhẹ gửi khoảng 10 lần mỗi giây; ngoại hình chỉ gửi khi mã rev đổi
export const snapshot = (P, rev) => ({ x: r2(P.x), z: r2(P.z), y: r2(P.yaw), v: r2(P.v), s: r2(P.steer), l: r2(P.lean), f: P.foot ? 1 : 0, u: P.up ? 1 : 0, r: P.bus ? 1 : 0, t: P.tau?.packet() || 0, w: P.foot ? P.rest || (P.running ? 4 : 0) : 0, b: P.foot && P.bk ? [r2(P.bk.x), r2(P.bk.z), r2(P.bk.yaw)] : 0, rev, ...(P.cau?.on ? { c: P.cau.may.id } : {}) });
export const profile = (save, rev) => ({ rev, nick: save.nick || '', look: lookPacket(save) });

export class Crowd {
  constructor(scene, mat, onSay) { this.scene = scene; this.mat = mat; this.all = new Map(); this.onSay = onSay; }
  // m: { id, state?, profile?, say? }. Dữ liệu lạ được lọc trước khi dùng
  receive(m, now) {
    if (!m || typeof m.id !== 'string') return; let u = this.all.get(m.id); if (!u) { if (this.all.size >= 40) return; u = { id: m.id, nick: '', t: now, x: 0, z: 0, yaw: 0, v: 0, view: null }; this.all.set(m.id, u); } u.t = now;
    if (m.profile) { u.nick = String(m.profile.nick || '').slice(0, 16); const p = readPacket({ ...m.profile.look, model: DOI[m.profile.look?.model] || m.profile.look?.model }, JOBS, MODELS); u.p = p; const ride = { model: p.model, paint: p.paint, rider: playerLook(p, true) }; if (!u.view) { u.view = new BikeView(this.scene, this.mat, ride); u.walk = new WalkView(this.scene, this.mat, playerLook(p, false)); } else u.walk.set(playerLook(p, false)); u.ride = ride; u.foot = null; u.yen = null; u.lookN = (u.lookN || 0) + 1; }
    if (m.state) { const s = m.state, n = { x: num(s.x, -2000, 2000), z: num(s.z, -2000, 2000), yaw: num(s.y, -1e4, 1e4), v: num(s.v, -5, 30), s: num(s.s, -1, 1), l: num(s.l, -1, 1), f: !!s.f, u: !!s.u, r: !!s.r, tau: Array.isArray(s.t) && Number.isInteger(s.t[0]) && s.t.length === 4 ? [s.t[0], num(s.t[1], -60, 9999), num(s.t[2], -2, 2), num(s.t[3], -6, 6)] : null, w: [1, 2, 3, 4].includes(s.w) ? s.w : 0, c: ['tre', 'may', 'pro'].includes(s.c) ? s.c : '', b: Array.isArray(s.b) ? s.b.map(v => num(v, -1e4, 1e4)) : null }; if (!u.to || Math.hypot(n.x - u.x, n.z - u.z) > 15) { u.x = n.x; u.z = n.z; u.yaw = n.yaw; } n.t = 0; u.to = n; }
    if (typeof m.say === 'string' && m.say.trim()) this.onSay?.(u, m.say.trim().slice(0, 120));
  }
  // người có thể hiện trên phố: đã có cả ngoại hình lẫn vị trí
  get shown() { return [...this.all.values()].filter(u => u.view && u.to); }
  leave(id) { const u = this.all.get(id); if (u?.view) { this.scene.remove(u.view.g, u.walk.g); if (u.bus) this.scene.remove(u.bus.g); } u?.tag?.remove(); this.all.delete(id); }
  update(dt, now, ground) { // trượt mượt tới vị trí mới nhất, đoán trước theo vận tốc
    for (const u of this.all.values()) { if (now - u.t > 12) { this.leave(u.id); continue; } const n = u.to; if (!n || !u.view) continue; const k = 1 - Math.exp(-dt * 9); n.t += dt; if (n.t < .6) { n.x += Math.sin(n.yaw) * n.v * dt; n.z += Math.cos(n.yaw) * n.v * dt; } const px = u.x, pz = u.z; u.x += (n.x - u.x) * k; u.z += (n.z - u.z) * k; u.yaw += Math.atan2(Math.sin(n.yaw - u.yaw), Math.cos(n.yaw - u.yaw)) * k;
      if (u.foot !== n.f) { u.foot = n.f; u.view.set({ ...u.ride, rider: n.f ? null : u.ride.rider }); u.walk.g.visible = n.f; u.yen = null; } const y = u.y = ground(u.x, u.z, n.u); u.up = n.u || y > .3;
      u.inBus = n.r; if (n.r && !u.bus) u.bus = new CarView(this.scene, this.mat, busGeo()); if (u.bus) u.bus.g.visible = n.r; if (n.r) { u.walk.g.visible = u.view.g.visible = false; u.foot = null; u.bus.pose(u.x, y > .16 ? y : 0, u.z, u.yaw); continue; } u.view.g.visible = true;
      if (n.f) { u.walk.pose(u.x, y, u.z, u.yaw, Math.hypot(u.x - px, u.z - pz) / dt > .4 ? (n.w === 4 ? 4.4 : 2.2) : 0, dt); u.walk.rest(n.w < 4 ? n.w : 0, now, dt); if (u.p && (u.can || '') !== n.c + (n.c && u.lookN)) { u.can = n.c + (n.c && u.lookN); u.walk.set(playerLook({ ...u.p, can: n.c }, false)); } if (n.c) u.walk.life('cau', now); if (n.b) u.view.pose(n.b[0], ground(n.b[0], n.b[1], n.u), n.b[1], n.b[2], .4, .09); } else u.view.pose(u.x, y, u.z, u.yaw, n.s, n.l); }
  }
}
