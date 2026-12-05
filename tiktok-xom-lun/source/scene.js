import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { HorizontalTiltShiftShader } from 'three/addons/shaders/HorizontalTiltShiftShader.js';
import { VerticalTiltShiftShader } from 'three/addons/shaders/VerticalTiltShiftShader.js';

const W = 1080, H = 1920;
const timeline = await (await fetch('/timeline.json')).json();
await Promise.all([document.fonts.load('700 80px "Be Vietnam Pro"', 'ỞỨ'), document.fonts.load('900 80px "Be Vietnam Pro"', 'ỞỨ')]);

// ---------- utils ----------
let seed = 3;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const lerp = (a, b, t) => a + (b - a) * t;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.55, metalness: o.m ?? 0, map: o.map ?? null, transparent: o.t ?? false, opacity: o.op ?? 1, side: o.side ?? THREE.FrontSide, flatShading: o.flat ?? false, emissive: o.e ?? 0, emissiveIntensity: o.ei ?? 1 });
function mesh(geo, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; }
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfe3f5);
scene.fog = new THREE.Fog(0xcfe8f2, 18, 60);
const camera = new THREE.PerspectiveCamera(38, W / H, 0.05, 300);

const sun = new THREE.DirectionalLight(0xfff1d6, 2.6); sun.position.set(8, 14, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xcfe9ff, 0x9bbd7a, 1.15); scene.add(hemi);
function aimSun(x, z) { sun.position.set(x + 8, 14, z + 10); sun.target.position.set(x, 0, z); sun.target.updateMatrixWorld(); }

// ======================================================================
// CHIBI CHARACTER FACTORY — round low-poly head, tiny body, drawn face
// ======================================================================
function faceCanvas(o) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  function draw(expr) {
    const g = c.getContext('2d'); g.fillStyle = o.fur; g.fillRect(0, 0, 1024, 512);
    if (o.stripes) { g.fillStyle = o.stripes; for (let i = 0; i < 7; i++) { const u = 420 + i * 70; g.beginPath(); g.ellipse(u, 70, 18, 120, 0, 0, 7); g.fill(); } g.beginPath(); g.ellipse(256, 40, 26, 70, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(210, 70, 14, 50, -0.3, 0, 7); g.fill(); g.beginPath(); g.ellipse(302, 70, 14, 50, 0.3, 0, 7); g.fill(); }
    if (o.patch) { g.fillStyle = o.patch; g.beginPath(); g.ellipse(300, 240, 60, 50, 0.4, 0, 7); g.fill(); }
    const cx = 256, cy = 292;
    // blush
    g.fillStyle = 'rgba(255,140,150,.55)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 92, cy + 26, 30, 15, 0, 0, 7); g.fill(); }
    g.strokeStyle = '#1b1414'; g.fillStyle = '#1b1414'; g.lineCap = 'round'; g.lineJoin = 'round';
    // eyes
    for (const s of [-1, 1]) {
      const ex = cx + s * 54, ey = cy - 6;
      if (expr === 'squint') { g.lineWidth = 11; g.beginPath(); g.moveTo(ex + s * 22, ey - 18); g.lineTo(ex - s * 16, ey); g.lineTo(ex + s * 22, ey + 18); g.stroke(); }
      else if (expr === 'closed') { g.lineWidth = 9; g.beginPath(); g.moveTo(ex - 24, ey); g.lineTo(ex + 24, ey); g.stroke(); }
      else if (expr === 'happy') { g.lineWidth = 9; g.beginPath(); g.arc(ex, ey + 8, 20, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
      else if (expr === 'wow') { g.beginPath(); g.ellipse(ex, ey, 15, 19, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 5, ey - 7, 5.5, 0, 7); g.fill(); g.fillStyle = '#1b1414'; }
      else { g.beginPath(); g.ellipse(ex, ey, 11, 14, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 4, ey - 5, 4, 0, 7); g.fill(); g.fillStyle = '#1b1414'; }
    }
    // mouth
    g.lineWidth = 7;
    if (o.snout) { g.fillStyle = o.snout; g.beginPath(); g.ellipse(cx, cy + 30, 34, 24, 0, 0, 7); g.fill(); g.fillStyle = '#7a3a3a'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 11, cy + 30, 5, 8, 0, 0, 7); g.fill(); } }
    else if (expr === 'wow') { g.beginPath(); g.ellipse(cx, cy + 34, 9, 11, 0, 0, 7); g.stroke(); }
    else if (expr === 'squint') { const my = cy + 24; g.fillStyle = '#5a1f24'; g.beginPath(); g.moveTo(cx - 20, my); g.lineTo(cx + 20, my); g.lineTo(cx, my + 26); g.closePath(); g.fill(); g.lineWidth = 5; g.stroke(); g.fillStyle = '#ff7f8f'; g.beginPath(); g.ellipse(cx, my + 15, 8, 6, 0, 0, 7); g.fill(); if (o.nose !== false) { g.fillStyle = o.noseCol || '#d9737f'; g.beginPath(); g.moveTo(cx - 8, my - 14); g.lineTo(cx + 8, my - 14); g.lineTo(cx, my - 6); g.fill(); } }
    else { const my = cy + 26; g.beginPath(); g.moveTo(cx - 20, my - 4); g.quadraticCurveTo(cx - 10, my + 10, cx, my); g.quadraticCurveTo(cx + 10, my + 10, cx + 20, my - 4); g.stroke(); if (o.nose !== false) { g.fillStyle = o.noseCol || '#d9737f'; g.beginPath(); g.moveTo(cx - 8, my - 16); g.lineTo(cx + 8, my - 16); g.lineTo(cx, my - 8); g.fill(); } }
    // whiskers
    if (o.whiskers) { g.lineWidth = 4; g.strokeStyle = 'rgba(40,30,30,.7)'; for (const s of [-1, 1]) for (const k of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 128, cy + 16 + k * 8); g.lineTo(cx + s * 172, cy + 10 + k * 16); g.stroke(); } }
    tex.needsUpdate = true;
  }
  draw(o.expr || 'closed'); return { tex, draw };
}

function chibi(o) {
  const root = new THREE.Group();
  const furM = mat(o.furHex, { r: .6 }); const furF = mat(o.furHex, { r: .6, flat: true });
  const face = faceCanvas(o);
  const s = o.scale || 1;
  const body = new THREE.Group(); root.add(body);
  // legs
  const legs = [];
  for (const sx of [-1, 1]) { const l = mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.2, 6), o.legMat || furF, sx * 0.1, 0.1, 0); body.add(l); legs.push(l); }
  // torso
  const torso = mesh(new THREE.CylinderGeometry(0.15, 0.24, 0.36, 7), o.bodyMat || furF, 0, 0.36, 0); body.add(torso);
  // arms
  const arms = [];
  for (const sx of [-1, 1]) { const a = new THREE.Group(); a.position.set(sx * 0.21, 0.48, 0); const m = mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.22, 5), o.armMat || o.bodyMat || furF, 0, -0.1, 0); a.add(m); const paw = mesh(new THREE.IcosahedronGeometry(0.065, 0), furF, 0, -0.22, 0); a.add(paw); a.rotation.z = sx * 0.5; body.add(a); arms.push(a); }
  // head
  const head = new THREE.Group(); head.position.y = 0.9; body.add(head);
  const hm = mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshStandardMaterial({ map: face.tex, roughness: .55, flatShading: true }), 0, 0, 0); hm.scale.set(1.14, 0.88, 0.98); hm.rotation.y = -Math.PI / 2 + Math.PI; head.add(hm);
  // texture u=0.25 is +z when rotation 0 for SphereGeometry? SphereGeometry: x=-cos(phi)sin(theta), z=sin(phi)sin(theta) → +z at phi=π/2 (u=.25). Rotation fix below.
  hm.rotation.y = 0;
  // ears
  if (o.ears === 'cat') for (const sx of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(0.2, 0.4, 4), furF, sx * 0.33, 0.42, 0); e.rotation.set(0, Math.PI / 4, sx * -0.38); head.add(e); const ie = mesh(new THREE.ConeGeometry(0.11, 0.24, 4), mat(0xf4a7b3, { flat: true }), sx * 0.32, 0.41, 0.07); ie.rotation.set(0, Math.PI / 4, sx * -0.38); head.add(ie); }
  if (o.ears === 'dog') for (const sx of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.16, 10, 8), mat(o.earHex ?? o.furHex), sx * 0.52, 0.05, 0); e.scale.set(0.45, 1.25, 0.8); e.rotation.z = sx * 0.25; head.add(e); }
  if (o.ears === 'pig') for (const sx of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(0.12, 0.18, 3), furM, sx * 0.3, 0.38, 0.05); e.rotation.set(0.5, 0, sx * -0.6); head.add(e); }
  if (o.snoutMesh) { const sn = mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.08, 14), mat(o.snoutMesh), 0, -0.1, 0.46); sn.rotation.x = Math.PI / 2; head.add(sn); }
  // tail
  if (o.tail) { const pts = [V(0, 0.25, -0.2), V(0, 0.3, -0.45), V(0, 0.55, -0.55), V(0.05, 0.75, -0.45)]; const tl = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.045, 6), furM); body.add(tl); }
  root.scale.setScalar(s);
  return { root, body, head, arms, legs, torso, face, setExpr: e => face.draw(e) };
}
// check head orientation: three's sphere +z = u 0.25 → face drawn at x=256 ✓ (no rotation needed)

// ---------- outfits ----------
const raincoatM = mat(0x5f8f3e, { r: .28 });
function addRaincoat(c) { // ông nội's oversized army raincoat
  const poncho = mesh(new THREE.CylinderGeometry(0.2, 0.36, 0.42, 8, 1, true), new THREE.MeshStandardMaterial({ color: 0x5f8f3e, roughness: .28, side: THREE.DoubleSide, flatShading: true }), 0, 0.4, 0); c.body.add(poncho);
  const hem = mesh(new THREE.TorusGeometry(0.36, 0.022, 5, 8), raincoatM, 0, 0.19, 0); hem.rotation.x = Math.PI / 2; c.body.add(hem);
  const hood = mesh(new THREE.SphereGeometry(0.58, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), raincoatM, 0, 0.02, -0.06); hood.scale.set(1.1, 0.95, 1.04); hood.rotation.x = -0.95; c.head.add(hood);
  for (const sx of [-1, 1]) { const ear = mesh(new THREE.ConeGeometry(0.21, 0.36, 4), raincoatM, sx * 0.34, 0.46, -0.05); ear.rotation.set(0, Math.PI / 4, sx * -0.38); c.head.add(ear); }
  
  for (const y of [0.5, 0.38, 0.26]) { const b = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.015, 8), mat(0x2f3b22), 0, y, 0.24 + (0.5 - y) * 0.42); b.rotation.x = Math.PI / 2 - 0.3; c.body.add(b); }
  c.arms.forEach(a => { const sl = mesh(new THREE.CylinderGeometry(0.06, 0.085, 0.2, 6), raincoatM, 0, -0.09, 0); a.add(sl); });
  return poncho;
}
function addNonLa(c) {
  const straw = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e9cf8f'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(150,110,50,.55)'; g.lineWidth = 3; for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
  const hat = mesh(new THREE.ConeGeometry(0.72, 0.36, 24, 1, true), new THREE.MeshStandardMaterial({ map: straw, roughness: .8, side: THREE.DoubleSide }), 0, 0.5, 0); c.head.add(hat);
  const strap = mesh(new THREE.TorusGeometry(0.47, 0.012, 4, 20, Math.PI), mat(0xb83b3b), 0, 0.12, 0.05); strap.rotation.set(0, 0, Math.PI); c.head.add(strap);
}
function addHelmet(c) {
  const h = mesh(new THREE.SphereGeometry(0.56, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(0xf28c28, { r: .3 }), 0, 0.08, -0.02); h.scale.set(1.1, 0.95, 1.05); c.head.add(h);
  const v = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.05, 18, 1, false, -0.7, 1.4), mat(0x8fd3ff, { t: true, op: .5, r: .1 }), 0, 0.08, 0.04); v.rotation.y = 0; c.head.add(v);
  const strap = mesh(new THREE.TorusGeometry(0.47, 0.015, 4, 20, Math.PI), mat(0x222222), 0, 0.05, 0.05); strap.rotation.z = Math.PI; c.head.add(strap);
}
const floral = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f3b7c6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = rnd() * w, y = rnd() * h; g.fillStyle = pick(['#e0457b', '#ffd166', '#7ac7a3', '#ffffff']); for (let p = 0; p < 5; p++) { const a = p / 5 * 6.28; g.beginPath(); g.arc(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 5, 0, 7); g.fill(); } } });
floral.wrapS = floral.wrapT = THREE.RepeatWrapping;

// ======================================================================
// XÓM (village lane) — daytime miniature
// ======================================================================
const xom = new THREE.Group(); scene.add(xom);
const grassTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#9cc96b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${60 + rnd() * 60},${120 + rnd() * 60},${40 + rnd() * 40},.35)`; g.fillRect(rnd() * w, rnd() * h, 3, 6); } }); grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping; grassTex.repeat.set(10, 10);
const ground = mesh(new THREE.PlaneGeometry(80, 80), mat(0xffffff, { map: grassTex, r: .9 })); ground.rotation.x = -Math.PI / 2; xom.add(ground);
const laneTex = canvasTex(256, 1024, (g, w, h) => { g.fillStyle = '#d9d2c3'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 128) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, y, w, 4); } for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(80,70,60,.12)'; g.fillRect(rnd() * w, rnd() * h, 4, 4); } });
const lane = mesh(new THREE.PlaneGeometry(2.0, 50), mat(0xffffff, { map: laneTex, r: .85 }), 0, 0.01, 0); lane.rotation.x = -Math.PI / 2; xom.add(lane);
const wetM = new THREE.MeshStandardMaterial({ color: 0x6d7f86, roughness: .15, transparent: true, opacity: 0, depthWrite: false });
const wet = mesh(new THREE.CircleGeometry(1.25, 32), wetM, 0, 0.02, 0); wet.rotation.x = -Math.PI / 2; wet.castShadow = false; xom.add(wet);

const roofM = mat(0xc9573a, { r: .7, flat: true });
function house(x, z, rotY, wallHex, w = 3, d = 2.6) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; xom.add(g);
  g.add(mesh(new THREE.BoxGeometry(w, 1.6, d), mat(wallHex, { r: .8 }), 0, 0.8, 0));
  const shape = new THREE.Shape(); shape.moveTo(-d / 2 - 0.25, 0); shape.lineTo(d / 2 + 0.25, 0); shape.lineTo(0, 0.95); shape.lineTo(-d / 2 - 0.25, 0);
  const roof = mesh(new THREE.ExtrudeGeometry(shape, { depth: w + 0.4, bevelEnabled: false }), roofM); roof.rotation.y = Math.PI / 2; roof.position.set(-w / 2 - 0.2, 1.6, 0); g.add(roof);
  const door = mesh(new THREE.BoxGeometry(0.7, 1.1, 0.05), mat(0x4f86c6, { r: .5 }), 0.4, 0.55, d / 2 + 0.01); g.add(door);
  for (const sx of [-0.8]) { const wd = mesh(new THREE.BoxGeometry(0.55, 0.45, 0.05), mat(0x3d6aa8), sx, 1.0, d / 2 + 0.01); g.add(wd); }
  return g;
}
seed = 21;
for (let i = 0; i < 6; i++) { house(-3.6, 10 - i * 5.5, Math.PI / 2, pick([0xf3dd8c, 0xbfe0d0, 0xf4c7b8, 0xd7d0f0, 0xf6f0d8])); house(3.6, 7.5 - i * 5.5, -Math.PI / 2, pick([0xf3dd8c, 0xbfe0d0, 0xf4c7b8, 0xd7d0f0, 0xf6f0d8])); }
// bamboo clumps (lũy tre)
function bamboo(x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); xom.add(g); for (let i = 0; i < 7; i++) { const h = 3 + rnd() * 2; const st = mesh(new THREE.CylinderGeometry(0.05, 0.06, h, 6), mat(0x7fae4a, { flat: true }), (rnd() - .5) * .8, h / 2, (rnd() - .5) * .8); st.rotation.z = (rnd() - .5) * .25; g.add(st); const tuft = mesh(new THREE.IcosahedronGeometry(0.55 + rnd() * .3, 0), mat(0x5f9a3a, { flat: true }), st.position.x + st.rotation.z * -h * .5, h, st.position.z); g.add(tuft); } }
for (let i = 0; i < 8; i++) { bamboo(-6.5 + rnd(), 12 - i * 4.2); bamboo(6.5 - rnd(), 10 - i * 4.2); }
// power pole + wire
for (const z of [6, -4, -14]) { xom.add(mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.2, 6), mat(0xb8b5ad), 1.35, 2.1, z)); }
// clothesline with laundry (S4 gag)
const lineG = new THREE.Group(); lineG.position.set(-1.7, 0, -1.0); xom.add(lineG);
for (const z of [-1.2, 1.2]) lineG.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.6, 6), mat(0x8a6a4a), 0, 0.8, z));
lineG.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 2.4, 4), mat(0x222222), 0, 1.55, 0)).rotation.x = Math.PI / 2;
const laundry = [];
seed = 8; for (let i = 0; i < 4; i++) { const cl = mesh(new THREE.BoxGeometry(0.03, 0.42, 0.34), mat(pick([0xffffff, 0xf7c94c, 0x6aa3e8, 0xf28ab2])), 0, 1.33, -0.8 + i * 0.52); lineG.add(cl); laundry.push(cl); }
// heroine: mèo mướp in ông nội's raincoat
const hero = chibi({ fur: '#c9c3b8', furHex: 0xc9c3b8, stripes: '#857b6e', ears: 'cat', whiskers: true, tail: true, expr: 'closed' });
const poncho = addRaincoat(hero); xom.add(hero.root);
// rain cloud + rain
const cloud = new THREE.Group(); xom.add(cloud);
const cloudM = mat(0xaeb7c2, { r: 1, t: true, op: 1 });
seed = 4; const puffs = [];
for (let i = 0; i < 11; i++) { const p = mesh(new THREE.IcosahedronGeometry(0.42 + rnd() * 0.32, 2), cloudM, (rnd() - .5) * 1.8, (rnd() - .5) * 0.35, (rnd() - .5) * 1.1); p.castShadow = true; cloud.add(p); puffs.push({ p, base: p.position.clone(), ph: rnd() * 6 }); }
const NR = 700; const rainGeo = new THREE.BufferGeometry(); const rainPos = new Float32Array(NR * 6); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainM = new THREE.LineBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.85 });
const rain = new THREE.LineSegments(rainGeo, rainM); rain.frustumCulled = false; xom.add(rain);
seed = 77; const drops = Array.from({ length: NR }, () => { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 1.15; return { x: Math.cos(a) * r, z: Math.sin(a) * r, off: rnd(), sp: 5 + rnd() * 2 }; });
const ripples = []; for (let i = 0; i < 14; i++) { const rp = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.008, 4, 20), new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: .8 })); rp.rotation.x = Math.PI / 2; xom.add(rp); ripples.push({ rp, x: (rnd() - .5) * 2, z: (rnd() - .5) * 2, ph: rnd() }); }
let rainFrozenAt = null;
function updateRain(t, cx, cz, topY, stopT) {
  const H0 = topY; const stopped = t >= stopT; const fade = 1 - smooth(stopT + 0.15, stopT + 0.55, t);
  const tt = stopped ? stopT : t;
  for (let i = 0; i < NR; i++) { const d = drops[i]; const y = H0 - ((tt * d.sp + d.off * H0) % H0); const len = stopped ? 0.05 : 0.22; rainPos.set([cx + d.x, y, cz + d.z, cx + d.x, y + len, cz + d.z], i * 6); }
  rainGeo.attributes.position.needsUpdate = true; rainM.opacity = 0.85 * fade; rain.visible = fade > 0.01;
  ripples.forEach(r => { const ph = (t * 1.6 + r.ph) % 1; r.rp.position.set(cx + r.x, 0.03, cz + r.z); r.rp.scale.setScalar(0.4 + ph * 2.2); r.rp.material.opacity = (1 - ph) * 0.8 * (stopped ? 1 - smooth(stopT, stopT + 0.6, t) : 1); });
  wet.position.set(cx, 0.02, cz);
}

// pig neighbour in đồ bộ hoa (laundry gag)
const pig = chibi({ fur: '#f5b6b8', furHex: 0xf5b6b8, ears: 'pig', snout: '#f08f97', snoutMesh: 0xf08f97, expr: 'wow', nose: false, bodyMat: new THREE.MeshStandardMaterial({ map: floral, roughness: .7 }), armMat: new THREE.MeshStandardMaterial({ map: floral, roughness: .7 }) });
xom.add(pig.root); pig.root.position.set(-3.4, 0, -0.4); pig.root.rotation.y = Math.PI / 2;
const basin = mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.14, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xe23b3b, roughness: .4, side: THREE.DoubleSide }), 0, 0.45, 0.25); pig.body.add(basin);

// dog xe ôm on motorbike
const dog = chibi({ fur: '#d9a35f', furHex: 0xd9a35f, earHex: 0xa66f35, ears: 'dog', patch: '#f3dcb5', expr: 'open', noseCol: '#3a2a22', tail: true, bodyMat: mat(0x2f7d6d) });
addHelmet(dog);
const bike = new THREE.Group(); xom.add(bike);
{ const bm = mat(0xd23b3b, { r: .35 }); bike.add(mesh(new THREE.BoxGeometry(0.34, 0.3, 1.1), bm, 0, 0.42, 0)); bike.add(mesh(new THREE.BoxGeometry(0.3, 0.55, 0.16), bm, 0, 0.6, 0.5)); bike.add(mesh(new THREE.BoxGeometry(0.32, 0.1, 0.55), mat(0x222222), 0, 0.62, -0.15));
  const hb = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 6), mat(0x999999, { m: .7 }), 0, 0.92, 0.55); hb.rotation.z = Math.PI / 2; bike.add(hb);
  for (const z of [0.45, -0.45]) { const w = mesh(new THREE.TorusGeometry(0.19, 0.07, 8, 16), mat(0x1a1a1a), 0, 0.22, z); w.rotation.y = Math.PI / 2; bike.add(w); }
  dog.root.position.set(0, 0.5, -0.12); dog.root.scale.setScalar(0.9); bike.add(dog.root); dog.arms.forEach(a => { a.rotation.x = -1.1; }); }

// ======================================================================
// RICE FIELD (S2a) — cat in nón lá planting rice
// ======================================================================
const field = new THREE.Group(); field.position.set(60, 0, 0); scene.add(field);
{ const water = mesh(new THREE.PlaneGeometry(30, 30), mat(0x8fb9b5, { r: .1, m: .1 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.02; field.add(water);
  const sprout = new THREE.ConeGeometry(0.05, 0.32, 4); const sm = mat(0x6dbb3c, { flat: true });
  const inst = new THREE.InstancedMesh(sprout, sm, 900); let k = 0; const m4 = new THREE.Matrix4();
  for (let r = 0; r < 30; r++) for (let c = 0; c < 30; c++) { const x = -7 + c * 0.45, z = -9 + r * 0.45; if (x > -1.1 && x < 1.5 && z > -1.5) continue; m4.makeTranslation(x + (r % 2) * 0.1, 0.16, z); inst.setMatrixAt(k++, m4); }
  inst.count = k; inst.castShadow = true; field.add(inst);
  for (let i = 0; i < 6; i++) { const g = new THREE.Group(); g.position.set(-8 + i * 3.2, 0, -12); field.add(g); for (let j = 0; j < 5; j++) { const st = mesh(new THREE.CylinderGeometry(0.05, 0.06, 4, 6), mat(0x7fae4a, { flat: true }), (j - 2) * .3, 2, 0); g.add(st); g.add(mesh(new THREE.IcosahedronGeometry(0.7, 0), mat(0x5f9a3a, { flat: true }), (j - 2) * .3, 4, 0)); } }
  const dike = mesh(new THREE.BoxGeometry(30, 0.2, 0.6), mat(0x8a7a52, { r: .9 }), 0, 0.1, 3.2); field.add(dike); }
const farmer = chibi({ fur: '#ffffff', furHex: 0xf6f4ef, patch: '#e3a35c', ears: 'cat', whiskers: true, tail: true, expr: 'happy', bodyMat: mat(0x8a5a3a), armMat: mat(0x8a5a3a) });
addNonLa(farmer); farmer.root.position.set(0.2, 0.0, 0); field.add(farmer.root);
const bundle = mesh(new THREE.ConeGeometry(0.1, 0.35, 5), mat(0x6dbb3c, { flat: true }), 0, -0.25, 0.05); farmer.arms[1].add(bundle);

// ======================================================================
// THÔI NÔI (S1) — first-birthday tray
// ======================================================================
const tn = new THREE.Group(); tn.position.set(120, 0, 0); scene.add(tn);
const mat_chieu = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#e8d3a0'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = y % 16 ? 'rgba(160,120,60,.18)' : 'rgba(255,255,255,.12)'; g.fillRect(0, y, w, 4); } g.strokeStyle = '#c0392b'; g.lineWidth = 18; g.strokeRect(20, 20, w - 40, h - 40); g.strokeStyle = '#2e6b3a'; g.lineWidth = 8; g.strokeRect(46, 46, w - 92, h - 92); });
{ const fl = mesh(new THREE.PlaneGeometry(14, 14), mat(0xb98a5a, { r: .8 })); fl.rotation.x = -Math.PI / 2; tn.add(fl);
  const ch = mesh(new THREE.PlaneGeometry(3.4, 3.4), mat(0xffffff, { map: mat_chieu, r: .9 }), 0, 0.01, 0); ch.rotation.x = -Math.PI / 2; tn.add(ch);
  const tray = mesh(new THREE.CylinderGeometry(1.0, 0.95, 0.08, 40), mat(0xc81e2a, { r: .3 }), 0, 0.05, 0.25); tn.add(tray);
  const rim = mesh(new THREE.TorusGeometry(1.0, 0.04, 8, 40), mat(0xe0b040, { m: .7, r: .3 }), 0, 0.1, 0.25); rim.rotation.x = Math.PI / 2; tn.add(rim);
  const wall = mesh(new THREE.PlaneGeometry(14, 6), mat(0xf3e6c8, { r: .9 }), 0, 3, -3); tn.add(wall);
  const banner = canvasTex(1024, 256, (g, w, h) => { g.fillStyle = '#d62e3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd86b'; g.font = '900 120px "Be Vietnam Pro"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('THÔI NÔI', w / 2, h / 2 + 6); });
  tn.add(mesh(new THREE.PlaneGeometry(2.4, 0.6), mat(0xffffff, { map: banner }), 0, 2.4, -2.98));
  for (let i = 0; i < 7; i++) { const b = mesh(new THREE.SphereGeometry(0.22, 12, 10), mat([0xff6b8b, 0xffd166, 0x6ec6ff, 0x9be564][i % 4], { r: .25 }), -2.2 + (i % 2) * 4.4 + (rnd() - .5), 2.0 + rnd() * 1.4, -2.8); b.scale.y = 1.15; tn.add(b); } }
// items on tray
const tItems = new THREE.Group(); tItems.position.set(0, 0.1, 0.25); tn.add(tItems);
const miniNon = mesh(new THREE.ConeGeometry(0.26, 0.13, 20), mat(0xe9cf8f, { r: .8 }), -0.55, 0.07, -0.25); tItems.add(miniNon);
const miniHelm = mesh(new THREE.SphereGeometry(0.17, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xf28c28, { r: .3 }), 0.55, 0.0, -0.3); tItems.add(miniHelm);
const miniPen = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 8), mat(0x2b59c3), -0.45, 0.04, 0.35); miniPen.rotation.set(Math.PI / 2, 0, 0.8); tItems.add(miniPen);
const miniScis = mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 14), mat(0xe23b3b), 0.6, 0.03, 0.3); miniScis.rotation.x = Math.PI / 2; tItems.add(miniScis);
const miniCoin = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 16), mat(0xe9c046, { m: .8, r: .25 }), 0.1, 0.02, -0.55); tItems.add(miniCoin);
const miniCoat = new THREE.Group(); miniCoat.position.set(0.0, 0.03, 0.15); tItems.add(miniCoat);
{ const c = mesh(new THREE.BoxGeometry(0.42, 0.07, 0.32), raincoatM); miniCoat.add(c); const f = mesh(new THREE.BoxGeometry(0.3, 0.05, 0.2), mat(0x507a33, { r: .3 }), 0, 0.05, 0); miniCoat.add(f); }
const baby = chibi({ fur: '#c9c3b8', furHex: 0xc9c3b8, stripes: '#857b6e', ears: 'cat', whiskers: true, tail: true, expr: 'closed', scale: 0.7 });
const yem = mesh(new THREE.PlaneGeometry(0.3, 0.3), mat(0xd62e3a, { side: THREE.DoubleSide }), 0, 0.38, 0.235); yem.rotation.z = Math.PI / 4; baby.body.add(yem);
baby.root.position.set(0, 0.12, -0.95); tn.add(baby.root);
// family watching (blurred background)
const papa = chibi({ fur: '#c9c3b8', furHex: 0xc9c3b8, stripes: '#857b6e', ears: 'cat', tail: true, expr: 'happy', bodyMat: mat(0xffffff) }); papa.root.position.set(-1.9, 0, -1.3); papa.root.rotation.y = 0.5; tn.add(papa.root);
const ong = chibi({ fur: '#e6e1d8', furHex: 0xe6e1d8, stripes: '#b5ad9f', ears: 'cat', tail: true, expr: 'happy', bodyMat: raincoatM, armMat: raincoatM }); ong.root.position.set(1.9, 0, -1.4); ong.root.rotation.y = -0.5; tn.add(ong.root);
const ongHat = mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.12, 20), mat(0x4f7a35), 0, 0.42, 0); ong.head.add(ongHat); // mũ cối
const ongHat2 = mesh(new THREE.SphereGeometry(0.42, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x5d8a3e), 0, 0.42, 0); ong.head.add(ongHat2);
const tnLight = new THREE.PointLight(0xffd7a0, 6, 8, 1.6); tnLight.position.set(1.5, 2.6, 2); tn.add(tnLight);

// ======================================================================
// POST
// ======================================================================
const composer = new EffectComposer(renderer); composer.setPixelRatio(1); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.25, 0.5, 0.92); composer.addPass(bloom);
const hts = new ShaderPass(HorizontalTiltShiftShader), vts = new ShaderPass(VerticalTiltShiftShader);
composer.addPass(hts); composer.addPass(vts);
const hts2 = new ShaderPass(HorizontalTiltShiftShader), vts2 = new ShaderPass(VerticalTiltShiftShader); composer.addPass(hts2); composer.addPass(vts2);
composer.addPass(new OutputPass());
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, time: { value: 0 }, warm: { value: 0 }, dim: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time, warm, dim; varying vec2 vUv;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time*37.0)*43758.5453);}
    void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb; c=mix(c,c*vec3(1.08,1.02,.9),warm); c*=1.0-dim*.25;
      vec2 d=vUv-.5; d.x*=.7; c*=mix(1.,smoothstep(.95,.3,length(d)),.45); c+=(h(vUv*vec2(1080.,1920.))-.5)*.025; gl_FragColor=vec4(c,1.);}` });
composer.addPass(grade);

// ======================================================================
// TIMELINE
// ======================================================================
const SHOTS = [{ a: 0, b: 3.85, id: 'S1' }, { a: 3.85, b: 5.55, id: 'S2a' }, { a: 5.55, b: 7.45, id: 'S2b' }, { a: 7.45, b: 9.95, id: 'S3' }, { a: 9.95, b: 12.7, id: 'S4' }, { a: 12.7, b: 15.01, id: 'S5' }];
const CUTS = SHOTS.slice(1).map(s => s.a);
const STOP = 14.0;
const subsEl = document.getElementById('subs'), fadeEl = document.getElementById('fade'), titleEl = document.getElementById('title');
let lastKey = '';
function setSubs(t) {
  let chunk = null, key = '';
  timeline.forEach((L, li) => L.chunks.forEach((c, k) => { if (t >= c[0].t && t < L.end + 0.3) { const n = L.chunks[k + 1]; if (!n || t < n[0].t) { chunk = c; key = li + '-' + k; } } }));
  if (!chunk) { subsEl.innerHTML = ''; lastKey = ''; return; }
  if (key !== lastKey) { subsEl.innerHTML = chunk.map(w => w.key ? `<span class="key">${w.w}</span>` : w.w).join(' '); lastKey = key; }
}
function look(p, q) { camera.position.copy(p); camera.lookAt(q); }
let heroExpr = '', babyExpr = '';
function setHeroExpr(e) { if (e !== heroExpr) { hero.setExpr(e); heroExpr = e; } }
function walkCycle(c, t, amt) { c.legs.forEach((l, i) => l.rotation.x = Math.sin(t * 10 + i * Math.PI) * 0.5 * amt); c.body.position.y = Math.abs(Math.sin(t * 10)) * 0.04 * amt; c.arms.forEach((a, i) => a.rotation.x = Math.sin(t * 10 + i * Math.PI) * 0.4 * amt); }

window.renderAt = function (t) {
  const shot = SHOTS.find(s => t >= s.a && t < s.b); const u = (t - shot.a) / (shot.b - shot.a); const e = ease(u);
  let tilt = 0.5, blur = 2.0, warm = 0, dim = 0;
  // hero default placement + cloud
  let hz = 0, hx = 0.0;
  if (shot.id === 'S1') {
    aimSun(120, 0); camera.fov = 40;
    look(V(120 + lerp(0.2, 0.05, e), lerp(3.0, 2.5, e), lerp(3.9, 3.2, e)), V(120, 0.45, -0.35));
    tilt = 0.55; blur = 2.6; warm = 0.25;
    // baby crawls to tray and grabs the raincoat
    const reach = smooth(1.2, 2.3, t), grab = smooth(2.35, 3.0, t);
    baby.root.position.set(0, 0.12, lerp(-1.05, -0.78, reach));
    baby.arms[1].rotation.x = lerp(0, -1.3, reach) - grab * 0.9; baby.arms[0].rotation.x = -0.3 * reach;
    baby.head.rotation.x = lerp(0.15, 0.35, reach) - grab * 0.45;
    baby.body.position.y = Math.abs(Math.sin(t * 6)) * 0.02 * (1 - reach);
    const be = t > 2.4 ? 'wow' : 'closed'; if (be !== babyExpr) { baby.setExpr(be); babyExpr = be; }
    miniCoat.position.set(0, 0.03 + grab * 0.45, 0.15 - grab * 0.7); miniCoat.rotation.x = grab * 1.0;
    [papa, ong].forEach((c, i) => { c.arms.forEach((a, k) => a.rotation.z = (k ? 1 : -1) * (0.5 + 0.5 * smooth(2.5, 2.8, t) * Math.abs(Math.sin(t * 9 + i)))); c.body.position.y = 0.04 * smooth(2.5, 2.8, t) * Math.abs(Math.sin(t * 9 + i)); });
  } else if (shot.id === 'S2a') {
    aimSun(60, 0); camera.fov = 36;
    look(V(60 + lerp(1.6, 1.2, e), lerp(1.9, 1.7, e), lerp(3.5, 3.0, e)), V(60.1, 0.75, 0));
    tilt = 0.5; blur = 2.4; warm = 0.15;
    const bend = 0.5 + 0.5 * Math.sin(t * 5); farmer.body.rotation.x = 0.25 + bend * 0.35; farmer.arms[1].rotation.x = -0.4 - bend * 0.9; farmer.root.position.y = -0.02;
  } else if (shot.id === 'S2b') {
    aimSun(0, -6); camera.fov = 36; [hero.root, cloud, rain, wet, pig.root].forEach(o => o.visible = false); ripples.forEach(r => r.rp.visible = false);
    bike.position.set(0.35, 0, lerp(-3.0, 3.6, u)); bike.rotation.y = 0;
    look(V(0.95, 1.0, 6.6), V(0.3, 0.85, bike.position.z));
    tilt = 0.5; blur = 2.6;
    dog.root.position.y = 0.5 + Math.abs(Math.sin(t * 14)) * 0.02;
    dog.head.rotation.z = Math.sin(t * 3) * 0.08;
  } else {
    hero.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * 0.5; a.scale.setScalar(1); }); hero.head.rotation.x = 0; hero.body.scale.set(1, 1, 1);
    bike.position.set(0.35, 0, 40); aimSun(0, 0); [hero.root, cloud, wet, pig.root].forEach(o => o.visible = true); ripples.forEach(r => r.rp.visible = true);
    if (shot.id === 'S3') {
      hz = 0; camera.fov = 40;
      look(V(lerp(-2.6, -2.0, e), lerp(3.0, 2.5, e), lerp(5.8, 5.0, e)), V(0, 1.3, 0));
      tilt = 0.55; blur = 2.4; setHeroExpr('closed');
      hero.body.rotation.y = 0; hero.head.rotation.z = Math.sin(t * 1.5) * 0.04; walkCycle(hero, t, 0);
      // hide neighbours not in shot
      bike.position.set(0.35, 0, 30);
    } else if (shot.id === 'S4') {
      hz = lerp(-0.4, 2.2, u); camera.fov = 40;
      look(V(lerp(1.3, 1.0, e), 1.7, hz + 4.2), V(-0.2, 0.9, hz - 0.3));
      tilt = 0.55; blur = 2.2; setHeroExpr('closed');
      walkCycle(hero, t, 1);
      // pig runs out to save laundry as the cloud arrives
      const run = smooth(10.6, 11.6, t);
      pig.root.position.set(lerp(-3.4, -1.5, run), 0, -1.0 + 0.6); pig.root.rotation.y = lerp(Math.PI / 2, 0.5, run);
      walkCycle(pig, t * 1.4, 1 - smooth(11.5, 11.8, t));
      laundry.forEach((cl, i) => { const take = smooth(11.6 + i * 0.12, 11.8 + i * 0.12, t); cl.position.y = 1.33 - take * 0.9; cl.position.x = take * 0.2; cl.visible = take < 0.98; });
      pig.arms.forEach(a => a.rotation.x = -1.0 * smooth(11.4, 11.6, t));
    } else { // S5 — full body, rain stops, happy jump
      hz = 0.6; camera.fov = 34;
      look(V(0.2, lerp(1.05, 0.95, e), hz + lerp(4.9, 4.4, e)), V(0.0, lerp(0.55, 0.68, smooth(STOP, STOP + 0.6, t)), hz));
      tilt = 0.5; blur = 1.4;
      walkCycle(hero, t, 0);
      const up = smooth(STOP + 0.1, STOP + 0.5, t);
      const J = STOP + 0.45, jp = t > J ? (t - J) % 0.42 / 0.42 : -1;
      const joy = smooth(J - 0.12, J + 0.05, t);
      hero.head.rotation.x = -0.45 * up * (1 - joy) - 0.12 * joy;
      setHeroExpr(t < STOP + 0.05 ? 'closed' : t < J - 0.1 ? 'wow' : 'squint');
      if (jp >= 0) { const h = Math.sin(jp * Math.PI); hero.body.position.y = 0.28 * h; hero.legs.forEach((l, i) => l.rotation.x = (i ? 1 : -1) * 0.35 * h); hero.body.scale.set(1 + 0.06 * (1 - h) * (jp > .85 ? 1 : 0), 1, 1); }
      hero.arms.forEach((a, i) => { const sx = i ? 1 : -1; a.scale.setScalar(1 + 0.45 * joy); a.rotation.z = sx * lerp(0.5, 2.25, joy) + (jp >= 0 ? sx * 0.15 * Math.sin(jp * Math.PI * 2) : 0); a.rotation.x = 0; });
      warm = 0.35 * up;
    }
    hero.root.position.set(hx, 0, hz);
    // cloud follows hero; dissolves after STOP
    const gone = smooth(STOP + 0.2, STOP + 1.0, t);
    cloud.position.set(hx + Math.sin(t * 0.8) * 0.06, 3.05 + gone * 1.2, hz);
    puffs.forEach(o => { o.p.position.copy(o.base).multiplyScalar(1 + gone * 1.6); o.p.position.y += Math.sin(t * 1.2 + o.ph) * 0.04; o.p.scale.setScalar(1 - gone * 0.6); });
    cloudM.opacity = 1 - gone; cloudM.color.setHex(0xaeb7c2).lerp(new THREE.Color(0xffffff), gone);
    updateRain(t, hx, hz, 2.75, STOP);
    wetM.opacity = 0.55 * (1 - smooth(STOP + 0.4, STOP + 1.0, t));
    sun.intensity = 2.6 + 1.4 * smooth(STOP, STOP + 0.8, t);
  }
  [hts, hts2].forEach(p => { p.uniforms.r.value = tilt; p.uniforms.h.value = blur / W; }); [vts, vts2].forEach(p => { p.uniforms.r.value = tilt; p.uniforms.v.value = blur / H; });
  grade.uniforms.time.value = t; grade.uniforms.warm.value = warm; grade.uniforms.dim.value = dim;
  camera.updateProjectionMatrix();
  let f = 1 - smooth(0, 0.35, t);
  for (const c of CUTS) { const d = t - c; if (d >= 0 && d < 0.12) f = Math.max(f, (1 - d / 0.12) * 0.7); }
  fadeEl.style.opacity = f.toFixed(3);
  setSubs(t);
  titleEl.style.opacity = smooth(14.45, 14.8, t).toFixed(3);
  composer.render();
};
window.READY = true;
