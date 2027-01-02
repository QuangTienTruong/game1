// Phòng chung: nối multi.js với kênh "room" của trang claude.ai, hoặc với phòng mở bằng mã (party.js). Không có kênh thì game vẫn chơi một mình bình thường.
// Mỗi người chỉ gửi trạng thái của chính mình; tin nhắn đi kèm trạng thái để người xem nào cũng nhắn được.
import { snapshot, profile } from './multi.js';

const clean = t => String(t).replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 120), fin = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
export class Room {
  // g: { crowd, me(): {P, save, rev, clock, time, paused}, chat(u, text, old), people(), sync(clock, time) }
  constructor(g) { this.g = g; this.st = 'off'; this.say = []; this.n = 0; this.seen = new Map(); this.mute = new Set(); this.t = 0; this.last = ''; this.sentAt = 0; this.a = null; this.ban = null; this.id = null; }
  set(s) { if (this.st !== s) { this.st = s; this.g.people(); } }
  async start(own) { // own: phòng mở bằng mã
    if (this.st !== 'off' || this.room) return; this.set('wait'); let r = own || null; this.own = own || null;
    if (!r) for (let i = 0; i < 20 && !window.claude?.use; i++) await new Promise(f => setTimeout(f, 300));
    if (!r) try { r = await window.claude?.use('room'); } catch { } if (!r) return this.set('off'); this.room = r;
    const dead = () => { this.room = this.own = null; this.id = null; for (const id of [...this.seen.keys()]) this.drop(id); this.set('off'); };
    r.onPeers(c => { for (const p of c.left) this.drop(p.peer); for (const p of [...c.joined, ...c.updated]) this.hear(p); this.g.people(); }, dead);
    r.onConnection(on => { clearTimeout(this.lost); if (on) this.set('on'); else this.lost = setTimeout(() => this.set('wait'), 2000); }, dead);
  }
  quit() { this.own?.close(); }
  drop(id) { this.g.crowd.leave(id); this.seen.delete(id); }
  hear(p) {
    if (p.sameTab || p.kind !== 'viewer') return; const d = p.presence || {}, id = p.peer; if (!d.s || !d.me) return;
    let k = this.seen.get(id); const fresh = !k; if (fresh) { k = { me: '', top: -1 }; this.seen.set(id, k); }
    const m = { id, state: d.s }, sig = JSON.stringify(d.me).slice(0, 4000); if (sig !== k.me) { k.me = sig; m.profile = d.me; } this.g.crowd.receive(m, Infinity); k.h = d.h; k.tt = d.tt; k.z = !!d.z; k.at = p.updatedAt;
    const u = this.g.crowd.all.get(id); if (!u) return; this.id ||= this.room?.peers().find(p => p.sameTab)?.peer; if (this.id) { this.g.act?.(u, d.a); this.g.ban?.(u, d.b); } for (const q of (Array.isArray(d.say) ? d.say : []).slice(-4)) { if (!q || !fin(q.i, 0, 1e9) || typeof q.x !== 'string' || q.i <= k.top) continue; k.top = q.i; const t = clean(q.x); if (t && !this.mute.has(id)) this.g.chat(u, t, fresh); }
  }
  // chạy mỗi khung hình: gửi tối đa 10 lần mỗi giây và chỉ khi có thay đổi
  tick(dt) {
    if (!this.room) return; this.id ||= this.room.peers().find(p => p.sameTab)?.peer; if ((this.t -= dt) > 0) return; this.t = .1; const m = this.g.me(), s = snapshot(m.P, 0), z = m.paused ? 1 : 0, sig = JSON.stringify([s, m.rev, z, this.n, this.a, this.ban]), now = Date.now();
    if (sig !== this.last || now - this.sentAt > 2000) { this.last = sig; this.sentAt = now; this.room.presence({ s, me: profile(m.save, m.rev), say: this.say, a: this.a, b: this.ban, z, h: Math.round(m.clock * 1000) / 1000, tt: Math.round(m.time * 100) / 100 }).catch(() => { }); }
    // giờ và đèn tín hiệu theo người có mã nhỏ nhất đang chơi, để cả phòng thấy cùng một buổi, cùng một màu đèn
    if (!z) { const mine = this.room.peers().find(p => p.sameTab)?.peer; let id = mine, k = null; for (const [i, v] of this.seen) if (!v.z && now - v.at < 4000 && fin(v.h, 0, 24) && fin(v.tt, 0, 1e7) && (!id || i < id)) { id = i; k = v; } if (k) { const age = Math.min(4, (now - k.at) / 1000); this.g.sync((k.h + age / 40) % 24, k.tt + age); } }
  }
  send(t) { t = clean(t); const now = Date.now(); if (!t || now - (this.saidAt || 0) < 600) return ''; this.saidAt = now; this.say = [...this.say.slice(-2), { i: ++this.n, x: t }]; this.t = 0; return t; }
}
