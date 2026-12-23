function buildGround() {
  buildGroundTextures();

  // ---- 底座（建筑模型台） ----
  const plinthShape = roundedRectShapeXZ(0, 0, 158, 96, 9.5);
  const plinth = new THREE.Mesh(extrudeXZ(plinthShape, 3.2), [stdMat(0xe9e2d2, 0.9), stdMat(0xd5ccb7, 0.95)]);
  plinth.position.y = -0.55; plinth.castShadow = true; plinth.receiveShadow = true; plinth.name = 'plinth'; exportRoot.add(plinth);

  const terrainShape = roundedRectShapeXZ(0, 0, 152, 90, 7.5);
  const terrainTopMat = new THREE.MeshStandardMaterial({ map: TEX.grass, roughness: 0.97, metalness: 0 });
  const terrain = new THREE.Mesh(extrudeXZ(terrainShape, 0.56), [terrainTopMat, stdMat(0x627a50, 0.98)]);
  terrain.receiveShadow = true; terrain.castShadow = true; terrain.name = 'terrain'; exportRoot.add(terrain);

  // 底座烫金牌匾
  const plateTex = makeCanvasTexture(1024, 128, (g, W, H) => {
    g.fillStyle = '#132c30'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#c7a35a'; g.lineWidth = 4; g.strokeRect(8, 8, W - 16, H - 16);
    g.fillStyle = '#d8b56b'; g.font = '700 54px "Noto Serif SC","Songti SC",serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
    g.fillText('江西飞行学院 · 南昌（卧龙）校区', 36, H / 2 + 2);
    g.font = '600 24px "Noto Sans SC",sans-serif'; g.textAlign = 'right'; g.fillStyle = 'rgba(216,181,107,.85)';
    g.fillText('3D CAMPUS MODEL · 概念级沙盘', W - 36, H / 2 + 3);
  });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(31, 3.875), new THREE.MeshBasicMaterial({ map: plateTex, toneMapped: false }));
  plate.position.set(0, -2.16, 48.03); plate.name = 'nameplate'; exportRoot.add(plate);

  // ---- 草坪与广场 ----
  addGroundPlane(-3.1, 20.6, 8.6, 10.2, TEX.lawn, { tile: 5.5, y: 0.045 });
  addGroundPlane(3.5, 13.0, 18.4, 4.8, TEX.plaza, { tile: 4.2, y: 0.048 });
  addGroundPlane(-11.0, 28.3, 11.6, 4.8, TEX.plaza, { tile: 3.4, y: 0.048 });
  addGroundPlane(-21.45, 25.16, 22.5, 7.4, TEX.plaza, { tile: 4.0, y: 0.046, ry: -0.22 });
  addGroundPlane(49.5, 5.8, 15.4, 6.8, TEX.plaza, { tile: 4.0, y: 0.046, ry: 0.05 });
  addGroundPlane(63.6, 25.3, 7.2, 4.6, TEX.plaza, { tile: 3.2, y: 0.046, ry: 0.28 });
  addCirclePlane(-26.0, -5.6, 7.6, TEX.plaza, { tile: 3.4, y: 0.044 });
  addGroundPlane(64.6, -22.6, 5.8, 8.0, TEX.concrete, { tile: 3.2, y: 0.044 });
  addGroundPlane(60.2, 5.6, 6.4, 7.4, TEX.concrete, { tile: 3.2, y: 0.044 });
  addGroundPlane(48.0, 24.6, 4.6, 2.8, TEX.lawn, { tile: 4, y: 0.04, ry: -0.1 });
  addGroundPlane(38.0, 4.0, 3.0, 12.5, TEX.lawn, { tile: 4, y: 0.039, ry: 0.06 });
  addGroundPlane(-47.0, 18.8, 14.0, 1.6, TEX.lawn, { tile: 4, y: 0.04 });
  // 校园内几块小草坪
  addGroundPlane(-58.0, -12.1, 5.0, 2.4, TEX.lawn, { tile: 4, y: 0.04 });
  addGroundPlane(26.5, -8.7, 5.0, 2.6, TEX.lawn, { tile: 4, y: 0.04, ry: 0.6 });
  addGroundPlane(-41.5, 9.6, 3.4, 8.2, TEX.lawn, { tile: 4, y: 0.04 });

  // ---- 道路 ----
  const asphaltMat = new THREE.MeshStandardMaterial({ map: TEX.asphalt, roughness: 0.93, metalness: 0.02 });
  const campusMat = new THREE.MeshStandardMaterial({ map: TEX.campusRoad, roughness: 0.95, metalness: 0 });
  const pathMat = new THREE.MeshStandardMaterial({ map: TEX.path, roughness: 0.96, metalness: 0 });
  const roadDefs = [
    { name: '卧龙路', pts: [[-76, 14], [-66, 18], [-50, 23], [-34, 28], [-18, 32], [-4, 35.5], [14, 37.2], [30, 37.2], [46, 35.6], [60, 32], [70, 29.3], [76, 27.8]], w: 5.3, mat: asphaltMat, y: 0.062, v: 7 },
    { name: '学府大道', pts: [[-69, -45], [-68.6, -30], [-68.1, -15], [-67.6, 0], [-66.5, 10], [-65.2, 17]], w: 4.2, mat: asphaltMat, y: 0.061, v: 7 },
    { name: '南门主轴', pts: [[-11, 29.6], [-9.6, 26.8], [-8.4, 23.2], [-7.4, 19.2], [-5.6, 16.2], [-2.8, 14.4], [0.4, 13.6]], w: 2.5, mat: campusMat, y: 0.057, v: 5 },
    { name: '湖畔环路', pts: [[1, -15.4], [-2.5, -18.8], [3, -20.6], [12, -20.8], [20, -19.8], [28, -17.6], [34, -14], [37, -9], [37, -4], [34, 1.5], [29, 4], [21, 3.5], [13, 3.2], [6, 4], [2, 5.8]], w: 2.1, mat: campusMat, y: 0.056, v: 5 },
    { name: '东门路', pts: [[33, 15.5], [36, 17], [38, 21.5], [41, 24.2], [48, 25.8], [56, 27.2], [63, 28.3]], w: 2.2, mat: campusMat, y: 0.056, v: 5 },
    { name: '图书馆东侧路', pts: [[2.6, 27.4], [3.4, 24.2], [4.5, 21], [6, 18.3], [9.5, 17], [13.8, 16.8], [14.8, 14.5], [13.2, 11.5], [13, 8.5], [13.8, 5.5], [14.8, 3.6]], w: 1.9, mat: campusMat, y: 0.055, v: 5 },
    { name: '活动中心—运动场路', pts: [[-6.8, 3.2], [-13, 1.5], [-20, 1.2], [-27, 1.2], [-33.5, 1.8], [-38.8, 2.8]], w: 1.9, mat: campusMat, y: 0.055, v: 5 },
    { name: '商业街连接路', pts: [[-19.2, -4.2], [-16.8, -6.8], [-14, -9.5], [-10.5, -10.8], [-6, -11.5], [-1, -12], [2.2, -12.8]], w: 1.7, mat: pathMat, y: 0.055, v: 4 },
    { name: '宿舍前路', pts: [[-63, -16.4], [-55, -16.8], [-47, -16.6], [-40, -15.4], [-32, -15.8], [-24, -16.8], [-16, -17.6], [-8, -17.8], [-4, -17.2], [-1, -16]], w: 1.9, mat: campusMat, y: 0.055, v: 5 },
    { name: '宿舍间步道', pts: [[-58, -22.9], [-50, -22.8], [-42, -22.3], [-34, -22.4], [-26, -23.4], [-17, -24.8], [-8, -26.2], [1, -27.6], [8, -29]], w: 1.25, mat: pathMat, y: 0.053, v: 4 },
    { name: '东北环路', pts: [[18, -19.8], [21, -23], [22, -28], [24, -32], [27, -33.3], [30.5, -34.2]], w: 1.8, mat: campusMat, y: 0.055, v: 5 },
    { name: '东北环线', pts: [[32, -34], [38, -33.2], [44, -32.4], [50, -31.8], [54, -30.4]], w: 1.7, mat: campusMat, y: 0.054, v: 5 },
    { name: '东部联络路', pts: [[37, -8.5], [40.8, -6.5], [39.2, -3.5], [38.6, 0.5], [38.2, 4.5], [38, 9], [38.5, 14], [38.2, 21.2]], w: 1.8, mat: campusMat, y: 0.055, v: 5 },
    { name: '停机坪连接路', pts: [[51.5, -12.8], [53.5, -15], [54.2, -17.5]], w: 1.8, mat: campusMat, y: 0.055, v: 5 },
    { name: '培训中心连接路', pts: [[53.5, -15], [52, -18], [51.2, -21.5], [52.5, -25], [55, -27.5], [55.8, -29]], w: 1.7, mat: campusMat, y: 0.055, v: 5 },
  ];
  for (const r of roadDefs) addRibbon(r.pts, r.w, r.mat, { name: r.name, y: r.y, vScale: r.v });

  addCrosswalk(-11, 33.8, -0.245, 5.3);
  addCrosswalk(65, 30.65, 0.267, 5.3);
  addGroundText('卧龙路', -34.5, 28.1, -0.27, 5.4, { color: '#ead27c' });
  addGroundText('卧龙路', 34, 37.28, 0.0, 5.2, { color: '#ead27c' });
  addGroundText('学府大道', -68.1, -7.5, -Math.PI / 2, 5.0, { color: '#ead27c' });

  // ---- 卧龙湖与东侧水景 ----
  addWaterBody(LAKE_PTS, { name: 'water_wolong' });
  addWaterBody(POND_PTS, { name: 'water_east' });

  // ---- 土丘 ----
  const hillMats = [stdMat(0x77a569, 0.98), stdMat(0x6f9f62, 0.98), stdMat(0x7eab70, 0.98)];
  HILLS.forEach((hl, i) => {
    const geo = new THREE.SphereGeometry(hl.r, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    const m = new THREE.Mesh(geo, hillMats[i % hillMats.length]);
    m.scale.y = hl.h / hl.r; m.position.set(hl.x, 0.012, hl.z); m.castShadow = true; m.receiveShadow = true; exportRoot.add(m);
  });
}

/* =========================================================
   植被 / 小品的合并桶
   ========================================================= */
const mergeBuckets = {};

function queueMerged(bucket, geom, matrix, mat, opts = {}) {
  if (!mergeBuckets[bucket]) mergeBuckets[bucket] = { mat, geoms: [], castShadow: opts.castShadow ?? true, receiveShadow: opts.receiveShadow ?? true, name: opts.name || bucket };
  const g = geom.clone(); g.applyMatrix4(matrix); mergeBuckets[bucket].geoms.push(g);
}

function finalizeMerged() {
  for (const key in mergeBuckets) {
    const b = mergeBuckets[key];
    if (!b.geoms.length) continue;
    const merged = mergeGeometries(b.geoms, false);
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, b.mat);
    mesh.castShadow = b.castShadow; mesh.receiveShadow = b.receiveShadow; mesh.name = 'merged_' + b.name;
    exportRoot.add(mesh);
  }
}

const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3();

function mat4(x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) {
  _e.set(rx, ry, rz); _q.setFromEuler(_e); return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.clone(), new THREE.Vector3(sx, sy, sz));
}

const TREE_MATS = {
  trunk: stdMat(0x6c533c, 0.96),
  roundA: stdMat(0x4d8753, 0.94, 0, { flatShading: true }),
  roundB: stdMat(0x3e7a4c, 0.94, 0, { flatShading: true }),
  roundC: stdMat(0x699f59, 0.94, 0, { flatShading: true }),
  pine: stdMat(0x326845, 0.95, 0, { flatShading: true }),
  blossom: stdMat(0xe7a2a2, 0.9, 0, { flatShading: true }),
  ginkgo: stdMat(0xd5b04e, 0.92, 0, { flatShading: true }),
};

const TREE_GEO = {
  trunk: new THREE.CylinderGeometry(0.085, 0.135, 1, 6, 1).translate(0, 0.5, 0),
  round: new THREE.IcosahedronGeometry(1, 1),
  pine: new THREE.ConeGeometry(1.0, 3.0, 7, 1),
  blossom: new THREE.IcosahedronGeometry(1, 1),
  ginkgo: new THREE.IcosahedronGeometry(1, 1),
};

function addTree(x, z, s = 1, kind = 'round') {
  const y = hillHeightAt(x, z) - 0.02;
  extraCircles.push({ x, z, r: Math.max(0.075, 0.11 * s), y0: -0.5, h: 2.6 });
  const rot = rr(0, Math.PI * 2);
  queueMerged('trunk', TREE_GEO.trunk, mat4(x, y, z, s, 1.25 * s, s, rot), TREE_MATS.trunk, { name: 'trunks' });
  if (kind === 'pine') {
    queueMerged('pine', TREE_GEO.pine, mat4(x, y + 1.05 * s + 1.44 * s, z, s * 0.95, s * 1.02, s * 0.95, rot), TREE_MATS.pine);
  } else if (kind === 'blossom') {
    queueMerged('blossom', TREE_GEO.blossom, mat4(x, y + 1.2 * s + 0.72 * s, z, 1.12 * s, 0.95 * s, 1.12 * s, rot), TREE_MATS.blossom);
  } else if (kind === 'ginkgo') {
    queueMerged('ginkgo', TREE_GEO.ginkgo, mat4(x, y + 1.2 * s + 0.86 * s, z, 0.95 * s, 1.16 * s, 0.95 * s, rot), TREE_MATS.ginkgo);
    queueMerged('ginkgo', TREE_GEO.ginkgo, mat4(x + 0.35 * s, y + 1.2 * s + 1.3 * s, z - 0.15 * s, 0.62 * s, 0.7 * s, 0.62 * s, rot + 1.3), TREE_MATS.ginkgo);
  } else {
    const variant = Math.floor(hash2(Math.round(x * 10), Math.round(z * 10)) * 3);
    const mats = [TREE_MATS.roundA, TREE_MATS.roundB, TREE_MATS.roundC];
    queueMerged('round' + variant, TREE_GEO.round, mat4(x, y + 1.2 * s + 0.78 * s, z, (0.95 + variant * 0.05) * s, (1.02 + (variant === 1 ? 0.1 : 0)) * s, 0.98 * s, rot), mats[variant]);
  }
}

const TREE_EXCLUDE = [];

// {x,z,r}
const TREE_AVOID = [];

// {x0,x1,z0,z1}
function pointInPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
    if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) inside = !inside;
  }
  return inside;
}

function sampleClosedPoly(poly, n = 72) {
  const c = new THREE.CatmullRomCurve3(poly.map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'centripetal');
  return c.getPoints(n).map(v => [v.x, v.z]);
}

let LAKE_EDGE, POND_EDGE;

function nearWater(x, z, margin = 1.5) {
  if (pointInPoly(x, z, LAKE_PTS) || pointInPoly(x, z, POND_PTS)) return true;
  for (const [ex, ez] of LAKE_EDGE) if (dist2(x, z, ex, ez) < margin * margin) return true;
  for (const [ex, ez] of POND_EDGE) if (dist2(x, z, ex, ez) < margin * margin) return true;
  return false;
}

function insideTerrain(x, z, margin = 1.6) {
  const w = 152 - 2 * margin, d = 90 - 2 * margin, r = 7.5;
  const x0 = -w / 2 + r, x1 = w / 2 - r, z0 = -d / 2 + r, z1 = d / 2 - r;
  if (Math.abs(x) > w / 2 || Math.abs(z) > d / 2) return false;
  if (Math.abs(x) > x0 && Math.abs(z) > z1) {
    const cx = Math.sign(x) * x0, cz = Math.sign(z) * z1;
    return dist2(x, z, cx, cz) < r * r;
  }
  return true;
}

function clearForTree(x, z, existing) {
  if (nearWater(x, z, 1.5)) return false;
  for (const s of ROAD_SAMPLES) if (dist2(x, z, s.x, s.z) < Math.pow(s.w / 2 + 1.0, 2)) return false;
  for (const c of TREE_EXCLUDE) if (dist2(x, z, c.x, c.z) < c.r * c.r) return false;
  for (const rc of TREE_AVOID) if (x > rc.x0 && x < rc.x1 && z > rc.z0 && z < rc.z1) return false;
  for (const p of existing) if (dist2(x, z, p[0], p[1]) < 1.25 * 1.25) return false;
  return true;
}

function buildVegetation() {
  LAKE_EDGE = sampleClosedPoly(LAKE_PTS, 84);
  POND_EDGE = sampleClosedPoly(POND_PTS, 60);
  // 静态排除区（建筑会在各自构建函数中追加）
  TREE_EXCLUDE.push(
    { x: -20.5, z: 18.2, r: 12.6 }, { x: -16.5, z: 10.0, r: 10.2 }, { x: 4.0, z: 7.4, r: 10.4 },
    { x: -26.0, z: -5.6, r: 7.9 }, { x: 9.5, z: -16.45, r: 8.8 }, { x: 30.5, z: 14.5, r: 8.8 },
    { x: 15.0, z: 31.0, r: 9.4 }, { x: 21.5, z: 22.2, r: 9.2 }, { x: -10.2, z: -9.4, r: 5.8 },
    { x: 33.0, z: -38.2, r: 8.6 }, { x: 56.5, z: -31.5, r: 10.0 }, { x: 56.0, z: -18.5, r: 8.8 },
    { x: 49.0, z: -1.0, r: 10.4 }, { x: -11.0, z: 30.0, r: 6.0 }, { x: 65.0, z: 27.8, r: 5.6 },
    { x: 35.0, z: -24.0, r: 2.0 }
  );
  TREE_AVOID.push(
    { x0: -63, x1: -26.5, z0: -11.2, z1: 20.2 },   // 运动区
    { x0: -7.9, x1: 1.6, z0: 15.1, z1: 26.0 },      // 中心草坪
    { x0: -6.3, x1: 13.2, z0: 10.3, z1: 15.7 },     // 图书馆广场
    { x0: -18.5, x1: -3.5, z0: 25.8, z1: 30.9 },    // 南门广场
    { x0: 41.0, x1: 58.2, z0: 2.0, z1: 9.8 },       // 航空大楼前广场
    { x0: 38.5, x1: 47.2, z0: 9.2, z1: 22.2 },      // 东侧水景
    { x0: 59.0, x1: 68.2, z0: 22.4, z1: 28.2 },     // 东门广场
    { x0: 59.5, x1: 69.5, z0: 2.0, z1: 9.5 },       // 航空停车场
    { x0: 60.4, x1: 68.9, z0: -27.2, z1: -18.2 }    // 培训中心停车区
  );

  const existing = [];
  let count = 0, tries = 0;
  while (count < 330 && tries < 9500) {
    tries++;
    const q = rnd();
    let x, z;
    if (q < 0.28) { x = rr(-72, 72); z = rr(-43, -32.5); }
    else if (q < 0.46) { x = rr(-72, -53); z = rr(-41, -11); }
    else if (q < 0.61) { x = rr(57, 73); z = rr(-27, 22); }
    else if (q < 0.82) { x = rr(-12, 42); z = rr(-20, 8); }
    else { x = rr(-70, 72); z = rr(-42, 35); }
    if (!insideTerrain(x, z, 2.0)) continue;
    if (!clearForTree(x, z, existing)) continue;
    const kindRoll = rnd();
    const kind = kindRoll < 0.15 ? 'pine' : kindRoll < 0.23 ? 'blossom' : kindRoll < 0.30 ? 'ginkgo' : 'round';
    const s = kind === 'pine' ? rr(0.72, 1.15) : rr(0.72, 1.32);
    addTree(x, z, s, kind);
    existing.push([x, z]);
    count++;
  }
  // 卧龙路北侧行道树
  const wl = roadCurves['卧龙路'];
  if (wl) {
    const n = 34, sp = wl.len / n;
    for (let i = 0; i < n; i++) {
      const t = clamp((i + 0.5) / n, 0.02, 0.98);
      const p = wl.curve.getPointAt(t), tan = wl.curve.getTangentAt(t);
      const nx = -tan.z, nz = tan.x;
      const x = p.x - nx * (wl.width / 2 + 1.75), z = p.z - nz * (wl.width / 2 + 1.75);
      if (!insideTerrain(x, z, 1.8)) continue;
      if (dist2(x, z, -11, 29.2) < 6.8 * 6.8 || dist2(x, z, 65, 27.4) < 5.6 * 5.6) continue;
      if (x > 8 && x < 26 && z > 34.5) continue;
      if (x > 42 && x < 57 && z > 32.5) continue;
      if (x > -36 && x < -6 && z > 20) continue;
      addTree(x, z, rr(0.72, 0.95), rnd() < 0.12 ? 'ginkgo' : 'round');
      existing.push([x, z]);
    }
  }
  // 学府大道东侧行道树
  const xf = roadCurves['学府大道'];
  if (xf) {
    const n = 11;
    for (let i = 0; i < n; i++) {
      const t = 0.18 + i * 0.065;
      const p = xf.curve.getPointAt(t), tan = xf.curve.getTangentAt(t);
      const nx = -tan.z, nz = tan.x;
      const x = p.x - nx * (xf.width / 2 + 1.7), z = p.z - nz * (xf.width / 2 + 1.7);
      if (!insideTerrain(x, z, 1.8)) continue;
      if (z > 4 && z < 12) continue; // 公交站附近
      addTree(x, z, rr(0.75, 0.95), 'round'); existing.push([x, z]);
    }
  }
  // 卧龙湖周边点缀：垂柳感圆冠 + 樱花 + 银杏
  let ringAdded = 0, ringTries = 0;
  while (ringAdded < 15 && ringTries < 320) {
    ringTries++;
    const a = rr(0, Math.PI * 2), rad = rr(15.5, 21.5);
    const x = 13 + Math.cos(a) * rad, z = -6 + Math.sin(a) * rad * 0.62;
    if (!insideTerrain(x, z, 2.2)) continue;
    if (!clearForTree(x, z, existing)) continue;
    const kr = rnd();
    const kind = kr < 0.26 ? 'blossom' : kr < 0.44 ? 'ginkgo' : 'round';
    addTree(x, z, rr(0.82, 1.25), kind); existing.push([x, z]); ringAdded++;
  }
  // 综合楼前两侧的点景树
  addTree(-30.2, 22.3, 0.85, 'blossom');
  addTree(-12.6, 25.4, 0.85, 'blossom');
  addTree(-33.6, 16.2, 0.95, 'round');
  addTree(-10.8, 20.2, 0.78, 'ginkgo');
  // 主楼上风口两株较高大乔木
  addTree(-30.8, 30.6, 1.0, 'round');
  addTree(14.2, 29.8, 0.9, 'round');
}

/* =========================================================
   路灯 / 长椅 / 小车 / 花坛 / 公交车亭 / 凉亭 / 栈桥
   ========================================================= */
const lampPositions = [
  [-12.8, 28.2], [-9.9, 24.2], [-10.6, 19.8], [-8.0, 16.6], [-4.2, 15.4], [3.0, 14.7],
  [-3.6, 11.6], [12.0, 11.7], [-0.5, -16.6], [9.5, -21.9], [22.5, -20.8], [33.2, -15.3],
  [38.2, -7.2], [34.9, 2.5], [-32.6, -2.0], [-28.9, -12.7], [-39.3, 13.4], [-40.2, -5.0],
  [44.9, 0.0], [50.5, 3.4], [53.5, -11.8], [62.2, -15.0], [47.4, 26.4], [58.2, 28.6],
  [-45.2, -17.9], [-27.0, -20.9], [-7.0, -17.2], [26.0, 25.2], [-19.4, 13.8],
];

function addLamp(x, z, h = 2.35) {
  addBatchLamp(B_CAMPUS, x, z, 1.85);
}

