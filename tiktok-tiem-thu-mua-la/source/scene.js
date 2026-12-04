import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { HorizontalTiltShiftShader } from 'three/addons/shaders/HorizontalTiltShiftShader.js';
import { VerticalTiltShiftShader } from 'three/addons/shaders/VerticalTiltShiftShader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const W = 1080, H = 1920;
const timeline = await (await fetch('/timeline.json')).json();
await Promise.all([
  document.fonts.load('900 80px "Be Vietnam Pro"', 'ỞỨẾ'),
  document.fonts.load('700 80px "Be Vietnam Pro"', 'ỞỨẾ'),
  document.fonts.load('900 80px "Playfair Display"', 'TIỆM'),
]);

// ---------- utils ----------
let seed = 7;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const lerp = (a, b, t) => a + (b - a) * t;
const noise1 = x => { const i = Math.floor(x), f = x - i; const h = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }; const u = f * f * (3 - 2 * f); return lerp(h(i), h(i + 1), u); };

const toy = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.5, metalness: o.m ?? 0, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, map: o.map ?? null, transparent: o.t ?? false, opacity: o.op ?? 1, side: o.side ?? THREE.FrontSide });
const box = (w, h, d, mat, r = 0.04) => { const m = new THREE.Mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d), mat); m.castShadow = true; m.receiveShadow = true; return m; };
const cyl = (rt, rb, h, mat, seg = 20) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.castShadow = true; m.receiveShadow = true; return m; };
const sph = (r, mat, seg = 24) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, seg), mat); m.castShadow = true; m.receiveShadow = true; return m; };
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function signTex(text, { bg = '#b3121f', fg = '#ffd34d', font = '900 120px "Be Vietnam Pro"', w = 1024, h = 256, border = null, sub = null, subFont = '700 54px "Be Vietnam Pro"' } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (border) { g.strokeStyle = border; g.lineWidth = 14; g.strokeRect(12, 12, w - 24, h - 24); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font;
    let size = parseInt(font.match(/(\d+)px/)[1]);
    while (g.measureText(text).width > w * 0.88 && size > 20) { size -= 4; g.font = font.replace(/\d+px/, size + 'px'); }
    g.fillText(text, w / 2, sub ? h * 0.40 : h / 2);
    if (sub) { g.font = subFont; g.globalAlpha = .9; g.fillText(sub, w / 2, h * 0.78); }
  });
}

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1120);
scene.fog = new THREE.FogExp2(0x141c30, 0.018);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 400);

// ======================================================================
// STREET (hẻm) — miniature Vietnamese alley at night
// ======================================================================
const street = new THREE.Group(); scene.add(street);
const SHW = 2.6; // street half width
const asphalt = canvasTex(512, 2048, (g, w, h) => {
  g.fillStyle = '#2b2d33'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${200 * rnd()},${200 * rnd()},${210 * rnd()},${.05 * rnd()})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(10,12,18,.35)'; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 30 + rnd() * 70, 20 + rnd() * 40, rnd() * 3, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(230,220,180,.35)'; g.setLineDash([60, 60]); g.lineWidth = 8; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
});
const road = new THREE.Mesh(new THREE.PlaneGeometry(SHW * 2, 70), toy(0xffffff, { map: asphalt, r: 0.28, m: 0.1 }));
road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 4); road.receiveShadow = true; street.add(road);
const tiles = canvasTex(256, 1024, (g, w, h) => { g.fillStyle = '#9c4f3c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6b3326'; g.lineWidth = 6; for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } });
tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(1, 10);
for (const s of [-1, 1]) { const sw = box(1.0, 0.16, 70, toy(0xffffff, { map: tiles, r: .6 }), 0.02); at(sw, s * (SHW + 0.5), 0.08, 4); street.add(sw); }

const facadeCols = [0xe3b65a, 0x8fc9b0, 0xe7a3a0, 0x9fbfd9, 0xe9dcc0, 0xc5d17a, 0xf0c98a, 0xb7a6d6];
const signs = [['PHỞ BÒ', '#c8102e', '#ffe14a'], ['TẠP HÓA', '#1d4fa3', '#ffffff'], ['SỬA XE MÁY', '#ffd400', '#c8102e'], ['CẮT TÓC', '#0b7a4b', '#fff6c8'], ['BÁNH MÌ', '#c8102e', '#ffffff'], ['CƠM TẤM', '#f26b1d', '#fff'], ['CÀ PHÊ', '#3b2416', '#ffd9a0'], ['THUỐC TÂY', '#0d8c4a', '#fff']];
const lightMats = [];
function shutterTex(open) {
  return canvasTex(256, 256, (g, w, h) => {
    if (open) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffcf7a'); gr.addColorStop(1, '#ff9a3d'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(80,40,10,.5)'; g.fillRect(0, h * .62, w, h * .38); return; }
    g.fillStyle = '#8d949c'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 12) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y, w, 3); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, y + 4, w, 2); }
  });
}
const shutterClosed = shutterTex(false), shutterOpen = shutterTex(true);

function house(side, z, wid, floors) {
  const g = new THREE.Group(); const depth = 6, fh = 2.4, hgt = floors * fh + 0.5;
  const col = pick(facadeCols);
  const body = box(depth, hgt, wid - 0.06, toy(col, { r: .62 }), 0.05); at(body, 0, hgt / 2, 0); g.add(body);
  const frontX = -depth / 2; // local front faces -x; we mirror with side later
  // ground floor shutter / shop
  const open = rnd() < 0.6;
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(wid * 0.8, fh * 0.82), new THREE.MeshStandardMaterial({ map: open ? shutterOpen : shutterClosed, emissive: open ? 0xffffff : 0x000000, emissiveMap: open ? shutterOpen : null, emissiveIntensity: open ? 1.4 : 0, roughness: .5, metalness: open ? 0 : .4 }));
  sh.rotation.y = -Math.PI / 2; at(sh, frontX - 0.01, fh * 0.41 + 0.16, 0); g.add(sh);
  if (open) { const pl = new THREE.PointLight(0xffa850, 2.2, 5, 1.6); at(pl, frontX - 0.9, 1.3, 0); g.add(pl); }
  // signboard
  if (rnd() < 0.8) { const [txt, bg, fg] = pick(signs); const st = signTex(txt, { bg, fg }); const s = box(0.08, 0.5, wid * 0.86, [toy(0x222222), toy(0x222222), toy(0x222222), toy(0x222222), toy(0x222222), toy(0x222222)], 0.01); s.material = [toy(0x333333), new THREE.MeshStandardMaterial({ map: st, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: .55, roughness: .4 }), toy(0x333333), toy(0x333333), toy(0x333333), toy(0x333333)]; at(s, frontX - 0.06, fh + 0.05, 0); g.add(s); }
  // upper floors
  for (let f = 1; f < floors; f++) {
    const y = f * fh;
    const lit = rnd() < 0.55; const wc = lit ? pick([0xffc878, 0xffe0a0, 0xffb06a, 0xa8e0ff]) : 0x1a2233;
    const wm = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: wc, emissiveIntensity: lit ? 1.6 : 0.15, roughness: .2 });
    const win = new THREE.Mesh(new THREE.PlaneGeometry(wid * 0.55, fh * 0.48), wm); win.rotation.y = -Math.PI / 2; at(win, frontX - 0.01, y + fh * 0.5, 0); g.add(win);
    // window bars (khung sắt)
    for (let b = -2; b <= 2; b++) { const bar = box(0.03, fh * 0.5, 0.025, toy(0x2a2a2a, { m: .6, r: .4 }), 0); at(bar, frontX - 0.05, y + fh * 0.5, b * wid * 0.11); g.add(bar); }
    // balcony
    if (rnd() < 0.75) {
      const bal = box(0.7, 0.1, wid * 0.9, toy(0xd8d2c4), 0.02); at(bal, frontX - 0.35, y + 0.05, 0); g.add(bal);
      const rail = box(0.04, 0.5, wid * 0.9, toy(0x2b3a3a, { m: .5, r: .4 }), 0.01); at(rail, frontX - 0.68, y + 0.32, 0); g.add(rail);
      for (let p = 0; p < 2; p++) if (rnd() < .7) { const pot = cyl(0.11, 0.08, 0.16, toy(0xb5552f)); at(pot, frontX - 0.4, y + 0.18, (rnd() - .5) * wid * .7); g.add(pot); const leaf = sph(0.18 + rnd() * .1, toy(pick([0x3f8f3a, 0x5aa340, 0x2f7a3d]), { r: .7 }), 10); leaf.scale.y = 1.2; at(leaf, pot.position.x, y + 0.42, pot.position.z); g.add(leaf); }
      if (rnd() < .5) { // laundry
        for (let k = 0; k < 3; k++) { const cl = box(0.02, 0.32, 0.22, toy(pick([0xe74c3c, 0xf1f1f1, 0x3a6fd8, 0xf5c542, 0xff8fb1])), 0); at(cl, frontX - 0.62, y + fh * 0.72, (k - 1) * 0.3); g.add(cl); }
      }
    }
    // AC unit
    if (rnd() < 0.6) { const ac = box(0.35, 0.3, 0.55, toy(0xe8e8e8, { r: .35 }), 0.03); at(ac, frontX - 0.2, y + fh * 0.85, wid * (rnd() < .5 ? -.33 : .33)); g.add(ac); }
  }
  // rooftop water tank (bồn inox)
  if (rnd() < 0.8) { const tank = cyl(0.32, 0.32, 1.1, toy(0xd9dde2, { m: .85, r: .25 }), 24); tank.rotation.x = Math.PI / 2; at(tank, (rnd() - .5) * 2, hgt + 0.42, 0); g.add(tank); const st = box(0.6, 0.12, 0.9, toy(0x555555), 0.01); at(st, tank.position.x, hgt + 0.06, 0); g.add(st); }
  if (side > 0) g.scale.x = -1;
  g.position.set(side * (SHW + 1.0 + depth / 2), 0, z);
  street.add(g);
}
seed = 11;
for (const side of [-1, 1]) { let z = 30; while (z > -18) { const wd = 3.0 + rnd() * 1.4; house(side, z - wd / 2, wd, 3 + Math.floor(rnd() * 3)); z -= wd; } }

// ---- shop at the end of the alley ----
const shop = new THREE.Group(); shop.position.set(0, 0, -21.2); street.add(shop);
const wood = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#4a2a18'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 42) { g.fillStyle = `rgba(0,0,0,${.2 + rnd() * .2})`; g.fillRect(x, 0, 4, h); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(120,70,40,${rnd() * .25})`; g.fillRect(x + 6 + rnd() * 30, rnd() * h, 2, 30 + rnd() * 90); } } });
const shopBody = box(8.2, 7.6, 4, toy(0xffffff, { map: wood, r: .75 }), 0.06); at(shopBody, 0, 3.8, -1.5); shop.add(shopBody);
const roofT = box(8.8, 0.25, 1.4, toy(0x6b2a1a), 0.05); at(roofT, 0, 4.6, 0.95); roofT.rotation.x = 0.25; shop.add(roofT);
// door (glowing interior)
const doorTex = canvasTex(256, 512, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * .55, 10, w / 2, h * .55, h * .7); gr.addColorStop(0, '#ffd28a'); gr.addColorStop(.5, '#d9772f'); gr.addColorStop(1, '#3a1406'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(20,6,2,.85)'; g.beginPath(); g.ellipse(w * .5, h * .5, w * .12, h * .1, 0, 0, 7); g.fill(); g.fillRect(w * .4, h * .55, w * .2, h * .35); });
const door = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.9), new THREE.MeshStandardMaterial({ map: doorTex, emissive: 0xffffff, emissiveMap: doorTex, emissiveIntensity: 0.55 })); at(door, 0, 1.45, 0.52); shop.add(door);
const doorL = new THREE.PointLight(0xff9d4a, 3, 9, 1.4); at(doorL, 0, 1.6, 1.4); shop.add(doorL);
// shop windows with jars
for (const s of [-1, 1]) {
  const wnd = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.6), new THREE.MeshStandardMaterial({ color: 0x0a0a0a, emissive: 0x2a120a, roughness: .1 })); at(wnd, s * 2.6, 1.7, 0.52); shop.add(wnd);
  for (let k = 0; k < 2; k++) { const shelf = box(2.0, 0.05, 0.3, toy(0x3a2010), 0.01); at(shelf, s * 2.6, 1.15 + k * 0.6, 0.45); shop.add(shelf); for (let j = 0; j < 4; j++) { const c = pick([0xffb347, 0x6fe3ff, 0xc38bff, 0xff6b8b]); const jar = sph(0.12, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2.2 }), 12); jar.scale.y = 1.3; at(jar, s * 2.6 - 0.7 + j * 0.47, 1.32 + k * 0.6, 0.5); shop.add(jar); } }
}
// big sign
const signT = canvasTex(1400, 820, (g, w, h) => { g.fillStyle = '#2a0c08'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b8892f'; g.lineWidth = 16; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#f6c768'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 210px "Playfair Display"'; g.fillText('TIỆM', w / 2, 175); g.font = '900 170px "Playfair Display"'; g.fillText('THU MUA LẠ', w / 2, 400); g.fillStyle = '#e8d2a8'; g.font = '700 64px "Be Vietnam Pro"'; g.fillText('ký ức · giọng nói · cái bóng', w / 2, 600); g.fillStyle = '#ff3b3b'; g.font = '900 56px "Be Vietnam Pro"'; g.fillText('MỞ CỬA SAU 0 GIỜ', w / 2, 715); });
const signMat = new THREE.MeshStandardMaterial({ map: signT, emissive: 0xffffff, emissiveMap: signT, emissiveIntensity: 0.0, roughness: .5 });
const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.46), signMat); at(sign, 0, 4.25, 0.56); shop.add(sign);
const signL = new THREE.PointLight(0xffb45c, 0, 7, 1.5); at(signL, 0, 4.0, 2.0); shop.add(signL);
const hours = signTex('MỞ CỬA SAU 0 GIỜ', { bg: '#0b0b0b', fg: '#ff2b3a', font: '900 120px "Be Vietnam Pro"', w: 1024, h: 200 });
const hoursMat = new THREE.MeshStandardMaterial({ map: hours, emissive: 0xffffff, emissiveMap: hours, emissiveIntensity: 0, roughness: .4 });
const hoursSign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.33), hoursMat); at(hoursSign, 0, 3.12, 0.6); hoursSign.visible = false; shop.add(hoursSign);

// lanterns (lồng đèn đỏ)
const lanterns = [];
function lantern(x, y, z, s = 1, light = false) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0xd41a1a, emissive: 0xff2a10, emissiveIntensity: 1.6, roughness: .5 });
  const b = sph(0.28 * s, m, 20); b.scale.y = 1.15; g.add(b);
  for (const yy of [0.3, -0.3]) { const c = cyl(0.12 * s, 0.12 * s, 0.07 * s, toy(0xd6a531, { m: .7, r: .3 })); c.position.y = yy * s; g.add(c); }
  const tas = cyl(0.02 * s, 0.05 * s, 0.35 * s, toy(0xffcf3a)); tas.position.y = -0.5 * s; g.add(tas);
  if (light) { const pl = new THREE.PointLight(0xff3a1a, 2.5, 4.5, 1.5); g.add(pl); }
  g.position.set(x, y, z); street.add(g); lanterns.push({ g, m, ph: rnd() * 6 }); return g;
}
lantern(-1.9, 3.3, -19.8, 1.1, true); lantern(1.9, 3.3, -19.8, 1.1, true);
for (let i = 0; i < 6; i++) lantern(-1.8 + i * 0.72, 5.6 + Math.sin(i / 5 * Math.PI) * -0.5, -3.5, 0.6, i === 2);
for (let i = 0; i < 6; i++) lantern(-1.8 + i * 0.72, 5.8 + Math.sin(i / 5 * Math.PI) * -0.5, 9.5, 0.6, i === 3);

// power poles + tangled wires (dây điện chằng chịt)
const wireMat = toy(0x0b0b0b, { r: .6 });
function wire(a, b, sag, r = 0.022) {
  const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; const p = new THREE.Vector3().lerpVectors(a, b, t); p.y -= sag * 4 * t * (1 - t); pts.push(p); }
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 5), wireMat); m.castShadow = true; street.add(m);
}
const poles = [];
for (const z of [22, 12, 2, -8, -17]) for (const s of [-1, 1]) {
  const p = cyl(0.12, 0.16, 8.5, toy(0x9a9a92, { r: .8 }), 10); at(p, s * (SHW + 0.35), 4.25, z + (s > 0 ? 1.5 : 0)); street.add(p); poles.push(p.position.clone());
  const tr = box(0.5, 0.6, 0.4, toy(0x5d6668, { m: .4 }), .03); at(tr, s * (SHW + 0.35) - s * 0.25, 6.3, z + (s > 0 ? 1.5 : 0)); street.add(tr);
  for (let k = 0; k < 6; k++) { // messy coil
    const c = new THREE.Vector3(s * (SHW + 0.35), 6.6 + rnd() * 1.2, z + (s > 0 ? 1.5 : 0));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18 + rnd() * 0.25, 0.02, 5, 24), wireMat); ring.position.copy(c); ring.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); street.add(ring);
  }
}
seed = 99;
for (let i = 0; i < poles.length; i++) for (let j = 0; j < poles.length; j++) {
  const a = poles[i], b = poles[j]; if (j <= i) continue; const dz = Math.abs(a.z - b.z); if (dz > 12) continue;
  const n = Math.sign(a.x) === Math.sign(b.x) ? 4 : (dz < 3 ? 3 : 1);
  for (let k = 0; k < n; k++) wire(new THREE.Vector3(a.x, 6.4 + rnd() * 1.6, a.z), new THREE.Vector3(b.x, 6.4 + rnd() * 1.6, b.z), 0.4 + rnd() * 0.9);
}

// motorbikes (xe máy) + plastic stools (ghế nhựa)
function motorbike(x, z, rot, col) {
  const g = new THREE.Group(); const c = toy(col, { r: .3, m: .2 });
  const body = box(0.32, 0.38, 1.05, c, 0.12); at(body, 0, 0.5, 0); g.add(body);
  const seat = box(0.3, 0.1, 0.55, toy(0x161616, { r: .5 }), .05); at(seat, 0, 0.74, -0.12); g.add(seat);
  const front = box(0.3, 0.55, 0.16, c, 0.06); at(front, 0, 0.72, 0.48); g.add(front);
  const bar = cyl(0.025, 0.025, 0.6, toy(0x999999, { m: .8, r: .3 })); bar.rotation.z = Math.PI / 2; at(bar, 0, 1.02, 0.5); g.add(bar);
  const hl = sph(0.07, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3c0, emissiveIntensity: .3 })); at(hl, 0, 0.92, 0.58); g.add(hl);
  for (const wz of [0.42, -0.42]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.07, 10, 20), toy(0x111111, { r: .7 })); wh.rotation.y = Math.PI / 2; at(wh, 0, 0.22, wz); wh.castShadow = true; g.add(wh); }
  g.position.set(x, 0.16, z); g.rotation.y = rot; street.add(g);
}
seed = 5;
for (let i = 0; i < 14; i++) { const s = rnd() < .5 ? -1 : 1; motorbike(s * (SHW + 0.4), 24 - i * 3 - rnd(), s * Math.PI / 2 + (rnd() - .5) * .4, pick([0xc8102e, 0x1d4fa3, 0x222222, 0xe8e8e8, 0x2a9d8f, 0xf4a261])); }
function stool(x, z, col) { const s = cyl(0.17, 0.21, 0.3, toy(col, { r: .35 }), 14); at(s, x, 0.15, z); street.add(s); }
for (let i = 0; i < 7; i++) stool(-1.2 + (i % 3) * 0.45 + rnd() * .1, 5 + Math.floor(i / 3) * 0.5, pick([0xd62828, 0x1f6fd1, 0xd62828]));
const tbl = box(0.8, 0.4, 0.5, toy(0x2f7ad1, { r: .35 }), .04); at(tbl, -0.75, 0.2, 5.6); street.add(tbl);
// bánh mì cart
const cart = new THREE.Group(); const cartBox = box(1.2, 0.8, 0.6, new THREE.MeshStandardMaterial({ color: 0xbfe7ff, transparent: true, opacity: .35, roughness: .05 }), .04); at(cartBox, 0, 1.15, 0); cart.add(cartBox);
const cartBase = box(1.25, 0.7, 0.62, toy(0xc8102e), .05); at(cartBase, 0, 0.45, 0); cart.add(cartBase);
const cartSignT = signTex('BÁNH MÌ', { bg: '#ffd400', fg: '#c8102e' }); const cartSign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshStandardMaterial({ map: cartSignT, emissive: 0xffffff, emissiveMap: cartSignT, emissiveIntensity: .4 })); at(cartSign, 0, 1.7, 0.32); cart.add(cartSign);
const cl = new THREE.PointLight(0xffe0a0, 1.5, 3, 1.5); at(cl, 0, 1.2, 0.2); cart.add(cl);
for (const s of [-1, 1]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 8, 18), toy(0x111111)); wh.rotation.y = Math.PI / 2; at(wh, s * 0.5, 0.16, 0.32); cart.add(wh); }
cart.position.set(1.6, 0.1, -2); cart.rotation.y = -0.3; street.add(cart);

// street lights
const moon = new THREE.DirectionalLight(0x9db4ff, 1.7); moon.position.set(-14, 30, 18); moon.target.position.set(0, 0, -4);
moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -16, right: 16, top: 30, bottom: -30, near: 1, far: 90 }); moon.shadow.bias = -0.0008;
scene.add(moon, moon.target);
const hemi = new THREE.HemisphereLight(0x5a6fa0, 0x3a2618, 1.1); scene.add(hemi);
const streetLamps = [];
for (const z of [15, 3, -11]) { const pl = new THREE.PointLight(0xffc27a, 4, 12, 1.6); at(pl, SHW - 0.3, 5.0, z); street.add(pl); const bulb = sph(0.12, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd9a0, emissiveIntensity: 4 })); at(bulb, SHW - 0.3, 5.0, z); street.add(bulb); }

// mist motes
const motes = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xffe0b0, size: 0.035, transparent: true, opacity: .5, depthWrite: false }));
{ const a = []; for (let i = 0; i < 160; i++) a.push((rnd() - .5) * 5, rnd() * 5, -20 + rnd() * 8); motes.geometry.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); }
street.add(motes);

// ======================================================================
// JAR SHELF (shot C) — offset set
// ======================================================================
const shelfSet = new THREE.Group(); shelfSet.position.set(120, 0, 0); scene.add(shelfSet);
const oldWall = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#3d4a3a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${20 + rnd() * 40},${25 + rnd() * 30},${15 + rnd() * 20},${rnd() * .35})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 40 + rnd() * 200, 30 + rnd() * 160, rnd() * 3, 0, 7); g.fill(); } for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(30,25,15,.25)'; g.fillRect(rnd() * w, rnd() * h * .3, 3 + rnd() * 6, 80 + rnd() * 300); } });
{ const bw = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), toy(0xffffff, { map: oldWall, r: .9 })); at(bw, 0, 2.5, -0.9); bw.receiveShadow = true; shelfSet.add(bw); }
const plank = toy(0xffffff, { map: wood, r: .7 });
for (const y of [0.6, 1.5, 2.4]) { const p = box(6, 0.08, 0.7, plank, .02); at(p, 0, y, -0.5); shelfSet.add(p); }
function labelTex(txt) { return canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#efe2c2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6b4a2a'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#2a1608'; g.font = '900 96px "Be Vietnam Pro"'; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 96; while (g.measureText(txt).width > w * .85) { s -= 4; g.font = `900 ${s}px "Be Vietnam Pro"`; } g.fillText(txt, w / 2, h / 2 + 6); }); }
const heroJars = [];
function jar(x, y, z, col, label, kind, scale = 1) {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * scale, 0.3 * scale, 0.72 * scale, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xd8f0ff, roughness: 0.05, transmission: 0, transparent: true, opacity: 0.12, side: THREE.DoubleSide, clearcoat: 1 }));
  glass.position.y = 0.36 * scale; g.add(glass);
  const lid = cyl(0.3 * scale, 0.3 * scale, 0.1 * scale, toy(0x8a5a2b, { m: .3, r: .4 })); lid.position.y = 0.77 * scale; g.add(lid);
  const cloth = cyl(0.32 * scale, 0.31 * scale, 0.06 * scale, toy(0xb2182b)); cloth.position.y = 0.72 * scale; g.add(cloth);
  const coreMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.6, transparent: true, opacity: .9 });
  const inner = new THREE.Group(); inner.position.y = 0.36 * scale; g.add(inner);
  const parts = [];
  if (kind === 'memory') for (let i = 0; i < 9; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.13 * scale, 0.1 * scale), new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: 0xffc070, emissiveIntensity: 0.5, side: THREE.DoubleSide })); inner.add(p); parts.push(p); }
  if (kind === 'voice') for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.TorusGeometry(0.1 * scale, 0.012 * scale, 8, 32), coreMat); p.rotation.x = Math.PI / 2; inner.add(p); parts.push(p); }
  if (kind === 'shadow') { for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.055 * scale, 12, 12), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1 })); inner.add(p); parts.push(p); } }
  const eyes = [];
  if (kind === 'shadow') for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.022 * scale, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff })); e.scale.y = 0.6; e.position.set(s * 0.05 * scale, 0.04 * scale, 0.2 * scale); inner.add(e); eyes.push(e); }
  const glow = new THREE.PointLight(col, 0, 2.2, 1.6); glow.position.y = 0.4 * scale; g.add(glow);
  if (label) { const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.42 * scale, 0.21 * scale), toy(0xffffff, { map: labelTex(label), r: .9 })); lb.position.set(0, 0.28 * scale, 0.305 * scale); g.add(lb); }
  g.position.set(x, y, z); shelfSet.add(g);
  const J = { g, coreMat, parts, kind, glow, eyes, col, scale }; return J;
}
heroJars.push(jar(-0.95, 1.54, -0.35, 0xffb347, 'KÝ ỨC', 'memory'));
heroJars.push(jar(0.0, 1.54, -0.35, 0x52e0ff, 'GIỌNG NÓI', 'voice'));
heroJars.push(jar(0.95, 1.54, -0.35, 0x8a6bff, 'CÁI BÓNG', 'shadow'));
seed = 31; const bgJars = [];
for (const y of [0.64, 2.44]) for (let i = 0; i < 9; i++) { const c = pick([0xffb347, 0x52e0ff, 0xc38bff, 0xff6b8b, 0x9dff8a]); bgJars.push(jar(-2.6 + i * 0.65, y, -0.45, c, null, 'voice', 0.62)); }
bgJars.forEach(j => { j.glow.intensity = 0; j.coreMat.emissiveIntensity = 1.2; });
const shelfKey = new THREE.SpotLight(0xffc788, 12, 9, 0.7, 0.6, 1.5); shelfKey.position.set(1.5, 3.8, 2.6); shelfKey.target.position.set(0, 1.6, -0.4); shelfKey.castShadow = true; shelfKey.shadow.mapSize.set(1024, 1024); shelfSet.add(shelfKey, shelfKey.target);
const shelfFill = new THREE.PointLight(0x4a6cff, 1.2, 8, 1.5); shelfFill.position.set(-2.5, 2.5, 2); shelfSet.add(shelfFill);
const dust = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xffd9a0, size: 0.012, transparent: true, opacity: .8, depthWrite: false }));
{ const a = []; for (let i = 0; i < 400; i++) a.push((rnd() - .5) * 4, 0.8 + rnd() * 2.2, -0.3 + rnd() * 2); dust.geometry.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); }
shelfSet.add(dust);

// ======================================================================
// SHOP INTERIOR + SHOPKEEPER (shot D)
// ======================================================================
const room = new THREE.Group(); room.position.set(240, 0, 0); scene.add(room);
{ const bw = new THREE.Mesh(new THREE.PlaneGeometry(9, 5.5), toy(0xffffff, { map: oldWall, r: .95 })); at(bw, 0, 2.6, -2.0); bw.receiveShadow = true; room.add(bw);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), toy(0xffffff, { map: wood, r: .8 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; room.add(fl);
  for (const s of [-1, 1]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(6, 5.5), toy(0xffffff, { map: oldWall, r: .95 })); sw.rotation.y = -s * Math.PI / 2; at(sw, s * 3.2, 2.6, 0.5); sw.receiveShadow = true; room.add(sw); } }
// counter
const counter = box(3.2, 0.95, 0.75, toy(0xffffff, { map: wood, r: .6 }), .04); at(counter, 0, 0.475, -0.15); room.add(counter);
const ctop = box(3.4, 0.07, 0.9, toy(0x2a140a, { r: .35 }), .02); at(ctop, 0, 0.98, -0.15); room.add(ctop);
// right shelves with jars
for (const y of [1.2, 1.9, 2.6]) { const p = box(1.5, 0.06, 0.4, plank, .02); at(p, 1.85, y, -1.75); room.add(p); }
seed = 51; const roomJars = [];
for (const y of [1.23, 1.93, 2.63]) for (let i = 0; i < 3; i++) { const c = pick([0xffb347, 0x52e0ff, 0xc38bff, 0xff6b8b]); const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.8 }); const jj = sph(0.12, m, 14); jj.scale.y = 1.35; at(jj, 1.4 + i * 0.45, y + 0.17, -1.72); room.add(jj); roomJars.push(m); }
// wall clock at 00:00
const clockT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#efe4c8'; g.beginPath(); g.arc(256, 256, 240, 0, 7); g.fill(); g.lineWidth = 22; g.strokeStyle = '#3b2210'; g.stroke(); g.fillStyle = '#2a1608'; g.font = '900 60px "Be Vietnam Pro"'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; g.fillText(String(i), 256 + Math.sin(a) * 180, 256 - Math.cos(a) * 180); } g.lineWidth = 16; g.beginPath(); g.moveTo(256, 256); g.lineTo(256, 100); g.stroke(); g.lineWidth = 22; g.beginPath(); g.moveTo(256, 256); g.lineTo(256, 140); g.stroke(); g.fillStyle = '#b2182b'; g.beginPath(); g.arc(256, 256, 18, 0, 7); g.fill(); });
const clock = new THREE.Mesh(new THREE.CircleGeometry(0.36, 40), toy(0xffffff, { map: clockT, r: .6 })); at(clock, 0.55, 3.15, -1.98); room.add(clock);
// tear-off calendar (lịch bloc)
const calT = canvasTex(256, 384, (g, w, h) => { g.fillStyle = '#fff8ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8102e'; g.fillRect(0, 0, w, 70); g.fillStyle = '#fff'; g.font = '700 34px "Be Vietnam Pro"'; g.textAlign = 'center'; g.fillText('THÁNG 13', w / 2, 48); g.fillStyle = '#c8102e'; g.font = '900 200px "Be Vietnam Pro"'; g.fillText('0', w / 2, 270); g.fillStyle = '#333'; g.font = '700 30px "Be Vietnam Pro"'; g.fillText('Âm lịch: ?', w / 2, 345); });
const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.63), toy(0xffffff, { map: calT, r: .8 })); at(cal, -2.15, 2.3, -1.98); room.add(cal);
// nón lá on wall
const non = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.32, 40, 1, true), toy(0xe6c98a, { r: .8, side: THREE.DoubleSide })); non.rotation.x = Math.PI / 2 - 0.2; at(non, -2.35, 3.25, -1.85); non.castShadow = true; room.add(non);
// oil lamp (đèn dầu)
const lampG = new THREE.Group(); at(lampG, 1.05, 1.02, 0.1); room.add(lampG);
{ const base = cyl(0.12, 0.16, 0.14, toy(0xc9a14a, { m: .8, r: .3 })); base.position.y = 0.07; lampG.add(base);
  const bowl = sph(0.13, toy(0xc9a14a, { m: .8, r: .3 })); bowl.scale.y = 0.7; bowl.position.y = 0.2; lampG.add(bowl);
  const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.32, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xfff1d8, transparent: true, opacity: .25, roughness: .05, side: THREE.DoubleSide })); chim.position.y = 0.42; lampG.add(chim); }
const flameMat = new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffa53a, emissiveIntensity: 3 });
const flame = sph(0.03, flameMat, 12); flame.scale.y = 2.2; flame.castShadow = false; flame.position.y = 0.38; lampG.add(flame);
const lampLight = new THREE.PointLight(0xffa14a, 3.2, 7, 1.5); lampLight.position.y = 0.42; lampLight.castShadow = true; lampLight.shadow.mapSize.set(1024, 1024); lampLight.shadow.bias = -0.002; lampG.add(lampLight);
const roomRim = new THREE.SpotLight(0x5a7cff, 25, 10, 0.6, 0.8, 1.5); roomRim.position.set(-2.6, 3.6, -0.5); roomRim.target.position.set(0, 1.5, -1); room.add(roomRim, roomRim.target);
const roomFill = new THREE.PointLight(0x9d6bff, 0.8, 6, 1.5); roomFill.position.set(0, 2, 2.5); room.add(roomFill);
const wallWash = new THREE.SpotLight(0xffa860, 18, 8, 0.75, 0.7, 1.4); wallWash.position.set(1.5, 1.0, -1.35); wallWash.target.position.set(-0.9, 2.3, -2); room.add(wallWash, wallWash.target);
const faceKey = new THREE.SpotLight(0xffd1a8, 6, 6, 0.5, 0.9, 1.5); faceKey.position.set(-1.2, 2.4, 1.8); faceKey.target.position.set(0, 1.5, -0.95); room.add(faceKey, faceKey.target);
// items on counter: ledger book + brass scale
{ const book = box(0.5, 0.06, 0.36, toy(0x5b1a12, { r: .7 }), .015); book.rotation.y = 0.3; at(book, -0.7, 1.05, 0.05); room.add(book);
  const pages = box(0.46, 0.04, 0.33, toy(0xf3e6c8, { r: .9 }), .01); pages.rotation.y = 0.3; at(pages, -0.7, 1.09, 0.05); room.add(pages);
  const pen = cyl(0.01, 0.01, 0.3, toy(0x111111)); pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.8; at(pen, -0.62, 1.12, 0.08); room.add(pen); }

// --- shopkeeper girl: vinyl toy figure in áo dài ---
const girl = new THREE.Group(); girl.position.set(0, 0, -0.95); room.add(girl);
const skin = toy(0xe9bfa3, { r: .55 });
const hairM = toy(0x15100e, { r: .35 });
const aoTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#8e1424'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = rnd() * w, y = rnd() * h, r = 14 + rnd() * 18; g.strokeStyle = 'rgba(240,190,90,.85)'; g.lineWidth = 4; for (let p = 0; p < 6; p++) { const a = p / 6 * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6, r * .5, r * .22, a, 0, 7); g.stroke(); } g.fillStyle = '#f3c15a'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } });
aoTex.wrapS = aoTex.wrapT = THREE.RepeatWrapping; aoTex.repeat.set(1.5, 1.5);
const aoM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: aoTex, roughness: .42, metalness: .05, side: THREE.DoubleSide });
const torso = new THREE.Group(); torso.position.y = 0.62; girl.add(torso);
{ const t = cyl(0.17, 0.2, 0.5, aoM, 28); t.position.y = 0.25; torso.add(t);
  const bust = sph(0.19, aoM, 24); bust.scale.set(1, 0.7, 0.85); bust.position.y = 0.38; torso.add(bust);
  const collar = cyl(0.085, 0.09, 0.1, aoM, 20); collar.position.y = 0.52; torso.add(collar);
  // tà áo (front & back panels)
  for (const s of [1, -1]) { const shape = new THREE.Shape(); shape.moveTo(-0.17, 0); shape.lineTo(0.17, 0); shape.lineTo(0.2, -0.7); shape.quadraticCurveTo(0, -0.74, -0.2, -0.7); shape.lineTo(-0.17, 0);
    const pg = new THREE.Mesh(new THREE.ShapeGeometry(shape, 12), aoM); pg.position.set(0, 0.06, s * 0.19); pg.rotation.x = s * 0.06; pg.castShadow = true; torso.add(pg); }
  for (const s of [-1, 1]) { const leg = cyl(0.075, 0.085, 0.62, toy(0xf4f1ea, { r: .6 }), 16); leg.position.set(s * 0.09, -0.31, 0); torso.add(leg); }
}
const arms = [];
for (const s of [-1, 1]) {
  const sh = new THREE.Group(); sh.position.set(s * 0.21, 0.5, 0); torso.add(sh);
  const up = cyl(0.055, 0.05, 0.42, aoM, 16); up.position.y = -0.21; sh.add(up);
  const hand = sph(0.055, skin, 14); hand.position.y = -0.45; sh.add(hand);
  const bracelet = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 20), toy(0xd8b04a, { m: .9, r: .25 })); bracelet.rotation.x = Math.PI / 2; bracelet.position.y = -0.4; sh.add(bracelet);
  sh.rotation.z = s * 0.12; arms.push(sh);
}
// hands resting on counter (forearms forward)
arms.forEach((a, i) => { a.rotation.x = -0.75; a.rotation.z = (i ? 1 : -1) * 0.35; });
const headG = new THREE.Group(); headG.position.y = 0.55; torso.add(headG);
const head = sph(0.42, skin, 40); head.scale.set(1.05, 0.96, 0.95); head.position.y = 0.36; headG.add(head);
{ const neck = cyl(0.06, 0.07, 0.12, skin); neck.position.y = 0.0; headG.add(neck); }
// hair
const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.445, 40, 30, 0, Math.PI * 2, 0, 1.28), hairM); hairCap.scale.set(1.05, 0.97, 0.97); hairCap.position.y = 0.38; hairCap.rotation.x = -0.32; hairCap.castShadow = true; headG.add(hairCap);
const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.45, 40, 30, Math.PI * 0.15, Math.PI * 0.7, 0.6, 1.75), hairM); hairBack.rotation.y = Math.PI; hairBack.scale.set(1.05, 1, 0.97); hairBack.position.y = 0.36; hairBack.castShadow = true; headG.add(hairBack);
for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.32, 6, 12), hairM); st.position.set(s * 0.4, 0.22, 0.1); st.rotation.z = s * 0.12; headG.add(st); }
const bun = sph(0.17, hairM, 24); bun.position.set(0, 0.8, -0.18); headG.add(bun);
const pin = cyl(0.012, 0.012, 0.55, toy(0xd8b04a, { m: .9, r: .25 })); pin.rotation.z = 1.2; pin.position.set(0, 0.84, -0.16); headG.add(pin);
const bead = sph(0.035, toy(0xc8102e, { r: .3 }), 12); bead.position.set(0.25, 0.94, -0.16); headG.add(bead);
// face
const eyeM = new THREE.MeshStandardMaterial({ color: 0x120c0a, roughness: .15 });
const eyes = [];
for (const s of [-1, 1]) {
  const e = new THREE.Group(); e.position.set(s * 0.15, 0.32, 0.375); e.rotation.y = s * 0.33; headG.add(e);
  const ball = sph(0.06, eyeM, 20); ball.scale.set(0.85, 1.15, 0.45); e.add(ball);
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff })); hl.position.set(s * -0.015 + 0.012, 0.03, 0.025); e.add(hl);
  const brow = box(0.09, 0.015, 0.01, hairM, 0.005); brow.position.set(0, 0.11, 0.0); brow.rotation.z = s * -0.18; e.add(brow);
  eyes.push(e);
  const blush = new THREE.Mesh(new THREE.CircleGeometry(0.05, 20), new THREE.MeshBasicMaterial({ color: 0xff7f8a, transparent: true, opacity: .45 })); blush.position.set(s * 0.24, 0.2, 0.355); blush.rotation.y = s * 0.55; headG.add(blush);
}
const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 8, 20, Math.PI), new THREE.MeshStandardMaterial({ color: 0x7a1f24, roughness: .4 })); mouth.rotation.z = Math.PI; mouth.position.set(0, 0.17, 0.4); headG.add(mouth);
const lips = sph(0.016, toy(0xc0393f), 10); lips.scale.set(1.6, 0.6, 0.6); lips.position.set(0, 0.155, 0.405); headG.add(lips);
// girl doesn't cast her real shadow on the back wall — a fake one does
girl.traverse(o => { if (o.isMesh) o.castShadow = false; });
// fake shadow silhouette on wall
const shCanvas = document.createElement('canvas'); shCanvas.width = 1024; shCanvas.height = 1024;
const shTex = new THREE.CanvasTexture(shCanvas);
const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, color: 0x000000, depthWrite: false }));
at(shadowPlane, -0.25, 2.3, -1.985); room.add(shadowPlane);
function drawShadow(tilt, arm, wob) {
  const g = shCanvas.getContext('2d'); g.clearRect(0, 0, 1024, 1024);
  g.save(); g.filter = 'blur(6px)'; g.fillStyle = 'rgba(0,0,0,0.9)'; g.translate(340, 60); g.scale(0.9 + wob, 0.9 + wob * .5);
  // body + shoulders (áo dài silhouette)
  g.beginPath(); g.moveTo(-70, 520); g.quadraticCurveTo(-120, 540, -130, 620); g.lineTo(-115, 1024); g.lineTo(115, 1024); g.lineTo(130, 620); g.quadraticCurveTo(120, 540, 70, 520); g.closePath(); g.fill();
  g.fillRect(-28, 470, 56, 70); // neck
  // left arm
  g.beginPath(); g.ellipse(-140, 760, 30, 150, 0.12, 0, 7); g.fill();
  // head group
  g.save(); g.translate(0, 470); g.rotate(tilt);
  g.beginPath(); g.ellipse(0, -140, 150, 140, 0, 0, 7); g.fill();          // head
  g.beginPath(); g.arc(0, -305, 48, 0, 7); g.fill();                        // bun
  g.lineWidth = 9; g.strokeStyle = 'rgba(0,0,0,0.8)'; g.beginPath(); g.moveTo(-95, -280); g.lineTo(95, -335); g.stroke(); // hairpin
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 150, -90, 32, 95, s * 0.1, 0, 7); g.fill(); } // side strands
  g.restore();
  // right arm — slowly raising, fingers spread
  g.save(); g.translate(125, 560); g.rotate(-0.15 - arm * 2.05); g.beginPath(); g.ellipse(0, 150, 30, 150, 0, 0, 7); g.fill();
  if (arm > 0.3) { g.globalAlpha = clamp((arm - 0.3) / 0.4); for (let f = 0; f < 5; f++) { g.beginPath(); g.ellipse(-30 + f * 15, 315 + Math.abs(f - 2) * -6, 7, 40, (f - 2) * 0.12, 0, 7); g.fill(); } }
  g.restore();
  g.restore(); shTex.needsUpdate = true;
}

// ======================================================================
// POST
// ======================================================================
const composer = new EffectComposer(renderer);
composer.setPixelRatio(1); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.55, 0.5, 0.88); composer.addPass(bloom);
const hts = new ShaderPass(HorizontalTiltShiftShader), vts = new ShaderPass(VerticalTiltShiftShader);
const hts2 = new ShaderPass(HorizontalTiltShiftShader), vts2 = new ShaderPass(VerticalTiltShiftShader);
[hts, hts2].forEach(p => p.uniforms.h.value = 2.2 / W); [vts, vts2].forEach(p => p.uniforms.v.value = 2.2 / H);
composer.addPass(hts); composer.addPass(vts); composer.addPass(hts2); composer.addPass(vts2);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, vig: { value: 1.0 }, flash: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time, vig, flash; varying vec2 vUv;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time*37.0)*43758.5453);}
    void main(){ vec2 uv=vUv; vec3 c=texture2D(tDiffuse,uv).rgb;
      float l=dot(c,vec3(.299,.587,.114));
      c=mix(c, c*vec3(0.88,1.0,1.12), smoothstep(.5,0.,l)*.35); // cool shadows
      c=mix(c, c*vec3(1.08,1.0,.9), smoothstep(.4,1.,l)*.3); // warm highlights
      vec2 d=uv-.5; d.x*=0.75; c*=mix(1.0, smoothstep(.85,.2,length(d)), vig*.85);
      c+= (h(uv*vec2(1080.,1920.))-.5)*0.045;
      c+= flash;
      gl_FragColor=vec4(c,1.0);} `
}); composer.addPass(grade);

// ======================================================================
// TIMELINE
// ======================================================================
const SHOTS = [
  { a: 0.0, b: 4.4, id: 'A' },
  { a: 4.4, b: 6.35, id: 'B' },
  { a: 6.35, b: 10.15, id: 'C' },
  { a: 10.15, b: 15.0, id: 'D' },
];
const wordT = {}; timeline.forEach(L => L.chunks.flat().forEach(w => { wordT[w.w] ??= w.t; }));
const subsEl = document.getElementById('subs'), fadeEl = document.getElementById('fade'), cardEl = document.getElementById('card'), tagEl = document.getElementById('tag');
let lastChunkKey = '';
function setSubs(t) {
  let chunk = null, ci = '';
  timeline.forEach((L, li) => L.chunks.forEach((c, k) => { if (t >= c[0].t && t < L.end + 0.35) { const nxt = L.chunks[k + 1]; if (!nxt || t < nxt[0].t) { chunk = c; ci = li + '-' + k; } } }));
  if (t > 13.85) chunk = null;
  if (!chunk) { subsEl.innerHTML = ''; lastChunkKey = ''; return; }
  if (ci !== lastChunkKey) { subsEl.innerHTML = chunk.map(w => `<span class="${w.key ? 'key' : ''}">${w.w}</span>`).join(' '); lastChunkKey = ci; }
  [...subsEl.children].forEach((s, i) => { const w = chunk[i]; const dt = t - w.t; s.style.visibility = dt >= 0 ? 'visible' : 'hidden'; const pop = dt >= 0 ? 1 + 0.22 * Math.exp(-dt * 14) * Math.cos(dt * 18) : 1; s.style.transform = `scale(${pop.toFixed(3)})`; });
}

function lookFrom(p, q) { camera.position.copy(p); camera.lookAt(q); }
const V = (x, y, z) => new THREE.Vector3(x, y, z);

window.renderAt = function (t) {
  const shot = SHOTS.find(s => t >= s.a && t < s.b) || SHOTS[3]; const u = (t - shot.a) / (shot.b - shot.a);
  // global animations
  lanterns.forEach(L => { L.g.rotation.z = Math.sin(t * 1.3 + L.ph) * 0.08; L.m.emissiveIntensity = 1.5 + 0.3 * noise1(t * 3 + L.ph); });
  motes.position.y = Math.sin(t * .3) * .2; motes.rotation.y = t * 0.01;
  // shop sign flicker on around 4.75s
  const sOn = t < 4.75 ? 0 : (t < 5.25 ? (noise1(t * 40) > 0.45 ? 1 : 0.1) : 1);
  signMat.emissiveIntensity = 0.08 + sOn * 0.55; signL.intensity = sOn * 3;
  const hOn = t < 5.35 ? 0 : (t < 5.6 ? (noise1(t * 50) > .5 ? 1 : 0) : 1); hoursMat.emissiveIntensity = hOn * 2.2;

  let tilt = 0.5, vig = 1.0, blur = 2.2;
  if (shot.id === 'A') {
    const e = ease(u);
    camera.fov = 42; lookFrom(V(lerp(-0.3, 0.2, e), lerp(11, 6.2, e), lerp(27, 9, e)), V(0, lerp(2.2, 2.8, e), -21));
    tilt = 0.5; blur = 3.0;
  } else if (shot.id === 'B') {
    const e = ease(u);
    camera.fov = 42; lookFrom(V(lerp(0.4, 0.1, e), lerp(2.4, 2.6, e), lerp(-8.8, -11.2, e)), V(0, lerp(3.2, 3.6, e), -21));
    tilt = 0.6; blur = 2.4;
  } else if (shot.id === 'C') {
    const e = ease(u);
    camera.fov = 40; lookFrom(V(120 + lerp(-1.15, 1.05, e), 2.0, lerp(3.2, 2.9, e)), V(120 + lerp(-0.95, 0.95, e), 1.85, -0.35));
    tilt = 0.45; blur = 1.4;
    const tw = [wordT['ký'], wordT['giọng'], wordT['cái']];
    heroJars.forEach((J, i) => {
      const on = smooth(tw[i] - 0.05, tw[i] + 0.3, t); const pulse = on * (1 + 0.25 * Math.sin(t * 9));
      J.coreMat.emissiveIntensity = 0.3 + 1.6 * pulse; J.glow.intensity = 1.6 * pulse;
      J.parts.forEach((p, k) => {
        if (J.kind === 'memory') { const a = t * (0.6 + on) + k * 0.7; p.position.set(Math.cos(a) * 0.15, Math.sin(t * 1.5 + k) * 0.18, Math.sin(a) * 0.15); p.rotation.set(t + k, t * 1.3 + k, 0); }
        if (J.kind === 'voice') { const ph = ((t * (0.8 + on * 1.5) + k / 4) % 1); p.scale.setScalar(0.3 + ph * 2.2); p.position.y = -0.15 + ph * 0.3; p.material.opacity = 1 - ph; }
        if (J.kind === 'shadow') { const a = t * 0.8 + k * 0.9; p.position.set(Math.cos(a) * 0.09, Math.sin(t * 1.1 + k * 2) * 0.15, Math.sin(a) * 0.08); p.scale.setScalar(0.9 + 0.7 * noise1(t * 2 + k)); }
      });
      J.eyes.forEach(ey => { ey.visible = t > tw[2] + 0.25; const bl = (t % 1.7) < 0.08 ? 0.1 : 1; ey.scale.y = 0.6 * bl; });
    });
    bgJars.forEach((J, k) => J.parts.forEach((p, i) => { if (J.kind === 'memory') { const a = t * 0.6 + i; p.position.set(Math.cos(a) * 0.1, Math.sin(t + i) * 0.1, Math.sin(a) * 0.1); p.rotation.set(t, t, 0); } else { const ph = ((t * 0.8 + i / 4) % 1); p.scale.setScalar(0.3 + ph * 2); p.position.y = -0.1 + ph * 0.2; } }));
    dust.rotation.y = t * 0.03; dust.position.y = Math.sin(t * .5) * 0.05;
  } else {
    // D: shopkeeper
    const e = ease(clamp(u / 0.35));
    const push = smooth(12.75, 13.95, t);
    camera.fov = lerp(40, 30, push);
    const cp = V(240 + lerp(0.7, 0.3, e), 1.85, lerp(4.1, 3.7, e) - push * 1.1);
    lookFrom(cp, V(240 + lerp(-0.35, -0.1, push), lerp(2.15, 1.8, push), -1.0));
    tilt = lerp(0.5, 0.56, push); blur = 1.3;
    // breathing & head
    torso.scale.setScalar(1 + 0.012 * Math.sin(t * 2.4));
    const look = smooth(10.4, 10.9, t);
    headG.rotation.y = lerp(-0.35, 0.0, look) + 0.02 * Math.sin(t * 1.3);
    headG.rotation.z = lerp(0.0, 0.12, look) * (1 - smooth(11.5, 12.2, t)) + smooth(12.9, 13.4, t) * -0.06;
    headG.rotation.x = 0.06 - 0.06 * look;
    const blink = [11.1, 13.5].some(b => Math.abs(t - b) < 0.07) ? 0.1 : 1; eyes.forEach(ey => ey.scale.y = blink);
    mouth.scale.set(1 + smooth(12.9, 13.4, t) * 0.5, 1 + smooth(12.9, 13.4, t) * 0.6, 1);
    // lamp flicker
    const fl = 0.85 + 0.15 * noise1(t * 12) + 0.06 * Math.sin(t * 33);
    lampLight.intensity = 3.2 * fl; wallWash.intensity = 18 * fl; flame.scale.set(1, 2.2 * fl, 1); flameMat.emissiveIntensity = 3 * fl;
    // the shadow: tilts head and slowly raises a hand while she doesn't
    const sArm = smooth(11.55, 12.6, t), sTilt = smooth(11.4, 12.1, t) * 0.38;
    drawShadow(sTilt, sArm, 0.02 * (fl - 0.85) * 6);
    roomJars.forEach((m, i) => m.emissiveIntensity = 1.6 + 0.5 * Math.sin(t * 2 + i));
  }
  // tilt-shift focus
  hts.uniforms.r.value = vts.uniforms.r.value = hts2.uniforms.r.value = vts2.uniforms.r.value = tilt;
  [hts, hts2].forEach(p => p.uniforms.h.value = blur / W); [vts, vts2].forEach(p => p.uniforms.v.value = blur / H);
  camera.updateProjectionMatrix();
  grade.uniforms.time.value = t; grade.uniforms.vig.value = vig;
  // cut flashes / fades
  let f = 0;
  f = Math.max(f, 1 - smooth(0, 0.45, t));
  for (const c of [4.4, 6.35, 10.15]) { const d = t - c; if (d >= 0 && d < 0.18) f = Math.max(f, 1 - d / 0.18); if (d < 0 && d > -0.08) f = Math.max(f, (d + 0.08) / 0.08 * 0.6); }
  fadeEl.style.opacity = f.toFixed(3);
  grade.uniforms.flash.value = (t > 11.55 && t < 11.62) ? 0.06 : 0;
  // HUD
  tagEl.style.opacity = (smooth(0.4, 0.9, t) * (1 - smooth(3.6, 4.2, t))).toFixed(3);
  setSubs(t);
  const ce = smooth(13.85, 14.25, t); cardEl.style.opacity = ce.toFixed(3);
  cardEl.querySelector('.t').style.transform = `scale(${(1.08 - 0.08 * ease(clamp((t - 13.85) / 1.1))).toFixed(4)})`;
  composer.render();
};
window.READY = true;
