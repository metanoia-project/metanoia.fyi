import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// A photoreal wardrobe behind the pixel clothes: a chrome rail on wall posts,
// wire hangers, oak shelves and a chrome stand. One scene unit is one CSS
// pixel, so the 3D parts sit exactly where the page lays out the clothes, and
// each frame follows them (a hanger lifts with its piece).

const FOV = 8;

function woodTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9a6a42';
  ctx.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 160; i += 1) {
    const y = Math.random() * c.height;
    ctx.strokeStyle = `rgba(${60 + Math.random() * 40}, ${35 + Math.random() * 20}, 15, ${0.08 + Math.random() * 0.18})`;
    ctx.lineWidth = 0.5 + Math.random() * 1.8;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= c.width; x += 32) ctx.lineTo(x, y + Math.sin(x / (60 + i)) * 2.5 + (Math.random() - 0.5));
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

export function createRailScene(root) {
  const canvas = document.createElement('canvas');
  canvas.className = 'wr-3d';
  root.prepend(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(-300, 600, 800);
  scene.add(key);

  const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 100000);

  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xdedede, metalness: 1, roughness: 0.12, clearcoat: 1 });
  const wire = new THREE.MeshPhysicalMaterial({ color: 0xcfcfcf, metalness: 1, roughness: 0.22 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.7 });
  const wood = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.55, metalness: 0 });

  const fixed = new THREE.Group();
  const moving = new THREE.Group();
  scene.add(fixed, moving);

  let width = 0;
  let height = 0;
  let zoom = 1; // the room may be scaled: rects are, layout is not
  const toScene = (r, box) => ({
    x: (r.left - box.left) / zoom - width / 2,
    y: height / 2 - (r.top - box.top) / zoom,
    w: r.width / zoom,
    h: r.height / zoom,
  });

  function clear(group) {
    group.children.slice().forEach((m) => {
      group.remove(m);
      m.traverse?.((o) => o.geometry?.dispose());
    });
  }

  function layout() {
    const box = root.getBoundingClientRect();
    width = root.offsetWidth;
    height = root.offsetHeight;
    zoom = box.width / width || 1;
    renderer.setSize(width, height, false);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    camera.aspect = width / height;
    camera.position.set(0, 0, height / 2 / Math.tan(((FOV / 2) * Math.PI) / 180));
    camera.updateProjectionMatrix();

    clear(fixed);
    const bar = root.querySelector('.wr-bar');
    if (bar) {
      const b = toScene(bar.getBoundingClientRect(), box);
      const y = b.y - b.h / 2;
      const len = b.w;
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, len, 48), chrome);
      tube.rotation.z = Math.PI / 2;
      tube.position.set(b.x + len / 2, y, 0);
      fixed.add(tube);
      [b.x, b.x + len].forEach((x) => {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(6.4, 32, 16), chrome);
        cap.position.set(x, y, 0);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 70, 32), chrome);
        post.rotation.x = Math.PI / 2;
        post.position.set(x, y, -35);
        const flange = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 4, 48), chrome);
        flange.rotation.x = Math.PI / 2;
        flange.position.set(x, y, -70);
        fixed.add(cap, post, flange);
      });
    }
    root.querySelectorAll('.wr-board').forEach((el) => {
      const b = toScene(el.getBoundingClientRect(), box);
      const depth = 90;
      const board = new THREE.Mesh(new THREE.BoxGeometry(b.w, 14, depth), wood);
      board.position.set(b.x + b.w / 2, b.y - b.h / 2, -depth / 2 + 10);
      fixed.add(board);
    });
    const leg = root.querySelector('.wr-leg');
    if (leg) {
      const b = toScene(leg.getBoundingClientRect(), box);
      const cx = b.x + b.w / 2;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, b.h + 8, 32), chrome);
      pole.position.set(cx, b.y - b.h / 2, -35);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(42, 46, 6, 64), chrome);
      base.position.set(cx, b.y - b.h - 4, -35);
      fixed.add(pole, base);
    }
  }

  // A real wire hanger, built facing front with its pivot on the rail. The
  // group turns with the garment (side-on at rest) and swings with it.
  const BAR_Y = 14;
  const REST_TURN = (62 * Math.PI) / 180; // matches the garments' turn
  const HOOK_ROOM = 56;
  function hanger(kind, w, shoulder, span) {
    const pivot = new THREE.Group();
    const g = new THREE.Group();
    g.position.y = BAR_Y; // children are measured from the piece top
    pivot.add(g);
    const r = 9;
    const pts = [];
    for (let a = 200; a >= -100; a -= 12) {
      const t = (a * Math.PI) / 180;
      pts.push(new THREE.Vector3(0, -BAR_Y + Math.sin(t) * r * 0.9, Math.cos(t) * r));
    }
    const drop = 12;
    const neck = kind === 'wire' && shoulder ? -(shoulder + 8 - drop) : -HOOK_ROOM + 14;
    pts.push(new THREE.Vector3(0, -BAR_Y - 18, 3), new THREE.Vector3(0, neck + 4, 1), new THREE.Vector3(0, neck, 0));
    const hook = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 1.9, 12), wire);
    g.add(hook);
    const half = Math.max(24, kind === 'wire' && span ? span / 2 - 28 : w / 2 - 10);
    if (kind === 'hook') {
      // Just the hook: the piece hangs from its end by a string or bridge.
      const drop = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 14, 12), wire);
      drop.position.set(0, neck - 7, 0);
      g.add(drop);
    } else if (kind === 'clip') {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, half * 2, 24), wire);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, neck, 0);
      g.add(bar);
      [-1, 1].forEach((side) => {
        const clip = new THREE.Mesh(new THREE.BoxGeometry(10, 14, 6), rubber);
        clip.position.set(side * (half - 8), neck - 8, 2);
        g.add(clip);
      });
    } else {
      // Shoulders: a wire triangle that sits inside the garment's shoulders.
      const shoulders = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(0, neck, 0),
          new THREE.Vector3(-half * 0.5, neck - drop * 0.6, 0),
          new THREE.Vector3(-half, neck - drop, 0),
          new THREE.Vector3(-half + 2, neck - drop - 3, 0),
          new THREE.Vector3(half - 2, neck - drop - 3, 0),
          new THREE.Vector3(half, neck - drop, 0),
          new THREE.Vector3(half * 0.5, neck - drop * 0.6, 0),
          new THREE.Vector3(0, neck, 0),
        ],
        false,
        'centripetal',
      );
      g.add(new THREE.Mesh(new THREE.TubeGeometry(shoulders, 128, 1.9, 10), wire));
    }
    return pivot;
  }

  let sig = '';
  let frame = 0;
  let alive = true;
  let built = '';
  let hangers = [];

  function tick() {
    if (!alive) return;
    frame = requestAnimationFrame(tick);
    const box = root.getBoundingClientRect();
    if (Math.abs(root.offsetWidth - width) > 0.5 || Math.abs(root.offsetHeight - height) > 0.5 || Math.abs(box.width / width - zoom) > 0.001) {
      layout();
      sig = '';
    }
    const rail = root.querySelector('.cr-rail');
    if (!rail) return;
    const rr = rail.getBoundingClientRect();
    const ox = (rr.left - box.left) / zoom;
    const oy = (rr.top - box.top) / zoom;
    const els = [...rail.querySelectorAll('.cr-piece')];
    const shape = els.map((el) => `${el.dataset.hanger}:${el.dataset.w}:${el.dataset.shoulder}:${el.dataset.span}`).join('|');
    if (shape !== built) {
      clear(moving);
      hangers = els.map((el) => {
        const h = hanger(el.dataset.hanger, Number(el.dataset.w), Number(el.dataset.shoulder), Number(el.dataset.span));
        moving.add(h);
        return h;
      });
      built = shape;
      sig = '';
    }
    const now = `${ox}:${oy}:` + els.map((el) => `${el.dataset.cx}:${el.dataset.turn}:${el.dataset.swing}:${el.dataset.lift}`).join('|');
    if (now === sig) return;
    els.forEach((el, i) => {
      const h = hangers[i];
      if (!h) return;
      const cx = Number(el.dataset.cx || 0);
      const lift = Number(el.dataset.lift || 0);
      const turn = Number(el.dataset.turn || 0);
      h.position.set(ox + cx - width / 2, height / 2 - (oy + lift + BAR_Y), 0);
      h.rotation.set(0, (1 - turn) * REST_TURN, (-Number(el.dataset.swing || 0) * Math.PI) / 180);
    });
    sig = now;
    renderer.render(scene, camera);
  }

  layout();
  tick();
  const onResize = () => {
    layout();
    sig = '';
  };
  window.addEventListener('resize', onResize);

  return () => {
    alive = false;
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', onResize);
    clear(fixed);
    clear(moving);
    renderer.dispose();
    pmrem.dispose();
    canvas.remove();
  };
}
