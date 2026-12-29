// Xe máy, tài xế, người đi bộ. Mặt trước luôn hướng về +z.
import * as THREE from '../vendor/three.module.min.js';
import { U } from './render.js';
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
// thêm mẫu mới thì thêm vào cuối danh sách phụ, xem newBody
export const MODELS = [
  { id: 'so', name: 'Xe số', paints: ['#b3202a', '#1f4f9c', '#2a2a30', '#1f7f5a', '#c9ccd2', '#d8702a'] },
  { id: 'co', name: 'Xe số cổ', paints: ['#5fae9c', '#e3c25a', '#b9402f', '#3a6fa8', '#d9d2bd', '#4a7f4a'] },
  { id: 'ga', name: 'Tay ga', paints: ['#2a5fb8', '#c4282f', '#e8e8e6', '#33343c', '#8b8f98', '#d98a2a'] },
  { id: 'y', name: 'Ga kiểu Ý', paints: ['#7fd0b4', '#e8c43c', '#f0e7d2', '#d4553c', '#e79ab4', '#4a9fc4'] },
  { id: 'sh', name: 'Ga bánh lớn', paints: ['#f0eee6', '#2a2c34', '#b3202a', '#3a4f6b', '#8f9a94', '#6b4a3a'] },
  { id: 'gt', name: 'Ga thể thao', paints: ['#d8261c', '#1f5fd0', '#26272e', '#f0f0ea', '#f08a1c', '#3fa85a'] },
  { id: 'dien', name: 'Xe máy điện', paints: ['#e9edf0', '#35b8a8', '#f0c232', '#e8607a', '#4a6fd8', '#2c2f38'] },
  { id: 'ex', name: 'Côn tay phố', paints: ['#1f5fd0', '#d8261c', '#26272e', '#f0f0ea', '#2fa35a', '#f0a51c'] },
  { id: 'pkl', name: 'Phân khối lớn', paints: ['#3fae3a', '#d8261c', '#1f2026', '#2456c8', '#f0f0ea', '#f07a1c'] },
  { id: 'con', name: 'Tay côn', paints: ['#1f1f26', '#c4282f', '#e06a1f', '#2456a8', '#5a8f2f', '#9aa0a8'] },
];
const DK = '#1d1c22', GR = '#8f949e', SV = '#cdd2da', SK = ['#f0c49a', '#e3ae82', '#cf9468'];

const bikes = new Map();
export function bikeGeo(model, paint) {
  const key = model + paint; if (bikes.has(key)) return bikes.get(key);
  const b = new Builder(true), f = new Builder(true), C = paint, D = shade(paint, .62), H = tint(paint, .45), G = M.GLOSS, sc = /^(ga|y|sh|gt|dien)$/.test(model), old = !/^(sh|gt|dien|ex|pkl)$/.test(model), ev = model === 'dien', r = wheelR(model), fat = model === 'pkl' ? 1.5 : model === 'ex' || model === 'gt' ? 1.15 : 1, BK = '#1b1b21', CR = '#aab0ba';
  const wheel = new Builder(true); { const g = wheel, n = sc || !old ? 5 : 9; g.tyre(0, 0, 0, r * .86, '#141318'); if (fat > 1) for (const e of [-1, 1]) g.tyre(e * .03 * fat, 0, 0, r * .85, '#1c1b21'); g.ring(0, 0, 0, r * .72, .5, model === 'pkl' ? C : SV); for (let i = 0; i < n; i++) { const a = i * 6.283 / n; g.tube(0, 0, 0, 0, Math.cos(a) * r * .7, Math.sin(a) * r * .7, n === 5 ? .032 : .012, n === 5 ? CR : SV, 0, 1, 4); } g.tube(-.075, 0, 0, .075, 0, 0, ev ? .13 : .07, ev ? '#5a5f68' : GR, 0, 1, 8); g.tube(.05, 0, 0, .065, 0, 0, r * .4, '#7d828c', 0, 1, 12); g.box(0, r * .84, 0, .09 * fat, .03, .07, '#34333a'); }
  // khung sườn, máy, ống xả, giảm xóc
  b.limb(-.1, r, -.62, -.1, .4, 0, .034, .034, BK); b.limb(.1, r, -.62, .1, .4, 0, .034, .034, BK); if (!ev) { b.limb(.15, .33, -.88, .15, .27, -.3, .062, .05, '#33343c'); b.limb(.15, .27, -.3, .1, .25, .06, .035, .03, CR); b.rbox(.19, .29, -.72, .03, .07, .3, .012, SV); }
  for (const s of [-1, 1]) { b.limb(s * .115, r + .02, -.6, s * .12, .7, -.5, .022, .022, SV); for (let i = 0; i < 3; i++) b.ring(s * .117, r + .12 + i * .07, -.575 + i * .02, .034, .5, '#d8412f'); }
  b.rbox(0, .56, -.86, .1, .05, .36, .02, BK, 0, .35); b.rbox(0, .76, -.93, .2, .09, .08, .03, '#ff2f22', M.LAMP, -.2); for (const s of [-1, 1]) { b.blob(s * .13, .74, -.92, .035, .03, .04, '#ff9a2c', M.LAMP); b.limb(s * .2, .4, -.12, s * .27, .39, -.12, .018, .018, BK); }
  b.rbox(0, .44, -1.03, .21, .17, .025, .01, '#f4f4ee', 0, .2); for (const [x, y] of [[-.05, .56], [.035, .56], [-.05, .49], [.0, .49], [.05, .49]]) b.box(x, y - .02, -1.048, .03, .045, .012, '#26262c');
  b.limb(-.14, .26, -.05, -.2, .02, -.12, .014, .014, GR);
  // biển số có khung, chắn bùn, đèn hậu, gác chân, phanh, tem xe
  b.rbox(0, .425, -1.022, .24, .2, .02, .01, '#4a4d55', 0, .2); b.limb(0, .62, -.98, 0, .47, -1.02, .02, .02, BK); for (const s of [-1, 1]) { b.rbox(s * .06, .775, -.965, .05, .05, .02, .01, '#ff7a5a', M.LAMP, -.2); b.limb(s * .16, .3, .1, s * .28, .3, .12, .02, .026, '#26262c'); } b.tube(-.075, r, -.62, -.09, r, -.62, r * .5, '#aeb4be', 0, 1, 14); b.tube(-.09, r, -.62, -.095, r, -.62, r * .2, '#5a5f68', 0, 1, 10); if (!ev) b.limb(.17, .345, -.86, .17, .345, -.93, .045, .05, '#c9ced6');
  if (!sc) { b.rbox(-.13, .27, -.3, .03, .1, .6, .015, '#2c2d34'); b.rbox(-.148, .3, -.3, .01, .03, .5, .004, SV); for (let i = 0; i < 4; i++) b.tube(-.1, .27 + i * .035, .12, .1, .27 + i * .035, .12, .1 - i * .01, i % 2 ? '#5f646e' : '#a4a9b3', 0, 1, 10); }
  if (!old) newBody(b, model, C, D, H, G, BK, CR);
  else if (sc) { const y = model === 'y', w = y ? .215 : .165, S = y ? '#7a4a2a' : '#202026';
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
  for (const s of [-.095, .095]) { f.limb(s, r, 0, s * .9, .84, -.17, .03, .034, SV); f.limb(s, r + .02, .01, s, r + .22, -.05, .042, .04, BK); }
  f.tube(.07, r, 0, .085, r, 0, r * .52, '#b4bac4', 0, 1, 14); f.tube(.085, r, 0, .09, r, 0, r * .22, '#5a5f68', 0, 1, 10); f.rbox(.1, r + .06, -.07, .04, .1, .07, .015, '#c8322a'); f.rbox(0, 1.0, -.2, .16, .05, .1, .02, BK); f.rbox(0, 1.045, -.21, .12, .012, .07, .004, '#8fd0f0', M.GLOW, .3); f.limb(.24, 1.01, -.28, .1, .8, -.05, .009, .009, BK); f.limb(-.24, 1.01, -.28, -.1, .8, -.05, .009, .009, BK); for (const s of [-1, 1]) f.blob(s * .15, .86, -.06, .035, .03, .035, '#ff9a2c', M.LAMP);
  f.rbox(0, r * 1.78, -.02, .15, .06, .5, .028, C, G, .08); f.limb(0, .8, -.15, 0, 1.0, -.22, .045, .045, BK);
  f.limb(-.32, 1.0, -.31, 0, 1.03, -.24, .022, .022, BK); f.limb(.32, 1.0, -.31, 0, 1.03, -.24, .022, .022, BK); for (const s of [-1, 1]) { f.limb(s * .27, 1.005, -.3, s * .36, 1, -.33, .032, .032, '#121216'); f.limb(s * .26, 1.02, -.26, s * .34, .985, -.23, .01, .01, SV); f.limb(s * .22, 1.03, -.27, s * .31, 1.24, -.27, .012, .012, BK); f.rbox(s * .335, 1.21, -.27, .12, .08, .025, .012, BK); f.rbox(s * .335, 1.22, -.284, .1, .06, .012, .005, '#9fb6c6'); }
  if (model === 'pkl') { f.limb(-.2, .98, -.2, .2, .98, -.2, .025, .025, BK); } else if (!old) newFace(f, model, C, D, H, G, BK, r);
  else { f.rbox(0, .84, -.13, sc ? .29 : .23, .22, .18, .08, sc || model === 'so' ? C : '#33343c', G); if (model === 'co' || model === 'y') { f.tube(0, .95, -.1, 0, .95, 0, .1, SV, 0, 1, 12); f.tube(0, .95, -.02, 0, .95, .01, .085, '#fff2c8', M.LAMP, 1, 12); } else f.rbox(0, .87, -.04, .17, .1, .03, .02, '#fff2c8', M.LAMP, -.2); }
  const g = { body: b.build(), front: f.build(), wheel: wheel.build(), r }; bikes.set(key, g); return g;
}
const wheelR = m => ({ y: .27, ga: .3, dien: .28, gt: .3, sh: .345, pkl: .34, ex: .325 })[m] || .325;
// thân các mẫu xe đời mới
function newBody(b, m, C, D, H, G, BK, CR) {
  const L = (z) => { for (const s of [-1, 1]) b.rbox(s * .09, .75, z, .1, .04, .05, .01, '#ff2f22', M.LAMP); }, ST = '#202026';
  if (m === 'sh') { // tay ga bánh lớn, dáng cao, sàn phẳng
    b.rbox(0, .46, -.52, .34, .3, .74, .07, C, G); b.rbox(0, .42, -.5, .36, .08, .6, .02, D); for (const s of [-1, 1]) { b.box(s * .176, .66, -.52, .012, .03, .5, '#d5dae0'); b.box(s * .176, .54, -.75, .012, .08, .1, D); } b.rbox(0, .28, .06, .34, .08, .52, .02, '#2c2c34'); b.rbox(0, .36, .06, .26, .02, .44, .01, '#8a8f98'); b.rbox(0, .2, -.2, .26, .2, .44, .04, '#34343c');
    b.rbox(0, .32, .42, .42, .62, .12, .04, C, G, -.24); b.rbox(0, .46, .485, .14, .34, .04, .02, D, 0, -.24); b.box(0, .8, .42, .3, .04, .03, '#d5dae0', 0, -.24); b.rbox(0, .4, .355, .36, .44, .04, .01, BK, 0, -.24); b.rbox(0, .76, -.24, .28, .1, .44, .03, ST); b.rbox(0, .79, -.62, .27, .1, .44, .03, ST); b.box(0, .8, -.42, .275, .012, .06, '#c8a878'); for (const s of [-1, 1]) b.tube(s * .13, .78, -.62, s * .12, .9, -.92, .02, '#c9ced6', 0, 1, 4); b.box(0, .89, -.92, .28, .03, .05, '#c9ced6'); L(-.93);
  } else if (m === 'gt') { // tay ga thể thao, mảng xếp chéo hai màu
    b.rbox(0, .5, -.5, .33, .22, .7, .05, C, G, .12); b.rbox(0, .44, -.46, .345, .1, .56, .02, BK, 0, .1); for (const s of [-1, 1]) { b.box(s * .174, .53, -.42, .012, .07, .42, H, G, .32); b.box(s * .176, .47, -.62, .012, .045, .26, '#f4f0e4', 0, .3); b.box(s * .16, .66, -.82, .02, .05, .3, D, 0, .28); } b.rbox(0, .28, .1, .32, .1, .4, .02, BK); b.rbox(0, .37, .04, .2, .1, .34, .02, C, G); b.rbox(0, .2, -.2, .27, .2, .46, .04, '#34343c');
    b.rbox(0, .36, .42, .4, .5, .1, .03, BK, 0, -.3); for (const s of [-1, 1]) { b.box(s * .13, .46, .5, .17, .4, .05, C, G, -.3, 0, s * .22); b.box(s * .16, .74, .46, .16, .028, .04, '#f4fbff', M.LAMP, -.3, 0, s * .5); b.box(s * .11, .4, .53, .05, .12, .04, '#ff9a2c', M.LAMP, -.3); } b.box(0, .5, .53, .1, .22, .03, D, 0, -.3); b.rbox(0, .74, -.24, .27, .09, .42, .03, ST); b.rbox(0, .8, -.62, .25, .1, .42, .03, ST, 0, .06); b.box(0, .75, -.42, .275, .03, .03, C); L(-.92);
  } else if (m === 'dien') { // xe điện: thân trơn, dải đèn, không ống xả
    b.rbox(0, .42, -.5, .32, .34, .7, .06, C, G); b.box(0, .5, -.49, .33, .03, .6, D); for (const s of [-1, 1]) { b.box(s * .163, .6, -.5, .012, .035, .44, H, G); b.box(s * .166, .44, -.3, .012, .1, .14, '#35d8c0', M.LAMP); } b.rbox(0, .24, .02, .32, .14, .62, .03, '#33353e'); b.box(0, .38, .06, .27, .015, .44, '#5a5f6a');
    b.rbox(0, .3, .42, .36, .64, .1, .04, C, G, -.2); b.box(0, .56, .475, .24, .024, .03, '#f4fbff', M.LAMP, -.2); b.box(0, .42, .48, .18, .1, .03, D, 0, -.2); b.rbox(0, .4, .36, .3, .42, .03, .01, '#3a3d47', 0, -.2); b.rbox(0, .75, -.42, .27, .1, .78, .03, '#4a4038'); b.box(0, .85, -.42, .2, .008, .6, '#6a5c50'); b.box(0, .68, -.865, .24, .03, .03, '#ff2f22', M.LAMP); L(-.88); for (const s of [-1, 1]) b.tube(s * .12, .76, -.7, s * .12, .8, -.92, .018, BK, 0, 1, 4); b.box(0, .79, -.92, .26, .03, .04, BK);
  } else if (m === 'ex') { // côn tay phố: yếm thể thao, đuôi vểnh
    b.rbox(0, .28, .04, .24, .28, .38, .04, '#3c3d46'); for (let i = 0; i < 4; i++) b.box(0, .32 + i * .06, .05, .29, .022, .3, '#cdd2da'); b.limb(0, .84, .46, 0, .5, .16, .06, .055, BK); b.limb(0, .5, .16, 0, .62, -.5, .055, .06, BK);
    b.rbox(0, .5, .16, .22, .2, .46, .04, C, G, -.5); for (const s of [-1, 1]) { b.box(s * .15, .36, .28, .035, .42, .3, C, G, -.45, 0, s * .06); b.box(s * .172, .44, .26, .012, .1, .24, H, G, -.6); b.box(s * .172, .36, .22, .012, .05, .2, '#f4f0e4', 0, -.6); b.box(s * .11, .56, -.45, .05, .14, .5, BK, 0, .2); b.box(s * .115, .68, -.72, .05, .09, .42, C, G, .26); } b.rbox(0, .7, -.26, .25, .1, .44, .03, ST); b.rbox(0, .78, -.66, .22, .09, .4, .03, ST, 0, .12); b.box(0, .78, -.86, .2, .06, .16, C, G, .3); L(-.93);
  } else { // phân khối lớn: vỏ kín, bình xăng gù, kính chắn gió
    b.rbox(0, .26, .0, .3, .34, .5, .05, '#3a3b43'); for (const s of [-1, 1]) { b.prof([[-.1, .3], [.02, .62], [.42, .86], [.62, .74], [.5, .46], [.3, .26]], .19, .13, .3, .86, C, G); b.box(s * .185, .44, .22, .015, .12, .26, BK, 0, -.5); b.box(s * .176, .6, .3, .015, .05, .3, '#f4f0e4', 0, -.35); b.box(s * .13, .56, -.35, .05, .1, .6, BK, 0, .16); }
    b.rbox(0, .62, .08, .3, .26, .46, .07, C, G, -.12); b.box(0, .87, .08, .12, .03, .3, H, G, -.12); b.rbox(0, .7, -.3, .27, .08, .4, .03, ST); b.rbox(0, .78, -.7, .22, .12, .46, .04, C, G, .26); b.rbox(0, .87, -.66, .16, .05, .28, .02, ST, 0, .26); L(-.93); b.rbox(.2, .4, -.66, .12, .13, .42, .03, '#aab0ba', M.GLOSS, .3); b.box(.2, .5, -.86, .08, .08, .04, '#1b1b21');
    b.rbox(0, .72, .62, .26, .22, .22, .06, C, G, -.3); for (const s of [-1, 1]) b.box(s * .07, .78, .735, .1, .05, .05, '#f4fbff', M.LAMP, -.3, 0, s * .3); b.box(0, .98, .5, .2, .2, .02, '#5f8296', 0, -.7);
  }
}
function newFace(f, m, C, D, H, G, BK, r) { // cụm đèn và đầu xe xoay theo tay lái
  if (m === 'sh') { f.rbox(0, .86, -.14, .32, .2, .2, .05, C, G); f.rbox(0, .88, -.03, .2, .12, .04, .02, '#fff2c8', M.LAMP); f.box(0, .86, -.02, .24, .02, .03, '#d5dae0'); f.rbox(0, 1.06, -.13, .2, .1, .03, .01, '#5f8296', 0, -.5); }
  else if (m === 'gt') { f.rbox(0, .86, -.14, .28, .17, .2, .05, BK); f.box(0, .96, -.06, .2, .1, .04, C, G, -.6); for (const s of [-1, 1]) f.box(s * .08, .88, -.03, .11, .035, .03, '#f4fbff', M.LAMP, 0, 0, s * .4); }
  else if (m === 'dien') { f.rbox(0, .86, -.13, .24, .2, .18, .05, C, G); f.tube(0, .95, -.05, 0, .95, -.02, .085, '#26272e', 0, 1, 12); f.tube(0, .95, -.04, 0, .95, -.005, .06, '#f4fbff', M.LAMP, 1, 12); }
  else { f.rbox(0, .84, -.12, .26, .2, .2, .05, C, G, -.2); f.box(0, 1.0, -.1, .16, .09, .04, BK, 0, -.6); for (const s of [-1, 1]) f.box(s * .07, .87, .0, .1, .06, .04, '#fff6d8', M.LAMP, -.2, 0, s * .35); f.box(0, .85, .0, .2, .02, .03, '#f4fbff', M.LAMP); }
}
// dựng xe đậu đủ bánh vào một Builder khác
export function parkBike(b, g, steer = .35, k = 1.1) { b.merge(g.body, 0, 0, 0, 0, k); b.merge(g.wheel, 0, g.r * k, -.62 * k, 0, k); b.merge(g.front, 0, 0, .6 * k, steer, k); b.merge(g.wheel, 0, g.r * k, .6 * k, steer, k); }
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
  b.blob(0, y, z - .012, .195, .2, .18, sk, 0, true); b.rbox(0, y - .19, z + .02, .24, .14, .27, .03, sk);
  for (const s of [-1, 1]) { b.box(s * .08, y - .045, z + .17, .05, .085, .03, E_); b.box(s * .066, y + .005, z + .176, .02, .03, .03, '#fff'); b.blob(s * .2, y - .02, z, .03, .045, .03, sk); if (!o.mask) b.blob(s * .125, y - .085, z + .152, o.blush ? .042 : .034, o.blush ? .028 : .022, .02, o.blush || '#e8907a'); if (o.eyeC) { b.blob(s * .078, y + .036, z + .178, .038, .016, .018, o.eyeC); b.blob(s * .108, y + .012, z + .176, .014, .008, .012, E_); } }
  for (const s of [-1, 1]) { b.box(s * .082, y + .062, z + .168, .07, .018, .03, hr === '#201a1c' ? '#2a1e1c' : shade(hr, .8)); b.blob(s * .205, y - .02, z + .012, .014, .024, .018, shade(sk, .78)); } b.blob(0, y - .165, z + .05, .1, .03, .09, shade(sk, .72)); // chân mày, vành tai, bóng dưới cằm
  if (o.beard && !o.mask) { const c = hr; if (o.beard !== 'goat') b.blob(0, y - .072, z + .176, .058, .013, .016, c); if (o.beard === 'goat' || o.beard === 'full') b.blob(0, y - .15, z + .135, o.beard === 'full' ? .1 : .04, .045, .05, c); if (o.beard === 'full') for (const s of [-1, 1]) b.blob(s * .13, y - .095, z + .1, .045, .08, .06, c); }
  if (o.ink === 'sen') { b.blob(.062, y - .2, z + .035, .02, .03, .03, '#e0608a'); b.blob(.066, y - .235, z + .02, .016, .016, .03, '#3f8a5a'); b.blob(-.062, y - .2, z + .035, .02, .03, .03, '#e0608a'); }
  if (o.mask) { b.blob(0, y - .085, z + .055, .155, .085, .145, o.mask, 0, true); for (const v of [-.06, -.105]) b.limb(-.07, y + v, z + .185, .07, y + v, z + .185, .006, .006, shade(o.mask, .72)); for (const s of [-1, 1]) b.limb(s * .14, y - .06, z + .09, s * .2, y + .0, z + .01, .008, .008, '#f4f0e4'); } else { b.box(0, y - .07, z + .168, .03, .035, .03, shade(sk, .84)); b.box(0, y - .128, z + .165, o.lip ? .075 : .06, o.lip ? .034 : .018, .02, o.lip || '#a8483a'); }
  // tóc
  const top = !hat, thin = hs === 'buzz' || hs === 'under' || hs === 'mohawk', back = thin ? mixc(hr, sk, hs === 'buzz' ? .3 : .45) : hr;
  if (open) { b.dome(0, y + .02, z - .015, thin ? .207 : .218, thin ? .194 : .205, thin ? .2 : .215, back);
    if (top && hs === 'part') for (const s of [-1, 1]) { b.blob(s * .1, y + .13, z + .11, .1, .08, .09, hr); b.limb(s * .1, y + .13, z + .15, s * .18, y - .01, z + .12, .05, .03, hr); }
    else if (top && hs === 'under') { b.blob(0, y + .2, z + .02, .15, .075, .19, hr, 0, true); b.blob(.05, y + .19, z + .14, .11, .06, .07, hr); }
    else if (top && hs === 'mohawk') for (let i = 0; i < 6; i++) { const a = -.35 + i * .42; b.blob(0, y + .02 + Math.cos(a - .5) * .25, z - .015 - Math.sin(a - .5) * .23, .04, .085, .075, hr); }
    else if (hs === 'curly') { for (let i = 0; i < 11; i++) { const a = i * .571; b.blob(Math.sin(a) * .2, y + (top ? .07 : -.05) + (i % 2) * .03, z - .03 + Math.cos(a) * .18, .085, .08, .08, hr); } if (top) for (let i = 0; i < 6; i++) b.blob(Math.sin(i * 1.05) * .11, y + .2, z - .01 + Math.cos(i * 1.05) * .11, .09, .08, .09, hr); }
    else if (top && hs !== 'buzz') { b.blob(-.08, y + .13, z + .12, .1, .07, .07, hr); b.blob(.07, y + .14, z + .12, .11, .06, .07, hr); } }
  if (top && !thin) { const hl = tint(hr, .14); for (const [u, v, w] of [[-.11, .185, .07], [-.02, .205, .06], [.08, .19, .075]]) b.blob(u, y + v, z + w, .045, .016, .03, hl); for (const s of [-1, 1]) b.blob(s * .185, y - .02, z + .055, .022, .07, .035, hr); }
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
const riders = new Map(), keep = (k, g) => { riders.set(k, g); if (riders.size > 280) riders.delete(riders.keys().next().value); };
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
  const b = new Builder(true); sit(b, o, -.2, true); if (o.cargo && !o.pass) CARGO[o.cargo.k](b, o.cargo); if (o.pass) sit(b, o.pass, -.6, false);
  if (o.load) { b.rbox(0, .8, -.74, .74, .28, .44, .07, '#a9763f', M.WOOD); for (let i = 0; i < 9; i++) b.blob(-.27 + (i % 4) * .18, 1.1 + (i > 5 ? .1 : 0), -.83 + (i % 2) * .18, .1, .1, .1, o.load); }
  const g = b.build(); keep(key, g); return g;
}
export function walkerGeo(o) { // thân, tay, đùi, cẳng chân tách rời để cử động mềm
  const key = 'w' + JSON.stringify(o); if (riders.has(key)) return riders.get(key);
  const S = o.shirt, P = o.pants || '#2c2f3c', sk = SK[o.skin || 0], sl = o.sleeve || o.coat || o.aodai ? S : sk, b = new Builder(true); b.push(0, -.72, 0);
  dress(b, .72, 0, o); if (o.aodai) { b.rbox(0, .16, .1, .34, .66, .045, .02, S, 0, -.05); b.rbox(0, .16, -.1, .34, .66, .045, .02, S, 0, .05); }
  if (o.pole) { lb(b, .16, 1.35, -.95, .16, 1.35, .95, .025, .025, '#a9763f'); for (const s of [-1, 1]) { b.tube(.16, 1.35, s * .88, .16, .55, s * .88, .012, '#8a6a4a'); b.cyl(.16, .35, s * .88, .2, .18, '#c69a63', M.WOOD, 1.3, 14); for (let i = 0; i < 6; i++) b.blob(.16 + Math.cos(i * 1.05) * .13, .58, s * .88 + Math.sin(i * 1.05) * .13, .085, .085, .085, i % 2 ? '#e8b13a' : '#6fae3f'); } }
  head(b, 1.56, .01, o); b.pop();
  const arm = s => { const a = new Builder(true); a.blob(0, 0, 0, .082, .08, .082, S); lb(a, 0, 0, 0, s * .045, -.23, -.01, .07, .056, S); lb(a, s * .045, -.23, -.01, s * .05, -.43, .07, .054, .044, sl); a.blob(s * .05, -.48, .085, .048, .055, .05, o.gloves || sk); { const Sd = shade(S, .78); a.blob(s * .045, -.215, .025, .04, .016, .035, Sd); if (sl === S) a.tube(s * .049, -.4, .055, s * .05, -.43, .07, .046, Sd, 0, 1, 10); else a.tube(s * .043, -.19, -.008, s * .045, -.225, -.01, .056, Sd, 0, 1, 10); a.blob(s * .02, -.5, .12, .016, .03, .018, o.gloves || shade(sk, .88)); } if (o.stripes) { duo(a, o.stripes, 0, .03, 0, s * .045, -.23, -.01, s * .058); if (sl === S) duo(a, o.stripes, s * .045, -.23, -.01, s * .05, -.43, .07, s * .044); } if (sl !== S) tattoo(a, o, s, s * .045, -.23, -.01, s * .05, -.43, .07, .046); if (o.watch && s < 0) a.tube(s * .05, -.4, .055, s * .05, -.435, .07, .05, o.watch, 0, 1, 10); if (o.phone && s < 0) { a.rbox(s * .05, -.56, .14, o.wide ? .12 : .07, .15, .02, .008, o.phone, 0, -.5); a.rbox(s * .05, -.55, .152, o.wide ? .1 : .055, .125, .008, .003, '#8fd0f0', M.GLOW, -.5); } if (o.wand && s > 0) a.limb(.05, -.48, .09, .06, -.62, .42, .02, .018, '#f4f4f4'); if (o.carry && s < 0) { a.rbox(-.06, -.78, .08, .12, .24, .32, .05, o.carry); a.limb(-.06, -.53, .0, -.06, -.53, .16, .014, .014, '#33343c'); } return a.build(); };
  const th = new Builder(true), shn = new Builder(true); lb(th, 0, 0, 0, 0, -.32, .01, .1, .075, P); lb(shn, 0, 0, 0, 0, -.3, -.01, .074, .055, o.shorts ? sk : P); { const Pd = shade(P, .74), Pl = tint(P, .16); for (const s of [-1, 1]) { th.limb(s * .07, -.02, .03, s * .072, -.15, .01, .012, .008, Pd); th.blob(s * .02, -.12, .07, .025, .08, .014, Pl); } th.blob(0, -.3, .055, .045, .018, .02, Pd); th.rbox(.04, -.14, -.085, .06, .07, .012, .005, Pd); if (!o.shorts) { shn.tube(0, -.31, -.01, 0, -.27, -.008, .052, Pd, 0, 1, 10); shn.blob(0, -.2, .045, .03, .012, .016, Pd); } } shoe(shn, 0, -.41, .045, o, '#3a2a24'); if (o.shorts && o.ink === 'day') tattoo(shn, o, 1, 0, -.06, 0, 0, -.26, -.01, .055); if (o.pst) for (const s of [-1, 1]) { duo(th, o.pst, 0, 0, 0, 0, -.32, .01, s * .078); if (!o.shorts) duo(shn, o.pst, 0, 0, 0, 0, -.3, -.01, s * .056); } if (o.pockets) for (const s of [-1, 1]) th.rbox(s * .075, -.28, 0, .03, .12, .12, .012, shade(P, .85));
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
// áo mưa cánh dơi: trùm cả người lái, tay lái và người ngồi sau
const PONCHO = ['#2f6fc4', '#e8c22e', '#2f9a5f', '#d8483a', '#8a5fc0', '#4fb0c8', '#e07aa6'], ponchos = new Map();
function ponchoGeo(c, pass) { const k = c + pass; if (ponchos.has(k)) return ponchos.get(k); const b = new Builder(true), d = shade(c, .72), l = tint(c, .18); b.trap(0, .7, -.24, .66, .72, .5, .3, .28, .05, c); b.box(0, 1.2, -.12, .5, .1, .3, l, 0, .2); b.box(0, 1.08, .14, .8, .04, .56, l, 0, .16); b.box(0, .7, .4, .78, .4, .035, c, 0, -.06); for (const s of [-1, 1]) { b.box(s * .385, .84, .14, .03, .27, .5, d); b.box(s * .2, .7, .422, .02, .38, .02, d); } b.box(0, .66, -.24, .68, .05, .52, d); if (pass) { b.trap(0, .7, -.66, .64, .66, .42, .34, .3, .04, c); b.box(0, .66, -.66, .66, .05, .44, d); } else b.box(0, .74, -.5, .6, .3, .05, d, 0, .25); const g = b.build(); ponchos.set(k, g); return g; }
export class BikeView {
  constructor(scene, mat, rig) {
    this.g = new THREE.Group(); this.lean = new THREE.Group(); this.g.add(this.lean); this.g.scale.setScalar(SCALE);
    this.body = new THREE.Mesh(undefined, mat); this.front = new THREE.Mesh(undefined, mat); this.rider = new THREE.Mesh(undefined, mat);
    this.front.position.z = .6; this.wr = new THREE.Mesh(undefined, mat); this.wf = new THREE.Mesh(undefined, mat); this.wr.receiveShadow = this.wf.receiveShadow = true; this.lean.add(this.wr); this.front.add(this.wf); this.roll = 0; this.jolt = 0; for (const m of [this.body, this.front, this.rider]) { m.castShadow = true; m.receiveShadow = true; this.lean.add(m); }
    this.pon = new THREE.Mesh(undefined, mat); this.pon.castShadow = this.pon.receiveShadow = true; this.pon.visible = false; this.rider.add(this.pon); this.pk = .15 + Math.random() * .75; this.pc = PONCHO[Math.floor(Math.random() * PONCHO.length)]; this.set(rig); footShadow(this.g, .8, 2.3); scene.add(this.g); this.t = Math.random() * 9;
  }
  set(rig) { this.rig = rig; const g = bikeGeo(rig.model, rig.paint); this.body.geometry = g.body; this.front.geometry = g.front; this.wr.geometry = this.wf.geometry = g.wheel; this.r = g.r; this.wr.position.set(0, g.r, -.62); this.wf.position.set(0, g.r, 0); if (rig.rider) this.rider.geometry = riderGeo(rig.rider); this.rider.visible = !!rig.rider; if (rig.rider) this.pon.geometry = ponchoGeo(this.pc, !!rig.rider.pass); }
  pose(x, y, z, yaw, steer, lean, pitch = 0) {
    this.pon.visible = U.uRain.value > this.pk * .8;
    const p = this.g.position, dx = x - p.x, dz = z - p.z, d = Math.min(1, Math.hypot(dx, dz)), mv = Math.min(1, d * 12); if (d) this.roll += (dx * Math.sin(yaw) + dz * Math.cos(yaw) < 0 ? -d : d) / this.r / SCALE; this.wr.rotation.x = this.wf.rotation.x = this.roll % 6.2832; // bánh lăn đúng quãng đường
    if (Math.abs(y - p.y) > .028) this.jolt = 1; this.jolt *= .9; this.t += .13; this.lean.position.y = (Math.sin(this.t * 1.7) * .006 + Math.sin(this.t * 4.3) * .004) * mv + Math.sin(this.t * 6) * .03 * this.jolt; pitch += this.jolt * Math.sin(this.t * 5) * .02; p.set(x, y, z); this.g.rotation.y = snap(yaw); this.lean.rotation.set(pitch, 0, lean); this.front.rotation.y = Math.max(-.75, Math.min(.75, steer)); const r = this.rider; r.rotation.set(-pitch * 1.6, steer * .12, -lean * .3); r.position.y = Math.sin(this.t) * .008; }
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
    if (speed > 3.4) { const r = Math.min(1, (speed - 3.4) * 2) * k; this.tL.rotation.x *= 1 + .5 * r; this.tR.rotation.x *= 1 + .5 * r; this.sL.rotation.x *= 1 + .5 * r; this.sR.rotation.x *= 1 + .5 * r; this.aL.rotation.x = s * 1.15 * r - .25; this.aR.rotation.x = -s * 1.15 * r - .25; }
    this.body.rotation.set((speed > 3.4 ? .22 : .05) * k, s * .09 * k, 0); this.hip.position.y = .74 + Math.abs(c) * .035 * k + br * .6; this.hip.rotation.z = s * .03 * k;
    this.g.position.set(x, y, z); this.g.rotation.y = this.yaw;
  }
}
// dáng sinh hoạt của người trong phố, đặt chồng lên dáng đi. t: thời gian riêng, f: pha riêng
WalkView.prototype.life = function (k, t, f = 0) {
  const { aL, aR, tL, tR, sL, sR, body, hip } = this, w = Math.sin, sit = (h, a, b, lean = .04) => { hip.position.y = h + w(t * 1.4 + f) * .004; tL.rotation.x = tR.rotation.x = a; sL.rotation.x = sR.rotation.x = b; tL.rotation.z = -.12; tR.rotation.z = .12; body.rotation.set(lean, 0, 0); aL.rotation.set(-.62, .1, -.12); aR.rotation.set(-.62, -.1, .12); };
  if (this.sat && k !== 'ngoi' && k !== 'xom' && k !== 'ban' && k !== 'xe') { tL.rotation.z = tR.rotation.z = 0; this.sat = false; } if (!k) return;
  if (k === 'ngoi') { sit(.47, -1.5, 1.5); this.sat = true; if (w(t * .5 + f) > .6) aR.rotation.x = -1.5 + w(t * 7) * .12; }
  else if (k === 'xe') { sit(.56, -1.45, 1.3, -.06); this.sat = true; }
  else if (k === 'xom' || k === 'ban') { sit(.36, -1.85, 2.0, .16); this.sat = true; const c = t * 1.1 + f, r = k === 'ban' ? Math.max(0, w(c)) : 0; aL.rotation.set(-1 - r * .5, .1, -.1); aR.rotation.set(-1 - (k === 'ban' ? Math.max(0, w(c * 2)) * .7 : 0), -.1, .15); body.rotation.x = .16 + r * .12; }
  else if (k === 'theduc') { const p = Math.floor(t / 4.8) % 3, u = t * 2.6, a = (1 - Math.cos(u)) / 2; if (p === 0) { aL.rotation.set(0, 0, -.1 - 2.8 * a); aR.rotation.set(0, 0, .1 + 2.8 * a); hip.position.y += a * .03; } else if (p === 1) { aL.rotation.set(-1.5 - a * 1.4, 0, 0); aR.rotation.set(-1.5 - a * 1.4, 0, 0); body.rotation.x = .5 * (1 - a) - .05; } else { aL.rotation.set(0, 0, -1.55); aR.rotation.set(0, 0, 1.55); body.rotation.set(0, w(u) * .7, 0); } }
  else if (k === 'thaicuc') { const u = t * .8 + f * .1; aL.rotation.set(-1.3 + w(u) * .5, .5 * w(u * .5), -.3 + w(u) * .3); aR.rotation.set(-1.3 - w(u) * .5, -.5 * w(u * .5), .3 + w(u) * .3); hip.position.y -= .05 + .03 * w(u); tL.rotation.x = -.35; sL.rotation.x = .5; tR.rotation.x = .15; sR.rotation.x = .35; body.rotation.y = w(u * .5) * .5; }
  else if (k === 'vai') { const u = (t * .45 + f) % 3, b = u < 1 ? w(u * Math.PI) : 0; aL.rotation.set(-1.45, .55, .1); aR.rotation.set(-1.45, -.55, -.1); body.rotation.x = .08 + b * .75; }
  else if (k === 'quet') { const u = w(t * 2.6 + f); aL.rotation.set(-.75, 0, .25 + u * .25); aR.rotation.set(-.95, 0, .05 + u * .3); body.rotation.set(.2, u * .3, 0); }
  else if (k === 'vay') { aR.rotation.set(0, 0, 2.6 + w(t * 8) * .3); }
  else if (k === 'noi') { const u = t * 1.7 + f, g = Math.max(0, w(u * .6)); aR.rotation.set(-1.1 * g + w(u * 3) * .12 * g, -.3 * g, .12); body.rotation.y = w(u * .3) * .12; }
  else if (k === 'day') { aL.rotation.set(-1.02, .1, 0); aR.rotation.set(-1.02, -.1, 0); body.rotation.x = .12; }
  else if (k === 'cam') { aR.rotation.set(-1.05, -.15, .1); }
  else if (k === 'gio') { aR.rotation.set(-2.75, 0, .15); }
  else if (k === 'xem') { aL.rotation.set(-1.15, .45, 0); aR.rotation.set(-1.25, -.4, 0); body.rotation.x = .08; }
  else if (k === 'xach') { aL.rotation.x *= .3; aR.rotation.x *= .3; }
  else if (k === 'nhay') { const u = Math.abs(w(t * 5 + f)); hip.position.y += u * .16; aL.rotation.set(-.5, 0, -.8 - u * .4); aR.rotation.set(-.5, 0, .8 + u * .4); }
  else if (k === 'ho') { const u = (t * .3 + f) % 1; aR.rotation.set(-1.9, -.7, 0); body.rotation.x = .12 + (u < .25 ? Math.abs(w(u * 38)) * .12 : 0); }
};
// nghỉ: 1 ngồi bệt, 2 nằm ngửa gối đầu lên tay, 3 ngồi ghế; đổi dáng từ từ, 0 là đứng dậy
WalkView.prototype.rest = function (k, t, dt = .03) {
  const { aL, aR, tL, tR, sL, sR, body, hip } = this; this.rs = k ? Math.min(1, (this.rk === k ? this.rs || 0 : 0) + dt * 4) : 0; this.rk = k; if (!k) { if (this.rested) { hip.rotation.x = 0; tL.rotation.z = tR.rotation.z = 0; this.rested = false; } return; } this.rested = true;
  const e = this.rs * this.rs * (3 - 2 * this.rs), mix = (a, b) => a + (b - a) * e, br = Math.sin(t * 1.5) * .012, set = (o, x, y, z) => o.rotation.set(mix(o.rotation.x, x), mix(o.rotation.y, y), mix(o.rotation.z, z));
  if (k === 1) { hip.position.y = mix(hip.position.y, .14 + br * .3); set(tL, -1.95, 0, -.22); set(tR, -1.62, 0, .3); set(sL, 1.5, 0, 0); set(sR, .55, 0, 0); set(body, -.1 + br, 0, 0); set(aL, -1.05, .1, .05); set(aR, .62, 0, .32); }
  else if (k === 2) { hip.position.y = mix(hip.position.y, .15); hip.rotation.x = -1.52 * e; set(tL, -.85, 0, -.06); set(sL, 1.45, 0, 0); set(tR, .02, 0, .14); set(sR, .04, 0, 0); set(body, br * .6, 0, 0); set(aL, -2.75, .5, -.35); set(aR, -2.75, -.5, .35); }
  else { hip.position.y = mix(hip.position.y, .5 + br * .3); set(tL, -1.5, 0, -.1); set(tR, -1.5, 0, .1); set(sL, 1.5, 0, 0); set(sR, 1.42, 0, 0); set(body, .03 + br, 0, 0); set(aL, -.62, .1, -.1); set(aR, -.62, -.1, .1); }
};
// dáng tương tác, đặt chồng lên dáng đi
WalkView.prototype.at = function (x, y, z, yaw) { this.g.position.x = x; this.g.position.z = z; this.yaw = yaw; this.g.rotation.y = yaw; };
WalkView.prototype.act = function (k, t = 0, s = 1, b = 0) {
  const { aL, aR, body, hip } = this, up = Math.min(1, t * 3.2), sm = v => v * v * (3 - 2 * v); if (!k) { if (this.acted) { hip.rotation.set(0, 0, 0); body.position.set(0, 0, 0); this.acted = false; } return; } this.acted = true; hip.rotation.set(0, 0, 0); body.position.set(0, 0, 0);
  if (k === 'tay') { const sw = Math.sin(this.t) * .22 * this.k; (s > 0 ? aR : aL).rotation.set(sw - .1, 0, (s > 0 ? 1 : -1) * .42); }
  else if (k === 'om') { const e = sm(up), w = Math.sin(t * 1.7) * .05; aL.rotation.set(-1.4 * e, .55 * e, .1); aR.rotation.set(-1.15 * e, -.55 * e, -.1); body.rotation.set(.1 * e, 0, w); hip.position.y -= .01 * e; }
  else if (k === 'hun') { const e = sm(up), n = s ? sm(Math.max(0, Math.min(1, t < 2 ? (t - .5) * 2.4 : (2.6 - t) * 2.4))) : 0; if (s) { aL.rotation.set(-1.05 * e, .3, 0); aR.rotation.set(-1.05 * e, -.3, 0); body.rotation.set(.05 + .2 * n, 0, .1 * n); hip.position.y += .03 * n; } else { aL.rotation.set(-.12, 0, -.12); aR.rotation.set(-.12, 0, .12); body.rotation.set(0, .3 * e, -.07 * e); if (t > 1.2) hip.position.y += Math.abs(Math.sin(t * 9)) * .02; } }
  else if (k === 'dap') { const e = t < .75 ? sm(Math.min(1, t / .6)) : Math.max(0, 1 - (t - .95) * 2.2), x = -2.35 * Math.min(1, e); aL.rotation.set(x, 0, .1); aR.rotation.set(x, 0, -.1); body.rotation.set(t > .55 && t < .95 ? .12 : 0, 0, 0); if (t > .4 && t < .95) hip.position.y += Math.sin((t - .4) / .55 * Math.PI) * .12; }
  else if (k === 'dau') { const j = t < .28 ? Math.sin(t / .28 * Math.PI) : 0, bo = Math.sin(this.t * 2.2) * .02; aL.rotation.set(b ? -2.15 : -1.15, .35, .25); aR.rotation.set(b ? -2.15 : -1.15, -.35, -.25); hip.position.y += bo - .03; body.rotation.set(b ? .16 : .08, 0, 0); if (j && !b) { (s > 0 ? aR : aL).rotation.set(-1.15 - .42 * j, 0, 0); body.rotation.set(.08 + .1 * j, s * -.55 * j, 0); body.position.z = .13 * j; } }
  else if (k === 'ko') { const e = sm(Math.min(1, Math.max(0, 3 - t) * 3)) * Math.min(1, t * 3); hip.rotation.x = -1.45 * e; hip.position.y = .74 - .58 * e; aL.rotation.set(-.3, 0, -1.2 * e); aR.rotation.set(-.3, 0, 1.2 * e); }
  else if (k === 'cheer') { aL.rotation.set(-2.8, 0, -.25); aR.rotation.set(-2.8, 0, .25); hip.position.y += Math.abs(Math.sin(t * 7)) * .12; }
};
/* ---------- ô tô đời mới: mặt bên đùn theo đường viền, cạnh sắc ---------- */
// b: thân [z, y]; k: khoang kính [chân sau, chân trước, mái sau, mái trước]; by, ty: chân kính và mái; r bánh; ax trục bánh
export const CARK = {
  sedan: { n: 'Sedan', L: 4.5, w: .88, by: .9, ty: 1.42, k: [-1.75, 1.05, -.95, .2], r: .34, ax: [-1.36, 1.4], b: [[-2.22, .3], [-2.27, .66], [-2.2, .98], [-1.6, 1.0], [-1.5, .93], [1.0, .92], [1.95, .78], [2.2, .64], [2.24, .3]] },
  hatch: { n: 'Xe nhỏ', L: 3.7, w: .83, by: .94, ty: 1.52, k: [-1.72, .95, -1.35, .2], r: .33, ax: [-1.16, 1.18], b: [[-1.82, .3], [-1.88, .6], [-1.8, .98], [.95, .94], [1.62, .82], [1.84, .64], [1.86, .3]] },
  suv: { n: 'Gầm cao', L: 4.4, w: .93, by: 1.08, ty: 1.72, k: [-2.0, .95, -1.6, .25], r: .4, ax: [-1.36, 1.38], clad: 1, rail: 1, b: [[-2.12, .38], [-2.18, .7], [-2.1, 1.12], [.95, 1.08], [1.88, 1.0], [2.14, .84], [2.18, .38]] },
  dien: { n: 'Xe điện', L: 4.3, w: .92, by: 1.0, ty: 1.6, k: [-1.95, 1.2, -1.15, .3], r: .4, ax: [-1.4, 1.42], ev: 1, clad: 1, b: [[-2.1, .36], [-2.16, .74], [-2.02, 1.06], [1.1, 1.0], [1.8, .88], [2.1, .7], [2.14, .36]] },
  mpv: { n: 'Bảy chỗ', L: 4.6, w: .9, by: 1.0, ty: 1.7, k: [-2.18, 1.45, -1.95, .62], r: .35, ax: [-1.45, 1.5], b: [[-2.26, .32], [-2.31, .7], [-2.24, 1.04], [1.45, 1.0], [2.05, .82], [2.28, .64], [2.3, .32]] },
  pickup: { n: 'Bán tải', L: 5.0, w: .94, by: 1.12, ty: 1.76, k: [-.75, 1.15, -.5, .5], r: .43, ax: [-1.6, 1.6], clad: 1, bed: 1, b: [[-2.45, .45], [-2.5, .74], [-2.48, 1.14], [1.15, 1.12], [2.15, 1.05], [2.42, .88], [2.45, .45]] },
  van: { n: 'Xe 16 chỗ', L: 5.2, w: .98, by: 1.2, ty: 2.15, k: [-2.52, 1.95, -2.45, 1.35], r: .37, ax: [-1.65, 1.75], b: [[-2.58, .36], [-2.62, .8], [-2.58, 1.22], [1.95, 1.2], [2.42, .98], [2.58, .74], [2.6, .36]] },
  tai: { n: 'Tải nhẹ', L: 5.2, w: .95, by: 1.25, ty: 2.0, k: [1.0, 2.35, 1.08, 2.05], r: .38, ax: [-1.55, 1.75], box: 1, b: [[.9, .5], [.9, 1.25], [2.4, 1.25], [2.56, .95], [2.58, .5]] },
};
const autos = new Map();
export function carGeo(kd, c, taxi) {
  const key = 'c' + kd + c + !!taxi; if (autos.has(key)) return autos.get(key);
  const S = CARK[kd], b = new Builder(true), G = M.GLOSS, D = shade(c, .55), H = tint(c, .35), BK = '#17171c', GL = '#1e2b36', GH = '#7fa8bc', CH = '#d5dae0', w = S.w, [r0, f0, r1, f1] = S.k, zf = Math.max(...S.b.map(p => p[0])), zr = Math.min(...S.b.map(p => p[0])), g = S.b[0][1], tw = w * .8, hx = y => w + (tw - w) * (y - S.by) / (S.ty - S.by), low = S.clad ? '#25262c' : D;
  b.prof(S.b, w, w * .965, g + .35, S.by, c, G); b.box(0, g - .1, S.box ? 0 : 0, w * 1.84, .16, S.L - .35, BK);
  // khoang kính, mái, cột
  b.prof([[r0, S.by - .02], [r1, S.ty - .05], [f1, S.ty - .05], [f0, S.by - .02]], w * .965, tw * .99, S.by, S.ty, GL);
  b.rbox(0, S.ty - .07, (r1 + f1) / 2, tw * 1.98, .09, f1 - r1 + .12, .04, taxi ? '#f4f4ea' : c, G); b.box(0, S.ty + .02, (r1 + f1) / 2, tw * 1.6, .015, (f1 - r1) * .8, taxi ? '#fff' : H, G);
  for (const s of [-1, 1]) {
    const P = (z0, z1, t = .05) => b.tube(s * w * .965, S.by - .02, z0, s * tw * .985, S.ty - .05, z1, t, c, G, 1, 4); P(r0 + .02, r1 + .02, .07); P(f0 - .02, f1 - .02);
    const n = S.bed || S.box ? 1 : kd === 'van' || kd === 'mpv' ? 3 : 2; for (let i = 1; i < n + (S.bed || S.box ? 0 : 0); i++) { const t = i / n, z0 = r0 + (f0 - r0) * (t * .84 + .04), z1 = r1 + (f1 - r1) * t; P(z0, z1, .035); b.box(s * w * .985, g + .14, z0, .02, S.by - g - .18, .025, D); }
    b.box(s * w * .985, S.by - .05, (r0 + f0) / 2, .03, .035, f0 - r0, S.ev || kd === 'suv' || kd === 'sedan' ? CH : BK); b.box(s * w * .99, g + .3, 0, .012, .03, S.box ? 0 : (S.ax[1] - S.ax[0]) * .7, D); b.box(s * w * .985, g + .02, S.box ? 1.7 : 0, .05, S.clad ? .16 : .09, S.box ? 1.5 : S.L * .82, low);
    for (let i = 0; i < (n > 1 ? 2 : 1); i++) b.box(s * (w + .005), S.by - .17, (S.box ? 1.35 : f0 - 1.05) - i * .95, .03, .035, .17, CH); // tay nắm
    for (let i = 0; i < 2; i++) { const zz = r0 + (f0 - r0) * (.35 + i * .35), y0 = S.by + .06, y1 = S.ty - .14; b.tube(s * (hx(y0) + .004), y0, zz - .1, s * (hx(y1) + .004), y1, zz + .1, .014, GH, 0, 1, 4); }
    b.tube(s * w, S.by, f0 - .2, s * (w + .1), S.by + .06, f0 - .2, .02, BK, 0, 1, 4); b.rbox(s * (w + .13), S.by - .02, f0 - .2, .1, .16, .2, .03, taxi ? '#f4f4ea' : c, G); b.box(s * (w + .13), S.by, f0 - .305, .08, .11, .01, GH);
    for (const z of S.ax) { b.tube(s * (w - .2), S.r + .02, z, s * (w + .012), S.r + .02, z, S.r * 1.24, S.clad ? '#25262c' : D, 0, 1, 14); b.tube(s * (w - .2), S.r, z, s * (w + .02), S.r, z, S.r * 1.1, '#0c0c10', 0, 1, 14); }
    // đèn trước và sau
    const hy = S.b[S.b.length - 2][1] - .06; if (S.ev) { b.box(s * w * .5, hy + .13, zf - .06, w * .8, .035, .06, '#f4fbff', M.LAMP, 0, 0, s * .16); b.rbox(s * w * .72, hy - .16, zf - .02, .3, .1, .06, .02, '#fff2c8', M.LAMP); } else { b.rbox(s * w * .7, hy - .06, zf - .1, .46, .15, .22, .03, BK); b.rbox(s * w * .7, hy - .03, zf - .06, .4, .08, .2, .02, '#fff6d8', M.LAMP); b.box(s * w * .62, hy - .06, zf + .015, .3, .025, .02, '#f4fbff', M.LAMP); } b.box(s * w * .92, hy - .09, zf - .1, .06, .06, .16, '#ff9a2c', M.LAMP);
    b.rbox(s * w * .62, g + .06, zf - .02, .2, .1, .06, .02, '#e9e4d0', M.LAMP); const ry = S.box ? .62 : S.by - (S.bed || kd === 'van' ? .42 : .22); b.rbox(s * w * .74, ry, zr + .04, S.bed || kd === 'van' || kd === 'mpv' ? .22 : .42, S.bed || kd === 'van' || kd === 'mpv' ? .36 : .14, .12, .03, '#ff2a1e', M.LAMP); b.box(s * w * .74, ry + .02, zr - .025, .14, .06, .02, '#ffb03a', M.LAMP);
  }
  if (S.ev) b.box(0, S.by - .15, zr + .0, w * 1.5, .035, .05, '#ff2a1e', M.LAMP);
  const hy = S.b[S.b.length - 2][1]; if (S.ev) { b.box(0, g + .06, zf + .005, w * 1.1, .14, .03, BK); b.box(0, hy - .02, zf + .02, .09, .09, .02, CH); } else { b.rbox(0, g + .1, zf - .03, w * 1.02, hy - g - .16, .08, .03, BK); for (let i = 0; i < 4; i++) b.box(0, g + .15 + i * (hy - g - .24) / 4, zf + .015, w * .96, .025, .02, i === 3 ? CH : '#5a5f68'); b.box(0, hy - .2, zf + .03, .12, .09, .02, CH); }
  b.box(0, g + .03, zf + .03, .5, .12, .02, '#f4f4ee'); b.box(0, S.box ? .55 : S.by - .42, zr - .02, .5, .13, .02, '#f4f4ee'); for (let i = 0; i < 6; i++) { b.box(-.19 + i * .075, g + .06, zf + .045, .035, .065, .01, '#22222a'); b.box(-.19 + i * .075, (S.box ? .55 : S.by - .42) + .03, zr - .035, .035, .065, .01, '#22222a'); }
  b.box(0, g + .02, zr + .02, w * 1.7, .12, .1, low); { const y0 = S.by + .05, y1 = S.ty - .14, F = y => f0 + (f1 - f0) * (y - S.by) / (S.ty - S.by) + .012; for (const x of [-.42, -.28]) b.tube(x, y0, F(y0), x + .24, y1, F(y1), .016, GH, 0, 1, 4); for (const x of [-.36, .12]) b.tube(x, S.by, F(S.by) + .02, x + .34, S.by + .1, F(S.by + .1) + .015, .012, BK, 0, 1, 4); b.box(0, S.by + .02, r0 + (r1 - r0) * .1 - .02, w * 1.1, .015, .02, GH); }
  if (!S.box) for (const s of [-1, 1]) b.tube(s * w * .55, S.b[S.b.length - 4]?.[1] ?? S.by, f0 + .05, s * w * .45, hy + .02, zf - .28, .012, D, 0, 1, 4);
  if (S.rail) for (const s of [-1, 1]) b.box(s * tw * .92, S.ty + .03, (r1 + f1) / 2, .04, .05, (f1 - r1) * .95, '#2a2c33');
  if (S.bed) { b.box(0, S.by - .06, -1.62, w * 1.66, .08, 1.6, '#1f2026'); for (const s of [-1, 1]) { b.box(s * w * .9, S.by, -1.62, .1, .07, 1.72, D); b.tube(s * w * .8, S.by, -.9, s * w * .72, S.by + .5, -.95, .035, '#2a2c33', 0, 1, 4); } b.tube(-w * .72, S.by + .5, -.95, w * .72, S.by + .5, -.95, .035, '#2a2c33', 0, 1, 4); b.box(0, S.by, -2.42, w * 1.8, .07, .08, D); b.rbox(-.3, S.by + .02, -1.7, .6, .35, .6, .03, '#b98548', M.WOOD); b.rbox(.38, S.by + .02, -1.4, .45, .28, .5, .03, '#3f8a5a'); }
  if (S.box) { b.box(0, .52, -.85, w * 1.7, .12, 3.4, '#3a3d44'); b.box(0, .66, -.85, w * 2.05, 1.72, 3.5, '#e9ebe8'); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) b.box(s * w * 1.03, .7, -2.4 + i * .44, .015, 1.62, .03, '#b9beb9'); for (const s of [-1, 1]) { b.box(s * w * 1.035, 1.2, -.85, .012, .5, 2.2, c); b.box(s * w * 1.04, 1.38, -.85, .012, .12, 1.8, '#f4f4ea'); } b.box(0, .7, -2.62, .03, 1.62, .02, '#8a8f94'); for (const s of [-1, 1]) b.tube(s * .12, .8, -2.63, s * .12, 2.2, -2.63, .025, '#8a8f94', 0, 1, 4); b.box(0, 2.38, -.85, w * 2.08, .05, 3.54, '#cfd3d0'); }
  if (kd === 'van') for (const s of [-1, 1]) { b.box(s * w * 1.0, .75, -.2, .015, .14, 4.2, D); b.box(s * w * 1.0, .92, -.2, .015, .05, 4.2, H); } b.box(.3 * (S.box ? 0 : 1), S.ty + .03, r1 + .15, .05, .1, .18, BK);
  if (taxi) { b.rbox(0, S.ty + .03, (r1 + f1) / 2 + .2, .62, .19, .26, .03, '#ffe27a', M.LAMP); b.box(0, S.ty + .08, (r1 + f1) / 2 + .335, .42, .08, .01, '#c8261c'); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) for (const q of [0, 1]) if ((i + q) % 2) b.box(s * (w + .002), g + .34 + q * .08, -1.0 + i * .18, .012, .08, .18, '#f4f4ea'); }
  const o = { body: b.build(), axle: axle(w, S.r), ax: S.ax, r: S.r, len: S.L / 2, w }; autos.set(key, o); return o;
}
function axle(w, r) { const k = 'ax' + w + r; if (autos.has(k)) return autos.get(k); const b = new Builder(true); for (const s of [-1, 1]) { b.tube(s * (w - .19), 0, 0, s * (w + .03), 0, 0, r, '#15151a', 0, 1, 16); b.tube(s * (w - .1), 0, 0, s * (w + .036), 0, 0, r * .68, '#4a4e57', 0, 1, 14); for (let i = 0; i < 5; i++) { const a = i * 1.2566; b.tube(s * (w + .04), 0, 0, s * (w + .04), Math.cos(a) * r * .66, Math.sin(a) * r * .66, r * .11, '#d5dae0', 0, 1, 4); } b.tube(s * w, 0, 0, s * (w + .055), 0, 0, r * .16, '#8f959f', 0, 1, 8); b.box(s * (w + .032), r * .74, 0, .01, r * .16, r * .3, '#3a3a42'); } const g = b.build(); autos.set(k, g); return g; }
// xe bốn bánh: thân và hai trục quay riêng
export class CarView {
  constructor(scene, mat, o) { const m = g => { const k = new THREE.Mesh(g, mat); k.receiveShadow = true; return k; }; this.g = new THREE.Group(); this.lean = new THREE.Group(); this.g.add(this.lean); this.body = m(o.body); this.body.castShadow = true; this.lean.add(this.body); this.ax = (o.ax || []).map(z => { const k = m(o.axle); k.position.set(0, o.r, z); this.g.add(k); return k; }); this.r = o.r || 1; this.roll = 0; this.t = Math.random() * 9; footShadow(this.g, o.w ? o.w * 2.8 : 1.7, o.len ? o.len * 2.35 : 3.4); scene.add(this.g); }
  pose(x, y, z, yaw, steer = 0, lean = 0, pitch = 0) { const p = this.g.position, d = Math.min(1, Math.hypot(x - p.x, z - p.z)); p.set(x, y, z); this.g.rotation.y = Math.round(yaw * 32 / Math.PI) * Math.PI / 32; this.roll += d / this.r; this.t += d; for (const k of this.ax) k.rotation.x = this.roll; if (this.ax[1]) { this.ax[1].rotation.order = 'YXZ'; this.ax[1].rotation.y = Math.max(-.5, Math.min(.5, steer)); } this.lean.rotation.set(pitch * .6, 0, -lean * .15); this.lean.position.y = Math.sin(this.t * 2.1) * .012 * Math.min(1, d * 20); }
}
export function baGacGeo() { // xe ba gác chở trái cây
  if (autos.has('bg')) return autos.get('bg'); const b = new Builder(true); b.box(0, .5, -.75, 1.25, .1, 1.9, '#3f6fa8'); for (const s of [-1, 1]) { b.box(s * .6, .6, -.75, .06, .36, 1.9, '#3f6fa8'); b.tyre(s * .55, .32, -.8, .27, '#17161b'); } for (let i = 0; i < 34; i++) b.blob((i % 5) * .22 - .44, .72 + (i > 19 ? .22 : 0), -1.5 + Math.floor((i % 20) / 5) * .42 + .1, .17, .17, .19, ['#7ea05a', '#e8b13a', '#8fae4a'][i % 3]);
  b.tyre(0, .32, 1.15, .27, '#17161b'); b.tube(0, .32, 1.15, 0, 1.0, .85, .05, SV); b.tube(-.36, 1.05, .78, .36, 1.05, .78, .035, SV); b.box(0, .45, .55, .25, .3, .7, '#b9402f'); b.box(0, .74, .35, .34, .1, .4, DK); b.box(0, .85, 1, .2, .15, .1, '#fff2c8', M.LAMP);
  b.tube(0, .82, .3, 0, 1.3, .36, .2, '#6a7f5a'); for (const s of [-1, 1]) { b.tube(s * .22, 1.26, .38, s * .33, 1.06, .76, .06, '#cf9468'); b.tube(s * .12, .82, .35, s * .2, .7, .7, .09, '#2c2f3c'); b.tube(s * .2, .7, .7, s * .2, .4, .62, .07, '#2c2f3c'); } head(b, 1.6, .38, { non: true, skin: 2 }); b.blob(0, 1.25, .36, .2, .1, .14, '#6a7f5a');
  const g = b.build(); autos.set('bg', g); return g;
}
