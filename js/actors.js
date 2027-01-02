// Xe máy, tài xế, người đi bộ. Mặt trước luôn hướng về +z.
import * as THREE from '../vendor/three.module.min.js';
import { U } from './render.js';
import { Builder, M } from './geo.js';
import { gearLook } from './gear.js';
import { ArtCar } from './anh.js';
import { Fig } from './nguoi.js';
import { TET } from './mua.js';

export const BRANDS = [ // hãng xe công nghệ hư cấu
  { id: 'dua', name: 'Dừa', c: '#2fae4e', d: '#1f7f3a', i: '#f4f7e6' },
  { id: 'ghe', name: 'Ghe', c: '#2f6fd8', d: '#1d4a9c', i: '#f6c21c', duo: 1 },
  { id: 'sen', name: 'Sen', c: '#e76a9c', d: '#b84376', i: '#fff3f7' },
  { id: 'tep', name: 'Tép', c: '#e2452b', d: '#a82f1d', i: '#ffe9c4' },
  { id: 'xoai', name: 'Xoài', c: '#f0b323', d: '#b87f12', i: '#5a3512' },
  { id: 'man', name: 'Mận', c: '#8a4fb0', d: '#633681', i: '#f0dcff', duo: 1 },
];
// bảy mẫu xe máy vẽ sẵn. Tên trong game là tên hư cấu; màu đầu tiên là màu của hình gốc. y: mặt yên, s: xe tay ga có sàn để chân
export const MODELS = [
  { id: 'vision', name: 'Tầm Nhìn 125', kind: 'Tay ga', y: .8, s: 1, paints: ['#a3262c', '#e9e7e0', '#2a2d35', '#5f83a8', '#d9b9a8', '#3c5a4c'] },
  { id: 'lead', name: 'Đầu Tàu 125', kind: 'Tay ga', y: .79, s: 1, paints: ['#cdb795', '#e9e7e0', '#a81f2a', '#33353d', '#7d93b0', '#8fae9a'] },
  { id: 'sh150', name: 'Quý Phái 150', kind: 'Tay ga', y: .84, s: 1, paints: ['#dfe5ea', '#25272e', '#a81f2a', '#5f676f', '#2c4668', '#6a5140'] },
  { id: 'ab', name: 'Lưỡi Gió 125', kind: 'Tay ga', y: .82, s: 1, paints: ['#b4302f', '#2f3440', '#2a5fc0', '#dcdcd8', '#4f9a52', '#e07a1f'] },
  { id: 'wave', name: 'Sóng 110', kind: 'Xe số', y: .8, paints: ['#33609c', '#b3202a', '#e0e0da', '#26282f', '#1f7f5a', '#8d9299'] },
  { id: 'sirius', name: 'Sao Khuya 110', kind: 'Xe số', y: .82, paints: ['#b4302f', '#26262d', '#2459b8', '#dcdcd8', '#e8842a', '#7a7f88'] },
  { id: 'ex150', name: 'Hứng Khởi 150', kind: 'Côn tay', y: .82, paints: ['#3a48a8', '#c4282f', '#22232a', '#e4e4e4', '#2fa29a', '#e7a21a'] },
];
// người chơi cũ đang dùng mẫu đã bỏ thì chuyển sang mẫu gần giống
export const DOI = { so: 'wave', co: 'sirius', ga: 'vision', y: 'lead', sh: 'sh150', gt: 'ab', dien: 'lead', ex: 'ex150', pkl: 'ex150', con: 'ex150' };
const MD = Object.fromEntries(MODELS.map(m => [m.id, m])), GR = '#8f949e', SV = '#cdd2da', DK = '#1d1c22';
function tint(h, k) { const n = parseInt(h.slice(1), 16), f = s => Math.round(((n >> s) & 255) + (255 - ((n >> s) & 255)) * k).toString(16).padStart(2, '0'); return '#' + f(16) + f(8) + f(0); }
const HAIR = ['#1c1a24', '#3a2620', '#5a3826'];
// hình in trên thùng, vẽ từng ô: lá dừa, chiếc ghe, bông sen, con tép, trái xoài, trái mận
const LOGO = { dua: ['#.#.#', '.###.', '#####', '..#..', '..#..'], ghe: ['..#..', '..##.', '..###', '#####', '.###.'], sen: ['..#..', '#.#.#', '#####', '.###.', '.....'], tep: ['.###.', '#...#', '#.##.', '##...', '.#.#.'], xoai: ['...#.', '.###.', '#####', '####.', '.##..'], man: ['..#..', '.#.#.', '.###.', '#####', '.###.'] };
const CARGO = {
  box(b, c) { const br = c.b; b.rbox(0, .86, -.76, .54, .5, .5, .035, br.c, M.GLOSS); b.rbox(0, 1.3, -.76, .56, .1, .52, .03, tint(br.c, .22), M.GLOSS); b.rbox(0, 1.29, -.76, .565, .025, .525, .01, br.d); b.box(0, 1.262, -.76, .555, .034, .515, br.d, M.SOLID); const B = LOGO[br.id] || LOGO.dua, lg = br.duo ? br.c : br.i; if (br.duo) { for (const s of [-1, 1]) b.box(s * .268, .885, -.76, .014, .36, .46, br.i, M.SOLID); b.box(0, .885, -1.007, .46, .36, .014, br.i, M.SOLID); } for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (B[j][i] === '#') { const u = (i - 2) * .072, v = 1.17 - j * .06; for (const s of [-1, 1]) b.box(s * .274, v - .03, -.76 - s * u, .016, .062, .074, lg, M.SOLID); b.box(u, v - .03, -1.013, .074, .062, .016, lg, M.SOLID); } for (const [x, z] of [[0, 0], [.07, .04], [-.07, -.04]]) b.box(x, 1.395, -.76 + z, .08, .012, .05, br.i, M.SOLID); },
  med(b, c) { b.rbox(0, .86, -.74, .52, .4, .44, .08, '#f7f7f2'); b.rbox(0, 1.02, -.74, .535, .07, .455, .02, c.c); for (const s of [-1, 1]) { b.rbox(s * .262, .96, -.74, .02, .2, .07, .01, '#2f9a5f'); b.rbox(s * .262, 1.025, -.74, .02, .07, .2, .01, '#2f9a5f'); } b.rbox(0, .96, -.965, .07, .2, .02, .01, '#2f9a5f'); b.rbox(0, 1.025, -.965, .2, .07, .02, .01, '#2f9a5f'); },
  fruit(b) { b.rbox(0, .82, -.74, .8, .3, .5, .08, '#b98548', M.WOOD); const F = ['#8a4f8f', '#e8b13a', '#d9512f', '#6fae3f']; for (let i = 0; i < 15; i++) b.blob(-.3 + (i % 5) * .15, 1.13 + (i > 9 ? .08 : 0), -.88 + Math.floor((i % 15) / 5) * .14, .085, .085, .085, F[i % 4]); },
  tool(b, c) { b.rbox(0, .84, -.74, .5, .28, .4, .05, c.c); b.rbox(0, 1.1, -.74, .52, .06, .42, .03, '#33343c'); b.limb(-.12, 1.2, -.74, .12, 1.2, -.74, .025, .025, '#33343c'); b.limb(.3, .9, -.95, .3, .98, .1, .03, .03, '#cdd2da'); for (let i = 0; i < 9; i++) { const a = i * .7; b.blob(-.3, 1 + Math.sin(a) * .13, -.74 + Math.cos(a) * .13, .035, .05, .05, '#e06a1f'); } },
  mail(b, c) { b.rbox(0, .86, -.75, .6, .4, .48, .06, c.c); b.rbox(0, 1.22, -.75, .62, .08, .5, .04, '#1d5a9c'); b.rbox(0, .96, -1.0, .28, .18, .02, .01, '#fdf8ea'); b.limb(-.13, 1.13, -1.015, 0, 1.05, -1.015, .012, .012, '#c8321f'); b.limb(.13, 1.13, -1.015, 0, 1.05, -1.015, .012, .012, '#c8321f'); b.rbox(.08, 1.28, -.75, .26, .16, .2, .02, '#c69a63'); },
  noodle(b, c) { b.rbox(0, .84, -.75, .52, .46, .46, .05, '#cdd2da'); b.rbox(0, .96, -.985, .4, .24, .02, .01, c.c); b.cyl(-.1, 1.3, -.75, .14, .1, '#f7f5ee', 0, 1.25, 12); b.cyl(-.1, 1.38, -.75, .16, .02, '#e8c25a', 0, 1, 12); b.cyl(.15, 1.3, -.7, .08, .16, '#c69a63', M.WOOD, 1.1, 10); },
  books(b, c) { b.rbox(0, .84, -.74, .42, .3, .32, .06, c.c); b.rbox(0, 1.13, -.74, .3, .05, .24, .015, '#fdf8ea'); b.rbox(.02, 1.18, -.74, .28, .05, .23, .015, '#2f7fb8'); },
  luggage(b, c) { b.rbox(0, .84, -.76, .5, .38, .3, .08, c.c); b.limb(-.1, 1.25, -.76, .1, 1.25, -.76, .02, .02, '#33343c'); b.limb(.3, .8, -.95, .3, 1.75, -.95, .015, .015, '#cdd2da'); b.rbox(.3, 1.5, -1.09, .02, .22, .28, .01, '#ffd24a'); },
};
/* ---------- ngành nghề ---------- */
const W_ = '#f7f5ee';
export const JOBS = [
  { id: 'taixe', name: 'Tài xế công nghệ', desc: 'Giao đồ ăn, chở khách khắp phố', colors: ['#2fae4e', '#2b7fd0', '#e76a9c', '#e2452b', '#f0b323', '#8a4fb0'], model: 'ab', acc: ['mask', 'gloves'], o: c => ({ shirt: c, vest: shade(c, .72), pants: '#25262e', sleeve: true }), cargo: 'box' },
  { id: 'yte', name: 'Nhân viên y tế', desc: 'Đưa thuốc gấp giữa các bệnh viện', colors: ['#5fae9c', '#4a90c4', '#8ab4d8', '#e79ab4', '#6a7fb8', '#7bb86a'], model: 'vision', acc: ['steth', 'mask'], o: c => ({ shirt: W_, under: c, coat: true, pants: c, shoes: W_ }), cargo: 'med' },
  { id: 'giaovien', name: 'Giáo viên', desc: 'Đưa đón học trò, chở bài kiểm tra', colors: ['#fbfbf6', '#c76a9c', '#4a8fc4', '#7a5ab0', '#d8554a', '#3f9a78'], model: 'lead', acc: ['glasses', 'satchel'], o: (c, f) => f ? { shirt: c, aodai: true, pants: W_, collar: c } : { shirt: c, sleeve: true, collar: W_, buttons: W_, belt: '#4a2f1c', pants: '#2f3548' }, cargo: 'books' },
  { id: 'traicay', name: 'Bán trái cây', desc: 'Lấy trái cây ở chợ, giao tận nhà', colors: ['#6a4a7a', '#8a5a3a', '#3f7a5a', '#b04a5a', '#3a5a8a', '#2a2a30'], model: 'wave', acc: ['khan', 'mask'], hat: { non: true }, o: c => ({ shirt: c, sleeve: true, buttons: '#e8d9a8', pants: '#22222a', shoes: '#8a6a4a' }), cargo: 'fruit' },
  { id: 'thodien', name: 'Thợ điện nước', desc: 'Chạy tới nhà khách sửa chữa', colors: ['#2f5f9c', '#e06a1f', '#4a6a4a', '#5a5a66', '#b9402f', '#c9982a'], model: 'sirius', acc: ['gloves', 'glasses'], hat: { hard: '#f0c23c' }, o: c => ({ shirt: '#d9d4c4', bib: c, pants: c, shoes: '#5a3a24' }), cargo: 'tool' },
  { id: 'buuta', name: 'Bưu tá', desc: 'Phát thư và bưu phẩm', colors: ['#f0b323', '#2b6fb8', '#3f8a5a', '#c8412f', '#e07a2a', '#6a5a9c'], model: 'wave', acc: ['satchel', 'badge'], hat: { cap: 1 }, o: c => ({ shirt: c, collar: '#1d3f7a', buttons: '#1d3f7a', belt: '#33343c', pants: '#1d3f7a' }), cargo: 'mail' },
  { id: 'huongdan', name: 'Hướng dẫn viên', desc: 'Chở du khách tham quan Mỹ Tho', colors: ['#3fa8a0', '#e8703a', '#e0b030', '#4a8fd0', '#d8558a', '#6fae3f'], model: 'sh150', acc: ['badge', 'camera', 'glasses'], hat: { bucket: '#d9c79a' }, o: c => ({ shirt: c, collar: W_, buttons: W_, pants: '#b9a47a', shoes: W_ }), cargo: 'luggage' },
  { id: 'daubep', name: 'Đầu bếp hủ tiếu', desc: 'Nấu xong là mang đi giao nóng hổi', colors: ['#c8321f', '#2f7d4a', '#2f5f9c', '#e0a21c', '#7a3f8c', '#33343c'], model: 'sirius', acc: ['khan', 'gloves'], hat: { chef: true }, o: c => ({ shirt: W_, apron: c, buttons: c, sleeve: true, collar: c, pants: '#33343c' }), cargo: 'noodle' },
];
export const ACCS = { mask: ['Khẩu trang', { mask: '#9fc4d8' }], gloves: ['Găng tay', { gloves: '#33343c' }], steth: ['Ống nghe', { steth: true }], glasses: ['Mắt kính', { glasses: true }], satchel: ['Túi đeo chéo', { satchel: '#8a5a34' }], khan: ['Khăn rằn', { khan: true }], badge: ['Thẻ tên', { badge: true }], camera: ['Máy ảnh', { camera: true }] };
function shade(h, k) { const n = parseInt(h.slice(1), 16), f = s => Math.round(((n >> s) & 255) * k).toString(16).padStart(2, '0'); return '#' + f(16) + f(8) + f(0); }
// trang phục đầy đủ của người chơi: đi bộ đội mũ nghề, lên xe đội nón bảo hiểm
export function playerLook(p, riding, pass) {
  const J = JOBS.find(j => j.id === p.job), c = p.color, f = p.sex === 'nu', o = { ...J.o(c, f), skin: p.skin || 0 }; if (f) { o.fem = true; o[p.sexHair || 'long'] = true; }
  for (const a of p.acc || []) if (ACCS[a]) Object.assign(o, ACCS[a][1]);
  const E = p.eq || {}, Y = p.body || {}, W = k => { const l = gearLook(p, k); if (l) Object.assign(o, l); };
  if (E.top) { for (const k of ['vest', 'under', 'coat', 'aodai', 'collar', 'buttons', 'belt', 'apron', 'bib', 'sleeve', 'steth', 'badge', 'dots', 'zip', 'stripes']) delete o[k]; W('top'); } if (E.pants) { delete o.bib; W('pants'); } if (E.bag) delete o.satchel; if (E.neck) delete o.khan;
  if (o.dam) { o.pants = o.skirt = o.shirt; o.shorts = true; for (const k of ['pst', 'pcaro', 'rach', 'pockets', 'tron']) delete o[k]; if (gearLook(p, 'top')) Object.assign(o, gearLook(p, 'top')); } // đầm liền thân thay cho quần
  for (const k of ['shoes', 'eyes', 'face', 'neck', 'hands', 'bag']) W(k);
  if (Y.hc) o.hair = Y.hc; if (Y.hs) { delete o.long; delete o.bun; o.hs = Y.hs; } if (Y.ink) o.ink = Y.ink; if (Y.lip) o.lip = Y.lip; if (Y.eye) o.eyeC = Y.eye; if (Y.blush) o.blush = Y.blush; if (Y.beard) o.beard = Y.beard;
  if (riding) { o.helmet = p.job === 'taixe' || p.job === 'buuta' ? c : p.job === 'giaovien' && c === '#fbfbf6' ? '#e7a0b8' : p.job === 'thodien' ? '#f0c23c' : p.job === 'yte' ? W_ : c; if (o.helmet === W_) o.stripe = c; W('helmet'); } else if (E.hat) W('hat'); else if (J.hat && !E.top) Object.assign(o, J.hat.cap ? { cap: c, band: '#1d3f7a' } : J.hat);
  if (riding) { if (pass) delete o.bag; } else W('phone'); if (p.can && !riding) { o.can = p.can; delete o.lixi; delete o.canh; delete o.phone; }
  if (pass) o.pass = pass; else if (riding) o.cargo = { k: J.cargo, c, b: { c, d: shade(c, .7), i: '#fdf3da' } }; return o;
}

const rnd = a => a[Math.floor(Math.random() * a.length)];
const SHIRTS = ['#d9577a', '#e07a9a', '#3f8a78', '#2f6f9c', '#c9ccd2', '#7a8f5a', '#8a5a9c', '#d9a441', '#b9402f', '#e8e2d2', '#46506e', '#5fae9c'];
const HELMS = ['#e9dfc8', '#5fae9c', '#d4453a', '#2f3440', '#e7a0b8', '#4a7fc4', '#f0f0ea', '#c98a2a'], MASKS = ['#8fd0e0', '#2a2a30', '#e7c4d0', '#e8e8e2', null, null];
const casual = () => { const f = Math.random() < .5, o = { shirt: rnd(SHIRTS), pants: rnd(['#2c2f3c', '#3b4a68', '#4a4038', '#22222a']), skin: Math.floor(Math.random() * 3), sleeve: Math.random() < .5, hair: rnd(HAIR) }; if (f) { o.fem = true; o[Math.random() < .7 ? 'long' : 'bun'] = true; } if (Math.random() < .3) o.collar = '#f4f0e4'; if (Math.random() < .15) o.glasses = true; return o; };
const POOL = Array.from({ length: 34 }, () => { const o = { ...casual(), helmet: rnd(HELMS) }, m = rnd(MASKS); if (m) o.mask = m; if (Math.random() < .3) o.stripe = rnd(['#b3202a', '#f4f4ea', '#2b7fd0']); if (Math.random() < .2) o.pass = { ...casual(), helmet: rnd(HELMS) }; else if (Math.random() < .14) o.load = rnd(['#e8b13a', '#6fae3f', '#8a4f8f', '#d9512f']); return o; });
POOL.push({ shirt: '#fbfbf6', pants: '#fbfbf6', long: true, fem: true, aodai: true, helmet: '#e7a0b8' }, { shirt: '#6a4a7a', pants: '#22222a', non: true, bun: true, fem: true, sleeve: true, load: '#6fae3f' }, { shirt: '#8a5a3a', pants: '#22222a', non: true, khan: true, sleeve: true });
for (const j of JOBS.slice(1)) POOL.push(playerLook({ job: j.id, color: rnd(j.colors), sex: Math.random() < .5 ? 'nu' : 'nam', acc: [rnd(j.acc)] }, true));
export const brandRider = id => { const b = BRANDS.find(x => x.id === id); return { shirt: b.c, vest: b.d, pants: '#25262e', helmet: b.c, mask: '#25262e', sleeve: true, cargo: { k: 'box', b: { c: b.c, d: b.d, i: b.i, duo: b.duo } }, skin: 0 }; };
export function randomRig() {
  const tech = Math.random() < .28, m = rnd(MODELS), br = rnd(BRANDS).id, o = tech ? brandRider(br) : rnd(POOL);
  return { model: m.id, paint: rnd(m.paints), rider: o, brand: tech ? br : null, noHelmet: !tech && !o.helmet };
}
const DOTET = Array.from({ length: 6 }, (_, i) => { const f = i % 3 !== 1, c = ['#d8323a', '#1f4f9c', '#f7f0e0', '#e79ab4', '#c98a1c', '#7fc4b0'][i]; return { shirt: c, pants: i === 1 ? '#f4efe2' : '#f7f3e6', aodai: true, sleeve: true, ...(f ? { fem: true, hoa: i === 2 ? '#e8a01c' : '#ffd83c', hs: ['long', '', 'bun', 'bob', '', 'long'][i], ...(i % 2 ? {} : { man: i ? '#c4282f' : '#ffd24a' }) } : { gam: '#f0c23c', khandong: c }), ...(i === 0 ? { canh: '#ffcf2e' } : i === 4 ? { lixi: true } : {}) }; });
export const PEDS = [
  { shirt: '#fbfbf6', pants: '#fbfbf6', long: true, fem: true, aodai: true, carry: '#5a3a2a' }, { shirt: '#fbfbf6', pants: '#fbfbf6', long: true, fem: true, aodai: true, non: true },
  { shirt: '#fbfbf6', pants: '#27304f', scarf: '#d8261c', bag: '#2f6fc4' }, { shirt: '#fbfbf6', pants: '#27304f', scarf: '#d8261c', long: true, fem: true, bag: '#e76a9c' },
  { shirt: '#6a4a7a', pants: '#22222a', non: true, bun: true, fem: true, sleeve: true, buttons: '#e8d9a8' }, { shirt: '#8a6a4a', pants: '#22222a', non: true, sleeve: true, pole: true, khan: true },
  { shirt: '#3f8a78', pants: '#3b4a68', collar: '#f4f0e4' }, { shirt: '#d9a441', pants: '#4a4038', glasses: true }, { shirt: '#c9ccd2', pants: '#2c2f3c', hair: '#b9b6b2', buttons: '#777' }, { shirt: '#2f6f9c', pants: '#c9b98a', hair: '#c99a4a', camera: true, bucket: '#d9c79a' }, { shirt: '#e07a9a', pants: '#3b4a68', long: true, fem: true, satchel: '#8a5a34' },
  ...JOBS.slice(1).map((j, i) => playerLook({ job: j.id, color: j.colors[i % 6], sex: i % 2 ? 'nu' : 'nam', acc: [j.acc[0]] }, false)),
];
if (TET) PEDS.unshift(...DOTET, ...DOTET.slice(0, 3));
export const POLICE = { shirt: '#d9b06a', pants: '#cfa45c', cap: '#d9b06a', band: '#b3202a', sleeve: true, belt: '#4a2f1c', collar: '#b3202a', buttons: '#f0d890', wand: true, shoes: '#1d1c22' };

export const SCALE = 1.34; // xe máy; người lái giữ cỡ gần bằng người đi bộ
// bóng mờ sát chân, nhân vào màu nền nên không che mất vân gạch
const blobM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  vertexShader: 'varying vec2 u; void main(){u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; void main(){float d=dot(u,u); float k=1.-smoothstep(.15,1.,d); gl_FragColor=vec4(vec3(1.-k*.58),1.);}' });
const blobG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
export function footShadow(g, w, l, z = 0) { const m = new THREE.Mesh(blobG, blobM); m.scale.set(w, 1, l); m.position.set(0, .035, z); m.renderOrder = 2; g.add(m); return m; }
const STEP = Math.PI / 24; // 48 hướng xoay
const snap = a => Math.round(a / STEP) * STEP;
const PONCHO = ['#2f6fc4', '#e8c22e', '#2f9a5f', '#d8483a', '#8a5fc0', '#4fb0c8', '#e07aa6'];
const hang = new Map(), giu = (k, f) => { let g = hang.get(k); if (!g) { const b = new Builder(2); f(b); g = b.build(); hang.set(k, g); } return g; };
function cargoGeo(o) { // thùng hàng, sọt trái cây chở sau yên
  if (o.load && !o.pass) return giu('l' + o.load, b => { b.rbox(0, .8, -.74, .7, .26, .42, .07, '#a9763f', M.WOOD); for (let i = 0; i < 9; i++) b.blob(-.25 + (i % 4) * .17, 1.08 + (i > 5 ? .1 : 0), -.82 + (i % 2) * .17, .1, .1, .1, o.load); });
  if (!o.cargo || o.pass) return null; return giu('c' + JSON.stringify(o.cargo), b => { b.push(0, .84, -.68); b.mat.scale({ x: .8, y: .82, z: .8 }); b.push(0, -.84, .7); CARGO[o.cargo.k](b, o.cargo); b.pop(); b.pop(); });
}
const v3 = (x, y, z) => new THREE.Vector3(x, y, z), Q = new THREE.Vector3(), Z1 = new THREE.Vector3();
// ngồi trên xe: hông trên yên, tay với tới tay lái, chân đặt lên sàn hoặc gác chân
function ride(fig, G, y, z, lean, hand, foot, side = .17) {
  const M4 = G.matrixWorld, w = (x, a, b) => v3(x, a, b).applyMatrix4(M4), d = (x, a, b) => v3(x, a, b).transformDirection(M4), f = d(0, 0, 1); fig.k = 1.06; fig.face(f.x, f.z);
  const A = [-1, 1].map(s => ({ to: w(s * hand[0], hand[1], hand[2]), pole: d(s * .8, -1, -.35) })), F = [-1, 1].map(s => ({ to: w(s * foot[0], foot[1], foot[2]), pole: d(s * .35, .6, 1) })); fig.solve(w(0, y, z), d(0, Math.cos(lean), Math.sin(lean)), A, F, d(1, 0, 0), d(1, 0, 0), true);
}
export class BikeView {
  constructor(scene, mat, rig) {
    this.g = new THREE.Group(); this.lean = new THREE.Group(); this.g.add(this.lean); this.g.scale.setScalar(SCALE); this.g.userData.spr = 1; this.g.userData.draw = () => this.draw();
    this.art = new ArtCar(); this.lean.add(this.art.m); this.box = new THREE.Mesh(undefined, mat); this.box.castShadow = this.box.receiveShadow = true; this.lean.add(this.box); this.fig = new Fig(this.lean); this.fig2 = new Fig(this.lean);
    this.jolt = 0; this.pk = .15 + Math.random() * .75; this.pc = PONCHO[Math.floor(Math.random() * PONCHO.length)]; this.set(rig); footShadow(this.g, .8, 2.2); scene.add(this.g); this.t = Math.random() * 9;
  }
  set(rig) {
    this.rig = rig; this.md = MD[rig.model] || MD[DOI[rig.model]] || MODELS[0]; const o = rig.rider; this.art.set(this.md.id, rig.paint, this.md.paints[0] === rig.paint); this.fig.m.visible = !!o; this.fig2.m.visible = !!o?.pass; this.rain = null; this.dressed = false;
    const c = o && cargoGeo(o); this.box.visible = !!c; if (c) this.box.geometry = c;
  }
  wear() { // trời mưa thì ai cũng trùm áo mưa
    const o = this.rig.rider, r = U.uRain.value > this.pk * .8; if (!o || this.dressed && r === this.rain) return; this.dressed = true; this.rain = r; const coat = x => { const { cargo, load, pass, ...q } = x; if (!r) return q; for (const k of ['vest', 'coat', 'hood', 'dots', 'under', 'zip', 'stripes', 'bib', 'apron', 'skirt', 'bag', 'scarf', 'satchel']) delete q[k]; return { ...q, shirt: this.pc, sleeve: true, aodai: true }; }; this.fig.set(coat(o)); if (o.pass) this.fig2.set(coat(o.pass));
  }
  pose(x, y, z, yaw, steer, lean, pitch = 0) {
    const p = this.g.position, d = Math.min(1, Math.hypot(x - p.x, z - p.z)), mv = Math.min(1, d * 12);
    if (Math.abs(y - p.y) > .028) this.jolt = 1; this.jolt *= .9; this.t += .13; this.lean.position.y = (Math.sin(this.t * 1.7) * .006 + Math.sin(this.t * 4.3) * .004) * mv + Math.sin(this.t * 6) * .03 * this.jolt; pitch += this.jolt * Math.sin(this.t * 5) * .02; p.set(x, y, z); this.g.rotation.y = snap(yaw); this.lean.rotation.set(pitch, 0, lean); this.st = steer; this.mv = d;
  }
  draw() {
    const o = this.rig.rider, m = this.md; this.art.park(!o); this.art.turn(this.g.rotation.y); this.art.spin(o ? this.mv || 0 : 0); if (!o) return; this.wear(); const st = Math.max(-.6, Math.min(.6, this.st || 0));
    ride(this.fig, this.lean, m.y + .07, -.24, .13, [.27, 1.02, .24 + st * .02], m.s ? [.13, .37, .13] : [.17, .37, -.02]); if (o.pass) ride(this.fig2, this.lean, m.y + .1, -.6, .05, [.15, .98, -.14], [.2, .42, -.42]);
  }
}
const TALL = 1.04, SEAT = 1.17 / TALL; // ghế ngoài phố giữ cao cũ nên ngồi phải nhấc hông
export const CAO = TALL;
// đồ cầm tay: gốc toạ độ ở lòng bàn tay, trục đứng theo thân người. Riêng cần câu gốc ở khuỷu, bàn tay quanh (0, -.27, .02)
function heldGeo(o, s) {
  const k = s > 0 ? (o.can && 'can' + o.can || o.wand && 'wand' || o.lixi && 'lixi' || o.canh && 'c' + o.canh) : o.phone ? 'p' + o.phone + !!o.wide : o.gau ? 'g' + o.gau : o.carry && 'x' + o.carry; if (!k) return null; return giu('h' + k, a => {
    if (s > 0 && o.can) { const c = { tre: '#c9a24a', may: '#2f6fc4', pro: '#c8321f' }[o.can], n = 6; for (let i = 0; i < n; i++) { const p = q => [0, -.2 - 1.52 * q, -.06 + 1.68 * q]; const u = i / n, v = (i + 1) / n; a.limb(...p(u), ...p(v), .04 - u * .026, .04 - v * .026, o.can === 'tre' ? i % 2 ? c : '#a9823a' : i < 2 ? '#26262c' : c); } if (o.can !== 'tre') { a.blob(0, -.36, .03, .06, .08, .08, '#c9ced4', M.METAL); a.limb(0, -.36, .03, -.12, -.36, .0, .016, .016, '#26262c'); a.blob(-.13, -.36, 0, .035, .035, .035, '#26262c'); } return; }
    if (o.can && s > 0) return;
    if (s > 0 && o.lixi) { // xấp bao lì xì xoè như cánh quạt, mặt bao quay ra trước
      for (const [i, e] of [[0, -1], [1, 0], [2, 1]]) { a.box(e * .055, .02 - Math.abs(e) * .02, .03 + i * .014, .1, .2, .012, i === 1 ? '#e2352a' : '#c41f18', M.SOLID, 0, 0, -e * .34); a.box(e * .085, .1 - Math.abs(e) * .02, .038 + i * .014, .05, .05, .012, '#ffd24a', M.SOLID, 0, 0, -e * .34); } return; }
    if (s > 0 && o.canh) { // cành mai, cành đào: gốc trong tay, thân vươn lên và ngả ra trước
      const N = '#5e4030', T = (p, q, r) => a.limb(...p, ...q, r, r * .7, N, M.BARK), b0 = [0, -.13, -.05], b1 = [0, .16, .07], b2 = [.03, .4, .2], b3 = [-.02, .62, .27]; T(b0, b1, .02); T(b1, b2, .017); T(b2, b3, .012); const L = [[b1, [.15, .33, .16]], [b1, [-.13, .36, .1]], [b2, [.17, .52, .28]], [b2, [-.14, .55, .3]]]; for (const [p, q] of L) T(p, q, .011);
      const D = o.canh === '#ffcf2e' ? '#e08a1c' : '#c8385c', P = [b3, [.05, .5, .26], [-.03, .46, .25], ...L.map(l => l[1]), [.09, .27, .14], [-.08, .28, .11], [.1, .47, .24], [-.09, .49, .26]]; P.forEach((p, i) => { const r = i < 7 ? .042 : .032; a.box(p[0], p[1] - r, p[2], r * 2, r * 2, r * 2, o.canh, M.SOLID, 0, .78); if (i < 7) a.box(p[0] + .02, p[1] - .012, p[2] + r, .026, .026, .026, D, M.SOLID); });
      for (const [x, y, z] of [[.06, .2, .13], [-.06, .38, .17], [.11, .6, .3]]) a.box(x, y, z, .05, .03, .05, '#6fae3f', M.SOLID); return; }
    if (s > 0) { const q = t => [0, -.02 - .3 * t, .02 + .34 * t]; a.limb(...q(-.18), ...q(.12), .022, .022, '#26262c'); a.limb(...q(.12), ...q(1), .022, .02, '#f4f4f4'); for (const t of [.3, .62, .9]) a.limb(...q(t), ...q(t + .13), .025, .025, '#d8261c'); } // gậy chỉ huy nối dài theo cẳng tay
    else if (o.gau && !o.phone) { const c = o.gau, d = shade(c, .72); a.box(0, -.24, .04, .2, .22, .15, c, M.SOLID); a.box(0, -.04, .05, .22, .18, .18, c, M.SOLID); for (const e of [-1, 1]) { a.box(e * .1, .1, .04, .07, .07, .06, d, M.SOLID); a.box(e * .12, -.16, .08, .07, .1, .08, d, M.SOLID); a.box(e * .07, -.33, .1, .09, .1, .12, d, M.SOLID); a.box(e * .05, .05, .145, .025, .03, .01, '#22161c', M.SOLID); } a.box(0, 0, .145, .07, .05, .02, '#fdf3da', M.SOLID); }
    else if (o.phone) { a.rbox(0, -.03, .035, o.wide ? .13 : .085, .17, .02, .006, o.phone); a.box(0, -.015, .022, o.wide ? .11 : .066, .14, .008, '#8fd0f0', M.GLOW); } // màn hình quay về phía người cầm
    else { a.rbox(0, -.33, 0, .1, .24, .34, .03, o.carry); a.rbox(0, -.19, 0, .106, .05, .345, .01, shade(o.carry, .8)); a.box(.052, -.2, 0, .012, .05, .05, '#e0b84a', M.SOLID); a.box(-.052, -.2, 0, .012, .05, .05, '#e0b84a', M.SOLID); for (const e of [-.07, .07]) a.limb(0, -.09, e, 0, -.01, e * .55, .011, .011, '#33343c'); a.limb(0, -.01, -.04, 0, -.01, .04, .013, .013, '#33343c'); } });
}
const poleGeo = () => giu('gánh', b => { b.limb(.16, 1.35 - .72, -.95, .16, 1.35 - .72, .95, .02, .02, '#a9763f'); for (const s of [-1, 1]) { b.tube(.16, .63, s * .88, .16, -.17, s * .88, .012, '#8a6a4a'); b.cyl(.16, -.37, s * .88, .2, .18, '#c69a63', M.WOOD, 1.3, 14); for (let i = 0; i < 6; i++) b.blob(.16 + Math.cos(i * 1.05) * .13, -.14, s * .88 + Math.sin(i * 1.05) * .13, .085, .085, .085, i % 2 ? '#e8b13a' : '#6fae3f'); } });
const EL = [.045, -.235, -.01];
export class WalkView {
  constructor(scene, mat, o) {
    const m = () => new THREE.Object3D(); this.mat = mat;
    this.g = new THREE.Group(); this.g.scale.set(1.1, TALL, 1.1); this.g.userData.spr = 1; this.g.userData.draw = () => { this.cam(); this.fig.walk(this); }; this.hip = new THREE.Group(); this.g.add(this.hip); this.body = m(); this.aL = m(); this.aR = m(); this.fL = m(); this.fR = m(); this.aL.add(this.fL); this.aR.add(this.fR); this.fL.position.set(-EL[0], EL[1], EL[2]); this.fR.position.set(...EL); this.tL = m(); this.tR = m(); this.sL = m(); this.sR = m(); this.hip.add(this.body); this.body.add(this.aL, this.aR); this.hip.add(this.tL, this.tR); this.tL.add(this.sL); this.tR.add(this.sR);
    this.gL = m(); this.gR = m(); this.fL.add(this.gL); this.fR.add(this.gR); const h = q => { const k = new THREE.Mesh(undefined, mat); k.castShadow = true; k.visible = false; q.add(k); return k; }; this.hL = h(this.gL); this.hR = h(this.gR); this.ganh = h(this.body); this.fig = new Fig(this.g);
    this.tL.position.set(-.082, .02, 0); this.tR.position.set(.082, .02, 0); this.sL.position.y = this.sR.position.y = -.33; this.set(o); footShadow(this.g, .8, .7); scene.add(this.g); this.t = Math.random() * 6; this.k = 0; this.yaw = null;
  }
  set(o) { this.pole = o.pole; const { phone, wide, carry, wand, pole, can, gau, ...q } = o; this.giu = { R: can ? '' : o.lixi ? 'lixi' : o.canh ? 'canh' : wand ? 'gay' : '', L: phone ? 'dt' : gau ? 'canh' : carry ? 'cap' : '' }; this.fig.set(q); for (const [h, s] of [[this.hL, -1], [this.hR, 1]]) { const g = heldGeo(o, s); h.visible = !!g; if (g) h.geometry = g; h.rotation.set(0, 0, 0); h.position.set(0, s > 0 && can ? 0 : -.27, s > 0 && can ? 0 : .02); } this.ganh.visible = !!pole; if (pole) this.ganh.geometry = poleGeo(); const w = o.fem ? .155 : .178; this.aL.position.set(-w, .5, 0); this.aR.position.set(w, .5, 0); }
  // t đếm theo vòng bước chân (một vòng 2π): đi càng nhanh thì đổi khung càng mau, nên chân không trượt trên đường
  pose(x, y, z, yaw, speed, dt) {
    const mv = speed > .05, run = speed > 3.4, sm = Math.min(1.12, .72 + speed * .18), len = run ? 2.7 : 1.32 * sm; this.t += dt * (mv ? speed / len * Math.PI * 2 : 1.6); this.k += ((mv ? 1 : 0) - this.k) * Math.min(1, dt * 14); if (this.yaw === null) this.yaw = yaw; let d = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)); this.yaw += d * Math.min(1, dt * 14);
    const q = Math.PI / 4, e = Math.atan2(Math.sin(this.yaw - (this.y8 ?? 99)), Math.cos(this.yaw - (this.y8 ?? 99))); if (this.y8 === undefined || Math.abs(e) > q * .6) this.y8 = Math.round(this.yaw / q) * q;
    const k = this.k > .5 ? 1 : 0, B = run ? CHAY : DI, i = Math.floor(this.t / Math.PI * 4) & 7, j = (i + 4) & 7, a = k * (run ? 1 : sm), br = !k && Math.sin(this.t * .9) > .2 ? .022 : 0, R = Math.PI / 180;
    this.tL.rotation.x = -B.h[i] * a * R; this.tR.rotation.x = -B.h[j] * a * R; this.sL.rotation.x = B.g[i] * k * R; this.sR.rotation.x = B.g[j] * k * R;
    this.aL.rotation.set(-B.v[j] * a * R, 0, -.1); this.aR.rotation.set(-B.v[i] * a * R, 0, .1); this.fL.rotation.x = k ? -B.k[j] * R : -.16; this.fR.rotation.x = k ? -B.k[i] * R : -.16; this.tay(k); if (this.pole) { this.aR.rotation.x = -1.7; this.fR.rotation.x = -1; }
    this.body.rotation.set((run ? .24 : .05) * k, (i < 4 ? 1 : -1) * (i % 4 === 0 || i % 4 === 1 ? .12 : 0) * k, 0); this.hip.position.y = .74 + B.y[i] * k + br; this.hip.rotation.z = 0;
    this.g.position.set(x, y, z); this.g.rotation.y = this.y8;
  }
}
// bảng khung hình, mỗi vòng 8 khung: chạm gót, dồn lực, trụ thẳng, vượt, đẩy mũi chân, nhấc, co gối, vươn. h: đùi ra trước, g: gập gối, v: vung tay, k: gập khuỷu, y: nhún
const DI = { h: [27, 21, 6, -10, -24, -15, 14, 30], g: [4, 17, 8, 5, 14, 50, 60, 26], v: [28, 22, 8, -10, -24, -20, -4, 16], k: [30, 26, 18, 12, 10, 12, 18, 26], y: [-.03, -.045, .015, .01, -.03, -.045, .015, .01] };
const CHAY = { h: [36, 20, -8, -34, -30, 2, 38, 48], g: [18, 40, 30, 16, 62, 104, 96, 48], v: [48, 34, 4, -34, -46, -30, 4, 36], k: [96, 92, 84, 74, 72, 78, 88, 96], y: [-.01, -.07, -.03, .06, -.01, -.07, -.03, .06] };
// tay đang giữ đồ thì co lại đưa ra trước và vung rất nhẹ. k: 1 đang đi, 0 đang đứng
const CAM = { canh: [-.5, -1.2, -.12, .22], lixi: [-.42, -1.32, -.2, .22], gay: [-.12, -.62, .06, .5], dt: [-.55, -1.42, -.22, .15], dtdi: [-.05, -.35, .08, .45], cap: [0, -.12, .1, .3], cao: [-.48, -1.15, -.1, .22], ben: [-.3, -1.25, .62, .2] }; // vai, khuỷu, khép vào thân, độ vung
WalkView.prototype.tay = function (k) { const g = this.giu; if (!g) return; for (const [n, a, f, m] of [[g.R, this.aR, this.fR, 1], [g.L, this.aL, this.fL, -1]]) { if (!n) continue; const c = CAM[n === 'dt' && k ? 'dtdi' : n]; a.rotation.set(c[0] + a.rotation.x * c[3], 0, c[2] * m); f.rotation.x = c[1]; } };
const BUONG = new Set(['vay', 'gio', 'theduc', 'thaicuc', 'vai', 'quet', 'day', 'ho', 'xem']); // những dáng cần duỗi khuỷu như bình thường
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), eu = new THREE.Euler();
// đồ trong tay giữ thẳng theo thân người, không xoay theo cẳng tay: cành hoa hướng lên và ra trước, cặp luôn thõng xuống
WalkView.prototype.cam = function () { const g = this.giu; if (!g) return; for (const [n, a, f, h, m] of [[g.R, this.aR, this.fR, this.hR, 1], [g.L, this.aL, this.fL, this.hL, -1]]) { if (!n || n === 'gay') continue; if (n === 'dt' && f.rotation.x > -1) { h.rotation.set(-.1, 0, 0); continue; } h.quaternion.copy(qa.copy(a.quaternion).multiply(f.quaternion).invert()); if (m > 0 && this.hx) this.hx.quaternion.copy(h.quaternion); if (n === 'dt') h.quaternion.multiply(qb.setFromEuler(eu.set(.5, 0, 0))); } };
// dáng sinh hoạt của người trong phố, đặt chồng lên dáng đi. t: thời gian riêng, f: pha riêng
WalkView.prototype.life = function (k, t, f = 0) { t = Math.floor(t * 9) / 9; // đổi dáng theo khung, 9 khung mỗi giây
  const { aL, aR, tL, tR, sL, sR, body, hip } = this, w = Math.sin, sit = (h, a, b, lean = .04) => { hip.position.y = h * SEAT + w(t * 1.4 + f) * .004; tL.rotation.x = tR.rotation.x = a; sL.rotation.x = sR.rotation.x = b; tL.rotation.z = -.12; tR.rotation.z = .12; body.rotation.set(lean, 0, 0); aL.rotation.set(-.62, .1, -.12); aR.rotation.set(-.62, -.1, .12); };
  if (this.sat && k !== 'ngoi' && k !== 'xom' && k !== 'ban' && k !== 'xe') { tL.rotation.z = tR.rotation.z = 0; this.sat = false; } if (!k) return; if (this.hx && /cao|ben/.test(this.giu.R) && /^(noi|cam|xem|xach)$/.test(k)) { if (k === 'noi') { const g = Math.max(0, w((t * 1.7 + f) * .6)); aL.rotation.set(-.9 * g, .3 * g, -.12); } return; } if (BUONG.has(k) && this.giu) { if (this.giu.R) this.fR.rotation.x = -.16; if (this.giu.L) this.fL.rotation.x = -.16; }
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
  else if (k === 'cau') { aL.rotation.set(-.62, -.35, .1); this.fL.rotation.x = -.75; aR.rotation.set(-.72, 0, .04); this.fR.rotation.x = -.58 - f; body.rotation.x = -f * .22; tL.rotation.x = -.14; tR.rotation.x = .1; }
  else if (k === 'gio') { aR.rotation.set(-2.75, 0, .15); }
  else if (k === 'xem') { aL.rotation.set(-1.15, .45, 0); aR.rotation.set(-1.25, -.4, 0); body.rotation.x = .08; }
  else if (k === 'xach') { aL.rotation.x *= .3; aR.rotation.x *= .3; }
  else if (k === 'nhay') { const u = Math.abs(w(t * 5 + f)); hip.position.y += u * .16; aL.rotation.set(-.5, 0, -.8 - u * .4); aR.rotation.set(-.5, 0, .8 + u * .4); }
  else if (k === 'ho') { const u = (t * .3 + f) % 1; aR.rotation.set(-1.9, -.7, 0); body.rotation.x = .12 + (u < .25 ? Math.abs(w(u * 38)) * .12 : 0); }
};
// nghỉ: 1 ngồi bệt, 2 nằm ngửa gối đầu lên tay, 3 ngồi ghế; đổi dáng từ từ, 0 là đứng dậy
WalkView.prototype.rest = function (k, t, dt = .03) {
  const { aL, aR, tL, tR, sL, sR, body, hip } = this; this.rs = k ? Math.min(1, (this.rk === k ? this.rs || 0 : 0) + dt * 4) : 0; this.rk = k; if (!k) { if (this.rested) { hip.rotation.x = 0; tL.rotation.z = tR.rotation.z = 0; this.rested = false; } return; } this.rested = true; if (k === 1) this.fR.rotation.x = -.16;
  const e = this.rs * this.rs * (3 - 2 * this.rs), mix = (a, b) => a + (b - a) * e, br = Math.sin(t * 1.5) * .012, set = (o, x, y, z) => o.rotation.set(mix(o.rotation.x, x), mix(o.rotation.y, y), mix(o.rotation.z, z));
  if (k === 1) { hip.position.y = mix(hip.position.y, .14 + br * .3); set(tL, -1.95, 0, -.22); set(tR, -1.62, 0, .3); set(sL, 1.5, 0, 0); set(sR, .55, 0, 0); set(body, -.1 + br, 0, 0); set(aL, -1.05, .1, .05); set(aR, .62, 0, .32); }
  else if (k === 2) { this.fL.rotation.x = this.fR.rotation.x = -.16; hip.position.y = mix(hip.position.y, .15); hip.rotation.x = -1.52 * e; set(tL, -.85, 0, -.06); set(sL, 1.45, 0, 0); set(tR, .02, 0, .14); set(sR, .04, 0, 0); set(body, br * .6, 0, 0); set(aL, -2.75, .5, -.35); set(aR, -2.75, -.5, .35); }
  else { hip.position.y = mix(hip.position.y, .5 * SEAT + br * .3); set(tL, -1.5, 0, -.1); set(tR, -1.5, 0, .1); set(sL, 1.5, 0, 0); set(sR, 1.42, 0, 0); set(body, .03 + br, 0, 0); set(aL, -.62, .1, -.1); set(aR, -.62, -.1, .1); }
};
// dáng tương tác, đặt chồng lên dáng đi
WalkView.prototype.at = function (x, y, z, yaw) { this.g.position.x = x; this.g.position.z = z; this.yaw = yaw; this.g.rotation.y = yaw; };
WalkView.prototype.act = function (k, t = 0, s = 1, b = 0) { t = Math.floor(t * 14) / 14;
  const { aL, aR, body, hip } = this, up = Math.min(1, t * 3.2), sm = v => v * v * (3 - 2 * v); if (!k) { if (this.acted) { this.fL.rotation.set(0, 0, 0); this.fR.rotation.set(0, 0, 0); hip.rotation.set(0, 0, 0); body.position.set(0, 0, 0); this.acted = false; } return; } this.acted = true; for (const f of [this.fL, this.fR]) { f.rotation.y = f.rotation.z = 0; if (f.rotation.x < -.3 && this.k < .5) f.rotation.x = -.16; } hip.rotation.set(0, 0, 0); body.position.set(0, 0, 0);
  if (k === 'tay') { const sw = Math.sin(this.t) * .22 * this.k; (s > 0 ? aR : aL).rotation.set(sw - .1, 0, (s > 0 ? 1 : -1) * .42); }
  else if (k === 'om') { const e = sm(up), w = Math.sin(t * 1.7) * .05; aL.rotation.set(-.85 * e, .15 * e, -.05 * e); aR.rotation.set(-.6 * e, -.15 * e, .05 * e); this.fL.rotation.set(-.95 * e, 0, 0); this.fR.rotation.set(-.95 * e, 0, 0); body.rotation.set(.1 * e, 0, w); hip.position.y -= .01 * e; }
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
  constructor(scene, mat, o) { const m = g => { const k = new THREE.Mesh(g, mat); k.receiveShadow = true; return k; }; this.g = new THREE.Group(); this.lean = new THREE.Group(); this.g.add(this.lean); this.g.userData.draw = () => this.draw(); if (o.art) { this.art = new ArtCar(); this.art.set(o.art.id, o.paint, o.paint === o.art.paints[0]); this.lean.add(this.art.m); this.lean.scale.setScalar(o.art.z); this.g.userData.spr = 1; } if (o.driver) { this.fig = new Fig(this.lean); this.fig.set(o.driver); } this.body = m(o.body); this.body.visible = !!o.body; this.body.castShadow = true; this.lean.add(this.body); this.ax = (o.ax || []).map(z => { const k = m(o.axle); k.position.set(0, o.r, z); this.g.add(k); return k; }); this.r = o.r || 1; this.roll = 0; this.t = Math.random() * 9; footShadow(this.g, o.w ? o.w * 2.8 : 1.7, o.len ? o.len * 2.35 : 3.4); scene.add(this.g); }
  draw() { if (this.art) { this.art.turn(this.g.rotation.y); this.art.spin(this.mv || 0); } if (this.fig) ride(this.fig, this.lean, .88, .3, .16, [.3, 1.05, .78], [.18, .42, .7]); }
  pose(x, y, z, yaw, steer = 0, lean = 0, pitch = 0) { const p = this.g.position, d = Math.min(1, Math.hypot(x - p.x, z - p.z)); p.set(x, y, z); this.g.rotation.y = Math.round(yaw * 32 / Math.PI) * Math.PI / 32; this.mv = d; this.roll += d / this.r; this.t += d; for (const k of this.ax) k.rotation.x = this.roll; if (this.ax[1]) { this.ax[1].rotation.order = 'YXZ'; this.ax[1].rotation.y = Math.max(-.5, Math.min(.5, steer)); } this.lean.rotation.set(pitch * .6, 0, -lean * .15); this.lean.position.y = Math.sin(this.t * 2.1) * .012 * Math.min(1, d * 20); }
}
// hai mẫu ô tô vẽ sẵn, tên hư cấu
export const OTO = [{ id: 'vf', name: 'Kiến Vàng', len: 1.62, w: .84, z: 1.12, paints: ['#c9a23a', '#dfe3e6', '#4f8f6a', '#b8423a', '#5f8fc0', '#e08a4a'] }, { id: 'vios', name: 'Vi Vu', len: 2.2, w: .87, z: 1.02, paints: ['#a9adb3', '#a81f2a', '#26282f', '#e6e8ea', '#2f5f9c', '#7a5a44'] }];
export function artCar(id, paint) { const m = OTO.find(o => o.id === id); return { art: m, paint: paint || m.paints[0], len: m.len * m.z, w: m.w * m.z, r: .34 }; }
export const BAGAC = { shirt: '#6a7f5a', pants: '#2c2f3c', non: true, skin: 2, sleeve: true };
export function baGacGeo() { // xe ba gác chở trái cây
  if (autos.has('bg')) return autos.get('bg'); const b = new Builder(true); b.box(0, .5, -.75, 1.25, .1, 1.9, '#3f6fa8'); for (const s of [-1, 1]) { b.box(s * .6, .6, -.75, .06, .36, 1.9, '#3f6fa8'); b.tyre(s * .55, .32, -.8, .27, '#17161b'); } for (let i = 0; i < 34; i++) b.blob((i % 5) * .22 - .44, .72 + (i > 19 ? .22 : 0), -1.5 + Math.floor((i % 20) / 5) * .42 + .1, .17, .17, .19, ['#7ea05a', '#e8b13a', '#8fae4a'][i % 3]);
  b.tyre(0, .32, 1.15, .27, '#17161b'); b.tube(0, .32, 1.15, 0, 1.0, .85, .05, SV); b.tube(-.36, 1.05, .78, .36, 1.05, .78, .035, SV); b.box(0, .45, .55, .25, .3, .7, '#b9402f'); b.box(0, .74, .35, .34, .1, .4, DK); b.box(0, .85, 1, .2, .15, .1, '#fff2c8', M.LAMP);
  const g = b.build(); autos.set('bg', g); return g;
}
