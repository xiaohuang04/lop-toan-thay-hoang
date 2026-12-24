import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

// =========================================================================
// SKY GARDEN 6-ROOM REALISTIC INTERACTIVE FURNITURE BUILDER
// Every appliance & cabinet has smooth hinged/sliding 3D animation on click!
// =========================================================================

function makeKitchenTileTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 512, 512);
  const n = 4;
  const step = 512 / n;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#f8fafc' : '#e8eef5';
      ctx.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);
    }
  }
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  for (let i = 0; i <= n; i++) {
    ctx.beginPath();
    ctx.moveTo(i * step, 0);
    ctx.lineTo(i * step, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * step);
    ctx.lineTo(512, i * step);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTvScreenTexture(isOn = true) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 288;
  const ctx = c.getContext('2d');
  if (!isOn) {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 512, 288);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(220, 0);
    ctx.lineTo(80, 288);
    ctx.lineTo(0, 288);
    ctx.closePath();
    ctx.fill();
  } else {
    const g = ctx.createLinearGradient(0, 0, 512, 288);
    g.addColorStop(0, '#0284c7');
    g.addColorStop(0.55, '#38bdf8');
    g.addColorStop(1, '#34d399');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 288);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    [
      [110, 110, 44],
      [152, 118, 34],
      [370, 92, 48],
      [414, 102, 34],
    ].forEach(([cx, cy, cr]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 32px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KHU VƯỜN TRÊN MÂY', 256, 178);
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText('Smart Home 3D · Lớp Toán Thầy Hoàng', 256, 214);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const MATH_BOOK_SPINES = [
  { title: 'GIẢI TÍCH 12', sym: '∫', bg: '#1e3a5f', accent: '#fbbf24', vol: '12' },
  { title: 'HÌNH HỌC OXYZ', sym: '⊥', bg: '#7f1d1d', accent: '#fde68a', vol: '12' },
  { title: 'ĐẠI SỐ 10', sym: '∑', bg: '#14532d', accent: '#bbf7d0', vol: '10' },
  { title: 'TÍCH PHÂN', sym: 'dx', bg: '#312e81', accent: '#c7d2fe', vol: 'II' },
  { title: 'XÁC SUẤT', sym: 'P', bg: '#7c2d12', accent: '#fed7aa', vol: '11' },
  { title: 'LƯỢNG GIÁC', sym: 'sin', bg: '#134e4a', accent: '#99f6e4', vol: '11' },
  { title: 'TỔ HỢP', sym: 'C', bg: '#581c87', accent: '#e9d5ff', vol: '10' },
  { title: 'SỐ PHỨC', sym: 'i²', bg: '#1e293b', accent: '#38bdf8', vol: 'IV' },
  { title: 'MŨ & LOGARIT', sym: 'ln', bg: '#713f12', accent: '#fef08a', vol: '11' },
  { title: 'KHẢO SÁT HÀM', sym: "f'", bg: '#831843', accent: '#fbcfe8', vol: '12' },
  { title: 'ĐẠO HÀM', sym: '∂', bg: '#0c4a6e', accent: '#bae6fd', vol: '11' },
  { title: 'KHÔNG GIAN', sym: '△', bg: '#064e3b', accent: '#a7f3d0', vol: '11' },
  { title: 'VECTƠ 10', sym: '→', bg: '#4c1d95', accent: '#ddd6fe', vol: '10' },
  { title: 'GIỚI HẠN', sym: '∞', bg: '#9a3412', accent: '#ffedd5', vol: '11' },
  { title: 'CẤP SỐ', sym: 'uₙ', bg: '#1e40af', accent: '#bfdbfe', vol: '11' },
  { title: 'NGUYÊN HÀM', sym: 'F', bg: '#881337', accent: '#fecdd3', vol: '12' },
  { title: 'THỐNG KÊ', sym: 'σ', bg: '#115e59', accent: '#ccfbf1', vol: '12' },
  { title: 'BẤT ĐẲNG THỨC', sym: '≥', bg: '#3f3f46', accent: '#fde047', vol: '★' },
  { title: 'PHƯƠNG TRÌNH', sym: 'x', bg: '#166534', accent: '#dcfce7', vol: 'I' },
  { title: 'TOÁN OLYMPIC', sym: 'π', bg: '#701a75', accent: '#f5d0fe', vol: '★' },
  { title: 'TOẠ ĐỘ OXY', sym: 'O', bg: '#0369a1', accent: '#e0f2fe', vol: '10' },
  { title: 'MẶT CẦU', sym: 'R', bg: '#92400e', accent: '#fef3c7', vol: '12' },
];

function makeMathBookSpineTexture(spec) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 384;
  const ctx = c.getContext('2d');

  // Editorial matte cloth hardcover base
  ctx.fillStyle = spec.bg;
  ctx.fillRect(0, 0, 128, 384);

  // Subtle side edge crease shading for realistic book spine depth
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, 0, 10, 384);
  ctx.fillRect(118, 0, 10, 384);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(10, 0, 6, 384);

  // Classic gold/cream decorative top & bottom spine bands
  ctx.fillStyle = spec.accent;
  ctx.fillRect(14, 24, 100, 5);
  ctx.fillRect(14, 34, 100, 2);
  ctx.fillRect(14, 348, 100, 2);
  ctx.fillRect(14, 355, 100, 5);

  // Math symbol emblem at top
  ctx.fillStyle = spec.accent;
  ctx.font = '800 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.sym, 64, 68);

  // Crisp vertical Vietnamese math book title
  ctx.save();
  ctx.translate(64, 206);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.title, 0, 0, 204);
  ctx.restore();

  // Volume tag near bottom
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(36, 314, 56, 24);
  ctx.fillStyle = spec.accent;
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(spec.vol, 64, 326);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildAllRoomInteriors({ scene, mats, registerHit }) {
  const { oakMat, darkWalnutMat, brassMat, whiteMat, mullionMat } = mats;

  const steelMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, metalness: 0.72, roughness: 0.24 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.68, roughness: 0.3 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.05 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.08 });
  const cabCreamMat = new THREE.MeshStandardMaterial({ color: 0xf5f0e6, roughness: 0.55 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.22, roughness: 0.08 });

  // Interactive animation registry: every clickable prop smoothly lerps toward its open/on state!
  const interactiveState = {
    fridgeOpen: false,
    stoveOn: false,
    ovenOpen: false,
    hoodLightOn: true,
    dishwasherOpen: false,
    dishRackOpen: false,
    faucetOn: false,
    diningLampOn: true,
    wardrobeOpen: false,
    bedsideLampOn: true,
    nightstandOpen: false,
    curtainsOpen: true,
    laptopOpen: true,
    deskLampOn: true,
    readingLampOn: true,
    globeSpinVel: 0.35,
    alchemyCabOpen: false,
    tvOn: true,
  };

  const animRefs = {
    fridgeL: null,
    fridgeR: null,
    fridgeLight: null,
    stoveRings: [],
    stoveSteam: [],
    ovenDoor: null,
    ovenLight: null,
    hoodLight: null,
    dwDoor: null,
    dwRack: null,
    dishCabL: null,
    dishCabR: null,
    faucetDrops: [],
    diningLight: null,
    wardrobeL: null,
    wardrobeR: null,
    bedsideLight: null,
    nightstandDrawer: null,
    curtainL: null,
    curtainR: null,
    laptopLid: null,
    laptopScreenMat: null,
    deskLight: null,
    readingLight: null,
    globeMesh: null,
    alchemyCabL: null,
    alchemyCabR: null,
    tvScreenMat: null,
    tvTexOn: null,
    tvTexOff: null,
    steamPuffs: [],
    spinningShowcaseItems: [],
    fusionGlow: null,
    wardTalisman: null,
    gbBeacon: null,
  };

  // Helper to attach clickable hit metadata to a mesh or group
  function markClickable(obj, meta) {
    obj.traverse((ch) => {
      if (ch.isMesh) {
        ch.userData.interact = meta;
      }
    });
    registerHit(obj);
  }

  function addPropHitBox(w, h, d, x, y, z, meta) {
    const hb = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }));
    hb.position.set(x, y, z);
    hb.userData.interact = meta;
    scene.add(hb);
    registerHit(hb);
    return hb;
  }

  // =========================================================================
  // ROOM 1: PHÒNG BẾP & BÀN ĂN (x: [-9, -3], z: [-0.5, +6.0])
  // Tủ lạnh 2 cánh, Bếp từ + Lò nướng + Hút mùi, Bồn rửa + Sóng chén, Máy rửa chén, Bàn ăn 4 ghế!
  // =========================================================================
  const kitchenGrp = new THREE.Group();
  scene.add(kitchenGrp);

  // Ceramic tiled floor covering the Kitchen zone cleanly (with polygonOffset to prevent floor z-fighting!)
  const kFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(5.84, 6.34),
    new THREE.MeshStandardMaterial({
      map: makeKitchenTileTexture(),
      roughness: 0.42,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  kFloor.rotation.x = -Math.PI / 2;
  kFloor.position.set(-6.07, 0.012, 2.75);
  kFloor.receiveShadow = true;
  kitchenGrp.add(kFloor);

  // --- 1A. TỦ LẠNH 2 CÁNH HIỆN ĐẠI (at West wall x = -8.42, z = 0.45 — strictly non-overlapping shell panels!) ---
  const fridge = new THREE.Group();
  fridge.position.set(-8.42, 0, 0.45);
  kitchenGrp.add(fridge);

  const fTop = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.08, 1.12), steelMat);
  fTop.position.set(0, 2.11, 0);
  const fBot = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.10, 1.12), steelMat);
  fBot.position.set(0, 0.05, 0);
  const fSideL = new THREE.Mesh(new THREE.BoxGeometry(0.80, 1.97, 0.07), steelMat);
  fSideL.position.set(0, 1.085, -0.525);
  const fSideR = fSideL.clone();
  fSideR.position.z = 0.525;
  const fShellBack = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.97, 0.98), steelMat);
  fShellBack.position.set(-0.35, 1.085, 0);
  fridge.add(fShellBack, fTop, fBot, fSideL, fSideR);

  // Illuminated white interior with glass shelves & real food items inside!
  const fInnerMat = new THREE.MeshStandardMaterial({ color: 0xf0f9ff, emissive: 0xe0f2fe, emissiveIntensity: 0.25 });
  const fInnerBack = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.96, 0.98), fInnerMat);
  fInnerBack.position.set(-0.29, 1.08, 0);
  fridge.add(fInnerBack);

  [0.52, 0.96, 1.40, 1.78].forEach((sy) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.025, 0.96), glassMat);
    sh.position.set(-0.01, sy, 0);
    fridge.add(sh);
  });
  // Milk carton, orange juice, apples, strawberry bowl & egg carton inside fridge!
  const milk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 0.11), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
  milk.position.set(-0.04, 1.54, -0.26);
  const juice = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.24, 10), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
  juice.position.set(-0.04, 1.54, -0.06);
  const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.11, 14), new THREE.MeshStandardMaterial({ color: 0xfbcfe8 }));
  cake.position.set(-0.02, 1.03, 0.16);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.08, 12), ceramicMat);
  bowl.position.set(-0.02, 0.58, -0.18);
  const apple1 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
  apple1.position.set(-0.04, 0.65, -0.21);
  const apple2 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshStandardMaterial({ color: 0x22c55e }));
  apple2.position.set(0.02, 0.65, -0.14);
  const vegBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.42), new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.65 }));
  vegBox.position.set(0.0, 0.24, 0.22);
  fridge.add(milk, juice, cake, bowl, apple1, apple2, vegBox);

  const fridgeLight = new THREE.PointLight(0xe0f2fe, 0, 3.2);
  fridgeLight.position.set(0.1, 1.65, 0);
  fridge.add(fridgeLight);
  animRefs.fridgeLight = fridgeLight;

  // Left & Right hinged fridge doors (hinged at z = -0.54 and z = +0.54!)
  const fridgeDoorL = new THREE.Group();
  fridgeDoorL.position.set(0.39, 1.08, -0.54);
  const fdL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.04, 0.53), steelMat);
  fdL.position.set(0, 0, 0.265);
  const fhL = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.72, 8), darkSteelMat);
  fhL.position.set(0.06, 0.12, 0.48);
  fridgeDoorL.add(fdL, fhL);

  const fridgeDoorR = new THREE.Group();
  fridgeDoorR.position.set(0.39, 1.08, 0.54);
  const fdR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.04, 0.53), steelMat);
  fdR.position.set(0, 0, -0.265);
  const fhR = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.72, 8), darkSteelMat);
  fhR.position.set(0.06, 0.12, -0.48);
  // Water dispenser accent panel on right door
  const disp = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.34, 0.20), darkSteelMat);
  disp.position.set(0.035, 0.18, -0.24);
  fridgeDoorR.add(fdR, fhR, disp);

  fridge.add(fridgeDoorL, fridgeDoorR);
  animRefs.fridgeL = fridgeDoorL;
  animRefs.fridgeR = fridgeDoorR;

  addPropHitBox(0.95, 2.15, 1.22, -8.35, 1.08, 0.45, {
    type: 'toggle',
    key: 'fridgeOpen',
    labelOn: 'Đã mở cửa tủ lạnh (đèn lạnh bật sáng)',
    labelOff: 'Đã đóng cửa tủ lạnh',
  });

  // --- 1B. HỆ TỦ BẾP CHỮ L: BẾP TỪ + LÒ NƯỚNG + HÚT MÙI + BỒN RỬA + SÓNG CHÉN + MÁY RỬA CHÉN ---
  // Main West Kitchen Counter running from z = 1.15 to z = 5.65 (length 4.50m!)
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.86, 4.46), cabCreamMat);
  counterBase.position.set(-8.46, 0.43, 3.40);
  counterBase.receiveShadow = true;
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.06, 4.52), marbleMat);
  counterTop.position.set(-8.44, 0.89, 3.40);
  counterTop.receiveShadow = true;
  kitchenGrp.add(counterBase, counterTop);

  // Subtle tile backsplash along West counter wall
  const backsplash = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.78, 4.52),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 })
  );
  backsplash.position.set(-8.87, 1.31, 3.40);
  kitchenGrp.add(backsplash);

  // -- (1) BẾP TỪ ĐÔI + NỒI CANH + LÒ NƯỚNG + MÁY HÚT MÙI (centered at z = 2.02) --
  const stoveGlass = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.025, 0.88), mullionMat);
  stoveGlass.position.set(-8.42, 0.93, 2.02);
  kitchenGrp.add(stoveGlass);

  [1.80, 2.24].forEach((bz) => {
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.014, 6, 20), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(-8.42, 0.946, bz);
    kitchenGrp.add(ring);
    animRefs.stoveRings.push(ringMat);
  });

  // Stainless cooking pot sitting on left burner with rising steam puffs when stove is ON!
  const potBody = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.135, 0.16, 16), steelMat);
  potBody.position.set(-8.42, 1.02, 1.80);
  const potLid = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 16), glassMat);
  potLid.position.set(-8.42, 1.11, 1.80);
  const potKnob = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), darkSteelMat);
  potKnob.position.set(-8.42, 1.135, 1.80);
  kitchenGrp.add(potBody, potLid, potKnob);
  for (let s = 0; s < 4; s++) {
    const sp = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 7, 7),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 })
    );
    sp.position.set(-8.42, 1.22, 1.80);
    sp.userData.phase = s * 0.25;
    kitchenGrp.add(sp);
    animRefs.stoveSteam.push(sp);
  }
  addPropHitBox(0.75, 0.42, 0.96, -8.40, 1.05, 2.02, {
    type: 'toggle',
    key: 'stoveOn',
    labelOn: 'Đã bật bếp từ nấu canh!',
    labelOff: 'Đã tắt bếp từ',
  });

  // Built-in Oven right below the Induction Stove (z = 2.02, y = 0.44)!
  const ovenCavity = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.56, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
  );
  ovenCavity.position.set(-8.24, 0.46, 2.02);
  const ovenTray = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.025, 0.62), steelMat);
  ovenTray.position.set(-8.22, 0.42, 2.02);
  const pastry = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.07, 12), new THREE.MeshStandardMaterial({ color: 0xd97706 }));
  pastry.position.set(-8.22, 0.47, 2.02);
  const ovenLight = new THREE.PointLight(0xf97316, 0, 2.2);
  ovenLight.position.set(-8.15, 0.56, 2.02);
  kitchenGrp.add(ovenCavity, ovenTray, pastry, ovenLight);
  animRefs.ovenLight = ovenLight;

  const ovenDoorPivot = new THREE.Group();
  ovenDoorPivot.position.set(-8.01, 0.16, 2.02);
  const ovenPanel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.60, 0.76), darkSteelMat);
  ovenPanel.position.set(0, 0.30, 0);
  const ovenWin = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, 0.36, 0.54),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.4 })
  );
  ovenWin.position.set(0.032, 0.32, 0);
  const ovenHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.58, 8), steelMat);
  ovenHandle.rotation.x = Math.PI / 2;
  ovenHandle.position.set(0.06, 0.54, 0);
  ovenDoorPivot.add(ovenPanel, ovenWin, ovenHandle);
  kitchenGrp.add(ovenDoorPivot);
  animRefs.ovenDoor = ovenDoorPivot;
  addPropHitBox(0.32, 0.66, 0.80, -7.98, 0.46, 2.02, {
    type: 'toggle',
    key: 'ovenOpen',
    labelOn: 'Đã mở cửa lò nướng (bánh thơm quá!)',
    labelOff: 'Đã đóng cửa lò nướng',
  });

  // Modern Stainless Range Hood (Máy Hút Mùi) above Stove!
  const hoodChimney = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.10, 0.38), steelMat);
  hoodChimney.position.set(-8.64, 2.72, 2.02);
  const hoodCanopy = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.96), steelMat);
  hoodCanopy.position.set(-8.44, 2.08, 2.02);
  const hoodLed = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.72), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
  hoodLed.position.set(-8.44, 1.98, 2.02);
  const hoodLight = new THREE.PointLight(0xfffbeb, 0.75, 4.0);
  hoodLight.position.set(-8.36, 1.92, 2.02);
  kitchenGrp.add(hoodChimney, hoodCanopy, hoodLed, hoodLight);
  animRefs.hoodLight = hoodLight;
  addPropHitBox(0.80, 0.35, 1.0, -8.44, 2.08, 2.02, {
    type: 'toggle',
    key: 'hoodLightOn',
    labelOn: 'Đã bật đèn máy hút mùi',
    labelOff: 'Đã tắt đèn máy hút mùi',
  });

  // -- (2) BỒN RỬA INOX + VÒI NƯỚC CHẢY + SÓNG CHÉN 2 TẦNG (centered at z = 3.58) --
  const sinkBasin = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.82), steelMat);
  sinkBasin.position.set(-8.44, 0.915, 3.58);
  const sinkRecess = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.03, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.25 })
  );
  sinkRecess.position.set(-8.44, 0.925, 3.58);
  // Gooseneck chrome faucet
  const faucetStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.30, 10), steelMat);
  faucetStem.position.set(-8.74, 1.06, 3.58);
  const faucetArch = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 16, Math.PI), steelMat);
  faucetArch.position.set(-8.63, 1.21, 3.58);
  kitchenGrp.add(sinkBasin, sinkRecess, faucetStem, faucetArch);

  // Sparkling animated water droplets falling from faucet when turned ON!
  for (let w = 0; w < 6; w++) {
    const drop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.018, 0.06, 6),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 })
    );
    drop.position.set(-8.52, 1.15, 3.58);
    drop.userData.phase = w / 6;
    kitchenGrp.add(drop);
    animRefs.faucetDrops.push(drop);
  }
  addPropHitBox(0.65, 0.48, 0.88, -8.46, 1.12, 3.58, {
    type: 'toggle',
    key: 'faucetOn',
    labelOn: 'Đã mở vòi nước bồn rửa!',
    labelOff: 'Đã khóa vòi nước tiết kiệm',
  });

  // SÓNG CHÉN / GIÁ ÚP CHÉN BÁT 2 TẦNG NGAY TRÊN BỒN RỬA (z = 3.58, y = 1.72..2.52)!
  const dishCabGrp = new THREE.Group();
  dishCabGrp.position.set(-8.62, 1.74, 3.58);
  kitchenGrp.add(dishCabGrp);

  const dcBoxTop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 1.18), cabCreamMat);
  dcBoxTop.position.set(0, 0.78, 0);
  const dcSideL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.755, 0.05), cabCreamMat);
  dcSideL.position.set(0, 0.3775, -0.565);
  const dcSideR = dcSideL.clone();
  dcSideR.position.z = 0.565;
  dishCabGrp.add(dcBoxTop, dcSideL, dcSideR);

  // 2 stainless steel dish-drying rack tiers (sóng chén inox 2 tầng!)
  [0.10, 0.44].forEach((ry, tierIdx) => {
    // Front & rear steel rack rails
    const railF = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.08, 6), steelMat);
    railF.rotation.x = Math.PI / 2;
    railF.position.set(0.14, ry, 0);
    const railB = railF.clone();
    railB.position.x = -0.14;
    dishCabGrp.add(railF, railB);
    // Cross divider wires + neatly racked ceramic plates (bottom tier) & bowls/mugs (top tier)!
    for (let k = -4; k <= 4; k++) {
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.30, 5), steelMat);
      wire.rotation.z = Math.PI / 2;
      wire.position.set(0, ry, k * 0.11);
      dishCabGrp.add(wire);
      if (tierIdx === 0) {
        // Upright ceramic dinner plates standing neatly in the dish rack!
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.016, 16), ceramicMat);
        plate.rotation.x = Math.PI / 2;
        plate.position.set(0, ry + 0.13, k * 0.11 + 0.045);
        dishCabGrp.add(plate);
      } else if (k % 2 === 0) {
        // Bowls & cups neatly arranged on upper drying tier!
        const bowlU = new THREE.Mesh(
          new THREE.CylinderGeometry(0.085, 0.055, 0.08, 12),
          k === 0 ? new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25 }) : ceramicMat
        );
        bowlU.position.set(0, ry + 0.055, k * 0.11);
        dishCabGrp.add(bowlU);
      }
    }
  });

  // Hinged glass-framed cabinet doors protecting the Dish Rack (click to swing open & inspect sóng chén!)
  const dishCabL = new THREE.Group();
  dishCabL.position.set(0.24, 0.40, -0.57);
  const dcLeafL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.78, 0.56), cabCreamMat);
  dcLeafL.position.set(0, 0, 0.28);
  const dcGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.56, 0.38), glassMat);
  dcGlassL.position.set(0.025, 0, 0.28);
  const dcKnobL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), brassMat);
  dcKnobL.position.set(0.045, -0.22, 0.50);
  dishCabL.add(dcLeafL, dcGlassL, dcKnobL);

  const dishCabR = new THREE.Group();
  dishCabR.position.set(0.24, 0.40, 0.57);
  const dcLeafR = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.78, 0.56), cabCreamMat);
  dcLeafR.position.set(0, 0, -0.28);
  const dcGlassR = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.56, 0.38), glassMat);
  dcGlassR.position.set(0.025, 0, -0.28);
  const dcKnobR = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), brassMat);
  dcKnobR.position.set(0.045, -0.22, -0.50);
  dishCabR.add(dcLeafR, dcGlassR, dcKnobR);

  dishCabGrp.add(dishCabL, dishCabR);
  animRefs.dishCabL = dishCabL;
  animRefs.dishCabR = dishCabR;
  addPropHitBox(0.56, 0.86, 1.24, -8.56, 2.14, 3.58, {
    type: 'toggle',
    key: 'dishRackOpen',
    labelOn: 'Đã mở tủ sóng chén 2 tầng',
    labelOff: 'Đã đóng tủ sóng chén',
  });

  // -- (3) MÁY RỬA CHÉN ÂM TỦ CÓ KHAY TRƯỢT RA NGOÀI (right next to sink at z = 4.65)! --
  const dwCavity = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.68, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.35 })
  );
  dwCavity.position.set(-8.26, 0.44, 4.65);
  kitchenGrp.add(dwCavity);

  // Sliding dishwasher basket loaded with sparkling ceramic plates & cups!
  const dwRack = new THREE.Group();
  dwRack.position.set(-8.24, 0.34, 4.65);
  const dwFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.62), steelMat);
  dwRack.add(dwFrame);
  for (let p = -2; p <= 2; p++) {
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.018, 14), ceramicMat);
    pl.rotation.x = Math.PI / 2;
    pl.position.set(-0.04, 0.13, p * 0.11);
    dwRack.add(pl);
  }
  kitchenGrp.add(dwRack);
  animRefs.dwRack = dwRack;

  const dwDoorPivot = new THREE.Group();
  dwDoorPivot.position.set(-8.01, 0.09, 4.65);
  const dwPanel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.74, 0.76), steelMat);
  dwPanel.position.set(0, 0.37, 0);
  const dwCtrlStrip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.11, 0.72), darkSteelMat);
  dwCtrlStrip.position.set(0.032, 0.66, 0);
  const dwLed = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.035, 0.14), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  dwLed.position.set(0.043, 0.66, 0);
  const dwHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.44, 8), darkSteelMat);
  dwHandle.rotation.x = Math.PI / 2;
  dwHandle.position.set(0.055, 0.56, 0);
  dwDoorPivot.add(dwPanel, dwCtrlStrip, dwLed, dwHandle);
  kitchenGrp.add(dwDoorPivot);
  animRefs.dwDoor = dwDoorPivot;
  addPropHitBox(0.35, 0.78, 0.82, -7.96, 0.46, 4.65, {
    type: 'toggle',
    key: 'dishwasherOpen',
    labelOn: 'Đã mở máy rửa chén & kéo khay bát đĩa!',
    labelOff: 'Đã đẩy khay & đóng máy rửa chén',
  });

  // --- 1C. BÀN ĂN GIA ĐÌNH 4 GHẾ + ĐÈN THẢ BÀN ĂN (at x = -5.45, z = 3.25) ---
  const diningGrp = new THREE.Group();
  diningGrp.position.set(-5.45, 0, 3.25);
  kitchenGrp.add(diningGrp);

  const dTop = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.07, 1.98), oakMat);
  dTop.position.y = 0.76;
  dTop.castShadow = true;
  dTop.receiveShadow = true;
  diningGrp.add(dTop);
  [
    [-0.58, 0.38, -0.84],
    [0.58, 0.38, -0.84],
    [-0.58, 0.38, 0.84],
    [0.58, 0.38, 0.84],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.026, 0.76, 8), darkWalnutMat);
    leg.position.set(lx, ly, lz);
    diningGrp.add(leg);
  });

  // 4 Dining Chairs + Place Settings + Fruit Bowl Centerpiece!
  [
    [-0.86, -0.45, Math.PI / 2],
    [-0.86, 0.45, Math.PI / 2],
    [0.86, -0.45, -Math.PI / 2],
    [0.86, 0.45, -Math.PI / 2],
  ].forEach(([cx, cz, ry]) => {
    const ch = new THREE.Group();
    ch.position.set(cx, 0, cz);
    ch.rotation.y = ry;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.055, 0.46), oakMat);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.05), oakMat);
    back.position.set(0, 0.71, -0.205);
    [
      [-0.19, 0.23, -0.19],
      [0.19, 0.23, -0.19],
      [-0.19, 0.23, 0.19],
      [0.19, 0.23, 0.19],
    ].forEach(([lx, ly, lz]) => {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.46, 6), darkWalnutMat);
      l.position.set(lx, ly, lz);
      ch.add(l);
    });
    ch.add(seat, back);
    diningGrp.add(ch);

    // Ceramic dinner plate & cup at each seat
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.02, 16), ceramicMat);
    pl.position.set(cx * 0.46, 0.805, cz);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.08, 10), glassMat);
    cup.position.set(cx * 0.46, 0.835, cz + 0.18);
    diningGrp.add(pl, cup);
  });

  // Fruit basket centerpiece on dining table
  const fBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.11, 0.09, 16), brassMat);
  fBowl.position.set(0, 0.84, 0);
  diningGrp.add(fBowl);
  [
    [-0.06, 0.90, 0.03, 0xef4444],
    [0.06, 0.90, -0.02, 0xf59e0b],
    [0.0, 0.93, -0.05, 0x22c55e],
    [0.02, 0.90, 0.07, 0xfacc15],
  ].forEach(([fx, fy, fz, col]) => {
    const fr = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), new THREE.MeshStandardMaterial({ color: col }));
    fr.position.set(fx, fy, fz);
    diningGrp.add(fr);
  });

  // Warm Hanging Pendant Lamp above Dining Table (clickable!)
  const pendCord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.25, 6), darkSteelMat);
  pendCord.position.set(0, 2.86, 0);
  const pendShade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 20, 1, true), brassMat);
  pendShade.position.set(0, 2.22, 0);
  const pendBulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  pendBulb.position.set(0, 2.16, 0);
  const diningLight = new THREE.PointLight(0xffedd5, 1.05, 7.5);
  diningLight.position.set(0, 2.08, 0);
  diningGrp.add(pendCord, pendShade, pendBulb, diningLight);
  animRefs.diningLight = diningLight;
  addPropHitBox(0.66, 0.42, 0.66, -5.45, 2.22, 3.25, {
    type: 'toggle',
    key: 'diningLampOn',
    labelOn: 'Đã bật đèn thả bàn ăn ấm áp',
    labelOff: 'Đã tắt đèn bàn ăn',
  });

  // =========================================================================
  // ROOM 2: PHÒNG NGỦ (x: [-9, -3], z: [-7.0, -0.5])
  // Giường đôi, Tủ quần áo 2 cánh mở ra, Tủ đầu giường + Đèn ngủ, Rèm cửa sổ kéo!
  // =========================================================================
  const bedRoom = new THREE.Group();
  scene.add(bedRoom);

  // Cozy Wide Modern Double Bed (centered at x = -6.35, z = -4.65 facing East/Center!)
  const bedGrp = new THREE.Group();
  bedGrp.position.set(-6.55, 0, -4.65);
  bedRoom.add(bedGrp);

  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.28, 2.25), oakMat);
  bedFrame.position.set(0, 0.20, 0);
  bedFrame.castShadow = true;
  const headboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 1.12, 2.32),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 })
  );
  headboard.position.set(-1.05, 0.62, 0);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.24, 2.12), whiteMat);
  mattress.position.set(0.02, 0.44, 0);
  const duvet = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.27, 2.16),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.82 })
  );
  duvet.position.set(0.32, 0.45, 0);
  const throwBlanket = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.29, 2.18),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.8 })
  );
  throwBlanket.position.set(0.80, 0.455, 0);
  bedGrp.add(bedFrame, headboard, mattress, duvet, throwBlanket);

  [-0.56, 0.56].forEach((pz) => {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.72), whiteMat);
    pil.position.set(-0.68, 0.62, pz);
    pil.rotation.z = -0.22;
    bedGrp.add(pil);
  });
  addPropHitBox(2.2, 0.9, 2.3, -6.55, 0.5, -4.65, {
    type: 'toast',
    message: 'Chiếc giường êm ái nhìn thẳng ra bầu trời mây — nơi nghỉ ngơi tuyệt vời sau giờ học Toán!',
  });

  // Nightstand + Sliding Drawer + Interactive Warm Bedside Lamp (x = -7.35, z = -2.95)
  const nsGrp = new THREE.Group();
  nsGrp.position.set(-7.35, 0, -2.95);
  const nsBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 0.58), oakMat);
  nsBody.position.y = 0.27;
  const nsDrawer = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.52), cabCreamMat);
  nsDrawer.position.set(0.04, 0.36, 0);
  const nsKnob = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), brassMat);
  nsKnob.position.set(0.28, 0, 0);
  nsDrawer.add(nsKnob);
  nsGrp.add(nsBody, nsDrawer);
  animRefs.nightstandDrawer = nsDrawer;

  const bLampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.16, 12), brassMat);
  bLampBase.position.set(0, 0.62, 0);
  const bLampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.16, 0.22, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfde68a, emissiveIntensity: 0.55, side: THREE.DoubleSide })
  );
  bLampShade.position.set(0, 0.80, 0);
  const bedsideLight = new THREE.PointLight(0xfde68a, 0.95, 5.5);
  bedsideLight.position.set(0, 0.88, 0);
  nsGrp.add(bLampBase, bLampShade, bedsideLight);
  bedRoom.add(nsGrp);
  animRefs.bedsideLight = bedsideLight;

  addPropHitBox(0.45, 0.45, 0.45, -7.35, 0.78, -2.95, {
    type: 'toggle',
    key: 'bedsideLampOn',
    labelOn: 'Đã bật đèn ngủ vàng dịu',
    labelOff: 'Đã tắt đèn ngủ',
  });
  addPropHitBox(0.62, 0.52, 0.62, -7.35, 0.27, -2.95, {
    type: 'toggle',
    key: 'nightstandOpen',
    labelOn: 'Đã kéo ngăn kéo đầu giường',
    labelOff: 'Đã đóng ngăn kéo đầu giường',
  });

  // TỦ QUẦN ÁO 2 CÁNH MỞ RA (South wall of Bedroom at x = -5.65, z = -1.08, facing North into Bedroom!)
  const wardGrp = new THREE.Group();
  wardGrp.position.set(-5.75, 0, -1.08);
  bedRoom.add(wardGrp);

  const wTop = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.08, 0.74), darkWalnutMat);
  wTop.position.set(0, 2.28, 0);
  const wBot = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.08, 0.74), darkWalnutMat);
  wBot.position.set(0, 0.04, 0);
  const wSideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.16, 0.74), darkWalnutMat);
  wSideL.position.set(-0.84, 1.16, 0);
  const wSideR = wSideL.clone();
  wSideR.position.x = 0.84;
  const wBack = new THREE.Mesh(new THREE.BoxGeometry(1.60, 2.16, 0.08), darkWalnutMat);
  wBack.position.set(0, 1.16, 0.33);
  // Hanging clothes rod + colorful shirts & jackets inside wardrobe!
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.62, 8), steelMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 1.94, 0.05);
  wardGrp.add(wBack, wTop, wBot, wSideL, wSideR, rod);

  [0x38bdf8, 0xf472b6, 0xfbbf24, 0x34d399, 0x818cf8, 0xfb7185].forEach((col, ci) => {
    const shirt = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.76, 0.42),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.75 })
    );
    shirt.position.set(-0.56 + ci * 0.22, 1.50, 0.05);
    wardGrp.add(shirt);
  });

  // Left & Right hinged Wardrobe doors (facing North z = -0.36!)
  const wDoorL = new THREE.Group();
  wDoorL.position.set(-0.84, 1.16, -0.36);
  const wdL = new THREE.Mesh(new THREE.BoxGeometry(0.83, 2.20, 0.05), oakMat);
  wdL.position.set(0.415, 0, 0);
  const whL = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 8), brassMat);
  whL.position.set(0.75, 0, -0.05);
  wDoorL.add(wdL, whL);

  const wDoorR = new THREE.Group();
  wDoorR.position.set(0.84, 1.16, -0.36);
  const wdR = new THREE.Mesh(new THREE.BoxGeometry(0.83, 2.20, 0.05), oakMat);
  wdR.position.set(-0.415, 0, 0);
  const whR = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 8), brassMat);
  whR.position.set(-0.75, 0, -0.05);
  wDoorR.add(wdR, whR);
  wardGrp.add(wDoorL, wDoorR);
  animRefs.wardrobeL = wDoorL;
  animRefs.wardrobeR = wDoorR;

  addPropHitBox(1.85, 2.35, 0.88, -5.75, 1.16, -1.08, {
    type: 'toggle',
    key: 'wardrobeOpen',
    labelOn: 'Đã mở tủ quần áo 2 cánh',
    labelOff: 'Đã đóng tủ quần áo',
  });

  // Interactive Bedroom Window Curtains along North window (x = -6.0, z = -6.78)
  const curtRod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.65, 8), brassMat);
  curtRod.rotation.z = Math.PI / 2;
  curtRod.position.set(-6.0, 3.06, -6.76);
  const curtMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.9, side: THREE.DoubleSide });
  const curtainL = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.48, 0.06), curtMat);
  curtainL.position.set(-7.35, 1.80, -6.75);
  const curtainR = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.48, 0.06), curtMat);
  curtainR.position.set(-4.65, 1.80, -6.75);
  bedRoom.add(curtRod, curtainL, curtainR);
  animRefs.curtainL = curtainL;
  animRefs.curtainR = curtainR;
  addPropHitBox(3.6, 2.5, 0.35, -6.0, 1.82, -6.72, {
    type: 'toggle',
    key: 'curtainsOpen',
    labelOn: 'Đã kéo rèm đón nắng mây!',
    labelOff: 'Đã kéo rèm nghỉ ngơi',
  });

  // =========================================================================
  // ROOM 3: PHÒNG LÀM VIỆC / STUDY ROOM (x: [-3, +3], z: [-7.0, -2.0])
  // Bàn học + Laptop đóng mở + Đèn bàn + Đồng hồ tập trung 3D sống!
  // =========================================================================
  const studyGrp = new THREE.Group();
  studyGrp.position.set(0, 0, -5.85);
  scene.add(studyGrp);

  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.08, 0.96), oakMat);
  deskTop.position.set(0, 0.78, 0);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  studyGrp.add(deskTop);
  [
    [-1.16, 0.39, -0.38],
    [1.16, 0.39, -0.38],
    [-1.16, 0.39, 0.38],
    [1.16, 0.39, 0.38],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.78, 8), mullionMat);
    leg.position.set(lx, ly, lz);
    studyGrp.add(leg);
  });

  // Ergonomic Study Chair
  const chairGrp = new THREE.Group();
  chairGrp.position.set(0, 0, 0.72);
  const chSeat = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.07, 0.50), whiteMat);
  chSeat.position.y = 0.46;
  const chBack = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.46, 0.06), whiteMat);
  chBack.position.set(0, 0.72, 0.23);
  const chStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.44, 8), mullionMat);
  chStem.position.y = 0.22;
  const chFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.04, 12), mullionMat);
  chFoot.position.y = 0.02;
  chairGrp.add(chSeat, chBack, chStem, chFoot);
  studyGrp.add(chairGrp);

  // Interactive 3D Modern Laptop on left side of study desk!
  const laptopGrp = new THREE.Group();
  laptopGrp.position.set(-0.52, 0.83, 0.02);
  laptopGrp.rotation.y = 0.16;
  const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.022, 0.32), steelMat);
  const lapLidPivot = new THREE.Group();
  lapLidPivot.position.set(0, 0.012, -0.155);
  const lapLid = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.30, 0.018), steelMat);
  lapLid.position.set(0, 0.15, 0);
  const lapScreenMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const lapScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), lapScreenMat);
  lapScreen.position.set(0, 0.15, 0.011);
  lapLidPivot.add(lapLid, lapScreen);
  laptopGrp.add(lapBase, lapLidPivot);
  studyGrp.add(laptopGrp);
  animRefs.laptopLid = lapLidPivot;
  animRefs.laptopScreenMat = lapScreenMat;
  addPropHitBox(0.54, 0.36, 0.42, -0.52, 0.98, -5.83, {
    type: 'toggle',
    key: 'laptopOpen',
    labelOn: 'Đã mở Laptop học tập',
    labelOff: 'Đã gập Laptop lại',
  });

  // Interactive Architect Desk Lamp on far-left of study desk!
  const dlBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 0.03, 12), darkSteelMat);
  dlBase.position.set(-1.02, 0.835, -0.22);
  const dlArm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.44, 6), brassMat);
  dlArm1.position.set(-1.02, 1.04, -0.22);
  dlArm1.rotation.z = -0.22;
  const dlHead = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.14, 14), darkSteelMat);
  dlHead.position.set(-0.92, 1.24, -0.18);
  dlHead.rotation.z = -0.65;
  const deskLight = new THREE.PointLight(0xfef3c7, 0.95, 4.2);
  deskLight.position.set(-0.84, 1.18, -0.12);
  studyGrp.add(dlBase, dlArm1, dlHead, deskLight);
  animRefs.deskLight = deskLight;
  addPropHitBox(0.32, 0.54, 0.32, -1.0, 1.08, -6.05, {
    type: 'toggle',
    key: 'deskLampOn',
    labelOn: 'Đã bật đèn bàn học',
    labelOff: 'Đã tắt đèn bàn học',
  });

  // Steaming ceramic coffee mug
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.048, 0.11, 12),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })
  );
  mug.position.set(0.95, 0.875, 0.12);
  studyGrp.add(mug);
  for (let s = 0; s < 3; s++) {
    const sp = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 7, 7),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 })
    );
    sp.position.set(0.95, 0.96, 0.12);
    sp.userData.phase = s * 0.33;
    studyGrp.add(sp);
    animRefs.steamPuffs.push(sp);
  }

  // LIVE 3D DIGITAL STUDY FOCUS CLOCK (CanvasTexture ticks live every second!)
  const clockCanvas = document.createElement('canvas');
  clockCanvas.width = 320;
  clockCanvas.height = 140;
  const clockCtx = clockCanvas.getContext('2d');
  const clockTex = new THREE.CanvasTexture(clockCanvas);
  clockTex.colorSpace = THREE.SRGBColorSpace;

  const clockBody = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.10), mullionMat);
  clockBody.position.set(0.44, 0.93, -0.18);
  clockBody.rotation.y = -0.16;
  const clockScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.18), new THREE.MeshBasicMaterial({ map: clockTex }));
  clockScreen.position.set(0, 0, 0.052);
  clockBody.add(clockScreen);
  studyGrp.add(clockBody);

  addPropHitBox(0.95, 0.55, 0.72, 0.44, 0.96, -5.92, {
    type: 'station',
    stationId: 'study',
  });

  // =========================================================================
  // ROOM 4: THƯ PHÒNG & TỦ THÀNH TÍCH (x: [+3, +9], z: [-7.0, -0.5])
  // Kệ sách cao sát trần, Bàn đọc sách + Quả địa cầu xoay, Tủ Kính Thành Tích 3D!
  // =========================================================================
  const libGrp = new THREE.Group();
  scene.add(libGrp);

  // Illuminated Trophy & Rare Plant Glass Showcase (East wall of Library: x = 8.48, z = -3.85!)
  const showcaseGrp = new THREE.Group();
  showcaseGrp.position.set(8.48, 0, -3.85);
  showcaseGrp.rotation.y = Math.PI; // Faces West into Library!
  libGrp.add(showcaseGrp);

  const cabTop = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.09, 2.74), darkWalnutMat);
  cabTop.position.set(0.02, 2.52, 0);
  const cabBase = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.44, 2.74), darkWalnutMat);
  cabBase.position.set(0.02, 0.22, 0);
  const cabSideL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.035, 0.08), darkWalnutMat);
  cabSideL.position.set(0.02, 1.4575, -1.33);
  const cabSideR = cabSideL.clone();
  cabSideR.position.z = 1.33;
  const cabBack = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.035, 2.58), darkWalnutMat);
  cabBack.position.set(-0.27, 1.4575, 0);
  showcaseGrp.add(cabBack, cabTop, cabBase, cabSideL, cabSideR);

  [0.48, 1.16, 1.84].forEach((sy) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 2.60), oakMat);
    shelf.position.set(0.02, sy, 0);
    const ledStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.025, 2.52),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    ledStrip.position.set(-0.20, sy + 0.62, 0);
    showcaseGrp.add(shelf, ledStrip);
  });
  const cabGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.58, 2.02), glassMat);
  cabGlass.rotation.y = Math.PI / 2;
  cabGlass.position.set(0.35, 1.48, 0);
  showcaseGrp.add(cabGlass);

  const showcaseLed = new THREE.PointLight(0xfef08a, 0.9, 6.0);
  showcaseLed.position.set(7.65, 1.95, -3.85);
  libGrp.add(showcaseLed);

  const showcaseItemsGrp = new THREE.Group();
  showcaseGrp.add(showcaseItemsGrp);
  addPropHitBox(1.1, 2.6, 2.85, 8.38, 1.3, -3.85, { type: 'station', stationId: 'showcase' });

  // Tall Floor-to-Ceiling Library Bookshelf on South wall of Library (x = 5.95, z = -0.95)!
  const bsGrp = new THREE.Group();
  bsGrp.position.set(5.95, 0, -0.95);
  libGrp.add(bsGrp);
  const bsSideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.68, 0.46), darkWalnutMat);
  bsSideL.position.set(-1.19, 1.34, 0);
  const bsSideR = bsSideL.clone();
  bsSideR.position.x = 1.19;
  const bsBack = new THREE.Mesh(new THREE.BoxGeometry(2.30, 2.62, 0.08), darkWalnutMat);
  bsBack.position.set(0, 1.34, 0.20);
  bsGrp.add(bsBack, bsSideL, bsSideR);

  const bookPagesMat = new THREE.MeshStandardMaterial({ color: 0xf5f0e1, roughness: 0.85 });
  const mathBookMatSets = MATH_BOOK_SPINES.map((spec) => {
    const coverMat = new THREE.MeshStandardMaterial({ color: spec.bg, roughness: 0.68 });
    const spineMat = new THREE.MeshStandardMaterial({ map: makeMathBookSpineTexture(spec), roughness: 0.52 });
    // BoxGeometry faces: 0:+X, 1:-X, 2:+Y (top pages), 3:-Y, 4:+Z (back), 5:-Z (front spine facing Library!)
    return [coverMat, coverMat, bookPagesMat, coverMat, coverMat, spineMat];
  });
  [0.12, 0.62, 1.12, 1.62, 2.12, 2.64].forEach((sy, sIdx) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.05, 0.44), oakMat);
    sh.position.set(0, sy, 0);
    bsGrp.add(sh);
    if (sIdx < 5) {
      for (let b = 0; b < 11; b++) {
        const bh = 0.30 + ((b * 7 + sIdx * 3) % 4) * 0.038;
        const bw = 0.145 + (b % 2) * 0.032;
        const matSet = mathBookMatSets[(b + sIdx * 5) % mathBookMatSets.length];
        const bk = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.28), matSet);
        bk.position.set(-0.98 + b * 0.195, sy + 0.025 + bh / 2, 0.02);
        bsGrp.add(bk);
      }
    }
  });

  // Reading Table + Interactive Spinning Globe + Reading Lamp (x = 5.65, z = -4.25)!
  const rTable = new THREE.Group();
  rTable.position.set(5.65, 0, -4.25);
  libGrp.add(rTable);
  const rtTop = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.07, 0.95), oakMat);
  rtTop.position.y = 0.76;
  rTable.add(rtTop);
  [
    [-0.68, 0.38, -0.38],
    [0.68, 0.38, -0.38],
    [-0.68, 0.38, 0.38],
    [0.68, 0.38, 0.38],
  ].forEach(([lx, ly, lz]) => {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.024, 0.76, 8), darkWalnutMat);
    l.position.set(lx, ly, lz);
    rTable.add(l);
  });

  // Interactive Spinning Brass Globe!
  const globeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 12), brassMat);
  globeBase.position.set(-0.42, 0.82, -0.12);
  const globeArm = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.014, 6, 18, Math.PI), brassMat);
  globeArm.rotation.z = -Math.PI / 2;
  globeArm.position.set(-0.42, 1.04, -0.12);
  const globeSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
  );
  globeSphere.position.set(-0.42, 1.04, -0.12);
  // Continents accent bands on globe
  const contRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.151, 0.018, 5, 14),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 })
  );
  contRing.rotation.x = 0.65;
  globeSphere.add(contRing);
  rTable.add(globeBase, globeArm, globeSphere);
  animRefs.globeMesh = globeSphere;
  addPropHitBox(0.42, 0.48, 0.42, 5.23, 1.02, -4.37, {
    type: 'spin_globe',
  });

  // Reading Lamp on right side of Reading Table (clickable!)
  const rlBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.04, 12), brassMat);
  rlBase.position.set(0.48, 0.815, -0.16);
  const rlStem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.34, 8), brassMat);
  rlStem.position.set(0.48, 0.99, -0.16);
  const rlShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.16, 16),
    new THREE.MeshStandardMaterial({ color: 0x059669, emissive: 0x047857, emissiveIntensity: 0.35 })
  );
  rlShade.position.set(0.48, 1.18, -0.16);
  const readingLight = new THREE.PointLight(0xfef3c7, 0.85, 5.0);
  readingLight.position.set(0.48, 1.12, -0.16);
  rTable.add(rlBase, rlStem, rlShade, readingLight);
  animRefs.readingLight = readingLight;
  addPropHitBox(0.36, 0.48, 0.36, 6.13, 1.02, -4.41, {
    type: 'toggle',
    key: 'readingLampOn',
    labelOn: 'Đã bật đèn đọc sách Thư phòng',
    labelOff: 'Đã tắt đèn đọc sách',
  });

  // =========================================================================
  // ROOM 5: PHÒNG PHA CHẾ & CHỨC NĂNG GAME (x: [+3, +9], z: [-0.5, +6.0])
  // Bàn Pha Chế Trung Tâm + Tủ Dụng Cụ 2 Cánh Mở + Kệ Hạt Giống Phát Sáng!
  // =========================================================================
  const craftRoom = new THREE.Group();
  scene.add(craftRoom);

  const craftBench = new THREE.Group();
  craftBench.position.set(6.05, 0, 2.75);
  craftRoom.add(craftBench);

  const cbTop = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.09, 2.55), oakMat);
  cbTop.position.y = 0.88;
  cbTop.castShadow = true;
  const cbBody = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.84, 2.38), darkWalnutMat);
  cbBody.position.y = 0.42;
  craftBench.add(cbTop, cbBody);

  // Glowing Miracle Water Flask + Seed Fusion Mortar + Golden Ward Talisman on Alchemy Bench!
  const potionOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 14, 12),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.78,
      transparent: true,
      opacity: 0.88,
      roughness: 0.12,
    })
  );
  potionOrb.position.set(0, 1.08, -0.68);
  const potionNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.058, 0.14, 10), whiteMat);
  potionNeck.position.set(0, 1.25, -0.68);

  const fusionBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.16, 0.18, 16),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.62 })
  );
  fusionBowl.position.set(0, 1.02, 0);
  const fusionGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.7 })
  );
  fusionGlow.position.set(0, 1.11, 0);
  animRefs.fusionGlow = fusionGlow;

  const wardTalisman = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.15, 0),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.72, metalness: 0.82, roughness: 0.18 })
  );
  wardTalisman.position.set(0, 1.18, 0.68);
  animRefs.wardTalisman = wardTalisman;
  craftBench.add(potionOrb, potionNeck, fusionBowl, fusionGlow, wardTalisman);

  const craftLight = new THREE.PointLight(0x6ee7b7, 0.95, 7.2);
  craftLight.position.set(6.05, 1.95, 2.75);
  craftRoom.add(craftLight);
  addPropHitBox(1.58, 1.45, 2.68, 6.05, 0.92, 2.75, { type: 'station', stationId: 'craft' });

  // Interactive Reagent & Seed Storage Cabinet on East wall of Alchemy Room (x = 8.48, z = 2.75)!
  const alCab = new THREE.Group();
  alCab.position.set(8.48, 0, 2.75);
  craftRoom.add(alCab);
  const acTop = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.07, 1.65), darkWalnutMat);
  acTop.position.set(0, 2.12, 0);
  const acBot = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.07, 1.65), darkWalnutMat);
  acBot.position.set(0, 0.035, 0);
  const acBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.015, 1.61), darkWalnutMat);
  acBack.position.set(0.30, 1.0775, 0);
  alCab.add(acBack, acTop, acBot);

  [0.65, 1.20, 1.72].forEach((sy, rowIdx) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 1.56), oakMat);
    sh.position.set(0.02, sy, 0);
    alCab.add(sh);
    [0x22c55e, 0x38bdf8, 0xa855f7, 0xf59e0b, 0xec4899].forEach((col, ji) => {
      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.18, 10),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.32, transparent: true, opacity: 0.85 })
      );
      jar.position.set(0.04, sy + 0.11, -0.56 + ji * 0.28 + (rowIdx % 2) * 0.04);
      alCab.add(jar);
    });
  });

  const acDoorL = new THREE.Group();
  acDoorL.position.set(-0.32, 1.075, -0.80);
  const acLeafL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.04, 0.78), oakMat);
  acLeafL.position.set(0, 0, 0.39);
  const acGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 1.55, 0.56), glassMat);
  acGlassL.position.set(-0.026, 0.06, 0.39);
  acDoorL.add(acLeafL, acGlassL);

  const acDoorR = new THREE.Group();
  acDoorR.position.set(-0.32, 1.075, 0.80);
  const acLeafR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.04, 0.78), oakMat);
  acLeafR.position.set(0, 0, -0.39);
  const acGlassR = new THREE.Mesh(new THREE.BoxGeometry(0.012, 1.55, 0.56), glassMat);
  acGlassR.position.set(-0.026, 0.06, -0.39);
  acDoorR.add(acLeafR, acGlassR);
  alCab.add(acDoorL, acDoorR);
  animRefs.alchemyCabL = acDoorL;
  animRefs.alchemyCabR = acDoorR;
  addPropHitBox(0.76, 2.15, 1.72, 8.42, 1.08, 2.75, {
    type: 'toggle',
    key: 'alchemyCabOpen',
    labelOn: 'Đã mở tủ dụng cụ pha chế',
    labelOff: 'Đã đóng tủ dụng cụ pha chế',
  });

  // =========================================================================
  // ROOM 6: PHÒNG KHÁCH & SẢNH TRUNG TÂM (x: [-3, +3], z: [-2.0, +6.0])
  // Sofa êm, Bàn trà + Sổ Lưu Bút, Smart TV tương tác!
  // =========================================================================
  const livingGrp = new THREE.Group();
  scene.add(livingGrp);

  // Center Coffee Table & Open Leather Guestbook (at x = 0.0, z = 2.05)
  const loungeGrp = new THREE.Group();
  loungeGrp.position.set(0, 0, 2.05);
  livingGrp.add(loungeGrp);

  const coffeeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.74, 0.065, 28), oakMat);
  coffeeTop.position.y = 0.46;
  coffeeTop.castShadow = true;
  coffeeTop.receiveShadow = true;
  loungeGrp.add(coffeeTop);
  for (let l = 0; l < 3; l++) {
    const a = (l / 3) * Math.PI * 2 + 0.4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.025, 0.45, 8), darkWalnutMat);
    leg.position.set(Math.cos(a) * 0.48, 0.225, Math.sin(a) * 0.48);
    loungeGrp.add(leg);
  }

  const bookCover = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.03, 0.38),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.58 })
  );
  bookCover.position.set(0, 0.505, 0);
  const pageL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.028, 0.34), whiteMat);
  pageL.position.set(-0.135, 0.525, 0);
  pageL.rotation.z = 0.04;
  const pageR = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.028, 0.34), whiteMat);
  pageR.position.set(0.135, 0.525, 0);
  pageR.rotation.z = -0.04;
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.008, 0.28, 6), brassMat);
  pen.rotation.z = Math.PI / 2;
  pen.rotation.y = 0.35;
  pen.position.set(0.18, 0.555, 0.06);
  const gbBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.07, 0),
    new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.85 })
  );
  gbBeacon.position.set(0, 0.78, 0);
  loungeGrp.add(bookCover, pageL, pageR, pen, gbBeacon);
  animRefs.gbBeacon = gbBeacon;
  addPropHitBox(1.55, 0.92, 1.55, 0, 0.48, 2.05, { type: 'station', stationId: 'guestbook' });

  // Modern Plush Sofa in South-Center Living Room (at x = 0.0, z = 4.25 facing North toward Coffee Table!)
  const sofaGrp = new THREE.Group();
  sofaGrp.position.set(0, 0, 4.35);
  const sofaMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
  const sBase = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.32, 0.86), sofaMat);
  sBase.position.y = 0.24;
  const sBack = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.58, 0.22), sofaMat);
  sBack.position.set(0, 0.62, 0.33);
  const sArmL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 0.88), sofaMat);
  sArmL.position.set(-1.08, 0.42, 0);
  const sArmR = sArmL.clone();
  sArmR.position.x = 1.08;
  const sCush = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.14, 0.66), cushionMat);
  sCush.position.set(0, 0.44, -0.06);
  const pil1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.14), new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.85 }));
  pil1.position.set(-0.72, 0.62, 0.16);
  pil1.rotation.z = 0.16;
  const pil2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.14), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.85 }));
  pil2.position.set(0.72, 0.62, 0.16);
  pil2.rotation.z = -0.16;
  sofaGrp.add(sBase, sBack, sArmL, sArmR, sCush, pil1, pil2);
  livingGrp.add(sofaGrp);

  // Interactive Wall-Mounted Smart TV on Living Room East Wall (x = 2.86, z = 4.05 facing West!)
  const tvTexOn = makeTvScreenTexture(true);
  const tvTexOff = makeTvScreenTexture(false);
  const tvScreenMat = new THREE.MeshBasicMaterial({ map: tvTexOn });
  const tvGrp = new THREE.Group();
  tvGrp.position.set(2.825, 1.56, 3.85);
  tvGrp.rotation.y = -Math.PI / 2;
  const tvBezel = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.98, 0.06), mullionMat);
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.90), tvScreenMat);
  tvScreen.position.z = 0.036;
  tvGrp.add(tvBezel, tvScreen);
  livingGrp.add(tvGrp);
  animRefs.tvScreenMat = tvScreenMat;
  animRefs.tvTexOn = tvTexOn;
  animRefs.tvTexOff = tvTexOff;
  addPropHitBox(0.24, 1.05, 1.78, 2.82, 1.56, 3.85, {
    type: 'toggle',
    key: 'tvOn',
    labelOn: 'Đã bật Smart TV phòng khách',
    labelOff: 'Đã tắt Smart TV',
  });

  // =========================================================================
  // LIVE SHOWCASE 3D REBUILDER (RARE PLANTS, KHO GAME CUPS, EXAM 9-10 MEDALS)
  // =========================================================================
  function rebuildShowcase3D(showcaseData) {
    while (showcaseItemsGrp.children.length) showcaseItemsGrp.remove(showcaseItemsGrp.children[0]);
    animRefs.spinningShowcaseItems.length = 0;

    const rarePlants = Array.isArray(showcaseData?.rarePlants) ? showcaseData.rarePlants.slice(0, 5) : [];
    const trophies = Array.isArray(showcaseData?.gameTrophies) ? showcaseData.gameTrophies.slice(0, 5) : [];
    const medals = Array.isArray(showcaseData?.examMedals) ? showcaseData.examMedals.slice(0, 5) : [];

    if (rarePlants.length > 0) {
      rarePlants.forEach((pl, idx) => {
        const z = (idx - (rarePlants.length - 1) / 2) * 0.48;
        const sg = new THREE.Group();
        sg.position.set(0.04, 1.87, z);
        const col = new THREE.Color(pl.colors?.primary || pl.rarityColor || '#a855f7');
        const accent = new THREE.Color(pl.colors?.accent || '#fde047');
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.08, 12), brassMat);
        pod.position.y = 0.04;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.2, 7), new THREE.MeshStandardMaterial({ color: 0x15803d }));
        stem.position.y = 0.16;
        const bloom = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.11, 0),
          new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.45, roughness: 0.25 })
        );
        bloom.position.y = 0.3;
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.012, 6, 18), new THREE.MeshBasicMaterial({ color: accent }));
        halo.rotation.x = Math.PI / 2 - 0.28;
        halo.position.y = 0.31;
        sg.add(pod, stem, bloom, halo);
        showcaseItemsGrp.add(sg);
        animRefs.spinningShowcaseItems.push(bloom, halo);
      });
    } else {
      const cloche = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.32, 14), glassMat);
      cloche.position.set(0.04, 2.04, 0);
      showcaseItemsGrp.add(cloche);
    }

    const cupList = trophies.length > 0 ? trophies : [{ tier: 'bronze', placeholder: true }];
    cupList.forEach((tr, idx) => {
      const z = (idx - (cupList.length - 1) / 2) * 0.48;
      const cg = new THREE.Group();
      cg.position.set(0.04, 1.19, z);
      const cupHex = tr.tier === 'gold' ? 0xfacc15 : tr.tier === 'silver' ? 0xe2e8f0 : 0xd97706;
      const cupMat = new THREE.MeshStandardMaterial({
        color: cupHex,
        emissive: tr.tier === 'gold' ? 0xb45309 : 0x000000,
        emissiveIntensity: tr.placeholder ? 0.05 : 0.28,
        metalness: 0.85,
        roughness: 0.2,
        transparent: Boolean(tr.placeholder),
        opacity: tr.placeholder ? 0.35 : 1.0,
      });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.15), darkWalnutMat);
      base.position.y = 0.04;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 0.12, 10), cupMat);
      stem.position.y = 0.14;
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.055, 0.18, 14), cupMat);
      bowl.position.y = 0.28;
      cg.add(base, stem, bowl);
      showcaseItemsGrp.add(cg);
    });

    const medalList = medals.length > 0 ? medals : [{ isPerfect: false, placeholder: true }];
    medalList.forEach((md, idx) => {
      const z = (idx - (medalList.length - 1) / 2) * 0.46;
      const mg = new THREE.Group();
      mg.position.set(0.04, 0.51, z);
      const mCol = md.isPerfect ? 0x38bdf8 : 0xfbbf24;
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.14), darkWalnutMat);
      stand.position.y = 0.025;
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.115, 0.115, 0.032, 16),
        new THREE.MeshStandardMaterial({
          color: mCol,
          emissive: mCol,
          emissiveIntensity: md.placeholder ? 0.05 : 0.32,
          metalness: 0.85,
          roughness: 0.18,
          transparent: Boolean(md.placeholder),
          opacity: md.placeholder ? 0.35 : 1.0,
        })
      );
      disc.rotation.z = Math.PI / 2;
      disc.position.set(0, 0.18, 0);
      mg.add(stand, disc);
      showcaseItemsGrp.add(mg);
      if (!md.placeholder) animRefs.spinningShowcaseItems.push(disc);
    });
  }

  // =========================================================================
  // STUDY CLOCK CANVAS UPDATER
  // =========================================================================
  let lastClockSig = '';
  function drawStudyClock(studyClockState, force = false) {
    let mainText = '';
    let subText = 'PHÒNG LÀM VIỆC';
    let accent = '#38bdf8';
    let pct = 0;

    if (studyClockState.active) {
      const rem = Math.max(0, Math.ceil(studyClockState.remainingSec));
      const mm = String(Math.floor(rem / 60)).padStart(2, '0');
      const ss = String(rem % 60).padStart(2, '0');
      mainText = `${mm}:${ss}`;
      subText = 'ĐANG TẬP TRUNG';
      accent = '#fbbf24';
      pct = Math.max(0, Math.min(1, 1 - rem / Math.max(1, studyClockState.totalSec)));
    } else {
      const d = new Date();
      mainText = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      subText = studyClockState.doneToday ? 'ĐÃ HOÀN THÀNH HÔM NAY' : 'SẴN SÀNG TẬP TRUNG';
      accent = studyClockState.doneToday ? '#34d399' : '#38bdf8';
    }
    const sig = `${mainText}|${subText}|${Math.round(pct * 40)}`;
    if (!force && sig === lastClockSig) return;
    lastClockSig = sig;

    clockCtx.fillStyle = '#0b1220';
    clockCtx.fillRect(0, 0, 320, 140);
    clockCtx.strokeStyle = accent;
    clockCtx.lineWidth = 4;
    clockCtx.strokeRect(4, 4, 312, 132);
    clockCtx.fillStyle = accent;
    clockCtx.font = '800 58px monospace';
    clockCtx.textAlign = 'center';
    clockCtx.textBaseline = 'middle';
    clockCtx.fillText(mainText, 160, 62);
    clockCtx.fillStyle = '#cbd5e1';
    clockCtx.font = '700 15px system-ui, sans-serif';
    clockCtx.fillText(subText, 160, 110);
    if (studyClockState.active) {
      clockCtx.fillStyle = 'rgba(255,255,255,0.14)';
      clockCtx.fillRect(28, 124, 264, 6);
      clockCtx.fillStyle = '#fbbf24';
      clockCtx.fillRect(28, 124, Math.round(264 * pct), 6);
    }
    clockTex.needsUpdate = true;
  }

  // =========================================================================
  // INTERACTIVE PROP ACTION DISPATCHER + 60FPS SMOOTH MECHANICS LOOP
  // =========================================================================
  function handlePropInteraction(meta) {
    if (!meta) return null;
    if (meta.type === 'toggle' && meta.key in interactiveState) {
      interactiveState[meta.key] = !interactiveState[meta.key];
      if (meta.key === 'tvOn' && animRefs.tvScreenMat) {
        animRefs.tvScreenMat.map = interactiveState.tvOn ? animRefs.tvTexOn : animRefs.tvTexOff;
        animRefs.tvScreenMat.needsUpdate = true;
      }
      return interactiveState[meta.key] ? meta.labelOn : meta.labelOff;
    }
    if (meta.type === 'spin_globe') {
      animRefs.globeSpinVel = 7.5;
      return 'Xoay quả địa cầu Thư phòng!';
    }
    if (meta.type === 'toast') {
      return meta.message || '';
    }
    return null;
  }

  function animateProps(dt, t) {
    const k = Math.min(1, dt * 7.5);

    // 1. Fridge doors + cool interior light (swing outward toward +X!)
    const fAng = interactiveState.fridgeOpen ? 1.52 : 0;
    animRefs.fridgeL.rotation.y += (fAng - animRefs.fridgeL.rotation.y) * k;
    animRefs.fridgeR.rotation.y += (-fAng - animRefs.fridgeR.rotation.y) * k;
    animRefs.fridgeLight.intensity += ((interactiveState.fridgeOpen ? 1.65 : 0) - animRefs.fridgeLight.intensity) * k;

    // 2. Induction stove rings glow + boiling pot steam
    animRefs.stoveRings.forEach((rm) => {
      rm.color.setHex(interactiveState.stoveOn ? 0xff4500 : 0x334155);
    });
    animRefs.stoveSteam.forEach((sp) => {
      if (!interactiveState.stoveOn) {
        sp.material.opacity = 0;
        return;
      }
      const cyc = (t * 0.62 + sp.userData.phase) % 1.0;
      sp.position.y = 1.18 + cyc * 0.44;
      sp.position.z = 1.80 + Math.sin(cyc * 6 + sp.userData.phase * 8) * 0.05;
      sp.scale.setScalar(0.6 + cyc * 1.25);
      sp.material.opacity = Math.sin(cyc * Math.PI) * 0.48;
    });

    // 3. Oven door + warm oven glow + range hood LED
    animRefs.ovenDoor.rotation.z += ((interactiveState.ovenOpen ? -1.32 : 0) - animRefs.ovenDoor.rotation.z) * k;
    animRefs.ovenLight.intensity += ((interactiveState.ovenOpen ? 1.4 : 0) - animRefs.ovenLight.intensity) * k;
    animRefs.hoodLight.intensity += ((interactiveState.hoodLightOn ? 0.78 : 0) - animRefs.hoodLight.intensity) * k;

    // 4. Dishwasher door swings down & dish basket rolls smoothly out!
    animRefs.dwDoor.rotation.z += ((interactiveState.dishwasherOpen ? -1.42 : 0) - animRefs.dwDoor.rotation.z) * k;
    animRefs.dwRack.position.x += ((interactiveState.dishwasherOpen ? -7.68 : -8.24) - animRefs.dwRack.position.x) * k;

    // 5. Dish Rack cabinet doors (Sóng chén) swing outward toward +X!
    const dcAng = interactiveState.dishRackOpen ? 1.48 : 0;
    animRefs.dishCabL.rotation.y += (dcAng - animRefs.dishCabL.rotation.y) * k;
    animRefs.dishCabR.rotation.y += (-dcAng - animRefs.dishCabR.rotation.y) * k;

    // 6. Sink faucet sparkling water flow
    animRefs.faucetDrops.forEach((dr) => {
      if (!interactiveState.faucetOn) {
        dr.material.opacity = 0;
        return;
      }
      const cyc = (t * 2.4 + dr.userData.phase) % 1.0;
      dr.position.y = 1.22 - cyc * 0.28;
      dr.material.opacity = 0.85;
    });

    // 7. Dining lamp + Bedroom wardrobe + Bedside lamp + Nightstand drawer + Curtains
    animRefs.diningLight.intensity += ((interactiveState.diningLampOn ? 1.05 : 0) - animRefs.diningLight.intensity) * k;
    const wAng = interactiveState.wardrobeOpen ? 1.52 : 0;
    animRefs.wardrobeL.rotation.y += (wAng - animRefs.wardrobeL.rotation.y) * k;
    animRefs.wardrobeR.rotation.y += (-wAng - animRefs.wardrobeR.rotation.y) * k;
    animRefs.bedsideLight.intensity += ((interactiveState.bedsideLampOn ? 0.95 : 0) - animRefs.bedsideLight.intensity) * k;
    animRefs.nightstandDrawer.position.x += ((interactiveState.nightstandOpen ? 0.32 : 0.04) - animRefs.nightstandDrawer.position.x) * k;
    animRefs.curtainL.scale.x += ((interactiveState.curtainsOpen ? 0.34 : 1.05) - animRefs.curtainL.scale.x) * k;
    animRefs.curtainR.scale.x += ((interactiveState.curtainsOpen ? 0.34 : 1.05) - animRefs.curtainR.scale.x) * k;
    animRefs.curtainL.position.x += ((interactiveState.curtainsOpen ? -7.52 : -6.82) - animRefs.curtainL.position.x) * k;
    animRefs.curtainR.position.x += ((interactiveState.curtainsOpen ? -4.48 : -5.18) - animRefs.curtainR.position.x) * k;

    // 8. Study Laptop lid + Desk lamp + Coffee steam
    animRefs.laptopLid.rotation.x += ((interactiveState.laptopOpen ? -0.22 : Math.PI / 2) - animRefs.laptopLid.rotation.x) * k;
    animRefs.laptopScreenMat.color.setHex(interactiveState.laptopOpen ? 0x38bdf8 : 0x0f172a);
    animRefs.deskLight.intensity += ((interactiveState.deskLampOn ? 0.95 : 0) - animRefs.deskLight.intensity) * k;
    animRefs.steamPuffs.forEach((sp) => {
      const cyc = (t * 0.45 + sp.userData.phase) % 1.0;
      sp.position.y = 0.94 + cyc * 0.28;
      sp.position.x = 0.95 + Math.sin(cyc * 5 + sp.userData.phase * 6) * 0.03;
      sp.scale.setScalar(0.6 + cyc * 1.1);
      sp.material.opacity = Math.sin(cyc * Math.PI) * 0.34;
    });

    // 9. Library spinning globe + Reading lamp + Trophy Showcase spin
    animRefs.globeSpinVel += (0.28 - animRefs.globeSpinVel) * Math.min(1, dt * 1.8);
    animRefs.globeMesh.rotation.y += animRefs.globeSpinVel * dt;
    animRefs.readingLight.intensity += ((interactiveState.readingLampOn ? 0.85 : 0) - animRefs.readingLight.intensity) * k;
    animRefs.spinningShowcaseItems.forEach((m, idx) => {
      m.rotation.y += dt * (0.9 + (idx % 3) * 0.25);
    });

    // 10. Alchemy bench glow + Reagent Cabinet doors + Guestbook beacon
    animRefs.fusionGlow.scale.setScalar(0.92 + Math.sin(t * 3.4) * 0.12);
    animRefs.wardTalisman.rotation.y += dt * 1.6;
    animRefs.wardTalisman.position.y = 1.18 + Math.sin(t * 2.5) * 0.035;
    const acAng = interactiveState.alchemyCabOpen ? 1.48 : 0;
    animRefs.alchemyCabL.rotation.y += (-acAng - animRefs.alchemyCabL.rotation.y) * k;
    animRefs.alchemyCabR.rotation.y += (acAng - animRefs.alchemyCabR.rotation.y) * k;
    animRefs.gbBeacon.rotation.y += dt * 1.9;
    animRefs.gbBeacon.position.y = 0.78 + Math.sin(t * 2.8) * 0.04;
  }

  return {
    rebuildShowcase3D,
    drawStudyClock,
    handlePropInteraction,
    animateProps,
  };
}
