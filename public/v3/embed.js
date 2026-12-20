/**
 * Embed mode: when a v3 page runs inside the new site (iframe), hide its own
 * header, logo and settings (the new site draws those), share the theme with
 * the new site, and open links to other v3 pages as new-site routes.
 */
(function () {
  if (window.self === window.top) return;
  var root = document.documentElement;
  root.classList.add('v3-embed');

  var ROUTES = { 'index.html': '/', 'iacta.html': '/iacta', 'sonus.html': '/sonus', 'anima.html': '/anima' };

  function siteTheme() {
    try {
      return localStorage.getItem('metanoia-theme') === 'light' ? 'light' : 'dark';
    } catch (e) {
      return 'dark';
    }
  }

  function syncTheme() {
    var theme = siteTheme();
    try {
      localStorage.setItem('theme', theme);
    } catch (e) {
      /* ignore */
    }
    root.dataset.theme = theme;
  }

  syncTheme();
  window.addEventListener('storage', function (e) {
    if (e.key === 'metanoia-theme') syncTheme();
  });

  document.addEventListener(
    'click',
    function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a) return;
      var file = (a.getAttribute('href') || '').split('?')[0].split('#')[0];
      if (!(file in ROUTES)) return;
      e.preventDefault();
      window.top.location.assign(ROUTES[file]);
    },
    true
  );
})();
