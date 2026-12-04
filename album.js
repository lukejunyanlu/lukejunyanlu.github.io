import { albumGroups } from './album-data.js';
export function createAlbum({ getLanguage = () => 'en', returnFocus } = {}) {
  const pages = [...albumGroups].sort((a, b) => b.date.localeCompare(a.date)).flatMap(group => group.photos.map((photo, i) => ({ group, photo, startsGroup: i === 0 })));
  const dialog = document.createElement('dialog');
  dialog.className = 'studio-album';
  dialog.setAttribute('aria-labelledby', 'studio-album-title');
  dialog.innerHTML = `<article class="studio-album-sheet">
    <header class="studio-album-top"><h2 id="studio-album-title"></h2><button type="button" class="studio-album-close" autofocus><span aria-hidden="true">×</span></button></header>
    <div class="studio-album-spread">${['left','right'].map(side => `<figure class="studio-album-page studio-album-page--${side}">
      <figcaption class="studio-album-caption"><time></time><b></b></figcaption>
      <div class="studio-album-frame"><img draggable="false"></div>
      <span class="studio-album-folio" aria-hidden="true"></span>
    </figure>`).join('')}</div>
    <nav class="studio-album-nav"><button type="button" class="studio-album-prev"><span aria-hidden="true">←</span><b></b></button><span class="studio-album-count" role="status" aria-live="polite" aria-atomic="true"></span><button type="button" class="studio-album-next"><b></b><span aria-hidden="true">→</span></button></nav>
  </article>`;
  document.body.append(dialog);
  const find = s => dialog.querySelector(s);
  const heading = find('h2'), close = find('.studio-album-close'), spread = find('.studio-album-spread');
  const sheets = Array.from(spread.querySelectorAll('figure'), page => ({ page, caption:page.querySelector('figcaption'), date:page.querySelector('time'), place:page.querySelector('figcaption b'), image:page.querySelector('img'), folio:page.querySelector('.studio-album-folio') }));
  const nav = find('nav'), prev = find('.studio-album-prev'), next = find('.studio-album-next'), count = find('.studio-album-count');
  let index = 0, opener, touch, animation;
  const localized = (value, lang) => typeof value === 'string' ? value : (value?.[lang] || value?.en || '');
  function render() {
    const zh = String(getLanguage()).toLowerCase().startsWith('zh'), lang = zh ? 'zh' : 'en';
    dialog.lang = lang;
    heading.textContent = zh ? '旅行相册' : 'Travel Album';
    close.setAttribute('aria-label', zh ? '关闭相册' : 'Close album');
    nav.setAttribute('aria-label', zh ? '相册翻页' : 'Album pages');
    prev.querySelector('b').textContent = zh ? '上一页' : 'Previous';
    next.querySelector('b').textContent = zh ? '下一页' : 'Next';
    const formatter = new Intl.DateTimeFormat(zh ? 'zh-CN' : 'en-US', { year: 'numeric', month: 'long', timeZone: 'UTC' });
    sheets.forEach(({ page, caption, date, place, image, folio }, side) => {
      const number = index + side + 1;
      const current = pages[number - 1];
      page.classList.toggle('studio-album-page--blank', !current);
      if (!current) {
        caption.hidden = true; image.removeAttribute('src'); image.alt = ''; folio.textContent = '';
        return;
      }
      const { group, photo, startsGroup } = current;
      caption.hidden = !startsGroup;
      date.dateTime = group.date;
      date.textContent = formatter.format(new Date(group.date + '-01T00:00:00Z'));
      place.textContent = localized(group.place, lang);
      image.alt = localized(photo.alt, lang) || place.textContent;
      if (photo.width && photo.height) { image.width = photo.width; image.height = photo.height; }
      if (image.getAttribute('src') !== photo.src) image.src = photo.src;
      folio.textContent = number.toString().padStart(2, '0');
    });
    const end = Math.min(index + 2, pages.length);
    const range = end === index + 1 ? `${end}` : `${index + 1}–${end}`;
    count.textContent = zh ? `第 ${range} 页 / 共 ${pages.length} 页` : `${range} of ${pages.length}`;
    prev.setAttribute('aria-disabled', String(index === 0));
    next.setAttribute('aria-disabled', String(end === pages.length));
    if (dialog.open) for (const upcoming of pages.slice(index + 2, index + 4)) {
      const preload = new Image(); preload.src = upcoming.photo.src;
    }
  }
  function turn(amount) {
    const wanted = index + amount * 2;
    if (wanted < 0 || wanted >= pages.length) return;
    index = wanted;
    render();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      animation?.cancel();
      const leaf = sheets[amount > 0 ? 1 : 0].page;
      animation = leaf.animate([
        { transform:`perspective(1300px) rotateY(${amount * -14}deg)`, filter:'brightness(.91)' },
        { transform:'none', filter:'brightness(1)' },
      ], { duration:240, easing:'ease-out' });
    }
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
  spread.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.pointerType === 'mouse') return;
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY };
    spread.setPointerCapture?.(e.pointerId);
  });
  spread.addEventListener('pointerup', e => {
    if (touch?.id !== e.pointerId) return;
    const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.35) turn(dx < 0 ? 1 : -1);
  });
  spread.addEventListener('pointercancel', () => { touch = null; });
  return { open(source) {
    if (dialog.open || !pages.length) return false;
    opener = source instanceof HTMLElement ? source : document.activeElement;
    animation?.cancel(); index = 0; dialog.showModal(); render(); close.focus({ preventScroll: true });
    return true;
  }, render };
}
