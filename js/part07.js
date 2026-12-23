/* 7. 科技楼 */
function buildScience() {
  const g = makeGroup(30.5, 14.5, 0.02);
  addBlock(g, 0, 0, 11.6, 6.2, 4.6, { style: 'whiteBlue', roofMat: MAT.roofWhite, eaveOut: 0.42 });
  addBlock(g, -5.0, -0.6, 4.4, 4.5, 5.3, { style: 'whiteBlue', roofMat: MAT.roofWhite, eaveOut: 0.3 });
  addBlock(g, 5.0, -0.6, 4.4, 4.5, 5.3, { style: 'whiteBlue', roofMat: MAT.roofWhite, eaveOut: 0.3 });
  // 玻璃圆厅
  addCylinderFacade(g, 0.55, -0.15, 2.85, 8.8, 'glass', 12, 6, MAT.roofWhite, 0, 40);
  // 圆厅顶环 + 采光穹顶
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.22, 3.22, 0.24, 44), MAT.roofWhite); disc.position.set(0.55, 8.92, -0.15); disc.castShadow = true; g.add(disc);
  const torus = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.15, 8, 44), MAT.warmWhite); torus.rotation.x = Math.PI / 2; torus.position.set(0.55, 8.82, -0.15); g.add(torus);
  const domeMat = stdMat(0x5e97ac, 0.18, 0.35, { transparent: true, opacity: 0.88 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.15, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.scale.y = 0.42; dome.position.set(0.55, 9.02, -0.15); g.add(dome);
  const domeRing = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.1, 6, 32), MAT.warmWhite); domeRing.rotation.x = Math.PI / 2; domeRing.position.set(0.55, 9.02, -0.15); g.add(domeRing);
  // 入口竖向格栅
  for (let i = -3; i <= 3; i++) addBox(g, 0.16, 4.15, 0.26, MAT.warmWhite, i * 1.15, 2.25, 3.2);
  for (let i = 0; i < 4; i++) addBox(g, 8.6 - i * 0.5, 0.42 - i * 0.1, 0.52, MAT.stone, 0, (0.42 - i * 0.1) / 2, 3.8 + i * 0.42);
  textPlate(g, '科技楼', 0, 4.4, 3.29, { w: 2.6, h: 0.62, bg: '#1e3f4e', color: '#f4ecd8', border: '#d7b56d', borderW: 4, font: '700 120px "Noto Serif SC",serif' });
  addRooftopUnit(g, -4.7, 5.06, -2.1, 0.9, 0.6, 0.32);
  addRooftopUnit(g, 4.4, 5.06, 0.9, 0.9, 0.6, 0.32);
  TREE_EXCLUDE.push({ x: 30.5, z: 14.5, r: 8.8 });
}

/* 8. 大学生活动中心 */
function buildActivityCenter() {
  const g = makeGroup(-26.0, -5.6, 0);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(5.45, 5.65, 0.32, 48), MAT.stone); base.position.y = 0.16; base.receiveShadow = true; base.castShadow = true; g.add(base);
  addCylinderFacade(g, 0, 0, 4.9, 3.55, 'cream', 12, 2, MAT.roofWhite, 0.3, 48);
  const roof1 = new THREE.Mesh(new THREE.CylinderGeometry(5.55, 5.55, 0.26, 52), MAT.roofWhite); roof1.position.y = 4.0; roof1.castShadow = true; g.add(roof1);
  // 放射状屋面梁
  for (let i = 0; i < 18; i++) {
    const a = i * Math.PI * 2 / 18;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.13, 0.22), MAT.warmWhite);
    beam.position.set(Math.cos(a) * 4.3, 4.2, Math.sin(a) * 4.3); beam.rotation.y = -a; beam.castShadow = true; g.add(beam);
  }
  // 上部玻璃鼓座
  addCylinderFacade(g, 0, 0, 3.2, 1.15, 'glass', 10, 1, MAT.roofWhite, 4.12, 40);
  const roof2 = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 3.85, 0.22, 44), MAT.roofWhite); roof2.position.y = 5.38; roof2.castShadow = true; g.add(roof2);
  const domeMat = stdMat(0x639bb0, 0.16, 0.35, { transparent: true, opacity: 0.9 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.78, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.scale.y = 0.55; dome.position.y = 5.47; g.add(dome);
  const dr = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.08, 6, 30), MAT.warmWhite); dr.rotation.x = Math.PI / 2; dr.position.y = 5.47; g.add(dr);
  // 入口台阶 & 标牌
  for (let i = 0; i < 3; i++) { const hh = 0.27 - i * 0.08; addBox(g, 4.8, hh, 0.52, MAT.stone, 0, hh / 2, 5.35 + i * 0.46); }
  addBox(g, 3.2, 0.3, 0.3, MAT.warmWhite, 0, 3.0, 4.75);
  textPlate(g, '大学生活动中心', 0, 2.45, 5.07, { w: 4.2, h: 0.58, bg: '#574737', color: '#f7ecd5', border: '#d6b36d', borderW: 4, font: '700 86px "Noto Serif SC",serif' });
  // 标牌支柱（藏在建筑前）
  addBox(g, 0.14, 1.7, 0.14, MAT.metalDark, -1.75, 1.0, 5.03);
  addBox(g, 0.14, 1.7, 0.14, MAT.metalDark, 1.75, 1.0, 5.03);
  TREE_EXCLUDE.push({ x: -26.0, z: -5.6, r: 7.9 });
}

/* 9. 商业街 */
function buildCommercial() {
  const g = makeGroup(-10.2, -9.4, 0);
  const shops = [
    { x: -5.4, w: 2.4, d: 2.1, h: 3.1, style: 'cream', awn: 0xa54a3b, dh: 0.08 },
    { x: -2.8, w: 2.5, d: 2.25, h: 3.35, style: 'whiteBlue', awn: 0x2f7a86, dh: -0.04 },
    { x: -0.1, w: 2.7, d: 2.35, h: 3.05, style: 'stone', awn: 0xc5923f, dh: 0.05 },
    { x: 2.65, w: 2.5, d: 2.15, h: 3.25, style: 'cream', awn: 0xa54a3b, dh: -0.03 },
    { x: 5.25, w: 2.3, d: 2.0, h: 2.95, style: 'whiteBlue', awn: 0x4f7d51, dh: 0.1 },
  ];
  for (const s of shops) {
    addBlock(g, s.x, 0, s.w, s.d, s.h, { style: s.style, roofMat: MAT.roofSlate, eaveOut: 0.16, ry: s.dh });
    const awn = addBox(g, s.w * 0.82, 0.09, 0.72, stdMat(s.awn, 0.8), s.x, 2.28, s.d / 2 + 0.33, s.dh);
    awn.rotation.x = -0.14;
    addBox(g, s.w * 0.55, 1.5, 0.06, getFacadeMat('glass', 2, 1), s.x, 1.05, s.d / 2 + 0.02, s.dh);
    addRooftopUnit(g, s.x, s.h + 0.16, -0.25, 0.55, 0.45, 0.22);
  }
  // 入口小牌坊
  addBox(g, 0.14, 3.4, 0.14, MAT.woodDark, 0.1, 1.7, 2.35);
  addBox(g, 0.14, 3.4, 0.14, MAT.woodDark, 3.0, 1.7, 2.35);
  addBox(g, 3.5, 0.14, 0.2, MAT.woodDark, 1.55, 3.4, 2.35);
  textPlate(g, '商业街', 1.55, 3.04, 2.38, { w: 2.4, h: 0.56, bg: '#78301f', color: '#f8ead0', border: '#d9b265', borderW: 4, font: '700 120px "Noto Serif SC",serif' });
  TREE_EXCLUDE.push({ x: -10.2, z: -9.4, r: 5.8 });
}

/* 10. 食堂 */
function buildCanteen() {
  const g = makeGroup(9.5, -16.45, 0.04);
  addBlock(g, -0.4, 0, 11.2, 4.9, 5.8, { style: 'whiteBlue', roofMat: MAT.roofSlate, pitch: true, ridge: 'x', pitchH: 2.05 });
  addBlock(g, 6.0, -0.2, 4.7, 5.2, 5.35, { style: 'whiteBlue', roofMat: MAT.roofSlate, pitch: true, ridge: 'z', pitchH: 1.55 });
  addBlock(g, -0.4, 2.75, 4.2, 1.1, 3.5, { style: 'glass', roofMat: MAT.roofSlate, eaveOut: 0.24 });
  // 入口台阶
  for (let i = 0; i < 3; i++) addBox(g, 6.4 - i * 0.5, 0.34 - i * 0.1, 0.46, MAT.stone, -0.4, (0.34 - i * 0.1) / 2, 3.45 + i * 0.4);
  textPlate(g, '食堂', -0.4, 4.84, 2.62, { w: 2.4, h: 0.66, bg: '#6e2a20', color: '#f9e9c8', border: '#d9b265', borderW: 4, font: '700 126px "Noto Serif SC",serif' });
  addBox(g, 1.2, 0.75, 0.8, MAT.metal, 3.2, 6.9, -1.2);
  addBox(g, 0.24, 1.0, 0.24, MAT.metalDark, -3.0, 7.4, -1.0);
  TREE_EXCLUDE.push({ x: 9.5, z: -16.45, r: 8.8 });
}

/* 11. 学生宿舍区 */
const DORM_DEFS = [
  { x: -53.0, z: -20.2, w: 8.0, ry: -0.26, h: 7.15 },
  { x: -43.0, z: -19.6, w: 8.2, ry: -0.22, h: 6.95 },
  { x: -32.5, z: -19.4, w: 8.2, ry: -0.22, h: 7.15 },
  { x: -21.5, z: -19.8, w: 8.4, ry: -0.22, h: 7.15 },
  { x: -11.0, z: -20.4, w: 8.2, ry: -0.22, h: 6.95 },
  { x: -0.5, z: -21.6, w: 8.2, ry: -0.20, h: 7.15 },
  { x: 10.0, z: -23.6, w: 7.8, ry: -0.20, h: 6.95 },
  { x: -48.0, z: -26.2, w: 8.0, ry: -0.26, h: 7.25 },
  { x: -37.5, z: -24.2, w: 8.2, ry: -0.24, h: 7.05 },
  { x: -26.5, z: -25.6, w: 8.4, ry: -0.22, h: 7.25 },
  { x: -16.0, z: -27.2, w: 8.2, ry: -0.22, h: 7.05 },
  { x: -5.5, z: -28.8, w: 8.2, ry: -0.20, h: 7.25 },
  { x: 5.8, z: -30.6, w: 7.8, ry: -0.20, h: 7.05 },
];

function buildDormitories() {
  DORM_DEFS.forEach((d, i) => {
    const g = makeGroup(d.x, d.z, d.ry);
    addBlock(g, 0, 0, d.w, 2.9, d.h, { style: 'dorm', roofMat: MAT.roofSlate, pitch: true, ridge: 'x', pitchH: 1.25 });
    // 单元入口小雨棚
    addBox(g, uM(2.0), 0.08, uM(1.3), MAT.warmWhite, 0, uM(2.3), 1.45 + uM(0.65));
    addBox(g, 1.5, 0.12, 0.48, MAT.stone, 0, 0.08, 1.8);
    if (i % 2 === 0) addRooftopUnit(g, d.w * 0.24, d.h + 1.15, -0.3, 0.7, 0.5, 0.28);
    TREE_EXCLUDE.push({ x: d.x, z: d.z, r: 4.85 });
  });
  // 宿舍区小广场 / 标识
  const sign = textPlate(exportRoot, '学生宿舍区', -21.0, 2.6, -18.4, { w: 3.4, h: 0.6, bg: '#5b4632', color: '#f8ecd4', border: '#d4b16a', borderW: 4, font: '700 110px "Noto Serif SC",serif' });
  addBox(exportRoot, 0.12, 2.5, 0.12, MAT.woodDark, -22.4, 1.25, -18.4);
  addBox(exportRoot, 0.12, 2.5, 0.12, MAT.woodDark, -19.6, 1.25, -18.4);
}

/* 12. 羽毛球馆 */
function buildBadminton() {
  const g = makeGroup(33.0, -38.2, 0.04);
  addBlock(g, 0, 0, 11.2, 7.8, 3.2, { style: 'cream', roofMat: MAT.roofMint, eave: false });
  const roof = new THREE.Mesh(makeBarrelGeometry(11.95, 8.6, 2.9, 'x', 18), MAT.roofMint);
  roof.position.set(0, 3.28, 0); roof.castShadow = true; roof.receiveShadow = true; g.add(roof);
  // 屋脊采光带
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.1, 0.32), MAT.warmWhite); ridge.position.set(0, 6.2, 0); g.add(ridge);
  // 入口玻璃门厅
  addBlock(g, 0, 3.92, 4.2, 0.55, 2.8, { style: 'glass', roofMat: MAT.roofMintTop, eaveOut: 0.2 });
  addBox(g, 5.2, 0.14, 0.9, MAT.stone, 0, 0.07, 4.55);
  textPlate(g, '羽毛球馆', 0, 3.62, 4.19, { w: 2.8, h: 0.6, bg: '#275a55', color: '#f7efdb', border: '#d6b46b', borderW: 4, font: '700 112px "Noto Serif SC",serif' });
  // 屋顶白色肋条（简化：两条横向亮带）
  for (const sx of [-3.2, 3.2]) addBox(g, 0.22, 0.14, 8.2, MAT.warmWhite, sx, 5.68, 0);
  TREE_EXCLUDE.push({ x: 33.0, z: -38.2, r: 8.6 });
}

/* 13. 培训中心 */
function buildTrainingCenter() {
  const g = makeGroup(56.5, -31.5, -0.08);
  addBlock(g, -2.0, -0.6, 10.0, 4.6, 7.8, { style: 'stone', roofMat: MAT.roofSlate, eaveOut: 0.36 });
  addBlock(g, 5.0, 1.2, 4.4, 8.4, 7.8, { style: 'stone', roofMat: MAT.roofSlate, eaveOut: 0.36 });
  addBlock(g, -2.0, 2.1, 3.8, 1.8, 3.9, { style: 'glass', roofMat: MAT.roofWhite, eaveOut: 0.3 });
  addBox(g, 4.8, 0.22, 1.4, MAT.warmWhite, -2.0, 4.05, 3.25);
  addBox(g, 0.3, 3.7, 0.38, MAT.warmWhite, -4.0, 1.85, 3.12);
  addBox(g, 0.3, 3.7, 0.38, MAT.warmWhite, 0.0, 1.85, 3.12);
  addBox(g, 6.0, 0.16, 1.2, MAT.stone, -2.0, 0.08, 3.6);
  textPlate(g, '培训中心', -2.0, 6.45, 1.74, { w: 3.3, h: 0.68, bg: '#39494c', color: '#f7ecd6', border: '#d5b169', borderW: 4, font: '700 112px "Noto Serif SC",serif' });
  // 屋顶设备与水箱
  addRooftopUnit(g, -4.2, 7.96, -0.8, 1.1, 0.8, 0.4);
  addRooftopUnit(g, 4.8, 7.96, 1.2, 0.9, 0.7, 0.36);
  // 内院小绿地点缀
  addBox(g, 2.6, 0.12, 2.2, MAT.hedge, 1.7, 0.07, 1.0);
  TREE_EXCLUDE.push({ x: 56.5, z: -31.5, r: 10.0 });
}

/* 14. 停机坪 */
function buildHelipad() {
  const g = makeGroup(56.0, -18.5, 0);
  addSpecialPlane(56.0, -18.5, 11.2, 11.2, makeHelipadTexture(), { y: 0.074, roughness: 0.92 });
  // 直升机
  const heli = makeHelicopterModel(1.02);
  heli.position.set(-0.5, 0.92, 0.4); heli.rotation.y = -0.62; exportRoot.add(heli);
  // 风向标
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.3, 6), MAT.metalDark); pole.position.set(60.3, 1.65, -23.0); pole.castShadow = true; exportRoot.add(pole);
  const sockMat = stdMat(0xe07a3f, 0.8);
  const sock = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.3, 10, 1, true), sockMat); sock.rotation.z = Math.PI / 2; sock.rotation.y = 0.4; sock.position.set(60.95, 3.2, -23.0); exportRoot.add(sock);
  addBox(exportRoot, 0.12, 2.5, 0.12, MAT.metalDark, 55.8, 1.25, -12.6);
  addBox(exportRoot, 0.12, 2.5, 0.12, MAT.metalDark, 57.6, 1.25, -12.6);
  textPlate(exportRoot, '停机坪', 56.7, 2.45, -12.58, { w: 2.2, h: 0.52, bg: '#244a5d', color: '#f5edda', border: '#d6b46b', borderW: 3, font: '700 112px "Noto Serif SC",serif' });
  TREE_EXCLUDE.push({ x: 56.0, z: -18.5, r: 8.8 });
  TREE_AVOID.push({ x0: 49.2, x1: 63.0, z0: -25.2, z1: -12.2 });
}

/* 15. 航空大楼（航空工程训练中心） */
function buildAviation() {
  const g = makeGroup(49.0, -1.0, 0);
  const cx = -1.5, cz = 0.5, R = 7.3, a0 = THREE.MathUtils.degToRad(165), a1 = THREE.MathUtils.degToRad(300);
  const N = 13;
  for (let i = 0; i < N; i++) {
    const a = a0 + (a1 - a0) * i / (N - 1);
    const px = cx + R * Math.cos(a), pz = cz + R * Math.sin(a);
    const ry = -(a + Math.PI / 2);
    addBlock(g, px, pz, 2.42, 2.35, 6.2, { style: 'glass', roofMat: MAT.roofWhite, eave: true, eaveOut: 0.15, ry });
  }
  // 弧形白色屋面
  const outerPts = [], innerPts = [];
  const segs = 24;
  for (let i = 0; i <= segs; i++) { const a = a0 + (a1 - a0) * i / segs; outerPts.push([cx + Math.cos(a) * 8.75, cz + Math.sin(a) * 8.75]); }
  for (let i = segs; i >= 0; i--) { const a = a0 + (a1 - a0) * i / segs; innerPts.push([cx + Math.cos(a) * 6.02, cz + Math.sin(a) * 6.02]); }
  const ringShape = shapeFromXZ([...outerPts, ...innerPts], false);
  const ringRoof = new THREE.Mesh(extrudeXZ(ringShape, 0.24), MAT.roofWhite);
  ringRoof.position.y = 6.38; ringRoof.castShadow = true; ringRoof.receiveShadow = true; g.add(ringRoof);
  // 东侧直翼与连接体
  addBlock(g, 4.7, -1.0, 3.8, 8.6, 5.8, { style: 'glass', roofMat: MAT.roofWhite, eaveOut: 0.32 });
  addBlock(g, 2.25, -5.25, 1.8, 2.2, 4.6, { style: 'glass', roofMat: MAT.roofWhite, eaveOut: 0.2 });
  // 屋檐与入口
  addBox(g, 4.6, 0.22, 1.4, MAT.roofWhite, 4.7, 5.95, 3.5);
  addBox(g, 4.8, 0.16, 1.2, MAT.stone, 4.7, 0.08, 3.95);
  // 前广场标牌
  addBox(g, 0.16, 2.1, 0.16, MAT.metalDark, -3.1, 1.05, 4.9);
  addBox(g, 0.16, 2.1, 0.16, MAT.metalDark, 0.4, 1.05, 4.9);
  textPlate(g, '航空大楼', -1.35, 2.05, 4.93, { w: 4.7, h: 1.16, bg: '#153c4a', color: '#f7eed8', border: '#d6b267', borderW: 5, font: '700 104px "Noto Serif SC",serif', sub: '航空工程训练中心', subFont: '500 42px "Noto Sans SC",sans-serif', subColor: '#e6cd98', dy: -24 });
  TREE_EXCLUDE.push({ x: 49.0, z: -1.0, r: 10.4 });
}

/* 16. 东门 */
function buildEastGate() {
  const g = makeGroup(65.0, 27.9, 0.267);
  const stoneCream = stdMat(0xe7ddc8, 0.86), stoneTrim = stdMat(0xf4ecdc, 0.78), graniteBase = stdMat(0x8d847a, 0.92);
  const redBand = DM.graniteRed || stdMat(0x7d2c25, 0.8);
  for (const sx of [-2.85, 2.85]) {
    addBox(g, uM(2.9), uM(0.7), uM(2.9), graniteBase, sx, uM(0.35), 0);
    addBox(g, uM(2.4), uM(4.95), uM(2.4), stoneCream, sx, uM(0.7 + 2.475), 0);
    addBox(g, uM(2.75), uM(0.2), uM(2.75), redBand, sx, uM(5.75), 0);
    addBox(g, uM(3.05), uM(0.22), uM(3.05), stoneTrim, sx, uM(5.96), 0);
    const wp = localToS(65.0, 27.9, 0.267, sx, 0);
    addObbS(wp[0], wp[1], uM(3.1), uM(3.1), 0.267, 0, 2.2);
  }
  addBox(g, uM(15.8), uM(1.15), uM(2.3), stoneCream, 0, uM(5.0 + 0.575), 0);
  addBox(g, uM(16.3), uM(0.16), uM(2.7), redBand, 0, uM(6.2), 0);
  addBox(g, uM(16.7), uM(0.14), uM(2.95), stoneTrim, 0, uM(6.35), 0);
  const roof = new THREE.Mesh(makeGableGeometry(uM(17.2), uM(3.4), uM(0.85), 'x'), toDoubleSide(MAT.roofSlate));
  roof.position.set(0, uM(6.4), 0); roof.castShadow = true; roof.receiveShadow = true; g.add(roof);
  const epOpt = { w: uM(4.6), h: uM(0.98), bg: '#7f2b23', color: '#f8e8c4', border: '#d8b265', borderW: 6, font: '700 124px "Noto Serif SC","KaiTi",serif' };
  textPlate(g, '东门', 0, uM(5.58), uM(1.15) + 0.03, epOpt);
  textPlate(g, '东门', 0, uM(5.58), -(uM(1.15) + 0.03), { ...epOpt, ry: Math.PI });
  addBlock(g, 4.8, -1.2, 2.2, 2.2, 2.2, { style: 'cream', roofMat: MAT.roofSlate, eaveOut: 0.2 });
  {
    const mid = (2.85 + 3.7) / 2, len = 3.7 - 2.85;
    addBox(g, len, uM(0.95), uM(0.5), stoneCream, mid, uM(0.475), -0.55);
    addBox(g, len, uM(0.08), uM(0.6), stoneTrim, mid, uM(0.99), -0.55);
    const wp = localToS(65.0, 27.9, 0.267, mid, -0.55);
    addObbS(wp[0], wp[1], len, uM(0.6), 0.267, 0, 0.45);
  }
  TREE_EXCLUDE.push({ x: 65.0, z: 27.9, r: 5.6 });
}

/* ---------- 综合楼前的展示小飞机 ---------- */
// 初教六展示模型由漫游细节包中的 buildDisplayPlane 统一构建


/* ---------- 静态小品：公交站、凉亭、栈桥、花坛 ---------- */
function buildStaticProps() {
  addBusStop(-62.7, 7.6, -Math.PI / 2);
  addPavilion(-6.5, -2.5, 0.4);
  addFlowerBed(-16.0, 28.8, 1.0, 3.0, 0);
  addFlowerBed(-6.0, 28.8, 1.0, 3.0, 0);
  addFlowerBed(-4.6, 15.0, 2.0, 0.7, 0);
  addFlowerBed(11.4, 15.0, 2.0, 0.7, 0);
  addFlowerBed(-19.5, 23.4, 2.6, 0.7, -0.22);
  TREE_EXCLUDE.push({ x: -62.7, z: 7.6, r: 3.0 }, { x: -6.5, z: -2.5, r: 3.2 }, { x: 8.0, z: 0.0, r: 1.8 });
}

/* ---------- 动态小品：路灯、长椅、车辆、睡莲 ---------- */
function buildDynamicProps() {
  for (const [x, z] of lampPositions) addLamp(x, z, 2.35);
  addBench(5.7, 2.0, 0.04);
  addBench(13.4, 1.8, 0.02);
  addBench(21.0, 1.4, -0.1);
  addBench(-5.0, 1.1, 0.55);
  addBench(-30.8, -13.0, 0.3);
  // 航空大楼前停车场
  addCar(58.17, 3.3, Math.PI / 2, 'white');
  addCar(60.25, 3.3, Math.PI / 2, 'teal');
  addCar(61.29, 7.9, -Math.PI / 2, 'silver');
  // 培训中心停车区
  addCar(63.91, -24.9, Math.PI / 2, 'white');
  addCar(65.99, -24.9, Math.PI / 2, 'blue');
  addCar(62.87, -20.3, -Math.PI / 2, 'red');
  addLilyPads();
}

/* =========================================================
   UI / 交互 / 相机 / 动画 / 导出
   ========================================================= */
const markersEl = $('#labels');

const detailEl = $('#detail');

const hintEl = $('#hint');

const tooltipEl = $('#tooltip');

const toastEl = $('#toast');

const compassEl = $('#mmCompass');

let markers = {}, listItems = {}, chips = {};

let pickProxies = [], pickByUuid = {};

let toastTimer = 0;

function showToast(msg, dur = 2800) {
  toastEl.textContent = msg; toastEl.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), dur);
}

