/**
 * Simplified mobile layout (≤768px): static header nav, no particle logo / orbit / WebGL.
 */
(function () {
  const MQ = '(max-width: 768px)';

  function isSimple() {
    return window.matchMedia(MQ).matches;
  }

  function t(key, fallback) {
    if (window.MetanoiaI18n && typeof window.MetanoiaI18n.t === 'function') {
      return window.MetanoiaI18n.t(key);
    }
    return fallback;
  }

  function ensureMobileChrome() {
    let chrome = document.getElementById('mobile-chrome');
    if (!chrome) {
      chrome = document.createElement('header');
      chrome.id = 'mobile-chrome';
      chrome.className = 'mobile-chrome';
      chrome.setAttribute('aria-label', 'Site navigation');
      chrome.innerHTML = `
        <a href="index.html" class="mobile-chrome-brand" data-i18n="nav.home">Home</a>
        <nav class="mobile-chrome-nav">
          <a href="iacta.html" data-nav-href="iacta.html" data-i18n="nav.iacta">Iacta</a>
          <a href="sonus.html" data-nav-href="sonus.html" data-i18n="nav.sonus">Sonus</a>
          <a href="anima.html" data-nav-href="anima.html" data-i18n="nav.anima">Anima</a>
          <a href="auth.html" class="mobile-chrome-auth" id="mobile-auth-link" data-i18n="auth.signIn">Sign in</a>
        </nav>
      `;
      document.body.insertBefore(chrome, document.body.firstChild);
    }

    chrome.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key, el.textContent);
    });
  }

  function hideBgParticlesSetting() {
    const row = document.getElementById('bg-particles-toggle')?.closest('.site-settings-row');
    if (row) row.hidden = true;
  }

  function applyMobileMode() {
    const on = isSimple();
    document.documentElement.classList.toggle('mobile-simple-root', on);
    document.body.classList.toggle('mobile-simple', on);

    if (on) {
      ensureMobileChrome();
      hideBgParticlesSetting();
      if (typeof window.markActiveNav === 'function') {
        window.markActiveNav();
      }
      if (typeof wireAuthSessionLink === 'function') {
        wireAuthSessionLink();
      }
    } else {
      document.getElementById('mobile-chrome')?.remove();
    }
  }

  let wasSimple = isSimple();

  function onViewportChange() {
    const now = isSimple();
    applyMobileMode();
    if (now !== wasSimple) {
      wasSimple = now;
      window.location.reload();
    }
  }

  window.MetanoiaMobile = {
    isSimple,
    apply: applyMobileMode,
    MQ,
  };

  if (document.body) applyMobileMode();
  else document.addEventListener('DOMContentLoaded', applyMobileMode);

  document.addEventListener('metanoia:langchange', () => {
    if (!isSimple()) return;
    ensureMobileChrome();
    if (typeof window.markActiveNav === 'function') {
      window.markActiveNav();
    }
    if (typeof window.__metanoiaSyncAnimaMobileList === 'function') {
      window.__metanoiaSyncAnimaMobileList();
    }
  });

  window.addEventListener('resize', onViewportChange);
})();
