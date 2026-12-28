/* WordPress.org plugins: finds new plugins on the profiles below and shows them by themselves.
   index.html   a card is added to "Plugins on WordPress.org"
   resume.html  the name is added to the "WordPress.org plugins" box
   Both pages   every [data-wporg-count] number goes up ("word" writes it as a word: seven)

   A profile's list holds the plugins it owns and the ones where it is named as a contributor.
   The answer is kept in this browser for 6 hours. If WordPress.org can't be reached, the page stays as written. */
(() => {
  const PROFILES = ['rsrussell', 'abusayedrussell'];
  // already written in the pages by hand; add the slug here after giving a new plugin its own text in index.html and resume.html,
  // and raise the numbers in the [data-wporg-count] elements to match
  const WRITTEN = ['webpies-mega-menu', 'droit-elementor-addons', 'ajax-woosearch', 'image-optimizers', 'r-s-contact-form', 'wp-post-type-widget', 'comments-wpdesign'];
  const KEY = 'wporg-plugins', KEEP = 6 * 60 * 60 * 1000;
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const all = (sel) => [...document.querySelectorAll(sel)];
  const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };

  // names and descriptions arrive with HTML entities (&amp;, &#8211;)
  const plain = (s) => new DOMParser().parseFromString(String(s || ''), 'text/html').body.textContent.trim();
  const tidy = (p) => ({
    slug: p.slug,
    name: plain(p.name).split(/\s+[–—|-]\s+|:\s/)[0], // "WebPies Mega Menu – Dropdown, Sticky…" → "WebPies Mega Menu"
    about: plain(p.short_description),
    installs: Number(p.active_installs) || 0,
  });

  const card = (p) => {
    const li = make('li'); li.dataset.wporgAuto = '';
    const a = make('a', 'plugin'); a.href = `https://wordpress.org/plugins/${p.slug}/`; a.target = '_blank'; a.rel = 'noopener'; a.dataset.tilt = '';
    const top = make('div', 'plugin-top'), mark = make('span', 'plugin-mark'), head = make('div');
    mark.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-code"/></svg>';
    head.append(make('h3', '', p.name), make('p', '', p.installs ? `${p.installs.toLocaleString('en')}+ installs` : 'WordPress plugin'));
    top.append(mark, head);
    a.append(top, make('p', '', p.about));
    li.append(a);
    return li;
  };

  let shown = '[]';
  const show = (plugins) => {
    const fresh = plugins.filter((p) => !WRITTEN.includes(p.slug));
    // while the résumé is being edited nothing changes under the cursor (and nothing automatic is saved into the edits)
    if (JSON.stringify(fresh) === shown || document.documentElement.classList.contains('editing')) return;
    shown = JSON.stringify(fresh);
    all('[data-wporg-auto]').forEach((n) => n.remove());
    all('[data-wporg-cards]').forEach((ul) => ul.append(...fresh.map(card)));
    all('[data-wporg-names]').forEach((n) => { n.textContent = fresh.map((p) => `, ${p.name}`).join(''); });
    const total = WRITTEN.length + fresh.length;
    all('[data-wporg-count]').forEach((n) => {
      n.textContent = n.dataset.wporgCount === 'word' && WORDS[total] || total;
      if (n.dataset.count) n.dataset.count = total;
    });
    window.ScrollTrigger?.refresh(); // the page may be taller now
  };

  const load = async (profile) => {
    const q = new URLSearchParams({ action: 'query_plugins', 'request[author]': profile, 'request[per_page]': '100' });
    const r = await fetch(`https://api.wordpress.org/plugins/info/1.2/?${q}`);
    if (!r.ok) throw new Error(r.status);
    return (await r.json()).plugins;
  };

  let kept = null;
  try { kept = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (Array.isArray(kept?.plugins)) show(kept.plugins); else kept = null;
  if (kept && Date.now() - kept.t < KEEP) return;

  Promise.all(PROFILES.map(load)).then((lists) => {
    const bySlug = new Map(lists.flat().filter((p) => /^[a-z0-9-]+$/.test(p.slug)).map((p) => [p.slug, tidy(p)]));
    const plugins = [...bySlug.values()];
    try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), plugins })); } catch (e) {}
    show(plugins);
  }).catch(() => {});
})();
