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
// ---- cute face (eyes, glint, ω/smile mouth, blush) placed on +z of a surface ----
const black = M({ c: 0x1b1414, r: .3, flat: false }), white = M({ c: 0xffffff, flat: false }), blushM = M({ c: 0xff8f9c, flat: false });
function face(parent, { y = 0, z, ex = 0.12, es = 0.045, mouth = 'w', blush = true, my = -0.08, tilt = 0 }) {
  const f = new THREE.Group(); f.position.set(0, y, z); f.rotation.x = tilt; parent.add(f);
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(es, 12, 10), black, s * ex, 0, 0); e.scale.set(0.85, 1.15, 0.45); f.add(e);
    f.add(mesh(new THREE.SphereGeometry(es * 0.32, 8, 6), white, s * ex + es * 0.3, es * 0.4, es * 0.35));
    if (blush) { const b = mesh(new THREE.CircleGeometry(es * 1.2, 16), blushM, s * (ex + es * 1.6), my + 0.02, -0.005); b.scale.y = 0.55; b.castShadow = false; f.add(b); }
  }
  const pts = mouth === 'w' ? [V(-0.05, 0.01, 0), V(-0.025, -0.02, 0.005), V(0, 0.005, 0.008), V(0.025, -0.02, 0.005), V(0.05, 0.01, 0)] : [V(-0.04, 0.01, 0), V(0, -0.025, 0.006), V(0.04, 0.01, 0)];
  const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.008, 6), black); m.position.y = my; f.add(m);
  return f;
}
function legs(parent, pos, mat, r = 0.06, h = 0.12) { pos.forEach(([x, z]) => parent.add(mesh(new THREE.CylinderGeometry(r * 0.9, r, h, 7), mat, x, h / 2, z))); }
// ---- one-piece head: head + 2 big ears as a single bevelled extrusion ----
function headShape(k) {
  const w = k.w ?? 0.5, h = k.h ?? 0.36, c = k.corner ?? 0.9, ix = k.ix ?? 0.2, P = new THREE.Shape();
  const ear = (s) => { // s=1 right ear (going up), s=-1 left ear (going down)
    const ob = [s * w * 0.98, h * (k.ob ?? 0.25)], ib = [s * ix, h * 0.97];
    if (k.ear === 'round') { if (s > 0) P.bezierCurveTo(w * 1.15, h + k.eh * 0.9, ix + k.ew * 0.9, h + k.eh * 1.1, ...ib); else P.bezierCurveTo(-ix - k.ew * 0.9, h + k.eh * 1.1, -w * 1.15, h + k.eh * 0.9, ...ob); }
    else { const tip = [s * k.tx, h + k.eh]; if (s > 0) { P.lineTo(...tip); P.lineTo(...ib); } else { P.lineTo(...tip); P.lineTo(...ob); } }
  };
  P.moveTo(0, -h); P.quadraticCurveTo(w * c, -h, w, -h * 0.15); P.lineTo(w * 0.98, h * (k.ob ?? 0.25));
  ear(1); P.quadraticCurveTo(0, h * 1.12, -ix, h * 0.97); ear(-1);
  P.lineTo(-w, -h * 0.15); P.quadraticCurveTo(-w * c, -h, 0, -h);
  return P;
}
function oneHead(k, capM, sideM, D = 0.3) {
  const g = new THREE.ExtrudeGeometry(headShape(k), { depth: D, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 2, curveSegments: 5 });
  g.translate(0, 0, -D / 2); g.computeVertexNormals();
  const m = new THREE.Mesh(g, [capM, sideM]); m.castShadow = m.receiveShadow = true; return m;
}
const FZ = 0.15 + 0.07 + 0.004; // front cap z
function innerEar(head, k, m) { // flat inner-ear accent on the front cap
  for (const s of [-1, 1]) { const S = new THREE.Shape(); const h = k.h ?? 0.36, ix = k.ix ?? 0.2, w = k.w ?? 0.5;
    if (k.ear === 'round') { S.absellipse(s * (ix + k.ew * 0.45), h + k.eh * 0.45, k.ew * 0.32, k.eh * 0.4, 0, Math.PI * 2); }
    else { const a0 = [s * (ix + 0.07), h * 0.92], a1 = [s * (w - 0.08), h * (k.ob ?? 0.25) + 0.08], tip = [s * (k.tx * 0.93 + 0.01), h + k.eh * 0.72]; S.moveTo(...a0); S.lineTo(...tip); S.lineTo(...a1); S.closePath(); }
    const e = new THREE.Mesh(new THREE.ShapeGeometry(S, 4), m); e.position.z = FZ; head.add(e); }
}
function chibiBase(head, bodyM, { hy = 0.72, legs: L = 2 } = {}) {
  const g = new THREE.Group(); head.position.y = hy; g.add(head);
  g.add(mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.28, 7), bodyM, 0, 0.26, 0));
  for (const s of [-1, 1]) { g.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.13, 6), bodyM, s * 0.09, 0.065, 0.02)); const a = mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.16, 5), bodyM, s * 0.2, 0.28, 0.02); a.rotation.z = s * 0.6; g.add(a); }
  return g;
}
const CH_ = [];
CH_.push(['Mèo Bánh Mì', 'giòn rụm, hay cáu', () => {
  const crust = M({ map: T.crust }), crumb = M({ map: T.crumb }), k = { ear: 'tri', tx: 0.5, eh: 0.42, ix: 0.16 };
  const head = oneHead(k, crumb, crust); innerEar(head, k, M({ c: 0xd99a4e }));
  face(head, { z: FZ + 0.01, ex: 0.15, es: 0.045, my: -0.1 });
  const g = chibiBase(head, crust);
  for (const s of [-1, 1]) { const herb = mesh(new THREE.ConeGeometry(0.04, 0.14, 4), M({ c: 0x4f9a3a }), s * 0.05, 0.42, 0.12); herb.rotation.z = s * 0.5; g.add(herb); }
  g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.18, -0.18), V(0.05, 0.3, -0.36), V(0.12, 0.5, -0.36)]), 10, 0.04, 6), crust));
  return g; }]);
CH_.push(['Heo Bánh Bao', 'mềm, hiền, hơi khờ', () => {
  const bun = M({ map: T.bun, r: .9 }), k = { ear: 'tri', tx: 0.66, eh: 0.24, ix: 0.26, ob: 0.15, corner: 1 };
  const head = oneHead(k, bun, bun); innerEar(head, k, M({ c: 0xf2c9c9 }));
  const sn = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 12), M({ map: T.sausage }), 0, -0.1, FZ + 0.02); sn.rotation.x = Math.PI / 2; head.add(sn);
  for (const s of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(0.016, 6, 5), black, s * 0.03, -0.1, FZ + 0.05));
  face(head, { z: FZ + 0.01, ex: 0.18, es: 0.045, my: -0.2 }).children.filter(c => c.geometry.type === 'TubeGeometry').forEach(c => c.visible = false);
  const g = chibiBase(head, bun);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const p = mesh(new THREE.ConeGeometry(0.05, 0.12, 4), bun, Math.cos(a) * 0.05, 1.18, Math.sin(a) * 0.05); p.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); g.add(p); }
  g.add(mesh(new THREE.SphereGeometry(0.025, 8, 6), M({ c: 0xe0303a, flat: false }), 0, 1.24, 0));
  return g; }]);
CH_.push(['Chó Bánh Chưng', 'vuông vức, trung thành', () => {
  const leaf = M({ map: T.leaf }), rice = M({ c: 0xf4ecd6 }), str = M({ c: 0xd9c08a }), k = { ear: 'round', ew: 0.3, eh: 0.36, ix: 0.12, ob: 0.1, corner: 1.05, w: 0.52, h: 0.34 };
  const head = oneHead(k, leaf, leaf); innerEar(head, k, M({ c: 0x2f6a27 }));
  const pane = mesh(new THREE.PlaneGeometry(0.5, 0.36), rice, 0, -0.05, FZ); head.add(pane);
  for (const x of [-0.31, 0.31]) head.add(mesh(new THREE.BoxGeometry(0.035, 0.74, 0.48), str, x, -0.02, 0));
  face(head, { z: FZ + 0.01, ex: 0.11, es: 0.04, my: -0.09, blush: false });
  head.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), black, 0, -0.08, FZ + 0.02));
  const g = chibiBase(head, leaf); g.add(mesh(new THREE.BoxGeometry(0.35, 0.03, 0.03), str, 0, 0.3, 0.17));
  const t = mesh(new THREE.BoxGeometry(0.05, 0.16, 0.03), leaf, 0, 0.32, -0.2); t.rotation.x = -0.6; g.add(t);
  return g; }]);
CH_.push(['Rùa Dừa', 'chậm mà chắc', () => {
  const coco = M({ map: T.coco, r: .95 }), flesh = M({ map: T.flesh }), k = { ear: 'round', ew: 0.26, eh: 0.26, ix: 0.2, ob: 0.3 };
  const head = oneHead(k, flesh, coco); innerEar(head, k, M({ c: 0x8a5c34 }));
  face(head, { z: FZ + 0.01, ex: 0.15, es: 0.045, my: -0.1 });
  const g = chibiBase(head, flesh);
  const sh = mesh(new THREE.SphereGeometry(0.36, 9, 6, 0, Math.PI * 2, 0, Math.PI / 2), coco, 0, 0.26, -0.12); sh.rotation.x = -1.35; g.add(sh);
  return g; }]);
CH_.push(['Thỏ Thanh Long', 'điệu đà, hay giận', () => {
  const skin = M({ map: T.dragon }), seeds = M({ map: T.seeds }), green = M({ c: 0x7cc046 }), k = { ear: 'round', ew: 0.2, eh: 0.66, ix: 0.08, ob: 0.55, w: 0.46 };
  const head = oneHead(k, seeds, skin); innerEar(head, k, skin);
  face(head, { z: FZ + 0.01, ex: 0.14, es: 0.045, my: -0.1 });
  const g = chibiBase(head, skin);
  for (const s of [-1, 1]) for (const [y, z] of [[0.2, 0.12], [0.34, -0.1]]) { const sc = mesh(new THREE.ConeGeometry(0.04, 0.14, 4), skin, s * 0.2, y, z); sc.rotation.z = s * -1.2; g.add(sc); const tp = mesh(new THREE.ConeGeometry(0.02, 0.06, 4), green, s * 0.28, y + 0.03, z); tp.rotation.z = s * -1.2; g.add(tp); }
  return g; }]);
CH_.push(['Nhím Chôm Chôm', 'xù lông khi ngại', () => {
  const red = M({ map: T.ramb }), flesh = M({ c: 0xf7f2e6, r: .4 }), gtip = M({ c: 0x6fae3a }), k = { ear: 'round', ew: 0.3, eh: 0.3, ix: 0.14, ob: 0.35 };
  const head = oneHead(k, flesh, red); innerEar(head, k, M({ c: 0xe86a74 }));
  face(head, { z: FZ + 0.01, ex: 0.15, es: 0.045, my: -0.13, mouth: 'smile' });
  head.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), black, 0, -0.06, FZ + 0.02));
  for (let i = 0; i < 26; i++) { const a = -0.2 + (i / 25) * (Math.PI + 0.4); const sp = new THREE.Group(); sp.position.set(Math.cos(a) * 0.48, Math.sin(a) * 0.36 - 0.02, -0.12 - (i % 2) * 0.06); sp.rotation.z = a - Math.PI / 2; sp.rotation.x = -0.5; const hh = 0.12 + (i % 3) * 0.03; sp.add(mesh(new THREE.ConeGeometry(0.025, hh, 4), red, 0, hh / 2, 0)); const t = mesh(new THREE.ConeGeometry(0.012, 0.05, 4), gtip, 0.01, hh, 0); t.rotation.z = -0.8; sp.add(t); head.add(sp); }
  return chibiBase(head, red); }]);
// ---- scenes ----
const bgs = [0xf8ecd9, 0xf3eee6, 0xe6f0de, 0xf1e7dc, 0xf9e3ec, 0xf8e4e1];
const scenes = CH_.map(([name, sub, make], i) => {
  const s = new THREE.Scene(); s.background = new THREE.Color(bgs[i]);
  const sun = new THREE.DirectionalLight(0xfff3dc, 2.3); sun.position.set(2.5, 5, 4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.02; Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 }); s.add(sun);
  s.add(new THREE.HemisphereLight(0xfffaf0, 0xc9b89a, 1.25)); const fill = new THREE.DirectionalLight(0xffffff, 0.7); fill.position.set(-2, 1, 4); s.add(fill);
  const gnd = mesh(new THREE.CircleGeometry(1.2, 32), M({ c: new THREE.Color(bgs[i]).multiplyScalar(0.93), flat: false })); gnd.rotation.x = -Math.PI / 2; s.add(gnd);
  const c = make(); c.rotation.y = -0.38; s.add(c);
  const col = i % 2, row = Math.floor(i / 2); const lb = document.createElement('div'); lb.className = 'lb'; lb.style.left = col * CW + 'px'; lb.style.top = (TOP + row * CH + CH - 110) + 'px'; lb.innerHTML = `<b>${name}</b><span>${sub}</span>`; document.getElementById('stage').appendChild(lb);
  return s;
});
const cam = new THREE.PerspectiveCamera(26, CW / CH, 0.1, 50);
window.renderAt = () => {
  r.setScissor(0, 0, W, H); r.setViewport(0, 0, W, H); r.clear();
  scenes.forEach((s, i) => { const col = i % 2, row = Math.floor(i / 2); const x = col * CW, y = H - (TOP + row * CH) - CH; const inset = 14; r.setViewport(x + inset, y + inset, CW - 2 * inset, CH - 2 * inset); r.setScissor(x + inset, y + inset, CW - 2 * inset, CH - 2 * inset); cam.aspect = (CW - 2 * inset) / (CH - 2 * inset); cam.position.set(0.2, 1.0, 4.7); cam.lookAt(0, 0.5, 0); cam.updateProjectionMatrix(); r.render(s, cam); });
};
window.renderAt(); window.READY = true;
