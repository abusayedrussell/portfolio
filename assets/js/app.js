/* Abu Sayed Russell, portfolio. Motion: GSAP, ScrollTrigger and Lenis (local files in assets/vendor).
   Everything stays readable without JS, and calm when the visitor turns animation off. */
(() => {
  const $ = (id) => document.getElementById(id);
  const all = (sel, root = document) => [...root.querySelectorAll(sel)];
  const press = (items, current) => items.forEach((b) => b.setAttribute('aria-pressed', String(b === current)));

  /* Animation is on for everyone by default. The button, shown while scrolling down, turns it
     off and the choice is remembered. */
  let calm = false;
  // set data-animation-button="show" on <html> in index.html to bring the button back;
  // while it is hidden, a saved "off" is ignored so nobody gets stuck without animation
  const showMotionBtn = document.documentElement.dataset.animationButton === 'show';
  try { calm = showMotionBtn && localStorage.getItem('motion') === 'off'; } catch (e) {}
  document.documentElement.classList.toggle('calm', calm);
  const motionBtn = $('motion-btn');
  motionBtn.hidden = !showMotionBtn;
  motionBtn.textContent = calm ? 'Turn animation on' : 'Turn animation off';
  motionBtn.addEventListener('click', () => {
    try { localStorage.setItem('motion', calm ? 'on' : 'off'); } catch (e) {}
    location.reload();
  });

  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const motion = Boolean(window.gsap && window.ScrollTrigger) && !calm;
  const refresh = () => window.ScrollTrigger && ScrollTrigger.refresh();

  /* ============ PROJECT ARCHIVE DATA ============ */
  const ARCHIVE = [
    { name: 'Ecobrothers', url: 'https://ecobrotherss.com/', tag: 'WordPress · Eco brand' },
    { name: 'Learnlight', url: 'https://www.learnlight.com/en/', tag: 'WordPress · Corporate' },
    { name: 'David Kashan MD', url: 'https://davidkashanmd.com/', tag: 'WordPress · Medical' },
    { name: 'Bondview', url: 'https://join.bondview.com/', tag: 'WordPress · Membership' },
    { name: 'ADL Synergy', url: 'https://adlsynergy.co.uk/', tag: 'WordPress · UK B2B' },
    { name: 'Amazen Films', url: 'https://amazenfilms.com/', tag: 'WordPress · Film studio' },
    { name: 'Look Natural', url: 'https://looknaturalhairrestoration.com/', tag: 'WordPress · Clinic' },
    { name: 'Melissa Miracolo', url: 'https://www.melissamiracolo.com/', tag: 'WordPress · Personal brand' },
    { name: 'Kitchen Labs', url: 'https://kitchen-labs.com/', tag: 'WordPress · Product site' },
    { name: 'Skill Advisor', url: 'https://skilladvisor.co/', tag: 'HTML · Career platform' },
    { name: 'Sanders Review', url: 'https://sandersreview.com', tag: 'WordPress · Review blog' },
    { name: 'Gear Bikes Review', url: 'http://gearbikesreview.com', tag: 'WordPress · Affiliate' },
    { name: 'Drillly', url: 'https://drillly.com/', tag: 'WordPress · Marketplace' },
    { name: 'Ranger Expert', url: 'https://rangerexpert.com/', tag: 'WordPress · Outdoor blog' },
    { name: 'Green Clipping Path', url: 'http://greenclippingpath.com/', tag: 'WordPress · Photo service' },
    { name: 'Link Builder Pros', url: 'https://linkbuilderpros.com/', tag: 'WordPress · SaaS' },
    { name: 'Seaita', url: 'http://seaita.com/', tag: 'WooCommerce · Fashion' },
    { name: 'Course Creation', url: 'https://products.kingscrestglobal.com/product/course-creation/', tag: 'WooCommerce · Education product' },
    { name: 'Clipping Photo Lab', url: 'http://clippingphotolab.com/', tag: 'PHP OOP · Photo studio' },
    { name: 'Photo-Lab', url: 'http://photo-lab.net/', tag: 'PHP OOP · Photo studio' },
    { name: 'EcoKunst', url: 'http://ecokunst.com/', tag: 'CodeIgniter · Gallery' },
    { name: 'BizzCrave Agency', url: 'https://bizzcrave.themecrave.com/digital-agency/', tag: 'WP Theme · Agency demo' },
    { name: 'BizzCrave Startup', url: 'https://bizzcrave.themecrave.com/startup/', tag: 'WP Theme · Startup demo' },
    { name: 'BizzCrave IT', url: 'https://bizzcrave.themecrave.com/it-services/', tag: 'WP Theme · IT services' },
    { name: 'BizzCrave Consult', url: 'https://bizzcrave.themecrave.com/business-consulting/', tag: 'WP Theme · Consulting' },
    { name: 'BizzCrave Corporate', url: 'https://bizzcrave.themecrave.com/corporate-firm/', tag: 'WP Theme · Corporate' },
    { name: 'BizzCrave Construct', url: 'https://bizzcrave.themecrave.com/construction-and-architecture/', tag: 'WP Theme · Construction' },
    { name: 'FolioCrave Photographer', url: 'https://foliocrave.themecrave.com/photographer/', tag: 'Portfolio · Photographer' },
    { name: 'FolioCrave SaaS', url: 'https://foliocrave.themecrave.com/saas-startup/', tag: 'Portfolio · SaaS' },
    { name: 'FolioCrave Personal', url: 'https://foliocrave.themecrave.com/personal-portfolio/', tag: 'Portfolio · Personal' },
    { name: 'FolioCrave Creator', url: 'https://foliocrave.themecrave.com/content-creator/', tag: 'Portfolio · Content creator' },
    { name: 'FolioCrave Developer', url: 'https://foliocrave.themecrave.com/developer/', tag: 'Portfolio · Developer' },
    { name: 'FolioCrave Résumé', url: 'https://foliocrave.themecrave.com/resume/', tag: 'Portfolio · Résumé' },
    { name: 'FolioCrave AI', url: 'https://foliocrave.themecrave.com/ai-powered-portfolio/', tag: 'Portfolio · AI-powered' },
    { name: 'FolioCrave Designer', url: 'https://foliocrave.themecrave.com/creative-designer/', tag: 'Portfolio · Designer' },
  ];

  /* ============ MARQUEES ============
     data-marquee is the speed in pixels per second. Scrolling pushes them along faster. */
  const marquees = all('.marquee').map((box) => {
    const list = box.firstElementChild;
    const items = [...list.children];
    if (!calm) {
      items.forEach((li) => {
        const copy = li.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        all('img', copy).forEach((img) => { img.alt = ''; });
        list.append(copy);
      });
    }
    return { box, list, speed: Number(box.dataset.marquee), x: 0, seen: false };
  });

  /* ============ WORK: CARDS / INDEX (always opens on Index) ============ */
  const work = $('work');
  const views = all('.view-btn', work);
  const setView = (mode) => {
    work.dataset.view = mode;
    press(views, views.find((b) => b.dataset.viewMode === mode));
  };
  views.forEach((b) => b.addEventListener('click', () => {
    setView(b.dataset.viewMode);
    if (motion) gsap.from(all(b.dataset.viewMode === 'index' ? '.work-index > li' : '.projects > li', work).slice(0, 6), { y: 48, opacity: 0, duration: 0.8, stagger: 0.06, ease: 'power4.out', clearProps: 'all' });
    refresh();
  }));

  /* ============ ARCHIVE: FILTER + SHOW MORE ============ */
  const BATCH = 12;
  const chips = all('.archive-chip');
  let filter = 'all';
  let shown = BATCH;
  const row = (p) => `<li><a href="${p.url}" target="_blank" rel="noopener"><strong>${p.name}</strong><span>${p.tag.replace(' · ', ', ')}</span><svg class="icon" aria-hidden="true"><use href="#i-out"/></svg></a></li>`;

  function renderArchive(from = 0) {
    const list = ARCHIVE.filter((p) => filter === 'all' || p.tag.includes(filter));
    const visible = Math.min(shown, list.length);
    const left = list.length - visible;
    $('archive-grid').innerHTML = list.slice(0, visible).map(row).join('');
    $('load-more-btn').hidden = left === 0;
    $('load-more-label').textContent = `Show ${Math.min(BATCH, left)} more`;
    $('load-more-count').textContent = `${visible} of ${list.length} projects`;
    if (motion && from !== null) {
      gsap.from([...$('archive-grid').children].slice(from), { y: 28, opacity: 0, duration: 0.6, stagger: 0.03, ease: 'power3.out', clearProps: 'all' });
    }
    refresh();
  }
  chips.forEach((c) => {
    const f = c.dataset.filter;
    c.hidden = f !== 'all' && !ARCHIVE.some((p) => p.tag.includes(f));   // no dead-end filters
    c.addEventListener('click', () => { filter = f; shown = BATCH; press(chips, c); renderArchive(); });
  });
  $('load-more-btn').addEventListener('click', () => { const from = shown; shown += BATCH; renderArchive(from); });
  renderArchive(null);

  /* ============ TOOLKIT HIGHLIGHT ============ */
  const toolChips = all('[data-tool]');
  const showTools = (chip) => {
    press(toolChips, chip);
    all('#cloud li').forEach((li) => li.classList.toggle('is-on', li.dataset.group === chip.dataset.tool));
  };
  toolChips.forEach((c) => c.addEventListener('click', () => showTools(c)));

  /* ============ CODE TABS ============ */
  const FILES = {
    theme: 'inc/class-theme-bootstrap.php',
    plugin: 'webpies-mega-menu/webpies-mega-menu.php',
    rest: 'inc/rest/projects-endpoint.php',
  };
  // one block per line of code, so long lines wrap under their own indent
  all('.code-body').forEach((pre) => {
    let depth = [];
    const lines = pre.innerHTML.split('\n').map((html) => {
      const line = document.createElement('span');
      line.className = 'cl';
      const open = depth.join('');
      (html.match(/<\/?span[^>]*>/g) || []).forEach((t) => (t[1] === '/' ? depth.pop() : depth.push(t)));
      const text = open + html + '</span>'.repeat(depth.length);
      const indent = /^((?:<[^>]+>)*)( *)/.exec(text);
      line.style.setProperty('--in', indent[2].length);
      line.innerHTML = (indent[1] + text.slice(indent[0].length)).replace(/::/g, '::<wbr>').replace(/-&gt;/g, '<wbr><span class="nb">-&gt;</span>') + '\n';
      return line;
    });
    pre.replaceChildren(...lines);
  });
  const tabs = all('.code-tab');
  const unroll = (pane) => motion && gsap.fromTo(pane, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.1, ease: 'power2.inOut', clearProps: 'clipPath', overwrite: true });
  const openTab = (tab, animate = true) => {
    tabs.forEach((t) => {
      t.setAttribute('aria-selected', String(t === tab));
      t.tabIndex = t === tab ? 0 : -1;
    });
    all('[data-pane]').forEach((p) => {
      p.hidden = p.dataset.pane !== tab.dataset.tab;
      if (!p.hidden && animate) unroll(p);
    });
    $('folder').dataset.open = tab.dataset.tab;
    $('code-filename').textContent = FILES[tab.dataset.tab];
    refresh();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => openTab(tab));
    tab.addEventListener('keydown', (e) => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const next = tabs[(i + step + tabs.length) % tabs.length];
      openTab(next);
      next.focus({ preventScroll: true });
    });
  });
  openTab(tabs[0], false);

  /* ============ HEADER, MENU, BACK TO TOP ============ */
  const header = $('header');
  const menu = $('menu-btn');
  const nav = $('nav');
  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    menu.setAttribute('aria-expanded', String(open));
  };
  /* each menu word becomes letters that can roll one after another */
  [...nav.querySelectorAll('a:not(.btn)')].forEach((a, n) => {
    const text = a.textContent.trim();
    const roll = document.createElement('span');
    roll.className = 'roll';
    roll.setAttribute('aria-hidden', 'true');
    roll.style.setProperty('--n', n);
    [...text].forEach((c, i) => {
      const s = document.createElement('span');
      s.textContent = c;
      s.dataset.c = c;
      s.style.setProperty('--i', i);
      roll.append(s);
    });
    a.setAttribute('aria-label', text);
    a.replaceChildren(roll);
    a.addEventListener('pointerdown', () => a.classList.add('is-tapped'));
    ['pointerleave', 'pointercancel'].forEach((e) => a.addEventListener(e, () => setTimeout(() => a.classList.remove('is-tapped'), 500)));
  });
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setTimeout(() => setMenu(false), calm ? 0 : 320); }); // lets the tapped word finish rolling
  document.addEventListener('click', (e) => { if (!header.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); menu.focus(); }
  });

  let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY;
    header.classList.toggle('is-stuck', y > 24);
    if (Math.abs(y - lastY) > 6) {
      header.classList.toggle('is-away', y > lastY && y > 400 && !nav.classList.contains('is-open'));
      document.documentElement.classList.toggle('going-down', y > lastY); // phones: the up button only shows while scrolling up
      motionBtn.classList.toggle('is-visible', y > lastY && y > 120);
      lastY = y;
    }
    $('back-to-top').classList.toggle('is-visible', y > innerHeight * 1.5 && $('finale').getBoundingClientRect().top > innerHeight * 0.9);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const spy = new IntersectionObserver((entries) => entries.forEach((e) => {
    const link = nav.querySelector(`a[href="#${e.target.id}"]`);
    if (link) link.classList.toggle('is-here', e.isIntersecting);
  }), { rootMargin: '-45% 0px -54% 0px' });
  all('main section[id]').forEach((s) => spy.observe(s));

  /* ============ OPENED AS A FILE ============
     Browsers block downloads and PHP on file:// pages. When this project folder is opened that
     way on the development Mac, move to its local server, if it is running. */
  if (location.protocol === 'file:' && location.pathname.includes('/Sites/portfolio/')) {
    fetch('http://portfolio.test/', { mode: 'no-cors' })
      .then(() => location.replace('http://portfolio.test/' + location.hash))
      .catch(() => {});
  }

  /* ============ CLOCK ============ */
  const tick = () => {
    $('clock').textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Dhaka' });
    setTimeout(tick, 1000 - (Date.now() % 1000)); // on the second, so it never skips or drifts
  };
  tick();

  /* ============ CONTACT FORM ============
     Checks each field as it is left, sends in the background, and shows send-mail.php's own
     errors under the fields. Without JavaScript the form still posts the normal way. */
  const form = $('contact-form');
  const note = $('form-note');
  const sendBtn = form.querySelector('[type="submit"]');
  const sendLabel = sendBtn.querySelector('span');
  const sendText = sendLabel.textContent;
  const FAILED = 'Your message could not be sent. Please try again, or contact me by email or WhatsApp.';
  const RULES = {
    name: (v) => (v ? '' : 'Please enter your name'),
    email: (v, el) => (!v ? 'Please enter your email address' : el.validity.valid && /\.[^.\s@]{2,}$/.test(v) ? '' : 'Please enter a valid email, like you@company.com'),
    message: (v) => (v ? '' : 'Please add a few details about your project'),
  };
  const fields = Object.keys(RULES).map((name) => form.elements[name]);
  const say = (text, good = false) => {
    note.textContent = text;
    note.hidden = !text;
    note.classList.toggle('is-good', good);
  };
  const mark = (el, text) => {
    const error = $(el.id + '-err');
    error.textContent = text;
    error.hidden = !text;
    el.setAttribute('aria-invalid', String(!!text));
  };
  const check = (el) => {
    const text = RULES[el.name](el.value.trim(), el);
    mark(el, text);
    return !text;
  };
  form.noValidate = true; // our messages instead of the browser's pop-ups
  fields.forEach((el) => {
    el.addEventListener('blur', () => { if (el.value.trim() || el.getAttribute('aria-invalid') === 'true') check(el); });
    el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') check(el); });
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sendBtn.disabled) return;
    say('');
    const wrong = fields.filter((el) => !check(el));
    if (wrong.length) { wrong[0].focus(); return; }
    if (location.protocol === 'file:') {
      say('The form needs a web server. Open this site at http://portfolio.test instead of opening the file directly.');
      return;
    }
    sendBtn.disabled = true;
    sendLabel.textContent = 'Sending…';
    try {
      const res = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
      const data = res.redirected ? { ok: res.ok } : await res.json().catch(() => null);
      if (res.ok && data && data.ok) {
        form.reset();
        fields.forEach((el) => el.removeAttribute('aria-invalid'));
        say("Thanks, your message is sent. I'll reply within 48 hours.", true);
        return;
      }
      const bad = fields.filter((el) => data && data.fields && data.fields[el.name]);
      bad.forEach((el) => mark(el, data.fields[el.name]));
      if (bad.length) bad[0].focus();
      else say((data && data.error) || FAILED);
    } catch (err) {
      say(FAILED);
    } finally {
      sendBtn.disabled = false;
      sendLabel.textContent = sendText;
    }
  });

  if (!motion) return;

  /* ============================================================
     MOTION
     ============================================================ */
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ---- Lenis smooth scroll, running on GSAP's clock so both move in the same frame ----
     Touch screens keep their own native scrolling. */
  const lenis = window.Lenis ? new Lenis({
    lerp: 0.09,                  // lower is smoother and slower to settle
    allowNestedScroll: true,     // the message box can still scroll by itself
    respectReducedMotion: false, // already decided above, together with the animation button
  }) : null;
  if (lenis) {
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href^="#"]:not(.skip)');
      if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = document.querySelector(link.hash);
      if (!target) return;
      e.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      lenis.scrollTo(target, {
        duration: 1.6,
        easing: (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2),
        onComplete: () => {
          // keyboard and screen reader users continue from the section they jumped to
          if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
          target.focus({ preventScroll: true });
        },
      });
    });
  }

  // wrap every word so it can be filled on its own
  const words = (el) => {
    const parts = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    return parts.map((word, i) => {
      const span = document.createElement('span');
      span.textContent = word;
      el.append(span, i < parts.length - 1 ? ' ' : '');
      return span;
    });
  };
  // wrap every letter; screen readers still get the whole sentence
  const letters = (el) => {
    const text = el.textContent.trim();
    const out = [];
    const box = document.createElement('span');
    box.setAttribute('aria-hidden', 'true');
    text.split(/[ \n\t]+/).forEach((word, i) => {
      if (i) box.append(' ');
      const w = document.createElement('span');
      w.className = 'lw';
      [...word].forEach((c) => {
        const s = document.createElement('span');
        s.textContent = c;
        w.append(s);
        out.push(s);
      });
      box.append(w);
    });
    el.setAttribute('aria-label', text);
    el.replaceChildren(box);
    if (el.classList.contains('title-fade')) {
      el.classList.add('is-split');
      // each letter shows its own slice of one gradient, so the colour runs across the whole title
      new ResizeObserver(() => {
        const spots = out.map((s) => [s.offsetLeft - el.offsetLeft, s.offsetTop - el.offsetTop]);
        const extra = parseFloat(getComputedStyle(el).fontSize) * 0.3; // room for commas and the J, which hang outside the title box
        out.forEach((s, i) => {
          s.style.backgroundSize = `${el.offsetWidth + extra * 2}px ${el.offsetHeight + extra * 2}px`;
          s.style.backgroundPosition = `${-spots[i][0] - extra}px ${-spots[i][1] - extra}px`;
        });
      }).observe(el);
    }
    return out;
  };

  /* ---- marquees ---- */
  const strip = new IntersectionObserver((es) => es.forEach((e) => { marquees.find((m) => m.box === e.target).seen = e.isIntersecting; }), { rootMargin: '100px' });
  marquees.forEach((m, i) => { m.dir = i % 2 ? -1 : 1; strip.observe(m.box); });
  let push = 0;
  gsap.ticker.add((time, ms) => {
    const v = lenis ? lenis.velocity : 0;
    push += (v - push) * 0.1;
    marquees.forEach((m) => {
      if (!m.seen) return;
      const half = m.list.scrollWidth / 2;
      m.x -= (m.speed * Math.min(ms, 50) / 1000 + Math.abs(push) * 0.35) * m.dir;
      m.x = gsap.utils.wrap(-half, 0, m.x);
      m.list.style.transform = `translate3d(${m.x}px,0,0)`;
    });
  });

  /* ---- intro screen, then the hero drops in ---- */
  const root = document.documentElement;
  const hero = gsap.timeline({ paused: true, defaults: { ease: 'back.out(1.7)' } })
    .from(letters(document.querySelector('h1')), { yPercent: 70, rotate: () => gsap.utils.random(-28, 28), scale: 0.4, opacity: 0, duration: 0.8, stagger: 0.022 }, 0)
    .from('.hero-kicker', { y: 20, opacity: 0, duration: 0.6, ease: 'power3.out' }, 0.2)
    .from('.tag em', { scale: 0, transformOrigin: (i) => (i === 1 || i === 2 ? 'right top' : 'left top'), duration: 0.7, stagger: 0.15 }, 0.8)
    .from('.tag svg', { scale: 0, duration: 0.5, stagger: 0.15 }, 0.75)
    .from('.hero-row > p', { y: 30, opacity: 0, duration: 0.8, ease: 'power3.out' }, 0.7)
    .from('.hire', { y: 120, rotate: -6, duration: 0.9 }, 0.7)
    .from('.hero-key .keycap', { y: 260, rotate: 40, duration: 1.1 }, 0.9)
    .from('.bar', { yPercent: -100, duration: 0.7, ease: 'power3.out', clearProps: 'all' }, 0.4);
  if (root.classList.contains('intro-on')) {
    try { sessionStorage.setItem('intro', '1'); } catch (e) {}
    const n = { v: 0 };
    gsap.timeline()
      .from('.loader-key', { scale: 0, rotate: -40, duration: 0.5, ease: 'back.out(2)' })
      .to(n, { v: 100, duration: 1, ease: 'power2.inOut', onUpdate: () => { $('loader-count').textContent = `${Math.round(n.v)}%`; } }, 0.1)
      .to('.loader-key .cap', { y: 22, duration: 0.13, yoyo: true, repeat: 1, ease: 'power2.out' })
      .to('#loader', { yPercent: -100, duration: 0.7, ease: 'expo.inOut' })
      .add(() => hero.play(), '-=0.35')
      .add(() => root.classList.remove('intro-on'));
  } else hero.play();

  /* ---- the laptop rises over the hero: brackets pop out, then each line of code is typed ---- */
  gsap.timeline({ scrollTrigger: { trigger: '.rise', start: 'top bottom', end: () => (innerWidth < 760 ? 'top 42%' : 'top 10%'), scrub: true } })
    .to('.hero-mid', { scale: 0.86, yPercent: -10, ease: 'none' }, 0)
    .to('.hero-row', { opacity: 0, ease: 'none', duration: 0.16 }, 0.12)
    .from('.bracket', { x: (i) => (i ? -1 : 1) * innerWidth * 0.16, scale: 0.5, rotate: (i) => (i ? -30 : 30), transformOrigin: '50% 50%', stagger: 0.06, ease: 'back.out(1.6)', duration: 0.35 }, 0.3)
    .from('.screen-code code', { clipPath: 'inset(0 100% 0 0)', stagger: 0.08, ease: 'steps(16)', duration: 0.12 }, 0.4);

  /* ---- headings tumble in letter by letter ---- */
  all('h2[data-letters]').forEach((h) => {
    gsap.from(letters(h), {
      yPercent: 60, rotate: 14, opacity: 0, duration: 0.6, stagger: { amount: 0.55 }, ease: 'back.out(1.8)',
      scrollTrigger: { trigger: h, start: 'top 86%' },
    });
  });

  /* ---- projects: picture drifts inside its frame ---- */
  all('.project').forEach((p, i) => {
    gsap.from(p, { y: 90, rotate: i % 2 ? 2.5 : -2.5, duration: 1.1, ease: 'power4.out', clearProps: 'transform', scrollTrigger: { trigger: p, start: 'top 92%' } });
    gsap.fromTo(p.querySelector('img'), { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: p, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---- text fills in as you read ---- */
  all('[data-fill]').forEach((el) => {
    gsap.fromTo(words(el), { opacity: 0.16 }, {
      opacity: 1, stagger: 0.1, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 52%', scrub: 0.4 },
    });
  });

  all('[data-stagger]').forEach((el) => {
    gsap.from(el.children, { y: 56, opacity: 0, duration: 1, stagger: 0.08, ease: 'power4.out', clearProps: 'all', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });

  /* ---- portrait: the panel opens, the braces spread apart, then he rises out of it ---- */
  gsap.timeline({ scrollTrigger: { trigger: '.about-photo', start: 'top 75%' } })
    .from('.about-panel', { clipPath: 'inset(100% 0 0 0)', duration: 0.9, ease: 'expo.inOut', clearProps: 'clipPath' }, 0)
    .from('.about-braces b', { xPercent: (i) => (i ? -70 : 70), opacity: 0, duration: 0.9, ease: 'back.out(1.5)' }, 0.6)
    .from('.about-me img', { yPercent: 100, duration: 1.1, ease: 'expo.out' }, 0.65)
    .from('.about-photo figcaption > *', { y: 16, opacity: 0, stagger: 0.08, duration: 0.5, ease: 'power3.out' }, 0.9);
  gsap.fromTo('.about-me', { yPercent: 5 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.about-photo', start: 'top bottom', end: 'center center', scrub: true } });

  /* ---- toolkit: groups light up in turn while you scroll past, until you pick one ---- */
  let picked = false;
  toolChips.forEach((c) => c.addEventListener('click', () => { picked = true; }));
  ScrollTrigger.create({
    trigger: '#cloud', start: 'top 70%', end: 'bottom 30%',
    onUpdate: (s) => {
      if (picked) return;
      const chip = toolChips[Math.min(toolChips.length - 1, Math.floor(s.progress * toolChips.length))];
      if (chip.getAttribute('aria-pressed') !== 'true') showTools(chip);
    },
  });

  /* ---- services: each card plays a small demo, and replays on hover ---- */
  const build = {
    'demo-theme': (d, t) => t
      .from(d('.d-win'), { y: 48, opacity: 0, duration: 0.7 })
      .from(d('.d-nav > *'), { y: -14, opacity: 0, stagger: 0.06, duration: 0.4 }, '-=0.3')
      .from(d('.d-hero'), { y: -90, rotate: -5, opacity: 0, duration: 0.7, ease: 'back.out(1.4)' })
      .from(d('.d-tag'), { scale: 0.6, opacity: 0, duration: 0.35 }, '-=0.2')
      .from(d('.d-hero > :not(.d-tag)'), { scaleX: 0, transformOrigin: 'left', stagger: 0.09, duration: 0.5 }, '-=0.2')
      .from(d('.d-cols b'), { y: 70, opacity: 0, stagger: 0.1, duration: 0.6, ease: 'back.out(1.6)' }, '-=0.3'),
    'demo-plugin': (d, t) => {
      t.from(d('.d-row'), { x: 70, opacity: 0, stagger: 0.1, duration: 0.7 });
      d('.d-switch').forEach((s, i) => {
        t.from(s, { backgroundColor: '#cfc6a6', duration: 0.3 }, 0.7 + i * 0.3)
          .from(s.firstElementChild, { x: 0, duration: 0.4, ease: 'back.out(2)' }, 0.7 + i * 0.3);
      });
    },
    'demo-care': (d, t) => {
      t.from(d('.d-task'), { y: 48, opacity: 0, stagger: 0.1, duration: 0.7 });
      d('.d-task').forEach((row, i) => {
        t.from(row.querySelector('.d-bar b'), { scaleX: 0, duration: 0.8, ease: 'power2.inOut' }, 0.5 + i * 0.35)
          .from(row.querySelector('.d-check'), { scale: 0, duration: 0.45, ease: 'back.out(2.4)' }, 1.2 + i * 0.35);
      });
    },
    'demo-app': (d, t) => {
      t.from(d('pre'), { y: 48, opacity: 0, duration: 0.7 });
      d('.d-line').forEach((l) => t.from(l, { clipPath: 'inset(0 100% 0 0)', duration: 0.65, ease: 'steps(26)' }, '>-0.02'));
    },
  };
  all('.service').forEach((card) => {
    const demo = card.querySelector('.demo');
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'power4.out' } });
    build[demo.classList[1]](gsap.utils.selector(demo), tl);
    gsap.from(card, { y: 60, opacity: 0, duration: 0.9, ease: 'power4.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: card, start: 'top 94%' } });
    if (card.open) ScrollTrigger.create({ trigger: demo, start: 'top 80%', once: true, onEnter: () => tl.play() });
    else tl.progress(0);
    card.addEventListener('toggle', () => { if (card.open) tl.restart(); });
  });

  /* ---- code unrolls ---- */
  ScrollTrigger.create({ trigger: '.code-block', start: 'top 72%', once: true, onEnter: () => unroll(document.querySelector('[data-pane]:not([hidden])')) });

  /* ---- timeline draws itself ---- */
  all('.timeline').forEach((list) => {
    const fill = document.createElement('li');
    fill.className = 'timeline-fill';
    fill.setAttribute('aria-hidden', 'true');
    list.prepend(fill);
    gsap.from(fill, { scaleY: 0, ease: 'none', scrollTrigger: { trigger: list, start: 'top 62%', end: 'bottom 62%', scrub: 0.3 } });
    all('.job', list).forEach((job) => {
      job.classList.add('is-ahead');
      ScrollTrigger.create({ trigger: job, start: 'top 62%', onEnter: () => job.classList.remove('is-ahead'), onLeaveBack: () => job.classList.add('is-ahead') });
      gsap.from(job.querySelector('div'), { y: 40, opacity: 0, duration: 0.9, ease: 'power4.out', scrollTrigger: { trigger: job, start: 'top 86%' } });
    });
  });

  /* ---- green finale tips up into place, the name rises, the code key pops up behind it ---- */
  gsap.fromTo('#finale', { clipPath: 'inset(0% 4% 0% 4% round 60px 60px 0px 0px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px 0px 0px 0px)', ease: 'none', scrollTrigger: { trigger: '#finale', start: 'top bottom', end: 'top 20%', scrub: true } });
  gsap.from('#wordmark span', { yPercent: 105, duration: 1, stagger: 0.06, ease: 'back.out(1.3)', scrollTrigger: { trigger: '.mark', start: 'top 88%' } });
  gsap.from('.mark-key', { yPercent: 110, rotate: 12, duration: 0.9, delay: 0.7, ease: 'back.out(1.5)', scrollTrigger: { trigger: '.mark', start: 'top 88%' } });
  all('.quotes figure').forEach((f, i) => gsap.from(f, { y: 120, rotate: i ? 6 : -6, duration: 1.1, ease: 'back.out(1.3)', scrollTrigger: { trigger: f, start: 'top 94%' } }));
  gsap.from('.faq details', { y: 50, opacity: 0, duration: 0.7, stagger: 0.07, ease: 'back.out(1.4)', clearProps: 'all', scrollTrigger: { trigger: '.faq', start: 'top 85%' } });
  gsap.from('.code-tab', { yPercent: 110, duration: 0.7, stagger: 0.1, ease: 'back.out(1.5)', clearProps: 'all', scrollTrigger: { trigger: '.folder', start: 'top 85%' } });

  /* ---- desktop only: sideways case study ---- */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px) and (min-height: 620px)', () => {
    const section = document.querySelector('.case');
    const track = section.querySelector('.case-track');
    section.classList.add('hz');
    const dist = () => track.scrollWidth - innerWidth;
    const measure = () => { section.style.height = `${dist() + innerHeight}px`; };
    measure();
    ScrollTrigger.addEventListener('refreshInit', measure);
    const move = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: lenis ? true : 0.5, invalidateOnRefresh: true } });
    gsap.to('.case-progress b', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: lenis ? true : 0.5 } });
    const side = (trigger, start, end) => ({ trigger, containerAnimation: move, start, end, scrub: true });
    gsap.from('.case-shot > div', { clipPath: 'inset(18% 22% 18% 22% round 10px)', ease: 'none', scrollTrigger: side('.case-shot', 'left right', 'left 30%') });
    gsap.fromTo('.case-shot img', { xPercent: 0 }, { xPercent: -13, ease: 'none', scrollTrigger: side('.case-shot', 'left right', 'right left') });
    all('.case-steps > div').forEach((el, i) => gsap.from(el, { y: 180 + i * 60, rotate: 12, ease: 'none', scrollTrigger: side(el, 'left 105%', 'left 62%') }));
    all('.case-list li').forEach((el, i) => gsap.from(el, { x: 120 + i * 90, opacity: 0, ease: 'none', scrollTrigger: side('.case-list', 'left right', 'left 55%') }));
    all('[data-count]').forEach((el) => {
      const n = { v: 0 };
      gsap.to(n, { v: Number(el.dataset.count), duration: 1.6, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(n.v); }, scrollTrigger: { trigger: '.case-results', containerAnimation: move, start: 'left 70%' } });
    });

    return () => {
      ScrollTrigger.removeEventListener('refreshInit', measure);
      section.classList.remove('hz');
      section.style.height = '';
      all('[data-count]').forEach((el) => { el.textContent = el.dataset.count; });
    };
  });

  /* ---- mouse only: cursor label, index preview, tilt, magnetic buttons ---- */
  if (mouse) {
    /* every pair of eyes follows the pointer; tags drift with it */
    const drift = all('[data-drift]').map((el) => ({ d: Number(el.dataset.drift), x: gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3' }), y: gsap.quickTo(el, 'y', { duration: 0.9, ease: 'power3' }) }));
    addEventListener('pointermove', (e) => {
      if (scrollY < innerHeight) drift.forEach((t) => { t.x((e.clientX / innerWidth - 0.5) * t.d * 2); t.y((e.clientY / innerHeight - 0.5) * t.d * 2); });
    });

    const cursor = $('cursor');
    const cx = gsap.quickTo(cursor, 'x', { duration: 0.45, ease: 'power3' });
    const cy = gsap.quickTo(cursor, 'y', { duration: 0.45, ease: 'power3' });
    gsap.set(cursor, { scale: 0, autoAlpha: 1 });
    let label = null;
    const point = (e) => {
      const host = e.target.closest?.('[data-cursor]');
      if (host === label) return;
      label = host;
      if (host) cursor.textContent = host.dataset.cursor;
      gsap.to(cursor, { scale: host ? 1 : 0, duration: 0.4, ease: 'power3.out', overwrite: 'auto' });
    };
    let at = null;
    addEventListener('pointermove', (e) => { at = e; cx(e.clientX); cy(e.clientY); point(e); });
    // the page can move under a still mouse, so check again while scrolling
    addEventListener('scroll', () => { if (at) point({ target: document.elementFromPoint(at.clientX, at.clientY) || document.body }); }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => { label = null; gsap.to(cursor, { scale: 0, duration: 0.3 }); });

    const peek = $('peek');
    const px = gsap.quickTo(peek, 'x', { duration: 0.6, ease: 'power3' });
    const py = gsap.quickTo(peek, 'y', { duration: 0.6, ease: 'power3' });
    const pr = gsap.quickTo(peek, 'rotation', { duration: 0.6, ease: 'power3' });
    const list = document.querySelector('.work-index');
    all('a', list).forEach((a) => a.addEventListener('mouseenter', () => {
      peek.src = a.dataset.img;
      gsap.fromTo(peek, { scale: 0.9 }, { scale: 1, duration: 0.5, ease: 'power3.out' });
    }));
    list.addEventListener('mousemove', (e) => {
      px(Math.min(e.clientX + 32, innerWidth - peek.offsetWidth - 16));
      py(e.clientY - peek.offsetHeight / 2);
      pr(gsap.utils.clamp(-8, 8, e.movementX * 0.6));
    });
    list.addEventListener('mouseenter', () => gsap.to(peek, { autoAlpha: 1, duration: 0.25 }));
    list.addEventListener('mouseleave', () => gsap.to(peek, { autoAlpha: 0, duration: 0.25 }));

    all('[data-tilt]').forEach((card) => {
      const enter = (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      };
      card.addEventListener('mouseenter', enter);
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        gsap.to(card, { rotateY: ((e.clientX - r.left) / r.width - 0.5) * 9, rotateX: (0.5 - (e.clientY - r.top) / r.height) * 9, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
      });
      card.addEventListener('mouseleave', (e) => { enter(e); gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.8, ease: 'power3.out', overwrite: 'auto' }); });
    });

    all('a.btn').forEach((b) => {
      b.addEventListener('mousemove', (e) => {
        const r = b.getBoundingClientRect();
        gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.16, y: (e.clientY - r.top - r.height / 2) * 0.28, duration: 0.4, ease: 'power3.out', overwrite: 'auto' });
      });
      b.addEventListener('mouseleave', () => gsap.to(b, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.5)', overwrite: 'auto' }));
    });
  }

  // fonts and FAQ answers change heights, so measure again
  document.fonts?.ready.then(refresh);
  all('.faq details, .service').forEach((d) => d.addEventListener('toggle', () => setTimeout(refresh, 650)));
})();
