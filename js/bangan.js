// Bảng ở sạp rau, sạp trái cây, quầy đồ ăn, nước, bắp rang và giỏ đi chợ trong balo. p là bảng (Panels), h là hàm tạo thẻ.
import { QUA, MON, GIO, demGio, muaQua, anQua, muaMon, duDo, loiNo } from './doan.js';

const vnd = n => Math.round(n).toLocaleString('vi-VN') + 'đ', TAB = { rau: 'Rau củ', trai: 'Trái cây', mon: 'Món nóng', nau: 'Nấu giùm', nuoc: 'Nước uống', bap: 'Bắp và nước' };
const hinh = (icon, k) => { const [d, c, , c2] = QUA[k].ve; return icon({ tron: 'quatron', dai: 'quadai', gai: 'quagai', la: 'rauxanh', cu: 'cucai' }[d], c, '#17121b', c2); }, tl = (loai, m) => loai === 'nuoc' || m === MON.bap.ngot ? 'lynuoc' : loai === 'bap' ? 'bap' : 'tocom';
const the = (h, tile, ten, phu, em, on, no) => h('button', { class: 'card', 'aria-pressed': String(!!on[0]), on: on[1] }, h('span', { class: 'tile' }, tile), h('b', {}, ten), h('small', {}, phu), h('em', { class: no ? 'no' : '' }, em));
export const LAQUAY = ['rau', 'trai', 'an', 'nuoc', 'bap'];
export function quayAn(p, h, foot, icon, slots) {
  const s = p.c.save, t = p.tab, out = [p.tabs(slots.map(k => [k, TAB[k]]))], S = p.sel, chon = k => () => { p.sel = S === k ? null : k; p.note = ''; p.draw(); };
  if (t === 'rau' || t === 'trai') {
    const L = Object.keys(QUA).filter(k => !!QUA[k].an === (t === 'trai')); out.push(h('h3', {}, 'Giỏ đi chợ', h('em', {}, `${demGio(s)}/${GIO} món`)), h('div', { class: 'list' }, L.map(k => the(h, hinh(icon, k), QUA[k].ten, s.cho[k] ? `Trong giỏ có ${s.cho[k]}` : t === 'trai' ? 'Ăn liền được' : 'Để nấu', vnd(QUA[k].gia), [S === k, chon(k)], s.money < QUA[k].gia))), h('p', {}, t === 'trai' ? 'Trái cây để trong giỏ, mở balo là ăn được.' : 'Mua rau củ rồi mang qua Bếp Cái Bè, thẻ Nấu giùm, để có món ngon hơn đồ nấu sẵn.'));
    if (QUA[S]) foot.push(h('div', { class: 'acts' }, s.cho[S] && QUA[S].an ? h('button', { class: 'alt', on: () => { p.c.an(anQua(s, S)); p.after('', S); } }, 'Ăn một trái') : h('button', { class: 'alt', on: () => p.after(muaQua(s, S, 3), S) }, 'Mua 3, ' + vnd(QUA[S].gia * 3)), h('button', { class: 'gold', on: () => p.after(muaQua(s, S), S) }, 'Mua 1, ' + vnd(QUA[S].gia)))); return out;
  }
  out.push(h('div', { class: 'list mot' }, Object.entries(MON[t]).map(([k, m]) => the(h, icon(tl(t, m), m.c), m.ten, (m.can ? 'Cần ' + Object.keys(m.can).map(q => QUA[q].ten.toLowerCase() + (s.cho[q] ? ' ✓' : '')).join(', ') : m.ghi) + '. Ăn xong ' + loiNo(m) + '.', (m.can ? 'Công ' : '') + vnd(m.gia), [S === k, chon(k)], s.money < m.gia || !duDo(s, m)))));
  out.push(h('p', {}, t === 'nau' ? 'Dấu ✓ là món bạn đã có trong giỏ. Còn thiếu thì mua ở hai sạp bên cạnh.' : 'Mỗi lúc chỉ có một món phát huy tác dụng, món mạnh hơn được giữ lại.'));
  const m = MON[t][S]; if (m) foot.push(h('div', { class: 'acts' }, h('button', { class: 'gold', disabled: !duDo(s, m), on: () => { const [e, r] = muaMon(s, t, S); if (r) p.c.an(r); p.after(e, S); } }, m.can ? duDo(s, m) ? 'Nấu và ăn, ' + vnd(m.gia) : 'Chưa đủ nguyên liệu' : (t === 'nuoc' || m === MON.bap.ngot ? 'Mua và uống, ' : 'Mua và ăn, ') + vnd(m.gia)))); return out;
}
export function gioCho(p, h, icon) { // giỏ đi chợ trong balo
  const s = p.c.save, K = Object.keys(s.cho); if (!K.length) return [];
  return [h('h3', {}, 'Giỏ đi chợ', h('em', {}, `${demGio(s)}/${GIO} món`)), h('div', { class: 'grid' }, K.map(k => h('button', { class: 'cell', 'aria-label': (QUA[k].an ? 'Ăn ' : '') + QUA[k].ten, disabled: !QUA[k].an, on: () => { p.c.an(anQua(s, k)); p.after(''); } }, hinh(icon, k), h('small', {}, `${QUA[k].ten.split(' ').slice(0, 2).join(' ')} ${s.cho[k]}`)))), h('p', {}, 'Bấm trái cây để ăn. Rau củ mang qua Bếp Cái Bè trong VUI! nhờ nấu giùm.')];
}
