// Âm thanh tổng hợp bằng Web Audio, không cần tệp nhạc. Nhiều lớp nhỏ, mỗi lớp to nhỏ theo cảnh quanh người chơi.
let ac, out, bed, eng, ef, eg, eng2, L = {}, V = [], lev = 2, NB, evT = {}, last = 0, S = null;
const LEV = [0, .42, 1], MASTER = .8, R = (a, b) => a + Math.random() * (b - a), cl = (v, a, b) => Math.max(a, Math.min(b, v));
try { const v = localStorage.getItem('mytho-tieng'); if (v !== null && LEV[+v] !== undefined) lev = +v; } catch { }
const set = (p, v, k = .5) => p.setTargetAtTime(v, ac.currentTime, k);
const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
const filt = (t, f, q = .7) => { const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; };
function noise(sec, f) { const n = ac.createBuffer(1, Math.floor(ac.sampleRate * sec), ac.sampleRate); f(n.getChannelData(0), ac.sampleRate); return n; }
function loop(buf, chain, to, rate = 1) { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; let n = s; for (const c of chain) { n.connect(c); n = c; } const g = gain(0, to); n.connect(g); s.start(0, Math.random() * buf.duration); return g; }
export function start(ctx) {
  if (ac) return; try { ac = ctx || new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const cmp = ac.createDynamicsCompressor(); cmp.threshold.value = -16; cmp.ratio.value = 5; cmp.attack.value = .005; cmp.release.value = .25; cmp.connect(ac.destination); out = gain(LEV[lev] * MASTER, cmp); bed = gain(1, out);
  // nhiễu nâu cho gió, xe xa, mưa nền; nhiễu trắng cho mưa rơi
  NB = { brown: noise(5, d => { let l = 0; for (let i = 0; i < d.length; i++) { l = l * .985 + R(-1, 1) * .1; d[i] = l; } const n = 4000; for (let i = 0; i < n; i++) d[i] = d[i] * i / n + d[d.length - n + i] * (1 - i / n); }), white: noise(3, d => { for (let i = 0; i < d.length; i++) d[i] = R(-1, 1); }),
    drops: noise(4, (d, sr) => { for (let k = 0; k < 420; k++) { const p = Math.floor(Math.random() * (d.length - 900)), f = R(900, 3200), a = R(.15, .8) ** 2; for (let i = 0; i < 800; i++) d[p + i] += Math.sin(i / sr * 6.283 * f * (1 + i / 2600)) * a * Math.exp(-i / 130); } }),
    talk: noise(7, (d, sr) => { for (let k = 0; k < 9; k++) { const f0 = R(110, 250); let p = 0; while (p < d.length - sr * .3) { const n = Math.floor(sr * R(.09, .22)), f = f0 * R(.85, 1.3), fm = R(400, 1100); for (let i = 0; i < n && p + i < d.length; i++) { const t = i / sr, e = Math.sin(Math.PI * i / n); d[p + i] += e * (Math.sin(6.283 * f * t) * .5 + Math.sin(6.283 * fm * t) * .22 * (1 + Math.sin(6.283 * f * t))) * .16; } p += n + Math.floor(sr * (Math.random() < .2 ? R(.3, .9) : R(.01, .08))); } } }) }; // tiếng xì xào không thành lời
  const lfo = (f, d, p) => { const o = ac.createOscillator(), g = gain(d, p); o.frequency.value = f; o.connect(g); o.start(); };
  { const f = filt('lowpass', 420); L.wind = loop(NB.brown, [f], bed); lfo(.11, 190, f.frequency); }
  { const f = filt('bandpass', 2300, .5); L.leaf = loop(NB.white, [f], bed, .6); }
  L.road = loop(NB.brown, [filt('bandpass', 170, .5)], bed, .8);
  L.rain = loop(NB.white, [filt('lowpass', 2600, .3), filt('highpass', 380, .3)], bed, .7); L.drops = loop(NB.drops, [filt('lowpass', 3400)], bed);
  L.talk = loop(NB.talk, [filt('bandpass', 620, .6)], bed);
  { const f = filt('lowpass', 520); const g = gain(1, bed), h = loop(NB.brown, [f], g, 1.3); L.water = h; lfo(.33, .35, g.gain); }
  for (let i = 0; i < 3; i++) { const o = ac.createOscillator(), f = filt('lowpass', 380, .8), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; o.type = 'sawtooth'; o.frequency.value = 60; g.gain.value = 0; o.connect(f).connect(g); p ? g.connect(p).connect(bed) : g.connect(bed); o.start(); V.push({ o, f, g, p, a: null }); }
  eng = ac.createOscillator(); eng.type = 'sawtooth'; eng.frequency.value = 46; eng2 = ac.createOscillator(); eng2.type = 'triangle'; eng2.frequency.value = 23; ef = filt('lowpass', 300, .9); eg = gain(0, out); eng.connect(ef); eng2.connect(ef); ef.connect(eg); eng.start(); eng2.start();
  if (!ctx) { document.addEventListener('visibilitychange', () => { document.hidden ? ac.suspend() : ac.resume(); }); for (const e of ['pointerup', 'keydown']) addEventListener(e, () => { if (ac.state !== 'running' && !document.hidden) ac.resume(); }); }
}
// tiếng máy của mình: nhỏ khi chạy đều, rõ hơn khi lên ga. Xe điện chỉ còn tiếng rè cao rất khẽ
export function engine(v, thr, riding, electric) { if (!ac) return; const f = electric ? 150 + v * 34 : 44 + v * 7 + thr * 10; set(eng.frequency, f, .09); set(eng2.frequency, f / 2, .09); set(ef.frequency, electric ? 700 : 210 + v * 16 + thr * 190, .1); set(eg.gain, !riding ? 0 : electric ? Math.min(.012, v * .002) : .022 + thr * .026 + Math.min(.012, v * .001), .15); }
function tone(f, t0, d, type = 'square', g = .12, f2, pan = 0, to = out) { if (!ac) return; const t = ac.currentTime + t0, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.linearRampToValueAtTime(f2, t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + Math.min(.012, d * .2)); a.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(a); if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; a.connect(p).connect(to); } else a.connect(to); o.start(t); o.stop(t + d + .02); }
function puff(t0, d, f0, f1, g, q = 1, type = 'bandpass', to = out) { if (!ac) return; const t = ac.currentTime + t0, s = ac.createBufferSource(), f = filt(type, f0, q), a = ac.createGain(); s.buffer = NB.white; f.frequency.setValueAtTime(f0, t); f.frequency.linearRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + d * .12); a.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(f).connect(a).connect(to); s.start(t, Math.random() * 1.5); s.stop(t + d + .05); }
/* ---------- cảnh nền: gọi khoảng 6 lần mỗi giây ---------- */
// s: night 0..1, rain 0..1, wet 0..1, dens lưu lượng quanh đây 0..1, trees, park, water, market, church: 0..1 theo khoảng cách,
//    cars: [{ id, d, pan, v, big, ev }], hour, calm: đang mở bảng
const due = (k, a, b) => { const t = ac.currentTime; if (evT[k] === undefined) evT[k] = t + R(a, b) * .5; if (t < evT[k]) return false; evT[k] = t + R(a, b); return true; };
export function scene(s) {
  if (!ac) return; const dry = 1 - s.rain; set(bed.gain, s.calm ? .3 : 1, .35);
  set(L.wind.gain, .035 + .03 * s.trees + .05 * s.rain, 1.2); set(L.leaf.gain, (.0022 + .0065 * s.trees) * (1 + s.rain), 1.2); set(L.road.gain, .16 * s.dens * (1 - .45 * s.rain), 1);
  set(L.rain.gain, .085 * s.rain, 1); set(L.drops.gain, .055 * s.rain + (s.rain < .05 ? .012 * s.wet * s.trees : 0), 1); set(L.talk.gain, .11 * s.market * dry * (1 - .85 * s.night), 1); set(L.water.gain, .07 * s.water, 1);
  // ba xe gần nhất có tiếng máy riêng, lệch trái phải theo vị trí
  const free = V.filter(q => !s.cars.some(c => c.id === q.a)), want = s.cars.slice(0, 3);
  for (const c of want) { let q = V.find(v => v.a === c.id); if (!q) { q = free.shift(); if (!q) continue; q.a = c.id; q.o.frequency.setValueAtTime((c.big ? 34 : 50) + c.v * (c.big ? 3 : 6), ac.currentTime); } const n = cl(1 - c.d / 17, 0, 1) ** 2; set(q.o.frequency, (c.big ? 34 : 50 + c.id % 7 * 2) + c.v * (c.big ? 3 : 6), .15); set(q.f.frequency, 180 + c.v * 24 + n * 120, .2); set(q.g.gain, n * (c.ev ? .003 : c.big ? .045 : .032) * (.35 + Math.min(1, c.v / 6) * .65) * (1 - .35 * s.rain), .22); if (q.p) set(q.p.pan, cl(c.pan, -.8, .8), .2); }
  for (const q of free) if (!want.some(c => c.id === q.a)) { set(q.g.gain, 0, .25); q.a = null; }
  if (s.calm) return;
  const day = 1 - s.night, pan = R(-.7, .7);
  if (day > .5 && dry > .7 && s.trees > .1 && due('chim', 5, 13)) { const f = R(2400, 3600), n = 2 + Math.floor(R(0, 4)), g = .011 * (.5 + s.trees); for (let i = 0; i < n; i++) tone(f * R(.92, 1.1), i * R(.1, .16), .08, 'sine', g, f * R(1.08, 1.3), pan, bed); }
  if (s.park > .3 && day > .4 && dry > .5 && due('gu', 7, 15)) for (let i = 0; i < 3; i++) tone(300, i * .34, .26, 'sine', .014 * s.park, 255, pan, bed);
  if (s.night > .6 && dry > .6 && due('de', 1.1, 2.6)) { const f = R(3900, 4500); for (let i = 0; i < 5; i++) tone(f, i * .055, .04, 'sine', .0055 * (1 - .6 * s.dens), 0, pan, bed); }
  if (s.wet > .25 && s.rain < .5 && s.night > .4 && due('ech', 1.6, 4)) for (let i = 0; i < 3; i++) tone(R(150, 190), i * .13, .1, 'sawtooth', .008, 120, pan, bed); // ếch kêu sau mưa
  if (s.rain > .5 && due('sam', 16, 34)) { puff(0, R(2.6, 4), R(130, 190), 50, .20 * s.rain, .6, 'lowpass', bed); puff(.5, 2.8, 95, 45, .14, .6, 'lowpass', bed); }
  if (s.dens > .45 && s.cars.length && due('ken', 9, 24)) { const c = s.cars[Math.floor(Math.random() * s.cars.length)], g = .016 * cl(1.3 - c.d / 24, .25, 1), p = R(.9, 1.15); for (const f of [420, 530]) { tone(f * p, 0, .13, 'triangle', g, 0, cl(c.pan, -.8, .8), bed); if (c.id % 2) tone(f * p, .19, .13, 'triangle', g, 0, cl(c.pan, -.8, .8), bed); } }
  if (s.church > .15 && Math.floor(s.hour) !== last && [5, 9, 12, 17, 18].includes(Math.floor(s.hour)) && s.hour % 1 < .3) for (let i = 0; i < 4; i++) for (const [m, g] of [[1, .05], [2.01, .022], [2.76, .014], [5.4, .005]]) tone(294 * m, i * 1.7, 2.6 / Math.sqrt(m), 'sine', g * s.church, 0, 0, bed);
  last = Math.floor(s.hour);
}
/* ---------- tiếng theo việc xảy ra ---------- */
export const horn = (g = .11, p = 1) => { for (const [f, k] of [[420, 1], [530, .8]]) { tone(f * p, 0, .24, 'square', g * .35 * k); tone(f * p, 0, .24, 'triangle', g * k); } };
export const whistle = () => { for (let i = 0; i < 9; i++) tone(2300 + (i % 2) * 260, i * .045, .06, 'sine', .07); };
export const good = () => [660, 880, 1175].forEach((f, i) => tone(f, i * .09, .22, 'triangle', .1));
export const bad = () => [330, 247].forEach((f, i) => tone(f, i * .14, .25, 'triangle', .1));
export const bump = () => { tone(110, 0, .16, 'sine', .22, 45); puff(0, .09, 500, 200, .06); };
export const quang = () => puff(.05, .3, 900, 2600, .07, 1.2), quay = c => tone(520 + c * 500, 0, .03, 'square', .018), can = () => { splash(.09); tone(990, .04, .09, 'triangle', .1); tone(1320, .15, .14, 'triangle', .1); };
export const splash = (g = .1) => { puff(0, .34, 700, 2100, g * 2.4, .7); puff(.05, .28, 2600, 1500, g, .8); };
export const bark = () => [0, .22].forEach(t => { tone(430, t, .12, 'sawtooth', .035, 200); puff(t, .1, 900, 500, .05); });
export const meow = () => tone(620, 0, .42, 'triangle', .08, 430);
export const flap = () => { for (let i = 0; i < 8; i++) puff(i * .065, .06, 700 + i * 40, 400, .13 * (1 - i * .08)); };
export const whoosh = () => puff(0, .13, 500, 1500, .05, .8);
export const punch = (k = 1) => { tone(150, 0, .13, 'sine', .2 * k, 55); puff(0, .08, 1400, 500, .16 * k, .7); };
export const clap = () => { puff(0, .07, 1700, 1100, .3, .8); puff(.012, .12, 1200, 900, .12, .8); };
export const kiss = () => { tone(700, 0, .07, 'sine', .05, 1500); puff(.05, .05, 2600, 3400, .1, 2); };
export const door = () => { puff(0, .5, 2600, 900, .14, .6); tone(880, .3, .12, 'triangle', .05); tone(1175, .44, .16, 'triangle', .05); };
export const trong = (g = 1) => { tone(118, 0, .24, 'sine', .3 * g, 62); puff(0, .05, 420, 160, .16 * g, .8, 'lowpass'); };
export const chap = (g = 1) => { puff(0, .22, 5200, 3600, .09 * g, 1.6); tone(1900, 0, .16, 'square', .008 * g); };
export const phao = (g = 1) => { tone(95, 0, .4, 'sine', .22 * g, 38); puff(0, .7, 900, 180, .16 * g, .5, 'lowpass'); for (let i = 0; i < 6; i++) puff(.35 + Math.random() * .6, .05, 3200, 1800, .035 * g, 1.2); };
export const card = () => puff(0, .06, 2400, 1300, .12, .9);
// 2 vừa, 1 nhỏ, 0 tắt
export const level = () => lev;
export function toggle() { lev = (lev + 2) % 3; if (out) set(out.gain, LEV[lev] * MASTER, .05); try { localStorage.setItem('mytho-tieng', lev); } catch { } return lev; }
