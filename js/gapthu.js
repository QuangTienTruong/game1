// Máy gắp thú bông trong khu vui chơi: càng gắp chạy qua lại, canh đúng lúc rồi bấm.
const $ = id => document.getElementById(id), GIA = 10000, MAU = ['#c98a5a', '#f0a8c4', '#8fc4e8', '#f7f0e0'];
export class GapThu {
  // c: { save, store, snd, say, them(màu) → '' hoặc lý do, dong() }
  constructor(c) { this.c = c; this.on = false; }
  mo() {
    this.on = true; this.st = 'cho'; this.x = 60; this.y = 22; this.v = 62; this.giu = null; this.xep(); const el = $('cb'), b = (t, k, f) => { const e = document.createElement('button'); e.textContent = t; e.className = k; e.onclick = f; return e; };
    const H = document.createElement('h2'), s = document.createElement('span'), a = document.createElement('div'); H.className = 'px'; s.textContent = 'Gắp thú bông'; H.append(s, b('Đóng', '', () => this.dong())); this.cv = document.createElement('canvas'); this.cv.width = 220; this.cv.height = 130; this.cv.className = 'gap'; this.p = document.createElement('p'); this.p.className = 'ghi'; this.p.setAttribute('role', 'status'); a.className = 'acts'; this.nut = b('', 'gold', () => this.bam()); a.append(this.nut); el.className = 'hud nho'; el.replaceChildren(H, this.cv, this.p, a); el.hidden = false; this.chu('Mỗi lượt ' + GIA.toLocaleString('vi-VN') + 'đ. Canh càng ngay giữa con gấu rồi bấm Thả.'); this.ve();
  }
  xep() { this.L = []; for (let i = 0; i < 6; i++) this.L.push({ x: 62 + i * 27 + Math.random() * 8 - 4, y: 101 - (i % 2) * 5, c: Math.floor(Math.random() * 4) }); }
  chu(t) { this.p.textContent = t; this.nut.textContent = this.st === 'chay' ? 'Thả' : this.st === 'cho' ? 'Chơi ' + GIA / 1000 + 'k' : 'Đang gắp…'; this.nut.disabled = this.st !== 'chay' && this.st !== 'cho'; }
  dong() { this.on = false; $('cb').hidden = true; }
  bam() {
    const s = this.c.save; if (this.st === 'cho') { if (s.money < GIA) { this.c.snd.bad(); return this.chu('Chưa đủ tiền chơi một lượt.'); } s.money -= GIA; this.c.store(); this.c.snd.card(); this.st = 'chay'; this.y = 22; if (this.L.length < 4) this.xep(); this.chu('Canh cho đúng rồi bấm Thả'); }
    else if (this.st === 'chay') { this.st = 'xuong'; this.c.snd.whoosh(); this.chu(''); }
  }
  tick(dt) {
    if (!this.on) return; if (this.st === 'chay') { this.x += this.v * dt; if (this.x > 205) { this.x = 205; this.v = -Math.abs(this.v); } if (this.x < 55) { this.x = 55; this.v = Math.abs(this.v); } }
    else if (this.st === 'xuong') { if ((this.y += 75 * dt) >= 84) { this.y = 84; this.st = 'len'; const g = this.L.map(o => ({ o, d: Math.abs(o.x - this.x) })).sort((a, b) => a.d - b.d)[0]; this.giu = null; if (g && g.d < 12) { this.giu = g.o; this.roi = g.d < 5 ? 0 : Math.random() < (g.d - 4) / 9 ? 30 + Math.random() * 30 : 0; this.c.snd.card(); } } }
    else if (this.st === 'len') { this.y -= 60 * dt; if (this.giu) { this.giu.x = this.x; this.giu.y = this.y + 17; if (this.roi && this.y < 84 - this.roi) { const o = this.giu; this.giu = null; o.roi = true; this.c.snd.bad(); } } if (this.y <= 22) { this.y = 22; this.st = 've'; } }
    else if (this.st === 've') { this.x -= 90 * dt; if (this.giu) this.giu.x = this.x; if (this.x <= 24) { this.st = 'cho'; if (this.giu) { const o = this.giu; this.L = this.L.filter(q => q !== o); this.giu = null; const e = this.c.them(o.c); this.c.snd.good(); this.chu(e || 'Gắp được rồi! Gấu bông nằm trong balo, mở balo để cầm trên tay.'); } else this.chu('Hụt rồi, thử lại nha!'); this.x = 60; } }
    for (const o of this.L) if (o.roi && (o.y += 120 * dt) > 99) { o.y = 99; o.roi = false; } this.ve();
  }
  ve() {
    const c = this.cv.getContext('2d'), r = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), w, h); }, K = '#17121b'; r(0, 0, 220, 130, '#3a2f5c'); for (let i = 0; i < 9; i++) r(i * 26, 0, 13, 112, '#43376a'); r(0, 0, 220, 8, '#e76a9c'); r(0, 8, 220, 2, '#ffe27a'); r(0, 112, 220, 18, '#e76a9c'); r(0, 110, 220, 2, '#ffe27a'); r(6, 78, 38, 34, K); r(8, 80, 34, 32, '#221a30'); r(44, 74, 3, 38, '#ffe27a'); for (let i = 0; i < 20; i++) r(50 + i * 9 % 168, 104 + i % 3 * 2, 7, 5, ['#f7f5ee', '#cfe8f4'][i % 2]);
    for (const o of this.L) { const x = o.x, y = o.y, m = MAU[o.c]; r(x - 9, y - 9, 18, 20, K); r(x - 11, y - 19, 6, 6, K); r(x + 5, y - 19, 6, 6, K); r(x - 10, y - 17, 20, 14, K); r(x - 8, y - 5, 16, 14, m); r(x - 10, y - 18, 4, 4, m); r(x + 6, y - 18, 4, 4, m); r(x - 9, y - 16, 18, 12, m); r(x - 5, y - 12, 2, 2, K); r(x + 3, y - 12, 2, 2, K); r(x - 2, y - 10, 4, 3, '#fdf3da'); r(x - 4, y - 2, 8, 7, '#fdf3da'); }
    const x = this.x, y = this.y, mo = this.st === 'len' || this.st === 've' ? 4 : 9; r(x - 9, 10, 18, 5, '#8a8f94'); r(x - 1, 14, 2, y - 14, '#c9ced4'); r(x - 7, y - 3, 14, 6, K); r(x - 6, y - 2, 12, 4, '#dfe3e8'); for (const e of [-1, 1]) { r(x + e * mo - 1, y + 2, 3, 9, '#c9ced4'); r(x + e * (mo - 3) - 1, y + 10, 3, 3, '#dfe3e8'); } if (this.st === 'chay') for (let i = y + 16; i < 104; i += 6) r(x, i, 1, 3, '#ffe27a');
  }
}
