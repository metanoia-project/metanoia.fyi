// Page loading screen: the header's pixel yo-yo does "rock the baby".
// It drops from where the logo sits, forms the cradle (a still triangle of
// string), swings through it in depth, then winds back up into the logo's
// place, and the screen fades to the page. Runs before the app bundle; the
// app calls window.__bootDone() once the page has loaded.
(function () {
  var CELL = 3; // same pixel as the header logo (LOGO_CELL)
  var LOGO_SIZE = 99; // the header logo's height in px (2 * SHAPE_RADIUS)
  var FOCAL = 1400; // perspective for the swing in depth
  var MAX_MS = 12000;
  // The logo's silhouette (public/yoyo-logo-white-static.svg): two halves,
  // and the bearing between them.
  var BODY = new Path2D(
    'M229 540C229 463.5 232.9 386.4 237.6 310.2C240.4 263.2 248.6 190 293.7 190C307.8 190 317.7 198.6 329 208.2C350.4 226.4 369.5 247.6 388.4 268.6C405.9 288.1 424 309 441.4 328.7C458.4 348 476.9 369.8 493.7 388.8C510.4 407.6 509 408.2 509 429.6C509 466.4 509 503.2 509 540C509 576.8 509 613.6 509 650.4C509 671.8 510.4 672.4 493.7 691.2C476.9 710.2 458.4 732 441.4 751.3C424 771 405.9 791.9 388.4 811.4C369.5 832.4 350.4 853.6 329 871.8C317.7 881.4 307.8 890 293.7 890C248.6 890 240.4 816.8 237.6 769.8C232.9 693.6 229 616.5 229 540Z' +
      'M851 540C851 463.5 847.1 386.4 842.4 310.2C839.6 263.2 831.4 190 786.3 190C772.2 190 762.3 198.6 751 208.2C729.6 226.4 710.5 247.6 691.5 268.6C674.1 288.1 656 309 638.6 328.7C621.6 348 603.1 369.8 586.3 388.8C569.6 407.6 571 408.2 571 429.6C571 466.4 571 503.2 571 540C571 576.8 571 613.6 571 650.4C571 671.8 569.6 672.4 586.3 691.2C603.1 710.2 621.6 732 638.6 751.3C656 771 674.1 791.9 691.5 811.4C710.5 832.4 729.6 853.6 751 871.8C762.3 881.4 772.2 890 786.3 890C831.4 890 839.6 816.8 842.4 769.8C847.1 693.6 851 616.5 851 540Z' +
      'M509 475H571V605H509Z',
  );
  var CX = 540;
  var CY = 540;
  var BASE_SCALE = LOGO_SIZE / 700;

  var root = document.createElement('div');
  root.id = 'boot-loader';
  root.setAttribute('aria-hidden', 'true');
  var canvas = document.createElement('canvas');
  root.appendChild(canvas);
  var style = document.createElement('style');
  style.textContent =
    '#boot-loader{position:fixed;inset:0;z-index:1000;background:#000;color:#fff;transition:opacity .45s ease}' +
    'html.theme-light #boot-loader{background:#fff;color:#000}' +
    '#boot-loader.is-done{opacity:0;pointer-events:none}' +
    '#boot-loader canvas{display:block;width:100%;height:100%}';
  document.head.appendChild(style);
  document.body.insertBefore(root, document.body.firstChild);

  var ctx = canvas.getContext('2d');
  var probe = document.createElement('canvas').getContext('2d');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var start = performance.now();
  var doneAt = 0;
  var w = 0;
  var h = 0;
  var logoY = 0;
  var now0 = 0;

  function resize() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  // Where the header logo's centre is; ParticleNav publishes it as --logo-y
  // once the app has rendered. Until then, the usual spot.
  function targetLogoY() {
    var v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--logo-y'));
    return isFinite(v) ? v - (window.scrollY || 0) : 108;
  }

  function clamp(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }
  function ease(v) {
    v = clamp(v);
    return v * v * (3 - 2 * v);
  }

  // Pixels keep their size but are not snapped to a grid, so the yo-yo and
  // the string move smoothly instead of jumping a cell at a time.
  function cell(x, y, alpha) {
    ctx.globalAlpha = alpha;
    ctx.fillRect(x - CELL / 2, y - CELL / 2, CELL - 0.5, CELL - 0.5);
  }
  function line(a, b, alpha) {
    var n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / CELL));
    for (var i = 0; i <= n; i += 1) cell(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n, alpha);
  }

  // The logo, pixel-filled like the header, at scale k. While it spins, soft
  // bands of shade roll across the halves (the bearing stays solid).
  function yoyo(p, k, alpha, spin) {
    var s = BASE_SCALE * k;
    var half = Math.ceil((LOGO_SIZE * k) / 2 / CELL) + 1;
    for (var gy = -half; gy <= half; gy += 1) {
      for (var gx = -half; gx <= half; gx += 1) {
        var sx = (gx * CELL) / s + CX;
        var sy = (gy * CELL) / s + CY;
        if (!probe.isPointInPath(BODY, sx, sy)) continue;
        var bearing = sx > 505 && sx < 575;
        var shade = spin > 0 && !bearing ? 1 - spin * 0.35 * (0.5 + 0.5 * Math.cos((gy * CELL) / 7 + now0 / 70)) : 1;
        cell(p.x + gx * CELL, p.y + gy * CELL, alpha * shade);
      }
    }
  }

  function inOut(v) {
    v = clamp(v);
    return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
  }
  function sine(v) {
    return 0.5 - 0.5 * Math.cos(Math.PI * clamp(v));
  }

  // The trick, by time in the cycle (ms), with eased, overlapping phases.
  // D is the full drop below the logo.
  var CYCLE = 6400;
  var REST = 500; // at the logo, before and after
  var BACK = 5900; // back at the logo from here
  function pose(t, T, D) {
    var hang = D * 0.62;
    // Drop: speeds up, then settles at the end of the string.
    var drop = sine((t - REST) / 900);
    // Wind-up: the reverse.
    var wind = sine((t - 5000) / 900);
    // Cradle forms, holds, and lets go.
    var spread = sine((t - 1250) / 650) * (1 - sine((t - 4350) / 550));
    var len = D * drop * (1 - wind) - (D - hang) * spread;
    // Two swings, faded in and out with the cradle.
    var u = (t - 1700) / 2600;
    var rock = u > 0 && u < 1 ? Math.sin(u * Math.PI * 4) * Math.pow(Math.sin(Math.PI * u), 0.6) : 0;
    var baseY = T.y + D * 0.78;
    var L = { x: T.x - D * 0.26 * spread, y: baseY };
    var R = { x: T.x + D * 0.26 * spread, y: baseY };
    var z = len * Math.sin(rock);
    var k = FOCAL / (FOCAL - z);
    // Off the hand the yo-yo grows a little, so the trick reads bigger.
    var grow = 1;
    var Y = { x: T.x, y: T.y + len * Math.cos(rock) * k };
    return { L: L, R: R, Y: Y, spread: spread, z: z, k: k * grow, len: len };
  }

  function frame(now) {
    var t = now - start;
    var inCycle = reduce ? 0 : t % CYCLE;
    // Leave only once the yo-yo is back in the logo's place after a full trick,
    // even when the page loads at once.
    var atLogo = t > 1000 && (inCycle < REST || inCycle > BACK);
    if (doneAt && (reduce || atLogo || t - doneAt > CYCLE) && !root.classList.contains('is-done')) {
      root.classList.add('is-done');
      setTimeout(function () {
        window.removeEventListener('resize', resize);
        root.remove();
        style.remove();
      }, 500);
    }
    if (t > MAX_MS && !doneAt) window.__bootDone();

    var target = targetLogoY();
    logoY = logoY ? logoY + (target - logoY) * 0.15 : target;
    var T = { x: Math.round(w / 2), y: logoY };
    // The cradle hangs so that the swinging yo-yo is at the centre of the screen.
    var D = Math.max(140, Math.min(h - logoY - LOGO_SIZE, (h / 2 - logoY) / 0.62));

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = getComputedStyle(root).color;
    var p = pose(inCycle, T, D);
    now0 = t;
    var spin = clamp(p.len / 40);
    var far = p.z < 0;
    var a = far ? 0.45 + 0.55 * clamp(p.k / 1.6) : 1;
    var string = p.len > 2;
    if (far) {
      if (string) line(T, p.Y, 0.5);
      yoyo(p.Y, p.k, a, spin);
    }
    if (p.spread > 0.02) {
      line(T, p.L, 0.5);
      line(p.L, p.R, 0.5);
      line(p.R, T, 0.5);
    }
    if (!far) {
      if (string) line(T, p.Y, 0.5);
      yoyo(p.Y, p.k, a, spin);
    }
    if (root.isConnected) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.__bootDone = function () {
    if (!doneAt) doneAt = performance.now();
  };
})();
