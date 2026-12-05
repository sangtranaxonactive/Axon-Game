import * as THREE from 'three';
const W = 1080, H = 1920, CW = 540, CH = 560, TOP = 170;
await document.fonts.load('700 36px "Be Vietnam Pro"', 'Ừ');
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.setPixelRatio(1);
r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setScissorTest(true); r.setClearColor(0xfbf8f2);
document.getElementById('stage').prepend(r.domElement);
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function tex(w, h, f, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(...rep); return t; }
function speckle(g, w, h, n, cols, rmin, rmax, a = 1) { for (let i = 0; i < n; i++) { g.globalAlpha = a * (0.3 + rnd() * 0.7); g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rmin + rnd() * (rmax - rmin), rmin + rnd() * (rmax - rmin), rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
const M = (o) => new THREE.MeshStandardMaterial({ color: o.c ?? 0xffffff, map: o.map ?? null, roughness: o.r ?? .75, flatShading: o.flat ?? true, side: o.side ?? THREE.FrontSide });
function mesh(g, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; }
// ---- textures (procedural "photo-ish" food) ----
const T = {
  crust: tex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#c9822f'); gr.addColorStop(.5, '#e0a24c'); gr.addColorStop(1, '#c47a2c'); g.fillStyle = gr; g.fillRect(0, 0, w, h); speckle(g, w, h, 500, ['#a8601f', '#f0c070', '#b86f28'], 1, 5, .6); g.strokeStyle = 'rgba(250,220,150,.9)'; g.lineWidth = 7; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(40 + i * 75, 40); g.quadraticCurveTo(70 + i * 75, 128, 50 + i * 75, 216); g.stroke(); } }),
  crumb: tex(128, 128, (g, w, h) => { g.fillStyle = '#f6e3b8'; g.fillRect(0, 0, w, h); speckle(g, w, h, 300, ['#e8cf96', '#fff4d6', '#d9b878'], 1, 4, .7); }),
  bun: tex(256, 256, (g, w, h) => { g.fillStyle = '#f7f1e4'; g.fillRect(0, 0, w, h); speckle(g, w, h, 400, ['#fffaf0', '#ece2cc', '#f2ead8'], 2, 9, .5); }),
  sausage: tex(64, 64, (g, w, h) => { g.fillStyle = '#c0353a'; g.fillRect(0, 0, w, h); speckle(g, w, h, 60, ['#f0d0c0', '#8e1f26'], 1, 3, .9); }),
  leaf: tex(256, 256, (g, w, h) => { g.fillStyle = '#3f7d34'; g.fillRect(0, 0, w, h); speckle(g, w, h, 300, ['#2f6a27', '#5b9a48', '#356f2c'], 3, 14, .5); g.strokeStyle = 'rgba(180,220,140,.55)'; g.lineWidth = 2; for (let i = 0; i < 18; i++) { g.beginPath(); g.moveTo(0, i * 15); g.lineTo(w, i * 15 + 22); g.stroke(); } }),
  coco: tex(256, 256, (g, w, h) => { g.fillStyle = '#6b4426'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.strokeStyle = ['#4f2f18', '#8a5c34', '#a07040', '#5c3a1f'][i % 4]; g.globalAlpha = .6; g.lineWidth = 1 + rnd() * 2; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 10, y + 14 + rnd() * 20); g.stroke(); } g.globalAlpha = 1; }),
  flesh: tex(128, 128, (g, w, h) => { g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, w, h); speckle(g, w, h, 80, ['#ffffff', '#efe6d0'], 2, 6, .5); }),
  dragon: tex(256, 256, (g, w, h) => { g.fillStyle = '#d9307a'; g.fillRect(0, 0, w, h); speckle(g, w, h, 300, ['#e85595', '#b81f62', '#f07ab0'], 3, 12, .5); }),
  seeds: tex(256, 256, (g, w, h) => { g.fillStyle = '#fbf7f2'; g.fillRect(0, 0, w, h); speckle(g, w, h, 160, ['#1b1414'], 1.5, 3, 1); }),
  ramb: tex(128, 128, (g, w, h) => { g.fillStyle = '#c8202c'; g.fillRect(0, 0, w, h); speckle(g, w, h, 200, ['#a5121f', '#e0414a', '#7e0f18'], 2, 7, .6); }),
};
const black = M({ c: 0x1b1414 });

const brown = M({ c: 0x3b2314, r: .5, flat: false });
const TT = {
  khoai: tex(256, 256, (g, w, h) => { g.fillStyle = '#f2c85a'; g.fillRect(0, 0, w, h); speckle(g, w, h, 300, ['#e9b640', '#f8dc86', '#e0a832'], 2, 10, .5); }),
  khoaiSkin: tex(128, 128, (g, w, h) => { g.fillStyle = '#7a3550'; g.fillRect(0, 0, w, h); speckle(g, w, h, 150, ['#5c2238', '#94506a'], 1, 5, .7); }),
  chuoi: tex(256, 256, (g, w, h) => { g.fillStyle = '#f7ecc4'; g.fillRect(0, 0, w, h); speckle(g, w, h, 200, ['#efe0a8', '#fff6d8'], 2, 9, .5); }),
  peel: tex(128, 128, (g, w, h) => { g.fillStyle = '#f2cf2e'; g.fillRect(0, 0, w, h); speckle(g, w, h, 40, ['#6b4a1e'], 1, 3, .8); }),
  bap: tex(256, 256, (g, w, h) => { g.fillStyle = '#d9a514'; g.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = ['#f7cf3a', '#f2c22c', '#fbd950'][(x * 7 + y * 3) % 3]; g.beginPath(); g.ellipse(x * 16 + 8 + (y % 2) * 4, y * 16 + 8, 7, 7, 0, 0, 7); g.fill(); } }),
  husk: tex(128, 128, (g, w, h) => { g.fillStyle = '#8bb54a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(220,240,170,.6)'; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(i * 11, 0); g.lineTo(i * 11 + 4, h); g.stroke(); } }),
  dauhu: tex(256, 256, (g, w, h) => { g.fillStyle = '#e3a645'; g.fillRect(0, 0, w, h); speckle(g, w, h, 400, ['#c98428', '#f2c66e', '#b8721e'], 2, 8, .55); }),
  xoi: tex(256, 256, (g, w, h) => { g.fillStyle = '#d8452d'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = ['#f06a4a', '#c23a24', '#f58a68'][i % 3]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 6, 3.5, rnd() * 3, 0, 7); g.fill(); } }),
  laChuoi: tex(128, 128, (g, w, h) => { g.fillStyle = '#4f8f3a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(190,230,150,.5)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(0, i * 10); g.lineTo(w, i * 10 + 6); g.stroke(); } }),
  dalon: tex(64, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f3d36a' : '#7fb55a'; g.fillRect(0, i * 32, w, 32); } speckle(g, w, h, 80, ['rgba(255,255,255,.5)'], 1, 3, .5); }),
};
// one-piece "stick cat": lathe body (head flows into neck), low-poly
const PROF = [[0, 0], [0.19, 0], [0.2, 0.04], [0.18, 0.28], [0.19, 0.48], [0.29, 0.6], [0.35, 0.72], [0.345, 0.86], [0.27, 0.97], [0.13, 1.02], [0, 1.035]].map(([x, y]) => new THREE.Vector2(x, y));
function stickCat({ bodyM, earM, tailM, mouthC = 0x3b2314 }) {
  const g = new THREE.Group();
  const lg = new THREE.LatheGeometry(PROF, 8); lg.rotateY(Math.PI / 8); const b = mesh(lg, bodyM); b.scale.set(1.12, 1, 1); g.add(b);
  for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(0.135, 0.32, 4), earM, s * 0.23, 1.04, -0.02); e.rotation.set(0, Math.PI / 4, s * -0.3); g.add(e); }
  const t = mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.36, 6), tailM, 0.3, 0.06, -0.08); t.rotation.z = Math.PI / 2; t.rotation.y = 0.35; g.add(t);
  // hand-drawn style face: dot eyes + big ω
  const fm = M({ c: mouthC, r: .5, flat: false }), FZ = 0.345 * Math.cos(Math.PI / 8) + 0.012;
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.03, 8, 6), fm, s * 0.15, 0.86, FZ - 0.012); e.scale.set(1, 0.8, 0.4); g.add(e); }
  const pts = [V(-0.12, 0.79, 0), V(-0.09, 0.71, 0), V(-0.045, 0.7, 0), V(0, 0.76, 0), V(0.045, 0.7, 0), V(0.09, 0.71, 0), V(0.12, 0.79, 0)];
  const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.014, 6), fm, 0, 0, FZ); g.add(m);
  return g;
}
const CH_ = [
  ['Mèo Khoai Lang', 'bùi bùi, hiền khô', () => stickCat({ bodyM: M({ map: TT.khoai }), earM: M({ map: TT.khoaiSkin }), tailM: M({ map: TT.khoaiSkin }) })],
  ['Mèo Chuối', 'lầy lội nhất xóm', () => stickCat({ bodyM: M({ map: TT.chuoi }), earM: M({ map: TT.peel }), tailM: M({ c: 0x5a3a1c }) })],
  ['Mèo Bắp', 'nổ tanh tách', () => stickCat({ bodyM: M({ map: TT.bap }), earM: M({ map: TT.husk }), tailM: M({ map: TT.husk }) })],
  ['Mèo Đậu Hũ Chiên', 'ngoài giòn trong mềm', () => stickCat({ bodyM: M({ map: TT.dauhu }), earM: M({ c: 0x8a4a1a }), tailM: M({ c: 0x8a4a1a }) })],
  ['Mèo Xôi Gấc', 'may mắn, hay đi đám', () => stickCat({ bodyM: M({ map: TT.xoi }), earM: M({ map: TT.laChuoi }), tailM: M({ map: TT.laChuoi }), mouthC: 0x2a1410 })],
  ['Mèo Bánh Da Lợn', 'nhiều tầng tâm trạng', () => stickCat({ bodyM: M({ map: TT.dalon }), earM: M({ c: 0x3f7a30 }), tailM: M({ c: 0x3f7a30 }) })],
];
// ---- scenes ----
const bgs = [0xf7ead8, 0xf8f3dc, 0xf3efd6, 0xf5e6d4, 0xf9e2dc, 0xe8f1df];
const scenes = CH_.map(([name, sub, make], i) => {
  const s = new THREE.Scene(); s.background = new THREE.Color(bgs[i]);
  const sun = new THREE.DirectionalLight(0xfff3dc, 2.3); sun.position.set(2.5, 5, 4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.02; Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 }); s.add(sun);
  s.add(new THREE.HemisphereLight(0xfffaf0, 0xc9b89a, 1.25)); const fill = new THREE.DirectionalLight(0xffffff, 0.7); fill.position.set(-2, 1, 4); s.add(fill);
  const gnd = mesh(new THREE.CircleGeometry(1.2, 32), M({ c: new THREE.Color(bgs[i]).multiplyScalar(0.93), flat: false })); gnd.rotation.x = -Math.PI / 2; s.add(gnd);
  const c = make(); c.rotation.y = -0.3; s.add(c);
  const col = i % 2, row = Math.floor(i / 2); const lb = document.createElement('div'); lb.className = 'lb'; lb.style.left = col * CW + 'px'; lb.style.top = (TOP + row * CH + CH - 110) + 'px'; lb.innerHTML = `<b>${name}</b><span>${sub}</span>`; document.getElementById('stage').appendChild(lb);
  return s;
});
const cam = new THREE.PerspectiveCamera(26, CW / CH, 0.1, 50);
window.renderAt = () => {
  r.setScissor(0, 0, W, H); r.setViewport(0, 0, W, H); r.clear();
  scenes.forEach((s, i) => { const col = i % 2, row = Math.floor(i / 2); const x = col * CW, y = H - (TOP + row * CH) - CH; const inset = 14; r.setViewport(x + inset, y + inset, CW - 2 * inset, CH - 2 * inset); r.setScissor(x + inset, y + inset, CW - 2 * inset, CH - 2 * inset); cam.aspect = (CW - 2 * inset) / (CH - 2 * inset); cam.position.set(0.15, 1.0, 4.2); cam.lookAt(0, 0.42, 0); cam.updateProjectionMatrix(); r.render(s, cam); });
};
window.renderAt(); window.READY = true;
