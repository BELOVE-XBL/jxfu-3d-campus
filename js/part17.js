function makeTaperedWing(span, rootChord, tipChord, thick) {
  // 沿局部 +X 延伸 span 的梯形机翼薄板（带翼型厚度感）
  const shape = new THREE.Shape();
  shape.moveTo(0, rootChord * 0.5); shape.lineTo(span, tipChord * 0.5 - 0.18);
  shape.lineTo(span, -tipChord * 0.5 - 0.18); shape.lineTo(0, -rootChord * 0.5); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 });
  geo.rotateX(Math.PI / 2); // 映射到 X-Z 平面，厚度沿 Y
  geo.translate(0, thick / 2, 0);
  return geo;
}

function makeStarDecalTex(withRing) {
  return makeCanvasTexture(256, 256, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, r = 108;
    g.fillStyle = '#f4c542';
    const star = (rad, col) => {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 === 0 ? rad : rad * 0.382;
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath(); g.fillStyle = col; g.fill();
    };
    star(r, '#f4c542'); star(r * 0.86, '#c9312b');
  });
}

function buildDisplayPlane() {
  // 替换原小飞机：在航空大楼前广场（49.5, 5.8）放置 1:1 初教六教练机（红白涂装）+ 铭牌
  const sx = 45.6, sz = 6.2, ry = -0.55;
  const y = groundS(sx, sz);
  // 地面展示矮台（扁平混凝土八角台，不挡近观）
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.5, 0.12, 8), MAT.stone);
  pad.position.set(sx, y + 0.06, sz); pad.rotation.y = ry; pad.receiveShadow = true; pad.castShadow = true; exportRoot.add(pad);
  groundCircles.push({ x: sx, z: sz, r: 4.38, y: y + 0.12 });

  const plane = buildCJ6DisplayModel();
  const holder = new THREE.Group();
  holder.position.set(sx, y + 0.12, sz);
  holder.rotation.y = ry;
  plane.scale.setScalar(1 / WORLD_S); // 内部是米制，放进沙盒单位组需除以 WORLD_S
  holder.add(plane);
  exportRoot.add(holder);

  // 碰撞（与 Three.js rotation.y 一致的 OBB：w 沿局部 X、 d 沿局部 Z）
  addObbS(sx, sz, 1.5 / WORLD_S, 9.6 / WORLD_S, ry, 0, 3.2 / WORLD_S);   // 机身
  addObbS(sx, sz, 10.2 / WORLD_S, 1.85 / WORLD_S, ry, 1.35 / WORLD_S, 0.4 / WORLD_S); // 机翼（不能穿机翼）

  // 铭牌立牌（面向广场）
  const plaqueTex = makeCanvasTexture(1024, 512, (ctx, W, H) => {
    ctx.fillStyle = '#18323b'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#d5af60'; ctx.lineWidth = 10; ctx.strokeRect(16, 16, W - 32, H - 32);
    ctx.fillStyle = '#f2d189'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 96px "Noto Serif SC","KaiTi",serif'; ctx.fillText('初教六教练机', W / 2, H * 0.28);
    ctx.font = '600 48px sans-serif'; ctx.fillStyle = '#e8eef0';
    ctx.fillText('CJ-6  初级教练机 · 南昌制造', W / 2, H * 0.54);
    ctx.font = '500 38px sans-serif'; ctx.fillStyle = '#bcd2d8';
    ctx.fillText('中国航空工业经典机型 · 校园展示机', W / 2, H * 0.76);
  });
  const [px, pz] = localToS(sx, sz, ry, -2.1, 3.3);
  const pg = new THREE.Group(); pg.position.set(px, groundS(px, pz), pz); pg.rotation.y = ry + Math.PI; exportRoot.add(pg);
  addBox(pg, 0.9, 0.06, 0.5, MAT.stoneDark, 0, 0.03, 0);
  addBox(pg, 0.08, 0.62, 0.08, DM.metalDark, 0, 0.34, 0);
  const pl = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.46, 0.04), new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.5 }));
  pl.position.set(0, 0.74, 0); pl.rotation.x = -0.42; pl.castShadow = true; pg.add(pl);
  addCylS(px, pz, 0.2, 0, 0.9);
}

function buildAviationExtras() {
  // 停机坪（56, -18.5）周边：进近黄色引导线、标志灯、风斗（橙色风筒）与停机坪铭牌
  const hx = 56.0, hz = -18.5;
  // 黄色滑行引线从停机坪边缘延伸到停机坪连接路
  const linePts = [[56.0, -12.9], [55.2, -14.2], [54.1, -15.8], [53.7, -16.8]];
  for (let i = 0; i < linePts.length - 1; i++) {
    const [x1, z1] = linePts[i], [x2, z2] = linePts[i + 1];
    B_CAMPUS.beam(DM.yellowLine, x1, 0.052, z1, x2, 0.052, z2, 0.07, { cast: false, recv: false });
  }
  // 停机坪四周嵌入式标志灯（夜间发光小圆点材质）
  const padLightMat = stdMat(0xfff4c8, 0.3, 0, { emissive: 0xffd66b, emissiveIntensity: 1.5 });
  windowMats.push(padLightMat); // 夜景一起亮起
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI * 2 / 12;
    const lx = hx + Math.cos(a) * 5.35, lz = hz + Math.sin(a) * 5.35;
    B_CAMPUS.add(padLightMat, _SPHERE, mat4(lx, 0.09, lz, 0.055, 0.045, 0.055, 0), { cast: false, recv: false });
  }

  // 风向袋（橙色/白色相间锥筒 + 红白立杆，放在停机坪东北角外侧空地）
  {
    const wx = 64.2, wz = -14.8, wy = groundS(wx, wz);
    B_CAMPUS.cyl(MAT.white, wx, wy + 1.0, wz, 0.022, 0.035, 2.0, 8);
    for (let i = 0; i < 5; i++) B_CAMPUS.cyl(MAT.red, wx, wy + 0.2 + i * 0.4, wz, 0.036 - i * 0.002, 0.038 - i * 0.002, 0.2, 8);
    const sockG = new THREE.Group();
    sockG.position.set(wx, wy + 2.0, wz);
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.16 - i * 0.02, 0.18 - i * 0.02, 0.26, 12, 1, true), toDoubleSide(i % 2 ? MAT.white : stdMat(0xe86a2c, 0.8)));
      seg.rotation.z = Math.PI / 2 + 0.18;
      seg.position.set(0.12 + i * 0.25, -i * 0.045, 0);
      sockG.add(seg);
    }
    sockG.rotation.y = 0.7;
    exportRoot.add(sockG);
    windSock = sockG;
    addCylS(wx, wz, 0.08, 0, 2.2);
  }

  // 第二架展示/停场飞机：白色红条纹高翼教练机（塞斯纳 172 风格）停在扩建停机坪 (62.2, -12.6)
  buildHighWingPlaneAt(62.2, -12.6, 0.62);
}

function buildHighWingPlaneAt(sx, sz, ry) {
  const g = new THREE.Group();
  const white = stdMat(0xf6f5ef, 0.32, 0.15), stripe = stdMat(0xc9312b, 0.42, 0.1), glass = stdMat(0x264b60, 0.12, 0.45), dark = stdMat(0x2b3034, 0.75);
  const addM = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  };
  const fuse = new THREE.CylinderGeometry(0.68, 0.5, 5.6, 18); fuse.rotateX(Math.PI / 2);
  addM(fuse, white, 0, 1.25, -0.3);
  addM(new THREE.ConeGeometry(0.68, 1.8, 16), white, 0, 1.25, 3.3, Math.PI / 2); // 机头引擎罩
  for (const s of [-1, 1]) addM(new THREE.BoxGeometry(0.03, 0.14, 4.2), stripe, s * 0.62, 1.28, 0.2);
  // 座舱窗带
  addM(new THREE.BoxGeometry(1.32, 0.5, 1.7), glass, 0, 1.55, 0.3);
  addM(new THREE.BoxGeometry(1.36, 0.12, 1.8), white, 0, 1.83, 0.3);
  // 上单翼（跨度 10.9m）+ 翼下支撑杆
  addM(new THREE.BoxGeometry(10.8, 0.15, 1.65), white, 0, 1.95, 0.45);
  for (const s of [-1, 1]) {
    addM(new THREE.BoxGeometry(0.7, 0.16, 1.62), stripe, s * 5.1, 1.95, 0.45);
    addM(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 6), white, s * 1.95, 1.35, 0.35, 0, 0, s * 0.92);
    // 主轮
    addM(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 12), dark, s * 1.05, 0.3, 0.2, 0, 0, Math.PI / 2);
    addM(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 6), dark, s * 0.95, 0.68, 0.2, 0, 0, s * 0.25);
  }
  // 尾翼与尾轮
  addM(new THREE.BoxGeometry(3.2, 0.1, 0.95), white, 0, 1.65, -3.1);
  addM(new THREE.BoxGeometry(0.1, 1.55, 1.15), white, 0, 2.2, -3.2, -0.2);
  addM(new THREE.BoxGeometry(0.11, 0.6, 0.95), stripe, 0, 2.65, -3.35, -0.2);
  addM(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 10), dark, 0, 0.16, -3.0, 0, 0, Math.PI / 2);
  // 螺旋桨
  addM(new THREE.BoxGeometry(0.14, 2.1, 0.06), dark, 0, 1.25, 4.2);
  addM(new THREE.ConeGeometry(0.22, 0.45, 12), stripe, 0, 1.25, 4.32, Math.PI / 2);

  // 放入沙盒组（缩放 1/WORLD_S）
  const holder = new THREE.Group(); holder.position.set(sx, groundS(sx, sz), sz); holder.rotation.y = ry;
  g.scale.setScalar(1 / WORLD_S); holder.add(g); exportRoot.add(holder);

  // 碰撞（w 沿局部 X，d 沿局部 Z）
  addObbS(sx, sz, 1.5 / WORLD_S, 8.0 / WORLD_S, ry, 0, 2.2 / WORLD_S);
  addObbS(sx, sz, 10.8 / WORLD_S, 1.7 / WORLD_S, ry, 1.8 / WORLD_S, 0.25 / WORLD_S);
}

/* ---------- 外部门前细节补全：主楼前喷泉小花坛灯、食堂招牌灯等 ---------- */
function buildExtraDetailProps() {
  // 宿舍楼阳台与空调
  DORM_DEFS.forEach((d, i) => addDormDetailsFor(d, i));

  // 停机坪原有静态直升机添加 OBB 碰撞（约 7m×8m）
  addObbS(55.5, -18.1, 2.4, 4.6, 0.95, 0, 1.4);
  addObbS(55.5, -18.1, 1.6, 8.2, 0.95, 2.4, 0.5);

  // 校园灯柱悬挂国旗灯箱道旗（南门主轴与图书馆周边路灯上的小红旗灯箱道旗）
  const bannerTex = makeCanvasTexture(128, 384, (g, W, H) => {
    g.fillStyle = '#b82f27'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#f2cf6e'; g.fillRect(8, 8, W - 16, H - 16);
    g.fillStyle = '#b82f27'; g.fillRect(14, 14, W - 28, H - 28);
    g.fillStyle = '#f7dc88'; g.font = '900 52px "Noto Serif SC","KaiTi",serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    '江飞领航'.split('').forEach((ch, i) => g.fillText(ch, W / 2, 78 + i * 78));
  });
  DM.bannerMat = new THREE.MeshStandardMaterial({ map: bannerTex, side: THREE.DoubleSide, roughness: 0.8, emissive: 0x521410, emissiveIntensity: 0.15 });
  windowMats.push(DM.bannerMat);
  for (const [x, z] of lampPositions) {
    // 只在南门主轴与湖畔路附近灯柱挂道旗
    if ((z > 12 && z < 29 && x > -18 && x < 5) || (z > -16 && z < 5 && x > 2 && x < 34)) {
      const y = groundS(x, z);
      B_CAMPUS.box(DM.metalDark, x + 0.16, y + 1.55, z, 0.32, 0.02, 0.02);
      B_CAMPUS.box(DM.bannerMat, x + 0.26, y + 1.3, z, 0.2, 0.5, 0.012);
    }
  }
}

/* =========================================================
   外围城市环境、天空穹顶与精细模块总装配
   exteriorGroup 缩放 = WORLD_S，因此内部坐标均为沙盒原单位
   ========================================================= */
let lampPoolMesh = null;

function makeCityFacadeTexture(seed, kind) {
  return makeCanvasTexture(256, 512, (g, W, H) => {
    const palettes = kind === 'glass'
      ? [['#5c7e94', '#436275'], ['#7d99ab', '#567385'], ['#42697d', '#2f4f61']]
      : [['#e5dccb', '#d6cbb7'], ['#d9d1c4', '#c6bdb0'], ['#e9e4da', '#d4cec2'], ['#d8c5a8', '#c4ae8e']];
    const pal = palettes[seed % palettes.length];
    g.fillStyle = pal[0]; g.fillRect(0, 0, W, H);
    if (kind === 'glass') {
      // 玻璃幕墙横竖龙骨 + 明暗交替玻璃块
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 6; x++) {
          const h0 = hash2(x + seed * 7, y * 3 + 1);
          g.fillStyle = h0 > 0.72 ? '#c2d6e2' : (h0 > 0.3 ? pal[0] : pal[1]);
          g.fillRect(x * 42.6 + 2, y * 32 + 2, 39, 28);
        }
      }
      g.fillStyle = '#cbd4d8';
      for (let x = 0; x <= 6; x++) g.fillRect(x * 42.6, 0, 2, H);
      for (let y = 0; y <= 16; y++) g.fillRect(0, y * 32, W, 2.4);
    } else {
      // 住宅/写字楼窗格与空调百叶、楼层线
      for (let y = 0; y < 12; y++) {
        g.fillStyle = 'rgba(70,60,50,0.08)'; g.fillRect(0, y * 42.6 + 40, W, 2);
        for (let x = 0; x < 6; x++) {
          const h0 = hash2(x * 5 + seed, y * 7 + seed);
          g.fillStyle = h0 > 0.5 ? '#3e5565' : '#536c7c';
          g.fillRect(x * 42.6 + 9, y * 42.6 + 10, 25, 25);
          g.fillStyle = 'rgba(200,225,245,.35)'; g.fillRect(x * 42.6 + 10, y * 42.6 + 11, 9, 22);
          if (h0 > 0.82) { g.fillStyle = '#efece4'; g.fillRect(x * 42.6 + 10, y * 42.6 + 30, 23, 6); }
        }
      }
    }
  });
}

function extTree(batch, x, z, s = 1, kind = 'round') {
  const y = -0.02;
  batch.cyl(TREE_MATS.trunk, x, y + 1.0 * s, z, 0.045 * s, 0.07 * s, 2.0 * s, 6);
  if (kind === 'pine') {
    batch.add(TREE_MATS.pine, TREE_GEO.pine, mat4(x, y + 3.2 * s, z, 1.15 * s, 1.2 * s, 1.15 * s, s), { cast: true });
  } else {
    batch.add(hash2(Math.round(x), Math.round(z)) > 0.5 ? TREE_MATS.roundA : TREE_MATS.roundC, TREE_GEO.round, mat4(x, y + 3.15 * s, z, 1.2 * s, 1.15 * s, 1.2 * s, s));
  }
  addCylS(x, z, 0.055 * s, -0.1, 1.0);
}

