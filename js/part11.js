function updateWalk(dt, t) {
  if (!(dt > 0)) dt = 1 / 60; dt = Math.min(dt, 0.05);
  // 键盘转头辅助 Q / E
  if (WALK.keys.has('KeyQ')) PLAYER.camYaw += dt * 1.8;
  if (WALK.keys.has('KeyE')) PLAYER.camYaw -= dt * 1.8;

  let fIn = 0, rIn = 0;
  if (WALK.keys.has('KeyW') || WALK.keys.has('ArrowUp')) fIn += 1;
  if (WALK.keys.has('KeyS') || WALK.keys.has('ArrowDown')) fIn -= 1;
  if (WALK.keys.has('KeyD') || WALK.keys.has('ArrowRight')) rIn += 1;
  if (WALK.keys.has('KeyA') || WALK.keys.has('ArrowLeft')) rIn -= 1;
  fIn += -WALK.joyY; rIn += WALK.joyX;
  const inLen = Math.hypot(fIn, rIn);
  if (inLen > 1) { fIn /= inLen; rIn /= inLen; }

  const running = WALK.keys.has('ShiftLeft') || WALK.keys.has('ShiftRight') || WALK.touchRun || Math.hypot(WALK.joyX, WALK.joyY) > 0.92;
  const maxSpeed = running ? 8.0 : 4.0;
  const fx = -Math.sin(PLAYER.camYaw), fz = -Math.cos(PLAYER.camYaw);
  const rx = Math.cos(PLAYER.camYaw), rz = -Math.sin(PLAYER.camYaw);
  const wishX = (fx * fIn + rx * rIn) * maxSpeed, wishZ = (fz * fIn + rz * rIn) * maxSpeed;

  const steps = 2, sdt = dt / steps;
  for (let s = 0; s < steps; s++) {
    const acc = PLAYER.onGround ? 20 : 6;
    PLAYER.vx += clamp(wishX - PLAYER.vx, -acc * sdt, acc * sdt);
    PLAYER.vz += clamp(wishZ - PLAYER.vz, -acc * sdt, acc * sdt);
    let nx = PLAYER.x + PLAYER.vx * sdt, nz = PLAYER.z + PLAYER.vz * sdt;
    [nx, nz] = resolveCollisions(nx, nz, PLAYER.y, GRID_R);
    PLAYER.vx = (nx - PLAYER.x) / sdt; PLAYER.vz = (nz - PLAYER.z) / sdt;
    PLAYER.x = nx; PLAYER.z = nz;

    const gh = groundHeightAt(PLAYER.x, PLAYER.z, PLAYER.y);
    if (PLAYER.onGround && PLAYER.vy <= 0) {
      if (Math.abs(PLAYER.y - gh) <= 0.52) { PLAYER.y = gh; PLAYER.vy = 0; }
      else { PLAYER.onGround = false; }
    }
    if (!PLAYER.onGround) {
      PLAYER.vy -= 18 * sdt;
      PLAYER.y += PLAYER.vy * sdt;
      if (PLAYER.vy <= 0 && PLAYER.y <= gh) { PLAYER.y = gh; PLAYER.vy = 0; PLAYER.onGround = true; }
    }
  }

  const spd = Math.hypot(PLAYER.vx, PLAYER.vz);
  if (spd > 0.35) {
    const targetYaw = Math.atan2(PLAYER.vx, PLAYER.vz);
    PLAYER.yaw += wrapAngle(targetYaw - PLAYER.yaw) * Math.min(1, dt * 12);
  } else if (PLAYER.fp) {
    const lookDirYaw = Math.atan2(fx, fz);
    PLAYER.yaw += wrapAngle(lookDirYaw - PLAYER.yaw) * Math.min(1, dt * 10);
  }
  if (WALK.playerMesh) {
    WALK.playerMesh.position.set(PLAYER.x, PLAYER.y, PLAYER.z);
    WALK.playerMesh.rotation.y = PLAYER.yaw;
    animatePerson(WALK.playerMesh, spd, dt, !PLAYER.onGround);
  }

  updateWalkCamera(dt, false);
  updateWalkShadow();

  // 场景边界提示
  const bx = Math.abs(PLAYER.x) / WORLD_S, bz = Math.abs(PLAYER.z) / WORLD_S;
  if ((bx > 110 || bz > 74) && t - WALK.boundaryToastAt > 8) {
    WALK.boundaryToastAt = t;
    showToast('前方已接近校园周边街区尽头，点小地图可快速回校', 3000);
  }

  // 最近地标提示（每 0.2s 更新）
  if (t - WALK.lastHudUpdate > 0.2) {
    WALK.lastHudUpdate = t;
    let best = Infinity, bestLm = null;
    for (const lm of LANDMARKS) {
      const d = Math.hypot(lm.x * WORLD_S - PLAYER.x, lm.z * WORLD_S - PLAYER.z);
      if (d < best) { best = d; bestLm = lm; }
    }
    if (bestLm) {
      const nm = $('#nearName'), nd = $('#nearDist');
      if (nm) nm.textContent = `${bestLm.id}. ${bestLm.name}`;
      if (nd) nd.textContent = Math.round(best);
    }
  }
  if (t - WALK.lastMiniDraw > 0.09) drawMinimap(t, false);
  updateWalkShadow();
}

function updateWalkCamera(dt, instant) {
  const cam = camera;
  cam.fov = PLAYER.fp ? (getMobile() ? 76 : 72) : (getMobile() ? 66 : 60);
  cam.updateProjectionMatrix();
  const cp = Math.cos(PLAYER.camPitch), sp = Math.sin(PLAYER.camPitch);
  // camPitch > 0 表示抬头向上看
  const fx = -Math.sin(PLAYER.camYaw) * cp, fy = sp, fz = -Math.cos(PLAYER.camYaw) * cp;

  if (PLAYER.fp) {
    cam.position.set(PLAYER.x, PLAYER.y + 1.62, PLAYER.z);
    cam.lookAt(cam.position.x + fx, cam.position.y + fy, cam.position.z + fz);
    return;
  }
  // 第三人称：越肩微偏移 + 沿视线反方向伸出吊臂 + 防穿墙收缩
  const rightX = Math.cos(PLAYER.camYaw), rightZ = -Math.sin(PLAYER.camYaw);
  const pivX = PLAYER.x + rightX * 0.30, pivZ = PLAYER.z + rightZ * 0.30, pivY = PLAYER.y + 1.52;
  const hLen = Math.hypot(fx, fz) || 1e-4;
  const backHX = -fx / hLen, backHZ = -fz / hLen;
  const wantHoriz = Math.max(0.4, PLAYER.dist * cp);
  const wantCamY = pivY - PLAYER.dist * sp;
  const clearH = cameraBoomClearance(pivX, pivZ, backHX, backHZ, wantHoriz, pivY, Math.max(pivY, wantCamY));
  const k = clamp(clearH / wantHoriz, 0.12, 1);
  const desiredX2 = pivX + backHX * clearH, desiredZ2 = pivZ + backHZ * clearH;
  const desiredY = Math.max(pivY + (wantCamY - pivY) * k, pivY - 0.6);
  if (instant) cam.position.set(desiredX2, desiredY, desiredZ2);
  else {
    const kk = Math.min(1, dt * 22);
    cam.position.x = lerp(cam.position.x, desiredX2, kk);
    cam.position.y = lerp(cam.position.y, desiredY, kk);
    cam.position.z = lerp(cam.position.z, desiredZ2, kk);
  }
  const minY = hillHeightAt(cam.position.x / WORLD_S, cam.position.z / WORLD_S) * WORLD_S + 0.34;
  if (cam.position.y < minY) cam.position.y = minY;
  cam.lookAt(pivX + fx * 8, pivY + fy * 8, pivZ + fz * 8);
}

function updateWalkShadow() {
  // 阴影相机跟随玩家，缩到 ±36m 让近景阴影清晰
  const snapX = Math.round(PLAYER.x / 2) * 2, snapZ = Math.round(PLAYER.z / 2) * 2;
  const m = STATE.themeM;
  const ox = lerp(48, -44, m), oy = lerp(92, 80, m), oz = lerp(46, -54, m);
  sun.position.set(snapX + ox, oy, snapZ + oz);
  sun.target.position.set(snapX, 0, snapZ);
  sun.target.updateMatrixWorld();
  const sc = sun.shadow.camera;
  if (sc.userData.walkBounds !== true) {
    sc.left = -36; sc.right = 36; sc.top = 36; sc.bottom = -36; sc.near = 10; sc.far = 260;
    sc.updateProjectionMatrix(); sc.userData.walkBounds = true;
  }
}

function restoreOrbitShadow() {
  const sc = sun.shadow.camera;
  sc.left = -260; sc.right = 260; sc.top = 245; sc.bottom = -245; sc.near = 20; sc.far = 950;
  sc.updateProjectionMatrix(); sc.userData.walkBounds = false;
  sun.target.position.set(-20, 0, 0);
  sun.target.updateMatrixWorld();
  const m = STATE.themeM;
  sun.position.set(lerp(58, -44, m) * WORLD_S - 20, lerp(92, 80, m) * WORLD_S, lerp(46, -54, m) * WORLD_S);
}

/* ---------- 校园 NPC 行人 ---------- */
const NPC_ROUTES = [
  [[-10.8, 29], [-8.6, 23], [-5.8, 16.6], [-2, 14.2], [4, 13.6], [10, 13.4]],
  [[-3, -17], [5, -19.6], [13, -19.9], [21, -18.6], [28.5, -15.2]],
  [[12, 3.8], [20, 4.0], [28, 2.8], [34, -1], [35.8, -8]],
  [[-58, -16.5], [-46, -16.4], [-34, -15.6], [-22, -16.6], [-10, -17.5], [-2, -16.2]],
  [[-50, -22.9], [-36, -22.4], [-24, -23.4], [-12, -25.6], [0, -27.8]],
  [[-24, 1.0], [-16, 1.2], [-12.5, -4], [-11, -10.6], [-4, -11.6]],
  [[38.5, 12], [38.2, 4.5], [39.4, 0], [40.4, -5.6]],
  [[36, 18], [42, 24.4], [50, 26.0], [60, 27.5]],
  [[4, 25.8], [5, 21], [7.2, 18.4], [12, 17.2], [14, 13.5], [13.2, 8.5]],
  [[-63, -14], [-62, -4], [-62.5, 6], [-63.5, 12]],
  [[21, -22], [22.5, -28], [25, -32], [30.5, -33.8], [38, -32.8], [45, -32.2]],
  [[34, 16], [36.5, 18], [39, 22.5], [43, 24.8]],
];

const NPC_STYLES = [
  { top: 0xd9c7a7, pants: 0x3c4b63, bagColor: 0x365b8c },
  { top: 0x5b8fb9, pants: 0x2c3a4e, female: true, backpack: false },
  { top: 0xc95647, pants: 0x2b313c, bagColor: 0x3c434a },
  { top: 0xeff0ec, pants: 0x384a68, female: true, bagColor: 0xd9a3a0 },
  { top: 0x233f68, pants: 0x1f2d42, bagColor: 0x8f3029 },
  { top: 0x6b7f5c, pants: 0x33383e, backpack: false },
  { top: 0xe8c15c, pants: 0x3c465a, female: true, backpack: false },
  { top: 0x2f6f73, pants: 0x2b3446, bagColor: 0xb8b2a4 },
  { top: 0xece6da, pants: 0x5a463b, female: true, bagColor: 0x6f4e37 },
  { top: 0x3b4d6b, pants: 0x262f3d, bagColor: 0x2d3744 },
  { top: 0xb85b38, pants: 0x323c50, female: true, backpack: false },
  { top: 0x233f68, pants: 0x1f2d42, bagColor: 0x2b3a52 },
];

function computeNpcTarget(npc) {
  const prev = npc.route[npc.prevIdx], next = npc.route[npc.idx];
  const vx = (next[0] - prev[0]) * WORLD_S, vz = (next[1] - prev[1]) * WORLD_S, l = Math.hypot(vx, vz) || 1;
  const dx = vx / l, dz = vz / l;
  npc.tx = next[0] * WORLD_S + (-dz) * npc.lane;
  npc.tz = next[1] * WORLD_S + dx * npc.lane;
}

function initNPCs() {
  NPC_ROUTES.forEach((route, i) => {
    const mesh = buildPerson(NPC_STYLES[i % NPC_STYLES.length]);
    actorRoot.add(mesh);
    const startP = route[0];
    const npc = {
      mesh, route, prevIdx: 0, idx: 1, dir: 1, speed: 1.2 + (i % 5) * 0.12,
      x: startP[0] * WORLD_S, z: startP[1] * WORLD_S, yaw: 0, lane: ((i % 2 === 0) ? 1 : -1) * (0.5 + (i % 3) * 0.18),
    };
    computeNpcTarget(npc);
    npc.mesh.position.set(npc.x, groundHeightAt(npc.x, npc.z), npc.z);
    npcs.push(npc);
  });
}

function updateNPCs(dt, t) {
  for (const npc of npcs) {
    const dx0 = npc.tx - npc.x, dz0 = npc.tz - npc.z, dist = Math.hypot(dx0, dz0);
    if (dist < 0.6) {
      npc.prevIdx = npc.idx;
      npc.idx += npc.dir;
      if (npc.idx >= npc.route.length) { npc.idx = npc.route.length - 2; npc.dir = -1; npc.prevIdx = npc.route.length - 1; }
      else if (npc.idx < 0) { npc.idx = 1; npc.dir = 1; npc.prevIdx = 0; }
      computeNpcTarget(npc);
      continue;
    }
    const dx = dx0 / dist, dz = dz0 / dist;
    let nx = npc.x + dx * npc.speed * dt, nz = npc.z + dz * npc.speed * dt;
    const py = npc.mesh.position.y;
    [nx, nz] = resolveCollisions(nx, nz, py, 0.3);
    npc.x = nx; npc.z = nz;
    npc.mesh.position.set(nx, lerp(npc.mesh.position.y, groundHeightAt(nx, nz), Math.min(1, dt * 14)), nz);
    const ty = Math.atan2(dx, dz);
    npc.yaw += wrapAngle(ty - npc.yaw) * Math.min(1, dt * 6);
    npc.mesh.rotation.y = npc.yaw;
    animatePerson(npc.mesh, npc.speed, dt, false);
  }
}

/* ---------- 模式切换：漫游 <-> 沙盘 ---------- */
function setWalkModeUI(walk) {
  document.body.classList.toggle('mode-walk', walk);
  const btnMode = $('#btnMode'), modeLbl = $('#modeLbl');
  if (btnMode) {
    btnMode.classList.toggle('active', !walk);
    modeLbl.textContent = walk ? '沙盘俯瞰' : '人物漫游';
    btnMode.title = walk ? '切换到沙盘俯瞰（鸟瞰全校）' : '进入人物漫游（操控角色走进校园）';
  }
  $('#btnAuto').style.display = walk ? 'none' : '';
  $('#btnReset').title = walk ? '回到出生点（南门）' : '回到全景';
  $('#viewLbl').textContent = PLAYER.fp ? '第三人称' : '第一人称';
  $('#btnView').classList.toggle('active', !PLAYER.fp);
  const dGo = $('#dGo');
  if (dGo) {
    dGo.style.display = '';
    dGo.textContent = walk ? '🚶 人物传送到这里' : '🎥 镜头飞到此处';
  }
  const resetLbl = document.querySelector('#btnReset .lbl'); if (resetLbl) resetLbl.textContent = walk ? '南门' : '全景';
  const hintB = hintEl ? hintEl.querySelector('b') : null;
  if (walk) {
    for (const c of trafficCars) if (c.mesh) c.mesh.visible = true;
  } else {
    for (const c of trafficCars) if (c.mesh) c.mesh.visible = false;
  }
  if (skyDome) skyDome.visible = walk;
  if (lampGlowPoints) lampGlowPoints.visible = true;
  markersEl.classList.toggle('far', walk);
  const mini = $('#minimapBox'); if (mini) mini.style.display = walk ? 'block' : 'none';
  const mh = $('#walkHint'); if (mh) mh.style.display = walk ? 'block' : 'none';
  const wn = $('#walkNear'); if (wn) wn.style.display = walk ? 'block' : 'none';
  const cr = $('#crosshair'); if (cr) cr.classList.toggle('show', walk && PLAYER.fp);
  const tui = $('#touchUI'); if (tui) tui.style.display = (walk && document.body.classList.contains('touch-device')) ? 'block' : 'none';
  if (!walk) hintEl.classList.remove('hide');
}

function enterWalkMode(initial = false) {
  STATE.mode = 'walk'; STATE.tween = null; STATE.autoRotate = false; controls.autoRotate = false;
  $('#btnAuto').classList.remove('active');
  controls.enabled = false;
  camera.near = 0.12; camera.far = 8000; camera.updateProjectionMatrix();
  closeDetail();
  exteriorGroup.visible = true;
  if (softShadow) softShadow.visible = false;
  if (selectRing) selectRing.visible = false;
  exportRoot.traverse((o) => { if (o.name === 'plinth' || o.name === 'nameplate') o.visible = false; });
  for (const g of groundTexts) g.visible = false;
  if (scene.fog) { scene.fog.near = 160; scene.fog.far = 2300; }
  updateTheme(STATE.themeM);
  if (!WALK.playerMesh) {
    WALK.playerMesh = buildPerson({ top: 0x2c5a96, pants: 0x263752, bagColor: 0xb83b30 });
    actorRoot.add(WALK.playerMesh);
  }
  WALK.playerMesh.visible = !PLAYER.fp;
  if (initial || !PLAYER.hasSpawned) {
    const sp = WALK_SPAWNS[1];
    teleportPlayerS(sp.x, sp.z, sp.tx, sp.tz, sp.pitch);
    PLAYER.hasSpawned = true;
  }
  setWalkModeUI(true);
  updateWalkCamera(0, true);
  updateWalkShadow();
  drawMinimap(performance.now(), true);
  if (!WALK.welcomeShown) {
    WALK.welcomeShown = true;
    showToast('欢迎来到江西飞行学院！按 W A S D 走进校园，鼠标左键拖动转视角', 5200);
  }
}

function enterOrbitMode(fly = true) {
  STATE.mode = 'orbit'; STATE.tween = null;
  WALK.keys.clear(); WALK.joyX = 0; WALK.joyY = 0; WALK.dragging = false;
  controls.enabled = true;
  camera.near = 2; camera.far = 6000; camera.updateProjectionMatrix();
  exteriorGroup.visible = false;
  if (softShadow) softShadow.visible = true;
  exportRoot.traverse((o) => { if (o.name === 'plinth' || o.name === 'nameplate') o.visible = true; });
  for (const g of groundTexts) g.visible = true;
  if (scene.fog) { scene.fog.near = 4500; scene.fog.far = 12000; }
  restoreOrbitShadow();
  if (WALK.playerMesh) WALK.playerMesh.visible = false;
  camera.fov = getMobile() ? 46 : 38; camera.updateProjectionMatrix();
  setWalkModeUI(false);
  setOverview(fly, !fly);
}

function switchPersonView(fp) {
  PLAYER.fp = !!fp;
  if (PLAYER.fp) PLAYER.camPitch = clamp(PLAYER.camPitch, -0.5, 0.5) + 0.08;
  else PLAYER.camPitch = -0.09;
  if (WALK.playerMesh) WALK.playerMesh.visible = !PLAYER.fp;
  $('#viewLbl').textContent = PLAYER.fp ? '第三人称' : '第一人称';
  $('#btnView').classList.toggle('active', !PLAYER.fp);
  $('#crosshair').classList.toggle('show', STATE.mode === 'walk' && PLAYER.fp);
  updateWalkCamera(0, true);
}

/* ---------- 小地图 ---------- */
let mmBase = null;

const MM_BOUNDS = { x0: -83, x1: 83, z0: -53, z1: 53 };

function sandboxToMini(sx, sz, w, h) {
  return [(sx - MM_BOUNDS.x0) / (MM_BOUNDS.x1 - MM_BOUNDS.x0) * w, (sz - MM_BOUNDS.z0) / (MM_BOUNDS.z1 - MM_BOUNDS.z0) * h];
}

function buildMinimapBase() {
  const cv = $('#minimap'); if (!cv) return;
  const W = cv.width, H = cv.height;
  mmBase = document.createElement('canvas'); mmBase.width = W; mmBase.height = H;
  const g = mmBase.getContext('2d');
  g.fillStyle = '#d8e5d1'; g.fillRect(0, 0, W, H);
  // 校园地块
  g.fillStyle = '#cfe0c5';
  g.fillRect(((-76 - MM_BOUNDS.x0) / 166) * W, ((-45 - MM_BOUNDS.z0) / 106) * H, (152 / 166) * W, (90 / 106) * H);
  // 广场与硬化面
  g.fillStyle = '#e7e1d2';
  for (const r of groundRects) {
    g.save(); const [mx, my] = sandboxToMini(r.x, r.z, W, H);
    g.translate(mx, my); g.rotate(-(r.ry || 0));
    g.fillRect(-r.w / 2 * (W / 166), -r.d / 2 * (H / 106), r.w * (W / 166), r.d * (H / 106));
    g.restore();
  }
  // 道路
  for (const name in roadCurves) {
    const rc = roadCurves[name];
    const pts = rc.curve.getPoints(80);
    g.beginPath();
    pts.forEach((p, i) => { const [mx, my] = sandboxToMini(p.x, p.z, W, H); if (i === 0) g.moveTo(mx, my); else g.lineTo(mx, my); });
    g.strokeStyle = name === '卧龙路' || name === '学府大道' ? '#b9b3a6' : '#ccc5b5';
    g.lineWidth = Math.max(2, rc.width * (W / 166)); g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
  }
  // 湖水
  for (const poly of [LAKE_PTS, POND_PTS]) {
    g.beginPath();
    poly.forEach(([x, z], i) => { const [mx, my] = sandboxToMini(x, z, W, H); if (i === 0) g.moveTo(mx, my); else g.lineTo(mx, my); });
    g.closePath(); g.fillStyle = '#6cb4cf'; g.fill(); g.strokeStyle = '#4e93b0'; g.lineWidth = 1.4; g.stroke();
  }
  // 建筑轮廓（用碰撞 OBB 画准确建筑轮廓）
  for (const ob of obbWorld) {
    if (ob.yMax - ob.yMin < 3.2) continue;
    g.save();
    const cx = ob.cx / WORLD_S, cz = ob.cz / WORLD_S;
    const [mx, my] = sandboxToMini(cx, cz, W, H);
    g.translate(mx, my); g.rotate(ob.ry);
    const wpx = ob.hw * 2 / WORLD_S * (W / 166), hpx = ob.hd * 2 / WORLD_S * (H / 106);
    g.fillStyle = '#f8f4ea'; g.strokeStyle = '#8b8477'; g.lineWidth = 0.8;
    g.fillRect(-wpx / 2, -hpx / 2, wpx, hpx); g.strokeRect(-wpx / 2, -hpx / 2, wpx, hpx);
    g.restore();
  }
  // 指北针说明底色
  g.fillStyle = 'rgba(19,43,47,.65)';
  g.font = '700 14px sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top';
}

