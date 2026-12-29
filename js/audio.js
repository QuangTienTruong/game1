// Âm thanh tổng hợp bằng Web Audio, không cần tệp nhạc.
let ac, out, eng, eg, amb, on = true;
export function start() {
  if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  out = ac.createGain(); out.gain.value = on ? .5 : 0; out.connect(ac.destination);
  eng = ac.createOscillator(); eng.type = 'sawtooth'; eng.frequency.value = 50; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; eg = ac.createGain(); eg.gain.value = 0; eng.connect(f).connect(eg).connect(out); eng.start();
  const n = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = n.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .985 + (Math.random() * 2 - 1) * .015; d[i] = l * 5; }
  const s = ac.createBufferSource(); s.buffer = n; s.loop = true; amb = ac.createGain(); amb.gain.value = .12; s.connect(amb).connect(out); s.start();
}
export function engine(v, thr, riding) { if (!ac) return; const t = ac.currentTime; eng.frequency.setTargetAtTime(48 + v * 9 + thr * 14, t, .08); eg.gain.setTargetAtTime(riding ? .05 + thr * .05 : 0, t, .1); }
function tone(f, t0, d, type = 'square', g = .12, f2) { if (!ac) return; const t = ac.currentTime + t0, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.linearRampToValueAtTime(f2, t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(a).connect(out); o.start(t); o.stop(t + d + .02); }
export const horn = (g = .13, p = 1) => { tone(420 * p, 0, .22, 'square', g); tone(530 * p, 0, .22, 'square', g * .8); };
export const whistle = () => { for (let i = 0; i < 9; i++) tone(2300 + (i % 2) * 260, i * .045, .06, 'sine', .16); };
// mưa rơi, nước bắn, tiếng thú
let rainG;
export function rain(k) { if (!ac) return; if (!rainG) { const n = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .02 ? 1 : .35); const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = n; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .35; rainG = ac.createGain(); rainG.gain.value = 0; s.connect(f).connect(rainG).connect(out); s.start(); } rainG.gain.setTargetAtTime(k * .32, ac.currentTime, .4); }
export function splash(g = .16) { if (!ac) return; const t = ac.currentTime, n = ac.createBuffer(1, ac.sampleRate * .3, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = n; f.type = 'bandpass'; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(2400, t + .25); a.gain.value = g; s.connect(f).connect(a).connect(out); s.start(); }
export const bark = () => [0, .22].forEach(t => tone(420, t, .12, 'sawtooth', .1, 190));
export const meow = () => tone(620, 0, .42, 'triangle', .12, 430);
export const flap = () => { for (let i = 0; i < 7; i++) tone(170 + i * 8, i * .06, .05, 'triangle', .12, 90); };
export const good = () => [660, 880, 1175].forEach((f, i) => tone(f, i * .09, .22, 'triangle', .2));
export const bad = () => [330, 247].forEach((f, i) => tone(f, i * .14, .25, 'sawtooth', .1));
export const bump = () => tone(120, 0, .14, 'square', .2, 50);
export const toggle = () => { on = !on; if (out) out.gain.value = on ? .5 : 0; return on; };
