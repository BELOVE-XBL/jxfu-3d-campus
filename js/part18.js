function buildExteriorWorld() {
  const g = exteriorGroup;
  // 统一城市铺装纹理
  const sidewalkTex = makeCanvasTexture(256, 256, (ctx, W, H) => {
    ctx.fillStyle = '#d2cfc6'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(120,118,110,.35)'; ctx.lineWidth = 2;
    for (let i = 0; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(i * W / 8, 0); ctx.lineTo(i * W / 8, H); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * H / 8); ctx.lineTo(W, i * H / 8); ctx.stroke(); }
    for (let i = 0; i < 200; i++) { ctx.fillStyle = `rgba(80,80,80,${0.03 + hash2(i, 5) * 0.04})`; ctx.fillRect(hash2(i, 3) * W, hash2(i, 13) * H, 3, 2); }
  }, { repeat: true });

  // 1) 大地面（市政街区基底，远低于草地避免穿帮）
  const groundCanvas = makeCanvasTexture(512, 512, (ctx, W, H) => {
    ctx.fillStyle = '#bfc3bd'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#b6bbb4';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) ctx.fillRect(i * 128 + 12, j * 128 + 12, 104, 104);
    ctx.strokeStyle = '#9ba19f'; ctx.lineWidth = 6;
    for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * 128, 0); ctx.lineTo(i * 128, H); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * 128); ctx.lineTo(W, i * 128); ctx.stroke(); }
  }, { repeat: true });
  groundCanvas.repeat.set(14, 14);
  const bigGround = new THREE.Mesh(new THREE.PlaneGeometry(1680, 1680), new THREE.MeshStandardMaterial({ map: groundCanvas, roughness: 0.96 }));
  bigGround.rotation.x = -Math.PI / 2; bigGround.position.y = -0.026; bigGround.receiveShadow = true; bigGround.name = 'extGround';
  g.add(bigGround);

  // 2) 四侧市政外环路（与 engine.js 车流轨迹对齐：中心 ±83 / ±51.5，宽 6）
  const ringAsphalt = new THREE.MeshStandardMaterial({ map: TEX.asphalt, roughness: 0.93 });
  const asphaltY = -0.011; // 路面高度（米制 -0.031m）
  const nsStrips = [[0, -51.5, 160, 6.0], [0, 51.5, 160, 6.0]];
  const ewStrips = [[-83, 0, 6.0, 109], [83, 0, 6.0, 109]];
  for (const [x, z, w, d] of [...nsStrips, ...ewStrips]) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ringAsphalt);
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, asphaltY, z); mesh.receiveShadow = true; mesh.name = 'ringRoad'; g.add(mesh);
    groundRects.push({ x, z, w, d, ry: 0, y: asphaltY });
  }

  // 3) 校园外沿人行道裙边（与校内地面齐平 y=0，贴路缘）
  const swMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.94 });
  const aprons = [[0, -46.75, 160, 3.5], [0, 46.75, 160, 3.5], [-78, 0, 4.0, 93], [78, 0, 4.0, 93]];
  for (const [x, z, w, d] of aprons) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), swMat);
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.002, z); m.receiveShadow = true; m.name = 'apron'; g.add(m);
    groundRects.push({ x, z, w, d, ry: 0, y: 0.002 });
  }
  // 外围人行道外沿石与路缘石
  const curbMat = MAT.stoneDark;
  const curbs = [
    [0, -48.48, 160, 0.12], [0, 48.48, 160, 0.12], [-79.96, 0, 0.12, 97], [79.96, 0, 0.12, 97],
  ];
  for (const [x, z, w, d] of curbs) B_EXT.box(curbMat, x, -0.003, z, w, 0.028, d);

  // 4) 外环路双黄线、白虚线、斑马线
  const whiteL = DM.whiteLine, yellowL = DM.yellowLine;
  // 南北向外环（沿 x 延伸）中心双黄线在 z = ∓51.5 两侧 ±0.12
  for (const cz of [-51.5, 51.5]) {
    for (const s of [-0.12, 0.12]) B_EXT.box(yellowL, 0, asphaltY + 0.003, cz + s, 158, 0.004, 0.05, 0, 0, 0, { cast: false, recv: false });
    for (let x = -77; x <= 77; x += 3.0) {
      if (Math.abs(x + 69) < 4.2) continue; // 北环斑马线断开
      for (const s of [-1.42, 1.42]) B_EXT.box(whiteL, x, asphaltY + 0.003, cz + s, 1.4, 0.004, 0.05, 0, 0, 0, { cast: false, recv: false });
    }
  }
  for (const cx of [-83, 83]) {
    for (const s of [-0.12, 0.12]) B_EXT.box(yellowL, cx + s, asphaltY + 0.003, 0, 0.05, 0.004, 107, 0, 0, 0, { cast: false, recv: false });
    for (let z = -45; z <= 45; z += 3.0) {
      if ((cx < 0 && Math.abs(z - 14.0) < 4.5) || (cx > 0 && Math.abs(z - 27.0) < 4.5)) continue;
      for (const s of [-1.42, 1.42]) B_EXT.box(whiteL, cx + s, asphaltY + 0.003, z, 0.05, 0.004, 1.4, 0, 0, 0, { cast: false, recv: false });
    }
  }
  // 三处大门外斑马线：北（-69, -51.5）、西（-83, 14.0）、东（83, 27.0）
  function extCrosswalk(cx, cz, alongX) {
    for (let i = -4.5; i <= 4.5; i += 1) {
      if (alongX) B_EXT.box(whiteL, cx, asphaltY + 0.004, cz + i * 0.55, 5.4, 0.004, 0.28, 0, 0, 0, { cast: false, recv: false });
      else B_EXT.box(whiteL, cx + i * 0.55, asphaltY + 0.004, cz, 0.28, 0.004, 5.4, 0, 0, 0, { cast: false, recv: false });
    }
  }
  extCrosswalk(-69, -51.5, false);   // 行人沿 z 穿过北外环，条纹沿 z 延伸（宽0.28沿x，长5.4沿z）
  extCrosswalk(-83, 14.0, true);     // 行人沿 x 穿过西外环
  extCrosswalk(83, 23.2, true);

  // 外环路对侧（外圈）人行道条带
  const outerSw = [[0, -56.6, 178, 4.2], [0, 56.6, 178, 4.2], [-88.2, 0, 4.2, 109], [88.2, 0, 4.2, 109]];
  for (const [x, z, w, d] of outerSw) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), swMat);
    m.rotation.x = -Math.PI / 2; m.position.set(x, -0.004, z); m.receiveShadow = true; m.name = 'outerSw'; g.add(m);
    groundRects.push({ x, z, w, d, ry: 0, y: -0.004 });
  }

  // 外环路灯与行道树（在市政路外侧人行道，配夜灯光晕）
  const poleMat = DM.metalDark;
  for (let x = -78; x <= 78; x += 12) {
    addExtStreetLamp(x, -47.9, Math.PI / 2); addExtStreetLamp(x + 5, 47.9, -Math.PI / 2);
    if (Math.abs(x + 69) > 5) extTree(B_EXT, x + 2.5, -56.6, 1.15);
    extTree(B_EXT, x - 3, 56.6, 1.15);
  }
  for (let z = -44; z <= 44; z += 12) {
    addExtStreetLamp(-79.2, z, Math.PI); addExtStreetLamp(79.2, z + 5, 0);
    extTree(B_EXT, -88.2, z + 3, 1.15);
    if (Math.abs(z - 27) > 5) extTree(B_EXT, 88.2, z - 2, 1.15);
  }

  // 5) 外围城市街区楼群 + 次级路网 + 行道树
  buildCityBlocks(sidewalkTex, ringAsphalt);

  // 6) 远山剪影（不受雾衰减，画大气透视青灰色）
  buildMountainRing(g);
}

function addExtStreetLamp(x, z, ry) {
  const h = uM(7.2);
  B_EXT.cyl(DM.metalDark, x, h / 2, z, 0.028, 0.048, h, 8);
  B_EXT.cyl(DM.metalDark, x, 0.09, z, 0.07, 0.09, 0.18, 8);
  const dx = Math.cos(ry) * 0.32, dz = -Math.sin(ry) * 0.32;
  B_EXT.beam(DM.metalDark, x, h - 0.03, z, x + dx, h + 0.12, z + dz, 0.032);
  B_EXT.add(lampMat, _SPHERE, mat4(x + dx, h + 0.08, z + dz, 0.1, 0.06, 0.1, 0), { cast: false });
  lampGlowPtsArr.push(x + dx, h + 0.08, z + dz);
  lampPoolPos.push([x + dx, 0.0, z + dz]);
  addCylS(x, z, 0.045, 0, 1.5);
}

function buildCityBlocks(sidewalkTex, roadMat) {
  const facadeMats = [];
  for (let i = 0; i < 4; i++) facadeMats.push(new THREE.MeshStandardMaterial({ map: makeCityFacadeTexture(i, 'house'), roughness: 0.88 }));
  for (let i = 0; i < 3; i++) facadeMats.push(new THREE.MeshStandardMaterial({ map: makeCityFacadeTexture(i, 'glass'), roughness: 0.42, metalness: 0.18 }));
  const roofMats = [stdMat(0x7a5244, 0.9), stdMat(0x8f5a46, 0.9), stdMat(0x5d6469, 0.88), stdMat(0x737a7e, 0.88)];
  const blockPaveMat = stdMat(0xc8cbc4, 0.96), podiumTrimMat = stdMat(0xd9d3c6, 0.9);

  // 街区网格：外环路之外，x 方向街区中心间距 36，z 方向间距 36
  const cellW = 36, cellD = 36;
  for (let ix = -8; ix <= 8; ix++) {
    for (let iz = -9; iz <= 9; iz++) {
      const cx = ix * cellW, cz = iz * cellD;
      // 跳过校园与外环路所在区域（给外环路及人行道让位）
      if (Math.abs(cx) < 103 && Math.abs(cz) < 70) continue;
      // 次干道之间街区地块（32×32）
      const blockW = 31, blockD = 31;
      // 街区内部绿地/铺地小广场
      B_EXT.box(blockPaveMat, cx, -0.023, cz, blockW, 0.006, blockD, 0, 0, 0, { cast: false });

      // 每个街区放 2~4 栋建筑（临近校园的街区更精致）
      const distC = Math.hypot(cx, cz);
      const layoutMode = (Math.abs(ix) + Math.abs(iz)) % 3;
      const sub = layoutMode === 0
        ? [[-7.5, -7.5, 11, 10], [7.5, -7.5, 10, 11], [0, 8.5, 22, 8]]
        : layoutMode === 1
          ? [[-7, 0, 11, 25], [7.5, -4, 10, 16], [8, 9.5, 9, 7]]
          : [[-8, -8, 10, 10], [8, -8, 10, 10], [-8, 8, 10, 10], [8, 8, 10, 10]];

      for (let bi = 0; bi < sub.length; bi++) {
        const [ox, oz, bw, bd] = sub[bi];
        const bx = cx + ox, bz = cz + oz;
        const hSeed = hash2(Math.round(bx * 3), Math.round(bz * 5));
        // 靠近校园的限高、外围高低错落
        const nearFactor = distC < 150 ? 0.68 : 1.0;
        const isGlass = hSeed > 0.74 && distC > 130;
        const hS = isGlass ? uM(34 + hSeed * 42) * nearFactor : uM(15 + hSeed * 22) * nearFactor;
        const wS = bw - 2.2, dS = bd - 2.2;
        const fMat = isGlass ? facadeMats[4 + (bi % 3)] : facadeMats[Math.floor(hSeed * 31) % 4];
        // 主体（屋顶材质走灰色平顶或坡屋顶）
        B_EXT.box(fMat, bx, -0.02 + hS / 2, bz, wS, hS, dS, 0, 0, 0, { cast: distC < 260, recv: true });
        // 底层商业裙房一圈浅色线脚（近处楼）
        if (distC < 190) {
          B_EXT.box(podiumTrimMat, bx, -0.02 + uM(4.2), bz, wS + 0.35, 0.18, dS + 0.35);
          B_EXT.box(DM.wallCap, bx, -0.02 + hS + 0.06, bz, wS + 0.24, 0.12, dS + 0.24);
        }
        if (!isGlass && hSeed < 0.5) {
          // 住宅坡屋顶（屋脊沿 x 或 z）
          const rh = Math.min(wS, dS) * 0.28;
          const ridge = bw > bd ? 'x' : 'z';
          const gw = ridge === 'x' ? wS + 0.3 : dS + 0.3;
          const gd = ridge === 'x' ? dS + 0.3 : wS + 0.3;
          B_EXT.add(roofMats[bi % roofMats.length], makeGableGeometry(gw, gd, rh, ridge), mat4(bx, -0.02 + hS, bz, 1, 1, 1, 0), { cast: distC < 200 });
        } else {
          // 写字楼屋顶设备间/冷却塔小方块
          B_EXT.box(MAT.concrete, bx + wS * 0.2, -0.02 + hS + 0.35, bz - dS * 0.15, wS * 0.28, 0.7, dS * 0.26);
        }
        // 近处建筑加碰撞（玩家走出校门可到达范围）
        if (Math.abs(bx) < 124 && Math.abs(bz) < 88) addObbS(bx, bz, wS, dS, 0, -0.2, hS + 0.5);
      }
      // 街区人行道行道树（部分街区）
      if (hash2(ix + 40, iz + 40) > 0.35) {
        extTree(B_EXT, cx - 13.5, cz - 8, 1.05);
        extTree(B_EXT, cx + 13.5, cz + 8, 1.05);
        extTree(B_EXT, cx - 8, cz + 13.5, 0.95);
      }
    }
  }

  // 外围次级街道沥青（位于街区网格之间的通道，宽 4.5）
  const streetMat = new THREE.MeshStandardMaterial({ color: 0x4c5254, roughness: 0.94 });
  for (let ix = -8; ix <= 8; ix++) {
    const x = ix * cellW + cellW / 2;
    if (Math.abs(Math.abs(x) - 83) < 8) continue;
    // 分南北两段避开校园与外环
    for (const seg of [[-245, -62], [62, 245]]) {
      const len = seg[1] - seg[0], cz = (seg[0] + seg[1]) / 2;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(4.5, len), streetMat);
      m.rotation.x = -Math.PI / 2; m.position.set(x, -0.02, cz); m.receiveShadow = true; exteriorGroup.add(m);
    }
  }
  for (let iz = -9; iz <= 9; iz++) {
    const z = iz * cellD + cellD / 2;
    if (Math.abs(Math.abs(z) - 51.5) < 8 || Math.abs(Math.abs(z) - 46) < 3) continue;
    for (const seg of [[-295, -92], [92, 295]]) {
      const len = seg[1] - seg[0], cx = (seg[0] + seg[1]) / 2;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 4.5), streetMat);
      m.rotation.x = -Math.PI / 2; m.position.set(cx, -0.02, z); m.receiveShadow = true; exteriorGroup.add(m);
    }
  }

  // 远处天际线剪影环（半径 420~560，低细节，少量 draw call）
  const skyMats = [stdMat(0x8da4ad, 0.95), stdMat(0x9ab0b8, 0.95), stdMat(0x8299a3, 0.95)];
  for (let i = 0; i < 130; i++) {
    const a = i * Math.PI * 2 / 130;
    const rad = 430 + hash2(i, 17) * 120;
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
    const w = 14 + hash2(i, 23) * 18, d = 14 + hash2(i, 29) * 18, h = uM(32 + hash2(i, 31) * 78);
    B_EXT.box(skyMats[i % 3], x, h / 2 - 0.02, z, w, h, d, a, 0, 0, { cast: false, recv: false });
  }
}

function buildMountainRing(parent) {
  // 双层远山剪影：外层更高更淡，内层略深；fog:false 保留大气蓝灰
  const layers = [
    { R: 1650, hBase: 140, hAmp: 150, colTop: 0xb9cfd6, colBot: 0xa9c2cb, seed: 3 },
    { R: 1350, hBase: 95, hAmp: 125, colTop: 0xa4c0c8, colBot: 0x9ab5be, seed: 19 },
  ];
  for (const L of layers) {
    const segs = 180;
    const positions = [], colors = [], indices = [];
    const cTop = new THREE.Color(L.colTop), cBot = new THREE.Color(L.colBot);
    for (let i = 0; i <= segs; i++) {
      const a = i / segs * Math.PI * 2;
      const t = i / segs * 38 + L.seed;
      const ridge = Math.abs(Math.sin(t)) * 0.5 + Math.abs(Math.sin(t * 2.3 + 1.2)) * 0.3 + Math.abs(Math.sin(t * 5.1)) * 0.2;
      const h = L.hBase + L.hAmp * ridge;
      const x = Math.cos(a) * L.R, z = Math.sin(a) * L.R;
      positions.push(x, -6, z, x, h, z);
      colors.push(cBot.r, cBot.g, cBot.b, cTop.r, cTop.g, cTop.b);
    }
    for (let i = 0; i < segs; i++) {
      const k = i * 2;
      indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, toneMapped: false, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = -50; mesh.frustumCulled = false; mesh.name = 'mountains_' + L.R;
    parent.add(mesh);
  }
}

/* ---------- 天空穹顶（只在漫游模式显示，跟随相机） ---------- */
let skyDome = null;

function buildSkyDome() {
  if (skyDome) return;
  const geo = new THREE.SphereGeometry(2600, 32, 18);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(0x5fa8e4) },
      uHor: { value: new THREE.Color(0xddeef3) },
      uBot: { value: new THREE.Color(0xc9d8d2) },
    },
    vertexShader: `
      varying vec3 vLocal;
      void main(){ vLocal = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; }
    `,
    fragmentShader: `
      uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uBot;
      varying vec3 vLocal;
      void main(){
        float h = normalize(vLocal).y;
        vec3 col = h >= 0.0 ? mix(uHor, uTop, pow(clamp(h * 1.35, 0.0, 1.0), 0.65)) : mix(uHor, uBot, clamp(-h * 4.0, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  skyDome = new THREE.Mesh(geo, mat);
  skyDome.renderOrder = -100; skyDome.frustumCulled = false; skyDome.name = 'skyDome';
  skyDome.visible = STATE.mode === 'walk';
  scene.add(skyDome);
  updateSkyDome(STATE.themeM);
}

function updateSkyDome(m) {
  const dayTop = new THREE.Color(0x5ea6e3), nightTop = new THREE.Color(0x07142c);
  const dayHor = new THREE.Color(0xdceef2), nightHor = new THREE.Color(0x1c3556);
  const dayBot = new THREE.Color(0xc8d8d1), nightBot = new THREE.Color(0x132238);
  const top = dayTop.lerp(nightTop, m), hor = dayHor.lerp(nightHor, m), bot = dayBot.lerp(nightBot, m);
  if (skyDome) {
    skyDome.material.uniforms.uTop.value.copy(top);
    skyDome.material.uniforms.uHor.value.copy(hor);
    skyDome.material.uniforms.uBot.value.copy(bot);
    skyDome.visible = STATE.mode === 'walk';
  }
  if (scene.fog) scene.fog.color.copy(hor);
}

