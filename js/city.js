// Bản đồ Mỹ Tho cách điệu: đường, khối nhà, địa danh. Tọa độ mét, x về đông, z về nam.
import * as THREE from '../vendor/three.module.min.js';
import { Builder, M, roundRect, rng } from './geo.js';

export const VX = [-80, 0, 80, 160], VH = [5.5, 7.5, 5.5, 5.5], VN = ['Lê Lợi', 'Hùng Vương', 'Trưng Trắc', 'Nguyễn Trung Trực'];
export const HZ = [-70, 0, 70], HH = [7, 6, 6.5], HN = ['Ấp Bắc', 'Nguyễn Huệ', '30 Tháng 4'];
const WEST = -150, EAST = 232, NORTH = -146;
export const CANAL = [93, 112], RIVER = 86;

/* ---------- mạng đường ---------- */
export const nodes = [], segs = [];
const nid = {};
function node(x, z, vh, hh, edge) { const n = { id: nodes.length, x, z, vh, hh, edge, out: [], police: false, phase: 0 }; nodes.push(n); return n; }
VX.forEach((x, i) => HZ.forEach((z, j) => { if (i === 3 && j === 2) return; nid[i + '_' + j] = node(x, z, VH[i], HH[j], false); }));
function link(a, b, half, name) {
  const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), ax = Math.abs(dx) > 1 ? 'x' : 'z';
  const box = n => (n.edge ? 0 : (ax === 'x' ? n.vh : n.hh) + 4.8);
  for (const [p, q, s] of [[a, b, 1], [b, a, -1]]) {
    const g = { id: segs.length, a: p, b: q, ux: dx / L * s, uz: dz / L * s, L, half, name, axis: ax, boxA: box(p), boxB: box(q) };
    g.rx = -g.uz; g.rz = g.ux; segs.push(g); p.out.push(g);
  }
}
HZ.forEach((z, j) => {
  const max = j === 2 ? 2 : 3, w = node(WEST, z, 0, 0, true);
  let prev = w;
  for (let i = 0; i <= max; i++) { link(prev, nid[i + '_' + j], HH[j], j === 1 && i === 3 ? 'Đinh Bộ Lĩnh' : HN[j]); prev = nid[i + '_' + j]; }
  if (j < 2) link(prev, node(EAST, z, 0, 0, true), HH[j], j === 1 ? 'Đinh Bộ Lĩnh' : HN[j]);
});
VX.forEach((x, i) => {
  let prev = node(x, NORTH, 0, 0, true);
  for (let j = 0; j < (i === 3 ? 2 : 3); j++) { link(prev, nid[i + '_' + j], VH[i], VN[i]); prev = nid[i + '_' + j]; }
});
for (const n of nodes) { n.lit = !n.edge && n.out.length >= 3; n.phase = (n.id * 7.3) % 26; }
export const N = (i, j) => nid[i + '_' + j];
export const segBetween = (a, b) => segs.find(s => s.a === a && s.b === b);
// chu kỳ đèn 26 giây
export function signal(n, axis, t) {
  if (!n.lit) return 'g';
  let k = (t + n.phase) % 26; if (axis === 'z') k = (k + 13) % 26;
  return k < 10 ? 'g' : k < 12 ? 'y' : 'r';
}
export function signalLeft(n, axis, t) { let k = (t + n.phase) % 26; if (axis === 'z') k = (k + 13) % 26; return Math.ceil(k < 10 ? 10 - k : k < 12 ? 12 - k : 26 - k); }

export function onRoad(x, z) {
  for (let i = 0; i < 4; i++) if (Math.abs(x - VX[i]) < VH[i] && z < (i === 3 ? HH[1] : 70 + HH[2]) && z > NORTH - 40) return true;
  for (let j = 0; j < 3; j++) if (Math.abs(z - HZ[j]) < HH[j] && (j < 2 || x < 80 + VH[2])) return true;
  return false;
}
export function streetAt(x, z) {
  let best = null, bd = 16;
  for (let j = 0; j < 3; j++) { const d = Math.abs(z - HZ[j]); if (d < bd && (j < 2 || x < 90)) { bd = d; best = j === 1 && x > 102 ? 'Đinh Bộ Lĩnh' : HN[j]; } }
  for (let i = 0; i < 4; i++) { const d = Math.abs(x - VX[i]); if (d < bd && (i < 3 || z < 12)) { bd = d; best = VN[i]; } }
  if (x > CANAL[0] - 2 && x < CANAL[1] + 2 && Math.abs(z) < 7) return 'Cầu Quay';
  return best ? 'Đường ' + best : 'Khu dân cư';
}

/* ---------- vật cản ---------- */
export const boxes = [], circles = []; // {x0,z0,x1,z1} và {x,z,r}
const solid = (x0, z0, x1, z1) => boxes.push({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1) });
const post = (x, z, r) => circles.push({ x, z, r });

/* ---------- biển hiệu ---------- */
const AT = 2048, cv = document.createElement('canvas'); cv.width = cv.height = AT;
const cx = cv.getContext('2d'); let ax = 2, ay = 2, ah = 0;
const sp = [], sn = [], su = [];
function paint(w, h, draw, ppm = 34) {
  const W = Math.ceil(w * ppm), H = Math.ceil(h * ppm);
  if (ax + W + 4 > AT) { ax = 2; ay += ah + 4; ah = 0; }
  const r = [ax, ay, W, H]; ah = Math.max(ah, H); ax += W + 4;
  cx.save(); cx.beginPath(); cx.rect(...r); cx.clip(); cx.translate(ax - W - 4, ay); draw(cx, W, H); cx.restore();
  return r;
}
const FONT = '"Be Vietnam Pro", "Segoe UI", Roboto, Arial, sans-serif';
function textSign(txt, bg, fg, border) {
  return (c, W, H) => {
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    if (border) { c.strokeStyle = border; c.lineWidth = Math.max(3, H * .07); c.strokeRect(c.lineWidth, c.lineWidth, W - c.lineWidth * 2, H - c.lineWidth * 2); }
    const L = txt.split('\n'); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    L.forEach((s, i) => { let f = H / L.length * .74; c.font = `800 ${f}px ${FONT}`; const m = c.measureText(s).width; if (m > W * .9) { f *= W * .9 / m; c.font = `800 ${f}px ${FONT}`; } c.fillText(s, W / 2, H * (i + .54) / L.length); });
  };
}
function quad(b, r, x, y, z, w, h, mode = 'wall') { // tâm đáy, nhìn về +z (hoặc nằm đất)
  const u0 = r[0] / AT, u1 = (r[0] + r[2]) / AT, v1 = 1 - r[1] / AT, v0 = 1 - (r[1] + r[3]) / AT, v = new THREE.Vector3();
  const pt = mode === 'wall' ? [[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0]] : [[-w / 2, 0, h / 2], [w / 2, 0, h / 2], [w / 2, 0, -h / 2], [-w / 2, 0, -h / 2]];
  const uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], nn = mode === 'wall' ? [0, 0, 1] : [0, 1, 0];
  for (const i of [0, 1, 2, 0, 2, 3]) {
    v.set(x + pt[i][0], y + pt[i][1], z + pt[i][2]).applyMatrix4(b.mat); sp.push(v.x, v.y, v.z);
    v.set(...nn).transformDirection(b.mat); sn.push(v.x, v.y, v.z); su.push(...uv[i]);
  }
}
const sign = (b, txt, x, y, z, w, h, bg, fg, border) => quad(b, paint(w, h, textSign(txt, bg, fg, border)), x, y, z, w, h);

/* ---------- dựng thành phố ---------- */
export const spots = {}; // điểm lấy / giao hàng, luôn sát lề
export const lampSpots = [];
export const doors = [];
const R = rng(1879);
const pick = a => a[Math.floor(R() * a.length)];
const chunks = new Map();
function at(x, z) { const k = Math.floor(x / 44) + ',' + Math.floor(z / 44); if (!chunks.has(k)) chunks.set(k, new Builder()); return chunks.get(k); }

const TRUNK = '#7b5a48', LEAFS = ['#5f8f35', '#4f8238', '#6f9a3c', '#47763a'];
function tree(x, z, kind = 'round', s = 1) {
  const b = at(x, z);
  if (kind === 'tall') { // sao, dầu: thân cao thẳng
    b.cyl(x, .1, z, .42 * s, 9.5 * s, '#6d5146', M.BARK, .72, 9); b.cyl(x, .1, z, .62 * s, .7, '#5c443b', M.BARK, .7, 9);
    for (let i = 0; i < 15; i++) { const a = i * 2.4 + R(), d = (.3 + R() * 1.9), r = .75 + R() * .45; b.blob(x + Math.cos(a) * d * s, (9.2 + R() * 3.2 - d * .3) * s, z + Math.sin(a) * d * s, r * s, r * .8 * s, r * s, pick(LEAFS), M.LEAF); }
    post(x, z, .5 * s);
  } else if (kind === 'palm') { // dừa
    const lx = (R() - .5) * 1.6, lz = (R() - .5) * 1.6, h = 6.5 * s + R() * 1.6;
    b.tube(x, 0, z, x + lx * .4, h * .55, z + lz * .4, .22, '#8a7058', M.BARK, .85); b.tube(x + lx * .4, h * .55, z + lz * .4, x + lx, h, z + lz, .18, '#8a7058', M.BARK, .8);
    for (let i = 0; i < 11; i++) { // tàu lá rủ xuống, bản rộng
      const c = i % 2 ? '#5b9438' : '#77ab42'; b.push(x + lx, h, z + lz, i / 11 * 6.283 + R() * .3); const up = i % 3 ? .35 : .75; let py = 0, pz = 0;
      for (let k = 0; k < 4; k++) { const p = up - k * .55, L = .78, ny = py + Math.sin(p) * L, nz = pz + Math.cos(p) * L; b.box(0, (py + ny) / 2 - .03, (pz + nz) / 2, [.42, .74, .66, .3][k], .06, L + .08, c, M.LEAF, -p); py = ny; pz = nz; }
      b.pop();
    }
    for (let i = 0; i < 4; i++) b.blob(x + lx + Math.cos(i * 1.6) * .26, h - .2, z + lz + Math.sin(i * 1.6) * .26, .17, .2, .17, '#9a8a3a');
    post(x, z, .28);
  } else if (kind === 'nipa') { // dừa nước
    for (let i = 0; i < 8; i++) { const a = R() * 6.283, d = .5 + R() * .7; b.tube(x, -1, z, x + Math.cos(a) * d, 2 + R() * 1.6, z + Math.sin(a) * d, .13, pick(LEAFS), M.LEAF, .3, 4); }
  } else {
    const pink = kind === 'pink', h = (pink ? 2.6 : 2.4) * s;
    b.cyl(x, .1, z, .24 * s, h, TRUNK, M.BARK, .7, 7);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + R(); b.tube(x, h * .7, z, x + Math.cos(a) * 1.1 * s, h + .9 * s, z + Math.sin(a) * 1.1 * s, .13 * s, TRUNK, M.BARK, .6, 5); }
    for (let i = 0; i < 14; i++) { const a = i * 2.4 + R() * .5, d = (i / 14 * 1.5 + .2) * s, r = .52 + R() * .34; b.blob(x + Math.cos(a) * d, h + (1.9 - d * .45 / s + R() * .6 - .3) * s, z + Math.sin(a) * d, r * s, r * .82 * s, r * s, pink ? pick(['#e58fb0', '#f0a9c2', '#d9779e']) : pick(LEAFS), M.LEAF); }
    post(x, z, .3 * s);
  }
}
function bush(x, z, s = 1, c) { const b = at(x, z); for (let i = 0; i < 4; i++) b.blob(x + (R() - .5) * s, .35 * s, z + (R() - .5) * s, .5 * s, .42 * s, .5 * s, c || pick(LEAFS), M.LEAF); }
function lamp(x, z, dx, dz) {
  const b = at(x, z); b.cyl(x, .1, z, .13, .5, '#7f828c', 0, .8); b.cyl(x, .5, z, .075, 5.4, '#9a9da8', 0, .7);
  b.tube(x, 5.8, z, x + dx * .8, 6.6, z + dz * .8, .05, '#9a9da8'); b.tube(x + dx * .8, 6.6, z + dz * .8, x + dx * 2, 6.7, z + dz * 2, .05, '#9a9da8');
  b.box(x + dx * 2.2, 6.6, z + dz * 2.2, dx ? .9 : .32, .14, dz ? .9 : .32, '#c9ccd4'); b.box(x + dx * 2.2, 6.52, z + dz * 2.2, dx ? .7 : .22, .08, dz ? .7 : .22, '#ffe2a8', M.LAMP);
  post(x, z, .16); lampSpots.push([x + dx * 2.2, z + dz * 2.2]);
}
function umbrella(b, x, z, c1, y = 2.2, r = 1.35) { b.cyl(x, .15, z, .04, y, '#ddd'); b.cyl(x, y, z, r, .5, c1, M.PLAIN, .06, 8); }
function stool(b, x, z, c) { b.box(x, .15, z, .3, .3, .3, c); }
function table(b, x, z) { b.box(x, .5, z, .8, .06, .8, '#b9c0c8', 0); b.cyl(x, .15, z, .05, .36, '#888'); const c = pick(['#d8412f', '#2f6fc4', '#e2a92c']); stool(b, x + .65, z, c); stool(b, x - .65, z, c); stool(b, x, z + .65, c); b.cyl(x, .56, z, .13, .09, '#f4efe2', 0, 1.2); }
function cart(x, z, ry, txt, bg = '#c8412f') { // xe bán hàng rong có biển
  const b = at(x, z); b.push(x, .15, z, ry);
  b.box(0, .4, 0, 1.7, .6, .85, '#c3c9d0', 0); b.box(0, 1, 0, 1.6, .55, .75, '#8fb0bd', M.GLASS); b.box(0, 1.55, 0, 1.8, .08, .95, '#dfe3e8');
  for (let i = 0; i < 5; i++) b.box(-.6 + i * .3, 1.02, .2, .22, .2, .3, pick(['#e8b13a', '#d9512f', '#6fae3f', '#f0e2c0']));
  b.tyre(-.55, .28, .4, .24, '#222'); b.tyre(.55, .28, .4, .24, '#222'); b.cyl(.6, 1.6, 0, .035, 1.1, '#ccc'); b.cyl(0, 2.35, 0, 1.4, .42, bg, 0, .06, 8);
  sign(b, txt, 0, .48, .44, 1.6, .46, bg, '#fff6d8'); b.pop(); post(x, z, .95);
}
function fruit(x, z, ry, cols = ['#8a4f8f', '#d9512f', '#e8b13a', '#6fae3f']) { // sạp trái cây
  const b = at(x, z); b.push(x, .15, z, ry); b.box(0, 0, 0, 2.4, .5, 1.1, '#8d6b48', M.WOOD);
  for (let i = 0; i < 4; i++) { b.box(-.88 + i * .59, .5, 0, .54, .1, 1, '#c69a63', M.WOOD); for (let k = 0; k < 7; k++) b.blob(-.88 + i * .59 + (R() - .5) * .36, .68 + (k > 4 ? .13 : 0), (R() - .5) * .75, .12, .12, .12, cols[i]); }
  b.pop(); umbrella(b, x - .2, z - .3, pick(['#d8412f', '#2f7fc4', '#2f9a5f', '#e2a92c']), 2.3, 1.6); post(x, z, 1.15);
}

const WALLS = ['#e9d9a8', '#d9e0d0', '#e7c3a5', '#bcd0d6', '#efe6d2', '#d9b98a', '#c9d7b5', '#e3b7a6', '#f0dfb4'];
const SHOPS = [['PHỞ KHÔ', '#b93226', '#ffe9b0'], ['CÀ PHÊ VÕNG', '#5a3825', '#ffdf9a'], ['TIỆM VÀNG', '#c4231c', '#ffd23c'], ['NHÀ THUỐC', '#1f8a4c', '#ffffff'], ['SỬA XE', '#1d4e9e', '#ffffff'], ['TẠP HÓA', '#e0a21c', '#7a1712'], ['BÁNH MÌ', '#d8512a', '#fff3c4'],
  ['TRÀ SỮA', '#e58fb0', '#5a1d38'], ['CƠM TẤM', '#2f7d4a', '#fff0b8'], ['ĐIỆN THOẠI', '#174a8c', '#ffffff'], ['TIỆM TÓC', '#7a3f8c', '#ffffff'], ['CHÈ BƯỞI', '#7ba83a', '#ffffff'], ['VẢI SỢI', '#8c2f4a', '#ffe9c4'], ['QUÁN NHẬU', '#17607a', '#ffe27a'], ['NHÀ SÁCH', '#23608c', '#ffffff'], ['BÁNH BÈO', '#b85c2a', '#fff0d0'], ['XE ĐẠP', '#3a6b3a', '#ffffff'], ['GIÀY DÉP', '#a13a2a', '#ffffff']];
let shopI = 0;
// nhà mặt tiền: gốc ở giữa chân mặt tiền, quay về +z sau khi xoay ry
function house(x, z, w, d, ry, o = {}) {
  const b = at(x, z), wall = o.wall || pick(WALLS), fl = o.floors || (R() < .3 ? 1 : R() < .75 ? 2 : 3), h0 = 3.3, h = h0 + (fl - 1) * 3, s = o.sign || SHOPS[shopI++ % SHOPS.length];
  b.push(x, .15, z, ry); b.box(0, 0, -d / 2, w - .06, h, d, wall, M.WALL);
  // tầng trệt
  const iw = w - .7; b.box(0, .02, .02, iw, 2.45, .1, '#33272a'); 
  if (R() < .22 && !o.sign) for (let i = 0; i < 8; i++) b.box(0, .1 + i * .29, .07, iw - .1, .25, .06, '#8b97a0', 0);
  else {
    b.box(0, 2.1, .08, iw - .3, .1, .05, '#ffe3a0', M.LAMP);
    for (let r = 0; r < 3; r++) for (let k = 0; k * .42 < iw - .5; k++) if (R() < .8) b.box(-iw / 2 + .35 + k * .42, .25 + r * .6, .1, .3, .22 + R() * .24, .1, pick(['#d9512f', '#e8b13a', '#4b8fc4', '#6fae3f', '#efe6d2', '#b25a8c', '#8c5a34']));
  }
  b.box(0, 2.62, .75, w - .3, .09, 1.5, o.awn || pick(['#b93226', '#2f7d4a', '#2a5f9e', '#d08a2a', '#7b8a92']), M.METAL, .2);
  sign(b, s[0], 0, 2.98, 1.5 * .1 + .16, Math.min(w - .5, 4.4), .86, s[1], s[2], s[2]);
  // tầng trên
  for (let f = 1; f < fl; f++) {
    const y = h0 + (f - 1) * 3 + .55, n = w > 5 ? 2 : 1, tr = pick(['#f3ead2', '#5d8a78', '#8c4a34', '#3f6b8c']);
    b.box(0, y - .42, .42, w - .2, .14, .9, '#d8cfbd', 0); for (let k = 0; k <= (w - .4) / .3; k++) b.box(-w / 2 + .2 + k * .3, y - .28, .82, .05, .62, .05, tr); b.box(0, y + .34, .82, w - .3, .07, .07, tr);
    for (let i = 0; i < n; i++) { const wx = n === 1 ? 0 : (i ? 1 : -1) * w * .24; b.box(wx, y - .2, .02, 1.45, 1.95, .08, tr); b.box(wx, y - .1, .06, 1.2, 1.75, .06, '#5a7c8c', M.GLASS); b.box(wx, y - .1, .1, .07, 1.75, .05, tr); }
    if (R() < .6) b.blob(-w / 2 + .5, y - .05, .55, .28, .3, .25, pick(LEAFS), M.LEAF);
    if (R() < .4) { b.box(w / 2 - .55, y + .55, .3, .7, .45, .35, '#dfe3e4'); b.box(w / 2 - .55, y + .62, .48, .34, .3, .03, '#6f777c'); }
  }
  // mái
  if (fl === 1 || R() < .38) { b.prism(0, h, -d / 2, w + .3, 1.7, d + .9, pick(['#b9432e', '#a83c2c', '#c4553a'])); }
  else {
    b.box(0, h, -.12, w, .75, .22, wall, M.WALL); b.box(0, h + .72, -.12, w + .1, .1, .34, '#d8cfbd'); b.box(-w / 2 + .1, h, -d / 2, .2, .5, d, wall, M.WALL); b.box(w / 2 - .1, h, -d / 2, .2, .5, d, wall, M.WALL);
    if (R() < .7) { b.tube(-1, h + 1, -d * .5, 1, h + 1, -d * .5, .55, '#cfd6dc', 0, 1, 10); b.box(-.7, h, -d * .5, .1, .7, .8, '#7f868c'); b.box(.7, h, -d * .5, .1, .7, .8, '#7f868c'); }
    if (R() < .4) b.box(0, h, -d * .72, w * .5, .9, 1.2, '#7ea05a', M.LEAF);
  }
  b.pop();
  const c = Math.cos(ry), sn_ = Math.sin(ry), wx = Math.abs(c) * w / 2 + Math.abs(sn_) * d / 2, wz = Math.abs(c) * d / 2 + Math.abs(sn_) * w / 2;
  const mx = x - sn_ * d / 2, mz = z - c * d / 2; solid(mx - wx, mz - wz, mx + wx, mz + wz);
}
function rowZ(x0, x1, z, d, opt) { let x = x0; while (x < x1 - 3) { let w = Math.min(4 + R() * 2.4, x1 - x); if (x1 - x - w < 3.4) w = x1 - x; if (w > 8) w /= 2; house(x + w / 2, z, w, d, 0, opt); x += w; } }
function rowX(z0, z1, x, d, opt) { let z = z0; while (z < z1 - 3) { let w = Math.min(4 + R() * 2.4, z1 - z); if (z1 - z - w < 3.4) w = z1 - z; if (w > 8) w /= 2; house(x, z + w / 2, w, d, Math.PI / 2, opt); z += w; } }
function fence(x0, z0, x1, z1, wallC = '#e8c98a', rail = '#4f8a8c') {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 3)), ry = Math.abs(x1 - x0) > .1 ? 0 : Math.PI / 2;
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * (i + .5) / n, z = z0 + (z1 - z0) * (i + .5) / n, b = at(x, z), l = L / n; b.push(x, .15, z, ry);
    b.box(0, 0, 0, l, .75, .2, wallC, M.WALL); for (let k = 0; k < l / .3; k++) b.box(-l / 2 + .15 + k * .3, .75, 0, .05, .85, .05, rail); b.box(0, 1.5, 0, l, .07, .07, rail); b.box(-l / 2, 0, 0, .34, 1.85, .34, wallC, M.WALL); b.pop();
  }
  solid(Math.min(x0, x1) - .15, Math.min(z0, z1) - .15, Math.max(x0, x1) + .15, Math.max(z0, z1) + .15);
}
function bench(x, z, ry) { const b = at(x, z); b.push(x, .15, z, ry); b.box(0, .4, 0, 1.5, .08, .45, '#b0764a', M.WOOD); b.box(0, .5, -.22, 1.5, .4, .07, '#b0764a', M.WOOD); b.box(-.6, 0, 0, .1, .4, .4, '#666'); b.box(.6, 0, 0, .1, .4, .4, '#666'); b.pop(); post(x, z, .7); }
function flowers(x, z, w, d, c) { const b = at(x, z); b.box(x, .12, z, w + .3, .22, d + .3, '#c9beab'); b.box(x, .2, z, w, .32, d, c, M.FLOWER); solid(x - w / 2 - .15, z - d / 2 - .15, x + w / 2 + .15, z + d / 2 + .15); }

function boat(b, len, c, cabin) { // ghe có mắt
  const w = len * .24; b.poly([[-w / 2, -len * .36], [-w / 2, len * .28], [0, len * .5], [w / 2, len * .28], [w / 2, -len * .36], [0, -len * .44]], 0, .75, c, M.WOOD);
  b.poly([[-w * .38, -len * .3], [-w * .38, len * .24], [0, len * .4], [w * .38, len * .24], [w * .38, -len * .3]], .75, .78, '#5b3d28', M.WOOD);
  b.box(w * .36, .42, len * .37, .06, .24, .4, '#fff', 0, 0, -.45); b.box(w * .38, .47, len * .375, .07, .13, .16, '#111', 0, 0, -.45); b.box(0, .5, len * .44, .4, .28, .3, '#b9281e');
  if (cabin) { b.box(0, .75, -len * .1, w * .8, 1.1, len * .36, '#d9c48f', M.WOOD); b.tube(0, 1.75, -len * .29, 0, 1.75, len * .09, w * .46, '#9a7a4c', M.WOOD, 1, 8); b.box(w * .41, 1.1, -len * .1, .04, .5, len * .26, '#4b6c7c', M.GLASS); }
  else for (let i = 0; i < 9; i++) b.blob((R() - .5) * w * .6, .95 + R() * .15, -len * .22 + i * len * .055, .3, .26, .3, pick(['#e8b13a', '#6fae3f', '#d9812f']));
}
export function boatGeo(len, c, cabin) { const b = new Builder(); boat(b, len, c, cabin); return b.build(); }

/* --- địa danh --- */
function church() { // Nhà thờ chánh tòa, 32 Hùng Vương
  const x = -21, z = -39, b = at(x, z), Y = '#f0dca0', W = '#fbf4e0'; b.push(x, .15, z, Math.PI / 2);
  b.box(0, 0, -15, 15, 8, 30, Y, M.WALL); b.prism(0, 8, -15, 1, 1, 1, Y);
  b.push(0, 0, -15, Math.PI / 2); b.prism(0, 8, 0, 31, 4.4, 16.2, '#b9432e'); b.pop();
  b.box(0, 0, 1.6, 16, .5, 3.8, '#cfc4ad'); b.box(0, 0, 3.7, 14, .25, .8, '#cfc4ad');
  for (const cx of [-6.6, -4, -1.6, 1.6, 4, 6.6]) { b.cyl(cx, .5, 2.6, .46, 6.1, W, 0, .86, 10); b.box(cx, .5, 2.6, 1.15, .35, 1.15, W); b.box(cx, 6.5, 2.6, 1.15, .4, 1.15, W); }
  b.box(0, 6.9, 1.5, 15.4, 1.1, 3.6, W, M.WALL); b.box(0, 7.9, 1.6, 16, .3, 4, W);
  b.push(0, 8.2, 1.6, Math.PI / 2); b.prism(0, 0, 0, 3.8, 3.4, 15.6, W, M.WALL); b.pop();
  b.cyl(0, 9.1, 3.53, .85, .06, '#5a7c8c', M.GLASS); b.box(0, 9.2, 3.55, 1.3, 1.3, .1, '#4f7c9a', M.GLASS, 0, 0, .78);
  for (const dx of [-2.8, 0, 2.8]) { b.box(dx, .5, .06, 1.6, 3.8, .2, '#6b3f28', M.WOOD); b.dome(dx, 4.3, .06, .8, .8, .15, '#5a86a8', M.GLASS); }
  b.box(0, 11.5, 1.6, .22, 2.4, .22, W); b.box(0, 12.7, 1.6, 1.3, .22, .22, W);
  for (const sx of [-7.2, 7.2]) { b.box(sx, 8, .6, 2.6, 3, 2.6, Y, M.WALL); b.box(sx, 8.7, 1.92, 1, 1.5, .1, '#4a3a3a'); b.dome(sx, 11, .6, 1.4, 1.5, 1.4, '#b9432e', M.ROOF); b.cyl(sx, 12.4, .6, .06, .9, W); }
  b.pop(); solid(-51, -47.2, -17, -30.8);
  const t = at(-20, -26); t.push(-20, .15, -26, Math.PI / 2); // tháp chuông tách rời
  t.box(0, 0, 0, 3.2, 10, 3.2, Y, M.WALL); for (const y of [3.2, 6.6, 9.8]) t.box(0, y, 0, 3.6, .3, 3.6, W); t.box(0, 7.2, 1.55, 1.5, 2.2, .2, '#43333a'); t.dome(0, 7.7, 1.75, .45, .7, .3, '#c79a3a'); t.box(0, .1, 1.6, 1.2, 2.3, .1, '#6b3f28', M.WOOD);
  t.push(0, 10.1, 0, 0); t.cyl(0, 0, 0, 2.2, 3, '#b9432e', M.ROOF, .05, 4); t.pop(); t.box(0, 13, 0, .16, 1.3, .16, W); t.box(0, 13.6, 0, .8, .16, .16, W); t.pop(); solid(-21.8, -27.8, -18.2, -24.2);
  fence(-13.7, -57, -13.7, -43, '#f0dca0', '#7a5a3a'); fence(-13.7, -35, -13.7, -14, '#f0dca0', '#7a5a3a');
  const g = at(-13.7, -39); for (const zz of [-43, -35]) { g.box(-13.7, .15, zz, .9, 3.2, .9, Y, M.WALL); g.cyl(-13.7, 3.35, zz, .6, .7, W, 0, .05, 4); }
  g.push(-13.5, 0, -39, Math.PI / 2); g.box(0, 3.1, 0, 7.4, .9, .3, W); sign(g, 'NHÀ THỜ CHÁNH TÒA', 0, 3.15, .17, 7, .8, '#fbf4e0', '#7a4a22', '#c79a3a'); g.pop();
  const f = at(-16, -39); f.flat(-17, -43, -13, -35, .175, '#c46a4e', M.PAVER); tree(-16.5, -53, 'round', 1.1); tree(-16.5, -18, 'pink', 1);
}
function school() { // Trường Nguyễn Đình Chiểu, dãy nhà vàng ngói đỏ
  const x = -24, z = 29, b = at(x, z), Y = '#edc266', W = '#fdf3d8', L = 32; b.push(x, .15, z, Math.PI / 2);
  b.box(0, 0, -6, L, 6.6, 9, Y, M.WALL); b.box(0, 3.2, -.6, L, .22, 3, W); b.box(0, 0, -.6, L, .2, 3, '#c98a68', M.PAVER); b.prism(0, 6.6, -5, L + 1.4, 3, 13, '#b8442f');
  for (let i = 0; i <= 12; i++) { const px = -L / 2 + i * L / 12; b.box(px, .2, .7, .42, 6.4, .42, W); if (i < 12) { const m = px + L / 24; b.box(m, 2.6, .7, L / 12 - .4, .5, .3, W); b.box(m, 5.9, .7, L / 12 - .4, .7, .3, W); b.box(m, 3.42, .7, L / 12 - .4, .7, .1, '#5d8a78'); for (const y of [.3, 3.5]) { b.box(m, y, -1.45, 1.1, 2.1, .12, i % 3 ? '#4f8a7a' : '#6b4a34', M.WOOD); } } }
  b.box(0, 0, .2, 6, 9.2, 3.2, Y, M.WALL); b.box(0, 8.6, .2, 6.6, .3, 3.8, W); b.push(0, 8.9, .2, Math.PI / 2); b.prism(0, 0, 0, 3.8, 1.9, 6.6, '#b8442f'); b.pop();
  b.box(0, .2, 1.82, 2.6, 2.9, .1, '#4a3230', M.WOOD); b.cyl(0, 6.3, 1.86, .1, .1, '#fff'); b.box(0, 6.2, 1.84, 1.6, 1.6, .1, W); b.box(0, 7, 1.92, .08, .6, .06, '#222'); b.box(.2, 6.95, 1.92, .45, .08, .06, '#222');
  sign(b, 'TRƯỜNG NGUYỄN ĐÌNH CHIỂU', 0, 4, 1.86, 5.8, .9, '#b9281e', '#ffe27a', '#ffe27a'); b.pop(); solid(-34.6, 12.8, -22, 45.2);
  const y = at(-18, 29); y.flat(-22, 12.5, -13.8, 57, .17, '#c0664c', M.PAVER);
  y.cyl(-18, .15, 35, .06, 7, '#ddd'); y.box(-18, 6.1, 34.35, .04, .85, 1.25, '#d8261c'); y.box(-17.96, 6.35, 34.35, .04, .32, .36, '#ffd83c');
  // tường rào vẽ tranh
  const mural = (z0, z1, txt, kind) => {
    const l = z1 - z0, m = (z0 + z1) / 2, w = at(-13.7, m); w.push(-13.7, .15, m, Math.PI / 2); w.box(0, 0, 0, l, 1.9, .24, '#8cc4d8', M.WALL); w.box(0, 1.9, 0, l + .1, .14, .4, '#e07a3a');
    quad(w, paint(l - .4, 1.6, (c, W, H) => {
      c.fillStyle = ['#8fd0e0', '#f3b7c4', '#f6d98a'][kind]; c.fillRect(0, 0, W, H); c.fillStyle = '#6fb24a'; c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 12; i++) c.lineTo(W * i / 12, H * (.72 + .1 * Math.sin(i * 1.3 + kind))); c.lineTo(W, H); c.fill();
      if (kind === 0) { c.fillStyle = '#4a94c0'; c.fillRect(0, H * .8, W, H * .2); c.fillStyle = '#8c4a2a'; c.beginPath(); c.moveTo(W * .3, H * .74); c.lineTo(W * .7, H * .74); c.lineTo(W * .62, H * .92); c.lineTo(W * .38, H * .92); c.fill(); c.fillStyle = '#e8b13a'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(W * (.37 + i * .05), H * .7, H * .07, 0, 7); c.fill(); } }
      else if (kind === 1) { for (let i = 0; i < 7; i++) { const X = W * (.1 + i * .135), Y = H * (.5 + .18 * Math.sin(i * 2)); c.fillStyle = i % 2 ? '#d8362a' : '#fff'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(X + Math.cos(k * 1.257) * H * .1, Y + Math.sin(k * 1.257) * H * .1, H * .08, 0, 7); c.fill(); } c.fillStyle = '#ffd83c'; c.beginPath(); c.arc(X, Y, H * .06, 0, 7); c.fill(); } }
      else { for (let i = 0; i < 5; i++) { const X = W * (.12 + i * .19); c.fillStyle = '#7a5a3a'; c.fillRect(X, H * .35, W * .012, H * .5); c.fillStyle = '#3f8a3a'; for (let k = 0; k < 6; k++) { c.save(); c.translate(X, H * .35); c.rotate(k * 1.05); c.fillRect(0, -H * .03, H * .24, H * .06); c.restore(); } } c.fillStyle = '#e8622a'; c.beginPath(); c.arc(W * .9, H * .2, H * .13, 0, 7); c.fill(); }
    }), 0, .15, .125, l - .4, 1.6);
    if (txt) { w.box(0, 2.04, -.05, Math.min(l, 5), .95, .1, '#1f3f9e'); sign(w, txt, 0, 2.06, .01, Math.min(l, 5), .9, '#1f3f9e', '#ffffff', '#8fb0ff'); }
    w.pop(); solid(-13.9, z0, -13.5, z1);
  };
  mural(12, 18.5, 'HỌC TẬP SUỐT ĐỜI', 1); mural(18.5, 25, '', 0); mural(33, 39.5, 'XANH SẠCH ĐẸP\nAN TOÀN', 2); mural(39.5, 46, '', 1); mural(46, 57, 'GIỮ SẠCH DÒNG SÔNG TIỀN', 0);
  const g = at(-13.7, 29); for (const zz of [25, 33]) g.box(-13.7, .15, zz, .8, 3.6, .8, Y, M.WALL); g.push(-13.7, .15, 29, Math.PI / 2); g.box(0, 3.3, 0, 8.6, .9, .4, '#b9281e'); sign(g, 'CỔNG TRƯỜNG', 0, 3.35, .22, 8, .8, '#b9281e', '#ffe27a'); g.pop();
  tree(-17, 16, 'round', 1.2); tree(-17, 42, 'round', 1.2); tree(-17, 52, 'round', 1);
}
function market() { // Chợ Mỹ Tho, quay ra Trưng Trắc
  const x = 62, z = 32, b = at(x, z), W = '#f1e6cc'; b.push(x, .15, z, Math.PI / 2); const L = 34;
  b.box(0, 0, -14, L, 5.4, 28, W, M.WALL); b.prism(0, 5.4, -7, L + 1.5, 3.2, 15.5, '#b8452f'); b.prism(0, 5.4, -21, L + 1.5, 3.2, 15, '#a63f2d');
  for (let i = 0; i < 8; i++) { const m = -L / 2 + 2.1 + i * 4.25; if (Math.abs(m) < 2.6) continue; b.box(m, .05, .03, 3.4, 2.9, .1, '#3a2a2c'); b.box(m, 2.6, .08, 3.1, .1, .06, '#ffe3a0', M.LAMP); for (let k = 0; k < 8; k++) for (let r = 0; r < 3; r++) b.box(m - 1.4 + k * .4, .2 + r * .68, .12, .33, .34 + R() * .2, .16, pick(['#d9512f', '#e8b13a', '#6fae3f', '#8a4f8f', '#efe6d2', '#4b8fc4'])); b.box(m, 3.15, .8, 3.9, .1, 1.7, i % 2 ? '#2f7fb8' : '#c8412f', M.METAL, .2); }
  b.box(0, 0, 1, 7, 8.4, 3, '#f6ebcf', M.WALL); b.box(0, .1, 2.52, 4, 3.8, .1, '#40302f'); b.box(0, 8.2, 1, 7.6, .4, 3.6, '#c46a3a'); for (const s of [-3.1, 3.1]) b.box(s, 0, 2.6, .5, 8.3, .3, '#d9905a');
  sign(b, 'CHỢ MỸ THO', 0, 5, 2.56, 6, 1.7, '#c4231c', '#ffe27a', '#ffe27a'); b.box(0, 8.6, 1, 2.2, 2, 2, '#f6ebcf', M.WALL); b.cyl(0, 10.6, 1, 1.9, 1.3, '#b8452f', M.ROOF, .05, 4); b.box(0, 9.1, 2.02, 1.2, 1.2, .08, '#fff'); b.box(0, 9.6, 2.08, .08, .5, .05, '#222'); b.pop();
  solid(34, 15, 62.1, 49); solid(60, 28.4, 64.6, 35.6);
  for (let i = 0; i < 9; i++) { const zz = 14.5 + i * 4.3; if (zz > 27 && zz < 37) continue; fruit(66.6, zz, Math.PI / 2, i % 2 ? undefined : ['#7ea05a', '#f0e2c0', '#d9812f', '#c4353a']); }
}
function temple() { // Chùa Vĩnh Tràng
  const x = 139, z = -35, b = at(x, z), Y = '#f3d06a', W = '#fdf6e2', T = '#d98a4a'; b.push(x, .15, z, Math.PI / 2); const L = 28;
  b.box(0, 0, -7, L, .6, 16, '#cdbfa6'); b.box(0, .6, -8, L - 1, 5.6, 13, Y, M.WALL); b.box(0, 6.2, -8, L, .5, 14, W);
  for (let i = 0; i < 9; i++) { const m = -L / 2 + 1.9 + i * 3.02; b.box(m, .6, -1.2, 2.05, 3.2, .3, '#5c3f34'); b.dome(m, 3.8, -1.2, 1.02, 1.05, .16, '#4f7c9a', M.GLASS); b.box(m - 1.5, .6, -.9, .5, 5.4, .6, W); b.box(m, 5.1, -1.15, 2.6, .5, .3, i % 2 ? '#4f9a8c' : T); }
  b.box(L / 2 - .8, .6, -.9, .5, 5.4, .6, W);
  const tower = (px, w, h, c) => { b.box(px, 6.7, -3.4, w, h, w * .9, Y, M.WALL); b.box(px, 6.7 + h, -3.4, w + .7, .35, w, W); b.box(px, 7.2, -3.4 + w * .46, w * .5, h * .6, .1, '#5c3f34'); b.dome(px, 6.7 + h * .72, -3.4 + w * .46, w * .25, w * .25, .1, '#4f7c9a', M.GLASS); b.dome(px, 7 + h, -3.4, w * .55, w * .62, w * .5, c, M.ROOF); b.cyl(px, 7 + h + w * .6, -3.4, .12, 1.3, '#e8b13a', 0, .2); };
  tower(0, 4.8, 4.2, '#c4553a'); tower(-8.4, 3, 3, '#4f9a8c'); tower(8.4, 3, 3, '#4f9a8c'); tower(-12.6, 2.2, 2, '#c4553a'); tower(12.6, 2.2, 2, '#c4553a');
  sign(b, 'VĨNH TRÀNG CỔ TỰ', 0, 5.05, -.95, 5.4, .8, '#a3281e', '#ffe27a', '#ffe27a'); for (let i = 0; i < 3; i++) b.box(0, i * .2, 1.6 - i * .4, 6, .2, .5, '#d9ccb4'); b.pop(); solid(125, -49.2, 140.3, -20.8);
  // sân, cổng tam quan
  const g = at(149, z); g.flat(140, -57, 148.4, -12, .175, '#c98a68', M.PAVER); g.push(148.7, .15, z, Math.PI / 2);
  for (const [px, w, h] of [[-5.2, 3.6, 4.4], [0, 4.6, 6.2], [5.2, 3.6, 4.4]]) { g.box(px - w / 2 + .35, 0, 0, .8, h, 1.2, W, M.WALL); g.box(px + w / 2 - .35, 0, 0, .8, h, 1.2, W, M.WALL); g.box(px, h - 1.5, 0, w, 1.5, 1.2, Y, M.WALL); for (let i = 0; i < w / .55; i++) g.box(px - w / 2 + .3 + i * .55, h - 1.25, .62, .34, .34, .06, pick(['#2f7fb8', '#c8412f', '#2f9a5f', '#e8b13a'])); g.prism(0 + px, h, 0, w + .8, 1.1, 2.4, '#b8452f'); g.box(px - w / 2 - .3, h + .25, 0, .3, .7, .3, '#2f9a5f'); g.box(px + w / 2 + .3, h + .25, 0, .3, .7, .3, '#2f9a5f'); }
  g.box(0, 6.9, 0, 2.6, 1.6, 1, Y, M.WALL); g.prism(0, 8.5, 0, 3.6, 1.1, 2, '#b8452f'); sign(g, 'CHÙA VĨNH TRÀNG', 0, 4.95, .63, 3.8, .95, '#a3281e', '#ffe27a', '#ffe27a'); g.pop();
  for (const zz of [-41.9, -38, -32, -28.1]) post(148.7, zz, .6);
  fence(148.7, -57, 148.7, -42.2, '#f3d06a', '#a3502e'); fence(148.7, -27.8, 148.7, -12.5, '#f3d06a', '#a3502e');
  // tượng Phật trắng
  const s = at(143, -17); s.push(143.5, .15, -17, Math.PI / 2.6); s.cyl(0, 0, 0, 1.9, 1, '#cfc4ad', 0, .9, 10); for (let i = 0; i < 10; i++) s.blob(Math.cos(i * .628) * 1.35, 1.15, Math.sin(i * .628) * 1.35, .42, .3, .42, '#f3b7c4');
  s.cyl(0, 1.1, 0, .95, 3.6, '#f7f5ee', 0, .72, 10); s.blob(0, 4.7, 0, .85, .8, .62, '#f7f5ee', 0, true); s.tube(-.6, 4.5, .1, -.3, 3.3, .72, .2, '#eceade'); s.tube(.6, 4.5, .1, .75, 3.1, .55, .2, '#eceade'); s.blob(0, 5.9, .05, .48, .58, .48, '#f7f5ee', 0, true); s.blob(0, 6.45, -.02, .26, .22, .26, '#dcd9cc'); s.box(0, 2.2, .8, .14, 1.7, .1, '#e2dfd2'); s.pop(); post(143.5, -17, 2);
  tree(145, -52, 'pink', 1); tree(143, -26, 'round', .9); tree(136, -15, 'palm'); for (const zz of [-47, -44, -30, -23]) flowers(146.2, zz, 1.4, 1.6, pick(['#d8362a', '#e8b13a', '#e58fb0']));
}
function garden() { // Vườn hoa Lạc Hồng ven sông Tiền
  const b = at(40, 81); b.box(40, .15, 81.3, 5, .5, 4, '#b7ad9a'); b.box(40, .65, 81.3, 3.2, .8, 2.6, '#cfc6b2'); b.box(40, 1.45, 81.3, 1.7, 2.2, 1.5, '#d8cfbb', M.WALL);
  b.push(40, 3.65, 81.3, .6); const G = '#7a6a4e'; b.cyl(0, 0, 0, .45, 1.5, G, 0, .7); b.blob(0, 1.75, 0, .48, .55, .34, G); b.blob(0, 2.5, 0, .26, .3, .26, G); b.tube(.4, 2, 0, .85, 1.5, .4, .12, G); b.tube(.85, .2, .4, .85, 3, .4, .05, G); b.tube(-.4, 2, 0, -.6, 1.2, .3, .12, G); b.pop(); solid(37.4, 79.2, 42.6, 83.4);
  sign(b, 'VƯỜN HOA LẠC HỒNG', 40, .68, 83.32, 4, .5, '#8a2a20', '#ffe27a');
  const F = ['#d8362a', '#e8b13a', '#e58fb0', '#f4efe2', '#b25ac4']; for (const x of [10, 16, 22, 28, 34, 46, 52, 58, 64, 70]) { flowers(x, 81.6, 3.6, 1.5, F[Math.abs(x / 2 | 0) % 5]); if (x % 4 === 2) bench(x + 3, 83.6, Math.PI); }
  for (const x of [13, 25, 49, 61, 73]) tree(x, 80.4, 'pink', .95);
  const s = at(5, 79.5); s.push(3.5, .15, 80, .3); s.box(-1.7, 0, 0, .2, 2, .2, '#8a8f94'); s.box(1.7, 0, 0, .2, 2, .2, '#8a8f94'); s.box(0, .9, 0, 4.2, 1.3, .14, '#1f6f4a'); sign(s, 'VƯỜN HOA\nLẠC HỒNG', 0, .95, .08, 4, 1.2, '#1f6f4a', '#fff6d8', '#fff6d8'); s.pop(); post(3.5, 80, 1.6);
  for (let x = 4; x < 80; x += 2) { const r = at(x, 85.7); r.box(x, .15, 85.7, .22, 1, .22, '#e9e2d0'); r.box(x + 1, .95, 85.7, 2, .14, .16, '#e9e2d0'); r.box(x + 1, .5, 85.7, 2, .1, .1, '#e9e2d0'); }
}
function pier() { // Bến tàu du lịch
  const x = -38, b = at(x, 82); b.push(x, .15, 81.8, 0); b.box(0, 0, 0, 15, 3.4, 4, '#dfe7ea', M.WALL); b.box(0, 3.4, 0, 16.5, .3, 5.6, '#2f7fb8'); b.prism(0, 3.7, 0, 9, 1.7, 5, '#c4553a'); for (const s of [-5, -1.6, 1.6, 5]) b.box(s, .3, 2.02, 2.4, 2.1, .08, '#4f7c9a', M.GLASS); b.pop();
  b.push(x - 8.9, .15, 78.8, 0); b.box(0, 0, 0, .2, 3, .2, '#888'); b.box(0, 3, 0, 5.4, 1.4, .2, '#17609a'); sign(b, 'BẾN TÀU DU LỊCH\nMỸ THO', 0, 3.02, .12, 5.2, 1.3, '#17609a', '#ffffff', '#ffe27a'); b.pop(); post(x - 8.9, 78.8, .2); solid(x - 7.5, 79.8, x + 7.5, 83.8);
  for (const px of [-56, -20, -66]) { const q = at(px, 91); q.box(px, -.25, 91, 3, .25, 11, '#a37a4e', M.WOOD); for (const s of [-1.3, 1.3]) for (const zz of [87.5, 91.5, 96]) q.cyl(px + s, -2, zz, .14, 3, '#6b4a34', M.WOOD); q.push(px + 3.2, -1.15, 92, Math.PI); boat(q, 8, px === -20 ? '#2f7d8c' : '#a8432c', true); q.pop(); }
  for (const zz of [-1]) for (let i = 0; i < 8; i++) { const q = at(-74 + i * 9.5, 80); if (i !== 3 && i !== 4) tree(-74 + i * 9.5, 84.4 + zz, 'palm'); }
}
function bridgeRM() { // Cầu Rạch Miễu dây văng, chạy ra sông Tiền
  const X = -112, C = '#d7d9dc', b = at(X, 110), Y = 7.5; b.box(X, Y, 180, 9, .7, 200, '#aeb2b8'); b.box(X, Y + .7, 180, 8, .06, 200, '#4a4a56', M.ROAD); for (const s of [-4.4, 4.4]) b.box(X + s, Y + .7, 180, .2, .9, 200, '#e8e2d0');
  b.box(X, 0, 82, 10, Y, 3.4, '#b9bcc0', M.WALL); solid(X - 5, 80.3, X + 5, 85);
  for (const z of [112, 200]) { for (const s of [-5, 5]) { b.box(X + s, -2, z, 1.4, 14, 1.8, C); b.tube(X + s, 12, z, X, 27, z, .75, C, 0, .8, 6); } b.box(X, 5.8, z, 11, 1.3, 1.8, C); b.box(X, 26, z, 1, 5, 1.2, C); for (let i = 1; i <= 8; i++) for (const d of [-1, 1]) for (const s of [-4.4, 4.4]) b.tube(X, 30 - i * .5, z, X + s, Y + 1, z + d * i * 4.6, .05, '#e8c25a', 0, 1, 4); }
}

export function buildCity(scene, matStatic, makeMapMat) {
  const g = at(-300, 300); // mặt đất
  g.flat(-240, -230, CANAL[0], RIVER, -.02, '#54525f', M.ROAD); g.flat(CANAL[1], -230, 300, RIVER, -.02, '#54525f', M.ROAD);
  g.flat(-240, RIVER, 300, 300, -1.2, '#8f8558', M.WATER); g.flat(CANAL[0], -230, CANAL[1], RIVER, -1.2, '#7f8a58', M.WATER);
  g.box(-73.5, -1.6, RIVER, 333, 1.7, .5, '#a59a86', M.BRICK); g.box(CANAL[0], -1.6, -72, .5, 1.7, 316, '#a59a86', M.BRICK); g.box(CANAL[1], -1.6, -72, .5, 1.7, 316, '#a59a86', M.BRICK); g.box(206, -1.6, RIVER, 188, 1.7, .5, '#a59a86', M.BRICK);
  const land = (x0, z0, x1, z1, inner, ic, ins = [6, 6, 6, 6], r = 4) => {
    g.poly(roundRect(x0, z0, x1, z1, r), -.02, .13, '#b3aca6', M.PLAIN); g.poly(roundRect(x0 + .35, z0 + .35, x1 - .35, z1 - .35, r - .3), .1, .15, '#a89a92', M.WALK);
    g.flat(x0 + ins[0], z0 + ins[1], x1 - ins[2], z1 - ins[3], .162, ic, inner);
  };
  const cx = [[-236, -85.5], [-74.5, -7.5], [7.5, 74.5]], rz = [[-226, -77], [-63, -6], [6, 63.5]], IN = ['#77894a', '#a8674f', '#77894a'];
  cx.forEach(([a, b], i) => rz.forEach(([c, d], j) => land(a, c, b, d, (i + j) % 2 ? M.PAVER : M.GRASS, (i + j) % 2 ? '#b0705a' : '#6f8a42')));
  land(-236, 76.5, 85.5, RIVER - .2, M.PAVER, '#b9785e', [6, 2.6, 6, .5], 3);
  for (const [c, d] of [[-226, -77], [-63, -6], [6, RIVER - .2]]) land(85.5, c, CANAL[0] - .2, d, M.GRASS, '#6f8a42', [4.6, 4, .4, 4], 2.5);
  for (const [c, d] of [[-226, -77], [-63, -6]]) { land(CANAL[1] + .2, c, 154.5, d, M.GRASS, '#6f8a42', [1, 6, 6, 6]); land(165.5, c, 290, d, M.GRASS, '#6f8a42'); }
  land(CANAL[1] + .2, 6, 290, RIVER - .2, M.GRASS, '#5f8038', [1, 6, 6, 1]);
  // cầu qua kênh Bảo Định
  for (const [z, hh, name] of [[0, HH[1], 'CẦU QUAY'], [-70, HH[0], 'CẦU BẢO ĐỊNH']]) {
    const w = CANAL[1] - CANAL[0] + 1.6, m = (CANAL[0] + CANAL[1]) / 2, b = at(m, z); b.box(m, -.5, z, w, .5, hh * 2 + 2.4, '#8d8f98', 0); b.flat(m - w / 2, z - hh, m + w / 2, z + hh, .012, '#5a5864', M.ROAD);
    for (const s of [-1, 1]) {
      const ez = z + s * (hh + .75); b.box(m, 0, ez, w, .3, .9, '#c9c4b8'); for (let i = 0; i <= 10; i++) b.box(m - w / 2 + i * w / 10, .3, ez, .16, 1, .16, '#3f8a78'); b.box(m, 1.2, ez, w, .12, .14, '#3f8a78'); b.box(m, .75, ez, w, .08, .1, '#3f8a78'); solid(m - w / 2, ez - .3, m + w / 2, ez + .3);
      if (z === 0) for (let i = 0; i < 6; i++) { const a = i / 6, c = (i + 1) / 6, h = t => .4 + Math.sin(t * Math.PI) * 3.4; b.tube(m - w / 2 + a * w, h(a), ez, m - w / 2 + c * w, h(c), ez, .17, '#3f8a78'); b.tube(m - w / 2 + c * w, .3, ez, m - w / 2 + c * w, h(c), ez, .07, '#3f8a78'); }
      for (const e of [-1, 1]) { b.box(m + e * w / 2, 0, ez, .7, 1.9, .9, '#efe2bd', M.WALL); lampSpots.push([m + e * w / 2, ez]); b.blob(m + e * w / 2, 2.15, ez, .3, .3, .3, '#ffe2a8', M.LAMP); }
    }
    sign(b, name, m, .1, z + hh + 1.24, 5, .8, '#17609a', '#ffffff', '#ffffff');
  }
  // vạch kẻ đường
  const W = '#d9d4c6', YL = '#d9a53a', seen = new Set();
  const strip = (s, a, b, off, w, c) => { const x0 = s.a.x + s.ux * a + s.rx * (off - w / 2), z0 = s.a.z + s.uz * a + s.rz * (off - w / 2), x1 = s.a.x + s.ux * b + s.rx * (off + w / 2), z1 = s.a.z + s.uz * b + s.rz * (off + w / 2); at((x0 + x1) / 2, (z0 + z1) / 2).flat(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), .024, c, M.PLAIN); };
  const arrowR = paint(1.6, 3.4, (c, w, h) => { c.fillStyle = W; c.fillRect(w * .42, h * .3, w * .16, h * .7); c.beginPath(); c.moveTo(w * .5, 0); c.lineTo(w * .92, h * .34); c.lineTo(w * .08, h * .34); c.fill(); }, 20);
  const bikeR = paint(3, 3, (c, w, h) => { c.fillStyle = W; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${h * .42}px ${FONT}`; c.fillText('XE', w / 2, h * .27); c.fillText('MÁY', w / 2, h * .75); }, 22);
  for (const s of segs) {
    const a = s.boxA, b = s.L - s.boxB;
    if (!seen.has(s.b.id + '-' + s.a.id)) { seen.add(s.a.id + '-' + s.b.id); if (s.half > 6.6) { strip(s, a, b, -.16, .13, YL); strip(s, a, b, .16, .13, YL); } else for (let k = a; k < b - 2; k += 5) strip(s, k, k + 2.6, 0, .16, YL); }
    strip(s, a, b, s.half - .28, .13, W); for (let k = a + 2; k < b - 3; k += 6) if (s.half > 6.2) strip(s, k, k + 2.4, s.half * .52, .14, W);
    if (!s.b.edge && s.b.lit) {
      strip(s, b - .55, b - .1, s.half / 2, s.half - .5, W); // vạch dừng
      for (let o = -s.half + .6; o < s.half - .3; o += 1.05) strip(s, b + .7, b + 3.7, o + .3, .56, W); // vạch qua đường
      const q = at(s.b.x, s.b.z), ry = Math.atan2(-s.ux, -s.uz), p = (d, o) => [s.a.x + s.ux * d + s.rx * o, s.a.z + s.uz * d + s.rz * o];
      const [px, pz] = p(b - 5, s.half * .27); q.push(px, .026, pz, ry); quad(q, arrowR, 0, 0, 0, 1.5, 3, 'ground'); q.pop();
      const [mx, mz] = p(b - 5, s.half * .75); q.push(mx, .026, mz, ry); quad(q, bikeR, 0, 0, 0, 2.6, 2.8, 'ground'); q.pop();
    }
  }
  // ô kẻ vàng ở ngã tư Hùng Vương
  for (const n of [N(1, 0), N(1, 1), N(1, 2)]) { const b = at(n.x, n.z), w = n.vh - 1, h = n.hh - 1; for (let i = -6; i <= 6; i++) for (const d of [-1, 1]) { const o = i * 2, x0 = Math.max(-w, -h * d * d + o - 0), pts = []; for (let t = -h; t <= h; t += .5) { const x = o + t * d; if (Math.abs(x) <= w) pts.push([x, t]); } if (pts.length < 2) continue; const A = pts[0], B = pts[pts.length - 1]; b.box(n.x + (A[0] + B[0]) / 2, .004, n.z + (A[1] + B[1]) / 2, .13, .02, Math.hypot(B[0] - A[0], B[1] - A[1]), YL, 0, 0, Math.atan2(B[0] - A[0], B[1] - A[1])); } for (const s of [-1, 1]) { b.box(n.x + s * w, .004, n.z, .16, .02, h * 2, YL); b.box(n.x, .004, n.z + s * h, w * 2, .02, .16, YL); } }

  church(); school(); market(); temple(); garden(); pier(); bridgeRM();
  // dãy nhà
  const HT = ['HỦ TIẾU MỸ THO', '#b9281e', '#ffe27a'];
  rowZ(-68.5, -48, -12.2, 10); house(-44.5, -12.2, 7, 10, 0, { sign: HT, floors: 2, wall: '#efd9a0', awn: '#b93226' }); house(-37.8, -12.2, 6.2, 10, 0, { sign: ['CÀ PHÊ SÔNG TIỀN', '#5a3825', '#ffdf9a'], floors: 2 }); rowZ(-34.7, -25, -12.2, 10);
  rowZ(-68.5, -37, 57.3, 9); rowZ(16, 60, 57.3, 7); 
  rowZ(20, 56, -12.2, 10); rowX(-56, -13, 68.3, 11); tree(30, -38, 'round', 1.3); tree(42, -44, 'round', 1.2); tree(24, -50, 'palm'); tree(50, -34, 'palm'); rowZ(20, 52, -34, 8, { floors: 2 });
  for (let z = -56; z < -12; z += 5.5) if (Math.abs(z + 34) > 3) { bush(14.4, z, 1.3); } fence(13.8, -57, 13.8, -38, '#cfe0d8', '#5a6f8c'); fence(13.8, -31, 13.8, -13, '#cfe0d8', '#5a6f8c');
  { const b = at(18, -45); for (const [x, z] of [[17, -50], [17, -46], [17, -42], [17, -24], [17, -20]]) { table(b, x, z); umbrella(b, x, z, pick(['#c8412f', '#2f7fb8', '#e2a92c'])); post(x, z, .9); } }
  for (const [a, b] of [[-68, -14], [14, 68]]) { rowZ(a, b, -83.2, 10); rowX(-140, -95, b, 11); }
  rowZ(-140, -92, -83.2, 10); rowZ(-140, -92, -12.2, 10); rowZ(-140, -92, 57.3, 10); rowX(-138, -95, -91.7, 11); rowX(-56, -23, -91.7, 11); rowX(13, 46, -91.7, 11);
  rowZ(119, 148, -83.2, 10); rowX(-138, -95, 148.3, 11); rowZ(173, 225, -83.2, 10); rowZ(173, 225, -12.2, 10); rowZ(118, 124, -12.2, 7, { floors: 1 });
  // phía sau các dãy nhà: vườn cây
  for (const [x0, z0, x1, z1, n, k] of [[-66, -52, -54, -28, 5, 'round'], [-68, 14, -40, 44, 9, 'round'], [16, 12, 31, 48, 7, 'round'], [-140, -56, -106, -26, 12, 'palm'], [-140, 12, -106, 42, 12, 'palm'], [172, -56, 228, -28, 20, 'palm'], [118, 14, 228, 82, 54, 'palm'], [-68, -138, -28, -98, 9, 'round'], [16, -138, 52, -98, 8, 'round'], [116, -138, 134, -98, 6, 'palm'], [172, -138, 228, -98, 16, 'palm'], [-140, -138, -106, -98, 10, 'round']])
    for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0); if (!boxes.some(b => x > b.x0 - 1.5 && x < b.x1 + 1.5 && z > b.z0 - 1.5 && z < b.z1 + 1.5) && !circles.some(c => Math.hypot(c.x - x, c.z - z) < 3)) tree(x, z, k, .9 + R() * .4); }
  for (const [x0, z0, x1, z1] of [[-68, 12.2, -35, 12.2], [-68, -56.8, -52, -56.8], [14, 12.2, 33, 12.2], [118, -56.8, 148, -56.8], [172, -56.8, 226, -56.8], [172, 12.2, 226, 12.2], [118, 12.2, 150, 12.2], [-140, 12.2, -92, 12.2], [-140, -56.8, -92, -56.8], [-68.3, -56, -68.3, -24], [-68.3, 13, -68.3, 46], [171.6, -56, 171.6, -24], [13.8, 13, 13.8, 46]]) fence(x0, z0, x1, z1, pick(['#e8c98a', '#d6cfc0', '#cfe0d8', '#e6b89c']), pick(['#4f8a8c', '#7a5a3a', '#5a6f8c']));
  // nhà sàn, xuồng ở kênh
  for (const z of [-48, -28, 24, 44, 62, -100]) { const b = at(CANAL[1] + 3, z); b.push(CANAL[1] + 1, -.2, z, 0); b.box(0, 0, 0, 5, .2, 5, '#9a744a', M.WOOD); for (const s of [-2.2, 0, 2.2]) b.cyl(-2.3, -2, s, .12, 2, '#6b4a34', M.WOOD); b.box(.6, .2, 0, 3.6, 2.4, 4.2, pick(['#7fa3a8', '#c4a26a', '#9ab08a']), M.WOOD); b.push(0, 2.6, 0, 0); b.prism(.5, 0, 0, 4.6, 1.3, 5.4, '#9aa3a8', M.METAL); b.pop(); b.pop(); solid(CANAL[1] - .5, z - 2.2, CANAL[1] + 3.6, z + 2.2); for (let k = 0; k < 4; k++) tree(CANAL[1] - .8, z + 4 + k * 1.8, 'nipa'); }
  // cây, đèn đường dọc phố: dải sát lề 0.4 - 1.7 m
  for (const s of segs) {
    const kind = s.name === 'Hùng Vương' ? 'tall' : s.name === '30 Tháng 4' ? 'palm' : 'round', o = s.half + 1.05, big = s.name === 'Hùng Vương';
    if (s.b.edge && s.a.edge) continue;
    for (let k = s.boxA + 5, i = 0; k < s.L - s.boxB - 4; k += big ? 9.5 : 12, i++) {
      const x = s.a.x + s.ux * k + s.rx * o, z = s.a.z + s.uz * k + s.rz * o;
      if (x > CANAL[0] - 3 && x < CANAL[1] + 3) continue; if (z < 0 && z > -9 && x < -46 && x > -64) continue; // chừa bãi xe
      if (x < WEST + 4 || x > EAST - 4 || z < NORTH + 4) continue;
      const near = s.rx + s.rz > 0; // phía gần camera: thưa cây hơn để thấy đường
      const w = big ? 3.4 : 1.2, L2 = big ? 3.4 : 1.2, gx = Math.abs(s.ux) > .5; at(x, z).flat(x - (gx ? L2 : .62), z - (gx ? .62 : w), x + (gx ? L2 : .62), z + (gx ? .62 : w), .168, '#678a3e', M.GRASS);
      if (i % 3 === 1) lamp(x, z, -s.rx, -s.rz);
      else if (!near || i % 3 === 0) { tree(x, z, kind, kind === 'round' ? .8 : .95); if (big && i % 3 === 2) bush(x - s.ux * 2, z - s.uz * 2, .9); }
      else bush(x, z, 1);
    }
  }
  // xe đẩy và sạp
  cart(12.6, -22, Math.PI / 2, 'BÁNH MÌ'); cart(12.6, 24, Math.PI / 2, 'NƯỚC MÍA', '#3f9a4a'); cart(-12.5, 21, Math.PI / 2, 'CÁ VIÊN'); cart(20, 78.9, 0, 'BÁNH GIÁ', '#d08a2a'); cart(55, 78.9, 0, 'KẸO DỪA', '#2f9a5f'); cart(-12.4, -47, Math.PI / 2, 'XÔI', '#7a3f8c'); cart(151.8, -46, Math.PI / 2, 'NHANG ĐÈN'); cart(-27, -10.6, 0, 'CHÈ', '#e58fb0');
  fruit(151.9, -22, Math.PI / 2); fruit(168.5, -30, Math.PI / 2); fruit(168.5, -24, Math.PI / 2, ['#7ea05a', '#7ea05a', '#b9a24a', '#8a4f8f']); fruit(89.5, 20, Math.PI / 2); fruit(89.5, 26, Math.PI / 2); fruit(89.5, 38, Math.PI / 2); fruit(89.5, -30, Math.PI / 2);
  { const b = at(-44, -10); for (const x of [-47, -45, -43]) { table(b, x, -10.9); post(x, -10.9, .85); } sign(b, 'VÚ SỮA LÒ RÈN', 168.4, 1, -27, 2, .5, '#5f3f7a', '#fff'); b.push(168.8, .15, -27, Math.PI / 2); b.box(0, 0, 0, .1, 1.6, .1, '#888'); b.box(0, 1.6, 0, 2.6, .7, .1, '#5f3f7a'); sign(b, 'VÚ SỮA LÒ RÈN', 0, 1.62, .07, 2.5, .64, '#5f3f7a', '#fff', '#d9b8f0'); b.pop(); }
  // biển tên đường
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { if (i === 3 && j === 2) continue; const x = VX[i] - VH[i] - 2.4, z = HZ[j] - HH[j] - 2.4, b = at(x, z); b.cyl(x, .1, z, .05, 3, '#aaa'); sign(b, HN[j].toUpperCase(), x, 2.75, z + .06, 2.2, .46, '#17439a', '#fff', '#fff'); b.push(x + .06, 0, z, Math.PI / 2); sign(b, VN[i].toUpperCase(), 0, 2.2, 0, 2.4, .46, '#17439a', '#fff', '#fff'); b.pop(); }

  for (const b of chunks.values()) { if (!b.p.length) continue; const m = new THREE.Mesh(b.build(), matStatic); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = tex.magFilter = THREE.LinearFilter;
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(sn, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2));
  const sm = new THREE.Mesh(sg, makeMapMat(tex)); sm.receiveShadow = true; scene.add(sm);
}

// Điểm giao nhận: sát lề phải, trong lòng đường
const P = (name, x, z, kind) => ({ name, x, z, kind });
export const PICK = [P('Hủ tiếu Mỹ Tho', -44, -7.6, 'food'), P('Chợ Mỹ Tho', 73, 32, 'goods'), P('Vú sữa Lò Rèn', 167, -27, 'goods'), P('Bánh giá Lạc Hồng', 20, 77.6, 'food'), P('Bánh mì Hùng Vương', 9.2, -22, 'food'), P('Nước mía cổng trường', 9.2, 24, 'food')];
export const DROP = [P('Nhà thờ Chánh Tòa', -9, -39), P('Trường Nguyễn Đình Chiểu', -9, 29), P('Chùa Vĩnh Tràng', 153, -35), P('Vườn hoa Lạc Hồng', 40, 77.6), P('Bến tàu du lịch', -38, 77.6), P('Chân cầu Rạch Miễu', -104, 77.6), P('Chợ Mỹ Tho', 73, 45), P('Nhà cô Út, đường Ấp Bắc', 40, -78.2), P('Nhà chú Tư, đường Lê Lợi', -86.6, -40), P('Tiệm vàng đường 30 Tháng 4', -52, 62.2), P('Vườn dừa Đinh Bộ Lĩnh', 135, 7.4), P('Nhà má Sáu bên kênh', 86.8, -34)];
export const RIDE = [P('khách ở Bến tàu du lịch', -46, 77.6), P('học sinh Trường Nguyễn Đình Chiểu', -9, 33), P('khách ở Chùa Vĩnh Tràng', 153, -31), P('cô khách ở Chợ Mỹ Tho', 73, 20)];
