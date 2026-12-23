class BatchBuilder {
  constructor(root, name = 'batch') {
    this.root = root; this.name = name; this.buckets = new Map(); this._cylCache = new Map();
  }
  add(mat, geom, matrix, opts = {}) {
    let g = geom.index ? geom.toNonIndexed() : geom.clone();
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    }
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      const cnt = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
    }
    if (matrix) g.applyMatrix4(matrix);
    const key = mat.uuid + '|' + (opts.cast === false ? '0' : '1') + '|' + (opts.recv === false ? '0' : '1');
    let b = this.buckets.get(key);
    if (!b) { b = { mat, geoms: [], cast: opts.cast !== false, recv: opts.recv !== false }; this.buckets.set(key, b); }
    b.geoms.push(g);
  }
  box(mat, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0, opts = {}) {
    this.add(mat, _unitBoxGeo, matYawLocal(x, y, z, w, h, d, ry, rx, rz), opts);
  }
  beam(mat, x1, y1, z1, x2, y2, z2, thick, opts = {}) {
    const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1, len = Math.hypot(dx, dy, dz);
    if (len < 0.005) return;
    const yaw = Math.atan2(dx, dz), rx = -Math.asin(clamp(dy / len, -1, 1));
    this.add(mat, _unitBoxGeo, matYawLocal((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, thick, thick, len, yaw, rx, 0), opts);
  }
  cyl(mat, x, y, z, rTop, rBot, h, seg = 8, ry = 0, rx = 0, rz = 0, opts = {}) {
    const key = rTop.toFixed(4) + '|' + rBot.toFixed(4) + '|' + h.toFixed(4) + '|' + seg;
    let geo = this._cylCache.get(key);
    if (!geo) { geo = new THREE.CylinderGeometry(rTop, rBot, h, seg); this._cylCache.set(key, geo); }
    this.add(mat, geo, matYawLocal(x, y, z, 1, 1, 1, ry, rx, rz), opts);
  }
  build() {
    for (const b of this.buckets.values()) {
      if (!b.geoms.length) continue;
      const merged = mergeGeometries(b.geoms, false);
      if (!merged) continue;
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, b.mat);
      mesh.castShadow = b.cast; mesh.receiveShadow = b.recv;
      mesh.name = this.name + '_' + b.mat.id;
      this.root.add(mesh);
    }
    this.buckets.clear();
  }
}

// 程序纹理材质集合（供精细细节批量合并使用）
const DM = {};

let lampGlowPoints = null;

function makeCutoutTexture(w, h, draw, repeatW = 1, repeatH = 1) {
  const tex = makeCanvasTexture(w, h, (g) => { g.clearRect(0, 0, w, h); draw(g); }, { srgb: true });
  tex.wrapS = repeatW ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatH ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  return tex;
}

function initDetailMaterials() {
  // 铁艺栏杆贴图（16 根竖杆 / 单位重复周期）
  const ironTex = makeCutoutTexture(256, 128, (g) => {
    g.fillStyle = '#263632';
    g.fillRect(0, 6, 256, 9); g.fillRect(0, 106, 256, 10); g.fillRect(0, 58, 256, 5);
    for (let i = 0; i < 16; i++) {
      const x = i * 16 + 5;
      g.fillRect(x, 12, 5, 100);
      g.beginPath(); g.moveTo(x - 1.5, 12); g.lineTo(x + 2.5, 2); g.lineTo(x + 6.5, 12); g.closePath(); g.fill();
    }
  });
  DM.ironRail = new THREE.MeshStandardMaterial({ map: ironTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.25 });
  DM.ironUvPeriod = 0.64;

  // 白色石栏 / 阳台栏板栏杆
  const stoneBalTex = makeCutoutTexture(256, 128, (g) => {
    g.fillStyle = '#ece6d8';
    g.fillRect(0, 0, 256, 18); g.fillRect(0, 108, 256, 20);
    for (let i = 0; i < 8; i++) {
      const x = i * 32 + 9;
      g.fillRect(x, 18, 14, 90); g.fillRect(x - 3, 42, 20, 8);
    }
  });
  DM.stoneBal = new THREE.MeshStandardMaterial({ map: stoneBalTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 });
  DM.stoneUvPeriod = 0.95;

  const balcTex = makeCutoutTexture(256, 128, (g) => {
    g.fillStyle = '#dcd6c8';
    g.fillRect(0, 0, 256, 14); g.fillRect(0, 112, 256, 16);
    g.fillStyle = '#b7b0a2';
    for (let i = 0; i < 24; i++) g.fillRect(i * 10.6 + 2, 14, 3.2, 98);
  });
  DM.balcRail = new THREE.MeshStandardMaterial({ map: balcTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 });
  DM.balcUvPeriod = 0.92;

  // 球场围网菱形网眼
  const fenceTex = makeCutoutTexture(64, 64, (g) => {
    g.strokeStyle = '#2d5a43'; g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64);
    g.moveTo(-32, 32); g.lineTo(32, 96); g.moveTo(32, -32); g.lineTo(96, 32);
    g.moveTo(32, -32); g.lineTo(-32, 32); g.moveTo(96, 32); g.lineTo(32, 96);
    g.stroke();
  }, 1, 1);
  DM.courtFence = new THREE.MeshStandardMaterial({ map: fenceTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85 });
  DM.courtUv = 0.24;

  // 球门球网
  const netTex = makeCutoutTexture(64, 64, (g) => {
    g.strokeStyle = '#f7f7f2'; g.lineWidth = 3;
    g.strokeRect(1.5, 1.5, 61, 61);
    g.beginPath(); g.moveTo(32, 0); g.lineTo(32, 64); g.moveTo(0, 32); g.lineTo(64, 32); g.stroke();
  }, 1, 1);
  DM.goalNet = new THREE.MeshStandardMaterial({ map: netTex, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9 });
  DM.goalNetUv = 0.13;

  // 羽毛球/网球网
  const tenTex = makeCutoutTexture(64, 64, (g) => {
    g.fillStyle = 'rgba(30,42,38,0.88)';
    for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 2.2, 64);
    for (let y = 0; y < 64; y += 8) g.fillRect(0, y, 64, 2.2);
    g.fillStyle = '#f5f3ea'; g.fillRect(0, 0, 64, 7);
  });
  DM.sportNet = new THREE.MeshStandardMaterial({ map: tenTex, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9 });
  DM.sportUv = 0.28;

  // 减速带黄黑条纹
  const bumpTex = makeCanvasTexture(128, 64, (g) => {
    g.fillStyle = '#e7b92e'; g.fillRect(0, 0, 128, 64);
    g.fillStyle = '#23282a';
    for (let i = -64; i < 192; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 16, 0); g.lineTo(i + 48, 64); g.lineTo(i + 32, 64); g.closePath(); g.fill(); }
  });
  DM.bump = new THREE.MeshStandardMaterial({ map: bumpTex, roughness: 0.85 });

  DM.whiteLine = new THREE.MeshBasicMaterial({ color: 0xf3efe2, toneMapped: false });
  DM.yellowLine = new THREE.MeshBasicMaterial({ color: 0xeac44c, toneMapped: false });
  DM.acBody = stdMat(0xe8e6df, 0.72, 0.1);
  DM.acDark = stdMat(0x3d4448, 0.6, 0.2);
  DM.railStone = stdMat(0xe9e2d3, 0.88);
  DM.brickWall = stdMat(0xa5513f, 0.92);
  DM.pierStone = stdMat(0xd8cdb8, 0.9);
  DM.wallCap = stdMat(0x6b7174, 0.85);
  DM.graniteDark = stdMat(0x4b4d4c, 0.65, 0.05);
  DM.graniteRed = stdMat(0x6b3b32, 0.62, 0.05);
  DM.steel = stdMat(0xb9c2c6, 0.32, 0.65);
  DM.woodDeck = stdMat(0x9f7448, 0.88);
  DM.woodDeck2 = stdMat(0x8c643d, 0.9);
  DM.woodDark = MAT.woodDark;
  DM.leafWillow = stdMat(0x6fa85e, 0.92, 0, { flatShading: true });
  DM.leafWillowDark = stdMat(0x5b944d, 0.94, 0, { flatShading: true });
  DM.waterJet = new THREE.MeshBasicMaterial({ color: 0xebf8ff, transparent: true, opacity: 0.82, depthWrite: false, toneMapped: false });
  DM.lampPool = new THREE.MeshBasicMaterial({
    map: makeCanvasTexture(128, 128, (g, W, H) => {
      const rg = g.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, W / 2);
      rg.addColorStop(0, 'rgba(255,214,130,.75)'); rg.addColorStop(0.45, 'rgba(255,192,100,.3)'); rg.addColorStop(1, 'rgba(255,180,90,0)');
      g.fillStyle = rg; g.fillRect(0, 0, W, H);
    }),
    transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  });
  DM.metalDark = MAT.metalDark; DM.stone = MAT.stone; DM.wood = MAT.wood;
  DM.bumpRed = stdMat(0xd63c32, 0.6);
  lampPoolMat = DM.lampPool;
}

function initDetailBatchers() {
  initDetailMaterials();
  for (const m of [DM.whiteLine, DM.yellowLine]) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
  B_CAMPUS = new BatchBuilder(exportRoot, 'campusDetail');
  B_EXT = new BatchBuilder(exteriorGroup, 'exteriorDetail');
}

// 斜面/水平竖板四顶点（用于栏杆、围网，支持两端不同高度）
function quadPanel(batch, mat, x1, y1, z1, x2, y2, z2, h, uvPeriod, opts = {}) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  if (len < 0.02) return;
  const g = new THREE.BufferGeometry();
  const u1 = len / uvPeriod;
  g.setAttribute('position', new THREE.Float32BufferAttribute([
    x1, y1, z1, x2, y2, z2, x2, y2 + h, z2,
    x1, y1, z1, x2, y2 + h, z2, x1, y1 + h, z1,
  ], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, u1, 0, u1, 1, 0, 0, u1, 1, 0, 1], 2));
  g.computeVertexNormals();
  batch.add(mat, g, null, opts);
}

function railWithPosts(batch, mat, postMat, x1, y1, z1, x2, y2, z2, h, uvPeriod, postSpacing = 0.9, postW = 0.035) {
  quadPanel(batch, mat, x1, y1, z1, x2, y2, z2, h, uvPeriod, { cast: false });
  batch.beam(postMat, x1, y1 + h, z1, x2, y2 + h, z2, postW * 1.5);
  const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / postSpacing));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    batch.box(postMat, lerp(x1, x2, t), lerp(y1, y2, t) + h / 2, lerp(z1, z2, t), postW, h, postW);
  }
}

// 将建筑局部坐标 (lx,lz) 转成沙盒原坐标（供碰撞和细节定位）
function localToS(gx, gz, gry, lx, lz) {
  const c = Math.cos(gry), s = Math.sin(gry);
  return [gx + lx * c + lz * s, gz - lx * s + lz * c];
}

/* ---------- 碰撞体注册（参数均为沙盒原坐标） ---------- */
function addObbS(x, z, w, d, ry = 0, y0 = 0, h = 20, tag = '') {
  extraObbs.push({ x, z, w, d, ry, y0, h, tag });
}

function addCylS(x, z, r, y0 = 0, h = 20, tag = '') {
  extraCircles.push({ x, z, r, y0, h, tag });
}

// 旋转矩形内的局部坐标（沙盒单位）
function toLocalS(x, z, r) {
  const dx = x - r.x, dz = z - r.z, c = Math.cos(r.ry || 0), s = Math.sin(r.ry || 0);
  return [dx * c - dz * s, dx * s + dz * c];
}

function inRectS(x, z, r, pad = 0) {
  const [lx, lz] = toLocalS(x, z, r);
  return Math.abs(lx) <= r.w / 2 + pad && Math.abs(lz) <= r.d / 2 + pad;
}

/* ---------- 碰撞世界与高度场 ---------- */
const CELL_M = 14;

const obbWorld = [], cirWorld = [];

const obbGrid = new Map(), cirGrid = new Map();

let roadSegs = [], roadGrid = new Map();

const GRID_R = 0.36;

function gKey(ix, iz) { return (ix + 4096) * 8192 + (iz + 4096); }

function gridInsert(map, obj, minX, minZ, maxX, maxZ) {
  const ix0 = Math.floor(minX / CELL_M), ix1 = Math.floor(maxX / CELL_M);
  const iz0 = Math.floor(minZ / CELL_M), iz1 = Math.floor(maxZ / CELL_M);
  for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) {
    const k = gKey(ix, iz);
    let arr = map.get(k);
    if (!arr) { arr = []; map.set(k, arr); }
    arr.push(obj);
  }
}

function buildCollisionWorld() {
  obbWorld.length = 0; cirWorld.length = 0;
  obbGrid.clear(); cirGrid.clear(); roadGrid.clear();
  scene.updateMatrixWorld(true);

  const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scl = new THREE.Vector3(), dir = new THREE.Vector3();
  for (const item of autoBlocks) {
    const m = item.mesh || item;
    m.updateWorldMatrix(true, false);
    m.matrixWorld.decompose(pos, quat, scl);
    const gp = m.geometry.parameters || { width: 1, height: 1, depth: 1 };
    const w = gp.width * scl.x, h = gp.height * scl.y, d = gp.depth * scl.z;
    if (h < 1.3) continue;
    dir.set(1, 0, 0).applyQuaternion(quat);
    const ry = Math.atan2(-dir.z, dir.x);
    const ob = { cx: pos.x, cz: pos.z, hw: w / 2, hd: d / 2, cos: Math.cos(ry), sin: Math.sin(ry), yMin: pos.y - h / 2, yMax: pos.y + h / 2 };
    obbWorld.push(ob);
    const ex = Math.abs(ob.cos) * ob.hw + Math.abs(ob.sin) * ob.hd + 0.5;
    const ez = Math.abs(ob.sin) * ob.hw + Math.abs(ob.cos) * ob.hd + 0.5;
    gridInsert(obbGrid, ob, ob.cx - ex, ob.cz - ez, ob.cx + ex, ob.cz + ez);
  }
  for (const b of extraObbs) {
    const cx = b.x * WORLD_S, cz = b.z * WORLD_S, hw = b.w * WORLD_S / 2, hd = b.d * WORLD_S / 2;
    const ob = { cx, cz, hw, hd, cos: Math.cos(b.ry), sin: Math.sin(b.ry), yMin: b.y0 * WORLD_S, yMax: (b.y0 + b.h) * WORLD_S };
    obbWorld.push(ob);
    const ex = Math.abs(ob.cos) * ob.hw + Math.abs(ob.sin) * ob.hd + 0.5;
    const ez = Math.abs(ob.sin) * ob.hw + Math.abs(ob.cos) * ob.hd + 0.5;
    gridInsert(obbGrid, ob, ob.cx - ex, ob.cz - ez, ob.cx + ex, ob.cz + ez);
  }
  for (const c of extraCircles) {
    const co = { cx: c.x * WORLD_S, cz: c.z * WORLD_S, r: c.r * WORLD_S, yMin: c.y0 * WORLD_S, yMax: (c.y0 + c.h) * WORLD_S };
    cirWorld.push(co);
    gridInsert(cirGrid, co, co.cx - co.r - 0.5, co.cz - co.r - 0.5, co.cx + co.r + 0.5, co.cz + co.r + 0.5);
  }

  // 道路线段胶囊（用于地面高度判断）
  roadSegs = [];
  for (let i = 0; i < ROAD_SAMPLES.length - 1; i++) {
    const a = ROAD_SAMPLES[i], b = ROAD_SAMPLES[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
    if (l2 < 1e-6 || l2 > 36 || Math.abs(a.w - b.w) > 0.01 || a.id !== b.id) continue;
    const seg = {
      x1: a.x * WORLD_S, z1: a.z * WORLD_S, x2: b.x * WORLD_S, z2: b.z * WORLD_S,
      hw: a.w * WORLD_S / 2, y: a.y * WORLD_S + 0.012,
    };
    roadSegs.push(seg);
    const pad = seg.hw + 1;
    gridInsert(roadGrid, seg, Math.min(seg.x1, seg.x2) - pad, Math.min(seg.z1, seg.z2) - pad, Math.max(seg.x1, seg.x2) + pad, Math.max(seg.z1, seg.z2) + pad);
  }
}

function queryCells(map, x, z, fn) {
  const ix = Math.floor(x / CELL_M), iz = Math.floor(z / CELL_M);
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const arr = map.get(gKey(ix + dx, iz + dz));
    if (arr) for (let i = 0; i < arr.length; i++) fn(arr[i]);
  }
}

function resolvePointBox(px, pz, ob, r) {
  const dx = px - ob.cx, dz = pz - ob.cz;
  const lx = dx * ob.cos - dz * ob.sin, lz = dx * ob.sin + dz * ob.cos;
  const qx = clamp(lx, -ob.hw, ob.hw), qz = clamp(lz, -ob.hd, ob.hd);
  let ox = 0, oz = 0;
  if (qx === lx && qz === lz) {
    const pL = lx + ob.hw, pR = ob.hw - lx, pT = lz + ob.hd, pB = ob.hd - lz;
    const m = Math.min(pL, pR, pT, pB);
    if (m === pL) ox = -(pL + r); else if (m === pR) ox = pR + r; else if (m === pT) oz = -(pT + r); else oz = pB + r;
  } else {
    const ddx = lx - qx, ddz = lz - qz, d2 = ddx * ddx + ddz * ddz;
    if (d2 >= r * r) return null;
    const d = Math.sqrt(d2) || 1e-5;
    const push = r - d;
    ox = ddx / d * push; oz = ddz / d * push;
  }
  return [ox * ob.cos + oz * ob.sin, -ox * ob.sin + oz * ob.cos];
}

function resolveWaterMeters(px, pz, radiusM) {
  const sx = px / WORLD_S, sz = pz / WORLD_S;
  let x = sx, z = sz;
  const margin = radiusM / WORLD_S + 0.12;
  for (const poly of [LAKE_PTS, POND_PTS]) {
    if (!pointInPoly(x, z, poly)) continue;
    let onDeck = false;
    for (const dr of deckRects) if (inRectS(x, z, dr, 0.15)) { onDeck = true; break; }
    if (onDeck) continue;
    let best = Infinity, qx = 0, qz = 0;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const ax = poly[j][0], az = poly[j][1], bx = poly[i][0], bz = poly[i][1];
      const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1;
      const t = clamp(((x - ax) * vx + (z - az) * vz) / l2, 0, 1);
      const cx = ax + vx * t, cz = az + vz * t, d2 = (x - cx) * (x - cx) + (z - cz) * (z - cz);
      if (d2 < best) { best = d2; qx = cx; qz = cz; }
    }
    const dx = qx - x, dz = qz - z, dl = Math.hypot(dx, dz);
    if (dl > 1e-5) { x = qx + dx / dl * margin; z = qz + dz / dl * margin; }
    else { x = qx; z = qz; }
  }
  return [x * WORLD_S, z * WORLD_S];
}

function resolveCollisions(px, pz, py, radius = GRID_R) {
  let x = px, z = pz;
  for (let pass = 0; pass < 3; pass++) {
    queryCells(obbGrid, x, z, (ob) => {
      if (py + 0.3 > ob.yMax || py + 1.62 < ob.yMin) return;
      if (Math.abs(x - ob.cx) > ob.hw + ob.hd + radius + 1 || Math.abs(z - ob.cz) > ob.hw + ob.hd + radius + 1) return;
      const push = resolvePointBox(x, z, ob, radius);
      if (push) { x += push[0]; z += push[1]; }
    });
    queryCells(cirGrid, x, z, (ci) => {
      if (py + 0.3 > ci.yMax || py + 1.62 < ci.yMin) return;
      const dx = x - ci.cx, dz = z - ci.cz, rrSum = radius + ci.r, d2 = dx * dx + dz * dz;
      if (d2 >= rrSum * rrSum) return;
      const d = Math.sqrt(d2) || 1e-5, push = rrSum - d;
      x += dx / d * push; z += dz / d * push;
    });
  }
  const [wx, wz] = resolveWaterMeters(x, z, radius);
  x = wx; z = wz;
  // 外围世界边界（沙盒原坐标 ±112 / ±76）
  x = clamp(x, -112 * WORLD_S, 112 * WORLD_S);
  z = clamp(z, -76 * WORLD_S, 76 * WORLD_S);
  return [x, z];
}

function isBlockedAt(px, pz, py, radius = 0.4) {
  let blocked = false;
  queryCells(obbGrid, px, pz, (ob) => {
    if (blocked || py + 0.3 > ob.yMax || py + 1.62 < ob.yMin) return;
    if (resolvePointBox(px, pz, ob, radius)) blocked = true;
  });
  if (blocked) return true;
  queryCells(cirGrid, px, pz, (ci) => {
    if (blocked || py + 0.3 > ci.yMax || py + 1.62 < ci.yMin) return;
    const dx = px - ci.cx, dz = pz - ci.cz, rrSum = radius + ci.r;
    if (dx * dx + dz * dz < rrSum * rrSum) blocked = true;
  });
  if (blocked) return true;
  const sx = px / WORLD_S, sz = pz / WORLD_S;
  for (const poly of [LAKE_PTS, POND_PTS]) {
    if (pointInPoly(sx, sz, poly)) {
      let onDeck = false;
      for (const dr of deckRects) if (inRectS(sx, sz, dr, -0.06)) { onDeck = true; break; }
      if (!onDeck) return true;
    }
  }
  return false;
}

function findSafeSpawnS(sx, sz) {
  if (!isBlockedAt(sx * WORLD_S, sz * WORLD_S, groundHeightAt(sx * WORLD_S, sz * WORLD_S), 0.42)) return [sx, sz];
  for (let r = 1.2; r <= 28; r += 1.2) {
    for (let k = 0; k < 24; k++) {
      const a = k * Math.PI * 2 / 24;
      const x = sx + Math.cos(a) * r, z = sz + Math.sin(a) * r;
      if (!isBlockedAt(x * WORLD_S, z * WORLD_S, groundHeightAt(x * WORLD_S, z * WORLD_S), 0.42)) return [x, z];
    }
  }
  return [sx, sz];
}

