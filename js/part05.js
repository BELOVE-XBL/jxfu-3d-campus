function addBench(x, z, ry = 0) {
  const gy = groundS(x, z);
  const g = new THREE.Group(); g.position.set(x, gy, z); g.rotation.y = ry;
  const legM = MAT.metalDark || MAT.dark;
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(uM(1.8), 0.022, uM(0.12)), MAT.wood);
    s.position.set(0, uM(0.44), -uM(0.14) + i * uM(0.135)); s.castShadow = true; s.receiveShadow = true; g.add(s);
  }
  for (let i = 0; i < 2; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(uM(1.8), uM(0.1), 0.018), MAT.wood);
    s.position.set(0, uM(0.62 + i * 0.15), -uM(0.24)); s.rotation.x = -0.16; s.castShadow = true; g.add(s);
  }
  for (const sx of [-uM(0.72), uM(0.72)]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, uM(0.44), uM(0.4)), legM); leg.position.set(sx, uM(0.22), 0); g.add(leg);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, uM(0.46)), legM); arm.position.set(sx, uM(0.62), -uM(0.02)); g.add(arm);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.035, uM(0.32), 0.035), legM); post.position.set(sx, uM(0.52), -uM(0.22)); g.add(post);
  }
  exportRoot.add(g);
  addObbS(x, z, uM(1.84), uM(0.56), ry, gy - 0.02, uM(0.9), 'bench');
}

const CAR_COLORS = { white: stdMat(0xf0eee8, 0.4, 0.1), teal: stdMat(0x3f7f8b, 0.45, 0.15), red: stdMat(0xb84a3e, 0.45, 0.1), silver: stdMat(0xb9c0c2, 0.42, 0.25), blue: stdMat(0x3e6388, 0.45, 0.15) };

function addCar(x, z, ry, colorName = 'white', s = 1) {
  const holder = new THREE.Group();
  const gy = groundHeightAt(x * WORLD_S, z * WORLD_S) / WORLD_S;
  holder.position.set(x, gy, z); holder.rotation.y = ry;
  const cm = createCarMeshInMeters(colorName);
  cm.scale.setScalar(1 / WORLD_S);
  holder.add(cm); exportRoot.add(holder);
  addObbS(x, z, 4.6 / WORLD_S, 1.9 / WORLD_S, ry, 0, 0.66, 'parkedCar');
}

let flowerBedTex = null;

function addFlowerBed(x, z, w, d, ry = 0) {
  if (!flowerBedTex) {
    flowerBedTex = makeCanvasTexture(256, 96, (g, W, H) => {
      g.fillStyle = '#4f8a50'; g.fillRect(0, 0, W, H);
      const cols = ['#d8524a', '#f0a3aa', '#f2d168', '#f8f3e3', '#e2725b'];
      for (let i = 0; i < 150; i++) {
        const cx = hash2(i, 5) * W, cy = hash2(i, 13) * H, r = 2.5 + hash2(i, 21) * 3.4;
        g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.fill();
      }
    });
  }
  const g = new THREE.Group(); g.position.set(x, 0.04, z); g.rotation.y = ry;
  const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), MAT.hedge); base.position.y = 0.15; base.castShadow = true; base.receiveShadow = true; g.add(base);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.12, d - 0.12), new THREE.MeshStandardMaterial({ map: flowerBedTex, roughness: 0.95 }));
  top.rotation.x = -Math.PI / 2; top.position.y = 0.305; g.add(top);
  exportRoot.add(g);
  addObbS(x, z, w, d, ry, 0, 0.32, 'flowerbed');
}

function addBusStop(x, z, ry = 0) {
  const gy = groundS(x, z);
  const g = new THREE.Group(); g.position.set(x, gy, z); g.rotation.y = ry; exportRoot.add(g);
  // 混凝土站台
  const slab = new THREE.Mesh(new THREE.BoxGeometry(uM(4.6), uM(0.12), uM(2.0)), MAT.stone);
  slab.position.y = uM(0.06); slab.receiveShadow = true; g.add(slab);
  // 四根立柱 + 顶棚 + 玻璃背板 + 座椅 + 线路牌
  for (const px of [-uM(2.0), uM(2.0)]) for (const pz of [-uM(0.72), uM(0.72)]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, uM(2.6), 0.06), MAT.metalDark || MAT.dark);
    post.position.set(px, uM(1.3), pz); post.castShadow = true; g.add(post);
    const [cx, cz] = localToS(x, z, ry, px, pz);
    addCylS(cx, cz, 0.035, 0, 1.2, 'busPost');
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(uM(4.6), uM(0.12), uM(1.8)), MAT.roofSlate);
  roof.position.set(0, uM(2.64), 0); roof.castShadow = true; g.add(roof);
  const glassM = new THREE.MeshStandardMaterial({ color: 0x9fc7d6, transparent: true, opacity: 0.36, roughness: 0.15, metalness: 0.1 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(uM(3.8), uM(1.9)), glassM);
  back.position.set(0, uM(1.32), -uM(0.7)); g.add(back);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(uM(2.8), uM(0.08), uM(0.42)), MAT.wood);
  seat.position.set(0, uM(0.45), -uM(0.42)); g.add(seat);
  textPlate(g, '校园公交 · 卧龙线', 0, uM(2.3), uM(0.92), { w: uM(3.0), h: uM(0.42), bg: '#1c628f', color: '#ffffff', border: '#d8ecf5', borderW: 4, font: '700 96px "Noto Sans SC",sans-serif' });
  addObbS(x, z, uM(4.0), 0.1, ry, gy, 1.0, 'busBack');
}

function addPavilion(x, z, ry = 0) {
  const gy = groundS(x, z);
  const g = new THREE.Group(); g.position.set(x, gy, z); g.rotation.y = ry; exportRoot.add(g);
  const R = uM(3.5), topH = uM(0.36);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(R, R + 0.06, topH, 6), MAT.stone);
  base.rotation.y = Math.PI / 6; base.position.y = topH / 2; base.receiveShadow = true; base.castShadow = true; g.add(base);
  groundCircles.push({ x, z, r: R - 0.08, y: gy + topH });
  // 南侧三级踏步坡道
  const stepStart = R * 0.82, stepEnd = R + uM(1.1);
  const midR = (stepStart + stepEnd) / 2, lenR = stepEnd - stepStart;
  const [rx, rz] = localToS(x, z, ry, 0, midR);
  walkPlatforms.push({ x: rx, z: rz, w: uM(2.0), d: lenR, ry, y0: 0.02, y1: gy + topH });
  for (let s = 0; s < 3; s++) {
    const sh = (gy + topH - 0.02) * (3 - s) / 3 + 0.02;
    const sb = new THREE.Mesh(new THREE.BoxGeometry(uM(2.0), sh, lenR / 3 + 0.03), MAT.stone);
    sb.position.set(0, sh / 2, stepStart + (s + 0.5) * lenR / 3); g.add(sb);
  }
  // 6 根朱红立柱与柱础
  const colR = R * 0.78, colH = uM(3.1);
  for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3 + Math.PI / 6;
    const cx = Math.cos(a) * colR, cz = Math.sin(a) * colR;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(uM(0.16), uM(0.18), colH, 12), MAT.red || MAT.roofSlate);
    if (MAT.pavilionRed) col.material = MAT.pavilionRed;
    col.position.set(cx, topH + colH / 2, cz); col.castShadow = true; g.add(col);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(uM(0.26), uM(0.28), uM(0.22), 10), MAT.stone);
    ped.position.set(cx, topH + uM(0.11), cz); g.add(ped);
    const [wx, wz] = localToS(x, z, ry, cx, cz);
    addCylS(wx, wz, uM(0.22), gy, uM(3.6), 'pavCol');
  }
  // 环形坐凳（6 边）
  for (let k = 0; k < 6; k++) {
    if (k === 1 || k === 2) continue; // 南侧留空进出
    const a = k * Math.PI / 3 + Math.PI / 3;
    const bx = Math.cos(a) * colR * 0.94, bz = Math.sin(a) * colR * 0.94;
    const bench = new THREE.Mesh(new THREE.BoxGeometry(colR * 0.92, uM(0.08), uM(0.45)), MAT.wood);
    bench.position.set(bx, topH + uM(0.45), bz); bench.rotation.y = -a + Math.PI / 2; bench.castShadow = true; g.add(bench);
  }
  // 双重檐六角攒尖顶 + 宝顶 + 挂落红绸灯笼
  const eave1 = new THREE.Mesh(new THREE.ConeGeometry(R * 1.28, uM(1.35), 6, 1, true), MAT.roofSlate);
  eave1.material = MAT.roofSlate; eave1.position.y = topH + colH + uM(0.62); eave1.castShadow = true; g.add(eave1);
  const rim1 = new THREE.Mesh(new THREE.TorusGeometry(R * 1.25, 0.045, 6, 6), MAT.woodDark);
  rim1.rotation.x = Math.PI / 2; rim1.rotation.z = Math.PI / 6; rim1.position.y = topH + colH - 0.02; g.add(rim1);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.56, R * 0.62, uM(0.75), 6, 1, true), MAT.cream || MAT.warmWhite);
  drum.position.y = topH + colH + uM(1.45); g.add(drum);
  const eave2 = new THREE.Mesh(new THREE.ConeGeometry(R * 0.88, uM(1.45), 6), MAT.roofSlate);
  eave2.position.y = topH + colH + uM(2.45); eave2.castShadow = true; g.add(eave2);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(uM(0.24), 12, 10), MAT.gold || MAT.warmWhite);
  finial.position.y = topH + colH + uM(3.28); g.add(finial);
  const lanternM = new THREE.MeshStandardMaterial({ color: 0xc83026, emissive: 0xb8281a, emissiveIntensity: 0.35, roughness: 0.5 });
  windowMats.push(lanternM); // 夜间随建筑灯光一起微亮
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(uM(0.32), 14, 10), lanternM);
  lantern.scale.y = 1.18; lantern.position.set(0, topH + colH - uM(0.28), 0); g.add(lantern);
}

function addPier(x, z, len, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0.05, z); g.rotation.y = ry;
  for (let i = 0; i < 10; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, len / 10 - 0.03), i % 2 ? MAT.wood : stdMat(0x9c734b, 0.9));
    plank.position.set(0, 0.16, -i * len / 10); plank.castShadow = true; g.add(plank);
  }
  for (const sx of [-0.6, 0.6]) for (let i = 0; i < 5; i++) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.48, 0.09), MAT.woodDark); post.position.set(sx, 0.36, -i * len / 4.5); g.add(post);
  }
  for (const sx of [-0.6, 0.6]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, len), MAT.woodDark); rail.position.set(sx, 0.62, -len / 2); g.add(rail); }
  exportRoot.add(g);
}

function addLilyPads() {
  const geo = new THREE.CylinderGeometry(0.25, 0.25, 0.025, 7);
  const mat = stdMat(0x5f9a5a, 0.85);
  const flowerGeo = new THREE.IcosahedronGeometry(0.12, 0);
  let placed = 0, tries = 0;
  while (placed < 26 && tries < 200) {
    tries++;
    const a = rr(0, Math.PI * 2), rad = rr(0, 11);
    const x = 12.5 + Math.cos(a) * rad, z = -6.4 + Math.sin(a) * rad * 0.42;
    if (!pointInPoly(x, z, LAKE_PTS)) continue;
    if (x > 5.0 && x < 11.0 && z > -7.6 && z < 2.7) continue;
    // 距岸至少 1.4
    let ok = true; for (const [ex, ez] of LAKE_EDGE) if (dist2(x, z, ex, ez) < 1.4 * 1.4) { ok = false; break; }
    if (!ok) continue;
    queueMerged('lily', geo, mat4(x, 0.102, z, rr(0.7, 1.35), 1, rr(0.7, 1.35), rr(0, 6.28)), mat, { castShadow: false, receiveShadow: false, name: 'lilypads' });
    if (placed % 6 === 0) queueMerged('lotus', flowerGeo, mat4(x + 0.1, 0.16, z, 1, 0.8, 1, rnd()), MAT.flowerPink, { castShadow: false, receiveShadow: false, name: 'lotus' });
    placed++;
  }
}

/* ---------- 固定翼小飞机 / 直升机模型 ---------- */
function makePlaneModel(scale = 1, accent = 0xc9312b) {
  const g = new THREE.Group();
  const white = stdMat(0xf5f3ec, 0.4, 0.12), accentMat = stdMat(accent, 0.5, 0.1), glass = stdMat(0x2d4d5e, 0.15, 0.35);
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 2.4, 12), white); fuse.rotation.z = Math.PI / 2; fuse.castShadow = true; g.add(fuse);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.55, 12), accentMat); nose.rotation.z = -Math.PI / 2; nose.position.x = 1.47; g.add(nose);
  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 10), white); tailCone.rotation.z = Math.PI / 2; tailCone.position.x = -1.47; g.add(tailCone);
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 8), glass); cockpit.scale.set(1.45, 0.7, 0.86); cockpit.position.set(0.5, 0.17, 0); g.add(cockpit);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 4.0), white); wing.position.set(0.12, 0.04, 0); wing.castShadow = true; g.add(wing);
  const wingStripe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.065, 4.02), accentMat); wingStripe.position.set(0.38, 0.04, 0); g.add(wingStripe);
  const stab = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 1.5), white); stab.position.set(-1.26, 0.1, 0); g.add(stab);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.06), accentMat); fin.position.set(-1.28, 0.45, 0); g.add(fin);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 8), MAT.metalDark); spinner.rotation.z = -Math.PI / 2; spinner.position.x = 1.86; g.add(spinner);
  const prop = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.86, 0.06), MAT.metalDark); prop.position.x = 1.78; g.add(prop);
  g.scale.setScalar(scale);
  return g;
}

let heliRotor = null, heliTailRotor = null;

function makeHelicopterModel(scale = 1) {
  const g = new THREE.Group();
  const white = stdMat(0xf4f2ec, 0.38, 0.12), blue = stdMat(0x2a6d92, 0.42, 0.12), dark = stdMat(0x26343a, 0.5, 0.2), glass = stdMat(0x26465a, 0.14, 0.4);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.92, 18, 12), white); body.scale.set(1.28, 0.86, 0.98); body.position.y = 0.05; body.castShadow = true; g.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.92, 16, 10), blue); belly.scale.set(1.2, 0.55, 0.94); belly.position.y = -0.2; g.add(belly);
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.78, 14, 10), glass); cockpit.scale.set(0.92, 0.72, 0.86); cockpit.position.set(0.55, 0.15, 0); g.add(cockpit);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.19, 2.9, 10), white); boom.rotation.z = Math.PI / 2; boom.position.set(-2.15, 0.18, 0); boom.castShadow = true; g.add(boom);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.08), blue); fin.position.set(-3.45, 0.52, 0); g.add(fin);
  heliTailRotor = new THREE.Group(); heliTailRotor.position.set(-3.55, 0.52, 0.1);
  for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.66, 0.03), dark); b.rotation.z = i * Math.PI / 2; heliTailRotor.add(b); }
  g.add(heliTailRotor);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.48, 8), dark); mast.position.y = 0.86; g.add(mast);
  heliRotor = new THREE.Group(); heliRotor.position.y = 1.12;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 8), dark); heliRotor.add(hub);
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.045, 0.16), dark); b.position.x = 1.4; const wg = new THREE.Group(); wg.rotation.y = i * Math.PI / 2; wg.add(b); heliRotor.add(wg); }
  g.add(heliRotor);
  for (const sz of [-0.56, 0.56]) {
    const skid = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.09), dark); skid.position.set(0.05, -0.82, sz); g.add(skid);
    for (const sx of [-0.55, 0.6]) { const strut = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 0.07), dark); strut.position.set(sx, -0.62, sz); strut.rotation.x = sz * 0.35; g.add(strut); }
  }
  g.scale.setScalar(scale);
  return g;
}

/* =========================================================
   专题贴图：田径场 / 球场 / 停机坪
   ========================================================= */
function makeTrackTexture() {
  return makeCanvasTexture(512, 720, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    roundRectPath(g, 8, 8, W - 16, H - 16, (W - 16) / 2); g.fillStyle = '#bd6048'; g.fill();
    roundRectPath(g, 20, 20, W - 40, H - 40, (W - 40) / 2); g.fillStyle = '#cd7458'; g.fill();
    // 跑道分道线
    g.strokeStyle = 'rgba(255,244,230,.72)'; g.lineWidth = 2.2;
    for (const inset of [34, 48, 62]) { roundRectPath(g, inset, inset, W - inset * 2, H - inset * 2, (W - inset * 2) / 2); g.stroke(); }
    // 内场草坪
    roundRectPath(g, 76, 76, W - 152, H - 152, (W - 152) / 2); g.fillStyle = '#56975e'; g.fill();
    g.save(); roundRectPath(g, 76, 76, W - 152, H - 152, (W - 152) / 2); g.clip();
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.055)' : 'rgba(10,40,18,.05)'; g.fillRect(0, 76 + i * (H - 152) / 9, W, (H - 152) / 9); }
    g.restore();
    // 足球场线
    g.strokeStyle = 'rgba(255,250,240,.88)'; g.lineWidth = 3;
    const fx = 124, fy = 118, fw = W - 248, fh = H - 236;
    g.strokeRect(fx, fy, fw, fh);
    g.beginPath(); g.moveTo(fx, H / 2); g.lineTo(fx + fw, H / 2); g.stroke();
    g.beginPath(); g.arc(W / 2, H / 2, 54, 0, 6.283); g.stroke();
    g.beginPath(); g.arc(W / 2, H / 2, 4.5, 0, 6.283); g.fillStyle = 'rgba(255,250,240,.88)'; g.fill();
    g.strokeRect(W / 2 - 78, fy, 156, 62); g.strokeRect(W / 2 - 78, fy + fh - 62, 156, 62);
    g.strokeRect(W / 2 - 34, fy, 68, 26); g.strokeRect(W / 2 - 34, fy + fh - 26, 68, 26);
    g.beginPath(); g.arc(W / 2, fy + 62, 42, 0.22, Math.PI - 0.22); g.stroke();
    g.beginPath(); g.arc(W / 2, fy + fh - 62, 42, Math.PI + 0.22, 2 * Math.PI - 0.22); g.stroke();
    // 球门
    g.lineWidth = 5; g.strokeRect(W / 2 - 24, fy - 10, 48, 10); g.strokeRect(W / 2 - 24, fy + fh, 48, 10);
  });
}

function makeCourtTexture(kind, base) {
  const W = 256, H = kind === 'tennis' ? 192 : kind === 'volleyball' ? 340 : 360;
  return makeCanvasTexture(W, H, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 5; g.lineJoin = 'round';
    g.strokeRect(16, 16, W - 32, H - 32);
    if (kind === 'basketball') {
      g.beginPath(); g.moveTo(16, H / 2); g.lineTo(W - 16, H / 2); g.stroke();
      g.beginPath(); g.arc(W / 2, H / 2, 33, 0, 6.283); g.stroke();
      g.strokeRect(W / 2 - 34, 16, 68, 88); g.strokeRect(W / 2 - 34, H - 104, 68, 88);
      g.beginPath(); g.arc(W / 2, 104, 34, 0, Math.PI); g.stroke();
      g.beginPath(); g.arc(W / 2, H - 104, 34, Math.PI, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(W / 2, 36, 104, 0.22, Math.PI - 0.22); g.stroke();
      g.beginPath(); g.arc(W / 2, H - 36, 104, Math.PI + 0.22, Math.PI * 2 - 0.22); g.stroke();
    } else if (kind === 'volleyball') {
      g.beginPath(); g.moveTo(16, H / 2); g.lineTo(W - 16, H / 2); g.stroke();
      g.beginPath(); g.moveTo(16, H / 2 - 62); g.lineTo(W - 16, H / 2 - 62); g.stroke();
      g.beginPath(); g.moveTo(16, H / 2 + 62); g.lineTo(W - 16, H / 2 + 62); g.stroke();
      g.lineWidth = 7; g.beginPath(); g.moveTo(16, H / 2 + 3); g.lineTo(W - 16, H / 2 + 3); g.stroke();
    } else if (kind === 'tennis') {
      g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 4;
      g.strokeRect(42, 16, W - 84, H - 32);
      g.beginPath(); g.moveTo(42, H / 2); g.lineTo(W - 42, H / 2); g.stroke();
      g.beginPath(); g.moveTo(W / 2, 16); g.lineTo(W / 2, H / 2 - 32); g.moveTo(W / 2, H / 2 + 32); g.lineTo(W / 2, H - 16); g.stroke();
      g.beginPath(); g.moveTo(42, H / 2 - 32); g.lineTo(W - 42, H / 2 - 32); g.moveTo(42, H / 2 + 32); g.lineTo(W - 42, H / 2 + 32); g.stroke();
      g.lineWidth = 6; g.beginPath(); g.moveTo(W / 2, H / 2 - 38); g.lineTo(W / 2, H / 2 + 38); g.stroke();
    }
  });
}

