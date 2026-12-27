/* One navigation on every page: same links, same Menu button and overlay on small screens. */
(function () {
  var bar = document.querySelector('header.site-nav'); if (!bar) return;
  var L = [['/#work-section', 'Work'], ['/about', 'About'], ['/writing', 'Writing'], ['/#speaking', 'Speaking'], ['/contact', 'Contact']];
  var p = location.pathname.replace(/\/$/, '').replace(/\.html$/, '');
  function cur(h) { return h !== '/#work-section' && (p === h || (h === '/writing' && p.indexOf('/writing/') === 0)); }
  var nav = bar.querySelector('nav'); if (!nav) return;
  nav.setAttribute('aria-label', 'Primary');
  nav.innerHTML = L.map(function (l) { return '<a href="' + l[0] + '"' + (cur(l[0]) ? ' aria-current="page"' : '') + '>' + l[1] + '</a>'; }).join('');
  var wrap = bar.querySelector('.site-wrap');
  var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'site-menu-btn'; btn.textContent = 'Menu';
  btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'site-menu'); wrap.appendChild(btn);
  var m = document.createElement('div'); m.id = 'site-menu'; m.className = 'site-menu'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Menu');
  m.innerHTML = '<div class="site-menu-top"><a class="site-brand" href="/">Jay Tulloch</a><button type="button" class="site-menu-btn" style="display:block">Close</button></div><nav class="site-menu-links" aria-label="Sections">' +
    L.map(function (l, i) { return '<a href="' + l[0] + '" style="--i:' + i + '">' + l[1] + '</a>'; }).join('') + '</nav><span></span>';
  document.body.appendChild(m);
  var close = m.querySelector('button');
  function set(on) { m.classList.toggle('open', on); btn.setAttribute('aria-expanded', on ? 'true' : 'false'); document.body.style.overflow = on ? 'hidden' : ''; (on ? close : btn).focus(); }
  btn.addEventListener('click', function () { set(true); });
  close.addEventListener('click', function () { set(false); });
  m.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m.classList.contains('open')) set(false); });
})();

/* floating "Let's talk" bar on phones, after the first screen, hidden on the contact page and while the menu is open */
(function () {
  if (/\/contact$/.test(location.pathname.replace(/\.html$/, '')) || document.querySelector('#cs-gate')) return;
  var a = document.createElement('a'); a.className = 'site-cta'; a.href = '/contact'; a.textContent = "Let\u2019s talk"; document.body.appendChild(a);
  function upd() { var open = document.querySelector('.site-menu.open, .menu.open'); a.classList.toggle('show', scrollY > innerHeight * 0.8 && !open && (innerHeight + scrollY) < document.documentElement.scrollHeight - 160); }
  addEventListener('scroll', upd, { passive: true }); upd();
})();
