// Quần áo, phụ kiện, làm đẹp, balo và hồ sơ nhân vật. Chỉ có dữ liệu và phép tính, không đụng tới màn hình,
// nên sau này máy chủ nhiều người chơi có thể dùng lại nguyên tệp này để kiểm tra giao dịch.

import { fixCa } from './ca.js';
export const SLOTS = [['top', 'Áo'], ['pants', 'Quần'], ['shoes', 'Giày'], ['hat', 'Nón'], ['helmet', 'Nón bảo hiểm'], ['bag', 'Balo'], ['phone', 'Điện thoại'], ['eyes', 'Kính'], ['face', 'Khẩu trang'], ['neck', 'Cổ'], ['hands', 'Tay']];
export const SLOT = { ...Object.fromEntries(SLOTS), tet: 'Đồ Tết' };
// hai nhãn thể thao hư cấu: Hai Sọc (sọc dọc tay áo, ống quần) và Sóng (dấu lượn sóng)
const HS = 'Hai Sọc', SG = 'Sóng', CB = 'Cô Ba', TT = 'Hàng Tết', L = '#f7f5ee', K = '#22222a';
const I = (id, slot, name, brand, price, st, colors, look, o = {}) => ({ id, slot, name, brand, price, st, colors, look, size: 1, ...o });
const lite = c => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * .3 + ((n >> 8) & 255) * .59 + (n & 255) * .11) > 150; }, ink = c => lite(c) ? K : L;
const LIST = [
  I('tet-gam', 'top', 'Áo dài gấm chữ thọ', TT, 260000, 12, ['#c4282f', '#1f4f9c', '#c98a1c', '#1f7f5a', '#6a3a8c', '#22222a'], c => ({ shirt: c, sleeve: true, aodai: true, gam: lite(c) ? '#8c2f1c' : '#f0c23c' })),
  I('tet-mai', 'top', 'Áo dài thêu hoa mai', TT, 240000, 12, ['#d8323a', '#f7f0e0', '#e79ab4', '#7fc4b0', '#f0b8a0', '#5a7fd0'], c => ({ shirt: c, sleeve: true, aodai: true, hoa: lite(c) ? '#e8a01c' : '#ffd83c' })),
  I('tet-de', 'top', 'Áo thun Đinh Mùi hình dê', TT, 70000, 6, ['#c4282f', '#f7f5ee', '#22222a', '#1f7f5a', '#e79ab4'], c => ({ shirt: c, collar: lite(c) ? '#c4282f' : '#ffd24a', mark: ['de', lite(c) ? '#c4282f' : '#ffd24a'] })),
  I('tet-khoac', 'top', 'Áo khoác may mắn', TT, 140000, 9, ['#c4282f', '#c98a1c', '#22222a'], c => ({ shirt: c, sleeve: true, stripes: '#ffd24a', zip: '#ffd24a', collar: c })),
  I('tet-baba', 'top', 'Áo bà ba lụa', TT, 95000, 8, ['#e8608a', '#c4282f', '#3f9a8a', '#8a5ab0', '#e0b030'], c => ({ shirt: c, sleeve: true, buttons: '#ffe9a8' })),
  I('tet-lua', 'pants', 'Quần lụa', TT, 80000, 6, ['#f7f3e6', '#22222a', '#c4282f', '#e8c45a'], c => ({ pants: c, lua: true })),
  I('tet-guoc', 'shoes', 'Guốc mộc quai nhung', TT, 60000, 5, ['#c4282f', '#22222a', '#c98a1c'], c => ({ shoes: c, flip: true })),
  I('tet-hai', 'shoes', 'Hài thêu', TT, 120000, 8, ['#c4282f', '#c98a1c', '#1f4f9c', '#f7f5ee'], c => ({ shoes: c, sole: '#ffd24a', smark: '#ffd24a' }), { size: 2, speed: .05 }),
  I('tet-khan', 'hat', 'Khăn đóng', TT, 90000, 8, ['#c4282f', '#1f4f9c', '#c98a1c', '#22222a', '#1f7f5a'], c => ({ khandong: c })),
  I('tet-man', 'hat', 'Mấn', TT, 90000, 8, ['#c4282f', '#ffd24a', '#f7f5ee', '#e79ab4', '#3f9a8a'], c => ({ man: c })),
  I('tet-kieng', 'neck', 'Kiềng vàng', 'Tiệm vàng', 350000, 12, ['#ffcf3c', '#dfe3e8'], c => ({ kieng: c })),
  I('tet-lixi', 'hands', 'Xấp bao lì xì', TT, 30000, 5, ['#d8261c'], () => ({ lixi: true })),
  I('tet-canh', 'hands', 'Cành hoa cầm tay', TT, 40000, 6, ['#ffcf2e', '#f08aa8'], c => ({ canh: c })),
  I('hs-khoac', 'top', 'Áo khoác nỉ sọc tay', HS, 120000, 8, ['#22222a', '#1f4f9c', '#c4282f', '#1f7f5a', '#f0b323', '#e79ab4'], c => ({ shirt: c, sleeve: true, stripes: ink(c), zip: ink(c), collar: c, mark: ['two', ink(c)] })),
  I('hs-thun', 'top', 'Áo thun sọc vai', HS, 60000, 4, ['#f7f5ee', '#22222a', '#c4282f', '#2b7fd0', '#7fd0b4'], c => ({ shirt: c, stripes: ink(c), mark: ['two', ink(c)] })),
  I('sg-hoodie', 'top', 'Áo hoodie Sóng', SG, 110000, 7, ['#8b8f98', '#22222a', '#2f7d4a', '#e8703a', '#6a5a9c', '#efe6d2'], c => ({ shirt: c, sleeve: true, hood: c, mark: ['wave', ink(c)] })),
  I('sg-chay', 'top', 'Áo chạy bộ', SG, 65000, 5, ['#e2452b', '#2fae4e', '#22222a', '#f0b323', '#4a9fc4', '#e76a9c'], c => ({ shirt: c, mark: ['wave', ink(c)], side: ink(c) })),
  I('cb-somi', 'top', 'Sơ mi hoa', CB, 50000, 5, ['#3fa8a0', '#d8558a', '#e0b030', '#4a8fd0'], c => ({ shirt: c, collar: c, buttons: L, dots: L })),
  I('cb-denim', 'top', 'Áo khoác jean', CB, 95000, 7, ['#4a6f9c', '#2f3f5c', '#8b8f98'], c => ({ shirt: c, sleeve: true, under: L, collar: c })),
  I('cb-baba', 'top', 'Áo bà ba', CB, 45000, 4, ['#6a4a7a', '#3f7a5a', '#b04a5a', '#f7f5ee', '#22222a'], c => ({ shirt: c, sleeve: true, buttons: '#e8d9a8' })),
  I('hs-quan', 'pants', 'Quần nỉ sọc ống', HS, 80000, 6, ['#22222a', '#1f4f9c', '#c4282f', '#1f7f5a', '#8b8f98'], c => ({ pants: c, pst: ink(c) })),
  I('sg-short', 'pants', 'Quần short chạy bộ', SG, 50000, 4, ['#22222a', '#e2452b', '#2b7fd0', '#8b8f98'], c => ({ pants: c, shorts: true, pst: ink(c) })),
  I('cb-jean', 'pants', 'Quần jean', CB, 65000, 4, ['#3b5a86', '#27304f', '#8aa4c4', '#22222a'], c => ({ pants: c })),
  I('sg-vay', 'pants', 'Váy tennis', SG, 60000, 5, ['#f7f5ee', '#22222a', '#e79ab4', '#4a8fd0'], c => ({ pants: c, shorts: true, skirt: c })),
  I('cb-kaki', 'pants', 'Quần kaki túi hộp', CB, 70000, 5, ['#b9a47a', '#5a6a4a', '#33343c'], c => ({ pants: c, pockets: true })),
  I('hs-giay', 'shoes', 'Giày đế bằng hai sọc', HS, 110000, 7, ['#f7f5ee', '#22222a', '#1f4f9c', '#1f7f5a'], c => ({ shoes: c, sole: '#e8dcc0', smark: ink(c) }), { size: 2, speed: .08 }),
  I('sg-giay', 'shoes', 'Giày chạy đệm khí', SG, 180000, 10, ['#e2452b', '#f7f5ee', '#22222a', '#7fd0b4', '#f0b323'], c => ({ shoes: c, sole: '#ffffff', smark: ink(c), fat: true }), { size: 2, speed: .18 }),
  I('cb-dep', 'shoes', 'Dép kẹp', CB, 15000, 1, ['#2b7fd0', '#c4282f', '#f0b323'], c => ({ shoes: c, flip: true })),
  I('cb-boot', 'shoes', 'Bốt da', CB, 130000, 7, ['#5a3828', '#22222a'], c => ({ shoes: c, sole: '#17171c', boot: true }), { size: 2, speed: .05 }),
  I('hs-luoitrai', 'hat', 'Nón lưỡi trai', HS, 45000, 4, ['#22222a', '#c4282f', '#1f4f9c', '#f7f5ee'], c => ({ cap: c, brim: c, band: ink(c) })),
  I('sg-tai', 'hat', 'Nón tai bèo', SG, 45000, 4, ['#d9c79a', '#22222a', '#7fd0b4', '#e79ab4'], c => ({ bucket: c })),
  I('cb-len', 'hat', 'Nón len', CB, 35000, 3, ['#c4282f', '#33343c', '#e0b030', '#4a8fd0'], c => ({ beanie: c })),
  I('cb-la', 'hat', 'Nón lá', CB, 20000, 3, ['#ecd9a0'], () => ({ non: true })),
  I('bh-nua', 'helmet', 'Nón bảo hiểm nửa đầu', 'Út Mười', 60000, 3, ['#f7f5ee', '#22222a', '#c4282f', '#2b7fd0', '#e7a0b8', '#5fae9c'], c => ({ helmet: c, stripe: null }), { size: 2 }),
  I('bh-soc', 'helmet', 'Nón bảo hiểm có sọc', 'Út Mười', 85000, 5, ['#22222a', '#c4282f', '#f0b323', '#1f7f5a'], c => ({ helmet: c, stripe: ink(c) }), { size: 2 }),
  I('bh-kinh', 'helmet', 'Nón bảo hiểm kính gió', 'Út Mười', 140000, 8, ['#22222a', '#f7f5ee', '#c4282f', '#6a5a9c'], c => ({ helmet: c, visor: true, stripe: null }), { size: 2 }),
  I('b1', 'bag', 'Túi rút', HS, 50000, 2, ['#22222a', '#c4282f', '#2b7fd0'], c => ({ bag: c, bagS: .8, bagM: ink(c) }), { size: 1, cap: 10 }),
  I('b2', 'bag', 'Balo đi phố', SG, 120000, 5, ['#2f6fc4', '#22222a', '#e76a9c', '#5fae9c'], c => ({ bag: c, bagS: 1, bagM: ink(c) }), { size: 2, cap: 16 }),
  I('b3', 'bag', 'Balo phượt', 'Miệt Vườn', 230000, 7, ['#5a7a3a', '#e8703a', '#33343c'], c => ({ bag: c, bagS: 1.25, bagM: '#f0c23c' }), { size: 3, cap: 24 }),
  I('b4', 'bag', 'Balo chở hàng khổng lồ', 'Miệt Vườn', 390000, 9, ['#c9982a', '#1f4f9c', '#7a3f2a'], c => ({ bag: c, bagS: 1.5, bagM: L, roll: '#6fae3f' }), { size: 4, cap: 36 }),
  I('dt1', 'phone', 'Điện thoại thông minh', 'Cửu Long', 150000, 4, ['#22222a', '#f7f5ee', '#2b7fd0'], c => ({ phone: c }), { offers: 4 }),
  I('dt2', 'phone', 'Điện thoại gập', 'Cửu Long', 340000, 10, ['#6a5a9c', '#e8c45a', '#22222a'], c => ({ phone: c, wide: true }), { offers: 5 }),
  I('k1', 'eyes', 'Kính râm', CB, 30000, 4, ['#22222a'], () => ({ glasses: 'dark' })),
  I('k2', 'eyes', 'Kính cận', CB, 35000, 2, ['#b9d4e4'], () => ({ glasses: true })),
  I('m1', 'face', 'Khẩu trang vải', CB, 10000, 1, ['#22222a', '#9fc4d8', '#e7c4d0', '#f0b323'], c => ({ mask: c })),
  I('c1', 'neck', 'Dây chuyền', 'Tiệm vàng', 160000, 9, ['#f0c23c', '#cdd2da'], c => ({ chain: c })),
  I('c2', 'neck', 'Khăn rằn', CB, 20000, 2, ['#26262c'], () => ({ khan: true })),
  I('t1', 'hands', 'Đồng hồ đeo tay', 'Tiệm vàng', 90000, 6, ['#f0c23c', '#cdd2da', '#22222a'], c => ({ watch: c })),
  I('t2', 'hands', 'Găng tay chạy xe', SG, 25000, 2, ['#22222a', '#c4282f', '#8b8f98'], c => ({ gloves: c })),
];
const HINH = { 'tet-gam': 'aodai', 'tet-mai': 'aodai', 'tet-khan': 'khan', 'tet-man': 'man', 'tet-kieng': 'kieng', 'tet-lixi': 'lixi', 'tet-canh': 'canh', 'tet-guoc': 'guoc', 'cb-dep': 'guoc', 'cb-la': 'nonla' }; for (const i of LIST) i.ic = HINH[i.id] || i.slot;
export const ITEMS = Object.fromEntries(LIST.map(i => [i.id, i]));
export const SHOPS = {
  quanao: { name: 'Quần áo', slots: ['tet', 'top', 'pants', 'shoes', 'hat'] },
  phukien: { name: 'Phụ kiện', slots: ['bag', 'phone', 'shoes', 'helmet', 'hat', 'eyes', 'face', 'neck', 'hands'] },
  lamdep: { name: 'Làm đẹp' }, cauca: { name: 'Tiệm câu', slots: ['can'] }, vuaca: { name: 'Vựa cá', slots: ['ca'] },
};
export const stock = slot => LIST.filter(i => slot === 'tet' ? i.id.startsWith('tet-') : i.slot === slot);

/* ---------- tiệm làm đẹp ---------- */
export const SALON = [
  { k: 'hs', name: 'Kiểu tóc', price: 40000, list: [['', 'Mặc định'], ['goc', 'Ngắn chải lệch'], ['short', 'Ngắn đen'], ['part', 'Mái dài'], ['under', 'Undercut'], ['bob', 'Bob ngang cằm'], ['long', 'Dài gợn sóng'], ['pony', 'Đuôi ngựa'], ['bun', 'Búi cao'], ['layer', 'Búi mái thưa']] },
  { k: 'hc', name: 'Màu tóc', price: 35000, sw: true, list: [['', '#1c1a24', 'Đen tự nhiên'], ['#5a3826', '#5a3826', 'Nâu'], ['#9a5a2a', '#9a5a2a', 'Nâu hạt dẻ'], ['#d9b45a', '#d9b45a', 'Vàng'], ['#c9ccd2', '#c9ccd2', 'Bạch kim'], ['#c4282f', '#c4282f', 'Đỏ'], ['#e76a9c', '#e76a9c', 'Hồng'], ['#3f7fd0', '#3f7fd0', 'Xanh dương'], ['#3fa878', '#3fa878', 'Xanh lá'], ['#7a5ab0', '#7a5ab0', 'Tím']] },
  { k: 'ink', name: 'Hình xăm', price: 90000, st: 6, note: 'Hình xăm tay hiện rõ khi mặc áo ngắn tay, xăm chân khi mặc quần short.', list: [['', 'Không xăm'], ['ca', 'Cá chép ở tay'], ['song', 'Sóng nước ở tay'], ['rong', 'Rồng kín hai tay'], ['sen', 'Hoa sen ở cổ'], ['day', 'Dây leo ở chân']] },
  { k: 'lip', name: 'Son môi', price: 15000, st: 1, sw: true, list: [['', '#b2523f', 'Không son'], ['#d8323a', '#d8323a', 'Đỏ'], ['#e8608a', '#e8608a', 'Hồng'], ['#a8323a', '#a8323a', 'Đỏ đất'], ['#e87a4a', '#e87a4a', 'Cam'], ['#7a2a4a', '#7a2a4a', 'Mận']] },
  { k: 'eye', name: 'Phấn mắt', price: 15000, st: 1, sw: true, list: [['', '#e3ae82', 'Không đánh'], ['#c76a9c', '#c76a9c', 'Hồng'], ['#8a5a3a', '#8a5a3a', 'Nâu'], ['#5a7fd0', '#5a7fd0', 'Xanh'], ['#8a4fb0', '#8a4fb0', 'Tím'], ['#e0b030', '#e0b030', 'Nhũ vàng']] },
  { k: 'blush', name: 'Má hồng', price: 10000, st: 1, sw: true, list: [['', '#e8907a', 'Tự nhiên'], ['#f0607a', '#f0607a', 'Hồng đậm'], ['#f08a4a', '#f08a4a', 'Cam đào']] },
  { k: 'beard', name: 'Râu', price: 10000, list: [['', 'Cạo sạch'], ['mus', 'Ria mép'], ['goat', 'Râu dê'], ['full', 'Râu quai nón']] },
];
export const salonCost = (a, b) => SALON.reduce((s, g) => s + ((a[g.k] || '') !== (b[g.k] || '') ? g.price : 0), 0);

/* ---------- balo và hồ sơ ---------- */
export const POCKET = 6, MAXPT = 12;
export function fixGear(p) { // bổ sung dữ liệu mới cho bản lưu cũ, bỏ món không còn bán
  fixCa(p);
  p.inv = (Array.isArray(p.inv) ? p.inv : []).filter(x => x && ITEMS[x.id]); p.eq = p.eq && typeof p.eq === 'object' ? p.eq : {}; for (const k in p.eq) if (!p.eq[k] || !ITEMS[p.eq[k].id]) delete p.eq[k];
  p.body = p.body && typeof p.body === 'object' ? p.body : {}; p.rec = Array.isArray(p.rec) ? p.rec : []; for (const k of ['xp', 'km', 'earned', 'fined', 'late']) p[k] = +p[k] || 0; p.day = p.day || 1; p.pt = Number.isFinite(p.pt) ? p.pt : MAXPT; p.nick = String(p.nick || '').slice(0, 16);
  if (!(p.gift >= 2)) { p.gift = 2; p.money = Math.max(0, +p.money || 0) + 1e7; } return p; // vốn mua sắm ban đầu; bản lưu cũ cũng được tặng một lần
}
export const cap = (p, eq = p.eq) => eq.bag ? ITEMS[eq.bag.id].cap : POCKET;
export const used = p => p.inv.reduce((s, x) => s + ITEMS[x.id].size, 0);
// mặc món thứ i trong balo, món đang mặc cùng chỗ quay lại balo. Trả về câu báo lỗi nếu không đủ chỗ
export function wear(p, i, load = 0) { const x = p.inv[i]; if (!x) return 'Không tìm thấy món này'; const s = ITEMS[x.id].slot, inv = p.inv.filter((_, j) => j !== i); if (p.eq[s]) inv.push(p.eq[s]); return commit(p, inv, { ...p.eq, [s]: x }, load); }
export function takeOff(p, s, load = 0) { if (!p.eq[s]) return ''; const eq = { ...p.eq }; delete eq[s]; return commit(p, [...p.inv, p.eq[s]], eq, load); }
function commit(p, inv, eq, load) { if (used({ inv }) + load > cap(p, eq)) return 'Balo không đủ chỗ'; p.inv = inv; p.eq = eq; return ''; }
export function buy(p, id, c, on, load = 0) {
  const it = ITEMS[id]; if (p.money < it.price) return 'Chưa đủ tiền, còn thiếu ' + (it.price - p.money).toLocaleString('vi-VN') + 'đ'; const x = { id, c }; let e;
  if (on) { const inv = [...p.inv]; if (p.eq[it.slot]) inv.push(p.eq[it.slot]); e = commit(p, inv, { ...p.eq, [it.slot]: x }, load); } else e = commit(p, [...p.inv, x], p.eq, load);
  if (!e) p.money -= it.price; return e;
}
export const resale = x => Math.round(ITEMS[x.id].price * .4 / 1000) * 1000;
export function sell(p, i) { const x = p.inv[i]; if (!x) return 0; p.inv.splice(i, 1); const v = resale(x); p.money += v; return v; }
export const style = p => Object.values(p.eq).reduce((s, x) => s + ITEMS[x.id].st, 0) + SALON.reduce((s, g) => s + (p.body[g.k] ? g.st || 3 : 0), 0);
export const offersOf = p => p.eq.phone ? ITEMS[p.eq.phone.id].offers : 3;
export const walkSpeed = p => 1 + (p.eq.shoes ? ITEMS[p.eq.shoes.id].speed || 0 : 0);
export const tipRate = p => (1 + Math.min(60, style(p)) / 100) * (.4 + .6 * p.pt / MAXPT);
const RANKS = [[1, 'Dân mới tới'], [3, 'Quen đường'], [6, 'Thổ địa'], [10, 'Dân chơi phố'], [15, 'Huyền thoại Mỹ Tho']];
export function level(p) { const l = Math.floor(Math.sqrt(p.xp / 25)) + 1, a = (l - 1) ** 2 * 25, b = l * l * 25; return { l, k: (p.xp - a) / (b - a), need: b - p.xp, rank: RANKS.filter(r => r[0] <= l).pop()[1] }; }
export const stars = p => Math.max(1, Math.min(5, 5 * (p.done - p.late + 4) / (p.done + 4) - (MAXPT - p.pt) * .12));
// án tích: ghi lỗi, trừ điểm bằng lái
const LOSS = { 'Vượt đèn đỏ': 3, 'Chạy ngược chiều': 2, 'Chạy xe trên vỉa hè': 2 };
export function convict(p, why, fine, street, hour, flee) { const pt = (LOSS[why] || 2) + (flee ? 2 : 0); p.pt = Math.max(0, p.pt - pt); p.fined += fine; p.rec.unshift({ why, fine, street, day: p.day, h: +hour.toFixed(2), flee: flee ? 1 : 0, pt }); p.rec.length = Math.min(p.rec.length, 60); p.clean = 0; return pt; }
// cứ 3 đơn liền không vi phạm thì được cộng lại 1 điểm
export function cleanJob(p) { p.clean = (p.clean || 0) + 1; if (p.clean % 3 === 0 && p.pt < MAXPT) { p.pt++; return true; } return false; }

/* ---------- gói dữ liệu ngoại hình, đủ để máy khác dựng lại nhân vật ---------- */
export const lookPacket = p => ({ job: p.job, color: p.color, sex: p.sex, skin: p.skin, acc: p.acc, model: p.model, paint: p.paint, eq: p.eq, body: p.body });
const HEX = /^#[0-9a-f]{6}$/i;
export function readPacket(o, jobs, models) { // dữ liệu từ máy khác: chỉ nhận giá trị hợp lệ
  const J = jobs.find(j => j.id === o?.job) || jobs[0], m = models.find(x => x.id === o?.model) || models[0], r = { job: J.id, color: HEX.test(o?.color) ? o.color : J.colors[0], sex: o?.sex === 'nam' ? 'nam' : 'nu', skin: [0, 1, 2].includes(o?.skin) ? o.skin : 0, acc: (Array.isArray(o?.acc) ? o.acc : []).filter(a => typeof a === 'string').slice(0, 8), model: m.id, paint: m.paints.includes(o?.paint) ? o.paint : m.paints[0], eq: {}, body: {} };
  for (const [s] of SLOTS) { const x = o?.eq?.[s], it = x && Object.hasOwn(ITEMS, x.id) && ITEMS[x.id]; if (it && it.slot === s) r.eq[s] = { id: x.id, c: it.colors[x.c] ? x.c : 0 }; }
  for (const g of SALON) if (g.list.some(l => l[0] === o?.body?.[g.k])) r.body[g.k] = o.body[g.k]; return r;
}
export function gearLook(p, slot) { const x = p.eq?.[slot], it = x && ITEMS[x.id]; return it ? it.look(it.colors[x.c] || it.colors[0]) : null; }
