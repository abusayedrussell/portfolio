/* Résumé editor.
   Edit any text, add / remove / move / hide sections and boxes, change the photo and links.
   Every change is saved in this browser (localStorage), so a refresh shows the edited résumé.
   Undo / redo, saved versions, export / import, and "Download resume.html" to publish the edits to the site.

   This file must load BEFORE the résumé's main script: it puts the saved version in place first,
   and the main script then builds the skill chips, timeline, durations and section menu from it. */
(() => {
  const KEY = 'resume-edit';
  const HIST = 'resume-edit-history';
  const OWNER = 'resume-owner';
  const BTN_HIDDEN = 'resume-edit-btn-hidden';
  const ls = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del: (k) => { try { localStorage.removeItem(k); } catch (e) {} },
  };
  const ss = {
    get: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} },
    del: (k) => { try { sessionStorage.removeItem(k); } catch (e) {} },
  };

  const paper = document.getElementById('read-view');
  const hero = paper && paper.querySelector('.hero');
  const doc = document.getElementById('doc');
  if (!hero || !doc) return;
  const ORIGINAL = { hero: hero.innerHTML, doc: doc.innerHTML };

  /* ---------- cleaning: nothing that can run code gets in, even from an imported file ---------- */
  const SAFE_URL = /^(https?:|mailto:|tel:|#|\.\/|[\w-]+\.(html|pdf)(#.*)?$|assets\/|data:image\/(png|jpeg|webp);base64,)/i;
  const clean = (html) => {
    const t = document.createElement('template');
    t.innerHTML = String(html);
    t.content.querySelectorAll('script, style, iframe, frame, object, embed, link, meta, base, form, input, textarea, select, dialog, template').forEach((n) => n.remove());
    t.content.querySelectorAll('*').forEach((el) => {
      [...el.attributes].forEach((a) => {
        const n = a.name.toLowerCase();
        if (n.startsWith('on') || n === 'srcdoc' || n === 'contenteditable' || n === 'style' && /url\(|expression/i.test(a.value)) el.removeAttribute(a.name);
        else if (['href', 'src', 'xlink:href', 'action', 'formaction', 'srcset'].includes(n) && !SAFE_URL.test(a.value.trim())) el.removeAttribute(a.name);
      });
    });
    return t.innerHTML;
  };

  const readSaved = () => {
    try {
      const d = JSON.parse(ls.get(KEY));
      return d && d.v === 1 && typeof d.hero === 'string' && typeof d.doc === 'string' ? d : null;
    } catch (e) { return null; }
  };

  /* ---------- 1. before the page builds itself: put the saved version in place ---------- */
  let saved = readSaved();
  // once the edits are published in resume.html itself, the browser copy isn't needed (and would hide later changes to the file)
  const bare = (h) => h.replace(/<!--[\s\S]*?-->/g, '').trim();
  if (saved && bare(ORIGINAL.hero) === bare(clean(saved.hero)) && bare(ORIGINAL.doc) === bare(clean(saved.doc))) { ls.del(KEY); saved = null; }
  if (saved) {
    hero.innerHTML = clean(saved.hero);
    doc.innerHTML = clean(saved.doc);
    document.documentElement.classList.add('edited');
  }

  // Editing is offered on your own computer (.test / localhost) and on any browser where you once opened resume.html?edit
  const params = new URLSearchParams(location.search);
  if (params.has('edit')) {
    // ?edit also brings the edit options back if they were hidden; it then leaves the address, so a refresh or a copied link doesn't repeat it
    if (params.get('edit') === '0') ls.del(OWNER); else { ls.set(OWNER, '1'); ls.del(BTN_HIDDEN); }
    params.delete('edit');
    try { history.replaceState(null, '', location.pathname + (params.size ? '?' + params : '') + location.hash); } catch (e) {}
  }
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$|\.(test|localhost)$/.test(location.hostname) || location.protocol === 'file:';
  const owner = local || ls.get(OWNER) === '1';

  /* ---------- small helpers ---------- */
  const $ = (id) => document.getElementById(id);
  const all = (sel, root = document) => [...root.querySelectorAll(sel)];
  const html = document.documentElement;
  const el = (tag, attrs = {}, inner = '') => { const n = document.createElement(tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); n.innerHTML = inner; return n; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (text) => { const t = $('toast'); if (!t) return; t.textContent = text; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2600); };
  const P = {
    eyeoff: 'M3 3l18 18M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.3 6.4A16.6 16.6 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 5-1.4M9.9 9.9a3 3 0 0 0 4.2 4.2',
    undo: 'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11', redo: 'M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
    plus: 'M12 5v14M5 12h14', up: 'M12 19V5M5 12l7-7 7 7', down: 'M12 5v14M19 12l-7 7-7-7', left: 'M19 12H5M12 19l-7-7 7-7', right: 'M5 12h14M12 5l7 7-7 7',
    copy: 'M8 8h12v12H8zM16 8V4H4v12h4', eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z',
    eyeOff: 'M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2',
    trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
    cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01', history: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2',
    pencil: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4', check: 'M5 12l5 5 9-10', wide: 'M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4', link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
    dots: 'M5 12h.01M12 12h.01M19 12h.01', reset: 'M4 4v6h6M20 20v-6h-6M5 15a7 7 0 0 0 12.5 2M19 9A7 7 0 0 0 6.5 7', file: 'M14 3H6v18h12V7zM14 3v4h4M9 13h6M9 17h6',
    upload: 'M12 16V4M7 9l5-5 5 5M4 20h16', down2: 'M12 4v12M7 11l5 5 5-5M4 20h16', section: 'M4 5h16M4 10h10M4 15h16M4 20h10', para: 'M4 7h16M4 12h16M4 17h10',
  };
  const ic = (d) => `<svg class="ed-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[d] || d}"/></svg>`;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const nowYM = () => new Date().toISOString().slice(0, 7);
  const fmtYM = (ym) => (ym === 'present' ? 'Present' : `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`);
  const isYM = (v) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
  const when = (t) => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  /* ---------- what can be edited, and the boxes that can be moved / copied / hidden / removed ---------- */
  const TEXT = ['.hero h1', '.hero .role', '.hero .status', '.contact .lt', 'section h2', 'section > p', '.stats b', '.stats span', 'ul.dots > li', 'dl.skills dt', '.ed-chip',
    '.job h3', '.job .org', '.project h3', '.project p', '.project .links a', '.edu b', '.edu span', '.edu time', '.info > p', '.foot span'].join(', ');
  const SINGLE = 'h1, h2, h3, dt, b, time, .role, .status, .org, .lt, .links a, .stats span, .edu span, .foot span, .ed-chip';
  const ITEMS = [
    { sel: '.ed-chip', name: 'Skill', inline: true, row: true },
    { sel: '.project .links a', name: 'Link', inline: true, row: true, link: true },
    { sel: '.contact > li', name: 'Contact link', inline: true, row: true, link: true },
    { sel: '.hero > img', name: 'Photo', inline: true, photo: true, fixed: true },
    { sel: '.hero .status', name: 'Badge', fixed: true },
    { sel: '.hero .role', name: 'Job title', fixed: true },
    { sel: '.hero-actions', name: 'Buttons', fixed: true },
    { sel: '.stats > div', name: 'Number', inline: true, row: true },
    { sel: 'ul.dots > li', name: 'Point' },
    { sel: 'dl.skills > div', name: 'Skill group' },
    { sel: '.job', name: 'Job', dates: true },
    { sel: '.project', name: 'Box', inline: true, wide: true, addLink: true },
    { sel: '.edu > li', name: 'Entry' },
    { sel: '.info > p', name: 'Line' },
    { sel: 'section > p', name: 'Paragraph' },
    { sel: '.timeline', name: 'Timeline', fixed: true },
    { sel: '.foot', name: 'Footer', fixed: true, canDelete: true },
  ];
  const ITEM_SEL = ITEMS.map((i) => i.sel).join(', ');
  const itemInfo = (node) => ITEMS.find((i) => node.matches(i.sel));

  const TPL = {
    contact: '<li><a href="https://"><svg class="icon" aria-hidden="true"><use href="#i-link"/></svg><span class="lt">New link</span></a></li>',
    stat: '<div><b>10+</b><span>What the number means</span></div>',
    point: '<li>What you did and the result.</li>',
    group: '<div><dt>New group</dt><dd data-skills="New skill"></dd></div>',
    job: () => `<li class="job" data-start="${nowYM()}" data-end="present"><header><h3>Job title</h3><time>${fmtYM(nowYM())} – Present</time><p class="org">Company <span>· City, Country</span></p></header><ul class="dots"><li>What you did and the result.</li></ul></li>`,
    project: '<div class="project"><h3>Box title</h3><p>What it is and what you did.</p></div>',
    edu: '<li><div><b>Title</b><span>School or issuer, City</span></div><time>2026</time></li>',
    info: '<p><strong>Label:</strong> Text</p>',
    para: '<p>New paragraph.</p>',
  };
  const ADDS = [ // "+ add" buttons under each kind of list
    { sel: '.contact', label: 'Add contact link', tpl: 'contact' },
    { sel: '.stats', label: 'Add number', tpl: 'stat' },
    { sel: 'ul.dots', label: 'Add point', tpl: 'point' },
    { sel: 'dl.skills', label: 'Add skill group', tpl: 'group' },
    { sel: 'ol.jobs', label: 'Add job', tpl: 'job' },
    { sel: '.projects', label: 'Add box', tpl: 'project' },
    { sel: 'ul.edu', label: 'Add entry', tpl: 'edu' },
    { sel: '.info', label: 'Add line', tpl: 'info' },
  ];
  const SECTIONS = {
    text: { label: 'Text', title: 'About me', body: '<p>Write something here.</p>' },
    list: { label: 'Bullet list', title: 'Achievements', body: '<ul class="dots"><li>First point.</li><li>Second point.</li></ul>' },
    boxes: { label: 'Boxes', title: 'Portfolio', body: '<div class="projects"><div class="project"><h3>Box title</h3><p>Box text.</p></div><div class="project"><h3>Box title</h3><p>Box text.</p></div></div>' },
    stats: { label: 'Numbers', title: 'At a glance', body: '<div class="stats"><div><b>10+</b><span>label</span></div><div><b>5</b><span>label</span></div><div><b>3</b><span>label</span></div><div><b>1</b><span>label</span></div></div>' },
    tags: { label: 'Skills / tags', title: 'Tools', body: '<dl class="skills"><div><dt>Group</dt><dd data-skills="Skill one|Skill two"></dd></div></dl>' },
    entries: { label: 'Entries with a year', title: 'Certifications', body: '<ul class="edu"><li><div><b>Certificate name</b><span>Issuer</span></div><time>2026</time></li></ul>' },
    jobs: { label: 'Jobs', title: 'Freelance work', body: () => `<ol class="jobs">${TPL.job()}</ol>` },
    lines: { label: 'Label: text lines', title: 'Interests', body: '<div class="info"><p><strong>Label:</strong> Text</p></div>' },
  };

  /* ---------- state ---------- */
  let editing = false;
  let undoStack = [];
  let redoStack = [];
  let current = '';
  let origSnap = '';
  let startSnap = '';
  let typingT = 0;
  let itemT = null;
  let secT = null;
  let lastSection = null;

  /* ---------- turning the edit page into clean HTML ---------- */
  const strip = (root) => {
    const c = root.cloneNode(true);
    c.querySelectorAll('.ed-ui').forEach((n) => n.remove());
    c.querySelectorAll('dd[data-skills]').forEach((dd) => {
      const chips = all('.ed-chip', dd);
      if (chips.length || dd.dataset.edChips) dd.setAttribute('data-skills', chips.map((x) => x.textContent.replace(/\s+/g, ' ').replace(/\|/g, '/').trim()).filter(Boolean).join('|'));
      dd.removeAttribute('data-ed-chips');
      dd.innerHTML = '';
    });
    c.querySelectorAll('mark').forEach((m) => m.replaceWith(m.textContent));
    c.querySelectorAll(SINGLE).forEach((n) => n.querySelectorAll('br').forEach((b) => b.remove()));
    c.querySelectorAll('*').forEach((n) => {
      ['contenteditable', 'spellcheck', 'data-ph'].forEach((a) => n.removeAttribute(a));
      n.classList.remove('ed-target', 'ed-sec-target', 'flash', 'reading', 'narrow');
      if (n.getAttribute('class') === '') n.removeAttribute('class');
    });
    const w = document.createTreeWalker(c, NodeFilter.SHOW_COMMENT);
    const cm = [];
    while (w.nextNode()) cm.push(w.currentNode);
    cm.forEach((n) => n.remove());
    return c.innerHTML.replace(/&nbsp;/g, ' ').trim();
  };
  const snap = () => JSON.stringify({ hero: strip(hero), doc: strip(doc) });

  /* ---------- make the page editable (safe to run again after every change) ---------- */
  const decorate = () => {
    all('.contact a', hero).forEach((a) => {
      if (a.querySelector('.lt')) return;
      const text = [...a.childNodes].filter((n) => n.nodeType === 3 && n.nodeValue.trim());
      if (!text.length) return;
      const s = el('span', { class: 'lt' });
      s.textContent = text.map((n) => n.nodeValue).join('').trim();
      text.forEach((n) => n.remove());
      a.append(s);
    });
    all('dd[data-skills]', doc).forEach((dd) => {
      if (dd.dataset.edChips) return;
      dd.dataset.edChips = '1';
      dd.innerHTML = '';
      dd.dataset.skills.split('|').filter(Boolean).forEach((v) => { const c = el('span', { class: 'ed-chip' }); c.textContent = v; dd.append(c); });
      dd.append(el('button', { type: 'button', class: 'ed-ui ed-chip-add', 'data-ed': 'chip', 'aria-label': 'Add skill' }, ic('plus')));
    });
    all(TEXT, paper).forEach((n) => {
      if (n.closest('.ed-ui') || n.parentElement.closest('[contenteditable="true"]')) return;
      if (n.matches('section > p.quick-note, .quick-note *')) return;
      n.setAttribute('contenteditable', 'true');
      n.setAttribute('spellcheck', 'true');
      if (!n.dataset.ph) n.dataset.ph = n.matches('h2') ? 'Section title' : n.matches('h1') ? 'Your name' : 'Type here';
    });
    ADDS.forEach((a) => all(a.sel, paper).forEach((list) => {
      const next = list.nextElementSibling;
      if (next && next.classList.contains('ed-add')) return;
      const b = el('button', { type: 'button', class: 'ed-ui ed-add', 'data-ed': 'add', 'data-tpl': a.tpl }, `${ic('plus')}${a.label}`);
      list.after(b);
    }));
    all('section', doc).forEach((sec) => {
      if (sec.querySelector(':scope > .ed-sec-add')) return;
      sec.append(el('button', { type: 'button', class: 'ed-ui ed-add ed-sec-add', 'data-ed': 'para' }, `${ic('para')}Add paragraph`));
    });
    if (!doc.querySelector(':scope > .ed-new-sec')) {
      const foot = doc.querySelector(':scope > .foot');
      const b = el('button', { type: 'button', class: 'ed-ui ed-new-sec', 'data-ed': 'new-section' }, `${ic('plus')}Add a section`);
      foot ? foot.before(b) : doc.append(b);
    }
  };

  const render = (s) => {
    const d = typeof s === 'string' ? JSON.parse(s) : s;
    hero.innerHTML = clean(d.hero);
    doc.innerHTML = clean(d.doc);
    decorate();
    hideHandles();
  };

  /* ---------- saving, undo / redo ---------- */
  const status = (text, bad) => { const s = $('ed-status'); if (s) { s.textContent = text; s.classList.toggle('bad', !!bad); } };
  const persist = () => {
    if (current === origSnap) { ls.del(KEY); html.classList.remove('edited'); status('Same as the original'); return; }
    const ok = ls.set(KEY, JSON.stringify({ v: 1, t: Date.now(), ...JSON.parse(current) }));
    html.classList.toggle('edited', ok);
    status(ok ? `Saved ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : 'Not saved: browser storage is full', !ok);
  };
  const syncUndo = () => { const u = $('ed-undo'); const r = $('ed-redo'); if (u) u.disabled = !undoStack.length; if (r) r.disabled = !redoStack.length; };
  const commit = () => {
    clearTimeout(typingT); typingT = 0;
    if (!editing) return;
    const s = snap();
    if (s === current) return;
    undoStack.push(current);
    if (undoStack.length > 100) undoStack.shift();
    redoStack = [];
    current = s;
    persist(); syncUndo();
  };
  const soon = () => { status('Saving…'); clearTimeout(typingT); typingT = setTimeout(commit, 500); };
  const undo = () => { if (typingT) commit(); if (!undoStack.length) return; redoStack.push(current); current = undoStack.pop(); render(current); persist(); syncUndo(); toast('Undone'); };
  const redo = () => { if (!redoStack.length) return; undoStack.push(current); current = redoStack.pop(); render(current); persist(); syncUndo(); toast('Redone'); };

  /* ---------- saved versions (kept in this browser, newest first) ---------- */
  const versionList = () => { try { const h = JSON.parse(ls.get(HIST) || '[]'); return Array.isArray(h) ? h : []; } catch (e) { return []; } };
  const keepVersion = (s, note) => {
    if (!s || s === origSnap) return;
    const h = versionList().filter((v) => JSON.stringify({ hero: v.hero, doc: v.doc }) !== s);
    h.unshift({ t: Date.now(), note, ...JSON.parse(s) });
    while (h.length > 15) h.pop();
    while (!ls.set(HIST, JSON.stringify(h)) && h.length > 1) h.pop();
  };

  /* ---------- floating handles over the box / section under the pointer ---------- */
  const handleItem = el('button', { type: 'button', class: 'ed-ui ed-handle', id: 'ed-h-item', 'aria-label': 'Box options', 'aria-haspopup': 'true' }, ic('grip'));
  const handleSec = el('button', { type: 'button', class: 'ed-ui ed-handle ed-handle-sec', id: 'ed-h-sec', 'aria-label': 'Section options', 'aria-haspopup': 'true' }, `${ic('grip')}<span>Section</span>`);
  handleItem.hidden = handleSec.hidden = true; // only while editing
  const pop = el('div', { class: 'ed-ui ed-pop', id: 'ed-pop', role: 'menu', 'data-lenis-prevent': '' });
  pop.hidden = true;

  const place = (h, target, mode) => {
    const r = target.getBoundingClientRect();
    const x = scrollX; const y = scrollY;
    h.hidden = false;
    if (mode === 'inline') { h.style.left = `${r.left + x - 4}px`; h.style.top = `${r.top + y - 20}px`; }
    else if (mode === 'section') { const t = target.querySelector('h2') || target; const tr = t.getBoundingClientRect(); h.style.left = `${tr.right + x - h.offsetWidth}px`; h.style.top = `${tr.top + y + (tr.height - h.offsetHeight) / 2}px`; }
    else { h.style.left = `${Math.max(4, r.left + x - 30)}px`; h.style.top = `${r.top + y + Math.min(4, r.height / 2 - 12)}px`; }
  };
  const hideHandles = () => {
    handleItem.hidden = true; handleSec.hidden = true;
    itemT?.classList.remove('ed-target'); secT?.classList.remove('ed-sec-target');
    itemT = null; secT = null;
    closePop();
  };
  const target = (node) => {
    if (!editing || !pop.hidden) return;
    const it = node.closest(ITEM_SEL) || (itemT && itemT.isConnected ? itemT : null); // stays put while the pointer crosses empty space
    const sec = node.closest('section') || (node.closest('.hero') ? null : secT);
    if (it !== itemT) {
      itemT?.classList.remove('ed-target');
      itemT = it && paper.contains(it) ? it : null;
      if (itemT) { itemT.classList.add('ed-target'); place(handleItem, itemT, itemInfo(itemT).inline ? 'inline' : 'block'); handleItem.setAttribute('aria-label', `${itemInfo(itemT).name} options`); handleItem.title = `${itemInfo(itemT).name}: move, copy, hide, remove`; }
      else handleItem.hidden = true;
    }
    if (sec !== secT) {
      secT?.classList.remove('ed-sec-target');
      secT = sec && doc.contains(sec) ? sec : null;
      if (secT) { lastSection = secT; secT.classList.add('ed-sec-target'); place(handleSec, secT, 'section'); } else handleSec.hidden = true;
    }
  };
  const replace = () => { if (itemT) place(handleItem, itemT, itemInfo(itemT).inline ? 'inline' : 'block'); if (secT) place(handleSec, secT, 'section'); };

  /* ---------- the options menu ---------- */
  let popFor = null;
  const closePop = () => { pop.hidden = true; pop.innerHTML = ''; popFor = null; };
  const openPop = (anchor, html, onClick) => {
    pop.innerHTML = html;
    pop.hidden = false;
    const r = anchor.getBoundingClientRect();
    const w = pop.offsetWidth;
    let left = r.left + scrollX;
    if (left + w > scrollX + innerWidth - 8) left = scrollX + innerWidth - 8 - w;
    let top = r.bottom + scrollY + 6;
    if (r.bottom + pop.offsetHeight + 12 > innerHeight && r.top > pop.offsetHeight + 12) top = r.top + scrollY - pop.offsetHeight - 6;
    pop.style.left = `${Math.max(scrollX + 8, left)}px`;
    pop.style.top = `${top}px`;
    pop.onclick = onClick;
    const f = pop.querySelector('input, button:not([disabled])');
    if (f) f.focus({ preventScroll: true });
  };
  const row = (act, icon, label, opts = {}) => `<button type="button" role="menuitem" data-pa="${act}"${opts.danger ? ' class="danger"' : ''}${opts.disabled ? ' disabled' : ''}>${ic(icon)}<span>${label}</span>${opts.kbd ? `<kbd>${opts.kbd}</kbd>` : ''}</button>`;

  // neighbours a box can swap with (skips the editor's own buttons and the section title)
  const sib = (n, dir) => { let s = dir < 0 ? n.previousElementSibling : n.nextElementSibling; while (s && (s.classList.contains('ed-ui') || s.matches('.quick-note'))) s = dir < 0 ? s.previousElementSibling : s.nextElementSibling; return s && !s.matches('h2, .foot') ? s : null; };
  const move = (n, dir) => { const s = sib(n, dir); if (!s) return false; dir < 0 ? s.before(n) : s.after(n); return true; };
  const focusText = (n, selectAll = true) => {
    const t = n.matches('[contenteditable="true"]') ? n : n.querySelector('[contenteditable="true"]');
    if (!t) return;
    t.focus({ preventScroll: true });
    const r = document.createRange(); r.selectNodeContents(t); if (!selectAll) r.collapse(false);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    const b = t.getBoundingClientRect();
    if (b.top < 90 || b.bottom > innerHeight - 100) window.smoothTo ? smoothTo(t, 'center', { duration: 0.7 }) : t.scrollIntoView({ block: 'center' });
  };
  const fresh = (htmlStr) => { const t = document.createElement('template'); t.innerHTML = typeof htmlStr === 'function' ? htmlStr() : htmlStr; return t.content.firstElementChild; };
  const after = (n) => { decorate(); commit(); requestAnimationFrame(replace); if (n) focusText(n); };

  const itemMenu = () => {
    const n = itemT; const info = itemInfo(n);
    const hidden = n.hasAttribute('data-hidden');
    const rows = [];
    if (info.dates) rows.push(row('dates', 'cal', 'Dates'));
    if (info.link) rows.push(row('link', 'link', 'Edit link'));
    if (info.photo) rows.push(row('photo', 'image', 'Change photo'), row('photo-reset', 'reset', 'Original photo'));
    if (info.wide) rows.push(row('wide', 'wide', n.classList.contains('wide') ? 'Half width' : 'Full width'));
    if (info.addLink) rows.push(row('add-link', 'link', 'Add a link'));
    if (!info.fixed) rows.push(row('up', info.row ? 'left' : 'up', info.row ? 'Move left' : 'Move up', { disabled: !sib(n, -1), kbd: 'Alt ↑' }), row('down', info.row ? 'right' : 'down', info.row ? 'Move right' : 'Move down', { disabled: !sib(n, 1), kbd: 'Alt ↓' }), row('dup', 'copy', 'Duplicate', { kbd: 'Ctrl D' }));
    rows.push(row('hide', hidden ? 'eye' : 'eyeOff', hidden ? 'Show' : 'Hide (keep for later)'));
    if (!info.fixed || info.canDelete) rows.push(row('del', 'trash', 'Delete', { danger: true }));
    popFor = n;
    openPop(handleItem, `<p class="ed-pop-title">${esc(info.name)}</p>${rows.join('')}`, (e) => {
      const b = e.target.closest('[data-pa]'); if (!b) return;
      itemAction(n, b.dataset.pa);
    });
  };
  const itemAction = (n, act) => {
    const info = itemInfo(n);
    if (act === 'dates') return datesPop(n);
    if (act === 'link') return linkPop(n.matches('a') ? n : n.querySelector('a'), false);
    if (act === 'photo') { closePop(); return $('ed-photo').click(); }
    closePop();
    if (act === 'photo-reset') { const o = fresh(`<div>${ORIGINAL.hero}</div>`).querySelector('.hero > img, img'); if (o) { n.src = o.getAttribute('src'); n.removeAttribute('srcset'); } toast('Original photo back'); }
    if (act === 'wide') n.classList.toggle('wide');
    if (act === 'add-link') { let l = n.querySelector('.links'); if (!l) { l = el('div', { class: 'links' }); n.append(l); } const a = el('a', { href: 'https://', target: '_blank', rel: 'noopener' }); a.textContent = 'example.com'; l.append(a); decorate(); commit(); return linkPop(a, false, true); }
    if (act === 'up' || act === 'down') { if (!move(n, act === 'up' ? -1 : 1)) return; }
    if (act === 'dup') { const c = n.cloneNode(true); c.classList.remove('ed-target'); n.after(c); return after(c); }
    if (act === 'hide') { n.toggleAttribute('data-hidden'); toast(n.hasAttribute('data-hidden') ? `${info.name} hidden: it stays here, faded, and won't show on the résumé` : `${info.name} shown again`); }
    if (act === 'del') { n.remove(); hideHandles(); toast(`${info.name} deleted · Ctrl+Z to undo`); }
    after();
  };

  const newSection = (type, ref) => {
    const t = SECTIONS[type];
    const id = `sec-${Date.now().toString(36)}`;
    const sec = fresh(`<section id="${id}" aria-labelledby="h-${id}"><h2 id="h-${id}">${esc(t.title)}</h2>${typeof t.body === 'function' ? t.body() : t.body}</section>`);
    if (ref) ref.after(sec); else { const foot = doc.querySelector(':scope > .ed-new-sec') || doc.querySelector(':scope > .foot'); foot ? foot.before(sec) : doc.append(sec); }
    decorate(); commit();
    requestAnimationFrame(() => { focusText(sec.querySelector('h2')); window.smoothTo && smoothTo(sec, 'start', { duration: 0.9 }); });
    toast(`${t.label} section added: type its title`);
  };
  const sectionTypes = (prefix) => Object.entries(SECTIONS).map(([k, v]) => row(`${prefix}${k}`, 'section', v.label)).join('');
  const secMenu = (anchor, sec) => {
    const hidden = sec.hasAttribute('data-hidden');
    const name = sec.querySelector('h2')?.textContent.trim() || 'Section';
    openPop(anchor, `<p class="ed-pop-title">${esc(name)}</p>
      ${row('up', 'up', 'Move section up', { disabled: !sec.previousElementSibling?.matches('section') })}
      ${row('down', 'down', 'Move section down', { disabled: !sec.nextElementSibling?.matches('section') })}
      ${row('dup', 'copy', 'Duplicate section')}
      ${row('hide', hidden ? 'eye' : 'eyeOff', hidden ? 'Show section' : 'Hide section (keep for later)')}
      ${row('para', 'para', 'Add paragraph')}
      ${row('del', 'trash', 'Delete section', { danger: true })}
      <p class="ed-pop-title">Add a section below</p>${sectionTypes('new:')}`, (e) => {
      const b = e.target.closest('[data-pa]'); if (!b) return;
      const act = b.dataset.pa;
      closePop();
      if (act.startsWith('new:')) return newSection(act.slice(4), sec);
      if (act === 'up') { const p = sec.previousElementSibling; if (p?.matches('section')) p.before(sec); }
      if (act === 'down') { const nx = sec.nextElementSibling; if (nx?.matches('section')) nx.after(sec); }
      if (act === 'dup') {
        const c = sec.cloneNode(true);
        const id = `sec-${Date.now().toString(36)}`;
        c.id = id; c.setAttribute('aria-labelledby', `h-${id}`); c.removeAttribute('data-toc');
        c.classList.remove('ed-sec-target');
        all('[id]', c).forEach((x) => (x.matches('h2') ? (x.id = `h-${id}`) : x.removeAttribute('id')));
        c.querySelector('.timeline')?.remove();
        sec.after(c);
        return after(c.querySelector('h2'));
      }
      if (act === 'hide') { sec.toggleAttribute('data-hidden'); toast(sec.hasAttribute('data-hidden') ? 'Section hidden: it stays here, faded, and won\'t show on the résumé' : 'Section shown again'); }
      if (act === 'para') { const p = fresh(TPL.para); (sec.querySelector(':scope > .ed-sec-add') || sec.lastChild).before(p); return after(p); }
      if (act === 'del') { sec.remove(); hideHandles(); toast('Section deleted · Ctrl+Z to undo'); }
      after();
    });
  };

  /* ---------- dates, links, photo ---------- */
  const datesPop = (job) => {
    const end = job.dataset.end || 'present';
    openPop(handleItem, `<form class="ed-form" novalidate>
      <p class="ed-pop-title">Dates</p>
      <label>Started<input name="start" type="month" placeholder="2024-05" value="${esc(job.dataset.start || nowYM())}" required></label>
      <label>Ended<input name="end" type="month" placeholder="2025-10" value="${end === 'present' ? '' : esc(end)}"></label>
      <label class="ed-check"><input name="present" type="checkbox"${end === 'present' ? ' checked' : ''}> I still work here</label>
      <p class="ed-err" hidden></p>
      <div class="ed-form-btns"><button type="button" data-pa="cancel">Cancel</button><button type="submit" class="go">Apply</button></div></form>`, (e) => { if (e.target.closest('[data-pa="cancel"]')) closePop(); });
    const f = pop.querySelector('form');
    const sync = () => { f.end.disabled = f.present.checked; };
    f.present.addEventListener('change', sync); sync();
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const s = f.start.value.trim(); const en = f.present.checked ? 'present' : f.end.value.trim();
      const err = !isYM(s) ? 'Start: use year-month, like 2024-05' : en !== 'present' && !isYM(en) ? 'End: use year-month, like 2025-10, or tick "I still work here"' : en !== 'present' && en < s ? 'The end is before the start' : '';
      if (err) { const p = f.querySelector('.ed-err'); p.textContent = err; p.hidden = false; return; }
      job.dataset.start = s; job.dataset.end = en;
      const t = job.querySelector('time'); if (t) t.textContent = `${fmtYM(s)} – ${fmtYM(en)}`;
      closePop(); after(); toast('Dates updated: the timeline and time in each job follow them');
    });
  };
  let savedRange = null;
  const linkPop = (a, fromSelection, isNew) => {
    const href = a ? a.getAttribute('href') || '' : '';
    const blank = a ? a.target === '_blank' : true;
    openPop(fromSelection ? $('ed-linkbtn') : handleItem, `<form class="ed-form" novalidate>
      <p class="ed-pop-title">${a ? 'Edit link' : 'Add link'}</p>
      <label>Address<input name="url" type="text" inputmode="url" placeholder="https://… , mailto:… or tel:…" value="${esc(href === 'https://' ? '' : href)}"></label>
      <label class="ed-check"><input name="blank" type="checkbox"${blank ? ' checked' : ''}> Open in a new tab</label>
      <p class="ed-err" hidden></p>
      <div class="ed-form-btns">${a && fromSelection ? '<button type="button" data-pa="unlink" class="danger">Remove link</button>' : ''}<button type="button" data-pa="cancel">Cancel</button><button type="submit" class="go">Apply</button></div></form>`, (e) => {
      if (e.target.closest('[data-pa="cancel"]')) { closePop(); if (isNew) commit(); }
      if (e.target.closest('[data-pa="unlink"]')) { a.replaceWith(...a.childNodes); closePop(); after(); }
    });
    const f = pop.querySelector('form');
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      let url = f.url.value.trim();
      if (url && !/^[a-z]+:|^#|^\.\//i.test(url)) url = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(url) ? `mailto:${url}` : /^\+?[\d\s()-]{7,}$/.test(url) ? `tel:${url.replace(/[^\d+]/g, '')}` : `https://${url}`;
      if (!SAFE_URL.test(url)) { const p = f.querySelector('.ed-err'); p.textContent = 'Use a web address, email (mailto:) or phone (tel:)'; p.hidden = false; return; }
      let link = a;
      if (!link && savedRange) {
        const s = getSelection(); s.removeAllRanges(); s.addRange(savedRange);
        const before = new Set(all('a', paper));
        document.execCommand('createLink', false, url);
        link = all('a', paper).find((x) => !before.has(x));
      }
      if (link) {
        link.setAttribute('href', url);
        if (f.blank.checked && /^https?:/.test(url)) { link.target = '_blank'; link.rel = 'noopener'; } else { link.removeAttribute('target'); link.removeAttribute('rel'); }
      }
      closePop(); after(); toast('Link saved');
    });
  };
  const linkFromSelection = () => {
    const s = getSelection();
    const node = s.rangeCount ? s.getRangeAt(0).commonAncestorContainer : null;
    const host = node && (node.nodeType === 1 ? node : node.parentElement);
    if (!host || !host.closest('[contenteditable="true"]') || !paper.contains(host)) return toast('Click into the text first, then select the words to link');
    const a = host.closest('a');
    if (!a && s.isCollapsed) return toast('Select the words to turn into a link');
    savedRange = s.getRangeAt(0).cloneRange();
    linkPop(a, true);
  };
  const photoInput = el('input', { type: 'file', accept: 'image/*', id: 'ed-photo', class: 'ed-ui', hidden: '' });
  photoInput.addEventListener('change', () => {
    const file = photoInput.files[0]; photoInput.value = '';
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const S = 360; const c = document.createElement('canvas'); c.width = S; c.height = S;
      const k = Math.max(S / img.width, S / img.height);
      c.getContext('2d').drawImage(img, (S - img.width * k) / 2, (S - img.height * k) / 2, img.width * k, img.height * k);
      const photo = hero.querySelector(':scope > img');
      if (photo) { photo.src = c.toDataURL('image/jpeg', 0.86); photo.removeAttribute('srcset'); photo.style.objectPosition = '50% 50%'; photo.removeAttribute('data-hidden'); }
      URL.revokeObjectURL(img.src); after(); toast('Photo changed (cropped square)');
    };
    img.onerror = () => toast('That file isn\'t a picture this browser can open');
    img.src = URL.createObjectURL(file);
  });

  /* ---------- export / import / download the page ---------- */
  const download = (name, data, type) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type }));
    a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  };
  const today = () => new Date().toISOString().slice(0, 10);
  const exportJSON = () => { if (typingT) commit(); download(`resume-edit-${today()}.json`, JSON.stringify({ app: 'resume-edit', v: 1, t: Date.now(), ...JSON.parse(current || snap()) }, null, 2), 'application/json'); toast('Backup file downloaded'); };
  const importInput = el('input', { type: 'file', accept: 'application/json,.json', class: 'ed-ui', hidden: '' });
  importInput.addEventListener('change', async () => {
    const file = importInput.files[0]; importInput.value = '';
    if (!file) return;
    try {
      const d = JSON.parse(await file.text());
      if (!d || typeof d.hero !== 'string' || typeof d.doc !== 'string') throw new Error();
      keepVersion(current, 'Before import');
      render({ hero: d.hero, doc: d.doc }); commit(); toast('Backup loaded');
    } catch (e) { toast('That file isn\'t a résumé backup'); }
  });
  const downloadPage = async (version) => {
    if (typingT) commit();
    try {
      const src = await (await fetch(location.pathname, { cache: 'no-store' })).text();
      const d = version?.doc ? version : JSON.parse(current || snap());
      const swap = (text, name, body) => {
        const a = text.indexOf(`<!--${name}-->`); const b = text.indexOf(`<!--/${name}-->`);
        if (a < 0 || b < a) throw new Error('marker');
        return `${text.slice(0, a + name.length + 7)}\n${body}\n${text.slice(b)}`;
      };
      const out = swap(swap(src, 'hero', d.hero), 'doc', d.doc).replace(/("dateModified": ")[^"]+/, `$1${new Date().toISOString().slice(0, 19)}+00:00`);
      download('resume.html', out, 'text/html');
      toast('resume.html downloaded: replace the file on the site to publish these edits');
    } catch (e) { toast('Couldn\'t build the page file here (open it through the web server, not as a file)'); }
  };

  /* ---------- confirm box ---------- */
  const ask = (title, text, yes) => new Promise((res) => {
    const d = $('ed-ask');
    d.querySelector('h2').textContent = title; d.querySelector('p').textContent = text; d.querySelector('.go').textContent = yes;
    d.returnValue = '';
    d.onclose = () => res(d.returnValue === 'yes');
    d.showModal();
  });
  const resetAll = async () => {
    if (!(await ask('Go back to the original résumé?', 'Your edits are kept under Versions, so you can bring them back later.', 'Use the original'))) return;
    if (editing) { if (typingT) commit(); keepVersion(current, 'Before reset'); render(ORIGINAL); commit(); toast('Original résumé back · Ctrl+Z to undo'); }
    else { const s = readSaved(); if (s) keepVersion(JSON.stringify({ hero: s.hero, doc: s.doc }), 'Before reset'); ls.del(KEY); location.reload(); }
  };
  const versions = (anchor) => {
    const h = versionList();
    const list = h.length ? h.map((v, i) => `<div class="ed-ver"><span><b>${esc(when(v.t))}</b>${v.note ? `<small>${esc(v.note)}</small>` : ''}</span><button type="button" data-pa="v:${i}">Restore</button><button type="button" data-pa="x:${i}" aria-label="Forget this version" class="ed-x">${ic('trash')}</button></div>`).join('')
      : '<p class="ed-empty">Versions are kept each time you finish editing, reset or import.</p>';
    openPop(anchor, `<p class="ed-pop-title">Versions</p>${list}<hr>${row('orig', 'reset', 'Original from the site')}`, (e) => {
      const b = e.target.closest('[data-pa]'); if (!b) return;
      const [k, i] = b.dataset.pa.split(':');
      if (k === 'x') { const hh = versionList(); hh.splice(Number(i), 1); ls.set(HIST, JSON.stringify(hh)); return versions(anchor); }
      closePop();
      if (k === 'orig') return resetAll();
      const v = versionList()[Number(i)]; if (!v) return;
      if (typingT) commit();
      keepVersion(current, 'Before restoring a version');
      render({ hero: v.hero, doc: v.doc }); commit(); toast(`Version from ${when(v.t)} restored · Ctrl+Z to undo`);
    });
  };

  /* ---------- the edit bar ---------- */
  const bar = el('div', { class: 'ed-ui ed-bar', id: 'ed-bar', role: 'toolbar', 'aria-label': 'Edit résumé' }, `
    <span class="ed-badge">${ic('pencil')}Editing</span>
    <span class="ed-group"><button type="button" id="ed-undo" data-ed="undo" aria-label="Undo" title="Undo (Ctrl+Z)">${ic('undo')}</button><button type="button" id="ed-redo" data-ed="redo" aria-label="Redo" title="Redo (Ctrl+Shift+Z)">${ic('redo')}</button></span>
    <span class="ed-group"><button type="button" data-ed="bold" aria-label="Bold" title="Bold (Ctrl+B)"><b>B</b></button><button type="button" data-ed="italic" aria-label="Italic" title="Italic (Ctrl+I)"><i>I</i></button><button type="button" id="ed-linkbtn" data-ed="link" aria-label="Link" title="Link (Ctrl+K)">${ic('link')}</button><button type="button" data-ed="plain" aria-label="Clear formatting" title="Clear formatting"><span class="ed-tx">T<sub>x</sub></span></button></span>
    <span class="ed-group"><button type="button" class="ed-wide" data-ed="add-section" aria-haspopup="true">${ic('plus')}<span>Section</span></button><button type="button" class="ed-wide" data-ed="versions" aria-haspopup="true">${ic('history')}<span>Versions</span></button><button type="button" data-ed="more" aria-haspopup="true" aria-label="More: backup, download, reset">${ic('dots')}</button></span>
    <span class="ed-status" id="ed-status" aria-live="polite"></span>
    <button type="button" class="ed-done" data-ed="done">${ic('check')}Done</button>`);
  const askDialog = el('dialog', { class: 'keys ed-ask', id: 'ed-ask', 'aria-labelledby': 'ed-ask-title' }, `<form method="dialog"><h2 id="ed-ask-title"></h2><p></p><div class="ed-form-btns"><button value="no">Cancel</button><button value="yes" class="go"></button></div></form>`);

  const fmt = (cmd) => {
    const a = document.activeElement;
    if (!a || !a.isContentEditable || !paper.contains(a)) return toast('Click into the text first');
    if (cmd === 'plain') { document.execCommand('removeFormat'); document.execCommand('unlink'); } else document.execCommand(cmd);
    soon();
  };
  const moreMenu = (anchor) => openPop(anchor, `<p class="ed-pop-title">Keep and publish</p>
    ${row('json', 'down2', 'Download backup (.json)')}${row('import', 'upload', 'Load a backup…')}${row('page', 'file', 'Download resume.html to publish')}
    <hr>${row('reset', 'reset', 'Reset to the original', { danger: true })}
    <p class="ed-note-small">Edits are saved in this browser only. To show them to everyone, download resume.html and replace the file on your site.</p>`, (e) => {
    const b = e.target.closest('[data-pa]'); if (!b) return;
    closePop();
    ({ json: exportJSON, import: () => importInput.click(), page: downloadPage, reset: resetAll })[b.dataset.pa]?.();
  });

  /* ---------- in and out of edit mode ---------- */
  const enter = () => {
    if (editing) return;
    if (!$('read-view') || $('read-view').hidden) $('v-read')?.click();
    $('q') && ($('q').value = '', $('q').dispatchEvent(new Event('input')));
    $('listen-stop')?.click();
    editing = true;
    html.classList.add('editing');
    paper.classList.remove('quick');
    render(ORIGINAL); origSnap = snap();
    const s = readSaved();
    if (s) render(s);
    current = startSnap = snap();
    undoStack = []; redoStack = [];
    ss.set('resume-editing', '1');
    syncUndo();
    status(s ? 'Edited version' : 'Original');
    toast('Edit mode: click any text to change it. Hover a box for its options.');
  };
  const done = () => {
    if (typingT) commit();
    if (current !== startSnap) { keepVersion(startSnap, 'Before this edit'); keepVersion(current, 'Edit session'); }
    ss.del('resume-editing');
    ss.set('resume-scroll', String(scrollY));
    location.reload();
  };

  /* ---------- events ---------- */
  const init = () => {
    if (!owner) return;
    document.body.append(handleItem, handleSec, pop, photoInput, importInput, bar, askDialog);

    // "Edit" in the top bar and the More menu
    const openBtn = el('button', { type: 'button', class: 'tool ed-open', id: 'ed-open', 'aria-label': 'Edit résumé', title: 'Edit résumé (E)' }, `${ic('pencil')}<span class="label">Edit</span>`);
    document.querySelector('.bar .menu')?.before(openBtn);
    const menu = $('menu');
    if (menu) {
      const hr = menu.querySelector('hr:last-of-type');
      const items = [el('button', { type: 'button', role: 'menuitem', 'data-act': 'ed-edit' }, `${ic('pencil')}Edit résumé<kbd>E</kbd>`)];
      if (readSaved()) items.push(el('button', { type: 'button', role: 'menuitem', 'data-act': 'ed-reset' }, `${ic('reset')}Reset to original`));
      items.push(el('button', { type: 'button', role: 'menuitem', id: 'ed-btn-toggle', 'data-act': 'ed-toggle' }, `${ic('eyeoff')}Hide edit options<kbd>⇧E</kbd>`));
      items.forEach((b) => hr ? hr.before(b) : menu.append(b));
    }
    if (readSaved()) {
      const note = el('div', { class: 'ed-ui ed-toc-note' }, `<b>Edited version</b><span>Saved in this browser.</span><span><button type="button" data-act="ed-edit">Edit</button> · <button type="button" data-act="ed-reset">Reset</button></span>`);
      document.querySelector('.toc')?.append(note);
      // the PDF file is the original: an edited résumé is saved as PDF from the print panel instead
      $('dl')?.addEventListener('click', (e) => { e.preventDefault(); $('print')?.click(); toast('Your edited version: choose “Save as PDF” in the print window'); });
    }

    // hide / show every edit option (top button, ⋯ menu items, "Edited version" note); remembered in this browser.
    // Nothing is left on the page while hidden: Shift+E or resume.html?edit brings them back
    const btnHidden = () => html.classList.contains('ed-btn-off');
    const setBtnHidden = (off) => html.classList.toggle('ed-btn-off', off);
    const toggleBtn = () => {
      const off = !btnHidden();
      off ? ls.set(BTN_HIDDEN, '1') : ls.del(BTN_HIDDEN);
      setBtnHidden(off);
      toast(off ? `Edit options hidden. ${matchMedia('(max-width: 760px)').matches ? 'Open resume.html?edit' : 'Press Shift+E'} to bring them back` : 'Edit options shown');
    };
    setBtnHidden(ls.get(BTN_HIDDEN) === '1');

    openBtn.addEventListener('click', enter);
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act="ed-edit"], [data-act="ed-reset"], [data-act="ed-toggle"]');
      if (b) ({ 'ed-edit': enter, 'ed-reset': resetAll, 'ed-toggle': toggleBtn })[b.dataset.act]();
    });

    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ed]'); if (!b) return;
      const k = b.dataset.ed;
      if (['bold', 'italic', 'link', 'plain'].includes(k)) e.preventDefault();
      ({ undo, redo, bold: () => fmt('bold'), italic: () => fmt('italic'), plain: () => fmt('plain'), link: linkFromSelection, done,
        'add-section': () => openPop(b, `<p class="ed-pop-title">Add a section${lastSection ? ' below “' + esc(lastSection.querySelector('h2')?.textContent.trim() || '') + '”' : ''}</p>${sectionTypes('new:')}`, (ev) => { const r = ev.target.closest('[data-pa]'); if (r) { closePop(); newSection(r.dataset.pa.slice(4), lastSection && doc.contains(lastSection) ? lastSection : null); } }),
        versions: () => versions(b), more: () => moreMenu(b) })[k]?.();
    });
    // keep the text selection when pressing format buttons
    bar.addEventListener('mousedown', (e) => { if (e.target.closest('[data-ed="bold"], [data-ed="italic"], [data-ed="link"], [data-ed="plain"]')) e.preventDefault(); });

    handleItem.addEventListener('click', () => { if (itemT) (pop.hidden || popFor !== itemT ? itemMenu() : closePop()); });
    handleSec.addEventListener('click', () => { if (secT) (pop.hidden ? secMenu(handleSec, secT) : closePop()); });

    paper.addEventListener('mouseover', (e) => target(e.target));
    paper.addEventListener('focusin', (e) => { if (editing) { closePop(); target(e.target); } });
    document.addEventListener('mousedown', (e) => { if (!pop.hidden && !e.target.closest?.('#ed-pop, .ed-handle, .ed-bar')) closePop(); });
    addEventListener('resize', () => requestAnimationFrame(replace));

    // clicks inside the résumé while editing: our buttons work, links and page buttons don't navigate
    paper.addEventListener('click', (e) => {
      if (!editing) return;
      const b = e.target.closest('.ed-ui[data-ed]');
      if (b) {
        e.preventDefault(); e.stopPropagation();
        const k = b.dataset.ed;
        if (k === 'add') { const list = b.previousElementSibling; const n = fresh(TPL[b.dataset.tpl]); list.append(n); return after(n); }
        if (k === 'chip') { const c = el('span', { class: 'ed-chip' }); c.textContent = 'New skill'; b.before(c); return after(c); }
        if (k === 'para') { const p = fresh(TPL.para); b.before(p); return after(p); }
        if (k === 'new-section') return openPop(b, `<p class="ed-pop-title">Add a section</p>${sectionTypes('new:')}`, (ev) => { const r = ev.target.closest('[data-pa]'); if (r) { closePop(); newSection(r.dataset.pa.slice(4), null); } });
      }
      if (e.target.closest('a, button')) { e.preventDefault(); if (e.target.closest('button')) e.stopPropagation(); }
    }, true);

    paper.addEventListener('input', (e) => {
      if (!editing) return;
      const h = e.target.closest && e.target.closest('section h2');
      if (h) h.closest('section').removeAttribute('data-toc'); // the side menu then uses the new title
      soon(); requestAnimationFrame(replace);
    });
    paper.addEventListener('paste', (e) => {
      if (!editing || !e.target.closest?.('[contenteditable="true"]')) return;
      e.preventDefault();
      let text = (e.clipboardData || window.clipboardData).getData('text/plain') || '';
      text = text.replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ');
      document.execCommand('insertText', false, text);
    });
    paper.addEventListener('drop', (e) => { if (editing) e.preventDefault(); });
    paper.addEventListener('focusout', (e) => {
      if (!editing) return;
      const n = e.target;
      // empty skills and points disappear when you leave them
      if (n.matches?.('.ed-chip, ul.dots > li') && !n.textContent.trim()) { setTimeout(() => { if (document.activeElement !== n && n.isConnected && !n.textContent.trim()) { n.remove(); hideHandles(); commit(); } }, 0); }
      else if (typingT) commit();
    });

    paper.addEventListener('keydown', (e) => {
      if (!editing) return;
      const n = e.target.closest?.('[contenteditable="true"]');
      if (!n) return;
      const mod = e.metaKey || e.ctrlKey;
      if (e.key === 'Enter' && !mod) {
        if (n.matches('ul.dots > li') && !e.shiftKey) { e.preventDefault(); const li = fresh('<li></li>'); n.after(li); decorate(); li.dataset.ph = 'New point'; focusText(li); soon(); return; }
        if (n.matches('.ed-chip')) { e.preventDefault(); const c = el('span', { class: 'ed-chip' }); n.after(c); decorate(); c.dataset.ph = 'Skill'; focusText(c); return; }
        if (n.matches('section > p') && !e.shiftKey) { e.preventDefault(); const p = fresh('<p></p>'); n.after(p); decorate(); focusText(p); soon(); return; }
        if (n.matches(SINGLE) || !e.shiftKey) { e.preventDefault(); return; }
      }
      if (e.key === 'Backspace' && !n.textContent.length && n.matches('ul.dots > li, .ed-chip, section > p')) {
        const prev = sib(n, -1) || n.previousElementSibling;
        const list = n.parentElement;
        if (n.matches('ul.dots > li') && list.querySelectorAll(':scope > li').length < 2) return;
        e.preventDefault(); n.remove(); hideHandles(); commit();
        const t = prev && (prev.matches('[contenteditable="true"]') ? prev : prev.querySelector?.('[contenteditable="true"]'));
        if (t) focusText(t, false);
      }
    });

    addEventListener('keydown', (e) => {
      const mod = e.metaKey || e.ctrlKey;
      const k = e.key.toLowerCase();
      if (!editing) {
        if (k === 'e' && !mod && !e.altKey && !/input|textarea|select/i.test(document.activeElement.tagName) && !document.querySelector('dialog[open]')) { e.preventDefault(); e.shiftKey ? toggleBtn() : enter(); }
        return;
      }
      if (document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape') { if (!pop.hidden) { closePop(); e.preventDefault(); } else document.activeElement?.blur(); return; }
      if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
      if (mod && k === 'y') { e.preventDefault(); redo(); return; }
      if (mod && k === 's') { e.preventDefault(); commit(); toast('Saved in this browser'); return; }
      if (mod && k === 'k') { e.preventDefault(); linkFromSelection(); return; }
      if (mod && (k === 'b' || k === 'i') && document.activeElement?.isContentEditable) { setTimeout(soon); return; }
      const focusItem = document.activeElement?.closest?.(ITEM_SEL);
      if (focusItem && paper.contains(focusItem) && !itemInfo(focusItem).fixed) {
        if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); const caret = document.activeElement; if (move(focusItem, e.key === 'ArrowUp' ? -1 : 1)) { after(); caret.focus({ preventScroll: true }); } return; }
        if (mod && k === 'd') { e.preventDefault(); itemAction(focusItem, 'dup'); }
      }
    });
    addEventListener('beforeunload', () => { if (editing && typingT) commit(); });

    // print while editing: the editor's extras don't print
    addEventListener('beforeprint', () => { if (editing && typingT) commit(); });

    if (ss.get('resume-editing') === '1') enter();
    const at = ss.get('resume-edit-at');
    if (at) {
      ss.del('resume-edit-at');
      addEventListener('load', () => setTimeout(() => { const n = paper.querySelector(at); if (!n) return; window.smoothTo ? smoothTo(n, 'center') : n.scrollIntoView({ block: 'center' }); if (n.isContentEditable) focusText(n, false); }, 300));
    }
    const y = Number(ss.get('resume-scroll'));
    if (y) {
      ss.del('resume-scroll');
      addEventListener('load', () => (window.smoothLenis ? smoothLenis.scrollTo(y, { immediate: true }) : scrollTo(0, y)));
    }
  };
  /* ---------- used by the ATS check (resume-ats.js): changes the saved résumé without opening the editor ---------- */
  window.resumeEdit = {
    saved: readSaved,
    // change(hero, doc) edits a clean copy; the page has to be reloaded afterwards. Returns what is needed to undo it, or null
    apply(change, note) {
      const before = readSaved();
      const box = (h) => { const d = el('div'); d.innerHTML = clean(h); return d; };
      const h = box((before || ORIGINAL).hero); const d = box((before || ORIGINAL).doc);
      change(h, d);
      if (before) keepVersion(JSON.stringify({ hero: before.hero, doc: before.doc }), note);
      const t = Date.now();
      return ls.set(KEY, JSON.stringify({ v: 1, t, hero: strip(h), doc: strip(d) })) ? { t, before } : null;
    },
    restore(before) { return before ? ls.set(KEY, JSON.stringify(before)) : (ls.del(KEY), true); },
    download: () => downloadPage(readSaved()),
    editAt(sel) { ls.set(OWNER, '1'); ss.set('resume-editing', '1'); ss.set('resume-edit-at', sel); location.reload(); },
  };

  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
