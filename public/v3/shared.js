const bg = document.getElementById('bg');
let af = 0;

/** Solid page background via `body { background: var(--bg) }`; #bg stays clear. */
function setStaticBackdrop() {
  if (!bg) return;
  cancelAnimationFrame(af);
  af = 0;
  bg.style.backgroundImage = 'none';
  bg.style.backgroundColor = 'transparent';
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const label = document.getElementById('theme-label');
  if (label) {
    const t = window.MetanoiaI18n && window.MetanoiaI18n.t;
    label.textContent = t
      ? t(theme === 'dark' ? 'theme.dark' : 'theme.light')
      : theme === 'dark'
        ? 'Dark'
        : 'Light';
  }
  document.querySelectorAll('.toggle').forEach((el) => {
    if (el.closest?.('.modal')) return;
    if (el.classList.contains('toggle-bg-particles')) return;
    el.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
  });
  setStaticBackdrop();
}

function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('theme', next);
  applyTheme(next);
}

const savedTheme = localStorage.getItem('theme') || 'dark';
document.documentElement.dataset.theme = savedTheme;

const BG_PARTICLES_KEY = 'bgParticlesInteractive';

function getBgParticlesInteractive() {
  const v = localStorage.getItem(BG_PARTICLES_KEY);
  return v !== '0' && v !== 'false';
}

function setBgParticlesInteractive(on) {
  localStorage.setItem(BG_PARTICLES_KEY, on ? '1' : '0');
  if (typeof window.__metanoiaSyncBgParticlesInteractive === 'function') {
    window.__metanoiaSyncBgParticlesInteractive(on);
  }
  document.dispatchEvent(new CustomEvent('metanoia:bgparticles', { detail: { on: !!on } }));
}

function applyBgParticlesToggleState() {
  const btn = document.getElementById('bg-particles-toggle');
  const label = document.getElementById('bg-particles-label');
  if (!btn) return;
  const on = getBgParticlesInteractive();
  btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  if (label) {
    const t = window.MetanoiaI18n && window.MetanoiaI18n.t;
    label.textContent = t
      ? t(on ? 'settings.bgParticles.on' : 'settings.bgParticles.off')
      : on
        ? 'On'
        : 'Off';
  }
}

function wireBgParticlesToggle() {
  const el = document.getElementById('bg-particles-toggle');
  if (!el || el.__bgParticlesWired) return;
  el.__bgParticlesWired = true;
  applyBgParticlesToggleState();
  el.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    setBgParticlesInteractive(!getBgParticlesInteractive());
    applyBgParticlesToggleState();
  });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      setBgParticlesInteractive(!getBgParticlesInteractive());
      applyBgParticlesToggleState();
    }
  });
}

function wireThemeToggle() {
  document.querySelectorAll('.toggle').forEach((el) => {
    if (el.classList.contains('toggle-bg-particles')) return;
    if (el.__themeWired) return;
    el.__themeWired = true;
    el.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleTheme();
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleTheme();
      }
    });
  });
}

function markActiveNav() {
  const current = window.location.pathname.split('/').pop() || 'index.html';
  const t = window.MetanoiaI18n && window.MetanoiaI18n.t;
  const homeLabel = t ? t('nav.home') : 'Μετάνοια';
  const homeHref = 'index.html';

  document.querySelectorAll('nav a').forEach((link) => {
    const sectionKey = link.getAttribute('data-i18n');
    const sectionHref =
      link.getAttribute('data-nav-href') ||
      link.dataset.navSectionHref ||
      link.getAttribute('href');

    if (!link.dataset.navSectionKey && sectionKey && sectionKey !== 'nav.home') {
      link.dataset.navSectionKey = sectionKey;
    }
    const canonicalHref = link.getAttribute('data-nav-href') || link.dataset.navSectionHref;
    if (canonicalHref && canonicalHref !== 'index.html') {
      link.dataset.navSectionHref = canonicalHref;
    } else if (sectionHref && sectionHref !== 'index.html' && !link.dataset.navSectionHref) {
      link.dataset.navSectionHref = sectionHref;
    }

    const isCurrent = (link.dataset.navSectionHref || sectionHref) === current;
    link.classList.remove('active');

    if (isCurrent && current === 'index.html') {
      link.classList.add('active');
      return;
    }

    if (isCurrent) {
      link.textContent = homeLabel;
      link.setAttribute('href', homeHref);
      link.setAttribute('data-i18n', 'nav.home');
      link.dataset.navShowsHome = 'true';
      return;
    }

    if (link.dataset.navShowsHome === 'true') {
      link.dataset.navShowsHome = '';
      const restoreKey = link.dataset.navSectionKey;
      const restoreHref = link.dataset.navSectionHref;
      if (restoreKey) link.setAttribute('data-i18n', restoreKey);
      if (restoreHref) link.setAttribute('href', restoreHref);
      if (restoreKey && t) link.textContent = t(restoreKey);
    }
  });

  if (typeof window.__metanoiaRefreshParticleNav === 'function') {
    window.__metanoiaRefreshParticleNav();
  }
}

window.markActiveNav = markActiveNav;

function wireLogoNavReveal() {
  const header = document.querySelector('header');
  const brand = document.querySelector('.header-brand');
  const logo = brand ? brand.querySelector('.logo-placeholder') : document.querySelector('.logo-placeholder');
  const nav = document.querySelector('header nav');
  if (!header || !logo || !nav) return;

  const hoverZone = brand || logo;

  const HIDE_IDLE_MS = 1500;
  let hideTimer = 0;

  function clearTimers() {
    if (hideTimer) window.clearTimeout(hideTimer);
    hideTimer = 0;
  }

  function hideNav() {
    header.classList.remove('nav-revealed');
    if (hideTimer) window.clearTimeout(hideTimer);
    hideTimer = 0;
  }

  function scheduleHide() {
    if (hideTimer) window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(hideNav, HIDE_IDLE_MS);
  }

  function revealNow() {
    header.classList.add('nav-revealed');
    if (hideTimer) window.clearTimeout(hideTimer);
    hideTimer = 0;
  }

  hoverZone.addEventListener('mouseenter', revealNow, { passive: true });

  // Touch/mobile + click: first interaction reveals menu; second click can navigate home (if logo is <a>)
  logo.addEventListener('click', (e) => {
    const isRevealed = header.classList.contains('nav-revealed');
    if (!isRevealed) {
      e.preventDefault();
      revealNow();
      scheduleHide();
      return;
    }
    scheduleHide();
  });

  hoverZone.addEventListener(
    'mouseleave',
    () => {
      // Держим меню на экране ещё 3 секунды после ухода с лого
      if (header.classList.contains('nav-revealed')) scheduleHide();
    },
    { passive: true },
  );

  // Позволяем навести на nav после раскрытия (и продлеваем жизнь меню)
  nav.addEventListener('mouseenter', revealNow, { passive: true });
  nav.addEventListener(
    'mouseleave',
    () => header.classList.contains('nav-revealed') && scheduleHide(),
    { passive: true },
  );
  nav.addEventListener('focusin', revealNow);
  nav.addEventListener('focusout', () => header.classList.contains('nav-revealed') && scheduleHide());

  // Любое действие в header/nav продлевает жизнь меню ещё на 3 секунды (idle-таймер)
  ['mousemove', 'pointermove', 'click', 'keydown'].forEach((evt) => {
    header.addEventListener(
      evt,
      () => header.classList.contains('nav-revealed') && scheduleHide(),
      { passive: evt !== 'keydown' },
    );
  });

  // При уходе со страницы — убрать
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') {
      clearTimers();
      hideNav();
    }
  });
}

async function wireAuthSessionLink() {
  const links = [
    document.getElementById('site-auth-link'),
    document.getElementById('mobile-auth-link'),
  ].filter(Boolean);
  if (!links.length) return;

  const label = (key, fallback) => {
    const t = window.MetanoiaI18n && window.MetanoiaI18n.t;
    return t ? t(key) : fallback;
  };

  function setSignedOut() {
    links.forEach((link) => {
      link.textContent = label('auth.signIn', 'Sign in');
      link.href = 'auth.html';
      link.onclick = null;
    });
  }

  try {
    if (typeof getSupabase !== 'function') {
      setSignedOut();
      return;
    }
    const sb = getSupabase();
    const { data } = await sb.auth.getSession();
    if (data && data.session) {
      links.forEach((link) => {
        link.textContent = label('auth.signOut', 'Sign out');
        link.href = '#';
        link.onclick = async (e) => {
          e.preventDefault();
          await sb.auth.signOut();
          window.location.href = 'auth.html';
        };
      });
      return;
    }
  } catch (e) {
    console.warn('[auth] session link failed', e);
  }
  setSignedOut();
}

async function wireAuthSessionLink() {
  const links = [
    document.getElementById('site-auth-link'),
    document.getElementById('mobile-auth-link'),
  ].filter(Boolean);
  if (!links.length) return;

  const label = (key, fallback) => {
    const t = window.MetanoiaI18n && window.MetanoiaI18n.t;
    return t ? t(key) : fallback;
  };

  function setSignedOut() {
    links.forEach((link) => {
      link.textContent = label('auth.signIn', 'Sign in');
      link.href = 'auth.html';
      link.onclick = null;
    });
  }

  try {
    if (typeof getSupabase !== 'function') {
      setSignedOut();
      return;
    }
    const sb = getSupabase();
    const { data } = await sb.auth.getSession();
    if (data && data.session) {
      links.forEach((link) => {
        link.textContent = label('auth.signOut', 'Sign out');
        link.href = '#';
        link.onclick = async (e) => {
          e.preventDefault();
          await sb.auth.signOut();
          window.location.href = 'auth.html';
        };
      });
      return;
    }
  } catch (e) {
    console.warn('[auth] session link failed', e);
  }
  setSignedOut();
}

async function requireAuth() {
  // Mark pages requiring auth with <body data-require-auth="true">
  const should = document.body && document.body.dataset && document.body.dataset.requireAuth === 'true';
  if (!should) return;
  try {
    const sb = getSupabase();
    const { data, error } = await sb.auth.getSession();
    if (error) throw error;
    if (!data || !data.session) window.location.href = 'auth.html';
  } catch (e) {
    console.warn('[auth] session check failed', e);
    window.location.href = 'auth.html';
  }
}

const INDEX_A4_WIDTH_RATIO = 210 / 297;

function computeIndexColumnWidthPx() {
  const header = document.querySelector('body.index-page header');
  const headerBottom = header ? header.getBoundingClientRect().bottom : 72;
  const availableH = Math.max(240, window.innerHeight - headerBottom - 16);
  const fromA4 = availableH * INDEX_A4_WIDTH_RATIO;
  const maxW = Math.max(280, Math.floor(window.innerWidth * 0.92));
  return Math.min(Math.floor(fromA4), maxW);
}

function indexTextColumnBox() {
  const column = document.querySelector('.index-text-column');
  if (!column) return null;
  const r = column.getBoundingClientRect();
  if (r.width < 1) return null;
  return { left: r.left, top: r.top, width: r.width, height: r.height, right: r.right };
}

function measureHiddenNaturalWidth(el, columnWidth) {
  const probe = el.cloneNode(true);
  probe.style.position = 'absolute';
  probe.style.visibility = 'hidden';
  probe.style.pointerEvents = 'none';
  probe.style.maxWidth = 'none';
  probe.style.whiteSpace = 'nowrap';
  if (columnWidth > 0) probe.style.width = `${columnWidth}px`;
  else probe.style.width = 'auto';
  document.body.appendChild(probe);
  const w = Math.ceil(probe.getBoundingClientRect().width);
  document.body.removeChild(probe);
  return w;
}

function measureTitleTextWidth(title, fontSizePx) {
  const cs = getComputedStyle(title);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return 0;
  const weight = cs.fontWeight || '600';
  const family = cs.fontFamily || '"Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.font = `${cs.fontStyle || 'normal'} ${weight} ${fontSizePx}px ${family}`;
  return ctx.measureText((title.textContent || '').trim()).width;
}

function fitIndexTitleFontSize(title, columnWidth) {
  title.style.width = '100%';
  title.style.maxWidth = '100%';
  title.style.textAlign = 'justify';
  title.style.textAlignLast = 'justify';
  title.style.fontSize = '';
  const min = 36;
  const max = Math.min(columnWidth * 0.58, 300);
  let lo = min;
  let hi = max;
  let best = min;

  while (lo <= hi + 0.01) {
    const mid = Math.round(((lo + hi) / 2) * 2) / 2;
    const natural = measureTitleTextWidth(title, mid);
    if (natural <= columnWidth + 0.5) {
      best = mid;
      lo = mid + 0.5;
    } else {
      hi = mid - 0.5;
    }
  }
  title.style.fontSize = `${best}px`;
}

function fitIndexBodySizeForColumn(line, excerpt, columnWidth) {
  const root = document.documentElement;
  root.style.setProperty('--index-morph-body-size', '');
  if (line) {
    line.style.fontSize = '';
    line.style.whiteSpace = 'nowrap';
    line.style.width = '100%';
  }
  if (excerpt) excerpt.style.fontSize = '';

  let size = parseFloat(getComputedStyle(line || excerpt || document.body).fontSize) || 22.5;
  const min = 14;
  const probeLine = line || excerpt;
  if (!probeLine) return;

  while (size > min && measureHiddenNaturalWidth(probeLine, columnWidth) > columnWidth) {
    size -= 0.5;
    root.style.setProperty('--index-morph-body-size', `${size}px`);
    if (line) line.style.fontSize = '';
    if (excerpt) excerpt.style.fontSize = '';
  }
}

function syncIndexTextColumnWidth() {
  if (!document.body?.classList.contains('index-page')) return;
  const column = document.querySelector('.index-text-column');
  const line = document.querySelector('.cover-line');
  const title = document.querySelector('.cover-title');
  const excerpt = document.querySelector('.excerpt p');
  if (!column || !line) return;

  const w = computeIndexColumnWidthPx();
  column.style.width = `${w}px`;
  document.documentElement.style.setProperty('--index-text-column-width', `${w}px`);

  if (title) fitIndexTitleFontSize(title, w);
  fitIndexBodySizeForColumn(line, excerpt, w);
}

let indexTextColumnResizeTimer = 0;
function scheduleIndexTextColumnSync() {
  if (indexTextColumnResizeTimer) clearTimeout(indexTextColumnResizeTimer);
  indexTextColumnResizeTimer = setTimeout(() => {
    indexTextColumnResizeTimer = 0;
    syncIndexTextColumnWidth();
    syncManifestoSourceLayout();
  }, 120);
}

function syncManifestoSourceLayout() {
  const src = document.getElementById('manifesto-particle-source');
  const box = indexTextColumnBox();
  if (!src || !box) return;
  src.style.left = `${box.left}px`;
  src.style.width = `${box.width}px`;
}

function initIndexTextColumn() {
  if (!document.body?.classList.contains('index-page')) return;
  const sync = () => {
    syncIndexTextColumnWidth();
    syncManifestoSourceLayout();
  };
  const run = () => {
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(sync);
    } else {
      sync();
    }
  };
  run();
  window.addEventListener('resize', scheduleIndexTextColumnSync);
}

function bootSiteChrome() {
  if (window.MetanoiaMobile && typeof window.MetanoiaMobile.apply === 'function') {
    window.MetanoiaMobile.apply();
  }
  if (window.MetanoiaI18n && typeof window.MetanoiaI18n.ensureSiteSettings === 'function') {
    window.MetanoiaI18n.ensureSiteSettings();
  }
  if (window.MetanoiaI18n && typeof window.MetanoiaI18n.apply === 'function') {
    window.MetanoiaI18n.apply();
  }
  applyTheme(document.documentElement.dataset.theme || savedTheme);
  wireThemeToggle();
  wireBgParticlesToggle();
  initIndexTextColumn();
}

bootSiteChrome();
wireLogoNavReveal();
requireAuth().then(() => wireAuthSessionLink());

document.addEventListener('metanoia:langchange', () => {
  applyTheme(document.documentElement.dataset.theme || 'dark');
  markActiveNav();
  if (window.MetanoiaI18n && typeof window.MetanoiaI18n.updateSiteSettings === 'function') {
    window.MetanoiaI18n.updateSiteSettings();
  }
  applyBgParticlesToggleState();
  wireAuthSessionLink();
  scheduleIndexTextColumnSync();
});

window.__metanoiaSyncIndexTextColumnWidth = syncIndexTextColumnWidth;
window.__metanoiaIndexTextColumnBox = indexTextColumnBox;
window.__metanoiaSyncManifestoSourceLayout = syncManifestoSourceLayout;
window.wireAuthSessionLink = wireAuthSessionLink;
window.applyBgParticlesToggleState = applyBgParticlesToggleState;
window.getBgParticlesInteractive = getBgParticlesInteractive;
window.setBgParticlesInteractive = setBgParticlesInteractive;

document.addEventListener('metanoia:bgparticles', applyBgParticlesToggleState);
