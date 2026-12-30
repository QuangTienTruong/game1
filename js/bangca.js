// Bảng ở tiệm câu, vựa cá và giỏ cá trong balo. p là bảng (Panels), h là hàm tạo thẻ của ui.js.
import { CA, CAN, MOI, LOAI, BAC, MAU, canDung, moiDung, tiLe, giaCa, tongCa, ky, phanTram, muaCan, muaMoi, banCa, theCa } from './ca.js';

const vnd = n => Math.round(n).toLocaleString('vi-VN') + 'đ';
const the = (h, tile, ten, phu, em, on, no) => h('button', { class: 'card', 'aria-pressed': String(!!on[0]), on: on[1] }, h('span', { class: 'tile' }, tile), h('b', {}, ten), h('small', {}, phu), h('em', { class: no ? 'no' : '' }, em));
export function tiemCau(p, h, foot, icon) {
  const s = p.c.save, out = [p.tabs([['can', 'Cần câu'], ['moi', 'Mồi câu'], ['so', 'Sổ cá']])], S = p.sel;
  if (p.tab === 'so') return [...out, ...soCa(p, h)];
  if (p.tab === 'can') {
    out.push(h('div', { class: 'list mot' }, CAN.map(c => { const co = s.canCo.includes(c.id); return the(h, icon('can', c.c), c.ten, `${c.ghi} Sức kéo ${c.kg} kg, giỏ chứa ${c.gio} con.`, co ? (s.can1 === c.id ? 'Đang dùng' : 'Đã có') : vnd(c.gia), [S === c.id, () => { p.sel = c.id; p.note = ''; p.draw(); }], !co && s.money < c.gia); })), h('p', {}, 'Cần càng tốt càng dễ gặp cá hiếm và kéo cá lớn không đứt dây.'));
    const c = CAN.find(x => x.id === S); if (c) { const co = s.canCo.includes(c.id); foot.push(h('div', { class: 'acts' }, h('button', { class: 'gold', disabled: s.can1 === c.id, on: () => p.after(muaCan(s, c.id), c.id) }, s.can1 === c.id ? 'Đang dùng cần này' : co ? 'Dùng cần này' : 'Mua ' + vnd(c.gia)))); }
  } else {
    out.push(h('div', { class: 'list mot' }, MOI.map(m => the(h, icon('moicau', m.c), `${m.ten}, hộp ${m.n} mồi`, `${m.ghi} Bạn còn ${s.moi[m.id]}.`, vnd(m.gia), [S === m.id, () => { p.sel = m.id; p.note = ''; p.draw(); }], s.money < m.gia))), h('p', {}, s.canCo.length ? 'Mỗi lần cá cắn câu tốn một mồi.' : 'Bạn chưa có cần câu, nhớ mua cần ở thẻ bên cạnh.'));
    const m = MOI.find(x => x.id === S); if (m) foot.push(h('div', { class: 'acts' }, h('button', { class: 'gold', on: () => p.after(muaMoi(s, m.id), m.id) }, `Mua hộp ${m.n} mồi, ${vnd(m.gia)}`)));
  } return out;
}
function soCa(p, h) { // sổ cá: loài nào đã câu, tỉ lệ gặp với cần và mồi đang dùng, giá mỗi ký
  const s = p.c.save, c = canDung(s), m = moiDung(s), L = tiLe(c, m), n = Object.keys(s.soCa).length;
  return [h('h3', {}, 'Sổ cá sông Tiền', h('em', {}, `${n}/${CA.length} loài`)), h('div', { class: 'bar' }, h('i', { style: `width:${n / CA.length * 100}%;background:#ffd24a` })), h('p', {}, `Tỉ lệ gặp khi dùng ${c.ten.toLowerCase()} và ${m.ten.toLowerCase()}.`), h('div', { class: 'soca' }, CA.map((x, i) => { const o = s.soCa[x.id]; return h('div', { class: x.t === 6 ? 'ht' : '' }, theCa(x.id, !o), h('b', {}, x.t === 6 && !o ? x.ten.replace(/^Cá heo.*/, 'Cá heo nước ngọt') : x.ten), h('small', { style: 'color:' + MAU[x.t] }, x.ghi), h('small', {}, `Gặp ${phanTram(L[i])}, ${vnd(x.g)} mỗi kg`), h('small', {}, o ? `Đã câu ${o[0]} con, lớn nhất ${ky(o[1])}` : 'Chưa câu được')); }))];
}
const nhom = (h, x, i, on) => h('button', { class: 'card ca', 'aria-pressed': String(on[0]), on: on[1] }, theCa(x.i), h('b', {}, LOAI[x.i].ten), h('small', { style: 'color:' + (on[0] ? '#5a4a40' : MAU[LOAI[x.i].t]) }, `${BAC[LOAI[x.i].t]}, ${ky(x.kg)}`), h('em', {}, '+' + vnd(giaCa(x))));
export function vuaCa(p, h, foot) {
  const s = p.c.save, out = [p.tabs([['ca', 'Bán cá'], ['so', 'Sổ cá và giá']])]; if (p.tab === 'so') return [...out, ...soCa(p, h)];
  const L = s.ca.map((x, i) => [x, i]).sort((a, b) => giaCa(b[0]) - giaCa(a[0])), i = p.sel?.ca; out.push(h('h3', {}, 'Giỏ cá của bạn', h('em', {}, `${s.ca.length} con, ${vnd(tongCa(s))}`)));
  out.push(s.ca.length ? h('div', { class: 'list' }, L.map(([x, j]) => nhom(h, x, j, [i === j, () => { p.sel = i === j ? null : { ca: j }; p.draw(); }]))) : h('p', {}, 'Giỏ đang trống. Ra mé sông Tiền câu cá rồi mang lại đây, cô Ba mua hết.'));
  if (s.ca.length) foot.push(h('div', { class: 'acts' }, s.ca[i] ? h('button', { class: 'alt', on: () => { const v = banCa(s, i); p.after('', true); p.c.ban?.(v); } }, 'Bán con này ' + vnd(giaCa(s.ca[i]))) : null, h('button', { class: 'gold', on: () => { const v = banCa(s); p.after('', true); p.c.ban?.(v); } }, 'Bán hết ' + vnd(tongCa(s))))); return out;
}
export function gioCa(p, h, icon) { // phần giỏ cá trong balo
  const s = p.c.save; if (!s.canCo.length && !s.ca.length) return []; const c = canDung(s), con = MOI.filter(m => s.moi[m.id]).map(m => `${s.moi[m.id]} ${m.ten.toLowerCase()}`).join(', ');
  return [h('h3', {}, 'Đồ câu và giỏ cá', h('em', {}, `${s.ca.length}/${c.gio} con`)), h('div', { class: 'row' }, CAN.filter(x => s.canCo.includes(x.id)).map(x => h('button', { 'aria-pressed': String(s.can1 === x.id), on: () => { s.can1 = x.id; p.c.store(); p.draw(); } }, x.ten))), h('p', {}, (con ? 'Mồi còn ' + con + '. ' : 'Hết mồi rồi. ') + (s.ca.length ? `Giỏ cá đáng giá ${vnd(tongCa(s))}, mang tới vựa cá cạnh chợ Mỹ Tho để bán.` : 'Ra mé nước rồi bấm Câu cá.')), s.ca.length ? h('div', { class: 'grid gca' }, s.ca.map(x => h('div', { class: 'cell', title: LOAI[x.i].ten }, theCa(x.i), h('small', {}, ky(x.kg))))) : null].filter(Boolean);
}
