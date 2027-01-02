// Bàn tiến lên trong khu vui chơi: chơi với máy, hoặc mở bàn cho 2 đến 4 người trong phòng chung.
// Chủ bàn giữ ván bài: phát số chia bài, danh sách ghế và chuỗi nước đi. Khách chỉ gửi lời xin vào và nước đi của mình;
// máy nào cũng tự dựng lại ván từ chuỗi đó nên mất vài gói vẫn khớp lại được.
import { combo, beats, A52 } from './minigame.js';
import { xem, nghi, go, DIEM } from './tienlen.js';
import { chanDung } from './bia.js';
import { WalkView, playerLook, JOBS } from './actors.js';
import { BAN, GHE, VX, FZ } from './vui.js';

// mức cược tính bằng tiền trong game cho mỗi điểm; ván nào cũng giữ trước số thua nhiều nhất, xong ván mới trả
export const MUC = [0, 10000, 50000, 100000, 500000], thuaMax = (n, u) => -DIEM[n][n - 1] * MUC[u]; const vnd = v => v.toLocaleString('vi-VN') + 'đ', gon = v => v >= 1e6 ? (v / 1e6).toLocaleString('vi-VN') + ' triệu' : v / 1000 + '.000đ', dau = v => (v > 0 ? '+' : v < 0 ? '−' : '') + vnd(Math.abs(v));

const $ = id => document.getElementById(id), int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, GIAY = 30, FNAME = ['Nhất', 'Nhì', 'Ba', 'Bét'];
const h = (t, o = {}, ...k) => { const e = document.createElement(t); for (const a in o) a === 'on' ? e.onclick = o.on : a === 'class' ? e.className = o.class : a === 'disabled' ? e.disabled = !!o.disabled : e.setAttribute(a, o[a]); e.append(...k.flat().filter(x => x !== null && x !== undefined && x !== false)); return e; };
const MAY = [['Chú Tư', { sex: 'nam', eq: { top: { id: 'qo-polo', c: 0 }, pants: { id: 'qo-tay', c: 3 }, hat: { id: 'qo-phot', c: 2 } }, body: { beard: 'mus', hc: '#c9ccd2' }, skin: 1 }], ['Cô Bảy', { sex: 'nu', eq: { top: { id: 'nt-hoanhi', c: 1 } }, body: { hs: 'bun' }, skin: 0 }], ['Út Lì', { sex: 'nam', eq: { top: { id: 'p8-bongro', c: 1 }, pants: { id: 'p8-rach', c: 0 }, hat: { id: 'p8-snap', c: 2 } }, body: { hs: 'short' }, skin: 0 }], ['Chị Ngân', { sex: 'nu', eq: { top: { id: 'p8-loang', c: 0 }, pants: { id: 'nt-ong', c: 1 } }, body: { hs: 'pony' }, skin: 0 }]];
const dangMay = i => playerLook({ job: 'taixe', color: JOBS[0].colors[0], acc: [], ...MAY[i][1] }, false);

// ghế: '' trống, 'm0'..'m3' là máy, còn lại là mã người chơi
export function docBan(d) { // lọc gói từ máy khác
  if (!d || typeof d !== 'object' || !int(d.i, 0, 3) || !int(d.n, 1, 2e9)) return null; const g = typeof d.g === 'string' && d.g.length < 700 && /^[A-Za-z.-]*$/.test(d.g) ? d.g : '', o = { i: d.i, n: d.n, r: int(d.r, 0, 9999) ? d.r : 0, g };
  if (typeof d.h === 'string') return d.h.length <= 80 ? { ...o, h: d.h } : null;
  if (!Array.isArray(d.p) || d.p.length < 2 || d.p.length > 4 || d.p.some(x => typeof x !== 'string' || x.length > 80)) return null; const n = d.p.length;
  const u = int(d.u, 0, MUC.length - 1) ? d.u : 0, k = Array.isArray(d.k) && d.k.length === n ? d.k.map(x => x ? 1 : 0) : Array(n).fill(1);
  return { ...o, u, k, p: d.p, c: d.c ? 1 : 0, l: int(d.l, -1, n - 1) ? d.l : -1, d: Array.isArray(d.d) && d.d.length === n && d.d.every(x => int(x, -99999, 99999)) ? d.d : Array(n).fill(0), b: int(d.b, 0, 9999) ? d.b : 0 };
}
export class BanBai {
  // c: { P, crowd, room, say, snd, name(u), scene, mat, look(), ngoi(x,z,yaw,bx,bz), day(), roomBox(), nhan(t), save, store }
  constructor(c) { this.c = c; this.B = null; this.sel = new Set(); this.hoi = null; this.t = 0; this.v = []; this.out = 0; this.u = 0; this.giu = null; }
  // tiền giữ trước khi chia bài: trừ thẳng vào bản lưu, nên tải lại trang giữa ván cũng là bỏ bàn
  get dat() { return this.giu ? this.giu.v : 0; }
  datCuoc() { const B = this.B, g = this.ghe; if (!B || !B.c || !B.u || g < 0 || !B.k[g] || this.giu && this.giu.r === B.r && this.giu.n === B.n) return; const s = this.van(); if (!s || s.end) return; if (this.giu) this.hoan(); const v = thuaMax(B.p.length, B.u); this.giu = { n: B.n, r: B.r, v }; this.c.save.money -= v; this.c.store(); }
  hoan() { if (!this.giu) return; this.c.save.money += this.giu.v; this.giu = null; this.c.store(); }
  get du() { const B = this.B, n = B.p.length; return !B.u || this.c.save.money + this.dat >= thuaMax(n, B.u); }
  get on() { return !!this.B || this.hoi !== null; }
  get chu() { return !!this.B && !this.B.h; }
  get me() { return this.c.room.id || 'toi'; }
  get ghe() { return this.B ? this.B.p.indexOf(this.me) : -1; }
  van(B = this.B) { return B && B.c ? xem(B.g ? B.g.split('.') : [], B.n + B.r * 7919, B.p.length, B.l) : null; }
  ten(id) { return id === this.me ? 'Bạn' : /^m[0-3]$/.test(id) ? MAY[+id[1]][0] : id ? this.c.name(this.c.crowd.all.get(id) || {}) : 'Ghế trống'; }
  fig(id) { return id === this.me ? this.c.P.walk.fig : /^m[0-3]$/.test(id) ? this.v[+id[1]]?.fig : this.c.crowd.all.get(id)?.walk?.fig; }
  cacBan() { return this.c.crowd.shown.filter(u => u.ban && u.ban.p).map(u => ({ u, b: u.ban })); } // bàn người khác đang mở
  tai(i) { return this.cacBan().find(q => q.b.i === i); }

  /* ---------- mở bàn, vào bàn, rời bàn ---------- */
  mo(i) { if (this.B) return; this.c.day(); this.hoi = i; this.ve(); }
  dong() { this.hoi = null; $('cb').hidden = true; }
  choiMay(n) { if (!this.coTien(n)) return; this.tao(['m' + 0, 'm1', 'm2', 'm3'].sort(() => Math.random() - .5).slice(0, n - 1), 1); }
  coTien(n) { const v = thuaMax(n, this.u); if (this.c.save.money >= v) return true; this.c.say(`Mức này cần có sẵn ${vnd(v)}`, 'bad', 2.6); return false; }
  moPhong(n) { if (!this.coTien(n)) return; this.tao(Array(n - 1).fill(''), 0); this.c.say('Đã mở bàn ' + (this.B.i + 1) + ', chờ bạn bè vào', 'good', 3); }
  tao(p, c) { const i = this.hoi; this.hoi = null; const n = 1 + Math.floor(Math.random() * 1.9e9); this.B = { i, n, u: this.u, k: Array(p.length + 1).fill(1), r: 0, g: '', p: [this.me, ...p], c, l: -1, d: Array(p.length + 1).fill(0), b: 0 }; this.sel.clear(); this.han = GIAY; this.cho = 1.4; this.xong = false; this.c.snd.card(); this.datCuoc(); this.gui(); this.ngoi(); this.ve(); }
  vao(u) { const b = u.ban; if (!b?.p) return; if (!b.p.some(x => x === '' || /^m/.test(x))) { this.c.say('Bàn đủ người rồi', 'bad', 2); return; } if (b.u && this.c.save.money < thuaMax(b.p.length, b.u)) { this.c.say(`Bàn này cược ${gon(MUC[b.u])} một điểm, cần có sẵn ${vnd(thuaMax(b.p.length, b.u))}`, 'bad', 3.2); return; } this.hoi = null; this.B = { ...b, k: [...b.k], h: u.id, xin: 8, p: [...b.p] }; this.sel.clear(); this.xong = false; this.gui(); this.ve(); }
  roi(quiet, hoan) { const B = this.B; if (!B) return this.dong(); const mat = this.dat; if (hoan) this.hoan(); this.giu = null; this.B = null; this.hoi = null; this.c.room.ban = null; this.c.room.t = 0; $('cb').hidden = true; this.c.dung(); if (!quiet) this.c.say(mat ? `Bỏ bàn giữa ván, mất ${vnd(mat)} tiền cược` : 'Đã rời bàn', mat ? 'bad' : '', mat ? 3 : 1.6); else if (mat && hoan) this.c.say(`Đã trả lại ${vnd(mat)} tiền cược`, '', 2.6); }
  gui() { const B = this.B, r = this.c.room; if (!B) return; r.ban = B.h ? { i: B.i, n: B.n, r: B.r, h: B.h, g: B.de || '' } : { i: B.i, n: B.n, r: B.r, g: B.g, u: B.u, k: B.k, p: B.p, c: B.c, l: B.l, d: B.d, b: B.b }; r.t = 0; }
  ngoi() { const g = this.ghe; if (g < 0) return; const [x, z] = BAN[this.B.i], a = GHE[this.cho4(g)]; this.c.ngoi(VX + x + Math.sin(a) * 1.58, FZ[1] + z + Math.cos(a) * 1.58, a + Math.PI, VX + x + Math.sin(a) * 2.35, FZ[1] + z + Math.cos(a) * 2.35); }
  cho4(g) { return this.B.p.length === 2 ? g * 2 : g; } // hai người thì ngồi đối diện

  /* ---------- nhận gói ---------- */
  nghe(u) { // gọi mỗi khi trạng thái của một người đổi
    const B = this.B, a = u.ban; if (!B) { if (this.hoi !== null) this.ve(); return; }
    if (!B.h) { // mình là chủ bàn
      if (!a || a.h !== this.me || a.n !== B.n) { const g = B.p.indexOf(u.id); if (g > 0 && (u.banT = (u.banT || 0) + 1) > 1) this.thay(g); return; } u.banT = 0;
      if (!B.p.includes(u.id)) { let g = B.p.indexOf(''); if (g < 0) g = B.p.findIndex(x => /^m/.test(x)); if (g < 0) return; B.p[g] = u.id; B.d[g] = 0; B.k[g] = B.c && !this.van()?.end ? 0 : 1; this.c.snd.good(); this.c.say(this.c.name(u) + ' vào bàn', 'good', 2); if (!B.c && !B.p.includes('')) this.batDau(); this.gui(); this.ve(); return; }
      if (B.c && a.r === B.r && a.g) { const s = this.van(); if (!s.end && B.p[s.turn] === u.id && a.g === this.ma(B.g, a.g)) this.them(a.g.split('.').pop()); } return;
    }
    if (u.id !== B.h) return; if (!a || !a.p || a.n !== B.n || a.i !== B.i) { this.roi(true, 1); this.c.say('Chủ bàn đã nghỉ, tiền cược được trả lại', '', 2.6); return; }
    const co = a.p.includes(this.me), cu = B.g, moi = a.r !== B.r || a.c !== B.c, s0 = this.ghe; if (!co && !B.xin) { this.roi(true, 1); this.c.say('Bạn đã rời bàn', '', 2); return; }
    const truoc = B.p.join(); Object.assign(B, { r: a.r, g: a.g, p: [...a.p], u: a.u, k: [...a.k], c: a.c, l: a.l, d: a.d, b: a.b }); if (co) B.xin = 0; if (moi) { this.sel.clear(); B.de = ''; this.xong = false; } if (B.de && (B.g === B.de || !B.de.startsWith(B.g))) B.de = ''; if (co && s0 !== this.ghe) this.ngoi(); if (co && a.c && moi && !this.van()?.end && !this.du) { this.roi(true); this.c.say('Hết tiền cược rồi, rời bàn nha', 'bad', 3); return; } this.datCuoc(); this.gui(); if (cu !== B.g || moi) { this.han = GIAY; this.c.snd.card(); this.ket(); } if (cu !== B.g || moi || truoc !== B.p.join()) this.ve();
  }
  ma(g, x) { const m = x.split('.').pop(); return g ? g + '.' + m : m; }
  thay(g) { const B = this.B, id = B.p[g], dung = new Set(B.p); this.c.say(this.ten(id) + ' rời bàn' + (B.c ? ', máy vào thay' : ''), '', 2.4); B.p[g] = B.c ? ['m0', 'm1', 'm2', 'm3'].find(x => !dung.has(x)) : ''; B.d[g] = 0; this.cho = 1.2; this.gui(); this.ve(); }
  batDau() { const B = this.B; if (B.p.filter(Boolean).length < 2) return; if (B.p.includes('')) { B.p = B.p.filter(Boolean); B.d = Array(B.p.length).fill(0); } if (!this.du) { this.c.say('Bạn chưa đủ tiền cược', 'bad', 2.6); return; } B.c = 1; B.r = 0; B.g = ''; B.l = -1; this.moi(); this.ngoi(); }
  themMay() { const B = this.B, k = ['m0', 'm1', 'm2', 'm3'].find(x => !B.p.includes(x)), g = B.p.indexOf(''); if (g < 0) return; B.p[g] = k; if (!B.p.includes('')) this.batDau(); else { this.gui(); this.ve(); } }
  moi() { const B = this.B; B.k = Array(B.p.length).fill(1); this.datCuoc(); this.sel.clear(); this.han = GIAY; this.cho = 1.6; this.xong = false; this.c.snd.card(); this.gui(); this.ve(); }
  vanSau() { const B = this.B, s = this.van(); if (!s?.end || B.h) return; if (!this.du) { this.c.say('Hết tiền cược rồi, mở bàn mức thấp hơn nha', 'bad', 3); return; } B.l = s.hang[0]; B.r++; B.g = ''; this.moi(); } // người về nhất ván này đi trước ván sau

  /* ---------- đánh ---------- */
  them(m) { // chỉ chủ bàn ghi vào ván
    const B = this.B, g = this.ma(B.g, m), s = xem(g.split('.'), B.n + B.r * 7919, B.p.length, B.l); if (!s) return false; B.g = g; this.han = GIAY; this.cho = 1 + Math.random() * .9; if (m === '-') this.c.snd.whoosh?.(); else this.c.snd.card(); if (s.chat) this.c.snd.punch(.8);
    if (s.end) { const D = DIEM[B.p.length]; B.d = B.d.map((v, i) => v + (B.u && !B.k[i] ? 0 : D[s.hang.indexOf(i)])); B.b++; } this.gui(); this.ket(); this.ve(); return true;
  }
  danh(m) { const B = this.B, s = this.van(); if (!s || s.end || s.turn !== this.ghe) return; if (!B.h) { if (this.them(m)) { this.sel.clear(); this.ve(); } return; } const g = this.ma(B.g, m); if (!xem(g.split('.'), B.n + B.r * 7919, B.p.length, B.l)) return; B.de = g; this.sel.clear(); this.gui(); this.ve(); }
  ket() { const s = this.van(); if (!s?.end || this.xong) return; this.xong = true; const g = this.ghe, k = s.hang.indexOf(g); if (k === 0) { this.c.snd.good(); this.c.nhat?.(); } else this.c.snd.bad(); const B = this.B; this.an = null; if (this.giu && this.giu.n === B.n && this.giu.r === B.r) { this.an = DIEM[B.p.length][k] * MUC[B.u]; this.c.save.money += this.giu.v + this.an; this.giu = null; this.c.store(); this.c.say(this.an > 0 ? `Thắng ${vnd(this.an)}` : this.an < 0 ? `Thua ${vnd(-this.an)}` : 'Hòa vốn', this.an > 0 ? 'good' : this.an < 0 ? 'bad' : '', 2.6); } }
  goiY() { const s = this.van(); if (!s || s.turn !== this.ghe) return; const m = nghi(s); this.sel = new Set(m === '-' ? [] : [...m].map(v => A52.indexOf(v))); if (m === '-') this.c.say('Nên nhịn lượt này', '', 1.6); this.ve(); }
  tick(dt) {
    this.t += dt; this.bot(dt); if (this.B && (this.vt = (this.vt || 0) + dt) > .5) { this.vt = 0; this.mat(); } const B = this.B; if (B && !B.h && B.p[0] !== this.me) { B.p[0] = this.me; this.gui(); } // vừa vào phòng giữa ván thì đổi sang mã mới
    if (!B) { if (this.hoi !== null && (this.q = (this.q || 0) + dt) > 1) { this.q = 0; const s = JSON.stringify(this.cacBan().map(q => [q.u.id, q.b.i, q.b.p])); if (s !== this.qs) { this.qs = s; this.ve(); } } return; }
    if (B.h) { const u = this.c.crowd.all.get(B.h); if (!u) { this.roi(true, 1); this.c.say('Mất kết nối với chủ bàn, tiền cược được trả lại', 'bad', 2.6); return; } if (B.xin && (B.xin -= dt) <= 0) { this.roi(true); this.c.say('Chủ bàn chưa trả lời, thử lại nha', 'bad', 2.6); return; } }
    else for (let g = 1; g < B.p.length; g++) { const id = B.p[g]; if (id && !/^m/.test(id) && !this.c.crowd.all.has(id)) this.thay(g); }
    const s = this.van(); if (!s || s.end) return; const nguoi = B.p.filter(x => x && !/^m/.test(x)).length; if (nguoi > 1) { const a = Math.ceil(this.han); this.han -= dt; if (Math.ceil(this.han) !== a) { const e = $('cbt'); if (e) e.textContent = Math.max(0, a - 1) + ' giây'; } }
    if (B.h) return; const id = B.p[s.turn]; if (/^m/.test(id)) { if ((this.cho -= dt) <= 0) this.them(nghi(s)); } else if (nguoi > 1 && this.han < (id === this.me ? 0 : -2)) this.them(s.last ? '-' : nghi(s)); // hết giờ: bỏ lượt, tới lượt ra bài thì máy đánh giùm
  }
  // người máy ngồi quanh bàn, cả bàn của mình lẫn bàn người khác
  bot() {
    const L = []; for (const b of [this.B && !(this.B.xin) ? this.B : null, ...this.cacBan().map(q => q.b)]) if (b) b.p.forEach((id, g) => { if (/^m[0-3]$/.test(id) && !(this.B && b !== this.B && b.i === this.B.i)) L.push([+id[1] + b.i * 4, b.i, b.p.length === 2 ? g * 2 : g]); });
    const co = new Set(); for (const [k, i, g] of L) { co.add(k); let v = this.w?.[k]; if (!v) { (this.w ||= [])[k] = v = new WalkView(this.c.scene, this.c.mat, dangMay(k % 4)); } if (this.B && i === this.B.i) this.v[k % 4] = v; const [x, z] = BAN[i], a = GHE[g]; v.g.visible = true; v.pose(VX + x + Math.sin(a) * 1.58, 0, FZ[1] + z + Math.cos(a) * 1.58, a + Math.PI, 0, .03); v.rest(3, this.t + k); } this.w?.forEach((v, k) => { if (!co.has(k)) v.g.visible = false; });
  }

  /* ---------- màn hình ---------- */
  la(v, on, o = '') { const RK = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'], SU = ['♠', '♣', '♦', '♥'], SN = ['bích', 'chuồn', 'rô', 'cơ'], e = h(on ? 'button' : 'span', { class: 'cd' + ((v & 3) > 1 ? ' r' : '') + (on && this.sel.has(v) ? ' up' : '') + o, ...(on ? { on, 'aria-label': RK[v >> 2] + ' ' + SN[v & 3], 'aria-pressed': String(this.sel.has(v)) } : {}) }, h('b', {}, RK[v >> 2]), h('i', {}, SU[v & 3])); if (on) e.dataset.i = v; return e; }
  ve() {
    const el = $('cb'); if (this.hoi === null && !this.B) { el.hidden = true; return; } el.hidden = false; const f = document.activeElement?.dataset?.i; el.replaceChildren(...(this.B ? this.B.c ? this.veVan() : this.veCho() : this.veHoi())); el.className = 'hud' + (this.B?.c ? ' van' : ''); if (f !== undefined) el.querySelector(`[data-i="${f}"]`)?.focus(); this.mat();
  }
  mat() { for (const cv of document.querySelectorAll('#cb canvas[data-p]')) { const g = this.fig(cv.dataset.p); if (g?.m.material.uniforms.map.value) { cv.t = null; chanDung(cv, g); } } }
  dau(t, nut) { return h('h2', { class: 'px' }, h('span', {}, t), ...nut); }
  veHoi() {
    const i = this.hoi, o = this.tai(i), on = this.c.room.st === 'on', khac = this.cacBan().filter(q => q.b.i !== i && q.b.p.some(x => !x || /^m/.test(x))), ng = n => h('div', { class: 'so' }, [2, 3, 4].map(k => h('button', { class: n ? 'gold' : '', disabled: n && MUC[this.u] > 1e5 || this.c.save.money < thuaMax(k, this.u), on: () => n ? this.choiMay(k) : this.moPhong(k) }, k + ' người')));
    const k = [this.dau('Bàn ' + (i + 1) + ': tiến lên miền Nam', [h('button', { on: () => this.dong() }, 'Đóng')])], moiVao = q => h('div', { class: 'moi' }, h('b', {}, `Bàn ${q.b.i + 1} của ${this.c.name(q.u)}`), h('small', {}, q.b.p.filter(x => x && !/^m/.test(x)).length + '/' + q.b.p.length + ' người, ' + (q.b.u ? 'cược ' + gon(MUC[q.b.u]) + ' một điểm' : 'chơi vui') + (q.b.c ? ', đang chơi, vào thay ghế máy' : ', đang chờ')), h('button', { class: 'gold', disabled: !q.b.p.some(x => !x || /^m/.test(x)), on: () => this.vao(q.u) }, q.b.p.some(x => !x || /^m/.test(x)) ? 'Vào bàn' : 'Đủ người'));
    if (!o) k.push(h('section', {}, h('b', {}, 'Mức cược'), h('div', { class: 'muc' }, MUC.map((v, j) => h('button', { 'aria-pressed': String(j === this.u), disabled: this.c.save.money < thuaMax(2, j), on: () => { this.u = j; this.ve(); } }, v ? gon(v) : 'Chơi vui'))), h('small', {}, this.u ? `Mỗi điểm ${vnd(MUC[this.u])}, tiền trong game. Bốn người: nhất +3, nhì +1, ba −1, bét −3 điểm. Bỏ bàn giữa ván là mất phần cược đã giữ.` : 'Không cược, chỉ tính điểm.')));
    if (o) k.push(moiVao(o)); else k.push(h('section', {}, h('b', {}, 'Chơi với máy'), h('small', {}, MUC[this.u] > 1e5 ? 'Mức này chỉ dành cho bàn bạn bè.' : 'Vào đánh liền, chọn số người trong ván kể cả bạn.'), ng(1)), h('section', {}, h('b', {}, 'Mở bàn cho bạn bè'), h('small', {}, on ? 'Bạn cùng phòng bấm vào bàn này là ngồi chung. Thiếu người thì thêm máy.' : 'Cần ở trong phòng chung thì bạn bè mới vào được.'), on ? ng(0) : h('div', { class: 'so' }, h('button', { on: () => { this.dong(); this.c.roomBox(); } }, 'Tạo phòng hoặc nhập mã'))));
    if (khac.length) k.push(h('section', {}, h('b', {}, 'Bàn khác đang mở'), ...khac.map(moiVao))); k.push(h('p', { class: 'ghi' }, 'Ván đầu ai có lá nhỏ nhất đi trước. Từ ván sau, người về nhất ván trước đi trước.')); return k;
  }
  veCho() {
    const B = this.B, n = B.p.filter(Boolean).length; return [this.dau('Bàn ' + (B.i + 1) + ', đang chờ ' + n + '/' + B.p.length, [h('button', { on: () => this.roi() }, 'Rời bàn')]), h('div', { class: 'cho' }, B.p.map(id => h('div', { class: id ? '' : 'trong' }, h('canvas', { width: 64, height: 64, ...(id ? { 'data-p': id } : {}) }), h('b', {}, this.ten(id))))),
      h('p', { class: 'ghi' }, B.u ? `Cược ${vnd(MUC[B.u])} một điểm, mỗi người giữ trước ${vnd(thuaMax(B.p.length, B.u))} mỗi ván.` : 'Chơi vui, không cược tiền.'), B.xin ? h('p', { class: 'ghi' }, 'Đang xin vào bàn…') : B.h ? h('p', { class: 'ghi' }, 'Chờ chủ bàn bắt đầu. Đủ người là chia bài ngay.') : h('div', { class: 'acts' }, h('button', { class: 'alt', on: () => this.c.nhan(`Mình mở bàn tiến lên ở VUI! tầng 2, bàn ${B.i + 1}${B.u ? ', cược ' + gon(MUC[B.u]) + ' một điểm' : ''}, vào chơi nha`) }, 'Nhắn cả phòng'), h('button', { class: 'alt', on: () => this.themMay() }, 'Thêm máy'), h('button', { class: 'gold', disabled: n < 2, on: () => this.batDau() }, 'Bắt đầu'))];
  }
  veVan() {
    const B = this.B, s = this.van(), me = this.ghe, n = s.n, de = B.h && B.de && B.de !== B.g, mine = !s.end && s.turn === me && !de, nguoi = B.p.filter(x => x && !/^m/.test(x)).length, tien = x => DIEM[n][x] * MUC[B.u], diem = i => B.u ? dau(B.d[i] * MUC[B.u]) : (B.d[i] > 0 ? '+' : '') + B.d[i] + ' điểm', tenD = i => this.ten(B.p[i]), HD = { le: 'lá lẻ', doi: 'đôi', sam: 'sám', tu: 'tứ quý', sanh: 'sảnh', thong: 'đôi thông' };
    const nguoiO = i => { const a = s.act[i], x = s.hang.indexOf(i), het = s.h[i].length === 0; return h('div', { class: 'nc' + (s.turn === i && !s.end ? ' toi' : '') + (s.bo[i] ? ' bo' : '') }, h('canvas', { width: 64, height: 64, 'data-p': B.p[i] }), h('div', {}, h('b', {}, tenD(i)), h('small', {}, het ? 'Về ' + FNAME[n < 4 && x === n - 1 ? 3 : x].toLowerCase() : s.end ? 'Còn ' + s.h[i].length + ' lá' : s.h[i].length + ' lá' + (s.h[i].length === 1 ? ', báo!' : '')), h('em', {}, s.bo[i] || a === '-' && !het ? 'Bỏ lượt' : diem(i)))); };
    const khac = Array.from({ length: n - 1 }, (_, k) => (me + 1 + k) % n), hand = s.h[me], c = [...this.sel].filter(v => hand.includes(v)), k = c.length ? combo(c) : null, ok = mine && k && beats(s.last, k) && (!s.first || !s.dau || c.includes(s.low)), RK = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'], SN = ['bích', 'chuồn', 'rô', 'cơ'];
    const loi = s.end ? '' : s.first ? s.dau ? (s.turn === me ? 'Bạn có lá nhỏ nhất nên đi trước, phải đánh kèm ' : tenD(s.turn) + ' có lá nhỏ nhất nên đi trước: ') + RK[s.low >> 2] + ' ' + SN[s.low & 3] : (s.turn === me ? 'Bạn' : tenD(s.turn)) + ' về nhất ván trước nên đi trước' : !s.last ? (s.turn === me ? 'Hết vòng, bạn đánh gì cũng được' : 'Hết vòng, ' + tenD(s.turn) + ' ra bài') : '';
    const giua = s.end ? h('div', { class: 'kq' }, s.hang.map((i, x) => h('div', { class: i === me ? 'me' : '' }, h('b', {}, FNAME[n < 4 && x === n - 1 ? 3 : x]), h('span', {}, tenD(i)), h('em', { class: B.u ? 'tien' : '' }, B.u ? B.k[i] ? dau(tien(x)) : 'chưa tính' : (DIEM[n][x] > 0 ? '+' : '') + DIEM[n][x])))) : h('div', { class: 'tbl' }, s.cards.length ? [h('small', { class: 'ai' }, tenD(s.by) + ' đánh ' + HD[s.last.t] + (s.chat ? ', chặt!' : '')), h('div', { class: 'ra' }, s.cards.map(v => this.la(v)))] : h('small', {}, loi));
    return [this.dau(`Bàn ${B.i + 1}, ván ${B.r + 1}` + (B.u ? `, cược ${gon(MUC[B.u])}` : ''), [nguoi > 1 && !s.end ? h('i', { id: 'cbt' }, Math.max(0, Math.ceil(this.han)) + ' giây') : null, h('button', { on: () => this.roi() }, 'Rời bàn')].filter(Boolean)), h('div', { class: 'doi n' + (n - 1) }, khac.map(nguoiO)), giua, h('div', { class: 'toi1' + (mine ? ' toi' : '') }, h('b', { role: 'status' }, s.end ? me === s.hang[0] ? 'Bạn về nhất!' : 'Bạn về ' + FNAME[n < 4 && s.hang.indexOf(me) === n - 1 ? 3 : s.hang.indexOf(me)].toLowerCase() : !hand.length ? 'Bạn hết bài rồi, xem tiếp nha' : mine ? 'Tới lượt bạn' : de ? 'Đang gửi…' : 'Tới lượt ' + tenD(s.turn)), h('em', {}, B.u && !B.k[me] ? 'Ván này chưa tính tiền' : B.u && !s.end ? `Giữ cược ${vnd(this.dat)}` : diem(me))),
      s.end ? null : h('div', { class: 'hand' }, hand.map(v => this.la(v, () => { this.sel.has(v) ? this.sel.delete(v) : this.sel.add(v); this.ve(); }))),
      s.end ? h('div', { class: 'acts' }, B.h ? h('p', { class: 'ghi' }, 'Chờ chủ bàn chia ván mới. ' + tenD(s.hang[0]) + ' sẽ đi trước.') : [h('p', { class: 'ghi' }, 'Ván sau ' + (s.hang[0] === me ? 'bạn' : tenD(s.hang[0])) + ' đi trước.'), h('button', { class: 'gold', on: () => this.vanSau() }, 'Ván nữa')]) : hand.length ? h('div', { class: 'acts' }, h('button', { class: 'alt', disabled: !mine, on: () => this.goiY() }, 'Gợi ý'), h('button', { class: 'alt', disabled: !mine || !s.last, on: () => this.danh('-') }, 'Bỏ lượt'), h('button', { class: 'gold', disabled: !ok, on: () => this.danh(go(c)) }, 'Đánh')) : null].filter(Boolean);
  }
}
