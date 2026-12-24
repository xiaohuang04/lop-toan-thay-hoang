import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { buildAllRoomInteriors } from './sky-garden-interior-rooms.js?v=20261224i';

// =========================================================================
// SKY GARDEN 6-ROOM 3D FIRST-PERSON POV SMART HOME
// 18m x 13m Modern Architectural Residence with 5 Hinged Wooden Doors,
// Solid Wall Sliding Collision, Interactive Furniture & Live Minimap Telemetry!
// =========================================================================

export const FLOORPLAN_META = {
  minX: -9.0,
  maxX: 9.0,
  minZ: -7.0,
  maxZ: 6.0,
  rooms: [
    { id: 'bedroom', name: 'Phòng Ngủ', short: 'Ngủ', x1: -9.0, z1: -7.0, x2: -3.0, z2: -0.5, fill: 'rgba(186,230,253,0.22)' },
    { id: 'study', name: 'Phòng Làm Việc', short: 'Làm việc', x1: -3.0, z1: -7.0, x2: 3.0, z2: -2.0, fill: 'rgba(254,240,138,0.22)' },
    { id: 'library', name: 'Thư Phòng', short: 'Thư phòng', x1: 3.0, z1: -7.0, x2: 9.0, z2: -0.5, fill: 'rgba(221,214,254,0.22)' },
    { id: 'kitchen', name: 'Phòng Bếp', short: 'Bếp', x1: -9.0, z1: -0.5, x2: -3.0, z2: 6.0, fill: 'rgba(254,215,170,0.24)' },
    { id: 'living', name: 'Phòng Khách', short: 'Khách', x1: -3.0, z1: -2.0, x2: 3.0, z2: 6.0, fill: 'rgba(241,245,249,0.20)' },
    { id: 'craft', name: 'Phòng Pha Chế', short: 'Pha chế', x1: 3.0, z1: -0.5, x2: 9.0, z2: 6.0, fill: 'rgba(167,243,208,0.22)' },
  ],
  doors: [
    { id: 'door_bedroom', room: 'bedroom', axis: 'x', x: -3.0, z: -1.30, w: 1.32, label: 'Phòng Ngủ' },
    { id: 'door_kitchen', room: 'kitchen', axis: 'x', x: -3.0, z: 2.00, w: 1.32, label: 'Phòng Bếp' },
    { id: 'door_study', room: 'study', axis: 'z', x: 0.0, z: -2.00, w: 1.32, label: 'Phòng Làm Việc' },
    { id: 'door_library', room: 'library', axis: 'x', x: 3.0, z: -1.30, w: 1.32, label: 'Thư Phòng' },
    { id: 'door_craft', room: 'craft', axis: 'x', x: 3.0, z: 2.00, w: 1.32, label: 'Phòng Pha Chế' },
  ],
};

const ROOM_THEMES = {
  nordic: {
    wall: 0xfaf7f2,
    accentWall: 0xf4efe6,
    slat: 0xd4a373,
    ceiling: 0xffffff,
    cove: 0xfef3c7,
    plankA: '#e4be8b',
    plankB: '#d8ae78',
    plankLine: '#b88b54',
    ambient: 0xfff8eb,
    ambientInt: 0.78,
  },
  walnut: {
    wall: 0xf4ede1,
    accentWall: 0xe7dccb,
    slat: 0x6f3f21,
    ceiling: 0xfaf6ef,
    cove: 0xfde68a,
    plankA: '#7c4828',
    plankB: '#6a3c1f',
    plankLine: '#4a2712',
    ambient: 0xffedd5,
    ambientInt: 0.72,
  },
  sakura: {
    wall: 0xfff4f7,
    accentWall: 0xfce7f0,
    slat: 0xe5a4b8,
    ceiling: 0xfffafc,
    cove: 0xfbcfe8,
    plankA: '#ecc8b0',
    plankB: '#e3ba9e',
    plankLine: '#c49477',
    ambient: 0xfff1f5,
    ambientInt: 0.78,
  },
  galaxy: {
    wall: 0x1c1b3a,
    accentWall: 0x15132e,
    slat: 0x4f46e5,
    ceiling: 0x111026,
    cove: 0x818cf8,
    plankA: '#28254f',
    plankB: '#211e42',
    plankLine: '#15122e',
    ambient: 0xc7d2fe,
    ambientInt: 0.58,
  },
};

// Camera POV presets for walking/jumping smoothly into any room or functional station!
const POV_PRESETS = {
  overview:  { pos: [0.0, 1.64, 3.35],   yaw: 0.0,            pitch: -0.06 },
  living:    { pos: [0.0, 1.64, 3.35],   yaw: 0.0,            pitch: -0.06 },
  guestbook: { pos: [0.0, 1.48, 3.10],   yaw: 0.0,            pitch: -0.34 },
  decor:     { pos: [1.85, 1.66, 4.95],  yaw: 0.42,           pitch: -0.07 },
  kitchen:   { pos: [-5.15, 1.62, 1.35], yaw: Math.PI * 0.42, pitch: -0.08 },
  bedroom:   { pos: [-4.45, 1.62, -2.55],yaw: Math.PI * 0.32, pitch: -0.08 },
  study:     { pos: [0.0, 1.44, -4.45],  yaw: 0.0,            pitch: -0.14 },
  library:   { pos: [5.75, 1.60, -2.55], yaw: -Math.PI * 0.32,pitch: -0.06 },
  showcase:  { pos: [6.25, 1.56, -3.85], yaw: -Math.PI * 0.5, pitch: -0.04 },
  craft:     { pos: [4.35, 1.58, 2.75],  yaw: -Math.PI * 0.5, pitch: -0.10 },
};

const HOTSPOT_ANCHORS = [
  { id: 'showcase', room: 'library', label: 'Tủ Thành Tích', pos: new THREE.Vector3(8.15, 2.25, -3.85) },
  { id: 'study', room: 'study', label: 'Đồng Hồ Tập Trung', pos: new THREE.Vector3(0.44, 1.45, -5.85) },
  { id: 'craft', room: 'craft', label: 'Bàn Pha Chế', pos: new THREE.Vector3(6.05, 1.58, 2.75) },
  { id: 'guestbook', room: 'living', label: 'Sổ Lưu Bút', pos: new THREE.Vector3(0.0, 0.96, 2.05) },
];

// Solid interior wall collision boxes { x1, z1, x2, z2 } (leave exact doorway openings clear!)
const SOLID_WALL_RECTS = [
  // West spine x = -3.0 (gaps at z: [-1.96,-0.64] bedroom door & [1.34,2.66] kitchen door)
  { x1: -3.14, z1: -7.0, x2: -2.86, z2: -1.96 },
  { x1: -3.14, z1: -0.64, x2: -2.86, z2: 1.34 },
  { x1: -3.14, z1: 2.66, x2: -2.86, z2: 6.0 },
  // East spine x = +3.0 (gaps at z: [-1.96,-0.64] library door & [1.34,2.66] craft door)
  { x1: 2.86, z1: -7.0, x2: 3.14, z2: -1.96 },
  { x1: 2.86, z1: -0.64, x2: 3.14, z2: 1.34 },
  { x1: 2.86, z1: 2.66, x2: 3.14, z2: 6.0 },
  // North Study wall z = -2.0 (gap at x: [-0.66, +0.66] study door)
  { x1: -3.0, z1: -2.14, x2: -0.66, z2: -1.86 },
  { x1: 0.66, z1: -2.14, x2: 3.0, z2: -1.86 },
  // West & East cross walls z = -0.5
  { x1: -9.0, z1: -0.64, x2: -3.0, z2: -0.36 },
  { x1: 3.0, z1: -0.64, x2: 9.0, z2: -0.36 },
];

function makeWoodPlankTexture(colA, colB, lineCol) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = colA;
  ctx.fillRect(0, 0, 512, 512);
  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    ctx.fillStyle = r % 2 === 0 ? colA : colB;
    ctx.fillRect(0, y, 512, rowH);
    ctx.globalAlpha = 0.09;
    ctx.fillStyle = lineCol;
    for (let g = 0; g < 6; g++) ctx.fillRect(0, y + 6 + g * 9, 512, 2);
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = lineCol;
    ctx.fillRect(0, y, 512, 2);
    const seamX = ((r * 173 + 90) % 440) + 36;
    ctx.fillRect(seamX, y, 2, rowH);
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 7);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawWallArtCanvas(artId) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 360;
  const ctx = c.getContext('2d');
  if (artId === 'cloud_sunset') {
    const g = ctx.createLinearGradient(0, 0, 0, 360);
    g.addColorStop(0, '#4338ca');
    g.addColorStop(0.45, '#f97316');
    g.addColorStop(0.78, '#fde047');
    g.addColorStop(1, '#fff7ed');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 360);
    ctx.beginPath();
    ctx.arc(256, 178, 56, 0, Math.PI * 2);
    ctx.fillStyle = '#fef9c3';
    ctx.fill();
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.ellipse(256, 260, 128, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (artId === 'star_map') {
    const g = ctx.createRadialGradient(256, 180, 20, 256, 180, 280);
    g.addColorStop(0, '#1e1b4b');
    g.addColorStop(1, '#090d1f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 360);
    ctx.strokeStyle = 'rgba(250,204,21,0.52)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(256, 180, 134, 0, Math.PI * 2);
    ctx.stroke();
    const pts = [[165, 205], [210, 152], [268, 136], [318, 174], [352, 128]];
    ctx.strokeStyle = 'rgba(56,189,248,0.75)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    pts.forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#fde047';
      ctx.fill();
    });
  } else if (artId === 'sakura_ink') {
    const g = ctx.createLinearGradient(0, 0, 512, 360);
    g.addColorStop(0, '#fff7f9');
    g.addColorStop(1, '#fce7f3');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 360);
    ctx.strokeStyle = '#5c2b1e';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(32, 310);
    ctx.quadraticCurveTo(190, 210, 420, 125);
    ctx.stroke();
    [[155, 232, 22], [212, 198, 25], [268, 152, 20], [318, 112, 24], [352, 146, 26]].forEach(([bx, by, br], idx) => {
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fillStyle = idx % 2 === 0 ? '#f472b6' : '#fb7185';
      ctx.fill();
    });
  } else {
    ctx.fillStyle = '#faf8f4';
    ctx.fillRect(0, 0, 512, 360);
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(178, 184, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.moveTo(286, 68);
    ctx.lineTo(436, 294);
    ctx.lineTo(188, 294);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(240, 180, 96, 0, Math.PI * 1.5);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRoomPlaqueTexture(title) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function detectRoomAt(x, z) {
  for (let i = 0; i < FLOORPLAN_META.rooms.length; i++) {
    const r = FLOORPLAN_META.rooms[i];
    if (x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) return r;
  }
  return FLOORPLAN_META.rooms[4]; // living fallback
}

export function createSkyGardenInteriorScene(container, callbacks = {}) {
  const { onSelectStation, onProjectHotspots, onExitHouse, onUpdatePlayerPose } = callbacks;
  const width = Math.max(320, container.clientWidth || 960);
  const height = Math.max(320, container.clientHeight || 600);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f172a);

  const isMobileGpu = Boolean(window.matchMedia?.('(pointer: coarse)').matches) || window.innerWidth <= 820;
  const camera = new THREE.PerspectiveCamera(64, width / height, 0.16, 140);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileGpu ? 1.35 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = isMobileGpu ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  // =========================================================================
  // 1. REAL-TIME OUTSIDE SKY & DRIFTING CLOUDS (SEEN THROUGH NORTH WINDOWS)
  // =========================================================================
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(0x1d4ed8) },
      uMid: { value: new THREE.Color(0x60a5fa) },
      uHor: { value: new THREE.Color(0xe0f2fe) },
    },
    vertexShader: `varying vec3 vPos; void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor; varying vec3 vPos;
      void main() {
        float h = clamp(normalize(vPos).y, -0.2, 1.0);
        vec3 c = h > 0.25 ? mix(uMid, uTop, (h - 0.25) / 0.75) : mix(uHor, uMid, clamp((h + 0.1) / 0.35, 0.0, 1.0));
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(62, 24, 16), skyMat));

  const outsideClouds = [];
  const outCloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94 });
  for (let i = 0; i < 10; i++) {
    const cg = new THREE.Group();
    const ox = -24 + i * 5.2;
    const oy = 0.8 + (i % 3) * 1.4;
    const oz = -14 - (i % 4) * 3.8;
    [
      [0, 0, 0, 1.45],
      [-1.15, -0.25, 0.1, 1.02],
      [1.18, -0.2, -0.1, 1.08],
    ].forEach(([px, py, pz, pr]) => {
      const sph = new THREE.Mesh(new THREE.SphereGeometry(pr, 10, 8), outCloudMat);
      sph.position.set(px, py, pz);
      sph.scale.set(1.25, 0.68, 0.85);
      cg.add(sph);
    });
    cg.position.set(ox, oy, oz);
    cg.userData = { speed: 0.32 + (i % 3) * 0.14, baseY: oy, phase: i * 1.1 };
    scene.add(cg);
    outsideClouds.push(cg);
  }
  const skyOrbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const skyOrb = new THREE.Mesh(new THREE.SphereGeometry(2.0, 16, 16), skyOrbMat);
  skyOrb.position.set(8.5, 6.8, -32);
  scene.add(skyOrb);

  // =========================================================================
  // 2. WARM ARCHITECTURAL LIGHTING ACROSS ALL 6 ROOMS
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0xfffbeb, 0xcbd5e1, 0.82);
  scene.add(hemiLight);

  const windowSun = new THREE.DirectionalLight(0xfff3d6, 1.35);
  windowSun.position.set(5.5, 7.5, -14.0);
  windowSun.castShadow = true;
  const sunMapDim = isMobileGpu ? 1024 : 2048;
  windowSun.shadow.mapSize.set(sunMapDim, sunMapDim);
  windowSun.shadow.camera.left = -10;
  windowSun.shadow.camera.right = 10;
  windowSun.shadow.camera.top = 10;
  windowSun.shadow.camera.bottom = -10;
  windowSun.shadow.bias = -0.0002;
  windowSun.shadow.normalBias = 0.04;
  scene.add(windowSun);

  // Soft ceiling lights in every zone so every single room feels bright, modern & inviting!
  [
    [0, 3.25, 2.0, 0xfff3d8, 0.95, 13],     // Living Hall
    [0, 3.25, -4.5, 0xfff3d8, 0.75, 10],    // Study Office
    [-6.0, 3.25, -3.7, 0xfff1d6, 0.72, 10], // Bedroom
    [6.0, 3.25, -3.7, 0xfff3d8, 0.75, 10],  // Library
  ].forEach(([lx, ly, lz, col, intVal, dist]) => {
    const pl = new THREE.PointLight(col, intVal, dist);
    pl.position.set(lx, ly, lz);
    scene.add(pl);
  });

  const roomLampLight = new THREE.PointLight(0xfde68a, 1.05, 9);
  roomLampLight.position.set(-2.15, 2.05, 4.45);
  scene.add(roomLampLight);

  // =========================================================================
  // 3. 18m x 13m x 3.55m 6-ROOM ARCHITECTURAL SHELL + 5 HINGED WOODEN DOORS
  // =========================================================================
  const W = 18.0;
  const D = 13.0;
  const H = 3.55;

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xfaf7f2, emissive: 0xfffbf2, emissiveIntensity: 0.16, roughness: 0.86 });
  const accentWallMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, emissive: 0xfff9ee, emissiveIntensity: 0.14, roughness: 0.84 });
  const slatMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.62 });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.28, roughness: 0.9 });
  const coveMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  const floorMat = new THREE.MeshStandardMaterial({
    map: makeWoodPlankTexture('#e4be8b', '#d8ae78', '#b88b54'),
    roughness: 0.56,
    metalness: 0.04,
  });
  const mullionMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.6 });
  const oakMat = new THREE.MeshStandardMaterial({ color: 0xc8955d, roughness: 0.54 });
  const darkWalnutMat = new THREE.MeshStandardMaterial({ color: 0x4b2e1b, roughness: 0.48 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.25, metalness: 0.85 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48 });

  // Main Floor & Ceiling (centered at x = 0, z = -0.5 -> spans x:[-9,+9], z:[-7,+6]!)
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, 0, -0.5);
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  const ceilingMesh = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilingMat);
  ceilingMesh.rotation.x = Math.PI / 2;
  ceilingMesh.position.set(0, H, -0.5);
  scene.add(ceilingMesh);

  // Warm recessed ceiling cove glow strips in central living hall (non-overlapping corners!)
  [
    [0, H - 0.05, -1.65, 5.23, 0.05, 0.07],
    [0, H - 0.05, 5.55, 5.23, 0.05, 0.07],
    [-2.65, H - 0.05, 1.95, 0.07, 0.05, 7.27],
    [2.65, H - 0.05, 1.95, 0.07, 0.05, 7.27],
  ].forEach(([cx, cy, cz, cw, ch, cd]) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd), coveMat);
    bar.position.set(cx, cy, cz);
    scene.add(bar);
  });

  function addWallBox(x1, z1, x2, z2, y1 = 0, y2 = H, mat = wallMat) {
    const bw = Math.abs(x2 - x1);
    const bd = Math.abs(z2 - z1);
    const bh = y2 - y1;
    if (bw < 0.01 || bd < 0.01 || bh < 0.01) return;
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    m.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    m.receiveShadow = true;
    scene.add(m);
  }

  // Outer West, East & South Perimeter Walls (strictly non-overlapping at corners!)
  addWallBox(-9.18, -7.0, -9.0, 6.0, 0, H, wallMat);
  addWallBox(9.0, -7.0, 9.18, 6.0, 0, H, wallMat);
  addWallBox(-9.18, 6.0, 9.18, 6.18, 0, H, accentWallMat);

  // Outer North Wall (z = -7.0) with 3 GIANT PANORAMIC CLOUD WINDOWS across Bedroom, Study & Library!
  const northWindows = [
    [-7.7, -4.3], // Bedroom window
    [-1.95, 1.95], // Study Room panoramic window
    [4.3, 7.7], // Library window
  ];
  let curNX = -9.18;
  northWindows.forEach(([wx1, wx2]) => {
    addWallBox(curNX, -7.18, wx1, -7.0, 0, H, accentWallMat);
    addWallBox(wx1, -7.18, wx2, -7.0, 0, 0.66, accentWallMat);
    addWallBox(wx1, -7.18, wx2, -7.0, 3.10, H, accentWallMat);
    // Modern black steel window frame + glass pane (strictly non-overlapping mullions!)
    const ww = wx2 - wx1;
    const midX = (wx1 + wx2) / 2;
    [
      [midX, 0.68, -7.06, ww + 0.08, 0.08, 0.22],
      [midX, 3.10, -7.06, ww + 0.08, 0.08, 0.22],
      [wx1, 1.89, -7.06, 0.08, 2.34, 0.20],
      [wx2, 1.89, -7.06, 0.08, 2.34, 0.20],
      [midX, 1.89, -7.06, 0.045, 2.34, 0.08],
    ].forEach(([mx, my, mz, mw, mh, md]) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(mw, mh, md), mullionMat);
      bar.position.set(mx, my, mz);
      scene.add(bar);
    });
    const gp = new THREE.Mesh(
      new THREE.PlaneGeometry(ww - 0.08, 2.34),
      new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.09, roughness: 0.06, depthWrite: false })
    );
    gp.position.set(midX, 1.89, -7.06);
    scene.add(gp);
    curNX = wx2;
  });
  addWallBox(curNX, -7.18, 9.18, -7.0, 0, H, accentWallMat);

  // Decorative wooden acoustic slats in Study Room flanking its panoramic window
  [-2.68, -2.42, -2.16, 2.16, 2.42, 2.68].forEach((sx) => {
    const sl = new THREE.Mesh(new THREE.BoxGeometry(0.085, H - 0.14, 0.07), slatMat);
    sl.position.set(sx, H / 2, -6.955);
    scene.add(sl);
  });

  // Interior Partition Walls (strictly non-overlapping at T-junctions so zero faces are coplanar!)
  [
    // West spine x = -3.0
    { x1: -3.14, z1: -7.0, x2: -2.86, z2: -1.96 },
    { x1: -3.14, z1: -0.64, x2: -2.86, z2: 1.34 },
    { x1: -3.14, z1: 2.66, x2: -2.86, z2: 6.0 },
    // East spine x = +3.0
    { x1: 2.86, z1: -7.0, x2: 3.14, z2: -1.96 },
    { x1: 2.86, z1: -0.64, x2: 3.14, z2: 1.34 },
    { x1: 2.86, z1: 2.66, x2: 3.14, z2: 6.0 },
    // North Study wall (trimmed cleanly between West & East spines: x in [-2.86, +2.86]!)
    { x1: -2.86, z1: -2.14, x2: -0.66, z2: -1.86 },
    { x1: 0.66, z1: -2.14, x2: 2.86, z2: -1.86 },
    // West & East cross walls (trimmed cleanly to outer side of spines!)
    { x1: -9.0, z1: -0.64, x2: -3.14, z2: -0.36 },
    { x1: 3.14, z1: -0.64, x2: 9.0, z2: -0.36 },
  ].forEach((r) => addWallBox(r.x1, r.z1, r.x2, r.z2, 0, H, wallMat));
  // Door lintels (y = 2.32..H)
  addWallBox(-3.14, -1.96, -2.86, -0.64, 2.32, H, wallMat);
  addWallBox(-3.14, 1.34, -2.86, 2.66, 2.32, H, wallMat);
  addWallBox(2.86, -1.96, 3.14, -0.64, 2.32, H, wallMat);
  addWallBox(2.86, 1.34, 3.14, 2.66, 2.32, H, wallMat);
  addWallBox(-0.66, -2.14, 0.66, -1.86, 2.32, H, wallMat);

  // Entrance Front Door (visual anchor on South Wall of Living Hall — 3-piece jamb frame + clean leaf, zero z-fighting!)
  const frontDoor = new THREE.Group();
  frontDoor.position.set(0, 0, 5.99);
  const fdJambL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.27, 0.10), darkWalnutMat);
  fdJambL.position.set(-0.635, 1.135, -0.05);
  const fdJambR = fdJambL.clone();
  fdJambR.position.x = 0.635;
  const fdHead = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.09, 0.11), darkWalnutMat);
  fdHead.position.set(0, 2.315, -0.055);
  const fdLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.26, 0.06), oakMat);
  fdLeaf.position.set(0, 1.13, -0.045);
  const fdInsetTop = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.78, 0.015), darkWalnutMat);
  fdInsetTop.position.set(0, 1.66, -0.08);
  const fdInsetBot = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.78, 0.015), darkWalnutMat);
  fdInsetBot.position.set(0, 0.64, -0.08);
  const fdKnob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), brassMat);
  fdKnob.position.set(0.42, 1.05, -0.105);
  frontDoor.add(fdJambL, fdJambR, fdHead, fdLeaf, fdInsetTop, fdInsetBot, fdKnob);
  scene.add(frontDoor);

  // =========================================================================
  // 4. FIVE REAL HINGED INTERACTIVE 3D WOODEN DOORS WITH ROOM PLAQUES!
  // =========================================================================
  const interactiveHits = [];
  function registerHit(obj) {
    interactiveHits.push(obj);
  }

  // Click South entrance front door to exit straight back to the Sky Garden!
  const frontDoorHit = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 2.36, 0.28),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  frontDoorHit.position.set(0, 1.18, -0.06);
  frontDoorHit.userData.interact = { type: 'exit_house' };
  frontDoor.add(frontDoorHit);
  registerHit(frontDoorHit);

  const doorsMap = {};
  FLOORPLAN_META.doors.forEach((dSpec) => {
    const grp = new THREE.Group();
    grp.position.set(dSpec.x, 0, dSpec.z);
    if (dSpec.axis === 'x') grp.rotation.y = Math.PI / 2;
    scene.add(grp);

    // Crisp dark walnut doorframe jambs & top transom bar (non-overlapping corner joints!)
    const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.255, 0.305), darkWalnutMat);
    jambL.position.set(-0.63, 1.1275, 0);
    const jambR = jambL.clone();
    jambR.position.x = 0.63;
    const headBar = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.09, 0.315), darkWalnutMat);
    headBar.position.set(0, 2.30, 0);
    grp.add(jambL, jambR, headBar);

    // Room nameplate plaque mounted neatly above doorway on BOTH sides!
    const plTex = makeRoomPlaqueTexture(dSpec.label);
    const plMat = new THREE.MeshBasicMaterial({ map: plTex });
    [0.165, -0.165].forEach((pz, pi) => {
      const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.23), plMat);
      plaque.position.set(0, 2.52, pz);
      if (pi === 1) plaque.rotation.y = Math.PI;
      grp.add(plaque);
    });

    // Hinged Wood Door Leaf (pivots cleanly at left jamb x = -0.58!)
    const pivot = new THREE.Group();
    pivot.position.set(-0.58, 0, 0);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.16, 2.24, 0.065), oakMat);
    leaf.position.set(0.58, 1.12, 0);
    leaf.castShadow = true;
    // Recessed decorative panels + glass transom window + brass lever handles on BOTH sides!
    const topGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.62, 0.078),
      new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.34, roughness: 0.08, depthWrite: false })
    );
    topGlass.position.set(0.58, 1.62, 0);
    const botPanel = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.078), darkWalnutMat);
    botPanel.position.set(0.58, 0.68, 0);
    const hF = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.028, 0.05), brassMat);
    hF.position.set(1.01, 1.04, 0.058);
    const hB = hF.clone();
    hB.position.z = -0.058;
    pivot.add(leaf, topGlass, botPanel, hF, hB);
    grp.add(pivot);

    // Clickable hit meshes: both on the door leaf AND inside the open doorway frame
    // Click 1 opens the door; Click 2 enters the room smoothly!
    const doorHit = new THREE.Mesh(new THREE.BoxGeometry(1.20, 2.24, 0.24), new THREE.MeshBasicMaterial({ visible: false }));
    doorHit.position.set(0.58, 1.12, 0);
    doorHit.userData.interact = { type: 'door', doorId: dSpec.id };
    pivot.add(doorHit);
    registerHit(doorHit);

    const doorwayHit = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.26, 0.34), new THREE.MeshBasicMaterial({ visible: false }));
    doorwayHit.position.set(0, 1.13, 0);
    doorwayHit.userData.interact = { type: 'door', doorId: dSpec.id };
    grp.add(doorwayHit);
    registerHit(doorwayHit);

    // Swing inward toward the connected room cleanly!
    const openSign = dSpec.id === 'door_kitchen' || dSpec.id === 'door_bedroom' ? -1 : 1;
    doorsMap[dSpec.id] = {
      id: dSpec.id,
      spec: dSpec,
      pivot,
      isOpen: false,
      manualClosedUntil: 0,
      openAngle: openSign * 1.56, // ~90 deg wide open!
    };
  });

  // =========================================================================
  // 5. BUILD ALL 6 ROOMS' DETAILED INTERACTIVE FURNITURE + CUSTOMIZABLE PROPS
  // =========================================================================
  const roomsApi = buildAllRoomInteriors({
    scene,
    mats: { oakMat, darkWalnutMat, brassMat, whiteMat, mullionMat },
    registerHit,
  });

  // Customizable Interior Props placed beautifully inside the Central Living Lounge!
  const rugGrp = new THREE.Group();
  scene.add(rugGrp);
  const lampGrp = new THREE.Group();
  lampGrp.position.set(-2.15, 0, 4.45);
  scene.add(lampGrp);
  const wallArtGrp = new THREE.Group();
  wallArtGrp.position.set(-2.82, 1.88, 4.15);
  wallArtGrp.rotation.y = Math.PI / 2;
  scene.add(wallArtGrp);
  const plantGrp = new THREE.Group();
  plantGrp.position.set(2.18, 0, 5.10);
  scene.add(plantGrp);

  let livingLampOn = true;
  const lampHit = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.1, 10), new THREE.MeshBasicMaterial({ visible: false }));
  lampHit.position.set(-2.15, 1.05, 4.45);
  lampHit.userData.interact = { type: 'living_lamp' };
  scene.add(lampHit);
  registerHit(lampHit);

  const floorTexCache = {};
  let activeInteriorKey = '';
  let animatedLampProp = null;

  function rebuildRug3D(rugId) {
    while (rugGrp.children.length) rugGrp.remove(rugGrp.children[0]);
    const id = rugId || 'cream_circle';
    const rz = 2.05;
    if (id === 'geo_mint') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.024, 2.2), new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.92 }));
      m.position.set(0, 0.014, rz);
      const inner = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.028, 1.78), new THREE.MeshStandardMaterial({ color: 0xd1fae5, roughness: 0.92 }));
      inner.position.set(0, 0.016, rz);
      rugGrp.add(m, inner);
    } else if (id === 'cloud_blue') {
      const mat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.94 });
      [[0, rz, 1.32], [-1.05, rz + 0.13, 0.85], [1.05, rz + 0.10, 0.88], [-0.45, rz - 0.72, 0.76], [0.52, rz - 0.70, 0.74]].forEach(([rx, rzz, rr], di) => {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.024, 24), mat);
        disc.position.set(rx, 0.014 + di * 0.002, rzz);
        rugGrp.add(disc);
      });
    } else if (id === 'star_indigo') {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.026, 32), new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.9 }));
      m.position.set(0, 0.014, rz);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.024, 6, 36), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.03, rz);
      rugGrp.add(m, ring);
    } else {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.62, 0.024, 32), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.95 }));
      m.position.set(0, 0.014, rz);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.03, 6, 32), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.9 }));
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, 0.02, rz);
      rugGrp.add(m, rim);
    }
  }

  function rebuildLamp3D(lampId) {
    while (lampGrp.children.length) lampGrp.remove(lampGrp.children[0]);
    animatedLampProp = null;
    const id = lampId || 'minimal_desk';
    if (id === 'arc_gold') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 16), mullionMat);
      base.position.y = 0.04;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 2.05, 10), brassMat);
      pole.position.y = 1.06;
      const arm = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.024, 8, 20, Math.PI), brassMat);
      arm.position.set(0.42, 2.06, 0);
      const shade = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), brassMat);
      shade.position.set(0.84, 2.04, 0);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      bulb.position.set(0.84, 1.94, 0);
      lampGrp.add(base, pole, arm, shade, bulb);
      roomLampLight.color.setHex(0xfde68a);
    } else if (id === 'moon_crystal') {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.12, 14), darkWalnutMat);
      ped.position.y = 0.56;
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 18, 14),
        new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x7dd3fc, emissiveIntensity: 0.95, roughness: 0.4 })
      );
      moon.position.y = 1.66;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.018, 8, 28), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      ring.rotation.x = Math.PI / 2 - 0.35;
      ring.position.y = 1.66;
      lampGrp.add(ped, moon, ring);
      animatedLampProp = { mesh: moon, ring, baseY: 1.66 };
      roomLampLight.color.setHex(0x7dd3fc);
    } else if (id === 'neon_study') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.07, 16), mullionMat);
      base.position.y = 0.035;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.25, 10), mullionMat);
      pole.position.y = 0.66;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.038, 12, 32), new THREE.MeshBasicMaterial({ color: 0xc084fc }));
      halo.position.y = 1.68;
      halo.rotation.y = 0.55;
      lampGrp.add(base, pole, halo);
      animatedLampProp = { ring: halo };
      roomLampLight.color.setHex(0xc084fc);
    } else {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.06, 16), oakMat);
      base.position.y = 0.03;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 1.65, 10), oakMat);
      pole.position.y = 0.86;
      const shade = new THREE.Mesh(
        new THREE.CylinderGeometry(0.20, 0.30, 0.36, 18, 1, true),
        new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfde68a, emissiveIntensity: 0.45, side: THREE.DoubleSide })
      );
      shade.position.y = 1.82;
      lampGrp.add(base, pole, shade);
      roomLampLight.color.setHex(0xfef3c7);
    }
  }

  function rebuildWallArt3D(artId) {
    while (wallArtGrp.children.length) wallArtGrp.remove(wallArtGrp.children[0]);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.96, 1.38, 0.07), darkWalnutMat);
    const canvasPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.82, 1.24),
      new THREE.MeshStandardMaterial({ map: drawWallArtCanvas(artId || 'math_geo'), roughness: 0.45 })
    );
    canvasPlane.position.z = 0.042;
    wallArtGrp.add(frame, canvasPlane);
  }

  function rebuildIndoorPlant3D(plantId) {
    while (plantGrp.children.length) plantGrp.remove(plantGrp.children[0]);
    const id = plantId || 'mini_cactus';
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.20, 0.38, 16), whiteMat);
    pot.position.y = 0.19;
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.04, 14), new THREE.MeshStandardMaterial({ color: 0x5c3a21 }));
    soil.position.y = 0.37;
    plantGrp.add(pot, soil);

    if (id === 'monstera') {
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.55 + (i % 2) * 0.16, 6), leafMat);
        stem.position.set(Math.cos(a) * 0.12, 0.62, Math.sin(a) * 0.12);
        stem.rotation.z = -Math.cos(a) * 0.35;
        stem.rotation.x = Math.sin(a) * 0.35;
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.20, 10, 8), leafMat);
        leaf.scale.set(1.2, 0.14, 1.45);
        leaf.position.set(Math.cos(a) * 0.28, 0.88 + (i % 2) * 0.14, Math.sin(a) * 0.28);
        leaf.rotation.y = -a;
        plantGrp.add(stem, leaf);
      }
    } else if (id === 'sakura_bonsai_pot') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.58, 8), darkWalnutMat);
      trunk.position.set(0, 0.65, 0);
      trunk.rotation.z = 0.18;
      const p1 = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.55 });
      const p2 = new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.5 });
      plantGrp.add(trunk);
      [[-0.08, 1.0, 0, 0.24, p1], [0.14, 0.94, 0.08, 0.20, p2], [-0.20, 0.88, -0.06, 0.18, p2]].forEach(([bx, by, bz, br, bm]) => {
        const bl = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 1), bm);
        bl.position.set(bx, by, bz);
        plantGrp.add(bl);
      });
    } else if (id === 'crystal_terrarium') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 16, 12),
        new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.26, roughness: 0.08 })
      );
      dome.position.y = 0.66;
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.38, 6), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.72 }));
      c1.position.set(0, 0.58, 0);
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.26, 5), new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x7c3aed, emissiveIntensity: 0.65 }));
      c2.position.set(0.11, 0.52, 0.06);
      c2.rotation.z = -0.25;
      plantGrp.add(dome, c1, c2);
    } else {
      const cMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.72 });
      const main = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 8, 12), cMat);
      main.position.y = 0.66;
      const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.18, 6, 10), cMat);
      armL.position.set(-0.15, 0.68, 0);
      armL.rotation.z = 0.52;
      const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.15, 6, 10), cMat);
      armR.position.set(0.14, 0.62, 0);
      armR.rotation.z = -0.58;
      plantGrp.add(main, armL, armR);
    }
  }

  function applyRoomTheme(themeId) {
    const t = ROOM_THEMES[themeId] || ROOM_THEMES.nordic;
    const isDark = themeId === 'galaxy';
    wallMat.color.setHex(t.wall);
    wallMat.emissive.setHex(isDark ? 0x1e1b4b : 0xfffbf2);
    wallMat.emissiveIntensity = isDark ? 0.22 : 0.16;
    accentWallMat.color.setHex(t.accentWall);
    accentWallMat.emissive.setHex(isDark ? 0x15132e : 0xfff9ee);
    accentWallMat.emissiveIntensity = isDark ? 0.2 : 0.14;
    slatMat.color.setHex(t.slat);
    ceilingMat.color.setHex(t.ceiling);
    ceilingMat.emissive.setHex(isDark ? 0x111026 : 0xffffff);
    ceilingMat.emissiveIntensity = isDark ? 0.2 : 0.28;
    coveMat.color.setHex(t.cove);
    hemiLight.color.setHex(t.ambient);
    hemiLight.intensity = t.ambientInt;

    const tk = `${t.plankA}|${t.plankB}|${t.plankLine}`;
    if (!floorTexCache[tk]) floorTexCache[tk] = makeWoodPlankTexture(t.plankA, t.plankB, t.plankLine);
    floorMat.map = floorTexCache[tk];
    floorMat.needsUpdate = true;
  }

  function setSkyTheme(mode) {
    if (mode === 'night') {
      skyMat.uniforms.uTop.value.setHex(0x020617);
      skyMat.uniforms.uMid.value.setHex(0x1e1b4b);
      skyMat.uniforms.uHor.value.setHex(0x312e81);
      windowSun.color.setHex(0x93c5fd);
      windowSun.intensity = 0.55;
      skyOrbMat.color.setHex(0xe2e8f0);
      outCloudMat.color.setHex(0x64748b);
    } else if (mode === 'sunset') {
      skyMat.uniforms.uTop.value.setHex(0x312e81);
      skyMat.uniforms.uMid.value.setHex(0xf97316);
      skyMat.uniforms.uHor.value.setHex(0xfde047);
      windowSun.color.setHex(0xfdba74);
      windowSun.intensity = 1.25;
      skyOrbMat.color.setHex(0xfb923c);
      outCloudMat.color.setHex(0xfed7aa);
    } else {
      skyMat.uniforms.uTop.value.setHex(0x1d4ed8);
      skyMat.uniforms.uMid.value.setHex(0x60a5fa);
      skyMat.uniforms.uHor.value.setHex(0xe0f2fe);
      windowSun.color.setHex(0xfff5db);
      windowSun.intensity = 1.42;
      skyOrbMat.color.setHex(0xfef08a);
      outCloudMat.color.setHex(0xffffff);
    }
  }

  const fxBursts = [];
  function playInteriorBurst(stationId, colorHex = '#fbbf24') {
    const anchor = HOTSPOT_ANCHORS.find((h) => h.id === stationId)?.pos || new THREE.Vector3(0, 1.4, 2.0);
    const items = [];
    const col = new THREE.Color(colorHex);
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.045, 0),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? col : 0xffffff })
      );
      m.position.copy(anchor);
      scene.add(m);
      items.push({ mesh: m, vx: (Math.random() - 0.5) * 2.2, vy: 1.2 + Math.random() * 1.6, vz: (Math.random() - 0.5) * 2.2 });
    }
    fxBursts.push({ items, age: 0, life: 1.25 });
  }

  // =========================================================================
  // 6. FIRST-PERSON POV CAMERA + WALL COLLISION + MOBILE D-PAD + RAYCASTER
  // =========================================================================
  const pov = {
    x: POV_PRESETS.overview.pos[0],
    y: POV_PRESETS.overview.pos[1],
    z: POV_PRESETS.overview.pos[2],
    tx: POV_PRESETS.overview.pos[0],
    ty: POV_PRESETS.overview.pos[1],
    tz: POV_PRESETS.overview.pos[2],
    yaw: POV_PRESETS.overview.yaw,
    pitch: POV_PRESETS.overview.pitch,
    tYaw: POV_PRESETS.overview.yaw,
    tPitch: POV_PRESETS.overview.pitch,
  };

  function isBlockedByWall(px, pz) {
    const pad = 0.28;
    if (px < FLOORPLAN_META.minX + pad || px > FLOORPLAN_META.maxX - pad) return true;
    if (pz < FLOORPLAN_META.minZ + pad || pz > FLOORPLAN_META.maxZ - pad) return true;
    for (let i = 0; i < SOLID_WALL_RECTS.length; i++) {
      const r = SOLID_WALL_RECTS[i];
      if (px > r.x1 - pad && px < r.x2 + pad && pz > r.z1 - pad && pz < r.z2 + pad) {
        return true;
      }
    }
    return false;
  }

  function focusStation(presetId) {
    const p = POV_PRESETS[presetId] || POV_PRESETS.overview;
    // Automatically swing open the corresponding room's door when jumping directly to a room!
    const roomDoorMap = {
      bedroom: 'door_bedroom',
      kitchen: 'door_kitchen',
      study: 'door_study',
      library: 'door_library',
      showcase: 'door_library',
      craft: 'door_craft',
    };
    const dId = roomDoorMap[presetId];
    if (dId && doorsMap[dId]) {
      doorsMap[dId].isOpen = true;
    }
    pov.tx = p.pos[0];
    pov.ty = p.pos[1];
    pov.tz = p.pos[2];
    let diff = p.yaw - pov.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    pov.tYaw = pov.yaw + diff;
    pov.tPitch = p.pitch;
  }

  const dom = renderer.domElement;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const keysDown = new Set();
  const touchMove = { fwd: 0, right: 0 };
  let dragging = false;
  let movedDist = 0;
  let lastX = 0;
  let lastY = 0;

  function onPointerDown(e) {
    dragging = true;
    movedDist = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    dom.setPointerCapture?.(e.pointerId);
  }
  function onPointerMove(e) {
    if (!dragging) {
      const rect = dom.getBoundingClientRect();
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(interactiveHits, true);
      dom.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
      return;
    }
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    movedDist += Math.hypot(dx, dy);
    lastX = e.clientX;
    lastY = e.clientY;
    pov.tYaw += dx * 0.0046;
    pov.tPitch = Math.max(-0.72, Math.min(0.55, pov.tPitch + dy * 0.0038));
    dom.style.cursor = 'grabbing';
  }
  function onPointerUp(e) {
    if (!dragging) return;
    dragging = false;
    dom.style.cursor = 'grab';
    if (movedDist < 7) {
      const rect = dom.getBoundingClientRect();
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(interactiveHits, true);
      if (hits.length > 0) {
        let obj = hits[0].object;
        let meta = obj?.userData?.interact;
        while (!meta && obj?.parent) {
          obj = obj.parent;
          meta = obj?.userData?.interact;
        }
        if (!meta) return;

        if (meta.type === 'exit_house') {
          onExitHouse?.();
          return;
        }
        if (meta.type === 'door') {
          const door = doorsMap[meta.doorId];
          if (door) {
            if (!door.isOpen) {
              door.isOpen = true;
              door.manualClosedUntil = 0;
            } else {
              const curRoom = detectRoomAt(pov.x, pov.z);
              const nextTarget = curRoom.id === door.spec.room ? 'living' : door.spec.room;
              focusStation(nextTarget);
            }
          }
          return;
        }
        if (meta.type === 'living_lamp') {
          livingLampOn = !livingLampOn;
          return;
        }
        if (meta.type === 'station' && meta.stationId) {
          focusStation(meta.stationId);
          onSelectStation?.(meta.stationId);
          return;
        }
        roomsApi.handlePropInteraction(meta);
      }
    }
  }

  function onKeyDown(e) {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      keysDown.add(k);
    }
  }
  function onKeyUp(e) {
    keysDown.delete(e.key.toLowerCase());
  }

  dom.addEventListener('pointerdown', onPointerDown);
  dom.addEventListener('pointermove', onPointerMove);
  dom.addEventListener('pointerup', onPointerUp);
  dom.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  const ro = new ResizeObserver(() => {
    const w = Math.max(280, container.clientWidth || 720);
    const h = Math.max(300, container.clientHeight || 500);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  ro.observe(container);

  let studyClockState = { active: false, remainingSec: 0, totalSec: 1500, doneToday: false };

  function syncHouseData(garden, skyThemeMode = 'day') {
    setSkyTheme(skyThemeMode);
    const house = garden?.house || {};
    const inter = house.interior || {};
    const key = [inter.roomTheme, inter.rug, inter.lamp, inter.wallArt, inter.indoorPlant].join('|');
    if (key !== activeInteriorKey) {
      activeInteriorKey = key;
      applyRoomTheme(inter.roomTheme || 'nordic');
      rebuildRug3D(inter.rug || 'cream_circle');
      rebuildLamp3D(inter.lamp || 'minimal_desk');
      rebuildWallArt3D(inter.wallArt || 'math_geo');
      rebuildIndoorPlant3D(inter.indoorPlant || 'mini_cactus');
    }
    roomsApi.rebuildShowcase3D(house.showcase || {});
    studyClockState.doneToday = Boolean(house.study?.doneToday);
    roomsApi.drawStudyClock(studyClockState, true);
  }

  function setStudyTimerDisplay({ active, remainingSec, totalSec, doneToday }) {
    studyClockState = {
      active: Boolean(active),
      remainingSec: Number(remainingSec || 0),
      totalSec: Number(totalSec || 1500),
      doneToday: Boolean(doneToday),
    };
    roomsApi.drawStudyClock(studyClockState, true);
  }

  function setMoveInput({ fwd = 0, right = 0 }) {
    touchMove.fwd = fwd;
    touchMove.right = right;
  }

  // =========================================================================
  // 7. 60FPS ANIMATION, WALL SLIDING, AUTO-DOOR SWING & MINIMAP TELEMETRY
  // =========================================================================
  let disposed = false;
  let rafId = 0;
  const clock = new THREE.Clock();
  const projVec = new THREE.Vector3();
  let clockRefreshAcc = 0;

  function animate() {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    if (document.hidden) {
      clock.getDelta();
      return;
    }
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.getElapsedTime();
    const nowMs = performance.now();

    // First-person movement (WASD + Arrows + On-Screen Mobile D-Pad!) with crisp wall sliding
    let moveFwd = touchMove.fwd;
    let moveRight = touchMove.right;
    if (keysDown.has('w') || keysDown.has('arrowup')) moveFwd += 1;
    if (keysDown.has('s') || keysDown.has('arrowdown')) moveFwd -= 1;
    if (keysDown.has('d') || keysDown.has('arrowright')) moveRight += 1;
    if (keysDown.has('a') || keysDown.has('arrowleft')) moveRight -= 1;
    moveFwd = Math.max(-1, Math.min(1, moveFwd));
    moveRight = Math.max(-1, Math.min(1, moveRight));

    let walking = false;
    if (moveFwd !== 0 || moveRight !== 0) {
      walking = true;
      const spd = 3.1 * dt;
      const fx = -Math.sin(pov.yaw);
      const fz = -Math.cos(pov.yaw);
      const rx = Math.cos(pov.yaw);
      const rz = -Math.sin(pov.yaw);
      const stepX = (fx * moveFwd + rx * moveRight) * spd;
      const stepZ = (fz * moveFwd + rz * moveRight) * spd;

      // Independent X/Z wall slide so walking diagonally against a wall glides smoothly!
      if (!isBlockedByWall(pov.tx + stepX, pov.tz)) pov.tx += stepX;
      if (!isBlockedByWall(pov.tx, pov.tz + stepZ)) pov.tz += stepZ;
      pov.ty = 1.62;
    }

    const lerpP = Math.min(1, dt * 7.2);
    const lerpA = Math.min(1, dt * 9.0);
    pov.x += (pov.tx - pov.x) * lerpP;
    pov.y += (pov.ty - pov.y) * lerpP;
    pov.z += (pov.tz - pov.z) * lerpP;
    pov.yaw += (pov.tYaw - pov.yaw) * lerpA;
    pov.pitch += (pov.tPitch - pov.pitch) * lerpA;

    const bob = walking ? Math.sin(t * 10.5) * 0.032 : Math.sin(t * 1.4) * 0.004;
    camera.position.set(pov.x, pov.y + bob, pov.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = pov.yaw;
    camera.rotation.x = pov.pitch;

    // Smooth Hinged Door Swings (auto-opens gently when walking right up to a doorway!)
    const doorsOpenState = {};
    Object.values(doorsMap).forEach((d) => {
      const dist = Math.hypot(pov.x - d.spec.x, pov.z - d.spec.z);
      if (dist < 1.38 && nowMs > d.manualClosedUntil) {
        d.isOpen = true;
      }
      const targetRot = d.isOpen ? d.openAngle : 0;
      d.pivot.rotation.y += (targetRot - d.pivot.rotation.y) * Math.min(1, dt * 7.5);
      doorsOpenState[d.id] = d.isOpen;
    });

    // Drift clouds outside North windows
    outsideClouds.forEach((cg) => {
      cg.position.x += cg.userData.speed * dt;
      if (cg.position.x > 28) cg.position.x = -28;
      cg.position.y = cg.userData.baseY + Math.sin(t * 0.7 + cg.userData.phase) * 0.16;
    });

    // Living lamp intensity & decorative spin
    roomLampLight.intensity += ((livingLampOn ? 1.15 : 0) - roomLampLight.intensity) * Math.min(1, dt * 7);
    if (animatedLampProp?.mesh) animatedLampProp.mesh.position.y = animatedLampProp.baseY + Math.sin(t * 1.8) * 0.04;
    if (animatedLampProp?.ring) animatedLampProp.ring.rotation.z += dt * 0.85;

    // Step all 6 rooms' interactive furniture animations!
    roomsApi.animateProps(dt, t);

    clockRefreshAcc += dt;
    if (clockRefreshAcc >= 1.0) {
      clockRefreshAcc = 0;
      roomsApi.drawStudyClock(studyClockState, false);
    }

    // Burst FX update
    for (let i = fxBursts.length - 1; i >= 0; i--) {
      const b = fxBursts[i];
      b.age += dt;
      const u = b.age / b.life;
      b.items.forEach((it) => {
        it.vy -= 4.2 * dt;
        it.mesh.position.x += it.vx * dt;
        it.mesh.position.y += it.vy * dt;
        it.mesh.position.z += it.vz * dt;
        it.mesh.rotation.y += dt * 5;
        it.mesh.scale.setScalar(Math.max(0.01, 1 - u));
      });
      if (b.age >= b.life) {
        b.items.forEach((it) => scene.remove(it.mesh));
        fxBursts.splice(i, 1);
      }
    }

    renderer.render(scene, camera);

    // Send live player room + pose telemetry to Minimap!
    const curRoom = detectRoomAt(pov.x, pov.z);
    if (typeof onUpdatePlayerPose === 'function') {
      onUpdatePlayerPose({
        x: pov.x,
        z: pov.z,
        yaw: pov.yaw,
        roomId: curRoom.id,
        roomName: curRoom.name,
        doorsOpen: doorsOpenState,
      });
    }

    // Project 3D station anchors ONLY for stations in the player's current room (clean, never through walls!)
    if (typeof onProjectHotspots === 'function') {
      const cw = renderer.domElement.clientWidth || width;
      const ch = renderer.domElement.clientHeight || height;
      const camDir = new THREE.Vector3();
      camera.getWorldDirection(camDir);
      const pts = HOTSPOT_ANCHORS.map((h) => {
        const sameRoom = h.room === curRoom.id;
        const toObj = h.pos.clone().sub(camera.position).normalize();
        const inFront = camDir.dot(toObj) > 0.25;
        projVec.copy(h.pos).project(camera);
        return {
          id: h.id,
          label: h.label,
          x: (projVec.x * 0.5 + 0.5) * cw,
          y: (-projVec.y * 0.5 + 0.5) * ch,
          visible: sameRoom && inFront && projVec.z < 1 && Math.abs(projVec.x) < 0.94 && Math.abs(projVec.y) < 0.90,
        };
      });
      onProjectHotspots(pts);
    }
  }
  animate();

  return {
    syncHouseData,
    setSkyTheme,
    focusStation,
    setStudyTimerDisplay,
    setMoveInput,
    playInteriorBurst,
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.dispose();
    },
  };
}
