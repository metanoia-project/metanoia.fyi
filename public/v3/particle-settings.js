/**
 * Particle / animation tuning — localStorage + settings panel (⋯ menu).
 */
(function () {
  const STORAGE_KEY = 'metanoia-particle-settings-v1';

  const DEFAULTS = {
    performance: {
      targetFps: 120,
    },
    index: {
      particleCount: 16000,
      bodyParticleReserveRatio: 0.5,
      closeParticles: 480,
      particleSize: 1.35,
      baseRadius: 250,
      morphTweenSpeed: 0.15,
      manifestoTweenSpeed: 0.15,
      blockBlendSpeed: 0.09,
      textFollowBase: 0.38,
      textFollowMorph: 0.52,
      textFollowRepelMul: 0.14,
      snapMorphThreshold: 0.85,
      snapTextMorph: 0.92,
      sphereAngleSpeed: 0.003,
      manifestoWheelCooldown: 30,
      attraction: 0.005,
      damping: 0.95,
      dampingRepel: 0.86,
      repelStrength: 52,
      repelRadius: 145,
      logoStrokeWeight: 1.25,
      textStrokeBody: 1.35,
      textStrokeTitle: 1.55,
    },
    logo: {
      particleCount: 800,
      particleSize: 1.25,
      holdFrames: 90,
      transFrames: 36,
      navMorphSpeed: 0.16,
      attrMorph: 0.034,
      dampMorph: 0.88,
      dampHover: 0.84,
      attrNavText: 0.058,
      attrNavOrbit: 0.11,
      dampNavOrbit: 0.74,
      attrNavCentered: 0.17,
      dampNavCentered: 0.7,
      scatterSpeedBase: 32,
      scatterSpeedMult: 2.75,
      navFollowMin: 0.2,
      navFollowMax: 0.78,
      navHighlightMorph: 0.55,
    },
    orbit: {
      orbitSpeed: 0.004,
      orbitRadiusX: 320,
      orbitRadiusY: 320,
      travelLo: 0.03,
      travelHi: 0.97,
    },
  };

  const FIELDS = [
    { section: 'settings.particles.section.performance', group: 'performance', key: 'targetFps', min: 30, max: 240, step: 1, reload: true },

    { section: 'settings.particles.section.index', group: 'index', key: 'particleCount', min: 8000, max: 50000, step: 1000, reload: true },
    { section: 'settings.particles.section.index', group: 'index', key: 'bodyParticleReserveRatio', min: 0.1, max: 0.9, step: 0.01 },
    { section: 'settings.particles.section.index', group: 'index', key: 'particleSize', min: 0.5, max: 3.5, step: 0.05 },
    { section: 'settings.particles.section.index', group: 'index', key: 'closeParticles', min: 120, max: 1200, step: 20, reload: true },
    { section: 'settings.particles.section.index', group: 'index', key: 'baseRadius', min: 120, max: 360, step: 5 },
    { section: 'settings.particles.section.index', group: 'index', key: 'morphTweenSpeed', min: 0.02, max: 0.35, step: 0.005 },
    { section: 'settings.particles.section.index', group: 'index', key: 'manifestoTweenSpeed', min: 0.02, max: 0.35, step: 0.005 },
    { section: 'settings.particles.section.index', group: 'index', key: 'blockBlendSpeed', min: 0.01, max: 0.2, step: 0.005 },
    { section: 'settings.particles.section.index', group: 'index', key: 'textFollowBase', min: 0.05, max: 0.8, step: 0.02 },
    { section: 'settings.particles.section.index', group: 'index', key: 'textFollowMorph', min: 0.1, max: 0.9, step: 0.02 },
    { section: 'settings.particles.section.index', group: 'index', key: 'textFollowRepelMul', min: 0.02, max: 0.5, step: 0.02 },
    { section: 'settings.particles.section.index', group: 'index', key: 'snapMorphThreshold', min: 0.5, max: 0.99, step: 0.01 },
    { section: 'settings.particles.section.index', group: 'index', key: 'snapTextMorph', min: 0.5, max: 0.99, step: 0.01 },
    { section: 'settings.particles.section.index', group: 'index', key: 'sphereAngleSpeed', min: 0.0005, max: 0.02, step: 0.0005 },
    { section: 'settings.particles.section.index', group: 'index', key: 'manifestoWheelCooldown', min: 4, max: 60, step: 1 },
    { section: 'settings.particles.section.indexCursor', group: 'index', key: 'attraction', min: 0.001, max: 0.02, step: 0.001 },
    { section: 'settings.particles.section.indexCursor', group: 'index', key: 'damping', min: 0.8, max: 0.99, step: 0.01 },
    { section: 'settings.particles.section.indexCursor', group: 'index', key: 'dampingRepel', min: 0.7, max: 0.98, step: 0.01 },
    { section: 'settings.particles.section.indexCursor', group: 'index', key: 'repelStrength', min: 8, max: 90, step: 2 },
    { section: 'settings.particles.section.indexCursor', group: 'index', key: 'repelRadius', min: 60, max: 220, step: 5 },
    { section: 'settings.particles.section.indexCursor', group: 'index', key: 'logoStrokeWeight', min: 0.5, max: 3, step: 0.05 },
    { section: 'settings.particles.section.indexCursor', group: 'index', key: 'textStrokeBody', min: 0.5, max: 3, step: 0.05 },
    { section: 'settings.particles.section.indexCursor', group: 'index', key: 'textStrokeTitle', min: 0.5, max: 3.5, step: 0.05 },

    { section: 'settings.particles.section.logo', group: 'logo', key: 'particleCount', min: 400, max: 3200, step: 100, reload: true },
    { section: 'settings.particles.section.logo', group: 'logo', key: 'particleSize', min: 0.5, max: 3.5, step: 0.05 },
    { section: 'settings.particles.section.logo', group: 'logo', key: 'holdFrames', min: 20, max: 200, step: 5 },
    { section: 'settings.particles.section.logo', group: 'logo', key: 'transFrames', min: 12, max: 90, step: 2 },
    { section: 'settings.particles.section.logo', group: 'logo', key: 'navMorphSpeed', min: 0.04, max: 0.35, step: 0.01 },
    { section: 'settings.particles.section.logo', group: 'logo', key: 'attrMorph', min: 0.01, max: 0.1, step: 0.002 },
    { section: 'settings.particles.section.logo', group: 'logo', key: 'dampMorph', min: 0.7, max: 0.98, step: 0.01 },
    { section: 'settings.particles.section.logo', group: 'logo', key: 'dampHover', min: 0.65, max: 0.98, step: 0.01 },
    { section: 'settings.particles.section.logo', group: 'logo', key: 'attrNavText', min: 0.02, max: 0.15, step: 0.005 },
    { section: 'settings.particles.section.logo', group: 'logo', key: 'attrNavOrbit', min: 0.03, max: 0.2, step: 0.005 },
    { section: 'settings.particles.section.logo', group: 'logo', key: 'dampNavOrbit', min: 0.5, max: 0.95, step: 0.01 },
    { section: 'settings.particles.section.logo', group: 'logo', key: 'attrNavCentered', min: 0.05, max: 0.3, step: 0.01 },
    { section: 'settings.particles.section.logo', group: 'logo', key: 'dampNavCentered', min: 0.5, max: 0.95, step: 0.01 },
    { section: 'settings.particles.section.logo', group: 'logo', key: 'scatterSpeedBase', min: 8, max: 64, step: 2 },
    { section: 'settings.particles.section.logo', group: 'logo', key: 'scatterSpeedMult', min: 1, max: 5, step: 0.25 },
    { section: 'settings.particles.section.logo', group: 'logo', key: 'navFollowMin', min: 0.05, max: 0.5, step: 0.02 },
    { section: 'settings.particles.section.logo', group: 'logo', key: 'navFollowMax', min: 0.3, max: 1, step: 0.02 },
    { section: 'settings.particles.section.logo', group: 'logo', key: 'navHighlightMorph', min: 0.2, max: 0.95, step: 0.05 },

    { section: 'settings.particles.section.orbit', group: 'orbit', key: 'orbitSpeed', min: 0.001, max: 0.02, step: 0.0005 },
    { section: 'settings.particles.section.orbit', group: 'orbit', key: 'orbitRadiusX', min: 120, max: 520, step: 10 },
    { section: 'settings.particles.section.orbit', group: 'orbit', key: 'orbitRadiusY', min: 120, max: 520, step: 10 },
    { section: 'settings.particles.section.orbit', group: 'orbit', key: 'travelLo', min: 0, max: 0.2, step: 0.01 },
    { section: 'settings.particles.section.orbit', group: 'orbit', key: 'travelHi', min: 0.8, max: 1, step: 0.01 },
  ];

  let state = loadState();

  function cloneDefaults() {
    return JSON.parse(JSON.stringify(DEFAULTS));
  }

  function loadState() {
    const base = cloneDefaults();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      for (const group of Object.keys(base)) {
        if (parsed[group] && typeof parsed[group] === 'object') {
          Object.assign(base[group], parsed[group]);
        }
      }
    } catch (e) {
      console.warn('[particle-settings] load failed', e);
    }
    return base;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('[particle-settings] save failed', e);
    }
  }

  function t(key, fallback) {
    if (window.MetanoiaI18n && typeof window.MetanoiaI18n.t === 'function') {
      return window.MetanoiaI18n.t(key);
    }
    return fallback || key;
  }

  function getSection(group) {
    return { ...DEFAULTS[group], ...state[group] };
  }

  function get(group, key) {
    if (state[group] && state[group][key] != null) return state[group][key];
    return DEFAULTS[group][key];
  }

  function set(group, key, value, opts) {
    const field = FIELDS.find((f) => f.group === group && f.key === key);
    let v = Number(value);
    if (!Number.isFinite(v)) return;
    if (field) {
      v = Math.min(field.max, Math.max(field.min, v));
      if (field.step >= 1) v = Math.round(v);
      else v = Math.round(v / field.step) * field.step;
    }
    if (!state[group]) state[group] = {};
    state[group][key] = v;
    saveState();
    document.dispatchEvent(
      new CustomEvent('metanoia:particlesettings', {
        detail: { group, key, value: v, reload: !!(field && field.reload) || !!(opts && opts.reload) },
      }),
    );
    if ((field && field.reload) || (opts && opts.reload)) {
      window.setTimeout(() => window.location.reload(), 80);
    }
  }

  function resetAll() {
    state = cloneDefaults();
    saveState();
    document.dispatchEvent(new CustomEvent('metanoia:particlesettings', { detail: { reset: true } }));
    window.location.reload();
  }

  function labelForField(field) {
    const k = `settings.particles.field.${field.group}.${field.key}`;
    const translated = t(k, '');
    if (translated && translated !== k) return translated;
    return field.key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
  }

  function mountPanel(panelEl) {
    if (!panelEl || panelEl.querySelector('.site-settings-particles')) return;
    if (window.MetanoiaMobile && window.MetanoiaMobile.isSimple()) return;
    if (
      !document.body ||
      !document.body.classList.contains('index-page')
    ) {
      return;
    }

    const wrap = document.createElement('div');
    wrap.className = 'site-settings-particles';

    const head = document.createElement('div');
    head.className = 'site-settings-particles-head';
    head.innerHTML = `<span class="site-settings-label" data-i18n="settings.particles.title">${t(
      'settings.particles.title',
      'Particles',
    )}</span>`;
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'site-settings-particles-reset';
    resetBtn.dataset.i18n = 'settings.particles.reset';
    resetBtn.textContent = t('settings.particles.reset', 'Reset');
    resetBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      resetAll();
    });
    head.append(resetBtn);
    wrap.append(head);

    const scroll = document.createElement('div');
    scroll.className = 'site-settings-particles-scroll';

    let currentSection = '';
    FIELDS.forEach((field) => {
      if (field.section !== currentSection) {
        currentSection = field.section;
        const sec = document.createElement('div');
        sec.className = 'site-settings-particles-section';
        sec.dataset.i18n = field.section;
        sec.textContent = t(field.section, currentSection);
        scroll.append(sec);
      }

      const row = document.createElement('label');
      row.className = 'site-settings-particles-row';
      const name = document.createElement('span');
      name.className = 'site-settings-particles-name';
      name.textContent = labelForField(field);
      const val = document.createElement('span');
      val.className = 'site-settings-particles-val';
      val.textContent = String(get(field.group, field.key));
      const input = document.createElement('input');
      input.type = 'range';
      input.min = String(field.min);
      input.max = String(field.max);
      input.step = String(field.step);
      input.value = String(get(field.group, field.key));
      input.addEventListener('input', (e) => {
        e.stopPropagation();
        val.textContent = input.value;
      });
      input.addEventListener('change', (e) => {
        e.stopPropagation();
        set(field.group, field.key, input.value);
        val.textContent = String(get(field.group, field.key));
        input.value = String(get(field.group, field.key));
      });
      row.append(name, val, input);
      scroll.append(row);
    });

    const note = document.createElement('p');
    note.className = 'site-settings-particles-note';
    note.dataset.i18n = 'settings.particles.reloadNote';
    note.textContent = t(
      'settings.particles.reloadNote',
      'Count / FPS changes reload the page.',
    );
    scroll.append(note);
    wrap.append(scroll);
    panelEl.append(wrap);
  }

  function refreshPanelLabels() {
    const root = document.querySelector('.site-settings-particles');
    if (!root) return;
    root.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    root.querySelectorAll('.site-settings-particles-row').forEach((row, i) => {
      const field = FIELDS[i];
      if (!field) return;
      const name = row.querySelector('.site-settings-particles-name');
      if (name) name.textContent = labelForField(field);
    });
  }

  window.MetanoiaParticleSettings = {
    DEFAULTS,
    FIELDS,
    getSection,
    get,
    set,
    resetAll,
    mountPanel,
    refreshPanelLabels,
  };

  document.addEventListener('metanoia:langchange', refreshPanelLabels);
})();
