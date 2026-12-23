function shapeFromXZ(points, smooth = false) {
  let pts = points;
  if (smooth) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'centripetal');
    pts = curve.getPoints(120).map(v => [v.x, v.z]);
  }
  return new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1])));
}

/* ---------- 立面（窗格）程序贴图 ---------- */
const FACADE_STYLES = {
  whiteBlue: { wall: '#ece9e0', wall2: '#dcd8cd', trim: '#c8c3b7', glass: '#3e6e87', glassHi: '#82b3c7', frame: '#d6d1c4', plinth: '#b7b1a3', type: 'punched', pilaster: true },
  lab:       { wall: '#e5e9e6', wall2: '#d4dad7', trim: '#bfc6c3', glass: '#3d718b', glassHi: '#87b7c8', frame: '#ccd2cf', plinth: '#aeb4b0', type: 'punched' },
  cream:     { wall: '#f0e8d8', wall2: '#e2d7c2', trim: '#cdc0a6', glass: '#456e82', glassHi: '#8db5c2', frame: '#e9dfcb', plinth: '#bfb49c', type: 'punched', pilaster: true },
  stone:     { wall: '#d8cebb', wall2: '#c7bba5', trim: '#b3a68d', glass: '#456c7c', glassHi: '#82a8b4', frame: '#c5b8a0', plinth: '#a79c86', type: 'punched' },
  dorm:      { wall: '#efe6d5', wall2: '#e1d5c1', trim: '#d0c4ae', glass: '#3c6a7e', glassHi: '#80afbf', frame: '#f4eee2', plinth: '#b8ad97', type: 'dorm', accent: '#c76342' },
  redBrick:  { wall: '#b45a42', wall2: '#9e4833', trim: '#e7d6bf', glass: '#385460', glassHi: '#76949e', frame: '#e9dac4', plinth: '#a79c8a', type: 'brick' },
  library:   { wall: '#b65a41', wall2: '#a04731', trim: '#ecd9c0', glass: '#355563', glassHi: '#75959f', frame: '#eddcc5', plinth: '#b4a895', type: 'brick', pilaster: true },
  glass:     { wall: '#e7eceb', wall2: '#dfe6e4', trim: '#f2f3ef', glass: '#377391', glassHi: '#98c5d3', frame: '#eff2ee', plinth: '#b6bebc', type: 'curtain' },
};

const facadeCache = new Map();

const windowMats = [];

function getFacadeMat(style, cols, rows) {
  cols = clamp(Math.round(cols), 2, 12);
  rows = clamp(Math.round(rows), 1, 6);
  const key = style + '|' + cols + '|' + rows;
  if (facadeCache.has(key)) return facadeCache.get(key);
  const S = FACADE_STYLES[style] || FACADE_STYLES.whiteBlue;
  const W = 384, H = 384;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const e = document.createElement('canvas'); e.width = W; e.height = H;
  const eg = e.getContext('2d');
  eg.fillStyle = '#000'; eg.fillRect(0, 0, W, H);

  const lg = g.createLinearGradient(0, 0, 0, H);
  lg.addColorStop(0, S.wall); lg.addColorStop(1, S.wall2 || S.wall);
  g.fillStyle = lg; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) {
    const x = hash2(i + 11, cols * 5 + rows) * W;
    g.fillStyle = `rgba(255,255,255,${0.018 + hash2(i + 80, rows) * 0.025})`;
    g.fillRect(x, 0, 2 + hash2(i, 7) * 5, H);
  }
  if (S.type === 'brick') {
    g.strokeStyle = 'rgba(255,232,208,.12)'; g.lineWidth = 1;
    for (let y = 0; y < H; y += 11) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  }
  const topPad = H * 0.055, botPad = H * 0.105, sidePad = W * 0.045;
  g.fillStyle = S.trim; g.fillRect(0, 0, W, H * 0.032);
  g.fillStyle = S.plinth; g.fillRect(0, H - botPad, W, botPad);
  g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, H - botPad, W, 3);
  const cw = (W - 2 * sidePad) / cols, ch = (H - topPad - botPad) / rows;
  if (S.pilaster || S.type === 'dorm') {
    for (let ci = 0; ci <= cols; ci++) {
      g.fillStyle = S.type === 'dorm' ? S.accent : 'rgba(255,255,255,.25)';
      g.fillRect(sidePad + ci * cw - (S.type === 'dorm' ? 3 : 2.5), S.type === 'dorm' ? 0 : topPad, S.type === 'dorm' ? 6 : 5, S.type === 'dorm' ? H - botPad : H - botPad - topPad);
    }
  }
  if (S.type === 'dorm') {
    const aw = W * 0.028;
    g.fillStyle = S.accent; g.fillRect(0, 0, aw, H - botPad); g.fillRect(W - aw, 0, aw, H - botPad);
  }
  for (let r = 0; r < rows; r++) {
    if (S.type !== 'curtain') {
      g.fillStyle = S.type === 'dorm' ? 'rgba(255,250,240,.9)' : 'rgba(25,35,40,.085)';
      g.fillRect(sidePad, topPad + r * ch + ch - 2, W - 2 * sidePad, S.type === 'dorm' ? 3 : 2);
    }
    for (let ci = 0; ci < cols; ci++) {
      const x0 = sidePad + ci * cw, y0 = topPad + r * ch;
      let wx, wy, ww, wh, fw = S.type === 'curtain' ? 3 : 4;
      if (S.type === 'curtain') { wx = x0 + cw * 0.06; wy = y0 + ch * 0.16; ww = cw * 0.88; wh = ch * 0.68; }
      else if (S.type === 'dorm') { ww = cw * 0.56; wh = ch * 0.5; wx = x0 + (cw - ww) / 2; wy = y0 + ch * 0.25; }
      else if (S.type === 'brick') { ww = cw * 0.46; wh = ch * 0.6; wx = x0 + (cw - ww) / 2; wy = y0 + ch * 0.2; }
      else { ww = cw * 0.62; wh = ch * 0.54; wx = x0 + (cw - ww) / 2; wy = y0 + ch * 0.23; }
      if (S.type !== 'curtain') { g.fillStyle = S.frame; g.fillRect(wx - fw, wy - fw, ww + fw * 2, wh + fw * 2); }
      const gg = g.createLinearGradient(0, wy, 0, wy + wh);
      gg.addColorStop(0, S.glassHi || S.glass); gg.addColorStop(0.42, S.glass); gg.addColorStop(1, S.glass);
      g.fillStyle = gg; g.fillRect(wx, wy, ww, wh);
      g.fillStyle = S.type === 'curtain' ? S.frame : 'rgba(235,242,240,.55)';
      g.fillRect(wx + ww * 0.5 - Math.max(1, fw * 0.35), wy, Math.max(1.5, fw * 0.7), wh);
      if (S.type !== 'curtain' && wh > 22) g.fillRect(wx, wy + wh * 0.48, ww, 1.5);
      if (S.type === 'brick') { g.fillStyle = S.trim; g.fillRect(wx - fw - 2, wy + wh + fw, ww + fw * 2 + 4, 3); }
      const lh = hash2(r * 17 + 3 + style.length * 5, ci * 23 + 7 + cols * 11);
      const litProb = S.type === 'dorm' ? 0.52 : S.type === 'curtain' ? 0.42 : 0.48;
      if (lh < litProb) {
        const cool = lh < litProb * 0.15;
        eg.fillStyle = cool ? 'rgba(192,226,255,0.92)' : 'rgba(255,204,124,0.96)';
        eg.fillRect(wx + 1.5, wy + 1.5, ww - 3, wh - 3);
        eg.fillStyle = 'rgba(18,22,28,.6)';
        eg.fillRect(wx + ww * 0.5 - 1.5, wy, 3, wh);
        if (S.type === 'curtain') eg.fillRect(wx, wy + wh * 0.5 - 1.5, ww, 3);
      }
    }
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = MAX_ANISO;
  const emap = new THREE.CanvasTexture(e); emap.colorSpace = THREE.SRGBColorSpace; emap.anisotropy = MAX_ANISO;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.84, metalness: 0.02, emissive: 0xffffff, emissiveMap: emap, emissiveIntensity: 0 });
  mat.userData.facade = true;
  windowMats.push(mat);
  facadeCache.set(key, mat);
  return mat;
}

function colsFor(len) { return clamp(Math.round(len / 1.55), 2, 12); }

function rowsFor(h) { return clamp(Math.round(h / 1.3), 1, 6); }

/* ---------- 屋顶几何 ---------- */
function buildGable(w, d, rh) { // ridge along X
  const hw = w / 2, hd = d / 2;
  const p = new Float32Array([
    -hw, 0, hd,   hw, 0, hd,   hw, rh, 0,
    -hw, 0, hd,   hw, rh, 0,  -hw, rh, 0,
     hw, 0, -hd, -hw, 0, -hd, -hw, rh, 0,
     hw, 0, -hd, -hw, rh, 0,   hw, rh, 0,
     hw, 0, hd,   hw, 0, -hd,  hw, rh, 0,
    -hw, 0, -hd, -hw, 0, hd,  -hw, rh, 0,
  ]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}

function makeGableGeometry(w, d, rh, axis = 'x') {
  if (axis === 'z') { const g = buildGable(d, w, rh); g.rotateY(Math.PI / 2); return g; }
  return buildGable(w, d, rh);
}

function makeBarrelGeometry(w, d, rh, axis = 'x', seg = 14) {
  const hw = w / 2, hd = d / 2;
  const pos = [];
  const ring = [];
  for (let i = 0; i <= seg; i++) {
    const a = -Math.PI / 2 + Math.PI * i / seg;
    ring.push([hd * Math.sin(a), rh * Math.cos(a)]);
  }
  for (let i = 0; i < seg; i++) {
    const [z0, y0] = ring[i], [z1, y1] = ring[i + 1];
    pos.push(-hw, y0, z0,  -hw, y1, z1,   hw, y1, z1);
    pos.push(-hw, y0, z0,   hw, y1, z1,   hw, y0, z0);
  }
  for (const sx of [-hw, hw]) {
    for (let i = 0; i < seg; i++) {
      const [z0, y0] = ring[i], [z1, y1] = ring[i + 1];
      pos.push(sx, 0, 0, sx, y0, z0, sx, y1, z1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  if (axis === 'z') g.rotateY(Math.PI / 2);
  return g;
}

/* ---------- 地面 / 道路贴图 ---------- */
const TEX = {};

function buildGroundTextures() {
  TEX.grass = makeCanvasTexture(512, 512, (g, W, H) => {
    g.fillStyle = '#82ab73'; g.fillRect(0, 0, W, H);
    const cols = ['#6f9a63', '#8eb57d', '#79a46b', '#9fc08c', '#6a9560'];
    for (let i = 0; i < 900; i++) {
      const x = hash2(i, 3) * W, y = hash2(i, 17) * H, r = 6 + hash2(i, 29) * 26;
      g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.12 + hash2(i, 41) * 0.14;
      g.beginPath(); g.ellipse(x, y, r, r * 0.6, hash2(i, 5) * 3.14, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;
  }, { repeat: true });
  TEX.grass.repeat.set(1 / 25, 1 / 25);

  TEX.asphalt = makeCanvasTexture(128, 256, (g, W, H) => {
    g.fillStyle = '#59646a'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 700; i++) {
      g.fillStyle = `rgba(${hash2(i, 2) > 0.5 ? 255 : 0},${hash2(i, 2) > 0.5 ? 255 : 0},${hash2(i, 2) > 0.5 ? 255 : 0},${0.025 + hash2(i, 8) * 0.04})`;
      g.fillRect(hash2(i, 4) * W, hash2(i, 11) * H, 2, 2);
    }
    g.fillStyle = 'rgba(238,230,210,.55)';
    g.fillRect(W * 0.065, 0, 3, H); g.fillRect(W * 0.935 - 3, 0, 3, H);
    g.fillStyle = 'rgba(244,232,196,.86)';
    for (let y = 12; y < H; y += 74) g.fillRect(W / 2 - 3, y, 6, 42);
  }, { repeatY: true });

  TEX.campusRoad = makeCanvasTexture(128, 128, (g, W, H) => {
    g.fillStyle = '#d3ccbb'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 180; i++) { g.fillStyle = `rgba(90,80,60,${0.03 + hash2(i, 21) * 0.04})`; g.fillRect(hash2(i, 7) * W, hash2(i, 15) * H, 2, 2); }
    g.fillStyle = 'rgba(160,150,130,.6)'; g.fillRect(0, 0, 4, H); g.fillRect(W - 4, 0, 4, H);
    g.strokeStyle = 'rgba(150,140,120,.28)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(0, H * 0.5); g.lineTo(W, H * 0.5); g.stroke();
  }, { repeatY: true });

  TEX.path = makeCanvasTexture(128, 128, (g, W, H) => {
    g.fillStyle = '#e5ddcb'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(160,148,126,.45)'; g.lineWidth = 2;
    for (let x = 0; x < W; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y < H; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.18)';
    for (let i = 0; i < 80; i++) g.fillRect(hash2(i, 3) * W, hash2(i, 9) * H, 3, 2);
  }, { repeatY: true });

  TEX.plaza = makeCanvasTexture(256, 256, (g, W, H) => {
    g.fillStyle = '#dcd3c0'; g.fillRect(0, 0, W, H);
    const n = 4, s = W / n;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      g.fillStyle = (r + c) % 2 ? '#e3dac7' : '#d5ccb8';
      g.fillRect(c * s + 2, r * s + 2, s - 4, s - 4);
      g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(c * s + 4, r * s + 4, s - 8, 4);
    }
    g.strokeStyle = 'rgba(150,136,112,.55)'; g.lineWidth = 3;
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, H); g.stroke();
      g.beginPath(); g.moveTo(0, i * s); g.lineTo(W, i * s); g.stroke();
    }
  }, { repeat: true });

  TEX.lawn = makeCanvasTexture(256, 256, (g, W, H) => {
    const n = 8, s = W / n;
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#72aa68' : '#65a05e'; g.fillRect(i * s, 0, s, H); }
    for (let i = 0; i < 280; i++) { g.fillStyle = `rgba(${hash2(i, 4) > .5 ? '255,255,255' : '20,50,20'},${0.025 + hash2(i, 6) * 0.04})`; g.fillRect(hash2(i, 2) * W, hash2(i, 12) * H, 3, 2); }
  }, { repeat: true });

  TEX.concrete = makeCanvasTexture(256, 256, (g, W, H) => {
    g.fillStyle = '#cbd2d0'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(50,60,65,${0.02 + hash2(i, 5) * 0.035})`; g.fillRect(hash2(i, 3) * W, hash2(i, 13) * H, 3, 2); }
    g.strokeStyle = 'rgba(120,130,130,.45)'; g.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * W / 4, 0); g.lineTo(i * W / 4, H); g.stroke(); g.beginPath(); g.moveTo(0, i * H / 4); g.lineTo(W, i * H / 4); g.stroke(); }
  }, { repeat: true });
}

const ROAD_SAMPLES = [];

let ROAD_ID_SEQ = 0;

function addRibbon(pts, width, material, opts = {}) {
  const roadId = ++ROAD_ID_SEQ;
  const y = opts.y ?? 0.06;
  const vScale = opts.vScale ?? 6;
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal');
  curve.arcLengthDivisions = 500;
  const len = curve.getLength();
  const N = Math.max(14, Math.ceil(len / 1.15));
  const positions = [], uvs = [], indices = [];
  let dist = 0, prev = null;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const p = curve.getPointAt(t), tan = curve.getTangentAt(t);
    let nx = -tan.z, nz = tan.x; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
    if (i > 0 && prev) dist += p.distanceTo(prev);
    prev = p.clone();
    const ox = nx * width / 2, oz = nz * width / 2;
    positions.push(p.x + ox, y, p.z + oz, p.x - ox, y, p.z - oz);
    uvs.push(0, dist / vScale, 1, dist / vScale);
    ROAD_SAMPLES.push({ x: p.x, z: p.z, w: width, y, id: roadId });
  }
  for (let i = 0; i < N; i++) { const a = i * 2; indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  mesh.name = opts.name || 'road';
  exportRoot.add(mesh);
  if (opts.name) roadCurves[opts.name] = { curve, width, len };
  return mesh;
}

const roadCurves = {};

function addGroundPlane(x, z, w, d, tex, opts = {}) {
  const grp = new THREE.Group();
  grp.position.set(x, opts.y ?? 0.045, z);
  if (opts.ry) grp.rotation.y = opts.ry;
  const t = tex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true;
  const tile = opts.tile || 4;
  t.repeat.set(w / tile, d / tile);
  const mat = new THREE.MeshStandardMaterial({ map: t, roughness: opts.roughness ?? 0.95, metalness: 0, color: opts.tint ?? 0xffffff, transparent: !!opts.transparent, opacity: opts.opacity ?? 1, depthWrite: opts.depthWrite ?? true });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  grp.add(mesh);
  groundRects.push({ x, z, w, d, ry: opts.ry || 0, y: opts.y ?? 0.045 });
  exportRoot.add(grp);
  return grp;
}

function addSpecialPlane(x, z, w, d, tex, opts = {}) {
  const grp = new THREE.Group();
  grp.position.set(x, opts.y ?? 0.07, z);
  if (opts.ry) grp.rotation.y = opts.ry;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: opts.roughness ?? 0.9, metalness: 0, transparent: !!opts.transparent, opacity: opts.opacity ?? 1, depthWrite: opts.depthWrite ?? true, side: opts.side ?? THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  grp.add(mesh); exportRoot.add(grp);
  return grp;
}

function addGroundText(text, x, z, ry, width, opts = {}) {
  const h = width * 0.26;
  const tex = makeTextCanvas(text, { w: 1024, h: 256, font: opts.font || '800 150px "Noto Serif SC","STKaiti","KaiTi",serif', color: opts.color || '#ead27c' });
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, opacity: opts.opacity ?? 0.92 });
  const grp = new THREE.Group(); grp.position.set(x, opts.y ?? 0.086, z); grp.rotation.y = ry;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, h), mat);
  mesh.rotation.x = -Math.PI / 2;
  grp.add(mesh); exportRoot.add(grp); groundTexts.push(grp);
  return grp;
}

/* =========================================================
   建筑 / 地面 / 水体 / 植被 等场景搭建工具
   ========================================================= */
const dsCache = new WeakMap();

function toDoubleSide(mat) {
  if (mat.side === THREE.DoubleSide) return mat;
  if (dsCache.has(mat)) return dsCache.get(mat);
  const m = mat.clone(); m.side = THREE.DoubleSide; dsCache.set(mat, m); return m;
}

