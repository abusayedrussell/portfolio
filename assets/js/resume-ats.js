/* ATS check for the résumé.
   ATS = the software job sites use to read résumés into fields before a person sees them.
   - builds a plain, one-column version from whatever is on the page now (edits included); it is what the "ATS" print style prints
   - the "ATS check" panel: format checks with fixes, scan again, matching against a pasted job ad, and the exact text a scanner gets.
     Fixes are saved through the résumé editor (resume-edit.js) in this browser; "Download resume.html" publishes them
   Everything runs in this browser; the job ad is never sent anywhere.

   The button shows on your own computer, and on any browser where you once opened resume.html?ats (or ?edit). Shift+A hides / shows it. */
(() => {
  const OWNER = 'resume-owner', ATS_ON = 'resume-ats-on', HIDDEN = 'resume-ats-btn-hidden';
  const FILE = 'Abu_Sayed_Russell_Resume_ATS.pdf';
  const ls = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
    del: (k) => { try { localStorage.removeItem(k); } catch (e) {} },
  };
  const ss = {
    get: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} },
    del: (k) => { try { sessionStorage.removeItem(k); } catch (e) {} },
  };
  const $ = (id) => document.getElementById(id);
  const all = (sel, root = document) => [...root.querySelectorAll(sel)];
  const html = document.documentElement;
  const paper = $('read-view'), doc = $('doc');
  if (!paper || !doc) return;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const toast = (text) => { const t = $('toast'); if (!t) return; t.textContent = text; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2600); };
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  /* ---------- 1. read the résumé into plain data ---------- */
  const shown = (n) => !n.closest('[data-hidden]');
  const txt = (n) => {
    if (!n) return '';
    const c = n.cloneNode(true);
    c.querySelectorAll('button, svg, .ed-ui').forEach((x) => x.remove());
    return c.textContent.replace(/\s+/g, ' ').trim();
  };
  const pick = (sel, root) => all(sel, root).filter(shown);
  const bareUrl = (h) => h.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

  const read = () => {
    const d = { name: txt(paper.querySelector('.hero h1')), role: txt(paper.querySelector('.hero .role')), contact: [], sections: [] };
    pick('.hero .contact li', paper).forEach((li) => {
      const a = li.querySelector('a'), t = txt(li), href = a?.getAttribute('href') || '';
      // a link shown only as a word ("LinkedIn") says nothing in plain text, so its address is written out
      if (/^https?:/.test(href) && !/maps\.google/.test(href) && !t.includes('.')) d.contact.push({ label: t, text: bareUrl(href), href });
      else if (/^https?:/.test(href) && !/maps\.google/.test(href)) d.contact.push({ label: /^wordpress\.org( \(.+\))?$/i.test(t) ? t : '', text: bareUrl(href), href });
      else d.contact.push({ label: '', text: t, href: /^(mailto|tel):/.test(href) ? href : '' });
    });
    all('section', doc).filter((s) => shown(s) && s.querySelector('h2')).forEach((s) => {
      const sec = { title: txt(s.querySelector('h2')), blocks: [] };
      const add = (b) => sec.blocks.push(b);
      const list = (root) => { const items = pick('ul.dots > li', root).map(txt).filter(Boolean); if (items.length) add({ t: 'ul', items }); };
      if (s.querySelector('.skills')) {
        pick('.skills > div', s).forEach((r) => {
          const chips = pick('.chip, .ed-chip', r).map(txt).filter(Boolean);
          const raw = r.querySelector('[data-skills]')?.dataset.skills.split('|') || [];
          add({ t: 'skills', label: txt(r.querySelector('dt')), items: chips.length ? chips : raw });
        });
      } else if (s.querySelector('.jobs')) {
        pick('.job', s).forEach((j) => {
          const [company, ...place] = txt(j.querySelector('.org')).split('·').map((x) => x.trim());
          add({ t: 'job', title: txt(j.querySelector('h3')), company, place: place.join(', '), dates: (j.querySelector('time')?.firstChild?.textContent || '').trim().replace(/\s*[–—]\s*/g, ' - '), start: j.dataset.start, end: j.dataset.end, items: pick('ul.dots > li', j).map(txt).filter(Boolean) });
        });
      } else if (s.querySelector('.projects')) {
        pick('.project', s).forEach((p) => add({ t: 'project', title: txt(p.querySelector('h3')), text: pick('p', p).map(txt).join(' '), links: pick('.links a', p).map((a) => ({ text: txt(a), href: a.href })) }));
      } else if (s.querySelector('.edu')) {
        pick('.edu > li', s).forEach((e) => add({ t: 'edu', title: txt(e.querySelector('b')), school: txt(e.querySelector('span')), year: txt(e.querySelector('time')) }));
      } else {
        const ps = pick('p:not(.hint)', s).map(txt).filter(Boolean);
        if (!ps.length && !s.querySelector('ul.dots')) pick('.stats > div', s).forEach((x) => add({ t: 'p', text: `${txt(x.querySelector('b'))} ${txt(x.querySelector('span'))}`.trim() }));
        ps.forEach((text) => add({ t: 'p', text }));
        list(s);
      }
      if (sec.blocks.length) d.sections.push(sec);
    });
    return d;
  };

  /* ---------- 2. the plain version: as text, and as the page the "ATS" print style prints ---------- */
  const contactLine = (c) => (c.label ? `${c.label}: ${c.text}` : c.text);
  const toText = (d) => {
    const out = [d.name, d.role, '', ...d.contact.map(contactLine), ''];
    d.sections.forEach((s) => {
      out.push(s.title.toUpperCase());
      s.blocks.forEach((b) => {
        if (b.t === 'p') out.push(b.text);
        if (b.t === 'ul') b.items.forEach((i) => out.push('- ' + i));
        if (b.t === 'skills') out.push(`${b.label}: ${b.items.join(', ')}`);
        if (b.t === 'job') out.push(b.title, [b.company, b.place].filter(Boolean).join(', '), b.dates, ...b.items.map((i) => '- ' + i), '');
        if (b.t === 'project') out.push([b.title, b.text].filter(Boolean).join(': '), ...(b.links.length ? [b.links.map((l) => l.text).join(', ')] : []), '');
        if (b.t === 'edu') out.push([b.title, b.school, b.year].filter(Boolean).join(', '));
      });
      out.push('');
    });
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  };

  const sheet = el('div'); sheet.id = 'ats-doc'; sheet.setAttribute('aria-hidden', 'true');
  document.body.append(sheet);
  const build = () => {
    const d = read();
    const link = (l) => { if (!l.href) return document.createTextNode(l.text); const a = el('a', '', l.text); a.href = l.href; a.tabIndex = -1; return a; };
    const row = (cls, items) => { const p = el('p', cls); items.forEach((n, i) => { if (i) p.append(' | '); p.append(...[n].flat()); }); return p; };
    const ul = (items) => { const u = el('ul'); items.forEach((i) => u.append(el('li', '', i))); return u; };
    const c = d.contact.map((x) => (x.label ? [x.label + ': ', link(x)] : link(x)));
    const plain = d.contact.filter((x) => !/^https?:/.test(x.href)).length;
    sheet.replaceChildren(el('div', 'a-name', d.name), el('p', 'a-role', d.role), row('a-contact', c.slice(0, plain)), row('a-contact', c.slice(plain)));
    d.sections.forEach((s) => {
      sheet.append(el('h2', s.blocks[0].t === 'job' ? 'a-jobs' : '', s.title));
      s.blocks.forEach((b) => {
        if (b.t === 'p') sheet.append(el('p', '', b.text));
        if (b.t === 'ul') sheet.append(ul(b.items));
        if (b.t === 'skills') { const p = el('p', 'a-tight'); p.append(el('b', '', b.label + ': '), b.items.join(', ')); sheet.append(p); }
        if (b.t === 'job') sheet.append(el('h3', '', b.title), el('p', 'a-org', [b.company, b.place].filter(Boolean).join(', ')), el('p', 'a-dates', b.dates), ul(b.items));
        if (b.t === 'project') { const p = el('p'); p.append(el('b', '', b.title + ': '), b.text); if (b.links.length) { p.append(' '); b.links.forEach((l, i) => { if (i) p.append(', '); p.append(link(l)); }); } sheet.append(p); }
        if (b.t === 'edu') { const p = el('p', 'a-tight'); p.append(el('b', '', b.title), `, ${[b.school, b.year].filter(Boolean).join(', ')}`); sheet.append(p); }
      });
    });
    return d;
  };
  let pageTitle = null, asFile = ''; // asFile: the dark and light PDFs saved from the panel also get their site file name
  addEventListener('beforeprint', () => {
    const ats = html.classList.contains('print-ats');
    if (ats) build();
    if (!ats && !asFile) return;
    pageTitle = document.title; document.title = ats ? FILE.replace('.pdf', '') : asFile; // the name the browser suggests for the file
  });
  addEventListener('afterprint', () => { if (pageTitle !== null) document.title = pageTitle; pageTitle = null; asFile = ''; });
  build();

  /* ---------- everything below is only for you, not for visitors ---------- */
  const params = new URLSearchParams(location.search);
  if (params.has('ats')) {
    if (params.get('ats') === '0') ls.del(ATS_ON); else { ls.set(ATS_ON, '1'); ls.del(HIDDEN); }
    params.delete('ats');
    try { history.replaceState(null, '', location.pathname + (params.size ? '?' + params : '') + location.hash); } catch (e) {}
  }
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$|\.(test|localhost)$/.test(location.hostname) || location.protocol === 'file:';
  if (!local && ls.get(ATS_ON) !== '1' && ls.get(OWNER) !== '1') return;

  /* ---------- 3. format checks: each one looks at the real text ---------- */
  const VERBS = /^(led|ran|built|made|wrote|grew|cut|won|kept|set|taught|drove|oversaw|rebuilt|rewrote|sold|began|brought|gave|took|held|[a-z-]+ed)\b/i;
  const MON = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*';
  const DATES = new RegExp(`^${MON} \\d{4} - (${MON} \\d{4}|present|current|now)$`, 'i');
  // a number that says how much or how many; years, versions (PHP 8) and codes (301) don't count
  const hasNumber = (t) => /(^|[^\w])\d/.test(t.replace(/\b(19|20)\d\d\b|\b(30[12]|404|500)\b|\b(PHP|Bootstrap|Laravel|React|Vue|Angular|WordPress|Node\.js|Tailwind CSS|WCAG|HTTP)\s?\d[\d./]*/gi, ''));
  const wantNumbers = (points) => Math.min(5, Math.max(3, Math.round(points / 4)));
  const has = (d, re) => d.sections.some((s) => re.test(s.title));
  const check = (d, text) => {
    const out = [];
    const add = (id, ok, weight, title, note = '') => out.push({ id, ok, weight, title, note }); // ok: 1 pass, 0.5 improve, 0 fix
    const jobs = d.sections.flatMap((s) => s.blocks).filter((b) => b.t === 'job');
    const skills = d.sections.flatMap((s) => s.blocks).filter((b) => b.t === 'skills').flatMap((b) => b.items);
    const contact = d.contact.map((c) => c.text).join('\n');
    const words = text.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).length;

    add('name', d.name.split(' ').length > 1 ? 1 : 0, 5, 'Full name on the first line', d.name ? '' : 'Add your name at the top.');
    add('role', d.role ? 1 : 0, 5, 'Job title under the name', d.role ? '' : 'Add the job title you want, right under your name.');
    add('email', /[\w.+-]+@[\w-]+\.[\w.]+/.test(contact) ? 1 : 0, 8, 'Email address', /@/.test(contact) ? '' : 'Add your email address.');
    add('phone', /\+\d[\d\s()-]{7,}/.test(contact) ? 1 : /\d[\d\s()-]{7,}/.test(contact) ? 0.5 : 0, 6, 'Phone number with country code', /\+\d/.test(contact) ? '' : 'Write the phone number with its country code, like +880.');
    add('city', d.contact.some((c) => !/^https?:/.test(c.href) && /[a-z]+,\s*[a-z]+/i.test(c.text)) ? 1 : 0.5, 3, 'City and country', '');
    add('linkedin', /linkedin\.com\/in\//i.test(contact) ? 1 : 0.5, 3, 'LinkedIn address written out', /linkedin\.com/i.test(contact) ? '' : 'Add your LinkedIn link.');

    const missing = [['Summary', /summary|profile|about|objective/i], ['Experience', /experience|employment|work history/i], ['Skills', /skills|technolog/i], ['Education', /education|qualification/i]].filter(([, re]) => !has(d, re)).map(([n]) => n);
    add('heads', missing.length ? 0 : 1, 10, 'Standard section headings', missing.length ? `Not found: ${missing.join(', ')}. Use these plain words as headings.` : '');

    if (jobs.length) {
      const incomplete = jobs.filter((j) => !j.title || !j.company || !j.dates);
      add('jobinfo', incomplete.length ? 0 : 1, 10, 'Every job has a title, company and dates', incomplete.length ? `Incomplete: ${incomplete.map((j) => j.title || j.company || 'untitled job').join(', ')}.` : '');
      const badDates = jobs.filter((j) => !DATES.test(j.dates));
      add('dates', badDates.length ? 0 : 1, 8, 'Dates written as month and year', badDates.length ? `Change to a form like “Apr 2020 - Feb 2025”: ${badDates.map((j) => j.dates || j.company).join('; ')}.` : '');
      const ends = jobs.map((j) => j.end || ''); const ordered = ends.every((e, i) => !i || e <= ends[i - 1]);
      add('order', ordered ? 1 : 0.5, 5, 'Newest job first', ordered ? '' : 'Move the most recent job to the top.');
      const last = [...ends].sort().pop();
      if (/^\d{4}-\d\d$/.test(last)) {
        const now = new Date(), gap = (now.getFullYear() - Number(last.slice(0, 4))) * 12 + now.getMonth() + 1 - Number(last.slice(5));
        add('recent', gap <= 3 ? 1 : 0.5, 6, 'A current or recent job', gap <= 3 ? '' : `Your last job on the résumé ended ${plural(gap, 'month')} ago. If you are working now (freelance or your own product counts), add it with “Present” as the end date.`);
      }
      const bullets = jobs.flatMap((j) => j.items);
      const weak = bullets.filter((b) => !VERBS.test(b));
      add('verbs', !bullets.length ? 0 : weak.length / bullets.length <= 0.15 ? 1 : 0.5, 5, 'Points start with an action word', !bullets.length ? 'Add a few points under each job.' : weak.length / bullets.length <= 0.15 ? '' : `Start with a verb such as Built or Led: “${weak[0]}”`);
      const nums = bullets.filter(hasNumber).length;
      const want = wantNumbers(bullets.length);
      if (bullets.length) add('numbers', nums >= want ? 1 : nums ? 0.5 + 0.5 * (nums - 1) / (want - 1) : 0, 8, 'Results with numbers', nums >= want ? '' : `Only ${nums} of ${bullets.length} job points ${nums === 1 ? 'has' : 'have'} a number. Add real ones you can back up, such as sites delivered, load time before and after, or active installs. Aim for ${want}.`);
    } else add('jobs', 0, 30, 'Work experience found', 'Add your jobs in the Work experience section.');

    add('skills', skills.length >= 10 ? 1 : skills.length ? 0.5 : 0, 7, `${plural(skills.length, 'skill')} listed as plain text`, skills.length >= 10 ? '' : 'List at least 10 skills the jobs you want ask for.');
    const body = d.sections.filter((s) => !s.blocks.some((b) => b.t === 'skills')).map((s) => JSON.stringify(s.blocks)).join(' ').toLowerCase();
    const core = skills.map((s) => s.replace(/\(.*?\)/g, '').replace(/\s+\d+(\/\d+)?$/, '').trim()).filter((s) => s && s.split(' ').length <= 2);
    const proved = core.filter((s) => body.includes(s.toLowerCase()));
    if (core.length) add('proved', proved.length / core.length >= 0.5 ? 1 : 0.5, 5, 'Skills also show up in your work', `${proved.length} of ${core.length} short skill names also appear in your jobs, projects or summary.${proved.length / core.length >= 0.5 ? '' : ' Mention the main ones where you used them.'}`);

    add('length', words >= 350 && words <= 1100 ? 1 : 0.5, 5, `Length: ${words} words`, words < 350 ? 'A little short. Add detail to your recent jobs.' : words > 1100 ? 'Long. Trim older jobs and projects.' : '');
    const odd = [...new Set(text.match(/[^\x20-\x7E\n\u00A0-\u024F\u2010-\u2015\u2018-\u201D\u2022\u2026€]/g) || [])];
    add('symbols', odd.length ? 0.5 : 1, 5, 'No symbols a scanner may drop', odd.length ? `Replace these characters: ${odd.join(' ')}` : '');
    return out;
  };
  const scoreOf = (list) => Math.round(list.reduce((n, c) => n + c.ok * c.weight, 0) / list.reduce((n, c) => n + c.weight, 0) * 100);

  /* ---------- 4. job ad match ---------- */
  // name shown | other ways it is written (lower case)
  const TERMS = `WordPress|wp;PHP;Laravel;CodeIgniter;Symfony;React|reactjs,react.js;Next.js|nextjs;Vue.js|vue,vuejs;Nuxt|nuxt.js;Angular|angularjs;Svelte;JavaScript|js,es6,ecmascript;TypeScript;jQuery;Node.js|nodejs,node;Express.js|express,expressjs;HTML|html5;CSS|css3;Sass|scss;Less;Tailwind CSS|tailwind,tailwindcss;Bootstrap|bootstrap 5;MySQL;MariaDB;PostgreSQL|postgres;MongoDB|mongo;Redis;SQL;GraphQL;REST API|rest apis,restful,rest,restful api,restful apis;AJAX;JSON;XML;WooCommerce|woo commerce;Shopify;Liquid;Magento;Drupal;Joomla;Webflow;Wix;Squarespace;PrestaShop;Elementor;Divi;Gutenberg|block editor,gutenberg blocks;ACF|advanced custom fields;WPBakery;Beaver Builder;Bricks;Oxygen;Headless WordPress|headless wp,headless cms;Theme development|custom theme,custom themes,custom theme development,wordpress themes,theme & plugin development;Plugin development|custom plugin,custom plugins,custom plugin development,wordpress plugins,theme & plugin development;Custom post types|custom post type,cpt;WP_Query;Hooks|actions & filters,actions and filters;Shortcodes|shortcode;Multisite|wordpress multisite;WP-CLI|wp cli;WPML;Multilingual|translation;SEO|search engine optimization;Technical SEO;On-page SEO|on page seo;Schema markup|structured data,json-ld,schema;Yoast SEO|yoast;Rank Math;Google Analytics|ga4;Google Search Console|search console;Google Tag Manager|gtm;Core Web Vitals;PageSpeed|page speed,page-speed,pagespeed insights,performance optimization,speed optimization,website performance;Caching|cache;CDN;Cloudflare;Lazy loading;Image optimization;Git|version control;GitHub;GitLab;Bitbucket;CI/CD|continuous integration,ci cd;Docker;Kubernetes;AWS|amazon web services;Azure;Google Cloud|gcp;DigitalOcean;Linux|ubuntu;Nginx;Apache;cPanel;WHM;Composer;npm;Yarn;Webpack;Vite;Gulp;PHPUnit;Unit testing|unit tests;Jest;Cypress;OOP|object-oriented,object oriented;MVC;API integration|api integrations,third-party apis,third-party integrations;Payment gateway|payment gateways,payment integration;Stripe;PayPal;Responsive design|responsive,mobile-first,mobile first;Cross-browser|cross browser,browser compatibility;Accessibility|wcag,a11y,ada compliance;Web security|security best practices,secure coding,website security;Figma;Adobe XD;Photoshop|adobe photoshop;Sketch;UI/UX|ui,ux,user experience,user interface;Pixel-perfect|pixel perfect;Agile;Scrum;Kanban;Jira;Trello;Asana;Slack;Code review|code reviews;Debugging|troubleshooting,debug;Documentation;Database design|database schema;E-commerce|ecommerce,online store;SaaS;Email templates|html email;HubSpot;Salesforce;Zapier;Mailchimp;Klaviyo;Python;Django;Java;Spring;Ruby;Rails|ruby on rails;C#;.NET|asp.net;Go|golang;Flutter;React Native;Swift;Kotlin;AI|artificial intelligence;ChatGPT|openai;Remote|remotely,work from home;Communication|communication skills;Team player|teamwork,collaboration,collaborate;Problem solving|problem-solving;Leadership|lead a team,team lead;Mentoring|mentor,mentorship;Time management;Client communication|client-facing,clients,stakeholders;English;Bachelor's degree|bachelor,bachelors,bsc,b.sc,b.sc.,bs degree,computer science`
    .split(';').map((t) => { const [name, alt] = t.split('|'); return { name, forms: [name.toLowerCase(), ...(alt ? alt.split(',') : [])] }; });
  const CASED = new Set(['Go', 'Less', 'Slack', 'Spring', 'Swift', 'Sketch', 'Bricks', 'Oxygen', 'Express.js', 'React', 'Liquid', 'Rails']); // also ordinary words: count only with a capital
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const finder = (form, cased) => new RegExp(`(?<![\\w.#+])${cased ? `(?:${esc(form[0].toUpperCase() + form.slice(1))}|${esc(form.toUpperCase())})` : esc(form)}(?![\\w+#])`, cased ? 'g' : 'gi');
  // longest wording first, and no part of the text counts twice ("REST API" is not also "REST")
  const count = (text, t) => {
    const taken = [];
    [...t.forms].sort((a, b) => b.length - a.length).forEach((f) => {
      for (const m of text.matchAll(finder(f, CASED.has(t.name) && f.length < 8))) {
        const a = m.index, b = a + m[0].length;
        if (f === 'express' && /(^|[.!?\n])\s*$/.test(text.slice(0, a))) continue; // "Express yourself" at the start of a sentence
        if (!taken.some(([x, y]) => a < y && b > x)) taken.push([a, b]);
      }
    });
    return taken.length;
  };
  const STOP = new Set(`the and for with you your our are will have has this that from who what when they their them all any can able not but must should would could work working works role job team teams company experience years year skills skill strong good great excellent knowledge ability including include includes such etc well new more than other others about across into over using use used within high quality projects project looking join please apply position candidate candidates requirements required responsibilities preferred plus full time part based ensure develop developer developers development developing build building create creating maintain maintaining understanding business best practices one two three per week day month salary benefits offer offers also both each every some most while where which how why its it's we're you'll we'll let need needs web website websites site sites code technical design designs designer support help make making own like love world people environment opportunity related field degree minimum least proven familiarity proficient proficiency solid hands-on ideal nice bonus different various multiple existing ongoing provide provides through between during after before own out own key highly very real best being been was were may might just only then there here these those his her she him get got take send email resume cv cover letter application applicants tasks task issues features feature solutions solution clean fast modern latest`.split(/\s+/));
  const match = (ad, text) => {
    const found = [], missing = [];
    TERMS.forEach((t) => { const n = count(ad, t); if (n) (count(text, t) ? found : missing).push({ name: t.name, n }); });
    // words the ad repeats that aren't in the list above
    const known = [...found, ...missing].flatMap((f) => TERMS.find((t) => t.name === f.name).forms).join(' ');
    const freq = {};
    (ad.toLowerCase().match(/[a-z][a-z+#.-]{2,}[a-z+#]/g) || []).forEach((w) => { if (!STOP.has(w) && !known.includes(w)) freq[w] = (freq[w] || 0) + 1; });
    const low = text.toLowerCase();
    const extra = Object.entries(freq).filter(([w, n]) => n >= 2 && !low.includes(w.replace(/(ing|ed|s)$/, ''))).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, n]) => ({ name, n }));
    const byN = (a, b) => b.n - a.n;
    // a term the ad repeats counts for more, up to three times
    const w = (l) => l.reduce((s, x) => s + Math.min(3, x.n), 0);
    const total = w(found) + w(missing);
    const need = Math.max(0, ...[...ad.matchAll(/(\d{1,2})\s*\+?\s*(?:-|–|to)?\s*(?:\d{1,2})?\s*\+?\s*(?:years|yrs)/gi)].map((m) => Number(m[1])).filter((n) => n <= 20));
    const mine = Number((text.match(/(\d+)\+? years/) || [])[1] || 0);
    return { found: found.sort(byN), missing: missing.sort(byN), extra, pct: total ? Math.round(w(found) / total * 100) : null, need, mine };
  };

  /* ---------- 5. the panel ---------- */
  const IC = {
    scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 12.5l2.7 2.7L16 9.5"/>',
    off: '<path d="M3 3l18 18M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.3 6.4A16.6 16.6 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 5-1.4M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    yes: '<path d="M5 12l5 5 9-10"/>', mid: '<path d="M12 6v7M12 17.5v.01"/>', no: '<path d="M6 6l12 12M18 6 6 18"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
    again: '<path d="M20 11a8 8 0 0 0-14.3-4.3L4 8.5M4 4v4.5h4.5M4 13a8 8 0 0 0 14.3 4.3l1.7-1.8M20 20v-4.5h-4.5"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  };
  const icon = (k) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
  const panel = el('dialog', 'keys ats'); panel.id = 'ats'; panel.setAttribute('aria-labelledby', 'ats-title'); panel.setAttribute('data-lenis-prevent', '');
  panel.innerHTML = `
    <div class="ats-head">
      <div class="ats-score" id="ats-score"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/><circle class="v" cx="40" cy="40" r="34" pathLength="100"/></svg><b></b></div>
      <div class="ats-sumbox"><h2 id="ats-title">ATS check</h2><p id="ats-sum" role="status"></p><p class="ats-when" id="ats-when"></p></div>
      <button type="button" class="ats-scan" data-ats="scan">${icon('again')}Scan again</button>
      <button type="button" class="ats-x" data-ats="close" aria-label="Close">${icon('x')}</button>
    </div>
    <div class="ats-tabs" role="tablist" aria-label="ATS check">
      <button type="button" role="tab" id="ats-t1" aria-controls="ats-p1">Format</button>
      <button type="button" role="tab" id="ats-t2" aria-controls="ats-p2">Job match</button>
      <button type="button" role="tab" id="ats-t3" aria-controls="ats-p3">Scanned text</button>
    </div>
    <div class="ats-body">
      <div role="tabpanel" id="ats-p1" aria-labelledby="ats-t1"></div>
      <div role="tabpanel" id="ats-p2" aria-labelledby="ats-t2">
        <label class="ats-label" for="ats-ad">Paste the job ad</label>
        <textarea id="ats-ad" rows="6" placeholder="Paste the full job description here…"></textarea>
        <p class="ats-small">Compared in this browser only. The ad is never sent anywhere.</p>
        <div id="ats-res" aria-live="polite"></div>
      </div>
      <div role="tabpanel" id="ats-p3" aria-labelledby="ats-t3"><p class="ats-small">This is the text in the ATS version, in the order a scanner reads it.</p><pre id="ats-text" tabindex="0"></pre></div>
    </div>
    <div class="ats-foot">
      <a class="go" id="ats-dl" href="${FILE}" download="${FILE}">Download ATS PDF</a>
      <button type="button" data-ats="copy">Copy text</button>
      <button type="button" class="ats-hide" data-ats="hide">${icon('off')}Hide ATS button</button>
    </div>`;
  document.body.append(panel);

  const tabs = all('[role="tab"]', panel);
  const tab = (i, focus) => {
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; $('ats-p' + (k + 1)).hidden = k !== i; });
    panel.querySelector('.ats-body').scrollTop = 0;
    if (focus) tabs[i].focus();
  };
  /* ---------- 5a. score, history and scanning ---------- */
  const HISTORY = 'resume-ats-history', UNDO = 'resume-ats-undo', SKIP = 'resume-ats-skip';
  const json = (k, or) => { try { return JSON.parse(ls.get(k)) || or; } catch (e) { return or; } };
  const E = window.resumeEdit;
  const loadedEdit = E?.saved()?.t || 0;
  let data, text, list, score;
  const active = (l) => { const skip = json(SKIP, []); return l.filter((c) => c.ok === 1 || !skip.includes(c.id)); };
  const rate = (d) => scoreOf(active(check(d, toText(d))));
  // points each open item costs, in whole numbers that add up to exactly what is missing from 100
  const costs = (l, total) => {
    const sum = l.reduce((n, c) => n + c.weight, 0);
    const rows = l.filter((c) => c.ok < 1).map((c) => { const x = (1 - c.ok) * c.weight / sum * 100; return { c, n: Math.floor(x), rest: x % 1 }; });
    let left = 100 - total - rows.reduce((n, r) => n + r.n, 0);
    [...rows].sort((a, b) => b.rest - a.rest).forEach((r) => { if (left > 0) { r.n++; left--; } });
    return new Map(rows.map((r) => [r.c.id, r.n]));
  };
  const when = (t) => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  // a scan is noted when you ask for one, or when the score has changed
  const record = (always) => {
    const h = json(HISTORY, []);
    if (always || !h.length || h[0].s !== score) { h.unshift({ t: Date.now(), s: score }); ls.set(HISTORY, JSON.stringify(h.slice(0, 12))); }
    showHistory();
  };
  const showHistory = () => {
    const h = json(HISTORY, []), box = $('ats-hist');
    $('ats-when').textContent = h.length ? `Last scan ${when(h[0].t)}` : '';
    if (!box) return;
    box.hidden = h.length < 2;
    box.querySelector('ol').replaceChildren(...h.slice(0, 6).map((x, i) => {
      const li = el('li'), diff = h[i + 1] ? x.s - h[i + 1].s : 0;
      li.append(el('span', '', when(x.t)), el('b', '', String(x.s)), el('em', diff > 0 ? 'up' : diff < 0 ? 'down' : '', diff ? `${diff > 0 ? '+' : '−'}${Math.abs(diff)}` : ''));
      return li;
    }));
  };
  const ring = (n) => { const r = $('ats-score'); r.querySelector('b').textContent = n; r.querySelector('.v').style.strokeDasharray = `${n} 100`; r.className = `ats-score ${n >= 85 ? 's-good' : n >= 65 ? 's-mid' : 's-low'}`; r.setAttribute('role', 'img'); r.setAttribute('aria-label', `Score ${n} out of 100`); };
  let sweeping = false;
  // shows the checks being read one after another, then the result
  const sweep = async ({ from, note } = {}) => {
    if (sweeping) return;
    sweeping = true;
    const b = panel.querySelector('[data-ats="scan"]'), rows = all('.ats-list li', $('ats-p1'));
    if (rows.length) { // only fades and a counter, so it is fine with “reduce motion” too (the CSS stops the turning icon)
      b.disabled = true; panel.classList.add('scanning'); ring(0);
      $('ats-sum').textContent = 'Scanning your résumé…';
      for (const [i, li] of rows.entries()) { li.classList.add('seen'); ring(Math.round(score * (i + 1) / rows.length)); await new Promise((r) => setTimeout(r, 55)); }
    }
    panel.classList.remove('scanning'); b.disabled = false; sweeping = false;
    rows.forEach((li) => li.classList.remove('seen'));
    ring(score); summary(note ? `${note} ` : '', from);
  };
  const summary = (lead = '', from) => {
    const open = active(list).filter((c) => c.ok < 1).length;
    $('ats-sum').textContent = lead + (from !== undefined && from !== score ? `Score went from ${from} to ${score}. ` : from !== undefined ? 'Score unchanged. ' : '') + (open ? `${plural(open, 'thing')} to improve.` : 'Nothing to fix.');
  };
  const reopen = (o) => { ss.set('resume-ats-back', JSON.stringify(o)); ss.set('resume-ats-ad', $('ats-ad').value); location.reload(); };
  const scan = async () => {
    if (sweeping) return;
    const from = score, at = Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'));
    // edited in another tab, or a newer resume.html on the server: load that first
    let newer = (E?.saved()?.t || 0) !== loadedEdit;
    if (!newer) try { const r = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }); const m = Date.parse(r.headers.get('last-modified')); newer = m > Date.parse(document.lastModified) + 1000; } catch (e) {}
    if (newer) return reopen({ from, tab: at, note: 'Newer version loaded.' });
    fill(); if (at === 0) tab(0);
    record(true); sweep({ from, note: 'Scan complete.' });
  };

  /* ---------- 5b. fixes: they change the résumé saved in this browser, then scan again ---------- */
  const save = (change, note, at = 0) => {
    const done = E?.apply(change, 'Before an ATS fix');
    if (!done) return toast('Couldn’t save here: this browser’s storage is full or blocked');
    ls.set(UNDO, JSON.stringify({ ...done, note, score }));
    reopen({ from: score, note, tab: at });
  };
  const undoable = () => { const u = json(UNDO, null); return u && E?.saved()?.t === u.t ? u : null; };
  const undo = () => { const u = undoable(); if (!u) return; E.restore(u.before); ls.del(UNDO); reopen({ from: score, note: 'Last fix undone.' }); };
  const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const ym = (v) => (v === 'present' ? 'Present' : `${MONTH[Number(v.slice(5)) - 1]} ${v.slice(0, 4)}`);
  const isYM = (v) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
  const thisMonth = () => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}`; };
  const jobsIn = (d) => all('.jobs > .job', d).filter((j) => !j.closest('[data-hidden]'));
  const setDates = (j, start, end) => { j.dataset.start = start; j.dataset.end = end; const t = j.querySelector('time'); if (t) t.textContent = `${ym(start)} – ${ym(end)}`; };
  const jobBlocks = (d) => d.sections.flatMap((s) => s.blocks).filter((b) => b.t === 'job');

  // a form takes the place of the list until it is saved or left
  const formView = (title, intro, saveLabel, build) => {
    const p = $('ats-p1'), f = el('form', 'ats-form'); f.noValidate = true;
    const b = el('button', 'ats-back'); b.type = 'button'; b.innerHTML = `${icon('back')}Back to results`;
    b.addEventListener('click', () => { fill(); tab(0, true); });
    const after = el('p', 'ats-after'); after.setAttribute('role', 'status');
    const err = el('p', 'ats-err'); err.setAttribute('role', 'alert'); err.hidden = true;
    const go = el('button', 'go', saveLabel); go.type = 'submit';
    f.append(b, el('h3', 'ats-ftitle', title), el('p', 'ats-intro', intro));
    const body = el('div'); f.append(body, after);
    const row = el('div', 'ats-save'); row.append(err, go); f.append(row);
    p.replaceChildren(f); panel.querySelector('.ats-body').scrollTop = 0;
    const api = {
      body,
      predict(d, extra = '') { const n = rate(d); after.textContent = `${extra}${n > score ? `Score after saving: ${n}` : ''}`; },
      fail(msg, field) { err.textContent = msg; err.hidden = !msg; field?.focus(); return false; },
    };
    const submit = build(api);
    f.addEventListener('submit', (e) => { e.preventDefault(); api.fail(''); submit(); });
    f.addEventListener('input', () => api.fail(''));
    (body.querySelector('input, textarea') || b).focus();
  };
  const field = (label, attrs = {}, hint) => {
    const l = el('label', 'ats-field'); l.append(el('span', '', label));
    const n = el(attrs.rows ? 'textarea' : 'input'); Object.entries(attrs).forEach(([k, v]) => (k === 'value' ? (n.value = v) : n.setAttribute(k, v)));
    l.append(n); if (hint) l.append(el('small', '', hint));
    return [l, n];
  };

  // "Delivered and maintained websites for…" → asks "How many websites?" and puts the answer in the right place
  const NOUNS = 'websites|themes and plugins|themes|plugins|applications|interfaces|widgets|audits|features|design files|design mock-ups|mock-ups|stores|templates|projects|clients|stakeholders|sites';
  const ask = (t) => {
    if (/^(boosted|improved|increased) page speed\b(?! by)/i.test(t)) return { q: 'How many percent faster?', unit: '%', rank: 3, make: (n) => t.replace(/page speed/i, `page speed by ${n.replace(/\s*%$/, '')}%`) };
    const m = t.match(new RegExp(`^([A-Z][a-z]+(?: and [a-z]+)?(?: end-to-end delivery of| with)?) ((?:[\\w,/-]+ ){0,4}?)(${NOUNS})\\b`));
    return m ? { q: `How many ${m[3]}?`, unit: '', rank: ['websites', 'themes and plugins', 'plugins', '', 'audits', 'applications'].indexOf(m[3]) + 1 || 9, make: (n) => `${m[1]} ${n} ${m[2]}${m[3]}${t.slice(m[0].length)}` } : null;
  };
  const pointsForm = (mode) => {
    const jobs = jobBlocks(data), total = jobs.flatMap((j) => j.items).length;
    const rows = jobs.flatMap((j) => j.items.map((t) => ({ j, t, ask: ask(t) }))).filter((r) => (mode === 'numbers' ? !hasNumber(r.t) : !VERBS.test(r.t)));
    const easy = mode === 'numbers' ? rows.filter((r) => r.ask).sort((a, b) => a.ask.rank - b.ask.rank) : rows, rest = rows.filter((r) => !easy.includes(r));
    formView(mode === 'numbers' ? 'Add real numbers to your job points' : 'Start each point with an action word',
      mode === 'numbers' ? 'Answer the ones you know and leave the rest empty. A careful estimate such as 40+ is fine. Use true numbers only, because an interviewer may ask about them.' : 'Begin with a verb in the past tense, such as Built, Led, Improved or Launched.',
      'Save and scan again', (api) => {
        const now = () => rows.map((r) => (r.out?.value ?? r.t).replace(/\s+/g, ' ').trim());
        const after = () => { const v = now(), d = structuredClone(data); rows.forEach((r, i) => { const b = jobBlocks(d)[jobs.indexOf(r.j)]; b.items[r.j.items.indexOf(r.t)] = v[i] || r.t; }); return d; };
        const live = () => {
          const d = after();
          if (mode !== 'numbers') return api.predict(d);
          const n = jobBlocks(d).flatMap((j) => j.items).filter(hasNumber).length, want = wantNumbers(total);
          api.predict(d, `${n} of ${want} points with a number. `);
        };
        const make = (r) => {
          const w = el('div', 'ats-point'); w.append(el('small', '', r.j.company || r.j.title));
          const [box, out] = field(r.ask && mode === 'numbers' ? 'Point' : 'Your point', { rows: 2, value: r.t }); r.out = out;
          if (r.ask && mode === 'numbers') {
            const [q, n] = field(r.ask.q, { type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: r.ask.unit ? 'e.g. 30%' : 'e.g. 12 or 40+' }); q.classList.add('ats-num'); r.n = n;
            n.addEventListener('input', () => { const v = n.value.trim(); out.value = v ? r.ask.make(v) : r.t; w.classList.toggle('filled', !!v); live(); });
            w.append(q);
          }
          out.addEventListener('input', live);
          w.append(box); return w;
        };
        const show = 5;
        easy.slice(0, show).forEach((r) => api.body.append(make(r)));
        const later = [...easy.slice(show), ...rest];
        if (later.length) {
          const m = el('button', 'ats-morepts', `Show ${plural(later.length, 'more point')}`); m.type = 'button';
          m.addEventListener('click', () => { const first = later.map(make); m.replaceWith(...first); first[0].querySelector('input, textarea').focus(); });
          api.body.append(m);
        }
        live();
        return () => {
          const bad = rows.find((r) => r.n?.value.trim() && !(/^\d[\d,.]*\s?(\+|%|k|k\+)?$/i.test(r.n.value.trim()) && parseFloat(r.n.value.replace(/,/g, '')) >= (r.ask.unit ? 1 : 2)));
          if (bad) return api.fail(bad.ask.unit ? 'Write a percentage, like 30%' : 'Write a number of 2 or more, like 12 or 40+', bad.n);
          const v = now(), changed = rows.map((r, i) => ({ r, to: v[i] })).filter((x) => x.to && x.to !== x.r.t);
          if (!changed.length) return api.fail(mode === 'numbers' ? 'Fill in at least one number first' : 'Change at least one point first');
          save((h, d) => changed.forEach(({ r, to }) => { const li = all('ul.dots > li', jobsIn(d)[jobs.indexOf(r.j)]).find((x) => txt(x) === r.t); if (li) li.textContent = to; }), `${plural(changed.length, 'point')} updated.`);
        };
      });
  };

  const jobForm = () => {
    const jobs = jobBlocks(data), last = [...jobs].sort((a, b) => (b.end || '').localeCompare(a.end || ''))[0];
    const products = data.sections.flatMap((s) => s.blocks).filter((b) => b.t === 'project' && /saas|product|platform/i.test(b.title)).slice(0, 1);
    formView('Add what you are doing now', 'Freelance work and your own product count as a job. If you are not working at the moment, go back and choose “Skip this check” instead.', 'Save and scan again', (api) => {
      const name = `ats-now`, opts = el('fieldset', 'ats-opts'); opts.append(el('legend', '', 'Which one is true?'));
      const choices = [...products.map((p) => ({ k: 'product', label: `I run ${p.title.replace(/\s*\(.*\)/, '')}`, p })), { k: 'free', label: 'I do freelance work' }, { k: 'other', label: 'I have another job' }, { k: 'still', label: `I still work at ${last.company}` }];
      choices.forEach((c, i) => { const l = el('label'), r = el('input'); r.type = 'radio'; r.name = name; r.value = String(i); r.checked = !i; l.append(r, el('span', '', c.label)); opts.append(l); });
      const role = data.role.split('|')[0].trim();
      const [tL, title] = field('Job title', { autocomplete: 'off', value: role });
      const [cL, company] = field('Company', { autocomplete: 'off' });
      const [pL, place] = field('Place', { autocomplete: 'off', placeholder: 'Dhaka, Bangladesh (Remote)' });
      const [sL, start] = field('Started', { type: 'month', placeholder: '2025-11', max: thisMonth() }, 'The month you really started');
      const [bL, points] = field('What you do, one point per line', { rows: 5, placeholder: 'Built …\nLaunched …' }, 'Start each line with a verb. Check every line is true for you.');
      const grid = el('div', 'ats-grid'); grid.append(tL, cL, pL, sL, bL); api.body.append(opts, grid);
      const cur = () => choices[Number(opts.querySelector(':checked').value)];
      const lines = () => points.value.split('\n').map((x) => x.replace(/^[\s•*-]+/, '').replace(/\s+/g, ' ').trim()).filter(Boolean);
      const live = () => {
        const d = structuredClone(data), c = cur();
        if (c.k === 'still') { const j = jobBlocks(d)[jobs.indexOf(last)]; j.end = thisMonth(); j.dates = j.dates.replace(/- .*/, '- Present'); }
        else { if (!isYM(start.value) || !title.value.trim() || !company.value.trim() || !lines().length) return api.predict(data); const s = d.sections.find((x) => x.blocks.some((b) => b.t === 'job')); s.blocks.unshift({ t: 'job', title: title.value.trim(), company: company.value.trim(), place: place.value.trim(), dates: `${ym(start.value)} - Present`, start: start.value, end: thisMonth(), items: lines() }); }
        api.predict(d);
      };
      const choose = () => {
        const c = cur(); grid.hidden = c.k === 'still';
        company.value = c.k === 'product' ? c.p.title.replace(/\s*\(.*\)/, '') : c.k === 'free' ? 'Freelance' : '';
        // your own words from the Projects section, as a starting point
        points.value = c.k === 'product' ? c.p.text.split(/(?<=\.)\s+(?=[A-Z])/).join('\n') : '';
        live();
      };
      opts.addEventListener('change', choose); grid.addEventListener('input', live); choose();
      return () => {
        if (cur().k === 'still') return save((h, d) => { const j = jobsIn(d)[jobs.indexOf(last)]; setDates(j, j.dataset.start, 'present'); }, 'Job marked as current.');
        if (!title.value.trim()) return api.fail('Write the job title', title);
        if (!company.value.trim()) return api.fail('Write the company, or “Freelance”', company);
        if (!isYM(start.value)) return api.fail('Choose the month you started, like 2025-11', start);
        if (start.value > thisMonth()) return api.fail('The start month is in the future', start);
        if (!lines().length) return api.fail('Add at least one point about what you do', points);
        save((h, d) => {
          const li = el('li', 'job'), head = el('header'), org = el('p', 'org', `${company.value.trim()} `), ul = el('ul', 'dots');
          head.append(el('h3', '', title.value.trim()), el('time'), org); if (place.value.trim()) org.append(el('span', '', `· ${place.value.trim()}`));
          lines().forEach((x) => ul.append(el('li', '', x))); li.append(head, ul); setDates(li, start.value, 'present');
          d.querySelector('.jobs').prepend(li);
        }, 'Current job added.');
      };
    });
  };

  const guessGroup = (n) => (/wordpress|gutenberg|acf|elementor|divi|wpbakery|bricks|oxygen|beaver|multisite|wp-cli|wpml|theme|plugin|post types|shortcode|woocommerce/i.test(n) ? /wordpress/i
    : /seo|schema|analytics|search console|tag manager|yoast|rank math/i.test(n) ? /seo/i
      : /cache|caching|cdn|cloudflare|pagespeed|lazy|vitals|image opt/i.test(n) ? /perform/i
        : /react$|react native|next|vue|nuxt|angular|svelte|typescript|javascript|css|sass|less|html|tailwind|bootstrap|jquery|responsive|cross-|accessib|pixel|ui\/ux/i.test(n) ? /front/i
          : /php|laravel|symfony|sql|redis|mongo|graphql|api|node|express|payment|stripe|paypal|python|django|java|spring|ruby|rails|c#|\.net|^go$|database|oop|mvc|security/i.test(n) ? /back/i : /tool|workflow|other/i);
  const missingSkills = (items) => {
    const w = el('div', 'ats-chips miss'), groups = data.sections.flatMap((s) => s.blocks).filter((b) => b.t === 'skills').map((b) => b.label);
    w.append(el('h3', '', `Not on your résumé (${items.length})`));
    if (groups.length && E) w.append(el('p', 'ats-small', 'Select the ones you really have, then add them. Leave the rest: an interviewer will ask.'));
    const u = el('ul'), picked = new Set();
    const add = el('button', 'ats-add'); add.type = 'button'; add.hidden = true;
    items.forEach((i) => {
      const li = el('li'), can = groups.length && E && !/degree/i.test(i.name);
      const b = el(can ? 'button' : 'span', '', i.name); if (i.n > 1) b.append(el('small', '', `×${i.n}`));
      if (can) { b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => { const on = !picked.delete(i.name); if (on) picked.add(i.name); b.setAttribute('aria-pressed', String(on)); add.hidden = !picked.size; add.textContent = `Add ${plural(picked.size, 'skill')} to the résumé`; }); }
      li.append(b); u.append(li);
    });
    add.addEventListener('click', () => save((h, d) => {
      const dds = all('.skills > div', d).filter((r) => !r.closest('[data-hidden]'));
      picked.forEach((n) => { const r = dds.find((x) => guessGroup(n).test(txt(x.querySelector('dt')))) || dds[dds.length - 1]; const dd = r.querySelector('dd'); dd.dataset.skills = [...(dd.dataset.skills || '').split('|').filter(Boolean), n].join('|'); });
    }, `${plural(picked.size, 'skill')} added.`, 1));
    w.append(u, add); return w;
  };

  const SWAP = { '→': 'to', '✓': '', '✔': '', '★': '', '●': '', '■': '', '►': '', '×': 'x', '≥': 'at least ', '≤': 'up to ' };
  const FIX = {
    numbers: ['Add numbers', () => pointsForm('numbers')],
    verbs: ['Rewrite points', () => pointsForm('verbs')],
    recent: ['Add current job', jobForm],
    order: ['Fix it now', () => save((h, d) => all('.jobs', d).forEach((ol) => [...ol.children].sort((a, b) => (b.dataset.end || '').localeCompare(a.dataset.end || '')).forEach((j) => ol.append(j))), 'Jobs sorted, newest first.')],
    dates: ['Fix it now', () => {
      const ok = (j) => isYM(j.dataset.start || '') && (isYM(j.dataset.end || '') || j.dataset.end === 'present');
      if (!jobsIn(doc).every((j) => ok(j))) return E.editAt('.job time');
      save((h, d) => jobsIn(d).forEach((j) => setDates(j, j.dataset.start, j.dataset.end)), 'Dates rewritten.');
    }],
    symbols: ['Fix it now', () => save((h, d) => [h, d].forEach((root) => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode; n.nodeValue = n.nodeValue.replace(/[^\x20-\x7E\n\t\u00A0-\u024F\u2010-\u2015\u2018-\u201D\u2022\u2026€]/gu, (c) => SWAP[c] ?? ''); } all('[data-skills]', root).forEach((x) => { x.dataset.skills = x.dataset.skills.replace(/[^\x20-\x7E\u00A0-\u024F\u2010-\u2015\u2018-\u201D\u2022\u2026€]/gu, (c) => SWAP[c] ?? ''); }); }), 'Symbols replaced.')],
  };
  // everything else opens the editor at the right place
  const EDIT_AT = { name: '.hero h1', role: '.hero .role', email: '.contact', phone: '.contact', city: '.contact', linkedin: '.contact', heads: 'section h2', jobs: '#experience h2', jobinfo: '.job h3', skills: '.skills', proved: '.job ul.dots > li', length: '.job' };

  const fill = () => {
    data = build(); text = toText(data); list = check(data, text);
    const now = active(list), skipped = list.filter((c) => !now.includes(c)); score = scoreOf(now);
    const todo = now.filter((c) => c.ok < 1), cost = costs(now, score);
    ring(score); summary();
    const p1 = $('ats-p1'); p1.replaceChildren();
    const u = undoable();
    if (u) { const n = el('div', 'ats-note'), b = el('button', '', 'Undo'); b.type = 'button'; b.dataset.ats = 'undo'; n.append(el('span', '', `Last fix: ${u.note}`), b); p1.append(n); }
    if (todo.length) {
      const why = el('details', 'ats-why'); why.open = true; why.append(el('summary', '', `Why ${score}?`));
      const t = el('ul'); const line = (a, b, cls) => { const li = el('li', cls); li.append(el('span', '', a), el('b', '', b)); t.append(li); };
      line('Full score', '100'); [...todo].sort((a, b) => cost.get(b.id) - cost.get(a.id)).forEach((c) => line(c.title, `−${cost.get(c.id)}`, 'minus')); line('Your score', String(score), 'total');
      why.append(t); p1.append(why);
    }
    const setSkip = (id, on) => { const s = new Set(json(SKIP, [])); on ? s.add(id) : s.delete(id); ls.set(SKIP, JSON.stringify([...s])); const from = score; fill(); record(); summary('', from); tabs[0].focus({ focusVisible: false }); };
    const group = (title, items, kind) => {
      if (!items.length) return;
      p1.append(el('h3', '', title));
      const ul = el('ul', 'ats-list');
      items.forEach((c) => {
        const off = kind === 'skipped', li = el('li', off ? 'skip' : c.ok === 1 ? 'ok' : c.ok ? 'mid' : 'bad');
        li.innerHTML = `<i>${icon(c.ok === 1 ? 'yes' : c.ok ? 'mid' : 'no')}</i>`;
        const d = el('div'); d.append(el('b', '', c.title)); if (c.note && !off) d.append(el('span', '', c.note)); li.append(d);
        d.prepend(el('span', 'sr', off ? 'Skipped: ' : c.ok === 1 ? 'Passed: ' : c.ok ? 'Improve: ' : 'Fix: '));
        if (c.ok < 1) {
          const acts = el('div', 'ats-acts'), act = (label, cls, run) => { const b = el('button', cls, label); b.type = 'button'; b.setAttribute('aria-label', `${label}: ${c.title}`); b.addEventListener('click', run); acts.append(b); };
          if (off) act('Check this again', 'quiet', () => setSkip(c.id, false));
          else {
            const [label, run] = FIX[c.id] || ['Open in editor', () => E.editAt(EDIT_AT[c.id] || '.hero h1')];
            if (E) act(label, 'fix', run);
            act('Skip this check', 'quiet', () => setSkip(c.id, true));
            li.append(el('em', 'ats-pts', `+${cost.get(c.id)}`));
          }
          d.append(acts);
        }
        ul.append(li);
      });
      p1.append(ul);
    };
    group('To improve', [...todo].sort((a, b) => cost.get(b.id) - cost.get(a.id)));
    if (html.classList.contains('edited')) {
      const pub = el('div', 'ats-pub'); pub.append(el('h3', '', 'Publish your changes'), el('p', '', 'Your changes are saved in this browser only. To update the site, save these four files and upload them.'));
      const acts = el('div', 'ats-acts'); [['publish', '1. resume.html'], ['atspdf', '2. ATS PDF'], ['dark', '3. Dark PDF'], ['light', '4. Light PDF']].forEach(([k, l]) => { const b = el('button', 'fix', l); b.type = 'button'; if (k === 'atspdf') b.addEventListener('click', () => $('ats-dl').click()); else b.dataset.ats = k; acts.append(b); });
      pub.append(acts); p1.append(pub);
    }
    group('Skipped, not in the score', skipped, 'skipped');
    group('Passed', list.filter((c) => c.ok === 1));
    const hist = el('div', 'ats-hist'); hist.id = 'ats-hist'; hist.append(el('h3', '', 'Earlier scans'), el('ol')); p1.append(hist); showHistory();
    p1.append(el('p', 'ats-small', 'This score is a guide made on this page. Each company’s system is set up differently, so no tool can give an official ATS score.'));
    $('ats-text').textContent = text;
    showMatch();
  };
  const chips = (title, items, cls) => { const w = el('div', 'ats-chips ' + cls); w.append(el('h3', '', `${title} (${items.length})`)); const u = el('ul'); items.forEach((i) => { const li = el('li', '', i.name); if (i.n > 1) li.append(el('small', '', `×${i.n}`)); u.append(li); }); w.append(u); return w; };
  const showMatch = () => {
    const res = $('ats-res'), ad = $('ats-ad').value.trim();
    res.replaceChildren();
    if (!ad) return;
    const m = match(ad, text);
    if (m.pct === null) return res.append(el('p', 'ats-none', 'No skills recognised yet. Paste the whole ad, including its requirements.'));
    const top = el('div', 'ats-match'); top.append(el('b', '', `${m.pct}% match`), el('span', '', `${m.found.length} of ${m.found.length + m.missing.length} skills in the ad are on your résumé.${m.need ? ` It asks for ${m.need}+ years; yours says ${m.mine}+.` : ''}`));
    const track = el('i'); track.append(el('i')); track.firstChild.style.width = m.pct + '%'; track.className = m.pct >= 75 ? 's-good' : m.pct >= 50 ? 's-mid' : 's-low'; top.append(track);
    res.append(top);
    if (m.missing.length) res.append(missingSkills(m.missing));
    if (m.found.length) res.append(chips('Already on your résumé', m.found, 'have'));
    if (m.extra.length) res.append(chips('Other words the ad repeats', m.extra, 'extra'));
  };
  let wait; $('ats-ad').addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(showMatch, 250); });

  const open = () => { if (html.classList.contains('editing') || document.querySelector('dialog[open]')) return; fill(); tab(0); panel.showModal(); record(); tabs[0].focus({ focusVisible: false }); };
  const close = () => panel.close();
  const copy = async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch (e) { // older way, for plain-http pages; inside the panel, as the rest of the page can't take focus
      const ta = el('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0'; panel.append(ta); ta.select(); ok = document.execCommand('copy'); ta.remove();
    }
    const b = panel.querySelector('[data-ats="copy"]'); b.textContent = ok ? 'Copied' : 'Copy failed'; setTimeout(() => { b.textContent = 'Copy text'; }, 1800);
  };
  const hidden = () => html.classList.contains('ats-btn-off');
  const setHidden = (off) => html.classList.toggle('ats-btn-off', off);
  const toggle = () => {
    const off = !hidden();
    off ? ls.set(HIDDEN, '1') : ls.del(HIDDEN);
    setHidden(off);
    if (panel.open) close();
    toast(off ? `ATS button hidden. ${matchMedia('(max-width: 760px)').matches ? 'Open resume.html?ats' : 'Press Shift+A'} to bring it back` : 'ATS button shown');
  };
  setHidden(ls.get(HIDDEN) === '1');

  // the ready-made file matches the published résumé; an edited one is saved from the print window instead
  $('ats-dl').addEventListener('click', (e) => { if (!html.classList.contains('edited')) return; e.preventDefault(); close(); window.printResumeAs?.('ats'); toast('Your edited version: choose “Save as PDF” in the print window'); });
  panel.addEventListener('click', (e) => {
    if (e.target === panel) return close();
    const k = e.target.closest('[data-ats]')?.dataset.ats;
    ({ close, copy, hide: toggle, scan, undo, publish: () => window.resumeEdit.download(), dark: () => { asFile = FILE.replace('_ATS.pdf', ''); close(); window.printResumeAs?.('dark'); }, light: () => { asFile = FILE.replace('_ATS.pdf', '_Light'); close(); window.printResumeAs?.('light'); } })[k]?.();
    const i = tabs.indexOf(e.target.closest('[role="tab"]')); if (i >= 0) tab(i);
  });
  panel.querySelector('.ats-tabs').addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement), n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: 2 }[e.key];
    if (n !== undefined) { e.preventDefault(); tab((n + 3) % 3, true); }
  });

  /* ---------- 6. button in the top bar and the ⋯ menu, and keys ---------- */
  const btn = el('button', 'tool ats-open'); btn.type = 'button'; btn.title = 'ATS check (A)'; btn.setAttribute('aria-label', 'ATS check'); btn.innerHTML = `${icon('scan')}<span>ATS</span>`;
  btn.addEventListener('click', open);
  (document.querySelector('.bar .ed-open') || document.querySelector('.bar .menu'))?.before(btn);
  const menu = $('menu'), hr = menu?.querySelector('hr:last-of-type');
  [['ats-open', 'scan', 'ATS check', 'A', open], ['ats-toggle', 'off', 'Hide ATS button', '⇧A', toggle]].forEach(([act, ic, label, key, run]) => {
    const b = el('button'); b.type = 'button'; b.dataset.act = act; b.setAttribute('role', 'menuitem'); b.innerHTML = `${icon(ic)}${label}<kbd>${key}</kbd>`;
    b.addEventListener('click', run);
    hr ? hr.before(b) : menu?.append(b);
  });
  const keyList = document.querySelector('#keys dl'), after = keyList?.lastElementChild?.previousElementSibling;
  [['<kbd>A</kbd>', 'ATS check (on your own device)'], ['<kbd>⇧</kbd> <kbd>A</kbd>', 'Hide / show the ATS button (on your own device)']].forEach(([k, v]) => { const dt = el('dt'); dt.innerHTML = k; after?.before(dt, el('dd', '', v)); });
  addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'a' || e.metaKey || e.ctrlKey || e.altKey || html.classList.contains('editing') || document.querySelector('dialog[open]') || /input|textarea|select/i.test(document.activeElement.tagName) || document.activeElement.isContentEditable) return;
    e.preventDefault(); e.shiftKey ? toggle() : open();
  });

  // after a fix or a rescan the page reloads and the panel comes back by itself
  const back = ss.get('resume-ats-back');
  if (back) { ss.del('resume-ats-back'); $('ats-ad').value = ss.get('resume-ats-ad') || ''; ss.del('resume-ats-ad'); addEventListener('load', () => { const b = JSON.parse(back); open(); if (!panel.open) return; tab(b.tab || 0); sweep(b); }); }
})();
