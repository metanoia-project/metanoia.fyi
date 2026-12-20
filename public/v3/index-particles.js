/**
 * Index — фоновые частицы: сфера → Helvetica-текст при «скролле».
 * Фиксированное число частиц; mobile-simple — статический текст без частиц.
 */
(function () {
  if (window.MetanoiaMobile && window.MetanoiaMobile.isSimple()) return;

  let PARTICLE_COUNT = 16000;
  let CLOSE_PARTICLES = 480;
  let BASE_RADIUS = 250;
  let MORPH_TWEEN_SPEED = 0.15;
  let MANIFESTO_TWEEN_SPEED = 0.15;
  let BLOCK_BLEND_SPEED = 0.09;
  const EXCERPT_SELECTORS =
    '.cover-title, .cover-line, .excerpt p, .manifesto-link';
  const FONT_STACK = '"Helvetica Neue", Helvetica, Arial, sans-serif';
  let LOGO_STROKE_WEIGHT = 1.25;
  let TEXT_STROKE_BODY = 1.35;
  let TEXT_STROKE_TITLE = 1.55;
  let PARTICLE_SIZE = 1.35;
  const MASK_ALPHA_THRESH = 40;
  let TARGET_FPS = 120;
  const FRAME_BASE_MS = 1000 / 60;
  const HOVER_RED = [210, 48, 48];
  const HOVER_BLUE = [42, 102, 214];

  let isMobile = /iPhone|iPod|Android/i.test(navigator.userAgent);
  let repel_radius;
  let radius_;
  let angle = 0;
  let points = [];
  let attraction = 0.005;
  let damping = 0.95;
  let dampingRepel = 0.86;
  let repel_strength = 52;
  let textFollowBase = 0.38;
  let textFollowMorph = 0.52;
  let textFollowRepelMul = 0.14;
  let snapMorphThreshold = 0.85;
  let snapTextMorph = 0.92;
  let sphereAngleSpeed = 0.003;
  let manifestoWheelCooldownFrames = 30;
  const MANIFESTO_SCROLL_THRESHOLD = 72;
  const MANIFESTO_GESTURE_IDLE_MS = 700;
  const MANIFESTO_STEP_LOCK_MS = 1400;
  const TITLE_OUTLINE_PARTICLE_SPACING = 0.72;
  const SPHERE_HINT_HOLD_MS = 3600;
  const SPHERE_HINT_IN_MS = 1600;
  const SPHERE_HINT_OUT_MS = 1600;
  let bodyParticleReserveRatio = 0.5;
  let bgParticlesInteractive = true;

  function textParticlesCount() {
    return Math.max(0, PARTICLE_COUNT - CLOSE_PARTICLES);
  }

  function applyParticleSettings() {
    const s = window.MetanoiaParticleSettings;
    if (!s) return;
    const ix = s.getSection('index');
    const perf = s.getSection('performance');
    const prevCount = PARTICLE_COUNT;
    PARTICLE_COUNT = ix.particleCount;
    bodyParticleReserveRatio = ix.bodyParticleReserveRatio;
    CLOSE_PARTICLES = ix.closeParticles;
    BASE_RADIUS = ix.baseRadius;
    MORPH_TWEEN_SPEED = ix.morphTweenSpeed;
    MANIFESTO_TWEEN_SPEED = ix.manifestoTweenSpeed;
    BLOCK_BLEND_SPEED = ix.blockBlendSpeed;
    textFollowBase = ix.textFollowBase;
    textFollowMorph = ix.textFollowMorph;
    textFollowRepelMul = ix.textFollowRepelMul;
    snapMorphThreshold = ix.snapMorphThreshold;
    snapTextMorph = ix.snapTextMorph;
    sphereAngleSpeed = ix.sphereAngleSpeed;
    manifestoWheelCooldownFrames = ix.manifestoWheelCooldown;
    attraction = ix.attraction;
    damping = ix.damping;
    dampingRepel = ix.dampingRepel;
    repel_strength = ix.repelStrength;
    PARTICLE_SIZE = ix.particleSize;
    LOGO_STROKE_WEIGHT = PARTICLE_SIZE * 0.926;
    TEXT_STROKE_BODY = PARTICLE_SIZE;
    TEXT_STROKE_TITLE = PARTICLE_SIZE * 1.148;
    TARGET_FPS = perf.targetFps;
    if (!isMobile) repel_radius = ix.repelRadius;
    if (typeof frameRate === 'function') frameRate(TARGET_FPS);
    if (points.length && prevCount !== PARTICLE_COUNT) window.location.reload();
  }

  applyParticleSettings();
  document.addEventListener('metanoia:particlesettings', (e) => {
    applyParticleSettings();
    const d = e.detail || {};
    if (d.reset || d.key === 'bodyParticleReserveRatio') {
      if (typeof window.__metanoiaRebuildIndexTextMask === 'function') {
        window.__metanoiaRebuildIndexTextMask();
      }
    }
  });

  let bgColor;
  let particleColor;

  let textMask = null;
  let hintMask = null;
  let excerptTargets = null;
  let manifestoBlockTargets = null;
  let closeMaskTargets = null;
  let manifestoBounds = null;
  let closeBounds = null;
  let manifestoExpand = 0;
  let manifestoBlockIdx = 0;
  let manifestoBlockFrom = 0;
  let manifestoBlockTo = 0;
  let manifestoBlockBlend = 1;
  let morphPhase = 0;
  let morphTween = 0;
  let morphAnimating = false;
  let manifestoPhase = 0;
  let manifestoTween = 0;
  let manifestoAnimating = false;
  let morphProgress = 0;
  let manifestoHover = false;
  let closeHover = false;
  let uiMouseX = -1;
  let uiMouseY = -1;
  let manifestoFrameCache = null;

  const batchSphere = [];
  const batchBody = [];
  const batchTitle = [];
  const batchHoverBlue = [];
  const batchHoverRed = [];
  const batchSphereHint = [];

  function frameStep() {
    return Math.min(typeof deltaTime === 'number' && deltaTime > 0 ? deltaTime / FRAME_BASE_MS : 1, 2.5);
  }

  function flushBatch(pts, col, sw) {
    if (!pts.length) return;
    stroke(col[0], col[1], col[2]);
    strokeWeight(sw);
    beginShape(POINTS);
    for (let i = 0; i < pts.length; i += 2) vertex(pts[i], pts[i + 1]);
    endShape();
    pts.length = 0;
  }

  function flushBatchAlpha(pts, col, sw, alpha) {
    if (!pts.length || alpha <= 0.001) return;
    stroke(col[0], col[1], col[2], alpha * 255);
    strokeWeight(sw);
    beginShape(POINTS);
    for (let i = 0; i < pts.length; i += 2) vertex(pts[i], pts[i + 1]);
    endShape();
  }

  function flushSphereHintBatch() {
    if (!batchSphereHint.length) return;
    const pulse = sphereHintPulse();
    const col = particleColor;
    const base = TEXT_STROKE_BODY;
    const layers = [
      { sw: base * (3.4 + pulse * 1.2), a: 0.045 + pulse * 0.04 },
      { sw: base * (2.15 + pulse * 0.7), a: 0.11 + pulse * 0.09 },
      { sw: base * (1.3 + pulse * 0.38), a: 0.34 + pulse * 0.2 },
      { sw: base * (0.84 + pulse * 0.2), a: 0.68 + pulse * 0.3 },
    ];
    for (const layer of layers) {
      flushBatchAlpha(batchSphereHint, col, layer.sw, layer.a);
    }
    batchSphereHint.length = 0;
  }

  function flushParticleBatches() {
    noFill();
    const col = particleColor;
    flushSphereHintBatch();
    flushBatch(batchSphere, col, LOGO_STROKE_WEIGHT);
    flushBatch(batchBody, col, TEXT_STROKE_BODY);
    flushBatch(batchTitle, col, TEXT_STROKE_TITLE);
    flushBatch(batchHoverBlue, HOVER_BLUE, TEXT_STROKE_TITLE);
    flushBatch(batchHoverRed, HOVER_RED, TEXT_STROKE_BODY);
  }
  let manifestoWheelCooldown = 0;
  let manifestoScrollAccum = 0;
  let touchScrollAccum = 0;
  let touchGestureStepped = false;
  let manifestoStepLockUntil = 0;
  let manifestoWheelQuietTimer = 0;
  let indexMaskLeftScreen = null;
  let indexMaskColumnWidth = null;
  let resizeMaskTimer = 0;
  let sphereHintStartTime = 0;
  let sphereHintSkipped = false;
  let sphereHintTargets = null;
  let sphereHintParticleCount = 0;

  function sphereHintLabel() {
    if (window.MetanoiaI18n && typeof window.MetanoiaI18n.t === 'function') {
      return window.MetanoiaI18n.t('index.scroll.hint');
    }
    return 'Scroll';
  }

  function paintSphereHintMask(mc, w, h, cx, cy) {
    mc.clearRect(0, 0, w, h);
    const fontSize = clamp(Math.min(w, h) * 0.032, 15, 24);
    const label = sphereHintLabel();

    mc.font = `400 ${fontSize}px ${FONT_STACK}`;
    mc.fillStyle = '#ffffff';
    mc.textAlign = 'center';
    mc.textBaseline = 'alphabetic';
    mc.fillText(label, cx, cy - fontSize * 0.35);

    const arrowY = cy + fontSize * 0.85;
    const arrowH = fontSize * 1.1;
    mc.strokeStyle = '#ffffff';
    mc.lineWidth = Math.max(1.4, fontSize * 0.11);
    mc.lineCap = 'round';
    mc.lineJoin = 'round';
    mc.beginPath();
    mc.moveTo(cx, arrowY - arrowH * 0.42);
    mc.lineTo(cx, arrowY + arrowH * 0.28);
    mc.moveTo(cx - arrowH * 0.28, arrowY - arrowH * 0.02);
    mc.lineTo(cx, arrowY + arrowH * 0.28);
    mc.lineTo(cx + arrowH * 0.28, arrowY - arrowH * 0.02);
    mc.stroke();
  }

  function buildSphereHintTargets() {
    const { w, h } = indexLayoutSize();
    const cx = w / 2;
    const cy = h / 2;
    if (!hintMask) hintMask = document.createElement('canvas');
    hintMask.width = w;
    hintMask.height = h;
    const mc = hintMask.getContext('2d', { willReadFrequently: true });
    if (!mc) return;

    if (document.fonts && document.fonts.load) {
      const fontSize = clamp(Math.min(w, h) * 0.032, 15, 24);
      document.fonts.load(`400 ${fontSize}px ${FONT_STACK}`);
    }

    paintSphereHintMask(mc, w, h, cx, cy);
    let pts = sampleMaskFromCanvas(mc, w, h, cx, cy, 'body');
    if (pts.length < 40) {
      sphereHintTargets = null;
      sphereHintParticleCount = 0;
      return;
    }

    centerMaskBlock(pts);
    const hintN = Math.min(
      Math.max(900, Math.floor(PARTICLE_COUNT * 0.055)),
      2400,
      PARTICLE_COUNT,
    );
    if (pts.length > hintN) pts = subsampleMask(pts, hintN);
    sphereHintParticleCount = Math.min(hintN, pts.length);
    sphereHintTargets = targetsFromMaskPts(pts, sphereHintParticleCount);
  }

  function sphereHintPulse() {
    const t = performance.now() * 0.001;
    return 0.5 + 0.5 * Math.sin(t * 2.45);
  }

  function sphereHintStrength() {
    if (sphereHintSkipped || morphTween > 0.03 || manifestoTween > 0.03) return 0;
    const elapsed = performance.now() - sphereHintStartTime;
    if (elapsed < 0) return 0;
    if (elapsed < SPHERE_HINT_IN_MS) return easeInOutCubic(elapsed / SPHERE_HINT_IN_MS);
    if (elapsed < SPHERE_HINT_HOLD_MS) return 1;
    if (elapsed < SPHERE_HINT_HOLD_MS + SPHERE_HINT_OUT_MS) {
      return 1 - easeInOutCubic((elapsed - SPHERE_HINT_HOLD_MS) / SPHERE_HINT_OUT_MS);
    }
    return 0;
  }

  function skipSphereHint() {
    sphereHintSkipped = true;
  }

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  /** Same smoothstep as particle-logo-header symbol morph (TRANS_FRAMES). */
  function smoothstep01(t) {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  }

  function indexMorphEase(t) {
    return smoothstep01(t);
  }

  function syncBgParticlesInteractiveFromStorage() {
    const v = localStorage.getItem('bgParticlesInteractive');
    bgParticlesInteractive = v !== '0' && v !== 'false';
  }

  window.__metanoiaSyncBgParticlesInteractive = function (on) {
    bgParticlesInteractive = !!on;
  };

  function syncParticleColor() {
    const light = document.documentElement.dataset.theme === 'light';
    particleColor = light ? [0, 0, 0] : [255, 255, 255];
  }

  function getThemeColors() {
    const computedStyle = getComputedStyle(document.documentElement);
    const bg = computedStyle.getPropertyValue('--bg').trim();
    return { bg: hexToRgb(bg) };
  }

  function hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)]
      : [255, 255, 255];
  }

  function indexLayoutSize() {
    return {
      w: document.documentElement.clientWidth,
      h: document.documentElement.clientHeight,
    };
  }

  function elementTier(el) {
    if (el.classList.contains('cover-title')) return 'title';
    if (el.classList.contains('manifesto-particle-title')) return 'title';
    if (el.classList.contains('manifesto-link')) return 'cta';
    if (el.classList.contains('manifesto-particle-close-glyph')) return 'close';
    return 'body';
  }

  function maskFont(cs, isTitle) {
    const weight = isTitle ? '600' : cs.fontWeight || '400';
    const family = cs.fontFamily || FONT_STACK;
    return `${cs.fontStyle || 'normal'} ${weight} ${cs.fontSize} ${family}`;
  }

  function domTextLines(el) {
    const lines = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node;

    while ((node = walker.nextNode())) {
      const text = node.textContent;
      if (!text || !text.trim()) continue;

      const range = document.createRange();
      let lineStart = 0;

      for (let i = 1; i <= text.length; i++) {
        range.setStart(node, lineStart);
        range.setEnd(node, i);
        const rects = range.getClientRects();
        if (rects.length < 1) continue;

        if (i > lineStart + 1) {
          range.setEnd(node, i - 1);
          const prevRects = range.getClientRects();
          const prevLast = prevRects[prevRects.length - 1];
          range.setEnd(node, i);
          const curLast = range.getClientRects();
          const curLastRect = curLast[curLast.length - 1];

          if (curLastRect.top > prevLast.top + 0.5) {
            range.setStart(node, lineStart);
            range.setEnd(node, i - 1);
            const lineRect = range.getBoundingClientRect();
            const slice = text.slice(lineStart, i - 1).trim();
            if (slice) {
              lines.push({
                text: slice,
                left: lineRect.left,
                top: lineRect.top,
                width: lineRect.width,
                height: lineRect.height,
              });
            }
            lineStart = i - 1;
            while (lineStart < text.length && text[lineStart] === ' ') lineStart++;
          }
        }
      }

      if (lineStart < text.length) {
        range.setStart(node, lineStart);
        range.setEnd(node, text.length);
        const lineRect = range.getBoundingClientRect();
        const slice = text.slice(lineStart).trim();
        if (slice) {
          lines.push({
            text: slice,
            left: lineRect.left,
            top: lineRect.top,
            width: lineRect.width,
            height: lineRect.height,
          });
        }
      }
    }

    return lines;
  }

  function lineBaselineY(mc, text, line) {
    const m = mc.measureText(text);
    const descent = m.actualBoundingBoxDescent;
    const bottom = line.top + line.height;
    if (descent > 0) return bottom - descent;
    return line.top + line.height * 0.78;
  }

  function paintLineToMask(mc, line, cs, isTitle) {
    let text = line.text;
    if (cs.textTransform === 'uppercase') text = text.toUpperCase();

    mc.font = maskFont(cs, isTitle);
    mc.letterSpacing = cs.letterSpacing;
    mc.textBaseline = 'alphabetic';
    mc.fillStyle = '#ffffff';
    mc.fillText(text, line.left, lineBaselineY(mc, text, line));
  }

  function indexColumnPaintBox() {
    const w = parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue('--index-text-column-width'),
    );
    if (!Number.isFinite(w) || w < 1) {
      const col = indexTextColumnJustifyBox();
      return col ? { left: col.left, width: col.width } : null;
    }
    const left =
      indexMaskLeftScreen != null
        ? indexMaskLeftScreen
        : indexParticleLeftScreen();
    return { left, width: w };
  }

  function isIndexColumnTextEl(el) {
    return !!(el && el.closest && el.closest('.index-text-column'));
  }

  function indexTextColumnJustifyBox() {
    if (typeof window.__metanoiaIndexTextColumnBox === 'function') {
      return window.__metanoiaIndexTextColumnBox();
    }
    const column = document.querySelector('.index-text-column');
    if (!column) return null;
    const r = column.getBoundingClientRect();
    if (r.width < 1) return null;
    return { left: r.left, width: r.width };
  }

  function excerptLineHeightPx(cs) {
    const fontSize = parseFloat(cs.fontSize) || 22;
    const lhRaw = cs.lineHeight;
    if (lhRaw === 'normal') return fontSize * 1.38;
    const lhNum = parseFloat(lhRaw);
    if (!Number.isFinite(lhNum) || lhNum <= 0) return fontSize * 1.38;
    if (String(lhRaw).includes('px') || lhNum > fontSize * 1.05) return lhNum;
    return fontSize * lhNum;
  }

  function excerptTypography(cs) {
    const fontSize = parseFloat(cs.fontSize) || 22.5;
    return {
      fontSize,
      lineHeight: excerptLineHeightPx(cs),
    };
  }

  function measureExcerptBlockLayout(excerptP, columnBox) {
    if (!excerptP || !columnBox) return null;
    const cs = getComputedStyle(excerptP);
    void excerptP.offsetHeight;
    const domLines = domTextLines(excerptP);
    if (!domLines.length) return null;

    const { lineHeight } = excerptTypography(cs);
    const lineCount = domLines.length;
    const startTop = domLines[0].top;
    const tailPad = Math.max(8, lineHeight * 0.28);
    const blockHeight = lineCount * lineHeight + tailPad;
    const ctaGap = Math.max(16, Math.round(lineHeight * 0.55));

    return {
      domLines,
      lineHeight,
      startTop,
      lineCount,
      blockHeight,
      ctaGap,
    };
  }

  function syncExcerptBlockLayout(main) {
    if (!main) main = document.querySelector('body.index-page > main.page');
    if (!main) return;

    const excerptP = main.querySelector('.excerpt p');
    const link = main.querySelector('.manifesto-link');
    const columnBox = indexColumnPaintBox();
    if (!excerptP || !link || !columnBox) return;

    excerptP.style.height = '';
    excerptP.style.minHeight = '';
    excerptP.style.paddingBottom = '0';
    link.style.marginTop = '';

    const layout = measureExcerptBlockLayout(excerptP, columnBox);
    if (!layout) return;

    excerptP.style.minHeight = `${Math.ceil(layout.blockHeight)}px`;
    link.style.marginTop = `${layout.ctaGap}px`;
  }

  function excerptLineNaturalWidth(mc, words) {
    if (!words.length) return 0;
    const widths = words.map((word) => mc.measureText(word).width);
    const space = mc.measureText(' ').width;
    return widths.reduce((sum, w) => sum + w, 0) + space * Math.max(0, words.length - 1);
  }

  function wrapParagraphLines(mc, text, cs, isTitle, maxWidth) {
    mc.font = maskFont(cs, isTitle);
    const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    const lines = [];
    let current = [];

    for (const word of words) {
      const next = current.concat(word);
      if (current.length && excerptLineNaturalWidth(mc, next) > maxWidth + 0.5) {
        lines.push(current.join(' '));
        current = [word];
      } else {
        current.push(word);
      }
    }
    if (current.length) lines.push(current.join(' '));
    return lines;
  }

  function paintExcerptLineWordJustifiedToMask(mc, line, cs, box, isLastLine) {
    let text = line.text;
    if (cs.textTransform === 'uppercase') text = text.toUpperCase();

    mc.font = maskFont(cs, false);
    mc.letterSpacing = cs.letterSpacing;
    mc.textBaseline = 'alphabetic';
    mc.fillStyle = '#ffffff';
    const y = lineBaselineY(mc, text, line);
    const x0 = box.left;
    const targetWidth = box.width;
    const words = text.split(/\s+/).filter(Boolean);

    if (!words.length) return;

    const widths = words.map((word) => mc.measureText(word).width);
    const spaceUnit = mc.measureText(' ').width;

    function paintLeft() {
      let x = x0;
      for (let i = 0; i < words.length; i++) {
        mc.fillText(words[i], x, y);
        if (i < words.length - 1) x += widths[i] + spaceUnit;
      }
    }

    if (words.length === 1 || isLastLine) {
      paintLeft();
      return;
    }

    const wordsWidth = widths.reduce((sum, w) => sum + w, 0);
    const spaceCount = words.length - 1;
    const minWidth = wordsWidth + spaceUnit * spaceCount;
    if (minWidth > targetWidth + 0.5) {
      paintLeft();
      return;
    }

    const extra = targetWidth - minWidth;
    const gap = spaceUnit + extra / spaceCount;
    let x = x0;
    for (let i = 0; i < words.length; i++) {
      mc.fillText(words[i], x, y);
      if (i < words.length - 1) x += widths[i] + gap;
    }
  }

  function paintExcerptParagraphToMask(mc, el, isTitle, columnBox) {
    const cs = getComputedStyle(el);
    const layout = measureExcerptBlockLayout(el, columnBox);
    if (!layout || !layout.domLines.length) return;

    const { domLines, lineHeight } = layout;
    const last = domLines.length - 1;

    for (let i = 0; i < domLines.length; i++) {
      const line = domLines[i];
      paintExcerptLineWordJustifiedToMask(
        mc,
        {
          text: line.text,
          left: columnBox.left,
          top: line.top,
          width: columnBox.width,
          height: lineHeight,
        },
        cs,
        columnBox,
        i === last,
      );
    }
  }

  function paintLineJustifiedToMask(mc, line, cs, isTitle, box) {
    let text = line.text;
    if (cs.textTransform === 'uppercase') text = text.toUpperCase();

    mc.font = maskFont(cs, isTitle);
    mc.letterSpacing = cs.letterSpacing;
    mc.textBaseline = 'alphabetic';
    mc.fillStyle = '#ffffff';
    const y = lineBaselineY(mc, text, line);
    const x0 = box.left;
    const targetWidth = box.width;
    const words = text.split(/\s+/).filter(Boolean);

    if (words.length === 1) {
      const word = words[0];
      const chars = [...word];
      if (chars.length < 2) {
        const w = mc.measureText(word).width;
        mc.fillText(word, x0 + targetWidth - w, y);
        return;
      }
      const charWidths = chars.map((ch) => mc.measureText(ch).width);
      const charsWidth = charWidths.reduce((sum, cw) => sum + cw, 0);
      const gap = (targetWidth - charsWidth) / (chars.length - 1);
      let x = x0;
      for (let i = 0; i < chars.length; i++) {
        mc.fillText(chars[i], x, y);
        x += charWidths[i] + gap;
      }
      return;
    }

    if (words.length < 2) {
      const chars = [...text];
      if (chars.length < 2) {
        mc.fillText(text, x0, y);
        return;
      }
      const charWidths = chars.map((ch) => mc.measureText(ch).width);
      const charsWidth = charWidths.reduce((sum, cw) => sum + cw, 0);
      const gap = (targetWidth - charsWidth) / (chars.length - 1);
      let x = x0;
      for (let i = 0; i < chars.length; i++) {
        mc.fillText(chars[i], x, y);
        x += charWidths[i] + gap;
      }
      return;
    }

    const widths = words.map((word) => mc.measureText(word).width);
    const wordsWidth = widths.reduce((sum, w) => sum + w, 0);
    const spaceCount = words.length - 1;
    const spaceUnit = mc.measureText(' ').width;
    const extra = Math.max(0, targetWidth - wordsWidth - spaceUnit * spaceCount);
    const gap = spaceUnit + extra / spaceCount;

    let x = x0;
    for (let i = 0; i < words.length; i++) {
      mc.fillText(words[i], x, y);
      x += widths[i] + gap;
    }
  }

  function paintLineOutlineJustifiedToMask(mc, line, cs, isTitle, box) {
    let text = line.text;
    if (cs.textTransform === 'uppercase') text = text.toUpperCase();

    mc.font = maskFont(cs, isTitle);
    mc.letterSpacing = cs.letterSpacing;
    mc.textBaseline = 'alphabetic';
    mc.lineJoin = 'round';
    mc.lineCap = 'round';
    const fontSize = parseFloat(cs.fontSize) || 48;
    mc.lineWidth = clamp(fontSize * 0.016, 1.5, 2.4);
    mc.strokeStyle = '#ffffff';
    const y = lineBaselineY(mc, text, line);
    const x0 = box.left;
    const targetWidth = box.width;
    const chars = [...text];

    if (chars.length < 2) {
      mc.strokeText(text, x0, y);
      return;
    }

    const charWidths = chars.map((ch) => mc.measureText(ch).width);
    const charsWidth = charWidths.reduce((sum, cw) => sum + cw, 0);
    const gap = (targetWidth - charsWidth) / (chars.length - 1);
    let x = x0;
    for (let i = 0; i < chars.length; i++) {
      mc.strokeText(chars[i], x, y);
      x += charWidths[i] + gap;
    }
  }

  function paintLineOutlineToMask(mc, line, cs, isTitle) {
    let text = line.text;
    if (cs.textTransform === 'uppercase') text = text.toUpperCase();

    mc.font = maskFont(cs, isTitle);
    mc.letterSpacing = cs.letterSpacing;
    mc.textBaseline = 'alphabetic';
    mc.lineJoin = 'round';
    mc.lineCap = 'round';
    const fontSize = parseFloat(cs.fontSize) || 48;
    mc.lineWidth = clamp(fontSize * 0.016, 1.5, 2.4);
    mc.strokeStyle = '#ffffff';
    mc.strokeText(text, line.left, lineBaselineY(mc, text, line));
  }

  function paintElementFromDomLines(mc, el, isTitle) {
    const cs = getComputedStyle(el);
    const columnBox = isIndexColumnTextEl(el) ? indexColumnPaintBox() : null;
    if (columnBox && el.matches('.excerpt p')) {
      paintExcerptParagraphToMask(mc, el, isTitle, columnBox);
      return;
    }
    if (columnBox) {
      for (const line of domTextLines(el)) {
        paintLineJustifiedToMask(mc, line, cs, isTitle, columnBox);
      }
      return;
    }

    const justified = cs.textAlign === 'justify';
    const colBox = indexTextColumnJustifyBox();
    const elBox = el.getBoundingClientRect();
    const box = colBox
      ? { left: colBox.left, width: colBox.width, top: elBox.top, height: elBox.height }
      : elBox;
    const lines = domTextLines(el);
    const alignLastLeft = cs.textAlignLast === 'left';
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const isLast = i === lines.length - 1;
      const useJustify = justified && !(alignLastLeft && isLast);
      if (useJustify) {
        paintLineJustifiedToMask(mc, line, cs, isTitle, box);
      } else {
        paintLineToMask(mc, line, cs, isTitle);
      }
    }
  }

  function paintElementOutlineFromDomLines(mc, el, isTitle) {
    const cs = getComputedStyle(el);
    const columnBox = isIndexColumnTextEl(el) ? indexColumnPaintBox() : null;
    for (const line of domTextLines(el)) {
      if (columnBox) {
        paintLineOutlineJustifiedToMask(mc, line, cs, isTitle, columnBox);
      } else {
        paintLineOutlineToMask(mc, line, cs, isTitle);
      }
    }
  }

  function maskCentroidY(mc, rect) {
    const x0 = Math.max(0, Math.floor(rect.left));
    const y0 = Math.max(0, Math.floor(rect.top));
    const rw = Math.max(1, Math.ceil(rect.width));
    const rh = Math.max(1, Math.ceil(rect.height));
    const img = mc.getImageData(x0, y0, rw, rh);
    const d = img.data;
    let sy = 0;
    let n = 0;
    for (let y = 0; y < rh; y++) {
      for (let x = 0; x < rw; x++) {
        if (d[(y * rw + x) * 4 + 3] > MASK_ALPHA_THRESH) {
          sy += y0 + y;
          n++;
        }
      }
    }
    return n ? sy / n : (rect.top + rect.bottom) / 2;
  }

  function calibrateMaskPtsY(main, mc, pts) {
    if (!pts.length) return;

    const probes = [
      main.querySelector('.cover-title'),
      main.querySelector('.cover-line'),
    ].filter(Boolean);

    let dySum = 0;
    let n = 0;

    for (const el of probes) {
      const lines = domTextLines(el);
      if (!lines.length) continue;
      const line = lines[0];
      const lineRect = {
        left: line.left,
        top: line.top,
        width: line.width,
        height: line.height,
      };
      const domCy = line.top + line.height * 0.62;
      const maskCy = maskCentroidY(mc, lineRect);
      dySum += domCy - maskCy;
      n++;
    }

    if (!n) return;
    const dy = dySum / n;
    if (Math.abs(dy) < 0.2) return;
    for (let i = 0; i < pts.length; i++) {
      pts[i].y += dy;
    }
  }

  function updateManifestoBounds(main) {
    manifestoBounds = null;
    const link = main.querySelector('.manifesto-link');
    if (!link) return;
    const r = link.getBoundingClientRect();
    if (r.width < 1) return;
    manifestoBounds = {
      left: r.left - 6,
      right: r.right + 6,
      top: r.top - 4,
      bottom: r.bottom + 4,
    };
  }

  function sampleMaskFromCanvas(mc, w, h, cx, cy, tier) {
    const img = mc.getImageData(0, 0, w, h);
    const d = img.data;
    const pts = [];
    const manifesto = tier === 'cta';
    const isClose = tier === 'close';
    for (let py = 0; py < h; py++) {
      for (let px = 0; px < w; px++) {
        const i = (py * w + px) * 4;
        if (d[i + 3] > MASK_ALPHA_THRESH) {
          pts.push({
            x: px - cx,
            y: py - cy,
            tier,
            manifesto,
            isClose,
          });
        }
      }
    }
    return pts;
  }

  function maskAlphaAt(d, w, h, x, y) {
    if (x < 0 || y < 0 || x >= w || y >= h) return 0;
    return d[(y * w + x) * 4 + 3];
  }

  /** Контур букв — только граница заливки (для cover-title / Μετάνοια). */
  function sampleMaskContourFromCanvas(mc, w, h, cx, cy, tier) {
    const img = mc.getImageData(0, 0, w, h);
    const d = img.data;
    const pts = [];
    const manifesto = tier === 'cta';
    const isClose = tier === 'close';
    const step = w * h > 900000 ? 2 : 1;

    for (let py = 0; py < h; py += step) {
      for (let px = 0; px < w; px += step) {
        if (maskAlphaAt(d, w, h, px, py) <= MASK_ALPHA_THRESH) continue;
        const edge =
          maskAlphaAt(d, w, h, px - 1, py) <= MASK_ALPHA_THRESH ||
          maskAlphaAt(d, w, h, px + 1, py) <= MASK_ALPHA_THRESH ||
          maskAlphaAt(d, w, h, px, py - 1) <= MASK_ALPHA_THRESH ||
          maskAlphaAt(d, w, h, px, py + 1) <= MASK_ALPHA_THRESH;
        if (!edge) continue;
        pts.push({
          x: px - cx,
          y: py - cy,
          tier,
          manifesto,
          isClose,
        });
      }
    }
    return pts;
  }

  function buildStrokeIndex(pts) {
    const cell = 1.15;
    const buckets = new Map();
    for (const p of pts) {
      const bx = Math.floor(p.x / cell);
      const by = Math.floor(p.y / cell);
      const key = bx + ',' + by;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(p);
    }

    function neighborsOf(p) {
      const bx = Math.floor(p.x / cell);
      const by = Math.floor(p.y / cell);
      const out = [];
      const seen = new Set();
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const list = buckets.get(bx + dx + ',' + (by + dy));
          if (!list) continue;
          for (const n of list) {
            const id = Math.round(n.x * 32) + ',' + Math.round(n.y * 32);
            if (seen.has(id)) continue;
            if (Math.hypot(n.x - p.x, n.y - p.y) > 2.2) continue;
            seen.add(id);
            out.push(n);
          }
        }
      }
      return out;
    }

    function pointId(p) {
      return Math.round(p.x * 32) + ',' + Math.round(p.y * 32);
    }

    return { neighborsOf, pointId };
  }

  function chainArcLength(chain) {
    let len = 0;
    for (let i = 1; i < chain.length; i++) {
      len += Math.hypot(chain[i].x - chain[i - 1].x, chain[i].y - chain[i - 1].y);
    }
    return len;
  }

  function strokeArmIndexed(cur, neighborsOf, pointId, blocked, heading) {
    const part = [];
    let dir = heading;
    for (;;) {
      let best = null;
      let bestScore = Infinity;
      for (const n of neighborsOf(cur)) {
        const nk = pointId(n);
        if (blocked.has(nk)) continue;
        const dx = n.x - cur.x;
        const dy = n.y - cur.y;
        const dist = Math.hypot(dx, dy);
        if (!dist) continue;
        const ux = dx / dist;
        const uy = dy / dist;
        const turn = dir ? 1 - (ux * dir.x + uy * dir.y) : 0;
        const score = dist + turn * 0.65;
        if (score < bestScore) {
          bestScore = score;
          best = n;
        }
      }
      if (!best) break;
      blocked.add(pointId(best));
      const dx = best.x - cur.x;
      const dy = best.y - cur.y;
      const dist = Math.hypot(dx, dy) || 1;
      dir = { x: dx / dist, y: dy / dist };
      part.push(best);
      cur = best;
    }
    return { chain: part, end: cur, heading: dir };
  }

  function traceIndexedChain(seed, neighborsOf, pointId, used) {
    const sk = pointId(seed);
    if (used.has(sk)) return [];

    const fwdBlocked = new Set(used);
    fwdBlocked.add(sk);
    const fwd = strokeArmIndexed(seed, neighborsOf, pointId, fwdBlocked, null);

    const bwdBlocked = new Set(used);
    bwdBlocked.add(sk);
    for (const p of fwd.chain) bwdBlocked.add(pointId(p));
    const bwd = strokeArmIndexed(seed, neighborsOf, pointId, bwdBlocked, null);

    used.add(sk);
    for (const p of fwd.chain) used.add(pointId(p));
    for (const p of bwd.chain) used.add(pointId(p));

    return bwd.chain.reverse().concat([seed], fwd.chain);
  }

  function orderLoopComponent(component, neighborsOf, pointId) {
    if (component.length < 3) return component;
    const cx = component.reduce((s, p) => s + p.x, 0) / component.length;
    const cy = component.reduce((s, p) => s + p.y, 0) / component.length;
    const start = component.reduce((best, p) => {
      const a = Math.atan2(best.y - cy, best.x - cx);
      const b = Math.atan2(p.y - cy, p.x - cx);
      return b < a ? p : best;
    });
    const ordered = [start];
    const used = new Set([pointId(start)]);
    let cur = start;
    for (let step = 0; step < component.length + 4; step++) {
      let best = null;
      let bestAng = Infinity;
      const base = Math.atan2(cur.y - cy, cur.x - cx);
      for (const n of neighborsOf(cur)) {
        const nk = pointId(n);
        if (used.has(nk)) continue;
        let ang = Math.atan2(n.y - cy, n.x - cx) - base;
        while (ang <= 0) ang += Math.PI * 2;
        if (ang < bestAng) {
          bestAng = ang;
          best = n;
        }
      }
      if (!best) break;
      used.add(pointId(best));
      ordered.push(best);
      cur = best;
    }
    return ordered.length > 2 ? ordered : component;
  }

  function collectComponent(start, neighborsOf, pointId, visited) {
    const stack = [start];
    const comp = [];
    while (stack.length) {
      const p = stack.pop();
      const id = pointId(p);
      if (visited.has(id)) continue;
      visited.add(id);
      comp.push(p);
      for (const n of neighborsOf(p)) {
        if (!visited.has(pointId(n))) stack.push(n);
      }
    }
    return comp;
  }

  function strokePointsToChains(pts) {
    if (!pts.length) return [];
    const { neighborsOf, pointId } = buildStrokeIndex(pts);
    const visited = new Set();
    const chains = [];

    const endpoints = pts.filter((p) => neighborsOf(p).length <= 1);
    const seeds = (endpoints.length ? endpoints : pts).slice().sort((a, b) => a.x - b.x || a.y - b.y);

    for (const seed of seeds) {
      const chain = traceIndexedChain(seed, neighborsOf, pointId, visited);
      if (chain.length > 1) chains.push(chain);
    }

    for (const p of pts) {
      const id = pointId(p);
      if (visited.has(id)) continue;
      const comp = collectComponent(p, neighborsOf, pointId, visited);

      const compEnds = comp.filter((q) => {
        const nbs = neighborsOf(q).filter((n) => comp.some((c) => pointId(c) === pointId(n)));
        return nbs.length <= 1;
      });

      if (compEnds.length >= 2) {
        const localUsed = new Set(visited);
        const chain = traceIndexedChain(compEnds[0], neighborsOf, pointId, localUsed);
        if (chain.length > 1) {
          chains.push(chain);
          for (const q of chain) visited.add(pointId(q));
        }
      } else if (comp.length > 2) {
        chains.push(orderLoopComponent(comp, neighborsOf, pointId));
      } else if (comp.length) {
        chains.push(comp);
      }
    }

    chains.sort(
      (a, b) => Math.min(...a.map((pt) => pt.x)) - Math.min(...b.map((pt) => pt.x))
    );
    return chains;
  }

  function allocateChainParticleCounts(lengths, count) {
    const n = lengths.length;
    if (!n || count < 1) return [];
    const totalLen = lengths.reduce((sum, len) => sum + len, 0) || 1;

    const need = lengths.map((len) =>
      len > 0 ? Math.max(2, Math.ceil(len / TITLE_OUTLINE_PARTICLE_SPACING)) : 0
    );
    const needSum = need.reduce((sum, v) => sum + v, 0);

    if (needSum <= count) {
      const allocs = need.slice();
      let left = count - needSum;
      const order = lengths
        .map((len, i) => ({ i, len }))
        .sort((a, b) => b.len - a.len);
      let k = 0;
      while (left > 0 && order.length) {
        allocs[order[k % order.length].i]++;
        left--;
        k++;
      }
      return allocs;
    }

    const raw = lengths.map((len) => (count * len) / totalLen);
    const allocs = raw.map((v) => Math.floor(v));
    let used = allocs.reduce((sum, v) => sum + v, 0);
    const frac = raw
      .map((v, i) => ({ i, f: v - Math.floor(v) }))
      .sort((a, b) => b.f - a.f);
    for (let i = 0; used < count && i < frac.length; i++) {
      allocs[frac[i].i]++;
      used++;
    }
    for (let i = 0; i < n; i++) {
      if (lengths[i] > 0 && allocs[i] < 2) allocs[i] = 2;
    }
    let over = allocs.reduce((sum, v) => sum + v, 0) - count;
    if (over > 0) {
      const order = allocs
        .map((v, i) => ({ i, v }))
        .filter((x) => x.v > 2)
        .sort((a, b) => b.v - a.v);
      let k = 0;
      while (over > 0 && order.length) {
        const idx = order[k % order.length].i;
        if (allocs[idx] > 2) {
          allocs[idx]--;
          over--;
        }
        k++;
      }
    }
    return allocs;
  }

  function resampleChainEvenly(chain, count) {
    if (!chain.length || count < 1) return [];
    if (chain.length === 1) {
      return Array.from({ length: count }, () => ({ ...chain[0] }));
    }

    const segLen = [];
    let total = 0;
    for (let i = 1; i < chain.length; i++) {
      const d = Math.hypot(chain[i].x - chain[i - 1].x, chain[i].y - chain[i - 1].y);
      segLen.push(d);
      total += d;
    }
    if (total < 1e-4) return [{ ...chain[0] }];

    const out = [];
    const step = total / Math.max(1, count);

    for (let i = 0; i < count; i++) {
      const target = i * step;
      let seg = 0;
      let segPos = 0;
      while (seg < segLen.length && segPos + segLen[seg] < target) {
        segPos += segLen[seg];
        seg++;
      }
      if (seg >= segLen.length) {
        out.push({ ...chain[chain.length - 1] });
        continue;
      }
      const t = segLen[seg] > 0 ? (target - segPos) / segLen[seg] : 0;
      const a = chain[seg];
      const b = chain[seg + 1];
      out.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        tier: a.tier,
        manifesto: !!a.manifesto,
        isClose: !!a.isClose,
      });
    }
    return out;
  }

  function outlinePathLength(chains) {
    return chains.reduce((sum, ch) => sum + chainArcLength(ch), 0);
  }

  function computeTitleOutlineBudget(titlePts, chains) {
    const lengths = chains.map((ch) => chainArcLength(ch));
    let needSum = 0;
    for (const len of lengths) {
      if (len > 0) needSum += Math.max(2, Math.ceil(len / TITLE_OUTLINE_PARTICLE_SPACING));
    }
    if (needSum < 1 && titlePts.length) {
      needSum = Math.max(1400, Math.sqrt(titlePts.length) * 16);
    }
    const minBody = Math.floor(PARTICLE_COUNT * bodyParticleReserveRatio);
    const maxTitle = Math.max(500, PARTICLE_COUNT - minBody);
    return clamp(needSum, 500, maxTitle);
  }

  function assignOutlineTargets(maskPts, count, cachedChains) {
    const chains = cachedChains || strokePointsToChains(maskPts);
    if (!chains.length) return [];

    const lengths = chains.map((ch) => Math.max(chainArcLength(ch), 1));
    const allocs = allocateChainParticleCounts(lengths, count);
    const out = [];

    for (let i = 0; i < chains.length; i++) {
      const alloc = allocs[i] || 0;
      if (alloc > 0) out.push(...resampleChainEvenly(chains[i], alloc));
    }

    return out;
  }

  function collectSingleElementMaskPoints(mc, w, h, cx, cy, el, outlineOnly) {
    const isTitle =
      el.classList.contains('cover-title') ||
      el.classList.contains('manifesto-particle-title');
    const cs = getComputedStyle(el);
    if (document.fonts && document.fonts.load) {
      document.fonts.load(maskFont(cs, isTitle));
    }
    const tier = elementTier(el);
    mc.clearRect(0, 0, w, h);
    if (outlineOnly) {
      paintElementOutlineFromDomLines(mc, el, isTitle);
      const elPts = sampleMaskFromCanvas(mc, w, h, cx, cy, tier);
      alignMaskToColumn(elPts, cx);
      return elPts;
    }
    paintElementFromDomLines(mc, el, isTitle);
    const elPts = sampleMaskFromCanvas(mc, w, h, cx, cy, tier);
    alignMaskToColumn(elPts, cx);
    return elPts;
  }

  function buildExcerptTargets(mc, w, h, cx, cy, excerptEls, main) {
    const titleEl = excerptEls.find((el) => el.classList.contains('cover-title'));
    const bodyEls = excerptEls.filter((el) => !el.classList.contains('cover-title'));

    const titlePts = titleEl
      ? collectSingleElementMaskPoints(mc, w, h, cx, cy, titleEl, true)
      : [];
    const bodyPts = bodyEls.length
      ? collectMaskPoints(mc, w, h, cx, cy, bodyEls, null)
      : [];
    const merged = titlePts.concat(bodyPts);
    if (merged.length < 800) return null;

    if (main && merged.length) {
      mc.clearRect(0, 0, w, h);
      for (const el of excerptEls) {
        const isTitle =
          el.classList.contains('cover-title') ||
          el.classList.contains('manifesto-particle-title');
        if (el.classList.contains('cover-title')) {
          paintElementOutlineFromDomLines(mc, el, true);
        } else {
          paintElementFromDomLines(mc, el, isTitle);
        }
      }
      calibrateMaskPtsY(main, mc, merged);
    }

    if (!titlePts.length) {
      return targetsFromMaskPts(
        merged.length > PARTICLE_COUNT ? subsampleMask(merged, PARTICLE_COUNT) : merged,
        PARTICLE_COUNT
      );
    }

    const titleChains = titlePts.length ? strokePointsToChains(titlePts) : [];
    const titleBudget = titlePts.length
      ? computeTitleOutlineBudget(titlePts, titleChains)
      : 0;
    const bodyBudget = Math.max(0, PARTICLE_COUNT - titleBudget);
    const bodySample =
      bodyPts.length > bodyBudget ? subsampleMask(bodyPts, bodyBudget) : bodyPts;
    return assignOutlineTargets(titlePts, titleBudget, titleChains).concat(
      targetsFromMaskPts(bodySample, bodyBudget),
    );
  }

  function manifestoBlockMaxParticleHeight() {
    const { h } = indexLayoutSize();
    const cy = h / 2;
    const bottomPad = clamp(h * 0.04, 20, 48);
    const bottomY = h - bottomPad - cy;
    return Math.max(80, bottomY - manifestoBlockTopParticleY());
  }

  function manifestoViewportContentHeight() {
    return manifestoBlockMaxParticleHeight();
  }

  function manifestoBlockTopParticleY() {
    const { h } = indexLayoutSize();
    const cy = h / 2;
    const header = document.querySelector('body.index-page header');
    const gap = clamp(h * 0.012, 8, 18);
    const topScreen = header ? header.getBoundingClientRect().bottom + gap : h * 0.14;
    return topScreen - cy;
  }

  function manifestoLinesFromBody(text) {
    return text
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .filter(Boolean);
  }

  function manifestoBlockParagraphHtml(words) {
    const text = words.join(' ');
    return `<section class="manifesto-block"><p>${escapeHtml(text)}</p></section>`;
  }

  function measureManifestoBlockHeight(words, includeTitle) {
    const root = document.querySelector('.manifesto-particle-paragraphs');
    const title = document.querySelector('.manifesto-particle-title');
    const src = document.getElementById('manifesto-particle-source');
    if (!root || !src || !words.length) return 0;

    if (title) title.style.display = includeTitle ? 'block' : 'none';
    root.innerHTML = manifestoBlockParagraphHtml(words);
    void src.offsetHeight;

    let h = root.scrollHeight;
    if (includeTitle && title && title.style.display !== 'none') {
      const titleStyle = getComputedStyle(title);
      h += title.offsetHeight + (parseFloat(titleStyle.marginBottom) || 0);
    }
    return h;
  }

  function getManifestoBlocks(text) {
    const words = manifestoLinesFromBody(text);
    const maxH = manifestoBlockMaxParticleHeight() * 0.9;
    if (!words.length) return [];

    const paragraphs = document.querySelector('.manifesto-particle-paragraphs');
    if (!paragraphs) {
      const chunk = Math.max(24, Math.floor(maxH / 20));
      const blocks = [];
      for (let i = 0; i < words.length; i += chunk) {
        blocks.push(words.slice(i, i + chunk));
      }
      return blocks.filter((b) => b.length);
    }

    const blocks = [];
    let chunk = [];

    for (const word of words) {
      const candidate = chunk.concat([word]);
      const isFirst = blocks.length === 0;
      const h = measureManifestoBlockHeight(candidate, isFirst);
      if (h > maxH && chunk.length > 0) {
        blocks.push(chunk);
        chunk = [word];
      } else {
        chunk = candidate;
      }
    }

    while (chunk.length > 1) {
      const isFirst = blocks.length === 0;
      if (measureManifestoBlockHeight(chunk, isFirst) <= maxH) break;
      blocks.push(chunk.slice(0, -1));
      chunk = chunk.slice(-1);
    }
    if (chunk.length) blocks.push(chunk);

    const title = document.querySelector('.manifesto-particle-title');
    if (title) title.style.display = '';

    return blocks.filter((b) => b.length);
  }

  function setManifestoMeasureBlock(blockIndex) {
    const src = document.getElementById('manifesto-particle-source');
    if (!src) return;
    const title = src.querySelector('.manifesto-particle-title');
    const blocks = src.querySelectorAll('.manifesto-block');
    blocks.forEach((blk, i) => {
      blk.style.display = i === blockIndex ? 'block' : 'none';
    });
    if (title) title.style.display = blockIndex === 0 ? 'block' : 'none';
    void src.offsetHeight;
  }

  function restoreManifestoMeasureBlocks() {
    const src = document.getElementById('manifesto-particle-source');
    if (!src) return;
    const title = src.querySelector('.manifesto-particle-title');
    src.querySelectorAll('.manifesto-block').forEach((blk) => {
      blk.style.display = '';
    });
    if (title) title.style.display = '';
  }

  function getManifestoBlockLines(text) {
    return getManifestoBlocks(text);
  }

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function fillManifestoParagraphs() {
    const root = document.querySelector('.manifesto-particle-paragraphs');
    if (!root) return;
    const text =
      window.MetanoiaI18n && window.MetanoiaI18n.t
        ? window.MetanoiaI18n.t('index.manifesto.body')
        : '';
    const blocks = getManifestoBlockLines(text);
    root.innerHTML = blocks
      .map((blockWords, bi) => {
        const text = blockWords.join(' ');
        return `<section class="manifesto-block" data-block="${bi}"><p>${escapeHtml(text)}</p></section>`;
      })
      .join('');
  }

  function maskPointsHeight(pts) {
    if (!pts.length) return 0;
    let ymin = Infinity;
    let ymax = -Infinity;
    for (const p of pts) {
      ymin = Math.min(ymin, p.y);
      ymax = Math.max(ymax, p.y);
    }
    return ymax - ymin;
  }

  function fitBlockToViewport(pts, maxH) {
    if (!pts.length || maxH < 1) return;
    let ymin = Infinity;
    let ymax = -Infinity;
    for (const p of pts) {
      ymin = Math.min(ymin, p.y);
      ymax = Math.max(ymax, p.y);
    }
    const h = ymax - ymin;
    if (h <= maxH) return;
    const scale = maxH / h;
    for (let i = 0; i < pts.length; i++) {
      pts[i].y = ymin + (pts[i].y - ymin) * scale;
    }
  }

  function alignMaskBlockTop(pts, topY) {
    if (!pts.length) return;
    let ymin = Infinity;
    for (const p of pts) {
      ymin = Math.min(ymin, p.y);
    }
    const dy = topY - ymin;
    if (Math.abs(dy) < 0.25) return;
    for (let i = 0; i < pts.length; i++) {
      pts[i].y += dy;
    }
  }

  function centerMaskBlock(pts) {
    if (!pts.length) return;
    let ymin = Infinity;
    let ymax = -Infinity;
    for (const p of pts) {
      ymin = Math.min(ymin, p.y);
      ymax = Math.max(ymax, p.y);
    }
    const cy = (ymin + ymax) * 0.5;
    for (let i = 0; i < pts.length; i++) {
      pts[i].y -= cy;
    }
  }

  function indexParticleLeftScreen() {
    const colBox = indexTextColumnJustifyBox();
    if (colBox) return colBox.left;
    const main = document.querySelector('body.index-page > main.page');
    if (main) {
      const r = main.getBoundingClientRect();
      const w = parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--index-text-column-width'),
      );
      if (Number.isFinite(w) && w > 0) return r.left + (r.width - w) * 0.5;
      const padL = parseFloat(getComputedStyle(main).paddingLeft);
      return r.left + (Number.isFinite(padL) ? padL : 48);
    }
    const w = document.documentElement.clientWidth;
    const col = Math.min(960, w);
    return (w - col) * 0.5 + 48;
  }

  function alignMaskToColumn(pts, cx) {
    if (!pts.length) return;
    const colLeft =
      indexMaskLeftScreen != null ? indexMaskLeftScreen : indexParticleLeftScreen();
    const colW = indexMaskColumnWidth;
    if (!Number.isFinite(colW) || colW < 1) {
      alignMaskLeft(pts, cx);
      return;
    }

    let xmin = Infinity;
    let xmax = -Infinity;
    for (const p of pts) {
      xmin = Math.min(xmin, p.x);
      xmax = Math.max(xmax, p.x);
    }
    const srcW = xmax - xmin;
    if (srcW < 1) return;
    const targetLeft = colLeft - cx;
    const scale = colW / srcW;
    for (let i = 0; i < pts.length; i++) {
      pts[i].x = targetLeft + (pts[i].x - xmin) * scale;
    }
  }

  function fitExcerptMaskToColumn(pts, cx) {
    if (!pts.length) return;
    const colLeftScreen =
      indexMaskLeftScreen != null ? indexMaskLeftScreen : indexParticleLeftScreen();
    const colW = indexMaskColumnWidth;
    if (!Number.isFinite(colW) || colW < 1) {
      alignMaskLeft(pts, cx);
      return;
    }

    const colLeft = colLeftScreen - cx;
    const colRight = colLeft + colW;
    let xmin = Infinity;
    let xmax = -Infinity;
    for (const p of pts) {
      xmin = Math.min(xmin, p.x);
      xmax = Math.max(xmax, p.x);
    }

    const dx = colLeft - xmin;
    if (Math.abs(dx) > 0.05) {
      for (let i = 0; i < pts.length; i++) pts[i].x += dx;
    }

    xmax = -Infinity;
    for (const p of pts) {
      xmax = Math.max(xmax, p.x);
    }

    if (xmax > colRight + 0.75) {
      const srcW = xmax - colLeft;
      if (srcW > 0.5) {
        const scale = colW / srcW;
        for (let i = 0; i < pts.length; i++) {
          pts[i].x = colLeft + (pts[i].x - colLeft) * scale;
        }
      }
    }
  }

  function alignMaskLeft(pts, cx) {
    if (!pts.length) return;
    let xmin = Infinity;
    for (const p of pts) {
      xmin = Math.min(xmin, p.x);
    }
    const targetLeft = (indexMaskLeftScreen != null ? indexMaskLeftScreen : indexParticleLeftScreen()) - cx;
    const dx = targetLeft - xmin;
    if (Math.abs(dx) < 0.25) return;
    for (let i = 0; i < pts.length; i++) {
      pts[i].x += dx;
    }
  }

  function unlockMeasureRoots(main) {
    const src = document.getElementById('manifesto-particle-source');
    const saved = {
      mainOverflow: main.style.overflow,
      mainOpacity: main.style.opacity,
      srcVisibility: src ? src.style.visibility : '',
      srcOpacity: src ? src.style.opacity : '',
    };
    main.style.overflow = 'visible';
    main.style.opacity = '1';
    if (src) {
      src.style.visibility = 'visible';
      src.style.opacity = '1';
    }
    void main.offsetHeight;
    return {
      restore() {
        main.style.overflow = saved.mainOverflow;
        main.style.opacity = saved.mainOpacity;
        if (src) {
          src.style.visibility = saved.srcVisibility;
          src.style.opacity = saved.srcOpacity;
        }
      },
    };
  }

  function queryMaskElements(selectorList) {
    const out = [];
    const seen = new Set();
    for (const sel of selectorList.split(',')) {
      const trimmed = sel.trim();
      document.querySelectorAll(trimmed).forEach((el) => {
        if (seen.has(el)) return;
        if (el.getBoundingClientRect().width < 1) return;
        seen.add(el);
        out.push(el);
      });
    }
    return out;
  }

  function collectMaskPoints(mc, w, h, cx, cy, elements, calibrateMain) {
    const merged = [];

    for (const el of elements) {
      const isTitle =
        el.classList.contains('cover-title') ||
        el.classList.contains('manifesto-particle-title');
      const cs = getComputedStyle(el);
      if (document.fonts && document.fonts.load) {
        document.fonts.load(maskFont(cs, isTitle));
      }
      const tier = elementTier(el);
      mc.clearRect(0, 0, w, h);
      paintElementFromDomLines(mc, el, isTitle);
      const elPts = sampleMaskFromCanvas(mc, w, h, cx, cy, tier);
      if (el.matches('.excerpt p')) {
        fitExcerptMaskToColumn(elPts, cx);
      } else {
        alignMaskToColumn(elPts, cx);
      }
      merged.push(...elPts);
    }

    if (calibrateMain && merged.length) {
      mc.clearRect(0, 0, w, h);
      for (const el of elements) {
        const isTitle =
          el.classList.contains('cover-title') ||
          el.classList.contains('manifesto-particle-title');
        paintElementFromDomLines(mc, el, isTitle);
      }
      calibrateMaskPtsY(calibrateMain, mc, merged);
    }

    return merged;
  }

  function closeLayoutFromBlockPts(pts) {
    const bodyPts = pts.filter((p) => !p.isClose && p.tier !== 'close');
    if (!bodyPts.length) return null;

    let ymin = Infinity;
    for (const p of bodyPts) ymin = Math.min(ymin, p.y);

    const ys = bodyPts.map((p) => p.y).sort((a, b) => a - b);
    let band = 14;
    for (let i = 1; i < ys.length; i++) {
      const d = ys[i] - ys[i - 1];
      if (ys[i - 1] <= ymin + 4 && d > 6) {
        band = d * 0.55;
        break;
      }
    }

    const firstLine = bodyPts.filter((p) => p.y <= ymin + band);
    if (!firstLine.length) return null;

    let xmin = Infinity;
    let ySum = 0;
    for (const p of firstLine) {
      xmin = Math.min(xmin, p.x);
      ySum += p.y;
    }
    const yCenter = ySum / firstLine.length;
    const lineSpan =
      Math.max(...firstLine.map((p) => p.y)) - Math.min(...firstLine.map((p) => p.y));
    const size = clamp(lineSpan * 1.15, 18, 32);
    const gap = clamp(size * 0.65, 12, 20);
    const xCenter = xmin - gap - size * 0.42;
    const half = size * 0.55;

    return {
      x: xCenter,
      y: yCenter,
      size,
      boundsParticle: {
        left: xCenter - half,
        right: xCenter + half,
        top: yCenter - half,
        bottom: yCenter + half,
      },
    };
  }

  function closeLayoutForBlock(blockIndex) {
    const { w, h } = indexLayoutSize();
    const cx = w / 2;
    const cy = h / 2;
    const src = document.getElementById('manifesto-particle-source');
    const size = clamp(24, 20, 30);
    const gap = 18;
    let x = null;
    let y = null;

    if (src) {
      setManifestoMeasureBlock(blockIndex);
      const block = src.querySelectorAll('.manifesto-block')[blockIndex];
      const title = blockIndex === 0 ? src.querySelector('.manifesto-particle-title') : null;
      const firstP = block && block.querySelector('p');
      const lineEl = blockIndex === 0 && title ? title : firstP;
      if (lineEl) {
        const lines = domTextLines(lineEl);
        if (lines.length) {
          const line = lines[0];
          x = line.left - gap - size * 0.42 - cx;
          y = line.top + line.height * 0.5 - cy;
        }
      }
      restoreManifestoMeasureBlocks();
    }

    if (x == null) {
      x = w - clamp(w * 0.045, 20, 44) - cx;
      y = clamp(h * 0.085, 48, 88) + size * 0.45 - cy;
    }

    const half = size * 0.55;
    return {
      x,
      y,
      size,
      boundsParticle: {
        left: x - half,
        right: x + half,
        top: y - half,
        bottom: y + half,
      },
    };
  }

  let closeLayoutsByBlock = [];

  function paintCloseGlyphMask(mc, lay, cx, cy) {
    mc.clearRect(0, 0, mc.canvas.width, mc.canvas.height);
    const px = lay.x + cx;
    const py = lay.y + cy;
    const half = lay.size * 0.38;
    mc.strokeStyle = '#ffffff';
    mc.lineWidth = Math.max(1.6, lay.size * 0.1);
    mc.lineCap = 'round';
    mc.beginPath();
    mc.moveTo(px - half, py - half);
    mc.lineTo(px + half, py + half);
    mc.moveTo(px + half, py - half);
    mc.lineTo(px - half, py + half);
    mc.stroke();
  }

  function sampleCloseMaskPts(mc, w, h, cx, cy) {
    const img = mc.getImageData(0, 0, w, h);
    const d = img.data;
    const pts = [];
    for (let py = 0; py < h; py++) {
      for (let px = 0; px < w; px++) {
        const i = (py * w + px) * 4;
        if (d[i + 3] > MASK_ALPHA_THRESH) {
          pts.push({
            x: px - cx,
            y: py - cy,
            tier: 'close',
            manifesto: false,
            isClose: true,
          });
        }
      }
    }
    return pts;
  }

  function buildCloseMaskTargets(mc, w, h, cx, cy, lay) {
    if (!lay) return [];
    paintCloseGlyphMask(mc, lay, cx, cy);
    let pts = sampleCloseMaskPts(mc, w, h, cx, cy);
    if (pts.length < 8) {
      pts = [];
      for (let i = 0; i < 120; i++) {
        const t = i * 0.52;
        pts.push({
          x: lay.x + Math.cos(t) * lay.size * 0.32,
          y: lay.y + Math.sin(t) * lay.size * 0.32,
          tier: 'close',
          manifesto: false,
          isClose: true,
        });
      }
    }
    if (pts.length > CLOSE_PARTICLES) pts = subsampleMask(pts, CLOSE_PARTICLES);
    return targetsFromMaskPts(pts, CLOSE_PARTICLES);
  }

  function mergeTextOnlyTargets(textPts) {
    const text = targetsFromMaskPts(
      textPts.length > PARTICLE_COUNT ? subsampleMask(textPts, PARTICLE_COUNT) : textPts,
      PARTICLE_COUNT
    );
    return text.map((t) => ({ ...t, isClose: false }));
  }

  function mergeTextAndCloseTargets(textPts, blockCloseTargets) {
    const close = blockCloseTargets;
    if (!close || !close.length) {
      return mergeTextOnlyTargets(textPts);
    }
    const text = targetsFromMaskPts(
      textPts.length > textParticlesCount()
        ? subsampleMask(textPts, textParticlesCount())
        : textPts,
      textParticlesCount()
    );
    const out = new Array(PARTICLE_COUNT);
    for (let i = 0; i < CLOSE_PARTICLES; i++) {
      const c = close[i % close.length];
      out[i] = {
        x: c.x,
        y: c.y,
        tier: 'close',
        manifesto: false,
        isClose: true,
      };
    }
    for (let i = 0; i < textParticlesCount(); i++) {
      out[CLOSE_PARTICLES + i] = {
        x: text[i].x,
        y: text[i].y,
        tier: text[i].tier,
        manifesto: false,
        isClose: false,
      };
    }
    return out;
  }

  function buildManifestoBlockTargets(mc, w, h, cx, cy) {
    const src = document.getElementById('manifesto-particle-source');
    const title = src && src.querySelector('.manifesto-particle-title');
    const blocks = src ? src.querySelectorAll('.manifesto-block') : [];
    const out = [];
    const maxH = manifestoBlockMaxParticleHeight();
    closeLayoutsByBlock = [];

    for (let b = 0; b < blocks.length; b++) {
      setManifestoMeasureBlock(b);
      const elements = [];
      if (b === 0 && title) elements.push(title);
      blocks[b].querySelectorAll('p').forEach((p) => elements.push(p));
      if (!elements.length) continue;

      let pts = collectMaskPoints(mc, w, h, cx, cy, elements, null);
      alignMaskBlockTop(pts, manifestoBlockTopParticleY());
      if (maskPointsHeight(pts) > maxH) fitBlockToViewport(pts, maxH);
      if (pts.length < 20) continue;

      const lay = closeLayoutFromBlockPts(pts) || closeLayoutForBlock(b);
      closeLayoutsByBlock[b] = lay;
      const blockClose = buildCloseMaskTargets(mc, w, h, cx, cy, lay);
      out.push(mergeTextAndCloseTargets(pts, blockClose));
    }

    restoreManifestoMeasureBlocks();
    return out;
  }

  function updateCloseBounds(blockIndex) {
    const idx = blockIndex == null ? manifestoBlockIdx : blockIndex;
    const lay = closeLayoutsByBlock[idx] || closeLayoutForBlock(idx);
    const { w, h } = indexLayoutSize();
    const cx = w / 2;
    const cy = h / 2;
    const canvas = document.getElementById('index-particle-bg');
    const cr = canvas ? canvas.getBoundingClientRect() : { left: 0, top: 0 };
    const b = lay.boundsParticle || {
      left: lay.x - lay.size * 0.55,
      right: lay.x + lay.size * 0.55,
      top: lay.y - lay.size * 0.55,
      bottom: lay.y + lay.size * 0.55,
    };
    closeBounds = {
      left: cr.left + b.left + cx,
      right: cr.left + b.right + cx,
      top: cr.top + b.top + cy,
      bottom: cr.top + b.bottom + cy,
    };
  }

  function syncParticleMetaFromTargets(source) {
    if (!source) return;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      if (!points[i]) continue;
      points[i].tier = source[i].tier;
      points[i].isManifesto = source[i].manifesto;
    }
  }

  function buildTextMask() {
    const { w, h } = indexLayoutSize();
    const cx = w / 2;
    const cy = h / 2;

    const main = document.querySelector('body.index-page > main.page');
    if (!main) return;

    fillManifestoParagraphs();
    if (typeof window.__metanoiaSyncManifestoSourceLayout === 'function') {
      window.__metanoiaSyncManifestoSourceLayout();
    }
    syncExcerptBlockLayout(main);
    const measure = unlockMeasureRoots(main);
    updateManifestoBounds(main);
    indexMaskLeftScreen = indexParticleLeftScreen();
    indexMaskColumnWidth = parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue('--index-text-column-width'),
    );

    if (!textMask) textMask = document.createElement('canvas');
    textMask.width = w;
    textMask.height = h;
    const mc = textMask.getContext('2d', { willReadFrequently: true });
    if (!mc) {
      measure.restore();
      return;
    }

    const excerptEls = queryMaskElements(EXCERPT_SELECTORS);
    const excerptTargetsBuilt = buildExcerptTargets(mc, w, h, cx, cy, excerptEls, main);
    closeLayoutsByBlock = [];
    let blockTargets = [];
    try {
      blockTargets = buildManifestoBlockTargets(mc, w, h, cx, cy);
    } finally {
      restoreManifestoMeasureBlocks();
    }
    indexMaskLeftScreen = null;
    indexMaskColumnWidth = null;
    measure.restore();

    if (!excerptTargetsBuilt || excerptTargetsBuilt.length < 800) {
      excerptTargets = null;
      manifestoBlockTargets = null;
      return;
    }

    excerptTargets = excerptTargetsBuilt;

    manifestoBlockTargets = blockTargets.length ? blockTargets : null;
    if (closeLayoutsByBlock.length) updateCloseBounds(0);

    syncParticleMetaFromTargets(excerptTargets);
  }

  function sphereHome(i, radius) {
    return {
      x: Math.sin(i + angle) * Math.sin(i * i) * radius,
      y: Math.cos(i * i) * radius,
    };
  }

  function subsampleMask(maskPts, count) {
    if (maskPts.length <= count) return maskPts;
    const step = maskPts.length / count;
    const out = new Array(count);
    for (let i = 0; i < count; i++) {
      out[i] = maskPts[Math.min(maskPts.length - 1, Math.floor(i * step + step * 0.5))];
    }
    return out;
  }

  function targetsFromMaskPts(maskPts, count) {
    const total = count == null ? PARTICLE_COUNT : count;
    const n = maskPts.length;
    const out = new Array(total);

    for (let i = 0; i < total; i++) {
      const idx = Math.min(n - 1, Math.floor((i * n) / total));
      const base = maskPts[idx];
      const dup = Math.floor(i / n);
      const jx = dup > 0 ? ((dup % 3) - 1) * 0.1 : 0;
      const jy = dup > 0 ? (Math.floor(dup / 3) % 3 - 1) * 0.1 : 0;

      out[i] = {
        x: base.x + jx,
        y: base.y + jy,
        tier: base.tier,
        manifesto: !!base.manifesto,
        isClose: !!base.isClose,
      };
    }
    return out;
  }

  function blendedManifestoFrame() {
    const eased = easeInOutCubic(manifestoBlockBlend);
    const b0 = manifestoBlockTargets[manifestoBlockFrom];
    const b1 = manifestoBlockTargets[manifestoBlockTo];
    const out = new Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      out[i] = {
        x: b0[i].x * (1 - eased) + b1[i].x * eased,
        y: b0[i].y * (1 - eased) + b1[i].y * eased,
        tier: eased > 0.5 ? b1[i].tier : b0[i].tier,
        manifesto: eased > 0.5 ? b1[i].manifesto : b0[i].manifesto,
        isClose: eased > 0.5 ? b1[i].isClose : b0[i].isClose,
      };
    }
    return out;
  }

  function resolveTextTarget(i) {
    const et = excerptTargets[i];
    if (!manifestoBlockTargets || !manifestoBlockTargets.length || manifestoExpand < 0.001 || !manifestoFrameCache) {
      return { ...et, isClose: false };
    }

    const exp = smoothstep01(manifestoExpand);
    const mt = manifestoFrameCache[i];

    return {
      x: et.x * (1 - exp) + mt.x * exp,
      y: et.y * (1 - exp) + mt.y * exp,
      tier: exp > 0.5 ? mt.tier : et.tier,
      manifesto: exp > 0.5 ? mt.manifesto : et.manifesto,
      isClose: exp > 0.5 ? mt.isClose : false,
    };
  }

  function hitManifestoLinkScreen(x, y) {
    if (!manifestoBounds || morphTween < 0.92 || manifestoTween > 0.08) return false;
    const b = manifestoBounds;
    return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
  }

  function requestMorphPhase(next) {
    const clamped = clamp(next, 0, 1);
    if (clamped === morphPhase) return false;
    if (morphAnimating) return false;
    morphPhase = clamped;
    morphAnimating = true;
    return true;
  }

  function openManifestoParticles() {
    if (!manifestoBlockTargets || !manifestoBlockTargets.length) {
      buildTextMask();
    }
    if (!manifestoBlockTargets || !manifestoBlockTargets.length) return;
    if (morphPhase < 1) requestMorphPhase(1);
    if (manifestoAnimating) return;
    manifestoPhase = 1;
    manifestoAnimating = true;
    manifestoBlockIdx = 0;
    manifestoBlockFrom = 0;
    manifestoBlockTo = 0;
    manifestoBlockBlend = 1;
    updateCloseBounds(0);
    resetManifestoGestureState();
    skipSphereHint();
  }

  function closeManifestoParticles() {
    if (manifestoAnimating && manifestoTween > 0.05 && manifestoTween < 0.95) return;
    manifestoPhase = 0;
    manifestoAnimating = true;
    manifestoBlockIdx = 0;
    manifestoBlockFrom = 0;
    manifestoBlockTo = 0;
    manifestoBlockBlend = 1;
    closeHover = false;
    resetManifestoGestureState();
  }

  function wheelDeltaPx(e) {
    let dy = e.deltaY;
    if (e.deltaMode === 1) dy *= 16;
    else if (e.deltaMode === 2) dy *= Math.max(320, window.innerHeight || 800);
    return dy;
  }

  function resetManifestoScrollAccum() {
    manifestoScrollAccum = 0;
    touchScrollAccum = 0;
  }

  function resetManifestoGestureState() {
    resetManifestoScrollAccum();
    touchGestureStepped = false;
    manifestoStepLockUntil = 0;
    if (manifestoWheelQuietTimer) {
      clearTimeout(manifestoWheelQuietTimer);
      manifestoWheelQuietTimer = 0;
    }
  }

  function manifestoScrollLocked() {
    return performance.now() < manifestoStepLockUntil;
  }

  function lockManifestoScroll() {
    manifestoStepLockUntil = performance.now() + MANIFESTO_STEP_LOCK_MS;
    resetManifestoScrollAccum();
  }

  function scheduleManifestoWheelQuiet() {
    if (manifestoWheelQuietTimer) clearTimeout(manifestoWheelQuietTimer);
    manifestoWheelQuietTimer = window.setTimeout(() => {
      manifestoWheelQuietTimer = 0;
      resetManifestoScrollAccum();
    }, MANIFESTO_GESTURE_IDLE_MS);
  }

  function consumeManifestoScroll(deltaY) {
    if (!deltaY) return false;
    if (manifestoTween < 0.95) return false;
    if (manifestoScrollLocked()) return false;

    scheduleManifestoWheelQuiet();
    manifestoScrollAccum += deltaY;
    if (Math.abs(manifestoScrollAccum) < MANIFESTO_SCROLL_THRESHOLD) return false;

    const dir = manifestoScrollAccum > 0 ? 1 : -1;
    const stepped = tryStepManifestoBlock(dir);
    const maxIdx = manifestoBlockTargets ? manifestoBlockTargets.length - 1 : 0;
    const atEnd =
      (dir > 0 && manifestoBlockIdx >= maxIdx) || (dir < 0 && manifestoBlockIdx <= 0);

    if (stepped || atEnd) {
      lockManifestoScroll();
      return stepped;
    }
    return false;
  }

  function tryStepManifestoBlock(dir) {
    if (!manifestoBlockTargets || !manifestoBlockTargets.length) return false;
    if (manifestoTween < 0.95) return false;
    if (manifestoBlockBlend < 1) return false;
    if (manifestoAnimating || morphAnimating) return false;
    if (manifestoWheelCooldown > 0) return false;
    const next = manifestoBlockIdx + dir;
    if (next < 0 || next >= manifestoBlockTargets.length) return false;
    manifestoBlockFrom = manifestoBlockIdx;
    manifestoBlockTo = next;
    manifestoBlockIdx = next;
    manifestoBlockBlend = 0;
    manifestoWheelCooldown = manifestoWheelCooldownFrames;
    updateCloseBounds(next);
    return true;
  }

  window.__metanoiaOpenManifesto = openManifestoParticles;
  window.__metanoiaCloseManifesto = closeManifestoParticles;

  function syncMorphUi() {
    const morph = indexMorphEase(morphTween);
    morphProgress = morphTween;
    document.documentElement.style.setProperty('--index-morph', String(morph));
    document.body.classList.toggle('index-morph-active', morphTween > 0.04);
    document.body.classList.toggle('index-morph-formed', morphTween > 0.92);
    document.body.classList.toggle('index-manifesto-open', manifestoTween > 0.12);
    if (typeof window.__metanoiaSetOrbitPause === 'function') {
      const inLogoTravel = morph >= 0.03 && morph <= 0.97;
      const shouldPause = inLogoTravel || manifestoTween > 0.08;
      if (!window.__metanoiaOrbitNavHover) {
        window.__metanoiaSetOrbitPause(shouldPause);
      }
    }
  }

  function handleIndexUiPointer(clientX, clientY) {
    const canvas = document.getElementById('index-particle-bg');
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    uiMouseX = clientX - r.left;
    uiMouseY = clientY - r.top;
    updatePointerHover();
  }

  function handleIndexUiClick(e) {
    const canvas = document.getElementById('index-particle-bg');
    if (!canvas) return;
    handleIndexUiPointer(e.clientX, e.clientY);

    if (closeHover && manifestoTween > 0.5) {
      e.preventDefault();
      e.stopPropagation();
      closeManifestoParticles();
      return;
    }

    if (
      (hitManifestoLinkScreen(e.clientX, e.clientY) || manifestoHover) &&
      morphTween >= 0.92 &&
      manifestoTween < 0.08
    ) {
      e.preventDefault();
      e.stopPropagation();
      openManifestoParticles();
    }
  }
  function syncIndexParticleCursor() {
    let cur = '';
    if (closeHover && manifestoTween > 0.5) cur = 'pointer';
    else if (manifestoHover && morphTween >= 0.92 && manifestoTween < 0.08) cur = 'pointer';
    document.body.style.cursor = cur;
    const canvas = document.getElementById('index-particle-bg');
    if (canvas) canvas.style.cursor = cur;
  }

  function updatePointerHover() {
    if (uiMouseX < 0 || uiMouseY < 0) {
      manifestoHover = false;
      closeHover = false;
      return;
    }
    const canvas = document.getElementById('index-particle-bg');
    if (!canvas) return;
    const cr = canvas.getBoundingClientRect();
    const x = cr.left + uiMouseX;
    const y = cr.top + uiMouseY;

    closeHover = false;
    if (closeBounds && manifestoTween > 0.5) {
      const c = closeBounds;
      const pad = 14;
      closeHover =
        x >= c.left - pad &&
        x <= c.right + pad &&
        y >= c.top - pad &&
        y <= c.bottom + pad;
    }

    manifestoHover = false;
    if (manifestoBounds && morphTween >= 0.92 && manifestoTween < 0.08) {
      const b = manifestoBounds;
      manifestoHover = x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
    }
    syncIndexParticleCursor();
  }

  function modalOpen() {
    const modal = document.getElementById('manifesto-modal');
    return modal && modal.style.display === 'flex';
  }

  function stepMorphInput(dir) {
    if (morphAnimating || manifestoAnimating) return;
    if (manifestoTween > 0.08) return;
    if (requestMorphPhase(morphPhase + dir)) skipSphereHint();
  }

  function onWheel(e) {
    if (modalOpen()) return;
    const deltaY = wheelDeltaPx(e);
    if (!deltaY) return;
    e.preventDefault();

    if (manifestoPhase > 0) {
      if (manifestoTween > 0.92) {
        if (consumeManifestoScroll(deltaY)) skipSphereHint();
      }
      return;
    }

    if (manifestoTween > 0.08) return;

    stepMorphInput(deltaY > 0 ? 1 : -1);
  }

  function onKeydown(e) {
    if (modalOpen()) return;
    if (e.key === 'Escape' && manifestoPhase > 0) {
      e.preventDefault();
      closeManifestoParticles();
      return;
    }
    if (manifestoTween > 0.08) {
      if (e.repeat) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        tryStepManifestoBlock(1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        tryStepManifestoBlock(-1);
      }
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
      e.preventDefault();
      stepMorphInput(1);
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      stepMorphInput(-1);
    }
  }

  function bindScrollInput(canvas) {
    const wheelOpts = { passive: false, capture: true };
    window.addEventListener('wheel', onWheel, wheelOpts);
    window.addEventListener('keydown', onKeydown);

    let touchStartY = null;
    document.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length === 1) {
          touchStartY = e.touches[0].clientY;
          touchScrollAccum = 0;
          touchGestureStepped = false;
        }
      },
      { passive: true }
    );
    document.addEventListener(
      'touchmove',
      (e) => {
        if (touchStartY == null || e.touches.length !== 1 || modalOpen()) return;
        const y = e.touches[0].clientY;
        const dy = touchStartY - y;
        touchStartY = y;
        if (Math.abs(dy) < 1) return;
        e.preventDefault();

        if (manifestoPhase > 0 && manifestoTween > 0.92) {
          if (touchGestureStepped || manifestoScrollLocked()) return;
          touchScrollAccum += dy;
          if (Math.abs(touchScrollAccum) >= MANIFESTO_SCROLL_THRESHOLD) {
            const dir = touchScrollAccum > 0 ? 1 : -1;
            const stepped = tryStepManifestoBlock(dir);
            const maxIdx = manifestoBlockTargets ? manifestoBlockTargets.length - 1 : 0;
            const atEnd =
              (dir > 0 && manifestoBlockIdx >= maxIdx) ||
              (dir < 0 && manifestoBlockIdx <= 0);
            if (stepped || atEnd) {
              touchGestureStepped = true;
              lockManifestoScroll();
            }
          }
        } else if (manifestoTween < 0.08) {
          if (Math.abs(dy) >= 16) {
            stepMorphInput(dy > 0 ? 1 : -1);
          }
        }
      },
      { passive: false, capture: true }
    );
    document.addEventListener('touchend', () => {
      touchStartY = null;
      touchScrollAccum = 0;
      touchGestureStepped = false;
    });

    document.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      uiMouseX = e.clientX - r.left;
      uiMouseY = e.clientY - r.top;
      updatePointerHover();
    });

    document.addEventListener('click', handleIndexUiClick, true);

    canvas.addEventListener('mousemove', () => {
      updatePointerHover();
      if (closeHover && manifestoTween > 0.5) {
        canvas.style.cursor = 'pointer';
        return;
      }
      if (!manifestoBounds || morphTween < 0.92 || manifestoTween > 0.08) {
        manifestoHover = false;
        canvas.style.cursor = '';
        return;
      }
      canvas.style.cursor = manifestoHover ? 'pointer' : '';
    });

    canvas.addEventListener('mouseleave', () => {
      manifestoHover = false;
      closeHover = false;
      canvas.style.cursor = '';
    });

    canvas.addEventListener('click', (e) => {
      const r = canvas.getBoundingClientRect();
      uiMouseX = e.clientX - r.left;
      uiMouseY = e.clientY - r.top;
      const sx = e.clientX;
      const sy = e.clientY;
      updatePointerHover();

      if (closeHover && manifestoExpand > 0.5) {
        closeManifestoParticles();
        return;
      }

      if (hitManifestoLinkScreen(sx, sy) || manifestoHover) {
        openManifestoParticles();
      }
    });
  }

  function drawParticle(p, morph, textFormed, hintStrength) {
    const isHint =
      hintStrength > 0.02 &&
      sphereHintTargets &&
      p.index < sphereHintParticleCount &&
      !textFormed &&
      morph < 0.06;
    if (isHint) {
      batchSphereHint.push(p.pos.x, p.pos.y);
      return;
    }
    const hoverBlue = p.isClose && closeHover && manifestoTween > 0.5;
    const hoverRed = p.isManifesto && manifestoHover && morphTween > 0.5;
    let batch;
    if (hoverBlue) batch = batchHoverBlue;
    else if (hoverRed) batch = batchHoverRed;
    else if (textFormed && (p.tier === 'title' || p.tier === 'close')) batch = batchTitle;
    else if (textFormed) batch = batchBody;
    else batch = batchSphere;
    batch.push(p.pos.x, p.pos.y);
  }

  function setup() {
    syncBgParticlesInteractiveFromStorage();
    document.addEventListener('metanoia:bgparticles', function (e) {
      bgParticlesInteractive = !!(e.detail && e.detail.on);
    });

    const themeColors = getThemeColors();
    bgColor = themeColors.bg;
    syncParticleColor();

    const { w: cw, h: ch } = indexLayoutSize();
    pixelDensity(1);
    frameRate(TARGET_FPS);

    if (isMobile) {
      createCanvas(cw, ch);
      radius_ = 160;
      repel_radius = 95;
    } else {
      createCanvas(cw, ch);
      radius_ = BASE_RADIUS;
      repel_radius =
        window.MetanoiaParticleSettings && typeof window.MetanoiaParticleSettings.get === 'function'
          ? window.MetanoiaParticleSettings.get('index', 'repelRadius')
          : 145;
    }

    window.__metanoiaBgParticleRadius = radius_;

    let canvas = null;
    const list = document.querySelectorAll('canvas');
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (c.closest('#orbital-follow')) continue;
      if (c.width === cw && c.height === ch) {
        canvas = c;
        break;
      }
    }
    if (!canvas) {
      for (let j = 0; j < list.length; j++) {
        const c = list[j];
        if (!c.closest('#orbital-follow')) {
          canvas = c;
          break;
        }
      }
    }
    if (!canvas && list.length) canvas = list[list.length - 1];
    if (!canvas) return;

    canvas.id = 'index-particle-bg';
    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.zIndex = '0';
    canvas.style.pointerEvents = 'none';
    document.body.insertBefore(canvas, document.body.firstChild);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      points.push({
        index: i,
        pos: createVector(0, 0),
        vel: createVector(0, 0),
        tier: 'body',
        isManifesto: false,
        isClose: false,
      });
    }

    sphereHintStartTime = performance.now();
    angle = 0;
    updateTargets();
    for (const p of points) p.vel.set(0, 0);

    const bootHint = () => buildSphereHintTargets();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(bootHint);
    } else {
      bootHint();
    }

    bindScrollInput(canvas);
    watchThemeChanges();
    buildTextMaskWhenReady();
    document.addEventListener('metanoia:langchange', () => {
      buildTextMaskWhenReady();
      buildSphereHintTargets();
    });
    window.__metanoiaRebuildIndexTextMask = buildTextMaskWhenReady;
    window.__metanoiaSyncExcerptBlockLayout = function () {
      syncExcerptBlockLayout();
    };
  }

  function buildTextMaskWhenReady() {
    const run = () => {
      if (typeof window.__metanoiaSyncIndexTextColumnWidth === 'function') {
        window.__metanoiaSyncIndexTextColumnWidth();
      }
      if (typeof window.__metanoiaSyncManifestoSourceLayout === 'function') {
        window.__metanoiaSyncManifestoSourceLayout();
      }
      if (typeof window.__metanoiaSyncExcerptBlockLayout === 'function') {
        window.__metanoiaSyncExcerptBlockLayout();
      }
      requestAnimationFrame(() => requestAnimationFrame(buildTextMask));
    };
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(run);
    } else {
      run();
    }
  }

  function watchThemeChanges() {
    const observer = new MutationObserver(() => {
      const themeColors = getThemeColors();
      bgColor = themeColors.bg;
      syncParticleColor();
      buildTextMaskWhenReady();
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    window.addEventListener('resize', () => {
      const { w, h } = indexLayoutSize();
      resizeCanvas(w, h);
      if (resizeMaskTimer) clearTimeout(resizeMaskTimer);
      resizeMaskTimer = setTimeout(() => {
        resizeMaskTimer = 0;
        buildTextMaskWhenReady();
        buildSphereHintTargets();
      }, 150);
    });
  }

  function applyRepel(p, mx, my, strength, maxR, dt) {
    const dx = p.pos.x - mx;
    const dy = p.pos.y - my;
    const distSq = dx * dx + dy * dy;
    const r = maxR == null ? repel_radius : maxR;
    if (distSq <= 0.1 || distSq >= r * r) return;
    const distance = sqrt(distSq);
    const falloff = 1 - distance / r;
    const repel = (strength * falloff * falloff) / distance * dt;
    const rx = dx * repel;
    const ry = dy * repel;
    p.vel.x += rx * 1.4;
    p.vel.y += ry * 1.4;
    p.pos.x += rx * 0.24;
    p.pos.y += ry * 0.24;
  }

  function draw() {
    const dt = frameStep();

    morphTween += (morphPhase - morphTween) * MORPH_TWEEN_SPEED * dt;
    if (Math.abs(morphTween - morphPhase) < 0.006) {
      morphTween = morphPhase;
      morphAnimating = false;
    }

    manifestoTween += (manifestoPhase - manifestoTween) * MANIFESTO_TWEEN_SPEED * dt;
    if (Math.abs(manifestoTween - manifestoPhase) < 0.006) {
      manifestoTween = manifestoPhase;
      manifestoAnimating = false;
    }
    manifestoExpand = manifestoTween;

    if (manifestoWheelCooldown > 0) manifestoWheelCooldown -= dt;
    if (manifestoBlockBlend < 1) {
      manifestoBlockBlend = Math.min(1, manifestoBlockBlend + BLOCK_BLEND_SPEED * dt);
      if (manifestoBlockBlend > 0.995) manifestoBlockBlend = 1;
    }
    manifestoFrameCache =
      manifestoBlockTargets && manifestoBlockTargets.length && manifestoTween > 0.001
        ? blendedManifestoFrame()
        : null;
    const morph = easeInOutCubic(morphTween);
    syncMorphUi();

    background(bgColor[0], bgColor[1], bgColor[2]);
    translate(width / 2, height / 2);

    const spread = radius_ * (1 + morph * 0.28);
    window.__metanoiaBgParticleRadius = spread;

    const mx = uiMouseX >= 0 ? uiMouseX : mouseX;
    const my = uiMouseY >= 0 ? uiMouseY : mouseY;
    const mouseOn = mx >= 0 && mx <= width && my >= 0 && my <= height;
    const mouseXc = mx - width / 2;
    const mouseYc = my - height / 2;
    const textMode = morph > 0.05 && excerptTargets;
    const textFormed = morph > 0.5;
    const spherePhase = morph < 0.15;
    const repelOn = bgParticlesInteractive && mouseOn;
    const follow = textMode ? textFollowBase + morph * textFollowMorph : 0;
    const followActive = repelOn ? follow * textFollowRepelMul : follow;
    const snapText = morph > snapTextMorph && !repelOn;
    const damp = Math.pow(repelOn ? dampingRepel : damping, dt);
    const hintStrength = sphereHintStrength();

    for (const p of points) {
      const i = p.index;
      const homeX = Math.sin(i + angle) * Math.sin(i * i) * spread;
      const homeY = Math.cos(i * i) * spread;
      let tx = homeX;
      let ty = homeY;

      if (
        hintStrength > 0.001 &&
        sphereHintTargets &&
        p.index < sphereHintParticleCount &&
        !textMode
      ) {
        const ht = sphereHintTargets[p.index];
        const breathe = hintStrength > 0.35 ? 1 + (sphereHintPulse() - 0.5) * 0.05 : 1;
        const hx = ht.x * breathe;
        const hy = ht.y * breathe;
        tx = homeX + (hx - homeX) * hintStrength;
        ty = homeY + (hy - homeY) * hintStrength;
      } else if (textMode) {
        const t = resolveTextTarget(i);
        p.tier = t.tier;
        p.isManifesto = t.manifesto;
        p.isClose = t.isClose;
        tx = homeX + (t.x - homeX) * morph;
        ty = homeY + (t.y - homeY) * morph;
      }

      const dx = tx - p.pos.x;
      const dy = ty - p.pos.y;
      p.vel.x += dx * attraction * dt;
      p.vel.y += dy * attraction * dt;
      if (repelOn && !p.isManifesto && !p.isClose) {
        applyRepel(p, mouseXc, mouseYc, repel_strength, null, dt);
      }
      p.vel.x *= damp;
      p.vel.y *= damp;
      p.pos.x += p.vel.x * dt;
      p.pos.y += p.vel.y * dt;

      if (
        hintStrength > 0.001 &&
        sphereHintTargets &&
        p.index < sphereHintParticleCount &&
        !textMode
      ) {
        const followHint = 0.035 + 0.22 * hintStrength;
        p.pos.x += (tx - p.pos.x) * followHint;
        p.pos.y += (ty - p.pos.y) * followHint;
      } else if (textMode) {
        const isUi = p.isManifesto || p.isClose;
        if (!spherePhase || !isUi) {
          const followK = isUi ? follow : followActive;
          p.pos.x += (tx - p.pos.x) * followK;
          p.pos.y += (ty - p.pos.y) * followK;

          if (snapText || (isUi && morph > snapMorphThreshold)) {
            p.pos.x = tx;
            p.pos.y = ty;
            p.vel.x = 0;
            p.vel.y = 0;
          }
        }
      }

      drawParticle(p, morph, textFormed, hintStrength);
    }

    flushParticleBatches();

    angle += sphereAngleSpeed * (1 - morph) * dt;
    if (window.__metanoiaAdvanceOrbit) window.__metanoiaAdvanceOrbit();
  }

  function updateTargets() {
    for (const p of points) {
      const i = p.index;
      const h = sphereHome(i, radius_);
      p.pos.set(h.x, h.y);
    }
  }

  window.setup = setup;
  window.draw = draw;
})();
