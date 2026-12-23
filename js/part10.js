function groundHeightAt(px, pz, refY = null) {
  const maxAllowed = refY === null ? Infinity : refY + 0.48;
  const sx = px / WORLD_S, sz = pz / WORLD_S;
  let h = hillHeightAt(sx, sz) * WORLD_S;
  // 道路胶囊
  queryCells(roadGrid, px, pz, (s) => {
    if (s.y <= h || s.y > maxAllowed) return;
    const vx = s.x2 - s.x1, vz = s.z2 - s.z1, l2 = vx * vx + vz * vz || 1;
    const t = clamp(((px - s.x1) * vx + (pz - s.z1) * vz) / l2, 0, 1);
    const cx = s.x1 + vx * t, cz = s.z1 + vz * t;
    if ((px - cx) * (px - cx) + (pz - cz) * (pz - cz) <= (s.hw + 0.08) * (s.hw + 0.08)) h = s.y;
  });
  for (let i = 0; i < groundRects.length; i++) {
    const r = groundRects[i];
    if (Math.abs(sx - r.x) > r.w || Math.abs(sz - r.z) > r.d) continue;
    if (inRectS(sx, sz, r) && r.y * WORLD_S > h && r.y * WORLD_S <= maxAllowed) h = r.y * WORLD_S;
  }
  for (let i = 0; i < groundCircles.length; i++) {
    const c = groundCircles[i];
    if ((sx - c.x) * (sx - c.x) + (sz - c.z) * (sz - c.z) <= c.r * c.r && c.y * WORLD_S > h && c.y * WORLD_S <= maxAllowed) h = c.y * WORLD_S;
  }
  for (let i = 0; i < walkPlatforms.length; i++) {
    const p = walkPlatforms[i];
    const [lx, lz] = toLocalS(sx, sz, p);
    if (Math.abs(lx) <= p.w / 2 && Math.abs(lz) <= p.d / 2) {
      const t = p.d > 0.001 ? clamp((p.d / 2 - lz) / p.d, 0, 1) : 1;
      const py = lerp(p.y0, p.y1 ?? p.y0, t) * WORLD_S;
      if (py > h && py <= maxAllowed) h = py;
    }
  }
  return h;
}

// 第三人称防穿墙：2D 线段与附近建筑 OBB 求交
function cameraBoomClearance(px, pz, dirX, dirZ, maxDist, py, camY) {
  let best = maxDist;
  const ex = px + dirX * maxDist, ez = pz + dirZ * maxDist;
  const ix0 = Math.floor(Math.min(px, ex) / CELL_M) - 1, ix1 = Math.floor(Math.max(px, ex) / CELL_M) + 1;
  const iz0 = Math.floor(Math.min(pz, ez) / CELL_M) - 1, iz1 = Math.floor(Math.max(pz, ez) / CELL_M) + 1;
  const seen = new Set();
  for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) {
    const arr = obbGrid.get(gKey(ix, iz)); if (!arr) continue;
    for (const ob of arr) {
      if (seen.has(ob)) continue; seen.add(ob);
      if (Math.min(py, camY) > ob.yMax || ob.yMin > Math.max(py, camY)) continue;
      const dx = px - ob.cx, dz = pz - ob.cz;
      const rx = dirX * ob.cos - dirZ * ob.sin, rz = dirX * ob.sin + dirZ * ob.cos;
      const lx = dx * ob.cos - dz * ob.sin, lz = dx * ob.sin + dz * ob.cos;
      const hw = ob.hw + 0.28, hd = ob.hd + 0.28;
      let tmin = 0, tmax = maxDist;
      if (Math.abs(rx) < 1e-8) { if (Math.abs(lx) > hw) continue; }
      else {
        let t1 = (-hw - lx) / rx, t2 = (hw - lx) / rx;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      }
      if (Math.abs(rz) < 1e-8) { if (Math.abs(lz) > hd) continue; }
      else {
        let t1 = (-hd - lz) / rz, t2 = (hd - lz) / rz;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      }
      if (tmin > 0.05 && tmin < best) best = tmin;
    }
  }
  return best;
}

/* ---------- 人物建模与关节动画 ---------- */
function buildPerson(opt = {}) {
  const skin = stdMat(opt.skin || 0xf0c9ac, 0.82);
  const hairMat = stdMat(opt.hair || 0x282320, 0.88);
  const topMat = stdMat(opt.top || 0x233f68, 0.85);
  const bottomMat = stdMat(opt.pants || 0x253246, 0.88);
  const shoeMat = stdMat(opt.shoes || 0x262b30, 0.7);
  const soleMat = stdMat(0xece9e0, 0.8);
  const goldM = stdMat(0xd8b35c, 0.4, 0.45);
  const whiteM = stdMat(0xf6f3eb, 0.85);

  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);

  // 骨盆与双腿
  const hips = new THREE.Group(); hips.position.y = 0.93; body.add(hips);
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.16, 0.22), bottomMat); pelvis.position.y = 0.01; pelvis.castShadow = true; hips.add(pelvis);

  function makeLeg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.09, -0.04, 0); hips.add(hip);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.42, 0.145), bottomMat); thigh.position.y = -0.20; thigh.castShadow = true; hip.add(thigh);
    const knee = new THREE.Group(); knee.position.y = -0.41; hip.add(knee);
    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.40, 0.125), bottomMat); shin.position.y = -0.19; shin.castShadow = true; knee.add(shin);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.085, 0.24), shoeMat); shoe.position.set(0, -0.405, 0.045); shoe.castShadow = true; knee.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.124, 0.022, 0.246), soleMat); sole.position.set(0, -0.44, 0.045); knee.add(sole);
    return { hip, knee };
  }
  const legL = makeLeg(1), legR = makeLeg(-1);

  // 上身躯干（制服外套）
  const torso = new THREE.Group(); torso.position.y = 1.02; body.add(torso);
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.172, 0.52, 10), topMat);
  chest.scale.set(1.12, 1, 0.74); chest.position.y = 0.25; chest.castShadow = true; torso.add(chest);
  const waist = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.05, 0.23), bottomMat); waist.position.y = 0.01; torso.add(waist);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.036, 0.015), goldM); buckle.position.set(0, 0.01, 0.118); torso.add(buckle);

  // 衬衫领口、领带与肩章
  const collarL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.065, 0.025), whiteM); collarL.position.set(0.05, 0.485, 0.12); collarL.rotation.z = -0.42; torso.add(collarL);
  const collarR = collarL.clone(); collarR.position.x = -0.05; collarR.rotation.z = 0.42; torso.add(collarR);
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.21, 0.016), stdMat(opt.tie || 0xb4322c, 0.75)); tie.position.set(0, 0.35, 0.138); tie.rotation.x = -0.06; torso.add(tie);
  for (const s of [-1, 1]) {
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.024, 0.14), goldM); ep.position.set(s * 0.19, 0.50, 0); torso.add(ep);
  }
  // 校徽胸章
  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 12), goldM); badge.rotation.x = Math.PI / 2; badge.position.set(-0.105, 0.36, 0.145); torso.add(badge);

  // 背包
  if (opt.backpack !== false) {
    const bpMat = stdMat(opt.bagColor || 0x8f3029, 0.8);
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.37, 0.16), bpMat); bag.position.set(0, 0.25, -0.19); bag.castShadow = true; torso.add(bag);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.16, 0.05), bpMat); pocket.position.set(0, 0.16, -0.28); torso.add(pocket);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.04), bottomMat); handle.position.set(0, 0.45, -0.18); torso.add(handle);
    for (const s of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.4, 0.025), bottomMat); strap.position.set(s * 0.125, 0.26, 0.135); strap.rotation.z = s * 0.06; torso.add(strap);
      const strapTop = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.025, 0.22), bottomMat); strapTop.position.set(s * 0.125, 0.49, -0.02); torso.add(strapTop);
    }
  }

  // 双臂
  function makeArm(side) {
    const sh = new THREE.Group(); sh.position.set(side * 0.25, 0.455, 0); torso.add(sh);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.28, 0.11), topMat); upper.position.y = -0.125; upper.castShadow = true; sh.add(upper);
    const elbow = new THREE.Group(); elbow.position.y = -0.26; sh.add(elbow);
    const fore = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.24, 0.10), topMat); fore.position.y = -0.11; fore.castShadow = true; elbow.add(fore);
    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.028, 0.104), whiteM); cuff.position.y = -0.225; elbow.add(cuff);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.085, 0.088), skin); hand.position.y = -0.275; elbow.add(hand);
    return { sh, elbow };
  }
  const armL = makeArm(1), armR = makeArm(-1);

  // 脖子与头部
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.09, 8), skin); neck.position.y = 0.53; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.655; torso.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.108, 16, 12), skin); skull.scale.set(0.92, 1.12, 1.0); skull.castShadow = true; head.add(skull);
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.114, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hairCap.scale.set(0.96, 1.14, 1.05); hairCap.position.set(0, 0.01, -0.012); head.add(hairCap);
  if (opt.female) {
    const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.25, 0.075), hairMat); backHair.position.set(0, -0.075, -0.082); head.add(backHair);
    for (const s of [-1, 1]) { const sideHair = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.2, 0.11), hairMat); sideHair.position.set(s * 0.096, -0.05, -0.02); head.add(sideHair); }
  } else {
    const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.13, 0.06), hairMat); backHair.position.set(0, -0.012, -0.085); head.add(backHair);
  }
  const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.044, 0.042), hairMat); bangs.position.set(0, 0.078, 0.09); head.add(bangs);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.024, 0.012), stdMat(0x202428, 0.5)); eye.position.set(s * 0.037, 0.01, 0.102); head.add(eye);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.008, 0.01), hairMat); brow.position.set(s * 0.038, 0.036, 0.103); head.add(brow);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), skin); ear.position.set(s * 0.099, -0.005, 0); head.add(ear);
  }
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.028, 0.02), skin); nose.position.set(0, -0.015, 0.108); head.add(nose);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.007, 0.008), stdMat(0xb87c6a, 0.8)); mouth.position.set(0, -0.046, 0.104); head.add(mouth);

  root.userData.rig = { body, hips, torso, head, legL, legR, armL, armR };
  root.userData.phase = Math.random() * 6.28;
  return root;
}

function animatePerson(person, speed, dt, airborne = false) {
  const r = person.userData.rig; if (!r) return;
  const runK = clamp(speed / 8.0, 0, 1), moveK = clamp(speed / 2.6, 0, 1);
  person.userData.phase = (person.userData.phase || 0) + dt * (speed > 0.15 ? (5.5 + speed * 1.15) : 1.6);
  const ph = person.userData.phase;
  if (airborne) {
    r.legL.hip.rotation.x = lerp(r.legL.hip.rotation.x, -0.65, Math.min(1, dt * 12));
    r.legR.hip.rotation.x = lerp(r.legR.hip.rotation.x, 0.2, Math.min(1, dt * 12));
    r.legL.knee.rotation.x = lerp(r.legL.knee.rotation.x, 0.9, Math.min(1, dt * 12));
    r.legR.knee.rotation.x = lerp(r.legR.knee.rotation.x, 0.4, Math.min(1, dt * 12));
    r.armL.sh.rotation.x = lerp(r.armL.sh.rotation.x, -1.4, Math.min(1, dt * 10));
    r.armR.sh.rotation.x = lerp(r.armR.sh.rotation.x, -1.2, Math.min(1, dt * 10));
    r.armL.elbow.rotation.x = -0.4; r.armR.elbow.rotation.x = -0.4;
    r.hips.position.y = lerp(r.hips.position.y, 0.95, Math.min(1, dt * 10));
    r.torso.rotation.x = lerp(r.torso.rotation.x, -0.08, Math.min(1, dt * 10));
    return;
  }
  const legAmp = 0.58 * moveK + 0.2 * runK;
  const armAmp = 0.42 * moveK + 0.38 * runK;
  const sL = Math.sin(ph), sR = Math.sin(ph + Math.PI);
  r.legL.hip.rotation.x = -sL * legAmp;
  r.legR.hip.rotation.x = -sR * legAmp;
  r.legL.knee.rotation.x = Math.max(0, Math.sin(ph - 1.3)) * (0.85 + 0.4 * runK) * moveK + 0.03;
  r.legR.knee.rotation.x = Math.max(0, Math.sin(ph + Math.PI - 1.3)) * (0.85 + 0.4 * runK) * moveK + 0.03;
  r.armL.sh.rotation.x = sL * armAmp; // 左臂与左腿反相：sL 正值时左腿向前(-x rot)，左臂向后(+x rot)
  r.armR.sh.rotation.x = sR * armAmp;
  r.armL.sh.rotation.z = 0.06 + 0.04 * moveK;
  r.armR.sh.rotation.z = -0.06 - 0.04 * moveK;
  r.armL.elbow.rotation.x = -0.22 - runK * 0.85 - Math.max(0, sL) * 0.25 * moveK;
  r.armR.elbow.rotation.x = -0.22 - runK * 0.85 - Math.max(0, sR) * 0.25 * moveK;
  const bob = Math.abs(Math.sin(ph)) * (0.03 + 0.05 * runK) * moveK;
  r.hips.position.y = 0.93 + bob;
  r.torso.position.y = 1.02 + bob;
  r.torso.rotation.x = -0.1 * runK * moveK;
  r.torso.rotation.y = Math.sin(ph) * 0.06 * moveK;
  r.head.rotation.y = Math.sin(ph) * -0.04 * moveK;
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/* ---------- 漫游玩家状态与输入 ---------- */
const PLAYER = {
  x: -12 * WORLD_S, y: 0.2, z: 34 * WORLD_S,
  vx: 0, vy: 0, vz: 0, yaw: 0, camYaw: 0, camPitch: 0.2, dist: 4.8, fp: false, onGround: true,
};

const WALK = {
  keys: new Set(), dragging: false, dragId: -1, lastX: 0, lastY: 0,
  joyX: 0, joyY: 0, touchRun: false, touchId: -1, lookTouchId: -1, lookX: 0, lookY: 0,
  playerMesh: null, lastMiniDraw: 0, lastHudUpdate: 0, welcomeShown: false, boundaryToastAt: 0,
};

// 18 个地标的推荐步行落脚点与朝向目标（沙盒原坐标，findSafeSpawn 会自动避开障碍与水）
const WALK_SPAWNS = {
  1:  { x: -12.55, z: 36.2, tx: -10.2, tz: 26.0, pitch: 0.06 },
  2:  { x: -18.6, z: 28.2, tx: -20.5, tz: 18.2, pitch: 0.18 },
  3:  { x: -14.4, z: 16.8, tx: -16.5, tz: 10.0, pitch: 0.16 },
  4:  { x: 4.2, z: 16.4, tx: 4.0, tz: 7.4, pitch: 0.12 },
  5:  { x: 12.8, z: 33.2, tx: 15.0, tz: 30.5, pitch: 0.16 },
  6:  { x: 24.8, z: 28.6, tx: 21.5, tz: 22.2, pitch: 0.16 },
  7:  { x: 30.2, z: 21.2, tx: 30.5, tz: 14.5, pitch: 0.16 },
  8:  { x: -43.2, z: 5.2, tx: -50.5, tz: 3.0, pitch: 0.1 },
  9:  { x: -25.4, z: 4.6, tx: -26.0, tz: -5.6, pitch: 0.16 },
  10: { x: -10.4, z: -5.7, tx: -10.2, tz: -9.4, pitch: 0.09 },
  11: { x: 2.8, z: -13.4, tx: 9.5, tz: -16.45, pitch: 0.1 },
  12: { x: -30.0, z: -14.2, tx: -30.0, tz: -21.5, pitch: 0.16 },
  13: { x: 8.0, z: -5.0, tx: 17.5, tz: -6.2, pitch: 0.14 },
  14: { x: 33.0, z: -32.6, tx: 33.0, tz: -38.2, pitch: 0.16 },
  15: { x: 54.2, z: -25.8, tx: 56.5, tz: -31.5, pitch: 0.16 },
  16: { x: 51.2, z: -15.2, tx: 56.0, tz: -18.5, pitch: 0.15 },
  17: { x: 50.2, z: 9.8, tx: 48.5, tz: -0.8, pitch: 0.12 },
  18: { x: 60.0, z: 29.3, tx: 70.0, tz: 26.6, pitch: 0.07 },
};

function onLandmarkChosen(id) {
  if (STATE.mode !== 'walk') { selectLandmark(id, true); return; }
  document.body.classList.remove('list-open');
  const lb = $('#btnListToggle'); if (lb) lb.textContent = '📍 导览 / 传送 ▾';
  closeDetail();
  teleportToLandmark(id);
}

function teleportToLandmark(id) {
  const lm = LM_BY_ID[id]; if (!lm) return;
  const sp = WALK_SPAWNS[id] || { x: lm.x + 4, z: lm.z + 8, tx: lm.x, tz: lm.z, pitch: 0.16 };
  teleportPlayerS(sp.x, sp.z, sp.tx, sp.tz, sp.pitch);
  selectLandmark(id, false);
  detailEl.hidden = true;
  showToast(`已到达「${lm.name}」附近 · WASD 走近看看，点击建筑可看介绍`, 2600);
}

function teleportPlayerS(sx, sz, tx, tz, pitch = 0.18) {
  const [fx, fz] = findSafeSpawnS(sx, sz);
  PLAYER.x = fx * WORLD_S; PLAYER.z = fz * WORLD_S;
  PLAYER.y = groundHeightAt(PLAYER.x, PLAYER.z, 0.6);
  PLAYER.vx = PLAYER.vy = PLAYER.vz = 0; PLAYER.onGround = true;
  const txM = (tx ?? fx) * WORLD_S, tzM = (tz ?? fz - 5) * WORLD_S;
  PLAYER.camYaw = Math.atan2(-(txM - PLAYER.x), -(tzM - PLAYER.z));
  PLAYER.yaw = Math.atan2(txM - PLAYER.x, tzM - PLAYER.z);
  PLAYER.camPitch = PLAYER.fp ? pitch : -0.055;
  if (WALK.playerMesh) {
    WALK.playerMesh.position.set(PLAYER.x, PLAYER.y, PLAYER.z);
    WALK.playerMesh.rotation.y = PLAYER.yaw;
  }
  updateWalkCamera(0, true);
  drawMinimap(performance.now(), true);
}

