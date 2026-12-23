function buildUI() {
  const list = $('#landmarkList'), chipbar = $('#chipbar');
  LANDMARKS.forEach(lm => {
    const cat = CATS[lm.cat];
    const item = document.createElement('button');
    item.className = 'item'; item.type = 'button'; item.dataset.id = String(lm.id);
    item.style.setProperty('--cat', cat.color);
    item.innerHTML = `<span class="no">${pad2(lm.id)}</span><span class="nm">${lm.name}</span><span class="meta">${cat.label}</span>`;
    item.addEventListener('click', () => onLandmarkChosen(lm.id));
    list.appendChild(item); listItems[lm.id] = item;

    const chip = document.createElement('button');
    chip.className = 'chip'; chip.type = 'button'; chip.dataset.id = String(lm.id);
    chip.innerHTML = `<span class="cno">${lm.id}</span><span>${lm.shortName || lm.name}</span>`;
    chip.addEventListener('click', () => onLandmarkChosen(lm.id));
    chipbar.appendChild(chip); chips[lm.id] = chip;

    const mk = document.createElement('button');
    mk.className = 'marker'; mk.type = 'button'; mk.dataset.id = String(lm.id);
    mk.setAttribute('aria-label', `地标 ${lm.id}：${lm.name}`);
    mk.innerHTML = `<span class="pin">${lm.id}</span><span class="nm">${lm.shortName || lm.name}</span>`;
    mk.addEventListener('click', (e) => { e.stopPropagation(); onLandmarkChosen(lm.id); });
    markersEl.appendChild(mk); markers[lm.id] = mk;
  });
}

function buildPickProxies() {
  const boxes = {
    1: [-11, 30.2, 9.2, 5.4, 4.4], 2: [-20.6, 18.2, 21.2, 10.2, 10.5], 3: [-16.5, 10, 17.2, 8.2, 8.8],
    4: [4.0, 7.4, 17.8, 10.6, 12.0], 5: [15.0, 31.0, 15.2, 7.0, 8.6], 6: [21.5, 22.2, 15.6, 8.0, 12.0],
    7: [30.5, 14.5, 12.4, 10.3, 8.4], 8: [-49.5, 3.2, 20.5, 1.6, 26.5], 9: [-26.0, -5.6, 11.8, 6.8, 11.8],
    10: [-10.0, -9.4, 12.4, 4.2, 4.6], 11: [9.5, -16.45, 13.6, 9.2, 7.8], 12: [-22.8, -24.8, 48.0, 8.8, 16.5],
    13: [13.0, -6.4, 37.5, 2.2, 13.5], 14: [33.0, -38.2, 12.6, 7.6, 9.4], 15: [56.5, -31.5, 12.6, 9.0, 10.5],
    16: [56.0, -18.5, 11.8, 6.4, 11.8], 17: [48.0, -1.0, 16.4, 8.8, 12.4], 18: [65.0, 27.8, 8.6, 5.4, 5.6],
  };
  const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
  LANDMARKS.forEach(lm => {
    const [x, z, w, h, d] = boxes[lm.id] || [lm.x, lm.z, 8, 6, 8];
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x * WORLD_S, (h / 2 + 0.05) * WORLD_S, z * WORLD_S); m.scale.setScalar(WORLD_S); m.userData.lmId = lm.id; m.name = 'pick_' + lm.id;
    m.frustumCulled = false; scene.add(m); pickProxies.push(m); pickByUuid[m.uuid] = lm.id;
  });
}

function updateMarkerPositions() {
  if (!STATE.labels) return;
  const w = innerWidth, h = innerHeight;
  const walk = STATE.mode === 'walk';
  markersEl.classList.toggle('far', !walk && camera.position.distanceTo(controls.target) > 170 * WORLD_S);
  for (const lm of LANDMARKS) {
    const el = markers[lm.id]; if (!el) continue;
    const mx = lm.x * WORLD_S, my = lm.labelY * WORLD_S, mz = lm.z * WORLD_S;
    if (walk) {
      const dCam = Math.hypot(camera.position.x - mx, camera.position.z - mz);
      if (dCam > 195) { el.style.display = 'none'; continue; }
    }
    _v.set(mx, my, mz).project(camera);
    const sx = (_v.x * 0.5 + 0.5) * w, sy = (-_v.y * 0.5 + 0.5) * h;
    if (_v.z > 1 || _v.z < -1 || sx < -80 || sx > w + 80 || sy < -40 || sy > h + 60) { el.style.display = 'none'; continue; }
    el.style.display = 'flex'; el.style.left = sx.toFixed(1) + 'px'; el.style.top = sy.toFixed(1) + 'px';
  }
}

function applyViewInstant(target, dist, az, pol) {
  const sp = Math.sin(pol), cp = Math.cos(pol);
  camera.position.set(target.x + dist * sp * Math.sin(az), target.y + dist * cp, target.z + dist * sp * Math.cos(az));
  controls.target.copy(target); controls.update();
}

function overviewParams() {
  if (getMobile()) return { target: new THREE.Vector3(12.0, 0.1, 1.5).multiplyScalar(WORLD_S), dist: 236 * WORLD_S, az: 0.52, pol: 0.84 };
  return { target: new THREE.Vector3(-14, 1.4, 1.2).multiplyScalar(WORLD_S), dist: 196 * WORLD_S, az: 0.5, pol: 0.86 };
}

function flyTo(target, dist, az, pol, dur = 1100) {
  const sp = Math.sin(pol), cp = Math.cos(pol);
  const toPos = new THREE.Vector3(target.x + dist * sp * Math.sin(az), target.y + dist * cp, target.z + dist * sp * Math.cos(az));
  STATE.tween = { t0: performance.now(), dur, fromPos: camera.position.clone(), toPos, fromTarget: controls.target.clone(), toTarget: target.clone() };
}

function setOverview(fly = false, instant = false) {
  const p = overviewParams();
  if (fly && !instant) flyTo(p.target, p.dist, p.az, p.pol, 1200);
  else { STATE.tween = null; applyViewInstant(p.target, p.dist, p.az, p.pol); }
}

function landmarkParams(lm) {
  const mul = getMobile() ? 1.3 : 1;
  const target = new THREE.Vector3(lm.x, lm.focusY ?? 1.5, lm.z).multiplyScalar(WORLD_S);
  return { target, dist: lm.view.dist * mul * WORLD_S, az: lm.view.az, pol: lm.view.pol };
}

function updateDetail(lm) {
  const cat = CATS[lm.cat];
  detailEl.style.setProperty('--cat', cat.color);
  $('#dCat').querySelector('span').textContent = cat.label;
  $('#dNo').textContent = pad2(lm.id);
  $('#dTitle').textContent = lm.name;
  $('#dWhere').textContent = lm.where;
  $('#dDesc').textContent = lm.desc;
  $('#dCount').textContent = `${pad2(lm.id)} / 18`;
}

function selectLandmark(id, fly = true) {
  const lm = LM_BY_ID[id]; if (!lm) return;
  STATE.selected = id;
  Object.values(listItems).forEach(el => el.classList.toggle('active', +el.dataset.id === id));
  Object.values(chips).forEach(el => el.classList.toggle('active', +el.dataset.id === id));
  Object.values(markers).forEach(el => el.classList.toggle('active', +el.dataset.id === id));
  updateDetail(lm); detailEl.hidden = false;
  selectRing.visible = STATE.mode === 'orbit'; selectRing.position.set(lm.x, 0.13, lm.z); selectRing.userData.baseR = lm.ring; selectRing.scale.setScalar(lm.ring);
  // 列表自动滚动到可视区
  const li = listItems[id]; if (li && li.scrollIntoView) li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  const ci = chips[id]; if (ci && ci.scrollIntoView) ci.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  hintEl.classList.add('hide'); STATE.hintHidden = true;
  if (fly && STATE.mode === 'orbit') {
    STATE.autoRotate = false; controls.autoRotate = false; $('#btnAuto').classList.remove('active');
    const p = landmarkParams(lm); flyTo(p.target, p.dist, p.az, p.pol, 1100);
  }
}

function closeDetail(keepRing = false) {
  STATE.selected = 0; detailEl.hidden = true;
  Object.values(listItems).forEach(el => el.classList.remove('active'));
  Object.values(chips).forEach(el => el.classList.remove('active'));
  Object.values(markers).forEach(el => el.classList.remove('active'));
  if (!keepRing) selectRing.visible = false;
}

function stepLandmark(delta) {
  const cur = STATE.selected || 1;
  let next = cur + delta; if (next < 1) next = 18; if (next > 18) next = 1;
  if (STATE.mode === 'orbit') selectLandmark(next, true); else teleportToLandmark(next);
}

function setTheme(on) {
  STATE.themeTarget = on ? 1 : 0;
  document.body.classList.toggle('night', !!on);
  $('#themeLbl').textContent = on ? '日景' : '夜景';
  $('#btnTheme').setAttribute('aria-label', on ? '切换到日景' : '切换到夜景');
}

function exportGLB(download = true) {
  if (STATE.exporting) return Promise.reject(new Error('正在导出中'));
  STATE.exporting = true;
  const btn = $('#btnExport'); btn.classList.add('loading');
  return new Promise((resolve, reject) => {
    try {
      exportRoot.updateMatrixWorld(true);
      const exporter = new GLTFExporter();
      exporter.parse(exportRoot, (buf) => {
        STATE.exporting = false; btn.classList.remove('loading');
        try {
          const blob = new Blob([buf], { type: 'model/gltf-binary' });
          if (download) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = url; a.download = '江西飞行学院-南昌卧龙校区-概念低模.glb';
            document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
            showToast('GLB 模型已开始下载，可导入 Blender / Unity 查看');
          }
          resolve({ bytes: blob.size });
        } catch (err) { reject(err); }
      }, (err) => {
        STATE.exporting = false; btn.classList.remove('loading'); reject(err);
      }, { binary: true, onlyVisible: true, maxTextureSize: 1024 });
    } catch (err) { STATE.exporting = false; btn.classList.remove('loading'); reject(err); }
  });
}

/* ---------- 射线拾取 / 鼠标事件 ---------- */
const raycaster = new THREE.Raycaster();

const ndc = new THREE.Vector2();

function pickAt(clientX, clientY) {
  ndc.x = (clientX / innerWidth) * 2 - 1; ndc.y = -(clientY / innerHeight) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(pickProxies, false);
  return hits.length ? hits[0].object.userData.lmId : 0;
}

function bindCanvasEvents() {
  canvasEl.addEventListener('pointerdown', (e) => {
    if (STATE.mode !== 'orbit') return;
    STATE.tween = null;
    STATE.dragInfo = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    tooltipEl.classList.remove('show');
  });
  canvasEl.addEventListener('pointerup', (e) => {
    if (STATE.mode !== 'orbit') return;
    const di = STATE.dragInfo; STATE.dragInfo = null;
    if (!di || di.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - di.x, e.clientY - di.y);
    if (moved < 7 && performance.now() - di.t < 600) {
      const id = pickAt(e.clientX, e.clientY);
      if (id) selectLandmark(id, true);
      else if (STATE.selected) closeDetail();
    }
  });
  canvasEl.addEventListener('pointermove', (e) => {
    if (STATE.mode !== 'orbit') { tooltipEl.classList.remove('show'); return; }
    if (e.pointerType === 'touch') return;
    const now = performance.now();
    if (now - STATE.lastHoverCheck < 70) return;
    STATE.lastHoverCheck = now;
    const id = pickAt(e.clientX, e.clientY);
    canvasEl.style.cursor = id ? 'pointer' : 'grab';
    Object.values(markers).forEach(el => el.classList.toggle('hover', +el.dataset.id === id));
    if (id) {
      const lm = LM_BY_ID[id];
      tooltipEl.textContent = `${pad2(id)} · ${lm.name}`;
      tooltipEl.style.left = e.clientX + 'px'; tooltipEl.style.top = e.clientY + 'px';
      tooltipEl.classList.add('show');
    } else tooltipEl.classList.remove('show');
  });
  canvasEl.addEventListener('pointerleave', () => { tooltipEl.classList.remove('show'); });
  canvasEl.addEventListener('wheel', () => { if (STATE.mode === 'orbit') STATE.tween = null; }, { passive: true });
  controls.addEventListener('start', () => { if (STATE.mode !== 'orbit') return; STATE.tween = null; hintEl.classList.add('hide'); STATE.hintHidden = true; });
}

function bindUIEvents() {
  $('#btnTheme').addEventListener('click', () => setTheme(!STATE.themeTarget));
  $('#btnAuto').addEventListener('click', () => {
    STATE.autoRotate = !STATE.autoRotate; controls.autoRotate = STATE.autoRotate; $('#btnAuto').classList.toggle('active', STATE.autoRotate);
    if (STATE.autoRotate) { STATE.tween = null; hintEl.classList.add('hide'); STATE.hintHidden = true; }
  });
  $('#btnLabels').addEventListener('click', () => {
    STATE.labels = !STATE.labels; markersEl.classList.toggle('off', !STATE.labels); $('#btnLabels').classList.toggle('active', STATE.labels);
    if (STATE.labels) updateMarkerPositions();
  });
  $('#btnReset').addEventListener('click', () => {
    if (STATE.mode === 'walk') {
      const sp = WALK_SPAWNS[1]; teleportPlayerS(sp.x, sp.z, sp.tx, sp.tz, sp.pitch);
      closeDetail(); showToast('已回到南门出生点', 2000);
      return;
    }
    STATE.autoRotate = false; controls.autoRotate = false; $('#btnAuto').classList.remove('active');
    closeDetail(); setOverview(true);
    const li = $('#landmarkList'); if (li) li.scrollTop = 0;
    const cb = $('#chipbar'); if (cb) cb.scrollLeft = 0;
  });
  $('#btnExport').addEventListener('click', () => {
    exportGLB(true).catch(err => { console.error(err); showToast('导出失败，请稍后重试'); });
  });
  $('#dClose').addEventListener('click', () => closeDetail());
  const dGoBtn = $('#dGo');
  if (dGoBtn) dGoBtn.addEventListener('click', () => {
    const id = STATE.selected; if (!id) return;
    if (STATE.mode === 'walk') { closeDetail(); teleportToLandmark(id); }
    else selectLandmark(id, true);
  });
  $('#dPrev').addEventListener('click', () => stepLandmark(-1));
  $('#dNext').addEventListener('click', () => stepLandmark(1));
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDetail();
    if (e.key === 'ArrowLeft' && STATE.selected && STATE.mode === 'orbit') stepLandmark(-1);
    if (e.key === 'ArrowRight' && STATE.selected && STATE.mode === 'orbit') stepLandmark(1);
  });
  window.addEventListener('resize', onResize);
}

let _lastMobile = getMobile();

function onResize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = STATE.mode === 'walk' ? (PLAYER.fp ? (getMobile() ? 76 : 72) : (getMobile() ? 66 : 60)) : (getMobile() ? 46 : 38);
  camera.updateProjectionMatrix();
  const mob = getMobile();
  if (mob !== _lastMobile) {
    _lastMobile = mob; controls.autoRotate = false; STATE.autoRotate = false; $('#btnAuto').classList.remove('active');
    if (STATE.mode === 'orbit') { closeDetail(); setOverview(false, true); }
  }
}

function tick(now) {
  const dt = tick._last ? Math.min(0.05, Math.max(0.001, (now - tick._last) / 1000)) : (1 / 60); tick._last = now;
  const t = now / 1000;

  // 昼夜过渡
  const diff = STATE.themeTarget - STATE.themeM;
  if (Math.abs(diff) > 0.001) { STATE.themeM += diff * Math.min(1, dt * 3.4); updateTheme(STATE.themeM); }

  // 水面 / 云 / 旋翼 / 风斗 / 旗帜 / 喷泉 / NPC
  waterUniforms.uTime.value = t;
  for (const c of clouds) {
    c.position.x += dt * c.userData.speed;
    if (c.position.x > 170) c.position.x = -170;
  }
  if (heliRotor) heliRotor.rotation.y += dt * 7.0;
  if (heliTailRotor) heliTailRotor.rotation.z += dt * 13.0;
  if (windSock) windSock.rotation.y = Math.sin(t * 0.7) * 0.25 - 0.6;
  updateAmbientAnims(dt, t);
  if (selectRing.visible && STATE.mode === 'orbit') {
    const r = selectRing.userData.baseR || 6;
    const s = r * (1 + 0.028 * Math.sin(t * 3.2));
    selectRing.scale.setScalar(s);
    selectRing.material.opacity = 0.72 + 0.18 * Math.sin(t * 3.2);
  }

  if (STATE.mode === 'walk') {
    updateWalk(dt, t);
    if (skyDome) skyDome.position.copy(camera.position);
    if (compassEl) {
      const deg = ((-PLAYER.camYaw * 180 / Math.PI) % 360 + 360) % 360;
      const dirs = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
      const dTxt = dirs[Math.round(deg / 45) % 8];
      compassEl.textContent = `${dTxt} ${Math.round(deg)}°`;
    }
    updateMarkerPositions();
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
    return;
  }

  // 沙盘俯瞰模式
  if (STATE.tween) {
    const tw = STATE.tween; const k = easeInOutCubic(clamp((now - tw.t0) / tw.dur, 0, 1));
    camera.position.lerpVectors(tw.fromPos, tw.toPos, k);
    controls.target.lerpVectors(tw.fromTarget, tw.toTarget, k);
    camera.lookAt(controls.target);
    if (k >= 1) STATE.tween = null;
  }
  controls.autoRotate = STATE.autoRotate;
  controls.autoRotateSpeed = 0.55;
  controls.update(dt);
  controls.target.x = clamp(controls.target.x, -78 * WORLD_S, 78 * WORLD_S);
  controls.target.z = clamp(controls.target.z, -50 * WORLD_S, 50 * WORLD_S);
  controls.target.y = clamp(controls.target.y, 0, 14 * WORLD_S);

  updateMarkerPositions();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

/* ---------- 初始化 ---------- */


/* ================= 漫游引擎、加密细节与外围城市模块 ================= */

/* =========================================================
   漫游引擎：角色 / 碰撞 / 相机 / NPC / 小地图 / 昼夜与动态细节
   ========================================================= */
const _unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);

const _mTmp = new THREE.Matrix4(), _qTmp = new THREE.Quaternion(), _eTmp = new THREE.Euler(), _vTmp = new THREE.Vector3(), _sTmp = new THREE.Vector3(1, 1, 1);

function matYawLocal(x, y, z, sx, sy, sz, yaw = 0, rx = 0, rz = 0) {
  const e = new THREE.Euler(rx, yaw, rz, 'YXZ');
  const q = new THREE.Quaternion().setFromEuler(e);
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
}

