// Tương tác giữa hai người chơi: mời, đồng ý, rồi cùng nắm tay, ôm, hun má, đập tay, đấu võ, đánh caro, đánh bài.
// Mỗi người chỉ phát trạng thái của chính mình (trường a trong gói phòng chung), nên mất vài gói vẫn khớp lại được.
import { caro, bai, combo, beats, N } from './minigame.js';
import { icon } from './ui.js';

export const ACTS = {
  cho: { n: 'Chở đi', ask: 'lên xe để chở đi chơi', ic: 'xe', c: '#1f9a5a', near: true }, nho: { n: 'Xin quá giang', ask: 'cho quá giang', ic: 'nho', c: '#c98a1c', near: true },
  tay: { n: 'Nắm tay', ask: 'nắm tay đi dạo', ic: 'tay', c: '#2b7fd0', near: true }, om: { n: 'Ôm', ask: 'ôm một cái', ic: 'tim', c: '#e2452b', near: true, dur: 4, gap: .42 }, hun: { n: 'Hun má', ask: 'hun má', ic: 'moi', c: '#e76a9c', near: true, dur: 3.4, gap: .46 }, dap: { n: 'Đập tay', ask: 'đập tay', ic: 'ban', c: '#f0b323', near: true, dur: 1.9, gap: .82 },
  dau: { n: 'Đấu võ', ask: 'đấu võ vui', ic: 'dam', c: '#e2452b', near: true }, caro: { n: 'Caro', ask: 'đánh caro', ic: 'caro', c: '#2b7fd0' }, bai: { n: 'Tiến lên', ask: 'đánh bài tiến lên', ic: 'bai', c: '#e2452b' },
};
const GAME = { caro, bai }, HP = 6, REACH = 1.45, $ = id => document.getElementById(id), int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const h = (t, o = {}, ...k) => { const e = document.createElement(t); for (const a in o) a === 'on' ? e.onclick = o.on : a === 'down' ? e.onpointerdown = o.down : a === 'up' ? (e.onpointerup = e.onpointercancel = e.onpointerleave = o.up) : a in e && a !== 'style' && a !== 'role' ? e[a] = o[a] : e.setAttribute(a, o[a]); e.append(...k.flat().filter(x => x !== null && x !== undefined && x !== false)); return e; };
// lọc dữ liệu lạ từ người khác
export const laiXe = a => a.k === 'cho' ? !!a.l : a.k === 'nho' ? !a.l : false; // người cầm lái trong cặp đang chở nhau
const CHO = k => k === 'cho' || k === 'nho';
export function readAct(a) {
  if (!a || typeof a !== 'object' || !Object.hasOwn(ACTS, a.k) || typeof a.to !== 'string' || a.to.length > 80 || !int(a.n, 1, 2e9) || !['ask', 'on', 'no', 'end'].includes(a.p)) return null;
  return { to: a.to, k: a.k, n: a.n, p: a.p, l: a.l ? 1 : 0, g: typeof a.g === 'string' && a.g.length < 900 && /^[\w.-]*$/.test(a.g) ? a.g : '', r: int(a.r, 0, 9999) ? a.r : 0, h: int(a.h, 0, HP) ? a.h : HP, j: int(a.j, 0, 1e6) ? a.j : 0, b: a.b ? 1 : 0, w: a.w ? 1 : 0 };
}
export class Social {
  // c: { P, crowd, room, say, float, snd, part, name(u), free(x,z), dismount(), busy() }
  constructor(c) { this.c = c; this.S = null; this.inv = null; this.no = new Map(); this.t = 0; this.menuFor = null; this.score = [0, 0]; this.sel = new Set(); }
  get me() { return this.c.room.id; }
  who(id) { return id === this.me ? this.c.P : this.c.crowd.all.get(id); }
  get u() { return this.S && this.c.crowd.all.get(this.S.id); }
  get on() { return this.S?.p === 'on'; }
  get body() { return this.on && !!ACTS[this.S.k].near; } // đang tương tác bằng thân mình
  get lai() { return this.on && CHO(this.S.k) && laiXe({ k: this.S.k, l: this.S.lead }); } // mình đang cầm lái chở bạn
  get sau() { return this.on && CHO(this.S.k) && !this.lai; } // mình đang ngồi yên sau
  get board() { return this.on && !!GAME[this.S.k]; }
  send() { const S = this.S, r = this.c.room; if (S) r.a = { to: S.id, k: S.k, n: S.n, p: S.p, l: S.lead ? 1 : 0, ...(GAME[S.k] ? { g: S.log.join('.'), r: S.r } : S.k === 'dau' ? { h: S.hp, j: S.pn, b: S.bl ? 1 : 0, w: S.wind ? 1 : 0 } : {}) }; r.t = 0; }
  reply(u, a, p) { this.c.room.a = { to: u.id, k: a.k, n: a.n, p, l: 0 }; this.c.room.t = 0; this.wipe = 3; }

  /* ---------- mời ---------- */
  nearest(R = 5) { const P = this.c.P; let b = null, d = R; for (const u of this.c.crowd.shown) { const e = Math.hypot(u.x - P.x, u.z - P.z); if (e < d) { d = e; b = u; } } return b; }
  why(u, k) { // lý do chưa mời được
    if (this.c.room.st !== 'on') return 'Phòng chung chưa nối'; if (this.S) return 'Bạn đang bận với ' + this.c.name(this.u || {}); if (u.act?.p === 'on') return this.c.name(u) + ' đang bận, thử lại sau nha';
    if (ACTS[k].near && Math.hypot(u.x - this.c.P.x, u.z - this.c.P.z) > 7) return 'Lại gần ' + this.c.name(u) + ' hơn đã'; return this.c.busy(!!ACTS[k].near, k);
  }
  menu(u = this.nearest()) {
    if (!u) { this.c.say('Chưa có ai đứng gần đây', '', 2); return; } this.menuFor = u; const el = $('soc');
    el.replaceChildren(h('h2', { className: 'px' }, h('span', {}, 'Rủ ' + this.c.name(u)), h('button', { on: () => this.shut() }, 'Đóng')), h('div', { className: 'sg' }, Object.entries(ACTS).map(([k, a]) => h('button', { on: () => this.ask(u, k) }, icon(a.ic, a.c), h('span', {}, a.n))))); el.hidden = false; this.dir = 'menu';
  }
  shut() { if (this.dir) { $('soc').hidden = true; this.dir = null; this.menuFor = null; } }
  ask(u, k) {
    const w = this.why(u, k); if (w) { this.c.say(w, 'bad', 2.4); return; } this.shut(); this.S = { k, n: 1 + Math.floor(Math.random() * 1.9e9), id: u.id, p: 'ask', lead: true, t: 0, log: [], r: 0, hp: HP, pn: 0 }; this.wipe = 0; this.send(); this.c.say(`Đã rủ ${this.c.name(u)} ${ACTS[k].ask}, chờ trả lời`, '', 3); this.bar();
  }
  hear(u, a) { // gọi mỗi khi nhận gói của người khác
    a = readAct(a); const was = u.act; u.act = a; u.ackAt = this.t; if (a && was && a.j > was.j && a.n === was.n) u.jabs = (u.jabs || 0) + 1, u.jabT = 0;
    const S = this.S, mine = a && a.to === this.me;
    if (S && S.id === u.id) {
      if (mine && a.n === S.n) { if (S.p === 'ask') { if (a.p === 'on') { S.p = 'on'; this.begin(); } else if (a.p === 'no') { this.S = null; this.c.room.a = null; this.bar(); this.c.say(this.c.name(u) + ' chưa muốn lúc này', '', 2.6); } } else if (a.p === 'end') this.over(true, a); else if (a.p === 'on' || a.p === 'ask') this.data(a, was); }
      else if (S.p === 'on' && S.t > 2.5 && !(mine && a.p === 'ask' && a.n === S.n)) this.over(true, null);
    }
    if (this.inv?.u === u && (!mine || a.n !== this.inv.a.n || a.p !== 'ask')) { this.inv = null; this.bar(); }
    if (mine && a.p === 'ask' && !this.on && !this.inv && !(S && S.n === a.n) && !this.c.room.mute.has(u.id)) {
      const n = this.no.get(u.id); if (n && (n.n === a.n || n.t > this.t)) return; // vừa từ chối thì không bị hỏi dồn
      if (S && S.id === u.id && S.k === a.k) { if (this.me > u.id) { this.inv = { u, a, t: 20 }; this.answer(true); } return; } // hai người mời nhau cùng lúc
      this.inv = { u, a, t: 20 }; this.shut(); this.c.snd.good(); this.bar();
    }
  }
  answer(yes) {
    const i = this.inv; if (!i) return; const { u, a } = i; if (yes) { const w = ACTS[a.k].near && Math.hypot(u.x - this.c.P.x, u.z - this.c.P.z) > 12 ? 'Hai người đứng xa quá' : this.c.busy(!!ACTS[a.k].near, a.k); if (w) { this.c.say(w, 'bad', 2.4); return; } }
    this.inv = null; if (!yes) { this.no.set(u.id, { n: a.n, t: this.t + 12 }); if (!this.S) this.reply(u, a, 'no'); this.bar(); return; }
    this.S = { k: a.k, n: a.n, id: u.id, p: 'on', lead: false, t: 0 }; this.wipe = 0; this.begin();
  }
  begin() {
    const S = this.S; Object.assign(S, { t: 0, tt: 0, met: false, log: [], r: 0, ld: -1, hp: HP, pn: 0, bl: false, cd: 0, wind: false, seen: this.u?.act?.j || 0, foe: HP }); this.shut(); this.score = [0, 0]; this.sel.clear();
    if (this.lai) this.c.getOn(); else if (ACTS[S.k].near) this.c.dismount(); S.m = 0; if (CHO(S.k)) this.c.say(this.lai ? 'Chờ ' + this.c.name(this.u) + ' lên yên sau' : 'Lên xe ' + this.c.name(this.u) + ' nào', '', 2.6); this.send(); this.bar(); if (this.board) this.draw(); if (S.k === 'dau') this.c.say('Đấu võ vui! ' + (matchMedia('(pointer:coarse)').matches ? 'Bấm Đấm, giữ Đỡ để né' : 'Space đấm, giữ X để đỡ'), '', 3.4); if (S.k === 'tay') this.c.say(S.lead ? 'Bạn dẫn đường, cứ đi đi' : this.c.name(this.u) + ' dắt bạn đi', '', 2.6);
  }
  leave(quiet) { const S = this.S; if (!S) return; if (S.p === 'ask') { this.S = null; this.c.room.a = null; this.c.room.t = 0; this.bar(); return; } const xe = CHO(S.k); if (xe) this.drop(quiet); S.p = 'end'; this.send(); this.wipe = 3; this.S = null; if (!quiet && !xe) this.c.say(S.k === 'tay' ? 'Đã buông tay' : 'Đã nghỉ', '', 1.8); this.bar(); }
  over(remote, a) { // người kia đã kết thúc hoặc rời đi
    const S = this.S, u = this.u; if (!S) return; if (CHO(S.k)) { this.drop(false, true); this.S = null; this.c.room.a = null; this.c.room.t = 0; this.bar(); return; } this.S = null; this.c.room.a = null; this.c.room.t = 0; this.bar(); const nm = u ? this.c.name(u) : 'Người kia';
    if (S.k === 'dau' && a && a.h <= 0) { this.c.snd.good(); this.c.say('Bạn thắng ' + nm + '!', 'good', 3.4); this.c.P.cheer = 2.6; if (u) u.ko = 3; } else if (S.k === 'tay') this.c.say(nm + ' đã buông tay', '', 2.4); else if (GAME[S.k] || S.k === 'dau') this.c.say(nm + ' đã nghỉ', '', 2.6);
  }

  // hết chuyến: khách đứng xuống cạnh xe, tính quãng đường đã đi chung
  drop(quiet, far) {
    const S = this.S, nm = this.u ? this.c.name(this.u) : 'Bạn đồng hành', sau = this.sau; if (!this.on) return; if (sau) this.c.getOff(this.u); this.c.ferry(S.m || 0); if (quiet) return;
    const q = S.m > 60 ? ', đi chung ' + (S.m < 950 ? Math.round(S.m / 10) * 10 + ' m' : (S.m / 1000).toFixed(1).replace('.', ',') + ' km') : ''; this.c.say((sau ? (far ? 'Tới nơi rồi, xuống xe' : 'Đã xuống xe của ' + nm) : nm + ' đã xuống xe') + q, S.m > 60 ? 'good' : '', 3);
  }

  /* ---------- chạy mỗi bước: trả về true nếu nhân vật đang bị giữ, không tự lái ---------- */
  drive(dt) {
    const S = this.S, P = this.c.P; if (!this.on) return false; const u = this.u; if (!u) return false; if (GAME[S.k]) { return 'stop'; } const A = ACTS[S.k];
    if (S.k === 'tay') { if (S.lead) return false; this.beside(P, u); return true; }
    if (CHO(S.k)) {
      const X = u.x - P.x, Z = u.z - P.z, d = Math.hypot(X, Z); if (!S.met) { if (d < 1.5 && S.t > .5 || S.t > 5) { S.met = true; this.c.foot(); this.c.snd.good(); this.c.say(this.lai ? this.c.name(u) + ' lên xe rồi, chạy thôi!' : 'Ngồi vững nha, đi thôi!', 'good', 2.4); this.bar(); } else if (this.lai) return 'stop'; else { const s = Math.min(d, 3.6 * dt); P.yaw = Math.atan2(X, Z); P.dx = X / (d || 1); P.dz = Z / (d || 1); P.x += P.dx * s; P.z += P.dz * s; P.v = 0; P.stepping = true; return true; } }
      S.m += Math.hypot(u.x - (S.px ?? u.x), u.z - (S.pz ?? u.z)) < 8 ? Math.hypot(u.x - (S.px ?? u.x), u.z - (S.pz ?? u.z)) : 0; S.px = u.x; S.pz = u.z; if (this.lai) return false;
      P.x = u.x; P.z = u.z; P.yaw = u.yaw; P.dx = Math.sin(u.yaw); P.dz = Math.cos(u.yaw); P.v = u.to?.v || 0; P.up = !!u.to?.u; P.y = u.y || 0; P.stepping = false; return 'sau';
    }
    if (S.k === 'dau') { if (S.bl || P.ko > 0) { P.v = 0; return true; } return false; }
    // ôm, hun, đập tay: người được mời bước lại, hai người quay mặt vào nhau
    const X = u.x - P.x, Z = u.z - P.z, d = Math.hypot(X, Z) || 1; P.yaw = Math.atan2(X, Z); P.dx = X / d; P.dz = Z / d; P.v = 0; P.stepping = false;
    if (!S.lead) { // đứng ngang màn hình với bạn mình để nhìn rõ cả hai
      const k = A.gap * Math.SQRT1_2; if (!S.sd) { S.sd = (P.x - u.x) - (P.z - u.z) >= 0 ? 1 : -1; if (!this.c.free(u.x + k * S.sd, u.z - k * S.sd) && this.c.free(u.x - k * S.sd, u.z + k * S.sd)) S.sd *= -1; } const gx = u.x + k * S.sd - P.x, gz = u.z - k * S.sd - P.z, g = Math.hypot(gx, gz), s = Math.min(g, 3 * dt); if (g > .01) { P.x += gx / g * s; P.z += gz / g * s; } P.stepping = g > .15; } return true;
  }
  beside(p, L) { // đứng cạnh người dẫn, nếu vướng thì đổi bên hoặc đi sau
    const yaw = L.yaw, c = Math.cos(yaw), s = Math.sin(yaw); let b = null; for (const [a, k] of [[.56, -.26], [-.56, -.26], [0, -.75]]) { const x = L.x + c * a + s * k, z = L.z - s * a + c * k; if (this.c.free(x, z)) { b = [x, z, a]; break; } } b ||= [L.x, L.z, .6]; const mv = Math.hypot(b[0] - p.x, b[1] - p.z); p.x = b[0]; p.z = b[1]; p.yaw = yaw; p.side = b[2]; if (p === this.c.P) { p.dx = s; p.dz = c; p.v = 0; } p.stepping = mv > .012; return mv;
  }
  punch() { const S = this.S; if (!this.on || S.k !== 'dau' || S.cd > 0 || S.bl || this.c.P.ko > 0) return; S.cd = .5; S.pn++; this.c.P.jabT = 0; this.c.P.jabs = (this.c.P.jabs || 0) + 1; this.c.snd.whoosh(); this.send(); }
  guard(v) { const S = this.S; if (this.on && S.k === 'dau' && S.bl !== v) { S.bl = v; this.send(); } }
  data(a) { // gói mới của người đang chơi cùng
    const S = this.S, P = this.c.P, u = this.u; if (!u) return;
    if (S.k === 'dau') {
      if (a.h < S.foe) { this.fxHit(u); } S.foe = a.h; const hits = Math.min(2, a.j - S.seen); S.seen = Math.max(S.seen, a.j);
      if (hits > 0 && S.hp > 0) { const X = P.x - u.x, Z = P.z - u.z, d = Math.hypot(X, Z) || 1; if (d < REACH) { if (S.bl) { this.c.snd.punch(.4); this.c.float(P, 'Đỡ!', '', .7); } else { S.hp = Math.max(0, S.hp - hits); this.fxHit(P); const x = P.x + X / d * .4, z = P.z + Z / d * .4; if (this.c.free(x, z)) { P.x = x; P.z = z; } if (!S.hp) { P.ko = 3; S.p = 'end'; this.send(); this.wipe = 3; this.S = null; this.c.snd.bad(); this.c.say('Bạn thua rồi, làm lại ván khác nha', '', 3.2); } else this.send(); } } }
      this.bar(); return;
    }
    if (GAME[S.k]) { const L = a.g ? a.g.split('.') : []; S.theirR = a.r; S.theirN = L.length; if (a.r === S.r) { const s = this.state(); if (L.length === S.log.length + 1 && !s.end && s.turn !== this.me01() && S.log.every((m, i) => m === L[i]) && GAME[S.k].play(L, S.n, S.r, S.ld)) { S.log = L; this.c.snd.card(); this.send(); this.after(); } } this.draw(); }
  }
  fxHit(o) { this.c.snd.punch(1); this.c.float(o, ['BỐP!', 'BỤP!', 'BINH!'][Math.floor(Math.random() * 3)], 'p', .8); for (let i = 0; i < 7; i++) { const a = i * .9; this.c.part.add({ x: o.x, y: 1.6 + (o.up ? o.y : 0), z: o.z, vx: Math.cos(a) * 2, vy: 1.4, vz: Math.sin(a) * 2, g: 5, s: .09, t: .45, col: i % 2 ? '#ffd24a' : '#fff6df' }); } }
  tick(dt) {
    this.t += dt; const S = this.S, P = this.c.P; if (this.wipe > 0 && (this.wipe -= dt) <= 0 && !S) { this.c.room.a = null; this.c.room.t = 0; } if (P.ko > 0) P.ko -= dt; if (P.cheer > 0) P.cheer -= dt;
    if (this.inv && ((this.inv.t -= dt) <= 0 || !this.c.crowd.all.has(this.inv.u.id))) { if (this.inv.t <= 0) this.no.set(this.inv.u.id, { n: this.inv.a.n, t: this.t + 5 }); this.inv = null; this.bar(); }
    if (this.dir === 'menu' && (!this.c.crowd.all.has(this.menuFor?.id))) this.shut(); if (!S) return; S.t += dt; const u = this.u; if (!u) { S.p === 'on' ? this.over(true, null) : this.leave(true); return; }
    if (S.p === 'ask') { if (S.t > 21) { this.leave(true); this.c.say(this.c.name(u) + ' không trả lời', '', 2.4); } return; }
    if (S.cd > 0) S.cd -= dt; const A = ACTS[S.k], d = Math.hypot(u.x - P.x, u.z - P.z);
    if (A.dur) { if (!S.met && (d < A.gap + .16 || S.t > 4)) S.met = true; if (S.met) { const o = S.tt; S.tt += dt; const at = v => o < v && S.tt >= v; if (S.k === 'om' && at(.7)) this.love(3); if (S.k === 'hun' && at(1.1)) { this.love(5); this.c.snd.kiss(); } if (S.k === 'dap' && at(.75)) { this.c.snd.clap(); this.c.float(P, 'Bốp!', '', .8); } if (S.tt > A.dur + (S.lead ? 0 : 2)) this.leave(true); } }
    if (this.lai && S.met && d > 60) this.leave();
    if (S.k === 'dau' && d > 11) { this.leave(true); this.c.say('Hai người đi xa quá, nghỉ đấu', '', 2.4); }
    if (S.k === 'tay' && d > 9 && S.t > 3) this.leave();
  }
  love(n) { const P = this.c.P, u = this.u; for (let i = 0; i < n; i++) for (const q of [P, u]) if (q) this.c.part.add({ x: q.x + (Math.random() - .5) * .7, y: 1.9 + (q.up ? q.y : 0) + Math.random() * .3, z: q.z + (Math.random() - .5) * .7, vy: .7 + Math.random() * .4, s: .11, t: 1.3, fl: .3, col: i % 2 ? '#ff6f9f' : '#e2342b' }); this.c.float(P, '♥', 'h', 1.6); }

  /* ---------- dáng người: chạy sau khi mọi nhân vật đã đứng vào chỗ ---------- */
  pose(dt) {
    const all = this.c.crowd.shown, my = this.c.P; for (const u of all) { if (u.jabT !== undefined) u.jabT += dt; if (u.ko > 0) u.ko -= dt; if (u.act && !u.act.at) u.act.at = 0; }
    if (my.jabT !== undefined) my.jabT += dt; const a0 = this.on ? { to: this.S.id, k: this.S.k, p: 'on', l: this.S.lead ? 1 : 0, b: this.S.bl } : null;
    // chở nhau: người ngồi sau vẽ chung trên xe của người lái, ở máy nào cũng vậy
    for (const q of [my, ...all]) {
      const a = q === my ? a0 : q.act, o = a?.p === 'on' && CHO(a.k) ? this.who(a.to) : null, b = o && (o === my ? a0 : o.act), pair = !!(b && b.p === 'on' && b.k === a.k && b.to === (q === my ? this.me : q.id)), lx = pair && laiXe(a);
      if (!pair || q.inBus || o.inBus) { if (q.cho) { q.cho = false; q.yen = null; this.c.reseat(q, null); if (q.walk) q.walk.g.visible = !!q.foot && !q.bus?.g?.visible && !(q === my && my.bus); } continue; }
      if (!q.cho) { if (!o.cho && Math.hypot(o.x - q.x, o.z - q.z) > 1.6 && !(this.S && (q === my || o === my) && this.S.met)) continue; q.cho = true; q.yen = null; }
      if (lx) { const key = o === my ? 'toi' + this.c.rev() : o.id + ':' + (o.p?.rev ?? '') + ':' + (o.lookN || 0); if (q.yen !== key && q.foot === false) { q.yen = key; this.c.reseat(q, o); } }
      else { if (q.walk) q.walk.g.visible = false; if (q !== my) { q.x = o.x; q.z = o.z; q.y = o.y; } }
    }
    for (const q of [my, ...all]) {
      if (q.cho) { q.walk?.act(null); continue; }
      const a = q === my ? a0 : q.act, w = q.walk, foot = q === my ? my.foot : q.foot; if (!w || !foot) continue; const o = a?.p === 'on' ? this.who(a.to) : null;
      if (q.ko > 0) { w.act('ko', q.ko); continue; } if (q === my && my.cheer > 0) { w.act('cheer', my.cheer); continue; } if (!o || !(o === my ? a0 : o.act)) { w.act(null); q.poseT = 0; continue; }
      const X = o.x - q.x, Z = o.z - q.z, d = Math.hypot(X, Z);
      if (a.k === 'tay') { if (!a.l) { this.beside(q, o); w.at(q.x, null, q.z, q.yaw); } const f = a.l ? o : q; if (d < 1.6) w.act('tay', 0, (f.side ?? .6) * (a.l ? 1 : -1)); continue; }
      if (ACTS[a.k].near && d > .01 && d < 5) { const yaw = Math.atan2(X, Z); w.at(q.x, null, q.z, yaw); if (q !== my && q.to && a.k !== 'dau') q.yaw = yaw; }
      if (ACTS[a.k].dur) { if (d < ACTS[a.k].gap + .3) q.poseT = (q.poseT || 0) + dt; else q.poseT = 0; w.act(q.poseT ? a.k : null, q.poseT, a.l); }
      else if (a.k === 'dau') w.act('dau', q.jabT ?? 9, (q.jabs || 0) % 2 ? 1 : -1, a.b); else w.act(null);
    }
  }
  label(u) { const a = u.act; return a?.p === 'on' && GAME[a.k] ? ' · ' + (a.k === 'caro' ? 'đánh caro' : 'đánh bài') : ''; }

  /* ---------- thanh nhỏ: lời mời, máu, nút buông tay ---------- */
  bar() {
    const el = $('sbar'), S = this.S, i = this.inv, k = []; if (!this.board) $('gm').hidden = true;
    if (i) { k.push(h('b', {}, `${this.c.name(i.u)} rủ bạn ${ACTS[i.a.k].ask}`), h('div', { className: 'acts' }, h('button', { className: 'gold', on: () => this.answer(true) }, 'Đồng ý'), h('button', { className: 'alt', on: () => this.answer(false) }, 'Từ chối'))); }
    else if (S?.p === 'ask') k.push(h('b', {}, `Đang chờ ${this.c.name(this.u || {})}`), h('div', { className: 'acts' }, h('button', { className: 'alt', on: () => this.leave() }, 'Thôi')));
    else if (this.on && CHO(S.k)) k.push(h('div', { className: 'acts' }, h('button', { className: 'alt', on: () => this.leave() }, this.lai ? 'Cho bạn xuống' : 'Xuống xe')));
    else if (this.on && S.k === 'tay') k.push(h('div', { className: 'acts' }, h('button', { className: 'alt', on: () => this.leave() }, 'Buông tay')));
    else if (this.on && S.k === 'dau') { const heart = n => h('span', { className: 'hp', 'aria-label': n + ' máu' }, Array.from({ length: HP }, (_, j) => h('i', { className: j < n ? 'on' : '' }))); k.push(h('div', { className: 'vs' }, h('b', {}, 'Bạn'), heart(S.hp), h('b', {}, this.c.name(this.u || {})), heart(S.foe)), h('div', { className: 'acts' }, h('button', { className: 'gold', down: e => { e.preventDefault(); this.punch(); } }, 'Đấm'), h('button', { className: 'alt', down: e => { e.preventDefault(); this.guard(true); }, up: () => this.guard(false) }, 'Đỡ'), h('button', { className: 'alt', on: () => this.leave() }, 'Nghỉ'))); }
    // đang giữ nút đỡ thì không dựng lại nút
    const sig = i ? 'i' + i.a.n : S ? S.p + S.k + S.n : ''; if (sig === this.sig && S?.k === 'dau' && S.p === 'on') { el.querySelector('.vs')?.replaceWith(k[0]); return; } this.sig = sig; el.replaceChildren(...k); el.hidden = !k.length;
  }

  /* ---------- bàn caro, bài ---------- */
  me01() { return this.S.lead ? 0 : 1; }
  state() { return GAME[this.S.k].play(this.S.log, this.S.n, this.S.r, this.S.ld); }
  play(m) { const S = this.S, s = this.state(); if (s.end || s.turn !== this.me01() || S.theirR !== undefined && S.theirR < S.r) return false; const L = [...S.log, m]; if (!GAME[S.k].play(L, S.n, S.r, S.ld)) return false; S.log = L; this.sel.clear(); this.c.snd.card(); this.send(); this.after(); this.draw(); return true; }
  after() { const s = this.state(); if (!s.end) return; if (s.win >= 0) this.score[s.win === this.me01() ? 0 : 1]++; s.win === this.me01() ? this.c.snd.good() : this.c.snd.bad(); }
  again() { const S = this.S; S.ld = this.state().win; S.r++; // ván sau người về nhất đi trước
    S.log = []; this.sel.clear(); this.send(); this.draw(); }
  draw() {
    const S = this.S, el = $('gm'); if (!this.board) { el.hidden = true; return; } const s = this.state(), me = this.me01(), foe = this.c.name(this.u || {}), wait = S.theirR !== undefined && S.theirR < S.r, mine = !s.end && !wait && s.turn === me;
    const st = s.end ? (s.win < 0 ? 'Hòa' : s.win === me ? 'Bạn thắng!' : foe + ' thắng') : wait ? 'Chờ ' + foe + ' vào ván mới' : mine ? 'Tới lượt bạn' : 'Tới lượt ' + foe;
    const f = document.activeElement?.dataset?.i, body = S.k === 'caro' ? this.vCaro(s, mine, me) : this.vBai(s, mine, me, foe), foot = s.end ? h('div', { className: 'acts' }, h('button', { className: 'gold', on: () => this.again(), disabled: S.theirR === S.r && S.theirN < S.log.length }, S.theirR > S.r ? foe + ' muốn chơi tiếp' : 'Ván nữa')) : null;
    el.replaceChildren(h('h2', { className: 'px' }, h('span', {}, `${ACTS[S.k].n}, bạn ${this.score[0]} : ${this.score[1]} ${foe}`), h('button', { on: () => this.leave() }, 'Nghỉ')), h('p', { className: 'gst' + (mine ? ' me' : ''), role: 'status' }, st), ...body, ...(foot ? [foot] : [])); el.hidden = false; if (f !== undefined) el.querySelector(`[data-i="${f}"]`)?.focus();
  }
  vCaro(s, mine, me) { return [h('div', { className: 'caro', style: `grid-template-columns:repeat(${N},1fr)` }, Array.from(s.b, (v, i) => { const e = h('button', { className: (v < 0 ? '' : v === me ? 'x' : 'o') + (i === s.last ? ' last' : '') + (s.line?.includes(i) ? ' win' : ''), disabled: v >= 0 || !mine, on: () => this.play(caro.move(i)), 'aria-label': `Hàng ${Math.floor(i / N) + 1}, cột ${i % N + 1}` + (v < 0 ? '' : v === me ? ', quân bạn' : ', quân đối thủ') }, v < 0 ? '' : v === me ? '×' : '○'); e.dataset.i = i; return e; }))]; }
  vBai(s, mine, me, foe) {
    const RK = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'], SU = ['♠', '♣', '♦', '♥'], SN = ['bích', 'chuồn', 'rô', 'cơ'], card = (v, on) => { const e = h(on ? 'button' : 'span', { className: 'cd' + ((v & 3) > 1 ? ' r' : '') + (this.sel.has(v) ? ' up' : ''), ...(on ? { on, 'aria-label': RK[v >> 2] + ' ' + SN[v & 3], 'aria-pressed': String(this.sel.has(v)) } : {}) }, h('b', {}, RK[v >> 2]), h('i', {}, SU[v & 3])); if (on) e.dataset.i = v; return e; };
    const hand = s.h[me], c = [...this.sel].filter(v => hand.includes(v)), k = c.length ? combo(c) : null, ok = mine && k && beats(s.last, k) && (!s.first || !s.dau || c.includes(s.low));
    return [h('div', { className: 'foe' }, Array.from({ length: s.h[1 - me].length }, () => h('i', {})), h('small', {}, `${foe} còn ${s.h[1 - me].length} lá`)), h('div', { className: 'tbl' }, s.cards.length ? s.cards.map(v => card(v)) : h('small', {}, s.first && !s.dau ? (mine ? 'Bạn về nhất ván trước nên đi trước, đánh gì cũng được' : foe + ' về nhất ván trước nên đi trước') : s.first ? (mine ? 'Bạn đi trước, phải có lá nhỏ nhất: ' + RK[s.low >> 2] + ' ' + SN[s.low & 3] : foe + ' đi trước') : s.pass ? (mine ? foe + ' bỏ lượt, bạn đánh gì cũng được' : 'Bạn bỏ lượt') : '')),
      h('div', { className: 'hand' }, hand.map(v => card(v, () => { this.sel.has(v) ? this.sel.delete(v) : this.sel.add(v); this.draw(); }))), s.end ? null : h('div', { className: 'acts' }, h('button', { className: 'gold', disabled: !ok, on: () => this.play(bai.move(c)) }, 'Đánh'), h('button', { className: 'alt', disabled: !mine || !s.last, on: () => this.play('-') }, 'Bỏ lượt'))].filter(Boolean);
  }
  key(code, down) { // trả về true nếu phím đã được dùng
    if (this.on && this.S.k === 'dau') { if (code === 'Space') { if (down) this.punch(); return true; } if (code === 'KeyX') { this.guard(down); return true; } } if (!down) return false;
    if (this.inv && (code === 'KeyY' || code === 'KeyN')) { this.answer(code === 'KeyY'); return true; } if (code === 'KeyT') { this.dir ? this.shut() : this.S ? 0 : this.menu(); return true; } if (code === 'Escape' && this.dir) { this.shut(); return true; } return false;
  }
}
