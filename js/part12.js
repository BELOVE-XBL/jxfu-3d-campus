function drawMinimap(now, force) {
  if (!mmBase || STATE.mode !== 'walk') return;
  const cv = $('#minimap'); if (!cv) return;
  const g = cv.getContext('2d'), W = cv.width, H = cv.height;
  g.clearRect(0, 0, W, H);
  g.drawImage(mmBase, 0, 0);
  // 地标编号圆点
  for (const lm of LANDMARKS) {
    const [mx, my] = sandboxToMini(lm.x, lm.z, W, H);
    const cat = CATS[lm.cat];
    const sel = STATE.selected === lm.id;
    g.beginPath(); g.arc(mx, my, sel ? 10 : 8, 0, Math.PI * 2);
    g.fillStyle = sel ? '#c9312b' : cat.color; g.fill();
    g.lineWidth = 2; g.strokeStyle = '#fffaf0'; g.stroke();
    g.fillStyle = '#ffffff'; g.font = '700 10.5px "Noto Sans SC",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(lm.id), mx, my + 0.5);
  }
  // 玩家位置与视线箭头
  const [px, py] = sandboxToMini(PLAYER.x / WORLD_S, PLAYER.z / WORLD_S, W, H);
  const dirX = -Math.sin(PLAYER.camYaw), dirZ = -Math.cos(PLAYER.camYaw);
  const ang = Math.atan2(dirZ, dirX);
  g.save();
  g.translate(px, py);
  g.beginPath(); g.arc(0, 0, 13, -0.65, 0.65); g.closePath(); g.fillStyle = 'rgba(255,92,58,.22)'; g.fill();
  g.rotate(ang);
  g.beginPath(); g.moveTo(10, 0); g.lineTo(-7, -7); g.lineTo(-4, 0); g.lineTo(-7, 7); g.closePath();
  g.fillStyle = '#ff4b2b'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#ffffff'; g.stroke();
  g.restore();
}

/* ---------- 动态细节：飘动旗帜、湖心喷泉、环路车辆 ---------- */
let fountainIM = null;

const FOUNTAIN_POS = { x: 17.6, z: -6.2 };

// 沙盒原坐标湖心偏东

function drawFiveStarFlag(g, W, H) {
  g.fillStyle = '#e02319'; g.fillRect(0, 0, W, H);
  function star(cx, cy, r, rotDeg) {
    g.save(); g.translate(cx, cy); g.rotate(rotDeg * Math.PI / 180);
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 === 0 ? r : r * 0.382;
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath(); g.fillStyle = '#ffde00'; g.fill(); g.restore();
  }
  star(W * (5 / 30), H * (5 / 20), H * 0.15, 0);
  const smalls = [[10, 2], [12, 4], [12, 7], [10, 9]];
  for (const [gx, gy] of smalls) {
    const cx = W * (gx / 30), cy = H * (gy / 20);
    const bx = W * (5 / 30), by = H * (5 / 20);
    const ang = Math.atan2(by - cy, bx - cx) * 180 / Math.PI + 90;
    star(cx, cy, H * 0.05, ang);
  }
}

function makeFlagCloth(tex, widthM, heightM, phase) {
  const geo = new THREE.PlaneGeometry(widthM, heightM, 20, 10);
  geo.translate(widthM / 2, -heightM / 2, 0); // 旗杆在 x=0 左缘
  const mat = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.85 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return { mesh, base: geo.attributes.position.array.slice(), w: widthM, phase };
}

function buildDynamicFlagMeshes() {
  const flag1Tex = makeCanvasTexture(600, 400, (g, W, H) => drawFiveStarFlag(g, W, H));
  const flag2Tex = makeCanvasTexture(600, 400, (g, W, H) => {
    g.fillStyle = '#1b5384'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#d9b45e'; g.lineWidth = 10; g.strokeRect(14, 14, W - 28, H - 28);
    g.fillStyle = '#f5ead0'; g.font = '900 72px "Noto Serif SC","KaiTi",serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('江西飞行学院', W * 0.5, H * 0.46);
    g.font = '600 28px "Noto Sans SC",sans-serif'; g.fillStyle = '#e3c782';
    g.fillText('JIANGXI FLIGHT INSTITUTE', W * 0.5, H * 0.69);
  });
  const flag3Tex = makeCanvasTexture(300, 200, (g, W, H) => { g.fillStyle = '#d7352b'; g.fillRect(0, 0, W, H); g.fillStyle = '#f2cc63'; g.fillRect(24, 24, 92, 30); });
  const specs = [[flag2Tex, 3.0, 2.0, 0], [flag1Tex, 3.6, 2.4, 1], [flag3Tex, 3.0, 2.0, 2]];
  for (const [tex, w, h, idx] of specs) {
    const fc = makeFlagCloth(tex, w, h, idx * 1.7);
    scene.add(fc.mesh);
    const tp = flagPoleTops[idx] || { x: 0, y: 10 + idx, z: 0 };
    fc.mesh.position.set(tp.x, tp.y - 0.22, tp.z);
    fc.mesh.rotation.y = -0.55;
    fc.mesh.visible = true;
    flagCloths.push(fc);
  }
}

function buildFountainParticles() {
  // 静态喷泉池与喷头在 details.js 建，水滴粒子放 actorRoot（米制坐标）
  const geo = new THREE.SphereGeometry(0.12, 6, 5);
  fountainIM = new THREE.InstancedMesh(geo, DM.waterJet, 260);
  fountainIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fountainIM.frustumCulled = false;
  actorRoot.add(fountainIM);
  // 夜景喷泉光环
  fountainGlowMat = new THREE.MeshBasicMaterial({
    map: makeCanvasTexture(256, 256, (g, W, H) => {
      const rg = g.createRadialGradient(W / 2, H / 2, 8, W / 2, H / 2, W / 2);
      rg.addColorStop(0, 'rgba(120,230,255,.55)'); rg.addColorStop(0.5, 'rgba(90,180,255,.22)'); rg.addColorStop(1, 'rgba(90,180,255,0)');
      g.fillStyle = rg; g.fillRect(0, 0, W, H);
    }),
    transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  });
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(12.5, 12.5), fountainGlowMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(FOUNTAIN_POS.x * WORLD_S, 0.25, FOUNTAIN_POS.z * WORLD_S);
  actorRoot.add(ring);
}

function updateAmbientAnims(dt, t) {
  if (npcs.length) updateNPCs(dt, t);
  // 旗帜飘动
  for (const fc of flagCloths) {
    if (!fc.mesh.visible) continue;
    const pos = fc.mesh.geometry.attributes.position, base = fc.base;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1];
      const k = x / fc.w;
      const wave = Math.sin(x * 2.8 - t * 5.6 + fc.phase + y * 0.8) * 0.16 * k + Math.sin(x * 6.0 - t * 9.0 + fc.phase) * 0.045 * k;
      pos.setZ(i, wave);
      pos.setY(i, base[i * 3 + 1] - k * k * 0.12 + Math.sin(x * 2.2 - t * 4.2) * 0.035 * k);
    }
    pos.needsUpdate = true;
    fc.mesh.geometry.computeVertexNormals();
  }
  // 喷泉粒子
  if (fountainIM && fountainIM.visible !== false) {
    const cx = FOUNTAIN_POS.x * WORLD_S, cz = FOUNTAIN_POS.z * WORLD_S;
    const baseY = 0.27;
    _sTmp.set(1, 1, 1);
    let idx = 0;
    // 外圈 16 组弧形水柱（向内喷射）
    for (let j = 0; j < 16; j++) {
      const a = j * Math.PI * 2 / 16;
      for (let k = 0; k < 11; k++) {
        const u = ((t * 0.72 + k / 11 + j * 0.061) % 1);
        const rad = lerp(4.1, 0.7, u), yy = baseY + Math.sin(u * Math.PI) * 3.3;
        _vTmp.set(cx + Math.cos(a) * rad, yy, cz + Math.sin(a) * rad);
        const s = 0.62 + u * 1.25;
        _sTmp.set(s, s * 1.5, s);
        _mTmp.compose(_vTmp, _qTmp.identity(), _sTmp);
        fountainIM.setMatrixAt(idx++, _mTmp);
      }
    }
    // 中心高喷与内圈直喷
    for (let k = 0; k < 84; k++) {
      const u = ((t * 0.55 + k / 84) % 1);
      const spread = (k % 7 - 3) * 0.14 * u + Math.sin(k * 7.1) * 0.2 * u;
      const yy = baseY + u * 7.4 - u * u * 4.8;
      _vTmp.set(cx + spread + Math.cos(k) * u * 0.5, Math.max(baseY, yy), cz + Math.sin(k * 3.7) * u * 0.55);
      const s = 0.85 + u * 1.3;
      _sTmp.set(s, s * 1.65, s);
      _mTmp.compose(_vTmp, _qTmp.identity(), _sTmp);
      fountainIM.setMatrixAt(idx++, _mTmp);
    }
    fountainIM.count = idx;
    fountainIM.instanceMatrix.needsUpdate = true;
    if (fountainGlowMat) fountainGlowMat.opacity = Math.pow(STATE.themeM, 1.4) * 0.95;
  }
  // 外环市政道路行驶车辆（沙盒曲线点 → 米制）
  for (const c of trafficCars) {
    c.u = (c.u + c.dir * (c.speed / c.curveLenM) * dt + 1) % 1;
    const p = c.curve.getPointAt(c.u), tan = c.curve.getTangentAt(c.u);
    if (c.dir < 0) { tan.x = -tan.x; tan.z = -tan.z; }
    c.mesh.position.set(p.x * WORLD_S, -0.031, p.z * WORLD_S);
    c.mesh.rotation.y = Math.atan2(-tan.z, tan.x);
  }
}

function createTrafficOnLoop() {
  // 闭合环路与反向内环（沿市政环路双黄线两侧右侧通行）
  function loopPoints(hx, hz) {
    const pts = [], r = 5.5;
    const corners = [[hx - r, -hz + r, -Math.PI / 2, 0], [hx - r, hz - r, 0, Math.PI / 2], [-hx + r, hz - r, Math.PI / 2, Math.PI], [-hx + r, -hz + r, Math.PI, Math.PI * 1.5]];
    for (const [cx, cz, a0, a1] of corners) {
      for (let k = 0; k <= 5; k++) {
        const a = lerp(a0, a1, k / 5);
        pts.push(new THREE.Vector3(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r));
      }
    }
    return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.05);
  }
  const outerCurve = loopPoints(84.4, 52.9); // 外车道
  const innerCurve = loopPoints(81.6, 50.1); // 内车道（反向）
  const colors = ['white', 'silver', 'blue', 'teal', 'red', 'white', 'silver', 'blue', 'red'];
  for (let i = 0; i < 9; i++) {
    const isOuter = i % 2 === 0;
    const curve = isOuter ? outerCurve : innerCurve;
    const mesh = createCarMeshInMeters(colors[i % colors.length], i === 4 ? 1.0 : 1.0);
    if (i === 8) {
      // 一辆校园周边公交车造型（更大一号加涂装）
      mesh.scale.set(1.9, 1.65, 1.55);
    }
    actorRoot.add(mesh);
    const cLen = curve.getLength();
    // 曲线坐标为沙盒单位，getPointAt 后乘 WORLD_S
    trafficCars.push({ mesh, curve, curveLenM: cLen * WORLD_S, u: i / 9, dir: isOuter ? -1 : 1, speed: isOuter ? 9.5 : 8.2 });
  }
  // 修正外环方向使右侧通行：外车道 x=84.4 向北(-z)行驶 dir=-1 时验证曲线切向
}

function createCarMeshInMeters(colorName = 'white') {
  const g = new THREE.Group();
  const bodyMat = CAR_COLORS[colorName] || CAR_COLORS.white;
  const glassM = stdMat(0x2b4757, 0.16, 0.35);
  const addB = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  addB(4.5, 0.78, 1.8, bodyMat, 0, 0.72, 0);
  addB(2.35, 0.68, 1.58, glassM, -0.22, 1.40, 0);
  addB(2.2, 0.1, 1.54, bodyMat, -0.22, 1.76, 0);
  // 前后挡风玻璃斜度感与车灯
  const headM = stdMat(0xfff4d6, 0.3, 0.1, { emissive: 0xffe7b0, emissiveIntensity: 0.25 });
  const tailM = stdMat(0xd9382e, 0.5, 0.05);
  for (const s of [-1, 1]) {
    addB(0.08, 0.16, 0.38, headM, 2.26, 0.84, s * 0.62);
    addB(0.08, 0.16, 0.36, tailM, -2.26, 0.84, s * 0.62);
  }
  const wheelGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 12); wheelGeo.rotateX(Math.PI / 2);
  for (const wx of [-1.42, 1.42]) for (const wz of [-0.86, 0.86]) {
    const w = new THREE.Mesh(wheelGeo, MAT.rubber); w.position.set(wx, 0.33, wz); g.add(w);
  }
  return g;
}

/* ---------- 漫游 UI 事件、键鼠与触屏 ---------- */
function bindWalkEvents() {
  const btnMode = $('#btnMode');
  if (btnMode) btnMode.addEventListener('click', () => {
    if (STATE.mode === 'walk') enterOrbitMode(true); else enterWalkMode(false);
  });
  const btnView = $('#btnView');
  if (btnView) btnView.addEventListener('click', () => { if (STATE.mode !== 'walk') enterWalkMode(false); switchPersonView(!PLAYER.fp); });
  const btnList = $('#btnListToggle');
  if (btnList) btnList.addEventListener('click', () => {
    const open = document.body.classList.toggle('list-open');
    btnList.textContent = open ? '收起导览 ▴' : '📍 导览 / 传送 ▾';
  });

  const mini = $('#minimap');
  if (mini) {
    mini.addEventListener('click', (e) => {
      const rect = mini.getBoundingClientRect();
      const cx = (e.clientX - rect.left) / rect.width * mini.width, cy = (e.clientY - rect.top) / rect.height * mini.height;
      for (const lm of LANDMARKS) {
        const [mx, my] = sandboxToMini(lm.x, lm.z, mini.width, mini.height);
        if (Math.hypot(mx - cx, my - cy) <= 14) { teleportToLandmark(lm.id); return; }
      }
      const sx = MM_BOUNDS.x0 + cx / mini.width * (MM_BOUNDS.x1 - MM_BOUNDS.x0);
      const sz = MM_BOUNDS.z0 + cy / mini.height * (MM_BOUNDS.z1 - MM_BOUNDS.z0);
      const [fx, fz] = findSafeSpawnS(sx, sz);
      const yaw0 = PLAYER.camYaw;
      teleportPlayerS(sx, sz, sx - Math.sin(yaw0) * 4, sz - Math.cos(yaw0) * 4, 0.06);
      PLAYER.camYaw = yaw0;
      closeDetail();
      showToast('已传送至小地图所选位置', 2200);
    });
  }

  // 键盘（挂在 window，iframe 内点击画面后自动聚焦）
  window.addEventListener('keydown', (e) => {
    if (STATE.mode !== 'walk') return;
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    WALK.keys.add(e.code);
    if (e.code === 'Space' && !e.repeat && PLAYER.onGround) { PLAYER.vy = 5.8; PLAYER.onGround = false; }
    if (e.code === 'KeyV' && !e.repeat) switchPersonView(!PLAYER.fp);
    if (e.code === 'KeyM' && !e.repeat) {
      const mb = $('#minimapBox');
      const hidden = mb.dataset.collapsed === '1';
      mb.dataset.collapsed = hidden ? '0' : '1';
      mb.classList.toggle('collapsed', !hidden);
    }
    if (e.code === 'Digit1' && !e.repeat) { teleportToLandmark(1); }
  });
  window.addEventListener('keyup', (e) => { WALK.keys.delete(e.code); });
  window.addEventListener('blur', () => { WALK.keys.clear(); WALK.dragging = false; });

  // 鼠标拖拽转视角 + 滚轮调视距
  canvasEl.addEventListener('pointerdown', (e) => {
    if (STATE.mode !== 'walk') return;
    try { window.focus(); canvasEl.focus(); } catch (err) {}
    if (e.pointerType === 'touch') {
      document.body.classList.add('touch-device');
      if (e.clientX > innerWidth * 0.4 && WALK.lookTouchId === -1) { WALK.lookTouchId = e.pointerId; WALK.lookX = e.clientX; WALK.lookY = e.clientY; WALK.lookX0 = e.clientX; WALK.lookY0 = e.clientY; WALK.lookT0 = performance.now(); }
      setTouchUIVisible();
      return;
    }
    if (e.button !== 0) return;
    WALK.dragging = true; WALK.dragId = e.pointerId; WALK.lastX = e.clientX; WALK.lastY = e.clientY; WALK.downX = e.clientX; WALK.downY = e.clientY;
    canvasEl.style.cursor = 'grabbing';
  });
  window.addEventListener('pointermove', (e) => {
    if (STATE.mode !== 'walk') return;
    if (e.pointerType === 'touch') {
      if (e.pointerId === WALK.lookTouchId) {
        const dx = e.clientX - WALK.lookX, dy = e.clientY - WALK.lookY;
        WALK.lookX = e.clientX; WALK.lookY = e.clientY;
        PLAYER.camYaw -= dx * 0.0065;
        PLAYER.camPitch = clamp(PLAYER.camPitch - dy * 0.005, -0.65, 1.25);
      }
      return;
    }
    if (WALK.dragging && e.pointerId === WALK.dragId) {
      const dx = e.clientX - WALK.lastX, dy = e.clientY - WALK.lastY;
      WALK.lastX = e.clientX; WALK.lastY = e.clientY;
      PLAYER.camYaw -= dx * 0.0046;
      PLAYER.camPitch = clamp(PLAYER.camPitch - dy * 0.0036, -0.65, 1.25);
    }
  });
  window.addEventListener('pointerup', (e) => {
    if (e.pointerId === WALK.dragId) {
      const moved = Math.hypot(e.clientX - (WALK.downX ?? e.clientX), e.clientY - (WALK.downY ?? e.clientY));
      if (moved < 7 && STATE.mode === 'walk' && document.body.classList.contains('ready')) {
        const id = pickAt(e.clientX, e.clientY);
        if (id) selectLandmark(id, false);
      }
      WALK.dragging = false; WALK.dragId = -1; canvasEl.style.cursor = '';
    }
    if (e.pointerId === WALK.lookTouchId) {
      const moved = Math.hypot(e.clientX - (WALK.lookX0 ?? e.clientX), e.clientY - (WALK.lookY0 ?? e.clientY));
      if (moved < 10 && performance.now() - (WALK.lookT0 || 0) < 320 && STATE.mode === 'walk' && document.body.classList.contains('ready')) {
        const id = pickAt(e.clientX, e.clientY);
        if (id) selectLandmark(id, false);
      }
      WALK.lookTouchId = -1;
    }
  });
  const mmBar = $('#minimapBar');
  if (mmBar) mmBar.addEventListener('click', () => {
    const mb = $('#minimapBox'); if (!mb) return;
    const c = !mb.classList.contains('collapsed');
    mb.classList.toggle('collapsed', c); mb.dataset.collapsed = c ? '1' : '0';
  });
  canvasEl.addEventListener('wheel', (e) => {
    if (STATE.mode !== 'walk') return;
    e.preventDefault();
    if (!PLAYER.fp) PLAYER.dist = clamp(PLAYER.dist + e.deltaY * 0.005, 2.2, 18);
  }, { passive: false });

  // 触屏虚拟摇杆
  const joyBase = $('#joyBase'), joyKnob = $('#joyKnob');
  if (joyBase && joyKnob) {
    const setJoy = (dx, dy) => {
      const maxR = 44, l = Math.hypot(dx, dy) || 1, k = l > maxR ? maxR / l : 1;
      const kx = dx * k, ky = dy * k;
      joyKnob.style.transform = `translate(${kx}px,${ky}px)`;
      WALK.joyX = kx / maxR; WALK.joyY = ky / maxR;
    };
    joyBase.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); WALK.touchId = e.pointerId;
      try { joyBase.setPointerCapture(e.pointerId); } catch (_) {}
      const r = joyBase.getBoundingClientRect();
      setJoy(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
    });
    joyBase.addEventListener('pointermove', (e) => {
      if (e.pointerId !== WALK.touchId) return;
      const r = joyBase.getBoundingClientRect();
      setJoy(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
    });
    const endJoy = (e) => { if (e.pointerId === WALK.touchId) { WALK.touchId = -1; setJoy(0, 0); WALK.joyX = 0; WALK.joyY = 0; } };
    joyBase.addEventListener('pointerup', endJoy); joyBase.addEventListener('pointercancel', endJoy);
    $('#btnTouchJump').addEventListener('pointerdown', (e) => { e.stopPropagation(); if (PLAYER.onGround) { PLAYER.vy = 5.8; PLAYER.onGround = false; } });
    const runBtn = $('#btnTouchRun');
    runBtn.addEventListener('click', (e) => { e.stopPropagation(); WALK.touchRun = !WALK.touchRun; runBtn.classList.toggle('on', WALK.touchRun); });
  }

}

function setTouchUIVisible() {
  const tui = $('#touchUI');
  if (tui && STATE.mode === 'walk') tui.style.display = 'block';
}

function initWalkMode() {
  initDynamicSceneActors();
  buildCollisionWorld();
  initNPCs();
  createTrafficOnLoop();
  buildMinimapBase();
  bindWalkEvents();
  if (navigator.maxTouchPoints > 0 || 'ontouchstart' in window) document.body.classList.add('touch-device');
}

