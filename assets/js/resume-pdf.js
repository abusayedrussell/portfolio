/* The PDF tab of resume.html: draws the résumé PDF (dark or light, following the page theme) in the page's own design.
   Browsers' built-in viewers can't be styled (Firefox paints links yellow on hover), so PDF.js draws the pages here.
   Loaded only when the PDF tab is opened. If anything fails, open() throws and resume.html shows the browser's viewer instead.

   Library: assets/vendor/pdfjs, the "legacy" build of pdfjs-dist 6.5.438, renamed from .mjs to .js because some hosts
   send .mjs files with a type browsers refuse. Styles: assets/css/resume-pdf.css */
import * as pdfjs from '../vendor/pdfjs/pdf.min.js';
pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.js', import.meta.url).href;

const STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3]; // 1 = as wide as the tab
const MAX_PIXELS = 16e6; // per page; phones refuse larger canvases
const make = (tag, cls, attrs = {}) => { const n = document.createElement(tag); n.className = cls; Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); return n; };

export async function open(host, url) {
  const bar = make('div', 'pv-bar', { role: 'group', 'aria-label': 'PDF controls' });
  bar.innerHTML = `<span class="pv-at"></span><span class="pv-zoom">
    <button type="button" data-z="-1" aria-label="Zoom out">−</button>
    <button type="button" class="pv-fit" data-z="0" title="Fit to width"></button>
    <button type="button" data-z="1" aria-label="Zoom in">+</button></span>`;
  const wrap = make('div', 'pv-pages');
  let sheets = []; // the pages on screen
  const at = bar.querySelector('.pv-at'), [out, fit, more] = bar.querySelectorAll('button');

  const read = async (file) => {
    const pdf = await pdfjs.getDocument({ url: file, disableWorkerRendering: true }).promise;
    const pages = await Promise.all(Array.from({ length: pdf.numPages }, (_, i) => pdf.getPage(i + 1)));
    return pages.map((page, i) => {
      const view = page.getViewport({ scale: 1 });
      const box = make('div', 'pv-page', { role: 'region', 'aria-label': `Page ${i + 1} of ${pages.length}` });
      box.style.setProperty('--pt', view.width);
      box.style.setProperty('--ratio', `${view.width} / ${view.height}`);
      return { page, view, box, task: null, drawn: 0 };
    });
  };

  const addText = async ({ page, view, box }) => {
    const layer = make('div', 'pv-text');
    box.append(layer);
    await new pdfjs.TextLayer({ textContentSource: page.streamTextContent(), container: layer, viewport: view }).render();
    layer.style.width = layer.style.height = ''; // the page box sets the size
  };
  const addLinks = async ({ page, view, box }) => {
    for (const a of await page.getAnnotations()) {
      if (a.subtype !== 'Link' || !a.url) continue; // PDF.js fills .url only for safe addresses (http, mailto, tel)
      const [x1, y1] = view.convertToViewportPoint(a.rect[0], a.rect[1]), [x2, y2] = view.convertToViewportPoint(a.rect[2], a.rect[3]);
      const link = make('a', 'pv-link', { href: a.url, 'aria-label': a.url.replace(/^(https?:\/\/(www\.)?|mailto:|tel:)/, '').replace(/\/$/, '') });
      if (/^http/.test(a.url)) { link.target = '_blank'; link.rel = 'noopener'; }
      if (Math.abs(y2 - y1) < 15) link.classList.add('is-text'); // a line of text, not a button: the hover needs room around it
      const pc = (n, of) => `${(n / of) * 100}%`;
      Object.assign(link.style, { left: pc(Math.min(x1, x2), view.width), top: pc(Math.min(y1, y2), view.height), width: pc(Math.abs(x2 - x1), view.width), height: pc(Math.abs(y2 - y1), view.height) });
      box.append(link);
    }
  };

  /* the picture of a page: drawn again, sharp, after the size changes; the old one stays until the new one is ready */
  const draw = async (s, width) => {
    const dots = Math.min(width * (devicePixelRatio || 1), Math.sqrt((MAX_PIXELS * s.view.width) / s.view.height));
    if (Math.abs(dots - s.drawn) < 1) return;
    s.task?.cancel();
    const viewport = s.page.getViewport({ scale: dots / s.view.width });
    const canvas = make('canvas', '', { 'aria-hidden': 'true' });
    canvas.width = Math.round(viewport.width); canvas.height = Math.round(viewport.height);
    const task = s.task = s.page.render({ canvas, viewport });
    try { await task.promise; } catch (e) { if (e?.name === 'RenderingCancelledException') return; throw e; }
    if (s.task !== task) return;
    s.box.querySelector('canvas')?.remove();
    s.box.prepend(canvas);
    s.drawn = dots;
  };

  let zoom = 1, seen = 0, later;
  const size = (list = sheets) => {
    const width = Math.floor(seen * zoom);
    list.forEach((s) => s.box.style.setProperty('--w', width));
    fit.textContent = `${Math.round(zoom * 100)}%`;
    fit.setAttribute('aria-label', `Zoom ${fit.textContent}, fit to width`);
    out.disabled = zoom === STEPS[0]; more.disabled = zoom === STEPS.at(-1);
    return width;
  };
  const drawAll = (width, list = sheets) => Promise.all(list.map((s) => draw(s, width)));
  const redraw = () => { const width = size(); clearTimeout(later); later = setTimeout(() => drawAll(width).catch(console.error), 150); };

  // dir: 1 larger, -1 smaller, 0 fit. The spot in the middle of the screen stays where it is
  const setZoom = (dir) => {
    const next = dir ? STEPS[STEPS.indexOf(zoom) + dir] : 1;
    if (!next || next === zoom) return;
    const mid = innerHeight / 2, r = wrap.getBoundingClientRect();
    const y = (mid - r.top) / r.height, x = (wrap.scrollLeft + wrap.clientWidth / 2) / wrap.scrollWidth;
    zoom = next; redraw();
    const n = wrap.getBoundingClientRect();
    wrap.scrollLeft = x * wrap.scrollWidth - wrap.clientWidth / 2;
    if (y > 0 && r.top < 0) {
      const to = scrollY + n.top + y * n.height - mid;
      if (window.smoothLenis) { smoothLenis.resize(); smoothLenis.scrollTo(to, { immediate: true }); } else scrollTo(0, to);
    }
  };
  bar.addEventListener('click', (e) => { const b = e.target.closest('[data-z]'); if (b) setZoom(Number(b.dataset.z)); });

  const now = () => { const i = sheets.findIndex((s) => s.box.getBoundingClientRect().bottom > innerHeight / 2); return i < 0 ? sheets.length - 1 : i; };
  const count = () => { const t = `Page ${now() + 1} of ${sheets.length}`; if (at.textContent !== t) at.textContent = t; };
  const jump = (dir) => { const s = sheets[now() + dir]; if (s) window.smoothTo(s.box, 'start', { duration: 1 }); };
  addEventListener('scroll', () => { if (!host.hidden) count(); }, { passive: true });

  host.classList.add('own');
  host.append(bar, wrap);
  seen = wrap.clientWidth;

  // puts a file on screen. It is made ready out of sight first, so changing the file doesn't flash or lose your place
  const files = new Map(); // each file is read once
  let want;
  const show = async (file) => {
    if (file === want) return;
    const before = want;
    want = file;
    try {
      if (!files.has(file)) files.set(file, read(file).then(async (list) => { await Promise.all(list.map(async (s) => { await addText(s); await addLinks(s); })); return list; }));
      const list = await files.get(file);
      await drawAll(size(list), list);
      if (file !== want) return; // changed again meanwhile
      sheets = list;
      wrap.replaceChildren(...list.map((s) => s.box));
      redraw(); count(); // the size may have changed while it was getting ready
    } catch (e) {
      files.delete(file);
      if (file === want) want = before;
      throw e;
    }
  };
  try { await show(url); } catch (e) { bar.remove(); wrap.remove(); host.classList.remove('own'); throw e; }
  // hidden (Read tab): width 0, nothing to do
  new ResizeObserver(() => { const w = wrap.clientWidth; if (w && w !== seen) { seen = w; redraw(); } }).observe(wrap);
  return { zoom: setZoom, jump, show };
}
