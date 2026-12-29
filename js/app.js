// Bản cài trên điện thoại: chơi được khi không có mạng, nút cài, báo bản mới, giữ màn hình sáng khi chơi.
const $ = id => document.getElementById(id), solo = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone === true;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
let ask = null, box = null;
const add = (txt, cls, f) => { const b = document.createElement('button'); b.id = 'sin'; b.textContent = txt; b.className = cls; b.onclick = f; $('sin')?.remove(); box.prepend(b); };
function help() {
  const L = ios ? ['Mở trang này bằng Safari.', 'Bấm nút Chia sẻ (ô vuông có mũi tên lên). Không thấy thì bấm dấu ba chấm trước.', 'Chọn Thêm vào MH chính, rồi bấm Thêm.', 'Mở game bằng biểu tượng Mỹ Tho City trên màn hình chính.'] : ['Mở trang này bằng Chrome.', 'Bấm dấu ba chấm ở góc trên bên phải.', 'Chọn Thêm vào màn hình chính hoặc Cài đặt ứng dụng.', 'Mở game bằng biểu tượng Mỹ Tho City.'];
  $('ino').replaceChildren(...L.map(t => Object.assign(document.createElement('li'), { textContent: t }))); $('inp').textContent = 'Cài xong thì chơi một mình không cần mạng. Chơi chung vẫn cần mạng.'; $('ins').hidden = false;
}
export function start(el) {
  box = el; $('inx').onclick = () => $('ins').hidden = true; if (!solo) add('Cài vào máy', '', async () => { if (!ask) return help(); ask.prompt(); const r = await ask.userChoice.catch(() => null); ask = null; if (r?.outcome === 'accepted') $('sin')?.remove(); });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; }); addEventListener('appinstalled', () => $('sin')?.remove()); if (!('serviceWorker' in navigator) || !isSecureContext) return;
  let touched = false; for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => { touched = true; }, { capture: true, once: true }); // chưa ai chạm vào thì tự lên bản mới, đang bấm dở thì chỉ hiện nút
  let had = !!navigator.serviceWorker.controller, go = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (go) location.reload(); had = true; });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => {
    const ready = () => { if (!r.waiting || !had) return; if (!touched) { go = true; return r.waiting.postMessage('doi'); } add('Cập nhật bản mới', 'new', () => { go = true; r.waiting?.postMessage('doi'); }); }; ready();
    r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') ready(); }); }); addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => { }); });
  }).catch(() => { }); navigator.storage?.persist?.().catch(() => { });
}
let lock = null; const hold = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch { } };
export function awake() { hold(); document.addEventListener('visibilitychange', () => { if (!document.hidden && (!lock || lock.released)) hold(); }); }
