function buildGrandBoardwalk() {
  const bx = 8.0, zStart = 1.95, zEnd = -3.7, W = 2.0; // 主桥宽 2.0 单位 = 5.6m
  const deckY = 0.145; // 木板面（0.41m 高，高于水面 0.075）
  // 岸边小斜坡入口（草到桥面）
  walkPlatforms.push({ x: bx, z: zStart + 0.45, w: W, d: 1.1, ry: 0, y0: groundS(bx, zStart + 1.0) || 0.02, y1: deckY });
  // 主桥平台
  const mainMidZ = (zStart + zEnd) / 2, mainLen = zStart - zEnd;
  walkPlatforms.push({ x: bx, z: mainMidZ, w: W, d: mainLen, ry: 0, y0: deckY, y1: deckY });
  deckRects.push({ x: bx, z: mainMidZ, w: W, d: mainLen, ry: 0 });

  // 木板条纹（交错深浅木色）与纵梁
  const nPlanks = Math.round(mainLen / 0.13);
  for (let i = 0; i < nPlanks; i++) {
    const z = zStart - (i + 0.5) * (mainLen / nPlanks);
    B_CAMPUS.box(i % 3 === 0 ? DM.woodDeck2 : DM.woodDeck, bx, deckY - 0.03, z, W, 0.06, (mainLen / nPlanks) - 0.012);
  }
  for (const sx of [-0.92, 0.92]) B_CAMPUS.box(DM.woodDark, bx + sx, deckY - 0.1, mainMidZ, 0.08, 0.12, mainLen);

  // 桥下木桩（打进水里）
  for (let z = zStart - 0.3; z >= zEnd; z -= 0.95) {
    for (const sx of [-0.85, 0.85]) {
      B_CAMPUS.cyl(DM.woodDark, bx + sx, (deckY - 0.12 + (-0.12)) / 2, z, 0.055, 0.06, deckY + 0.05, 8);
    }
  }

  // 尽头观景平台（4.8 × 3.6 沙盒单位 = 13.4m × 10m 湖面大平台）
  const px = bx, pz = -5.15, pw = 4.8, pd = 3.6; // z 从 -3.35 到 -6.95（衔接主桥末端 -3.7）
  walkPlatforms.push({ x: px, z: pz, w: pw, d: pd, ry: 0, y0: deckY, y1: deckY });
  deckRects.push({ x: px, z: pz, w: pw, d: pd, ry: 0 });
  const nP2 = Math.round(pd / 0.13);
  for (let i = 0; i < nP2; i++) {
    const z = pz + pd / 2 - (i + 0.5) * (pd / nP2);
    B_CAMPUS.box(i % 3 === 0 ? DM.woodDeck2 : DM.woodDeck, px, deckY - 0.03, z, pw, 0.06, (pd / nP2) - 0.012);
  }
  for (let x = px - pw / 2 + 0.35; x <= px + pw / 2; x += 0.95) {
    for (let z = pz - pd / 2 + 0.3; z <= pz + pd / 2; z += 1.1) {
      B_CAMPUS.cyl(DM.woodDark, x, (deckY - 0.12 - 0.12) / 2, z, 0.055, 0.06, deckY + 0.05, 8);
    }
  }

  // 栏杆（主桥两侧 + 观景平台四周外侧；主桥与平台衔接处留口）
  const railH = uM(1.02);
  const woodRail = stdMat(0x7b5636, 0.85);
  // 主桥左右两侧从 zStart 到观景平台北缘 (-3.35)
  for (const sx of [-1, 1]) {
    const rx = bx + sx * (W / 2 - 0.04);
    railWithPosts(B_CAMPUS, woodRail, woodRail, rx, deckY, zStart, rx, deckY, pz + pd / 2, railH, 0.9, 0.8, 0.03);
    // 用网格竖条面板（木栏杆用 ironRail 材质染木色？直接用横档+立柱更清爽）
  }
  // 主桥横档（三道木横杆替代竖网，更像木栈道）
  for (const sx of [-1, 1]) {
    const rx = bx + sx * (W / 2 - 0.04);
    for (const hh of [0.12, uM(0.52), railH]) {
      B_CAMPUS.beam(woodRail, rx, deckY + hh, zStart, rx, deckY + hh, pz + pd / 2, 0.035);
    }
    // 碰撞护栏（主桥段）
    addObbS(rx, (zStart + (pz + pd / 2)) / 2, 0.08, Math.abs(zStart - (pz + pd / 2)), 0, deckY - 0.05, 0.5);
  }
  // 观景平台三面外栏杆（北左、北右、东、西，北边中间与主桥连接）
  const xL = px - pw / 2 + 0.05, xR = px + pw / 2 - 0.05, zN = pz - pd / 2 + 0.05, zS = pz + pd / 2 - 0.05;
  const bridgeHalf = W / 2 - 0.02;
  const platRailSegs = [
    [xL, zN, px - bridgeHalf, zN],
    [px + bridgeHalf, zN, xR, zN],
    [xL, zN, xL, zS],
    [xR, zN, xR, zS],
  ];
  for (const [x1, z1, x2, z2] of platRailSegs) {
    for (const hh of [0.12, uM(0.52), railH]) B_CAMPUS.beam(woodRail, x1, deckY + hh, z1, x2, deckY + hh, z2, 0.038);
    const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 0.55));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      B_CAMPUS.box(woodRail, lerp(x1, x2, t), deckY + railH / 2, lerp(z1, z2, t), 0.055, railH, 0.055);
    }
    addObbS((x1 + x2) / 2, (z1 + z2) / 2, Math.abs(x2 - x1) + 0.08, Math.abs(z2 - z1) + 0.08, 0, deckY - 0.05, 0.5);
  }

  // 观景平台上的遮阳廊架（西半侧）+ 休闲长椅 + 救生圈架 + 灯柱
  const gx0 = px - 1.25;
  for (const ox of [-0.85, 0.85]) for (const oz of [-1.1, 1.1]) {
    B_CAMPUS.box(DM.woodDark, gx0 + ox, deckY + uM(1.35), pz + oz, 0.09, uM(2.7), 0.09);
  }
  for (let i = 0; i < 9; i++) {
    B_CAMPUS.box(DM.wood, gx0 - 1.0 + i * 0.25, deckY + uM(2.76), pz, 0.1, 0.06, 2.8);
  }
  B_CAMPUS.beam(DM.woodDark, gx0 - 0.85, deckY + uM(2.66), pz - 1.1, gx0 + 0.85, deckY + uM(2.66), pz - 1.1, 0.07);
  B_CAMPUS.beam(DM.woodDark, gx0 - 0.85, deckY + uM(2.66), pz + 1.1, gx0 + 0.85, deckY + uM(2.66), pz + 1.1, 0.07);

  // 平台上两张朝向湖面喷泉的长椅（面向 +x 东方湖心喷泉）
  const seatB = (lx, lz, ry) => {
    const g = new THREE.Group(); g.position.set(lx, deckY, lz); g.rotation.y = ry; exportRoot.add(g);
    for (let i = 0; i < 3; i++) addBox(g, 0.68, 0.026, 0.055, MAT.wood, 0, 0.15, -0.06 + i * 0.06);
    for (const sx of [-0.27, 0.27]) addBox(g, 0.035, 0.15, 0.18, MAT.dark, sx, 0.075, 0);
    for (let i = 0; i < 2; i++) addBox(g, 0.68, 0.05, 0.025, MAT.wood, 0, 0.25 + i * 0.07, -0.095);
  };
  seatB(px + 1.35, pz - 0.65, -Math.PI / 2);
  seatB(px + 1.35, pz + 0.65, -Math.PI / 2);
  addObbS(px + 1.35, pz - 0.65, 0.22, 0.68, 0, deckY, 0.3);
  addObbS(px + 1.35, pz + 0.65, 0.22, 0.68, 0, deckY, 0.3);

  // 救生圈（白红相间圆环）挂在东侧栏杆立柱上
  B_CAMPUS.box(woodRail, xR - 0.06, deckY + uM(0.62), pz + 0.7, uM(0.07), uM(1.24), uM(0.07));
  const tS = 0.65; // 在栏杆上装饰救生圈（直接用 merged）
  const torusLife = new THREE.TorusGeometry(uM(0.32), uM(0.075), 8, 24);
  B_CAMPUS.add(stdMat(0xf4f1e8, 0.6), torusLife, matYawLocal(xR - 0.02, deckY + uM(1.05), pz + 0.7, 1, 1, 1, Math.PI / 2), { cast: false });
  B_CAMPUS.box(MAT.red, xR - 0.02, deckY + uM(1.05), pz + 0.7 + uM(0.32), 0.05, 0.08, 0.08);

  // 栈桥四角景观灯（加入 lampGlowPtsArr 夜间一起发光）
  const deckLamps = [[xL + 0.2, zS - 0.2], [xR - 0.2, zS - 0.2], [xL + 0.2, zN + 0.25], [xR - 0.2, zN + 0.25], [bx - 0.85, 1.6], [bx + 0.85, 1.6]];
  for (const [lx, lz] of deckLamps) addBatchLamp(B_CAMPUS, lx, lz, uM(3.6), deckY);

  // 平台导览小牌“卧龙湖亲水平台”
  const signTex = makeTextCanvas('卧龙湖 · 亲水观景平台', { w: 1024, h: 160, bg: '#215866', color: '#f5ecd4', border: '#d6b66e', borderW: 6, font: '700 74px "Noto Serif SC",serif' });
  const sg = new THREE.Group(); sg.position.set(px - bridgeHalf - 0.45, deckY, zN + 0.06); sg.rotation.y = 0; exportRoot.add(sg);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.18), new THREE.MeshStandardMaterial({ map: signTex, side: THREE.DoubleSide, roughness: 0.7 }));
  pl.position.y = 0.85; sg.add(pl);
  addBox(sg, 0.04, 0.85, 0.04, DM.metalDark, -0.48, 0.425, 0); addBox(sg, 0.04, 0.85, 0.04, DM.metalDark, 0.48, 0.425, 0);
}

function addBatchLamp(batch, x, z, hS, baseYS) {
  const y = baseYS ?? groundS(x, z);
  batch.cyl(DM.metalDark, x, y + hS / 2, z, 0.026, 0.042, hS, 8);
  batch.cyl(DM.metalDark, x, y + 0.07, z, 0.06, 0.075, 0.14, 8);
  batch.add(lampMat, _SPHERE, mat4(x, y + hS + 0.1, z, 0.085, 0.085, 0.085, 0), { cast: false });
  batch.cyl(DM.metalDark, x, y + hS + 0.21, z, 0.01, 0.12, 0.09, 8);
  lampGlowPtsArr.push(x, y + hS + 0.1, z);
  lampPoolPos.push([x, y, z]);
  addCylS(x, z, 0.04, 0, 1.6);
}

function buildWeepingWillow(x, z, rot) {
  const y = groundS(x, z) - 0.02;
  const h = uM(6.8); // 柳树高约 6.8m
  B_CAMPUS.cyl(TREE_MATS.trunk, x, y + h * 0.26, z, 0.06, 0.11, h * 0.52, 7, rot, 0, 0.06);
  addCylS(x, z, 0.1, 0, 2.0);
  // 顶部 3 团蓬松浅绿树冠 + 周围 18 条下垂柳枝帘
  const tops = [[0, h * 0.82, 0, 0.95], [0.55, h * 0.72, 0.3, 0.75], [-0.45, h * 0.75, -0.35, 0.8]];
  for (const [ox, oy, oz, r] of tops) {
    const rx = ox * Math.cos(rot) - oz * Math.sin(rot), rz = ox * Math.sin(rot) + oz * Math.cos(rot);
    B_CAMPUS.add(DM.leafWillow, _SPHERE, mat4(x + rx, y + oy, z + rz, r * 1.15, r * 0.72, r * 1.15, rot), { cast: true });
  }
  for (let i = 0; i < 22; i++) {
    const a = i * Math.PI * 2 / 22 + hash2(i, 4) * 0.3;
    const rad = 1.15 + hash2(i, 9) * 0.55;
    const bx = x + Math.cos(a) * rad * 0.6, bz = z + Math.sin(a) * rad * 0.6;
    const tx = x + Math.cos(a) * rad * 1.35, tz = z + Math.sin(a) * rad * 1.35;
    const topY = y + h * (0.78 + hash2(i, 12) * 0.12), botY = y + h * (0.22 + hash2(i, 19) * 0.12);
    // 斜垂枝条（圆柱细枝）+ 垂柳叶帘细柱
    B_CAMPUS.beam(DM.leafWillowDark, bx, topY, bz, tx, lerp(topY, botY, 0.55), tz, 0.14, { cast: false });
    B_CAMPUS.cyl(i % 2 ? DM.leafWillow : DM.leafWillowDark, tx, (lerp(topY, botY, 0.45) + botY) / 2, tz, 0.13, 0.06, lerp(topY, botY, 0.45) - botY + 0.2, 5, 0, 0, 0, { cast: false });
  }
}

function buildEngravedLakeStone(x, z, ry) {
  const y = groundS(x, z);
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; exportRoot.add(g);
  // 底座石台
  addBox(g, 1.65, 0.12, 0.82, MAT.stoneDark, 0, 0.06, 0);
  // 自然山石主体（多块圆润几何组合出 irregular 黄蜡石形）
  const rockMat = stdMat(0xc7a259, 0.92, 0.02, { flatShading: true });
  const rockMat2 = stdMat(0xb99049, 0.94, 0.02, { flatShading: true });
  const r1 = new THREE.Mesh(_DODE, rockMat); r1.scale.set(0.85, 0.56, 0.34); r1.position.set(0, 0.62, 0); r1.rotation.z = 0.06; r1.castShadow = true; r1.receiveShadow = true; g.add(r1);
  const r2 = new THREE.Mesh(_DODE, rockMat2); r2.scale.set(0.55, 0.45, 0.3); r2.position.set(-0.42, 0.48, -0.04); r2.rotation.z = -0.18; r2.castShadow = true; g.add(r2);
  const r3 = new THREE.Mesh(_DODE, rockMat); r3.scale.set(0.42, 0.38, 0.28); r3.position.set(0.48, 0.42, 0.02); r3.rotation.z = 0.2; g.add(r3);
  // 正面红字刻字贴面（微凸紧贴石面）
  const tex = makeCanvasTexture(1024, 512, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#b32820';
    ctx.font = '900 250px "STKaiti","KaiTi","Noto Serif SC",serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.save(); ctx.translate(W * 0.5, H * 0.47); ctx.transform(1, -0.03, 0.12, 1, 0, 0); ctx.fillText('卧龙湖', 0, 0); ctx.restore();
    ctx.font = '600 44px "KaiTi","Noto Serif SC",serif'; ctx.fillStyle = '#a33125';
    ctx.fillText('WOLONG LAKE', W * 0.5, H * 0.82);
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.69), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.15, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 }));
  face.position.set(0.03, 0.65, 0.335); face.rotation.x = -0.06; g.add(face);
  addObbS(x, z, 1.6, 0.72, ry, y, 0.5);
}

/* ---------- 宿舍楼阳台走廊与空调外机、全校空调外机与落水管 ---------- */
function addDormDetailsFor(d, idx) {
  const gy = d.ry, gx = d.x, gz = d.z, w = d.w, depth = 2.9, h = d.h;
  const floors = 6, fh = (h - 0.45) / floors;
  // 外廊式阳台（+z 局部面外侧）：每层阳台板 + 栏杆 + 阳台门玻璃
  for (let f = 1; f < floors; f++) {
    const by = 0.22 + f * fh;
    const [wx, wz] = localToS(gx, gz, gy, 0, depth / 2 + 0.24);
    B_CAMPUS.box(MAT.warmWhite, wx, by, wz, w - 0.28, 0.055, 0.48, gy);
    // 栏杆面板
    const p1 = localToS(gx, gz, gy, -(w - 0.3) / 2, depth / 2 + 0.46);
    const p2 = localToS(gx, gz, gy, (w - 0.3) / 2, depth / 2 + 0.46);
    quadPanel(B_CAMPUS, DM.balcRail, p1[0], by + 0.02, p1[1], p2[0], by + 0.02, p2[1], uM(1.02), DM.balcUvPeriod, { cast: false });
    B_CAMPUS.beam(DM.railStone, p1[0], by + 0.02 + uM(1.02), p1[1], p2[0], by + 0.02 + uM(1.02), p2[1], 0.028);
    // 阳台分户隔墙小墩
    for (const bx of [-w * 0.25, w * 0.25]) {
      const [px, pz] = localToS(gx, gz, gy, bx, depth / 2 + 0.24);
      B_CAMPUS.box(MAT.cream, px, by + uM(0.55), pz, 0.05, uM(1.1), 0.44, gy);
    }
  }
  // 一楼空调外机与防盗窗阳台（底层窗户下空调）
  for (let f = 0; f < floors; f++) {
    const by = 0.45 + f * fh + 0.25;
    for (const lx of [-w * 0.36, -w * 0.12, w * 0.12, w * 0.36]) {
      // 背面（-z 局部）挂空调外机
      const [wx, wz] = localToS(gx, gz, gy, lx + 0.22, -(depth / 2 + 0.09));
      B_CAMPUS.box(DM.acBody, wx, by, wz, 0.21, 0.145, 0.09, gy);
      // 侧面（±x 局部）偶尔挂外机
      if (f % 2 === 0) {
        const side = lx < 0 ? -1 : 1;
        const [sx2, sz2] = localToS(gx, gz, gy, side * (w / 2 + 0.09), -0.6 + (lx > 0 ? 0.5 : -0.5));
        B_CAMPUS.box(DM.acBody, sx2, by, sz2, 0.09, 0.145, 0.21, gy);
      }
    }
  }
  // 落水管（两侧转角雨水管）
  for (const side of [-1, 1]) {
    const [wx, wz] = localToS(gx, gz, gy, side * (w / 2 - 0.06), depth / 2 + 0.035);
    B_CAMPUS.cyl(DM.railStone, wx, h / 2, wz, 0.02, 0.02, h, 6);
  }
  // 单元门前信箱/门禁小亭与垃圾桶、入口台阶坡道
  const ep = localToS(gx, gz, gy, 0, depth / 2 + 0.62);
  walkPlatforms.push({ x: ep[0], z: ep[1], w: 1.6, d: 1.05, ry: gy, y0: 0.02, y1: 0.14 });
}

function buildACForBlocks() {
  // 给主要非宿舍建筑外墙均匀点缀空调外机（取 autoBlocks 中层高 3~9 的块体）
  for (let i = 0; i < autoBlocks.length; i += 2) {
    const b = autoBlocks[i];
    if (!b.w || b.h < 3.0 || b.h > 9.0 || b.y0 > 0.5) continue;
    const gx = b.gx, gz = b.gz, gry = b.gry, w = b.w, d = b.d, h = b.h;
    const cols = Math.min(5, Math.floor(w / 1.5));
    const floors = Math.min(4, Math.floor(h / 1.2));
    for (let f = 0; f < floors; f++) {
      const yy = b.y0 + 0.95 + f * (h / (floors + 0.4));
      for (let c = 0; c < cols; c++) {
        if ((c + f + i) % 3 !== 0) continue;
        const lx = -w / 2 + (c + 0.6) * (w / (cols + 0.2));
        const [wx, wz] = localToS(gx, gz, gry, lx, d / 2 + 0.075);
        B_CAMPUS.box(DM.acBody, wx, yy, wz, 0.19, 0.13, 0.08, gry);
        const [fx, fz] = localToS(gx, gz, gry, lx, d / 2 + 0.118);
        B_CAMPUS.cyl(DM.acDark, fx, yy, fz, 0.045, 0.045, 0.01, 8, 0, Math.PI / 2, 0);
      }
    }
  }
}

/* ---------- 道路标线、减速带、导览牌、公告栏、垃圾桶、自行车棚、外摆伞座 ---------- */
function makeBlueRoadSign(x, z, title, sub, ry = 0, arrows = true) {
  const y = groundS(x, z);
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; exportRoot.add(g);
  addBox(g, 0.04, 1.05, 0.04, DM.metalDark, 0, 0.525, 0);
  const tex = makeCanvasTexture(768, 256, (ctx, W, H) => {
    ctx.fillStyle = '#1e6296'; roundRectPath(ctx, 4, 4, W - 8, H - 8, 24); ctx.fill();
    ctx.strokeStyle = '#f5f8fa'; ctx.lineWidth = 8; roundRectPath(ctx, 12, 12, W - 24, H - 24, 18); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 96px "Noto Sans SC","Microsoft YaHei",sans-serif';
    ctx.fillText(title, W / 2, H * (sub ? 0.4 : 0.5));
    if (sub) { ctx.font = '500 40px "Noto Sans SC",sans-serif'; ctx.fillStyle = '#d9ecff'; ctx.fillText(sub, W / 2, H * 0.76); }
  });
  const pl = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.3, 0.03), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
  // BoxGeometry 所有面都会贴这张图（侧面拉伸无所谓，正反面清晰）
  pl.position.set(0, 1.02, 0); pl.castShadow = true; g.add(pl);
  addCylS(x, z, 0.05, 0, 1.3);
}

function makeDirectionPost(x, z, items, ry = 0) {
  // items: [{ text, dir: '←' | '→' }]
  const y = groundS(x, z);
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; exportRoot.add(g);
  addBox(g, 0.055, 1.15, 0.055, DM.metalDark, 0, 0.575, 0);
  addBox(g, 0.14, 0.06, 0.14, MAT.stoneDark, 0, 0.03, 0);
  items.slice(0, 3).forEach((it, i) => {
    const tex = makeCanvasTexture(768, 160, (ctx, W, H) => {
      ctx.fillStyle = i === 0 ? '#1c5f91' : '#286fa3';
      roundRectPath(ctx, 3, 3, W - 6, H - 6, 18); ctx.fill();
      ctx.fillStyle = '#f6c84c';
      ctx.font = '900 82px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(it.dir || '→', it.dir === '←' ? 70 : W - 70, H * 0.52);
      ctx.fillStyle = '#ffffff'; ctx.font = '700 68px "Noto Sans SC",sans-serif';
      ctx.fillText(it.text, W / 2, H * 0.53);
    });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.21, 0.035), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
    m.position.set(it.dir === '←' ? -0.44 : 0.44, 1.02 - i * 0.24, 0); m.castShadow = true; g.add(m);
  });
  addCylS(x, z, 0.07, 0, 1.3);
}

function makeTrashBinPair(x, z, ry = 0) {
  const y = groundS(x, z), c = Math.cos(ry), s = Math.sin(ry);
  const mats = [stdMat(0x3f8a52, 0.8), stdMat(0x3b6fa8, 0.8)];
  [-0.15, 0.15].forEach((ox, i) => {
    const wx = x + ox * c, wz = z - ox * s;
    B_CAMPUS.box(mats[i], wx, y + 0.16, wz, 0.1, 0.32, 0.1, ry);
    B_CAMPUS.box(DM.acDark, wx, y + 0.33, wz, 0.11, 0.035, 0.11, ry);
  });
  addCylS(x, z, 0.16, 0, 0.4);
}

