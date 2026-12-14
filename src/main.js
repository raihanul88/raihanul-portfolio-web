import * as THREE from 'three';
import {Font} from 'three/examples/jsm/loaders/FontLoader.js';
import {TextGeometry} from 'three/examples/jsm/geometries/TextGeometry.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import fontData from './glyphs.json';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => 1 - Math.pow(1 - t, 4);
const pointer = {x: 0, y: 0};
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = e.clientY / innerHeight * 2 - 1;
}, {passive: true});

// One small stage per canvas. It only draws while its canvas is on screen.
function stage(canvas, setup) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 100);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const s = setup(scene, camera, renderer);
  let on = false, start = 0, raf = 0;
  const draw = now => {
    if (!start) start = now;
    s.frame(still ? 99 : (now - start) / 1000);
    renderer.render(scene, camera);
    raf = on && !still ? requestAnimationFrame(draw) : 0;
  };
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    s.resize?.(w, h); if (!raf) requestAnimationFrame(draw);
  };
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e]) => {on = e.isIntersecting; if (on && !raf) raf = requestAnimationFrame(draw);}).observe(canvas);
}

function word(scene, camera, renderer) {
  renderer.toneMapping = THREE.NoToneMapping; scene.environmentIntensity = .1;
  const font = new Font(fontData), group = new THREE.Group(), letters = [];
  const mat = new THREE.MeshStandardMaterial({vertexColors: true, metalness: .1, roughness: .5});
  const top = new THREE.Color('#e01622'), low = new THREE.Color('#1d0306'), c = new THREE.Color();
  let x = 0;
  for (const ch of 'PORTFOLIO') {
    const g = new TextGeometry(ch, {font, size: 1, depth: .26, curveSegments: 14, bevelEnabled: true, bevelThickness: .018, bevelSize: .011, bevelSegments: 3});
    g.computeBoundingBox(); const b = g.boundingBox, w = b.max.x - b.min.x, h = b.max.y - b.min.y;
    const p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {c.copy(low).lerp(top, clamp((p.getY(i) - b.min.y) / h * 1.3 - .22)); c.toArray(col, i * 3);}
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.translate(-(b.min.x + w / 2), -(b.min.y + h / 2), -.13);
    const m = new THREE.Mesh(g, mat); m.position.x = x + w / 2; x += w + .035; letters.push(m); group.add(m);
  }
  const W = x - .035; letters.forEach(m => m.position.x -= W / 2);
  const box = new THREE.Box3().setFromObject(letters[0]), H = box.max.y - box.min.y;
  scene.add(group);
  const key = new THREE.DirectionalLight('#ffd9d2', 3.2); key.position.set(-3, 4, 6);
  const rim = new THREE.PointLight('#ff2a22', 22); rim.position.set(4.5, 1.6, 3);
  scene.add(key, rim);
  camera.position.z = 9;
  let rx = 0, ry = 0;
  return {
    resize(w, h) {
      const vh = 2 * Math.tan(Math.PI / 12) * 9, vw = vh * w / h;
      const sx = vw * .9 / W; group.scale.set(sx, vh * .84 / H, sx);
    },
    frame(t) {
      const sc = still ? 0 : clamp(scrollY / innerHeight);
      ry += ((still ? -.1 : pointer.x * .2 + Math.sin(t * .5) * .035) - ry) * .06; rx += (pointer.y * .12 - rx) * .06;
      group.rotation.set(rx, ry, 0);
      letters.forEach((m, i) => {
        const a = ease(clamp((t - .1 - i * .07) / 1.1)), d = i - 4;
        m.rotation.y = (1 - a) * -1.9 + sc * d * .32; m.rotation.x = sc * -.5;
        m.position.y = (1 - a) * -1.6; m.position.z = sc * Math.abs(d) * .5;
        m.visible = a > .001;
      });
    }
  };
}

function trophy(scene, camera, renderer) {
  const g = new THREE.Group(), canvas = renderer.domElement;
  const silver = new THREE.MeshStandardMaterial({color: '#e6e3e4', metalness: 1, roughness: .2, side: THREE.DoubleSide});
  const dark = new THREE.MeshStandardMaterial({color: '#16090b', metalness: .4, roughness: .35});
  const red = new THREE.MeshStandardMaterial({color: '#d81b28', metalness: .5, roughness: .3});
  const v = pts => pts.map(([x, y]) => new THREE.Vector2(x, y));
  const curve = new THREE.SplineCurve(v([[.1, -.42], [.13, -.2], [.5, .02], [.72, .42], [.8, 1.0], [.86, 1.22]])).getPoints(60);
  const inner = new THREE.SplineCurve(v([[.81, 1.22], [.74, 1.0], [.66, .45], [.44, .1], [.01, 0]])).getPoints(50);
  g.add(new THREE.Mesh(new THREE.LatheGeometry([...curve, ...inner], 96), silver));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(v([[.1, -.4], [.16, -.48], [.09, -.56], [.1, -.75], [.34, -.92], [.46, -.96], [.46, -1.02], [0, -1.02]]), 72), silver));
  for (const s of [1, -1]) {
    const path = new THREE.CatmullRomCurve3([[.8, 1.0], [1.12, 1.08], [1.28, .82], [1.14, .42], [.84, .2], [.56, .12]].map(([x, y]) => new THREE.Vector3(x * s, y, 0)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 60, .055, 16), silver));
  }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.56, .66, .42, 72), dark); base.position.y = -1.23; g.add(base);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.602, .625, .13, 72), red); band.position.y = -1.22; g.add(band);
  g.position.y = .1; scene.add(g);
  const a = new THREE.PointLight('#ff2a36', 60); a.position.set(-3, .5, 2.5);
  const b = new THREE.DirectionalLight('#ffffff', 2); b.position.set(3, 5, 4); scene.add(a, b);
  camera.position.set(0, 1.1, 6.6); camera.lookAt(0, -.05, 0);
  // Drag to turn it.
  let turn = .4, vel = 0, last = null, prev = 0;
  canvas.addEventListener('pointerdown', e => {last = e.clientX; canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove', e => {if (last !== null) {vel = (e.clientX - last) * .01; turn += vel; last = e.clientX; if (still) {g.rotation.y = turn; renderer.render(scene, camera);}}});
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => last = null);
  return {
    resize(w, h) {camera.position.z = w / h < .95 ? 6.6 / (w / h) * .95 : 6.6; },
    frame(t) {if (last === null && !still) {vel *= .95; turn += vel + Math.min(t - prev, .05) * .45;} prev = t; g.rotation.y = turn;}
  };
}

const root = document.documentElement;
try {stage(document.getElementById('word3d'), word); root.classList.add('gl');} catch (e) {root.classList.add('nogl');}
try {stage(document.getElementById('trophy3d'), trophy);} catch (e) {root.classList.add('nogl');}

// Scroll-driven CSS 3D: the laptop lid opens and the skills drum turns.
const laptop = document.querySelector('.laptop'), drum = document.querySelector('.drum'), faces = drum ? [...drum.children] : [];
faces.forEach((f, i) => f.style.setProperty('--a', i * 360 / faces.length + 'deg'));
const pics = [...document.querySelectorAll('.pic')];
let queued = false, shown = performance.now();
const onScroll = () => {
  queued = false;
  const H = innerHeight, p = el => {const r = el.getBoundingClientRect(); return (H - r.top) / (H + r.height);};
  if (still) {laptop.style.setProperty('--open', 1); drum.style.setProperty('--turn', '0deg');}
  else {laptop.style.setProperty('--open', Math.min(ease(clamp((H - laptop.getBoundingClientRect().top) / (H * .4))), ease(clamp((performance.now() - shown - 350) / 1800)))); drum.style.setProperty('--turn', clamp(p(drum.parentElement)) * -330 + 'deg');}
  const t = parseFloat(drum.style.getPropertyValue('--turn')) || 0, step = 360 / faces.length, n = faces.length;
  const front = ((Math.round(-t / step) % n) + n) % n; faces.forEach((f, i) => f.classList.toggle('on', i === front));
  if (!still) pics.forEach(el => el.style.setProperty('--p', 1 - ease(clamp((H - el.parentElement.getBoundingClientRect().top) / (H * .55)))));
  let cur = ''; for (const s of document.querySelectorAll('main > section[id]')) if (s.offsetWidth && s.getBoundingClientRect().top < H * .4) cur = s.id;
  if (!root.classList.contains('on-projects') && scrollY + H >= root.scrollHeight - 4) cur = 'contact';
  document.querySelectorAll('nav a').forEach(a => a.hash === '#' + cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  if (!still && performance.now() - shown < 2300) ask();
};
const ask = () => {if (!queued) {queued = true; requestAnimationFrame(onScroll);}};
addEventListener('scroll', ask, {passive: true}); addEventListener('resize', ask);
addEventListener('hashchange', () => {shown = performance.now(); ask();}); onScroll();

const menu = document.getElementById('menu'), btn = document.getElementById('menuBtn');
const setMenu = o => {menu.classList.toggle('open', o); btn.setAttribute('aria-expanded', o); btn.textContent = o ? 'Close' : 'Menu';};
btn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', e => e.target.closest('a') && setMenu(false));
addEventListener('keydown', e => {if (e.key === 'Escape') setMenu(false);});

// The photo leans a little against the letters, so the hero reads as depth.
if (!still && matchMedia('(hover:hover)').matches) {
  const ph = document.querySelector('.photo');
  addEventListener('pointermove', () => ph.style.translate = `${pointer.x * -12}px ${Math.max(0, pointer.y * 6)}px`, {passive: true});
}

// Project screens tilt toward the cursor.
if (!still && matchMedia('(hover:hover)').matches) for (const el of pics) {
  const card = el.parentElement;
  el.addEventListener('pointerenter', () => el.style.transition = 'transform .25s ease-out');
  card.addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width) - .5, y = clamp((e.clientY - r.top) / (r.width * .625)) - .5;
    el.style.setProperty('--ry', x * 14 + 'deg'); el.style.setProperty('--rx', y * -10 + 'deg');
  });
  card.addEventListener('pointerleave', () => {el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); setTimeout(() => el.style.transition = '', 250);});
}
