function initDynamicSceneActors() {
  // 人物与动态小品在 buildWalkDetails 中已准备静态基座，这里挂接会动的部分
  buildDynamicFlagMeshes();
  buildFountainParticles();
}

/* =========================================================
   精细细节包 & 外围城市环境（坐标均为沙盒原单位，乘 WORLD_S 后为米）
   ========================================================= */
const _SPHERE = new THREE.SphereGeometry(1, 14, 10);

const _DODE = new THREE.DodecahedronGeometry(1, 1);

function groundS(sx, sz) { return groundHeightAt(sx * WORLD_S, sz * WORLD_S) / WORLD_S; }

function segRy(x1, z1, x2, z2) { return Math.atan2(-(z2 - z1), x2 - x1); }

// 两点之间的箱体（局部 X 沿连线）
function boxBetween(batch, mat, x1, yCenter1, z1, x2, yCenter2, z2, h, d, opts = {}) {
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
  if (len < 0.02) return;
  batch.box(mat, (x1 + x2) / 2, (yCenter1 + yCenter2) / 2, (z1 + z2) / 2, len, h, d, segRy(x1, z1, x2, z2), 0, 0, opts);
}

// 金漆花岗岩校名墙贴图
function makeSchoolWallFaceTexture(mainText, subText, withBadge) {
  return makeCanvasTexture(2048, 320, (g, W, H) => {
    // 深红花岗岩底色 + 细腻石纹
    const lg = g.createLinearGradient(0, 0, 0, H);
    lg.addColorStop(0, '#6d3229'); lg.addColorStop(0.5, '#5c271f'); lg.addColorStop(1, '#4b1d17');
    g.fillStyle = lg; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) {
      const x = hash2(i, 3) * W, y = hash2(i, 7) * H, l = 4 + hash2(i, 9) * 26;
      g.fillStyle = i % 2 ? 'rgba(255,210,180,0.045)' : 'rgba(20,5,5,0.06)';
      g.fillRect(x, y, l, 1.5);
    }
    // 金色边框细线
    g.strokeStyle = 'rgba(224,184,102,.55)'; g.lineWidth = 3;
    g.strokeRect(22, 22, W - 44, H - 44);

    let tx = W / 2;
    if (withBadge) {
      // 校徽圆形金章
      const cx = 210, cy = H / 2, r = 96;
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = '#f0cf7e'; g.fill();
      g.beginPath(); g.arc(cx, cy, r - 10, 0, Math.PI * 2); g.fillStyle = '#8e2f23'; g.fill();
      g.beginPath(); g.arc(cx, cy, r - 20, 0, Math.PI * 2); g.strokeStyle = '#f0cf7e'; g.lineWidth = 3; g.stroke();
      // 飞鸟 / 机翼徽记
      g.fillStyle = '#f6d98c';
      g.beginPath(); g.moveTo(cx - 58, cy + 16); g.quadraticCurveTo(cx - 10, cy - 56, cx + 56, cy - 48);
      g.quadraticCurveTo(cx + 12, cy - 22, cx - 6, cy + 10); g.quadraticCurveTo(cx - 30, cy + 28, cx - 58, cy + 16); g.fill();
      g.font = '700 26px "Noto Serif SC",serif'; g.textAlign = 'center'; g.fillStyle = '#f6d98c';
      g.fillText('江飞', cx, cy + 58);
      tx = W * 0.54;
    }
    // 金色立体字（投影 + 金属渐变）
    const drawGoldText = (txt, y, font, fill) => {
      g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(25,8,4,.78)'; g.fillText(txt, tx + 6, y + 7);
      g.fillStyle = fill; g.fillText(txt, tx, y);
    };
    const goldGrad = g.createLinearGradient(0, H * 0.2, 0, H * 0.72);
    goldGrad.addColorStop(0, '#fff0b8'); goldGrad.addColorStop(0.45, '#e8bd5f'); goldGrad.addColorStop(1, '#c58f32');
    const mainSize = Math.min(196, Math.floor(1520 / Math.max(4, mainText.length)) * 1.15);
    drawGoldText(mainText, subText ? H * 0.43 : H * 0.52, `900 ${mainSize}px "Noto Serif SC","STKaiti","KaiTi",serif`, goldGrad);
    if (subText) {
      g.font = '600 42px "Noto Sans SC",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#e9c87c'; g.fillText(subText, tx, H * 0.79);
    }
  });
}

/* ---------- 早期附加道路与铺装（在植被之前调用） ---------- */
function buildExtraCampusBase() {
  // 外环市政路与三处人行横道由 buildExteriorWorld 统一铺设（避免高度场重叠）

  // 升旗广场前区铺装（图书馆广场东南侧的礼仪广场，与图书馆东侧路留足人行道间距）
  addGroundPlane(10.0, 20.2, 9.6, 8.2, TEX.plaza, { tile: 3.4, y: 0.047 });
  TREE_AVOID.push({ x0: 5.0, x1: 15.4, z0: 15.8, z1: 25.0 });
  // 栈桥入口与湖岸步道不被树压
  TREE_AVOID.push({ x0: 4.6, x1: 11.4, z0: -7.8, z1: 4.2 });
  TREE_AVOID.push({ x0: -6.2, x1: -3.4, z0: -6.8, z1: -4.2 });
  // 航空器地面展示区停机坪扩展
  addGroundPlane(62.2, -12.6, 8.4, 8.4, TEX.concrete, { tile: 3.0, y: 0.045 });
  TREE_AVOID.push({ x0: 57.4, x1: 67.0, z0: -17.4, z1: -7.8 });
  // 商业街南侧店前步行街（避开湖西端点 x=-4.5）
  addGroundPlane(-10.6, -6.35, 11.0, 2.3, TEX.path, { tile: 3.5, y: 0.052 });
  TREE_AVOID.push({ x0: -16.4, x1: -4.8, z0: -7.7, z1: -5.0 });
  // 食堂前湖滨亲水广场（台阶落在石板岸上）
  addGroundPlane(7.1, -13.55, 12.6, 3.3, TEX.plaza, { tile: 3.4, y: 0.048 });
  TREE_AVOID.push({ x0: 0.5, x1: 13.8, z0: -15.4, z1: -11.6 });
}

/* ---------- 围墙、校门附属与校名墙 ---------- */
function buildWallRun(batch, pts, opts = {}) {
  const yBaseFn = opts.yBaseFn || groundS;
  let acc = 0, nextPier = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i], [x2, z2] = pts[i + 1];
    const len = Math.hypot(x2 - x1, z2 - z1);
    if (len < 0.03) continue;
    const y1 = yBaseFn(x1, z1), y2 = yBaseFn(x2, z2);
    // 砖基座与压顶
    boxBetween(batch, DM.brickWall, x1, y1 + 0.075, z1, x2, y2 + 0.075, z2, 0.15, 0.17);
    boxBetween(batch, DM.stone, x1, y1 + 0.158, z1, x2, y2 + 0.158, z2, 0.025, 0.2);
    // 铁艺栏杆
    quadPanel(batch, DM.ironRail, x1, y1 + 0.17, z1, x2, y2 + 0.17, z2, uM(1.38), DM.ironUvPeriod, { cast: false });
    batch.beam(DM.metalDark, x1, y1 + 0.17 + uM(1.38), z1, x2, y2 + 0.17 + uM(1.38), z2, 0.03);
    // 物理碰撞（矮墙整体挡住玩家）
    addObbS((x1 + x2) / 2, (z1 + z2) / 2, len + 0.06, 0.24, segRy(x1, z1, x2, z2), Math.min(y1, y2) - 0.2, 1.0);

  }
  // 均匀布置砖柱（独立循环保证等间距）
  for (let i = 0; i < pts.length; i += opts.pierEvery || 4) {
    const [x, z] = pts[i], y = yBaseFn(x, z);
    batch.box(DM.pierStone, x, y + 0.41, z, 0.21, 0.82, 0.21);
    batch.box(DM.wallCap, x, y + 0.84, z, 0.27, 0.06, 0.27);
  }
  const ends = [pts[0], pts[pts.length - 1]];
  for (const [x, z] of ends) {
    const y = yBaseFn(x, z);
    batch.box(DM.pierStone, x, y + 0.46, z, 0.25, 0.92, 0.25);
    batch.box(DM.wallCap, x, y + 0.94, z, 0.31, 0.07, 0.31);
  }
}

function buildCurvedWallSegment(batch, p1, p2, h, d, bodyMat, capMat, faceTex) {
  const [x1, z1] = p1, [x2, z2] = p2;
  const y1 = groundS(x1, z1), y2 = groundS(x2, z2);
  const len = Math.hypot(x2 - x1, z2 - z1);
  const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2, my = (y1 + y2) / 2, ry = segRy(x1, z1, x2, z2);
  batch.box(bodyMat, mx, my + h / 2, mz, len + 0.05, h, d, ry);
  batch.box(capMat, mx, my + h + 0.035, mz, len + 0.12, 0.07, d + 0.12, ry);
  batch.box(MAT.stoneDark, mx, my + 0.05, mz, len + 0.06, 0.1, d + 0.06, ry);
  // 南向（+Z 局部）贴面校名/校训
  if (faceTex) {
    const fmat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.48, metalness: 0.12 });
    const g = new THREE.Group(); g.position.set(mx, my, mz); g.rotation.y = ry; exportRoot.add(g);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.2, h - 0.24), fmat);
    pl.position.set(0, h / 2 + 0.02, d / 2 + 0.012); pl.receiveShadow = true; g.add(pl);
  }
  addObbS(mx, mz, len + 0.08, d + 0.06, ry, my - 0.3, h + 0.4);
  return { mx, mz, my, len, ry };
}

function buildCampusWall() {
  const wl = roadCurves['卧龙路'];
  const southPts = [];
  if (wl) {
    for (let i = 0; i <= 160; i++) {
      const t = lerp(0.02, 0.985, i / 160);
      const p = wl.curve.getPointAt(t), tan = wl.curve.getTangentAt(t);
      const nx = -tan.z, nz = tan.x, off = wl.width / 2 + 0.95;
      const x = p.x - nx * off, z = p.z - nz * off;
      if (insideTerrain(x, z, 0.9)) southPts.push([x, z]);
    }
  }
  function southAtX(tx) {
    for (let i = 0; i < southPts.length - 1; i++) {
      const a = southPts[i], b = southPts[i + 1];
      if ((a[0] - tx) * (b[0] - tx) <= 0 && Math.abs(b[0] - a[0]) > 1e-4) {
        const k = (tx - a[0]) / (b[0] - a[0]);
        return [tx, lerp(a[1], b[1], k)];
      }
    }
    return [tx, 30];
  }

  // 南侧：西校训墙 -> 南门 -> 门卫室 -> 东校名墙（跳过铁艺段）
  const sSeg1 = southPts.filter(p => p[0] < -28.4);
  const sSeg2 = southPts.filter(p => p[0] > 7.8);
  buildWallRun(B_CAMPUS, sSeg1);
  buildWallRun(B_CAMPUS, sSeg2);

  const pWS = southAtX(-28.4), pWE = southAtX(-17.3);
  const mottoTex = makeSchoolWallFaceTexture('进德修业 · 弘毅致远', '', false);
  buildCurvedWallSegment(B_CAMPUS, pWS, pWE, uM(2.55), uM(1.15), DM.graniteRed, DM.wallCap, mottoTex);

  // 西校训墙与南门西矮墙之间的连接墙（接到门组局部 (-5.3, 0.3)）
  const gateP = (lx, lz) => localToS(-11.0, 30.0, -0.245, lx, lz);
  buildWallRun(B_CAMPUS, [pWE, gateP(-5.25, 0.3)], { pierEvery: 10 });
  // 门卫室东侧到校名墙东段
  const pES = southAtX(-3.6), pEE = southAtX(7.8);
  buildWallRun(B_CAMPUS, [gateP(6.65, 0.9), pES], { pierEvery: 10 });

  const mainNameTex = makeSchoolWallFaceTexture('江西飞行学院', 'JIANGXI FLIGHT INSTITUTE', true);
  buildCurvedWallSegment(B_CAMPUS, pES, pEE, uM(2.85), uM(1.25), DM.graniteRed, DM.wallCap, mainNameTex);
  WALK.southWallAnchors = { pWS, pWE, pES, pEE };

  // 西、北、东三侧围墙（留出道路门洞）
  const westPts = [], northPts = [], eastPts = [];
  for (let i = 0; i <= 90; i++) {
    const z = lerp(-43.4, 24.5, i / 90);
    if (z < 9.6 || z > 20.2) westPts.push([-74.2, z]); else { if (westPts.length && westPts[westPts.length - 1][1] < 9.0) { buildWallRun(B_CAMPUS, westPts.splice(0)); } }
  }
  if (westPts.length > 1) buildWallRun(B_CAMPUS, westPts);

  // 西围墙南段（从门洞 20.2 连到南墙起点）
  if (southPts.length) {
    const sStart = southPts[0];
    const bridge = [];
    for (let i = 0; i <= 12; i++) bridge.push([-74.2 + (sStart[0] + 74.2) * (i / 12), lerp(20.2, sStart[1], i / 12)]);
    buildWallRun(B_CAMPUS, bridge);
  }

  // 北墙（留学府大道北口 x∈[-72.6,-65.2]）
  let seg = [];
  for (let i = 0; i <= 150; i++) {
    const x = lerp(-74.2, 74.2, i / 150);
    if (x > -72.6 && x < -65.2) { if (seg.length > 1) buildWallRun(B_CAMPUS, seg); seg = []; }
    else seg.push([x, -43.5]);
  }
  if (seg.length > 1) buildWallRun(B_CAMPUS, seg);

  // 东墙（留卧龙路东出口 z∈[21.5,32.5]）
  seg = [];
  for (let i = 0; i <= 90; i++) {
    const z = lerp(-43.5, 25.2, i / 90);
    if (z > 21.5 && z < 32.5) { if (seg.length > 1) buildWallRun(B_CAMPUS, seg); seg = []; }
    else seg.push([74.2, z]);
  }
  if (seg.length > 1) buildWallRun(B_CAMPUS, seg);
  // 东南角南墙东端与东墙的连接（若南墙端点 z 大于 25.2 则补桥接段）
  if (southPts.length) {
    const sEnd = southPts[southPts.length - 1];
    const bridge = [];
    for (let i = 0; i <= 10; i++) bridge.push([lerp(74.2, sEnd[0], i / 10), lerp(25.2, sEnd[1], i / 10)]);
    if (Math.hypot(bridge[0][0] - bridge[bridge.length - 1][0], bridge[0][1] - bridge[bridge.length - 1][1]) > 0.3) buildWallRun(B_CAMPUS, bridge);
  }

  // 门洞门垛（西口、北口、东口）与提示牌
  const gatePiers = [
    [-74.2, 9.4, 0], [-74.2, 20.4, 0],
    [-72.8, -43.5, Math.PI / 2], [-65.0, -43.5, Math.PI / 2],
    [74.2, 21.2, Math.PI / 2], [74.2, 32.4, Math.PI / 2],
  ];
  for (const [x, z, ry] of gatePiers) {
    const y = groundS(x, z);
    B_CAMPUS.box(DM.pierStone, x, y + 0.58, z, 0.42, 1.16, 0.42, ry);
    B_CAMPUS.box(DM.wallCap, x, y + 1.19, z, 0.5, 0.08, 0.5, ry);
    addCylS(x, z, 0.18, 0, 1.5);
  }

  // 南门细部：石球路障、伸缩门、道闸、提示牌、射灯
  if (wl) {
    for (let i = 0; i < 18; i++) {
      const t = lerp(0.06, 0.34, i / 17);
      const p = wl.curve.getPointAt(t), tan = wl.curve.getTangentAt(t);
      const nx = -tan.z, nz = tan.x, off = wl.width / 2 + 0.32;
      const x = p.x - nx * off, z = p.z - nz * off;
      // 避开斑马线正中央
      if (Math.abs(x + 11) < 2.6) continue;
      const y = groundS(x, z);
      B_CAMPUS.box(DM.pierStone, x, y + 0.04, z, 0.17, 0.08, 0.17);
      B_CAMPUS.add(DM.railStone, _SPHERE, mat4(x, y + 0.2, z, 0.115, 0.115, 0.115, 0));
      addCylS(x, z, 0.07, 0, 0.4);
    }
  }
  // 电动伸缩门（半开在门内侧西侧）
  for (let i = 0; i < 10; i++) {
    const lx = -4.35 - i * 0.11, lz = -0.7 - i * 0.16;
    B_CAMPUS.box(DM.steel, ...localToS3(-11.0, 30.0, -0.245, lx, 0.28, lz), 0.03, 0.55, 0.03, -0.245);
    B_CAMPUS.box(DM.steel, ...localToS3(-11.0, 30.0, -0.245, lx, 0.5, lz), 0.03, 0.03, 0.2, -0.245 - 0.6);
  }
  const eh = localToS(-11.0, 30.0, -0.245, -4.3, -0.62);
  B_CAMPUS.box(MAT.red, eh[0], groundS(eh[0], eh[1]) + 0.34, eh[1], 0.22, 0.68, 0.24, -0.245); // 伸缩门机头
  // 道闸（黄黑机箱 + 抬起的红白栏杆）
  const bp = localToS(-11.0, 30.0, -0.245, 4.1, -1.4);
  const by = groundS(bp[0], bp[1]);
  B_CAMPUS.box(stdMat(0xe8b938, 0.7), bp[0], by + 0.36, bp[1], 0.28, 0.72, 0.28, -0.245);
  const boomLen = uM(3.8), bAng = 0.95;
  B_CAMPUS.add(DM.bumpRed, _unitBoxGeo, matYawLocal(bp[0] + Math.cos(0.55) * Math.cos(bAng) * boomLen * 0.45, by + 0.62 + Math.sin(bAng) * boomLen * 0.45, bp[1] + Math.sin(0.55) * boomLen * 0.45, boomLen, 0.07, 0.07, -0.245, 0, bAng));
  addCylS(bp[0], bp[1], 0.12, 0, 0.8);

  // 南门两侧矮墙碰撞（addBox 不自动进碰撞）
  for (const sx of [-4.5, 4.5]) {
    const wp = localToS(-11.0, 30.0, -0.245, sx, 1.3);
    addObbS(wp[0], wp[1], 1.6, 0.34, -0.245, 0, 0.6);
  }
  // 科技楼前台阶坡道与入口竖向格栅柱碰撞
  {
    const stP = localToS(30.5, 14.5, 0.02, 0, 4.2);
    walkPlatforms.push({ x: stP[0], z: stP[1], w: 11.0, d: 2.3, ry: 0.02, y0: 0.048, y1: 0.42 });
    for (let i = -3; i <= 3; i++) {
      const p = localToS(30.5, 14.5, 0.02, i * 1.15, 3.2);
      addCylS(p[0], p[1], 0.065, 0, 4.2);
    }
  }

  // 门口蓝牌“减速慢行 · 注意行人”
  const sp = localToS(-11.0, 30.0, -0.245, -6.4, 2.2);
  makeBlueRoadSign(sp[0], sp[1], '减速慢行', '车辆出入请礼让行人', 0.245);

  // 综合楼前白色门柱防撞与台阶平台、校名石碰撞和射灯
  const mbPos = localToS(-20.5, 18.2, -0.22, 0, 4.35);
  walkPlatforms.push({ x: mbPos[0], z: mbPos[1], w: 9.4, d: 2.5, ry: -0.22, y0: 0.048, y1: 0.42 });
  const mbLand = localToS(-20.5, 18.2, -0.22, 0, 3.05);
  walkPlatforms.push({ x: mbLand[0], z: mbLand[1], w: 5.2, d: 0.72, ry: -0.22, y0: 0.42, y1: 0.42 });
  for (const sx of [-3.95, 3.95]) { const p = localToS(-20.5, 18.2, -0.22, sx, 3.02); addCylS(p[0], p[1], 0.24, 0, 9); }
  // 校名石（局部 0.6, 6.3，scale 3.25×1.26×0.92 的 Dodecahedron? 用宽松 OBB）
  const stoneP = localToS(-20.5, 18.2, -0.22, 0.6, 6.3);
  addObbS(stoneP[0], stoneP[1], 3.2, 1.05, -0.22, 0, 1.5);
  // 校名石花坛缘与地埋射灯
  const sy = groundS(stoneP[0], stoneP[1]);
  for (const a of [-0.5, 0, 0.5]) {
    const lp = localToS(stoneP[0], stoneP[1], -0.22, a * 3.4, 1.0);
    B_CAMPUS.cyl(DM.metalDark, lp[0], groundS(lp[0], lp[1]) + 0.03, lp[1], 0.06, 0.06, 0.06, 10);
  }

  // 图书馆台阶坡道与门柱碰撞
  walkPlatforms.push({ x: 4.0, z: 12.71, w: 10.2, d: 2.02, ry: 0, y0: 0.048, y1: 0.46 });
  walkPlatforms.push({ x: 4.0, z: 11.45, w: 5.4, d: 1.0, ry: 0, y0: 0.46, y1: 0.46 });
  addCylS(4.0 - 2.55, 7.4 + 4.35, 0.16, 0, 7);
  addCylS(4.0 + 2.55, 7.4 + 4.35, 0.16, 0, 7);

  // 食堂台阶坡道（食堂中心 z=-16.45, ry=0.04）
  {
    const c0 = localToS(9.5, -16.45, 0.04, -0.4, 3.88);
    walkPlatforms.push({ x: c0[0], z: c0[1], w: 6.4, d: 1.16, ry: 0.04, y0: 0.048, y1: 0.34 });
    const cTop = localToS(9.5, -16.45, 0.04, -0.4, 3.22);
    walkPlatforms.push({ x: cTop[0], z: cTop[1], w: 6.2, d: 0.3, ry: 0.04, y0: 0.34, y1: 0.34 });
  }
  // 大学生活动中心圆形基座与台阶坡道
  groundCircles.push({ x: -26.0, z: -5.6, r: 5.42, y: 0.32 });
  const acR = localToS(-26.0, -5.6, 0, 0, 6.1);
  walkPlatforms.push({ x: acR[0], z: acR[1], w: 4.8, d: 1.7, ry: 0, y0: 0.044, y1: 0.32 });
}

function localToS3(gx, gz, gry, lx, ly, lz) {
  const [wx, wz] = localToS(gx, gz, gry, lx, lz);
  return [wx, ly, wz];
}

