// 依赖绑定（由 index.html 内联模块加载 Three.js 后注入）
const { THREE, OrbitControls, GLTFExporter, mergeGeometries } = window.__JXFU_DEPS__;

window.__jxfuModuleStarted = true;

/* =========================================================
   江西飞行学院 · 南昌（卧龙）校区 3D 校园沙盘
   · 纯前端 Three.js 程序化建模（无外部模型 / 图片依赖）
   · 依据官网《校园地图》18 个编号地标与公开校园照片做概念级还原
   ========================================================= */
const $ = (sel, root = document) => root.querySelector(sel);

const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const lerp = (a, b, t) => a + (b - a) * t;

const pad2 = n => String(n).padStart(2, '0');

const getMobile = () => innerWidth <= 920;

/* ---------- 地标数据（编号与名称对应官网《校园地图》） ---------- */
const CATS = {
  gate:      { label: '校门',     color: '#708286' },
  teach:     { label: '教学科研', color: '#2b6c8c' },
  life:      { label: '生活服务', color: '#c9823b' },
  sport:     { label: '运动休闲', color: '#4c8a55' },
  aviation:  { label: '航空特色', color: '#c9312b' },
  landscape: { label: '校园景观', color: '#2f8f8a' },
};

const LANDMARKS = [
  { id: 1, name: '南门', cat: 'gate', x: -11.0, z: 30.2, labelY: 5.2, ring: 6.5, focusY: 1.8,
    where: '校区南侧 · 卧龙路主入口',
    desc: '校区南侧主入口，面向卧龙路。进门后沿林荫主轴向北，就进入图书馆前广场与中心草坪。',
    view: { dist: 27, az: 0.15, pol: 1.08 } },
  { id: 2, name: '综合楼', cat: 'teach', x: -20.5, z: 18.2, labelY: 9.9, ring: 11.5, focusY: 3.2,
    where: '校区西南 · 主楼',
    desc: '校区主楼：白色门厅与红陶色两翼围出庄重的中轴对称立面，门前草坪上的校名石刻着校训“进德修业，弘毅致远”。',
    view: { dist: 42, az: 0.18, pol: 1.02 } },
  { id: 3, name: '教学楼Ⅰ（一教）', cat: 'teach', x: -16.5, z: 10.0, labelY: 7.5, ring: 9.2, focusY: 2.5,
    where: '校园中西部 · 中心草坪北侧',
    desc: '由南北两组连廊式楼宇组成，灰瓦坡屋顶与白色连廊围出安静内院，是公共课的主要教学楼。',
    view: { dist: 35, az: 0.25, pol: 1.02 } },
  { id: 4, name: '图书馆', cat: 'teach', x: 4.0, z: 7.4, labelY: 10.3, ring: 9.2, focusY: 3.0,
    where: '校园中心轴线 · 图书馆广场北端',
    desc: '红砖坡屋顶建筑群，中央玻璃门厅面向广场，是校园南北轴线上的视觉中心。',
    view: { dist: 36, az: 0.16, pol: 0.99 } },
  { id: 5, name: '实验楼', cat: 'teach', x: 15.0, z: 31.0, labelY: 7.1, ring: 8.2, focusY: 2.4,
    where: '校区南侧 · 卧龙路内侧',
    desc: '校区南侧实验组团之一，长条形楼体沿卧龙路展开，承担实验与实训教学。',
    view: { dist: 31, az: 0.12, pol: 1.02 } },
  { id: 6, name: '实验楼Ⅱ（二教）', cat: 'teach', x: 21.5, z: 22.2, labelY: 8.5, ring: 8.5, focusY: 2.6,
    where: '校园东南部 · 图书馆与科技楼之间',
    desc: '多栋平行楼宇由连廊串联，坡屋顶、白墙与蓝色窗带延续了一教的建筑语言。',
    view: { dist: 34, az: 0.18, pol: 1.02 } },
  { id: 7, name: '科技楼', cat: 'teach', x: 30.5, z: 14.5, labelY: 10.1, ring: 8.0, focusY: 3.4,
    where: '校园东部 · 东侧水景旁',
    desc: '白色现代体量围绕圆形玻璃中庭展开，屋顶设有圆形采光顶，是校园东侧辨识度最高的建筑之一。',
    view: { dist: 34, az: 0.38, pol: 0.97 } },
  { id: 8, name: '运动场', cat: 'sport', x: -49.5, z: 3.2, labelY: 1.0, ring: 13.8, focusY: 0,
    where: '校园西侧 · 田径场与球类场地',
    desc: '校园西侧的大尺度活力区：标准田径场、足球场、篮球场、排球场与网球场集中在这里。',
    view: { dist: 60, az: 0.10, pol: 0.94 } },
  { id: 9, name: '大学生活动中心', cat: 'life', x: -26.0, z: -5.6, labelY: 6.4, ring: 7.2, focusY: 2.2,
    where: '校园中西部 · 圆形广场中央',
    desc: '圆形建筑嵌入层层退台，中央玻璃穹顶与环形屋面，让它像一枚落在绿谷里的徽章。',
    view: { dist: 32, az: 0.45, pol: 0.99 } },
  { id: 10, name: '商业街', cat: 'life', x: -10.2, z: -9.6, labelY: 4.3, ring: 5.4, focusY: 1.4,
    where: '活动中心与食堂之间 · 生活步道旁',
    desc: '连接活动中心、宿舍区与食堂的校园生活街区，低层小店沿步道依次展开。',
    view: { dist: 24, az: 0.30, pol: 1.04 } },
  { id: 11, name: '食堂', cat: 'life', x: 9.5, z: -16.45, labelY: 9.3, ring: 8.3, focusY: 2.6,
    where: '卧龙湖北岸 · 宿舍区东南',
    desc: '临近卧龙湖北岸的餐饮中心，深灰色大坡屋顶与白色墙体形成鲜明对比。',
    view: { dist: 30, az: 0.22, pol: 1.00 } },
  { id: 12, name: '学生宿舍区', cat: 'life', x: -21.0, z: -23.2, labelY: 8.8, ring: 15.0, focusY: 2.5,
    where: '校园北部坡地 · 十余栋公寓错落排布',
    desc: '十余栋六层学生公寓沿北部坡地错落排布，白墙、灰瓦与橙红端墙组成一片温暖的居住街区。',
    view: { dist: 52, az: 0.24, pol: 0.96 } },
  { id: 13, name: '卧龙湖', cat: 'landscape', x: 14.5, z: -6.8, labelY: 1.2, ring: 9.8, focusY: 0,
    where: '校园中心 · 图书馆与食堂之间',
    desc: '校园中心景观湖，湖岸曲折：西接活动中心、北邻食堂、南望图书馆与科技楼，是散步与拍照的好去处。',
    view: { dist: 46, az: 0.18, pol: 0.92 } },
  { id: 14, name: '羽毛球馆', cat: 'sport', x: 33.0, z: -38.2, labelY: 7.5, ring: 7.6, focusY: 2.4,
    where: '校园东北角 · 林地环抱',
    desc: '校园东北角的运动场馆，大跨度拱形屋顶下布置室内球馆，周边环绕林地与步道。',
    view: { dist: 31, az: 0.16, pol: 0.99 } },
  { id: 15, name: '培训中心', cat: 'life', x: 56.5, z: -31.5, labelY: 9.2, ring: 7.8, focusY: 3.0,
    where: '校园东侧 · 停机坪北侧',
    desc: '校园东侧的培训与接待组团，由几段楼体围合出安静内院。',
    view: { dist: 34, az: 0.66, pol: 1.00 } },
  { id: 16, name: '停机坪', cat: 'aviation', x: 56.0, z: -18.5, labelY: 3.0, ring: 6.6, focusY: 1.2,
    where: '校园东侧 · 航空大楼北侧',
    desc: '南昌校区建有一处直升机起降点。白色与蓝色的小直升机停在圆形机坪上，是校园里最有航空味的角落。',
    view: { dist: 28, az: 0.58, pol: 0.90 } },
  { id: 17, name: '航空大楼（航空工程训练中心）', shortName: '航空大楼', cat: 'aviation', x: 49.0, z: -1.0, labelY: 8.0, ring: 9.2, focusY: 2.6,
    where: '校园东南 · 弧形玻璃楼与实训空间围合',
    desc: '由弧形玻璃教学楼与实训空间围合而成，是学校航空特色的核心地标。',
    view: { dist: 38, az: 0.56, pol: 1.00 } },
  { id: 18, name: '东门', cat: 'gate', x: 65.0, z: 27.8, labelY: 5.2, ring: 5.8, focusY: 1.6,
    where: '校区东南侧 · 卧龙路次入口',
    desc: '校区东南侧次入口，连接东侧道路与航空大楼、停机坪片区。',
    view: { dist: 25, az: 0.34, pol: 1.08 } },
];

const LM_BY_ID = Object.fromEntries(LANDMARKS.map(l => [l.id, l]));

/* ---------- 基础工具 ---------- */
let _seed = 20241223;

function rnd() { _seed = (_seed * 1664525 + 1013904223) >>> 0; return _seed / 4294967296; }

function rr(a, b) { return a + (b - a) * rnd(); }

function hash2(a, b) {
  let h = Math.imul((a | 0) + 0x9e3779b9, 374761393) ^ Math.imul((b | 0) + 0x85ebca6b, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

function smoothstep(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

function dist2(ax, az, bx, bz) { const dx = ax - bx, dz = az - bz; return dx * dx + dz * dz; }

/* ---------- 渲染器 / 场景 / 相机 ---------- */
const canvasEl = $('#scene');

const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, powerPreference: 'high-performance' });

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

renderer.setSize(innerWidth, innerHeight, false);

renderer.shadowMap.enabled = true;

renderer.shadowMap.type = THREE.PCFSoftShadowMap;

renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.toneMapping = THREE.ACESFilmicToneMapping;

renderer.toneMappingExposure = 1.05;

let MAX_ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(getMobile() ? 46 : 38, innerWidth / innerHeight, 0.12, 8000);

camera.position.set(66, 84, 124);

const controls = new OrbitControls(camera, canvasEl);

controls.enableDamping = true;

controls.dampingFactor = 0.075;

controls.rotateSpeed = 0.62;

controls.zoomSpeed = 0.85;

controls.panSpeed = 0.78;

controls.minDistance = 8;

controls.maxDistance = 950;

controls.minPolarAngle = 0.22;

controls.maxPolarAngle = Math.PI * 0.49;

controls.screenSpacePanning = false;

controls.target.set(0, 1.5, 0);

controls.update();

const exportRoot = new THREE.Group();

exportRoot.name = '江西飞行学院_南昌卧龙校区_3D沙盘';

scene.add(exportRoot);

const fxRoot = new THREE.Group();

fxRoot.name = 'FX_Overlay';

scene.add(fxRoot);

/* ================= 漫游版共享早期声明（1 沙盒坐标单位 = WORLD_S 米） ================= */
const WORLD_S = 2.8;

const uM = (m) => m / WORLD_S;

exportRoot.scale.setScalar(WORLD_S);

fxRoot.scale.setScalar(WORLD_S);

const groundRects = [], groundCircles = [], walkPlatforms = [], deckRects = [];

const groundTexts = [], autoBlocks = [], extraObbs = [], extraCircles = [], cylFacades = [];

const lampGlowPtsArr = [], lampPoolPos = [];

const flagPoleTops = [];

let lampPoolMat = null;

let windSock = null;

let B_CAMPUS = null, B_EXT = null;

let npcs = [], trafficCars = [], flagCloths = [];

let fountainGlowMat = null;

const actorRoot = new THREE.Group();

actorRoot.name = 'WalkActors';

const exteriorGroup = new THREE.Group();

exteriorGroup.name = 'Exterior_City_WalkOnly';

exteriorGroup.scale.setScalar(WORLD_S);

exteriorGroup.visible = true;

scene.add(exteriorGroup);

scene.fog = new THREE.Fog(0xdceef2, 4500, 12000);

/* ---------- 灯光 ---------- */
const hemi = new THREE.HemisphereLight(0xeef7ff, 0xb9b091, 1.28);

scene.add(hemi);

const sun = new THREE.DirectionalLight(0xfff1d6, 2.25);

sun.position.set(58, 92, 46);

sun.castShadow = true;

sun.shadow.mapSize.set(getMobile() ? 1536 : 2048, getMobile() ? 1536 : 2048);

sun.shadow.camera.left = -92;

sun.shadow.camera.right = 92;

sun.shadow.camera.top = 86;

sun.shadow.camera.bottom = -86;

sun.shadow.camera.near = 15;

sun.shadow.camera.far = 280;

sun.shadow.bias = -0.00035;

sun.shadow.normalBias = 0.04;

scene.add(sun);

scene.add(sun.target);

const fillLight = new THREE.DirectionalLight(0xbfd8ff, 0.34);

fillLight.position.set(-60, 42, -52);

scene.add(fillLight);

/* ---------- 背景渐变 ---------- */
const BG_DAY = [ [0.00, [110, 166, 204]], [0.42, [186, 216, 224]], [0.78, [236, 230, 214]], [1.00, [245, 236, 220]] ];

const BG_NIGHT = [ [0.00, [7, 16, 36]], [0.42, [13, 34, 62]], [0.78, [26, 48, 74]], [1.00, [42, 60, 82]] ];

const bgCanvas = document.createElement('canvas');

bgCanvas.width = 4;

bgCanvas.height = 512;

const bgCtx = bgCanvas.getContext('2d');

const bgTexture = new THREE.CanvasTexture(bgCanvas);

bgTexture.colorSpace = THREE.SRGBColorSpace;

scene.background = bgTexture;

function sampleStops(stops, t) {
  for (let i = 0; i < stops.length - 1; i++) {
    if (t <= stops[i + 1][0]) {
      const k = (t - stops[i][0]) / Math.max(1e-5, stops[i + 1][0] - stops[i][0]);
      return stops[i][1].map((v, j) => lerp(v, stops[i + 1][1][j], k));
    }
  }
  return stops[stops.length - 1][1];
}

function drawBackground(m) {
  const g = bgCtx;
  for (let y = 0; y < 512; y++) {
    const t = y / 511;
    const a = sampleStops(BG_DAY, t), b = sampleStops(BG_NIGHT, t);
    g.fillStyle = `rgb(${Math.round(lerp(a[0], b[0], m))},${Math.round(lerp(a[1], b[1], m))},${Math.round(lerp(a[2], b[2], m))})`;
    g.fillRect(0, y, 4, 1);
  }
  bgTexture.needsUpdate = true;
}

/* ---------- 通用材质 ---------- */
function stdMat(color, roughness = 0.86, metalness = 0, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

const MAT = {
  roofSlate: stdMat(0x4f5b60, 0.82),
  roofSlateDS: stdMat(0x4f5b60, 0.82, 0, { side: THREE.DoubleSide }),
  roofDark: stdMat(0x414c52, 0.84),
  roofTerra: stdMat(0xa6503a, 0.8),
  roofTerraDS: stdMat(0xa6503a, 0.8, 0, { side: THREE.DoubleSide }),
  roofWhite: stdMat(0xe8e5dc, 0.72),
  roofMint: stdMat(0xcbdcd4, 0.42, 0.12, { side: THREE.DoubleSide }),
  roofMintTop: stdMat(0xd4e4dc, 0.35, 0.15),
  white: stdMat(0xf1eee5, 0.88),
  warmWhite: stdMat(0xf5f0e5, 0.88),
  cream: stdMat(0xe7dfcd, 0.9),
  stone: stdMat(0xcfc7b6, 0.93),
  stoneDark: stdMat(0x9a968b, 0.94),
  concrete: stdMat(0xbfc4c2, 0.94),
  metal: stdMat(0x8d989b, 0.48, 0.4),
  metalDark: stdMat(0x516067, 0.55, 0.35),
  wood: stdMat(0xab8155, 0.86),
  woodDark: stdMat(0x765435, 0.88),
  red: stdMat(0xc53c31, 0.72),
  redDeep: stdMat(0x8e2a22, 0.78),
  gold: stdMat(0xc9a255, 0.42, 0.55),
  solar: stdMat(0x2b4a6b, 0.32, 0.25),
  rock: stdMat(0xa5a49c, 0.98),
  dark: stdMat(0x2a3438, 0.8),
  hedge: stdMat(0x3f7448, 0.96),
  rubber: stdMat(0x23292c, 0.95),
  flowerRed: stdMat(0xc94b45, 0.85),
  flowerPink: stdMat(0xeb9da6, 0.85),
  flowerYellow: stdMat(0xe8c45d, 0.85),
  flowerWhite: stdMat(0xf3eee0, 0.85),
};

const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff1cf, emissive: 0xffbd66, emissiveIntensity: 0.12, roughness: 0.4 });

/* ---------- 画布贴图工具 ---------- */
function makeCanvasTexture(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = MAX_ANISO;
  if (opts.repeatX) t.wrapS = THREE.RepeatWrapping;
  if (opts.repeatY) t.wrapT = THREE.RepeatWrapping;
  if (opts.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(((n >> 16) & 255) + amt, 0, 255);
  const g = clamp(((n >> 8) & 255) + amt, 0, 255);
  const b = clamp((n & 255) + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
}

function roundRectPath(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.lineTo(x + w - r, y);
  g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r);
  g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r);
  g.quadraticCurveTo(x, y, x + r, y);
  g.closePath();
}

function makeTextCanvas(text, opts = {}) {
  const W = opts.w || 1024, H = opts.h || 256;
  return makeCanvasTexture(W, H, (g) => {
    if (opts.bg) {
      if (opts.radius) {
        roundRectPath(g, opts.pad || 0, opts.pad || 0, W - 2 * (opts.pad || 0), H - 2 * (opts.pad || 0), opts.radius);
        g.fillStyle = opts.bg; g.fill();
        if (opts.border) { g.lineWidth = opts.borderW || 5; g.strokeStyle = opts.border; g.stroke(); }
      } else { g.fillStyle = opts.bg; g.fillRect(0, 0, W, H); if (opts.border) { g.lineWidth = opts.borderW || 5; g.strokeStyle = opts.border; g.strokeRect(3, 3, W - 6, H - 6); } }
    }
    g.font = opts.font || '700 120px "Noto Serif SC","STKaiti","KaiTi",serif';
    g.textAlign = opts.align || 'center';
    g.textBaseline = 'middle';
    g.fillStyle = opts.color || '#ffffff';
    const x = opts.align === 'left' ? (opts.left || 40) : W / 2;
    g.fillText(text, x, H / 2 + (opts.dy || 0));
    if (opts.sub) {
      g.font = opts.subFont || '500 40px "Noto Sans SC",sans-serif';
      g.fillStyle = opts.subColor || opts.color || '#ffffff';
      g.fillText(opts.sub, x, H * 0.76);
    }
  });
}

function textPlate(parent, text, x, y, z, opts = {}) {
  const w = opts.w || 4.0, h = opts.h || 0.86;
  const tex = makeTextCanvas(text, { w: 768, h: Math.round(768 * h / w), bg: opts.bg || '#7a2c23', color: opts.color || '#fbeed2', border: opts.border || '#d8b265', borderW: opts.borderW || 6, radius: opts.radius || 16, pad: 8, font: opts.font || '700 104px "Noto Serif SC","STKaiti","KaiTi",serif', sub: opts.sub, subFont: opts.subFont, subColor: opts.subColor, dy: opts.dy || 0 });
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.position.set(x, y, z);
  if (opts.ry) mesh.rotation.y = opts.ry;
  if (opts.rx) mesh.rotation.x = opts.rx;
  parent.add(mesh);
  return mesh;
}

/* ---------- XZ 平面 Shape / 拉伸工具（保证法线朝上） ---------- */
function extrudeXZ(shape, depth) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 20 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -depth, 0);
  return geo;
}

function flatXZ(shape) {
  const geo = new THREE.ShapeGeometry(shape, 48);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function roundedRectShapeXZ(cx, cz, w, d, r) {
  const s = new THREE.Shape();
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const y0 = -z0, y1 = -z1; // shape y = -worldZ
  r = Math.min(r, w / 2, d / 2);
  s.moveTo(x0 + r, y0);
  s.lineTo(x1 - r, y0);
  s.quadraticCurveTo(x1, y0, x1, y0 - r);
  s.lineTo(x1, y1 + r);
  s.quadraticCurveTo(x1, y1, x1 - r, y1);
  s.lineTo(x0 + r, y1);
  s.quadraticCurveTo(x0, y1, x0, y1 + r);
  s.lineTo(x0, y0 - r);
  s.quadraticCurveTo(x0, y0, x0 + r, y0);
  s.closePath();
  return s;
}

