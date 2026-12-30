// Thú trong phố: bầy bồ câu ở công viên, quảng trường, nhà thờ; chó, mèo trên vỉa hè; đàn cò bay ngang.
// Mỗi dáng là một mesh dựng sẵn, đổi dáng theo nhịp như sprite.
import * as THREE from '../vendor/three.module.min.js';
import { Builder } from './geo.js';
import { footShadow } from './actors.js';
import { kind, hitAt, pos, segs, VH, quaRao } from './net.js';
import { lift } from './spans.js';

const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], cache = new Map(), INK = '#17161b';
const memo = (k, f) => { if (!cache.has(k)) { const b = new Builder(true); f(b); cache.set(k, b.build()); } return cache.get(k); };
/* ---------- chim ---------- */
const DOVES = [['#8f98a8', '#6a7384', '#3f8a7a'], ['#a9b0bc', '#7d8696', '#7a5a9a'], ['#f0efe9', '#d5d6d2', '#e3e2da'], ['#6d6a72', '#4c4a54', '#3f7a8a'], ['#b08a6a', '#8a6a50', '#a87a5a']], EGRET = ['#f4f4ee', '#e4e6e2', '#f4f4ee'];
function bird(c, pose, long) {
  return memo('b' + c[0] + pose + long, b => {
    const fly = pose === 'up' || pose === 'down', y = fly ? .2 : .2, tip = pose === 'peck' ? .5 : 0; // thân, đuôi, cổ óng, đầu, mỏ
    b.rbox(0, y - .08, 0, .2, .18, .36, .06, c[0], 0, fly ? 0 : -.15 + tip); b.box(0, y - .01, -.24, .13, .035, .2, c[1], 0, fly ? 0 : .12);
    const hy = pose === 'peck' ? .1 : fly ? .24 : .36, hz = pose === 'peck' ? .3 : fly ? .28 + long * .2 : .16; b.tube(0, y + .03, .12, 0, hy + .02, hz, .065, c[2], 0, .8, 4); b.rbox(0, hy - .02, hz + .02, .12, .12, .13, .03, c[0]); b.box(0, hy + .015, hz + .11, .035, .03, .08 + long * .1, long ? '#e8b13a' : '#3a3438'); for (const s of [-1, 1]) b.box(s * .062, hy + .035, hz + .035, .01, .03, .03, long ? INK : '#d8622a');
    if (fly) for (const s of [-1, 1]) { const up = pose === 'up' ? 1 : -1; b.box(s * .22, y + .06 + up * .07, .02, .3, .035, .26, c[0], 0, 0, 0, s * up * .55); b.box(s * .47, y + .06 + up * .22, -.02, .28, .03, .2, c[1], 0, 0, 0, s * up * .75); }
    else { for (const s of [-1, 1]) { b.box(s * .105, y - .05, -.04, .025, .13, .3, c[1], 0, -.1 + tip); b.box(s * .115, y + .0, -.08, .012, .03, .16, INK, 0, -.1 + tip); b.box(s * .05, 0, .02, .025, .1, .025, '#d8622a'); b.box(s * .05, 0, .05, .05, .02, .09, '#d8622a'); } }
    if (long && fly) b.box(0, y, -.42, .05, .03, .34, '#3a3a34');
  });
}
/* ---------- chó, mèo ---------- */
const DOGS = [['#c98a45', '#e6c08a', '#8a5a2a'], ['#2a272c', '#c9a070', '#17161b'], ['#efe9dc', '#fffaf0', '#8a5a34'], ['#a8683a', '#f0e0c4', '#5a3420']], CATS = [['#e0913c', '#f6dcb0', '#b0601e'], ['#3a383f', '#4a4850', '#242228'], ['#f0ece2', '#fffaf0', '#d08a3a'], ['#8f8c88', '#d9d5cc', '#5c5a58']];
function beast(cat, c, p) {
  return memo((cat ? 'c' : 'd') + c[0] + p, b => {
    const k = cat ? .72 : 1, [F, B, D] = c, leg = (x, z, a, h = .28) => { b.box(x, 0, z + a, .085, h, .095, F, 0, a * 1.4); b.box(x, 0, z + a * 1.25 + .02, .095, .06, .13, B); };
    b.mat.scale(new THREE.Vector3(k, k, k)); let hy = .62, hz = .42, ty = .52, tz = -.4;
    if (p === 'a' || p === 'b' || p === 'stand' || p === 'wag') { const w = p === 'a' ? .1 : p === 'b' ? -.1 : 0; leg(-.11, .27, w); leg(.11, .27, -w); leg(-.11, -.27, -w); leg(.11, -.27, w); b.rbox(0, .24, 0, .3, .28, .78, .06, F); b.box(0, .235, .02, .22, .03, .6, B); b.rbox(0, .28, .28, .27, .28, .24, .05, F); if (c === CATS[0] || c === CATS[3]) for (let i = 0; i < 4; i++) b.box(0, .5, -.28 + i * .16, .31, .035, .05, D); if (c === DOGS[2] || c === CATS[2]) { b.box(.1, .35, -.1, .12, .18, .26, D); b.box(-.09, .42, .2, .14, .12, .2, D); } }
    else if (p === 'sit') { b.rbox(0, .02, -.18, .34, .32, .36, .07, F); b.rbox(0, .18, .02, .28, .42, .28, .06, F, 0, -.3); b.box(0, .2, .16, .18, .3, .04, B); for (const s of [-1, 1]) { b.box(s * .09, 0, .2, .085, .34, .09, F); b.box(s * .09, 0, .23, .095, .06, .13, B); b.box(s * .17, 0, -.02, .09, .1, .24, F); } hy = .68; hz = .2; ty = .1; tz = -.36; }
    else { b.rbox(0, .02, 0, .36, .22, .7, .07, F); for (const s of [-1, 1]) { b.box(s * .13, 0, .42, .085, .08, .24, F); b.box(s * .13, 0, .53, .09, .07, .08, B); b.box(s * .2, 0, -.2, .1, .1, .26, F); } if (c === CATS[0] || c === CATS[3]) for (let i = 0; i < 3; i++) b.box(0, .22, -.22 + i * .17, .34, .025, .05, D); hy = cat && p === 'lie' ? .22 : .34; hz = .4; ty = .08; tz = -.38; }
    // đầu: mõm, tai, mắt
    b.rbox(0, hy - .02, hz, .27, .25, .25, .05, F); b.box(0, hy - .01, hz + .13 + (cat ? 0 : .05), cat ? .14 : .13, .1, cat ? .05 : .17, B); b.box(0, hy + .055, hz + .16 + (cat ? 0 : .11), .055, .04, .03, cat ? '#e08a8a' : INK); for (const s of [-1, 1]) { if (p !== 'lie' || !cat) { b.box(s * .075, hy + .1, hz + .127, .045, .06, .02, cat ? '#cfe06a' : INK); if (cat) b.box(s * .075, hy + .1, hz + .137, .018, .06, .01, INK); } else b.box(s * .075, hy + .11, hz + .127, .06, .015, .02, INK); if (cat) { b.box(s * .09, hy + .2, hz + .02, .08, .12, .05, F, 0, 0, 0, s * -.2); b.box(s * .09, hy + .21, hz + .045, .04, .07, .01, '#e8a0a0'); } else { b.box(s * .11, hy + .18, hz - .02, .08, .12, .06, D, 0, 0, 0, s * -.3); } }
    if (!cat) b.box(0, hy - .06, hz - .04, .29, .05, .24, '#c8322a');
    const up = p === 'wag' || p === 'sit2'; if (cat) { if (p === 'sit' || p === 'lie') { b.box(.16, .02, tz + .1, .07, .07, .34, F, 0, 0, .5); b.box(.24, .02, tz + .3, .07, .07, .18, D, 0, 0, .1); } else { b.box(0, .5, tz - .02, .06, .34, .06, F, 0, -.25); b.box(0, .8, tz - .08, .06, .1, .06, D); } } else b.box(up ? .09 : 0, ty, tz, .07, .28, .08, F, 0, -.7, 0, up ? -.6 : .1);
  });
}
class Pet { // chó hoặc mèo dạo quanh một góc vỉa hè
  constructor(scene, mat, cat, i) { this.cat = cat; this.c = (cat ? CATS : DOGS)[i % 4]; this.m = new THREE.Mesh(beast(cat, this.c, 'stand'), mat); this.m.castShadow = this.m.receiveShadow = true; this.g = new THREE.Group(); this.g.add(this.m); footShadow(this.g, .6, 1); this.g.scale.setScalar(1.05); scene.add(this.g); this.x = this.z = 1e6; this.st = 'sit'; this.t = 1; this.yaw = 0; this.sh = 0; this.k = 0; this.g.visible = false; }
  ok(x, z) { return kind(x, z) === 3 && !hitAt(x, z, .3) && !(this.g.visible && quaRao(this.x, this.z, x, z)); }
  place(cx, cz, first) { for (let t = 0; t < 14; t++) { const g = pick(segs); let s, q; const near = segs.filter(e => Math.hypot(e.a.x - cx, e.a.z - cz) < 80 || Math.hypot(e.b.x - cx, e.b.z - cz) < 80), e = near.length ? pick(near) : g; s = rnd(e.cutA + 2, Math.max(e.cutA + 3, e.L - e.cutB - 2)); q = pos(e, s, e.half + rnd(3.2, VH - .8), {}); const d = Math.hypot(q.x - cx, q.z - cz); if (d > 46 || (!first && d < 26) || !this.ok(q.x, q.z)) continue; this.x = this.hx = q.x; this.z = this.hz = q.z; this.g.visible = true; this.st = pick(['sit', 'lie', 'stand']); this.t = rnd(2, 6); this.yaw = Math.PI / 4 + rnd(-1, 1); return true; } this.g.visible = false; this.x = 1e6; return false; }
  go(x, z, v) { this.st = 'go'; this.tx = x; this.tz = z; this.v = v; this.t = 6; }
  flee(px, pz) { const a = Math.atan2(this.x - px, this.z - pz); for (let i = 0; i < 9; i++) { const b = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .4, x = this.x + Math.sin(b) * 5, z = this.z + Math.cos(b) * 5; if (this.ok(x, z) && this.ok((x + this.x) / 2, (z + this.z) / 2)) { this.go(x, z, this.cat ? 5.5 : 4.6); return; } } }
  update(dt, pl, say) {
    this.t -= dt; this.cool = (this.cool || 0) - dt; let p = this.st; const d = pl ? Math.hypot(pl.x - this.x, pl.z - this.z) : 99;
    if (pl && !pl.foot && d < 3.4 && Math.abs(pl.v) > 2 && this.cool < 0) { this.flee(pl.x, pl.z); this.cool = 3; say(this, this.cat ? 'meo' : 'gau'); }
    else if (pl && pl.foot && d < (this.cat ? 1.6 : 6) && this.cool < 0) { // xuống xe lại gần thì chó mừng, mèo cọ chân
      if (d > 1.15 && !this.cat) this.go(pl.x + (this.x - pl.x) / d, pl.z + (this.z - pl.z) / d, 2.6); else { this.st = 'happy'; this.t = 2.6; this.yaw = Math.atan2(pl.x - this.x, pl.z - this.z); this.cool = 5; say(this, 'tim'); } }
    if (this.st === 'go') { const X = this.tx - this.x, Z = this.tz - this.z, D = Math.hypot(X, Z), s = this.v * dt; if (D < .1 || this.t < 0 || !this.ok(this.x + X / D * .3, this.z + Z / D * .3)) { this.st = pick(['sit', 'stand', 'lie']); this.t = rnd(2, 7); } else { this.x += X / D * Math.min(s, D); this.z += Z / D * Math.min(s, D); this.yaw = Math.atan2(X, Z); this.sh += s * (this.cat ? 5 : 3.6); } p = Math.floor(this.sh) % 2 ? 'a' : 'b'; }
    else if (this.st === 'happy') { p = Math.floor(this.t * 7) % 2 ? 'wag' : 'stand'; if (this.t < 0) this.st = 'sit'; }
    else if (this.t < 0) { if (Math.random() < .55) { const a = Math.random() * 6.28, r = rnd(1.5, 4), x = this.hx + Math.cos(a) * r, z = this.hz + Math.sin(a) * r; if (this.ok(x, z)) this.go(x, z, this.cat ? .9 : 1.2); else this.t = 1; } else { this.st = pick(['sit', 'lie', 'stand']); this.t = rnd(3, 9); } p = this.st === 'go' ? 'a' : this.st; }
    const geo = beast(this.cat, this.c, p === 'happy' ? 'wag' : p); if (this.m.geometry !== geo) this.m.geometry = geo; this.g.position.set(this.x, .15 + lift(this.x, this.z) + (this.st === 'go' && this.v > 3 ? Math.abs(Math.sin(this.sh * 1.5)) * .12 : 0), this.z); this.g.rotation.y = Math.round(this.yaw * 8 / Math.PI) * Math.PI / 8;
  }
}
export class Life {
  constructor(scene, mat, sites, say, small) {
    this.sites = sites; this.say = say; this.birds = []; this.pets = []; this.site = null; this.t = 0; this.skyT = 14;
    for (let i = 0; i < (small ? 12 : 22); i++) { const m = new THREE.Mesh(bird(DOVES[0], 'stand', 0), mat); m.castShadow = true; m.visible = false; m.scale.setScalar(.66); scene.add(m); this.birds.push({ m, c: DOVES[i % 7 > 4 ? 0 : i % 5], st: 'off', t: 0, x: 0, y: 0, z: 0, yaw: 0, ph: Math.random() * 6 }); }
    for (let i = 0; i < (small ? 4 : 7); i++) this.pets.push(new Pet(scene, mat, i % 2 === 1, i >> 1));
    this.sky = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(bird(EGRET, 'up', 1), mat); m.castShadow = true; m.visible = false; m.scale.setScalar(1.7); scene.add(m); return { m, i }; });
  }
  spot() { const s = this.site; for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * s.r, x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r; if (kind(x, z) !== 1 && kind(x, z) !== 2 && !hitAt(x, z, .3)) return [x, z]; } return null; }
  scare(x, z, r) { let n = 0; for (const b of this.birds) if (b.st === 'ground' && Math.hypot(b.x - x, b.z - z) < r) { this.fly(b, x, z); n++; } return n; }
  fly(b, x, z) { b.st = 'fly'; b.t = 0; b.dur = rnd(5, 9); const a = Math.atan2(b.z - z, b.x - x) + rnd(-.6, .6); b.ox = b.x; b.oz = b.z; b.ca = a; b.R = rnd(5, 9); b.H = rnd(4.5, 8); b.to = this.spot() || [b.x, b.z]; b.dir = Math.random() < .5 ? 1 : -1; }
  update(dt, pl, cx, cz, cars, peds, fx, night) {
    this.t += dt; let best = null, bd = 62; for (const s of this.sites) { const d = Math.hypot(s.x - cx, s.z - cz); if (d < bd) { bd = d; best = s; } }
    if (best !== this.site && (best || !this.site || Math.hypot(this.site.x - cx, this.site.z - cz) > 66)) { this.site = best; for (const b of this.birds) { const q = best && !night && this.spot(); b.st = q ? 'ground' : 'off'; b.m.visible = !!q; if (q) { [b.x, b.z] = q; b.y = .17; b.t = rnd(0, 2); b.yaw = rnd(0, 6); } } }
    if (this.site) {
      let up = 0; if (pl) { up += this.scare(pl.x, pl.z, pl.foot ? 1.9 : Math.abs(pl.v) > 1.5 ? 4.6 : 1.4); } if ((this.k = (this.k || 0) + 1) % 6 === 0) for (const a of cars) if (a.v > 2 && Math.hypot(a.x - this.site.x, a.z - this.site.z) < this.site.r + 5) this.scare(a.x, a.z, 2.4); if (up > 2) { this.say(this.birds[0], 'chim'); for (let i = 0; i < Math.min(8, up); i++) { const b = this.birds.find((b, j) => b.st === 'fly' && b.t === 0 && j >= i); if (b) fx.feather(b.x, .5, b.z); } }
      for (const b of this.birds) {
        if (b.st === 'off') continue; b.t += dt; let p = 'stand';
        if (b.st === 'ground') { const k = (b.t * .9 + b.ph) % 5; if (k < 2.2) p = Math.floor(b.t * 5 + b.ph) % 3 ? 'peck' : 'stand'; else if (k > 3.6) { const v = .5 * dt, x = b.x + Math.sin(b.yaw) * v, z = b.z + Math.cos(b.yaw) * v; if (Math.hypot(x - this.site.x, z - this.site.z) < this.site.r + 1 && !hitAt(x, z, .2) && kind(x, z) !== 1) { b.x = x; b.z = z; b.y = .17 + (Math.floor(b.t * 8) % 2) * .02; } else b.yaw += 2; } else if (Math.random() < dt * 1.2) b.yaw += rnd(-1.4, 1.4); b.m.position.set(b.x, b.y, b.z); }
        else { // cất cánh, lượn vòng rồi đáp
          const u = Math.min(1, b.t / b.dur), e = Math.sin(Math.min(1, u * 2.4) * Math.PI / 2) * (u > .72 ? Math.cos((u - .72) / .28 * Math.PI / 2) : 1), w = u * u * (3 - 2 * u), a = b.ca + b.dir * u * 6.6, x = b.ox + (b.to[0] - b.ox) * w + Math.cos(a) * b.R * e, z = b.oz + (b.to[1] - b.oz) * w + Math.sin(a) * b.R * e, px = b.m.position.x, pz = b.m.position.z; b.y = .17 + b.H * e; if (Math.hypot(x - px, z - pz) > .004) b.yaw = Math.atan2(x - px, z - pz); b.x = x; b.z = z; b.m.position.set(x, b.y, z); p = Math.floor(b.t * (e > .9 ? 7 : 12) + b.ph) % 2 ? 'up' : 'down'; if (u >= 1) { b.st = 'ground'; b.y = .17; b.t = rnd(0, 2); }
        }
        const g = bird(b.c, p, 0); if (b.m.geometry !== g) b.m.geometry = g; b.m.rotation.y = Math.round(b.yaw * 8 / Math.PI) * Math.PI / 8;
      }
    }
    // đàn cò trắng bay ngang trời
    this.skyT -= dt; if (this.skyT < 0 && !this.sk && !night) { const a = pick([-.5, .4, 2.6]); this.sk = { x: cx - Math.sin(a) * 34, z: cz - Math.cos(a) * 34, a, t: 0 }; } if (this.sk) { const k = this.sk; k.t += dt; for (const s of this.sky) { const r = Math.ceil(s.i / 2), e = s.i % 2 ? 1 : -1, d = k.t * 6.5 - r * 1.5, x = k.x + Math.sin(k.a) * d + Math.cos(k.a) * e * r * 1.2, z = k.z + Math.cos(k.a) * d - Math.sin(k.a) * e * r * 1.2; s.m.visible = true; s.m.position.set(x, 10.5 + Math.sin(k.t * 2 + s.i) * .3, z); s.m.rotation.y = k.a; s.m.geometry = bird(EGRET, Math.floor(k.t * 4.5 + s.i * .4) % 2 ? 'up' : 'down', 1); } if (k.t > 12) { this.sk = null; this.skyT = rnd(35, 70); for (const s of this.sky) s.m.visible = false; } }
    for (const q of this.pets) { const d = Math.hypot(q.x - cx, q.z - cz); if (d > 56) q.place(cx, cz, !this.init); if (q.g.visible) q.update(dt, pl, this.say); } this.init = true;
  }
}
