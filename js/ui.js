// Bảng balo, nhân vật, cửa hàng. Nhận mọi thứ của game qua ctx, không tự đổi thế giới bên ngoài.
import { SLOTS, SLOT, ITEMS, SHOPS, SALON, stock, salonCost, cap, used, wear, takeOff, buy, sell, resale, style, offersOf, walkSpeed, tipRate, level, stars, MAXPT } from './gear.js';
import { JOBS, ACCS } from './actors.js';
import { tiemCau, vuaCa, gioCa } from './bangca.js';
import { quayAn, gioCho, LAQUAY } from './bangan.js';

const $ = id => document.getElementById(id), vnd = n => Math.round(n).toLocaleString('vi-VN') + 'đ';
const clock = h => String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0');
function h(tag, a = {}, ...kids) { const e = document.createElement(tag); for (const k in a) if (k === 'on') e.onclick = a.on; else if (k === 'style') e.style.cssText = a.style; else if (a[k] !== undefined && a[k] !== false) e.setAttribute(k, a[k] === true ? '' : a[k]); e.append(...kids.flat().filter(x => x !== null && x !== undefined && x !== false)); return e; }

/* ---------- biểu tượng pixel 12x12: # viền, x màu chính, o sáng, d tối, w trắng ---------- */
const ART = {
  thuyen: '....#.....|....#xx...|....#xxx..|.#######..|.#wxwxw#..|.#######..|#########.|#xxxxxxxx#|.#dddddd#.|x.xx.xx.xx',
  bus: '..........|.########.|#xxxxxxxx#|#xwwxxwwx#|#xwwxxwwx#|#xxxxxxxx#|#oxxxxxxo#|##########|.##....##.|..........',
  xoay: '..........|.xxx..xxx.|.x......x.|.x......x.|..........|..........|.x......x.|.x......x.|.xxx..xxx.|..........',
  quest: '...####...|.###ww###.|.#wwwwww#.|.#wx.xxw#.|.#wwwwww#.|.#wx.xxw#.|.#wwwwww#.|.#wx.xxw#.|.#wwwwww#.|.########.',
  bag: '...####...|..#....#..|.########.|#xxoooxxx#|#xxxxxxxx#|#x######x#|#x#dwwd#x#|#x#dddd#x#|#x######x#|.########.',
  me: '...####...|..#dddd#..|..#dwwd#..|..#wwww#..|...####...|.########.|#xxxxxxxx#|#x#xooxx#x|#x#xxxxx#x|#w#xxxxx#w',
  aodai: '..##..##..|.#xx##xx#.|#xxxxoxxx#|#x#xxxx#x#|#w#xoxx#w#|..#xxxx#..|..#xoxx#..|.#xxxxox#.|.#xoxxxx#.|.########.',
  khan: '..........|..######..|.#oxxxxo#.|#xddddddx#|#oxxxxxxo#|#x######x#|##......##|#........#|..........|..........',
  man: '..######..|.#oxxxxo#.|#oxddddxo#|#xdxxxxdx#|#xd####dx#|#x#....#x#|#x#....#x#|.#......#.|..........|..........',
  kieng: '..........|.#......#.|#x#....#x#|#x#....#x#|#x#....#x#|#ox#..#xo#|.#ox##xo#.|..#oxxo#..|...####...|..........',
  lixi: '..######..|.#xxxxxx#.|.#x#xx#x#.|.#xx##xx#.|.#xxooxx#.|.#xowwox#.|.#xxooxx#.|.#xxxxxx#.|.#oooooo#.|..######..',
  canh: '....x.....|.x.xox.x..|xoxxx.xox.|.x..#..x..|..#.#.#x..|x..##.#ox.|ox..##.x..|x....#....|....#.....|...#......',
  guoc: '..........|..........|...####...|..#xxxx#..|.#xx##xx#.|#xx#ww#xx#|#oooooooo#|#dddddddd#|##.####.##|..........',
  nonla: '..........|....##....|...#oo#...|..#oxxo#..|.#oxxxxo#.|#oxxxxxxo#|##########|.#......#.|..#....#..|...####...',
  top: '.##.##.##.|#xx####xx#|#xxxxxxxx#|#w#xxoo#w#|###xxxx###|..#xxxx#..|..#xxxx#..|..#xxxd#..|..#xddd#..|..######..',
  pants: '.########.|.#xxxxxx#.|.#xxxxxx#.|.#xxddxx#.|.#wx##xw#.|.#wx##xw#.|.#wx##xw#.|.#wx##xw#.|.#xd##dx#.|.####.###.',
  shoes: '..........|..........|.####.....|.#xx#.....|.#xxx##...|.#xwxxx##.|.#xxwxxxx#|.#xxxxxxd#|.#oooooooo|.########.',
  hat: '..........|...####...|..#xooo#..|.#xxoxxx#.|.#xxxxxx#.|.#wwwwww#.|.#########|.#ddddddd#|..########|..........',
  helmet: '...####...|..#xxoo#..|.#xxxooo#.|#xxxxxxoo#|#xxxxxxxx#|#wwwwwwww#|##########|.#......#.|..#....#..|...####...',
  phone: '..######..|..#xxxx#..|..#oooo#..|..#ooow#..|..#oowo#..|..#owoo#..|..#oooo#..|..#xxxx#..|..#xwwx#..|..######..',
  eyes: '..........|..........|#........#|##########|#xox##xox#|#xxx##xxx#|#xxx##xxx#|.###..###.|..........|..........',
  face: '..........|#........#|.########.|.#xxoooo#.|.#dddddd#.|.#xxxxxx#.|.#dddddd#.|..#xxxx#..|...####...|..........',
  neck: '.#......#.|.x......x.|.#......#.|.x......x.|..#....#..|..x....x..|...#..#...|...####...|...#xx#...|...####...',
  hands: '...####...|...#xx#...|..######..|.#xxxxxx#.|.#xw#wwx#.|.#xw##wx#.|.#xwwwwx#.|..######..|...#xx#...|...####...',
  box: '..........|.########.|#oooxxooo#|##########|#xxxwwxxx#|#xxxwwxxx#|#xxxxxxxx#|#xddxxxxx#|#xxxxxxxx#|##########',
  hair: '..........|#.#.#.#.##|#x#x#x#xx#|#x#x#x#xx#|#x#x#x#xx#|#xxxxxxxx#|#xooooxxx#|##########|..........|..........',
  chat: '..........|.########.|#wwwwwwww#|#wxxwxxww#|#wwwwwwww#|#wxxxxwww#|#wwwwwwww#|.###ww###.|...#w#....|...##.....',
  xe: '..........|......##..|.....#xx#.|..####x#..|.#xxxxxx#.|#oxxxxxxx#|##xx##xx##|#w#..##w#.|.#....#..#|..........',
  nho: '..##..##..|.#ww##ww#.|.#ww##ww#.|..##xx##..|.#xxxxxx#.|#xxxxxxxx#|#w#xxxx#w#|..#xxxx#..|.##########|.#dddddddd',
  tay: '.##....##.|#oo#..#xx#|#oo#..#xx#|.##....##.|#oo#..#xx#|#ooo##xxx#|#oo#ww#xx#|#oo#..#xx#|#dd#..#dd#|.##....##.',
  ban: '...####...|..#x#x##..|.##x#x#x#.|#x#x#x#x#.|#x#xxxxx#.|#xxxxxxx#.|.#xxxxxx#.|..#xxxxx#.|..#dddd#..|...####...',
  tim: '..........|.###..###.|#xox##xxx#|#oxxxxxxx#|#xxxxxxxx#|.#xxxxxx#.|..#xxxx#..|...#xx#...|....##....|..........',
  moi: '..........|..........|..##..##..|.#xx##xx#.|#xxoxxoxx#|##########|#xxoooxxx#|.#xxxxxx#.|..######..|..........',
  dam: '..........|..######..|.#xoxoxx#.|.#xoxoxx#.|##xoxoxx#.|#xxxxxxxx#|#xxxxxxxx#|.#xxxxxx#.|..#wwww#..|..######..',
  caro: '##########|#x#xw#ww#w|##x#ww#ww#|#x#xw#ww#w|#ww#wooo#w|##w#wo#o##|#w#wwooo#w|##ww#ww#w#|#w#ww#ww#w|##########',
  bai: '..######..|.#wwwwww#.|.#wxwwww#.|.#wwwwww#.|.#wwxxww#.|.#wxxxxw#.|.#wwxxww#.|.#wwwwxw#.|.#wwwwww#.|..######..',
  zoom: '..####....|.#wwww#...|#wwxxww#..|#wxxxxw#..|#wxxxxw#..|#wwxxww#..|.#wwww##..|..######..|......###.|.......##.',
  loa2: '..........|...##..x..|..#w#...x.|###w#.x.x.|#www#..xx.|#www#..xx.|###w#.x.x.|..#w#...x.|...##..x..|..........',
  loa1: '..........|...##.....|..#w#.....|###w#.x...|#www#..x..|#www#..x..|###w#.x...|..#w#.....|...##.....|..........',
  loa0: '..........|...##.....|..#w#.....|###w#x..x.|#www#.xx..|#www#.xx..|###w#x..x.|..#w#.....|...##.....|..........',
  can: '.........x|........x.|.......xw.|......x.w.|.....x..w.|....x...w.|..#x....w.|.#w#....w.|.##.....oo|#.......dd',
  moicau: '..........|...xx.....|..x..x..x.|..x..x.xx.|...xx.xx..|.########.|#wwwwwwww#|#wxxxxxxw#|#wwwwwwww#|.########.',
  dam: '..#....#..|..##..##..|..#xxxx#..|..#xoox#..|...#xx#...|..#xxxx#..|.#xoxxxx#.|.#xoxxxd#.|#xxoxxxdd#|##########',
  vay: '..........|..######..|..#dddd#..|.#xxxxxx#.|.#xdxxdx#.|#xxdxxdxx#|#xxdxxdxx#|#xdxxxxdx#|##########|..........',
  vest: '.##.##.##.|#x##ww##x#|#xx#ww#xx#|#xx#w##xx#|#xxx##xxx#|###xx#x###|..#xx#x#..|..#xxxx#..|..#xxxx#..|..######..',
  nobuoc: '..........|##......##|#x##..##x#|#xxx##xxx#|#xoxddxox#|#xxx##xxx#|#x##..##x#|##......##|..........|..........',
  vuongmien: '..........|#...##...#|##..##..##|#x#.xx.#x#|#xx#xx#xx#|#xxxxxxxx#|#xwxddxwx#|#xxxxxxxx#|##########|..........',
  beret: '..........|.....#....|..######..|.#xooxxx#.|#xoxxxxxx#|#xxxxxxxx#|.#xxxxxd#.|..######..|..........|..........',
  phot: '..........|...####...|..#xddx#..|..#xxxx#..|..#xxxx#..|..#wwww#..|##########|#xxoooxxx#|.########.|..........',
  caogot: '..........|.......##.|......#x#.|.....#xx#.|....#xxx#.|..##xxx##.|##xxxx#.#.|#xxxx#..#.|#####...#.|..........',
  botcao: '...#####..|...#xox#..|...#xox#..|...#xox#..|...#xox#..|...#xox#..|..#xxxx#..|.#xxxxx#..|#xxx##xx#.|####..###.',
  tuixach: '...####...|..#....#..|..#....#..|.########.|#xxxxxxxx#|#xoxwwxxx#|#xoxwwxxx#|#xxxxxxxx#|#dddddddd#|.########.',
  gau: '.##....##.|#xx####xx#|#xxxxxxxx#|.#x#xx#x#.|.#xxwwxx#.|..#x##x#..|.#xxxxxx#.|#x#xoox#x#|.#xxxxxx#.|.###..###.',
  quatron: '..........|....ee....|...#ee#...|..#xxxx#..|.#xoxxxx#.|.#oxxxxx#.|.#xxxxxd#.|.#xxxxdd#.|..#xddd#..|...####...',
  quadai: '.......ee.|......#ee.|....##xx#.|...#xoxx#.|..#xoxxx#.|.#xoxxxd#.|.#xxxxdd#.|.#xxxdd#..|..#ddd#...|...###....',
  quagai: '....ee....|..e.##.e..|.e#xxxx#e.|..#xoxxx#.|e#xoxexxd#|.#xxxxxxd#|e#xexxexd#|.#xxxxdd#.|..#xddd#e.|..e####...',
  rauxanh: '..##.##...|.#xx#xx##.|#xoxxoxxx#|#xxoxxoxd#|.#xxxxxd#.|..#xxxd#..|...#ee#...|...#ee#...|...#ee#...|....##....',
  cucai: '.......e.e|......eee.|.....#ee.e|....#xx#..|...#xoxx#.|..#xoxx#..|.#xoxd#...|.#xxd#....|#xd#......|##........',
  lynuoc: '.....#....|....#.....|.########.|.#wwwwww#.|..#xoxx#..|..#xoxx#..|..#xxxd#..|..#xxxd#..|..#xxdd#..|...####...',
  bap: '..w.ww.w..|.wwxwwxww.|.wxwwxwww.|.########.|.#xwxwxw#.|.#xwxwxw#.|..#wxwx#..|..#wxwx#..|..#wxwx#..|...####...',
  tocom: '...w..w...|....w..w..|...w..w...|..xxoxxx..|.xoxxxxox.|##########|#wwwwwwww#|.#wwwwww#.|..#wwww#..|...####...',
  star: '....##....|....##....|...#xx#...|####xx####|#xxxxxxxx#|.#xxxxxx#.|..#xxxx#..|..#x##x#..|.#x#..#x#.|.##....##.',
};
const mix = (c, t, k) => { const a = parseInt(c.slice(1), 16), b = parseInt(t.slice(1), 16), f = s => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k).toString(16).padStart(2, '0'); return '#' + f(16) + f(8) + f(0); };
export function icon(n, c = '#c8321f', edge = '#17121b', c2 = '#5f9a3c') { // e: màu phụ
  const P = { e: c2, '#': edge, x: c, o: mix(c, '#ffffff', .38), d: mix(c, '#000000', .3), w: '#fdf3da' }, s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 10 10'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('shape-rendering', 'crispEdges'); const paths = {};
  (ART[n] || ART.box).split('|').forEach((r, y) => [...r.slice(0, 10)].forEach((k, x) => { if (P[k]) paths[k] = (paths[k] || '') + `M${x} ${y}h1v1h-1z`; })); for (const k in paths) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', paths[k]); p.setAttribute('fill', P[k]); s.append(p); } return s;
}
const colorOf = x => ITEMS[x.id].colors[x.c] || ITEMS[x.id].colors[0], itemIcon = x => icon(ITEMS[x.id].ic, colorOf(x));

/* ---------- bảng ---------- */
export class Panels {
  constructor(ctx) { this.c = ctx; this.k = null; this.sel = null; this.note = ''; $('shx').onclick = () => this.close(); }
  get open() { return !!this.k; }
  show(k, a = {}) { this.k = k; this.a = a; this.sel = null; this.note = ''; this.try = null; this.tab = k === 'shop' ? (a.shop.tag === 'lamdep' ? SALON[0].k : SHOPS[a.shop.tag].slots[0]) : k === 'me' ? 'info' : ''; this.draft = { ...this.c.save.body }; $('sheet').hidden = false; this.c.opened(); this.draw(true); }
  close() { if (!this.k) return; this.k = null; $('sheet').hidden = true; this.c.closed(); }
  draw(top) {
    const s = this.c.save, b = $('shb'), y = b.scrollTop; $('sht').textContent = this.k === 'bag' ? 'Balo' : this.k === 'me' ? 'Nhân vật' : this.a.shop.name; $('shm').textContent = vnd(s.money);
    const foot = []; b.replaceChildren(...(this.k === 'bag' ? this.bag(foot) : this.k === 'me' ? this.me(foot) : this.a.shop.tag === 'cauca' ? tiemCau(this, h, foot, icon) : this.a.shop.tag === 'vuaca' ? vuaCa(this, h, foot) : LAQUAY.includes(this.a.shop.tag) ? quayAn(this, h, foot, icon, SHOPS[this.a.shop.tag].slots) : this.a.shop.tag === 'lamdep' ? this.salon(foot) : this.shop(foot))); $('shf').replaceChildren(...(this.note ? [h('p', { class: 'warn', role: 'status' }, this.note)] : []), ...foot); $('shf').hidden = !$('shf').childNodes.length; b.scrollTop = top ? 0 : y;
    let look = s; if (this.try) look = { ...s, eq: { ...s.eq, [ITEMS[this.try.id].slot]: this.try } }; if (this.k === 'shop' && this.a.shop.tag === 'lamdep') look = { ...s, body: this.draft }; if (this.k === 'shop' && this.a.shop.tag === 'cauca') look = { ...s, can: this.tab === 'can' && this.sel || s.can1 }; const slot = this.try && ITEMS[this.try.id].slot, spa = this.k === 'shop' && this.a.shop.tag === 'lamdep'; this.c.preview(look, { helmet: slot === 'helmet', face: spa, ink: spa && this.tab === 'ink' && this.draft.ink, close: spa && this.tab !== 'ink' || ['eyes', 'face', 'neck', 'helmet', 'hat'].includes(slot), back: slot === 'bag' || this.k === 'bag' && this.sel?.slot === 'bag' });
  }
  after(err, ok) { this.note = err || ''; if (err) this.c.snd.bad(); else { this.c.snd.good(); this.c.store(); if (ok) this.sel = ok === true ? null : ok; this.try = null; } this.draw(); }
  tabs(list) { return h('div', { class: 'tabs', role: 'tablist' }, list.map(([k, t]) => h('button', { role: 'tab', 'aria-selected': String(this.tab === k), on: () => { this.tab = k; this.sel = null; this.try = null; this.note = ''; this.draw(true); } }, t))); }

  /* balo: đồ đang mặc, ngăn chứa, phụ kiện nghề */
  bag(foot) {
    const s = this.c.save, C = cap(s), U = used(s), G = this.c.load(), S = this.sel, pickIt = v => () => { this.sel = v; this.note = ''; this.draw(); };
    const worn = SLOTS.map(([k, n]) => { const x = s.eq[k]; return h('button', { class: 'cell' + (x ? '' : ' none'), 'aria-pressed': String(!!S && S.slot === k), 'aria-label': n + (x ? ': ' + ITEMS[x.id].name : ': trống'), on: x ? pickIt({ slot: k }) : pickIt(null) }, x ? itemIcon(x) : icon(k, '#6b5c72', '#544659'), h('small', {}, x || !['top', 'pants', 'shoes', 'helmet'].includes(k) ? n : 'Đồ nghề')); });
    const items = s.inv.map((x, i) => { const z = ITEMS[x.id].size; return h('button', { class: 'cell', style: 'grid-column:span ' + z, 'aria-pressed': String(!!S && S.i === i), 'aria-label': ITEMS[x.id].name, on: pickIt({ i }) }, itemIcon(x), h('small', {}, SLOT[ITEMS[x.id].slot])); });
    for (let i = 0; i < G; i++) items.push(h('div', { class: 'cell goods' }, icon('box', '#c9982a'), h('small', {}, 'Hàng'))); for (let i = U + G; i < C; i++) items.push(h('div', { class: 'cell empty' }));
    if (S) { const x = S.slot ? s.eq[S.slot] : s.inv[S.i]; if (x) { const it = ITEMS[x.id]; foot.push(this.info(x), h('div', { class: 'acts' }, S.slot ? h('button', { class: 'gold', on: () => this.after(takeOff(s, S.slot, G), true) }, 'Cởi ra') : h('button', { class: 'gold', on: () => this.after(wear(s, S.i, G), { slot: it.slot }) }, 'Mặc vào'))); } }
    return [h('h3', {}, 'Đang mặc'), h('div', { class: 'grid' }, worn), h('h3', {}, 'Trong balo', h('em', {}, `${U + G}/${C} chỗ`)), h('div', { class: 'bar' }, h('i', { style: `width:${Math.min(100, (U + G) / C * 100)}%;background:${U + G >= C ? '#e2452b' : '#5bb24a'}` })), h('div', { class: 'grid inv' }, items), s.inv.length ? null : h('p', {}, 'Chưa có đồ nào. Ghé tiệm quần áo hoặc tiệm phụ kiện để mua, mở bản đồ là thấy các tiệm.'),
      ...gioCho(this, h, icon), ...gioCa(this, h, icon), h('h3', {}, 'Phụ kiện theo nghề'), h('div', { class: 'row' }, [...new Set([...this.c.job().acc, 'mask', 'glasses', 'khan', 'satchel'])].map(a => h('button', { 'aria-pressed': String(s.acc.includes(a)), on: () => { s.acc = s.acc.includes(a) ? s.acc.filter(v => v !== a) : [...s.acc, a]; this.c.store(); this.draw(); } }, ACCS[a][0]))), h('p', {}, 'Phụ kiện nghề không chiếm chỗ. Kính, khẩu trang và khăn bạn mua sẽ thay cho đồ nghề.')].filter(Boolean);
  }
  info(x) { const it = ITEMS[x.id], q = [`Phong cách +${it.st}`, `chiếm ${it.size} chỗ`]; if (it.cap) q.push(`chứa ${it.cap} chỗ`); if (it.offers) q.push(`hiện ${it.offers} đơn cùng lúc`); if (it.speed) q.push(`đi bộ nhanh hơn ${Math.round(it.speed * 100)}%`); return h('div', { class: 'inf' }, h('span', { class: 'tile' }, itemIcon(x)), h('div', {}, h('b', {}, it.name), h('small', {}, it.brand + '. ' + q.join(', ')))); }

  /* nhân vật: chỉ số, nghề, án tích */
  me() {
    const s = this.c.save, L = level(s), J = this.c.job(), st = stars(s), row = (a, b) => h('div', { class: 'kv' }, h('span', {}, a), h('b', {}, b)), out = [this.tabs([['info', 'Thông tin'], ['job', 'Nghề nghiệp'], ['rec', 'Án tích' + (s.rec.length ? ` (${s.rec.length})` : '')]])];
    if (this.tab === 'info') {
      const inp = h('input', { id: 'nick', maxlength: 16, placeholder: 'Đặt tên cho nhân vật', value: s.nick, 'aria-label': 'Tên nhân vật', autocomplete: 'off' }); inp.oninput = () => { s.nick = inp.value.trim(); this.c.store(); };
      out.push(inp, h('h3', {}, `Cấp ${L.l}: ${L.rank}`, h('em', {}, `còn ${L.need} điểm lên cấp`)), h('div', { class: 'bar' }, h('i', { style: `width:${L.k * 100}%;background:#ffd24a` })),
        h('div', { class: 'big' }, h('div', {}, h('b', {}, st.toFixed(1)), h('small', {}, 'Uy tín trên 5')), h('div', {}, h('b', {}, style(s)), h('small', {}, 'Phong cách')), h('div', {}, h('b', {}, `${s.pt}/${MAXPT}`), h('small', {}, 'Điểm bằng lái'))),
        row('Nghề nghiệp', J.name), row('Tiền đang có', vnd(s.money)), row('Tổng thu nhập', vnd(s.earned)), row('Đơn đã xong', s.done), row('Đúng hẹn', s.done ? Math.round((s.done - s.late) / s.done * 100) + '%' : 'Chưa có đơn'), row('Cá đã câu', Object.values(s.soCa).reduce((a, b) => a + b[0], 0) + ' con'), row('Đường đã chạy', (s.km / 1000).toFixed(1).replace('.', ',') + ' km'), row('Tiền boa', 'nhân ' + tipRate(s).toFixed(2).replace('.', ',')), row('Đơn hiện cùng lúc', offersOf(s)), row('Tốc độ đi bộ', Math.round(walkSpeed(s) * 100) + '%'), this.c.no?.() ? row('Vừa ăn ' + this.c.no().ten.toLowerCase(), 'còn ' + Math.ceil(this.c.no().t / 60) + ' phút') : null, row('Sức chứa balo', cap(s) + ' chỗ'), row('Ngày ở Mỹ Tho', 'Ngày ' + s.day),
        h('p', {}, 'Đồ mặc đẹp làm khách boa nhiều hơn. Mất điểm bằng lái thì tiền boa giảm.'));
    } else if (this.tab === 'job') {
      out.push(h('p', {}, this.c.busy() ? 'Bạn đang làm dở một đơn, xong đơn rồi mới đổi nghề được.' : 'Bấm để đổi nghề. Đồ đã mua, tiền và án tích giữ nguyên.'), h('div', { class: 'jobs' }, JOBS.map(j => h('button', { class: 'jb', style: 'border-left-color:' + j.colors[0], 'aria-pressed': String(j.id === s.job), disabled: this.c.busy() && j.id !== s.job, on: () => { if (j.id !== s.job) { this.c.setJob(j.id); this.c.snd.good(); this.draw(); } } }, h('b', {}, j.name), h('small', {}, j.desc)))), h('h3', {}, 'Màu trang phục nghề'), h('div', { class: 'row' }, J.colors.map((c, i) => h('button', { class: 'sw', style: 'background:' + c, 'aria-label': 'Màu ' + (i + 1), 'aria-pressed': String(s.color === c), on: () => { s.color = c; this.c.store(); this.draw(); } }))), s.eq.top || s.eq.pants ? h('p', {}, 'Bạn đang mặc đồ riêng. Cởi áo quần trong balo để thấy lại đồ nghề.') : null);
    } else {
      out.push(h('h3', {}, 'Điểm bằng lái', h('em', {}, `${s.pt}/${MAXPT}`)), h('div', { class: 'pts' }, Array.from({ length: MAXPT }, (_, i) => h('i', { class: i < s.pt ? 'on' : '' }))), h('p', {}, 'Cứ 3 đơn liền không vi phạm thì được cộng lại 1 điểm.'), row('Số lần vi phạm', s.rec.length), row('Tổng tiền phạt', vnd(s.fined)), h('h3', {}, 'Các lần vi phạm'));
      out.push(s.rec.length ? h('div', { class: 'rec' }, s.rec.map(r => h('div', {}, h('b', {}, r.why + (r.flee ? ', bỏ chạy' : '')), h('em', {}, '-' + vnd(r.fine)), h('small', {}, `Ngày ${r.day}, ${clock(r.h)}, ${r.street}. Trừ ${r.pt} điểm`)))) : h('p', { class: 'clean' }, 'Chưa vi phạm lần nào. Lý lịch sạch!'));
    }
    return out;
  }

  /* tiệm quần áo, phụ kiện */
  shop(foot) {
    const s = this.c.save, D = SHOPS[this.a.shop.tag], G = this.c.load(), out = [this.tabs([...D.slots.map(k => [k, SLOT[k]]), ['sell', 'Bán lại']])];
    if (this.tab === 'sell') {
      out.push(h('p', {}, s.inv.length ? 'Tiệm mua lại bằng 40% giá mới.' : 'Balo chưa có món nào để bán. Đồ đang mặc phải cởi ra trước.'), h('div', { class: 'list' }, s.inv.map((x, i) => h('button', { class: 'card', 'aria-pressed': String(this.sel?.i === i), on: () => { this.sel = { i }; this.draw(); } }, h('span', { class: 'tile' }, itemIcon(x)), h('b', {}, ITEMS[x.id].name), h('small', {}, ITEMS[x.id].brand), h('em', {}, '+' + vnd(resale(x)))))));
      const x = this.sel && s.inv[this.sel.i]; if (x) foot.push(h('div', { class: 'acts' }, h('button', { class: 'gold', on: () => { sell(s, this.sel.i); this.after('', true); } }, `Bán ${vnd(resale(x))}`))); return out;
    }
    const own = id => Object.values(s.eq).some(x => x.id === id) || s.inv.some(x => x.id === id);
    out.push(h('div', { class: 'list' }, stock(this.tab, D.kho).map(it => { const on = this.try?.id === it.id; return h('button', { class: 'card', 'aria-pressed': String(on), on: () => { if (!on) this.try = { id: it.id, c: 0 }; this.note = ''; this.draw(); } }, h('span', { class: 'tile' }, itemIcon(on ? this.try : { id: it.id, c: 0 })), h('b', {}, it.name), h('small', {}, it.brand + (own(it.id) ? ', đã có' : '')), h('em', { class: s.money < it.price ? 'no' : '' }, vnd(it.price))); })));
    if (this.try) { const it = ITEMS[this.try.id], x = { ...this.try }; foot.push(this.info(x), it.colors.length > 1 ? h('div', { class: 'row' }, it.colors.map((c, i) => h('button', { class: 'sw', style: 'background:' + c, 'aria-label': 'Màu ' + (i + 1), 'aria-pressed': String(x.c === i), on: () => { this.try = { ...x, c: i }; this.draw(); } }))) : '', h('div', { class: 'acts' }, h('button', { class: 'alt', on: () => this.after(buy(s, x.id, x.c, false, G)) }, 'Bỏ balo'), h('button', { class: 'gold', on: () => this.after(buy(s, x.id, x.c, true, G)) }, `Mua và mặc ${vnd(it.price)}`))); }
    else out.push(h('p', {}, 'Bấm một món để mặc thử. Kéo nhân vật để xoay.'));
    return out;
  }

  /* tiệm làm đẹp: thử thoải mái, trả tiền một lần */
  salon(foot) {
    const s = this.c.save, g = SALON.find(x => x.k === this.tab), cur = this.draft[g.k] || '', cost = salonCost(s.body, this.draft), out = [this.tabs(SALON.map(x => [x.k, x.name]))], set = v => () => { this.draft = { ...this.draft, [g.k]: v }; this.note = ''; this.draw(); };
    out.push(h('h3', {}, g.name, h('em', {}, vnd(g.price) + ' một lần đổi')), h('div', { class: g.sw ? 'row' : 'opts' }, g.list.map(o => g.sw ? h('button', { class: 'swl', 'aria-pressed': String(cur === o[0]), on: set(o[0]) }, h('i', { style: 'background:' + o[1] }), o[2]) : h('button', { 'aria-pressed': String(cur === o[0]), on: set(o[0]) }, o[1])))); if (g.note) out.push(h('p', {}, g.note)); out.push(h('p', {}, 'Trong tiệm, nhân vật tạm bỏ kính, khẩu trang để bạn xem cho rõ. Kéo nhân vật để xoay.'));
    foot.push(h('div', { class: 'acts' }, h('button', { class: 'alt', disabled: !cost, on: () => { this.draft = { ...s.body }; this.draw(); } }, 'Để như cũ'), h('button', { class: 'gold', disabled: !cost, on: () => { if (s.money < cost) return this.after('Chưa đủ tiền, còn thiếu ' + vnd(cost - s.money)); s.money -= cost; s.body = { ...this.draft }; this.after(''); } }, cost ? `Làm luôn ${vnd(cost)}` : 'Chọn kiểu để thử'))); return out;
  }
}
