/* Smooth scrolling for pages without GSAP (resume.html, tools/placeholder.html).
   Same feel as the home page: Lenis with the same settings, and the same eased jump for #links.
   Needs assets/vendor/lenis.min.js loaded first. Touch screens keep their own native scrolling.
   Like the home page, it runs even when the device asks for reduced motion (set FOLLOW_REDUCED_MOTION to change that).

   Use window.smoothTo(element, 'start' | 'center') to scroll to something from your own script. */
(() => {
  const html = document.documentElement;
  const FOLLOW_REDUCED_MOTION = false; // true: no smooth scrolling for visitors who turned on "reduce motion"
  const calm = FOLLOW_REDUCED_MOTION && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

  // room the sticky header takes, read from the page's CSS scroll-padding-top
  const pad = () => parseFloat(getComputedStyle(html).scrollPaddingTop) || 0;

  const lenis = !calm && window.Lenis ? new Lenis({
    lerp: 0.09,              // same as the home page: lower is smoother and slower to settle
    allowNestedScroll: true, // menus, the PDF frame and sideways lists still scroll by themselves
    respectReducedMotion: FOLLOW_REDUCED_MOTION, // decided above, like the home page
  }) : null;
  // drive it every frame ourselves (the home page does this through GSAP's clock)
  if (lenis) { const frame = (time) => { lenis.raf(time); requestAnimationFrame(frame); }; requestAnimationFrame(frame); }

  // scroll to an element; block 'start' sits it under the header, 'center' puts it mid-screen
  window.smoothTo = (el, block = 'start', opts = {}) => {
    if (!el) return;
    if (!lenis) return el.scrollIntoView({ block, behavior: calm ? 'auto' : 'smooth' });
    // Lenis already leaves the page's scroll-padding-top (the header) above the target, so only centring needs an offset
    const offset = block === 'center' ? pad() - (innerHeight - el.getBoundingClientRect().height) / 2 : 0;
    lenis.scrollTo(el, { offset, duration: opts.duration ?? 1.2, easing: ease, onComplete: opts.onComplete });
  };
  window.smoothLenis = lenis;
  if (!lenis) return;

  // #links glide like on the home page, then hand keyboard focus to the section
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]:not(.skip)');
    if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.hash.length < 2) return;
    const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (!target) return;
    e.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    window.smoothTo(target, 'start', {
      duration: 1.6,
      onComplete: () => {
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      },
    });
  });

  // pause while a modal dialog is open, so the wheel doesn't move the page behind it
  new MutationObserver(() => (document.querySelector('dialog[open]') ? lenis.stop() : lenis.start()))
    .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
})();
