// Cầu Rạch Miễu và cồn Thới Sơn. Số liệu theo hồ sơ thiết kế của TEDI: nhịp dây văng 117 + 270 + 117 m, trụ tháp chữ A cao
// 65,9 m trên mặt đường, hai mặt phẳng dây cách nhau 9 m, thông thuyền 37,5 m. Hướng và vị trí trụ theo tọa độ thật của bản đồ;
// bề đứng và nhịp thu còn 0,6 để người và xe trong game vẫn cân đối.
import * as THREE from '../vendor/three.module.min.js';
import { M } from './geo.js';
import { kind, addBox, addPost, hitAt } from './net.js';
import { lift } from './spans.js';

const K = .6, AX = -769, AZ = 43, YAW = Math.atan2(.21, .978), DX = Math.sin(YAW), DZ = Math.cos(YAW);
export const LEN = 736, MID = LEN / 2, HALF = 4.7, TOW = [MID - 135 * K, MID + 135 * K]; // hai trụ tháp
export const at = (s, o = 0) => [AX + DX * s + DZ * o, AZ + DZ * s - DX * o];
export const along = (x, z) => ({ s: (x - AX) * DX + (z - AZ) * DZ, o: (x - AX) * DZ - (z - AZ) * DX });
export const dirYaw = YAW;
// cao độ mặt cầu: dốc 6%, đỉnh cong ở giữa sông
export function deckY(s) { const p = Math.max(0, Math.min(s, LEN - s)); return .17 + (p < 12 ? .0025 * p * p : p < 300 ? .36 + .06 * (p - 12) : 17.64 + .06 * (p - 300) - .06 / 136 * (p - 300) ** 2); }
export const slope = s => (deckY(s + .5) - deckY(s - .5));

/* ---------- cồn Thới Sơn ở đầu bên kia ---------- */
export const [IX, IZ] = at(LEN + 13); // tâm vòng quay đầu
// bến xe buýt trên cồn: mép ngoài phía tây của vòng quay đầu (hệ s dọc cầu, o ngang cầu)
export const RING = LEN + 13, busStop = (() => { const [x, z] = at(RING, -15), [wx, wz] = at(RING, -12.6), [px, pz] = at(RING + 3.2, -12.5); return { x, z, wx, wz, px, pz, ry: Math.atan2(DZ, -DX) }; })();
const ISLE = Array.from({ length: 26 }, (_, i) => { const a = -i / 26 * 6.283, r = 1 + .07 * Math.sin(i * 1.7) + .05 * Math.cos(i * 2.9); return [IX + 22 + Math.cos(a) * 118 * r, IZ + 30 + Math.sin(a) * 56 * r]; });
const inIsle = (x, z, k = 1) => { let c = false; const cx = IX + 22, cz = IZ + 30; x = cx + (x - cx) / k; z = cz + (z - cz) / k; for (let i = 0, j = ISLE.length - 1; i < ISLE.length; j = i++) { const [a, b] = ISLE[i], [e, f] = ISLE[j]; if ((b > z) !== (f > z) && x < (e - a) * (z - b) / (f - b) + a) c = !c; } return c; };
export const onIsle = (x, z) => z > 600 && inIsle(x, z);
export const isleRoad = (x, z) => { const { s, o } = along(x, z); return Math.hypot(x - IX, z - IZ) < 11.5 || (Math.abs(o) < HALF && s < LEN + 6); };
// chỗ đứng của người chơi: up là đang ở trên mặt cầu
export const ground = (x, z, up) => up ? deckY(along(x, z).s) : onIsle(x, z) ? (isleRoad(x, z) ? .17 : .15) : (kind(x, z) === 1 ? 0 : .15) + lift(x, z);
export const blockedUp = (x, z, r) => Math.abs(along(x, z).o) > HALF - r;
export const blockedIsle = (x, z, r) => !inIsle(x, z, .93) || hitAt(x, z, r);
export function track(P) { // lên cầu, xuống cầu
  if (P.z < 30) { P.up = false; return; } const { s, o } = along(P.x, P.z), w = Math.abs(o) < HALF + .2;
  if (P.up) { if (!w || s < .6 || s > LEN - .6) P.up = false; } else if (w && (s > .8 && s < 9 || s > LEN - 9 && s < LEN - .8)) P.up = true;
}
export const name = (x, z, up) => up ? 'Cầu Rạch Miễu' : onIsle(x, z) ? 'Cồn Thới Sơn' : null;

export function drawMap(c) { c.fillStyle = '#8fae6a'; c.beginPath(); ISLE.forEach(([x, z], i) => i ? c.lineTo(x, z) : c.moveTo(x, z)); c.fill(); c.lineCap = 'round'; for (const [w, k] of [[12, '#cdbb95'], [8, '#f0c25a']]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(...at(0)); c.lineTo(...at(LEN + 6)); c.stroke(); } c.fillStyle = '#c8622a'; for (const s of TOW) { const [x, z] = at(s); c.fillRect(x - 7, z - 3, 14, 6); } }
/* ---------- đặt chỗ ---------- */
export const deckLamps = [], big = []; // mặt cầu và trụ luôn hiện vì nhìn thấy từ rất xa
export function plan(put, take, spots, labels) {
  for (let s = 0; s < 118; s += 6) { const [x, z] = at(s + 3); take(x, z, 12.5, 6.5, YAW, 1); }
  for (const s of [30, 52]) for (const e of [-1, 1]) { const [x, z] = at((9 + 62) / 2, e * 5.2); addBox(x, z, .7, 53, YAW); } { const [x, z] = at(61); addBox(x, z, 10.8, 1, YAW); }
  for (let s = 0; s < LEN; s += 12) { const [x, z] = at(s + 6); big.push({ k: 'deck', x, z, s0: s, s1: Math.min(LEN, s + 12) }); }
  for (let s = 74, i = 0; s < LEN - 60; s += 25) { if (Math.abs(s - MID) < 154 * K + 45 * K) { if (s > TOW[0] - 73 && s < TOW[1] + 73) continue; } let q = s; for (let k = 0; k < 16 && [-2.6, 0, 2.6].some(o => { const [x, z] = at(q, o); return kind(x, z) === 1; }); k++) q = s + (k % 2 ? 1 : -1) * Math.ceil((k + 1) / 2) * 1.5; const [x, z] = at(q); big.push({ k: 'pier', x, z, s: q }); addBox(x, z, 5.4, 2.4, YAW); i++; }
  for (let s of [TOW[0] - 70, TOW[1] + 70]) { for (let k = 0; k < 20 && [-3, 0, 3].some(o => { const [x, z] = at(s, o); return kind(x, z) === 1 || kind(x, z) === 3; }); k++) s += 1; const [x, z] = at(s); big.push({ k: 'pier', x, z, s, big: 1 }); }
  for (let s = 14, i = 0; s < LEN - 8; s += 21, i++) deckLamps.push([s, i % 2 ? 1 : -1]);
  labels.push({ name: 'Cầu Rạch Miễu', x: at(MID)[0], z: at(MID)[1], t: 'bridge' }, { name: 'Cồn Thới Sơn', x: IX + 30, z: IZ + 22, t: 'garden' });
  // cồn: vườn dừa, nhà lá, sạp trái cây
  const rn = (() => { let v = 91; return () => (v = v * 16807 % 2147483647) / 2147483647; })(), far = (x, z) => !isleRoad(x, z) && Math.hypot(x - IX, z - IZ) > 14 && Math.abs(along(x, z).o) > 7 && Math.hypot(x - busStop.x, z - busStop.z) > 5;
  const hut = [[IX + 20, IZ + 9, .5], [IX - 19, IZ + 12, .9], [IX + 48, IZ + 20, .6]]; for (const [x, z, r] of hut) { put({ k: 'hut', x, z, ry: r }); addBox(x, z, 6.4, 5, r); }
  for (let i = 0; i < 330; i++) { const x = IX + 22 + (rn() - .5) * 236, z = IZ + 30 + (rn() - .5) * 112; if (!inIsle(x, z, .95) || !far(x, z) || hut.some(h => Math.hypot(h[0] - x, h[1] - z) < 7) || hitAt(x, z, 1.8)) continue; put({ k: 'tree', x, z, t: rn() < .72 ? 'palm' : 'round', s: .9 + rn() * .4 }); addPost(x, z, .3); }
  for (const [a, b, n] of [[-7.5, 13.5, 4], [14.5, -3, 6]]) { put({ k: 'cart', x: IX + a, z: IZ + b, ry: a < 0 ? 0 : -.3, n }); addPost(IX + a, IZ + b, 1); } put({ k: 'fruit', x: IX + 5, z: IZ + 14.5, ry: .2 }); addPost(IX + 5, IZ + 14.5, 1.1); put({ k: 'isgn', x: IX, z: IZ }); addPost(IX, IZ, 4.6);
  for (let i = 0; i < ISLE.length; i++) { const [a, b] = ISLE[i], [c, d] = ISLE[(i + 1) % ISLE.length]; for (let t = 0; t < 1; t += .22) if (rn() < .8 && Math.abs(along(a + (c - a) * t, b + (d - b) * t).o) > 8) put({ k: 'tree', x: a + (c - a) * t, z: b + (d - b) * t, t: 'nipa', s: 1 }); }
}

/* ---------- dựng hình ---------- */
const CON = '#cfc6b0', CR = '#e2d6b4', CAB = '#e0702a';
const tilt = (b, s) => b.mat.multiply(new THREE.Matrix4().makeRotationX(-Math.atan(slope(s))));
export const DRAWS = (H) => ({
  deck(b, { s0, s1 }) {
    for (let s = s0; s < s1 - .01; s += 6) { const e = Math.min(6, s1 - s), m = s + e / 2, [x, z] = at(m), y = (deckY(s) + deckY(s + e)) / 2, L = e + .06, h = L / 2; b.push(x, y, z, YAW); tilt(b, m);
      b.flat(-4.9, -h, 4.9, h, 0, '#5a5864', M.ROAD); for (const o of [-.14, .14]) b.flat(o - .05, -h, o + .05, h, .015, '#d9a53a'); for (const o of [-2.55, 2.55]) if (Math.round(s / 6) % 2) b.flat(o - .06, -1.4, o + .06, 1.4, .015, '#d9d4c6'); for (const o of [-4.4, 4.4]) b.flat(o - .06, -h, o + .06, h, .015, '#d9d4c6');
      if (y < 4) b.box(0, -y - .1, 0, 10.2, y + .02, L, CON, M.WALL); else { b.box(0, -.5, 0, 11, .46, L, CON, M.FLOOD); for (const o of [-3.4, 3.4]) b.box(o, -1.35, 0, 1.3, .9, L, '#a9a393'); b.box(0, -1.2, -h + .4, 7, .8, .4, '#99938a'); }
      if (y > .5) for (const o of [-5.15, 5.15]) { b.box(o, 0, 0, .34, .62, L, '#ddd4bf', M.FLOOD); b.box(o, .96, 0, .1, .1, L, '#e9e6dc'); for (let k = -h + .75; k < h; k += 1.5) b.box(o, .6, k, .09, .4, .09, '#e9e6dc'); } b.pop(); }
    for (const [s, e] of deckLamps) if (s >= s0 && s < s1) { const [x, z] = at(s, e * 5.15); b.push(x, deckY(s), z, YAW); b.cyl(0, .3, 0, .11, 5.6, '#b9bdc2', 0, .7, 8); b.limb(0, 5.8, 0, -e * 1.9, 6.5, 0, .06, .05, '#b9bdc2'); b.rbox(-e * 2.1, 6.4, 0, .9, .14, .34, .04, '#cfd3d6'); b.box(-e * 2.1, 6.34, 0, .7, .07, .26, '#ffb35a', M.LAMP); b.pop(); }
    if (s0 === 0) { const [x, z] = at(-3); b.push(x, 0, z, YAW); b.flat(-4.9, -4, 4.9, 3.1, .165, '#5a5864', M.ROAD); b.pop(); const [u, v] = at(5, -6.1); b.push(u, .15, v, 0); for (const o of [-2.6, 2.6]) b.cyl(o, 0, 0, .09, 3.2, '#8a8f94'); b.box(0, 2.0, 0, 5.8, 1.5, .12, '#17609a'); H.sign(b, 'CẦU RẠCH MIỄU\nCỒN THỚI SƠN', 0, 2.05, .07, 5.6, 1.4, '#17609a', '#ffffff', '#ffffff'); b.pop(); }
  },
  pier(b, { s, big }) { const [x, z] = at(s), y = deckY(s) - 1.3, wet = (kind(x, z) === 2 || z > 324) && z < IZ - 20; b.push(x, 0, z, YAW); const y0 = wet ? -1.6 : 0; if (wet) { b.box(0, -1.6, 0, 7.2, 1.3, 4, '#a59f90', M.WALL); } b.rbox(0, y0, 0, big ? 5.4 : 4.4, y - y0 - .6, big ? 2.4 : 1.7, .25, CON, M.FLOOD); b.trap(0, y - 1.1, 0, big ? 5.4 : 4.4, 1.15, big ? 2.4 : 1.7, 8.8, 2, 0, CON, M.FLOOD); b.pop(); },
  hut(b, it) { b.push(it.x, .15, it.z, it.ry); b.box(0, 0, 0, 6, .25, 4.6, '#a8896a', M.WOOD); for (const u of [-2.7, 0, 2.7]) for (const v of [-2, 2]) b.cyl(u, .2, v, .1, 2.6, '#7a5a3a', M.WOOD); b.box(0, .25, -2, 5.6, 2.4, .1, '#b8925c', M.WOOD); b.prism(0, 2.6, 0, 7.4, 2.2, 6.2, '#a8874c', M.WOOD); b.box(0, .25, 1.2, 3, .8, .7, '#8d6b48', M.WOOD); for (let i = 0; i < 6; i++) b.blob(-1.1 + i * .44, 1.18, 1.2, .16, .18, .16, i % 2 ? '#7a9a3f' : '#c98a3a'); b.box(0, 2.45, 2.2, 3, .1, .1, '#ffcf7a', M.LAMP); b.pop(); },
  isgn(b, it) { b.push(it.x, .15, it.z); b.cyl(0, 0, 0, 4.6, .3, '#cfc8ba', 0, 1, 28); b.cyl(0, .26, 0, 4.2, .1, '#6f9a42', M.GRASS, 1, 28); for (let i = 0; i < 18; i++) { const a = i * .349; b.blob(Math.cos(a) * 3.6, .5, Math.sin(a) * 3.6, .3, .24, .3, ['#d8362a', '#e8b13a', '#e58fb0'][i % 3], M.FLOWER); } b.push(0, .3, 0, Math.PI / 4); b.rbox(0, 0, 0, 6.2, 2.2, .6, .15, '#a5683a', M.WOOD); H.sign(b, 'CỒN THỚI SƠN', 0, .5, .32, 5.6, 1.3, '#7a4a26', '#ffe27a', '#ffe27a'); b.pop(); b.pop(); },
});
// phần luôn có mặt: hai trụ tháp, dây văng, đất cồn
export function deckAll(b, list, H) { const D = DRAWS(H); for (const it of list) D[it.k](b, it); }
export function fixed(b) {
  b.poly(ISLE, -1.6, .13, '#6f8a42', M.GRASS); { const c = Array.from({ length: 30 }, (_, i) => [IX + Math.cos(-i / 30 * 6.283) * 11.5, IZ + Math.sin(-i / 30 * 6.283) * 11.5]); b.poly(c, .1, .165, '#5a5864', M.ROAD); const r = Array.from({ length: 30 }, (_, i) => [IX + Math.cos(-i / 30 * 6.283) * 13.2, IZ + Math.sin(-i / 30 * 6.283) * 13.2]); b.poly(r, .1, .15, '#a89a92', M.WALK); } { const [x, z] = at(LEN + 2); b.push(x, 0, z, YAW); b.flat(-4.9, -3, 4.9, 6, .168, '#5a5864', M.ROAD); b.pop(); }
  for (const s of TOW) {
    const [x, z] = at(s), H = deckY(s), T = H + 65.9 * K, J = T - 11, y0 = -1.4, W = 9.8, w1 = 1.05; b.push(x, 0, z, YAW);
    b.poly([[-13, -3], [-15.5, 0], [-13, 3], [13, 3], [15.5, 0], [13, -3]], -1.7, .5, '#a59f90', M.WALL); b.box(0, .5, 0, 24, .5, 4.4, '#b5ae9c', M.WALL);
    for (const e of [-1, 1]) { // chân tháp thuôn dần từ dưới lên
      const X = t => e * (W + (w1 - W) * t), Y = t => y0 + (J - y0) * t, L = Math.hypot(W - w1, J - y0), a = Math.atan2(W - w1, J - y0); for (let i = 0; i < 6; i++) { const t = (i + .5) / 6; b.box(X(t), Y(t) - L / 12, 0, 1.75 - t * .3, L / 6 + .12, 2.9 - t * .9, CR, M.FLOOD, 0, 0, e * a); } }
    b.box(0, H - 2.6, 0, 13.2, 1.3, 1.9, CR, M.FLOOD); b.rbox(0, J - 1.4, 0, 3.1, T - J + 1.4, 2.1, .2, CR, M.FLOOD); for (const v of [-1.07, 1.07]) b.box(0, J - .6, v, .34, T - J - .8, .04, '#8d8570'); b.box(0, T, 0, 3.4, .35, 2.4, '#d3c7a6', M.FLOOD); b.cyl(0, T + .3, 0, .06, 2.2, '#c8412f'); b.blob(0, T + 2.5, 0, .22, .22, .22, '#ff3a2a', M.LED);
    b.pop();
    for (const d of [-1, 1]) for (let i = 1; i <= 14; i++) for (const e of [-1, 1]) { const q = s + d * (i * 9 * K - 1), [X, Z] = at(q, e * 5.45), [A, B] = at(s, e * 1.2); b.tube(A, T - 1 - (14 - i) * .72, B, X, deckY(q) + .3, Z, .1, CAB, M.FLOOD, 1, 4); }
  }
}

/* ---------- xe chạy trên cầu ---------- */
export class Flow {
  constructor(make, n) { this.list = Array.from({ length: n }, (_, i) => { const big = i % 4 === 3, a = make(big ? 'car' : 'bike'); a.d = i % 2 ? 1 : -1; a.bs = 20 + (LEN - 40) * i / n; a.vm = (big ? 9 : 7) + Math.random() * 2.5; a.v = a.vm; a.lane = big ? 1.7 : 2.6 + Math.random() * 1.2; a.kind = big ? 'car' : 'bike'; a.id = 1e6 + i; a.w ||= .37; a.l ||= 1.02; a.w0 = a.w; a.x = a.z = 1e6; a.dx = DX; a.dz = DZ; return a; }); }
  update(dt, P, x, z, flow, bus) { // bus: xe buýt đang trên cầu { s, d, v }; xe cùng chiều phía trước chạy nhanh hơn, xe sau giữ khoảng cách
    const me = along(x, z), near = me.s > -70 && me.s < LEN + 70 && Math.abs(me.o) < 90; for (const [i, a] of this.list.entries()) { const on = near && i < this.list.length * (.35 + flow * .65); a.view.g.visible = a.on = on; if (!on) { a.x = a.z = 1e6; continue; }
      let v = a.vm; const o = -a.d * a.lane; for (const c of [...this.list, P && P.up ? P : null]) { if (!c || c === a || c !== P && !c.on) continue; const q = c === P ? along(P.x, P.z) : { s: c.bs, o: -c.d * c.lane }; if (Math.abs(q.o - o) > (c === P ? a.w + .5 : 1.3) || c === P && a.wait > 1.5) continue; const g = (q.s - a.bs) * a.d; if (g > (c === P ? 1 : 0) && g < 9) v = Math.min(v, Math.max(0, (g - 3.4) * 1.6)); }
      if (bus && bus.d === a.d) { const g = (a.bs - bus.s) * a.d; if (Math.abs(g) < 5) a.bs -= a.d * 12; else if (g > 0 && g < 30) { v = Math.max(v, bus.v + 3); a.v = Math.max(a.v, Math.min(v, bus.v + 1)); } else if (g < 0 && g > -16) v = Math.min(v, Math.max(0, (-g - 6) * 1.6)); }
      a.v += Math.max(-9 * dt, Math.min(3 * dt, v - a.v)); a.bs += a.d * a.v * dt; a.wait = a.v < .4 ? (a.wait || 0) + dt : Math.max(0, (a.wait || 0) - dt); const c = Math.max(0, Math.min(LEN, me.s)); while (a.bs - c > 125) a.bs -= 250; while (c - a.bs > 125) a.bs += 250; const hid = a.bs < 3 || a.bs > LEN - 3; a.view.g.visible = !hid; if (hid) { a.x = a.z = 1e6; continue; }
      [a.x, a.z] = at(a.bs, o); a.y = deckY(a.bs); a.dx = DX * a.d; a.dz = DZ * a.d; a.view.pose(a.x, a.y, a.z, Math.atan2(a.dx, a.dz), 0, 0, -Math.atan(slope(a.bs)) * a.d); }
  }
}
