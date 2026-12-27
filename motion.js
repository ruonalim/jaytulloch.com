/* Motion layer: direction-aware page transitions, shared elements, instant navigation.
   Loaded in the head (not deferred) so the listeners exist before the first paint. */
(function () {
  var root = document.documentElement;
  function norm(u) { try { var p = new URL(u, location.href).pathname.replace(/\.html$/, '').replace(/\/index$/, '/').replace(/\/$/, ''); return p || '/'; } catch (e) { return ''; } }
  function isDetail(p) { return /^\/casestudy-/.test(p) || /^\/writing\/.+/.test(p); }

  /* a protected case study that is already unlocked this session skips the gate before anything paints */
  try { if (sessionStorage.getItem('jt_cs_unlocked') === '1') root.classList.add('cs-open'); } catch (e) {}

  if (!('onpagereveal' in window)) { root.classList.add('m-nofx'); }

  /* the card that was last pressed, so two links to the same page pick the right one */
  var pressed = null;
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href]'); if (a) pressed = a; }, true);

  function cardFor(path) {
    if (pressed && norm(pressed.href) === path && pressed.matches('a.project, a.ai-card')) return pressed;
    var list = document.querySelectorAll('a.project[href], a.ai-card[href]');
    for (var i = 0; i < list.length; i++) if (norm(list[i].href) === path) return list[i];
    return null;
  }
  function media(card) { return card && (card.querySelector('.frame') || card.querySelector('.ai-img') || card); }

  /* leaving: the pressed card becomes the shared element */
  addEventListener('pageswap', function (e) {
    if (!e.viewTransition) return;
    var to = e.activation && e.activation.entry ? norm(e.activation.entry.url) : (pressed ? norm(pressed.href) : '');
    var el = to ? media(cardFor(to)) : null;
    if (el) el.style.viewTransitionName = 'vt-card';
    /* a book cover on the homepage travels into the book's own view */
    if (pressed && pressed.matches('a.bk') && norm(pressed.href) === to) { var cv = pressed.querySelector('.cv'); if (cv) cv.style.viewTransitionName = 'bk-cover'; }
  });

  /* arriving: set the direction, and when coming back, close into the card we left from */
  addEventListener('pagereveal', function (e) {
    if (!e.viewTransition) return;
    var act = window.navigation && navigation.activation, here = norm(location.href), from, traverse;
    if (act) { from = act.from ? norm(act.from.url) : ''; traverse = act.navigationType === 'traverse'; }
    else { from = document.referrer && document.referrer.indexOf(location.origin) === 0 ? norm(document.referrer) : ''; var pn = performance.getEntriesByType && performance.getEntriesByType('navigation')[0]; traverse = !!pn && pn.type === 'back_forward'; }
    var back = traverse ? (isDetail(from) || !isDetail(here)) : (isDetail(from) && !isDetail(here));
    if (back) root.dataset.nav = 'back';
    if (from && !isDetail(here)) { var el = media(cardFor(from)); if (el) { el.style.viewTransitionName = 'vt-card'; e.viewTransition.finished.then(function () { el.style.viewTransitionName = ''; }, function () {}); } }
    /* back from a book: its cover lands on the same cover in the homepage strip */
    if (from === '/books' && act && act.from) { var h = ''; try { h = new URL(act.from.url).hash; } catch (x) {} var bk = h && document.querySelector('a.bk[href="/books' + h.replace(/[^#a-z0-9-]/gi, '') + '"] .cv'); if (bk) { bk.style.viewTransitionName = 'bk-cover'; e.viewTransition.finished.then(function () { bk.style.viewTransitionName = ''; }, function () {}); } }
    e.viewTransition.finished.then(function () { delete root.dataset.nav; }, function () {});
  });
  /* a page restored from the back-forward cache must not keep a stale shared name */
  addEventListener('pageshow', function (e) { if (e.persisted) { var n = document.querySelectorAll('[style*="view-transition-name"]'); for (var i = 0; i < n.length; i++) n[i].style.viewTransitionName = ''; } });

  /* fetch the next page as soon as a link is hovered or touched, so the transition starts at once */
  function speculate() {
    if (!(HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules'))) return;
    var s = document.createElement('script'); s.type = 'speculationrules';
    s.textContent = JSON.stringify({ prefetch: [{ where: { and: [{ href_matches: '/*' }, { not: { href_matches: '/play*' } }, { not: { href_matches: '/midnight*' } }, { not: { selector_matches: '[target=_blank]' } }] }, eagerness: 'moderate' }] });
    document.head.appendChild(s);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', speculate); else speculate();
})();
