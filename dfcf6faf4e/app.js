import * as THREE from './vendor/three.module.js';
import { RoomEnvironment } from './vendor/jsm/RoomEnvironment.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hero = document.querySelector('.hero');
const cv = document.getElementById('gl');
const RED = 0xc01c17, AQUA = 0x5ff0e0;

/* ------------------------------------------------ HERO CHAIR */
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.24;
const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);

const lacquer = new THREE.MeshPhysicalMaterial({ color: RED, roughness: 0.32, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0 });
const chair = new THREE.Group();
const part = (geo, x, y, z) => { const m = new THREE.Mesh(geo, lacquer); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; chair.add(m); return m; };

// seat: rounded slab, slightly dished look via two stacked slabs
function roundedSlab(w, d, h, r, seg = 10) {
  const s = new THREE.Shape(); const x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: seg, curveSegments: 24 });
  g.rotateX(-Math.PI / 2); g.translate(0, 0, 0); return g;
}
part(roundedSlab(0.46, 0.44, 0.04, 0.09), 0, 0.43, 0);
// apron
part(roundedSlab(0.38, 0.36, 0.05, 0.07), 0, 0.385, 0);
// legs: tapered by two tubes (front legs splay forward)
const legTube = (x0, z0, x1, z1, r) => {
  const c = new THREE.LineCurve3(new THREE.Vector3(x0, 0, z0), new THREE.Vector3(x1, 0.44, z1));
  part(new THREE.TubeGeometry(c, 2, r, 20, false), 0, 0, 0);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), lacquer); cap.position.set(x0, 0, z0); cap.scale.y = .5; chair.add(cap);
};
legTube(-0.215, 0.255, -0.17, 0.17, 0.018); legTube(0.215, 0.255, 0.17, 0.17, 0.018);
// rear legs rise as back posts
const post = (x) => {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(x * 1.12, 0, -0.2), new THREE.Vector3(x * 1.02, 0.25, -0.185), new THREE.Vector3(x, 0.45, -0.175),
    new THREE.Vector3(x * 0.98, 0.7, -0.19), new THREE.Vector3(x * 0.93, 0.93, -0.215)]);
  const g = new THREE.TubeGeometry(curve, 48, 0.019, 20, false);
  part(g, 0, 0, 0);
};
post(-0.19); post(0.19);
// curved back rail + lower slat
function arcBand(r, a0, a1, h, th, y, zc) {
  const s = new THREE.Shape(); const n = 40;
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; const x = Math.cos(a) * (r + th), z = Math.sin(a) * (r + th); i ? s.lineTo(x, z) : s.moveTo(x, z); }
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; s.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 6, curveSegments: 40 });
  g.rotateX(-Math.PI / 2); g.translate(0, y, zc); return g;
}
// centred on z so the band bows toward the sitter
part(arcBand(0.5, Math.PI * 0.367, Math.PI * 0.633, 0.13, 0.016, 0.76, 0.28), 0, 0, 0);
part(arcBand(0.5, Math.PI * 0.385, Math.PI * 0.615, 0.07, 0.016, 0.57, 0.28), 0, 0, 0);
// stretcher
{ const g = new THREE.CylinderGeometry(0.011, 0.011, 0.34, 16); g.rotateZ(Math.PI / 2); part(g, 0, 0.17, 0.215); }

const fig = new THREE.Group(); // the candidate, aqua glow
const glowMat = new THREE.MeshBasicMaterial({ color: 0x1fe6d3, toneMapped: false });
const head = new THREE.Mesh(new THREE.SphereGeometry(0.062, 40, 28), glowMat);
const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.13, 12, 28), glowMat);
body.position.y = -0.2; body.scale.set(1, 0, 1);
fig.scale.setScalar(0.66);
fig.add(head, body);
const orbLight = new THREE.PointLight(AQUA, 0, 2.2, 1.6); fig.add(orbLight);
scene.add(fig);

scene.add(chair);
chair.position.y = 0;

// ground contact shadow
const cvs = document.createElement('canvas'); cvs.width = cvs.height = 256;
const cx = cvs.getContext('2d'); const gr = cx.createRadialGradient(128, 128, 6, 128, 128, 126);
gr.addColorStop(0, 'rgba(2,10,12,.85)'); gr.addColorStop(.5, 'rgba(2,10,12,.35)'); gr.addColorStop(1, 'rgba(2,10,12,0)');
cx.fillStyle = gr; cx.fillRect(0, 0, 256, 256);
const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cvs), transparent: true, depthWrite: false }));
blob.rotation.x = -Math.PI / 2; blob.position.y = 0.002; chair.add(blob); blob.position.z = -0.02;
const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.ShadowMaterial({ opacity: 0.35 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

// lights
const key = new THREE.DirectionalLight(0xfff0dc, 1.7); key.position.set(-1.6, 3.2, 2.2); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.camera.left = -1.2; key.shadow.camera.right = 1.2; key.shadow.camera.top = 1.6; key.shadow.camera.bottom = -0.6; key.shadow.bias = -0.0004;
scene.add(key);
const rim = new THREE.DirectionalLight(AQUA, 2.4); rim.position.set(2.2, 1.6, -2.4); scene.add(rim);
const rim2 = new THREE.DirectionalLight(0x38d6e8, 1.0); rim2.position.set(-2.4, 1.2, -1.8); scene.add(rim2);

/* layout + loop */
let W = 0, H = 0, aspect = 1, mobile = false;
const tgt = new THREE.Vector3(0, 0.46, 0);
function resize() {
  W = innerWidth; H = innerHeight; aspect = W / H; mobile = aspect < 0.95;
  renderer.setSize(W, H, false); camera.aspect = aspect; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { mouse.x = e.clientX / W * 2 - 1; mouse.y = e.clientY / H * 2 - 1; });
const ease = t => 1 - Math.pow(1 - t, 3);
const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const T_LAND = 2.4, T_FLY = 1.15;       // seconds
let seatedFlag = false, t0 = performance.now(), last = t0;
const seatPos = new THREE.Vector3(0, 0.705, 0.03);

function frame(now) {
  requestAnimationFrame(frame);
  const t = reduce ? 99 : (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000); last = now;
  const sc = Math.min(1, scrollY / (H * .9));
  cv.style.opacity = String(Math.max(0, 1 - Math.max(0, (scrollY - H * .5) / (H * .4))));
  if (scrollY > H * 1.05) return;

  mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 3.2); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 3.2);
  // framing: chair large, right of the headline on desktop, below it on mobile
  const dist = mobile ? 4.5 : 2.75;
  const visH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), visW = visH * aspect;
  const offX = mobile ? 0 : visW * 0.275;
  const offY = mobile ? -visH * 0.2 : -visH * 0.04;
  const a = 0.38 + mouse.sx * 0.22 - sc * 0.8;
  camera.position.set(Math.sin(a) * dist * 0.5 - offX * 0 , 0.78 + mouse.sy * -0.08 + sc * 0.2, dist);
  camera.position.x = -0.38 + mouse.sx * 0.12;
  tgt.set(-offX, 0.46 - offY * 0 + (mobile ? 0.05 : 0) , 0);
  camera.lookAt(tgt.x - offX * 0.0, 0.5 + offY * -1 * 0.0, 0);
  camera.position.x += 0; // keep
  chair.rotation.y = -0.55 + Math.sin(t * 0.5) * 0.04 + mouse.sx * 0.35 + sc * 1.4;
  chair.position.set(offX - (-0) , 0 + sc * -0.1, 0);
  chair.position.y = sc * -0.12 + (t < 1.1 ? (1 - ease(t / 1.1)) * 0.5 : 0);
  chair.position.x = offX;
  camera.position.x = -0.0; camera.position.x += mouse.sx * 0.1;
  camera.lookAt(0, mobile ? 0.84 : 0.48, 0);
  chair.scale.setScalar(1.0);

  // candidate: fly in on an arc, squash on landing, then sits
  const world = new THREE.Vector3(); 
  const sp = chair.localToWorld(seatPos.clone());
  const start = new THREE.Vector3(sp.x - (mobile ? 0.9 : 1.5), 1.55, 0.5);
  const k = Math.min(1, Math.max(0, (t - T_LAND) / T_FLY));
  if (t < T_LAND) { fig.visible = false; }
  else {
    fig.visible = true;
    const e = easeIO(k);
    world.lerpVectors(start, sp, e); world.y += Math.sin(Math.PI * k) * 0.55;
    if (k >= 1) world.copy(sp);
    fig.position.copy(world);
    // squash & stretch: stretch along motion, squash at the landing, then settle
    let sx = 1, sy = 1;
    if (k < 1) { const v = Math.sin(Math.PI * k); sy = 1 + v * 0.22; sx = 1 - v * 0.1; }
    else { const l = t - (T_LAND + T_FLY); const s = Math.exp(-l * 5.5) * Math.cos(l * 17); sy = 1 - 0.3 * s; sx = 1 + 0.2 * s;
      body.scale.set(1, Math.min(1, l * 3.2) * sy, 1); body.position.y = -0.2; }
    head.scale.set(sx, sy, sx);
    orbLight.intensity = k < 1 ? 0.8 + k * 1.6 : 2.4 + Math.sin((t - T_LAND - T_FLY) * 3) * 0.5;
    fig.rotation.y = 0;
    if (k >= 1 && !seatedFlag) { seatedFlag = true; hero.classList.add('seated'); }
  }
  if (reduce && !seatedFlag) { seatedFlag = true; hero.classList.add('seated'); }
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
window.__chair = { scene, camera, fig, force: (s) => { t0 = performance.now() - s * 1000; } };

/* ------------------------------------------------ MATCH SCRUB */
const mc = document.getElementById('mc'), mx = mc.getContext('2d');
const matchSec = document.getElementById('match'); const steps = [...document.querySelectorAll('#steps li')];
const COLS = 8, ROWS = 4, N = COLS * ROWS;
let mw = 0, mh = 0, dpr = 1;
function mresize() { dpr = Math.min(devicePixelRatio, 2); const r = mc.getBoundingClientRect(); mw = r.width; mh = r.height; mc.width = mw * dpr; mc.height = mh * dpr; }
addEventListener('resize', mresize); mresize();

// deterministic pseudo-random
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const seats = [], cand = [];
const matchedIdx = new Set(); while (matchedIdx.size < 11) matchedIdx.add(Math.floor(rnd() * N));
for (let i = 0; i < N; i++) {
  const c = i % COLS, r = (i / COLS) | 0;
  seats.push({ c, r, matched: matchedIdx.has(i), order: 0 });
}
const order = [...Array(N).keys()].sort(() => rnd() - .5);
order.forEach((si, k) => { seats[si].order = k; });
// candidates: one per seat, fly in from the left cloud; non-matches veer off and fade
for (let i = 0; i < N; i++) {
  const s = seats[i]; cand.push({ seat: i, t0: 0.08 + s.order / N * 0.62, dur: 0.14, y0: rnd(), bend: (rnd() - .5) * 0.6 });
}
function chairGlyph(ctx, x, y, s, fill, stroke, lw) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineWidth = lw / s; ctx.lineJoin = 'round';
  const rr = (X, Y, w, h, r) => { ctx.beginPath(); ctx.roundRect(X, Y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); } };
  rr(-.36, -.98, .13, .96, .05);        // back post
  rr(-.34, -.98, .56, .2, .05);          // top rail
  rr(-.34, -.56, .5, .13, .04);          // lower rail
  rr(-.38, -.1, .78, .15, .06);          // seat
  rr(-.34, .05, .11, .8, .04);           // rear leg
  rr(.24, .05, .11, .8, .04);            // front leg
  ctx.restore();
}
function drawMatch(p) {
  mx.setTransform(dpr, 0, 0, dpr, 0, 0); mx.clearRect(0, 0, mw, mh);
  const padX = mw * .02, padY = mh * .04, gw = mw - padX * 2, gh = mh - padY * 2;
  const cw = gw / COLS, ch = gh / ROWS, cs = Math.min(cw, ch) * 0.46;
  const cloudX = -mw * .05;
  seats.forEach((s, i) => {
    const sx = padX + (s.c + .5) * cw, sy = padY + (s.r + .5) * ch;
    const c = cand[i]; const k = Math.min(1, Math.max(0, (p - c.t0) / c.dur));
    const arrived = k >= 1;
    if (arrived && s.matched) {
      const g = Math.min(1, (p - c.t0 - c.dur) / 0.04);
      chairGlyph(mx, sx, sy, cs * (1 + .08 * Math.sin(g * Math.PI)), '#d3261f', null, 0);
      mx.fillStyle = '#35f0dc'; mx.shadowColor = '#35f0dc'; mx.shadowBlur = 16;
      mx.beginPath(); mx.arc(sx + cs * .12, sy - cs * .64, cs * .16, 0, 7); mx.fill();
      mx.beginPath(); mx.roundRect(sx - cs * .02, sy - cs * .43, cs * .28, cs * .4, cs * .12); mx.fill(); mx.shadowBlur = 0;
    } else {
      chairGlyph(mx, sx, sy, cs, null, 'rgba(243,235,221,.26)', 1.2);
    }
    if (k > 0 && !arrived) {
      const e = easeIO(k);
      const x0 = cloudX, y0 = padY + c.y0 * gh;
      const cxm = (x0 + sx) / 2, cym = Math.min(y0, sy) - mh * (.12 + c.bend * .2);
      const bx = (1 - e) * (1 - e) * x0 + 2 * (1 - e) * e * cxm + e * e * sx;
      const by = (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * cym + e * e * (sy - cs * .62);
      let alpha = 1, col = '#5ff0e0';
      if (!s.matched) { const f = Math.max(0, (k - .55) / .45); col = f > 0 ? `rgba(243,235,221,${1 - f * .5})` : '#5ff0e0'; alpha = 1 - f; }
      for (let q = 1; q <= 5; q++) { const e2 = easeIO(Math.max(0, k - q * 0.035)); const tx = (1 - e2) * (1 - e2) * x0 + 2 * (1 - e2) * e2 * cxm + e2 * e2 * sx, ty = (1 - e2) * (1 - e2) * y0 + 2 * (1 - e2) * e2 * cym + e2 * e2 * (sy - cs * .62);
        mx.globalAlpha = Math.max(0, alpha) * (0.28 - q * 0.045); mx.fillStyle = '#5ff0e0'; mx.beginPath(); mx.arc(tx, ty, cs * .15 * (1 - q * .12), 0, 7); mx.fill(); }
      mx.globalAlpha = Math.max(0, alpha); mx.fillStyle = s.matched ? '#5ff0e0' : col;
      const by2 = !s.matched ? by - Math.max(0, (k - .55) / .45) * cs * 1.4 : by;
      mx.beginPath(); mx.arc(bx, by2, cs * .17, 0, 7); mx.fill(); mx.globalAlpha = 1;
    }
  });
}
function matchProgress() {
  const r = matchSec.getBoundingClientRect(); const total = r.height - innerHeight;
  return Math.min(1, Math.max(0, -r.top / total));
}
let lastStep = -1;
function mloop() {
  requestAnimationFrame(mloop);
  const r = matchSec.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50) return;
  const p = matchProgress(); drawMatch(Math.min(1, p / 0.86));
  const si = Math.min(3, Math.floor(p / 0.25)); if (si !== lastStep) { lastStep = si; steps.forEach((li, i) => li.classList.toggle('on', i === si)); }
}
requestAnimationFrame(mloop);
window.__mp = (p) => { drawMatch(p); };
