// Xe máy, tài xế, người đi bộ. Mặt trước luôn hướng về +z.
import * as THREE from '../vendor/three.module.min.js';
import { Builder, M } from './geo.js';

export const BRANDS = [ // hãng xe công nghệ hư cấu
  { id: 'dua', name: 'Dừa', c: '#2fae4e', d: '#1f7f3a', i: '#f4f7e6' },
  { id: 'ghe', name: 'Ghe', c: '#2b7fd0', d: '#1d5a9c', i: '#ffe27a' },
  { id: 'sen', name: 'Sen', c: '#e76a9c', d: '#b84376', i: '#fff3f7' },
  { id: 'tep', name: 'Tép', c: '#e2452b', d: '#a82f1d', i: '#ffe9c4' },
  { id: 'xoai', name: 'Xoài', c: '#f0b323', d: '#b87f12', i: '#5a3512' },
  { id: 'man', name: 'Mận', c: '#8a4fb0', d: '#633681', i: '#f0dcff' },
];
export const MODELS = [
  { id: 'so', name: 'Xe số', paints: ['#b3202a', '#1f4f9c', '#2a2a30', '#1f7f5a', '#c9ccd2', '#d8702a'] },
  { id: 'co', name: 'Xe số cổ', paints: ['#5fae9c', '#e3c25a', '#b9402f', '#3a6fa8', '#d9d2bd', '#4a7f4a'] },
  { id: 'ga', name: 'Tay ga', paints: ['#2a5fb8', '#c4282f', '#e8e8e6', '#33343c', '#8b8f98', '#d98a2a'] },
  { id: 'y', name: 'Ga kiểu Ý', paints: ['#7fd0b4', '#e8c43c', '#f0e7d2', '#d4553c', '#e79ab4', '#4a9fc4'] },
  { id: 'con', name: 'Tay côn', paints: ['#1f1f26', '#c4282f', '#e06a1f', '#2456a8', '#5a8f2f', '#9aa0a8'] },
];
const DK = '#1d1c22', GR = '#8f949e', SV = '#cdd2da', SK = ['#f0c49a', '#e3ae82', '#cf9468'];

const bikes = new Map();
export function bikeGeo(model, paint) {
  const key = model + paint; if (bikes.has(key)) return bikes.get(key);
  const b = new Builder(), f = new Builder(), C = paint, sc = model === 'ga' || model === 'y', r = model === 'y' ? .24 : model === 'ga' ? .27 : .31;
  const wheel = (g, z) => { g.tyre(0, r, z, r * .86, '#17161b'); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6 * 2; g.tube(0, r, z, 0, r + Math.cos(a) * r * .8, z + Math.sin(a) * r * .8, .022, SV, 0, 1, 4); } g.tube(-.07, r, z, .07, r, z, .08, GR, 0, 1, 6); };
  wheel(b, -.62);
  // phần sau
  b.tube(-.1, r, -.62, -.1, .42, 0, .04, GR); b.tube(.14, .3, -.75, .14, .33, .05, .05, SV); b.box(.15, .28, -.72, .1, .12, .42, '#a9aeb8');
  b.tube(-.11, r, -.62, -.12, .72, -.52, .03, SV); b.tube(.11, r, -.62, .12, .72, -.52, .03, SV);
  b.box(0, .72, -.98, .12, .1, .07, '#ff3524', M.LAMP); b.box(0, .5, -1.0, .24, .17, .03, '#f1f1ea'); b.box(0, .55, -1.02, .16, .03, .02, '#333');
  if (sc) {
    const w = model === 'y' ? .21 : .17;
    b.blob(0, .58, -.55, w, .23, .42, C, 0, true); b.box(0, .3, .06, .3, .08, .52, model === 'y' ? '#cbb89a' : '#33333a'); b.box(0, .22, -.25, .24, .22, .5, '#3a3a42');
    b.box(0, .38, .4, model === 'y' ? .46 : .38, .56, .1, C, 0, -.28); b.box(0, .5, .33, .3, .3, .04, model === 'y' ? '#b9a488' : '#2a2a30', 0, -.28); b.box(0, .74, -.4, .29, .11, .78, model === 'y' ? '#7a4a2a' : DK); b.box(0, .8, -.86, .24, .05, .2, GR);
  } else if (model === 'con') {
    b.box(0, .7, .12, .28, .22, .5, C, 0, -.12); b.box(0, .3, .02, .26, .34, .4, '#4a4b54'); b.box(0, .36, .02, .3, .05, .34, SV); b.box(0, .44, .02, .3, .05, .34, SV); b.box(0, .72, -.42, .26, .1, .66, DK, 0, .1); b.box(0, .78, -.8, .2, .14, .3, C, 0, .3); b.tube(0, .86, .45, 0, .4, .1, .05, '#3a3a42'); b.box(0, .52, .28, .3, .22, .16, C);
  } else {
    b.tube(0, .84, .46, 0, .42, .12, .065, C); b.tube(0, .42, .12, 0, .62, -.5, .07, C); b.box(0, .24, .04, .24, .22, .34, '#6a6d77'); b.box(0, .5, -.42, .22, .2, .66, C); b.box(0, .68, -.36, .26, .12, .72, model === 'co' ? '#5a3828' : DK);
    b.box(0, .34, .36, model === 'co' ? .42 : .36, .48, .07, model === 'co' ? '#efe8d6' : C, 0, -.3); b.box(0, .76, -.82, .26, .04, .26, GR); b.box(.13, .52, -.4, .02, .08, .4, SV); b.box(-.13, .52, -.4, .02, .08, .4, SV);
  }
  // phần trước xoay theo cổ lái, gốc tại (0,0,.6)
  wheel(f, 0); for (const s of [-.1, .1]) f.tube(s, r, 0, s * .9, .84, -.17, .035, SV);
  f.box(0, r * 1.72, -.02, .15, .07, .42, sc || model !== 'co' ? C : C, 0, .1); f.tube(0, .8, -.15, 0, 1.0, -.22, .05, '#444');
  f.tube(-.34, 1.02, -.3, .34, 1.02, -.3, .03, SV); f.box(-.33, .99, -.31, .14, .07, .07, DK); f.box(.33, .99, -.31, .14, .07, .07, DK);
  f.box(0, .84, -.12, sc ? .3 : .24, .22, .16, C); f.box(0, .88, -.02, .17, .13, .05, '#fff2c8', M.LAMP);
  for (const s of [-1, 1]) { f.tube(s * .26, 1.03, -.3, s * .36, 1.2, -.26, .016, '#555'); f.box(s * .37, 1.17, -.26, .13, .09, .03, SV); }
  const g = { body: b.build(), front: f.build() }; bikes.set(key, g); return g;
}

function head(b, y, z, o) {
  const sk = SK[o.skin || 0]; b.box(0, y - .17, z, .33, .34, .31, sk);
  b.box(-.08, y - .02, z + .16, .06, .09, .02, '#1b1718'); b.box(.08, y - .02, z + .16, .06, .09, .02, '#1b1718');
  if (o.mask) b.box(0, y - .17, z + .03, .345, .15, .29, o.mask); else b.box(0, y - .12, z + .16, .09, .025, .015, '#a8553f');
  const hr = o.hair || '#201a1c'; b.box(0, y + .04, z - .05, .36, .17, .27, hr); b.box(0, y - .12, z - .14, .36, .25, .08, hr); if (o.long) b.box(0, y - .52, z - .19, .27, .46, .1, hr);
  if (o.helmet) { b.dome(0, y + .03, z - .01, .245, .25, .255, o.helmet); b.box(0, y + .015, z + .23, .3, .04, .13, o.helmet); if (o.stripe) b.box(0, y + .05, z - .01, .08, .24, .47, o.stripe); }
  else if (o.non) { b.cyl(0, y + .05, z, .42, .27, '#ecd9a0', 0, .06, 12); b.box(0, y - .2, z + .1, .355, .04, .05, '#c46a8a'); }
  else if (o.cap) { b.cyl(0, y + .13, z, .21, .1, o.cap, 0, 1.12, 8); b.cyl(0, y + .23, z, .25, .06, o.cap, 0, .9, 8); b.box(0, y + .11, z + .2, .26, .04, .15, '#1b1718'); b.box(0, y + .15, z + .2, .08, .07, .03, '#e8b13a'); b.cyl(0, y + .12, z, .22, .035, '#b3202a'); }
  else b.box(0, y + .15, z - .01, .37, .09, .35, hr);
}
function deliveryBox(b, br, y, z) {
  b.box(0, y, z, .54, .5, .5, br.c); b.box(0, y + .42, z, .57, .1, .53, br.d); b.box(0, y - .02, z, .56, .05, .52, br.d);
  for (const s of [-1, 1]) { b.box(s * .275, y + .13, z, .02, .22, .24, br.i); b.box(s * .285, y + .18, z, .02, .11, .1, br.c); } b.box(0, y + .13, z - .255, .24, .22, .02, br.i); b.box(0, y + .18, z - .265, .1, .11, .02, br.c);
}
const riders = new Map();
export function riderGeo(o) { // người ngồi trên xe
  const key = 'r' + JSON.stringify(o); if (riders.has(key)) return riders.get(key);
  const b = new Builder(), S = o.shirt, P = o.pants || '#2c2f3c', sk = SK[o.skin || 0];
  b.tube(0, .8, -.22, 0, 1.28, -.13, .2, S, 0, .95, 8); b.box(0, 1.14, -.13, .46, .2, .24, S); if (o.vest) b.box(0, 1.0, -.06, .13, .3, .25, o.vest);
  for (const s of [-1, 1]) {
    b.tube(s * .24, 1.28, -.1, s * .33, 1.04, .08, .075, S); b.tube(s * .33, 1.04, .08, s * .32, 1.07, .3, .06, o.sleeve ? S : sk); b.box(s * .32, 1.02, .31, .1, .1, .1, sk);
    b.tube(s * .1, .82, -.2, s * .19, .74, .2, .1, P); b.tube(s * .19, .74, .2, s * .18, .36, .1, .075, P); b.box(s * .18, .26, .15, .12, .1, .26, o.shoes || '#e8e4da');
  }
  head(b, 1.6, -.08, o);
  if (o.brand) deliveryBox(b, BRANDS.find(x => x.id === o.brand), .86, -.74);
  if (o.pass) { const q = o.pass; b.tube(0, .82, -.62, 0, 1.3, -.56, .18, q.shirt, 0, .95, 8); b.box(0, 1.14, -.56, .42, .2, .22, q.shirt); for (const s of [-1, 1]) { b.tube(s * .22, 1.24, -.52, s * .24, 1.0, -.3, .06, q.shirt); b.tube(s * .12, .8, -.55, s * .25, .7, -.22, .09, q.pants || '#fff'); b.tube(s * .25, .7, -.22, s * .22, .38, -.32, .07, q.pants || '#fff'); } head(b, 1.62, -.54, q); }
  if (o.load) { b.box(0, .8, -.72, .78, .3, .44, '#a9763f', M.WOOD); for (let i = 0; i < 7; i++) b.blob(-.27 + (i % 4) * .18, 1.13 + (i > 3 ? .1 : 0), -.8 + (i % 2) * .2, .11, .11, .11, o.load); }
  const g = b.build(); riders.set(key, g); return g;
}
export function walkerGeo(o) { // người đi bộ: thân + một chân dùng chung
  const key = 'w' + JSON.stringify(o); if (riders.has(key)) return riders.get(key);
  const b = new Builder(), l = new Builder(), S = o.shirt, P = o.pants || '#2c2f3c', sk = SK[o.skin || 0];
  b.tube(0, .72, 0, 0, 1.24, 0, .17, S, 0, 1.1, 8); b.box(0, 1.08, 0, .44, .2, .23, S);
  for (const s of [-1, 1]) { b.tube(s * .24, 1.22, 0, s * .27, .84, o.wand && s > 0 ? .2 : .03, .065, o.sleeve || o.aodai ? S : sk); b.box(s * .27, .74, .04, .09, .1, .09, sk); }
  if (o.aodai) { b.box(0, .2, .1, .36, .66, .04, S); b.box(0, .2, -.1, .36, .66, .04, S); }
  if (o.scarf) { b.box(0, 1.0, .125, .12, .24, .03, '#d8261c'); b.box(0, 1.22, 0, .3, .05, .26, '#d8261c'); b.box(0, .8, -.2, .34, .4, .16, o.bag || '#2f6fc4'); }
  if (o.belt) { b.box(0, .74, 0, .37, .07, .34, '#4a2f1c'); b.box(0, .95, .12, .07, .5, .03, '#4a2f1c', 0, 0, 0, .55); }
  if (o.wand) { b.tube(.27, .78, .2, .3, .5, .55, .03, '#f4f4f4'); }
  if (o.pole) { b.tube(-.0, 1.3, -.95, 0, 1.3, .95, .03, '#a9763f'); for (const s of [-1, 1]) { b.tube(0, 1.3, s * .88, 0, .55, s * .88, .015, '#8a6a4a'); b.cyl(0, .35, s * .88, .24, .2, '#c69a63', M.WOOD, 1.2); for (let i = 0; i < 4; i++) b.blob(Math.cos(i * 1.6) * .12, .6, s * .88 + Math.sin(i * 1.6) * .12, .1, .1, .1, i % 2 ? '#e8b13a' : '#6fae3f'); } }
  head(b, 1.53, 0, o); l.tube(0, 0, 0, 0, -.6, 0, .085, P, 0, .9); l.box(0, -.72, .05, .13, .11, .27, o.shoes || '#3a2a24');
  const g = { body: b.build(), leg: l.build() }; riders.set(key, g); return g;
}

const rnd = a => a[Math.floor(Math.random() * a.length)];
const SHIRTS = ['#d9577a', '#e07a9a', '#3f8a78', '#2f6f9c', '#c9ccd2', '#7a8f5a', '#8a5a9c', '#d9a441', '#b9402f', '#e8e2d2', '#46506e', '#5fae9c'];
const HELMS = ['#e9dfc8', '#5fae9c', '#d4453a', '#2f3440', '#e7a0b8', '#4a7fc4', '#f0f0ea', '#c98a2a'], MASKS = ['#9fc4d8', '#2a2a30', '#e7c4d0', '#e8e8e2', null, null];
// tạo sẵn một nhóm người lái để dùng lại hình khối
const POOL = Array.from({ length: 34 }, () => { const long = Math.random() < .45, o = { shirt: rnd(SHIRTS), pants: rnd(['#2c2f3c', '#3b4a68', '#4a4038', '#22222a']), skin: Math.floor(Math.random() * 3), helmet: rnd(HELMS), sleeve: Math.random() < .55 }; if (long) o.long = true; const m = rnd(MASKS); if (m) o.mask = m; if (Math.random() < .3) o.stripe = rnd(['#b3202a', '#f4f4ea', '#2b7fd0']); if (Math.random() < .2) o.pass = { shirt: rnd(SHIRTS), pants: '#3b4a68', helmet: rnd(HELMS), long: Math.random() < .6, skin: 0 }; else if (Math.random() < .14) o.load = rnd(['#e8b13a', '#6fae3f', '#8a4f8f', '#d9512f']); return o; });
POOL.push({ shirt: '#fbfbf6', pants: '#fbfbf6', long: true, helmet: '#e7a0b8', sleeve: true }, { shirt: '#6a4a7a', pants: '#22222a', non: true, sleeve: true, load: '#6fae3f' }, { shirt: '#8a5a3a', pants: '#22222a', non: true, sleeve: true });
export const brandRider = id => { const b = BRANDS.find(x => x.id === id); return { shirt: b.c, vest: b.d, pants: '#25262e', helmet: b.c, mask: '#25262e', sleeve: true, brand: id, skin: 0 }; };
export function randomRig() {
  const tech = Math.random() < .3, m = rnd(MODELS), br = rnd(BRANDS).id, o = tech ? brandRider(br) : rnd(POOL);
  return { model: m.id, paint: rnd(m.paints), rider: o, brand: tech ? br : null, noHelmet: !tech && !o.helmet };
}
export const PEDS = [
  { shirt: '#fbfbf6', pants: '#fbfbf6', long: true, aodai: true }, { shirt: '#fbfbf6', pants: '#fbfbf6', long: true, aodai: true, non: true },
  { shirt: '#fbfbf6', pants: '#27304f', scarf: true }, { shirt: '#fbfbf6', pants: '#27304f', scarf: true, long: true, bag: '#e76a9c' },
  { shirt: '#6a4a7a', pants: '#22222a', non: true, sleeve: true }, { shirt: '#8a6a4a', pants: '#22222a', non: true, sleeve: true, pole: true },
  { shirt: '#3f8a78', pants: '#3b4a68' }, { shirt: '#d9a441', pants: '#4a4038' }, { shirt: '#c9ccd2', pants: '#2c2f3c', hair: '#b9b6b2' }, { shirt: '#2f6f9c', pants: '#c9b98a', hair: '#c99a4a', skin: 0 }, { shirt: '#e07a9a', pants: '#3b4a68', long: true },
];
export const POLICE = { shirt: '#d9b06a', pants: '#cfa45c', cap: '#d9b06a', sleeve: true, belt: true, wand: true, shoes: '#1d1c22' };

export const SCALE = 1.14;
const STEP = Math.PI / 16; // 32 hướng xoay
const snap = a => Math.round(a / STEP) * STEP;
export class BikeView {
  constructor(scene, mat, rig) {
    this.g = new THREE.Group(); this.lean = new THREE.Group(); this.g.add(this.lean); this.g.scale.setScalar(SCALE);
    this.body = new THREE.Mesh(undefined, mat); this.front = new THREE.Mesh(undefined, mat); this.rider = new THREE.Mesh(undefined, mat);
    this.front.position.z = .6; for (const m of [this.body, this.front, this.rider]) { m.castShadow = true; m.receiveShadow = true; this.lean.add(m); }
    this.set(rig); scene.add(this.g);
  }
  set(rig) { this.rig = rig; const g = bikeGeo(rig.model, rig.paint); this.body.geometry = g.body; this.front.geometry = g.front; if (rig.rider) this.rider.geometry = riderGeo(rig.rider); this.rider.visible = !!rig.rider; }
  pose(x, y, z, yaw, steer, lean, pitch = 0) { this.g.position.set(x, y, z); this.g.rotation.y = snap(yaw); this.lean.rotation.set(pitch, 0, lean); this.front.rotation.y = Math.max(-.75, Math.min(.75, steer)); }
}
export class WalkView {
  constructor(scene, mat, o) {
    this.g = new THREE.Group(); this.g.scale.setScalar(1.08); this.body = new THREE.Mesh(undefined, mat); this.l = new THREE.Mesh(undefined, mat); this.r = new THREE.Mesh(undefined, mat);
    this.l.position.set(-.1, .78, 0); this.r.position.set(.1, .78, 0); for (const m of [this.body, this.l, this.r]) { m.castShadow = true; this.g.add(m); } this.set(o); scene.add(this.g); this.t = Math.random() * 6;
  }
  set(o) { const g = walkerGeo(o); this.body.geometry = g.body; this.l.geometry = this.r.geometry = g.leg; }
  pose(x, y, z, yaw, speed, dt) { this.t += dt * speed * 5.2; const a = speed > .05 ? Math.sin(this.t) * .55 : 0; this.l.rotation.x = a; this.r.rotation.x = -a; this.g.position.set(x, y + Math.abs(a) * .06, z); this.g.rotation.y = snap(yaw); }
}
// ô tô và xe ba gác
const autos = new Map();
export function carGeo(c, taxi) {
  const k = 'c' + c; if (autos.has(k)) return autos.get(k); const b = new Builder();
  b.box(0, .32, 0, 1.72, .55, 4.1, c); b.box(0, .34, 2.02, 1.6, .34, .16, '#33333a'); b.box(0, .84, -.25, 1.5, .56, 2.2, '#2e3f50', M.PLAIN); b.box(0, 1.36, -.3, 1.42, .1, 1.95, c); for (const s of [-1, 1]) { b.box(s * .72, .84, -.3, .09, .56, .12, c); b.box(s * .6, .58, 2.05, .34, .17, .1, '#fff2c8', M.LAMP); b.box(s * .62, .6, -2.05, .32, .16, .06, '#ff3524', M.LAMP); for (const z of [-1.25, 1.3]) { b.tube(s * .7, .34, z, s * .9, .34, z, .34, '#17161b', 0, 1, 10); b.tube(s * .86, .34, z, s * .92, .34, z, .17, SV, 0, 1, 8); } }
  if (taxi) { b.box(0, 1.46, -.2, .6, .18, .26, '#ffe27a', M.LAMP); b.box(0, .5, 0, 1.75, .12, 4.0, '#f4f4ea'); } b.box(0, .4, -2.07, .5, .16, .03, '#f1f1ea');
  const g = b.build(); autos.set(k, g); return g;
}
export function baGacGeo() { // xe ba gác chở trái cây
  if (autos.has('bg')) return autos.get('bg'); const b = new Builder(); b.box(0, .5, -.75, 1.25, .1, 1.9, '#3f6fa8'); for (const s of [-1, 1]) { b.box(s * .6, .6, -.75, .06, .36, 1.9, '#3f6fa8'); b.tyre(s * .55, .32, -.8, .27, '#17161b'); } for (let i = 0; i < 34; i++) b.blob((i % 5) * .22 - .44, .72 + (i > 19 ? .22 : 0), -1.5 + Math.floor((i % 20) / 5) * .42 + .1, .17, .17, .19, ['#7ea05a', '#e8b13a', '#8fae4a'][i % 3]);
  b.tyre(0, .32, 1.15, .27, '#17161b'); b.tube(0, .32, 1.15, 0, 1.0, .85, .05, SV); b.tube(-.36, 1.05, .78, .36, 1.05, .78, .035, SV); b.box(0, .45, .55, .25, .3, .7, '#b9402f'); b.box(0, .74, .35, .34, .1, .4, DK); b.box(0, .85, 1, .2, .15, .1, '#fff2c8', M.LAMP);
  b.tube(0, .82, .3, 0, 1.3, .36, .2, '#6a7f5a'); for (const s of [-1, 1]) { b.tube(s * .22, 1.26, .38, s * .33, 1.06, .76, .06, '#cf9468'); b.tube(s * .12, .82, .35, s * .2, .7, .7, .09, '#2c2f3c'); b.tube(s * .2, .7, .7, s * .2, .4, .62, .07, '#2c2f3c'); } head(b, 1.6, .38, { non: true, skin: 2 });
  const g = b.build(); autos.set('bg', g); return g;
}
