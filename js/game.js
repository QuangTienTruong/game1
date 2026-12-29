// Vòng lặp chính: người chơi, đơn hàng, luật giao thông, giao diện.
import * as THREE from '../vendor/three.module.min.js';
import { View, makeMat, U } from './render.js';
import { buildCity, PICK, DROP, RIDE, nodes, segs, signal, onRoad, streetAt, boxes, circles, lampSpots, CANAL, RIVER, VX, VH, HZ, HH, N } from './city.js';
import { Traffic } from './traffic.js';
import { BRANDS, MODELS, BikeView, WalkView, brandRider } from './actors.js';
import { boatGeo } from './city.js';
import * as snd from './audio.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const angd = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const vnd = n => Math.round(n).toLocaleString('vi-VN') + 'đ';
let save = { money: 0, done: 0, brand: 'dua', model: 'ga', paint: '#2a5fb8' };
try { save = { ...save, ...JSON.parse(localStorage.getItem('mytho') || '{}') }; } catch { }
const store = () => { try { localStorage.setItem('mytho', JSON.stringify(save)); } catch { } };

let view, traffic, P, bulbs, dyn, playing = false, clock = 7.2, last = 0, T = 0, zooms = [14, 18, 25], zi = 1, camT = new THREE.Vector3(-6, 0, 4);
const boats = [], keys = {}, joy = { x: 0, y: 0 }, mouse = { on: false, x: 0, y: 0 };

/* ---------- khởi tạo ---------- */
async function init() {
  try { await Promise.race([document.fonts.load('800 40px "Be Vietnam Pro"', 'Mỹ Tho'), new Promise(r => setTimeout(r, 2500))]); } catch { }
  try { view = new View($('v')); } catch (e) { $('go').textContent = 'Trình duyệt chưa bật WebGL'; return; }
  const sc = view.scene; buildCity(sc, makeMat(), t => makeMat({ map: t })); dyn = makeMat({ dyn: true });
  // đèn tín hiệu
  const heads = []; const pole = new THREE.CylinderGeometry(.07, .09, 4.2, 6), box = new THREE.BoxGeometry(.42, 1.25, .42), blk = new THREE.MeshLambertMaterial({ color: '#3a3b44' });
  for (const s of segs) if (s.b.lit) { const k = s.L - s.boxB + .4, o = s.half + .9; heads.push({ s, x: s.a.x + s.ux * k + s.rx * o, z: s.a.z + s.uz * k + s.rz * o }); }
  const im = (g, m, n) => { const i = new THREE.InstancedMesh(g, m, n); i.frustumCulled = false; sc.add(i); return i; }, M4 = new THREE.Matrix4();
  const ip = im(pole, blk, heads.length), ib = im(box, blk, heads.length); ip.castShadow = ib.castShadow = true; bulbs = im(new THREE.BoxGeometry(.5, .3, .5), new THREE.MeshBasicMaterial(), heads.length * 3); bulbs.heads = heads;
  heads.forEach((h, i) => { ip.setMatrixAt(i, M4.makeTranslation(h.x, 2.1, h.z)); ib.setMatrixAt(i, M4.makeTranslation(h.x, 4.6, h.z)); circles.push({ x: h.x, z: h.z, r: .15 }); for (let k = 0; k < 3; k++) bulbs.setMatrixAt(i * 3 + k, M4.makeTranslation(h.x, 5 - k * .38, h.z)); });
  bulbs.setColorAt(0, new THREE.Color());
  // vũng sáng đèn đường ban đêm
  const lm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uNight: U.uNight }, vertexShader: 'varying vec2 u; void main(){u=uv-.5; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform float uNight; void main(){float d=length(u)*2.; float a=max(0.,1.-d); vec2 b=mod(floor(gl_FragCoord.xy),4.); a=floor(a*7.+(mod(b.x+b.y*2.,4.)*4.+mod(b.x*3.+b.y,4.))/16.)/7.; gl_FragColor=vec4(vec3(1.,.66,.3)*a*a*.42*uNight,0.);}' });
  const lp = im(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), lm, lampSpots.length); lampSpots.forEach(([x, z], i) => lp.setMatrixAt(i, M4.makeTranslation(x, .2, z)));
  // ghe tàu
  const riv = [[8, '#a8432c', false], [7, '#2f7d8c', true], [11, '#3f6f9c', true], [6, '#5f8a3a', false], [9, '#b9782c', false], [6, '#a8432c', false], [6, '#2f7d8c', true]];
  riv.forEach(([l, c, k], i) => { const m = new THREE.Mesh(boatGeo(l, c, k), makeMat()); m.castShadow = true; sc.add(m); boats.push({ m, canal: i > 4, p: rnd(0, 200), sp: rnd(1.1, 2.4), d: i % 2 ? 1 : -1, lane: i > 4 ? (i === 5 ? 99.5 : 105.5) : 99.5 + i * 4.2 }); });
  traffic = new Traffic(sc, dyn); traffic.events = onEvent; if (matchMedia('(pointer:coarse)').matches) traffic.max = 70;
  traffic.populate(0, 0, true);
  // người chơi
  P = { isPlayer: true, id: 0, x: -30, z: 3.6, y: 0, yaw: -Math.PI / 2 * -1, v: 0, steer: 0, lean: 0, w: .37, l: 1.02, dx: 1, dz: 0, foot: false, kerb: 0, wrong: 0, busted: null, hp: 100, bumpT: 0 };
  P.view = new BikeView(sc, dyn, rig()); P.walk = new WalkView(sc, dyn, walkO()); P.walk.g.visible = false; P.view.g.visible = false;
  // vòng đánh dấu điểm đến
  P.ring = new THREE.Mesh(new THREE.RingGeometry(2.5, 3.1, 4, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd24a', side: THREE.DoubleSide })); P.pin = new THREE.Mesh(new THREE.ConeGeometry(.55, 1.2, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffd24a' })); P.ring.visible = P.pin.visible = false; sc.add(P.ring, P.pin);
  buildMenu(); drawMapBase(); $('go').disabled = false; $('go').textContent = 'Nổ máy'; last = performance.now(); requestAnimationFrame(loop);
}
const riderO = pass => { const o = brandRider(save.brand); if (pass) { delete o.brand; o.pass = pass; } return o; };
const rig = pass => ({ model: save.model, paint: save.paint, rider: riderO(pass) });
const walkO = () => { const o = brandRider(save.brand); delete o.brand; delete o.mask; delete o.helmet; return o; };

/* ---------- màn hình mở đầu ---------- */
function buildMenu() {
  const mk = (box, arr, cur, set, sw) => { box.replaceChildren(...arr.map(a => { const b = document.createElement('button'); const v = a.id || a; b.setAttribute('aria-pressed', v === cur()); if (sw) { b.className = 'sw'; b.style.background = a; b.setAttribute('aria-label', 'Màu ' + a); } else b.textContent = a.name; if (a.c) b.style.borderBottom = '6px solid ' + a.c; b.onclick = () => { set(v); store(); buildMenu(); P.view.set(rig()); }; return b; })); };
  mk($('pb'), BRANDS, () => save.brand, v => save.brand = v); mk($('pm'), MODELS, () => save.model, v => { save.model = v; save.paint = MODELS.find(m => m.id === v).paints[0]; });
  mk($('pc'), MODELS.find(m => m.id === save.model).paints, () => save.paint, v => save.paint = v, true);
}
const TOUR = [[-4, 4, 'Ngã tư Hùng Vương, Nguyễn Huệ'], [-10, 29, 'Trường Nguyễn Đình Chiểu'], [-12, -39, 'Nhà thờ Chánh Tòa'], [-52, -3, 'Quán hủ tiếu Mỹ Tho'], [76, 32, 'Chợ Mỹ Tho'], [101, 1, 'Cầu Quay, kênh Bảo Định'], [154, -35, 'Chùa Vĩnh Tràng'], [36, 78, 'Vườn hoa Lạc Hồng']];
let tour = 0, tourT = 0;
$('go').onclick = () => { snd.start(); playing = true; $('start').hidden = true; $('ui').hidden = false; $('touch').classList.add('on'); $('go').blur(); P.view.set(rig()); P.walk.set(walkO()); P.view.g.visible = true; U.uCut.value = 62; traffic.list.forEach(a => { if (Math.hypot(a.x - P.x, a.z - P.z) < 5) traffic.kill(a); }); traffic.list = traffic.list.filter(a => !a.dead); traffic.populate(P.x, P.z, true); traffic.list.forEach(a => { if (!a.slot && Math.hypot(a.x - P.x, a.z - P.z) < 5) traffic.kill(a); }); traffic.list = traffic.list.filter(a => !a.dead); newOffers(); say('Chọn một đơn để bắt đầu ca chạy', '', 4); };

/* ---------- đơn hàng ---------- */
let offers = [], job = null, stay = 0;
const ASK = { 'Hủ tiếu Mỹ Tho': '2 tô hủ tiếu', 'Chợ Mỹ Tho': 'Giỏ cá, rau tươi', 'Vú sữa Lò Rèn': 'Chục vú sữa Lò Rèn', 'Bánh giá Lạc Hồng': 'Bánh giá nóng giòn', 'Bánh mì Hùng Vương': '3 ổ bánh mì thịt', 'Nước mía cổng trường': '4 ly nước mía' };
function newOffers() {
  offers = []; let g = 0;
  while (offers.length < 3 && g++ < 60) {
    const ride = offers.length === 2, a = pick(ride ? RIDE : PICK), b = pick(DROP), d = Math.abs(a.x - b.x) + Math.abs(a.z - b.z); if (d < 45 || offers.some(o => o.a === a || o.b === b)) continue;
    const far = Math.abs(a.x - P.x) + Math.abs(a.z - P.z); if (far > 200 && g < 40) continue;
    offers.push({ ride, a, b, d, pay: Math.round((11 + d * .13) * (ride ? 1.25 : 1)) * 1000, title: ride ? 'Chở ' + a.name.replace(/ (ở|Trường) .*/, m => m.startsWith(' Trường') ? '' : '') : ASK[a.name], time: 32 + d / 3.6, hp: 100 });
  }
  $('ol').replaceChildren(...offers.map((o, i) => { const b = document.createElement('button'); b.className = 'o'; b.innerHTML = '<kbd></kbd><span><b></b><small></small></span><em></em>'; b.querySelector('kbd').textContent = i + 1; b.querySelector('b').textContent = o.title; b.querySelector('small').textContent = (o.ride ? o.a.name.replace(/^.*?(ở |Trường)/, (m, k) => k === 'ở ' ? '' : k) : o.a.name) + ' đến ' + o.b.name; b.querySelector('em').textContent = o.pay / 1000 + 'k'; b.onclick = () => { b.blur(); take(i); }; return b; }));
  $('list').hidden = false; $('job').style.display = 'none';
}
function take(i) { const o = offers[i]; if (!o || job) return; job = { ...o, st: 'go', left: 0 }; $('list').hidden = true; $('job').style.display = 'block'; snd.good(); say(o.ride ? 'Tới đón khách nào' : 'Tới ' + o.a.name + ' lấy hàng', '', 3); }
function updateJob(dt) {
  P.ring.visible = P.pin.visible = !!job; if (!job) { $('arrow').setAttribute('hidden', ''); return; }
  const t = job.st === 'go' ? job.a : job.b, d = Math.hypot(P.x - t.x, P.z - t.z); P.ring.position.set(t.x, .24, t.z); P.pin.position.set(t.x, 3 + Math.sin(T * 4) * .25, t.z); P.pin.rotation.y = T * 2;
  if (job.st === 'carry') job.left -= dt; const inZ = d < 3.7;
  if (inZ && P.v < .5 && !P.busted) stay += dt; else stay = 0;
  $('jt').textContent = job.st === 'go' ? (job.ride ? 'Đón ' : 'Lấy ' + job.title.toLowerCase() + ' tại ') + t.name : (job.ride ? 'Đưa khách tới ' : 'Giao ' + job.title.toLowerCase() + ' tới ') + t.name;
  $('js').textContent = Math.round(d) + ' m' + (job.st === 'carry' ? ', còn ' + Math.max(0, Math.ceil(job.left)) + ' giây' + (job.hp < 100 ? ', ' + (job.ride ? 'khách hài lòng ' : 'hàng còn ') + Math.round(job.hp) + '%' : '') : ', ' + (inZ ? 'dừng lại trong khung vàng' : 'công ' + vnd(job.pay)));
  $('jb').style.width = (job.st === 'carry' ? clamp(job.left / job.time * 100, 0, 100) : clamp(stay / .8 * 100, 0, 100)) + '%'; $('jb').style.background = job.st === 'carry' && job.left < job.time * .25 ? '#e2452b' : '#5bb24a';
  if (stay > .8) {
    stay = 0; if (P.foot && job.ride) { say('Lên xe rồi mới chở khách được', 'bad'); return; }
    if (job.st === 'go') { job.st = 'carry'; job.left = job.time; snd.good(); if (job.ride) P.view.set(rig({ shirt: '#fbfbf6', pants: '#3b4a68', helmet: '#e7a0b8', long: true, skin: 0 })); say(job.ride ? 'Khách đội nón, lên xe. Chạy êm nha!' : 'Lấy hàng xong, đi thôi!', 'good'); }
    else { const late = job.left < 0, tip = late ? 0 : Math.round(job.left / job.time * 8) * 1000, got = Math.max(5000, Math.round(job.pay * (late ? .6 : 1) * (.5 + job.hp / 200) / 1000) * 1000) + tip; save.money += got; save.done++; store(); snd.good(); float(P, '+' + vnd(got), 'm', 2.4); say(late ? 'Giao trễ, nhận ' + vnd(got) : 'Giao xong! Nhận ' + vnd(got) + (tip ? ', có tiền boa' : ''), late ? '' : 'good'); P.view.set(rig()); job = null; setTimeout(newOffers, 900); }
  }
  // mũi tên chỉ đường khi điểm đến ngoài màn hình
  if (job) { const q = job.st === 'go' ? job.a : job.b, [sx, sy] = view.project(q.x, 1, q.z), W = innerWidth, H = innerHeight, mx = 70, off = sx < mx || sx > W - mx || sy < mx || sy > H - mx, el = $('arrow'); if (off) { const [px, py] = view.project(P.x, 1, P.z), a = Math.atan2(sy - py, sx - px), r = Math.min(150, H * .28); el.removeAttribute('hidden'); el.style.transform = `translate(${px + Math.cos(a) * r}px,${py + Math.sin(a) * r}px) rotate(${a * 57.3 + 90}deg)`; } else el.setAttribute('hidden', ''); }
}

/* ---------- lái xe ---------- */
function blocked(x, z, r) {
  for (const b of boxes) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return b;
  for (const c of circles) if ((x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + r) ** 2) return c;
  if (x < -146 || x > 228 || z < -142) return 1; if (x < 98 ? z > RIVER - .9 : z > RIVER - .9) return 1;
  if (x > CANAL[0] - .8 && x < CANAL[1] + .8 && !(Math.abs(z) < HH[1] + .3) && !(Math.abs(z + 70) < HH[0] + .3)) return 1;
  return null;
}
function move(dx, dz, r) { // trượt dọc theo vật cản
  if (!blocked(P.x + dx, P.z + dz, r)) { P.x += dx; P.z += dz; return true; }
  if (!blocked(P.x + dx, P.z, r)) { P.x += dx; return Math.abs(dx) > Math.abs(dz) * 1.5; } if (!blocked(P.x, P.z + dz, r)) { P.z += dz; return Math.abs(dz) > Math.abs(dx) * 1.5; } return false;
}
const K = (...a) => a.some(k => keys[k]);
function input() { const x = (K('KeyD', 'ArrowRight') ? 1 : 0) - (K('KeyA', 'ArrowLeft') ? 1 : 0), y = (K('KeyW', 'ArrowUp') ? 1 : 0) - (K('KeyS', 'ArrowDown') ? 1 : 0); let dir = null; if (Math.hypot(joy.x, joy.y) > .2) dir = [joy.x, joy.y]; else if (mouse.on) { const [px, py] = view.project(P.x, .5, P.z), X = mouse.x - px, Y = py - mouse.y, l = Math.hypot(X, Y); if (l > 26) { const m = Math.min(1, l / 170); dir = [X / l * m, Y / l * m]; } } return { x, y, dir }; }
function drive(dt) {
  const I = input(), brake = K('Space') || P.tb; let thr = 0, st = 0;
  if (P.foot) return walk(dt, I);
  const vm = 12.5, ms = clamp(.8 - P.v * .052, .16, .8), stop = P.busted && P.busted.st === 'talk';
  if (I.dir && !stop) { const [gx, gz] = view.ground(I.dir[0], I.dir[1]), d = angd(Math.atan2(gx, gz), P.yaw), m = Math.min(1, Math.hypot(...I.dir)); st = clamp(d * 1.5, -ms, ms); thr = Math.abs(d) > 2.2 && P.v > 2.5 ? -1 : m * (Math.abs(d) > 1 ? .5 : 1); }
  else if (!stop) { st = -I.x * ms; thr = I.y; // tự ghì thẳng theo đường khi thả tay lái
    if (!I.x && P.v > 2) { const q = Math.round(P.yaw / (Math.PI / 2)) * Math.PI / 2, d = angd(q, P.yaw); if (Math.abs(d) < .24) st = clamp(d * .9, -.12, .12); } }
  P.steer += (st - P.steer) * Math.min(1, dt * 7); P.thr = Math.max(0, thr); const pv = P.v, kerb = !onRoad(P.x, P.z);
  if (brake || stop) P.v = Math.max(0, P.v - 13 * dt); else if (thr < 0) P.v = P.v > .2 ? Math.max(0, P.v - 9 * dt) : Math.max(-1.6, P.v - 3 * dt); else { const top = vm * (kerb ? .55 : 1) * (I.dir ? Math.max(.25, thr) : 1); P.v += thr > 0 && P.v < top ? 5.4 * thr * (1 - P.v / (top * 1.25)) * dt : -(1.2 + Math.max(0, P.v - top) * 3) * dt * Math.sign(P.v || 1) * (Math.abs(P.v) > .05 ? 1 : 0); if (Math.abs(P.v) < .06 && !thr) P.v = 0; }
  const w = P.v * Math.tan(P.steer) / 1.45; P.yaw += w * dt; P.lean += (clamp(-w * P.v * .06, -.5, .5) - P.lean) * Math.min(1, dt * 8); P.dx = Math.sin(P.yaw); P.dz = Math.cos(P.yaw);
  if (!move(P.dx * P.v * dt, P.dz * P.v * dt, .42)) { if (P.v > 4) hit(P.v * 1.6); P.v *= -.18; }
  for (const a of traffic.list) { // va quẹt
    const X = a.x - P.x, Z = a.z - P.z; if (X * X + Z * Z > 12) continue; const lg = X * a.dx + Z * a.dz, lt = X * -a.dz + Z * a.dx, L = a.l + .55, W = a.w + .4; if (Math.abs(lg) > L || Math.abs(lt) > W) continue;
    const pl = L - Math.abs(lg), pw = W - Math.abs(lt), sl = -Math.sign(lg) * (pl < pw ? pl : 0), sw = -Math.sign(lt) * (pl < pw ? 0 : pw), rel = Math.hypot(P.dx * P.v - a.dx * a.v, P.dz * P.v - a.dz * a.v); move(a.dx * sl - a.dz * sw, a.dz * sl + a.dx * sw, .3);
    if (rel > 3 && P.bumpT <= 0) { hit(rel * 1.7); P.v *= .4; a.v *= .4; float(a, pick(['Ê, chạy kiểu gì vậy!', 'Trời đất ơi!', 'Từ từ thôi con!', 'Đi đứng kỳ cục!', 'Coi chừng xe tui!']), '', 1.6); } else if (P.v > a.v) P.v = Math.max(a.v, P.v - 12 * dt);
  }
  P.bumpT -= dt; if (kerb !== P.wasKerb) { P.wasKerb = kerb; if (Math.abs(P.v) > 3) { P.v *= .8; snd.bump(); if (job && job.st === 'carry') job.hp = Math.max(0, job.hp - 2); } }
  P.y += ((kerb ? .15 : 0) - P.y) * Math.min(1, dt * 14); P.view.pose(P.x, P.y, P.z, P.yaw, P.steer, P.lean + (Math.abs(P.v) < .1 ? .05 : 0), clamp((pv - P.v) / dt * .008, -.05, .08)); law(dt, kerb);
}
function hit(n) { if (P.bumpT > 0) return; P.bumpT = .9; snd.bump(); if (job && job.st === 'carry') { job.hp = Math.max(0, job.hp - n); if (job.hp < 40) say(job.ride ? 'Khách đang la đó, chạy êm lại!' : 'Đổ hết đồ của khách rồi!', 'bad'); } }
function walk(dt, I) {
  let gx = 0, gz = 0; const d = I.dir || (I.x || I.y ? [I.x / Math.hypot(I.x, I.y), I.y / Math.hypot(I.x, I.y)] : null); P.v = 0;
  if (d) { const m = Math.min(1, Math.hypot(...d));[gx, gz] = view.ground(...d); const l = Math.hypot(gx, gz) || 1; gx *= m / l; gz *= m / l; const v = 3.1; P.yaw = Math.atan2(gx, gz); P.dx = Math.sin(P.yaw); P.dz = Math.cos(P.yaw); move(gx * v * dt, gz * v * dt, .28); }
  P.y = onRoad(P.x, P.z) ? 0 : .15; P.walk.pose(P.x, P.y, P.z, P.yaw, d ? 2.2 : 0, dt); P.steer = 0;
}
function mount() {
  if (Math.abs(P.v) > 1.2) { say('Dừng hẳn rồi mới xuống xe', 'bad'); return; }
  if (!P.foot) { if (job && job.ride && job.st === 'carry') { say('Đang chở khách, chưa xuống xe được', 'bad'); return; } P.foot = true; P.bk = { x: P.x, z: P.z, yaw: P.yaw }; const o = rig(); o.rider = null; P.view.set(o); P.view.pose(P.x, P.y, P.z, P.yaw, .4, .09); for (const s of [1, -1]) if (!blocked(P.x + P.dz * .9 * s, P.z - P.dx * .9 * s, .28)) { P.x += P.dz * .9 * s; P.z -= P.dx * .9 * s; break; } P.walk.g.visible = true; P.w = .3; P.l = .3; $('t3').textContent = 'LÊN XE'; }
  else if (Math.hypot(P.x - P.bk.x, P.z - P.bk.z) < 2.6) { P.foot = false; Object.assign(P, P.bk); P.dx = Math.sin(P.yaw); P.dz = Math.cos(P.yaw); P.view.set(rig()); P.walk.g.visible = false; P.w = .37; P.l = 1.02; $('t3').textContent = 'XUỐNG'; say('Đội nón bảo hiểm, lên xe', '', 1.4); } else say('Lại gần xe để lên', '', 1.5);
}

/* ---------- luật giao thông ---------- */
function law(dt, kerb) {
  const cop = traffic.cops.reduce((b, c) => { const d = Math.hypot(c.x - P.x, c.z - P.z); return d < b.d ? { c, d } : b; }, { d: 1e9 });
  P.fineCd = (P.fineCd || 0) - dt; let why = null;
  P.kerb = kerb && P.v > 1.6 && P.x > -200 ? P.kerb + dt : 0; if (P.kerb > 1.3 && cop.d < 24) why = 'Chạy xe trên vỉa hè';
  let near = null; for (const n of nodes) if (n.lit && Math.hypot(n.x - P.x, n.z - P.z) < 15) near = n; // vượt đèn đỏ
  const inside = near && Math.abs(P.x - near.x) < near.vh + .6 && Math.abs(P.z - near.z) < near.hh + .6;
  if (inside && !P.inside) { const ax = Math.abs(P.x - near.x) / near.vh > Math.abs(P.z - near.z) / near.hh ? 'x' : 'z', to = ax === 'x' ? P.dx * (near.x - P.x) : P.dz * (near.z - P.z); if (to > 0 && P.v > 1.5 && signal(near, ax, traffic.time) === 'r') { if (cop.d < 38 && cop.c.node === near) why = 'Vượt đèn đỏ'; else float(P, 'Vượt đèn đỏ!', 'p', 1.4); } } P.inside = inside;
  let lane = 0; if (!inside && !near && !kerb) { for (let j = 0; j < 3; j++) { const o = P.z - HZ[j]; if (Math.abs(o) < HH[j] && Math.abs(P.dx) > .8) lane = P.dx * o; } for (let i = 0; i < 4; i++) { const o = P.x - VX[i]; if (Math.abs(o) < VH[i] && Math.abs(P.dz) > .8) lane = -P.dz * o; } } P.wrong = lane < -1 && P.v > 2 ? P.wrong + dt : 0; if (P.wrong > 2.2 && cop.d < 26) why = 'Chạy ngược chiều';
  const B = P.busted;
  if (why && !B && P.fineCd < 0) { P.busted = { c: cop.c, why, st: 'call', t: 0 }; const c = cop.c; if (c.a) { c.a.fine = null; c.a = null; } c.st = 'player'; snd.whistle(); float(c, 'Tấp vô lề!', 'p', 2.5); say('CSGT thổi: ' + why.toLowerCase() + '. Dừng xe lại!', 'bad', 5); }
  if (B) {
    B.t += dt; const d = Math.hypot(B.c.x - P.x, B.c.z - P.z); let done = 0;
    if (B.st === 'call') { if (Math.abs(P.v) < .4 && B.t > .6) { B.still = (B.still || 0) + dt; if (d < 2.2 || B.still > 9) { B.st = 'talk'; B.t = 0; float(B.c, 'Cho xem giấy tờ', 'p', 2.4); } } else if (d > 46 || B.t > 16) done = 60000; }
    else if (B.t > 2.6) done = 30000;
    if (done) { const flee = done > 30000; save.money = Math.max(0, save.money - done); store(); snd.bad(); float(P, '-' + vnd(done), 'm', 2.2); say(flee ? 'Bỏ chạy, bị phạt nguội ' + vnd(done) : 'Nộp phạt ' + vnd(done) + ': ' + B.why.toLowerCase(), 'bad', 4); B.c.st = 'idle'; B.c.cool = 12; P.busted = null; P.fineCd = 7; P.kerb = P.wrong = 0; }
  }
}
function onEvent(t, o) { const d = Math.hypot(o.x - view.target.x, o.z - view.target.z); if (d > 22) return; if (t === 'whistle') { if (playing) snd.whistle(); float(o, 'Tấp vô lề!', 'p', 2); } else if (t === 'fineAI') float(o, o.a.view.rig.noHelmet ? 'Không đội nón bảo hiểm' : 'Kiểm tra giấy tờ', 'p', 2.6); else if (t === 'scare') float(o, pick(['Ui da!', 'Lề của người ta mà!', 'Hết hồn!']), '', 1.4); }

/* ---------- giao diện ---------- */
let msgT = 0; function say(t, c = '', s = 2.6) { const e = $('msg'); e.textContent = t; e.className = 'hud px on ' + c; msgT = s; }
const fl = []; function float(o, t, c, s) { if (fl.length > 8) return; const e = document.createElement('div'); e.className = 'b ' + c; e.textContent = t; $('fx').append(e); fl.push({ o, e, t: s, up: c === 'm' ? 1 : 0 }); }
const mb = document.createElement('canvas'); const mp = (x, z) => [(x + 150) / 382 * 210, (z + 146) / 246 * 140];
function drawMapBase() { mb.width = 210; mb.height = 140; const c = mb.getContext('2d'), R = (x0, z0, x1, z1, f) => { const a = mp(x0, z0), b = mp(x1, z1); c.fillStyle = f; c.fillRect(Math.round(a[0]), Math.round(a[1]), Math.round(b[0] - a[0]) || 1, Math.round(b[1] - a[1]) || 1); }; R(-150, -146, 232, 100, '#5d7a44'); R(-150, RIVER, 232, 100, '#a8945c'); R(CANAL[0], -146, CANAL[1], RIVER, '#a8945c'); for (const b of boxes) R(b.x0, b.z0, b.x1, b.z1, '#c08a64'); const W = '#e9dfc6'; HZ.forEach((z, j) => R(-150, z - HH[j], j < 2 ? 232 : 85, z + HH[j], W)); VX.forEach((x, i) => R(x - VH[i], -146, x + VH[i], i < 3 ? 76 : 6, W)); }
function drawMap() { const c = $('map').getContext('2d'); c.drawImage(mb, 0, 0); const dot = (x, z, f, s) => { const [a, b] = mp(x, z); c.fillStyle = '#211a26'; c.fillRect(Math.round(a - s / 2) - 1, Math.round(b - s / 2) - 1, s + 2, s + 2); c.fillStyle = f; c.fillRect(Math.round(a - s / 2), Math.round(b - s / 2), s, s); }; for (const k of traffic.cops) dot(k.x, k.z, '#2b7fd0', 4); if (job) { const t = job.st === 'go' ? job.a : job.b; if (T % .8 < .55) dot(t.x, t.z, '#ffd24a', 7); } else for (const o of offers) dot(o.a.x, o.a.z, '#ffd24a', 4); dot(P.x, P.z, '#e2452b', 6); }

/* ---------- vòng lặp ---------- */
const RED = new THREE.Color('#ff2a1c').multiplyScalar(1.5), YEL = new THREE.Color('#ffc21c').multiplyScalar(1.4), GRN = new THREE.Color('#2cff6a').multiplyScalar(1.3), OFF = new THREE.Color('#15151a');
let hudT = 0;
function tick(dt) {
  T += dt; clock = (clock + dt * 24 / 720) % 24; if (playing) drive(dt);
  if (!playing) { tourT -= dt; if (tourT < 0) { tourT = 9; tour = T < .2 ? 0 : (tour + 1) % TOUR.length; const t = TOUR[tour]; const nar = innerWidth <= 760; camT.set(t[0], 0, t[1]); view.target.copy(camT); $('cv').textContent = t[2]; traffic.populate(t[0], t[1], true); U.uPP.value.set(0, -999, 0); if (nar) { const k = innerHeight * .36 / view.scale / view.ppm * Math.SQRT1_2 * 2; view.target.x += k; view.target.z += k; } else { view.target.x -= innerWidth * .2 / view.scale / view.ppm * .7071; view.target.z += innerWidth * .2 / view.scale / view.ppm * .7071; } } }
  else { const la = P.foot ? 0 : clamp(P.v * .28, 0, 3.4), k = 1 - Math.exp(-dt * 4); camT.set(P.x + P.dx * la, 0, P.z + P.dz * la); view.target.lerp(camT, k); U.uPP.value.set(P.x, P.y, P.z); }
  const fx = playing ? P.x : TOUR[tour][0], fz = playing ? P.z : TOUR[tour][1]; traffic.update(dt, playing ? P : null, fx, fz);
  for (const b of boats) { b.p += b.sp * dt; const L = b.canal ? 210 : 330, q = b.p % L, u = b.d > 0 ? q : L - q; if (b.canal) { b.m.position.set(b.lane, -1.2 + Math.sin(T * 1.3 + b.p) * .05, 100 - u); b.m.rotation.y = b.d > 0 ? Math.PI : 0; } else { b.m.position.set(-190 + u, -1.2 + Math.sin(T * 1.3 + b.lane) * .06, b.lane); b.m.rotation.y = b.d > 0 ? Math.PI / 2 : -Math.PI / 2; } }
}
function hud(dt) {
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').classList.remove('on');
  for (let i = fl.length - 1; i >= 0; i--) { const f = fl[i]; f.t -= dt; f.up += f.up ? dt * .9 : 0; if (f.t <= 0) { f.e.remove(); fl.splice(i, 1); continue; } const [x, y] = view.project(f.o.x, 2.7 + f.up, f.o.z); f.e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`; }
  if (!playing) return; updateJob(dt); hudT -= dt; if (hudT > 0) return; hudT = .12; drawMap(); $('kmh').textContent = Math.round(Math.abs(P.v) * 3.6); $('street').textContent = streetAt(P.x, P.z); $('money').textContent = vnd(save.money); const h = Math.floor(clock), m = Math.floor((clock - h) * 60); $('clock').textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  const near = nodes.find(n => n.lit && Math.hypot(n.x - P.x, n.z - P.z) < 24), H = $('hint'); let t = ''; if (P.foot) t = Math.hypot(P.x - P.bk.x, P.z - P.bk.z) < 2.6 ? 'F: đội nón, lên xe' : ''; else if (near && !P.inside) { const ax = Math.abs(P.dx) > .7 ? 'x' : 'z', to = (near.x - P.x) * P.dx + (near.z - P.z) * P.dz; if (to > 8 && signal(near, ax, traffic.time) === 'r') t = near.police ? 'Đèn đỏ, có CSGT' : 'Đèn đỏ'; } H.textContent = t; H.hidden = !t;
}
function frame(dt) {
  let r = dt; while (r > 0) { const s = Math.min(r, 1 / 30); tick(s); r -= s; }
  view.ppm = zooms[zi]; view.setTime(clock); bulbs.heads.forEach((h, i) => { const s = signal(h.s.b, h.s.axis, traffic.time); bulbs.setColorAt(i * 3, s === 'r' ? RED : OFF); bulbs.setColorAt(i * 3 + 1, s === 'y' ? YEL : OFF); bulbs.setColorAt(i * 3 + 2, s === 'g' ? GRN : OFF); }); bulbs.instanceColor.needsUpdate = true;
  view.render(T); hud(dt); if (playing) snd.engine(Math.abs(P.v), P.thr || 0, !P.foot);
}
function loop(now) { const dt = Math.min(.1, (now - last) / 1000); last = now; if (!window.__manual) frame(dt); requestAnimationFrame(loop); }

/* ---------- điều khiển ---------- */
addEventListener('keydown', e => { if (!playing) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = true; const n = /^(?:Digit|Numpad)([123])$/.exec(e.code); if (n) take(n[1] - 1); if (e.code === 'KeyF' || e.code === 'KeyE') mount(); if (e.code === 'KeyH') honk(); if (e.code === 'KeyZ') zi = (zi + 1) % 3; if (e.code === 'KeyM') mute(); });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.on = false; });
function honk() { snd.horn(); for (const a of traffic.list) if (!a.slot && Math.hypot(a.x - P.x, a.z - P.z) < 9 && (a.x - P.x) * P.dx + (a.z - P.z) * P.dz > 0) { a.pref = Math.min(a.seg.half - .8, a.off + 1.6); a.think = 0; } }
const mute = () => { $('bm').textContent = snd.toggle() ? 'Tiếng' : 'Im'; };
$('bz').onclick = e => { zi = (zi + 1) % 3; e.currentTarget.blur(); }; $('bm').onclick = e => { mute(); e.currentTarget.blur(); };
$('v').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { mouse.on = true; mouse.x = e.clientX; mouse.y = e.clientY; } }); addEventListener('pointermove', e => { if (mouse.on) { mouse.x = e.clientX; mouse.y = e.clientY; } }); addEventListener('pointerup', e => { if (e.pointerType === 'mouse') mouse.on = false; });
addEventListener('wheel', e => { if (playing) zi = clamp(zi + (e.deltaY < 0 ? 1 : -1), 0, 2); }, { passive: true }); addEventListener('resize', () => view && view.resize()); addEventListener('contextmenu', e => e.preventDefault());
{ const j = $('joy'), k = j.firstElementChild; const mv = e => { const r = j.getBoundingClientRect(); let x = (e.clientX - r.left - 64) / 48, y = (e.clientY - r.top - 64) / 48; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = -y; k.style.transform = `translate(${x * 40}px,${y * 40}px)`; }; j.onpointerdown = e => { j.setPointerCapture(e.pointerId); mv(e); }; j.onpointermove = e => { if (j.hasPointerCapture(e.pointerId)) mv(e); }; j.onpointerup = j.onpointercancel = () => { joy.x = joy.y = 0; k.style.transform = ''; }; $('t1').onpointerdown = () => { P.tb = true; }; $('t1').onpointerup = $('t1').onpointercancel = $('t1').onpointerleave = () => { P.tb = false; }; $('t2').onpointerdown = honk; $('t3').onpointerdown = mount; }
window.__game = { tick, hud, get P() { return P; }, get traffic() { return traffic; }, get view() { return view; }, get job() { return job; }, frame, keys, setClock: h => { clock = h; }, setZoom: i => { zi = i; }, take, setTour: i => { tour = i - 1; tourT = -1; } };
init();
