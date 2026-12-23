function makeBulletinBoard(x, z, themeIdx, ry = 0) {
  const y = groundS(x, z);
  const themes = [
    { bg: '#b8392e', head: '校园通知', lines: ['2026 年航空文化节活动安排', '图书馆期末开放时间调整', '卧龙校区交通安全倡议书'] },
    { bg: '#1f5f8b', head: '社团招新', lines: ['飞行爱好者协会 · 等你来', '航模队秋季招新开始啦', '青年志愿者协会招募令'] },
    { bg: '#3b7d4c', head: '学风建设', lines: ['明德博学 知行合一', '诚信考试 从我做起', '书香江飞 阅读打卡季'] },
  ];
  const th = themes[themeIdx % themes.length];
  const tex = makeCanvasTexture(768, 512, (ctx, W, H) => {
    ctx.fillStyle = '#f4efe2'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = th.bg; ctx.fillRect(0, 0, W, 104);
    ctx.fillStyle = '#fff6dc'; ctx.font = '900 62px "Noto Serif SC","KaiTi",serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(th.head, 34, 54);
    ctx.font = '600 28px sans-serif'; ctx.textAlign = 'right'; ctx.fillText('江西飞行学院', W - 28, 56);
    th.lines.forEach((line, i) => {
      const bx = 30 + i * 240;
      ctx.fillStyle = i === 0 ? '#fff8e7' : '#ffffff'; ctx.fillRect(bx, 128, 224, 346);
      ctx.strokeStyle = 'rgba(60,50,40,.25)'; ctx.lineWidth = 3; ctx.strokeRect(bx, 128, 224, 346);
      ctx.fillStyle = i === 0 ? '#d4b06a' : '#8fc1d8'; ctx.fillRect(bx + 12, 140, 200, 128);
      // 小插画方块
      ctx.fillStyle = th.bg; ctx.beginPath(); ctx.arc(bx + 112, 204, 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = '800 34px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(['航', '团', '学'][i], bx + 112, 206);
      ctx.fillStyle = '#2c3338'; ctx.font = '700 22px "Noto Sans SC",sans-serif';
      const shortL = line.length > 9 ? line.slice(0, 9) : line;
      ctx.fillText(shortL, bx + 112, 306);
      ctx.fillStyle = '#8b8f92';
      for (let r = 0; r < 5; r++) ctx.fillRect(bx + 22, 334 + r * 22, 180 - (r % 2) * 36, 6);
    });
  });
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; exportRoot.add(g);
  for (const sx of [-0.56, 0.56]) addBox(g, 0.06, 0.92, 0.06, stdMat(0x35594c, 0.7), sx, 0.46, 0);
  addBox(g, 1.28, 0.72, 0.08, stdMat(0x35594c, 0.7), 0, 0.96, 0);
  addBox(g, 1.36, 0.06, 0.2, MAT.roofSlate, 0, 1.35, 0);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 }));
  pl.position.set(0, 0.96, 0.045); g.add(pl);
  addObbS(x, z, 1.28, 0.12, ry, y, 1.4);
}

function makeBikeShed(x, z, ry, count = 10, withRoof = true) {
  // 自行车棚 + 一排共享单车/自行车
  const y = groundS(x, z);
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; exportRoot.add(g);
  const lenS = (count + 1) * 0.26;
  if (withRoof) {
    // 立柱与半透明浅蓝雨棚顶
    for (const lx of [-lenS / 2 + 0.1, lenS / 2 - 0.1]) for (const lz of [-0.38, 0.38]) {
      const [wx, wz] = localToS(x, z, ry, lx, lz);
      B_CAMPUS.cyl(DM.steel, wx, y + 0.36, wz, 0.018, 0.02, 0.72, 6);
    }
    const [rx, rz] = localToS(x, z, ry, 0, 0);
    B_CAMPUS.box(stdMat(0x8ab8c9, 0.35, 0.2), rx, y + 0.73, rz, lenS + 0.1, 0.03, 0.92, ry, -0.08, 0);
  }
  const colors = [0x2b8ad4, 0xf0b429, 0x39a86b, 0xeceae2, 0xd9534f, 0x2b8ad4, 0xf0b429, 0x39a86b];
  const wheelG = new THREE.TorusGeometry(0.115, 0.014, 6, 14); wheelG.rotateY(Math.PI / 2);
  for (let i = 0; i < count; i++) {
    const lx = -lenS / 2 + 0.26 + i * 0.26;
    const bry = ry + (hash2(i, 31) - 0.5) * 0.14;
    const [bx, bz] = localToS(x, z, ry, lx, 0);
    const fm = stdMat(colors[i % colors.length], 0.55, 0.2);
    // 两个车轮（绕局部 x 轴转 90 后平面朝 x，即车沿 z 方向停）
    for (const wzOff of [-0.21, 0.21]) {
      const [wx, wz] = localToS(bx, bz, bry, 0, wzOff);
      B_CAMPUS.add(MAT.dark, wheelG, matYawLocal(wx, y + 0.115, wz, 1, 1, 1, bry), { cast: false });
    }
    // 车架横梁与立管
    B_CAMPUS.beam(fm, ...localToS3(bx, bz, bry, 0, 0.2, -0.18), ...localToS3(bx, bz, bry, 0, 0.26, 0.15), 0.02, { cast: false });
    B_CAMPUS.beam(fm, ...localToS3(bx, bz, bry, 0, 0.12, 0.18), ...localToS3(bx, bz, bry, 0, 0.3, -0.02), 0.02, { cast: false });
    // 车座与车把
    B_CAMPUS.box(MAT.dark, ...localToS3(bx, bz, bry, 0, 0.31, -0.13), 0.07, 0.025, 0.1, bry, 0, 0, { cast: false });
    B_CAMPUS.box(MAT.dark, ...localToS3(bx, bz, bry, 0, 0.32, 0.19), 0.2, 0.02, 0.025, bry, 0, 0, { cast: false });
  }
  addObbS(x, z, lenS, 0.55, ry, y, 0.85);
}

function buildRoadFurniture() {
  // 卧龙路与学府大道中心双黄线 + 白色车道虚线
  function laneLines(roadName, doubleYellow = true) {
    const rc = roadCurves[roadName]; if (!rc) return;
    const n = Math.floor(rc.len / 0.65);
    for (let i = 1; i < n - 1; i++) {
      const t = i / n, p = rc.curve.getPointAt(t), tan = rc.curve.getTangentAt(t);
      const nx = -tan.z, nz = tan.x, ry = segRy(0, 0, tan.x, tan.z);
      // 路侧白实线（两侧）
      for (const s of [-1, 1]) {
        const off = s * (rc.width / 2 - 0.18);
        B_CAMPUS.box(DM.whiteLine, p.x + nx * off, 0.0638, p.z + nz * off, 0.62, 0.004, 0.045, ry, 0, 0, { cast: false, recv: false });
      }
      if (doubleYellow) {
        for (const s of [-1, 1]) {
          B_CAMPUS.box(DM.yellowLine, p.x + nx * s * 0.1, 0.0638, p.z + nz * s * 0.1, 0.66, 0.004, 0.045, ry, 0, 0, { cast: false, recv: false });
        }
      }
      if (i % 2 === 0) {
        for (const lane of [-1.28, 1.28]) {
          B_CAMPUS.box(DM.whiteLine, p.x + nx * lane, 0.0638, p.z + nz * lane, 0.42, 0.004, 0.04, ry, 0, 0, { cast: false, recv: false });
        }
      }
    }
  }
  laneLines('卧龙路', true);

  // 减速带（卧龙岗各路口）
  const bumps = [
    [-11, 35.6, 1.325], [-13.8, 32.5, 1.325], [58.5, 33.2, 1.32], [2.7, 27.2, 0.32], [-63.8, -8.5, Math.PI / 2 + 0.04],
  ];
  for (const [x, z, ry] of bumps) {
    B_CAMPUS.box(DM.bump, x, 0.064, z, 0.22, 0.028, 4.4, ry);
  }

  // 停车位划线与车轮挡（航空停车场与培训中心停车场）
  function parkingBays(cx, cz, w, d, rows) {
    const bayW = 1.04, bayD = 2.15;
    for (const rz of rows) {
      const x0 = cx - w / 2 + 0.65;
      const nBays = Math.floor((w - 1.0) / bayW);
      for (let b = 0; b <= nBays; b++) {
        const bx = x0 + b * bayW;
        B_CAMPUS.box(DM.whiteLine, bx, 0.046, rz, 0.032, 0.005, bayD, 0, 0, 0, { cast: false, recv: false });
        if (b < nBays) {
          B_CAMPUS.box(DM.whiteLine, bx + bayW / 2, 0.046, rz - bayD / 2, bayW, 0.005, 0.035, 0, 0, 0, { cast: false, recv: false });
          // 车轮定位器
          B_CAMPUS.box(MAT.stoneDark, bx + bayW * 0.5, 0.062, rz - bayD / 2 + 0.22, 0.48, 0.045, 0.07);
        }
      }
    }
  }
  parkingBays(60.2, 5.6, 6.4, 7.4, [3.3, 7.9]);
  parkingBays(64.6, -22.6, 5.8, 8.0, [-20.3, -24.9]);

  // 路口导向牌
  makeDirectionPost(-13.8, 28.4, [{ text: '综合楼', dir: '←' }, { text: '图书馆', dir: '→' }, { text: '卧龙湖', dir: '→' }], -0.2);
  makeDirectionPost(-3.2, 16.6, [{ text: '一教 · 图书馆', dir: '←' }, { text: '科技楼', dir: '→' }, { text: '实验楼', dir: '→' }], 0.4);
  makeDirectionPost(5.2, 24.4, [{ text: '南门', dir: '↓' }, { text: '实验楼', dir: '→' }, { text: '图书馆', dir: '↑' }], 0.1);
  makeDirectionPost(33.5, 4.4, [{ text: '图书馆', dir: '←' }, { text: '航空大楼', dir: '→' }, { text: '东门', dir: '→' }], -0.3);
  makeDirectionPost(36.2, -12.2, [{ text: '科技楼', dir: '←' }, { text: '停机坪', dir: '→' }, { text: '羽毛球馆', dir: '↑' }], 0.5);
  makeDirectionPost(-30.5, -14.2, [{ text: '运动场', dir: '←' }, { text: '学生宿舍', dir: '↓' }, { text: '食堂', dir: '→' }], 0.0);
  makeDirectionPost(-61.8, -13.8, [{ text: '羽毛球馆', dir: '↑' }, { text: '宿舍区', dir: '→' }, { text: '网球场', dir: '↓' }], 1.5);
  makeDirectionPost(47.5, 24.0, [{ text: '东门', dir: '→' }, { text: '航空大楼', dir: '↑' }, { text: '食堂', dir: '←' }], -0.2);
  makeDirectionPost(17.5, 3.0, [{ text: '图书馆', dir: '→' }, { text: '食堂', dir: '↑' }, { text: '商业街', dir: '←' }], 0.2);

  // 公告栏（生活区与主干道旁）
  makeBulletinBoard(-6.0, 27.4, 0, -0.245);
  makeBulletinBoard(-5.6, 21.2, 1, 0.25);
  makeBulletinBoard(8.4, 12.0, 0, 0);
  makeBulletinBoard(-28.0, -13.4, 1, 0.0);
  makeBulletinBoard(-19.8, -15.2, 2, -0.22);
  makeBulletinBoard(-12.4, -12.4, 1, 0);
  makeBulletinBoard(12.4, -19.0, 0, 0.04);
  makeBulletinBoard(-38.5, 6.8, 2, 1.2);

  // 垃圾桶对（路灯附近与路口）
  const binSpots = [
    [-9.2, 28.5], [-3.6, 16.0], [1.6, 14.9], [10.6, 14.6], [-14.5, 24.6], [-25.2, 25.4],
    [5.6, -18.8], [16.8, -19.0], [26.2, -16.5], [34.6, -7.6], [29.5, 4.8], [16.5, 4.8],
    [-6.2, 4.6], [-18.8, 2.6], [-31.8, 3.2], [-40.4, -4.8], [-52.4, -14.8], [-44.5, -17.6],
    [-24.5, -17.8], [-12.5, -18.6], [18.5, -22.2], [30.2, -33.8], [44.8, -32.0], [50.8, 7.8],
    [62.4, 26.0], [35.8, 23.2],
  ];
  binSpots.forEach(([x, z], i) => { if (!pointInPoly(x, z, LAKE_PTS) && !pointInPoly(x, z, POND_PTS)) makeTrashBinPair(x, z, (i % 3 - 1) * 0.3); });

  // 自行车棚与停车排（宿舍楼下、教学楼边、图书馆东侧、活动中心）
  makeBikeShed(-24.0, -17.2, -0.22, 10, true);
  makeBikeShed(-13.8, -17.8, -0.22, 10, true);
  makeBikeShed(-2.5, -19.0, -0.2, 12, true);
  makeBikeShed(-39.5, -17.0, -0.22, 10, false);
  makeBikeShed(8.5, -20.8, -0.2, 8, false);
  makeBikeShed(10.8, 7.0, Math.PI / 2, 12, true);
  makeBikeShed(-10.2, 8.8, 1.25, 10, true);
  makeBikeShed(-22.5, -1.2, 0.15, 10, false);
  makeBikeShed(25.5, 18.0, 0.1, 10, true);

  // 商业街外摆遮阳伞与咖啡桌（商业街连接路南侧店面前）
  buildCafeUmbrellas();

  // 宿舍、教学楼等空调外机点缀
  buildACForBlocks();

  // 校园主要路灯加密（宿舍区与操场周边）
  const extraLamps = [
    [-45, -22.6], [-32, -23.2], [-20, -24.4], [-8, -25.8], [4, -28.2],
    [-51, -9.8], [-36, -8.8], [-58.5, 2.5], [23, -12.5], [22, -3.2], [28, -0.8],
    [-3.5, -3.6], [-12, -5.2], [44, 22.5], [55, 25.6], [19.5, 15.2], [-18, 13.8],
  ];
  for (const [x, z] of extraLamps) if (!pointInPoly(x, z, LAKE_PTS)) addBatchLamp(B_CAMPUS, x, z, 1.85);
}

function buildCafeUmbrellas() {
  // 商业街在 (-10.2, -9.4)，店面前沿 z≈-7.6 到 -6.2 区域（商业街连接路在 z≈-10.8 南侧，店面前广场北侧 z≈-7.6）
  // 查店面前方：商业街 group z=-9.4，店铺沿 local x 排布、店门朝 +z（南）？前面分析 textPlate 在局部 +z 侧，街门牌坊在 z_local=+2.35 → 店正面朝南 z≈-7.05
  // 因此在南侧 z=-6.4? 不，-9.4 + 2.35 = -7.05，朝南是 +z 增大（-6.0）。商业街连接路在 z≈-10.8（北侧）。为保证外摆不挡路，放在东西两端与店间空隙 z_local≈2.2（z≈-7.2）靠近牌坊内侧
  const spots = [[-14.6, -6.2], [-13.2, -5.85], [-7.6, -6.0], [-6.2, -5.8]];
  for (const [x, z] of spots) {
    if (pointInPoly(x, z, LAKE_PTS)) continue;
    const y = groundS(x, z);
    B_CAMPUS.cyl(MAT.woodDark, x, y + 0.24, z, 0.018, 0.02, 0.48, 8);
    B_CAMPUS.cyl(stdMat(0xf0e6d0, 0.8), x, y + 0.46, z, 0.24, 0.25, 0.025, 14); // 桌面
    B_CAMPUS.cyl(DM.metalDark, x, y + 0.56, z, 0.012, 0.014, 1.12, 6); // 伞杆
    B_CAMPUS.cyl(stdMat(0xc9483b, 0.85), x, y + 1.18, z, 0.02, 0.62, 0.28, 8); // 红遮阳伞
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + 0.4;
      B_CAMPUS.box(MAT.wood, x + Math.cos(a) * 0.38, y + 0.2, z + Math.sin(a) * 0.38, 0.15, 0.4 * 0.9, 0.15, a);
    }
    addCylS(x, z, 0.24, 0, 1.3);
  }
}

/* ---------- 航空特色增强：初教六展示机、停机坪灯光与风斗、塞斯纳高翼机 ---------- */
function buildCJ6DisplayModel() {
  // 初教六（CJ-6）教练机：红/白涂装、黄边红五星机徽、星型气冷发动机螺旋桨、前三点起落架
  // 模型以“米”为单位构建，机头朝局部 +Z，再整体缩放 1/WORLD_S 放入 exportRoot（或直接把组缩放 1/WORLD_S 后位置放沙盒坐标）
  const g = new THREE.Group();
  const white = stdMat(0xf6f4ed, 0.36, 0.12), red = stdMat(0xc9312b, 0.4, 0.1), redD = stdMat(0xa8251f, 0.5, 0.1);
  const glass = stdMat(0x2a536b, 0.12, 0.5, { transparent: true, opacity: 0.92 });
  const metal = stdMat(0x9aa3a8, 0.3, 0.6), dark = stdMat(0x262d31, 0.7);
  const addM = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz);
    m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  };
  // 机身（沿 z 轴锥形圆柱：前端粗 0.72 接发动机罩、后端细 0.42 收尾椎）
  const fuse = new THREE.CylinderGeometry(0.72, 0.42, 6.4, 20); fuse.rotateX(Math.PI / 2);
  addM(fuse, white, 0, 1.85, 0.4);
  // 红色机腹与机背条纹（初教六经典红白涂装）
  const belly = new THREE.CylinderGeometry(0.46, 0.68, 4.4, 16); belly.rotateX(Math.PI / 2);
  addM(belly, red, 0, 1.66, 1.2, 0, 0, 0, 1.02, 0.62, 1);
  // 发动机整流罩（红色圆筒）与排气短管
  const cowl = new THREE.CylinderGeometry(0.72, 0.76, 1.35, 20); cowl.rotateX(Math.PI / 2);
  addM(cowl, red, 0, 1.85, 4.1);
  addM(new THREE.TorusGeometry(0.7, 0.045, 8, 24), metal, 0, 1.85, 4.78);
  // 螺旋桨整流罩（白色尖锥）与三叶螺旋桨
  addM(new THREE.ConeGeometry(0.34, 0.85, 16), white, 0, 1.85, 5.2, Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 0.06), dark);
    blade.position.set(0, 0, 0);
    const holder = new THREE.Group(); holder.position.set(0, 1.85, 4.86); holder.rotation.z = i * Math.PI * 2 / 3;
    blade.position.y = 1.05; blade.rotation.y = 0.28; holder.add(blade); g.add(holder);
  }
  // 尾椎与尾翼（垂尾红色、平尾红白）
  addM(new THREE.ConeGeometry(0.43, 2.8, 18), white, 0, 1.85, -3.75, -Math.PI / 2);
  // 垂尾（沿机身纵轴 Z、高度 Y 的梯形拉伸件，厚度沿 X）
  const finGeo = verticalFinGeo([[-2.35, 2.05], [-4.05, 4.2], [-4.9, 4.12], [-4.95, 1.98]], 0.09);
  addM(finGeo, red, 0, 0, 0);
  // 垂尾黄色编号色块
  addM(new THREE.BoxGeometry(0.11, 0.78, 0.62), stdMat(0xf5d45a, 0.5), 0, 3.15, -3.55, 0.22);
  // 水平尾翼
  addM(new THREE.BoxGeometry(3.6, 0.1, 1.15), white, 0, 2.05, -3.95);
  for (const s of [-1, 1]) addM(new THREE.BoxGeometry(0.35, 0.11, 1.16), red, s * 1.65, 2.05, -3.95);

  // 下单翼（梯形翼面，略微上反角 3°）— 初教六机翼展约 10.2m
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(makeTaperedWing(4.6, 1.85, 1.05, 0.14), white);
    wing.position.set(s * 0.62, 1.48, 1.15);
    wing.scale.x = s;
    wing.rotation.z = s * 0.045;
    wing.castShadow = true; wing.receiveShadow = true; g.add(wing);
    // 红色翼尖与翼上红星机徽贴花
    addM(new THREE.BoxGeometry(0.45, 0.13, 1.12), red, s * 5.05, 1.72, 0.85, 0, s * 0.08, s * 0.045);
    // 机翼后缘副翼红条
    addM(new THREE.BoxGeometry(3.2, 0.04, 0.12), redD, s * 2.8, 1.56, 0.42, 0, 0, s * 0.045);
    const starTex = makeStarDecalTex();
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: starTex, transparent: true, depthWrite: false, toneMapped: false }));
    decal.rotation.x = -Math.PI / 2; decal.position.set(s * 3.3, 1.64, 1.1); g.add(decal);
  }

  // 气泡串列座舱盖（前后双座水滴形）+ 座舱框架条
  addM(new THREE.SphereGeometry(0.62, 20, 14), glass, 0, 2.42, 0.55, 0, 0, 0, 0.88, 0.85, 2.65);
  for (const zz of [-0.55, 0.45, 1.45]) {
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.025, 6, 20, Math.PI), white);
    frame.position.set(0, 2.4, zz); frame.scale.set(0.95, 0.88, 1); g.add(frame);
  }
  addM(new THREE.BoxGeometry(0.05, 0.04, 3.0), white, 0, 2.92, 0.5);

  // 前三点起落架（主轮在翼根下方，前轮到机头下）
  const tireG = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16); tireG.rotateZ(Math.PI / 2);
  for (const s of [-1, 1]) {
    addM(tireG, dark, s * 1.25, 0.34, 1.35);
    addM(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 10), metal, s * 1.25, 0.34, 1.35, 0, 0, Math.PI / 2);
    addM(new THREE.CylinderGeometry(0.055, 0.065, 1.15, 8), metal, s * 1.1, 0.95, 1.35, 0, 0, s * 0.28);
  }
  addM(new THREE.CylinderGeometry(0.26, 0.26, 0.2, 14), dark, 0, 0.26, 3.45, 0, 0, Math.PI / 2);
  addM(new THREE.CylinderGeometry(0.045, 0.05, 1.2, 8), metal, 0, 0.9, 3.45, 0.15);
  // 空速管与机腹天线
  addM(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 6), metal, -3.6, 1.6, 1.6, Math.PI / 2);
  addM(new THREE.BoxGeometry(0.04, 0.4, 0.25), red, 0, 1.12, -1.5);

  // 机侧红色五角星机徽（两侧）
  const starSideTex = makeStarDecalTex(true);
  for (const s of [-1, 1]) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), new THREE.MeshBasicMaterial({ map: starSideTex, transparent: true, depthWrite: false, toneMapped: false }));
    d.position.set(s * 0.7, 1.98, -1.8); d.rotation.y = s * Math.PI / 2; g.add(d);
  }
  return g;
}

function verticalFinGeo(ptsZY, thickness) {
  // ptsZY: [[z, y], ...] 逆时针
  // 目标映射：厚度沿 X，高度沿 Y，机身纵轴沿 Z
  const pts2 = ptsZY.map(([z, y]) => new THREE.Vector2(-z, y));
  const sh = new THREE.Shape(pts2);
  const gg = new THREE.ExtrudeGeometry(sh, { depth: thickness, bevelEnabled: false });
  gg.rotateY(Math.PI / 2);
  gg.translate(-thickness / 2, 0, 0);
  return gg;
}

