import { albumGroups } from './album-data.js';
export function createAlbum({ getLanguage = () => 'en', returnFocus } = {}) {
  const pages = albumGroups.flatMap(group => group.photos.map((photo, i) => ({ group, photo, startsGroup: i === 0 })));
  const dialog = document.createElement('dialog');
  dialog.className = 'studio-album';
  dialog.setAttribute('aria-labelledby', 'studio-album-title');
  dialog.innerHTML = `<article class="studio-album-sheet">
    <header class="studio-album-top"><h2 id="studio-album-title"></h2><button type="button" class="studio-album-close" autofocus><span aria-hidden="true">×</span></button></header>
    <figure class="studio-album-page">
      <figcaption class="studio-album-caption"><time></time><b></b></figcaption>
      <div class="studio-album-frame"><img draggable="false"></div>
    </figure>
    <nav class="studio-album-nav"><button type="button" class="studio-album-prev"><span aria-hidden="true">←</span><b></b></button><span class="studio-album-count" role="status" aria-live="polite" aria-atomic="true"></span><button type="button" class="studio-album-next"><b></b><span aria-hidden="true">→</span></button></nav>
  </article>`;
  document.body.append(dialog);
  const find = s => dialog.querySelector(s);
  const heading = find('h2'), close = find('.studio-album-close'), page = find('figure');
  const caption = find('figcaption'), date = find('time'), place = find('figcaption b'), image = find('img');
  const nav = find('nav'), prev = find('.studio-album-prev'), next = find('.studio-album-next'), count = find('.studio-album-count');
  let index = 0, opener, touch;
  const localized = (value, lang) => typeof value === 'string' ? value : (value?.[lang] || value?.en || '');
  function render() {
    const zh = String(getLanguage()).toLowerCase().startsWith('zh'), lang = zh ? 'zh' : 'en';
    dialog.lang = lang;
    heading.textContent = zh ? '旅行相册' : 'Travel Album';
    close.setAttribute('aria-label', zh ? '关闭相册' : 'Close album');
    nav.setAttribute('aria-label', zh ? '相册翻页' : 'Album pages');
    prev.querySelector('b').textContent = zh ? '上一页' : 'Previous';
    next.querySelector('b').textContent = zh ? '下一页' : 'Next';
    const current = pages[index];
    if (!current) return;
    const { group, photo, startsGroup } = current;
    caption.hidden = !startsGroup;
    date.dateTime = group.date;
    date.textContent = new Intl.DateTimeFormat(zh ? 'zh-CN' : 'en-US', { year: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(group.date + '-01T00:00:00Z'));
    place.textContent = localized(group.place, lang);
    image.alt = localized(photo.alt, lang) || place.textContent;
    if (photo.width && photo.height) { image.width = photo.width; image.height = photo.height; }
    if (image.getAttribute('src') !== photo.src) image.src = photo.src;
    count.textContent = zh ? `第 ${index + 1} 页，共 ${pages.length} 页` : `${index + 1} of ${pages.length}`;
    prev.setAttribute('aria-disabled', String(index === 0));
    next.setAttribute('aria-disabled', String(index === pages.length - 1));
    const upcoming = pages[index + 1];
    if (upcoming && dialog.open) { const preload = new Image(); preload.src = upcoming.photo.src; }
  }
  function turn(amount) {
    const wanted = index + amount;
    if (wanted < 0 || wanted >= pages.length) return;
    index = wanted;
    render();
  }
  close.addEventListener('click', () => dialog.close());
  prev.addEventListener('click', () => turn(-1));
  next.addEventListener('click', () => turn(1));
  dialog.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); turn(e.key === 'ArrowLeft' ? -1 : 1); }
  });
  dialog.addEventListener('click', e => { if (e.target === dialog) {const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();} });
  dialog.addEventListener('close', () => {
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    if (!opener?.isConnected || document.activeElement !== opener) returnFocus?.();
  });
  page.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.pointerType === 'mouse') return;
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY };
    page.setPointerCapture?.(e.pointerId);
  });
  page.addEventListener('pointerup', e => {
    if (touch?.id !== e.pointerId) return;
    const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.35) turn(dx < 0 ? 1 : -1);
  });
  page.addEventListener('pointercancel', () => { touch = null; });
  return { open(source) {
    if (dialog.open || !pages.length) return false;
    opener = source instanceof HTMLElement ? source : document.activeElement;
    index = 0; render(); dialog.showModal(); close.focus({ preventScroll: true });
    return true;
  }, render };
}
