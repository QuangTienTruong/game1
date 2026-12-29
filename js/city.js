// Phố xá Mỹ Tho: đặt nhà cửa, cây cối, công trình theo mạng đường thật rồi dựng hình theo từng ô quanh người chơi.
import * as THREE from '../vendor/three.module.min.js';
import { Builder, M, rng } from './geo.js';
import { D, S, BOUNDS, nodes, segs, pos, locate, kind, addBox, addPost, findNode, samples } from './net.js';

let cur, R = rng(1); // khối đang dựng và bộ số ngẫu nhiên của nó
const at = () => cur, pick = a => a[Math.floor(R() * a.length)];

/* ---------- biển hiệu ---------- */
const AT = 2048, cv = document.createElement('canvas'); cv.width = cv.height = AT;
const cx = cv.getContext('2d'); let ax = 2, ay = 2, ah = 0;
const cache = new Map(); let tex;
function paint(w, h, draw, ppm = 34, k = '') {
  if (k && cache.has(k)) return cache.get(k); if (tex) tex.needsUpdate = true;
  const W = Math.ceil(w * ppm), H = Math.ceil(h * ppm);
  if (ax + W + 4 > AT) { ax = 2; ay += ah + 4; ah = 0; }
  const r = [ax, ay, W, H]; ah = Math.max(ah, H); ax += W + 4;
  cx.save(); cx.beginPath(); cx.rect(...r); cx.clip(); cx.translate(ax - W - 4, ay); draw(cx, W, H); cx.restore();
  if (k) cache.set(k, r); return r;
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
  const u0 = r[0] / AT, u1 = (r[0] + r[2]) / AT, v1 = 1 - r[1] / AT, v0 = 1 - (r[1] + r[3]) / AT, v = new THREE.Vector3(); if (!b.sp) { b.sp = []; b.sn = []; b.su = []; }
  const pt = mode === 'wall' ? [[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0]] : [[-w / 2, 0, h / 2], [w / 2, 0, h / 2], [w / 2, 0, -h / 2], [-w / 2, 0, -h / 2]];
  const uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], nn = mode === 'wall' ? [0, 0, 1] : [0, 1, 0];
  for (const i of [0, 1, 2, 0, 2, 3]) {
    v.set(x + pt[i][0], y + pt[i][1], z + pt[i][2]).applyMatrix4(b.mat); b.sp.push(v.x, v.y, v.z);
    v.set(...nn).transformDirection(b.mat); b.sn.push(v.x, v.y, v.z); b.su.push(...uv[i]);
  }
}
const sign = (b, txt, x, y, z, w, h, bg, fg, border) => quad(b, paint(w, h, textSign(txt, bg, fg, border), 34, [txt, w.toFixed(1), h.toFixed(1), bg].join('|')), x, y, z, w, h);


/* ---------- đồ lẻ ---------- */
const TRUNK = '#7b5a48', LEAFS = ['#5f8f35', '#4f8238', '#6f9a3c', '#47763a'];
function tree(x, z, kind = 'round', s = 1) {
  const b = at(x, z);
  if (kind === 'tall') { // sao, dầu: thân cao thẳng
    b.cyl(x, .1, z, .42 * s, 9.5 * s, '#6d5146', M.BARK, .72, 9); b.cyl(x, .1, z, .62 * s, .7, '#5c443b', M.BARK, .7, 9);
    for (let i = 0; i < 15; i++) { const a = i * 2.4 + R(), d = (.3 + R() * 1.9), r = .75 + R() * .45; b.blob(x + Math.cos(a) * d * s, (9.2 + R() * 3.2 - d * .3) * s, z + Math.sin(a) * d * s, r * s, r * .8 * s, r * s, pick(LEAFS), M.LEAF); }
  } else if (kind === 'palm') { // dừa
    const lx = (R() - .5) * 1.6, lz = (R() - .5) * 1.6, h = 6.5 * s + R() * 1.6;
    b.tube(x, 0, z, x + lx * .4, h * .55, z + lz * .4, .22, '#8a7058', M.BARK, .85); b.tube(x + lx * .4, h * .55, z + lz * .4, x + lx, h, z + lz, .18, '#8a7058', M.BARK, .8);
    for (let i = 0; i < 11; i++) { // tàu lá rủ xuống, bản rộng
      const c = i % 2 ? '#5b9438' : '#77ab42'; b.push(x + lx, h, z + lz, i / 11 * 6.283 + R() * .3); const up = i % 3 ? .35 : .75; let py = 0, pz = 0;
      for (let k = 0; k < 4; k++) { const p = up - k * .55, L = .78, ny = py + Math.sin(p) * L, nz = pz + Math.cos(p) * L; b.box(0, (py + ny) / 2 - .03, (pz + nz) / 2, [.42, .74, .66, .3][k], .06, L + .08, c, M.LEAF, -p); py = ny; pz = nz; }
      b.pop();
    }
    for (let i = 0; i < 4; i++) b.blob(x + lx + Math.cos(i * 1.6) * .26, h - .2, z + lz + Math.sin(i * 1.6) * .26, .17, .2, .17, '#9a8a3a');
  } else if (kind === 'nipa') { // dừa nước
    for (let i = 0; i < 8; i++) { const a = R() * 6.283, d = .5 + R() * .7; b.tube(x, -1, z, x + Math.cos(a) * d, 2 + R() * 1.6, z + Math.sin(a) * d, .13, pick(LEAFS), M.LEAF, .3, 4); }
  } else {
    const pink = kind === 'pink', h = (pink ? 2.6 : 2.4) * s;
    b.cyl(x, .1, z, .24 * s, h, TRUNK, M.BARK, .7, 7);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + R(); b.tube(x, h * .7, z, x + Math.cos(a) * 1.1 * s, h + .9 * s, z + Math.sin(a) * 1.1 * s, .13 * s, TRUNK, M.BARK, .6, 5); }
    for (let i = 0; i < 14; i++) { const a = i * 2.4 + R() * .5, d = (i / 14 * 1.5 + .2) * s, r = .52 + R() * .34; b.blob(x + Math.cos(a) * d, h + (1.9 - d * .45 / s + R() * .6 - .3) * s, z + Math.sin(a) * d, r * s, r * .82 * s, r * s, pink ? pick(['#e58fb0', '#f0a9c2', '#d9779e']) : pick(LEAFS), M.LEAF); }
  }
}
function bush(x, z, s = 1, c) { const b = at(x, z); for (let i = 0; i < 4; i++) b.blob(x + (R() - .5) * s, .35 * s, z + (R() - .5) * s, .5 * s, .42 * s, .5 * s, c || pick(LEAFS), M.LEAF); }
function lamp(x, z, dx, dz) {
  const b = at(x, z); b.cyl(x, .1, z, .13, .5, '#7f828c', 0, .8); b.cyl(x, .5, z, .075, 5.4, '#9a9da8', 0, .7);
  b.tube(x, 5.8, z, x + dx * .8, 6.6, z + dz * .8, .05, '#9a9da8'); b.tube(x + dx * .8, 6.6, z + dz * .8, x + dx * 2, 6.7, z + dz * 2, .05, '#9a9da8');
  b.box(x + dx * 2.2, 6.6, z + dz * 2.2, dx ? .9 : .32, .14, dz ? .9 : .32, '#c9ccd4'); b.box(x + dx * 2.2, 6.52, z + dz * 2.2, dx ? .7 : .22, .08, dz ? .7 : .22, '#ffe2a8', M.LAMP); lampSpots.push([x + dx * 2.2, z + dz * 2.2]);
}
function umbrella(b, x, z, c1, y = 2.2, r = 1.35) { b.cyl(x, .15, z, .04, y, '#ddd'); b.cyl(x, y, z, r, .5, c1, M.PLAIN, .06, 8); }
function stool(b, x, z, c) { b.box(x, .15, z, .3, .3, .3, c); }
function table(b, x, z) { b.box(x, .5, z, .8, .06, .8, '#b9c0c8', 0); b.cyl(x, .15, z, .05, .36, '#888'); const c = pick(['#d8412f', '#2f6fc4', '#e2a92c']); stool(b, x + .65, z, c); stool(b, x - .65, z, c); stool(b, x, z + .65, c); b.cyl(x, .56, z, .13, .09, '#f4efe2', 0, 1.2); }
function cart(x, z, ry, txt, bg = '#c8412f') { // xe bán hàng rong có biển
  const b = at(x, z); b.push(x, .15, z, ry);
  b.box(0, .4, 0, 1.7, .6, .85, '#c3c9d0', 0); b.box(0, 1, 0, 1.6, .55, .75, '#8fb0bd', M.GLASS); b.box(0, 1.55, 0, 1.8, .08, .95, '#dfe3e8');
  for (let i = 0; i < 5; i++) b.box(-.6 + i * .3, 1.02, .2, .22, .2, .3, pick(['#e8b13a', '#d9512f', '#6fae3f', '#f0e2c0']));
  b.tyre(-.55, .28, .4, .24, '#222'); b.tyre(.55, .28, .4, .24, '#222'); b.cyl(.6, 1.6, 0, .035, 1.1, '#ccc'); b.cyl(0, 2.35, 0, 1.4, .42, bg, 0, .06, 8);
  sign(b, txt, 0, .48, .44, 1.6, .46, bg, '#fff6d8'); b.pop();
}
function fruit(x, z, ry, cols = ['#8a4f8f', '#d9512f', '#e8b13a', '#6fae3f']) { // sạp trái cây
  const b = at(x, z); b.push(x, .15, z, ry); b.box(0, 0, 0, 2.4, .5, 1.1, '#8d6b48', M.WOOD);
  for (let i = 0; i < 4; i++) { b.box(-.88 + i * .59, .5, 0, .54, .1, 1, '#c69a63', M.WOOD); for (let k = 0; k < 7; k++) b.blob(-.88 + i * .59 + (R() - .5) * .36, .68 + (k > 4 ? .13 : 0), (R() - .5) * .75, .12, .12, .12, cols[i]); }
  b.pop(); umbrella(b, x - .2, z - .3, pick(['#d8412f', '#2f7fc4', '#2f9a5f', '#e2a92c']), 2.3, 1.6);
}

function bench(x, z, ry) { const b = at(x, z); b.push(x, .15, z, ry); b.box(0, .4, 0, 1.5, .08, .45, '#b0764a', M.WOOD); b.box(0, .5, -.22, 1.5, .4, .07, '#b0764a', M.WOOD); b.box(-.6, 0, 0, .1, .4, .4, '#666'); b.box(.6, 0, 0, .1, .4, .4, '#666'); b.pop(); }
function flowers(x, z, w, d, c) { const b = at(x, z); b.box(x, .12, z, w + .3, .22, d + .3, '#c9beab'); b.box(x, .2, z, w, .32, d, c, M.FLOWER); }

function boat(b, len, c, cabin) { // ghe có mắt
  const w = len * .24; b.poly([[-w / 2, -len * .36], [-w / 2, len * .28], [0, len * .5], [w / 2, len * .28], [w / 2, -len * .36], [0, -len * .44]], 0, .75, c, M.WOOD);
  b.poly([[-w * .38, -len * .3], [-w * .38, len * .24], [0, len * .4], [w * .38, len * .24], [w * .38, -len * .3]], .75, .78, '#5b3d28', M.WOOD);
  b.box(w * .36, .42, len * .37, .06, .24, .4, '#fff', 0, 0, -.45); b.box(w * .38, .47, len * .375, .07, .13, .16, '#111', 0, 0, -.45); b.box(0, .5, len * .44, .4, .28, .3, '#b9281e');
  if (cabin) { b.box(0, .75, -len * .1, w * .8, 1.1, len * .36, '#d9c48f', M.WOOD); b.tube(0, 1.75, -len * .29, 0, 1.75, len * .09, w * .46, '#9a7a4c', M.WOOD, 1, 8); b.box(w * .41, 1.1, -len * .1, .04, .5, len * .26, '#4b6c7c', M.GLASS); }
  else for (let i = 0; i < 9; i++) b.blob((R() - .5) * w * .6, .95 + R() * .15, -len * .22 + i * len * .055, .3, .26, .3, pick(['#e8b13a', '#6fae3f', '#d9812f']));
}
export function boatGeo(len, c, cabin) { const b = new Builder(); boat(b, len, c, cabin); return b.build(); }

const WALLS = ['#e9d9a8', '#d9e0d0', '#e7c3a5', '#bcd0d6', '#efe6d2', '#d9b98a', '#c9d7b5', '#e3b7a6', '#f0dfb4'];
const SHOPS = [['PHỞ KHÔ', '#b93226', '#ffe9b0'], ['CÀ PHÊ VÕNG', '#5a3825', '#ffdf9a'], ['TIỆM VÀNG', '#c4231c', '#ffd23c'], ['NHÀ THUỐC', '#1f8a4c', '#ffffff'], ['SỬA XE', '#1d4e9e', '#ffffff'], ['TẠP HÓA', '#e0a21c', '#7a1712'], ['BÁNH MÌ', '#d8512a', '#fff3c4'],
  ['TRÀ SỮA', '#e58fb0', '#5a1d38'], ['CƠM TẤM', '#2f7d4a', '#fff0b8'], ['ĐIỆN THOẠI', '#174a8c', '#ffffff'], ['TIỆM TÓC', '#7a3f8c', '#ffffff'], ['CHÈ BƯỞI', '#7ba83a', '#ffffff'], ['VẢI SỢI', '#8c2f4a', '#ffe9c4'], ['QUÁN NHẬU', '#17607a', '#ffe27a'], ['NHÀ SÁCH', '#23608c', '#ffffff'], ['BÁNH BÈO', '#b85c2a', '#fff0d0'], ['XE ĐẠP', '#3a6b3a', '#ffffff'], ['GIÀY DÉP', '#a13a2a', '#ffffff']];

// nhà mặt tiền: gốc ở giữa chân mặt tiền, quay về +z sau khi xoay ry
function house(x, z, w, d, ry, o = {}) {
  const b = at(x, z), wall = o.wall || pick(WALLS), fl = o.floors || (R() < .3 ? 1 : R() < .75 ? 2 : 3), h0 = 3.3, h = h0 + (fl - 1) * 3, s = o.sign || pick(SHOPS);
  b.push(x, .15, z, ry); b.box(0, 0, -d / 2, w - .06, h, d, wall, M.WALL);
  if (o.plain) { // nhà trong hẻm: cửa sổ, cửa gỗ, giàn cây
    for (let f = 0; f < fl; f++) for (const s of w > 5.6 ? [-1, 1] : [1]) { b.box(s * w * .27, .8 + f * 3.1, .03, 1.25, 1.3, .08, '#f3ead2'); b.box(s * w * .27, .9 + f * 3.1, .07, 1.05, 1.1, .05, '#5a7c8c', M.GLASS); }
    b.box(w > 5.6 ? 0 : -w * .22, 0, .04, 1.1, 2.2, .1, pick(['#6b4a34', '#4f8a7a', '#8c4a34']), M.WOOD); b.box(0, 2.5, .6, w * .8, .08, 1.3, pick(['#8b97a0', '#a63f2d', '#4a7f9c']), M.METAL, .18);
    b.prism(0, h, -d / 2, w + .5, 1.7, d + 1, pick(['#b9432e', '#a83c2c', '#8b97a0', '#c4553a']), M.ROOF); b.pop(); return;
  }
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
}

function church(b) { // Nhà thờ chánh tòa Mỹ Tho
  const Y = '#f0dca0', W = '#fbf4e0'; b.push(0, 0, -9, 0);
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
  b.pop(); 
  const t = b; t.push(13, 0, -7, 0); // tháp chuông tách rời
  t.box(0, 0, 0, 3.2, 10, 3.2, Y, M.WALL); for (const y of [3.2, 6.6, 9.8]) t.box(0, y, 0, 3.6, .3, 3.6, W); t.box(0, 7.2, 1.55, 1.5, 2.2, .2, '#43333a'); t.dome(0, 7.7, 1.75, .45, .7, .3, '#c79a3a'); t.box(0, .1, 1.6, 1.2, 2.3, .1, '#6b3f28', M.WOOD);
  t.push(0, 10.1, 0, 0); t.cyl(0, 0, 0, 2.2, 3, '#b9432e', M.ROOF, .05, 4); t.pop(); t.box(0, 13, 0, .16, 1.3, .16, W); t.box(0, 13.6, 0, .8, .16, .16, W); t.pop(); }

/* ---------- công trình: gốc ở giữa ranh đất phía đường, mặt tiền nhìn về +z ---------- */
const flag = (b, x, z, h = 7) => { b.cyl(x, 0, z, .06, h, '#ddd'); b.rbox(x + .62, h - .95, z, 1.2, .8, .05, .02, '#d8261c'); b.blob(x + .62, h - .55, z + .04, .17, .17, .02, '#ffd83c'); };
function yard(b, w, d, c = '#c0664c', m = M.PAVER) { b.flat(-w / 2, -d, w / 2, 0, .02, c, m); }
function rail(b, x0, x1, z, wallC, railC) { const L = x1 - x0, n = Math.max(1, Math.round(L / 3)); for (let i = 0; i < n; i++) { const l = L / n, x = x0 + l * (i + .5); b.box(x, 0, z, l, .7, .2, wallC, M.WALL); for (let k = 0; k < l / .34; k++) b.box(x - l / 2 + .15 + k * .34, .7, z, .05, .85, .05, railC); b.box(x, 1.48, z, l, .07, .07, railC); b.rbox(x - l / 2, 0, z, .36, 1.9, .36, .08, wallC, M.WALL); } }
function gate(b, w, txt, c = '#b9281e', wallC = '#edc266') { for (const s of [-1, 1]) b.rbox(s * w / 2, 0, -.1, .85, 3.7, .85, .12, wallC, M.WALL); b.box(0, 3.3, -.1, w + .8, .95, .4, c); sign(b, txt, 0, 3.36, .13, w, .84, c, '#fff6d8'); }
function mural(b, x, l, kd) {
  b.box(x, 0, 0, l, 1.9, .24, '#8cc4d8', M.WALL); b.box(x, 1.9, 0, l + .1, .14, .4, '#e07a3a');
  quad(b, paint(6, 1.6, (c, W, H) => {
    c.fillStyle = ['#8fd0e0', '#f3b7c4', '#f6d98a'][kd]; c.fillRect(0, 0, W, H); c.fillStyle = '#6fb24a'; c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 12; i++) c.lineTo(W * i / 12, H * (.72 + .1 * Math.sin(i * 1.3 + kd))); c.lineTo(W, H); c.fill();
    if (kd === 0) { c.fillStyle = '#4a94c0'; c.fillRect(0, H * .8, W, H * .2); c.fillStyle = '#8c4a2a'; c.beginPath(); c.moveTo(W * .3, H * .74); c.lineTo(W * .7, H * .74); c.lineTo(W * .62, H * .92); c.lineTo(W * .38, H * .92); c.fill(); c.fillStyle = '#e8b13a'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(W * (.37 + i * .05), H * .7, H * .07, 0, 7); c.fill(); } }
    else if (kd === 1) for (let i = 0; i < 7; i++) { const X = W * (.1 + i * .135), Y = H * (.5 + .18 * Math.sin(i * 2)); c.fillStyle = i % 2 ? '#d8362a' : '#fff'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(X + Math.cos(k * 1.257) * H * .1, Y + Math.sin(k * 1.257) * H * .1, H * .08, 0, 7); c.fill(); } c.fillStyle = '#ffd83c'; c.beginPath(); c.arc(X, Y, H * .06, 0, 7); c.fill(); }
    else { for (let i = 0; i < 5; i++) { const X = W * (.12 + i * .19); c.fillStyle = '#7a5a3a'; c.fillRect(X, H * .35, W * .012, H * .5); c.fillStyle = '#3f8a3a'; for (let k = 0; k < 6; k++) { c.save(); c.translate(X, H * .35); c.rotate(k * 1.05); c.fillRect(0, -H * .03, H * .24, H * .06); c.restore(); } } c.fillStyle = '#e8622a'; c.beginPath(); c.arc(W * .9, H * .2, H * .13, 0, 7); c.fill(); }
  }, 34, 'mural' + kd), x, .15, .125, l - .3, 1.6);
}
function windows(b, x0, x1, y0, fl, z, c = '#5a7c8c', fr = '#fdf3d8') { const n = Math.max(2, Math.round((x1 - x0) / 2.3)), w = (x1 - x0) / n; for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) { const x = x0 + w * (i + .5), y = y0 + f * 3; b.box(x, y, z, w * .66, 1.6, .08, fr); b.box(x, y + .08, z + .03, w * .56, 1.44, .08, c, M.GLASS); } }

const MODEL = {
  church(b, it) { yard(b, it.w, it.d, '#6f8a42', M.GRASS); b.flat(-4, -9, 4, 0, .03, '#c46a4e', M.PAVER); church(b); rail(b, -it.w / 2, -4, 0, '#f0dca0', '#7a5a3a'); rail(b, 4, it.w / 2, 0, '#f0dca0', '#7a5a3a'); gate(b, 7.4, 'NHÀ THỜ CHÁNH TÒA', '#7a4a22', '#fbf4e0'); tree(-14, -4, 'pink'); tree(-12, -14, 'round', 1.1); tree(14, -16, 'round', 1.1); },
  school(b, it) { // dãy lớp học có hành lang, sân gạch, tường vẽ tranh
    const L = it.w - 6, Y = it.wall || '#edc266', W = '#fdf3d8', fl = it.fl || 2; yard(b, it.w, it.d); b.push(0, 0, -it.d + 12);
    b.box(0, 0, -6, L, fl * 3.3, 9, Y, M.WALL); b.box(0, 0, -.6, L, .2, 3, '#c98a68', M.PAVER); b.prism(0, fl * 3.3, -5, L + 1.4, 2.8, 13, it.roof || '#b8442f'); const n = Math.round(L / 2.7);
    for (let f = 1; f < fl; f++) b.box(0, f * 3.3 - .1, -.6, L, .22, 3, W);
    for (let i = 0; i <= n; i++) { const px = -L / 2 + i * L / n; b.box(px, .2, .7, .4, fl * 3.3 - .2, .4, W); if (i < n) { const m = px + L / n / 2; for (let f = 0; f < fl; f++) { b.box(m, f * 3.3 + 2.7, .7, L / n - .4, .5, .3, W); if (f) b.box(m, f * 3.3 + .15, .7, L / n - .4, .7, .1, '#5d8a78'); b.box(m, f * 3.3 + .25, -1.45, 1.1, 2.1, .12, i % 3 ? '#4f8a7a' : '#6b4a34', M.WOOD); } } }
    const H = fl * 3.3; b.box(0, 0, .2, 6.4, H + 2.6, 3.2, Y, M.WALL); b.box(0, H + 2, .2, 7, .3, 3.8, W); b.push(0, H + 2.3, .2, Math.PI / 2); b.prism(0, 0, 0, 3.8, 1.9, 7, it.roof || '#b8442f'); b.pop(); b.box(0, .2, 1.82, 2.6, 2.8, .1, '#4a3230', M.WOOD); sign(b, it.name.toUpperCase(), 0, H - 1.5, 1.86, 6, 1, '#b9281e', '#ffe27a', '#ffe27a'); b.box(0, H + .1, 1.84, 1.6, 1.6, .1, W); b.box(0, H + .9, 1.92, .08, .6, .06, '#222'); b.box(.2, H + .85, 1.92, .45, .08, .06, '#222'); b.pop();
    flag(b, 3, -5); const s = (it.w / 2 - 4.2), k = Math.max(1, Math.round(s / 6)); for (let i = 0; i < k; i++) { mural(b, -4.2 - s / k * (i + .5), s / k, i % 3); mural(b, 4.2 + s / k * (i + .5), s / k, (i + 1) % 3); } gate(b, 8, it.name.replace(/^Trường (THPT|THCS|Tiểu học)/, 'Trường').toUpperCase()); for (const x of [-it.w / 2 + 4, it.w / 2 - 4]) tree(x, -6, 'round', 1.1); if (it.w > 34) tree(-9, -5, 'pink');
  },
  hospital(b, it) { // khối nhà trắng nhiều tầng, sảnh cấp cứu, xe cứu thương
    const W = '#f1f3ee', G = it.c || '#3f9a8c', L = it.w - 6, fl = it.fl || 4, d = it.d - 13; yard(b, it.w, it.d, '#a9a6a4', M.PAVER); b.push(0, 0, -12); b.box(0, 0, -d / 2, L, fl * 3, d, W, M.WALL); for (let f = 0; f < fl; f++) b.box(0, f * 3 + 2.7, .05, L + .2, .3, .3, G); windows(b, -L / 2 + .6, -3.6, 3.75, fl - 1, .02, '#5a8ca4', '#dfe6e4'); windows(b, 3.6, L / 2 - .6, 3.75, fl - 1, .02, '#5a8ca4', '#dfe6e4');
    b.push(L / 2, 0, -d / 2, Math.PI / 2); windows(b, -d / 2 + .6, d / 2 - .6, .75, fl, .02, '#5a8ca4', '#dfe6e4'); b.pop(); b.box(0, 0, .5, 6.6, fl * 3 + 1.6, 1.4, G, M.WALL); b.box(0, .1, 1.22, 5, 2.6, .1, '#4a7c94', M.GLASS); b.box(0, 3, 3, 9, .35, 5, W); for (const s of [-4, 4]) b.cyl(s, 0, 5, .18, 3, '#cdd2da');
    b.box(0, fl * 3 - 1.2, 1.24, .7, 2.2, .1, '#fff', M.LAMP); b.box(0, fl * 3 - .45, 1.24, 2.2, .7, .1, '#fff', M.LAMP); sign(b, it.name.toUpperCase(), 0, 3.4, 5.52, 8.4, 1.3, '#ffffff', '#1f6f64', '#3f9a8c'); sign(b, 'CẤP CỨU', L / 2 - 3.4, 2.5, .22, 4, .8, '#c8321f', '#ffffff'); b.box(L / 2 - 3.4, 0, .1, 3.6, 2.3, .1, '#4a7c94', M.GLASS);
    b.box(-L / 4, fl * 3, -d / 2, L * .3, 1.6, d * .4, '#dfe3e0', M.WALL); b.tube(L / 4 - 1, fl * 3 + .8, -d / 2, L / 4 + 1, fl * 3 + .8, -d / 2, .6, '#cfd6dc', 0, 1, 10); b.pop();
    b.push(it.w / 2 - 5.5, 0, -6, .3); b.rbox(0, .3, 0, 1.9, 1.7, 4.4, .25, '#f7f7f4'); b.rbox(0, 1, 1.75, 1.7, .8, .95, .15, '#3a5668'); b.box(0, .9, 0, 1.94, .2, 4.2, '#c8321f'); b.rbox(0, 1.98, .8, 1, .2, .3, .08, '#3f7fe0', M.LAMP); for (const s of [-1, 1]) for (const z of [-1.3, 1.3]) b.tube(s * .8, .36, z, s * 1, .36, z, .36, '#17161b', 0, 1, 12); b.pop();
    rail(b, -it.w / 2, -5, 0, '#e4e6e0', G); rail(b, 5, it.w / 2, 0, '#e4e6e0', G); flag(b, -7, -4); tree(-it.w / 2 + 3, -5, 'round'); tree(-it.w / 2 + 8, -6, 'pink', .9);
  },
  market(b, it) { const W = '#f1e6cc', L = it.w - 1, d = it.d - 7; yard(b, it.w, it.d, '#b8a894', M.PAVER); b.push(0, 0, -5.5);
    b.box(0, 0, -d / 2, L, 5.4, d, W, M.WALL); b.prism(0, 5.4, -d * .25, L + 1.5, 3, d * .55, '#b8452f'); b.prism(0, 5.4, -d * .75, L + 1.5, 3, d * .52, '#a63f2d'); const n = Math.round(L / 4.2);
    for (let i = 0; i < n; i++) { const m = -L / 2 + L / n * (i + .5); if (Math.abs(m) < 3) continue; b.box(m, .05, .03, 3.4, 2.9, .1, '#3a2a2c'); b.box(m, 2.6, .08, 3.1, .1, .06, '#ffe3a0', M.LAMP); for (let k = 0; k < 7; k++) for (let r = 0; r < 3; r++) b.rbox(m - 1.4 + k * .45, .2 + r * .68, .14, .36, .34 + R() * .2, .2, .07, pick(['#d9512f', '#e8b13a', '#6fae3f', '#8a4f8f', '#efe6d2', '#4b8fc4'])); b.box(m, 3.15, .8, L / n - .3, .1, 1.7, i % 2 ? '#2f7fb8' : '#c8412f', M.METAL, .2); }
    b.box(0, 0, 1, 7, 8.4, 3, '#f6ebcf', M.WALL); b.box(0, .1, 2.52, 4, 3.8, .1, '#40302f'); b.box(0, 8.2, 1, 7.6, .4, 3.6, '#c46a3a'); for (const s of [-3.1, 3.1]) b.box(s, 0, 2.6, .5, 8.3, .3, '#d9905a'); sign(b, it.name.toUpperCase(), 0, 5, 2.56, 6, 1.7, '#c4231c', '#ffe27a', '#ffe27a'); b.box(0, 8.6, 1, 2.2, 2, 2, '#f6ebcf', M.WALL); b.cyl(0, 10.6, 1, 1.9, 1.3, '#b8452f', M.ROOF, .05, 4); b.box(0, 9.1, 2.02, 1.2, 1.2, .08, '#fff'); b.box(0, 9.6, 2.08, .08, .5, .05, '#222'); b.pop();
    for (let x = -L / 2 + 1.6; x < L / 2 - 1; x += 3.6) if (Math.abs(x) > 4.2) fruit(x, -1, 0, R() < .5 ? undefined : ['#7ea05a', '#f0e2c0', '#d9812f', '#c4353a']); },
  temple(b, it) { // Chùa Vĩnh Tràng
    const Y = '#f3d06a', W = '#fdf6e2', T = '#d98a4a', L = 28; yard(b, it.w, it.d, '#c98a68', M.PAVER); b.push(0, 0, -10); b.box(0, 0, -7, L, .6, 16, '#cdbfa6'); b.box(0, .6, -8, L - 1, 5.6, 13, Y, M.WALL); b.box(0, 6.2, -8, L, .5, 14, W);
    for (let i = 0; i < 9; i++) { const m = -L / 2 + 1.9 + i * 3.02; b.box(m, .6, -1.2, 2.05, 3.2, .3, '#5c3f34'); b.dome(m, 3.8, -1.2, 1.02, 1.05, .16, '#4f7c9a', M.GLASS); b.cyl(m - 1.5, .6, -.9, .3, 5.4, W, 0, .9, 10); b.box(m, 5.1, -1.15, 2.6, .5, .3, i % 2 ? '#4f9a8c' : T); } b.cyl(L / 2 - .8, .6, -.9, .3, 5.4, W, 0, .9, 10);
    const tw = (px, w, h, c) => { b.box(px, 6.7, -3.4, w, h, w * .9, Y, M.WALL); b.box(px, 6.7 + h, -3.4, w + .7, .35, w, W); b.box(px, 7.2, -3.4 + w * .46, w * .5, h * .6, .1, '#5c3f34'); b.dome(px, 6.7 + h * .72, -3.4 + w * .46, w * .25, w * .25, .1, '#4f7c9a', M.GLASS); b.dome(px, 7 + h, -3.4, w * .55, w * .62, w * .5, c, M.ROOF); b.cyl(px, 7 + h + w * .6, -3.4, .12, 1.3, '#e8b13a', 0, .2); }; tw(0, 4.8, 4.2, '#c4553a'); tw(-8.4, 3, 3, '#4f9a8c'); tw(8.4, 3, 3, '#4f9a8c'); tw(-12.6, 2.2, 2, '#c4553a'); tw(12.6, 2.2, 2, '#c4553a');
    b.prism(0, 6.7, -10.5, L + .6, 2.6, 9.6, '#b8452f'); sign(b, 'VĨNH TRÀNG CỔ TỰ', 0, 5.05, -.95, 5.4, .8, '#a3281e', '#ffe27a', '#ffe27a'); for (let i = 0; i < 3; i++) b.box(0, i * .2, 1.6 - i * .4, 6, .2, .5, '#d9ccb4'); b.pop(); threeGate(b, 'CHÙA VĨNH TRÀNG'); rail(b, -it.w / 2, -7.2, 0, '#f3d06a', '#a3502e'); rail(b, 7.2, it.w / 2, 0, '#f3d06a', '#a3502e'); buddha(b, it.w / 2 - 4.5, -6); tree(-13, -5, 'pink'); tree(-it.w / 2 + 2, -14, 'palm'); for (const x of [-10, -7.5]) flowers(x, -2.4, 1.6, 1.4, pick(['#d8362a', '#e8b13a'])); },
  pagoda(b, it) { const Y = pick(['#f0cf74', '#e8b98a', '#f3dba0']), L = it.w - 5; yard(b, it.w, it.d, '#c98a68', M.PAVER); b.push(0, 0, -8); b.box(0, 0, -5, L, .5, 11, '#cdbfa6'); b.box(0, .5, -5, L - 1.4, 3.6, 8.6, Y, M.WALL); b.prism(0, 4.1, -5, L + 1, 2.2, 12, '#b8452f'); b.box(0, 5.4, -5, L * .5, 1.6, 4, Y, M.WALL); b.prism(0, 7, -5, L * .62, 1.7, 6.4, '#a63f2d'); for (const s of [-1, 1]) { b.limb(s * (L / 2 + .3), 4.2, .9, s * (L / 2 + .9), 4.9, 1.4, .14, .07, '#2f9a5f'); b.limb(s * L * .31, 7, -1.9, s * (L * .31 + .5), 7.6, -1.5, .12, .06, '#2f9a5f'); } for (let i = 0; i < 5; i++) { const x = -L / 2 + 1.4 + i * (L - 2.8) / 4; b.cyl(x, .5, .1, .2, 3.6, '#a3281e', 0, 1, 10); if (i < 4) b.box(x + (L - 2.8) / 8, .5, -.66, 1.5, 2.6, .12, '#5c3f34'); } sign(b, it.name.toUpperCase(), 0, 3.05, .35, Math.min(5, L * .7), .8, '#a3281e', '#ffe27a', '#ffe27a'); b.pop(); threeGate(b, it.name.toUpperCase(), .72); rail(b, -it.w / 2, -5.4, 0, '#f3d06a', '#a3502e'); rail(b, 5.4, it.w / 2, 0, '#f3d06a', '#a3502e'); tree(-it.w / 2 + 2.5, -4, 'pink', .9); b.cyl(3, 0, -4, .5, .9, '#8a7a4a', 0, 1.2, 12); },
  mall(b, it) { const L = it.w - 2, d = it.d - 8, H = it.h || 13, C = it.c || '#c8321f'; yard(b, it.w, it.d, '#b9b2ac', M.PAVER); b.push(0, 0, -7); b.box(0, 0, -d / 2, L, H, d, '#e9e6df', M.WALL); b.box(-L * .2, 0, .12, L * .56, H - 2, .3, '#4f7f9c', M.GLASS); for (let i = 0; i <= 8; i++) b.box(-L * .48 + i * L * .07, 0, .3, .12, H - 2, .12, '#dfe3e8'); for (let f = 1; f < 4; f++) b.box(-L * .2, f * (H - 2) / 4, .3, L * .56, .16, .12, '#dfe3e8'); b.box(L * .3, 0, .2, L * .34, H + 1.6, .6, C, M.WALL); sign(b, it.name.toUpperCase(), L * .3, H - 3.4, .53, L * .31, 3.2, C, '#ffffff'); b.box(0, 3, 1.4, L * .94, .3, 3, '#cdd2da'); b.box(-L * .2, .05, .4, 6, 2.6, .12, '#26384a', M.GLASS); b.box(0, 2.9, 1.4, L * .9, .1, 2.6, '#ffe3a0', M.LAMP); b.push(L / 2, 0, -d / 2, Math.PI / 2); quad(b, paint(4, 5, (c, W, H) => { c.fillStyle = '#ffd24a'; c.fillRect(0, 0, W, H); c.fillStyle = '#c8321f'; c.font = `800 ${H * .2}px ${FONT}`; c.textAlign = 'center'; c.fillText('GIẢM', W / 2, H * .42); c.fillText('50%', W / 2, H * .7); }, 30, 'ad'), 0, 5, .06, 6, 7); b.pop(); b.box(-L * .25, H, -d / 2, L * .3, 1.8, d * .3, '#cfd3d6', M.METAL); b.pop(); for (let x = -L / 2 + 2; x < L / 2; x += 6) { flowers(x, -1.3, 2.4, 1, pick(['#d8362a', '#e8b13a', '#e58fb0'])); } flag(b, L * .44, -2.4, 8); },
  office(b, it) { const Y = it.wall || '#efe0b0', L = it.w - 5, fl = it.fl || 3, d = it.d - 10; yard(b, it.w, it.d, '#b8a090', M.PAVER); b.push(0, 0, -9); b.box(0, 0, -d / 2, L, fl * 3.1, d, Y, M.WALL); windows(b, -L / 2 + .5, -3, .9, fl, .02); windows(b, 3, L / 2 - .5, .9, fl, .02); b.push(L / 2, 0, -d / 2, Math.PI / 2); windows(b, -d / 2 + .5, d / 2 - .5, .9, fl, .02); b.pop(); b.box(0, 0, .5, 6, fl * 3.1 + .8, 1.8, '#fbf3dc', M.WALL); for (const s of [-2.4, -.9, .9, 2.4]) b.cyl(s, 0, 2, .26, 6, '#fdf6e2', 0, .9, 12); b.box(0, 6, 1.4, 6.4, .7, 2.2, '#fdf6e2'); b.box(0, .1, 1.45, 2.4, 2.8, .1, '#5c3f34', M.WOOD); sign(b, it.name.toUpperCase(), 0, 6.75, 1.45, 5.7, 1.3, it.c || '#a3281e', '#ffe27a', '#ffe27a'); b.prism(0, fl * 3.1, -d / 2, L + 1, 2, d + 1, '#b8452f'); b.pop(); rail(b, -it.w / 2, -3.6, 0, Y, '#5a6f8c'); rail(b, 3.6, it.w / 2, 0, Y, '#5a6f8c'); flag(b, -2, -4, 8); tree(-it.w / 2 + 3, -4, 'round', .9); tree(it.w / 2 - 3, -4, 'pink', .9); },
  bus(b, it) { yard(b, it.w, it.d, '#6a6872', M.ROAD); b.push(0, 0, -it.d + 10); b.box(0, 0, -4, it.w - 4, 5, 8, '#dfe7ea', M.WALL); windows(b, -it.w / 2 + 3, it.w / 2 - 3, .8, 1, .02); b.box(0, 4.4, 2.6, it.w - 2, .4, 6, '#2f7fb8'); for (let x = -it.w / 2 + 3; x < it.w / 2; x += 6) b.cyl(x, 0, 5, .2, 4.4, '#cdd2da', 0, 1, 10); sign(b, it.name.toUpperCase(), 0, 4.9, 3, 10, 1.6, '#17609a', '#ffffff', '#ffe27a'); b.box(0, 4.8, 2.9, 10.2, 1.8, .16, '#17609a'); b.pop(); for (let i = 0; i < 3; i++) { b.push(-9 + i * 7, 0, -6.5, .5); b.rbox(0, .4, 0, 2.3, 2.6, 8, .3, ['#e2a92c', '#c8412f', '#2f9a5f'][i]); b.box(0, 1.6, 0, 2.34, .9, 7.2, '#33475a'); b.box(0, 1.5, 3.98, 2, 1.2, .1, '#33475a'); for (const s of [-1, 1]) for (const z of [-2.6, 2.6]) b.tube(s * 1, .5, z, s * 1.2, .5, z, .5, '#17161b', 0, 1, 12); b.pop(); } },
  plaza(b, it) { // Quảng trường Hùng Vương: nền đá, cột cờ, tượng đài, đài phun nước
    const { w, d } = it; b.flat(-w / 2, -d, w / 2, 0, .02, '#c9beae', M.PAVER); for (let r = 0; r < 3; r++) { b.flat(-w / 2 + 3 + r * 5, -d + 4 + r * 4, w / 2 - 3 - r * 5, -d + 5 + r * 4, .04, '#b9684e', M.PAVER); }
    for (const s of [-1, 1]) { b.flat(s < 0 ? -w / 2 + 2 : w * .22, -d * .55, s < 0 ? -w * .22 : w / 2 - 2, -3, .05, '#6f9a42', M.GRASS); for (let i = 0; i < 4; i++) flowers(s * (w * .36), -5 - i * 4.5, w * .2, 1.6, ['#d8362a', '#e8b13a', '#e58fb0', '#f4efe2'][i]); }
    b.push(0, 0, -d * .74); for (let i = 0; i < 4; i++) b.box(0, i * .35, 0, 16 - i * 2, .35, 9 - i * 1.6, i % 2 ? '#d8cdb8' : '#cbbfa8'); b.rbox(0, 1.4, 0, 6, 3.6, 2.4, .2, '#b7a88c'); const G = '#8a7550'; b.lathe(0, 5, 0, [[.95, 0], [.8, 1.2], [.62, 2.2], [.75, 3], [.5, 3.5], [.2, 3.7]], 1, .8, G); b.blob(0, 9.1, .05, .42, .5, .42, G, 0, true); b.limb(-.7, 8, 0, -1, 6.4, .4, .22, .18, G); b.limb(.7, 8, 0, 1.4, 8.6, .8, .22, .16, G); for (const s of [-1, 1]) for (let i = 1; i < 5; i++) { b.cyl(s * (4 + i * 1.6), 0, -1, .07, 8.5 - i * .5, '#ddd'); b.rbox(s * (4 + i * 1.6) + .5, 7.4 - i * .5, -1, .95, .7, .05, .02, i % 2 ? '#d8261c' : '#ffd24a'); } b.pop();
    b.push(0, 0, -d * .3); b.cyl(0, 0, 0, 6, .5, '#cfc4b0', 0, 1, 28); b.cyl(0, .42, 0, 5.4, .1, '#6fa8b8', M.WATER, 1, 28); for (let i = 0; i < 10; i++) { const a = i * .628; b.limb(Math.cos(a) * 4, .5, Math.sin(a) * 4, Math.cos(a) * 2, 2.6, Math.sin(a) * 2, .09, .05, '#d6eef4'); } b.limb(0, .5, 0, 0, 4.6, 0, .22, .1, '#d6eef4'); b.pop(); b.rbox(-w * .3, 0, -.9, 9, 1.6, .7, .1, '#b7a88c'); sign(b, 'QUẢNG TRƯỜNG HÙNG VƯƠNG', -w * .3, .3, -.53, 8.4, 1, '#8a2a20', '#ffe27a'); for (const x of [-w / 2 + 1.5, w / 2 - 1.5]) for (let z = -4; z > -d + 2; z -= 7) tree(x, z, 'palm', .85); },
  garden(b, it) { // Vườn hoa Lạc Hồng và công viên ven nước
    const { w, d } = it, F = ['#d8362a', '#e8b13a', '#e58fb0', '#f4efe2', '#b25ac4']; b.flat(-w / 2, -d, w / 2, 0, .02, '#b9785e', M.PAVER); b.push(0, 0, -d / 2); b.cyl(0, 0, 0, 2.6, .5, '#b7ad9a', 0, 1, 20); b.cyl(0, .5, 0, 1.7, .8, '#cfc6b2', 0, 1, 18);
    if (it.statue) { b.rbox(0, 1.3, 0, 1.7, 2.2, 1.5, .15, '#d8cfbb', M.WALL); const G = '#7a6a4e'; b.push(0, 3.5, 0, .3); b.lathe(0, 0, 0, [[.5, 0], [.4, 1], [.45, 1.6], [.3, 2], [.1, 2.1]], 1, .8, G); b.blob(0, 2.4, 0, .27, .3, .27, G, 0, true); b.dome(0, 2.5, 0, .3, .22, .3, G); b.limb(.4, 1.7, 0, .85, 1.3, .4, .13, .1, G); b.limb(.85, .1, .4, .85, 3, .4, .05, .04, G); b.limb(-.4, 1.7, 0, -.6, 1, .3, .13, .1, G); b.pop(); } else for (let i = 0; i < 8; i++) { const a = i * .785; b.limb(Math.cos(a) * 1.4, 1.2, Math.sin(a) * 1.4, Math.cos(a) * .5, 2.6, Math.sin(a) * .5, .07, .04, '#d6eef4'); } b.pop();
    for (let x = 5; x < w / 2 - 2; x += 5.4) for (const s of [-1, 1]) { flowers(s * x, -d * .5, 3.6, Math.min(2, d * .3), F[Math.floor(x + (s > 0 ? 2 : 0)) % 5]); if (x + 3 < w / 2) { tree(s * (x + 2.7), -d * .35, 'pink', .85); bench(s * (x + 2.7), -d * .8, Math.PI); } } b.push(-3.6, 0, -.9); b.box(-1.7, 0, 0, .2, 2, .2, '#8a8f94'); b.box(1.7, 0, 0, .2, 2, .2, '#8a8f94'); b.box(0, .9, 0, 4.2, 1.3, .14, '#1f6f4a'); sign(b, it.name.toUpperCase(), 0, .95, .08, 4, 1.2, '#1f6f4a', '#fff6d8', '#fff6d8'); b.pop(); },
  pier(b, it) { b.flat(-it.w / 2, -it.d, it.w / 2, 0, .02, '#b9785e', M.PAVER); b.push(0, 0, -it.d + 3); b.box(0, 0, 0, 13, 3.4, 4, '#dfe7ea', M.WALL); b.box(0, 3.4, 0, 14.5, .3, 5.6, '#2f7fb8'); b.prism(0, 3.7, 0, 9, 1.7, 5, '#c4553a'); for (const s of [-4.6, -1.5, 1.5, 4.6]) b.box(s, .3, 2.02, 2.2, 2.1, .08, '#4f7c9a', M.GLASS); b.box(0, 3.7, 2.7, 9, 1.5, .16, '#17609a'); sign(b, 'BẾN TÀU DU LỊCH MỸ THO', 0, 3.75, 2.8, 8.8, 1.4, '#17609a', '#ffffff', '#ffe27a'); b.pop(); },
  house(b, it) { b.pop(); house(it.x, it.z, it.w, it.d, it.ry, it.o || {}); b.push(0, 0, 0); },
};
function threeGate(b, txt, k = 1) { const Y = '#f3d06a', W = '#fdf6e2'; for (const [px, w, h] of [[-5.2 * k, 3.6 * k, 4.4 * k], [0, 4.6 * k, 6.2 * k], [5.2 * k, 3.6 * k, 4.4 * k]]) { b.rbox(px - w / 2 + .35, 0, 0, .8 * k, h, 1.1, .1, W, M.WALL); b.rbox(px + w / 2 - .35, 0, 0, .8 * k, h, 1.1, .1, W, M.WALL); b.box(px, h - 1.4, 0, w, 1.4, 1.1, Y, M.WALL); for (let i = 0; i < w / .55 - .5; i++) b.box(px - w / 2 + .3 + i * .55, h - 1.2, .57, .34, .3, .06, pick(['#2f7fb8', '#c8412f', '#2f9a5f', '#e8b13a'])); b.prism(px, h, 0, w + .8, 1.1 * k, 2.4 * k, '#b8452f'); for (const s of [-1, 1]) b.limb(px + s * w / 2, h + .1, 0, px + s * (w / 2 + .5), h + .6, 0, .12, .05, '#2f9a5f'); } sign(b, txt, 0, 4.85 * k, .63, 3.8 * k, .95 * k, '#a3281e', '#ffe27a', '#ffe27a'); }
function buddha(s, x, z) { const C = '#f7f5ee'; s.push(x, 0, z, .3); s.cyl(0, 0, 0, 1.9, 1, '#cfc4ad', 0, .9, 16); for (let i = 0; i < 10; i++) s.blob(Math.cos(i * .628) * 1.35, 1.15, Math.sin(i * .628) * 1.35, .42, .3, .42, '#f3b7c4'); s.lathe(0, 1.1, 0, [[1, 0], [.9, 1.4], [.78, 2.6], [.82, 3.4], [.55, 4], [.25, 4.3]], 1, .8, C); s.limb(-.65, 4.4, .1, -.3, 3.2, .72, .24, .18, '#efede2'); s.limb(.65, 4.4, .1, .6, 3.1, .6, .24, .18, '#efede2'); s.blob(0, 5.85, .05, .48, .56, .48, C, 0, true); s.blob(0, 6.4, -.02, .27, .22, .27, '#dcd9cc', 0, true); s.pop(); }

/* ---------- danh sách công trình: tọa độ thật (mét, gốc ở trung tâm), lấy từ OpenStreetMap / Overture ---------- */
const L_ = (t, name, x, z, w, d, o = {}) => ({ t, name, rx: x, rz: z, w, d, ...o });
export const LANDMARKS = [
  L_('church', 'Nhà thờ Chánh Tòa', 500, -822, 30, 41, { tag: 'sight' }), L_('temple', 'Chùa Vĩnh Tràng', 1483, -969, 36, 30, { tag: 'sight' }), L_('market', 'Chợ Mỹ Tho', 855, -358, 34, 30, { tag: 'market' }), L_('plaza', 'Quảng trường Hùng Vương', 658, -3000, 44, 46, { tag: 'sight' }),
  L_('school', 'Trường THPT Nguyễn Đình Chiểu', 600, -560, 44, 32, { tag: 'school', fl: 3 }), L_('school', 'Trường THCS Xuân Diệu', 384, -510, 32, 24, { tag: 'school', wall: '#e8d5a0' }), L_('school', 'Trường THCS Lê Ngọc Hân', 400, -620, 32, 24, { tag: 'school', wall: '#f0c98a' }), L_('school', 'Trường Tiểu học Nguyễn Trãi', 435, -880, 28, 23, { tag: 'school', wall: '#cfe0c0', roof: '#4a7f9c' }), L_('school', 'Trường Tiểu học Thủ Khoa Huân', 238, -520, 26, 22, { tag: 'school', wall: '#f3dba0' }), L_('school', 'Trường Tiểu học Lê Quý Đôn', -8, -734, 24, 22, { tag: 'school', wall: '#e8b98a' }), L_('school', 'Trường Tiểu học Nguyễn Huệ', -460, -350, 28, 22, { tag: 'school', wall: '#cfe0d8' }), L_('school', 'Trường THPT Trần Hưng Đạo', -356, -324, 28, 23, { tag: 'school', wall: '#f0c98a' }), L_('school', 'Trường Tiểu học Thiên Hộ Dương', -520, -1320, 28, 22, { tag: 'school', wall: '#f3dba0' }), L_('school', 'Trường THCS Học Lạc', 2100, -60, 30, 24, { tag: 'school' }), L_('school', 'Trường Tiểu học Đinh Bộ Lĩnh', 2025, 34, 26, 22, { tag: 'school', wall: '#cfe0c0' }), L_('school', 'Đại học Tiền Giang', -249, -1290, 46, 34, { tag: 'school', fl: 4, wall: '#e6e2d4', roof: '#2f6f9c' }),
  L_('hospital', 'Bệnh viện Phụ sản Tiền Giang', 516, -310, 30, 28, { tag: 'hospital', c: '#c76a9c' }), L_('hospital', 'Bệnh viện Đa khoa Tiền Giang', 550, -130, 42, 32, { tag: 'hospital', fl: 5 }), L_('hospital', 'Bệnh viện Y học cổ truyền', 606, -280, 24, 24, { tag: 'hospital', c: '#a8742f', fl: 3 }), L_('hospital', 'Bệnh viện Mắt Tiền Giang', 572, -948, 24, 24, { tag: 'hospital', c: '#2f7fb8', fl: 3 }), L_('hospital', 'Trung tâm Y tế Mỹ Tho', 461, -1172, 26, 24, { tag: 'hospital', fl: 3 }), L_('hospital', 'Bệnh viện Anh Đức', 663, -188, 20, 22, { tag: 'hospital', fl: 4, c: '#4a7fc4' }), L_('hospital', 'Bệnh viện Tâm Minh Đức', -1979, -1948, 32, 28, { tag: 'hospital', c: '#3f8a5a' }), L_('hospital', 'Bệnh viện Quân y 120', -2240, -123, 36, 30, { tag: 'hospital', c: '#5a7a3a' }),
  L_('mall', 'Vincom Plaza', 420, -414, 34, 30, { tag: 'shop', h: 14 }), L_('mall', 'GO! Mỹ Tho', -2050, -530, 42, 36, { tag: 'shop', c: '#d8321f', h: 11 }), L_('mall', 'Co.opmart Mỹ Tho', -1350, -2115, 36, 30, { tag: 'shop', c: '#1f5f9c', h: 11 }), L_('bus', 'Bến xe Tiền Giang', -1501, -2148, 36, 30, { tag: 'hotel' }),
  L_('office', 'Bảo tàng Tiền Giang', 650, -1000, 30, 26, { tag: 'sight', wall: '#f0cf8a' }), L_('office', 'Thư viện Tiền Giang', -62, 104, 24, 22, { tag: 'office', fl: 2 }), L_('office', 'Bưu điện Mỹ Tho', 160, 60, 26, 22, { tag: 'post', c: '#e0a21c', wall: '#f3e2b0' }), L_('office', 'Trung tâm Hành chính', 600, -2650, 42, 32, { tag: 'office', fl: 5, wall: '#e6e2d4' }), L_('office', 'Cung Thiếu nhi', 380, -340, 28, 24, { tag: 'sight', wall: '#9fd0dc', c: '#e07a3a', fl: 2 }), L_('office', 'Tòa án Tiền Giang', 770, -124, 22, 22, { tag: 'office' }), L_('office', 'Điện lực Tiền Giang', 1400, -246, 24, 22, { tag: 'repair', wall: '#cfd8e0', c: '#1f4f9c' }), L_('office', 'Đài PT-TH Tiền Giang', -170, 180, 26, 24, { tag: 'office', fl: 4, wall: '#d8dce0', c: '#1f5f9c' }), L_('office', 'Nhà thi đấu đa môn', -1186, -287, 34, 30, { tag: 'sight', fl: 3, wall: '#e8d5a0' }), L_('office', 'Khách sạn Mekong Mỹ Tho', -100, 30, 28, 24, { tag: 'hotel', fl: 6, wall: '#f0dcb0' }), L_('office', 'Khách sạn Sông Tiền', 837, -74, 18, 20, { tag: 'hotel', fl: 5, wall: '#e8c9a0' }), L_('office', 'Công an phường Mỹ Tho', 700, -300, 18, 20, { tag: 'office', fl: 2, wall: '#f3d98a', c: '#2f6f3a' }), L_('office', 'Tòa Giám mục', 534, -915, 22, 22, { tag: 'office', fl: 2 }),
  L_('pagoda', 'Chùa Bửu Lâm', 1251, -739, 20, 22, { tag: 'sight' }), L_('pagoda', 'Chùa Ông', 880, -611, 16, 20, { tag: 'sight' }), L_('pagoda', 'Chùa Phổ Đức', -201, -1130, 20, 22, { tag: 'sight' }), L_('pagoda', 'Chùa Trường Quang', -878, 300, 18, 20, { tag: 'sight' }), L_('pagoda', 'Chùa Thiên Phước', 1642, -141, 18, 20, { tag: 'sight' }), L_('pagoda', 'Tịnh xá Ngọc Tường', -555, -341, 20, 22, { tag: 'sight' }), L_('pagoda', 'Chùa Phật Ân', 587, -680, 18, 20, { tag: 'sight' }),
  L_('market', 'Chợ Thạnh Trị', -43, -1010, 28, 24, { tag: 'market' }), L_('market', 'Chợ Cũ', 1707, -310, 26, 24, { tag: 'market' }), L_('market', 'Chợ Hàng Bông', 800, -520, 24, 22, { tag: 'market' }), L_('market', 'Chợ đêm Phường 6', -1210, -500, 28, 24, { tag: 'market' }),
  L_('garden', 'Vườn hoa Lạc Hồng', 775, 185, 38, 10, { tag: 'sight', statue: true, low: true }), L_('pier', 'Bến tàu du lịch', 475, 190, 22, 11, { tag: 'hotel', low: true }), L_('garden', 'Công viên Giếng Nước', 150, -300, 26, 5, { tag: 'sight', low: true }), L_('garden', 'Công viên Vĩnh Tràng', 1440, -850, 30, 14, { tag: 'sight' }), L_('garden', 'Công viên Tết Mậu Thân', -10, -500, 24, 5, { tag: 'sight', low: true }),
  ...[[236, -900], [214, -587], [458, -1561], [-527, -1443], [717, -139], [1643, -158]].map(([x, z], i) => L_('house', ['Hủ tiếu Mỹ Tho', 'Hủ tiếu sa tế', 'Hủ tiếu Dì Tư', 'Hủ tiếu Ấp Bắc', 'Hủ tiếu Lê Lợi', 'Hủ tiếu Tư Lùn'][i], x, z, 7, 9, { tag: 'food', sg: ['#b9281e', '#ffe27a'] })), ...[[300, -300, 'Bánh giá chợ Giồng'], [470, -40, 'Bánh mì Hùng Vương'], [1200, -140, 'Chè bưởi Cầu Quay'], [-880, -1050, 'Cơm tấm Lý Thường Kiệt'], [560, -1900, 'Bánh bèo Hùng Vương']].map(([x, z, n]) => L_('house', n, x, z, 6.5, 9, { tag: 'food', sg: ['#d08a2a', '#fff3c4'] })), ...[[-1300, -2060, 'Vú sữa Lò Rèn'], [1480, -700, 'Trái cây Chợ Gạo']].map(([x, z, n]) => L_('house', n, x, z, 7, 9, { tag: 'market', sg: ['#5f3f7a', '#fff'] })), ...[[-900, -760, 'Điện nước Út Hiền'], [720, -900, 'Điện nước Ba Tâm'], [-2100, -1200, 'Điện nước Phú Thịnh']].map(([x, z, n]) => L_('house', n, x, z, 7, 9, { tag: 'repair', sg: ['#1d4e9e', '#fff'] })), L_('house', 'Bưu cục Đạo Thạnh', 540, -2000, 8, 9, { tag: 'post', sg: ['#e0a21c', '#7a1712'] }), L_('house', 'Bưu cục Nguyễn Trung Trực', 1090, -1700, 8, 9, { tag: 'post', sg: ['#e0a21c', '#7a1712'] }),
  ...[['cô Út', -1700, 330], ['chú Tư', -1900, -900], ['má Sáu', 1300, -620], ['anh Ba', -600, 200], ['dì Bảy', 1080, -2000], ['cô Năm', 250, -1600], ['ông Hai', -1100, -1750], ['chị Tám', 1950, -400], ['thím Chín', -400, -600], ['cậu Mười', 850, -1000]].map(([n, x, z]) => L_('house', 'Nhà ' + n, x, z, 6.5, 9, { tag: 'home', sg: ['#2f7d4a', '#fff0b8'] })),
];

/* ---------- đặt chỗ ---------- */
const low_ = it => it.low || it.t === 'garden';
export const CH = 48; const chunks = new Map(); const ckey = (x, z) => Math.floor(x / CH) + ',' + Math.floor(z / CH);
function put(it) { const k = ckey(it.x, it.z); if (!chunks.has(k)) chunks.set(k, []); chunks.get(k).push(it); }
const OW = BOUNDS[2] - BOUNDS[0] + 1, occ = new Uint8Array(OW * (BOUNDS[3] - BOUNDS[1] + 1));
const oi = (x, z) => { const i = Math.floor(x - BOUNDS[0]), j = Math.floor(z - BOUNDS[1]); return i < 0 || j < 0 || i >= OW ? -1 : j * OW + i; };
function eachIn(x, z, w, d, ry, f, m = 0) { const c = Math.cos(ry), s = Math.sin(ry), nx = Math.ceil((w + m) / 1), nz = Math.ceil((d + m) / 1); for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const u = (i / nx - .5) * (w + m), v = (j / nz - .5) * (d + m); if (f(x + u * c + v * s, z - u * s + v * c) === false) return false; } return true; }
const free = (x, z, w, d, ry, soft) => eachIn(x, z, w - .3, d - .3, ry, (a, b) => { const k = kind(a, b), i = oi(a, b); return i >= 0 && !occ[i] && (k === 0 || (!!soft && k === 3)); });
const take = (x, z, w, d, ry, m = 0) => eachIn(x, z, w, d, ry, (a, b) => { const i = oi(a, b); if (i >= 0) occ[i] = 1; }, m);
const urban = (x, z) => { const X = x / S, Z = z / S; if (Z > -1250 && X > -700 && X < 1800) return 1; if (Z > -2300 && X < 0 && X > -2300) return .75; if (X > 300 && X < 1150) return .7; return .35; };
export const lampSpots = [], spots = [], labels = [], piers = [], NOPLANT = [];

// bãi xe công nghệ trước quán hủ tiếu trên đường Hùng Vương, bên phía camera nhìn thấy mặt tiền
export const depot = (() => { let b = null, bd = 1e9; for (const m of samples) { const g = m.g; if (g.name !== 'Hùng Vương' || m.s < g.boxA + 40 || m.s > g.L - g.boxB - 22) continue; const q = pos(g, m.s, 0, {}); if (-q.rx - q.rz < .3) continue; const d = Math.hypot(m.x - 470 * S, m.z + 700 * S); if (d < bd) { bd = d; b = { g, s0: m.s, s1: m.s + 9 }; } } return b; })();
export function planCity() {
  const Q = rng(1879), q = {}; { const f = LANDMARKS.find(l => l.tag === 'food'), e = pos(depot.g, depot.s0 + 4.5, depot.g.half + 10, {}); f.rx = e.x / S; f.rz = e.z / S; LANDMARKS.splice(LANDMARKS.indexOf(f), 1); LANDMARKS.unshift(f); }
  if (depot) for (let s = depot.s0 - 4; s < depot.s1 + 4; s += 1) NOPLANT.push(pos(depot.g, s, depot.g.half + 1, {}));
  for (const n of nodes) if (n.round) take(n.x, n.z, n.round.r * 2, n.round.r * 2, 0, 1);
  // 1. công trình
  for (const it of LANDMARKS) {
    const X = it.rx * S, Z = it.rz * S; let best = null, bs = 1e9; const low = it.low;
    for (const m of samples) {
      const dd = Math.hypot(m.x - X, m.z - Z); if (dd > 95) continue; const g = m.g; if (m.s < g.cutA + 2 || m.s > g.L - g.cutB - 2) continue;
      pos(g, m.s, 0, q); const side = (X - q.x) * q.rx + (Z - q.z) * q.rz, fx = -q.rx, fz = -q.rz, vis = fx + fz > .2; const fr = g.half + (low ? 5 : 5.9);
      for (const K of it.t === 'house' ? [1] : [1, .87, .75, .65, .57]) { const W = it.w * K, H = it.d * K, cx_ = q.x + q.rx * (fr + H / 2), cz_ = q.z + q.rz * (fr + H / 2);
      const score = Math.hypot(cx_ - X, cz_ - Z) + (vis || low ? 0 : 30) + (side < 0 ? 6 : 0) + (1 - K) * 55; if (score >= bs) continue; const ry = Math.atan2(fx, fz); if (!free(cx_, cz_, W, H, ry, low)) continue;
      bs = score; best = { g, s: m.s, x: q.x + q.rx * fr, z: q.z + q.rz * fr, cx: cx_, cz: cz_, ry, vis, K }; }
    }
    if (!best) { console.warn('Không đủ chỗ:', it.name); continue; }
    const flip = !best.vis && !['house'].includes(it.t), c = Math.sin(best.ry), e = Math.cos(best.ry), ry = flip ? best.ry + Math.PI : best.ry, K = best.K, x = flip ? best.x - c * it.d * K : best.x, z = flip ? best.z - e * it.d * K : best.z;
    put({ k: 'lm', t: it.t, name: it.name, w: it.w, d: it.d, fl: it.fl || (it.t === 'house' ? 2 : 0), wall: it.wall, roof: it.roof, c: it.c, h: it.h, statue: it.statue, K, flip: flip && !low_(it), x, z, ry, o: it.sg ? { sign: [it.name.toUpperCase(), ...it.sg], floors: 2 } : null }); take(best.cx, best.cz, it.w * K, it.d * K, best.ry, 1); colliders(it, x, z, ry, K);
    pos(best.g, best.s, best.g.half - .4, q); it.spot = { name: it.name, x: q.x, z: q.z, tag: it.tag, g: best.g, s: best.s, t: it.t }; it.far = Math.round(bs); it.x = best.cx; it.z = best.cz; spots.push(it.spot); if (it.t !== 'house') labels.push({ name: it.name, x: best.cx, z: best.cz, t: it.t });
    if (it.t === 'pier') piers.push([x, z, ry]);
  }
  // 2. nhà mặt tiền hai bên đường
  for (const g of segs) for (let s = g.cutA + 5; s < g.L - g.cutB - 4;) {
    pos(g, s, 0, q); const u = urban(q.x, q.z), fx = -q.rx, fz = -q.rz, vis = fx + fz, w = 4.4 + Q() * 2.6; const main = g.k >= 3 ? 1.15 : 1;
    if (Q() > u * main + .1) { s += 5 + Q() * 8; continue; }
    const back = vis < .2, d = back ? 7 : 9 + Q() * 2, o = g.half + (back ? 8.5 : 5.9); pos(g, s + w / 2, o + d / 2, q); const ry = Math.atan2(-q.rx, -q.rz);
    if ((!back || Q() < .7) && free(q.x, q.z, w, d, ry)) { const fl = back ? 1 : u > .9 ? 1 + Math.floor(Q() * 3.4) : 1 + Math.floor(Q() * 2.2); pos(g, s + w / 2, o, q); put({ k: 'house', x: q.x, z: q.z, w, d, ry, fl, plain: back }); pos(g, s + w / 2, o + d / 2, q); take(q.x, q.z, w, d, ry); addBox(q.x, q.z, w, d, ry); s += w + (Q() < .12 ? 2.5 : .05); } else s += 2.5;
  }
  // 3. bên trong khối phố: hẻm nhà, vườn dừa, vườn cây, ruộng
  for (let x = BOUNDS[0] + 6; x < BOUNDS[2] - 6; x += 10.5) for (let z = BOUNDS[1] + 6; z < BOUNDS[3] - 6; z += 10.5) {
    const X = x + (Q() - .5) * 3, Z = z + (Q() - .5) * 3; if (kind(X, Z) !== 0) continue; const i = oi(X, Z); if (i < 0 || occ[i]) continue; const u = urban(X, Z), l = locate(X, Z, 0, 0, 2), near = l ? l.d : 99, r = Q();
    if (r < u * .62 && near < 75) { let ry = l ? Math.atan2(l.q.rx, l.q.rz) : 0; for (let k = 0; k < 4 && Math.sin(ry) + Math.cos(ry) < .9; k++) ry += Math.PI / 2; const w = 5 + Q() * 3, d = 6.5 + Q() * 2; if (free(X, Z, w, d, ry)) { put({ k: 'house', x: X + Math.sin(ry) * d / 2, z: Z + Math.cos(ry) * d / 2, w, d, ry, fl: 1 + (Q() < .35 * u ? 1 : 0), plain: true }); take(X, Z, w, d, ry, 1); addBox(X, Z, w, d, ry); continue; } }
    if (u < .6 && r > .72 && near > 24) { if (free(X, Z, 13, 13, .2)) { put({ k: 'field', x: X, z: Z, c: r > .86 ? '#9ab04a' : '#7fa044', pond: r > .96 }); take(X, Z, 13, 13, .2); continue; } }
    if (free(X, Z, 2.4, 2.4, 0)) { const t = u < .6 ? (Q() < .6 ? 'palm' : 'round') : Q() < .3 ? 'palm' : 'round'; put({ k: 'tree', x: X, z: Z, t, s: .9 + Q() * .4 }); addPost(X, Z, .3); if (u < .6 && Q() < .6) { const a = X + 4, b = Z + 3; if (free(a, b, 2, 2, 0)) { put({ k: 'tree', x: a, z: b, t, s: .85 + Q() * .3 }); addPost(a, b, .3); } } }
  }
  // 4. cây, đèn, hàng rong ven đường
  for (const g of segs) {
    const big = g.k >= 4, kd = g.name === 'Hùng Vương' ? 'tall' : /30 Tháng 4|Hoàng Sa|Lê Thị Hồng Gấm/.test(g.name) ? 'palm' : g.name === 'Tết Mậu Thân' || g.name === 'Yersin' ? 'pink' : 'round'; let i = g.id % 3;
    for (let s = g.cutA + 6; s < g.L - g.cutB - 7; s += big ? 10 : 12, i++) {
      pos(g, s, g.half + 1.05, q); if (kind(q.x, q.z) !== 3 || NOPLANT.some(p => Math.hypot(p.x - q.x, p.z - q.z) < 2.5)) continue; const i0 = oi(q.x, q.z); if (i0 >= 0 && occ[i0]) continue; const nearCam = q.rx + q.rz > 0, ry = Math.atan2(-q.rx, -q.rz); put({ k: 'plot', x: q.x, z: q.z, ry, w: big ? 6 : 2.2 });
      if (i % 3 === 1) { put({ k: 'lamp', x: q.x, z: q.z, dx: -q.rx, dz: -q.rz }); addPost(q.x, q.z, .16); lampSpots.push([q.x - q.rx * 2.2, q.z - q.rz * 2.2]); } else if (!nearCam || i % 3 === 0) { put({ k: 'tree', x: q.x, z: q.z, t: kd, s: kd === 'round' || kd === 'pink' ? .8 : .95 }); addPost(q.x, q.z, .4); } else put({ k: 'bush', x: q.x, z: q.z });
      if (Q() < .1 * urban(q.x, q.z)) { pos(g, s + 5, g.half + 4.6, q); if (kind(q.x, q.z) === 3 && !occ[oi(q.x, q.z)] && !NOPLANT.some(p => Math.hypot(p.x - q.x, p.z - q.z) < 7)) { put({ k: Q() < .4 ? 'fruit' : 'cart', x: q.x, z: q.z, ry: Math.sin(ry) + Math.cos(ry) > .2 ? ry : ry + Math.PI, n: Math.floor(Q() * 8) }); addPost(q.x, q.z, 1); } }
    }
    // vạch kẻ, lan can cầu
    for (let s = g.boxA; s < g.L - g.boxB; s += 12) { pos(g, s, 0, q); put({ k: 'line', x: q.x, z: q.z, g, s0: s, s1: Math.min(s + 12, g.L - g.boxB) }); }
    if (g.zebra) { pos(g, g.L - g.boxB, 0, q); put({ k: 'cross', x: q.x, z: q.z, g }); } pos(g, 0, 0, q);
  }
  for (const n of nodes) { if (n.round) { put({ k: 'round', x: n.x, z: n.z, n }); addPost(n.x, n.z, n.round.r); labels.push({ name: n.round.name, x: n.x, z: n.z, t: 'round' }); } else if (n.lit && n.out.some(g => g.name === 'Hùng Vương' || g.name === 'Ấp Bắc')) put({ k: 'box', x: n.x, z: n.z, n }); if (n.out.length > 2 && !n.round) { const a = n.out[0], b = n.out.find(g => g.name !== a.name) || a; pos(a, a.cutA + 1, -(a.half + 2.2), q); if (kind(q.x, q.z) === 3) put({ k: 'street', x: q.x, z: q.z, a: a.name, b: b.name }); } }
  // lan can và dừa nước ven bờ
  for (const poly of D.water) for (const r of poly) for (let i = 0; i < r.length; i += 2) { const x0 = r[i], z0 = r[i + 1], x1 = r[(i + 2) % r.length], z1 = r[(i + 3) % r.length], L = Math.hypot(x1 - x0, z1 - z0); for (let t = 1.2; t < L; t += 2.4) { const x = x0 + (x1 - x0) * t / L, z = z0 + (z1 - z0) * t / L, nx = -(z1 - z0) / L, nz = (x1 - x0) / L; if (oi(x, z) < 0) continue; let k = 0, s = 0; for (const e of [-1, 1]) { const w = kind(x + nx * e * 1.6, z + nz * e * 1.6); if (w === 3 || w === 0) { k = w; s = e; } } if (kind(x, z) === 1 || !s) continue; const X = x + nx * s * .45, Z = z + nz * s * .45; if (k === 3) put({ k: 'rail', x: X, z: Z, ry: Math.atan2(-(z1 - z0), x1 - x0) }); else if (Q() < .4) put({ k: 'tree', x: x - nx * s * .5, z: z - nz * s * .5, t: 'nipa', s: 1 }); } }
}
function colliders(it, x, z, ry, K = 1) { // khối chắn theo từng kiểu công trình, chừa sân và cổng
  const c = Math.cos(ry), s = Math.sin(ry), B = (u, v, w, d) => { u *= K; v *= K; w *= K; d *= K; addBox(x + u * c + v * s, z - u * s + v * c, w, d, ry); }, { w, d } = it;
  const T = { church: () => { B(0, -24, 16, 34); B(13, -7, 3.4, 3.4); fence(3.9); }, school: () => { B(0, -d + 6, w - 5, 13); fence(4.4); }, hospital: () => { B(0, -(d + 11) / 2, w - 5, d - 11); fence(5); B(w / 2 - 5.5, -6, 2.4, 5); }, market: () => B(0, -d / 2 - 1.5, w, d - 4), temple: () => { B(0, -18, 28, 16); fence(7); B(w / 2 - 4.5, -6, 3.6, 3.6); }, pagoda: () => { B(0, -13, w - 4, 11); fence(5.2); }, mall: () => B(0, -(d + 6) / 2, w, d - 6), office: () => { B(0, -(d + 7) / 2, w - 4, d - 7); fence(3.6); }, bus: () => { B(0, -d + 6, w - 3, 9); for (let i = 0; i < 3; i++) B(-9 + i * 7, -6.5, 4, 8); }, plaza: () => { B(0, -d * .74, 16, 9); B(0, -d * .3, 9.5, 9.5); for (const e of [-1, 1]) B(e * w * .36, -11.8, w * .2, 15); }, garden: () => { B(0, -d / 2, 4.4, 4.4); for (let u = 5; u < w / 2 - 2; u += 5.4) for (const e of [-1, 1]) B(e * u, -d / 2, 3.8, Math.min(2, d * .3) + .3); }, pier: () => B(0, -d + 3, 13, 4), house: () => B(0, -d / 2, w, d) };
  function fence(g) { const l = w / 2 - g; for (const e of [-1, 1]) B(e * (g + l / 2), 0, l, .5); } T[it.t]();
}

/* ---------- dựng từng ô ---------- */
const CARTS = [['BÁNH MÌ', '#c8412f'], ['NƯỚC MÍA', '#3f9a4a'], ['CÁ VIÊN', '#d8512a'], ['BÁNH GIÁ', '#d08a2a'], ['KẸO DỪA', '#2f9a5f'], ['XÔI', '#7a3f8c'], ['CHÈ', '#e58fb0'], ['TRÀ ĐÁ', '#2f7fb8']], WL = '#d9d4c6', YL = '#d9a53a';
const strip = (b, g, s0, s1, off, w, c, y = .024) => { const n = Math.max(1, Math.ceil((s1 - s0) / 4)); let a = pos(g, s0, off, {}); for (let i = 1; i <= n; i++) { const e = pos(g, s0 + (s1 - s0) * i / n, off, {}), h = w / 2; b.poly([[a.x - a.rx * h, a.z - a.rz * h], [e.x - e.rx * h, e.z - e.rz * h], [e.x + e.rx * h, e.z + e.rz * h], [a.x + a.rx * h, a.z + a.rz * h]].reverse(), y, y, c, M.PLAIN); a = e; } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// đoạn vòm thép của Cầu Quay: khúc đường có nước bên phải
function arch(g) { if (g.arch !== undefined) return g.arch; g.arch = null; if (!/Đinh Bộ Lĩnh|Thủ Khoa Huân/.test(g.name)) return null; let a = null, z = null; for (let s = g.boxA; s < g.L - g.boxB; s++) { const q = pos(g, s, g.half + 1.6, {}); if (kind(q.x, q.z) === 2) { a ??= s; z = s; } } if (a !== null && z - a > 8 && Math.hypot(pos(g, a, 0, {}).x - 941 * S, pos(g, a, 0, {}).z + 204 * S) < 60) g.arch = [a, z + 1]; return g.arch; }
const DRAW = {
  lm(b, it) { b.push(it.x, .15, it.z, it.ry); if (it.K < 1) b.mat.scale(new THREE.Vector3(it.K, it.K, it.K)); MODEL[it.t](b, it); if (it.flip) { const n = it.name.toUpperCase(), w = Math.min(11, 1.5 + n.length * .34); const sx = Math.cos(it.ry) - Math.sin(it.ry) > 0 ? 1 : -1; b.push(sx * (it.w / 2 - .5), 0, -it.d + 2.5, Math.PI / 4 - it.ry); for (const s of [-1, 1]) b.rbox(s * w / 2, 0, 0, .3, 3.5, .3, .06, '#e8dcc0', M.WALL); b.rbox(0, 2.1, 0, w + .4, 1.35, .22, .05, '#17609a'); sign(b, n, 0, 2.2, .13, w, 1.15, '#17609a', '#ffffff', '#ffe27a'); b.pop(); } b.pop(); }, house(b, it) { house(it.x, it.z, it.w, it.d, it.ry, { floors: it.fl, plain: it.plain }); },
  tree(b, it) { tree(it.x, it.z, it.t, it.s); }, bush(b, it) { bush(it.x, it.z, 1); }, lamp(b, it) { lamp(it.x, it.z, it.dx, it.dz); }, plot(b, it) { b.push(it.x, .15, it.z, it.ry); b.flat(-it.w / 2, -.62, it.w / 2, .62, .018, '#678a3e', M.GRASS); b.pop(); },
  cart(b, it) { cart(it.x, it.z, it.ry, ...CARTS[it.n]); }, fruit(b, it) { fruit(it.x, it.z, it.ry); }, rail(b, it) { b.push(it.x, .15, it.z, it.ry); b.rbox(0, 0, 0, .2, 1, .2, .05, '#e9e2d0'); b.box(0, .92, 0, 2.5, .13, .15, '#e9e2d0'); b.box(0, .48, 0, 2.5, .09, .09, '#e9e2d0'); b.pop(); },
  field(b, it) { b.push(it.x, .15, it.z, .2); b.flat(-6.5, -6.5, 6.5, 6.5, .015, '#7a6a42', M.PLAIN); b.flat(-6, -6, 6, 6, .03, it.pond ? '#7f8a58' : it.c, it.pond ? M.WATER : M.GRASS); if (!it.pond) for (let i = 0; i < 26; i++) b.tube(-5.5 + (i % 6) * 2.2, .02, -5 + Math.floor(i / 6) * 2.4, -5.5 + (i % 6) * 2.2 + R() * .2, .5, -5 + Math.floor(i / 6) * 2.4, .16, '#a8bf4f', M.LEAF, .3, 4); b.pop(); },
  line(b, { g, s0, s1 }) { if (g.id % 2 === 0) { if (g.k >= 4) { if (g.k === 5 && g.L > 60) { for (const o of [-.2, .2]) strip(b, g, s0, s1, o, .13, YL); } else for (const o of [-.16, .16]) strip(b, g, s0, s1, o, .13, YL); } else for (let s = s0; s < s1 - 1; s += 6) strip(b, g, s, Math.min(s + 3, s1), 0, .16, YL); }
    strip(b, g, s0, s1, g.half - .28, .13, WL); if (g.half > 6) for (let s = s0 + 1; s < s1 - 2; s += 6) strip(b, g, s, s + 2.5, g.half * .52, .14, WL);
    const q = pos(g, (s0 + s1) / 2, g.half + 1.6, {}); if (kind(q.x, q.z) === 2) { for (let s = s0; s < s1; s += 2) { const a = pos(g, s, g.half + .3, {}), e = pos(g, Math.min(s + 2, s1), g.half + .3, {}), mx = (a.x + e.x) / 2, mz = (a.z + e.z) / 2, l = Math.hypot(e.x - a.x, e.z - a.z); if (kind(mx + a.rx * 1.2, mz + a.rz * 1.2) !== 2) continue; const c = g.name === 'Hùng Vương' ? '#d9dce0' : '#3f8a78'; b.push(mx, 0, mz, Math.atan2(-(e.z - a.z), e.x - a.x)); b.box(0, -.7, 0, l + .06, 1, .7, '#c9c4b8'); b.rbox(-l / 2, .3, 0, .18, .95, .18, .04, c); b.box(0, 1.15, 0, l + .05, .12, .14, c); b.box(0, .72, 0, l + .05, .08, .1, c); const w = arch(g); if (w) { const h = t => Math.sin(clamp((t - w[0]) / (w[1] - w[0]), 0, 1) * Math.PI) * 3.6 + .3; b.limb(-l / 2, .9 + h(s), 0, l / 2, .9 + h(s + 2), 0, .17, .17, c); b.limb(-l / 2, 1.1, 0, -l / 2, .9 + h(s), 0, .07, .07, c); } b.pop(); } } },
  cross(b, { g }) { const L = g.L - g.boxB, w = g.half; const q = {}; for (const h of [L - .1]) { const a = pos(g, h, 0, {}), e = pos(g, h, w - .3, {}); b.poly([[a.x, a.z], [e.x, e.z], [e.x - a.dx * .45, e.z - a.dz * .45], [a.x - a.dx * .45, a.z - a.dz * .45]].reverse(), .024, .024, WL, M.PLAIN); } for (let o = -w + .7; o < w - .4; o += 1.05) strip(b, g, L + .7, L + 3.7, o, .56, WL, .026); if (g.k >= 3) { pos(g, L - 5, w * .27, q); const ry = Math.atan2(-q.dx, -q.dz); b.push(q.x, .028, q.z, ry); quad(b, paint(1.6, 3.4, (c, W, H) => { c.fillStyle = WL; c.fillRect(W * .42, H * .3, W * .16, H * .7); c.beginPath(); c.moveTo(W * .5, 0); c.lineTo(W * .92, H * .34); c.lineTo(W * .08, H * .34); c.fill(); }, 20, 'arrow'), 0, 0, 0, 1.5, 3, 'ground'); b.pop(); pos(g, L - 5, w * .75, q); b.push(q.x, .028, q.z, ry); quad(b, paint(3, 3, (c, W, H) => { c.fillStyle = WL; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${H * .42}px ${FONT}`; c.fillText('XE', W / 2, H * .27); c.fillText('MÁY', W / 2, H * .75); }, 22, 'xemay'), 0, 0, 0, 2.6, 2.8, 'ground'); b.pop(); } },
  box(b, { n }) { const r = Math.min(...n.out.map(g => g.half)) - .8; b.push(n.x, 0, n.z, Math.atan2(n.out[0].nx[0], n.out[0].nz[0])); for (let i = -4; i <= 4; i++) for (const d of [-1, 1]) { const o = i * r / 2.5, p = []; for (let t = -r; t <= r; t += .4) if (Math.abs(o + t * d) <= r) p.push([o + t * d, t]); if (p.length < 3) continue; const A = p[0], B = p[p.length - 1]; b.box((A[0] + B[0]) / 2, .004, (A[1] + B[1]) / 2, .13, .02, Math.hypot(B[0] - A[0], B[1] - A[1]), YL, 0, 0, Math.atan2(B[0] - A[0], B[1] - A[1])); } for (const s of [-1, 1]) { b.box(s * r, .004, 0, .16, .02, r * 2, YL); b.box(0, .004, s * r, r * 2, .02, .16, YL); } b.pop(); },
  street(b, it) { b.cyl(it.x, .1, it.z, .05, 3, '#aaa'); sign(b, it.a.toUpperCase(), it.x, 2.75, it.z + .06, 2.4, .46, '#17439a', '#fff', '#fff'); if (it.b !== it.a) { b.push(it.x + .06, 0, it.z, Math.PI / 2); sign(b, it.b.toUpperCase(), 0, 2.2, 0, 2.4, .46, '#17439a', '#fff', '#fff'); b.pop(); } },
  round(b, { n }) { // đảo tròn giữa vòng xoay
    const r = n.round.r, F = ['#d8362a', '#e8b13a', '#e58fb0']; b.push(n.x, 0, n.z); b.cyl(0, 0, 0, r, .28, '#cfc8ba', 0, 1, 40); b.cyl(0, .2, 0, r - .5, .12, '#6f9a42', M.GRASS, 1, 40); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; b.box(Math.cos(a) * (r - .12), .02, Math.sin(a) * (r - .12), .35, .27, 1.05, i % 2 ? '#e8e4da' : '#c8321f', 0, 0, -a); }
    for (let k = 0; k < 3; k++) for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, q = r * (.82 - k * .13); b.blob(Math.cos(a) * q, .42, Math.sin(a) * q, .42 * r / 9, .28, .42 * r / 9, F[k], M.FLOWER); }
    if (n.round.name.includes('Trung Lương')) { b.cyl(0, .3, 0, 3.2, 1.2, '#cfc4b0', 0, .9, 20); b.cyl(0, 1.5, 0, 2.2, .7, '#b7a88c', 0, .9, 20); const fr = ['#8fae4a', '#e8b13a', '#8a4f8f', '#d9812f', '#c8412f', '#6fae3f']; for (let i = 0; i < 6; i++) { const a = i * 1.047; b.blob(Math.cos(a) * 1.4, 2.8, Math.sin(a) * 1.4, .85, .95, .85, fr[i], 0, true); } b.blob(0, 4.3, 0, 1.2, 1.35, 1.2, '#7a9a3f', 0, true); b.limb(0, 5.5, 0, .3, 6.3, 0, .1, .06, '#6b4a34'); b.blob(.7, 6.2, 0, .6, .1, .3, '#5f9a3a'); }
    else if (n.round.name.includes('Quảng')) { b.cyl(0, .3, 0, 3.6, .9, '#d8cdb8', 0, .92, 20); for (const s of [0, 2.09, 4.19]) b.limb(Math.cos(s) * 2.4, 1, Math.sin(s) * 2.4, Math.cos(s + 1) * .4, 11, Math.sin(s + 1) * .4, .42, .2, '#d9b24a'); b.blob(0, 11.6, 0, .9, .9, .9, '#c8321f', 0, true); b.blob(0, 6.4, 0, .7, .7, .7, '#e8d08a', 0, true); }
    else { b.cyl(0, .3, 0, 2.2, .7, '#cfc4b0', 0, .92, 20); b.cyl(0, .95, 0, 1.8, .1, '#6fa8b8', M.WATER, 1, 20); b.limb(0, 1, 0, 0, 4, 0, .16, .08, '#d6eef4'); for (let i = 0; i < 8; i++) { const a = i * .785; b.limb(0, 3.2, 0, Math.cos(a) * 1.3, 1.6, Math.sin(a) * 1.3, .07, .05, '#d6eef4'); } } b.pop(); },
};
let group, matS, matM; const live = new Map(), queue = [];
function buildChunk(k) {
  const L = chunks.get(k), b = cur = new Builder(), [i, j] = k.split(',').map(Number); let h = 0; for (const it of L) { R = rng((i * 7919 + j * 104729 + h++ * 31) | 0); DRAW[it.k](b, it); }
  const g = new THREE.Group(); if (b.p.length) { const m = new THREE.Mesh(b.build(), matS); m.castShadow = m.receiveShadow = true; g.add(m); }
  if (b.sp) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(b.sp, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(b.sn, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(b.su, 2)); const m = new THREE.Mesh(q, matM); m.receiveShadow = true; g.add(m); } group.add(g); live.set(k, g);
}
// giữ các ô trong tầm nhìn, dựng tối đa vài ô mỗi khung hình
export function stream(x, z, all, Rk = 104) {
  const a = Math.floor(x / CH), c = Math.floor(z / CH), n = Math.ceil(Rk / CH) + 1; let best = null, bd = 1e9;
  for (const [k, g] of live) { const [i, j] = k.split(',').map(Number); if (Math.hypot((i + .5) * CH - x, (j + .5) * CH - z) > Rk + 50) { for (const m of g.children) m.geometry.dispose(); group.remove(g); live.delete(k); } }
  for (let i = a - n; i <= a + n; i++) for (let j = c - n; j <= c + n; j++) { const k = i + ',' + j; if (live.has(k) || !chunks.has(k)) continue; const d = Math.hypot((i + .5) * CH - x, (j + .5) * CH - z); if (d > Rk) continue; if (all) buildChunk(k); else if (d < bd) { bd = d; best = k; } }
  if (best) buildChunk(best);
}
export function initCity(scene, ms, mapMat) {
  matS = ms; tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = tex.magFilter = THREE.LinearFilter; matM = mapMat(tex); group = new THREE.Group(); scene.add(group);
  const b = new Builder(), V = r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(new THREE.Vector2(r[i], r[i + 1])); return o; };
  const fill = (list, y, c, m, wall, wc) => { for (const poly of list) { const rs = poly.map(V), all = rs.flat(); for (const t of THREE.ShapeUtils.triangulateShape(rs[0], rs.slice(1))) { let [p, q, r] = t.map(i => all[i]); if ((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) > 0) [q, r] = [r, q]; b.poly([[p.x, p.y], [q.x, q.y], [r.x, r.y]], y, y, c, m); }
    if (wall) for (const r of rs) for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], l = Math.hypot(q.x - p.x, q.y - p.y); if (l < .01) continue; for (const s of [1, -1]) { b.push((p.x + q.x) / 2, 0, (p.y + q.y) / 2, Math.atan2(-(q.y - p.y), q.x - p.x) + (s < 0 ? Math.PI : 0)); const c0 = b.p.length; b.geo(WALLQ, new THREE.Matrix4().makeScale(l, y - wall, 1).setPosition(0, wall, 0), wc, M.BRICK); b.pop(); } } } };
  const WALLQ = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0).toNonIndexed();
  b.flat(BOUNDS[0] - 200, BOUNDS[1] - 200, BOUNDS[2] + 200, BOUNDS[3] + 260, -1.2, '#8f8558', M.WATER); fill(D.road, 0, '#54525f', M.ROAD, -.6, '#a59a86'); fill(D.land, .13, '#6f8a42', M.GRASS, -1.5, '#b3aca6'); fill(D.walk, .15, '#a89a92', M.WALK);
  for (const r of D.walk) for (const h of r) for (let i = 0; i < h.length; i += 2) { const x0 = h[i], z0 = h[i + 1], x1 = h[(i + 2) % h.length], z1 = h[(i + 3) % h.length], l = Math.hypot(x1 - x0, z1 - z0); if (l < .1 || !(kind((x0 + x1) / 2 + (z1 - z0) / l, (z0 + z1) / 2 - (x1 - x0) / l) === 1 || kind((x0 + x1) / 2 - (z1 - z0) / l, (z0 + z1) / 2 + (x1 - x0) / l) === 1)) continue; b.box((x0 + x1) / 2, 0, (z0 + z1) / 2, l + .1, .165, .34, '#b9b2aa', M.PLAIN, 0, Math.atan2(-(z1 - z0), x1 - x0)); }
  // cầu Rạch Miễu dây văng vươn ra sông Tiền
  { const A = [-768, 64], B = [-700, 330], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ry = Math.atan2(B[0] - A[0], B[1] - A[1]), C = '#d7d9dc'; b.push(A[0], 0, A[1], ry); for (let i = 0; i < 10; i++) { const z = L * (i + .5) / 10, y = Math.min(9, .3 + i * 1.5), y1 = Math.min(9, .3 + (i + 1) * 1.5), a = Math.atan2(y1 - y, L / 10); b.box(0, y, z, 9, .6, L / 10 + .6, '#aeb2b8', 0, -a); for (const s of [-4.4, 4.4]) b.box(s, y + .6, z, .2, .9, L / 10 + .6, '#e8e2d0', 0, -a); if (i > 1) b.rbox(0, -2, z, 5, y + 2, 1.6, .3, '#b9bcc0', M.WALL); } const z = 138; for (const s of [-5, 5]) { b.rbox(s, -2, z, 1.4, 16, 1.8, .3, C); b.limb(s, 14, z, 0, 30, z, .8, .6, C); } b.box(0, 29, z, 1, 6, 1.2, C); for (let i = 1; i <= 9; i++) for (const d of [-1, 1]) for (const s of [-4.4, 4.4]) b.tube(0, 34 - i * .5, z, s, 9.6, z + d * i * 6, .06, '#e8c25a', 0, 1, 4); b.pop(); labels.push({ name: 'Cầu Rạch Miễu', x: A[0] + 10, z: A[1] + 40, t: 'bridge' }); }
  for (const [n, x, z] of [['Cầu Quay', 941, -204], ['Cầu Nguyễn Trãi', 1030, -781], ['Cầu Hùng Vương', 520, -1348], ['Cầu Thạnh Trị', 16, -1138], ['Cầu Vĩ', 1178, -1242], ['Cầu Đạo Thạnh', -1326, -2738]]) labels.push({ name: n, x: x * S, z: z * S, t: 'bridge' });
  const m = new THREE.Mesh(b.build(), ms); m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
}
