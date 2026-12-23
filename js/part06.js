function makeHelipadTexture() {
  return makeCanvasTexture(512, 512, (g, W, H) => {
    g.fillStyle = '#ccd3d1'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 280; i++) { g.fillStyle = `rgba(50,62,64,${0.02 + hash2(i, 7) * 0.035})`; g.fillRect(hash2(i, 3) * W, hash2(i, 13) * H, 3, 2); }
    g.strokeStyle = 'rgba(120,130,130,.55)'; g.lineWidth = 3;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * W / 4, 0); g.lineTo(i * W / 4, H); g.stroke(); g.beginPath(); g.moveTo(0, i * H / 4); g.lineTo(W, i * H / 4); g.stroke(); }
    // 白色圆圈
    g.strokeStyle = 'rgba(250,248,240,.95)'; g.lineWidth = 17; g.beginPath(); g.arc(W / 2, H / 2, 178, 0, 6.283); g.stroke();
    // 黄色外圈虚线
    g.strokeStyle = 'rgba(224,186,83,.95)'; g.lineWidth = 7; g.setLineDash([22, 16]); g.beginPath(); g.arc(W / 2, H / 2, 220, 0, 6.283); g.stroke(); g.setLineDash([]);
    // H
    g.fillStyle = 'rgba(250,248,240,.97)';
    g.fillRect(W / 2 - 68, H / 2 - 88, 34, 176); g.fillRect(W / 2 + 34, H / 2 - 88, 34, 176); g.fillRect(W / 2 - 68, H / 2 - 17, 136, 34);
    // 四角标线
    g.strokeStyle = 'rgba(224,186,83,.95)'; g.lineWidth = 8;
    for (const [cx, cy, sx, sy] of [[28, 28, 1, 1], [W - 28, 28, -1, 1], [28, H - 28, 1, -1], [W - 28, H - 28, -1, -1]]) {
      g.beginPath(); g.moveTo(cx + sx * 42, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + sy * 42); g.stroke();
    }
    g.fillStyle = 'rgba(60,80,88,.72)'; g.font = '700 24px "Noto Sans SC",sans-serif'; g.textAlign = 'center'; g.fillText('HELIPAD · 停机坪', W / 2, H - 38);
  });
}

/* =========================================================
   运动区（田径场、篮排网球场）
   ========================================================= */
function buildSportsZone() {
  // 田径场
  addSpecialPlane(-49.5, 3.2, 18.0, 25.0, makeTrackTexture(), { y: 0.07, roughness: 0.95, transparent: true });
  // 四角灯杆
  for (const [x, z] of [[-58.8, -8.8], [-40.2, -8.8], [-58.8, 15.2], [-40.2, 15.2]]) {
    const g = new THREE.Group(); g.position.set(x, 0.05, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 4.6, 6), MAT.metalDark); pole.position.y = 2.3; pole.castShadow = true; g.add(pole);
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.38), MAT.metal); head.position.y = 4.55; g.add(head);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.28), lampMat); lamp.position.set(0, 4.44, 0); g.add(lamp);
    exportRoot.add(g);
  }
  // 篮球场 3×2
  const bbCols = ['#4d8dab', '#5aa08f', '#63a58c'];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const x = -38.3 + c * 3.9, z = 12.25 + r * 4.7;
      addSpecialPlane(x, z, 3.2, 4.45, makeCourtTexture('basketball', bbCols[(r * 3 + c) % 3]), { y: 0.066, roughness: 0.92 });
    }
  }
  // 排球场 2 片
  addSpecialPlane(-40.0, -4.4, 2.4, 4.3, makeCourtTexture('volleyball', '#cd7d62'), { y: 0.066, roughness: 0.92 });
  addSpecialPlane(-37.0, -4.4, 2.4, 4.3, makeCourtTexture('volleyball', '#4e8fae'), { y: 0.066, roughness: 0.92 });
  // 网球场
  addSpecialPlane(-52.4, -12.8, 8.8, 4.4, makeCourtTexture('tennis', '#4b8098'), { y: 0.066, roughness: 0.92 });
  // 场边低矮围网柱
  for (let i = 0; i < 5; i++) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.0, 5), MAT.metalDark);
    post.position.set(-40.7, 0.55, -8.6 + i * 6.0); post.castShadow = true; exportRoot.add(post);
  }
  // 小看台（田径场西侧）
  const bleacher = new THREE.Group(); bleacher.position.set(-60.0, 0.04, 4.6);
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.26 + i * 0.22, 10.5), i % 2 ? MAT.stone : MAT.cream);
    step.position.set(-i * 0.55, 0.13 + i * 0.11, 0); step.castShadow = true; step.receiveShadow = true; bleacher.add(step);
  }
  exportRoot.add(bleacher);
}

/* =========================================================
   建筑：编号 1–18（局部坐标建模）
   ========================================================= */
function addBox(parent, w, h, d, mat, x, y, z, ry = 0, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); if (ry) m.rotation.y = ry;
  m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

function addCylinderFacade(parent, x, z, r, h, style, cols, rows, topMat = MAT.roofWhite, y0 = 0, seg = 40) {
  const geo = new THREE.CylinderGeometry(r, r, h, seg, 1, false);
  const side = getFacadeMat(style, cols, rows);
  const mesh = new THREE.Mesh(geo, [side, topMat, topMat]);
  mesh.position.set(x, y0 + h / 2, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); cylFacades.push({ mesh, r, h, y0 }); return mesh;
}

/* 1. 南门 */
function buildSouthGate() {
  const g = makeGroup(-11.0, 30.0, -0.245);
  const stoneCream = stdMat(0xe7ddc8, 0.86);
  const stoneTrim = stdMat(0xf4ecdc, 0.78);
  const graniteBase = stdMat(0x8d847a, 0.92);
  const redBand = DM.graniteRed || stdMat(0x7d2c25, 0.8);
  const ironMat = stdMat(0x2d3338, 0.55, 0.45);
  for (const sx of [-3.35, 3.35]) {
    addBox(g, uM(3.4), uM(0.85), uM(3.4), graniteBase, sx, uM(0.425), 0);
    addBox(g, uM(2.8), uM(6.15), uM(2.8), stoneCream, sx, uM(0.85 + 3.075), 0);
    for (const face of [1, -1]) {
      addBox(g, uM(1.5), uM(4.6), 0.028, redBand, sx, uM(3.95), face * (uM(1.4) + 0.012));
      addBox(g, 0.028, uM(4.6), uM(1.5), redBand, sx + face * (uM(1.4) + 0.012), uM(3.95), 0);
      addBox(g, uM(1.12), uM(0.42), 0.035, MAT.gold, sx, uM(5.55), face * (uM(1.4) + 0.02));
    }
    addBox(g, uM(3.25), uM(0.24), uM(3.25), stoneTrim, sx, uM(7.12), 0);
    addBox(g, uM(3.55), uM(0.22), uM(3.55), redBand, sx, uM(7.35), 0);
    addBox(g, uM(3.75), uM(0.24), uM(3.75), stoneTrim, sx, uM(7.58), 0);
    const wp = localToS(-11.0, 30.0, -0.245, sx, 0);
    addObbS(wp[0], wp[1], uM(3.5), uM(3.5), -0.245, 0, 2.75);
  }
  addBox(g, uM(22.4), uM(1.45), uM(2.6), stoneCream, 0, uM(6.925), 0);
  addBox(g, uM(23.0), uM(0.14), uM(2.95), redBand, 0, uM(6.24), 0);
  addBox(g, uM(23.4), uM(0.18), uM(3.1), redBand, 0, uM(7.74), 0);
  addBox(g, uM(23.8), uM(0.14), uM(3.4), stoneTrim, 0, uM(7.9), 0);
  const roof = new THREE.Mesh(makeGableGeometry(uM(24.8), uM(4.0), uM(1.05), 'x'), toDoubleSide(MAT.roofSlate));
  roof.position.set(0, uM(7.95), 0); roof.castShadow = true; roof.receiveShadow = true; g.add(roof);
  const plaqueBase = { w: uM(11.8), h: uM(1.18), bg: '#7f2b23', color: '#f8e8c4', border: '#d8b265', borderW: 6, font: '700 62px "Noto Serif SC","STKaiti","KaiTi",serif' };
  textPlate(g, '江西飞行学院', 0, uM(6.95), uM(1.3) + 0.035, plaqueBase);
  textPlate(g, '江西飞行学院', 0, uM(6.95), -(uM(1.3) + 0.035), { ...plaqueBase, ry: Math.PI });
  addBlock(g, 5.55, 0.55, 2.2, 2.2, 2.25, { style: 'cream', roofMat: MAT.roofSlate, eaveOut: 0.22 });
  addBox(g, 0.7, 0.9, 0.06, stdMat(0x315469, 0.2, 0.25), 5.55, 1.35, 1.67);
  addBox(g, 2.38, 0.16, 2.38, graniteBase, 5.55, 0.08, 0.55);
  const sideWall = (lx1, lx2, lz) => {
    const mid = (lx1 + lx2) / 2, len = Math.abs(lx2 - lx1);
    if (len < 0.05) return;
    addBox(g, len, uM(0.46), uM(0.54), redBand, mid, uM(0.23), lz);
    addBox(g, len, uM(0.07), uM(0.64), stoneTrim, mid, uM(0.495), lz);
    const nBar = Math.max(2, Math.round(len / uM(0.30)));
    for (let i = 0; i <= nBar; i++) {
      const bx = lx1 + (lx2 - lx1) * (i / nBar);
      addBox(g, uM(0.055), uM(1.28), uM(0.055), ironMat, bx, uM(0.53 + 0.64), lz);
    }
    addBox(g, len, uM(0.06), uM(0.08), ironMat, mid, uM(1.8), lz);
    const wp = localToS(-11.0, 30.0, -0.245, mid, lz);
    addObbS(wp[0], wp[1], len, uM(0.66), -0.245, 0, 0.72);
  };
  sideWall(-5.25, -3.35, 0.18);
  sideWall(3.35, 4.45, 0.55);
  TREE_EXCLUDE.push({ x: -11, z: 30.0, r: 5.6 });
}

/* 2. 综合楼（主楼） */
function buildMainBuilding() {
  const g = makeGroup(-20.5, 18.2, -0.22);

  // 中央玻璃门厅体量
  addBlock(g, 0, 0, 8.2, 5.8, 8.4, { style: 'whiteBlue', roofMat: MAT.roofWhite, eave: false });
  // 两翼
  addBlock(g, -6.15, 0, 4.2, 5.0, 6.6, { style: 'whiteBlue', roofMat: MAT.roofWhite, eaveOut: 0.3 });
  addBlock(g, 6.15, 0, 4.2, 5.0, 6.6, { style: 'whiteBlue', roofMat: MAT.roofWhite, eaveOut: 0.3 });
  // 两端红陶塔楼
  addBlock(g, -8.95, 0, 2.6, 5.5, 7.6, { style: 'redBrick', roofMat: MAT.warmWhite, eaveOut: 0.3 });
  addBlock(g, 8.95, 0, 2.6, 5.5, 7.6, { style: 'redBrick', roofMat: MAT.warmWhite, eaveOut: 0.3 });
  addBox(g, 2.9, 0.28, 5.85, MAT.warmWhite, -8.95, 7.86, 0);
  addBox(g, 2.9, 0.28, 5.85, MAT.warmWhite, 8.95, 7.86, 0);

  // 白色门框与挑檐
  for (const sx of [-3.95, 3.95]) {
    addBox(g, 0.68, 8.7, 0.72, MAT.warmWhite, sx, 4.35, 3.02);
  }
  addBox(g, 8.7, 0.98, 1.0, MAT.warmWhite, 0, 8.83, 3.02);
  addBox(g, 9.6, 0.34, 6.9, MAT.roofSlate, 0, 9.42, 0.2);
  addBox(g, 9.0, 0.2, 6.3, MAT.warmWhite, 0, 9.24, 0.2);

  // 中央玻璃幕墙与入口
  const glassMat = getFacadeMat('glass', 5, 5);
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(7.25, 7.3), glassMat);
  curtain.position.set(0, 4.45, 2.92); g.add(curtain);
  addBox(g, 4.6, 3.6, 0.26, getFacadeMat('glass', 3, 2), 0, 1.86, 3.15);
  // 台阶
  for (let i = 0; i < 4; i++) {
    addBox(g, 9.4 - i * 0.5, 0.42 - i * 0.1, 0.55, MAT.stone, 0, (0.42 - i * 0.1) / 2, 3.75 + i * 0.5);
  }

  // 两翼竖向白鳍
  for (const sx of [-6.15, 6.15]) {
    for (const dx of [-1.45, -0.48, 0.48, 1.45]) {
      addBox(g, 0.2, 6.25, 0.32, MAT.warmWhite, sx + dx, 3.2, 2.6);
    }
    addRooftopUnit(g, sx + 0.9, 6.86, -0.8, 1.1, 0.8, 0.42);
  }
  // 门框左侧竖排校名
  const vt = makeCanvasTexture(96, 640, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#d9b25c'; ctx.font = '700 70px "Noto Serif SC","STKaiti","KaiTi",serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const chars = '江西飞行学院'.split('');
    chars.forEach((ch, i) => ctx.fillText(ch, W / 2, 52 + i * 90));
  });
  const vplane = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 4.8), new THREE.MeshBasicMaterial({ map: vt, transparent: true, depthWrite: false, toneMapped: false }));
  vplane.position.set(-3.95, 4.5, 3.4); g.add(vplane);

  // 门前校名石
  const rockMat = stdMat(0x9d9c94, 0.98, 0, { flatShading: true });
  const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), rockMat);
  rock.scale.set(3.25, 1.26, 0.92); rock.position.set(0.6, 1.05, 6.3); rock.rotation.set(0.06, 0.25, 0.04); rock.castShadow = true; rock.receiveShadow = true; g.add(rock);
  const rock2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), rockMat); rock2.scale.set(0.95, 0.55, 0.62); rock2.position.set(-2.85, 0.5, 6.25); rock2.castShadow = true; g.add(rock2);
  const rock3 = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), rockMat); rock3.scale.set(0.72, 0.42, 0.5); rock3.position.set(4.0, 0.4, 6.15); rock3.castShadow = true; g.add(rock3);
  // 校名石题字
  const stoneTex = makeCanvasTexture(1024, 384, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#c5231e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 112px "Noto Serif SC","STKaiti","KaiTi",serif';
    ctx.fillText('江西飞行学院', W / 2, 120);
    ctx.font = '700 64px "Noto Serif SC","STKaiti","KaiTi",serif';
    ctx.fillText('进德修业 · 弘毅致远', W / 2, 270);
  });
  const stoneText = new THREE.Mesh(new THREE.PlaneGeometry(5.7, 2.14), new THREE.MeshBasicMaterial({ map: stoneTex, transparent: true, depthWrite: false, toneMapped: false }));
  stoneText.position.set(0.6, 1.42, 7.46); stoneText.rotation.x = -0.03; g.add(stoneText);

  // 门前两侧低矮花池
  for (const sx of [-5.2, 6.2]) {
    addBox(g, 3.2, 0.24, 1.35, MAT.hedge, sx, 0.14, 6.2);
  }
  TREE_EXCLUDE.push({ x: -20.5, z: 18.2, r: 12.4 });
  TREE_AVOID.push({ x0: -33.4, x1: -8.6, z0: 21.4, z1: 30.0 });
}

/* 3. 教学楼Ⅰ（一教） */
function buildTeaching1() {
  const g = makeGroup(-16.5, 10.0, -0.27);
  addBlock(g, 0, 2.25, 15.0, 3.0, 6.0, { style: 'whiteBlue', roofMat: MAT.roofSlate, pitch: true, ridge: 'x', pitchH: 1.5 });
  addBlock(g, 0, -2.35, 15.0, 3.0, 6.0, { style: 'whiteBlue', roofMat: MAT.roofSlate, pitch: true, ridge: 'x', pitchH: 1.5 });
  addBlock(g, 6.25, -0.05, 2.6, 4.5, 5.2, { style: 'cream', roofMat: MAT.roofWhite, eaveOut: 0.24 });
  addBlock(g, -6.25, -0.05, 2.6, 4.5, 5.2, { style: 'cream', roofMat: MAT.roofWhite, eaveOut: 0.24 });
  // 南翼入口门廊
  addBox(g, 3.4, 0.24, 1.5, MAT.warmWhite, 0.4, 3.45, 4.05);
  addBox(g, 0.28, 3.3, 0.4, MAT.warmWhite, -1.15, 1.65, 4.35);
  addBox(g, 0.28, 3.3, 0.4, MAT.warmWhite, 1.95, 1.65, 4.35);
  addBox(g, 3.8, 0.14, 1.0, MAT.stone, 0.4, 0.07, 4.7);
  textPlate(g, '教学楼Ⅰ（一教）', 0.4, 5.15, 3.79, { w: 3.9, h: 0.56, bg: '#21495c', color: '#f6edd9', border: '#d7b56d', borderW: 4, font: '700 86px "Noto Serif SC",serif' });
  addRooftopUnit(g, -4.2, 7.1, -2.4, 1.0, 0.7, 0.36);
  addRooftopUnit(g, 3.4, 7.1, -2.4, 1.0, 0.7, 0.36);
  addBox(g, 3.2, 0.12, 2.3, MAT.hedge, 0, 0.08, 0);
  TREE_EXCLUDE.push({ x: -16.5, z: 10.0, r: 10.0 });
}

/* 4. 图书馆 */
function buildLibrary() {
  const g = makeGroup(4.0, 7.4, 0);
  addBlock(g, 0, -0.3, 9.0, 6.4, 7.0, { style: 'library', roofMat: MAT.roofTerra, pitch: true, ridge: 'x', pitchH: 2.3 });
  addBlock(g, -6.65, -0.9, 4.6, 5.2, 5.6, { style: 'library', roofMat: MAT.roofTerra, pitch: true, ridge: 'x', pitchH: 1.55 });
  addBlock(g, 6.65, -0.9, 4.6, 5.2, 5.6, { style: 'library', roofMat: MAT.roofTerra, pitch: true, ridge: 'x', pitchH: 1.55 });
  addBlock(g, 0, -4.65, 7.2, 3.4, 5.4, { style: 'library', roofMat: MAT.roofTerra, pitch: true, ridge: 'x', pitchH: 1.4 });
  // 中央玻璃门厅
  addBlock(g, 0, 3.45, 4.8, 1.7, 7.0, { style: 'glass', roofMat: MAT.roofWhite, eaveOut: 0.38 });
  addBox(g, 0.34, 6.6, 0.4, MAT.warmWhite, -2.55, 3.3, 4.35);
  addBox(g, 0.34, 6.6, 0.4, MAT.warmWhite, 2.55, 3.3, 4.35);
  // 台阶
  for (let i = 0; i < 4; i++) {
    const hh = 0.46 - i * 0.11;
    addBox(g, 8.8 + i * 0.35, hh, 0.52, MAT.stone, 0, hh / 2, 4.55 + i * 0.5);
  }
  textPlate(g, '图书馆', 0, 6.25, 4.34, { w: 3.0, h: 0.72, bg: '#6e2b20', color: '#f9e9c8', border: '#d9b265', borderW: 5, font: '700 118px "Noto Serif SC",serif' });
  // 屋顶小气窗
  addBox(g, 1.1, 0.5, 0.8, MAT.roofTerra, -3.0, 8.75, -0.4);
  addBox(g, 1.1, 0.5, 0.8, MAT.roofTerra, 3.0, 8.75, -0.4);
  TREE_EXCLUDE.push({ x: 4.0, z: 7.4, r: 10.5 });
}

/* 5. 实验楼 */
function buildLab1() {
  const g = makeGroup(15.0, 31.0, -0.27);
  addBlock(g, 0, 0, 14.0, 3.4, 5.8, { style: 'lab', roofMat: MAT.roofSlate, eaveOut: 0.34 });
  addBlock(g, -4.9, -2.6, 5.4, 4.8, 5.2, { style: 'lab', roofMat: MAT.roofSlate, eaveOut: 0.3 });
  addSolarPanel(g, -2.0, 6.0, 0.55, 3.4, 1.4, 0);
  addSolarPanel(g, 2.3, 6.0, 0.55, 3.4, 1.4, 0);
  addRooftopUnit(g, 5.0, 5.96, -0.6, 1.0, 0.7, 0.36);
  addBox(g, 3.8, 0.2, 1.1, MAT.warmWhite, 1.0, 3.15, 1.95);
  addBox(g, 5.2, 0.14, 0.9, MAT.stone, 1.0, 0.07, 2.35);
  textPlate(g, '实验楼', 1.0, 4.78, 1.72, { w: 2.7, h: 0.6, bg: '#234c5c', color: '#f4ecd8', border: '#d7b56d', borderW: 4, font: '700 120px "Noto Serif SC",serif' });
  TREE_EXCLUDE.push({ x: 15.0, z: 31.0, r: 9.4 });
}

/* 6. 实验楼Ⅱ（二教） */
function buildLab2() {
  const g = makeGroup(21.5, 22.2, -0.22);
  addBlock(g, 0.8, 2.25, 12.6, 3.2, 6.0, { style: 'whiteBlue', roofMat: MAT.roofSlate, pitch: true, ridge: 'x', pitchH: 1.35 });
  addBlock(g, 0.2, -2.3, 11.6, 3.2, 6.0, { style: 'whiteBlue', roofMat: MAT.roofSlate, pitch: true, ridge: 'x', pitchH: 1.35 });
  addBlock(g, 1.2, 0, 2.8, 2.3, 4.4, { style: 'cream', roofMat: MAT.roofWhite, eaveOut: 0.22 });
  addBlock(g, -6.2, 0, 3.2, 6.2, 5.4, { style: 'whiteBlue', roofMat: MAT.roofSlate, pitch: true, ridge: 'z', pitchH: 1.2 });
  // 南楼入口门廊
  addBox(g, 3.6, 0.22, 1.4, MAT.warmWhite, 1.1, 3.45, 4.0);
  addBox(g, 0.28, 3.3, 0.38, MAT.warmWhite, -0.5, 1.65, 4.28);
  addBox(g, 0.28, 3.3, 0.38, MAT.warmWhite, 2.7, 1.65, 4.28);
  addBox(g, 4.0, 0.14, 0.9, MAT.stone, 1.1, 0.07, 4.65);
  textPlate(g, '实验楼Ⅱ（二教）', 1.1, 5.02, 3.86, { w: 3.9, h: 0.52, bg: '#21495c', color: '#f6edd9', border: '#d7b56d', borderW: 4, font: '700 74px "Noto Serif SC",serif' });
  addRooftopUnit(g, -1.6, 7.25, 2.25, 0.9, 0.6, 0.32);
  addRooftopUnit(g, 3.6, 7.25, -2.3, 0.9, 0.6, 0.32);
  addBox(g, 3.2, 0.12, 2.0, MAT.hedge, 1.2, 0.08, 0);
  TREE_EXCLUDE.push({ x: 21.5, z: 22.2, r: 9.2 });
}

