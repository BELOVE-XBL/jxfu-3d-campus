/* ---------- 建筑体块 ---------- */
function addBlock(parent, x, z, w, d, h, opt = {}) {
  const y0 = opt.y0 ?? 0;
  const style = opt.style || 'whiteBlue';
  const sxMat = getFacadeMat(style, colsFor(d), rowsFor(h));
  const szMat = getFacadeMat(style, colsFor(w), rowsFor(h));
  const roofM = opt.roofMat || MAT.roofSlate;
  const mats = [sxMat, sxMat, roofM, roofM, szMat, szMat];
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
  mesh.position.set(x, y0 + h / 2, z);
  if (opt.ry) mesh.rotation.y = opt.ry;
  mesh.castShadow = true; mesh.receiveShadow = true;
  if (opt.name) mesh.name = opt.name;
  parent.add(mesh);
  mesh.updateWorldMatrix(true, false);
  {
    const _wp = new THREE.Vector3(), _wq = new THREE.Quaternion(), _ws = new THREE.Vector3();
    mesh.matrixWorld.decompose(_wp, _wq, _ws);
    const _dir = new THREE.Vector3(1, 0, 0).applyQuaternion(_wq);
    const _gry = Math.atan2(-_dir.z, _dir.x);
    autoBlocks.push({
      mesh, gx: _wp.x / WORLD_S, gz: _wp.z / WORLD_S, gry: _gry,
      w: w * _ws.x / WORLD_S, d: d * _ws.z / WORLD_S, h: h * _ws.y / WORLD_S,
      y0: (_wp.y - h * _ws.y / 2) / WORLD_S,
    });
  }

  if (opt.pitch) {
    const rh = opt.pitchH ?? Math.min(2.5, Math.max(1.0, d * 0.24));
    const over = opt.overhang ?? 0.75;
    const roof = new THREE.Mesh(makeGableGeometry(w + over, d + over, rh, opt.ridge || 'x'), opt.roofDS || toDoubleSide(roofM));
    roof.position.set(x, y0 + h + (opt.pitchY ?? 0.1), z);
    if (opt.ry) roof.rotation.y = opt.ry;
    roof.castShadow = true; roof.receiveShadow = true;
    parent.add(roof);
  } else if (opt.barrel) {
    const rh = opt.barrelH ?? Math.max(1.4, d * 0.3);
    const over = opt.overhang ?? 0.7;
    const roof = new THREE.Mesh(makeBarrelGeometry(w + over, d + over, rh, opt.ridge || 'x', 16), opt.roofDS || toDoubleSide(roofM));
    roof.position.set(x, y0 + h + (opt.pitchY ?? 0.08), z);
    if (opt.ry) roof.rotation.y = opt.ry;
    roof.castShadow = true; roof.receiveShadow = true;
    parent.add(roof);
  } else if (opt.eave !== false) {
    const out = opt.eaveOut ?? 0.28;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w + out, 0.16, d + out), roofM);
    slab.position.set(x, y0 + h + 0.08, z);
    if (opt.ry) slab.rotation.y = opt.ry;
    slab.castShadow = true; slab.receiveShadow = true;
    parent.add(slab);
  }
  return mesh;
}

function addRooftopUnit(parent, x, y, z, w = 1.0, d = 0.7, h = 0.4, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), MAT.concrete);
  m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; parent.add(m);
  return m;
}

function addSolarPanel(parent, x, y, z, w, d, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
  const back = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), MAT.metalDark); back.castShadow = true; g.add(back);
  const top = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 0.05, d - 0.12), MAT.solar); top.position.y = 0.06; g.add(top);
  for (let i = 1; i < 4; i++) { const line = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 0.02, 0.035), MAT.metal); line.position.set(0, 0.095, -d / 2 + i * d / 4); g.add(line); }
  g.rotation.x = -0.16; parent.add(g); return g;
}

function makeGroup(x, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; exportRoot.add(g); return g;
}

function addCirclePlane(x, z, r, tex, opts = {}) {
  const t = tex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(r * 2 / (opts.tile || 4), r * 2 / (opts.tile || 4)); t.needsUpdate = true;
  const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.94, metalness: 0 });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(r, 56), mat);
  mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, opts.y ?? 0.044, z); mesh.receiveShadow = true; exportRoot.add(mesh); groundCircles.push({ x, z, r, y: opts.y ?? 0.044 }); return mesh;
}

/* =========================================================
   天空 / 光效 / 水体 / 选中环
   ========================================================= */
const STATE = {
  selected: 0, hover: 0, themeTarget: 0, themeM: 0, autoRotate: false, labels: true,
  tween: null, dragInfo: null, lastHoverCheck: 0, hintHidden: false, exporting: false, mode: 'walk',
};

const waterUniforms = { uTime: { value: 0 }, uNight: { value: 0 } };

const WATER_VERT = `
  varying vec2 vUv; varying vec3 vWorld;
  void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;

const WATER_FRAG = `
  uniform float uTime; uniform float uNight; varying vec2 vUv; varying vec3 vWorld;
  void main(){
    vec2 p = vWorld.xz * 0.34;
    float w1 = sin(p.x * 1.6 + uTime * 0.7 + sin(p.y * 1.35 + uTime * 0.35) * 1.15);
    float w2 = sin(p.y * 2.4 - uTime * 0.5 + p.x * 0.8);
    float w = w1 * 0.5 + 0.5;
    float mv = clamp(w * 0.62 + w2 * 0.1 + 0.18, 0.0, 1.0);
    vec3 dayA = vec3(0.27, 0.58, 0.63), dayB = vec3(0.61, 0.84, 0.82);
    vec3 nightA = vec3(0.055, 0.15, 0.25), nightB = vec3(0.13, 0.30, 0.41);
    vec3 col = mix(mix(dayA, dayB, mv), mix(nightA, nightB, mv), uNight);
    float sp = smoothstep(0.86, 1.0, w * (0.72 + 0.28 * sin(p.y * 3.0 - uTime * 0.6)));
    col += sp * mix(vec3(0.95, 0.98, 0.9), vec3(0.75, 0.86, 1.0), uNight) * 0.32;
    gl_FragColor = vec4(col, 0.95);
  }
`;

const waterShaderMat = new THREE.ShaderMaterial({ uniforms: waterUniforms, vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, transparent: true, depthWrite: false });

let stars, cloudMaterial, clouds = [], softShadow, lampGlowMat, selectRing;

function buildFX() {
  // 柔和落影
  const shTex = makeCanvasTexture(256, 128, (g, W, H) => {
    const rg = g.createRadialGradient(W / 2, H / 2, 8, W / 2, H / 2, W / 2);
    rg.addColorStop(0, 'rgba(8,24,28,.6)'); rg.addColorStop(0.55, 'rgba(8,24,28,.32)'); rg.addColorStop(1, 'rgba(8,24,28,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
  });
  softShadow = new THREE.Mesh(new THREE.PlaneGeometry(236, 156), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, toneMapped: false }));
  softShadow.rotation.x = -Math.PI / 2; softShadow.position.y = -3.94; fxRoot.add(softShadow);

  // 星空
  const starPos = [];
  for (let i = 0; i < 260; i++) {
    const th = rnd() * Math.PI * 2, u = Math.pow(rnd(), 0.7);
    const rad = Math.sqrt(Math.max(0, 1 - u * u)) * 390;
    starPos.push(Math.cos(th) * rad, 15 + u * 340, Math.sin(th) * rad);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const smat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false });
  stars = new THREE.Points(sg, smat); stars.frustumCulled = false; fxRoot.add(stars);

  // 云朵
  const cloudTex = makeCanvasTexture(512, 256, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const blobs = [[150, 150, 92, 48], [230, 125, 105, 62], [325, 140, 108, 56], [395, 160, 76, 40], [265, 170, 150, 38]];
    for (const [x, y, rx, ry] of blobs) {
      const rg = g.createRadialGradient(x, y, 2, x, y, Math.max(rx, ry));
      rg.addColorStop(0, 'rgba(255,255,255,.92)'); rg.addColorStop(0.55, 'rgba(255,255,255,.5)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      g.save(); g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y);
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, rx, 0, 6.283); g.fill(); g.restore();
    }
  });
  cloudMaterial = new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.6, depthWrite: false, color: 0xffffff });
  const cloudDefs = [[-135, 52, -110, 70, 30], [128, 60, -122, 82, 34], [-150, 38, 32, 76, 30], [142, 42, 28, 68, 27], [8, 68, -160, 96, 36]];
  cloudDefs.forEach(([x, y, z, sx, sy], i) => {
    const sp = new THREE.Sprite(cloudMaterial); sp.position.set(x, y, z); sp.scale.set(sx, sy, 1); sp.userData.baseX = x; sp.userData.speed = 0.25 + i * 0.08; fxRoot.add(sp); clouds.push(sp);
  });

  // 路灯辉光
  const glowTex = makeCanvasTexture(128, 128, (g, W, H) => {
    const rg = g.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, W / 2);
    rg.addColorStop(0, 'rgba(255,233,180,.95)'); rg.addColorStop(0.35, 'rgba(255,205,120,.45)'); rg.addColorStop(1, 'rgba(255,190,90,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
  });
  lampGlowMat = new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  window.__glowTex = glowTex;

  // 选中环
  const rgeo = new THREE.RingGeometry(0.955, 1, 72, 1); rgeo.rotateX(-Math.PI / 2);
  selectRing = new THREE.Mesh(rgeo, new THREE.MeshBasicMaterial({ color: 0xd9382e, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  selectRing.position.y = 0.13; selectRing.visible = false; selectRing.renderOrder = 5; fxRoot.add(selectRing);
}

function updateTheme(m) {
  const daySun = new THREE.Color(0xfff1d6), nightSun = new THREE.Color(0xa9c1ff);
  sun.intensity = lerp(2.25, 0.62, m);
  sun.color.copy(daySun).lerp(nightSun, m);
  if (STATE.mode !== 'walk') sun.position.set(lerp(58, -44, m) * WORLD_S, lerp(92, 80, m) * WORLD_S, lerp(46, -54, m) * WORLD_S);
  hemi.intensity = lerp(1.28, 0.86, m);
  hemi.color.set(0xeef7ff).lerp(new THREE.Color(0x6c86b8), m);
  hemi.groundColor.set(0xb9b091).lerp(new THREE.Color(0x2b3a55), m);
  fillLight.intensity = lerp(0.34, 0.22, m);
  renderer.toneMappingExposure = lerp(1.05, 0.98, m);
  const glow = Math.pow(m, 1.35);
  for (const mat of windowMats) mat.emissiveIntensity = glow * 1.72;
  lampMat.emissiveIntensity = 0.12 + glow * 2.4;
  if (lampGlowMat) lampGlowMat.opacity = glow * 0.62;
  waterUniforms.uNight.value = m;
  if (stars) stars.material.opacity = Math.pow(clamp((m - 0.2) / 0.8, 0, 1), 1.2) * 0.92;
  if (cloudMaterial) cloudMaterial.opacity = lerp(0.6, 0.1, m);
  drawBackground(m);
  if (lampGlowPoints) lampGlowPoints.material.opacity = glow * 0.85;
  if (lampPoolMat) lampPoolMat.opacity = glow * 0.56;
  if (fountainGlowMat) fountainGlowMat.opacity = Math.pow(m, 1.4) * 0.95;
  if (typeof updateSkyDome === 'function') updateSkyDome(m);
}

/* =========================================================
   地面：底座、草地、道路、广场、湖体、土丘
   ========================================================= */
const LAKE_PTS = [[-4.5, -6.8], [-1.5, -9.8], [4, -11.3], [11, -11.8], [19, -11], [26, -9.2], [30.5, -6.4], [31, -3.8], [27, -2.4], [21, -1.4], [14, -0.6], [7, -1.0], [2, -2.6], [-2.5, -4.8]];

const POND_PTS = [[40.8, 11.2], [43, 9.8], [45.6, 11.8], [46.4, 15.8], [45.4, 19.8], [43.2, 21.5], [41, 19.2], [39.8, 15.2]];

const HILLS = [
  { x: -60.5, z: -33.5, r: 7.5, h: 2.15 },
  { x: 35.0, z: -24.0, r: 6.0, h: 2.65 },
  { x: 43.5, z: -39.0, r: 5.0, h: 1.7 },
  { x: 65.0, z: -40.2, r: 3.8, h: 1.3 },
  { x: -63.8, z: -1.2, r: 3.0, h: 0.75 },
];

function hillHeightAt(x, z) {
  let y = 0;
  for (const hl of HILLS) {
    const d2 = dist2(x, z, hl.x, hl.z);
    if (d2 < hl.r * hl.r) y = Math.max(y, hl.h * Math.sqrt(1 - d2 / (hl.r * hl.r)));
  }
  return y;
}

function addCrosswalk(x, z, ry, width) {
  const g = new THREE.Group(); g.position.set(x, 0.0642, z); g.rotation.y = ry;
  const mat = new THREE.MeshBasicMaterial({ color: 0xf4efe4, transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  for (let i = -3.5; i <= 3.5; i += 1) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.24, width - 0.55), mat);
    s.rotation.x = -Math.PI / 2; s.position.set(i * 0.43, 0, 0); g.add(s);
  }
  exportRoot.add(g);
}

function addWaterBody(points, opts = {}) {
  const cx = points.reduce((s, p) => s + p[0], 0) / points.length;
  const cz = points.reduce((s, p) => s + p[1], 0) / points.length;
  const scaled = (k) => points.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]);
  const shoreDark = new THREE.Mesh(flatXZ(shapeFromXZ(scaled(1.075), true)), stdMat(0xb9b29c, 0.98));
  shoreDark.position.y = 0.034; shoreDark.receiveShadow = true; exportRoot.add(shoreDark);
  const shore = new THREE.Mesh(flatXZ(shapeFromXZ(scaled(1.04), true)), stdMat(0xd9cfb2, 0.96));
  shore.position.y = 0.041; shore.receiveShadow = true; exportRoot.add(shore);
  const lakeShape = shapeFromXZ(points, true);
  const fill = new THREE.Mesh(flatXZ(lakeShape), stdMat(0x5da1ae, 0.35, 0.05, { transparent: true, opacity: 0.97 }));
  fill.position.y = 0.058; fill.name = opts.name || 'water_fill'; exportRoot.add(fill);
  const surface = new THREE.Mesh(flatXZ(lakeShape), waterShaderMat);
  surface.position.y = 0.075; surface.renderOrder = 3; fxRoot.add(surface);
  return { center: [cx, cz] };
}

