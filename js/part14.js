/* ---------- 升旗台 ---------- */
function buildFlagPlaza() {
  const cx = 10.4, cz = 20.4;
  const baseY = groundS(cx, cz);
  const tiers = [[2.05, 0.065], [1.72, 0.115], [1.40, 0.165]];
  tiers.forEach(([r, topY], i) => {
    B_CAMPUS.cyl(i % 2 ? MAT.stone : DM.railStone, cx, baseY + topY / 2, cz, r, r + 0.04, topY, 40);
    groundCircles.push({ x: cx, z: cz, r, y: baseY + topY });
  });
  const platY = baseY + 0.165;
  // 白色大理石围栏（南侧留出入口）
  const R = 1.32, N = 24;
  for (let i = 0; i < N; i++) {
    const a1 = i * Math.PI * 2 / N, a2 = (i + 1) * Math.PI * 2 / N;
    const am = (a1 + a2) / 2;
    if (Math.abs(wrapAngle(am - Math.PI / 2)) < 0.42) continue; // 南侧入口
    const x1 = cx + Math.cos(a1) * R, z1 = cz + Math.sin(a1) * R;
    const x2 = cx + Math.cos(a2) * R, z2 = cz + Math.sin(a2) * R;
    quadPanel(B_CAMPUS, DM.stoneBal, x1, platY, z1, x2, platY, z2, uM(0.88), DM.stoneUvPeriod, { cast: false });
    B_CAMPUS.beam(DM.railStone, x1, platY + uM(0.88), z1, x2, platY + uM(0.88), z2, 0.055);
    addObbS((x1 + x2) / 2, (z1 + z2) / 2, Math.hypot(x2 - x1, z2 - z1) + 0.02, 0.1, segRy(x1, z1, x2, z2), platY - 0.1, 0.35);
  }
  // 三根不锈钢旗杆（记录米制挂旗点）
  flagPoleTops.length = 0;
  const poles = [
    { dx: -3.3 / WORLD_S, dz: 1.1 / WORLD_S, h: uM(12.5), flagW: 3.0 },   // 左副旗
    { dx: 0, dz: -0.8 / WORLD_S, h: uM(15.8), flagW: 3.6 },               // 中主旗（五星红旗）
    { dx: 3.3 / WORLD_S, dz: 1.1 / WORLD_S, h: uM(12.5), flagW: 3.0 },    // 右副旗
  ];
  poles.forEach((p) => {
    const x = cx + p.dx, z = cz + p.dz;
    B_CAMPUS.cyl(DM.railStone, x, platY + 0.14, z, 0.1, 0.13, 0.28, 12);
    B_CAMPUS.cyl(DM.steel, x, platY + 0.25 + p.h / 2, z, 0.02, 0.036, p.h, 10);
    B_CAMPUS.add(MAT.gold, _SPHERE, mat4(x, platY + 0.25 + p.h + 0.04, z, 0.055, 0.055, 0.055, 0));
    addCylS(x, z, 0.09, 0, p.h);
    flagPoleTops.push({ x: x * WORLD_S, y: (platY + 0.25 + p.h - 0.08) * WORLD_S, z: z * WORLD_S });
    // 旗帜挂点向左偏移旗面半宽（因为旗面 mesh 左缘在 pole 上）
    flagPoleTops[flagPoleTops.length - 1].x = x * WORLD_S;
  });
}

/* ---------- 运动区精细件：篮球架、足球门、球网、围网、看台栏杆 ---------- */
function addHoopLocal(gx, gz, gry, lx, lz, faceSign) {
  // faceSign: 篮筐朝向（指向球场中心）在局部 z 方向的符号 ±1
  const [wx, wz] = localToS(gx, gz, gry, lx, lz);
  const baseY = groundS(wx, wz);
  const rimH = uM(3.05), boardW = uM(1.8), boardH = uM(1.05);
  // 底座与立柱（箱式液压篮球架造型）
  B_CAMPUS.box(DM.acDark, wx, baseY + uM(0.09), wz - faceSign * uM(0.55), uM(1.0), uM(0.18), uM(1.5), gry);
  const [px, pz] = localToS(gx, gz, gry, lx, lz - faceSign * 0.62);
  B_CAMPUS.cyl(DM.metalDark, px, baseY + uM(1.45), pz, 0.045, 0.055, uM(2.7), 8);
  // 伸臂与篮板（篮板在立柱前方 0.62 单位 ≈ 1.7m）
  B_CAMPUS.beam(DM.metalDark, px, baseY + uM(2.85), pz, wx, baseY + rimH + uM(0.32), wz, 0.05);
  B_CAMPUS.box(stdMat(0xdde8ee, 0.25, 0.1), wx, baseY + rimH + uM(0.42), wz, boardW, boardH, 0.03, gry);
  // 篮板白框与投篮方框
  B_CAMPUS.box(DM.whiteLine, wx, baseY + rimH + uM(0.42) + boardH / 2, wz + faceSign * 0.018, boardW + 0.02, 0.018, 0.008, gry);
  B_CAMPUS.box(DM.whiteLine, wx, baseY + rimH + uM(0.42) - boardH / 2, wz + faceSign * 0.018, boardW + 0.02, 0.018, 0.008, gry);
  B_CAMPUS.box(DM.whiteLine, wx - boardW / 2, baseY + rimH + uM(0.42), wz + faceSign * 0.018, 0.018, boardH, 0.008, gry);
  B_CAMPUS.box(DM.whiteLine, wx + boardW / 2, baseY + rimH + uM(0.42), wz + faceSign * 0.018, 0.018, boardH, 0.008, gry);
  // 橙色篮筐圆环（水平 Torus）
  const rimTorus = new THREE.TorusGeometry(uM(0.23), 0.012, 6, 20); rimTorus.rotateX(Math.PI / 2);
  const rimX = wx + Math.sin(gry) * (faceSign * uM(0.26)), rimZ = wz + Math.cos(gry) * (faceSign * uM(0.26));
  B_CAMPUS.add(stdMat(0xe56b28, 0.5, 0.2), rimTorus, mat4(rimX, baseY + rimH, rimZ, 1, 1, 1, gry), { cast: false });
  // 篮网（白线交叉锥台）
  const netGeo = new THREE.CylinderGeometry(uM(0.23), uM(0.13), uM(0.42), 8, 1, true);
  B_CAMPUS.add(DM.goalNet, netGeo, mat4(rimX, baseY + rimH - uM(0.21), rimZ, 1, 1, 1, 0), { cast: false });
  addCylS(px, pz, 0.12, 0, 3.2);
}

function buildSportsDetails() {
  // 6 块篮球场（每块 3.2×4.45 沙盒单位，球场长边沿 z）
  const centers = [];
  for (let c = 0; c < 3; c++) for (let r = 0; r < 2; r++) centers.push([-38.3 + c * 3.9, 12.25 + r * 4.7]);
  for (const [x, z] of centers) {
    addHoopLocal(x, z, 0, 0, -2.0, 1);
    addHoopLocal(x, z, 0, 0, 2.0, -1);
  }
  // 篮球场区周边球网围网（东侧与南北两端留出通道口）
  const fx0 = -40.6, fx1 = -27.4, fz0 = 9.0, fz1 = 20.2;
  const yF = groundS(-33, 14.5) - 0.01;
  const hFence = uM(3.2);
  const fencePostMat = stdMat(0x2d5a43, 0.7);
  const fenceSeg = (x1, z1, x2, z2) => {
    quadPanel(B_CAMPUS, DM.courtFence, x1, yF, z1, x2, yF, z2, hFence, DM.courtUv, { cast: false });
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, z2 - z1) / 1.2));
    for (let i = 0; i <= n; i++) {
      const t = i / n, px = lerp(x1, x2, t), pz = lerp(z1, z2, t);
      B_CAMPUS.cyl(fencePostMat, px, yF + hFence / 2, pz, 0.024, 0.024, hFence, 6);
    }
    B_CAMPUS.beam(fencePostMat, x1, yF + hFence, z1, x2, yF + hFence, z2, 0.03);
    addObbS((x1 + x2) / 2, (z1 + z2) / 2, Math.hypot(x2 - x1, z2 - z1), 0.1, segRy(x1, z1, x2, z2), yF, 1.3);
  };
  fenceSeg(fx1, fz0, fx1, fz1); // 东侧整面围网（西临球场内侧通道）
  fenceSeg(fx0, fz1, -35.5, fz1); fenceSeg(-32.5, fz1, fx1, fz1); // 南侧留口
  fenceSeg(fx0, fz0, -35.5, fz0); fenceSeg(-32.5, fz0, fx1, fz0); // 北侧留口

  // 田径场两端足球门（场地中心 -49.5, 3.2，端线约在 z = -5.2 与 11.6）
  const goalW = uM(7.32), goalH = uM(2.44), goalD = uM(1.8);
  for (const [gz, dir] of [[-5.1, -1], [11.5, 1]]) {
    const gx = -49.5, gy = groundS(gx, gz);
    // 门柱与横梁（白圆管）
    for (const s of [-1, 1]) {
      B_CAMPUS.cyl(MAT.white, gx + s * goalW / 2, gy + goalH / 2, gz, 0.028, 0.028, goalH, 8);
      B_CAMPUS.beam(MAT.white, gx + s * goalW / 2, gy + goalH, gz, gx + s * goalW / 2, gy + 0.02, gz + dir * goalD, 0.02);
      addCylS(gx + s * goalW / 2, gz, 0.05, 0, 1.0);
    }
    B_CAMPUS.beam(MAT.white, gx - goalW / 2, gy + goalH, gz, gx + goalW / 2, gy + goalH, gz, 0.028);
    // 球网（后网、两侧网、顶网）
    quadPanel(B_CAMPUS, DM.goalNet, gx - goalW / 2, gy, gz + dir * goalD, gx + goalW / 2, gy, gz + dir * goalD, goalH * 0.78, DM.goalNetUv, { cast: false });
    for (const s of [-1, 1]) {
      quadPanel(B_CAMPUS, DM.goalNet, gx + s * goalW / 2, gy, gz, gx + s * goalW / 2, gy, gz + dir * goalD, goalH * 0.85, DM.goalNetUv, { cast: false });
    }
    addObbS(gx, gz + dir * goalD, goalW, 0.08, 0, gy, 0.8);
  }

  // 网球场网与围网（-52.4, -12.8，8.8×4.4）
  {
    const tx = -52.4, tz = -12.8, ty = groundS(tx, tz), netH = uM(1.07), netL = 4.5;
    quadPanel(B_CAMPUS, DM.sportNet, tx, ty, tz - netL / 2, tx, ty, tz + netL / 2, netH, DM.sportUv, { cast: false });
    for (const s of [-1, 1]) B_CAMPUS.cyl(DM.metalDark, tx, ty + netH / 2, tz + s * (netL / 2 + 0.05), 0.03, 0.03, netH + 0.08, 8);
    B_CAMPUS.beam(DM.whiteLine, tx, ty + netH, tz - netL / 2, tx, ty + netH, tz + netL / 2, 0.025);
  }
  // 排球网（-40.0, -4.4 与 -37.0, -4.4）
  for (const vx of [-40.0, -37.0]) {
    const vy = groundS(vx, -4.4), vh = uM(2.24);
    quadPanel(B_CAMPUS, DM.sportNet, vx, vy, -5.8, vx, vy, -3.0, vh * 0.9, DM.sportUv, { cast: false });
    for (const s of [-1, 1]) B_CAMPUS.cyl(DM.metalDark, vx, vy + vh / 2, -4.4 + s * 1.5, 0.028, 0.028, vh, 8);
  }
  // 看台金属扶手
  for (const zz of [-4.5, 0.5, 5.5, 10.5]) {
    const x0 = -60.4, y0 = groundS(x0, zz);
    B_CAMPUS.beam(DM.steel, x0, y0 + 0.35, zz, x0 + 1.3, y0 + 0.95, zz, 0.025);
  }
}

/* ---------- 湖岸细节：石栏杆、垂柳、亲水栈道大观景平台、刻石、喷泉池 ---------- */
function buildLakesideDetails() {
  // 1) 湖岸石栏杆（沿南岸/东岸一段 + 北岸局部，留出入口）
  function balustradeAlongPoly(poly, edgeStart, edgeEnd, gapFn) {
    // 沿顶点序列按平滑曲线插值
    const pts = [];
    for (let i = edgeStart; i <= edgeEnd; i++) {
      const a = poly[i % poly.length], b = poly[(i + 1) % poly.length];
      for (let k = 0; k < 4; k++) {
        const t = k / 4;
        const x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t);
        // 外推一点点离开水面（法线朝外）——先存原岸线稍后求中心外推
        pts.push([x, z]);
      }
    }
    // 计算外推：向远离湖心方向推 0.28 单位
    let cx = 0, cz = 0; poly.forEach(p => { cx += p[0] / poly.length; cz += p[1] / poly.length; });
    const outPts = pts.map(([x, z]) => {
      const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1;
      return [x + dx / l * 0.26, z + dz / l * 0.26];
    });
    for (let i = 0; i < outPts.length - 1; i++) {
      const [x1, z1] = outPts[i], [x2, z2] = outPts[i + 1];
      if (gapFn && (gapFn(x1, z1) || gapFn(x2, z2))) continue;
      const y1 = groundS(x1, z1) + 0.01, y2 = groundS(x2, z2) + 0.01;
      quadPanel(B_CAMPUS, DM.stoneBal, x1, y1, z1, x2, y2, z2, uM(0.9), DM.stoneUvPeriod, { cast: false });
      B_CAMPUS.beam(DM.railStone, x1, y1 + uM(0.9), z1, x2, y2 + uM(0.9), z2, 0.06);
      B_CAMPUS.box(DM.railStone, x1, y1 + uM(0.46), z1, 0.11, uM(1.0), 0.11);
      addObbS((x1 + x2) / 2, (z1 + z2) / 2, Math.hypot(x2 - x1, z2 - z1) + 0.04, 0.12, segRy(x1, z1, x2, z2), y1 - 0.1, 0.35);
    }
  }
  // 南岸（从点 12 (2,-2.6) 经 13 (-2.5,-4.8)? 南岸点是索引 10 (14,-0.6), 11 (7,-1.0), 12 (2,-2.6)）——留出栈桥 x≈8 的口
  balustradeAlongPoly(LAKE_PTS, 10, 11, (x) => (x > 6.4 && x < 9.8)); // 南东小段
  balustradeAlongPoly(LAKE_PTS, 11, 12, (x) => (x > 6.4 && x < 9.8)); // 南岸至栈桥
  balustradeAlongPoly(LAKE_PTS, 9, 10, (x) => false);                  // 东南岸

  // 2) 栈桥 + 湖上观景平台（中心 x=8.0，从岸边 z=2.0 伸向湖中 z=-5.2）
  buildGrandBoardwalk();

  // 3) 垂柳（湖岸四周点缀，柳枝下垂）
  const willowSpots = [
    [-4.2, -6.9, 0.3], [-0.8, -10.6, 1.2], [4.5, -12.3, 0.7], [22.5, -10.9, 2.1],
    [28.8, -8.6, 0.4], [31.8, -4.6, 1.9], [24.5, -2.1, 2.5], [15.8, -0.5, 0.9],
    [0.2, -2.4, 2.0], [-7.8, -5.6, 0.6],
  ];
  for (const [x, z, rot] of willowSpots) buildWeepingWillow(x, z, rot);

  // 4) “卧龙湖” 黄蜡石题名刻石（西南岸步道边，面向来向）
  buildEngravedLakeStone(-4.85, -5.35, -0.62);

  // 5) 湖心喷泉池基座与铜色喷头环
  {
    const fx = FOUNTAIN_POS.x, fz = FOUNTAIN_POS.z, waterY = 0.078;
    const basinM = stdMat(0x2e7f99, 0.45, 0.05);
    B_CAMPUS.cyl(basinM, fx, waterY + 0.004, fz, 1.74, 1.74, 0.016, 56, 0, 0, 0, { cast: false });
    const ringGeo = new THREE.TorusGeometry(1.8, 0.068, 8, 64); ringGeo.rotateX(Math.PI / 2);
    B_CAMPUS.add(DM.railStone, ringGeo, mat4(fx, waterY + 0.045, fz, 1, 1, 1, 0), { cast: false });
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI * 2 / 16;
      B_CAMPUS.cyl(MAT.gold, fx + Math.cos(a) * 1.46, waterY + 0.04, fz + Math.sin(a) * 1.46, 0.03, 0.045, 0.06, 8);
    }
    B_CAMPUS.cyl(DM.steel, fx, waterY + 0.02, fz, 0.26, 0.32, 0.06, 16, 0, 0, 0, { cast: false });
  }

  // 6) 湖岸长椅与救生圈立架、亲水平台路灯
  const benchSpots = [[-1.6, -0.4, 0.12], [17.2, 0.9, -0.06], [24.2, 0.8, -0.3], [33.4, -2.2, 1.35], [11.5, -13.2, 3.05], [19.5, -12.5, 2.9]];
  for (const [x, z, ry] of benchSpots) if (!pointInPoly(x, z, LAKE_PTS)) addBench(x, z, ry);
}

