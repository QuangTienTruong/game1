// Vòng lặp chính: người chơi, đơn hàng, luật giao thông, giao diện.
import * as THREE from '../vendor/three.module.min.js';
import { PX, View, makeMat, U, pudAt } from './render.js';
import { BOUNDS, D, nodes, segs, pos, signal, locate, kind, onRoad, streetAt, hitAt, quaRao, addPost, drawPolys } from './net.js';
import * as BR from './bridge.js';
import { Tour, GATE, FARE as VE } from './thuyen.js';
import { TET, Lan, Phao, LAN } from './tet.js';
import { Bus, near as nearTram, FARE, GROUPS } from './bus.js';
import { People } from './people.js';
import { trams, places } from './city.js';
import { seats, planCity, initCity, stream, boatGeo, spots, labels, lampSpots, lampHeads, depot, shaded, around, flocks } from './city.js';
import { Traffic, flow } from './traffic.js';
import { JOBS, ACCS, MODELS, DOI, OTO, artCar, BikeView, WalkView, CarView, carGeo, randomRig, playerLook } from './actors.js';
import * as snd from './audio.js';
import { fixGear, SHOPS, cap, used, offersOf, walkSpeed, tipRate, convict, cleanJob, level } from './gear.js';
import { Panels, icon } from './ui.js';
import { Crowd, snapshot, profile } from './multi.js';
import { Room } from './room.js';
import * as PT from './party.js';
import * as AP from './app.js';
import { Fx } from './fx.js';
import { Life } from './life.js';
import { placeAt } from './civic.js';
import { lift, grade } from './spans.js';
import { Social } from './social.js';
import { CauCa, gan } from './cauca.js';
import { MOI } from './ca.js';
import { Tua, Phu, CANH, DAI, NHE, chanDung } from './bia.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const angd = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const vnd = n => Math.round(n).toLocaleString('vi-VN') + 'đ';
let save = { money: 0, done: 0, job: 'taixe', color: '', sex: 'nu', skin: 0, acc: null, model: '', paint: '' };
try { save = { ...save, ...JSON.parse(localStorage.getItem('mytho') || '{}') }; } catch { }
const J = () => JOBS.find(j => j.id === save.job) || JOBS[0], paints = () => MODELS.find(m => m.id === save.model).paints;
function fixSave() { save.job = J().id; if (!J().colors.includes(save.color)) save.color = J().colors[0]; if (!Array.isArray(save.acc)) save.acc = [...J().acc]; save.model = DOI[save.model] || save.model; if (!MODELS.some(m => m.id === save.model)) save.model = J().model; if (!paints().includes(save.paint)) save.paint = paints()[0]; fixGear(save); } fixSave();
let rev = 1; const store = () => { rev++; try { localStorage.setItem('mytho', JSON.stringify(save)); } catch { } };

let cau, cauNear = false, lan, phao = new Phao(), tour, tourNear = null, bus, folk, busNear = null, soc, part, life, view, traffic, crowd, room, P, bulbs, dyn, playing = false, clock = 9, last = 0, T = 0, zi = [1, 2, 3, 4].includes(save.zoom) ? save.zoom : 2, flow_, camT = new THREE.Vector3();
// năm góc nhìn, từ xa tới gần. Mỗi góc là một số nguyên lần 27 điểm màn hình cho một đơn vị đường, luôn khác nhau ở mọi cỡ cửa sổ
const GOC = ['Toàn cảnh', 'Nhìn rộng', 'Nhìn vừa', 'Nhìn gần', 'Cận cảnh'];
const zooms = () => { const f = innerHeight * (window.devicePixelRatio || 1) / (isNar() ? 400 * innerHeight / innerWidth : wideP() ? 430 : 560), vua = 2 * Math.max(1, Math.round(f * .6)), gan = Math.max(vua + 1, 2 * Math.round(f)); return [0, Math.max(1, vua / 2), vua, gan, Math.max(gan + 1, 2 * Math.round(f * 1.5))]; };
const setZoom = i => { i = clamp(i, 0, 4); if (i === zi) return; zi = i; if (!tour.busy) { save.zoom = i; store(); } say(GOC[i], '', 1.1); };
const isNar = () => innerWidth < 560 || (innerWidth <= 760 && innerHeight > innerWidth), wideP = () => innerHeight <= 500 && innerWidth >= 560; // điện thoại dọc, điện thoại ngang
const boats = [], keys = {}, joy = { x: 0, y: 0 }, mouse = { on: false, x: 0, y: 0 };

/* ---------- khởi tạo ---------- */
async function init() {
  const buoc = (p, t) => new Promise(r => { $('tb').style.width = p + '%'; $('tt').textContent = t; setTimeout(r, 16); });
  await buoc(12, 'Đang tải chữ…');
  try { await Promise.race([document.fonts.load('800 40px "Be Vietnam Pro"', 'Mỹ Tho'), new Promise(r => setTimeout(r, 2500))]); } catch { }
  try { view = new View($('v')); } catch (e) { $('tt').textContent = $('go').textContent = 'Trình duyệt chưa bật WebGL'; return; }
  await buoc(28, 'Đang vẽ bản đồ…'); const sc = view.scene; planCity(); await buoc(45, 'Đang dựng phố…'); initCity(sc, makeMat(), t => makeMat({ map: t })); dyn = makeMat({ dyn: true });
  // đèn tín hiệu
  const heads = []; const pole = new THREE.CylinderGeometry(.07, .09, 4.2, 6), box = new THREE.BoxGeometry(.42, 1.25, .42), blk = new THREE.MeshLambertMaterial({ color: '#3a3b44' });
  for (const s of segs) if (s.b.lit) { const k = s.L - s.boxB + .4, o = s.half + .9; const q = pos(s, k, o, {}); heads.push({ s, x: q.x, z: q.z }); }
  const im = (g, m, n) => { const i = new THREE.InstancedMesh(g, m, n); i.frustumCulled = false; sc.add(i); return i; }, M4 = new THREE.Matrix4();
  const ip = im(pole, blk, heads.length), ib = im(box, blk, heads.length); ip.castShadow = ib.castShadow = true; bulbs = im(new THREE.BoxGeometry(.5, .3, .5), new THREE.MeshBasicMaterial(), heads.length * 3); bulbs.heads = heads;
  heads.forEach((h, i) => { ip.setMatrixAt(i, M4.makeTranslation(h.x, 2.1, h.z)); ib.setMatrixAt(i, M4.makeTranslation(h.x, 4.6, h.z)); addPost(h.x, h.z, .15); for (let k = 0; k < 3; k++) bulbs.setMatrixAt(i * 3 + k, M4.makeTranslation(h.x, 5 - k * .38, h.z)); });
  bulbs.setColorAt(0, new THREE.Color());
  // vũng sáng đèn đường ban đêm
  const lm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uNight: U.uNight }, vertexShader: 'varying vec2 u; void main(){u=uv-.5; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform float uNight; void main(){float d=length(u)*2.; float a=max(0.,1.-d); vec2 b=mod(floor(gl_FragCoord.xy),4.); a=floor(a*7.+(mod(b.x+b.y*2.,4.)*4.+mod(b.x*3.+b.y,4.))/16.)/7.; gl_FragColor=vec4(vec3(1.,.66,.3)*a*a*.6*uNight,0.);}' });
  const lp = im(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), lm, lampSpots.length); lampSpots.forEach(([x, z], i) => lp.setMatrixAt(i, M4.makeTranslation(x, .2, z)));
  { // chùm sáng tỏa xuống từ đầu đèn
    const cm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uNight: U.uNight }, vertexShader: 'varying vec2 u; void main(){ u=uv; vec3 c=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz, r=vec3(.7071,0.,-.7071); gl_Position=projectionMatrix*viewMatrix*vec4(c+r*position.x*6.4+vec3(0.,(position.y-.5)*6.6,0.),1.); }', fragmentShader: 'varying vec2 u; uniform float uNight; void main(){ if(uNight<.02) discard; float h=1.-u.y, w=.05+h*.42, d=abs(u.x-.5)/w; float a=smoothstep(1.,.25,d)*pow(max(0.,1.-h),1.15)*.5+smoothstep(.09,.0,length((u-vec2(.5,.985))*vec2(1.,1.)))*.9; vec2 b=mod(floor(gl_FragCoord.xy),4.); a=floor(a*14.+(mod(b.x+b.y*2.,4.)*4.+mod(b.x*3.+b.y,4.))/16.)/14.; gl_FragColor=vec4(vec3(1.,.86,.6)*a*.62*uNight,0.); }' });
    const c = im(new THREE.PlaneGeometry(1, 1), cm, lampHeads.length); c.frustumCulled = false; c.renderOrder = 3; lampHeads.forEach(([x, y, z], i) => c.setMatrixAt(i, M4.makeTranslation(x, y, z))); }
  // ghe tàu trên kênh Bảo Định và sông Tiền
  const riv = [[8, '#a8432c', false], [7, '#2f7d8c', true], [11, '#3f6f9c', true], [6, '#5f8a3a', false], [9, '#b9782c', false], [6, '#a8432c', false], [6, '#2f7d8c', true], [7, '#b9782c', false]], bm = makeMat();
  riv.forEach(([l, c, k], i) => { const m = new THREE.Mesh(boatGeo(l, c, k), bm); m.castShadow = true; sc.add(m); boats.push({ m, canal: i > 4, p: rnd(0, 240), sp: rnd(1.1, 2.4), d: i % 2 ? 1 : -1, lane: i > 4 ? (i - 6) * 3 : 112 + i * 8, bank: i < 5 }); }); for (const [l, c, k, z, d] of [[14, '#3f6f9c', true, 350, 1], [12, '#a8432c', false, 378, -1], [16, '#2f7d8c', true, 405, 1], [10, '#5f8a3a', false, 430, -1], [14, '#b9782c', true, 455, 1], [9, '#a8432c', false, 515, -1]]) { const m = new THREE.Mesh(boatGeo(l, c, k), bm); m.castShadow = true; sc.add(m); boats.push({ m, canal: false, p: rnd(0, 240), sp: rnd(1.6, 2.8), d, lane: z }); }
  await buoc(66, 'Đang thả xe ra đường…');
  crowd = new Crowd(sc, dyn, (u, t) => float(u, t, '', 5)); room = new Room({ crowd, me: () => ({ P, save, rev, clock, time: traffic.time, paused: ui.open || big.on }), chat: heard, act: (u, a) => soc?.hear(u, a), people, sync: (h, t) => { const d = ((h - clock + 36) % 24) - 12; if (Math.abs(d) > .03) clock = h; if (Math.abs(t - traffic.time) > .4) traffic.time = t; } }); traffic = new Traffic(sc, dyn); traffic.events = onEvent; flow_ = new BR.Flow(k => { const a = {}; if (k === 'car') { const o = Math.random() < .5 ? artCar(pick(OTO).id) : carGeo(pick(['sedan', 'suv', 'mpv', 'hatch']), pick(['#f0f0ec', '#b01f2a', '#2a2d36', '#8d949c', '#3f7fc0'])); a.l = o.len + .1; a.w = o.w + .02; a.view = new CarView(sc, dyn, o); } else a.view = new BikeView(sc, dyn, randomRig()); return a; }, 14); if (matchMedia('(pointer:coarse)').matches) traffic.max = 70;
  // người chơi
  P = { up: false, isPlayer: true, id: 0, x: 0, z: 0, y: 0, yaw: 0, v: 0, steer: 0, lean: 0, w: .37, l: 1.02, dx: 1, dz: 0, foot: false, kerb: 0, wrong: 0, busted: null, hp: 100, bumpT: 0 };
  P.view = new BikeView(sc, dyn, rig()); P.view.pk = .1; P.walk = new WalkView(sc, dyn, walkO()); 
  part = new Fx(sc); life = new Life(sc, dyn, flocks(), animal, traffic.max < 100);
  soc = new Social({ P, crowd, room, say, float, snd, part, name: nameOf, free: (x, z) => !blocked(x, z, .22), dismount: () => { if (!P.foot) { P.v = 0; mount(); } }, getOn, getOff, ferry, foot: () => footBar(), reseat: (q, o) => { if (q === P) { P.pass = o ? playerLook(o.p, true) : null; if (!P.foot) P.view.set(jobRig()); } else if (q.ride) q.view.set({ ...q.ride, rider: q.foot ? null : o ? { ...q.ride.rider, pass: o === P ? playerLook(save, true) : playerLook(o.p, true) } : q.ride.rider }); }, rev: () => rev, busy: body => cau?.on ? 'Đang câu cá, cất cần đã' : bus.busy ? 'Đang đi xe buýt' : body && tour.busy ? 'Đang đi du thuyền, lên bờ rồi chơi trò này' : P.busted ? 'Đang làm việc với CSGT' : body && job && job.ride && job.st === 'carry' ? 'Bạn đang chở khách' : body && Math.abs(P.v) > 4 ? 'Dừng xe lại đã' : '' });
  tour = P.tau = new Tour(sc, dyn, { P, say, snd, part, alone: () => !crowd.shown.length, others: () => crowd.shown, done: tourEnd, pay: () => { const free = save.money < VE; if (!free) { save.money -= VE; store(); } snd.good(); say(free ? 'Hết tiền rồi hả? Tài công cho đi ké nha!' : 'Lên tàu! Vé ' + vnd(VE) + '. Bạn đi lại trên sàn được', 'good', 3.4); }, input: () => { const I = input(), d = I.dir || (I.x || I.y ? [I.x / Math.hypot(I.x, I.y), I.y / Math.hypot(I.x, I.y)] : null); if (!d) return null; const g = view.ground(...d), l = Math.hypot(...g) || 1, m = Math.min(1, Math.hypot(...d)); return [g[0] / l * m, g[1] / l * m]; } });
  if (TET) lan = new Lan(sc, dyn);
  cau = P.cau = new CauCa(sc, dyn, { P, say, float, snd, part, save: () => save, store, look: can => { P.walk.set(playerLook({ ...save, can }, false)); footBar(); }, xong: () => { hudT = 0; }, loi: cauLoi, vang: L => { say('Trời ơi, ' + L.ten + '! Cả bến ai cũng ngó!', 'good', 4.5); for (let i = 0; i < 40; i++) part.add({ x: P.x + rnd(-1, 1), y: P.y + 2 + Math.random(), z: P.z + rnd(-1, 1), vx: rnd(-2, 2), vy: rnd(2, 5), vz: rnd(-2, 2), g: 6, s: .1, t: 1.6, col: pick(['#ffd24a', '#fff2c0', '#ff8a3a']), lit: 1 }); } });
  bus = new Bus(sc, dyn, { P, say, snd, traffic, board: boardBus, arrive: leaveBus }); folk = new People(sc, dyn, (a, t) => { if (playing && !ui.open) float(a, t, '', 2.2); }, matchMedia('(pointer:coarse)').matches);
  // vòng đánh dấu điểm đến
  P.ring = new THREE.Mesh(new THREE.RingGeometry(2.5, 3.1, 4, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd24a', side: THREE.DoubleSide })); P.pin = new THREE.Mesh(new THREE.ConeGeometry(.55, 1.2, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffd24a' })); P.ring.visible = P.pin.visible = false; sc.add(P.ring, P.pin);
  P.way = new THREE.InstancedMesh(new THREE.ShapeGeometry(new THREE.Shape([[0, .75], [.62, -.1], [.62, -.6], [0, .2], [-.62, -.6], [-.62, -.1]].map(a => new THREE.Vector2(...a)))).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffd24a' }), 16); P.way.frustumCulled = false; P.way.count = 0; sc.add(P.way);
  await buoc(82, 'Đang mở cửa hàng quán…'); buildMenu(); stage(true); drawMapBase(); await buoc(94, 'Sắp xong rồi…'); moBia(); $('go').disabled = $('nx').disabled = false; $('nx').textContent = 'Chọn trang phục'; last = performance.now(); requestAnimationFrame(loop);
}
const rig = pass => ({ model: save.model, paint: save.paint, rider: playerLook(save, true, pass) });
const walkO = () => playerLook(save, false);
const jobRig = () => rig(P.pass || (job && job.ride && job.st === 'carry' ? PASS[save.job] || PASS.taixe : undefined));

/* ---------- chọn nghề, trang phục ---------- */
const HOME = { taixe: 'food', yte: 'Bệnh viện Đa khoa', giaovien: 'Trường THPT Nguyễn Đình Chiểu', traicay: 'Chợ Mỹ Tho', thodien: 'repair', buuta: 'Bưu điện', huongdan: 'Nhà thờ Chánh Tòa', daubep: 'food' };
let step = 1; const base = {};
// đứng cạnh xe trên vỉa hè trước nơi làm việc
function stage(xa) { // xa: chỉ tính chỗ đứng, chưa dựng phố quanh đó
  const h = HOME[save.job], t = spots.find(s => s.name.startsWith(h) || s.tag === h), g = t.g; let b = null; for (let i = 0; i < 135 && !b; i++) { const s = t.s + (i % 2 ? 1 : -1) * Math.ceil(i % 45 / 2) * 1.2, q = pos(g, s, g.half + 2.9, {}); if (s > g.boxA + 2 && s < g.L - g.boxB - 2 && kind(q.x, q.z) === 3 && !hitAt(q.x, q.z, i < 90 ? 2.5 : 1.4) && (i > 44 || !hitAt(q.x + 3.4, q.z - .4, 3.2)) && (i > 89 || !shaded(q.x, q.z)) && !(g === depot.g && s > depot.s0 - 9 && s < depot.s1 + 7)) b = { q, s }; } if (!b) b = { q: pos(g, t.s, g.half + 2.7, {}), s: t.s };
  base.g = g; base.s = b.s; base.x = b.q.x; base.z = b.q.z; P.x = b.q.x; P.z = b.q.z; P.y = .15; $('cv').textContent = J().name + ', ' + t.name; if (!xa) { stream(P.x, P.z, true); traffic.flow = flow(clock); traffic.populate(P.x, P.z, true); } dress();
}
function dress() { P.view.set({ ...rig(), rider: null }); P.walk.set(walkO()); P.walk.g.visible = P.view.g.visible = true; }
function buildMenu() {
  const btn = (txt, on, f, cls, bg) => { const b = document.createElement('button'); b.setAttribute('aria-pressed', on); if (cls) b.className = cls; if (bg) { b.style.background = bg; b.setAttribute('aria-label', txt); } else b.textContent = txt; b.onclick = () => { f(); store(); buildMenu(); dress(); }; return b; };
  $('jobs').replaceChildren(...JOBS.map(j => { const b = document.createElement('button'), n = document.createElement('b'), d = document.createElement('small'); b.className = 'jb'; b.style.borderLeftColor = j.id === save.job ? save.color : j.colors[0]; b.setAttribute('aria-pressed', j.id === save.job); n.textContent = j.name; d.textContent = j.desc; b.append(n, d); b.onclick = () => { if (j.id !== save.job) { save.job = j.id; save.color = ''; save.acc = null; save.model = ''; save.paint = ''; fixSave(); store(); } buildMenu(); stage(); }; return b; }));
  $('px').replaceChildren(...[['nu', 'Nữ'], ['nam', 'Nam']].map(([v, t]) => btn(t, save.sex === v, () => save.sex = v)), ...['#eab98f', '#cf9466', '#a87048'].map((c, i) => btn('Màu da ' + (i + 1), save.skin === i, () => save.skin = i, 'sw', c)));
  $('pf').replaceChildren(...J().colors.map((c, i) => btn('Màu trang phục ' + (i + 1), save.color === c, () => save.color = c, 'sw', c)));
  $('pa').replaceChildren(...[...new Set([...J().acc, 'mask', 'glasses', 'khan', 'satchel'])].map(a => btn(ACCS[a][0], save.acc.includes(a), () => save.acc = save.acc.includes(a) ? save.acc.filter(x => x !== a) : [...save.acc, a])));
  $('pm').replaceChildren(...[...MODELS.filter(m => m.kind), ...MODELS.filter(m => !m.kind)].map(m => btn(m.name, m.id === save.model, () => { save.model = m.id; save.paint = m.paints[0]; }))); $('pc').replaceChildren(...paints().map((c, i) => btn('Màu xe ' + (i + 1), save.paint === c, () => save.paint = c, 'sw', c)));
  $('s1').hidden = step !== 1; $('s2').hidden = step !== 2; $('jn').textContent = J().name;
}
// các mục trong bảng hiện lần lượt, chỉ khi vừa đổi trang
const lanLuot = e => { [...e.children].forEach((c, i) => c.style.setProperty('--i', i)); e.classList.remove('vaoo'); void e.offsetWidth; e.classList.add('vaoo'); };

/* ---------- màn hình đăng nhập ---------- */
let bia = null, tua, nen, man; const cu = () => !!(save.choi || save.done || save.nick);
function moBia() { // thành phố chạy phía sau, bên trên là chữ tựa và khung tên
  tua ||= new Tua($('tua')); nen ||= new Phu($('nen'), true); man ||= new Phu($('man')); if (!bia) bia = { i: -1, t: 0, h: clock }; step = 1; buildMenu(); $('start').classList.add('bia'); tua.lai(); khung(); coBia(); quay(0); view.target.copy(bia.o); nen.kin(() => !bia || !stream(bia.o.x, bia.o.z)); stream(bia.o.x, bia.o.z, true); traffic.flow = flow(clock); traffic.populate(bia.o.x, bia.o.z, true);
  $('tai').hidden = true;
}
function khung() { // người đã chơi thì hiện hồ sơ và nút chơi tiếp, người mới thì hỏi tên
  const c = cu(); $('hso').hidden = !c; $('oten').hidden = c && !!save.nick; $('vd').hidden = !c; $('vg').textContent = c ? 'Chơi tiếp' : 'Vào game'; $('hten').textContent = save.nick || 'Khách'; $('hct').textContent = J().name + ', ngày ' + save.day; $('htien').textContent = vnd(save.money); $('ten').value = save.nick || '';
}
function coBia() { if (!bia) return; const nar = isNar(), d = window.devicePixelRatio || 1, w = nar ? innerWidth - 40 : wideP() ? innerWidth * .4 : Math.min(innerWidth * .42, innerHeight * .74), s = Math.max(1, Math.floor(w * d / tua.W)) / d; tua.cv.style.width = tua.W * s + 'px'; tua.cv.style.height = tua.H * s + 'px'; nen.co(nar ? 'duoi' : 'trai'); }
function quay(i) { bia.i = i % CANH.length; bia.t = 0; const c = CANH[bia.i]; clock = c.h; $('cv').textContent = c.n; bia.o = new THREE.Vector3(c.a[0], 0, c.a[1]); }
function tickBia(dt) { // máy quay trôi chậm, hết cảnh thì che màn rồi sang nơi khác
  bia.t += dt; const c = CANH[bia.i], k = NHE ? .5 : Math.min(1, bia.t / (DAI + 1)), v = view.w / view.ppm, S = isNar() ? 0 : v * .17 * Math.SQRT1_2, U = isNar() ? view.h / view.ppm * .1 * Math.SQRT2 : 0;
  view.target.set(c.a[0] + (c.b[0] - c.a[0]) * k - S + U, 0, c.a[1] + (c.b[1] - c.a[1]) * k + S + U); bia.o.copy(view.target);
  if (bia.t > DAI && !nen.huong) nen.che(() => { if (bia) quay(bia.i + 1); }, () => !bia || !stream(bia.o.x, bia.o.z));
  P.walk.pose(P.x, P.y, P.z, Math.PI / 4 + (NHE ? 0 : Math.floor(T / .8) % 8 * Math.PI / 4), 0, dt); if (!$('hso').hidden) { P.walk.g.updateMatrixWorld(true); P.walk.fig.walk(P.walk); chanDung($('cdg'), P.walk.fig); }
}
function roiBia() { if (!bia) return; clock = bia.h; bia = null; $('start').classList.remove('bia'); $('ten').blur(); if ($('ten').value.trim()) save.nick = $('ten').value.trim(); store(); stage(); }
const sangTrang = f => { if (!man.huong || man.huong < 0) { man.co(); man.che(f); } };
$('vao').onsubmit = e => { e.preventDefault(); if (!bia) return; save.nick = $('ten').value.trim() || save.nick || ''; store(); snd.start(); snd.good(); if (cu() && (save.choi || save.done)) sangTrang(() => $('go').onclick()); else sangTrang(() => { roiBia(); lanLuot($('jobs')); }); };
$('vd').onclick = () => sangTrang(() => { roiBia(); lanLuot($('jobs')); }); $('ve').onclick = () => sangTrang(moBia);
$('nx').onclick = () => { roiBia(); step = 2; buildMenu(); $('panel').scrollTop = 0; lanLuot($('s2')); }; $('bk').onclick = () => { step = 1; buildMenu(); $('panel').scrollTop = 0; lanLuot($('jobs')); };
$('go').onclick = () => {
  roiBia(); if (!man.huong) { man.co(); man.kin(); } snd.start(); playing = true; save.choi = 1; store(); $('start').hidden = true; $('ui').hidden = false; $('touch').classList.add('on'); $('go').blur(); const q = pos(base.g, base.s, base.g.half - .9, {}); Object.assign(P, { x: q.x, z: q.z, dx: q.dx, dz: q.dz, yaw: Math.atan2(q.dx, q.dz), y: 0, v: 0 }); P.view.set(rig()); P.walk.g.visible = false;
  for (const a of traffic.list) if (!a.slot && Math.hypot(a.x - P.x, a.z - P.z) < 5) traffic.kill(a); traffic.list = traffic.list.filter(a => !a.dead); newOffers(); if (PT.NET) { AP.awake(); if (party) room.start(party); } else room.start(); say(!matchMedia('(pointer:coarse)').matches ? 'Bấm hình tờ đơn (Q) để nhận việc' : 'Bấm hình tờ đơn để nhận việc', '', 5); setTimeout(() => $('keys').classList.add('off'), 25000);
};

/* ---------- đơn hàng theo nghề ---------- */
let offers = [], job = null, stay = 0;
const WORK = {
  taixe: [{ f: ['food'], w: ['2 tô hủ tiếu', '3 ổ bánh mì thịt', 'Cơm tấm sườn bì', 'Bánh giá nóng giòn'] }, { f: ['cafe'], t: ['office', 'home', 'school', 'hospital'], w: ['2 ly cà phê sữa đá', '4 ly trà đào', 'Bạc xỉu và bánh ngọt'] }, { f: ['shop', 'market'], t: ['home', 'office', 'hotel'], w: ['Túi đồ siêu thị', 'Giỏ cá, rau tươi'] }, { ride: 1, w: ['Chở khách'] }],
  yte: [{ f: ['hospital'], t: ['home'], w: ['Thuốc huyết áp', 'Thuốc cho người già'] }, { f: ['hospital'], t: ['hospital'], w: ['Mẫu xét nghiệm gấp', 'Máu dự trữ'], fast: .85, pay: 1.35 }, { f: ['hospital'], t: ['school', 'office'], w: ['Túi sơ cứu', 'Thùng vắc xin'] }],
  giaovien: [{ f: ['school'], t: ['school'], w: ['Bài kiểm tra', 'Đề thi niêm phong'] }, { f: ['school'], t: ['home', 'sight'], ride: 1, w: ['Đưa học trò về'] }, { f: ['office', 'shop'], t: ['school'], w: ['Thùng sách thư viện', 'Phấn và tập vở'] }],
  traicay: [{ f: ['market'], t: ['home'], w: ['Chục vú sữa Lò Rèn', 'Thanh long Chợ Gạo', 'Sầu riêng Ngũ Hiệp'] }, { f: ['market'], t: ['hotel', 'food', 'office'], w: ['Mâm trái cây', 'Dừa xiêm gọt sẵn'] }, { f: ['market'], t: ['sight', 'school'], w: ['Xoài cát Hòa Lộc', 'Bưởi da xanh'] }],
  thodien: [{ f: ['repair'], t: ['home'], w: ['Sửa máy bơm nước', 'Thay ống nước bể'], fix: 1 }, { f: ['repair'], t: ['school', 'hospital', 'office'], w: ['Sửa quạt trần', 'Thay cầu dao'], fix: 1 }, { f: ['repair'], t: ['food', 'market', 'hotel'], w: ['Sửa tủ lạnh', 'Nối lại dây điện'], fix: 1 }],
  buuta: [{ f: ['post'], t: ['home'], w: ['Thư bảo đảm', 'Bưu phẩm từ Sài Gòn'] }, { f: ['post'], t: ['office', 'hospital'], w: ['Công văn hỏa tốc'], fast: .85, pay: 1.3 }, { f: ['post'], t: ['school', 'shop', 'hotel'], w: ['Báo sáng', 'Thùng hàng'] }],
  huongdan: [{ f: ['hotel'], t: ['sight'], ride: 1, w: ['Chở du khách'] }, { f: ['sight'], t: ['sight', 'food'], ride: 1, w: ['Chở du khách'] }, { f: ['market'], t: ['hotel'], w: ['Đặc sản làm quà', 'Kẹo dừa, mắm tôm chà'] }],
  daubep: [{ f: ['food'], t: ['office', 'school', 'hospital'], w: ['5 tô hủ tiếu Mỹ Tho', 'Hủ tiếu khô, để riêng nước'] }, { f: ['food'], t: ['home', 'hotel'], w: ['3 tô hủ tiếu sườn', 'Hủ tiếu hải sản'] }, { f: ['market'], t: ['food'], w: ['Xương, tôm, thịt bằm', 'Bánh hủ tiếu Gò Cát'] }],
};
const DISH = [[/Hủ tiếu/, '2 tô hủ tiếu'], [/Bánh bèo/, 'Bánh bèo nước cốt dừa'], [/Bánh mì/, '3 ổ bánh mì thịt'], [/Cơm tấm/, 'Cơm tấm sườn bì'], [/Chè/, '4 ly chè bưởi'], [/Bánh giá/, 'Bánh giá nóng giòn']];
const PASS = { taixe: { shirt: '#fbfbf6', pants: '#3b4a68', helmet: '#e7a0b8', long: true, fem: true, skin: 0 }, giaovien: { shirt: '#fbfbf6', pants: '#27304f', scarf: '#d8261c', bag: '#2f6fc4', helmet: '#4a7fc4', skin: 0 }, huongdan: { shirt: '#e07a4a', pants: '#c9b98a', hair: '#c99a4a', camera: true, helmet: '#f0f0ea', skin: 0 } };
const low = t => t[0].toLowerCase() + t.slice(1), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function newOffers() {
  offers = []; offerKey = save.job + offersOf(save);
  const W = WORK[save.job]; for (const k of [...W, pick(W), pick(W)].slice(0, offersOf(save))) {
    const src = spots.filter(s => (k.f ? k.f.includes(s.tag) : !CA_.includes(s.tag)) && (save.job !== 'daubep' || s.tag !== 'food' || /Hủ tiếu/.test(s.name))), A = [...src].sort((a, b) => dist(a, P) - dist(b, P)).filter((s, i, l) => i < Math.max(3, Math.min(10, l.length * .25)) && !offers.some(o => o.a === s)); const a = pick(A.length ? A : src);
    let B = spots.filter(s => s !== a && (k.t ? k.t.includes(s.tag) : !CA_.includes(s.tag)) && !offers.some(o => o.b === s)); const near = B.filter(s => { const d = dist(a, s); return d > 80 && d < 420; }); if (near.length) B = near; else B = B.sort((p, q) => dist(a, p) - dist(a, q)).slice(0, 3); const b = pick(B), r = route(a, b), d = r.len;
    offers.push({ ...k, a, b, d, pay: Math.round((10 + d * .07) * (k.pay || (k.ride ? 1.2 : 1))) * 1000, title: (save.job === 'taixe' && k.f && DISH.find(d => d[0].test(a.name)) || [0, pick(k.w)])[1], time: (30 + d / 4.4) * (k.fast || 1), hp: 100 });
  }
  $('ol').replaceChildren(...offers.map((o, i) => { const b = document.createElement('button'); b.className = 'o'; b.innerHTML = '<kbd></kbd><span><b></b><small></small></span><em></em>'; b.querySelector('kbd').textContent = i + 1; b.querySelector('b').textContent = o.title; b.querySelector('small').textContent = o.b.name + ', ' + Math.round(o.d) + ' m, ' + (o.ride ? 'đón tại ' : 'lấy tại ') + o.a.name; b.querySelector('em').textContent = o.pay / 1000 + 'k'; b.onclick = () => { b.blur(); take(i); }; return b; }));
  $('list').hidden = false; $('job').style.display = 'none'; $('oh').textContent = 'Đơn đang chờ'; dockText();
}
function take(i) { const o = offers[i]; if (!o || job) return; job = { ...o, st: 'go', left: 0 }; wayT = 0; pin = null; $('list').hidden = true; $('job').style.display = 'block'; $('oh').textContent = 'Đang làm'; quest(false); snd.good(); say(o.ride ? 'Tới đón khách nào' : 'Tới ' + o.a.name + (o.fix ? ' lấy đồ nghề' : ' lấy hàng'), '', 3); }

/* ---------- nút nhiệm vụ thu nhỏ, mở rộng ---------- */
let offerKey = '', pin = null; // tiệm đang được chỉ đường tới
const goal = () => job ? (job.st === 'go' ? job.a : job.b) : pin, freeRoom = () => Math.max(0, cap(save) - used(save) - (job?.extra || 0));
function quest(on = $('orders').hidden) { if (on) chatBox(false); if (on) $('msg').classList.remove('on'); $('orders').hidden = !on; $('dq').setAttribute('aria-expanded', on); }
function dockText() {
  const n = $('dn'); n.hidden = !!job || !offers.length; n.textContent = offers.length; const d = goal() && Math.round(way ? way.len : dist(P, goal())); $('dqs').textContent = job ? d + ' m' + (job.st === 'carry' ? ', ' + Math.max(0, Math.ceil(job.left)) + ' giây' : '') : pin ? d + ' m' : '';
  const f = cap(save) - used(save) - (job?.extra || 0), b = $('dbn'); b.hidden = f > 0; b.textContent = 'Đầy';
}
const CA_ = ['cauca', 'vuaca'];
function nearest(t) { const L = spots.filter(s => s.tag === t).map(s => ({ s, d: route({ x: P.x, z: P.z, dx: P.dx, dz: P.dz }, s).len })).sort((a, b) => a.d - b.d); return L[0]; }
function pinShop(t, nm) { const n = nm ? (s => s && { s, d: route({ x: P.x, z: P.z, dx: P.dx, dz: P.dz }, s).len })(spots.find(s => s.name === nm)) : nearest(t); if (!n) return; openMap(false); if (job) { say('Xong đơn đã rồi hãy ghé tiệm', 'bad'); return; } pin = n.s; wayT = 0; way = null; say(n.s.name + ' cách ' + Math.round(n.d) + ' m', '', 3.5); }

/* ---------- phòng chung: tên trên đầu, trò chuyện, danh sách người chơi ---------- */
const nameOf = u => u.nick || 'Khách', log = [];
function chatBox(on = $('chat').hidden) { $('chat').hidden = !on; $('dc').setAttribute('aria-expanded', on); if (on) { quest(false); $('feed').replaceChildren(); $('msg').classList.remove('on'); people(); drawLog(); if (!matchMedia('(pointer:coarse)').matches) $('ci').focus(); } else $('ci').blur(); }
function line(w, t, me) { const d = document.createElement('div'), b = document.createElement('b'); b.textContent = w; if (me) b.className = 'me'; d.append(b, ' ' + t); return d; }
function drawLog() { $('cl').replaceChildren(...log.map(l => line(...l))); $('cl').scrollTop = 1e6; }
function note(w, t, me) { log.push([w, t, me]); if (log.length > 60) log.shift(); if (!$('chat').hidden) drawLog(); else if (!me) { const d = line(w, t); $('feed').append(d); while ($('feed').children.length > 3) $('feed').firstChild.remove(); setTimeout(() => d.remove(), 8000); } }
function heard(u, t, old) { note(nameOf(u), t); if (!old) { for (const f of fl) if (f.o === u) f.t = 0; float(u, t, 't', 3 + t.length * .06); } }
function talk(t) { const s = room.send(t); if (!s) return false; note(save.nick || 'Bạn', s, true); for (const f of fl) if (f.o === P) f.t = 0; float(P, s, 't', 3 + s.length * .06); return true; }
let peopleKey = '';
function people() {
  if (!room) return;
  const L = crowd.shown, st = room.st, n = L.length + 1, k = JSON.stringify([st, room.own?.code, L.map(u => [u.id, u.nick, room.mute.has(u.id)])]); if (k === peopleKey) return; peopleKey = k; $('dcn').hidden = st !== 'on'; $('dcn').textContent = n; $('ch').textContent = st === 'on' ? room.own ? `Phòng ${room.own.code}, ${n} người` : `Chat, ${n} người trong phòng` : 'Chat'; $('ci').disabled = $('cs').disabled = st !== 'on'; for (const b of $('cq').children) b.disabled = st !== 'on';
  $('cp').replaceChildren(...(st !== 'on' ? [Object.assign(document.createElement('p'), { textContent: st === 'wait' ? (room.own ? 'Đang nối lại với chủ phòng…' : 'Đang nối vào phòng chung…') : PT.NET ? 'Bạn đang chơi một mình. Mở phòng rồi gửi mã cho bạn bè, hoặc nhập mã của bạn mình.' : 'Bạn đang chơi một mình. Phòng chung chỉ mở khi xem game trên claude.ai, đã đăng nhập và được chủ game chia sẻ.' })] : !L.length ? [Object.assign(document.createElement('p'), { textContent: room.own ? 'Chưa có ai khác. Gửi mã phòng cho bạn bè để cùng chơi.' : 'Chưa có ai khác. Chia sẻ trang game cho bạn bè để cùng vào phòng.' })] : L.map(u => { const d = document.createElement('div'), a = document.createElement('button'), m = document.createElement('button'); d.className = 'pl'; a.textContent = nameOf(u); a.title = 'Chỉ đường tới ' + nameOf(u); a.onclick = () => follow(u); const off = room.mute.has(u.id); m.textContent = off ? 'Hiện chat' : 'Ẩn chat'; m.onclick = () => { off ? room.mute.delete(u.id) : room.mute.add(u.id); people(); }; const r = document.createElement('button'); r.textContent = 'Rủ'; r.className = 'ru'; r.setAttribute('aria-label', 'Rủ ' + nameOf(u) + ' chơi'); r.onclick = () => { chatBox(false); soc.menu(u); }; d.append(a, r, m); if (room.own?.host) { const x = document.createElement('button'); x.textContent = 'Mời ra'; x.onclick = () => room.own.kick(u.id); d.append(x); } return d; })));
  // nút phòng luôn nằm trên cùng khung chat, không bị danh sách người đẩy khuất
  const R = document.createElement('div'), nut = (t, c, f) => { const b = document.createElement('button'); b.type = 'button'; b.className = c; b.textContent = t; b.onclick = f; R.append(b); }, mo = () => { chatBox(false); roomBox(true); }; R.className = 'rmr';
  if (!PT.NET) { const a = document.createElement('a'); a.className = 'rmb'; a.textContent = 'Tạo phòng riêng ở trang game'; a.href = 'https://quangtientruong.github.io/game1/'; a.target = '_blank'; a.rel = 'noopener'; R.append(a); }
  else if (room.own) nut('Mã phòng và mời bạn', 'rmb', mo); else { nut('Tạo phòng', 'rmb', () => { mo(); $('rmh').click(); }); nut('Nhập mã phòng', 'rmb phu', () => { mo(); $('rmi').focus(); }); }
  $('cp').prepend(R);
}
/* ---------- phòng chơi bằng mã ---------- */
let party = null, rmBusy = '';
function roomBox(on = $('rmb').hidden) { $('rmb').hidden = !on; if (!on) return; if (playing) { quest(false); chatBox(false); for (const k in keys) keys[k] = false; joyOff(); } rmDraw(); }
function rmDraw(err = '') {
  const o = party, N = room?.own ? crowd.shown.length + 1 : 1; $('rmon').hidden = !o; $('rmoff').hidden = !!o; $('rme').textContent = err || rmBusy; $('rme').classList.toggle('bad', !!err); for (const b of ['rmh', 'rmj', 'rmi']) $(b).disabled = !!rmBusy;
  if (!o) return; $('rmc').textContent = o.code; $('rmt').textContent = o.host ? 'Bạn là chủ phòng. Gửi mã này cho bạn bè.' : 'Bạn đang ở phòng của bạn mình.'; $('rmn').textContent = (playing ? `Đang có ${N} người. ` : 'Đóng bảng này rồi vào game để cùng chơi. ') + (o.host ? (o.net ? 'Bạn bè ở đâu cũng vào được.' : 'Đang mất mạng, bạn mới chưa vào được.') + ' Giữ game mở trên máy này, tắt đi là phòng đóng.' : ''); $('rmq').textContent = o.host ? 'Đóng phòng' : 'Rời phòng'; $('shc').textContent = o ? 'Phòng ' + o.code : 'Chơi chung';
}
async function rmGo(txt, f) {
  if (rmBusy || party) return; rmBusy = txt; rmDraw(); let err = ''; try { const r = await f(); party = r; r.note = () => rmDraw(); r.gone = why => { party = null; $('shc').textContent = 'Chơi chung'; if (why) { if (playing) say(why, 'bad', 5); } if (!$('rmb').hidden) rmDraw(why); people(); }; if (playing) room.start(r); } catch (e) { err = e.say ?? 'Không nối được, thử lại nha'; } rmBusy = ''; rmDraw(err); people();
}
async function rmShare() { const t = PT.invite(party.code); try { if (navigator.share) return await navigator.share({ text: t }); } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(t); $('rms').textContent = 'Đã chép'; } catch { $('rms').textContent = party.code; } setTimeout(() => $('rms').textContent = 'Gửi mã cho bạn', 1800); }

function follow(u) { if (job) { say('Xong đơn đã rồi hãy đi tìm bạn', 'bad'); return; } pin = { id: u.id, look: true, name: nameOf(u), get x() { return u.x; }, get z() { return u.z; } }; wayT = 0; way = null; chatBox(false); say('Đang chỉ đường tới ' + nameOf(u), '', 3); }
function tags() { // bảng tên theo người chơi khác
  for (const u of crowd.shown) { if (!u.tag) { u.tag = document.createElement('div'); u.tag.className = 'b tag'; $('fx').append(u.tag); } const [x, y] = view.project(u.x, (u.cho && u.foot ? 3.05 : 2.45) + (u.up ? u.y : 0), u.z), off = x < -40 || y < -20 || x > innerWidth + 40 || y > innerHeight + 40; u.tag.hidden = off || fl.some(f => f.o === u); if (!off) { const nm = nameOf(u) + soc.label(u); if (u.tag.textContent !== nm) u.tag.textContent = nm; u.tag.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`; } }
}

/* ---------- bảng balo, nhân vật, cửa hàng: thế giới dừng, nhân vật đứng soi gương ---------- */
let ui, shopNear = null, hid = [], lens = {}, spin = 0, spinX = null;
const openUI = (k, a) => { if (cau.on) { cau.thoi(); } if (!playing || P.busted || big.on || bus.busy) return; if (tour.busy) { say('Lên bờ rồi mở nha', '', 1.6); return; } if (soc.on) { say('Dừng chơi với ' + nameOf(soc.u || {}) + ' đã', 'bad', 2); return; } soc.shut(); if (Math.abs(P.v) > 1.5) { say('Dừng xe lại rồi mở', 'bad', 1.6); return; } if (ui.open && ui.k === k && k !== 'shop') return ui.close(); if (ui.open) ui.close(); ui.show(k, a); };
// lý do chưa câu được: thiếu cần, hết mồi, đầy giỏ. Chỉ đường tới nơi giải quyết
function cauLoi(e) { const T = { can: 'Bạn chưa có cần câu. ', moi: 'Hết mồi rồi. ', day: 'Giỏ cá đầy rồi. ' }[e]; if (!T) { say(e, 'bad', 2.2); return; } const n = e === 'day' ? 'Vựa cá Cô Ba' : 'Tiệm câu Sông Tiền', s = spots.find(s => s.name === n); if (!job && s) { pinShop('', n); if (dist(s, P) >= 5) say(T + 'Đi theo mũi tên tới ' + n, 'bad', 4); else say(T + n + ' ở ngay đây', 'bad', 3); } else say(T + 'Ghé ' + n + (job ? ' sau khi xong đơn' : ''), 'bad', 3.6); }
function cauCa() { if (cau.on || !P.foot || soc.on || P.up) return; stand(); P.walk.rest(0); const e = cau.batDau(); if (e) cauLoi(e); else { for (const k in keys) keys[k] = false; cauNear = false; $('ent').hidden = true; } }
const enterShop = () => { if (cauNear && !shopNear && !busNear && !tourNear) { cauCa(); return; } if (tourNear) { tourGo(); return; } if (shopNear) openUI('shop', { shop: shopNear }); else if (busNear) busBox(true); };
function mirrorOn() { P.walk.rest(0); spin = 0; lens = {}; for (const k in keys) keys[k] = false; joy.x = joy.y = 0; P.tb = false; P.v = 0; $('ui').hidden = true; $('fx').hidden = true; $('arrow').setAttribute('hidden', ''); $('msg').classList.remove('on'); P.way.visible = P.ring.visible = P.pin.visible = false; hid = []; for (const a of [...traffic.list, ...traffic.peds, ...traffic.cops]) { const g = a.view?.g; if (g && g.visible && Math.hypot(a.x - P.x, a.z - P.z) < 5) { g.visible = false; hid.push(g); } } P.walk.g.visible = true; if (!P.foot) P.view.set({ ...rig(), rider: null }); }
function mirrorOff() { for (const g of hid) g.visible = true; hid = []; $('ui').hidden = false; $('fx').hidden = false; P.way.visible = true; P.walk.set(walkO()); P.walk.g.visible = P.foot; P.view.set(P.foot ? { ...rig(), rider: null } : jobRig()); if (!job && offerKey !== save.job + offersOf(save)) newOffers(); hudT = 0; view.target.set(P.x, P.y, P.z); }
function mirror(dt, panel, x, z, bike) { // góc quay cận nhân vật, chừa chỗ cho bảng bên trái hoặc phía dưới
  const o0 = bike ? .75 : 0, nar = isNar(), k = view.ppm, a = Math.SQRT1_2, gy = (u, v) => BR.ground(u, v, P.up), y0 = P.y > .3 ? P.y : 0; const cl = ui.open && lens.close; if (cl) view.target.set(x + a * o0, 1.35 + y0, z - a * o0); else view.target.set(x - a * .15, .9 + y0, z + a * .15);
  if (nar) { const d = innerHeight * .31 / view.scale / k * 2 * a; view.target.x += d; view.target.z += d; } else { const d = panel.offsetWidth / 2 / view.scale / k; view.target.x -= a * d; view.target.z += a * d; }
  const o = bike ? .75 : 0, wx = x + a * o, wz = z - a * o, bx = x - a * o, bz = z + a * o; P.walk.pose(wx, gy(wx, wz), wz, (ui.open ? Math.PI / 4 : Math.PI / 2) + (ui.open ? spin + (lens.back ? Math.PI : 0) : 0) + Math.sin(T * .55) * (spin ? 0 : lens.close ? .4 : .85), 0, dt); if (bike) P.view.pose(bx, gy(bx, bz), bz, Math.PI / 4 + .75, .35, .07); U.uPP.value.set(x, .3 + y0, z);
}

/* ---------- chỉ đường ngắn nhất ---------- */
let way = null, wayT = 0;
function route(a, b) {
  const A = a.g ? a : locate(a.x, a.z, a.dx, a.dz, 3), B = b.g ? b : locate(b.x, b.z, 0, 0, 3); if (!A || !B) return { p: [[a.x, a.z], [b.x, b.z]], len: dist(a, b) };
  const part = (g, s0, s1) => { const r = [], n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / 6)); for (let i = 0; i <= n; i++) { const q = pos(g, s0 + (s1 - s0) * i / n, 0, {}); r.push([q.x, q.z]); } return r; };
  const same = A.g === B.g || A.g === B.g.rev; if (same) { const t = A.g === B.g ? B.s : A.g.L - B.s; return { p: part(A.g, A.s, t), len: Math.abs(t - A.s) }; }
  const ds = new Map([[A.g.b, A.g.L - A.s], [A.g.a, A.s + 12]]), from = new Map(), done = new Set();
  for (; ;) { let n = null, m = 1e9; for (const [k, v] of ds) if (!done.has(k) && v < m) { m = v; n = k; } if (!n) break; done.add(n); for (const g of n.out) { const v = m + g.L; if (v < (ds.get(g.b) ?? 1e9)) { ds.set(g.b, v); from.set(g.b, g); } } }
  const e1 = (ds.get(B.g.a) ?? 1e9) + B.s, e2 = (ds.get(B.g.b) ?? 1e9) + B.g.L - B.s; let n = e1 < e2 ? B.g.a : B.g.b, p = e1 < e2 ? part(B.g, 0, B.s) : part(B.g, B.g.L, B.s); while (from.has(n)) { const g = from.get(n); p = [...part(g, 0, g.L), ...p]; n = g.a; }
  return { p: [...(n === A.g.b ? part(A.g, A.s, A.g.L) : part(A.g, A.s, 0)), ...p], len: Math.min(e1, e2) };
}
const MB3 = 850; const M4 = new THREE.Matrix4(), WQ = new THREE.Quaternion(), WP = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), YUP = new THREE.Vector3(0, 1, 0);
function guide(dt) { // vệt mũi tên trên mặt đường, tính lại mỗi nửa giây
  if (!goal()) { way = null; P.way.count = 0; return; } wayT -= dt; if (wayT > 0 && way) return; wayT = .5; way = route({ x: P.x, z: P.z, dx: P.dx, dz: P.dz }, goal());
  let d = 0, next = 7, n = 0; way.next = null; for (let i = 1; i < way.p.length && n < 16; i++) { const [x0, z0] = way.p[i - 1], [x1, z1] = way.p[i], l = Math.hypot(x1 - x0, z1 - z0); while (l && next <= d + l && n < 16) { const t = (next - d) / l, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; WQ.setFromAxisAngle(YUP, Math.atan2(x1 - x0, z1 - z0)); if (!hitAt(x, z, .3)) P.way.setMatrixAt(n++, M4.compose(WP.set(x, .05, z), WQ, ONE)); next += 5; } d += l; if (d < 34) way.next = way.p[i]; } P.way.count = n; P.way.instanceMatrix.needsUpdate = true;
}
function updateJob(dt) {
  guide(dt); if (pin && (dist(P, pin) < 5 || pin.look && !crowd.all.has(pin.id))) { pin = null; way = null; P.way.count = 0; } const G = goal(); P.ring.visible = P.pin.visible = !!G; if (!G) { $('arrow').setAttribute('hidden', ''); return; } if (!job) { P.ring.position.set(G.x, .24, G.z); P.pin.position.set(G.x, 3 + Math.sin(T * 4) * .25, G.z); P.pin.rotation.y = T * 2; turnArrow(G, dist(P, G)); return; }
  const t = job.st === 'go' ? job.a : job.b, d = Math.hypot(P.x - t.x, P.z - t.z), need = job.fix && job.st === 'carry' ? 3 : .8; P.ring.position.set(t.x, .24 + lift(t.x, t.z), t.z); P.pin.position.set(t.x, 3 + Math.sin(T * 4) * .25, t.z); P.pin.rotation.y = T * 2;
  if (job.st === 'carry') job.left -= dt; const inZ = d < 3.9;
  if (inZ && Math.abs(P.v) < .5 && !P.busted) stay += dt; else stay = 0; const fixing = need > 1 && stay > 0;
  $('jt').textContent = job.st === 'go' ? (job.ride ? 'Đón khách tại ' : job.fix ? 'Lấy đồ nghề tại ' : 'Lấy ' + low(job.title) + ' tại ') + t.name : (job.ride ? 'Đưa khách tới ' : job.fix ? job.title + ' tại ' : 'Giao ' + low(job.title) + ' tới ') + t.name;
  $('js').textContent = fixing ? 'Đang sửa, đứng yên một chút' : Math.round(way && d > 25 ? way.len : d) + ' m' + (job.st === 'carry' ? ', còn ' + Math.max(0, Math.ceil(job.left)) + ' giây' + (job.hp < 100 ? ', ' + (job.ride ? 'khách hài lòng ' : 'hàng còn ') + Math.round(job.hp) + '%' : '') : ', ' + (inZ ? 'dừng lại trong khung vàng' : 'công ' + vnd(job.pay)));
  $('jb').style.width = (job.st === 'carry' && !fixing ? clamp(job.left / job.time * 100, 0, 100) : clamp(stay / need * 100, 0, 100)) + '%'; $('jb').style.background = job.st === 'carry' && !fixing && job.left < job.time * .25 ? '#e2452b' : '#5bb24a';
  if (stay > need) {
    stay = 0; if (P.foot && job.ride) { say('Lên xe rồi mới chở khách được', 'bad'); return; } if (job.ride && P.pass) { say('Yên sau đang có bạn ngồi, chưa đón khách được', 'bad'); return; }
    if (job.st === 'go') { job.st = 'carry'; job.left = job.time; wayT = 0; snd.good(); if (job.ride) P.view.set(rig(PASS[save.job] || PASS.taixe)); const ex = job.ride ? 0 : Math.min(10, freeRoom()); job.extra = ex; job.pay += ex * 2000; say(job.ride ? 'Khách đội nón, lên xe. Chạy êm nha!' : ex ? `Lấy hàng, nhét thêm ${ex} món vào balo: +${vnd(ex * 2000)}` : job.fix ? 'Đủ đồ nghề, tới nhà khách thôi!' : 'Lấy hàng xong. Balo đầy nên không chở thêm được', 'good', 3.4); }
    else { const late = job.left < 0, tip = late ? 0 : Math.round(job.left / job.time * 8 * tipRate(save)) * 1000, lv = level(save).l, got = Math.max(5000, Math.round(job.pay * (late ? .6 : 1) * (.5 + job.hp / 200) / 1000) * 1000) + tip; save.money += got; save.earned += got; save.done++; save.late += late ? 1 : 0; save.xp += late ? 6 : 12 + Math.round(job.d / 100); const back = cleanJob(save), up = level(save); store(); snd.good(); if (up.l > lv) setTimeout(() => say('Lên cấp ' + up.l + ': ' + up.rank, 'good', 3.5), 2400); else if (back) setTimeout(() => say('Chạy đúng luật, được cộng 1 điểm bằng lái', 'good', 3), 2400); float(P, '+' + vnd(got), 'm', 2.4); say((late ? 'Trễ hẹn, nhận ' : job.fix ? 'Sửa xong! Nhận ' : 'Xong việc! Nhận ') + vnd(got) + (tip ? ', có tiền boa' : ''), late ? '' : 'good'); if (!P.foot) P.view.set(rig()); job = null; setTimeout(newOffers, 900); return; }
  }
  turnArrow(t, d);
}
function turnArrow(t, d) {
  // mũi tên chỉ hướng rẽ kế tiếp
  { const g = d < 40 || !way || !way.next ? [t.x, t.z] : way.next, [tx, ty] = view.project(t.x, 1, t.z), W = innerWidth, H = innerHeight, mx = 70, el = $('arrow'); if (tx < mx || tx > W - mx || ty < mx || ty > H - mx) { const [sx, sy] = view.project(g[0], 1, g[1]), [px, py] = view.project(P.x, 1 + (P.y > .3 ? P.y : 0), P.z), a = Math.atan2(sy - py, sx - px), r = Math.min(150, H * .26); el.removeAttribute('hidden'); el.style.transform = `translate(${px + Math.cos(a) * r}px,${py + Math.sin(a) * r}px) rotate(${a * 57.3 + 90}deg)`; } else el.setAttribute('hidden', ''); }
}

/* ---------- xe buýt ---------- */
const meters = t => Math.round(route({ x: P.x, z: P.z, dx: P.dx, dz: P.dz }, t).len / 10) * 10;
function busBox(on = $('busp').hidden) { // bảng chọn điểm đến
  if (on && (!playing || bus.busy || tour.busy || ui.open || big.on)) return; if (on && P.busted) { say('Đang làm việc với CSGT', 'bad'); return; } if (on && P.up) { say('Trên cầu không có trạm xe buýt, qua hết cầu là tới bến', 'bad'); return; }
  $('busp').hidden = !on; if (!on) return; quest(false); chatBox(false); for (const k in keys) keys[k] = false; joyOff(); const n = nearTram(P), at = n.d < 5.5 ? n.t : null;
  $('bs').textContent = at ? 'Bạn đang ở trạm ' + at.name + '. Chọn nơi muốn tới, vé ' + vnd(FARE) + ', xe chở luôn xe máy của bạn.' : 'Trạm gần nhất: ' + n.t.name + ', cách ' + meters(n.t) + ' m. Chọn nơi muốn tới, tới trạm là xe đón ngay.';
  $('bl').replaceChildren(...GROUPS.map(([g, t, c, k]) => { const s = document.createElement('section'), h = document.createElement('h3'), d = document.createElement('div'); h.textContent = t; d.append(...trams.filter(x => x.grp === g).map(x => { const b = document.createElement('button'), i = document.createElement('i'), q = document.createElement('span'), m = document.createElement('small'); i.textContent = k; i.style.background = c; q.textContent = x.name; m.textContent = x === at ? 'Bạn đang ở đây' : meters(x) + ' m'; b.disabled = x === at; q.append(m); b.append(i, q); b.onclick = () => { busBox(false); at ? callBus(x) : wantBus(x, n.t); }; return b; })); s.append(h, d); return s; })); $('bl').scrollTop = 0;
}
function wantBus(to, st) { if (st === to) { say('Trạm gần nhất chính là ' + to.name + ', bạn chạy thẳng tới luôn nha', '', 3); if (!job) { pin = st; wayT = 0; way = null; } return; } bus.want = to; if (!job) { pin = st; wayT = 0; way = null; } say('Tới trạm ' + st.name + ' rồi dừng lại, xe buýt sẽ đón bạn', '', 4); }
function callBus(to) {
  const st = busNear; bus.want = null; if (!st || st === to || bus.busy || tour.busy) return; if (job && job.ride && job.st === 'carry') { say('Đang chở khách, chưa đi xe buýt được', 'bad'); return; } if (bus.st) bus.end(); if (soc.on) { say('Dừng chơi với bạn đã', 'bad'); return; }
  soc.shut(); stand(); P.walk.rest(0); if (!bus.call(st, to)) { say('Tuyến này tạm nghỉ, bạn chọn nơi khác nha', 'bad'); return; } P.v = 0; if (!P.foot) mountOff(); if (pin === st) { pin = null; way = null; P.way.count = 0; } P.yaw = st.ry; say('Xe buýt đi ' + to.name + ' đang tới', '', 3);
}
function mountOff() { P.foot = true; P.bk = { x: P.x, z: P.z, yaw: P.yaw }; P.view.set({ ...rig(), rider: null }); P.view.pose(P.x, P.y, P.z, P.yaw, .4, .09); const t = nearTram(P).t; P.x = t.wx; P.z = t.wz; P.walk.g.visible = true; P.w = P.l = .3; $('t3').textContent = 'LÊN XE'; footBar(); }
function boardBus() { const free = save.money < FARE; if (!free) { save.money -= FARE; store(); } snd.good(); say(free ? 'Hết tiền rồi hả? Bác tài cho đi ké nha!' : 'Mời lên xe! Vé ' + vnd(FARE), 'good', 3); P.walk.g.visible = false; P.bus = true; $('touch').classList.remove('on'); footBar(); }
function leaveBus(t) { // xuống trạm, xe máy dựng sẵn bên cạnh
  P.bus = false; P.walk.g.visible = true; P.x = t.wx; P.z = t.wz; P.v = 0; P.y = .15; P.yaw = t.ry; P.up = false; const q = t.isle ? { x: t.wx - .4, z: t.wz + 5.4, dx: 0, dz: 1 } : pos(t.g, t.s - 3.4, t.g.half + 2.5, {}); P.bk = { x: q.x, z: q.z, yaw: Math.atan2(q.dx, q.dz) }; P.dx = Math.sin(P.yaw); P.dz = Math.cos(P.yaw); P.view.pose(q.x, .15, q.z, P.bk.yaw, .4, .09); $('touch').classList.add('on'); wayT = 0; footBar(); say('Tới trạm ' + t.name, 'good', 3.4); $('fade').classList.remove('on');
}
function rideBus(dt) { // đứng chờ, bước lên, rồi ngồi trên xe; trả về true khi xe buýt đang giữ người chơi
  if (!bus.busy) return false; P.thr = 0; P.steer = 0;
  if (bus.riding && P.bus) { P.x = bus.x; P.z = bus.z; P.dx = bus.dx; P.dz = bus.dz; P.yaw = bus.yaw; P.v = bus.v; P.y = bus.y; P.up = bus.up; P.view.pose(bus.x - bus.dx * 4.6, .47 + bus.y, bus.z - bus.dz * 4.6, bus.yaw + Math.PI / 2, .1, 0); return true; }
  P.v = 0; P.y = BR.ground(P.x, P.z, false); P.walk.pose(P.x, P.y, P.z, P.yaw, bus.step ? 2.2 : 0, dt); return true;
}
/* ---------- tour du thuyền ---------- */
function tourGo() {
  if (tour.busy || bus.busy || P.busted) return; if (soc.on) { say('Dừng chơi với bạn đã', 'bad'); return; } if (job && job.ride && job.st === 'carry') { say('Đang chở khách, chưa đi tàu được', 'bad'); return; }
  soc.shut(); stand(); P.walk.rest(0); if (!P.foot) { P.v = 0; mount(); } const u = tour.waiting(); tour.zi = zi; zi = 1; tour.go(u); footBar(); say(u ? 'Lên tàu cùng ' + nameOf(u) : 'Mời theo cầu dẫn xuống tàu', '', 2.6);
}
function tourEnd() { P.x = GATE.x; P.z = GATE.z; P.y = .15; P.yaw = Math.PI; P.dx = 0; P.dz = -1; P.stepping = false; if (tour.zi !== undefined) zi = tour.zi; P.bk = { x: 180.6, z: 69.2, yaw: -Math.PI / 2 }; P.view.pose(P.bk.x, .15, P.bk.z, P.bk.yaw, .4, .09); footBar(); wayT = 0; say('Về tới bến rồi, hẹn gặp lại!', 'good', 3); }
function rideTour(dt) { if (!tour.busy) return false; P.thr = 0; P.steer = 0; P.walk.pose(P.x, P.y, P.z, P.yaw, P.stepping ? 2.2 : 0, dt); if (P.stepping) stand(); P.walk.rest(P.rest || 0, T, dt); return true; }
function busBar() {
  if (tour.busy) { const w = tour.st === 'cho', t = w ? 'Tàu rời bến sau ' + Math.max(1, Math.ceil(tour.wait)) + ' giây' : tour.st === 'chay' ? 'Tour sông Tiền, còn ' + (tour.left / 1000).toFixed(1).replace('.', ',') + ' km về bến' : tour.st === 'len' ? 'Đang xuống tàu' : 'Đang lên bờ'; $('bbar').hidden = false; if ($('bt').textContent !== t) $('bt').textContent = t; $('bk1').hidden = !(w && !tour.host && tour.wait > 2.5 || tour.st === 'chay' && tour.left > 80); $('bk1').textContent = w ? 'Chạy luôn' : 'Về bến luôn'; return; } const on = bus.st === 'chay' || bus.st === 'den' || bus.st === 'mo' || !!bus.want; $('bbar').hidden = !on; if (!on) return; const t = bus.want ? 'Tới trạm gần nhất để đi ' + bus.want.name : bus.st === 'chay' ? 'Đang tới ' + bus.to.name + ', còn ' + Math.round(bus.left / 10) * 10 + ' m' : 'Chờ xe buýt đi ' + bus.to.name; if ($('bt').textContent !== t) $('bt').textContent = t; $('bk1').hidden = !(bus.st === 'chay' && bus.left > 40 || bus.want); $('bk1').textContent = bus.want ? 'Thôi không đi' : 'Tới nơi luôn'; }
function skipBus() { if (tour.busy) { if (tour.st === 'cho') { tour.sail(); return; } const f = $('fade'); f.classList.add('on'); setTimeout(() => { tour.skip(); setTimeout(() => f.classList.remove('on'), 350); }, 320); return; } if (bus.want) { bus.want = null; busBar(); if (pin && pin.t === 'tram') { pin = null; way = null; P.way.count = 0; } return; } if (bus.st !== 'chay') return; const f = $('fade'); f.classList.add('on'); setTimeout(() => { bus.skip(); if (bus.riding) { P.x = bus.x; P.z = bus.z; } setTimeout(() => f.classList.remove('on'), 350); }, 320); }

/* ---------- lái xe ---------- */
function blocked(x, z, r) { if (P.up && BR.along(x, z).s > .4 && BR.along(x, z).s < BR.LEN - .4) return BR.blockedUp(x, z, r); if (z > 600) return BR.blockedIsle(x, z, r); return x < BOUNDS[0] + 3 || x > BOUNDS[2] - 3 || z < BOUNDS[1] + 3 || z > BOUNDS[3] - 3 || kind(x, z) === 2 || hitAt(x, z, r) || Math.abs(x - P.x) + Math.abs(z - P.z) < 6 && quaRao(P.x, P.z, x + (x - P.x) * .01, z + (z - P.z) * .01); }
const wall = { on: false, x: 0, z: 0 }; // mặt vật cản vừa chạm, hướng ra ngoài
function normal(x, z, r) {
  const o = P.up || z > 600 ? null : hitAt(x, z, r); let nx = 0, nz = 0;
  if (o && o.r) { nx = x - o.x; nz = z - o.z; }
  else if (o) { const X = x - o.x, Z = z - o.z, u = X * o.c - Z * o.s, v = X * o.s + Z * o.c, du = Math.abs(u) - o.hx, dv = Math.abs(v) - o.hz, su = du > dv - .02 ? Math.sign(u) || 1 : 0, sv = su ? 0 : Math.sign(v) || 1; nx = su * o.c + sv * o.s; nz = -su * o.s + sv * o.c; }
  else for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, c = Math.cos(a), n = Math.sin(a); if (!blocked(x + c * .3, z + n * .3, r)) { nx += c; nz += n; } }
  const l = Math.hypot(nx, nz); return l > 1e-4 ? [nx / l, nz / l] : null;
}
function free(r) { // lỡ kẹt bên trong vật cản thì nhích ra chỗ trống gần nhất
  for (let d = .1; d < 6; d *= 1.35) for (let i = 0; i < 16; i++) { const a = P.yaw + i * Math.PI / 8, x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; if (!blocked(x, z, r)) { P.x = x; P.z = z; return; } }
}
function move(dx, dz, r) { // trượt theo đúng mặt vật cản, trả về false khi có chạm
  wall.on = false; if (blocked(P.x, P.z, r)) free(r); const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .2)); dx /= n; dz /= n;
  for (let k = 0; k < n; k++) {
    let ux = dx, uz = dz, ok = false;
    for (let t = 0; t < 3; t++) { if (!blocked(P.x + ux, P.z + uz, r)) { ok = true; break; } const N = normal(P.x + ux, P.z + uz, r); if (!N) break; const q = ux * N[0] + uz * N[1]; wall.on = true; wall.x = N[0]; wall.z = N[1]; if (q < 0) { ux -= q * N[0]; uz -= q * N[1]; } ux += N[0] * .012; uz += N[1] * .012; }
    if (!ok) { const L = Math.hypot(dx, dz), a = Math.atan2(dx, dz); for (const o of [.5, -.5, 1, -1, 1.4, -1.4]) { ux = Math.sin(a + o) * L * Math.cos(o); uz = Math.cos(a + o) * L * Math.cos(o); if (!blocked(P.x + ux, P.z + uz, r)) { ok = true; break; } } }
    if (!ok) break; P.x += ux; P.z += uz;
  }
  return !wall.on;
}
// chạm vật cản: chỉ mất phần tốc độ đâm thẳng vào, rồi lái mũi xe men theo mặt vật cản
function scrape(nx, nz, st, dt, rate, keep = 0) {
  const sg = P.v < 0 ? -1 : 1, q = -(P.dx * nx + P.dz * nz) * sg; if (q <= 0) return; const v = Math.abs(P.v), to = Math.max(v * Math.sqrt(1 - q * q), P.thr > 0 ? 1.4 : 0, keep); if (to < v) P.v += (to * sg - P.v) * Math.min(1, dt * (4 + 14 * q));
  if (sg > 0 && P.thr > 0 && rate && P.esc == null) { const c = P.dz * nx - P.dx * nz, side = q > .9 && Math.abs(st) > .1 ? Math.sign(st) : Math.sign(c) || 1; P.yaw += side * Math.min(rate * dt, Math.asin(Math.min(1, q)) + .002); P.dx = Math.sin(P.yaw); P.dz = Math.cos(P.yaw); }
}
const zoomNext = () => setZoom((zi + 1) % 5), onR = () => P.up || (BR.onIsle(P.x, P.z) ? BR.isleRoad(P.x, P.z) : onRoad(P.x, P.z));
const K = (...a) => a.some(k => keys[k]);
function input() { const x = (K('KeyD', 'ArrowRight') ? 1 : 0) - (K('KeyA', 'ArrowLeft') ? 1 : 0), y = (K('KeyW', 'ArrowUp') ? 1 : 0) - (K('KeyS', 'ArrowDown') ? 1 : 0); let dir = null; if (Math.hypot(joy.x, joy.y) > .2) dir = [joy.x, joy.y]; else if (mouse.on) { const [px, py] = view.project(P.x, .5 + (P.y > .3 ? P.y : 0), P.z), X = mouse.x - px, Y = py - mouse.y, l = Math.hypot(X, Y); if (l > 26) { const m = Math.min(1, l / 170); dir = [X / l * m, Y / l * m]; } } return { x, y, dir }; }
function drive(dt) {
  const I = input(), brake = K('Space') || P.tb; let thr = 0, st = 0;
  if (P.foot) return walk(dt, I);
  const vm = 12.5, ms = clamp(.8 - P.v * .052, .16, .8), stop = P.busted && P.busted.st === 'talk';
  if (I.dir && !stop) { let [gx, gz] = view.ground(I.dir[0], I.dir[1]); if (P.gz > 0) { const q = gx * P.wx + gz * P.wz, l = Math.hypot(gx, gz); if (q < 0) { gx -= q * P.wx; gz -= q * P.wz; if (Math.hypot(gx, gz) < l * .2) { const c = Math.sign(P.dx * P.wz - P.dz * P.wx) || 1; gx = c * P.wz; gz = -c * P.wx; } } } const d = angd(Math.atan2(gx, gz), P.yaw), m = Math.min(1, Math.hypot(...I.dir)); st = clamp(d * 1.5, -ms, ms); thr = Math.abs(d) > 2.2 && P.v > 2.5 ? -1 : Math.min(1, m * 1.15) * clamp(1.4 - Math.abs(d) * .7, .45, 1); }
  else if (!stop) { st = -I.x * ms; thr = I.y; // tự ghì thẳng theo đường khi thả tay lái
    if (!I.x && P.v > 2 && P.up) { let d = angd(BR.dirYaw, P.yaw); if (Math.abs(d) > 1.57) d = angd(BR.dirYaw + Math.PI, P.yaw); if (Math.abs(d) < .5) st = clamp(d * 1.3, -.2, .2); } else if (!I.x && P.v > 2) { const l = locate(P.x, P.z, P.dx, P.dz); if (l && l.d < l.g.half) { const d = angd(Math.atan2(l.q.dx, l.q.dz), P.yaw); if (Math.abs(d) < .3) st = clamp(d * 1.3, -.2, .2); } } }
  P.steer += (st - P.steer) * Math.min(1, dt * 9); P.thr = Math.max(0, thr); const pv = P.v, kerb = !onR();
  if (brake || stop) P.v = Math.max(0, P.v - (13 - 4 * U.uWet.value) * dt); else if (thr < 0) P.v = P.v > .2 ? Math.max(0, P.v - 9 * dt) : Math.max(-3, P.v - 5 * dt); else { const top = vm * (kerb ? .55 : 1) * (I.dir ? Math.max(.25, thr) : 1); P.v += thr > 0 && P.v < top ? 5.4 * thr * (1 - P.v / (top * 1.25)) * dt : -(1.2 + Math.max(0, P.v - top) * 3) * dt * Math.sign(P.v || 1) * (Math.abs(P.v) > .05 ? 1 : 0); if (Math.abs(P.v) < .06 && !thr) P.v = 0; }
  const w = (thr > 0 && P.v < 2.4 && !brake && !stop ? 2.4 : P.v) * Math.tan(P.steer) / 1.45; P.yaw += w * dt; P.lean += (clamp(-w * P.v * .06, -.5, .5) - P.lean) * Math.min(1, dt * 8); P.dx = Math.sin(P.yaw); P.dz = Math.cos(P.yaw);
  const ox = P.x, oz = P.z;
  if (!move(P.dx * P.v * dt, P.dz * P.v * dt, .42)) { const f = -(P.dx * wall.x + P.dz * wall.z) * P.v; if (f > 4) hit(f); if (P.gz > 0 && P.wx * wall.x + P.wz * wall.z > .5) { const x = P.wx * .8 + wall.x * .2, z = P.wz * .8 + wall.z * .2, l = Math.hypot(x, z); P.wx = x / l; P.wz = z / l; } else { P.wx = wall.x; P.wz = wall.z; } P.gz = .25; scrape(P.wx, P.wz, st, dt, 6); P.jam = (P.jam || 0) + (thr > 0 && Math.hypot(P.x - ox, P.z - oz) < 1.2 * dt ? dt : 0); } else { P.jam = Math.max(0, (P.jam || 0) - dt); P.gz = Math.max(0, (P.gz || 0) - dt); }
  if (P.jam > .3 && P.esc == null) { P.esc = P.yaw + Math.PI; for (let i = 1; i < 24; i++) { const a = P.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12; if ([.5, 1, 1.5, 2].every(d => !blocked(P.x + Math.sin(a) * d, P.z + Math.cos(a) * d, .42))) { P.esc = a; break; } } } // góc kẹt: tự quay về hướng trống
  if (P.esc != null) { const d = angd(P.esc, P.yaw); if (Math.abs(d) < .12 || thr <= 0) { P.esc = null; P.jam = 0; } else { P.yaw += clamp(d, -4.5 * dt, 4.5 * dt); P.dx = Math.sin(P.yaw); P.dz = Math.cos(P.yaw); } }
  for (const a of P.up ? flow_.list : traffic.list) { // va quẹt
    const X = a.x - P.x, Z = a.z - P.z; if (X * X + Z * Z > 12 || (a.ghost > 0 && a.mode === 'turn')) continue; const lg = X * a.dx + Z * a.dz, lt = X * -a.dz + Z * a.dx, L = a.l + .55, W = a.w + .4; if (Math.abs(lg) > L || Math.abs(lt) > W) continue;
    const pl = L - Math.abs(lg), pw = W - Math.abs(lt), sl = -Math.sign(lg) * (pl < pw ? pl : 0), sw = -Math.sign(lt) * (pl < pw ? 0 : pw), rel = Math.hypot(P.dx * P.v - a.dx * a.v, P.dz * P.v - a.dz * a.v); { const e = Math.min(1, dt * 14); move((a.dx * sl - a.dz * sw) * e, (a.dz * sl + a.dx * sw) * e, .3); }
    if (rel > 3 && P.bumpT <= 0) { hit(rel); P.v *= .4; a.v *= .4; float(a, pick(['Ê, chạy kiểu gì vậy!', 'Trời đất ơi!', 'Từ từ thôi con!', 'Đi đứng kỳ cục!', 'Coi chừng xe tui!']), '', 1.6); } else { const m = Math.hypot(sl, sw) || 1; scrape((a.dx * sl - a.dz * sw) / m, (a.dz * sl + a.dx * sw) / m, st, dt, sw || a.v < 1 ? 3 : 0, sl ? Math.max(0, a.v * (a.dx * P.dx + a.dz * P.dz)) : 0); }
  }
  P.bumpT -= dt; if (kerb !== P.wasKerb) { P.wasKerb = kerb; if (Math.abs(P.v) > 3) { P.v *= .92; snd.bump(); if (job && job.st === 'carry') job.hp = Math.max(0, job.hp - 2); } }
  BR.track(P); { const y = BR.ground(P.x, P.z, P.up); P.y = P.up ? y : P.y + (y - P.y) * Math.min(1, dt * 14); } save.km += Math.abs(P.v) * dt; P.view.pose(P.x, P.y, P.z, P.yaw, P.steer, P.lean + (Math.abs(P.v) < .1 ? .05 : 0), clamp((pv - P.v) / dt * .008, -.05, .08) + (P.up ? pitchUp() : -grade(P.x, P.z, P.dx, P.dz))); if (!P.up || P.busted) law(dt, kerb);
}
const pitchUp = () => P.up ? -Math.atan(BR.slope(BR.along(P.x, P.z).s)) * (P.dx * Math.sin(BR.dirYaw) + P.dz * Math.cos(BR.dirYaw)) : 0;
function hit(n) { if (P.bumpT > 0) return; P.bumpT = .9; snd.bump(); if (job && job.st === 'carry') { const o = job.hp; job.hp = Math.max(0, o - n); if (o >= 45 && job.hp < 45) say(job.ride ? 'Khách đang la đó, chạy êm lại!' : job.fix ? 'Đồ nghề văng tùm lum rồi!' : 'Đồ của khách sắp hư hết rồi!', 'bad'); } }
function walk(dt, I) {
  let gx = 0, gz = 0; const d = I.dir || (I.x || I.y ? [I.x / Math.hypot(I.x, I.y), I.y / Math.hypot(I.x, I.y)] : null); P.v = 0;
  if (d) { const m = Math.min(1, Math.hypot(...d));[gx, gz] = view.ground(...d); const l = Math.hypot(gx, gz) || 1; gx *= m / l; gz *= m / l; stand(); const run = save.run || K('ShiftLeft', 'ShiftRight'), v = 3.1 * walkSpeed(save) * (run ? 1.85 : 1); P.running = run; P.yaw = Math.atan2(gx, gz); P.dx = Math.sin(P.yaw); P.dz = Math.cos(P.yaw); move(gx * v * dt, gz * v * dt, .28); }
  BR.track(P); P.y = BR.ground(P.x, P.z, P.up); if (P.seat) P.y = P.seat.y; P.walk.pose(P.x, P.y, P.z, P.yaw, d ? P.running ? 4.4 : 2.2 : 0, dt); P.walk.rest(P.rest || 0, T, dt); P.steer = 0;
}
/* ---------- chạy, ngồi, nằm khi đi bộ ---------- */
function stand() { if (P.seat) { P.x = P.seat.bx; P.z = P.seat.bz; P.seat = null; } if (P.rest) { P.rest = 0; footBar(); } }
function rest(k) { // 1 ngồi (gần ghế thì ngồi lên ghế), 2 nằm; bấm lần nữa hoặc đi tiếp là đứng dậy
  if (!playing || !P.foot || bus.busy || tour.busy && !tour.aboard || P.busted || ui.open || big.on) return; if (soc.on) { say('Dừng chơi với bạn đã', 'bad', 2); return; } const was = P.rest === 3 ? 1 : P.rest || 0; stand(); if (was === k) return;
  if (tour.aboard) { P.rest = k; footBar(); return; }
  if (k === 1) { let b = null, bd = 1.9; for (const s of seats.values()) { const d = Math.hypot(s[0] - P.x, s[2] - P.z); if (d < bd && ![...crowd.shown].some(u => Math.hypot(u.x - s[0], u.z - s[2]) < .5) && !folk.shown.some(u => Math.hypot(u.x - s[0], u.z - s[2]) < .5)) { bd = d; b = s; } } if (b) { P.seat = { bx: P.x, bz: P.z, y: b[1] }; P.x = b[0]; P.z = b[2]; P.yaw = b[3]; P.dx = Math.sin(P.yaw); P.dz = Math.cos(P.yaw); P.rest = 3; footBar(); return; } }
  if (onR() && !P.up) say(k === 2 ? 'Nằm giữa đường coi chừng xe nha!' : 'Ngồi giữa đường coi chừng xe nha!', 'bad', 2.4); P.rest = k; footBar();
}
function footBar() { const on = P.foot && !P.bus; $('spd').hidden = on; $('t3').hidden = !!tour?.busy || !!soc?.sau; $('ft').hidden = !on || !!soc?.sau; $('touch').classList.toggle('foot', on); for (const [a, b, v] of [['f1', 't1', !!save.run], ['f2', 't4', P.rest === 1 || P.rest === 3], ['f3', 't5', P.rest === 2]]) for (const i of [a, b]) $(i).setAttribute('aria-pressed', on && v ? 'true' : 'false'); $('t1').textContent = on ? 'CHẠY' : 'THẮNG'; }
function runTog() { if (!P.foot) return; save.run = save.run ? 0 : 1; store(); footBar(); say(save.run ? 'Đang chạy bộ' : 'Đi bộ thong thả', '', 1.4); }
// chở bạn: người lái ngồi lên xe ngay tại chỗ, người đi nhờ khi xuống thì xe mình được dắt tới bên cạnh
function getOn() { if (!P.foot) return; stand(); P.walk.rest(0); if (Math.hypot(P.x - P.bk.x, P.z - P.bk.z) > 2.5) P.bk = { x: P.x, z: P.z, yaw: P.yaw }; P.v = 0; mount(); }
function getOff(u) {
  P.v = 0; const c = Math.cos(P.yaw), s = Math.sin(P.yaw), at = (a, k) => [P.x + c * a + s * k, P.z - s * a + c * k], ok = L => L.map(q => at(...q)).find(q => !blocked(...q, .3)); let q = ok([[1, -.3], [-1, -.3], [1, -1.6], [-1, -1.6], [0, -2.4]]); if (q) [P.x, P.z] = q; else free(.3);
  q = ok([[1.4, -.4], [-1.4, -.4], [0, -1.8], [0, 1.8], [2.2, 0], [-2.2, 0]]) || [P.x, P.z]; P.bk = { x: q[0], z: q[1], yaw: P.yaw }; P.view.pose(q[0], BR.ground(q[0], q[1], P.up), q[1], P.yaw, .4, .09); P.walk.g.visible = true; P.y = BR.ground(P.x, P.z, P.up); footBar();
}
function ferry(m) { setTimeout(footBar, 60); const n = Math.min(40, Math.floor(m / 100)); if (n) { save.xp += n; store(); } }
function mount() {
  if (bus.busy || tour.busy) return; stand();
  if (soc?.lai && !P.foot && Math.abs(P.v) < 1.2) { soc.leave(); return; }
  if (soc?.body && P.foot && !soc.lai) { say('Bấm nút bên dưới để dừng trước đã', 'bad', 2); return; }
  if (Math.abs(P.v) > 1.2) { say('Dừng hẳn rồi mới xuống xe', 'bad'); return; }
  if (!P.foot) { if (job && job.ride && job.st === 'carry') { say('Đang chở khách, chưa xuống xe được', 'bad'); return; } P.foot = true; P.bk = { x: P.x, z: P.z, yaw: P.yaw }; const o = rig(); o.rider = null; P.view.set(o); P.view.pose(P.x, P.y, P.z, P.yaw, .4, .09); for (const s of [1, -1]) if (!blocked(P.x + P.dz * .9 * s, P.z - P.dx * .9 * s, .28)) { P.x += P.dz * .9 * s; P.z -= P.dx * .9 * s; break; } P.walk.g.visible = true; P.w = .3; P.l = .3; $('t3').textContent = 'LÊN XE'; footBar(); }
  else if (Math.hypot(P.x - P.bk.x, P.z - P.bk.z) < 2.6) { P.foot = false; Object.assign(P, P.bk); P.dx = Math.sin(P.yaw); P.dz = Math.cos(P.yaw); P.view.set(rig()); P.walk.g.visible = false; P.w = .37; P.l = 1.02; $('t3').textContent = 'XUỐNG'; footBar(); say('Đội nón bảo hiểm, lên xe', '', 1.4); } else say('Lại gần xe để lên', '', 1.5);
}

/* ---------- luật giao thông ---------- */
function law(dt, kerb) {
  const cop = traffic.cops.reduce((b, c) => { const d = Math.hypot(c.x - P.x, c.z - P.z); return d < b.d ? { c, d } : b; }, { d: 1e9 });
  P.fineCd = (P.fineCd || 0) - dt; let why = null;
  P.kerb = kerb && P.v > 1.6 ? P.kerb + dt : 0; if (P.kerb > 1.3 && cop.d < 24) why = 'Chạy xe trên vỉa hè';
  const l = locate(P.x, P.z, P.dx, P.dz), g = l && l.g, stop = g ? g.L - g.boxB : 0; // vượt đèn đỏ: cắt qua vạch dừng
  if (g && g === P.lg && P.ls < stop && l.s >= stop && l.d < g.half && P.v > 1.5 && signal(g.b, g.grp, traffic.time) === 'r') { if (cop.d < 42 && cop.c.node === g.b) why = 'Vượt đèn đỏ'; else float(P, 'Vượt đèn đỏ!', 'p', 1.4); } P.lg = g; P.ls = l ? l.s : 0;
  const mid = g && !kerb && l.s > g.boxA + 3 && l.s < stop - 2 && Math.abs(P.dx * l.q.dx + P.dz * l.q.dz) > .75; P.wrong = mid && l.off < -1 && P.v > 2 ? P.wrong + dt : 0; if (P.wrong > 2.2 && cop.d < 26) why = 'Chạy ngược chiều';
  const B = P.busted;
  if (why && !B && P.fineCd < 0) { P.busted = { c: cop.c, why, st: 'call', t: 0 }; const c = cop.c; if (c.a) { c.a.fine = null; c.a = null; } c.st = 'player'; snd.whistle(); float(c, 'Tấp vô lề!', 'p', 2.5); say('CSGT thổi: ' + why.toLowerCase() + '. Dừng xe lại!', 'bad', 5); }
  if (B) {
    B.t += dt; const d = Math.hypot(B.c.x - P.x, B.c.z - P.z); let done = 0;
    if (B.st === 'call') { if (Math.abs(P.v) < .4 && B.t > .6) { B.still = (B.still || 0) + dt; if (d < 2.2 || B.still > 9) { B.st = 'talk'; B.t = 0; float(B.c, 'Cho xem giấy tờ', 'p', 2.4); } } else if (d > 46 || B.t > 16) done = 60000; }
    else if (B.t > 2.6) done = 30000;
    if (done) { const flee = done > 30000; save.money = Math.max(0, save.money - done); const pt = convict(save, B.why, done, streetAt(P.x, P.z), clock, flee); store(); snd.bad(); float(P, '-' + vnd(done), 'm', 2.2); say(flee ? 'Bỏ chạy, bị phạt nguội ' + vnd(done) : 'Nộp phạt ' + vnd(done) + ', trừ ' + pt + ' điểm bằng lái: ' + B.why.toLowerCase(), 'bad', 4); B.c.st = 'idle'; B.c.cool = 12; P.busted = null; P.fineCd = 7; P.kerb = P.wrong = 0; }
  }
}
function onEvent(t, o) { const d = Math.hypot(o.x - view.target.x, o.z - view.target.z); if (d > 22) return; if (t === 'whistle') { if (playing) snd.whistle(); float(o, 'Tấp vô lề!', 'p', 2); } else if (t === 'fineAI') float(o, o.a.view.rig.noHelmet ? 'Không đội nón bảo hiểm' : 'Kiểm tra giấy tờ', 'p', 2.6); else if (t === 'scare') float(o, pick(['Ui da!', 'Lề của người ta mà!', 'Hết hồn!']), '', 1.4); }

/* ---------- giao diện ---------- */
let msgT = 0; function say(t, c = '', s = 2.6) { const e = $('msg'); e.textContent = t; e.className = 'hud px on ' + c; msgT = s; }
const fl = []; function float(o, t, c, s) { if (fl.length > 8) return; const e = document.createElement('div'); e.className = 'b ' + c; e.textContent = t; $('fx').append(e); fl.push({ o, e, t: s, up: c === 'm' ? 1 : 0 }); }
const ICON = { cafe: ['#8a4a24', 'C'], dayphe: ['#5a6478', 'V'], tram: ['#1f7a4c', 'B'], ndc: ['#2b6fd0', 'T'], school: ['#2b6fd0', 'T'], hospital: ['#d8322a', '+'], church: ['#8a5a2a', '†'], temple: ['#c98a1c', '✿'], pagoda: ['#c98a1c', '✿'], market: ['#2f8a4a', 'C'], mall: ['#8a3fa0', 'S'], plaza: ['#2f8a4a', '★'], garden: ['#3f9a3a', '♣'], lachong: ['#3f9a3a', '♣'], xaydung: ['#b0246f', 'S'], round: ['#33506f', '↺'], bridge: ['#5a6a7a', '='], pier: ['#1f6fa0', '⚓'], dilac: ['#c98a1c', '✿'], mekong: ['#6a5a50', 'K'], sight: ['#d8342a', '★'], bus: ['#1f6fa0', 'X'], office: ['#6a5a50', '•'], quanao: ['#22222a', 'Q'], phukien: ['#17609a', 'P'], lamdep: ['#c0407a', 'L'], tiemcau: ['#1f6f8c', 'J'], vuaca: ['#17609a', 'Đ'] };
const mb = document.createElement('canvas'), MB = 1.25; // ảnh nền toàn thành phố
function drawMapBase() {
  mb.width = (BOUNDS[2] - BOUNDS[0]) * MB; mb.height = (MB3 - BOUNDS[1]) * MB; const c = mb.getContext('2d'); c.fillStyle = '#8fae6a'; c.fillRect(0, 0, mb.width, mb.height); c.scale(MB, MB); c.translate(-BOUNDS[0], -BOUNDS[1]); c.fillStyle = '#6fa3b8'; c.fillRect(BOUNDS[0], BOUNDS[3], BOUNDS[2] - BOUNDS[0], MB3 - BOUNDS[3]); drawPolys(c, D.water); c.fillStyle = '#cdbb95'; drawPolys(c, D.walk); drawPolys(c, D.spand); c.fillStyle = '#fff6df'; drawPolys(c, D.road); drawPolys(c, D.spanr); c.fillStyle = '#e0a83c'; c.strokeStyle = '#f0c25a'; c.lineCap = 'round';
  for (const g of segs) if (g.id % 2 === 0 && g.k >= 4) { c.lineWidth = g.half * 1.5; c.beginPath(); g.p.forEach(([x, z], i) => i ? c.lineTo(x, z) : c.moveTo(x, z)); c.stroke(); } BR.drawMap(c); c.fillStyle = '#6f9a42'; for (const r of D.rounds) { const n = nodes[r.node]; c.beginPath(); c.arc(n.x, n.z, r.r, 0, 7); c.fill(); }
}
const trace = (c, p) => { c.beginPath(); p.forEach(([x, z], i) => i ? c.lineTo(x, z) : c.moveTo(x, z)); c.stroke(); };
function mark(c, x, y, t, r) { const [f, s] = ICON[t] || ICON.office; c.fillStyle = f; c.strokeStyle = '#fff'; c.lineWidth = r * .22; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = `700 ${r * 1.25}px "Be Vietnam Pro",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y + r * .08); }
function drawMap() { // bản đồ nhỏ xoay cùng hướng màn hình
  const e = $('map'), c = e.getContext('2d'), W = e.width, H = e.height, k = 1.15, r = Math.SQRT1_2 * k; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#8fae6a'; c.fillRect(0, 0, W, H);
  c.setTransform(r, r, -r, r, W / 2 - (P.x - P.z) * r, H / 2 - (P.x + P.z) * r); c.drawImage(mb, BOUNDS[0], BOUNDS[1], BOUNDS[2] - BOUNDS[0], MB3 - BOUNDS[1]); if (way) { c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#c8321f'; c.lineWidth = 7; trace(c, way.p); } c.setTransform(1, 0, 0, 1, 0, 0);
  const at = (x, z) => [W / 2 + (x - P.x - z + P.z) * r, H / 2 + (x - P.x + z - P.z) * r]; for (const l of labels) { const [x, y] = at(l.x, l.z); if (x > -9 && y > -9 && x < W + 9 && y < H + 9) mark(c, x, y, l.t, 8.5); }
  const dot = (o, f, s) => { let [x, y] = at(o.x, o.z); x = clamp(x, s, W - s); y = clamp(y, s, H - s); c.fillStyle = '#211a26'; c.fillRect(x - s / 2 - 2, y - s / 2 - 2, s + 4, s + 4); c.fillStyle = f; c.fillRect(x - s / 2, y - s / 2, s, s); }; for (const q of traffic.cops) if (dist(q, P) < 130) dot(q, '#2b7fd0', 8); for (const u of crowd.shown) dot(u, '#ff7ac0', 12); if (goal()) { if (T % .8 < .55) dot(goal(), '#ffd24a', 14); } else for (const o of offers) dot(o.a, '#ffd24a', 10);
  { const [gx, gz] = [P.dx, P.dz], a = Math.atan2(gx + gz, gx - gz); c.save(); c.translate(W / 2, H / 2); c.rotate(a); c.fillStyle = '#e2452b'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(13, 0); c.lineTo(-9, 9); c.lineTo(-4, 0); c.lineTo(-9, -9); c.closePath(); c.fill(); c.stroke(); c.restore(); }
}
// bản đồ toàn thành phố: kéo để xem, lăn chuột để phóng
const big = { on: false, x: 0, z: 0, k: 1, drag: null };
function openMap(on = !big.on) { big.on = on; $('bigm').hidden = !on; for (const k in keys) keys[k] = false; if (on) { const e = $('bmap'), r = e.getBoundingClientRect(); big.dpr = Math.min(2, devicePixelRatio || 1); e.width = r.width * big.dpr; e.height = r.height * big.dpr; big.fit = Math.min(e.width / (BOUNDS[2] - BOUNDS[0]), e.height / (MB3 - BOUNDS[1])); big.k = Math.max(big.fit * 1.9, .9 * big.dpr); big.x = P.x; big.z = P.z; drawBig(); } }
const RANK = ['tiemcau', 'vuaca', 'quanao', 'phukien', 'lamdep', 'plaza', 'round', 'church', 'temple', 'hospital', 'mall', 'market', 'cafe', 'ndc', 'school', 'bus', 'pier', 'bridge', 'garden', 'lachong', 'xaydung', 'pagoda', 'tram', 'office', 'dayphe'];
function drawBig() {
  const e = $('bmap'), c = e.getContext('2d'), W = e.width, H = e.height, k = big.k, u = big.dpr, u_ = u; const hw = Math.min(W / 2 / k, (BOUNDS[2] - BOUNDS[0]) / 2), hh = Math.min(H / 2 / k, (MB3 - BOUNDS[1]) / 2); big.x = clamp(big.x, BOUNDS[0] + hw, BOUNDS[2] - hw); big.z = clamp(big.z, BOUNDS[1] + hh, MB3 - hh);
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#6d8a50'; c.fillRect(0, 0, W, H); c.setTransform(k, 0, 0, k, W / 2 - big.x * k, H / 2 - big.z * k); c.drawImage(mb, BOUNDS[0], BOUNDS[1], BOUNDS[2] - BOUNDS[0], MB3 - BOUNDS[1]); if (way) { c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#c8321f'; c.lineWidth = 6 * u / k; trace(c, way.p); } c.setTransform(1, 0, 0, 1, 0, 0);
  const at = (x, z) => [W / 2 + (x - big.x) * k, H / 2 + (z - big.z) * k], used = [], fits = (x, y, w, h) => { if (used.some(b => Math.abs(b[0] - x) < (b[2] + w) / 2 && Math.abs(b[1] - y) < (b[3] + h) / 2)) return false; used.push([x, y, w, h]); return true; }; const text = (t, x, y, f, st) => { c.lineJoin = 'round'; c.lineWidth = 3.4 * u; c.strokeStyle = st; c.strokeText(t, x, y); c.fillStyle = f; c.fillText(t, x, y); };
  const L = labels.map(l => ({ l, p: at(l.x, l.z), r: RANK.indexOf(l.t) })).filter(o => o.p[0] > 0 && o.p[1] > 0 && o.p[0] < W && o.p[1] < H).sort((a, b) => a.r - b.r); for (const o of L) if (fits(o.p[0], o.p[1], 15 * u, 15 * u)) o.ok = true;
  const seen = {}; for (const g of [...segs].filter(g => g.id % 2 === 0).sort((a, b) => b.k - a.k || b.L - a.L)) { // tên đường theo hướng đường
    const q = pos(g, g.L / 2, 0, {}), [x, y] = at(q.x, q.z); if (x < 0 || y < 0 || x > W || y > H || (seen[g.name] || []).some(p => Math.hypot(p[0] - x, p[1] - y) < 330 * u)) continue; c.font = `700 ${11.5 * u}px "Be Vietnam Pro",sans-serif`; const w = c.measureText(g.name).width; if (g.L * k < w * .9) continue; let a = Math.atan2(q.dz, q.dx); if (Math.abs(a) > Math.PI / 2) a += Math.PI; const bw = Math.abs(Math.cos(a)) * w + 14 * u, bh = Math.abs(Math.sin(a)) * w + 14 * u; if (!fits(x, y, bw, bh)) continue; (seen[g.name] ||= []).push([x, y]); c.save(); c.translate(x, y); c.rotate(a); c.textAlign = 'center'; c.textBaseline = 'middle'; text(g.name, 0, 0, '#5a4630', '#fff6df'); c.restore(); }
  for (const o of L) if (o.ok) mark(c, ...o.p, o.l.t, 7.5 * u); c.font = `700 ${12 * u}px "Be Vietnam Pro",sans-serif`; for (const o of L) if (o.ok) { const w = c.measureText(o.l.name).width, [x, y] = o.p; c.font = `700 ${12 * u}px "Be Vietnam Pro",sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'left'; if (x + 14 * u + w < W && fits(x + 11 * u + w / 2, y, w, 14 * u)) text(o.l.name, x + 11 * u, y, '#231a20', '#fffaf0'); else if (x - 14 * u - w > 0 && fits(x - 11 * u - w / 2, y, w, 14 * u)) { c.textAlign = 'right'; text(o.l.name, x - 11 * u, y, '#231a20', '#fffaf0'); } }
  const dot = (o, f, s) => { const [x, y] = at(o.x, o.z); s *= u; c.fillStyle = '#211a26'; c.beginPath(); c.arc(x, y, s + 3 * u, 0, 7); c.fill(); c.fillStyle = f; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); }; if (goal()) dot(goal(), '#ffd24a', 8); else for (const o of offers) dot(o.a, '#ffd24a', 6); for (const u of crowd.shown) { dot(u, '#ff7ac0', 6); const [x, y] = at(u.x, u.z); c.font = `700 ${13 * u_}px "Be Vietnam Pro",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; text(nameOf(u), x, y - 16 * u_, '#8a1a58', '#fff'); } dot(P, '#e2452b', 7);
}
{ const e = $('bmap'); e.onpointerdown = ev => { e.setPointerCapture(ev.pointerId); big.drag = [ev.clientX, ev.clientY]; }; e.onpointermove = ev => { if (!big.drag) return; big.x -= (ev.clientX - big.drag[0]) * big.dpr / big.k; big.z -= (ev.clientY - big.drag[1]) * big.dpr / big.k; big.drag = [ev.clientX, ev.clientY]; drawBig(); }; e.onpointerup = e.onpointercancel = () => { big.drag = null; }; const zoom = f => { big.k = clamp(big.k * f, big.fit, 4 * big.dpr); drawBig(); }; e.addEventListener('wheel', ev => zoom(ev.deltaY < 0 ? 1.2 : 1 / 1.2), { passive: true }); $('mi').onclick = () => zoom(1.4); $('mo').onclick = () => zoom(1 / 1.4); $('mx').onclick = () => openMap(false); $('map').onclick = () => openMap(true); }

// gom những gì đang ở quanh người chơi để trộn tiếng nền
let sndT = 0;
function ambience(dt) {
  sndT -= dt; if (sndT > 0 && dt) return; sndT = .16; const h = sky ?? clock, X = P.x, Z = P.z, near = (t, r) => { let d = r; for (const s of spots) if (t.includes(s.t)) d = Math.min(d, Math.hypot(s.x - X, s.z - Z)); return 1 - d / r; };
  const cars = (P.up ? flow_ : traffic).list.filter(a => !a.parked).map(a => ({ a, d: Math.hypot(a.x - X, a.z - Z) })).filter(o => o.d < 30).sort((a, b) => a.d - b.d).map(({ a, d }) => ({ id: a.id, d, pan: ((a.x - X) - (a.z - Z)) * .707 / 13, v: a.v, big: a.kind === 'car' || a.kind === 'bagac', ev: a.view?.rig?.model === 'dien' }));
  let w = 0; for (let i = 0; i < 16; i++) { const a = i * .785, r = i < 8 ? 10 : 22; if (kind(X + Math.cos(a) * r, Z + Math.sin(a) * r) === 2) w += i < 8 ? .22 : .12; }
  snd.scene({ hour: h, night: U.uNight.value, rain: U.uRain.value, wet: U.uWet.value, dens: clamp(cars.length / 22, 0, 1), cars, trees: clamp(around(X, Z, 18, ['tree']).length / 9, 0, 1), park: near(['garden', 'plaza', 'church', 'temple', 'pagoda'], 26), market: near(['market', 'mall'], 34), church: near(['church'], 60), water: clamp(w, 0, 1), calm: ui.open || big.on });
}

/* ---------- vòng lặp ---------- */
const RED = new THREE.Color('#ff2a1c').multiplyScalar(1.5), YEL = new THREE.Color('#ffc21c').multiplyScalar(1.4), GRN = new THREE.Color('#2cff6a').multiplyScalar(1.3), OFF = new THREE.Color('#15151a');
// đồng hồ: kim giờ, kim phút, giờ số, khung giờ và mức lưu lượng xe
let period = '';
const PER = h => h < 5 ? 'Khuya vắng' : h < 6.2 ? 'Tờ mờ sáng' : h < 8.2 ? 'Cao điểm sáng' : h < 10.9 ? 'Thấp điểm' : h < 12.6 ? 'Cao điểm trưa' : h < 16.2 ? 'Thấp điểm' : h < 18.7 ? 'Cao điểm chiều' : h < 21.5 ? 'Buổi tối' : 'Khuya vắng';
function setClock(h, m) {
  $('clock').textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); $('hh').setAttribute('transform', `rotate(${(h % 12 + m / 60) * 30} 24 24)`); $('mm').setAttribute('transform', `rotate(${m * 6} 24 24)`); const f = traffic.flow, p = PER(clock), n = Math.max(1, Math.round(f * 5)); $('per').textContent = p; $('clk').classList.toggle('busy', f > .68); [...$('lv').children].forEach((e, i) => e.className = i < n ? 'on' : '');
  if (p !== period) { if (period && /Cao điểm/.test(p)) say('Bắt đầu giờ cao điểm, xe đông dần', '', 3.5); else if (/Cao điểm/.test(period)) say('Hết giờ cao điểm, đường thoáng lại', '', 3.5); period = p; }
}
let hudT = 0; const CL = { near: null, s: 0, len: D.canal.length * 8, find() { this.near = { x: P.x, z: P.z }; let bd = 1e9; D.canal.forEach(([x, z], i) => { const d = Math.hypot(x - P.x, z - P.z); if (d < bd) { bd = d; this.s = i / (D.canal.length - 1) * this.len; } }); } };
/* ---------- thời tiết và những chuyển động nhỏ ---------- */
// mưa rào theo đồng hồ chung nên cả phòng cùng thấy mưa: một cơn buổi chiều, một cơn gần sáng
const ramp = (h, a, b, c, d) => clamp(Math.min((h - a) / (b - a), (d - h) / (d - c)), 0, 1);
const rainOf = h => Math.max(ramp(h, 13.6, 14, 15.1, 15.6), ramp(h, 3.6, 4, 4.6, 5)), wetOf = h => Math.max(ramp(h, 13.6, 14.2, 15.6, 17.6), ramp(h, 3.6, 4.2, 5, 7.2));
let raining = false, fxT = 0, splT = 0, wasPud = false, sky = null; const barkT = {};
function animal(o, k) { const d = Math.hypot(o.x - P.x, o.z - P.z); if (d > 14 || (barkT[k] || 0) > T) return; barkT[k] = T + 2.5; if (k === 'gau') { snd.bark(); float(o, 'Gâu gâu!', '', 1.2); } else if (k === 'meo') { snd.meow(); float(o, 'Meo!', '', 1.2); } else if (k === 'chim') snd.flap(); else if (k === 'tim') { (o.cat ? snd.meow : snd.bark)(); float(o, o.cat ? 'Meo~' : 'Gâu!', 't', 1.6); } }
function weather() { // gió, mưa, độ ướt mặt đường
  const h = sky ?? clock, r = playing || sky !== null ? rainOf(h) : 0, w = playing || sky !== null ? wetOf(h) : 0; U.uRain.value = r; U.uWet.value = w; U.uPT.value = .965 - w * .085; U.uWind.value = 1 + r * .7; 
  if (playing && (r > .1) !== raining) { raining = r > .1; say(raining ? 'Mưa rào! Mặc áo mưa, đường trơn nên thắng sớm nha' : 'Tạnh mưa rồi, đường còn đọng nước', '', 3.6); }
}
function motes(dt) { // lá rơi, hơi nước xe đồ ăn, khói xe, nước bắn
  fxT -= dt; const r = U.uRain.value, wet = U.uWet.value; if (fxT < 0) { fxT = .4; const c = view.target, L = around(c.x, c.z, 24, ['tree', 'cart']), t = L.length && pick(L); if (t && t.k === 'tree' && t.t !== 'palm' && t.t !== 'nipa') { const h = t.t === 'tall' ? 12 : 3.6; part.leaf(t.x + rnd(-1.6, 1.6), h * (t.s || 1), t.z + rnd(-1.6, 1.6)); if (TET) for (let i = 0; i < 2; i++) part.leaf(c.x + rnd(-14, 14), rnd(3, 7), c.z + rnd(-14, 14), ['#ffd83c', '#ffcf2e', '#f7a8c0', '#ffc4d4']); } for (const k of L) if (k.k === 'cart' && Math.random() < .6) part.steam(k.x, 1.5, k.z); }
  if (!playing || P.foot || P.up || P.z > 600) return; const v = Math.abs(P.v), bx = P.x - P.dx * .75, bz = P.z - P.dz * .75, on = onRoad(P.x, P.z) && pudAt(P.x, P.z); if (on && !wasPud && v > 2) snd.splash(Math.min(.14, .04 + v * .008)); wasPud = on;
  splT -= dt; if (splT > 0) return; splT = .05; const wetGo = (a, x, z, V) => { if (pudAt(x, z)) part.splash(x, z, a.dx, a.dz, V > 6 ? 8 : 5, clamp(V / 7, .4, 1.3)); else if (wet > .45 && V > 4 && Math.random() < .5) part.splash(x, z, a.dx, a.dz, 1, .45); };
  if (v > 2 && onRoad(P.x, P.z)) { wetGo(P, bx, bz, v); if (on) wetGo(P, P.x + P.dx * .6, P.z + P.dz * .6, v); } if (P.thr > .5 && v < 5 && Math.random() < .5) part.smoke(P.x - P.dx * 1.05 + P.dz * .16, .35, P.z - P.dz * 1.05 - P.dx * .16);
  for (const a of traffic.list) { if (a.v < 2.5 || Math.abs(a.x - P.x) + Math.abs(a.z - P.z) > 34 || Math.random() < .5) continue; const l = a.l * .7; wetGo(a, a.x - a.dx * l, a.z - a.dz * l, a.v); }
}
let folk0 = true;
function tick(dt) {
  T += dt; clock += dt * 24 / 960; if (clock >= 24) { clock -= 24; save.day++; store(); } traffic.flow = flow(clock); if (playing) { soc.tick(dt); const w = soc.drive(dt); if (soc.on && P.rest) { stand(); P.walk.rest(0); } if (cau.on && (soc.on || P.busted || !P.foot || bus.busy || tour.busy)) cau.thoi(); if (cau.on) { const I = input(); if (cau.st !== 'keo' && (I.x || I.y || Math.hypot(joy.x, joy.y) > .3)) cau.thoi(); else { P.v = 0; P.thr = 0; P.walk.pose(P.x, P.y, P.z, P.yaw, 0, dt); P.walk.life('cau', T, cau.st === 'keo' ? .18 + cau.cang * .3 : cau.st === 'quang' ? (cau.k < .25 ? .9 : -.25) : cau.st === 'bay' ? .6 : 0); cau.tick(dt, K('Space', 'KeyE') || mouse.on, T); } } else if (rideTour(dt) || rideBus(dt)); else if (w === 'stop') { P.v = P.foot ? 0 : Math.max(0, Math.abs(P.v) - 9 * dt) * Math.sign(P.v); P.thr = 0; const x = P.dx * P.v * dt, z = P.dz * P.v * dt; if (P.v) move(x, z, .42); if (P.foot) P.walk.pose(P.x, P.y, P.z, P.yaw, 0, dt); else P.view.pose(P.x, P.y, P.z, P.yaw, 0, P.v ? 0 : .05); } else if (w === 'sau') { P.thr = 0; P.steer = 0; } else if (w) { BR.track(P); P.y = BR.ground(P.x, P.z, P.up); P.steer = 0; P.walk.pose(P.x, P.y, P.z, P.yaw, P.stepping ? 2.2 : 0, dt); } else drive(dt); }
  if (bia) tickBia(dt); else if (!playing) { // cảnh chọn nghề: nhân vật xoay nhẹ cạnh xe
    mirror(dt, $('panel'), P.x, P.z, true);
  } else { const la = tour.aboard ? 0 : bus.riding ? clamp(bus.v * .22, 0, 5) : P.foot && !soc.sau ? 0 : clamp(P.v * .28, 0, 3.4), k = 1 - Math.exp(-dt * 4); camT.set(P.x + P.dx * la, P.up ? P.y + (zi ? 0 : 7) : P.y > .3 ? P.y : 0, P.z + P.dz * la); if (cau.on) { const d = innerHeight < 480 ? 2.8 : 1.1; camT.x += cau.h.s * 2 + d; camT.z += cau.h.c * 2 + d; } if (tour.aboard) { const b = tour.boat.p; camT.set(b.x + Math.sin(b.yaw) * 6, 0, b.z + Math.cos(b.yaw) * 6); const e = tour.see?.at || tour.bank; if (e) { const X = e[0] - b.x, Z = e[1] - b.z, l = Math.hypot(X, Z), m = Math.min(l * .5, isNar() ? 4 : 9); camT.x += X / l * m; camT.z += Z / l * m; } } if (isNar()) { const d = innerHeight * .145 / view.scale / view.ppm * Math.SQRT2; camT.x -= d; camT.z -= d; } if (view.target.distanceTo(camT) > 60) view.target.copy(camT); view.target.lerp(camT, k); if (P.up && zi) view.target.y = P.y; if (P.look) view.target.set(...P.look); U.uPP.value.set(P.x, P.y, P.z); }
  const fx = bia ? bia.o.x : P.x, fz = bia ? bia.o.z : P.z; if (bus.riding) traffic.flow *= .45; bus.update(dt); tour.update(dt); traffic.update(dt, playing && !P.up && !bus.riding && !tour.busy ? P : null, fx, fz); { const c = view.target; folk.update(dt, clock, c.x, c.z, playing && !P.up && !tour.busy ? bus.riding ? bus : P : null, folk0); folk0 = false; } flow_.update(dt, playing ? P : null, fx, fz, traffic.flow, bus.st && bus.deck); if (!playing && !bia) for (const p of traffic.peds) p.view.g.visible = !!p.g && dist(p, P) > 3.6;
  weather(); life.update(dt, playing && !P.up && !tour.busy ? P : null, view.target.x, view.target.z, traffic.list, traffic.peds, part, U.uNight.value > .75); motes(dt); if (playing) { lan?.update(dt, P.x, P.z, clock, snd, Math.hypot(LAN.x - P.x, LAN.z - P.z)); phao.update(dt, view.target.x, view.target.z, clock, part, snd, view.h / view.ppm / 2); } else if (bia) { lan?.update(dt, bia.o.x, bia.o.z, clock, snd, 99); phao.update(dt, bia.o.x, bia.o.z, clock, part, snd, view.h / view.ppm / 2); } part.update(dt, U.uWind.value);
  const wrap = (p, c) => c - 120 + ((p - c + 120) % 240 + 240) % 240;
  for (const b of boats) { b.p += b.sp * dt * b.d; const y = -1.2 + Math.sin(T * 1.3 + b.lane) * .06; if (b.canal) { if (!CL.near || dist(CL.near, P) > 12) CL.find(); const s = clamp(wrap(b.p, CL.s), 0, CL.len - 1), i = Math.min(D.canal.length - 2, Math.floor(s / CL.len * (D.canal.length - 1))), t = s / CL.len * (D.canal.length - 1) - i, [x0, z0] = D.canal[i], [x1, z1] = D.canal[i + 1], l = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / l, dz = (z1 - z0) / l; b.m.position.set(x0 + (x1 - x0) * t - dz * b.lane, y, z0 + (z1 - z0) * t + dx * b.lane); b.m.rotation.y = Math.atan2(dx * b.d, dz * b.d); let lo = 0; const M3 = b.m.position; for (let k = -4; k <= 4; k += 2) if (kind(M3.x + dx * k, M3.z + dz * k) % 2) lo = 1; b.m.scale.y += ((lo ? .45 : 1) - b.m.scale.y) * Math.min(1, dt * 2.5); } else { const X = wrap(b.p, fx), sl = b.bank && X < -60 ? .36 : 0; b.m.position.set(X, y, b.lane + sl * (-60 - X)); { const k = tour.dodge(X, b.m.position.z); b.of = (b.of || 0) + (k - (b.of || 0)) * Math.min(1, dt * 1.5); b.m.position.z += b.of; } b.m.rotation.y = Math.atan2(b.d, -b.d * sl); } }
}
function hud(dt) {
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').classList.remove('on');
  for (let i = fl.length - 1; i >= 0; i--) { const f = fl[i]; f.t -= dt; f.up += f.up ? dt * .9 : 0; if (f.t <= 0) { f.e.remove(); fl.splice(i, 1); continue; } const [x, y] = view.project(f.o.x, 2.7 + f.up + (f.o.up || f.o === P && P.y > .3 ? f.o.y : 0), f.o.z); f.e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`; }
  tags(); if (!playing) return; updateJob(dt); hudT -= dt; if (hudT > 0) return; hudT = .12; drawMap(); $('kmh').textContent = Math.round(Math.abs(P.v) * 3.6); $('street').textContent = (tour.aboard ? 'Du thuyền trên sông Tiền' : P.x > 158 && P.x < 198 && P.z > 74 && P.z < 88 ? 'Cầu tàu du lịch' : BR.name(P.x, P.z, P.up)) || placeAt(P.x, P.z) || streetAt(P.x, P.z); $('money').textContent = vnd(save.money); dockText(); { const n = nearTram(P); busNear = !tour.busy && !P.busted && !P.up && !bus.busy && !soc.on && Math.abs(P.v) < 1.6 && n && n.d < 5.5 ? n.t : null; if (bus.want && busNear && busNear !== bus.want) callBus(bus.want); busBar(); } shopNear = tour.busy || bus.busy || P.busted || Math.abs(P.v) > 1.6 ? null : spots.find(s => SHOPS[s.tag] && dist(s, P) < 5) || null; tourNear = !tour.busy && !bus.busy && !P.busted && !soc.on && Math.abs(P.v) < 1.6 && (Math.hypot(P.x - GATE.x, P.z - GATE.z) < 5.5 || P.foot && P.x > 188 && P.x < 198 && Math.abs(P.z - 84.6) < 1.6) ? tour.waiting() || GATE : null; cauNear = P.foot && !cau.on && !P.up && !P.rest && !tour.busy && !bus.busy && !P.busted && !soc.on && !shopNear && !busNear && !tourNear && !!gan(P); const E = $('ent'); if (cau.on) shopNear = busNear = tourNear = null; E.hidden = !shopNear && !busNear && !tourNear && !cauNear; if (cauNear) E.textContent = 'Câu cá' + (matchMedia('(pointer:coarse)').matches ? '' : ' (E)'); if (tourNear) E.textContent = (tourNear.id ? 'Lên tàu cùng ' + nameOf(tourNear) : 'Đi tour sông Tiền ' + vnd(VE)) + (matchMedia('(pointer:coarse)').matches ? '' : ' (E)'); else if (shopNear || busNear) E.textContent = (shopNear ? 'Vào ' + shopNear.name : 'Đón xe buýt') + (matchMedia('(pointer:coarse)').matches ? '' : ' (E)'); const h = Math.floor(clock), m = Math.floor((clock - h) * 60); setClock(h, m);
  { const n = !soc.S && !soc.inv && !soc.dir && Math.abs(P.v) < 1.6 && !shopNear ? soc.nearest() : null, G = $('ru'); G.hidden = !n; if (n) { const t = 'Rủ ' + nameOf(n) + (matchMedia('(pointer:coarse)').matches ? '' : ' (T)'); if (G.textContent !== t) G.textContent = t; } }
  const H = $('hint'); let t = ''; if (bus.busy || tour.busy) t = ''; else if (P.foot) t = Math.hypot(P.x - P.bk.x, P.z - P.bk.z) < 2.6 ? matchMedia('(pointer:coarse)').matches ? 'Bấm LÊN XE để chạy tiếp' : 'F: đội nón, lên xe' : ''; else { const l = locate(P.x, P.z, P.dx, P.dz); if (l && l.g.b.lit && l.d < l.g.half + 2) { const r = l.g.L - l.g.boxB - l.s; if (r > 1 && r < 26 && signal(l.g.b, l.g.grp, traffic.time) === 'r') t = traffic.policed(l.g) ? 'Đèn đỏ, có CSGT' : 'Đèn đỏ'; } if (!t && P.wrong > .5) t = 'Bạn đang chạy ngược chiều'; } H.textContent = t; H.hidden = !t;
}
function frame(dt) {
  if (ui.open) { T += dt; view.ppm = PX * 2; view.fit(PX * 2 / (isNar() ? .105 : .2) / (lens.close ? 1.9 : 1)); mirror(dt, $('shp'), P.x, P.z, !P.foot); } let r = big.on || ui.open || !$('busp').hidden ? 0 : dt; while (r > 0) { const s = Math.min(r, 1 / 30); tick(s); r -= s; }
  if (!ui.open) { if (bia) view.zoom(zooms()[CANH[bia.i].z]); else if (!playing) { view.ppm = PX * 2; view.fit(PX * 2 / (isNar() ? .108 : .185)); } else if (zi) view.zoom(zooms()[zi]); else { view.ppm = 5; view.nac(Math.max(1, zooms()[2])); } } U.uMenu.value = bia || playing && !ui.open ? 0 : 1; U.uCut.value = bia ? 0 : playing && !ui.open ? 85 * view.ppm / PX : view.ppm * 1.9; if (bia) stream(bia.o.x, bia.o.z, false, traffic.max < 100 ? 80 : 104); else stream(P.x, P.z, false, traffic.max < 100 ? 80 : 104); view.setTime(clock); bulbs.heads.forEach((h, i) => { const s = signal(h.s.b, h.s.grp, traffic.time); bulbs.setColorAt(i * 3, s === 'r' ? RED : OFF); bulbs.setColorAt(i * 3 + 1, s === 'y' ? YEL : OFF); bulbs.setColorAt(i * 3 + 2, s === 'g' ? GRN : OFF); }); bulbs.instanceColor.needsUpdate = true;
  if (playing) room.tick(dt); crowd.update(dt || .001, T, BR.ground); tour.crowd(dt || .001, T);  tour.nuoc(dt); if (playing && !ui.open) soc.pose(dt); view.render(T); if (bia) { coBia(); tua.tick(dt); nen.tick(dt); } if (man.k || man.huong) man.tick(dt); if (!ui.open) hud(dt); if (playing) { snd.engine(Math.abs(P.v), P.thr || 0, !P.foot && !ui.open && !big.on, !bus.riding && false); ambience(dt); }
}
function loop(now) { const dt = clamp((now - last) / 1000, 0, .1); last = now; if (!window.__manual) { frame(dt); easy(dt); } requestAnimationFrame(loop); }
// máy yếu thì tự giảm độ nét từng nấc, đổi nấc nào giữ nấc đó tới khi mở lại
let slow = 0, seen = 0; function easy(dt) { if (!playing || document.hidden || dt >= .1) return; slow += dt; if (++seen < 120) return; if (slow / seen > 1 / 34 && (view.eco || 0) < 2) { view.eco = (view.eco || 0) + 1; if (view.eco > 1) traffic.max = Math.min(traffic.max, 70); } slow = seen = 0; }

/* ---------- điều khiển ---------- */
addEventListener('keydown', e => { if (!playing) return; if (e.target.id === 'ci') { if (e.code === 'Escape') chatBox(false); return; } if (e.code === 'Enter' && !ui.open && !big.on && e.target.tagName !== 'BUTTON') { e.preventDefault(); if ($('chat').hidden) chatBox(true); else $('ci').focus(); return; } if (!$('rmb').hidden) { if (e.code === 'Escape') roomBox(false); return; } if (ui.open) { if (e.code === 'Escape' || (e.target.tagName !== 'INPUT' && ({ bag: 'KeyI', me: 'KeyC' })[ui.k] === e.code)) ui.close(); return; } if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (e.code === 'KeyB' || (big.on && e.code === 'Escape')) { openMap(e.code === 'KeyB' ? undefined : false); return; } if (!$('busp').hidden) { if (e.code === 'Escape' || e.code === 'KeyX') busBox(false); return; } if (big.on) return; if (cau.on) { if (e.code === 'Escape') cau.thoi(); else if (e.code === 'KeyZ') zoomNext(); else if (e.code === 'KeyM') mute(); else { keys[e.code] = true; if (e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); cau.bam(); } } return; } if (soc.key(e.code, true)) { e.preventDefault(); return; } keys[e.code] = true; const n = /^(?:Digit|Numpad)([1-5])$/.exec(e.code); if (n) take(n[1] - 1); if (e.code === 'KeyF') mount(); if (e.code === 'KeyE') shopNear || busNear || tourNear || cauNear ? enterShop() : mount(); if (e.code === 'KeyX' && !soc.S) busBox(true); if (e.code === 'KeyQ') quest(); if (e.code === 'KeyI') openUI('bag'); if (e.code === 'KeyC') openUI('me'); if (e.code === 'KeyH') honk(); if (e.code === 'KeyR') runTog(); if (e.code === 'KeyV') rest(1); if (e.code === 'KeyL') rest(2); if (e.code === 'KeyZ') zoomNext(); if (e.code === 'KeyM') mute(); });
addEventListener('keyup', e => { soc?.key(e.code, false); keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.on = false; });
$('bk1').onclick = e => { e.currentTarget.blur(); skipBus(); }; $('bx').onclick = () => busBox(false);
function honk() { snd.horn(); life.scare(P.x, P.z, 11); for (const a of traffic.list) if (!a.slot && Math.hypot(a.x - P.x, a.z - P.z) < 9 && (a.x - P.x) * P.dx + (a.z - P.z) * P.dz > 0) { a.pref = Math.min(a.seg.half - .8, a.off + 1.6); a.think = 0; } }
const loa = () => { const l = snd.level(), n = ['Đã tắt tiếng', 'Tiếng nhỏ', 'Tiếng vừa'][l]; $('bm').replaceChildren(icon('loa' + l, l ? '#ffd24a' : '#e2452b', '#fdf3da')); $('bm').title = n + ' (M)'; $('bm').setAttribute('aria-label', n + ', bấm để đổi'); return n; }, mute = () => { snd.toggle(); say(loa(), '', 1.2); }; loa(); $('bz').append(icon('zoom', '#5f8fb0', '#fdf3da'));
$('bz').onclick = e => { zoomNext(); e.currentTarget.blur(); }; $('bm').onclick = e => { mute(); e.currentTarget.blur(); };
$('v').addEventListener('pointerdown', e => { if (ui.open) { spinX = e.clientX; return; } if (e.pointerType === 'mouse') { mouse.on = true; mouse.x = e.clientX; mouse.y = e.clientY; } }); addEventListener('pointermove', e => { if (spinX !== null) { spin += (e.clientX - spinX) * .012; spinX = e.clientX; } if (mouse.on) { mouse.x = e.clientX; mouse.y = e.clientY; } }); addEventListener('pointerup', e => { spinX = null; if (e.pointerType === 'mouse') mouse.on = false; });
addEventListener('wheel', e => { if (playing && !big.on && !ui.open && !e.target.closest('#orders,#chat')) { // lăn một cái đổi một nấc, để không nhảy lướt qua góc nhìn vừa
  const t = e.timeStamp; if (t - lanT < 260 || !e.deltaY) { if (Math.abs(e.deltaY) < 40) lanT = Math.max(lanT, t - 120); return; } lanT = t; setZoom(zi + (e.deltaY < 0 ? 1 : -1)); } }, { passive: true }); let lanT = 0; const turned = () => { if (!view) return; view.resize(); joyOff(); if (big.on) { const { x, z, k } = big; openMap(true); big.x = x; big.z = z; big.k = Math.max(big.fit, k); drawBig(); } };
addEventListener('resize', turned); addEventListener('orientationchange', () => setTimeout(turned, 250));
let joyOff = () => {}; $('bf').append(icon('xoay', '#ffd24a')); $('bf').onclick = async e => { // xin toàn màn hình rồi khóa ngang; máy nào không cho thì chỉ cách tự xoay
  e.currentTarget.blur(); const D = document, el = D.documentElement; if (D.fullscreenElement) { D.exitFullscreen(); return; } let ok = false; try { await el.requestFullscreen({ navigationUI: 'hide' }); ok = true; await screen.orientation.lock('landscape'); } catch { if (innerHeight > innerWidth) say('Tắt khóa xoay màn hình rồi xoay ngang điện thoại', '', 4); else if (!ok) say('Máy này không cho mở toàn màn hình', '', 2.5); } }; addEventListener('contextmenu', e => e.preventDefault());
{ const j = $('joy'), k = j.firstElementChild; const mv = e => { const r = j.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 48, y = (e.clientY - r.top - r.height / 2) / 48; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = -y; k.style.transform = `translate(${x * 40}px,${y * 40}px)`; }; j.onpointerdown = e => { j.setPointerCapture(e.pointerId); mv(e); }; j.onpointermove = e => { if (j.hasPointerCapture(e.pointerId)) mv(e); }; joyOff = () => { joy.x = joy.y = 0; P && (P.tb = false); k.style.transform = ''; }; j.onpointerup = j.onpointercancel = j.onlostpointercapture = () => { joy.x = joy.y = 0; k.style.transform = ''; }; $('t1').onpointerdown = () => { if (P.foot) runTog(); else P.tb = true; }; $('t4').onpointerdown = () => rest(1); $('t5').onpointerdown = () => rest(2); for (const [i, f] of [['f1', runTog], ['f2', () => rest(1)], ['f3', () => rest(2)]]) $(i).onclick = e => { e.currentTarget.blur(); f(); }; $('t1').onpointerup = $('t1').onpointercancel = $('t1').onpointerleave = () => { P.tb = false; }; $('t2').onpointerdown = honk; $('t3').onpointerdown = mount; }
ui = new Panels({ ban: v => say('Cô Ba trả bạn ' + vnd(v), 'good', 2.6), save, store, snd, job: J, busy: () => !!job, load: () => job?.extra || 0, opened: mirrorOn, closed: mirrorOff, preview: (look, w) => { const o = playerLook(look, false); if (w.back !== lens.back) spin = 0; lens = w; if (w.face) { delete o.mask; delete o.glasses; } if (w.ink) { delete o.sleeve; delete o.coat; delete o.aodai; if (w.ink === 'day') o.shorts = true; } if (w.helmet) { const r = playerLook(look, true); for (const k of ['cap', 'non', 'bucket', 'beanie', 'hard', 'chef', 'band']) delete o[k]; o.helmet = r.helmet; o.stripe = r.stripe; o.visor = r.visor; } P.walk.set(o); }, setJob: id => { save.job = id; save.color = ''; save.acc = null; save.model = ''; save.paint = ''; fixSave(); store(); P.view.set({ ...rig(), rider: null }); } });
$('cf').onsubmit = e => { e.preventDefault(); if (talk($('ci').value)) $('ci').value = ''; }; for (const t of ['Chào bạn!', 'Đi chung không?', 'Chờ mình với!', 'Đẹp vậy!']) { const b = document.createElement('button'); b.textContent = t; b.type = 'button'; b.onclick = () => { talk(t); b.blur(); }; $('cq').append(b); } $('dc').prepend(icon('chat', '#ff7ac0')); $('dc').onclick = e => { e.currentTarget.blur(); chatBox(); }; $('cx').onclick = () => chatBox(false);
$('dx').prepend(icon('bus', '#2fae6a')); $('dx').onclick = e => { e.currentTarget.blur(); busBox(true); }; $('dq').prepend(icon('quest')); $('db').prepend(icon('bag', '#2f6fc4')); $('dm').prepend(icon('me', '#2fae4e')); $('dq').onclick = e => { quest(); e.currentTarget.blur(); }; $('ox').onclick = () => quest(false); $('db').onclick = e => { e.currentTarget.blur(); openUI('bag'); }; $('dm').onclick = e => { e.currentTarget.blur(); openUI('me'); }; $('ent').onclick = e => { e.currentTarget.blur(); enterShop(); }; for (const b of $('find').children) b.onclick = () => b.dataset.bus ? (openMap(false), busBox(true)) : pinShop(b.dataset.t, b.dataset.n);
$('ru').onclick = e => { e.currentTarget.blur(); soc.menu(); };
if (PT.NET) {
  $('shr').replaceChildren(); $('shc').hidden = false; $('shc').onclick = () => roomBox(true);
  AP.start($('shr')); { const c = PT.tidy(new URLSearchParams(location.search).get('phong') || ''); if (c.length === 6) { $('rmi').value = c; roomBox(true); } } $('rmx').onclick = () => roomBox(false); $('rmh').onclick = () => rmGo('Đang mở phòng…', PT.open);
  $('rmf').onsubmit = e => { e.preventDefault(); $('rmi').blur(); const c = $('rmi').value; rmGo('Đang tìm phòng…', () => PT.join(c)); }; $('rmi').oninput = () => { $('rmi').value = PT.tidy($('rmi').value); }; $('rms').onclick = rmShare; $('rmq').onclick = () => { party?.close(); rmDraw(); };
}
window.__game = { get cau() { return cau; }, cauCa, get cauNear() { return cauNear; },  canh: i => { quay(i); stream(bia.o.x, bia.o.z, true); traffic.populate(bia.o.x, bia.o.z, true); }, phu: dt => { tua.tick(dt); nen.tick(dt); man.tick(dt); }, get bia() { return bia; }, get party() { return party; }, roomBox, places, hitAt, kind, get bus() { return bus; }, get tour() { return tour; }, tourGo, get folk() { return folk; }, trams, busBox, callBus, get soc() { return soc; }, snd, ambience, sky: h => { sky = h; weather(); }, get life() { return life; }, get part() { return part; }, quest, openUI, pinShop, get ui() { return ui; }, get crowd() { return crowd; }, get room() { return room; }, get clock() { return clock; }, talk, chatBox, follow, packet: () => ({ state: snapshot(P, rev), profile: profile(save, rev) }), get pin() { return pin; }, tick, hud, get P() { return P; }, get traffic() { return traffic; }, get view() { return view; }, get job() { return job; }, frame, keys, setClock: h => { clock = h; }, setZoom: i => { zi = i; }, wide: () => { zi = 0; }, get zooms() { return zooms(); }, get zi() { return zi; }, labels, get flow() { return flow_; }, BR, take, openMap, joy, spots, labels, goto(x, z, dx = 1, dz = 0) { Object.assign(P, { x, z, dx, dz, yaw: Math.atan2(dx, dz), v: 0, up: false }); view.target.set(x, 0, z); stream(x, z, true); traffic.populate(x, z, true); }, setJob(id) { save.job = id; save.color = ''; save.acc = null; save.model = ''; fixSave(); buildMenu(); stage(); }, get offers() { return offers; }, get way() { return way; }, save, dress };
init();
