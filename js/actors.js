// Xe máy, tài xế, người đi bộ. Mặt trước luôn hướng về +z.
import * as THREE from '../vendor/three.module.min.js';
import { Builder, M } from './geo.js';
import { gearLook } from './gear.js';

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
  const b = new Builder(), f = new Builder(), C = paint, D = shade(paint, .62), H = tint(paint, .45), G = M.GLOSS, sc = model === 'ga' || model === 'y', r = model === 'y' ? .27 : model === 'ga' ? .3 : .325, BK = '#1b1b21', CR = '#aab0ba';
  const wheel = (g, z) => { g.tyre(0, r, z, r * .86, '#141318'); g.ring(0, r, z, r * .72, .5, SV); const n = sc ? 5 : 9; for (let i = 0; i < n; i++) { const a = i * 6.283 / n; g.tube(0, r, z, 0, r + Math.cos(a) * r * .7, z + Math.sin(a) * r * .7, sc ? .026 : .011, sc ? CR : SV, 0, 1, 4); } g.tube(-.075, r, z, .075, r, z, .07, GR, 0, 1, 8); g.tube(.05, r, z, .065, r, z, r * .4, '#7d828c', 0, 1, 12); };
  wheel(b, -.62);
  // khung sườn, máy, ống xả, giảm xóc
  b.limb(-.1, r, -.62, -.1, .4, 0, .034, .034, BK); b.limb(.1, r, -.62, .1, .4, 0, .034, .034, BK); b.limb(.15, .33, -.88, .15, .27, -.3, .062, .05, '#33343c'); b.limb(.15, .27, -.3, .1, .25, .06, .035, .03, CR); b.rbox(.19, .29, -.72, .03, .07, .3, .012, SV);
  for (const s of [-1, 1]) { b.limb(s * .115, r + .02, -.6, s * .12, .7, -.5, .022, .022, SV); for (let i = 0; i < 3; i++) b.ring(s * .117, r + .12 + i * .07, -.575 + i * .02, .034, .5, '#d8412f'); }
  b.rbox(0, .56, -.86, .1, .05, .36, .02, BK, 0, .35); b.rbox(0, .76, -.93, .2, .09, .08, .03, '#ff2f22', M.LAMP, -.2); for (const s of [-1, 1]) { b.blob(s * .13, .74, -.92, .035, .03, .04, '#ff9a2c', M.LAMP); b.limb(s * .2, .4, -.12, s * .27, .39, -.12, .018, .018, BK); }
  b.rbox(0, .44, -1.03, .21, .17, .025, .01, '#f4f4ee', 0, .2); for (const [x, y] of [[-.05, .56], [.035, .56], [-.05, .49], [.0, .49], [.05, .49]]) b.box(x, y - .02, -1.048, .03, .045, .012, '#26262c');
  b.limb(-.14, .26, -.05, -.2, .02, -.12, .014, .014, GR);
  // biển số có khung, chắn bùn, đèn hậu, gác chân, phanh, tem xe
  b.rbox(0, .425, -1.022, .24, .2, .02, .01, '#4a4d55', 0, .2); b.limb(0, .62, -.98, 0, .47, -1.02, .02, .02, BK); for (const s of [-1, 1]) { b.rbox(s * .06, .775, -.965, .05, .05, .02, .01, '#ff7a5a', M.LAMP, -.2); b.limb(s * .16, .3, .1, s * .28, .3, .12, .02, .026, '#26262c'); } b.tube(-.075, r, -.62, -.09, r, -.62, r * .5, '#aeb4be', 0, 1, 14); b.tube(-.09, r, -.62, -.095, r, -.62, r * .2, '#5a5f68', 0, 1, 10); b.limb(.17, .345, -.86, .17, .345, -.93, .045, .05, '#c9ced6');
  if (!sc) { b.rbox(-.13, .27, -.3, .03, .1, .6, .015, '#2c2d34'); b.rbox(-.148, .3, -.3, .01, .03, .5, .004, SV); for (let i = 0; i < 4; i++) b.tube(-.1, .27 + i * .035, .12, .1, .27 + i * .035, .12, .1 - i * .01, i % 2 ? '#5f646e' : '#a4a9b3', 0, 1, 10); }
  if (sc) { const y = model === 'y', w = y ? .215 : .165, S = y ? '#7a4a2a' : '#202026';
    b.blob(0, .57, -.5, w, .19, .44, C, G, true); b.rbox(0, .5, -.42, w * 2.02, .07, .62, .03, H, G); b.blob(0, .43, -.5, w * .94, .12, .36, y ? C : D, 0, true); for (const s of [-1, 1]) { b.rbox(s * w * .985, .56, -.6, .02, .035, .34, .01, y ? SV : '#e8e8e6', 0, .18); b.rbox(s * w * .97, .47, -.34, .025, .05, .2, .01, D, 0, -.1); b.blob(s * w * .99, .6, -.4, .012, .022, .035, y ? '#f4e6c0' : '#d8412f'); b.rbox(s * (y ? .2 : .16), .48, .41, .035, .2, .03, .01, H, G, -.28); } b.rbox(0, .66, .455, .09, .035, .03, .01, SV, 0, -.28); b.limb(-.1, .62, .3, .1, .62, .3, .012, .012, SV);
    b.rbox(0, .27, .08, .32, .07, .5, .03, y ? '#cbb89a' : '#2c2c34'); b.rbox(0, .2, -.2, .26, .2, .46, .07, '#34343c'); b.rbox(0, .32, .06, .2, .14, .4, .05, y ? C : D, y ? G : 0);
    b.rbox(0, .34, .4, y ? .47 : .38, .56, .12, .055, C, G, -.28); b.rbox(0, .4, .455, .1, .4, .1, .04, y ? H : D, G, -.28); b.rbox(0, .46, .34, y ? .38 : .3, .36, .05, .02, y ? '#b9a488' : BK, 0, -.28); for (const s of [-1, 1]) b.rbox(s * (y ? .19 : .15), .6, .37, .06, .05, .08, .02, '#ff9a2c', M.LAMP, -.28);
    b.rbox(0, .73, -.24, .26, .1, .42, .045, S); b.rbox(0, .77, -.6, .25, .1, .42, .045, S); b.limb(-.11, .84, -.82, .11, .84, -.82, .022, .022, y ? SV : BK); for (const s of [-1, 1]) b.limb(s * .11, .84, -.82, s * .11, .76, -.62, .02, .02, y ? SV : BK);
  } else if (model === 'con') {
    b.rbox(0, .66, .12, .28, .24, .52, .11, C, G, -.14); b.rbox(0, .82, .1, .1, .06, .34, .03, H, G, -.14); b.rbox(0, .28, .02, .24, .32, .36, .06, '#3c3d46'); for (let i = 0; i < 4; i++) b.rbox(0, .34 + i * .06, .04, .29, .025, .3, .01, SV); b.limb(0, .84, .46, 0, .4, .22, .045, .04, BK); b.limb(0, .4, .22, 0, .28, -.2, .04, .035, BK); b.rbox(0, .72, -.34, .25, .1, .52, .045, DK, 0, .06); b.rbox(0, .77, -.72, .19, .14, .4, .055, C, G, .3); b.rbox(0, .54, -.36, .22, .16, .34, .06, D); for (const s of [-1, 1]) { b.rbox(s * .15, .5, .26, .06, .26, .28, .03, C, G, -.2); b.rbox(s * .183, .58, .24, .012, .05, .22, .005, H, G, -.4); b.rbox(s * .146, .74, .12, .012, .06, .26, .005, '#f4f0e4', 0, -.2); b.limb(s * .1, .55, .2, s * .13, .3, -.2, .02, .02, BK); } b.cyl(0, .88, .14, .035, .02, SV, 0, 1, 10); b.limb(.15, .36, .2, .17, .28, -.1, .032, .032, CR);
  } else { const co = model === 'co';
    b.limb(0, .84, .46, 0, .42, .14, .06, .055, C, G); b.limb(0, .42, .14, 0, .6, -.46, .06, .07, C, G); b.rbox(0, .23, .05, .2, .2, .36, .05, '#8a8e98'); b.tube(-.13, .33, .06, .13, .33, .06, .08, SV, 0, 1, 10); b.rbox(0, .46, -.42, .22, .2, .68, .09, C, G); b.rbox(0, .52, -.4, .235, .05, .6, .02, co ? '#efe8d6' : D); b.rbox(0, .66, -.3, .25, .1, .5, .045, co ? '#5a3828' : DK); b.rbox(0, .69, -.64, .24, .1, .3, .045, co ? '#5a3828' : DK);
    b.rbox(0, .3, .36, co ? .42 : .34, .5, .09, .04, co ? '#efe8d6' : C, G, -.3); if (!co) b.rbox(0, .36, .41, .12, .36, .06, .025, H, G, -.3); for (const s of [-1, 1]) { b.limb(s * .05, .74, .4, s * .055, .47, .16, .012, .012, H); b.rbox(s * .118, .57, -.5, .014, .035, .24, .005, co ? '#c8322a' : '#f4f0e4', 0, .1); b.rbox(s * (co ? .19 : .15), .34, .41, .03, .3, .02, .01, D, 0, -.3); b.rbox(s * .125, .5, -.42, .02, .06, .4, .008, SV); b.limb(s * .12, .78, -.86, s * .12, .74, -.56, .017, .017, SV); } b.limb(-.12, .78, -.86, .12, .78, -.86, .017, .017, SV);
  }
  // phần trước xoay theo cổ lái, gốc tại (0,0,.6)
  wheel(f, 0); for (const s of [-.095, .095]) { f.limb(s, r, 0, s * .9, .84, -.17, .03, .034, SV); f.limb(s, r + .02, .01, s, r + .22, -.05, .042, .04, BK); }
  f.tube(.07, r, 0, .085, r, 0, r * .52, '#b4bac4', 0, 1, 14); f.tube(.085, r, 0, .09, r, 0, r * .22, '#5a5f68', 0, 1, 10); f.rbox(.1, r + .06, -.07, .04, .1, .07, .015, '#c8322a'); f.rbox(0, 1.0, -.2, .16, .05, .1, .02, BK); f.rbox(0, 1.045, -.21, .12, .012, .07, .004, '#8fd0f0', M.GLOW, .3); f.limb(.24, 1.01, -.28, .1, .8, -.05, .009, .009, BK); f.limb(-.24, 1.01, -.28, -.1, .8, -.05, .009, .009, BK); for (const s of [-1, 1]) f.blob(s * .15, .86, -.06, .035, .03, .035, '#ff9a2c', M.LAMP);
  f.rbox(0, r * 1.78, -.02, .15, .06, .5, .028, C, G, .08); f.limb(0, .8, -.15, 0, 1.0, -.22, .045, .045, BK);
  f.limb(-.32, 1.0, -.31, 0, 1.03, -.24, .022, .022, BK); f.limb(.32, 1.0, -.31, 0, 1.03, -.24, .022, .022, BK); for (const s of [-1, 1]) { f.limb(s * .27, 1.005, -.3, s * .36, 1, -.33, .032, .032, '#121216'); f.limb(s * .26, 1.02, -.26, s * .34, .985, -.23, .01, .01, SV); f.limb(s * .22, 1.03, -.27, s * .31, 1.24, -.27, .012, .012, BK); f.rbox(s * .335, 1.21, -.27, .12, .08, .025, .012, BK); f.rbox(s * .335, 1.22, -.284, .1, .06, .012, .005, '#9fb6c6'); }
  f.rbox(0, .84, -.13, sc ? .29 : .23, .22, .18, .08, sc || model === 'so' ? C : '#33343c', G); if (model === 'co' || model === 'y') { f.tube(0, .95, -.1, 0, .95, 0, .1, SV, 0, 1, 12); f.tube(0, .95, -.02, 0, .95, .01, .085, '#fff2c8', M.LAMP, 1, 12); } else f.rbox(0, .87, -.04, .17, .1, .03, .02, '#fff2c8', M.LAMP, -.2);
  const g = { body: b.build(), front: f.build() }; bikes.set(key, g); return g;
}
function tint(h, k) { const n = parseInt(h.slice(1), 16), f = s => Math.round(((n >> s) & 255) + (255 - ((n >> s) & 255)) * k).toString(16).padStart(2, '0'); return '#' + f(16) + f(8) + f(0); }

/* ---------- nhân vật: thân tròn, tay chân thuôn, đầu to kiểu chibi ---------- */
const HAIR = ['#201a1c', '#3a2620', '#5a3826'];
const E_ = '#1b1718';
function head(b, y, z, o) { // đầu nhỏ lại quanh cổ cho dáng thon
  b.push(0, y - .25, z); b.mat.scale(new THREE.Vector3(.8, .82, .82)); headAt(b, .25, 0, o); b.pop();
}
function headAt(b, y, z, o) {
  const sk = SK[o.skin || 0], hr = o.hair || HAIR[0], hat = o.helmet || o.non || o.cap || o.hard || o.chef || o.bucket || o.beanie, hs = o.hs || '', open = !hat || o.non || o.cap || o.bucket || o.chef || o.beanie;
  b.limb(0, y - .28, z - .01, 0, y - .12, z, .07, .07, sk);
  b.blob(0, y, z, .2, .205, .19, sk, 0, true); b.blob(0, y - .08, z + .03, .15, .12, .14, sk, 0, true);
  for (const s of [-1, 1]) { b.blob(s * .075, y - .005, z + .178, .026, .04, .018, E_); b.blob(s * .068, y + .012, z + .192, .009, .012, .008, '#fff'); b.blob(s * .2, y - .02, z, .03, .045, .03, sk); if (!o.mask) b.blob(s * .115, y - .07, z + .15, o.blush ? .042 : .034, o.blush ? .028 : .022, .02, o.blush || '#e8907a'); if (o.eyeC) { b.blob(s * .078, y + .036, z + .178, .038, .016, .018, o.eyeC); b.blob(s * .108, y + .012, z + .176, .014, .008, .012, E_); } }
  for (const s of [-1, 1]) { b.limb(s * .05, y + .07, z + .184, s * .105, y + .074, z + .168, .008, .007, hr === '#201a1c' ? '#2a1e1c' : shade(hr, .8)); b.blob(s * .205, y - .02, z + .012, .014, .024, .018, shade(sk, .78)); } b.blob(0, y - .165, z + .05, .1, .03, .09, shade(sk, .72)); // chân mày, vành tai, bóng dưới cằm
  if (o.beard && !o.mask) { const c = hr; if (o.beard !== 'goat') b.blob(0, y - .072, z + .176, .058, .013, .016, c); if (o.beard === 'goat' || o.beard === 'full') b.blob(0, y - .15, z + .135, o.beard === 'full' ? .1 : .04, .045, .05, c); if (o.beard === 'full') for (const s of [-1, 1]) b.blob(s * .13, y - .095, z + .1, .045, .08, .06, c); }
  if (o.ink === 'sen') { b.blob(.062, y - .2, z + .035, .02, .03, .03, '#e0608a'); b.blob(.066, y - .235, z + .02, .016, .016, .03, '#3f8a5a'); b.blob(-.062, y - .2, z + .035, .02, .03, .03, '#e0608a'); }
  if (o.mask) { b.blob(0, y - .085, z + .055, .155, .085, .145, o.mask, 0, true); for (const v of [-.06, -.105]) b.limb(-.07, y + v, z + .185, .07, y + v, z + .185, .006, .006, shade(o.mask, .72)); for (const s of [-1, 1]) b.limb(s * .14, y - .06, z + .09, s * .2, y + .0, z + .01, .008, .008, '#f4f0e4'); } else { b.blob(0, y - .035, z + .195, .016, .016, .014, '#d99c74'); b.blob(0, y - .098, z + .17, o.lip ? .04 : .034, o.lip ? .017 : .01, .016, o.lip || '#b2523f'); }
  // tóc
  const top = !hat, thin = hs === 'buzz' || hs === 'under' || hs === 'mohawk', back = thin ? mixc(hr, sk, hs === 'buzz' ? .3 : .45) : hr;
  if (open) { b.dome(0, y + .02, z - .015, thin ? .207 : .218, thin ? .194 : .205, thin ? .2 : .215, back);
    if (top && hs === 'part') for (const s of [-1, 1]) { b.blob(s * .1, y + .13, z + .11, .1, .08, .09, hr); b.limb(s * .1, y + .13, z + .15, s * .18, y - .01, z + .12, .05, .03, hr); }
    else if (top && hs === 'under') { b.blob(0, y + .2, z + .02, .15, .075, .19, hr, 0, true); b.blob(.05, y + .19, z + .14, .11, .06, .07, hr); }
    else if (top && hs === 'mohawk') for (let i = 0; i < 6; i++) { const a = -.35 + i * .42; b.blob(0, y + .02 + Math.cos(a - .5) * .25, z - .015 - Math.sin(a - .5) * .23, .04, .085, .075, hr); }
    else if (hs === 'curly') { for (let i = 0; i < 11; i++) { const a = i * .571; b.blob(Math.sin(a) * .2, y + (top ? .07 : -.05) + (i % 2) * .03, z - .03 + Math.cos(a) * .18, .085, .08, .08, hr); } if (top) for (let i = 0; i < 6; i++) b.blob(Math.sin(i * 1.05) * .11, y + .2, z - .01 + Math.cos(i * 1.05) * .11, .09, .08, .09, hr); }
    else if (top && hs !== 'buzz') { b.blob(-.08, y + .13, z + .12, .1, .07, .07, hr); b.blob(.07, y + .14, z + .12, .11, .06, .07, hr); } }
  if (top && !thin) { const hl = tint(hr, .3); for (const [u, v, w] of [[-.11, .185, .07], [-.02, .205, .06], [.08, .19, .075]]) b.blob(u, y + v, z + w, .045, .016, .03, hl); for (const s of [-1, 1]) b.blob(s * .185, y - .02, z + .055, .022, .07, .035, hr); }
  b.blob(0, y - .01, z - .075, thin ? .196 : .205, .17, thin ? .14 : .15, back, 0, true);
  if (hs === 'bob') { b.blob(0, y - .08, z - .1, .215, .17, .14, hr, 0, true); for (const s of [-1, 1]) b.blob(s * .18, y - .08, z + .02, .055, .15, .1, hr, 0, true); }
  if (hs === 'pony') { const y0 = open && !o.non ? y + .06 : y - .06; b.blob(0, y0, z - .22, .06, .06, .05, '#c4282f'); b.limb(0, y0, z - .24, 0, y - .3, z - .3, .085, .035, hr); }
  if (hs === 'twin') for (const s of [-1, 1]) { b.blob(s * .2, y - .02, z - .1, .045, .045, .045, '#e76a9c'); b.limb(s * .22, y - .03, z - .1, s * .27, y - .32, z - .08, .075, .03, hr); }
  if (o.long) { b.limb(0, y - .02, z - .13, 0, y - .4, z - .19, .13, .07, hr); b.limb(-.13, y, z - .07, -.15, y - .24, z - .08, .06, .03, hr); b.limb(.13, y, z - .07, .15, y - .24, z - .08, .06, .03, hr); }
  if (o.bun) b.blob(0, y + .06, z - .22, .09, .09, .08, hr, 0, true);
  if (o.helmet) { b.dome(0, y + .015, z - .015, .25, .27, .27, o.helmet, M.GLOSS); b.blob(-.09, y + .2, z + .11, .05, .035, .03, tint(o.helmet, .75)); for (const s of [-1, 1]) b.limb(s * .19, y + .02, z + .02, s * .08, y - .17, z + .09, .012, .012, '#1b1718'); b.blob(0, y + .035, z + .19, .19, .025, .11, o.helmet); b.tube(0, y + .015, z - .015, 0, y + .035, z - .015, .255, o.trim || '#26262c', 0, 1, 14); if (o.visor) b.blob(0, y - .015, z + .1, .2, .1, .13, '#3a4a5c', M.GLOSS, true); b.blob(.1, y + .13, z + .175, .035, .03, .02, o.trim || '#f4f0e4'); b.blob(-.13, y + .13, z + .13, .022, .07, .03, tint(o.helmet, .4)); for (const s of [-1, 1]) b.blob(s * .235, y + .06, z - .01, .016, .03, .03, '#c9ccd2'); if (o.stripe) b.blob(0, y + .16, z - .015, .05, .118, .235, o.stripe); }
  if (o.non) { b.cyl(0, y + .06, z, .44, .3, '#ecd9a0', 0, .04, 18); b.cyl(0, y + .05, z, .445, .02, '#c9ae6c', 0, 1, 18); b.limb(-.15, y + .08, z + .1, -.05, y - .2, z + .1, .014, .014, '#c46a8a'); b.limb(.15, y + .08, z + .1, .05, y - .2, z + .1, .014, .014, '#c46a8a'); }
  if (o.cap) { b.cyl(0, y + .09, z - .01, .215, .09, o.cap, 0, 1.18, 14); b.dome(0, y + .18, z - .01, .255, .07, .25, o.cap); b.blob(0, y + .09, z + .19, .16, .02, .1, o.brim || '#1b1718'); b.blob(0, y + .15, z + .22, .035, .04, .02, '#f0c23c'); if (o.band) b.cyl(0, y + .085, z - .01, .222, .035, o.band, 0, 1.03, 14); }
  if (o.bucket) { b.cyl(0, y + .03, z, .33, .09, o.bucket, 0, .72, 16); b.cyl(0, y + .11, z, .235, .15, o.bucket, 0, .88, 16); b.dome(0, y + .25, z, .205, .03, .205, o.bucket); }
  if (o.beanie) { b.dome(0, y + .05, z - .015, .235, .25, .235, o.beanie); b.cyl(0, y + .03, z - .015, .238, .07, tint(o.beanie, .2), 0, 1, 16); b.blob(0, y + .31, z - .015, .06, .055, .06, tint(o.beanie, .45)); }
  if (o.hard) { b.dome(0, y + .03, z - .01, .245, .24, .255, o.hard); b.cyl(0, y + .02, z + .02, .3, .025, o.hard, 0, .95, 16); b.blob(0, y + .2, z - .01, .035, .085, .2, o.hard); }
  if (o.chef) { b.cyl(0, y + .1, z - .01, .2, .13, '#f7f5ee', 0, 1.05, 14); for (let i = 0; i < 6; i++) b.blob(Math.cos(i * 1.047) * .13, y + .27, z + Math.sin(i * 1.047) * .13, .12, .1, .12, '#f7f5ee'); }
  if (o.glasses) for (const s of [-1, 1]) { b.blob(s * .08, y - .002, z + .192, .062, .05, .014, o.glasses === 'dark' ? '#17171c' : '#b9d4e4'); b.blob(s * .08, y - .002, z + .186, .072, .06, .012, '#2a2a30'); b.limb(s * .14, y, z + .17, s * .2, y + .01, z, .01, .01, '#2a2a30'); }
}
const mixc = (a, b, k) => { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), f = s => Math.round(((p >> s) & 255) * (1 - k) + ((q >> s) & 255) * k).toString(16).padStart(2, '0'); return '#' + f(16) + f(8) + f(0); };
const TORSO = [[.02, 0], [.155, .02], [.165, .1], [.14, .24], [.165, .4], [.175, .5], [.13, .58], [.05, .62]];
const TORSOF = [[.02, 0], [.165, .02], [.165, .1], [.122, .25], [.155, .4], [.155, .5], [.11, .58], [.045, .62]];
const FLARE = [[.24, -.3], [.21, -.1], [.17, .1]];
// áo và phụ kiện trên thân, gốc tại hông y0
function dress(b, y, z, o, tilt = 0) {
  b.push(0, 0, z); b.mat.scale(new THREE.Vector3(.86, 1, .88)); dressAt(b, y, 0, o, tilt); b.pop();
}
function dressAt(b, y, z, o, tilt) {
  const T = o.fem ? TORSOF : TORSO, S = o.shirt, S2 = shade(S, .74); b.lathe(0, y, z, T, 1.12, .84, o.under || S, 0, tilt); if (!o.under && !o.vest && !o.bib) { b.lathe(0, y, z, [[.171, .015], [.171, .05]], 1.12, .86, S2, 0, tilt); if (!o.apron) { const [a, c] = [y + .06 * Math.cos(tilt) - .142 * Math.sin(tilt), z + .06 * Math.sin(tilt) + .142 * Math.cos(tilt)], [d, e] = [y + .54 * Math.cos(tilt) - .12 * Math.sin(tilt), z + .54 * Math.sin(tilt) + .12 * Math.cos(tilt)]; b.limb(0, a, c, 0, d, e, .012, .012, S2); } }
  const F = (dy, dz = 0) => [y + dy * Math.cos(tilt) - dz * Math.sin(tilt), z + dy * Math.sin(tilt) + dz * Math.cos(tilt)], at = (x, dy, dz, rx, ry, rz, c) => { const [yy, zz] = F(dy, dz); b.blob(x, yy, zz, rx, ry, rz, c); };
  { const C = o.under ? S : S, d = shade(C, .8), l = tint(C, .22); for (const s of [-1, 1]) { at(s * .13, .16, .075, .035, .1, .05, d); at(s * .15, .4, .06, .022, .07, .05, d); at(s * .075, .5, .1, .05, .025, .03, l); at(s * .06, .3, -.138, .03, .13, .016, d); } at(0, .47, -.13, .1, .03, .02, l); if (!o.under && !o.vest && !o.apron && !o.bib && !o.mark && !o.aodai) { at(.08, .39, .14, .038, .042, .012, d); at(.08, .425, .147, .04, .009, .012, shade(C, .6)); } if (!o.collar && !o.hood) b.lathe(0, ...F(.575), [[.085, 0], [.075, .03]], 1.1, .9, d, 0, tilt); }
  if (o.under) { b.lathe(0, y, z - .012, T.map(([r, h]) => [r * 1.07, h]), 1.14, .82, S, 0, tilt); at(0, .33, .125, .05, .21, .035, o.under); }
  if (o.coat) b.lathe(0, y, z, o.ride ? [[.21, -.06], [.19, .1]] : FLARE, 1.1, .9, S, 0, tilt);
  if (o.mark) { const c = o.mark[1]; if (o.mark[0] === 'two') for (const s of [-1, 1]) at(.075 + s * .015, .42, .148, .009, .032, .01, c); else for (let i = 0; i < 4; i++) at(.045 + i * .02, .415 + [0, -.012, 0, .02][i], .15, .014, .01, .01, c); }
  if (o.zip) { const [a, c] = F(.08, .146), [d, e] = F(.52, .125); b.limb(0, a, c, 0, d, e, .008, .008, o.zip); }
  if (o.side) for (const s of [-1, 1]) at(s * .165, .3, 0, .02, .2, .03, o.side);
  if (o.dots) for (let i = 0; i < 9; i++) at(-.1 + (i % 3) * .1 + (i % 2) * .02, .12 + Math.floor(i / 3) * .15, .14, .02, .02, .012, o.dots);
  if (o.hood) { at(0, .57, -.1, .13, .07, .09, o.hood); for (const s of [-1, 1]) { const [a, c] = F(.52, .12), [d, e] = F(.38, .152); b.limb(s * .04, a, c, s * .045, d, e, .008, .008, '#f7f5ee'); } at(0, .17, .13, .1, .055, .03, shade(S, .84)); }
  if (o.chain) { for (let i = 0; i < 9; i++) { const a = -1.2 + i * .3; at(Math.sin(a) * .1, .56 - Math.cos(a) * .09, .12 + Math.cos(a) * .035, .014, .014, .012, o.chain); } at(0, .44, .16, .025, .028, .014, o.chain); }
  if (o.skirt) b.lathe(0, y, z, o.ride ? [[.22, -.07], [.19, .06]] : [[.27, -.2], [.23, -.08], [.18, .07]], 1.1, .95, o.skirt, 0, tilt);
  if (o.collar) { at(-.055, .56, .08, .05, .035, .04, o.collar); at(.055, .56, .08, .05, .035, .04, o.collar); }
  if (o.buttons) for (let i = 0; i < 4; i++) at(0, .14 + i * .1, .145, .014, .014, .012, o.buttons);
  if (o.vest) { b.lathe(0, y, z, [[.172, .06], [.152, .24], [.176, .4], [.18, .5], [.14, .56]], 1.14, .88, o.vest, 0, tilt); for (const s of [-1, 1]) { at(s * .09, .35, .145, .022, .18, .02, o.reflect || '#eef0dc'); } at(0, .2, .13, .15, .018, .025, o.reflect || '#eef0dc'); at(0, .2, -.125, .15, .018, .025, o.reflect || '#eef0dc'); }
  if (o.apron) { at(0, .3, .115, .13, .2, .045, o.apron); if (!o.ride) at(0, -.02, .13, .16, .2, .05, o.apron); }
  if (o.bib) { at(0, .36, .125, .11, .1, .035, o.bib); for (const s of [-1, 1]) { const [a, c] = F(.4, .13), [d, f] = F(.58, .0); b.limb(s * .08, a, c, s * .1, d, f, .02, .02, o.bib); } b.lathe(0, y, z, [[.168, -.02], [.175, .1], [.152, .24]], 1.13, .86, o.bib, 0, tilt); }
  if (o.belt) { const [a, c] = F(.09); b.lathe(0, a - .025, c, [[.176, 0], [.176, .05]], 1.14, .88, o.belt, 0, tilt); }
  if (o.scarf) { at(0, .57, .05, .1, .045, .08, o.scarf); at(0, .46, .15, .03, .1, .02, o.scarf); }
  if (o.khan) { for (let i = 0; i < 10; i++) { const a = i * .628; at(Math.cos(a) * .115, .59, Math.sin(a) * .09, .055, .045, .05, i % 2 ? '#f4f0e4' : '#26262c'); } for (let i = 0; i < 4; i++) at(-.07, .5 - i * .075, .15, .04, .042, .022, i % 2 ? '#f4f0e4' : '#26262c'); }
  if (o.steth) { for (const s of [-1, 1]) { const [a, c] = F(.58, .03), [d, f] = F(.36, .15); b.limb(s * .08, a, c, s * .05, d, f, .014, .014, '#2a2f3a'); } at(.05, .32, .16, .03, .03, .015, '#cdd2da'); }
  if (o.badge) { for (const s of [-1, 1]) { const [a, c] = F(.57, .06), [d, f] = F(.33, .15); b.limb(s * .07, a, c, 0, d, f, .01, .01, '#c8321f'); } at(0, .28, .15, .045, .055, .012, '#fdf8ea'); }
  if (o.satchel) { const [a, c] = F(.56, .06), [d, f] = F(.12, .1); b.limb(-.12, a, c, .17, d, f, .018, .018, o.satchel); const [g, h] = F(-.02, -.04); b.rbox(.23, g - .06, h, .1, .22, .28, .04, o.satchel); }
  if (o.bag) { const k = o.bagS || 1, D = o.ride ? .13 : .17 * k, [a, c] = F(.14 - (k - 1) * .12, -.115 - D / 2); b.rbox(0, a, c, .3 * k, .36 * k, D, .06, o.bag); b.rbox(0, a + .04, c - D / 2, .2 * k, .14 * k, .05, .02, tint(o.bag, .15)); if (o.bagM) for (const s of [-1, 1]) b.rbox(s * .02, a + .24 * k, c - D / 2, .018, .06, .02, .005, o.bagM); for (const s of [-1, 1]) { const [d, e] = F(.58, .02), [f, g] = F(.2, .13); b.limb(s * .11, d, e, s * .125, f, g, .02, .018, shade(o.bag, .7)); } if (o.roll) b.tube(-.2, a + .4 * k, c, .2, a + .4 * k, c, .07, o.roll, 0, 1, 10); }
  if (o.camera) { at(0, .3, .17, .07, .05, .04, '#26262c'); at(0, .3, .21, .03, .03, .02, '#6a8fa8'); }
}
const CARGO = {
  box(b, c) { const br = c.b; b.rbox(0, .86, -.76, .54, .5, .5, .035, br.c, M.GLOSS); b.rbox(0, 1.3, -.76, .56, .1, .52, .03, tint(br.c, .22), M.GLOSS); b.rbox(0, 1.29, -.76, .565, .025, .525, .01, br.d); for (const s of [-1, 1]) b.rbox(s * .275, .99, -.76, .03, .24, .26, .015, br.i); b.rbox(0, .99, -1.01, .26, .24, .03, .015, br.i); b.blob(0, 1.11, -1.025, .06, .06, .015, br.c); },
  med(b, c) { b.rbox(0, .86, -.74, .52, .4, .44, .08, '#f7f7f2'); b.rbox(0, 1.02, -.74, .535, .07, .455, .02, c.c); for (const s of [-1, 1]) { b.rbox(s * .262, .96, -.74, .02, .2, .07, .01, '#2f9a5f'); b.rbox(s * .262, 1.025, -.74, .02, .07, .2, .01, '#2f9a5f'); } b.rbox(0, .96, -.965, .07, .2, .02, .01, '#2f9a5f'); b.rbox(0, 1.025, -.965, .2, .07, .02, .01, '#2f9a5f'); },
  fruit(b) { b.rbox(0, .82, -.74, .8, .3, .5, .08, '#b98548', M.WOOD); const F = ['#8a4f8f', '#e8b13a', '#d9512f', '#6fae3f']; for (let i = 0; i < 15; i++) b.blob(-.3 + (i % 5) * .15, 1.13 + (i > 9 ? .08 : 0), -.88 + Math.floor((i % 15) / 5) * .14, .085, .085, .085, F[i % 4]); },
  tool(b, c) { b.rbox(0, .84, -.74, .5, .28, .4, .05, c.c); b.rbox(0, 1.1, -.74, .52, .06, .42, .03, '#33343c'); b.limb(-.12, 1.2, -.74, .12, 1.2, -.74, .025, .025, '#33343c'); b.limb(.3, .9, -.95, .3, .98, .1, .03, .03, '#cdd2da'); for (let i = 0; i < 9; i++) { const a = i * .7; b.blob(-.3, 1 + Math.sin(a) * .13, -.74 + Math.cos(a) * .13, .035, .05, .05, '#e06a1f'); } },
  mail(b, c) { b.rbox(0, .86, -.75, .6, .4, .48, .06, c.c); b.rbox(0, 1.22, -.75, .62, .08, .5, .04, '#1d5a9c'); b.rbox(0, .96, -1.0, .28, .18, .02, .01, '#fdf8ea'); b.limb(-.13, 1.13, -1.015, 0, 1.05, -1.015, .012, .012, '#c8321f'); b.limb(.13, 1.13, -1.015, 0, 1.05, -1.015, .012, .012, '#c8321f'); b.rbox(.08, 1.28, -.75, .26, .16, .2, .02, '#c69a63'); },
  noodle(b, c) { b.rbox(0, .84, -.75, .52, .46, .46, .05, '#cdd2da'); b.rbox(0, .96, -.985, .4, .24, .02, .01, c.c); b.cyl(-.1, 1.3, -.75, .14, .1, '#f7f5ee', 0, 1.25, 12); b.cyl(-.1, 1.38, -.75, .16, .02, '#e8c25a', 0, 1, 12); b.cyl(.15, 1.3, -.7, .08, .16, '#c69a63', M.WOOD, 1.1, 10); },
  books(b, c) { b.rbox(0, .84, -.74, .42, .3, .32, .06, c.c); b.rbox(0, 1.13, -.74, .3, .05, .24, .015, '#fdf8ea'); b.rbox(.02, 1.18, -.74, .28, .05, .23, .015, '#2f7fb8'); },
  luggage(b, c) { b.rbox(0, .84, -.76, .5, .38, .3, .08, c.c); b.limb(-.1, 1.25, -.76, .1, 1.25, -.76, .02, .02, '#33343c'); b.limb(.3, .8, -.95, .3, 1.75, -.95, .015, .015, '#cdd2da'); b.rbox(.3, 1.5, -1.09, .02, .22, .28, .01, '#ffd24a'); },
};
const riders = new Map(), keep = (k, g) => { riders.set(k, g); if (riders.size > 170) riders.delete(riders.keys().next().value); };
const lb = (b, x1, y1, z1, x2, y2, z2, r1, r2, c, m) => b.limb(x1, y1, z1, x2, y2, z2, r1 * .8, r2 * .8, c, m); // tay chân thon
// sọc đôi chạy dọc một đoạn tay chân, lệch ra ngoài
function duo(b, c, x1, y1, z1, x2, y2, z2, off) { for (const d of [-.016, .016]) b.limb(x1 + off, y1, z1 + d, x2 + off * .85, y2, z2 + d, .008, .008, c); }
const INK = { ca: ['#c8412f', '#2a3a4a'], song: ['#2a5f9c', '#2a3a4a'], rong: ['#1f4a3a', '#26303a', '#8a2f2a'], day: ['#2f5a3a', '#26303a'] };
function tattoo(b, o, side, x1, y1, z1, x2, y2, z2, r) { const c = INK[o.ink]; if (!c || (o.ink !== 'rong' && o.ink !== 'day' && side < 0)) return; const n = o.ink === 'rong' ? 9 : 6; for (let i = 0; i < n; i++) { const t = (i + .5) / n, a = i * 2.1, u = r * .78; b.blob(x1 + (x2 - x1) * t + Math.cos(a) * u, y1 + (y2 - y1) * t, z1 + (z2 - z1) * t + Math.sin(a) * u, r * .5, r * .42, r * .5, c[i % c.length]); } }
function shoe(b, x, y, z, o, def) { const c = o.shoes || def; if (o.flip) { b.rbox(x, y, z, .13, .035, .27, .015, c); b.blob(x, y + .05, z + .02, .05, .035, .11, SK[o.skin || 0]); return; } const f = o.fat ? .02 : 0; b.rbox(x, y + (o.sole ? .025 : 0), z, .13 + f, .11 + f, .27 + f, .05, c); if (o.sole) b.rbox(x, y, z + .005, .14 + f, .035 + f, .285 + f, .015, o.sole); for (const d of [.03, .065]) b.rbox(x, y + .1 - d * .5 + (o.sole ? .02 : 0), z + d, .07, .012, .012, .004, tint(c, .7)); b.rbox(x, y + .012, z - .0, .134 + f, .022, .272 + f, .01, shade(c, .5)); if (o.boot) b.rbox(x, y + .08, z - .05, .125, .13, .15, .04, c); if (o.smark) for (const s of [-1, 1]) for (const d of [-.02, .03]) b.rbox(x + s * (.066 + f / 2), y + .05, z + d, .008, .055, .016, .003, o.smark); }
function sit(b, o, z, front) { // tư thế ngồi: người lái hoặc người ngồi sau
  const S = o.shirt, P = o.pants || '#2c2f3c', sk = SK[o.skin || 0], sl = o.sleeve || o.coat || o.aodai ? S : sk, sh = o.shoes || '#e8e4da';
  dress(b, .78, z, { ...o, ride: true }, front ? .12 : .06);
  for (const s of [-1, 1]) {
    const x = s * (o.fem ? .16 : .18), Sd = shade(S, .78), Pd = shade(P, .74), Pl = tint(P, .16); b.blob(x, 1.27, z + .05, .085, .08, .085, S); if (front) { b.blob(s * .315, 1.075, z + .2, .05, .02, .05, Sd); if (sl === S) b.tube(s * .33, 1.04, .2, s * .33, 1.04, .235, .046, Sd, 0, 1, 10); }
    if (front) { lb(b, x, 1.27, z + .05, s * .32, 1.05, z + .22, .072, .058, S); lb(b, s * .32, 1.05, z + .22, s * .33, 1.04, .27, .056, .046, sl); b.blob(s * .33, 1.04, .31, .055, .05, .06, o.gloves || sk); if (o.stripes) { duo(b, o.stripes, x, 1.29, z + .05, s * .32, 1.07, z + .22, s * .05); if (sl === S) duo(b, o.stripes, s * .32, 1.07, z + .22, s * .33, 1.06, .27, s * .042); } if (sl !== S) tattoo(b, o, s, s * .32, 1.05, z + .22, s * .33, 1.04, .27, .05); if (o.watch && s < 0) b.tube(s * .33 - .05, 1.04, .22, s * .33 + .05, 1.04, .22, .05, o.watch, 0, 1, 10); }
    else { lb(b, x, 1.27, z + .05, s * .26, 1.04, z + .16, .066, .052, S); lb(b, s * .26, 1.04, z + .16, s * .17, .98, z + .36, .05, .042, sl); b.blob(s * .16, .98, z + .39, .05, .045, .05, sk); }
    const kx = front ? .19 : .26, kz = z + (front ? .42 : .36); lb(b, s * .09, .83, z + .02, s * kx, .76, kz, .105, .08, P); lb(b, s * kx, .76, kz, s * (kx - .01), .38, kz - .1, .078, .055, o.shorts ? sk : P); b.blob(s * kx, .815, kz + .01, .045, .02, .05, Pl); b.blob(s * (kx - .005), .69, kz - .06, .058, .022, .045, Pd); if (!o.shorts) b.tube(s * (kx - .01), .37, kz - .1, s * (kx - .01), .41, kz - .092, .052, Pd, 0, 1, 10); b.limb(s * (kx + .052), .77, kz - .24, s * (kx + .062), .77, kz - .06, .012, .01, Pd); shoe(b, s * (kx - .01), .27, kz - .04, o, sh); if (o.pst) { duo(b, o.pst, s * .13, .86, z + .02, s * kx, .79, kz, s * .06); if (!o.shorts) duo(b, o.pst, s * kx, .76, kz, s * (kx - .01), .38, kz - .1, s * .056); } if (o.shorts && o.ink === 'day') tattoo(b, o, s, s * kx, .7, kz, s * (kx - .01), .42, kz - .09, .055); if (o.pockets) b.rbox(s * (kx + .05), .7, kz - .16, .04, .11, .13, .02, shade(P, .85));
    if (o.aodai) lb(b, s * .1, .86, z + .1, s * kx * 1.05, .62, kz - .02, .1, .07, S);
  }
  head(b, 1.62, z + .1, o);
}
export function riderGeo(o) {
  const key = 'r' + JSON.stringify(o); if (riders.has(key)) return riders.get(key);
  const b = new Builder(); sit(b, o, -.2, true); if (o.cargo && !o.pass) CARGO[o.cargo.k](b, o.cargo); if (o.pass) sit(b, o.pass, -.6, false);
  if (o.load) { b.rbox(0, .8, -.74, .74, .28, .44, .07, '#a9763f', M.WOOD); for (let i = 0; i < 9; i++) b.blob(-.27 + (i % 4) * .18, 1.1 + (i > 5 ? .1 : 0), -.83 + (i % 2) * .18, .1, .1, .1, o.load); }
  const g = b.build(); keep(key, g); return g;
}
export function walkerGeo(o) { // thân, tay, đùi, cẳng chân tách rời để cử động mềm
  const key = 'w' + JSON.stringify(o); if (riders.has(key)) return riders.get(key);
  const S = o.shirt, P = o.pants || '#2c2f3c', sk = SK[o.skin || 0], sl = o.sleeve || o.coat || o.aodai ? S : sk, b = new Builder(); b.push(0, -.72, 0);
  dress(b, .72, 0, o); if (o.aodai) { b.rbox(0, .16, .1, .34, .66, .045, .02, S, 0, -.05); b.rbox(0, .16, -.1, .34, .66, .045, .02, S, 0, .05); }
  if (o.pole) { lb(b, .16, 1.35, -.95, .16, 1.35, .95, .025, .025, '#a9763f'); for (const s of [-1, 1]) { b.tube(.16, 1.35, s * .88, .16, .55, s * .88, .012, '#8a6a4a'); b.cyl(.16, .35, s * .88, .2, .18, '#c69a63', M.WOOD, 1.3, 14); for (let i = 0; i < 6; i++) b.blob(.16 + Math.cos(i * 1.05) * .13, .58, s * .88 + Math.sin(i * 1.05) * .13, .085, .085, .085, i % 2 ? '#e8b13a' : '#6fae3f'); } }
  head(b, 1.56, .01, o); b.pop();
  const arm = s => { const a = new Builder(); a.blob(0, 0, 0, .082, .08, .082, S); lb(a, 0, 0, 0, s * .045, -.23, -.01, .07, .056, S); lb(a, s * .045, -.23, -.01, s * .05, -.43, .07, .054, .044, sl); a.blob(s * .05, -.48, .085, .048, .055, .05, o.gloves || sk); { const Sd = shade(S, .78); a.blob(s * .045, -.215, .025, .04, .016, .035, Sd); if (sl === S) a.tube(s * .049, -.4, .055, s * .05, -.43, .07, .046, Sd, 0, 1, 10); else a.tube(s * .043, -.19, -.008, s * .045, -.225, -.01, .056, Sd, 0, 1, 10); a.blob(s * .02, -.5, .12, .016, .03, .018, o.gloves || shade(sk, .88)); } if (o.stripes) { duo(a, o.stripes, 0, .03, 0, s * .045, -.23, -.01, s * .058); if (sl === S) duo(a, o.stripes, s * .045, -.23, -.01, s * .05, -.43, .07, s * .044); } if (sl !== S) tattoo(a, o, s, s * .045, -.23, -.01, s * .05, -.43, .07, .046); if (o.watch && s < 0) a.tube(s * .05, -.4, .055, s * .05, -.435, .07, .05, o.watch, 0, 1, 10); if (o.phone && s < 0) { a.rbox(s * .05, -.56, .14, o.wide ? .12 : .07, .15, .02, .008, o.phone, 0, -.5); a.rbox(s * .05, -.55, .152, o.wide ? .1 : .055, .125, .008, .003, '#8fd0f0', M.GLOW, -.5); } if (o.wand && s > 0) a.limb(.05, -.48, .09, .06, -.62, .42, .02, .018, '#f4f4f4'); if (o.carry && s < 0) { a.rbox(-.06, -.78, .08, .12, .24, .32, .05, o.carry); a.limb(-.06, -.53, .0, -.06, -.53, .16, .014, .014, '#33343c'); } return a.build(); };
  const th = new Builder(), shn = new Builder(); lb(th, 0, 0, 0, 0, -.32, .01, .1, .075, P); lb(shn, 0, 0, 0, 0, -.3, -.01, .074, .055, o.shorts ? sk : P); { const Pd = shade(P, .74), Pl = tint(P, .16); for (const s of [-1, 1]) { th.limb(s * .07, -.02, .03, s * .072, -.15, .01, .012, .008, Pd); th.blob(s * .02, -.12, .07, .025, .08, .014, Pl); } th.blob(0, -.3, .055, .045, .018, .02, Pd); th.rbox(.04, -.14, -.085, .06, .07, .012, .005, Pd); if (!o.shorts) { shn.tube(0, -.31, -.01, 0, -.27, -.008, .052, Pd, 0, 1, 10); shn.blob(0, -.2, .045, .03, .012, .016, Pd); } } shoe(shn, 0, -.41, .045, o, '#3a2a24'); if (o.shorts && o.ink === 'day') tattoo(shn, o, 1, 0, -.06, 0, 0, -.26, -.01, .055); if (o.pst) for (const s of [-1, 1]) { duo(th, o.pst, 0, 0, 0, 0, -.32, .01, s * .078); if (!o.shorts) duo(shn, o.pst, 0, 0, 0, 0, -.3, -.01, s * .056); } if (o.pockets) for (const s of [-1, 1]) th.rbox(s * .075, -.28, 0, .03, .12, .12, .012, shade(P, .85));
  const g = { body: b.build(), armL: arm(-1), armR: arm(1), thigh: th.build(), shin: shn.build(), sh: o.fem ? .16 : .18 }; keep(key, g); return g;
}

/* ---------- ngành nghề ---------- */
const W_ = '#f7f5ee';
export const JOBS = [
  { id: 'taixe', name: 'Tài xế công nghệ', desc: 'Giao đồ ăn, chở khách khắp phố', colors: ['#2fae4e', '#2b7fd0', '#e76a9c', '#e2452b', '#f0b323', '#8a4fb0'], model: 'ga', acc: ['mask', 'gloves'], o: c => ({ shirt: c, vest: shade(c, .72), pants: '#25262e', sleeve: true }), cargo: 'box' },
  { id: 'yte', name: 'Nhân viên y tế', desc: 'Đưa thuốc gấp giữa các bệnh viện', colors: ['#5fae9c', '#4a90c4', '#8ab4d8', '#e79ab4', '#6a7fb8', '#7bb86a'], model: 'ga', acc: ['steth', 'mask'], o: c => ({ shirt: W_, under: c, coat: true, pants: c, shoes: W_ }), cargo: 'med' },
  { id: 'giaovien', name: 'Giáo viên', desc: 'Đưa đón học trò, chở bài kiểm tra', colors: ['#fbfbf6', '#c76a9c', '#4a8fc4', '#7a5ab0', '#d8554a', '#3f9a78'], model: 'y', acc: ['glasses', 'satchel'], o: (c, f) => f ? { shirt: c, aodai: true, pants: W_, collar: c } : { shirt: c, sleeve: true, collar: W_, buttons: W_, belt: '#4a2f1c', pants: '#2f3548' }, cargo: 'books' },
  { id: 'traicay', name: 'Bán trái cây', desc: 'Lấy trái cây ở chợ, giao tận nhà', colors: ['#6a4a7a', '#8a5a3a', '#3f7a5a', '#b04a5a', '#3a5a8a', '#2a2a30'], model: 'so', acc: ['khan', 'mask'], hat: { non: true }, o: c => ({ shirt: c, sleeve: true, buttons: '#e8d9a8', pants: '#22222a', shoes: '#8a6a4a' }), cargo: 'fruit' },
  { id: 'thodien', name: 'Thợ điện nước', desc: 'Chạy tới nhà khách sửa chữa', colors: ['#2f5f9c', '#e06a1f', '#4a6a4a', '#5a5a66', '#b9402f', '#c9982a'], model: 'co', acc: ['gloves', 'glasses'], hat: { hard: '#f0c23c' }, o: c => ({ shirt: '#d9d4c4', bib: c, pants: c, shoes: '#5a3a24' }), cargo: 'tool' },
  { id: 'buuta', name: 'Bưu tá', desc: 'Phát thư và bưu phẩm', colors: ['#f0b323', '#2b6fb8', '#3f8a5a', '#c8412f', '#e07a2a', '#6a5a9c'], model: 'so', acc: ['satchel', 'badge'], hat: { cap: 1 }, o: c => ({ shirt: c, collar: '#1d3f7a', buttons: '#1d3f7a', belt: '#33343c', pants: '#1d3f7a' }), cargo: 'mail' },
  { id: 'huongdan', name: 'Hướng dẫn viên', desc: 'Chở du khách tham quan Mỹ Tho', colors: ['#3fa8a0', '#e8703a', '#e0b030', '#4a8fd0', '#d8558a', '#6fae3f'], model: 'y', acc: ['badge', 'camera', 'glasses'], hat: { bucket: '#d9c79a' }, o: c => ({ shirt: c, collar: W_, buttons: W_, pants: '#b9a47a', shoes: W_ }), cargo: 'luggage' },
  { id: 'daubep', name: 'Đầu bếp hủ tiếu', desc: 'Nấu xong là mang đi giao nóng hổi', colors: ['#c8321f', '#2f7d4a', '#2f5f9c', '#e0a21c', '#7a3f8c', '#33343c'], model: 'co', acc: ['khan', 'gloves'], hat: { chef: true }, o: c => ({ shirt: W_, apron: c, buttons: c, sleeve: true, collar: c, pants: '#33343c' }), cargo: 'noodle' },
];
export const ACCS = { mask: ['Khẩu trang', { mask: '#9fc4d8' }], gloves: ['Găng tay', { gloves: '#33343c' }], steth: ['Ống nghe', { steth: true }], glasses: ['Mắt kính', { glasses: true }], satchel: ['Túi đeo chéo', { satchel: '#8a5a34' }], khan: ['Khăn rằn', { khan: true }], badge: ['Thẻ tên', { badge: true }], camera: ['Máy ảnh', { camera: true }] };
function shade(h, k) { const n = parseInt(h.slice(1), 16), f = s => Math.round(((n >> s) & 255) * k).toString(16).padStart(2, '0'); return '#' + f(16) + f(8) + f(0); }
// trang phục đầy đủ của người chơi: đi bộ đội mũ nghề, lên xe đội nón bảo hiểm
export function playerLook(p, riding, pass) {
  const J = JOBS.find(j => j.id === p.job), c = p.color, f = p.sex === 'nu', o = { ...J.o(c, f), skin: p.skin || 0 }; if (f) { o.fem = true; o[p.sexHair || 'long'] = true; }
  for (const a of p.acc || []) if (ACCS[a]) Object.assign(o, ACCS[a][1]);
  const E = p.eq || {}, Y = p.body || {}, W = k => { const l = gearLook(p, k); if (l) Object.assign(o, l); };
  if (E.top) { for (const k of ['vest', 'under', 'coat', 'aodai', 'collar', 'buttons', 'belt', 'apron', 'bib', 'sleeve']) delete o[k]; W('top'); } if (E.pants) { delete o.bib; W('pants'); } if (E.bag) delete o.satchel; if (E.neck) delete o.khan;
  for (const k of ['shoes', 'eyes', 'face', 'neck', 'hands', 'bag']) W(k);
  if (Y.hc) o.hair = Y.hc; if (Y.hs) { delete o.long; delete o.bun; if (Y.hs === 'long' || Y.hs === 'bun') o[Y.hs] = true; else if (Y.hs !== 'short') o.hs = Y.hs; } if (Y.ink) o.ink = Y.ink; if (Y.lip) o.lip = Y.lip; if (Y.eye) o.eyeC = Y.eye; if (Y.blush) o.blush = Y.blush; if (Y.beard) o.beard = Y.beard;
  if (riding) { o.helmet = p.job === 'taixe' || p.job === 'buuta' ? c : p.job === 'giaovien' && c === '#fbfbf6' ? '#e7a0b8' : p.job === 'thodien' ? '#f0c23c' : p.job === 'yte' ? W_ : c; if (o.helmet === W_) o.stripe = c; W('helmet'); } else if (E.hat) W('hat'); else if (J.hat && !E.top) Object.assign(o, J.hat.cap ? { cap: c, band: '#1d3f7a' } : J.hat);
  if (riding) { if (pass) delete o.bag; } else W('phone');
  if (pass) o.pass = pass; else if (riding) o.cargo = { k: J.cargo, c, b: { c, d: shade(c, .7), i: '#fdf3da' } }; return o;
}

const rnd = a => a[Math.floor(Math.random() * a.length)];
const SHIRTS = ['#d9577a', '#e07a9a', '#3f8a78', '#2f6f9c', '#c9ccd2', '#7a8f5a', '#8a5a9c', '#d9a441', '#b9402f', '#e8e2d2', '#46506e', '#5fae9c'];
const HELMS = ['#e9dfc8', '#5fae9c', '#d4453a', '#2f3440', '#e7a0b8', '#4a7fc4', '#f0f0ea', '#c98a2a'], MASKS = ['#9fc4d8', '#2a2a30', '#e7c4d0', '#e8e8e2', null, null];
const casual = () => { const f = Math.random() < .5, o = { shirt: rnd(SHIRTS), pants: rnd(['#2c2f3c', '#3b4a68', '#4a4038', '#22222a']), skin: Math.floor(Math.random() * 3), sleeve: Math.random() < .5, hair: rnd(HAIR) }; if (f) { o.fem = true; o[Math.random() < .7 ? 'long' : 'bun'] = true; } if (Math.random() < .3) o.collar = '#f4f0e4'; if (Math.random() < .15) o.glasses = true; return o; };
const POOL = Array.from({ length: 34 }, () => { const o = { ...casual(), helmet: rnd(HELMS) }, m = rnd(MASKS); if (m) o.mask = m; if (Math.random() < .3) o.stripe = rnd(['#b3202a', '#f4f4ea', '#2b7fd0']); if (Math.random() < .2) o.pass = { ...casual(), helmet: rnd(HELMS) }; else if (Math.random() < .14) o.load = rnd(['#e8b13a', '#6fae3f', '#8a4f8f', '#d9512f']); return o; });
POOL.push({ shirt: '#fbfbf6', pants: '#fbfbf6', long: true, fem: true, aodai: true, helmet: '#e7a0b8' }, { shirt: '#6a4a7a', pants: '#22222a', non: true, bun: true, fem: true, sleeve: true, load: '#6fae3f' }, { shirt: '#8a5a3a', pants: '#22222a', non: true, khan: true, sleeve: true });
for (const j of JOBS.slice(1)) POOL.push(playerLook({ job: j.id, color: rnd(j.colors), sex: Math.random() < .5 ? 'nu' : 'nam', acc: [rnd(j.acc)] }, true));
export const brandRider = id => { const b = BRANDS.find(x => x.id === id); return { shirt: b.c, vest: b.d, pants: '#25262e', helmet: b.c, mask: '#25262e', sleeve: true, cargo: { k: 'box', b: { c: b.c, d: b.d, i: b.i } }, skin: 0 }; };
export function randomRig() {
  const tech = Math.random() < .28, m = rnd(MODELS), br = rnd(BRANDS).id, o = tech ? brandRider(br) : rnd(POOL);
  return { model: m.id, paint: rnd(m.paints), rider: o, brand: tech ? br : null, noHelmet: !tech && !o.helmet };
}
export const PEDS = [
  { shirt: '#fbfbf6', pants: '#fbfbf6', long: true, fem: true, aodai: true, carry: '#5a3a2a' }, { shirt: '#fbfbf6', pants: '#fbfbf6', long: true, fem: true, aodai: true, non: true },
  { shirt: '#fbfbf6', pants: '#27304f', scarf: '#d8261c', bag: '#2f6fc4' }, { shirt: '#fbfbf6', pants: '#27304f', scarf: '#d8261c', long: true, fem: true, bag: '#e76a9c' },
  { shirt: '#6a4a7a', pants: '#22222a', non: true, bun: true, fem: true, sleeve: true, buttons: '#e8d9a8' }, { shirt: '#8a6a4a', pants: '#22222a', non: true, sleeve: true, pole: true, khan: true },
  { shirt: '#3f8a78', pants: '#3b4a68', collar: '#f4f0e4' }, { shirt: '#d9a441', pants: '#4a4038', glasses: true }, { shirt: '#c9ccd2', pants: '#2c2f3c', hair: '#b9b6b2', buttons: '#777' }, { shirt: '#2f6f9c', pants: '#c9b98a', hair: '#c99a4a', camera: true, bucket: '#d9c79a' }, { shirt: '#e07a9a', pants: '#3b4a68', long: true, fem: true, satchel: '#8a5a34' },
  ...JOBS.slice(1).map((j, i) => playerLook({ job: j.id, color: j.colors[i % 6], sex: i % 2 ? 'nu' : 'nam', acc: [j.acc[0]] }, false)),
];
export const POLICE = { shirt: '#d9b06a', pants: '#cfa45c', cap: '#d9b06a', band: '#b3202a', sleeve: true, belt: '#4a2f1c', collar: '#b3202a', buttons: '#f0d890', wand: true, shoes: '#1d1c22' };

export const SCALE = 1.14;
// bóng mờ sát chân, nhân vào màu nền nên không che mất vân gạch
const blobM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  vertexShader: 'varying vec2 u; void main(){u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; void main(){float d=dot(u,u); float k=1.-smoothstep(.15,1.,d); gl_FragColor=vec4(vec3(1.-k*.58),1.);}' });
const blobG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
export function footShadow(g, w, l, z = 0) { const m = new THREE.Mesh(blobG, blobM); m.scale.set(w, 1, l); m.position.set(0, .035, z); m.renderOrder = 2; g.add(m); return m; }
const STEP = Math.PI / 24; // 48 hướng xoay
const snap = a => Math.round(a / STEP) * STEP;
export class BikeView {
  constructor(scene, mat, rig) {
    this.g = new THREE.Group(); this.lean = new THREE.Group(); this.g.add(this.lean); this.g.scale.setScalar(SCALE);
    this.body = new THREE.Mesh(undefined, mat); this.front = new THREE.Mesh(undefined, mat); this.rider = new THREE.Mesh(undefined, mat);
    this.front.position.z = .6; for (const m of [this.body, this.front, this.rider]) { m.castShadow = true; m.receiveShadow = true; this.lean.add(m); }
    this.set(rig); footShadow(this.g, .8, 2.3); scene.add(this.g); this.t = Math.random() * 9;
  }
  set(rig) { this.rig = rig; const g = bikeGeo(rig.model, rig.paint); this.body.geometry = g.body; this.front.geometry = g.front; if (rig.rider) this.rider.geometry = riderGeo(rig.rider); this.rider.visible = !!rig.rider; }
  pose(x, y, z, yaw, steer, lean, pitch = 0) { this.t += .13; this.g.position.set(x, y, z); this.g.rotation.y = snap(yaw); this.lean.rotation.set(pitch, 0, lean); this.front.rotation.y = Math.max(-.75, Math.min(.75, steer)); const r = this.rider; r.rotation.set(-pitch * 1.6, steer * .12, -lean * .3); r.position.y = Math.sin(this.t) * .008; }
}
export class WalkView {
  constructor(scene, mat, o) {
    const m = () => { const k = new THREE.Mesh(undefined, mat); k.castShadow = true; k.receiveShadow = true; return k; };
    this.g = new THREE.Group(); this.g.scale.set(1.1, 1.17, 1.1); this.hip = new THREE.Group(); this.g.add(this.hip); this.body = m(); this.aL = m(); this.aR = m(); this.tL = m(); this.tR = m(); this.sL = m(); this.sR = m(); this.hip.add(this.body); this.body.add(this.aL, this.aR); this.hip.add(this.tL, this.tR); this.tL.add(this.sL); this.tR.add(this.sR);
    this.tL.position.set(-.09, .02, 0); this.tR.position.set(.09, .02, 0); this.sL.position.y = this.sR.position.y = -.33; this.set(o); footShadow(this.g, .85, .75); scene.add(this.g); this.t = Math.random() * 6; this.k = 0; this.yaw = null;
  }
  set(o) { this.pole = o.pole; const g = walkerGeo(o); this.body.geometry = g.body; this.aL.geometry = g.armL; this.aR.geometry = g.armR; this.tL.geometry = this.tR.geometry = g.thigh; this.sL.geometry = this.sR.geometry = g.shin; this.aL.position.set(-g.sh, .5, 0); this.aR.position.set(g.sh, .5, 0); }
  pose(x, y, z, yaw, speed, dt) {
    this.t += dt * (speed > .05 ? 2.6 + speed * 3 : 1.6); this.k += ((speed > .05 ? Math.min(1, .55 + speed * .25) : 0) - this.k) * Math.min(1, dt * 9); if (this.yaw === null) this.yaw = yaw; let d = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)); this.yaw += d * Math.min(1, dt * 10);
    const k = this.k, s = Math.sin(this.t), c = Math.cos(this.t), br = Math.sin(this.t * .9) * .012 * (1 - k);
    this.tL.rotation.x = -s * .55 * k; this.tR.rotation.x = s * .55 * k; this.sL.rotation.x = Math.max(0, c) * .85 * k; this.sR.rotation.x = Math.max(0, -c) * .85 * k;
    this.aL.rotation.set(s * .5 * k, 0, -.09 - br); this.aR.rotation.set(-s * .5 * k, 0, .09 + br); if (this.pole) this.aR.rotation.x = -2.2;
    this.body.rotation.set(.05 * k, s * .09 * k, 0); this.hip.position.y = .74 + Math.abs(c) * .035 * k + br * .6; this.hip.rotation.z = s * .03 * k;
    this.g.position.set(x, y, z); this.g.rotation.y = this.yaw;
  }
}
// ô tô và xe ba gác
const autos = new Map();
export function carGeo(c, taxi) { // xe con bo tròn: nắp ca pô, kính, lưới tản nhiệt, gương, tay nắm, gạt nước, biển số
  const k = 'c' + c + !!taxi; if (autos.has(k)) return autos.get(k); const b = new Builder(), G = M.GLOSS, D = shade(c, .6), H = tint(c, .3), BK = '#1b1b21', GL = '#26343f', GH = '#6f96a8', CH = '#d5dae0';
  b.rbox(0, .3, 0, 1.74, .5, 4.1, .2, c, G); b.rbox(0, .5, -.15, 1.76, .3, 3.5, .14, c, G); b.rbox(0, .68, 1.35, 1.56, .16, 1.25, .1, c, G, .07); b.rbox(0, .72, -1.62, 1.56, .14, .85, .09, c, G, -.03); b.rbox(0, .2, 0, 1.62, .16, 3.9, .06, BK);
  b.trap(0, .76, -.36, 1.54, .58, 2.5, 1.3, 1.45, -.06, GL); b.rbox(0, 1.27, -.42, 1.32, .13, 1.55, .06, c, G); b.rbox(0, 1.38, -.42, 1.06, .03, 1.2, .015, H, G); // khoang kính và nóc
  for (const s of [-1, 1]) {
    for (const [z0, y0, z1, y1] of [[.8, .82, .3, 1.32], [-.36, .82, -.4, 1.34], [-1.52, .82, -1.12, 1.32]]) b.limb(s * .755, y0, z0, s * .665, y1, z1, .04, .035, c, G);
    b.limb(s * .757, 1.12, .3, s * .772, .92, .1, .014, .014, GH); b.limb(s * .757, 1.14, -.55, s * .775, .92, -.75, .014, .014, GH); b.limb(s * .765, .85, .72, s * .765, .85, -1.4, .018, .018, CH);
    for (const z of [.62, -.38, -1.3]) b.rbox(s * .878, .36, z, .012, .46, .014, .004, D); for (const z of [-.2, -1.08]) b.rbox(s * .885, .68, z, .03, .035, .16, .012, CH); b.rbox(s * .88, .4, -.35, .02, .05, 2.0, .01, D);
    b.limb(s * .8, .9, .62, s * .93, .95, .6, .02, .02, BK); b.rbox(s * .97, .88, .6, .13, .14, .18, .05, c, G); b.rbox(s * .97, .905, .512, .1, .09, .012, .005, '#9fb6c6');
    b.rbox(s * .62, .56, 1.98, .42, .17, .16, .06, '#fff2c8', M.LAMP); b.rbox(s * .62, .545, 1.95, .47, .21, .16, .06, BK); b.rbox(s * .76, .42, 2.0, .13, .08, .08, .03, '#ff9a2c', M.LAMP); b.rbox(s * .6, .3, 2.03, .16, .1, .06, .03, '#e9e4d0', M.LAMP);
    b.rbox(s * .64, .56, -2.0, .4, .19, .12, .05, '#ff2f22', M.LAMP); b.rbox(s * .5, .58, -2.03, .1, .09, .08, .02, '#ffb03a', M.LAMP); b.limb(s * .5, .24, -1.98, s * .5, .24, -2.1, .045, .045, CH);
    for (const z of [-1.27, 1.28]) { b.tube(s * .72, .34, z, s * .872, .34, z, .42, BK, 0, 1, 16); b.tube(s * .7, .33, z, s * .895, .33, z, .33, '#17161b', 0, 1, 16); b.tube(s * .88, .33, z, s * .905, .33, z, .22, '#8f959f', 0, 1, 14); for (let i = 0; i < 5; i++) { const a = i * 1.257; b.tube(s * .91, .33, z, s * .91, .33 + Math.cos(a) * .2, z + Math.sin(a) * .2, .032, CH, 0, 1, 5); } b.tube(s * .9, .33, z, s * .925, .33, z, .05, '#4a4e57', 0, 1, 8); }
    b.limb(s * .08, .85, .8, s * .5, .92, .72, .012, .01, BK);
  }
  b.rbox(0, .44, 2.0, .82, .24, .1, .04, BK); for (let i = 0; i < 3; i++) b.rbox(0, .48 + i * .065, 2.045, .76, .022, .02, .008, CH); b.blob(0, .6, 2.06, .06, .06, .02, CH); b.rbox(0, .3, 2.06, .52, .13, .02, .006, '#f4f4ee'); b.rbox(0, .5, -2.05, .52, .15, .02, .006, '#f4f4ee'); for (const z of [2.073, -2.063]) for (let i = 0; i < 6; i++) b.box(-.19 + i * .075, z > 0 ? .33 : .535, z, .04, .07, .008, '#26262c'); b.limb(-.55, .74, 1.0, -.4, .765, 1.85, .01, .01, D); b.limb(.55, .74, 1.0, .4, .765, 1.85, .01, .01, D);
  b.limb(-.4, .96, .71, -.15, 1.2, .47, .014, .014, GH); b.limb(-.28, .94, .73, -.05, 1.18, .49, .012, .012, GH); b.limb(.3, 1.38, -1.05, .3, 1.62, -1.25, .012, .008, BK);
  if (taxi) { b.rbox(0, 1.42, -.2, .66, .2, .26, .05, '#ffe27a', M.LAMP); b.rbox(0, 1.47, -.065, .42, .09, .01, .004, '#c8261c'); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) for (const q of [0, 1]) if ((i + q) % 2) b.rbox(s * .888, .5 + q * .08, .55 - i * .2, .012, .08, .2, .003, '#f4f4ea'); }
  const g = b.build(); autos.set(k, g); return g;
}
export function baGacGeo() { // xe ba gác chở trái cây
  if (autos.has('bg')) return autos.get('bg'); const b = new Builder(); b.box(0, .5, -.75, 1.25, .1, 1.9, '#3f6fa8'); for (const s of [-1, 1]) { b.box(s * .6, .6, -.75, .06, .36, 1.9, '#3f6fa8'); b.tyre(s * .55, .32, -.8, .27, '#17161b'); } for (let i = 0; i < 34; i++) b.blob((i % 5) * .22 - .44, .72 + (i > 19 ? .22 : 0), -1.5 + Math.floor((i % 20) / 5) * .42 + .1, .17, .17, .19, ['#7ea05a', '#e8b13a', '#8fae4a'][i % 3]);
  b.tyre(0, .32, 1.15, .27, '#17161b'); b.tube(0, .32, 1.15, 0, 1.0, .85, .05, SV); b.tube(-.36, 1.05, .78, .36, 1.05, .78, .035, SV); b.box(0, .45, .55, .25, .3, .7, '#b9402f'); b.box(0, .74, .35, .34, .1, .4, DK); b.box(0, .85, 1, .2, .15, .1, '#fff2c8', M.LAMP);
  b.tube(0, .82, .3, 0, 1.3, .36, .2, '#6a7f5a'); for (const s of [-1, 1]) { b.tube(s * .22, 1.26, .38, s * .33, 1.06, .76, .06, '#cf9468'); b.tube(s * .12, .82, .35, s * .2, .7, .7, .09, '#2c2f3c'); b.tube(s * .2, .7, .7, s * .2, .4, .62, .07, '#2c2f3c'); } head(b, 1.6, .38, { non: true, skin: 2 }); b.blob(0, 1.25, .36, .2, .1, .14, '#6a7f5a');
  const g = b.build(); autos.set('bg', g); return g;
}
