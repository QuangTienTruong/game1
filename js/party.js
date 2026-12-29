// Phòng chơi bằng mã: một máy làm chủ, bạn bè nhập mã để vào. Dùng trong bản cài đặt và bản web tự đăng (trang claude.ai có kênh riêng).
// Các máy nối thẳng với nhau bằng WebRTC. Máy chủ công cộng của PeerJS chỉ giới thiệu hai máy lúc đầu, dữ liệu chơi không đi qua đó.
// Chủ phòng nhận trạng thái của từng người rồi chuyển cho cả phòng. Trả về đối tượng cùng kiểu với kênh "room" nên room.js không cần biết khác biệt.
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', MAX = 12, BIG = 4096, DEAD = 9000, PRE = 'mythocity-';
export const NET = !window.claude && !/claude/i.test(location.hostname);
const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(v => ABC[v % ABC.length]).join('');
export const tidy = c => String(c).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
const wait = ms => new Promise(f => setTimeout(f, ms)), oops = t => Object.assign(new Error(t), { say: t });

/* ---------- đường dây: { send(chuỗi), close(), on: { data, close } } ---------- */
let lib; const load = () => lib ||= window.Peer ? Promise.resolve() : new Promise((f, r) => { const s = document.createElement('script'); s.src = new URL('../vendor/peerjs.min.js', import.meta.url); s.onload = f; s.onerror = () => { lib = null; r(oops('Không nạp được phần nối mạng')); }; document.head.append(s); });
const opt = () => ({ debug: 0, ...(window.__peer || {}), config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }], ...(window.__peer?.config || {}) } });
const wrap = c => { const l = { send: t => { if (c.open) c.send(t); }, close: () => c.close(), on: {} }; c.on('data', d => typeof d === 'string' && l.on.data?.(d)); const end = () => { const f = l.on.close; l.on.close = null; f?.(); }; c.on('close', end); c.on('error', end); return l; };
const read = s => { if (typeof s !== 'string' || s.length > BIG + 300) return null; try { const m = JSON.parse(s); return m && typeof m === 'object' ? m : null; } catch { return null; } };

/* ---------- phần chung ---------- */
class Base {
  constructor(id, code, host) { this.me = { peer: id, sameTab: true, isMe: true, kind: 'viewer', presence: {}, updatedAt: 0 }; this.all = new Map([[id, this.me]]); this.code = code; this.host = host; this.H = []; this.C = []; this.D = []; this.up = true; this.shut = false; }
  peers() { return [...this.all.values()]; }
  onPeers(h, dead) { this.H.push(h); if (dead) this.D.push(dead); setTimeout(() => h({ peers: this.peers(), joined: this.peers(), updated: [], left: [] })); return () => { }; }
  onConnection(h) { this.C.push(h); setTimeout(() => h(this.up)); return () => { }; }
  fire(joined, updated, left) { for (const h of this.H) h({ peers: this.peers(), joined, updated, left }); }
  link(v) { if (this.up !== v) { this.up = v; for (const h of this.C) h(v); } }
  put(id, p) { if (!p || typeof p !== 'object') return; let q = this.all.get(id); const n = !q; if (n) { if (this.all.size > MAX) return; q = { peer: id, sameTab: false, isMe: false, kind: 'viewer' }; this.all.set(id, q); } q.presence = p; q.updatedAt = Date.now(); this.fire(n ? [q] : [], n ? [] : [q], []); }
  drop(id) { const q = this.all.get(id); if (q && q !== this.me) { this.all.delete(id); this.fire([], [], [q]); } }
  end(why = '') { if (this.shut) return; this.shut = true; clearInterval(this.beat); this.why = why; this.gone?.(why); for (const d of this.D) d(); }
}
class Host extends Base {
  constructor(code) { super('A' + rnd(6), code, true); this.G = new Map(); this.keys = new Map(); this.ban = new Set(); this.beat = setInterval(() => { const t = Date.now(); for (const [id, g] of this.G) if (t - g.at > DEAD) { g.l.close(); this.out(id, g); } }, 2000); }
  accept(l) { // dây mới: chờ lời chào có đúng mã
    let id = null, g = null; const bad = setTimeout(() => l.close(), 6000), no = w => { l.send(JSON.stringify({ t: 'no', w })); setTimeout(() => l.close(), 300); };
    l.on.close = () => { clearTimeout(bad); if (g) this.out(id, g); };
    l.on.data = s => {
      const m = read(s); if (!m || this.shut) return;
      if (!g) {
        if (m.t !== 'hi') return; clearTimeout(bad); if (m.v !== 1) return no('Hai máy khác bản game. Hãy cập nhật rồi thử lại'); if (m.code !== this.code || !/^g[A-Z0-9]{8}$/.test(m.id) || typeof m.key !== 'string' || (this.keys.has(m.id) && this.keys.get(m.id) !== m.key)) return no('Mã phòng không đúng'); if (this.ban.has(m.id)) return no('Chủ phòng đã mời bạn ra'); if (!this.G.has(m.id) && this.G.size >= MAX - 1) return no('Phòng đã đủ ' + MAX + ' người');
        id = m.id; const old = this.G.get(id); this.keys.set(id, m.key); g = { l, at: Date.now(), n: 0 }; this.G.set(id, g); old?.l.close(); l.send(JSON.stringify({ t: 'ok', host: this.me.peer, all: this.peers().filter(p => p.peer !== id).map(p => [p.peer, p.presence]) })); return;
      }
      if (this.G.get(id) !== g) return; const t = Date.now(); if (t - (g.w || 0) > 1000) { g.w = t; g.n = 0; } if (++g.n > 40) return; g.at = t;
      if (m.t === 'p') { this.put(id, m.p); this.cast({ t: 'p', id, p: m.p }, id); } else if (m.t === 'bye') { l.close(); this.out(id, g); }
    };
  }
  out(id, g) { if (this.G.get(id) !== g) return; this.G.delete(id); this.drop(id); this.cast({ t: 'x', id }); }
  cast(m, not) { const s = JSON.stringify(m); for (const [id, g] of this.G) if (id !== not) g.l.send(s); }
  async presence(x) { Object.assign(this.me.presence, x); this.me.updatedAt = Date.now(); this.cast({ t: 'p', id: this.me.peer, p: this.me.presence }); }
  kick(id) { const g = this.G.get(id); if (!g) return; this.ban.add(id); g.l.send(JSON.stringify({ t: 'no', w: 'Chủ phòng đã mời bạn ra' })); this.out(id, g); setTimeout(() => g.l.close(), 300); }
  close() { this.cast({ t: 'no', w: 'Chủ phòng đã đóng phòng' }); const p = this.peer; setTimeout(() => { for (const g of this.G.values()) g.l.close(); p?.destroy(); }, 350); this.end(); }
}
class Guest extends Base {
  constructor(code) { super('g' + rnd(8), code, false); this.key = rnd(16); this.beat = setInterval(() => { if (this.l && Date.now() - this.at > DEAD) { const l = this.l; this.l = null; l.close(); this.again(); } }, 1500); }
  async dial() {
    await load(); const l = await this.net(); if (this.shut) { l.close(); throw oops(''); }
    await new Promise((f, r) => { const t = setTimeout(() => { l.close(); r(oops('Chủ phòng không trả lời')); }, 8000); l.on.close = () => { clearTimeout(t); r(oops('Mất kết nối với chủ phòng')); }; l.on.data = s => { const m = read(s); if (m?.t === 'ok') { clearTimeout(t); this.l = l; this.at = Date.now(); this.lead = m.host; l.on.data = q => this.got(q); l.on.close = () => { if (this.l === l) { this.l = null; this.again(); } }; const S = new Set((Array.isArray(m.all) ? m.all : []).map(a => a[0])); for (const id of [...this.all.keys()]) if (!S.has(id)) this.drop(id); for (const [id, p] of (Array.isArray(m.all) ? m.all : []).slice(0, MAX)) if (typeof id === 'string') this.put(id, p); f(); } else if (m?.t === 'no') { clearTimeout(t); l.on.close = null; l.close(); r(Object.assign(oops(String(m.w).slice(0, 90)), { stop: true })); } }; l.send(JSON.stringify({ t: 'hi', v: 1, code: this.code, id: this.me.peer, key: this.key })); });
  }
  net() {
    this.peer?.destroy(); return new Promise((f, r) => { const p = this.peer = new window.Peer(opt()), t = setTimeout(() => { p.destroy(); r(oops('Mạng của một trong hai máy đang chặn kết nối. Thử cho hai máy dùng chung Wi-Fi')); }, 16000), bad = e => { clearTimeout(t); p.destroy(); r(oops(e?.type === 'peer-unavailable' ? 'Không tìm thấy phòng này. Kiểm tra lại mã và nhờ chủ phòng mở game' : 'Không có mạng hoặc máy chủ nối phòng đang bận')); };
      p.on('error', e => { if (!this.l) bad(e); }); p.on('open', () => { const c = p.connect(PRE + this.code, { reliable: true, serialization: 'raw' }), l = wrap(c); c.on('open', () => { clearTimeout(t); f(l); }); }); });
  }
  got(s) { const m = read(s); if (!m || this.shut) return; this.at = Date.now(); if (typeof m.id === 'string' && m.id !== this.me.peer) { if (m.t === 'p') this.put(m.id, m.p); else if (m.t === 'x') this.drop(m.id); } else if (m.t === 'no') { const l = this.l; this.l = null; l?.close(); this.peer?.destroy(); this.end(String(m.w).slice(0, 90)); } }
  async again() { if (this.shut || this.busy) return; this.busy = true; this.link(false); for (let i = 0; i < 8 && !this.shut; i++) { await wait(1500 + i * 1200); if (this.shut) break; try { await this.dial(); this.busy = false; this.link(true); return; } catch (e) { if (e.stop) { this.busy = false; return this.end(e.say); } } } this.busy = false; this.peer?.destroy(); this.end('Mất kết nối với chủ phòng'); }
  async presence(x) { Object.assign(this.me.presence, x); this.me.updatedAt = Date.now(); this.l?.send(JSON.stringify({ t: 'p', p: this.me.presence })); }
  close() { const l = this.l; this.l = null; l?.send('{"t":"bye"}'); const p = this.peer; setTimeout(() => { l?.close(); p?.destroy(); }, 250); this.end(); }
}

/* ---------- mở phòng, vào phòng ---------- */
export async function open() {
  for (let k = 0; k < 4; k++) {
    const h = new Host(rnd(6));
    const net = load().then(() => new Promise((f, r) => {
      const p = h.peer = new window.Peer(PRE + h.code, opt()), t = setTimeout(() => f('no'), 9000); p.on('open', () => { clearTimeout(t); h.net = true; h.note?.(); f('ok'); }); p.on('connection', c => c.on('open', () => h.shut ? c.close() : h.accept(wrap(c)))); p.on('error', e => { if (e.type === 'unavailable-id') { clearTimeout(t); f('dup'); } else if (!h.net) { clearTimeout(t); f('no'); } }); p.on('disconnected', () => { h.net = false; h.note?.(); const again = () => { if (h.shut || p.destroyed || !p.disconnected) return; try { p.reconnect(); } catch { } setTimeout(again, 6000); }; setTimeout(again, 1500); });
    })).catch(() => 'no');
    const s = await net; if (s === 'dup') { h.shut = true; clearInterval(h.beat); h.peer.destroy(); continue; } if (s === 'no') { h.shut = true; clearInterval(h.beat); h.peer?.destroy(); throw oops('Chưa mở được phòng. Kiểm tra mạng rồi thử lại'); } return h;
  }
  throw oops('Chưa mở được phòng. Thử lại giúp mình');
}
export async function join(code) { code = tidy(code); if (code.length !== 6) throw oops('Mã phòng có 6 ký tự'); const g = new Guest(code); try { await g.dial(); return g; } catch (e) { g.shut = true; clearInterval(g.beat); g.peer?.destroy(); throw e.say !== undefined ? e : oops('Không vào được phòng'); } }
export const invite = code => `Vào chơi Mỹ Tho City với mình nha! Mã phòng: ${code}\n${location.origin}${location.pathname}?phong=${code}`;
