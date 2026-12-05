import * as THREE from 'three';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
const W = 1080, H = 1920;
if (new URLSearchParams(location.search).get('expr')) { const L = [['Lo lắng', 'mày chau, miệng mếu'], ['Chill', 'mặc định'], ['Vui', '> <'], ['Ngạc nhiên', 'mưa tạnh!']]; document.querySelectorAll('.lb').forEach((e, i) => e.innerHTML = `<b>${L[i][0]}</b><span>${L[i][1]}</span>`); document.querySelector('#hd').innerHTML = 'MƯỚP · XÓM LÙN<small>bộ biểu cảm</small>'; }
await document.fonts.load('700 40px "Be Vietnam Pro"', 'Ừ');
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.setPixelRatio(1);
r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setScissorTest(true);
document.getElementById('stage').prepend(r.domElement);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? .6, flatShading: o.flat ?? true, map: o.map ?? null, side: o.side ?? THREE.FrontSide, transparent: !!o.t });
function mesh(g, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; }
function ctex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

// ---- original character "Mướp": tabby, faceted wide head, tall ears w/ brown tips, sleepy lidded eyes ----
const FUR = 0xece3d3, STRIPE = '#7d6a55';
const EXPR = new URLSearchParams(location.search).get('expr');
function makeFace(expr) { return ctex(512, 512, (g) => {
  const cx = 256, cy = 270; g.lineCap = g.lineJoin = 'round';
  g.fillStyle = 'rgba(255,135,145,.55)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 138, cy + 58, 40, 20, 0, 0, 7); g.fill(); }
  for (const s of [-1, 1]) {
    const ex = cx + s * 92, ey = cy + 10;
    if (expr === 'vui') { g.strokeStyle = '#20191a'; g.lineWidth = 13; g.beginPath(); g.moveTo(ex + s * 30, ey - 20); g.lineTo(ex - s * 22, ey + 4); g.lineTo(ex + s * 30, ey + 28); g.stroke(); continue; }
    if (expr === 'chill') { g.save(); g.beginPath(); g.rect(ex - 60, ey - 6, 120, 80); g.clip(); }
    const big = expr === 'ngacnhien' ? 1.15 : 1;
    g.fillStyle = '#20191a'; g.beginPath(); g.ellipse(ex, ey + 6, 34 * big, 40 * big, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ex - s * 12, ey - (expr === 'chill' ? -14 : 10), 9, 0, 7); g.fill(); g.beginPath(); g.arc(ex + s * 10, ey + 22, 4.5, 0, 7); g.fill();
    if (expr === 'chill') { g.restore(); g.strokeStyle = '#5a4a3c'; g.lineWidth = 9; g.beginPath(); g.moveTo(ex - 50, ey + 2 - s * 6); g.quadraticCurveTo(ex, ey - 10, ex + 50, ey + 2 + s * 6); g.stroke(); }
    g.strokeStyle = '#5a4a3c'; g.lineWidth = 10;
    if (expr === 'lolang') { g.beginPath(); g.moveTo(ex - s * 38, ey - 72); g.quadraticCurveTo(ex + s * 2, ey - 58, ex + s * 36, ey - 38); g.stroke(); }
    if (expr === 'ngacnhien') { g.beginPath(); g.arc(ex, ey - 30, 36, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); }
  }
  g.fillStyle = '#e07b86'; g.beginPath(); g.moveTo(cx - 13, cy + 58); g.lineTo(cx + 13, cy + 58); g.lineTo(cx, cy + 71); g.fill();
  g.strokeStyle = '#3a2c2c'; g.lineWidth = 7; const my = cy + 84;
  if (expr === 'lolang') { g.beginPath(); g.moveTo(cx - 24, my + 10); g.quadraticCurveTo(cx, my - 14, cx + 24, my + 10); g.stroke(); }
  else if (expr === 'ngacnhien') { g.fillStyle = '#5a1f24'; g.beginPath(); g.ellipse(cx, my + 6, 12, 15, 0, 0, 7); g.fill(); }
  else if (expr === 'vui') { g.fillStyle = '#5a1f24'; g.beginPath(); g.moveTo(cx - 22, my - 6); g.lineTo(cx + 22, my - 6); g.lineTo(cx, my + 22); g.closePath(); g.fill(); g.fillStyle = '#ff7f8f'; g.beginPath(); g.ellipse(cx, my + 10, 8, 6, 0, 0, 7); g.fill(); }
  else { g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 26, cy + 78); g.quadraticCurveTo(cx - 13, cy + 92, cx, cy + 74); g.quadraticCurveTo(cx + 13, cy + 92, cx + 26, cy + 78); g.stroke(); }
  g.strokeStyle = 'rgba(60,45,40,.6)'; g.lineWidth = 4; for (const s of [-1, 1]) for (const k of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 190, cy + 62 + k * 10); g.lineTo(cx + s * 240, cy + 54 + k * 22); g.stroke(); }
}); }
const stripeTex = ctex(256, 256, (g) => { g.fillStyle = STRIPE; for (const [x, w, h] of [[128, 26, 150], [78, 18, 105], [178, 18, 105]]) { g.beginPath(); g.moveTo(x - w, 0); g.lineTo(x + w, 0); g.lineTo(x, h); g.fill(); } });

function mup(outfit, expr = 'chill') {
  const faceTex = makeFace(expr);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const fur = M(FUR);
  const O = outfit;
  // legs
  for (const sx of [-1, 1]) { body.add(mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.2, 6), M(O.pants ?? FUR), sx * 0.075, 0.12, 0)); body.add(mesh(new THREE.BoxGeometry(0.11, 0.06, 0.15), M(O.shoe ?? FUR), sx * 0.075, 0.03, 0.02)); }
  // torso
  const tor = mesh(new THREE.CylinderGeometry(0.12, 0.165, 0.3, 6), O.shirtMat ?? M(O.shirt ?? FUR), 0, 0.37, 0); body.add(tor);
  if (O.hem) { const h = mesh(new THREE.CylinderGeometry(0.17, O.hem.r, O.hem.h, 6, 1, true), M(O.hem.c, { side: THREE.DoubleSide }), 0, 0.36 - O.hem.h / 2 + 0.1, 0); body.add(h); }
  // arms
  for (const sx of [-1, 1]) { const a = new THREE.Group(); a.position.set(sx * 0.14, 0.48, 0); a.rotation.z = sx * 0.55; a.add(mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.2, 5), O.shirtMat ?? M(O.sleeve ?? O.shirt ?? FUR), 0, -0.1, 0)); a.add(mesh(new THREE.IcosahedronGeometry(0.05, 0), fur, 0, -0.22, 0)); body.add(a); }
  // tail with rings
  const pts = [V(0, 0.28, -0.12), V(0, 0.3, -0.35), V(0.05, 0.5, -0.45), V(0.12, 0.66, -0.36)];
  body.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.035, 5), fur));
  // head
  const head = new THREE.Group(); head.position.y = 0.88; body.add(head);
  const hg = new THREE.SphereGeometry(0.5, 8, 6); hg.rotateY(Math.PI / 8); const hm = mesh(hg, fur); hm.scale.set(1.18, 0.84, 0.92); head.add(hm); hm.updateMatrixWorld();
  const dm = new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, roughness: .6, depthWrite: false });
  head.add(new THREE.Mesh(new DecalGeometry(hm, V(0, -0.02, 0.45), new THREE.Euler(), V(1.1, 1.1, 0.6)), dm));
  const sm = new THREE.MeshStandardMaterial({ map: stripeTex, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false });
  head.add(new THREE.Mesh(new DecalGeometry(hm, V(0, 0.34, 0.22), new THREE.Euler(-0.95, 0, 0), V(0.62, 0.62, 0.6)), sm));
  // ears: tall, outward, brown tip, pink inner
  for (const sx of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(sx * 0.34, 0.2, -0.03); e.rotation.set(0, 0, sx * -0.34); head.add(e);
    const ear = mesh(new THREE.ConeGeometry(0.27, 0.74, 4), fur, 0, 0.37, 0); ear.rotation.y = Math.PI / 4; ear.scale.z = 0.6; e.add(ear);
    const tip = mesh(new THREE.ConeGeometry(0.105, 0.26, 4), M(0x8a7a66), 0, 0.62, 0.005); tip.rotation.y = Math.PI / 4; tip.scale.z = 0.6; e.add(tip);
    const inn = mesh(new THREE.ConeGeometry(0.15, 0.46, 3), M(0xf2a9b4), 0, 0.3, 0.085); inn.scale.z = 0.3; e.add(inn);
  }
  O.extra?.({ root, body, head, tor });
  return root;
}
// ---- outfits ----
const floral = ctex(256, 256, (g) => { g.fillStyle = '#f3c6d2'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 18; i++) { const x = (i * 97) % 256, y = (i * 53) % 256; g.fillStyle = ['#e2557a', '#f6d34a', '#6fae6b'][i % 3]; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 9, y + Math.sin(k * 1.26) * 9, 7, 0, 7); g.fill(); } } });
floral.wrapS = floral.wrapT = THREE.RepeatWrapping; floral.repeat.set(2, 1);
const ran = ctex(64, 64, (g) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#1d1d1d' : '#f2f2ee'; g.fillRect(x * 8, y * 8, 8, 8); } }); ran.wrapS = ran.wrapT = THREE.RepeatWrapping; ran.repeat.set(4, 1); ran.magFilter = THREE.NearestFilter;
const OUT = [
  { shirt: 0x5f8f3e, hem: { r: 0.27, h: 0.34, c: 0x5f8f3e }, shoe: 0xf2c230, extra: ({ body }) => { for (const y of [0.46, 0.37, 0.28]) body.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 6), M(0x2f3b22), 0, y, 0.15 + (0.46 - y) * 0.45).rotateX(Math.PI / 2 - .35)); body.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.14, 6), M(0xf2c230), -0.075, 0.07, 0)); body.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.14, 6), M(0xf2c230), 0.075, 0.07, 0)); } },
  { shirt: 0x8a5a3c, pants: 0x2a2a2e, shoe: 0x6b4a32, extra: ({ body }) => { const k = mesh(new THREE.TorusGeometry(0.135, 0.05, 5, 8), M(0xffffff, { map: ran, flat: false }), 0, 0.54, 0.02); k.rotation.x = Math.PI / 2 - 0.25; k.scale.z = 0.7; body.add(k); const tail = mesh(new THREE.BoxGeometry(0.08, 0.2, 0.03), M(0xffffff, { map: ran }), -0.06, 0.43, 0.16); tail.rotation.z = 0.2; body.add(tail); for (const y of [0.42, 0.33]) body.add(mesh(new THREE.BoxGeometry(0.06, 0.035, 0.02), M(0x6b4224), 0.08, y, 0.145)); } },
  { shirt: 0xf6f6f2, pants: 0x223a66, shoe: 0x222222, extra: ({ body }) => { const sc = mesh(new THREE.ConeGeometry(0.06, 0.14, 3), M(0xd8262e), 0, 0.46, 0.15); sc.rotation.x = Math.PI; body.add(sc); body.add(mesh(new THREE.TorusGeometry(0.12, 0.025, 4, 8), M(0xd8262e), 0, 0.52, 0.0).rotateX(Math.PI / 2 - .1)); const bag = mesh(new THREE.BoxGeometry(0.28, 0.3, 0.12), M(0x3d7fd1), 0, 0.42, -0.2); body.add(bag); body.add(mesh(new THREE.BoxGeometry(0.29, 0.1, 0.13), M(0x2c63aa), 0, 0.53, -0.2)); } },
  { shirtMat: M(0xffffff, { map: floral, flat: false }), pants: 0xf3c6d2, shoe: 0x4fb0c6, extra: ({ body }) => { for (const sx of [-1, 1]) { const p = mesh(new THREE.CylinderGeometry(0.06, 0.068, 0.17, 6), M(0xffffff, { map: floral, flat: false }), sx * 0.075, 0.14, 0); body.add(p); } } },
];
const POS = [[0, 0], [1, 0], [0, 1], [1, 1]];
const scenes = OUT.map((o, i) => {
  const s = new THREE.Scene(); s.background = new THREE.Color([0xdbeef5, 0xf5ecd9, 0xe3ecf8, 0xf7e2e8][i]);
  const sun = new THREE.DirectionalLight(0xfff3dc, 2.4); sun.position.set(3, 6, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.02; s.add(sun);
  s.add(new THREE.HemisphereLight(0xdff0ff, 0xbfae95, 1.3)); const fill = new THREE.DirectionalLight(0xfff6ea, 0.9); fill.position.set(-1, 0.3, 5); s.add(fill);
  const gnd = mesh(new THREE.CircleGeometry(0.9, 24), M(0xffffff, { flat: false })); gnd.rotation.x = -Math.PI / 2; gnd.material.color.copy(s.background).multiplyScalar(0.92); s.add(gnd);
  const c = EXPR ? mup(OUT[0], ['lolang', 'chill', 'vui', 'ngacnhien'][i]) : mup(o); c.rotation.y = EXPR ? -0.15 : -0.35; s.add(c); return s;
});
const cam = new THREE.PerspectiveCamera(24, 540 / 800, 0.1, 50);
window.renderAt = () => {
  scenes.forEach((s, i) => { const [cx, cy] = POS[i]; const x = cx * 540, y = H - (cy * 900 + 160) - 720; r.setViewport(x, y, 540, 720); r.setScissor(x, y, 540, 720); cam.aspect = 540 / 720; if (EXPR) { cam.position.set(0.1, 1.2, 3.9); cam.lookAt(0, 1.08, 0); } else { cam.position.set(0.25, 1.1, 5.4); cam.lookAt(0, 0.88, 0); } cam.updateProjectionMatrix(); r.render(s, cam); });
  r.setViewport(0, 0, W, H);
};
// fill background
r.setClearColor(0xf7f5f0); r.setScissor(0, 0, W, H); r.clear();
window.renderAt(); window.READY = true;
