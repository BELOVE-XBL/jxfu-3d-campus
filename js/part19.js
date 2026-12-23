/* ---------- 夜间路灯光晕（单 Points）与地面光池 ---------- */
function buildLampGlowAndPools() {
  // 光晕 Points（米制坐标挂 scene）
  if (!lampGlowPoints && lampGlowPtsArr.length) {
    const pos = [];
    for (let i = 0; i < lampGlowPtsArr.length; i += 3) {
      pos.push(lampGlowPtsArr[i] * WORLD_S, lampGlowPtsArr[i + 1] * WORLD_S, lampGlowPtsArr[i + 2] * WORLD_S);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: (window.__glowTex || (window.__glowTex = makeCanvasTexture(64, 64, (g, W, H) => { const rg = g.createRadialGradient(W/2, H/2, 1, W/2, H/2, W/2); rg.addColorStop(0, 'rgba(255,246,215,1)'); rg.addColorStop(0.32, 'rgba(255,212,128,.62)'); rg.addColorStop(1, 'rgba(255,190,80,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H); }))), color: 0xffd78c, size: 3.2, sizeAttenuation: true,
      transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    lampGlowPoints = new THREE.Points(geo, mat);
    lampGlowPoints.frustumCulled = false;
    scene.add(lampGlowPoints);
  }
  // 地面光池合并成一个 mesh（沙盒坐标挂 exportRoot）
  if (!lampPoolMesh && lampPoolPos.length) {
    const pos = [], uvs = [], idx = [];
    let vBase = 0;
    for (const [x, y, z] of lampPoolPos) {
      const R = 2.15, yy = Math.max(0.068, groundS(x, z)) + 0.016;
      // 注意路面上的光池要略高于路面：直接用 groundHeightAt（米转沙盒）
      const gy = groundHeightAt(x * WORLD_S, z * WORLD_S) / WORLD_S + 0.016;
      const rSeg = 16;
      pos.push(x, gy, z); uvs.push(0.5, 0.5);
      for (let k = 0; k <= rSeg; k++) {
        const a = k / rSeg * Math.PI * 2;
        pos.push(x + Math.cos(a) * R, gy, z + Math.sin(a) * R);
        uvs.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
      }
      for (let k = 0; k < rSeg; k++) idx.push(vBase, vBase + 2 + k, vBase + 1 + k);
      vBase += rSeg + 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    lampPoolMesh = new THREE.Mesh(geo, DM.lampPool);
    lampPoolMesh.renderOrder = 2;
    exportRoot.add(lampPoolMesh);
  }
}

/* ---------- 圆柱立面碰撞收集（在 buildCollisionWorld 前执行） ---------- */
function collectCylFacadeColliders() {
  const wp = new THREE.Vector3(), ws = new THREE.Vector3();
  for (const item of cylFacades) {
    const m = item.mesh;
    m.getWorldPosition(wp); m.getWorldScale(ws);
    const sx = wp.x / WORLD_S, sz = wp.z / WORLD_S;
    const rS = (item.r * ws.x) / WORLD_S;
    const hS = (item.h * ws.y) / WORLD_S;
    const y0S = item.y0 !== undefined ? (wp.y / WORLD_S - hS / 2) : 0;
    addCylS(sx, sz, rS, y0S, hS, 'cyl');
  }
}

/* ---------- 精细细节总装配入口 ---------- */
function buildWalkDetails() {
  buildCampusWall();
  buildFlagPlaza();
  buildSportsDetails();
  buildLakesideDetails();
  buildAviationExtras();
  buildExtraDetailProps();
  buildRoadFurniture();

  // 圆柱形大厅碰撞（科技楼玻璃圆厅、活动中心圆厅等）
  collectCylFacadeColliders();

  // 西大门与北大门导览牌
  makeBlueRoadSign(-72.6, 19.0, '校区西门', '卧龙路 · 学府大道', Math.PI / 2);
  makeBlueRoadSign(-65.2, -42.0, '学府大道北口', '学院路方向', 0);

  B_CAMPUS.build();
}

async function initApp() {
  try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1600))]); } catch (err) {}
  scene.add(actorRoot);
  initDetailBatchers();
  buildFX();
  buildGround();
  buildExtraCampusBase();
  buildSportsZone();
  buildSouthGate();
  buildMainBuilding();
  buildTeaching1();
  buildLibrary();
  buildLab1();
  buildLab2();
  buildScience();
  buildActivityCenter();
  buildCommercial();
  buildCanteen();
  buildDormitories();
  buildBadminton();
  buildTrainingCenter();
  buildHelipad();
  buildAviation();
  buildEastGate();
  buildDisplayPlane();
  buildStaticProps();
  buildVegetation();
  buildDynamicProps();
  buildWalkDetails();
  buildExteriorWorld();
  B_EXT.build();
  finalizeMerged();
  buildPickProxies();
  buildUI();
  bindUIEvents();
  bindCanvasEvents();
  buildSkyDome();
  buildLampGlowAndPools();
  initWalkMode();
  updateTheme(0);
  STATE.themeM = 0;
  enterWalkMode(true);
  renderer.compile(scene, camera);

  window.JXFU = {
    select: (id, fly = true) => { if (STATE.mode === 'walk' && !fly) selectLandmark(+id, false); else onLandmarkChosen(+id); },
    close: () => closeDetail(),
    reset: (fly = false) => { if (STATE.mode === 'orbit') setOverview(fly); else { const sp = WALK_SPAWNS[1]; teleportPlayerS(sp.x, sp.z, sp.tx, sp.tz, sp.pitch); } },
    setTheme: (on) => setTheme(!!on),
    setAuto: (on) => { if (STATE.mode !== 'orbit') enterOrbitMode(false); STATE.autoRotate = !!on; controls.autoRotate = !!on; $('#btnAuto').classList.toggle('active', !!on); },
    exportGLB: (download = true) => exportGLB(download),
    getState: () => ({ selected: STATE.selected, theme: STATE.themeM, target: STATE.themeTarget, meshes: exportRoot.children.length, mode: STATE.mode, camera: camera.position.toArray(), targetPos: controls.target.toArray() }),
    getCamera: () => ({ pos: camera.position.toArray(), target: controls.target.toArray() }),
    setMode: (m) => { if (m === 'orbit') enterOrbitMode(false); else enterWalkMode(false); },
    teleport: (a, b, c, d) => { if (b === undefined) teleportToLandmark(+a); else teleportPlayerS(a, b, c, d, 0.1); },
    teleportLandmark: (id) => teleportToLandmark(+id),
    wallAnchors: () => WALK.southWallAnchors || null, lampPool: () => lampPoolPos,
    getPlayer: () => ({ x: PLAYER.x, y: PLAYER.y, z: PLAYER.z, sx: PLAYER.x / WORLD_S, sz: PLAYER.z / WORLD_S, yaw: PLAYER.yaw, camYaw: PLAYER.camYaw, pitch: PLAYER.camPitch, fp: PLAYER.fp, onGround: PLAYER.onGround, mode: STATE.mode, vy: PLAYER.vy, playerMeshVisible: !!(WALK.playerMesh && WALK.playerMesh.visible), crosshairShow: document.getElementById('crosshair')?.classList.contains('show') }),
    setView: (fp) => { if (STATE.mode !== 'walk') enterWalkMode(false); if (!!fp !== PLAYER.fp) switchPersonView(!!fp); },
    setYawPitch: (yaw, pitch) => { PLAYER.camYaw = yaw; if (pitch !== undefined) PLAYER.camPitch = pitch; },
    pressKey: (code, down = true) => { if (down) WALK.keys.add(code); else WALK.keys.delete(code); },
    clearKeys: () => { WALK.keys.clear(); WALK.joyX = 0; WALK.joyY = 0; },
    jump: () => { if (PLAYER.onGround) { PLAYER.vy = 5.8; PLAYER.onGround = false; return true; } return false; },
    stepSim: (n = 60, dt = 1 / 60) => { for (let i = 0; i < n; i++) updateWalk(dt, performance.now() / 1000 + i * dt); return window.JXFU.getPlayer(); },
    stepAmbient: (n = 60, dt = 1 / 60) => { for (let i = 0; i < n; i++) updateAmbientAnims(dt, performance.now() / 1000 + i * dt); },
    groundAtS: (sx, sz) => groundHeightAt(sx * WORLD_S, sz * WORLD_S) / WORLD_S,
    isBlocked: (sx, sz, yM = null) => isBlockedAt(sx * WORLD_S, sz * WORLD_S, yM === null ? groundHeightAt(sx * WORLD_S, sz * WORLD_S) : yM, 0.36),
    resolveAt: (sx, sz, yM = 0) => { const [x, z] = resolveCollisions(sx * WORLD_S, sz * WORLD_S, yM, GRID_R); return [x / WORLD_S, z / WORLD_S]; },
    setThemeNow: (on) => { setTheme(!!on); STATE.themeM = STATE.themeTarget; updateTheme(STATE.themeM); },
    poseShot: (sx, sz, yaw, pitch = 0.06, fp = false, dist = 4.8) => {
      if (STATE.mode !== 'walk') enterWalkMode(false);
      if (PLAYER.fp !== fp) switchPersonView(fp);
      PLAYER.dist = dist;
      const [fx, fz] = findSafeSpawnS(sx, sz);
      PLAYER.x = fx * WORLD_S; PLAYER.z = fz * WORLD_S;
      PLAYER.y = groundHeightAt(PLAYER.x, PLAYER.z, 0.6);
      PLAYER.vx = PLAYER.vy = PLAYER.vz = 0; PLAYER.onGround = true;
      PLAYER.camYaw = yaw; PLAYER.camPitch = pitch; PLAYER.yaw = yaw + Math.PI;
      if (WALK.playerMesh) WALK.playerMesh.visible = !PLAYER.fp;
      const crEl = document.getElementById('crosshair'); if (crEl) crEl.classList.toggle('show', !!PLAYER.fp);
      if (toastEl) toastEl.classList.remove('show');
      closeDetail();
      updateWalkCamera(0, true); updateWalkShadow();
      if (skyDome) skyDome.position.copy(camera.position);
      updateMarkerPositions();
      renderer.render(scene, camera);
      return window.JXFU.getPlayer();
    },
    renderOnce: () => { if (skyDome && STATE.mode === 'walk') skyDome.position.copy(camera.position); updateMarkerPositions(); renderer.render(scene, camera); return true; },
    stats: () => ({ obbs: obbWorld.length, circs: cirWorld.length, platforms: walkPlatforms.length, groundRects: groundRects.length, npcs: npcs.length, cars: trafficCars.length, flags: flagCloths.length, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, mode: STATE.mode }),
  };

  requestAnimationFrame(tick);
  requestAnimationFrame(() => {
    document.body.classList.add('ready');
  });
}

initApp().catch(err => {
  console.error('INIT_ERROR', err);
  const note = $('#loaderNote');
  if (note) { note.textContent = '3D 场景初始化失败：' + (err && err.message ? err.message : err); note.style.color = '#a5241f'; }
});

