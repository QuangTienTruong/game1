// Câu cá: đứng cạnh nước, quăng cần, chờ phao chìm rồi giật, giữ nút để kéo mà không để dây đứt.
import * as THREE from '../vendor/three.module.min.js';
import { Builder, M } from './geo.js';
import { TOCAM, UPV, RIGHT } from './render.js';
import { kind } from './net.js';
import { LOAI, BAC, MAU, MOI, canDung, moiDung, boc, giaCa, sucCa, ky, hinhCa, theCa } from './ca.js';

const NUOC = -1.16, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), vnd = n => Math.round(n).toLocaleString('vi-VN') + 'đ', $ = id => document.getElementById(id);
const nuoc = (x, z) => z < 600 && kind(x, z) === 2;
// chỗ có nước gần nhất quanh người chơi; trả về hướng quăng cần
export function gan(P, R = 4.6) {
  let b = null; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, s = Math.sin(a), c = Math.cos(a); for (let r = .6; r <= R; r += .4) if (nuoc(P.x + s * r, P.z + c * r)) { if (![1.2, 2.4, 3.4].every(e => nuoc(P.x + s * (r + e), P.z + c * (r + e)))) break; const d = r - .3 * (s * P.dx + c * P.dz) - .9 * Math.abs(s - c); if (!b || d < b.d) b = { d, r, s, c, a }; break; } } return b;
}
const NGON = [0, -1.72, 1.62]; // ngọn cần so với khuỷu tay phải, khớp với heldGeo trong actors.js

export class CauCa {
  // c: { P, view, say, float, snd, part, save(), store(), look(can), xong() }
  constructor(sc, mat, c) {
    this.c = c; this.st = null; this.giu = false; const mk = f => { const b = new Builder(true); f(b); const m = new THREE.Mesh(b.build(), mat); m.visible = false; sc.add(m); return m; };
    this.phao = mk(b => { b.blob(0, .02, 0, .1, .1, .1, '#f7f5ee', M.GLOSS); b.blob(0, .1, 0, .095, .08, .095, '#e2452b', M.GLOSS); b.limb(0, .1, 0, 0, .34, 0, .018, .012, '#e2452b'); });
    const day = new THREE.MeshBasicMaterial({ color: '#f4f0e4' }), g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, .5); this.day = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(g, day); m.visible = false; sc.add(m); return m; });
    this.song = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e8dfb8' })); m.visible = false; sc.add(m); return m; });
    this.ca = new THREE.Mesh(new THREE.PlaneGeometry(72 / 27, 36 / 27), new THREE.MeshBasicMaterial({ alphaTest: .5, side: THREE.DoubleSide })); this.ca.visible = false; this.ca.matrixAutoUpdate = false; sc.add(this.ca); this.tex = new Map(); this.p = new THREE.Vector3(); this.t = 0; this.A = new THREE.Vector3(); this.B = new THREE.Vector3(); this.giao();
  }
  get on() { return !!this.st; }
  get may() { const s = this.c.save(); return canDung(s); }

  /* ---------- bảng điều khiển ---------- */
  giao() {
    const e = $('cau'); e.innerHTML = '<div id="cadau"><b class="px" id="cat"></b><button id="cax">Cất cần</button></div><div id="cakeo"><label>Dây căng<span><i id="cdc"></i><u></u></span></label><label>Kéo vào bờ<span><i id="cdk"></i></span></label></div><div id="cakq"></div><div id="cads"><button id="cam"></button></div><div id="canut"><button id="cag" class="gold"></button><button id="cath">Thả về sông</button></div>';
    $('cax').onclick = () => this.thoi(); $('cam').onclick = () => this.doiMoi(); $('cath').onclick = () => this.tha(); const b = $('cag'); b.addEventListener('contextmenu', q => q.preventDefault());
    b.addEventListener('pointerdown', q => { q.preventDefault(); b.setPointerCapture(q.pointerId); this.bam(); this.giu = true; }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, () => { this.giu = false; }); b.onclick = q => { if (!q.detail) this.bam(); };
  }
  ve() { // chữ trên bảng theo từng bước
    const s = this.c.save(), m = moiDung(s), st = this.st, T = { quang: 'Quăng cần…', cho: 'Chờ cá cắn câu', can: 'Cá cắn câu!', keo: this.khoe > .6 ? 'Con này mạnh lắm!' : 'Đang kéo cá', bay: 'Dính rồi!', xong: this.moi ? 'Loài mới!' : 'Câu được cá', hut: this.vi };
    $('cat').textContent = T[st] || ''; $('cakeo').hidden = st !== 'keo'; $('cakq').hidden = st !== 'xong'; $('cath').hidden = st !== 'xong'; $('cads').hidden = !['cho', 'hut', 'quang'].includes(st); $('cam').textContent = `Mồi: ${m.ten}, còn ${s.moi[m.id]}`; $('cam').disabled = MOI.filter(x => s.moi[x.id]).length < 2 && s.moi[m.id] > 0;
    const g = $('cag'), cham = matchMedia('(pointer:coarse)').matches; g.textContent = st === 'can' ? 'GIẬT CẦN!' : st === 'keo' ? 'GIỮ ĐỂ KÉO' : st === 'xong' ? 'Bỏ giỏ, câu tiếp' : st === 'hut' ? 'Câu lại' : st === 'bay' ? 'Lên bờ nào' : st === 'quang' ? 'Quăng…' : 'Chờ phao chìm rồi giật'; g.classList.toggle('mo', ['quang', 'cho', 'bay'].includes(st)); g.classList.toggle('nhay', st === 'can'); g.title = cham ? '' : 'Phím E hoặc phím cách';
  }
  doiMoi() { const s = this.c.save(), L = MOI.filter(x => s.moi[x.id] > 0); if (!L.length) return; s.moi1 = L[(L.findIndex(x => x.id === s.moi1) + 1) % L.length].id; this.c.store(); this.ve(); }

  /* ---------- các bước ---------- */
  batDau() { // trả về câu báo lỗi nếu chưa câu được
    const s = this.c.save(), P = this.c.P, w = gan(P); if (!s.canCo.length) return 'can'; if (!w) return 'Lại sát mé nước mới câu được'; if (!s.moi[s.moi1]) { const m = MOI.find(x => s.moi[x.id]); if (!m) return 'moi'; s.moi1 = m.id; } if (s.ca.length >= this.may.gio) return 'day';
    this.h = w; P.yaw = w.a; P.dx = w.s; P.dz = w.c; this.c.look(this.may.id); $('cau').hidden = false; document.body.classList.add('dangcau'); this.quang(); return '';
  }
  quang() {
    const { P, snd } = this.c, w = this.h, x = rnd(-.7, .7); let r = w.r + rnd(2.2, 3) + this.may.xa * rnd(.5, 1); for (; r > w.r + 1.4 && !nuoc(P.x + w.s * r + w.c * x, P.z + w.c * r - w.s * x); r -= .3); this.x = P.x + w.s * r + w.c * x; this.z = P.z + w.c * r - w.s * x; this.x0 = this.x; this.z0 = this.z; this.st = 'quang'; this.k = 0; this.fish = null; snd.quang?.(); this.ve();
  }
  bam() { // nút chính, phím E, phím cách
    const st = this.st; if (st === 'cho') { this.c.store(); this.hut('Giật sớm quá, cá chưa cắn'); } else if (st === 'can') this.dinh(); else if (st === 'xong') { if (this.k > .35) this.tiep(); } else if (st === 'hut' && this.k > .25) this.tiep();
  }
  tiep() { const e = this.batDau(); if (e) { this.thoi(); this.c.loi(e); } }
  hut(vi, mat) { const s = this.c.save(); this.vi = vi; if (mat) { s.moi[s.moi1] = Math.max(0, s.moi[s.moi1] - 1); this.c.store(); } this.st = 'hut'; this.k = 0; this.fish = null; this.c.snd.bad(); this.ve(); }
  dinh() { const s = this.c.save(); this.fish = this.thu || boc(this.may, moiDung(s)); this.thu = null; s.moi[s.moi1] = Math.max(0, s.moi[s.moi1] - 1); this.c.store(); this.khoe = sucCa(this.fish, this.may); this.st = 'keo'; this.k = 0; this.cang = .4; this.keo = .22; this.chung = 0; this.chay = rnd(.8, 1.8); this.manh = 0; this.c.snd.horse?.(); this.nuocBan(8); this.ve(); }
  duoc() { this.st = 'bay'; this.k = 0; this.bx = this.x; this.bz = this.z; const id = this.fish.i; if (!this.tex.has(id)) { const t = new THREE.CanvasTexture(hinhCa(id)); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; this.tex.set(id, t); } this.ca.material.map = this.tex.get(id); this.ca.material.needsUpdate = true; this.nuocBan(18); this.ve(); }
  nhan() {
    const s = this.c.save(), f = this.fish, L = LOAI[f.i], o = s.soCa[f.i]; this.moi = !o; s.soCa[f.i] = [(o?.[0] || 0) + 1, Math.max(o?.[1] || 0, f.kg)]; s.ca.push({ i: f.i, kg: f.kg }); s.xp += 2 + L.t * 5; this.c.store(); this.st = 'xong'; this.k = 0; this.c.snd.good(); if (L.t >= 4) this.c.vang(L);
    const e = document.createElement('div'); e.innerHTML = '<b class="px"></b><i></i><span></span><em class="px"></em>'; e.children[0].textContent = L.ten; e.children[1].textContent = BAC[L.t]; e.children[1].style.color = MAU[L.t]; e.children[2].textContent = `Nặng ${ky(f.kg)}. Giỏ ${s.ca.length}/${this.may.gio} con`; e.children[3].textContent = 'Bán được ' + vnd(giaCa(f)); $('cakq').replaceChildren(theCa(f.i), e); $('cakq').style.borderColor = MAU[L.t]; this.ve();
  }
  tha() { if (this.st !== 'xong') return; const s = this.c.save(), L = LOAI[this.fish.i]; s.ca.pop(); s.xp += 3 + L.t * 8; this.c.store(); this.nuocBan(10, this.x0, this.z0); this.c.say(`Thả ${L.ten.toLowerCase().replace('ông năm chèo', 'Ông Năm Chèo')} về sông, thêm ${3 + L.t * 8} điểm kinh nghiệm`, 'good', 2.6); this.tiep(); }
  thoi() { if (!this.st) return; this.st = null; this.giu = false; for (const m of [this.phao, this.ca, ...this.day, ...this.song]) m.visible = false; $('cau').hidden = true; document.body.classList.remove('dangcau'); this.c.look(''); this.c.xong(); }
  nuocBan(n, x = this.x, z = this.z) { for (let i = 0; i < n; i++) this.c.part.add({ x: x + rnd(-.25, .25), y: NUOC + .1, z: z + rnd(-.25, .25), vx: rnd(-1.4, 1.4), vy: rnd(1.4, 3.4), vz: rnd(-1.4, 1.4), g: 9, s: rnd(.06, .12), t: rnd(.4, .75), y0: NUOC, col: Math.random() < .5 ? '#f4f2e0' : '#c8c49a' }); this.vong = 0; this.c.snd.splash(.05 + n * .004); }

  tick(dt, giu, T) {
    const { P, say } = this.c; this.k += dt; this.t += dt; const st = this.st; giu = giu || this.giu; let sink = Math.sin(this.t * 2.2) * .025, fx = 0, fz = 0;
    if (st === 'quang') { if (this.k >= .75) { this.st = 'cho'; this.k = 0; const m = moiDung(this.c.save()); this.doi = rnd(2.6, 8) * m.cho; this.rung = rnd(.8, 2); this.nuocBan(5); this.ve(); } }
    else if (st === 'cho') { this.rung -= dt; if (this.rung < 0) { this.rung = rnd(1, 2.6); this.nhap = .28; this.vong = 0; } if (this.nhap > 0) { this.nhap -= dt; sink -= .07; } if (this.k > this.doi) { this.st = 'can'; this.k = 0; this.nuocBan(7); this.c.snd.can?.(); this.c.float(P, '!', 'p', 1.2); this.ve(); } }
    else if (st === 'can') { sink = -.2 + Math.sin(this.t * 26) * .05; if (this.k > 1.5) this.hut('Chậm tay, cá nhả câu rồi', true); }
    else if (st === 'keo') {
      this.chay -= dt; if (this.chay < 0) { this.manh = this.manh ? 0 : 1; this.chay = this.manh ? rnd(.5, .9) + this.khoe * .5 : rnd(.9, 2); if (this.manh) this.nuocBan(5); } const f = this.khoe * (this.manh ? 1.7 : .7) * (.8 + .2 * Math.sin(this.t * 9)), nhanh = this.may.toc / (3.2 + this.khoe * 6.5);
      this.cang = clamp(this.cang + (giu ? .42 + f * .62 : -.78 + f * .3) * dt, 0, 1); const ngon = this.cang > .35 && this.cang < .8; this.keo = clamp(this.keo + (giu ? nhanh * (ngon ? 1.25 : .55) : -.035 - f * .06) * dt, 0, 1); this.chung = this.cang < .03 ? this.chung + dt : 0;
      if (giu) { this.reo = (this.reo || 0) - dt; if (this.reo < 0) { this.reo = .11; this.c.snd.quay?.(this.cang); } }
      $('cdc').style.width = this.cang * 100 + '%'; $('cdc').style.background = this.cang > .82 ? '#e2452b' : ngon ? '#5bb24a' : '#ffd24a'; $('cdk').style.width = this.keo * 100 + '%'; const k = 1 - this.keo * .72, w = this.h, l = Math.sin(this.t * (1.4 + this.khoe * 2)) * (.5 + this.khoe) * (1 - this.keo * .6); const X = P.x + (this.x0 - P.x) * k + w.c * l, Z = P.z + (this.z0 - P.z) * k - w.s * l; if (nuoc(X, Z)) { this.x = X; this.z = Z; } sink = -.12; if (Math.random() < dt * (this.manh ? 9 : 3)) { const e = this.vong; this.nuocBan(2); this.vong = e; }
      if (this.cang >= 1) this.hut('Căng quá, đứt dây rồi'); else if (this.chung > 1.5) this.hut('Dây chùng, cá sút mất rồi'); else if (this.keo >= 1) this.duoc();
    } else if (st === 'bay' && this.k > .85) { this.nhan(); }
    // dây, phao, vòng nước, con cá
    const el = P.walk.gR; el.updateWorldMatrix(true, false); const A = this.A.set(...NGON).applyMatrix4(el.matrixWorld), B = this.B; let co = true;
    if (st === 'quang') { const k = clamp((this.k - .22) / .5, 0, 1); B.set(P.x + (this.x - P.x) * k, A.y + (NUOC - A.y) * k + Math.sin(k * Math.PI) * 1.8, P.z + (this.z - P.z) * k); if (this.k < .22) B.copy(A); } else if (st === 'bay' || st === 'xong') { const k = clamp(this.k / .7, 0, 1), q = st === 'xong' ? 1 : k; B.set(this.bx + (P.x - this.bx) * q, NUOC + (P.y + 2.6 - NUOC) * q + Math.sin(q * Math.PI) * 1.6, this.bz + (P.z - this.bz) * q); } else if (st === 'hut') { const k = clamp(this.k / .4, 0, 1); B.set(this.x, NUOC, this.z).lerp(A, k); co = k < 1; } else B.set(this.x + fx, NUOC + sink, this.z + fz);
    this.phao.visible = co && st !== 'bay' && st !== 'xong'; this.phao.position.copy(B); this.phao.rotation.set(st === 'keo' ? .5 : 0, 0, st === 'can' ? Math.sin(this.t * 22) * .3 : 0);
    const v = st === 'bay' || st === 'xong'; this.ca.visible = v; if (v) { const s = st === 'xong' ? 1 : .55 + .45 * clamp(this.k / .5, 0, 1), r = st === 'bay' ? Math.sin(this.k * 17) * .3 : Math.sin(this.t * 3) * .05, c = Math.cos(r) * s, n = Math.sin(r) * s, m = this.ca.matrix; m.makeBasis(RIGHT.clone().multiplyScalar(c).addScaledVector(UPV, n), UPV.clone().multiplyScalar(c).addScaledVector(RIGHT, -n), TOCAM.clone()); m.setPosition(B.x + TOCAM.x * 3, B.y + TOCAM.y * 3, B.z + TOCAM.z * 3); this.ca.matrixWorldNeedsUpdate = true; }
    const vong = st === 'keo' ? .08 * (1 - this.cang) : st === 'quang' ? .1 : .32, N = 4; let px = A.x, py = A.y, pz = A.z; this.day.forEach((m, i) => { const q = (i + 1) / N, x = A.x + (B.x - A.x) * q, y = A.y + (B.y - A.y) * q - Math.sin(q * Math.PI) * vong * 2, z = A.z + (B.z - A.z) * q; m.visible = co && st !== 'xong'; m.position.set(px, py, pz); m.scale.set(.022, .022, Math.hypot(x - px, y - py, z - pz) || .01); m.lookAt(x, y, z); px = x; py = y; pz = z; });
    this.vong = (this.vong ?? 9) + dt; this.song.forEach((m, i) => { const q = (this.vong - i * .22) / .9; m.visible = q > 0 && q < 1 && st !== 'xong'; m.position.set(this.x, NUOC + .02, this.z); m.scale.setScalar(.15 + q * .9); });
  }
}
