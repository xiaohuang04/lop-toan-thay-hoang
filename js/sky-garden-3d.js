import * as THREE from './vendor/three.module.min.js';
import {
  DECOR_OBSTACLES,
  BIOME_TREE_SPOTS,
  PET_SLEEP_SPOTS,
  addDetailedDoor,
  buildExtraHouseArchitecture,
  drawCustomSignCanvas,
  rebuildSignFrame3D,
  buildBiomeEnvironment,
  buildSkyEffectShader,
  buildDecorAccessories,
  buildGracefulHorseMesh,
  buildEasternDragonMesh,
  animateEasternDragon,
  createPetBedMesh,
  createMultiTierPetAgent,
  stepMultiTierPets,
} from './sky-garden-3d-addons.js?v=20261220r';

/**
 * Sky Garden 3D Engine (Three.js r169 WebGL)
 * - Expanded 3-tier floating cloud island with waterfall, 5 full biomes, 10 houses, 8 3D sign frames,
 *   GLSL Aurora/Rainbow, 6 non-overlapping decors, and multi-pet multi-tier staircase AI!
 */

// Mathematically verified 3D coordinates for 9 pots across expanded 3 stepped terraces
export const SLOT_POSITIONS = [
  // Tier 1 (Expanded Meadow — top y = 0.06, center (0,0), top r = 9.2; Tier 2 bottom r = 6.15 at z=-1.25)
  { x: -6.35, y: 0.06, z: 3.15, tier: 1 },
  { x: -2.55, y: 0.06, z: 6.75, tier: 1 },
  { x: 2.55, y: 0.06, z: 6.75, tier: 1 },
  { x: 6.35, y: 0.06, z: 3.15, tier: 1 },
  // Tier 2 (Expanded Mid Terrace — top y = 0.88, center (0,-1.25), top r = 5.8; Tier 3 bottom r = 3.62 at z=-3.25)
  { x: -3.65, y: 0.88, z: 1.15, tier: 2 },
  { x: 0.0, y: 0.88, z: 2.75, tier: 2 },
  { x: 3.65, y: 0.88, z: 1.15, tier: 2 },
  // Tier 3 (Expanded Summit Plaza — top y = 1.70, center (0,-3.25), top r = 3.35)
  { x: -1.68, y: 1.70, z: -2.55, tier: 3 },
  { x: 1.68, y: 1.70, z: -2.55, tier: 3 },
];

const THEME_PRESETS = {
  day: {
    topColor: 0x2563eb,
    midColor: 0x60a5fa,
    horizonColor: 0xe0f2fe,
    sunColor: 0xfff8dc,
    sunIntensity: 1.9,
    hemiSky: 0xdbeafe,
    hemiGround: 0x5cb85c,
    hemiIntensity: 1.1,
    fogColor: 0xdbeafe,
    starOpacity: 0.0,
    cloudTint: 0xffffff,
    sunPos: [16, 22, 14],
    orbColor: 0xfff3b0,
  },
  sunset: {
    topColor: 0x312e81,
    midColor: 0x9333ea,
    horizonColor: 0xfda4af,
    sunColor: 0xffcfb3,
    sunIntensity: 1.85,
    hemiSky: 0xfbcfe8,
    hemiGround: 0x4c3f78,
    hemiIntensity: 1.0,
    fogColor: 0xe9b8d4,
    starOpacity: 0.35,
    cloudTint: 0xffe4e6,
    sunPos: [-18, 13, -15],
    orbColor: 0xfde047,
  },
  night: {
    topColor: 0x060b24,
    midColor: 0x172554,
    horizonColor: 0x2e4a8f,
    sunColor: 0xbfdbfe,
    sunIntensity: 1.15,
    hemiSky: 0x60a5fa,
    hemiGround: 0x1e293b,
    hemiIntensity: 0.85,
    fogColor: 0x172554,
    starOpacity: 1.0,
    cloudTint: 0xbfdbfe,
    sunPos: [14, 20, -16],
    orbColor: 0xe0f2fe,
  },
};

function makeGrassTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5ec45d';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1 + Math.random() * 3;
    ctx.fillStyle = i % 3 === 0 ? '#74d86e' : i % 3 === 1 ? '#4cb050' : '#8ce87c';
    ctx.globalAlpha = 0.32;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRockTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#9c7d63');
  g.addColorStop(0.55, '#7e6556');
  g.addColorStop(1, '#584846');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 360; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,240,220,0.08)' : 'rgba(30,20,18,0.12)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 10 + Math.random() * 24, 3 + Math.random() * 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyDome() {
  const geo = new THREE.SphereGeometry(90, 32, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(THEME_PRESETS.day.topColor) },
      uMidColor: { value: new THREE.Color(THEME_PRESETS.day.midColor) },
      uHorizonColor: { value: new THREE.Color(THEME_PRESETS.day.horizonColor) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(-0.42, 0.05, h));
        col = mix(col, uTopColor, smoothstep(0.02, 0.45, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return { mesh: new THREE.Mesh(geo, mat), mat };
}

function createPotMesh(potStyle, isThirsty, rarityColor) {
  const group = new THREE.Group();
  let bodyMat;
  let rimMat;

  if (potStyle === 'ceramic') {
    bodyMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.28, metalness: 0.08 });
    rimMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.3, metalness: 0.15 });
  } else if (potStyle === 'amethyst') {
    bodyMat = new THREE.MeshStandardMaterial({ color: 0x6b21a8, roughness: 0.25, metalness: 0.35, emissive: 0x3b0764, emissiveIntensity: 0.35 });
    rimMat = new THREE.MeshStandardMaterial({ color: 0xd8b4fe, roughness: 0.22, metalness: 0.55 });
  } else if (potStyle === 'gold') {
    bodyMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.24, metalness: 0.72, emissive: 0x78350f, emissiveIntensity: 0.22 });
    rimMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.18, metalness: 0.82 });
  } else if (potStyle === 'prismatic') {
    bodyMat = new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.16, metalness: 0.65, emissive: 0x701a75, emissiveIntensity: 0.48 });
    rimMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.78, emissive: 0x0284c7, emissiveIntensity: 0.35 });
  } else {
    // Classic warm terracotta
    bodyMat = new THREE.MeshStandardMaterial({ color: 0xc96a42, roughness: 0.76, metalness: 0.04 });
    rimMat = new THREE.MeshStandardMaterial({ color: 0xdc7d52, roughness: 0.7, metalness: 0.05 });
  }

  const sides = potStyle === 'amethyst' || potStyle === 'prismatic' ? 8 : 20;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.33, 0.52, sides), bodyMat);
  body.position.y = 0.26;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.465, 0.062, 10, sides), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.52;
  rim.castShadow = true;
  group.add(rim);

  // Decorative middle band for rare+
  if (potStyle !== 'terracotta') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.025, 8, sides), rimMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.3;
    group.add(band);
  }

  // Soil mound inside pot
  const soilMat = new THREE.MeshStandardMaterial({
    color: isThirsty ? 0x9c7c57 : 0x4b2e1b,
    roughness: isThirsty ? 0.98 : 0.85,
  });
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.4, 0.08, 16), soilMat);
  soil.position.y = 0.5;
  soil.receiveShadow = true;
  group.add(soil);

  // Subtle rarity halo under epic/legendary/mythic pots
  if (potStyle === 'amethyst' || potStyle === 'gold' || potStyle === 'prismatic') {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.52, 0.64, 28),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(rarityColor || '#f59e0b'),
        transparent: true,
        opacity: potStyle === 'prismatic' ? 0.65 : 0.42,
        side: THREE.DoubleSide,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.025;
    ring.userData.spinRing = true;
    group.add(ring);
  }

  return group;
}

function addYieldOrbs(parent, count, colorHex, positions, category = 'fruit', radius = 0.1) {
  if (!count || count <= 0) return;
  const col = new THREE.Color(colorHex || '#fbbf24');
  if (category === 'flower') {
    // Glowing floating pollen puffs gently hovering around petals
    const pMat = new THREE.MeshStandardMaterial({
      color: col,
      roughness: 0.15,
      metalness: 0.1,
      emissive: col,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.92,
    });
    const haloMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.25 });
    for (let i = 0; i < Math.min(count, positions.length); i++) {
      const [fx, fy, fz] = positions[i];
      const grp = new THREE.Group();
      grp.position.set(fx, fy + 0.06, fz);
      const core = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.72, 10, 8), pMat);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.12, 10, 8), haloMat);
      grp.add(core, halo);
      grp.userData.fruitOrb = true;
      grp.userData.baseY = fy + 0.06;
      grp.userData.phase = i * 1.45;
      parent.add(grp);
    }
    return;
  }

  if (category === 'ornamental') {
    // Subtle shimmering botanical essence crystals (owner-only harvest, non-stealable)
    const eMat = new THREE.MeshStandardMaterial({
      color: col,
      roughness: 0.14,
      metalness: 0.55,
      emissive: col,
      emissiveIntensity: 0.48,
    });
    for (let i = 0; i < Math.min(count, positions.length); i++) {
      const [fx, fy, fz] = positions[i];
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(radius * 0.78, 0), eMat);
      gem.position.set(fx, fy + 0.05, fz);
      gem.userData.fruitOrb = true;
      gem.userData.baseY = fy + 0.05;
      gem.userData.phase = i * 1.3;
      parent.add(gem);
    }
    return;
  }

  // Juicy hanging fruits with tiny leaf stem
  const fMat = new THREE.MeshStandardMaterial({
    color: col,
    roughness: 0.2,
    metalness: 0.22,
    emissive: col,
    emissiveIntensity: 0.28,
  });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.8 });
  for (let i = 0; i < Math.min(count, positions.length); i++) {
    const [fx, fy, fz] = positions[i];
    const orb = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 10), fMat);
    orb.position.set(fx, fy, fz);
    orb.castShadow = true;
    orb.userData.fruitOrb = true;
    orb.userData.baseY = fy;
    orb.userData.phase = i * 1.3;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.06, 6), stemMat);
    cap.position.y = radius + 0.02;
    orb.add(cap);
    parent.add(orb);
  }
}

function createPlantMesh(slot) {
  const root = new THREE.Group();
  const stage = Number(slot.stage || 0);
  const colors = slot.colors || {};
  const primary = new THREE.Color(colors.primary || '#22c55e');
  const secondary = new THREE.Color(colors.secondary || '#86efac');
  const accent = new THREE.Color(colors.accent || '#fde047');
  const fruitCol = colors.fruit || '#fbbf24';
  const modelType = slot.modelType || 'clover';
  const isThirsty = Boolean(slot.isThirsty);

  const leafColor = isThirsty ? new THREE.Color(0x889948) : new THREE.Color(0x2fb350);
  const leafDark = isThirsty ? new THREE.Color(0x6e7c38) : new THREE.Color(0x1f8a3d);
  const stemMat = new THREE.MeshStandardMaterial({ color: leafDark, roughness: 0.72 });
  const leafMat = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.58 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6f4328, roughness: 0.86 });
  const priMat = new THREE.MeshStandardMaterial({ color: primary, roughness: 0.36, metalness: 0.1 });
  const secMat = new THREE.MeshStandardMaterial({ color: secondary, roughness: 0.34, metalness: 0.12 });
  const accMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.3, metalness: 0.2 });

  // STAGE 0: Seed & tiny glistening sprout
  if (stage === 0) {
    const seed = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), priMat);
    seed.scale.set(1.15, 0.75, 1.0);
    seed.position.y = 0.07;
    seed.castShadow = true;
    root.add(seed);

    const sprout = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.032, 0.24, 8), stemMat);
    sprout.position.y = 0.18;
    root.add(sprout);

    for (const dir of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), leafMat);
      l.scale.set(1.3, 0.38, 0.75);
      l.position.set(dir * 0.085, 0.3, 0);
      l.rotation.z = -dir * 0.42;
      root.add(l);
    }
    return root;
  }

  // STAGE 1: Growing seedling with 4 arched leaves
  if (stage === 1) {
    const h = 0.54;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.055, h, 10), stemMat);
    stalk.position.y = h / 2;
    stalk.castShadow = true;
    root.add(stalk);

    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + 0.35;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), i % 2 === 0 ? leafMat : stemMat);
      leaf.scale.set(1.5, 0.32, 0.72);
      leaf.position.set(Math.cos(ang) * 0.16, 0.26 + (i % 2) * 0.18, Math.sin(ang) * 0.16);
      leaf.rotation.y = -ang;
      leaf.rotation.z = -0.35;
      leaf.castShadow = true;
      root.add(leaf);
    }
    const tipBud = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), priMat);
    tipBud.position.y = h + 0.06;
    root.add(tipBud);
    if (isThirsty) root.rotation.z = 0.22;
    return root;
  }

  // STAGE 2: Tall budding plant with swelling colored flower buds
  if (stage === 2) {
    const h = 0.92;
    const isTreeLike = [
      'tree_fruit', 'citrus_tree', 'mango_tree', 'cherry_tree',
      'bonsai', 'ancient_pine', 'galaxy', 'golden_tree', 'wisdom_tree', 'ambrosia_tree',
    ].includes(modelType);
    const stalk = new THREE.Mesh(
      new THREE.CylinderGeometry(isTreeLike ? 0.07 : 0.04, isTreeLike ? 0.12 : 0.068, h, 10),
      isTreeLike ? woodMat : stemMat
    );
    stalk.position.y = h / 2;
    stalk.castShadow = true;
    root.add(stalk);

    for (let i = 0; i < 5; i++) {
      const ang = (i * Math.PI * 2) / 5;
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), leafMat);
      lf.scale.set(1.45, 0.35, 0.8);
      lf.position.set(Math.cos(ang) * 0.24, 0.36 + (i % 3) * 0.18, Math.sin(ang) * 0.24);
      lf.rotation.y = -ang;
      lf.rotation.z = -0.3;
      lf.castShadow = true;
      root.add(lf);
    }

    const bud = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.36, 12), priMat);
    bud.position.y = h + 0.16;
    bud.castShadow = true;
    root.add(bud);

    const innerBud = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), secMat);
    innerBud.position.y = h + 0.08;
    root.add(innerBud);

    if (isThirsty) root.rotation.z = 0.24;
    return root;
  }

  // STAGE 3: FULL MATURE 3D ARTWORK (16 bespoke species styles!)
  const fruits = Number(slot.fruits || 0);
  let fruitAnchors = [
    [0.38, 1.05, 0.22],
    [-0.38, 1.12, 0.22],
    [0.24, 1.28, -0.32],
    [-0.26, 0.96, -0.28],
    [0.0, 1.48, 0.12],
  ];

  if (modelType === 'sunflower') {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 1.38, 10), stemMat);
    stalk.position.y = 0.69;
    stalk.castShadow = true;
    root.add(stalk);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.55 + 0.4;
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), leafMat);
      lf.scale.set(1.5, 0.28, 0.85);
      lf.position.set(Math.cos(a) * 0.28, 0.4 + i * 0.2, Math.sin(a) * 0.28);
      lf.rotation.y = -a;
      lf.rotation.z = -0.35;
      root.add(lf);
    }
    const head = new THREE.Group();
    head.position.set(0, 1.42, 0.08);
    head.rotation.x = 0.32;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.13, 20), accMat);
    disc.rotation.x = Math.PI / 2;
    disc.castShadow = true;
    head.add(disc);
    for (let p = 0; p < 16; p++) {
      const ang = (p / 16) * Math.PI * 2;
      const pet = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), p % 2 === 0 ? priMat : secMat);
      pet.scale.set(1.65, 0.55, 0.26);
      pet.position.set(Math.cos(ang) * 0.42, Math.sin(ang) * 0.42, -0.02);
      pet.rotation.z = ang;
      pet.castShadow = true;
      head.add(pet);
    }
    root.add(head);
    fruitAnchors = [
      [0.34, 1.05, 0.26],
      [-0.34, 1.05, 0.26],
      [0.28, 0.72, -0.22],
      [-0.28, 0.72, -0.22],
    ];
  } else if (modelType === 'clover') {
    const stems = [
      [0, 0.78, 0],
      [-0.24, 0.62, 0.18],
      [0.25, 0.66, 0.14],
      [0.05, 0.68, -0.24],
    ];
    stems.forEach(([sx, sh, sz], idx) => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.036, sh, 8), stemMat);
      st.position.set(sx, sh / 2, sz);
      root.add(st);
      const top = new THREE.Group();
      top.position.set(sx, sh, sz);
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + idx * 0.3;
        const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), idx === 0 ? priMat : secMat);
        lobe.scale.set(1.25, 0.3, 0.95);
        lobe.position.set(Math.cos(a) * 0.15, 0.02, Math.sin(a) * 0.15);
        lobe.rotation.y = -a;
        lobe.castShadow = true;
        top.add(lobe);
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), accMat);
      gem.position.y = 0.08;
      top.add(gem);
      root.add(top);
    });
    fruitAnchors = [
      [0.24, 0.95, 0.18],
      [-0.24, 0.9, 0.18],
      [0.0, 1.02, -0.22],
      [0.0, 1.08, 0.05],
    ];
  } else if (modelType === 'daisy') {
    const blooms = [
      [0, 1.15, 0, 1.0],
      [-0.26, 0.92, 0.2, 0.82],
      [0.26, 0.96, -0.14, 0.85],
    ];
    blooms.forEach(([bx, bh, bz, sc]) => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.04, bh, 8), stemMat);
      st.position.set(bx, bh / 2, bz);
      root.add(st);
      const fl = new THREE.Group();
      fl.position.set(bx, bh, bz);
      fl.scale.setScalar(sc);
      const ctr = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), accMat);
      ctr.scale.set(1, 0.65, 1);
      fl.add(ctr);
      for (let p = 0; p < 12; p++) {
        const a = (p / 12) * Math.PI * 2;
        const pet = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), priMat);
        pet.scale.set(1.8, 0.25, 0.55);
        pet.position.set(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22);
        pet.rotation.y = -a;
        pet.castShadow = true;
        fl.add(pet);
      }
      root.add(fl);
    });
    fruitAnchors = [
      [0.3, 0.72, 0.22],
      [-0.3, 0.72, 0.22],
      [0.18, 0.85, -0.26],
      [-0.18, 0.85, -0.26],
    ];
  } else if (modelType === 'cactus') {
    const mainC = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.78, 8, 14), priMat);
    mainC.position.y = 0.62;
    mainC.castShadow = true;
    root.add(mainC);
    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.34, 6, 10), secMat);
    armL.position.set(-0.32, 0.66, 0);
    armL.rotation.z = 0.42;
    armL.castShadow = true;
    root.add(armL);
    const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.28, 6, 10), secMat);
    armR.position.set(0.3, 0.55, 0.08);
    armR.rotation.z = -0.45;
    armR.castShadow = true;
    root.add(armR);
    // Crown flower
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      const pet = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), accMat);
      pet.scale.set(1.4, 0.5, 0.6);
      pet.position.set(Math.cos(a) * 0.14, 1.24, Math.sin(a) * 0.14);
      pet.rotation.y = -a;
      pet.rotation.z = 0.35;
      root.add(pet);
    }
    fruitAnchors = [
      [-0.34, 0.92, 0.05],
      [0.32, 0.78, 0.12],
      [0.2, 1.15, 0.16],
      [-0.2, 1.15, -0.14],
    ];
  } else if (modelType === 'tulip') {
    const tPos = [
      [0, 1.15, 0, priMat, 1.05],
      [-0.24, 0.96, 0.16, secMat, 0.88],
      [0.24, 0.98, -0.14, accMat, 0.9],
    ];
    tPos.forEach(([tx, th, tz, mat, sc]) => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, th, 8), stemMat);
      st.position.set(tx, th / 2, tz);
      root.add(st);
      const cup = new THREE.Group();
      cup.position.set(tx, th + 0.06, tz);
      cup.scale.setScalar(sc);
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        const pet = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), mat);
        pet.scale.set(0.7, 1.65, 0.45);
        pet.position.set(Math.cos(a) * 0.11, 0.1, Math.sin(a) * 0.11);
        pet.rotation.y = -a;
        pet.rotation.z = 0.18;
        pet.castShadow = true;
        cup.add(pet);
      }
      root.add(cup);
    });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.2;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.75, 6), leafMat);
      blade.position.set(Math.cos(a) * 0.2, 0.36, Math.sin(a) * 0.2);
      blade.rotation.z = -Math.cos(a) * 0.35;
      blade.rotation.x = Math.sin(a) * 0.35;
      root.add(blade);
    }
  } else if (modelType === 'lavender') {
    const spires = [
      [0, 1.25, 0],
      [-0.22, 1.06, 0.16],
      [0.22, 1.1, 0.14],
      [-0.16, 1.02, -0.2],
      [0.18, 1.05, -0.18],
    ];
    spires.forEach(([sx, sh, sz]) => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, sh * 0.65, 6), stemMat);
      st.position.set(sx, sh * 0.32, sz);
      root.add(st);
      for (let b = 0; b < 5; b++) {
        const bud = new THREE.Mesh(new THREE.DodecahedronGeometry(0.1 - b * 0.012, 0), b % 2 === 0 ? priMat : secMat);
        bud.position.set(sx, sh * 0.56 + b * 0.12, sz);
        bud.castShadow = true;
        root.add(bud);
      }
    });
  } else if (modelType === 'tree_fruit' || modelType === 'golden_tree') {
    const isGold = modelType === 'golden_tree';
    const trk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.17, 0.96, 10), woodMat);
    trk.position.y = 0.48;
    trk.castShadow = true;
    root.add(trk);
    const canMat = isGold
      ? new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.68, emissive: 0x92400e, emissiveIntensity: 0.35 })
      : priMat;
    const puffs = [
      [0, 1.22, 0, 0.52],
      [-0.36, 1.08, 0.18, 0.38],
      [0.36, 1.1, 0.16, 0.38],
      [0.05, 1.12, -0.34, 0.39],
      [0, 1.5, 0.04, 0.34],
    ];
    puffs.forEach(([px, py, pz, pr], idx) => {
      const sph = new THREE.Mesh(new THREE.DodecahedronGeometry(pr, 1), idx % 2 === 0 ? canMat : secMat);
      sph.position.set(px, py, pz);
      sph.castShadow = true;
      root.add(sph);
    });
    fruitAnchors = [
      [0.42, 1.02, 0.32],
      [-0.4, 1.05, 0.32],
      [0.08, 1.22, 0.46],
      [0.36, 1.28, -0.25],
      [-0.34, 1.24, -0.28],
    ];
  } else if (modelType === 'lotus' || modelType === 'star_lotus') {
    const isMyth = modelType === 'star_lotus';
    // Emerald base pads
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 14), leafMat);
      pad.position.set(Math.cos(a) * 0.34, 0.14, Math.sin(a) * 0.34);
      pad.rotation.z = -Math.cos(a) * 0.18;
      root.add(pad);
    }
    const glowMat = new THREE.MeshStandardMaterial({
      color: primary,
      roughness: 0.18,
      metalness: isMyth ? 0.5 : 0.2,
      emissive: primary,
      emissiveIntensity: isMyth ? 0.65 : 0.3,
    });
    // Outer + inner lotus petals
    for (let layer = 0; layer < 2; layer++) {
      const cnt = layer === 0 ? 10 : 7;
      for (let p = 0; p < cnt; p++) {
        const a = (p / cnt) * Math.PI * 2 + layer * 0.3;
        const pet = new THREE.Mesh(new THREE.ConeGeometry(0.15 - layer * 0.03, 0.58 - layer * 0.08, 6), layer === 0 ? glowMat : secMat);
        pet.position.set(Math.cos(a) * (0.26 - layer * 0.1), 0.45 + layer * 0.14, Math.sin(a) * (0.26 - layer * 0.1));
        pet.rotation.y = -a;
        pet.rotation.z = -(0.62 - layer * 0.25);
        pet.castShadow = true;
        root.add(pet);
      }
    }
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(isMyth ? 0.22 : 0.16, 1),
      new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.75, roughness: 0.12, metalness: 0.5 })
    );
    core.position.y = 0.78;
    core.userData.floatSpin = true;
    root.add(core);
    if (isMyth) {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.58, 0.025, 10, 36),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 })
      );
      halo.position.y = 0.85;
      halo.rotation.x = Math.PI / 2.6;
      halo.userData.orbitRing = true;
      root.add(halo);
    }
    fruitAnchors = [
      [0.42, 0.68, 0.26],
      [-0.42, 0.68, 0.26],
      [0.34, 0.86, -0.28],
      [-0.34, 0.86, -0.28],
      [0.0, 1.18, 0.0],
    ];
  } else if (modelType === 'bonsai') {
    const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.6, 10), woodMat);
    seg1.position.set(-0.08, 0.3, 0);
    seg1.rotation.z = 0.28;
    seg1.castShadow = true;
    root.add(seg1);
    const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.62, 10), woodMat);
    seg2.position.set(0.08, 0.75, 0);
    seg2.rotation.z = -0.35;
    seg2.castShadow = true;
    root.add(seg2);
    const sakMat = new THREE.MeshStandardMaterial({ color: primary, emissive: primary, emissiveIntensity: 0.28, roughness: 0.35 });
    const pads = [
      [-0.38, 0.78, 0.1, 0.42, 0.22],
      [0.34, 1.05, 0.08, 0.46, 0.24],
      [-0.04, 1.32, -0.08, 0.48, 0.25],
    ];
    pads.forEach(([px, py, pz, rx, ry], i) => {
      const p = new THREE.Mesh(new THREE.SphereGeometry(rx, 14, 10), i % 2 === 0 ? sakMat : secMat);
      p.scale.set(1.15, ry / rx, 0.95);
      p.position.set(px, py, pz);
      p.castShadow = true;
      root.add(p);
    });
    fruitAnchors = [
      [-0.45, 0.72, 0.24],
      [0.44, 0.98, 0.24],
      [0.12, 1.28, 0.28],
      [-0.18, 1.25, -0.22],
    ];
  } else if (modelType === 'crystal_rose') {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.9, 8), stemMat);
    st.position.y = 0.45;
    root.add(st);
    const cryMat = new THREE.MeshStandardMaterial({ color: primary, emissive: primary, emissiveIntensity: 0.42, roughness: 0.14, metalness: 0.65 });
    const rose = new THREE.Group();
    rose.position.y = 1.05;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), i % 2 === 0 ? cryMat : secMat);
      sh.scale.set(0.6, 1.45, 0.32);
      sh.position.set(Math.cos(a) * 0.2, 0.05, Math.sin(a) * 0.2);
      sh.rotation.y = -a;
      sh.rotation.z = -0.45;
      sh.castShadow = true;
      rose.add(sh);
    }
    const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), accMat);
    heart.position.y = 0.15;
    heart.userData.floatSpin = true;
    rose.add(heart);
    root.add(rose);
  } else if (modelType === 'mushroom') {
    const shrooms = [
      [0, 0.86, 0, 0.46],
      [-0.3, 0.56, 0.2, 0.28],
      [0.3, 0.62, -0.14, 0.3],
    ];
    const capMat = new THREE.MeshStandardMaterial({ color: primary, emissive: primary, emissiveIntensity: 0.55, roughness: 0.22 });
    const stalkMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.45 });
    shrooms.forEach(([mx, mh, mz, mr]) => {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(mr * 0.28, mr * 0.38, mh, 10), stalkMat);
      s.position.set(mx, mh / 2, mz);
      s.castShadow = true;
      root.add(s);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(mr, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), capMat);
      cap.position.set(mx, mh - mr * 0.15, mz);
      cap.castShadow = true;
      root.add(cap);
      // Glowing dots
      for (let d = 0; d < 5; d++) {
        const a = (d / 5) * Math.PI * 2;
        const dot = new THREE.Mesh(new THREE.SphereGeometry(mr * 0.11, 8, 8), secMat);
        dot.position.set(mx + Math.cos(a) * mr * 0.62, mh + mr * 0.25, mz + Math.sin(a) * mr * 0.62);
        root.add(dot);
      }
    });
  } else if (modelType === 'galaxy' || modelType === 'wisdom_tree') {
    const isWisdom = modelType === 'wisdom_tree';
    const trkMat = new THREE.MeshStandardMaterial({
      color: isWisdom ? 0xf59e0b : 0x312e81,
      roughness: 0.3,
      metalness: 0.6,
      emissive: isWisdom ? 0x92400e : 0x1e1b4b,
      emissiveIntensity: 0.35,
    });
    const trk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 1.0, 10), trkMat);
    trk.position.y = 0.5;
    trk.castShadow = true;
    root.add(trk);

    const orbMat = new THREE.MeshStandardMaterial({
      color: primary,
      emissive: primary,
      emissiveIntensity: 0.58,
      roughness: 0.18,
      metalness: 0.4,
    });
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.48, 1), orbMat);
    crown.position.y = 1.28;
    crown.castShadow = true;
    root.add(crown);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.032, 10, 40),
      new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.9 })
    );
    ring.position.y = 1.3;
    ring.rotation.set(1.15, 0.3, 0);
    ring.userData.orbitRing = true;
    root.add(ring);

    if (isWisdom) {
      // Hovering golden mathematical dodecahedron at the crown
      const mathGem = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.85, roughness: 0.12, metalness: 0.85 })
      );
      mathGem.position.y = 1.98;
      mathGem.userData.floatSpin = true;
      root.add(mathGem);
    }
    fruitAnchors = [
      [0.48, 1.15, 0.34],
      [-0.48, 1.18, 0.34],
      [0.42, 1.44, -0.26],
      [-0.42, 1.44, -0.26],
      [0.0, 1.66, 0.32],
    ];
  } else if (modelType === 'berry_bush') {
    // Plump emerald strawberry bush with white blossoms
    const mounds = [
      [0, 0.36, 0, 0.42],
      [-0.28, 0.28, 0.16, 0.28],
      [0.28, 0.28, 0.14, 0.28],
      [0, 0.3, -0.26, 0.3],
    ];
    mounds.forEach(([mx, my, mz, mr], idx) => {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(mr, 1), idx % 2 === 0 ? leafMat : stemMat);
      m.scale.set(1.1, 0.82, 1.1);
      m.position.set(mx, my, mz);
      m.castShadow = true;
      root.add(m);
    });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const bl = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), accMat);
      bl.position.set(Math.cos(a) * 0.32, 0.62, Math.sin(a) * 0.32);
      root.add(bl);
    }
    fruitAnchors = [
      [0.34, 0.46, 0.24],
      [-0.34, 0.46, 0.24],
      [0.26, 0.56, -0.24],
      [-0.26, 0.56, -0.24],
    ];
  } else if (modelType === 'citrus_tree' || modelType === 'mango_tree' || modelType === 'cherry_tree') {
    const isMango = modelType === 'mango_tree';
    const isCherry = modelType === 'cherry_tree';
    const trk = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.16, isMango ? 1.02 : 0.9, 10), woodMat);
    trk.position.y = isMango ? 0.51 : 0.45;
    trk.castShadow = true;
    root.add(trk);
    const puffs = isMango
      ? [
          [0, 1.24, 0, 0.54],
          [-0.42, 1.08, 0.16, 0.4],
          [0.42, 1.08, 0.16, 0.4],
          [0, 1.12, -0.38, 0.42],
          [0, 1.54, 0, 0.36],
        ]
      : [
          [0, 1.14, 0, 0.48],
          [-0.32, 1.02, 0.18, 0.35],
          [0.32, 1.02, 0.16, 0.35],
          [0, 1.06, -0.3, 0.36],
          [0, 1.42, 0, 0.32],
        ];
    puffs.forEach(([px, py, pz, pr], idx) => {
      const sph = new THREE.Mesh(new THREE.DodecahedronGeometry(pr, 1), idx % 2 === 0 ? priMat : secMat);
      sph.position.set(px, py, pz);
      sph.castShadow = true;
      root.add(sph);
    });
    if (isCherry) {
      // Tiny pink accent blossoms tucked in cherry canopy
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.4 }));
        fl.position.set(Math.cos(a) * 0.42, 1.32, Math.sin(a) * 0.42);
        root.add(fl);
      }
    }
    fruitAnchors = [
      [0.42, 0.98, 0.3],
      [-0.42, 1.0, 0.3],
      [0.06, 1.16, 0.46],
      [0.36, 1.22, -0.28],
      [-0.36, 1.2, -0.28],
    ];
  } else if (modelType === 'grape_vine') {
    // Mini wooden pergola trellis inside pot with lush green vine top
    for (const sx of [-0.32, 0.32]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.25, 8), woodMat);
      post.position.set(sx, 0.62, 0);
      post.castShadow = true;
      root.add(post);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.07, 0.12), woodMat);
    bar.position.set(0, 1.24, 0);
    bar.castShadow = true;
    root.add(bar);
    for (let i = -2; i <= 2; i++) {
      const leafCl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), i % 2 === 0 ? priMat : secMat);
      leafCl.scale.set(1.0, 0.72, 1.1);
      leafCl.position.set(i * 0.2, 1.32 + (i % 2) * 0.05, (i % 2) * 0.08);
      leafCl.castShadow = true;
      root.add(leafCl);
    }
    fruitAnchors = [
      [-0.32, 1.02, 0.18],
      [0.32, 1.02, 0.18],
      [-0.12, 1.06, -0.18],
      [0.14, 1.04, 0.2],
    ];
  } else if (modelType === 'bamboo') {
    // 3 segmented jade bamboo stalks with slender leaves
    const stalks = [
      [0, 1.48, 0, 0.075],
      [-0.22, 1.18, 0.16, 0.06],
      [0.22, 1.28, -0.14, 0.065],
    ];
    stalks.forEach(([bx, bh, bz, br]) => {
      const segs = 4;
      const segH = bh / segs;
      for (let s = 0; s < segs; s++) {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(br * 0.92, br, segH - 0.02, 10), s % 2 === 0 ? priMat : secMat);
        cyl.position.set(bx, s * segH + segH / 2, bz);
        cyl.castShadow = true;
        root.add(cyl);
        const node = new THREE.Mesh(new THREE.TorusGeometry(br * 1.02, 0.018, 6, 12), accMat);
        node.rotation.x = Math.PI / 2;
        node.position.set(bx, (s + 1) * segH, bz);
        root.add(node);
      }
      for (let l = 0; l < 4; l++) {
        const a = (l / 4) * Math.PI * 2 + bx;
        const lf = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 5), leafMat);
        lf.position.set(bx + Math.cos(a) * 0.18, bh - 0.12 - (l % 2) * 0.16, bz + Math.sin(a) * 0.18);
        lf.rotation.z = -Math.cos(a) * 0.95;
        lf.rotation.x = Math.sin(a) * 0.95;
        root.add(lf);
      }
    });
    fruitAnchors = [
      [0.26, 0.95, 0.22],
      [-0.26, 0.92, 0.22],
      [0.18, 1.18, -0.22],
      [-0.18, 1.15, -0.22],
    ];
  } else if (modelType === 'hydrangea') {
    // Broad leaves topped by 3 lush pastel spherical pom-pom flower clusters
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), leafMat);
      lf.scale.set(1.25, 0.28, 0.95);
      lf.position.set(Math.cos(a) * 0.34, 0.38, Math.sin(a) * 0.34);
      lf.rotation.y = -a;
      lf.rotation.z = -0.25;
      root.add(lf);
    }
    const poms = [
      [0, 0.95, 0, 0.34, priMat],
      [-0.28, 0.72, 0.2, 0.26, secMat],
      [0.28, 0.76, -0.14, 0.27, priMat],
    ];
    poms.forEach(([px, py, pz, pr, mat]) => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, py, 8), stemMat);
      st.position.set(px, py / 2, pz);
      root.add(st);
      const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(pr, 1), mat);
      ball.position.set(px, py, pz);
      ball.castShadow = true;
      root.add(ball);
    });
    fruitAnchors = [
      [0.34, 1.02, 0.22],
      [-0.34, 1.0, 0.22],
      [0.24, 1.12, -0.24],
      [-0.24, 1.1, -0.24],
    ];
  } else if (modelType === 'dragon_fruit') {
    // Arching 3-ribbed emerald dragon fruit branches drooping gracefully
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.82, 8), woodMat);
    trunk.position.y = 0.41;
    trunk.castShadow = true;
    root.add(trunk);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.56, 6, 8), i % 2 === 0 ? priMat : secMat);
      arm.position.set(Math.cos(a) * 0.3, 0.82, Math.sin(a) * 0.3);
      arm.rotation.y = -a;
      arm.rotation.z = -1.05;
      arm.castShadow = true;
      root.add(arm);
    }
    fruitAnchors = [
      [0.44, 0.72, 0.24],
      [-0.44, 0.72, 0.24],
      [0.32, 0.76, -0.36],
      [-0.32, 0.76, -0.36],
    ];
  } else if (modelType === 'orchid') {
    // Sleek arching lunar orchid stem with butterfly-shaped luminous blooms
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), leafMat);
      lf.scale.set(1.5, 0.22, 0.65);
      lf.position.set(Math.cos(a) * 0.26, 0.22, Math.sin(a) * 0.26);
      lf.rotation.y = -a;
      lf.rotation.z = -0.22;
      root.add(lf);
    }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 1.32, 8), stemMat);
    stem.position.set(0.04, 0.66, 0);
    stem.rotation.z = -0.14;
    root.add(stem);
    const bloomMat = new THREE.MeshStandardMaterial({ color: primary, emissive: secondary, emissiveIntensity: 0.32, roughness: 0.22 });
    const blooms = [
      [0.12, 1.28, 0.08],
      [0.06, 1.0, 0.18],
      [0.18, 0.78, -0.12],
    ];
    blooms.forEach(([ox, oy, oz]) => {
      const bg = new THREE.Group();
      bg.position.set(ox, oy, oz);
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        const pet = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bloomMat);
        pet.scale.set(1.35, 0.85, 0.28);
        pet.position.set(Math.cos(a) * 0.14, Math.sin(a) * 0.12, 0);
        pet.rotation.z = a;
        bg.add(pet);
      }
      const lip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), accMat);
      lip.position.z = 0.05;
      bg.add(lip);
      root.add(bg);
    });
    fruitAnchors = [
      [0.34, 1.16, 0.2],
      [-0.24, 1.05, 0.2],
      [0.28, 0.86, -0.22],
      [-0.18, 1.24, -0.18],
    ];
  } else if (modelType === 'melon_vine') {
    // Lush creeping golden melon vine with glowing leaves
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), i % 2 === 0 ? priMat : secMat);
      lf.scale.set(1.25, 0.42, 1.1);
      lf.position.set(Math.cos(a) * 0.34, 0.22, Math.sin(a) * 0.34);
      lf.castShadow = true;
      root.add(lf);
    }
    const centerMelon = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.32, roughness: 0.25, metalness: 0.35 })
    );
    centerMelon.position.y = 0.38;
    centerMelon.castShadow = true;
    root.add(centerMelon);
    fruitAnchors = [
      [0.38, 0.36, 0.24],
      [-0.38, 0.36, 0.24],
      [0.26, 0.42, -0.34],
      [-0.26, 0.42, -0.34],
      [0, 0.72, 0.08],
    ];
  } else if (modelType === 'ancient_pine') {
    // Sculpted gnarled ancient pine bonsai with layered cloud needle pads
    const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 0.68, 10), woodMat);
    s1.position.set(0.06, 0.34, 0);
    s1.rotation.z = -0.22;
    s1.castShadow = true;
    root.add(s1);
    const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.68, 10), woodMat);
    s2.position.set(-0.08, 0.82, 0.04);
    s2.rotation.z = 0.3;
    s2.castShadow = true;
    root.add(s2);
    const pinePads = [
      [0.44, 0.78, 0.1, 0.42],
      [-0.42, 1.02, 0.06, 0.46],
      [0.05, 1.36, -0.06, 0.54],
      [0.22, 1.56, 0.04, 0.32],
    ];
    pinePads.forEach(([px, py, pz, pr], idx) => {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(pr * 0.75, pr, 0.24, 14), idx % 2 === 0 ? priMat : secMat);
      pad.position.set(px, py, pz);
      pad.castShadow = true;
      root.add(pad);
    });
    fruitAnchors = [
      [0.46, 0.96, 0.22],
      [-0.44, 1.18, 0.22],
      [0.14, 1.52, 0.28],
      [-0.18, 1.48, -0.24],
      [0.04, 1.78, 0.04],
    ];
  } else if (modelType === 'ambrosia_tree') {
    // Mythic Heavenly Fruit Tree: pearlescent trunk + pastel prismatic crown + golden halo
    const trkMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.2, metalness: 0.55, emissive: 0xd97706, emissiveIntensity: 0.22 });
    const trk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 1.08, 12), trkMat);
    trk.position.y = 0.54;
    trk.castShadow = true;
    root.add(trk);
    const crMat1 = new THREE.MeshStandardMaterial({ color: primary, emissive: primary, emissiveIntensity: 0.42, roughness: 0.2 });
    const crMat2 = new THREE.MeshStandardMaterial({ color: secondary, emissive: secondary, emissiveIntensity: 0.4, roughness: 0.2 });
    const puffs = [
      [0, 1.32, 0, 0.52, crMat1],
      [-0.42, 1.16, 0.2, 0.38, crMat2],
      [0.42, 1.16, 0.2, 0.38, crMat1],
      [0, 1.2, -0.38, 0.4, crMat2],
      [0, 1.66, 0, 0.34, crMat1],
    ];
    puffs.forEach(([px, py, pz, pr, mat]) => {
      const sph = new THREE.Mesh(new THREE.DodecahedronGeometry(pr, 1), mat);
      sph.position.set(px, py, pz);
      sph.castShadow = true;
      root.add(sph);
    });
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.03, 10, 36),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.88 })
    );
    halo.position.y = 1.65;
    halo.rotation.x = Math.PI / 2.3;
    halo.userData.orbitRing = true;
    root.add(halo);
    fruitAnchors = [
      [0.46, 1.08, 0.34],
      [-0.46, 1.1, 0.34],
      [0.08, 1.28, 0.48],
      [0.4, 1.36, -0.26],
      [-0.4, 1.34, -0.26],
    ];
  } else {
    // Phoenix bloom
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.9, 10), woodMat);
    st.position.y = 0.45;
    root.add(st);
    const flameMat = new THREE.MeshStandardMaterial({ color: primary, emissive: secondary, emissiveIntensity: 0.62, roughness: 0.22 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const feather = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 6), i % 2 === 0 ? flameMat : accMat);
      feather.position.set(Math.cos(a) * 0.28, 1.12, Math.sin(a) * 0.28);
      feather.rotation.y = -a;
      feather.rotation.z = -0.58;
      feather.castShadow = true;
      root.add(feather);
    }
    const sunCore = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), accMat);
    sunCore.position.y = 1.18;
    sunCore.userData.floatSpin = true;
    root.add(sunCore);
  }

  addYieldOrbs(root, fruits, fruitCol, fruitAnchors, slot.category || 'fruit', 0.105);
  return root;
}

export function createSkyGarden3D({ container, onSelectSlot, onClickHouse, onBackgroundClick, onProjectPins }) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(THEME_PRESETS.day.fogColor, 0.0115);

  const width = Math.max(320, container.clientWidth || 720);
  const height = Math.max(340, container.clientHeight || 520);

  const isMobileGpu = Boolean(window.matchMedia?.('(pointer: coarse)').matches) || window.innerWidth <= 820;
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 200);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileGpu ? 1.35 : 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = isMobileGpu ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = 'sg3d-canvas';

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  // Sky Dome + Sun/Moon Orb + Stars
  const skyDome = createSkyDome();
  scene.add(skyDome.mesh);

  const skyOrbMat = new THREE.MeshBasicMaterial({ color: THEME_PRESETS.day.orbColor });
  const skyOrb = new THREE.Mesh(new THREE.SphereGeometry(2.6, 24, 20), skyOrbMat);
  skyOrb.position.set(16, 22, -26);
  scene.add(skyOrb);
  const skyOrbHalo = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false })
  );
  skyOrb.add(skyOrbHalo);

  const starGeo = new THREE.BufferGeometry();
  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 55 + Math.random() * 25;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.random() * Math.PI * 0.45;
    starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    starPos[i * 3 + 1] = r * Math.cos(ph) + 6;
    starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.48, transparent: true, opacity: 0.0 });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Lights
  const hemiLight = new THREE.HemisphereLight(THEME_PRESETS.day.hemiSky, THEME_PRESETS.day.hemiGround, THEME_PRESETS.day.hemiIntensity);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(THEME_PRESETS.day.sunColor, THEME_PRESETS.day.sunIntensity);
  sunLight.position.set(...THEME_PRESETS.day.sunPos);
  sunLight.castShadow = true;
  const shadowDim = isMobileGpu ? 512 : 1024;
  sunLight.shadow.mapSize.set(shadowDim, shadowDim);
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 55;
  const d = 11;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const rimLight = new THREE.PointLight(0x7dd3fc, 0.85, 22);
  rimLight.position.set(-7, 6, -6);
  scene.add(rimLight);

  // =========================================================================
  // FLOATING 3-TIER SKY ISLAND
  // =========================================================================
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const grassTex = makeGrassTexture();
  const rockTex = makeRockTexture();
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.82, metalness: 0.02 });
  const grassBrightMat = new THREE.MeshStandardMaterial({ color: 0x67d265, map: grassTex, roughness: 0.78 });
  const rockMat = new THREE.MeshStandardMaterial({ map: rockTex, roughness: 0.92, flatShading: true });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72, metalness: 0.05 });

  // Sculpted inverted rocky underside (proportioned to expanded Tier 1 radius 10.15)
  const underRock = new THREE.Mesh(new THREE.ConeGeometry(10.15, 7.6, 16), rockMat);
  underRock.rotation.x = Math.PI;
  underRock.position.y = -3.75;
  underRock.receiveShadow = true;
  worldGroup.add(underRock);

  // Secondary rocky spikes hanging underneath
  [
    [-4.8, -3.1, 2.8, 2.0, 3.6],
    [4.9, -3.0, 2.6, 1.9, 3.4],
    [0.1, -4.0, -4.2, 2.5, 4.1],
  ].forEach(([rx, ry, rz, rad, h]) => {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), rockMat);
    sp.rotation.x = Math.PI;
    sp.position.set(rx, ry, rz);
    worldGroup.add(sp);
  });

  // Tier 1 Main Meadow Platform (Expanded: top y = 0.06, radius 10.15 so all props sit comfortably inboard!)
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(10.15, 9.6, 0.58, 48), grassMat);
  tier1.position.y = -0.23;
  tier1.receiveShadow = true;
  worldGroup.add(tier1);

  // Tier 2 Mid Terrace (Expanded: top y = 0.88, center z = -1.25, top r = 6.05, bottom r = 6.22)
  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(6.05, 6.22, 0.84, 38), grassBrightMat);
  tier2.position.set(0, 0.46, -1.25);
  tier2.receiveShadow = true;
  tier2.castShadow = true;
  worldGroup.add(tier2);

  // Tier 3 Summit Plaza Terrace (Expanded: top y = 1.70, center z = -3.25, top r = 3.35, bottom r = 3.62)
  const tier3 = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.62, 0.84, 28), grassMat);
  tier3.position.set(0, 1.28, -3.25);
  tier3.receiveShadow = true;
  tier3.castShadow = true;
  worldGroup.add(tier3);

  // Solid architectural Stone Staircases protruding cleanly outside curved terrace walls
  const stoneTrimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.62, metalness: 0.06 });
  function addStoneStaircase(baseY, topY, width, frontZArr, backZArr) {
    const totalH = topY - baseY;
    const count = frontZArr.length;
    for (let s = 0; s < count; s++) {
      const stepTop = baseY + ((s + 1) / count) * totalH + (s === count - 1 ? 0.008 : 0);
      const h = stepTop - baseY;
      const fZ = frontZArr[s];
      const bZ = backZArr[s];
      const depth = fZ - bZ;
      const midZ = (fZ + bZ) / 2;
      const riser = new THREE.Mesh(new THREE.BoxGeometry(width, h, depth), stoneMat);
      riser.position.set(0, baseY + h / 2, midZ);
      riser.receiveShadow = true;
      riser.castShadow = true;
      worldGroup.add(riser);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(width + 0.05, 0.055, depth + 0.03), stoneTrimMat);
      cap.position.set(0, stepTop + 0.015, midZ + 0.01);
      cap.receiveShadow = true;
      cap.castShadow = true;
      worldGroup.add(cap);
    }
  }
  // Tier 1 (y=0.06) -> Tier 2 (y=0.88); Tier 2 front wall is z=4.90 at base -> z=4.55 at top
  addStoneStaircase(0.06, 0.88, 1.36, [5.85, 5.45, 5.05, 4.65], [4.88, 4.72, 4.55, 4.32]);
  // Tier 2 (y=0.88) -> Tier 3 (y=1.70); Tier 3 front wall is z=+0.37 at base -> z=+0.10 at top
  addStoneStaircase(0.88, 1.70, 1.16, [1.18, 0.86, 0.54, 0.22], [0.34, 0.18, 0.02, -0.18]);

  // =========================================================================
  // SUMMIT CUSTOMIZABLE HOUSE (10 STYLES + ROOF COLORS + PRANK OVERLAY)
  // =========================================================================
  const cottageGroup = new THREE.Group();
  cottageGroup.position.set(0, 1.70, -4.75);
  worldGroup.add(cottageGroup);

  const ROOF_COLOR_HEX = {
    coral: 0xd97757,
    crimson: 0xdc2626,
    amber: 0xf59e0b,
    emerald: 0x10b981,
    mint: 0x14b8a6,
    sky: 0x38bdf8,
    navy: 0x2563eb,
    lavender: 0x8b5cf6,
    rose: 0xec4899,
    slate: 0x475569,
  };

  const cottageWallMat = new THREE.MeshStandardMaterial({ color: 0xfef9ec, roughness: 0.76 });
  const cottageWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
  const cottageDoorMat = new THREE.MeshStandardMaterial({ color: 0x9a4a1a, roughness: 0.74 });
  const cottageRoofMat = new THREE.MeshStandardMaterial({ color: 0xd97757, roughness: 0.62 });
  const cottageRoofTrimMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72 });
  const cottageGoldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.65, roughness: 0.28 });
  const cottageWindowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.28,
    roughness: 0.22,
  });

  const houseModelGroup = new THREE.Group();
  cottageGroup.add(houseModelGroup);
  const housePrankGroup = new THREE.Group();
  cottageGroup.add(housePrankGroup);

  const cottageLight = new THREE.PointLight(0xfbbf24, 0.25, 6.2);
  cottageLight.position.set(0, 1.15, 0.95);
  cottageGroup.add(cottageLight);

  let chimneyPuffs = [];
  let extraHouseAnim = {};
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.48 });

  function buildHouseArchitecture(styleId, roofColorId) {
    while (houseModelGroup.children.length) houseModelGroup.remove(houseModelGroup.children[0]);
    chimneyPuffs = [];
    extraHouseAnim = {};
    const roofHex = ROOF_COLOR_HEX[roofColorId] || ROOF_COLOR_HEX.coral;
    cottageRoofMat.color.setHex(roofHex);

    const extraRes = buildExtraHouseArchitecture(styleId, roofHex, {
      houseModelGroup,
      stoneMat,
      cottageWallMat,
      cottageWoodMat,
      cottageDoorMat,
      cottageRoofMat,
      cottageGoldMat,
      cottageWindowMat,
      smokeMat,
      chimneyPuffs,
    });
    if (extraRes.handled) {
      extraHouseAnim = extraRes.animHandles || {};
      signGroup.position.set(0, extraRes.signY || 2.2, 0.24);
      return;
    }

    const addWindow = (wx, wy, wz, rotY = 0, w = 0.22, h = 0.24) => {
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      wg.rotation.y = rotY;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.07, h + 0.07, 0.05), cottageWoodMat);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), cottageWindowMat);
      const barV = new THREE.Mesh(new THREE.BoxGeometry(0.024, h + 0.02, 0.07), cottageWoodMat);
      const barH = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.024, 0.07), cottageWoodMat);
      wg.add(frame, glass, barV, barH);
      houseModelGroup.add(wg);
    };

    if (styleId === 'mushroom') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.92, 0.14, 18), stoneMat);
      base.position.y = 0.07;
      base.receiveShadow = true;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.74, 0.96, 18), cottageWallMat);
      stem.position.y = 0.62;
      stem.castShadow = true;
      const capMat = new THREE.MeshStandardMaterial({ color: roofColorId === 'coral' ? 0xef4444 : roofHex, roughness: 0.52 });
      const cap = new THREE.Mesh(new THREE.SphereGeometry(1.06, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54), capMat);
      cap.position.y = 0.96;
      cap.scale.set(1.02, 0.78, 0.98);
      cap.castShadow = true;
      const gills = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.6, 0.08, 18),
        new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.8 })
      );
      gills.position.y = 1.02;
      const spotMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
      [
        [0, 1.56, 0.52, 0.14],
        [-0.58, 1.38, 0.55, 0.13],
        [0.58, 1.4, 0.52, 0.12],
        [-0.75, 1.32, -0.25, 0.13],
        [0.72, 1.35, -0.3, 0.14],
        [0.1, 1.58, -0.58, 0.15],
      ].forEach(([sx, sy, sz, sr]) => {
        const sp = new THREE.Mesh(new THREE.SphereGeometry(sr, 10, 8), spotMat);
        sp.position.set(sx, sy, sz);
        sp.scale.set(1, 0.55, 1);
        houseModelGroup.add(sp);
      });
      const dFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 16), cottageWoodMat);
      dFrame.rotation.x = Math.PI / 2;
      dFrame.position.set(0, 0.44, 0.68);
      const dPanel = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.09, 16), cottageDoorMat);
      dPanel.rotation.x = Math.PI / 2;
      dPanel.position.set(0, 0.44, 0.69);
      // Decorative timber planks & brass hinges on round mushroom door
      [-0.08, 0.0, 0.08].forEach((px) => {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.36, 0.02), cottageWoodMat);
        slat.position.set(px, 0.44, 0.735);
        houseModelGroup.add(slat);
      });
      const knobPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.02, 10), cottageWoodMat);
      knobPlate.rotation.x = Math.PI / 2;
      knobPlate.position.set(0.10, 0.44, 0.735);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), cottageGoldMat);
      knob.position.set(0.10, 0.44, 0.76);
      [-0.48, 0.48].forEach((wx) => {
        const wr = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 8, 16), cottageWoodMat);
        wr.position.set(wx, 0.64, 0.54);
        wr.rotation.y = wx < 0 ? -0.58 : 0.58;
        const wg = new THREE.Mesh(new THREE.CircleGeometry(0.12, 14), cottageWindowMat);
        wg.position.set(wx * 1.01, 0.64, 0.545);
        wg.rotation.y = wx < 0 ? -0.58 : 0.58;
        houseModelGroup.add(wr, wg);
      });
      houseModelGroup.add(base, stem, cap, gills, dFrame, dPanel, knobPlate, knob);
      signGroup.position.set(0, 2.08, 0.18);
      return;
    }

    if (styleId === 'teahouse') {
      const redPillarMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.62 });
      const darkTileMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.15 });
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.16, 1.32), cottageWoodMat);
      deck.position.y = 0.08;
      deck.receiveShadow = true;
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.86, 0.96), cottageWallMat);
      body.position.y = 0.59;
      body.castShadow = true;
      const shojiF = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.68, 0.05), cottageWindowMat);
      shojiF.position.set(0, 0.54, 0.48);
      for (let gi = -1; gi <= 1; gi++) {
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.70, 0.07), cottageWoodMat);
        vBar.position.set(gi * 0.28, 0.54, 0.485);
        houseModelGroup.add(vBar);
      }
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.025, 0.07), cottageWoodMat);
      hBar.position.set(0, 0.54, 0.485);
      // Traditional Shoji sliding door brass recessed handles & base kick-panel
      const shojiKick = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 0.06), cottageWoodMat);
      shojiKick.position.set(0, 0.26, 0.485);
      houseModelGroup.add(shojiKick);
      [-0.08, 0.08].forEach((hx) => {
        const pull = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.09, 0.035), cottageGoldMat);
        pull.position.set(hx, 0.46, 0.515);
        houseModelGroup.add(pull);
      });
      [
        [-0.78, 0.58, 0.54],
        [0.78, 0.58, 0.54],
        [-0.78, 0.58, -0.54],
        [0.78, 0.58, -0.54],
      ].forEach(([px, py, pz]) => {
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.96, 10), redPillarMat);
        pil.position.set(px, py, pz);
        pil.castShadow = true;
        houseModelGroup.add(pil);
      });
      const roof1 = new THREE.Mesh(new THREE.ConeGeometry(1.36, 0.42, 4), darkTileMat);
      roof1.rotation.y = Math.PI / 4;
      roof1.position.y = 1.24;
      roof1.castShadow = true;
      const upperBox = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.32, 0.68), cottageWallMat);
      upperBox.position.y = 1.44;
      const roof2 = new THREE.Mesh(new THREE.ConeGeometry(0.96, 0.36, 4), darkTileMat);
      roof2.rotation.y = Math.PI / 4;
      roof2.position.y = 1.74;
      roof2.castShadow = true;
      [-0.66, 0.66].forEach((lx) => {
        const lan = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), cottageWindowMat);
        lan.scale.set(0.85, 1.2, 0.85);
        lan.position.set(lx, 0.88, 0.58);
        houseModelGroup.add(lan);
      });
      houseModelGroup.add(deck, body, shojiF, hBar, roof1, upperBox, roof2);
      signGroup.position.set(0, 2.18, 0.22);
      return;
    }

    if (styleId === 'greenhouse') {
      const frameMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.4 });
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        emissive: 0x0284c7,
        emissiveIntensity: 0.22,
        transparent: true,
        opacity: 0.46,
        roughness: 0.08,
        metalness: 0.2,
      });
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.22, 1.22), stoneMat);
      base.position.y = 0.11;
      const wallGlass = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.88, 1.04), glassMat);
      wallGlass.position.y = 0.66;
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 1.48, 14, 1, false, 0, Math.PI), glassMat);
      dome.rotation.z = Math.PI / 2;
      dome.rotation.x = Math.PI / 2;
      dome.position.set(0, 1.1, 0);
      [-0.73, -0.24, 0.24, 0.73].forEach((rx) => {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.024, 6, 16, Math.PI), frameMat);
        rib.rotation.y = Math.PI / 2;
        rib.position.set(rx, 1.1, 0);
        houseModelGroup.add(rib);
        const colF = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.9, 0.045), frameMat);
        colF.position.set(rx, 0.66, 0.52);
        const colB = colF.clone();
        colB.position.z = -0.52;
        houseModelGroup.add(colF, colB);
      });
      const innerOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), cottageWindowMat);
      innerOrb.position.set(0, 0.68, 0);
      [-0.36, 0.36].forEach((fx, fi) => {
        const fl = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.18, 0),
          new THREE.MeshStandardMaterial({
            color: fi === 0 ? 0xf472b6 : 0x4ade80,
            emissive: fi === 0 ? 0xec4899 : 0x22c55e,
            emissiveIntensity: 0.45,
            roughness: 0.35,
          })
        );
        fl.position.set(fx, 0.46, 0.05);
        houseModelGroup.add(fl);
      });
      houseModelGroup.add(base, wallGlass, dome, innerOrb);
      // Crisp framed glass double entry door with brass handles on Greenhouse front
      addDetailedDoor(houseModelGroup, {
        x: 0,
        y: 0.48,
        z: 0.53,
        w: 0.42,
        h: 0.62,
        doorMat: glassMat,
        frameMat: frameMat,
        goldMat: cottageGoldMat,
        windowMat: cottageWindowMat,
        style: 'double',
      });
      signGroup.position.set(0, 2.02, 0.22);
      return;
    }

    if (styleId === 'castle') {
      const castleWall = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 });
      const spireMat = new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.45, metalness: 0.18 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.16, 1.24), stoneMat);
      base.position.y = 0.08;
      const keep = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.08, 0.92), castleWall);
      keep.position.y = 0.7;
      keep.castShadow = true;
      const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.58, 4), spireMat);
      keepRoof.rotation.y = Math.PI / 4;
      keepRoof.position.y = 1.52;
      keepRoof.castShadow = true;
      [-0.72, 0.72].forEach((tx) => {
        const tur = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.30, 1.24, 12), castleWall);
        tur.position.set(tx, 0.74, 0.16);
        tur.castShadow = true;
        const tSpire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.52, 12), spireMat);
        tSpire.position.set(tx, 1.62, 0.16);
        tSpire.castShadow = true;
        const flag = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.11, 0.02),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.4 })
        );
        flag.position.set(tx + 0.11, 1.94, 0.16);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 6), cottageGoldMat);
        pole.position.set(tx, 1.92, 0.16);
        houseModelGroup.add(tur, tSpire, flag, pole);
      });
      addDetailedDoor(houseModelGroup, {
        x: 0,
        y: 0.44,
        z: 0.47,
        w: 0.40,
        h: 0.56,
        doorMat: cottageDoorMat,
        frameMat: stoneMat,
        goldMat: cottageGoldMat,
        style: 'castle',
      });
      addWindow(-0.32, 0.96, 0.47, 0, 0.18, 0.22);
      addWindow(0.32, 0.96, 0.47, 0, 0.18, 0.22);
      houseModelGroup.add(base, keep, keepRoof);
      signGroup.position.set(0, 2.22, 0.26);
      return;
    }

    // Default: Cozy Sky-Island Cottage (supports 4 free roof colors)
    const cotBase = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.14, 1.2), stoneMat);
    cotBase.position.set(0, 0.07, 0);
    cotBase.castShadow = true;
    cotBase.receiveShadow = true;
    houseModelGroup.add(cotBase);

    const cotStep = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.28), stoneMat);
    cotStep.position.set(0, 0.04, 0.68);
    cotStep.receiveShadow = true;
    houseModelGroup.add(cotStep);

    const cotBody = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.94, 1.02), cottageWallMat);
    cotBody.position.set(0, 0.61, 0);
    cotBody.castShadow = true;
    cotBody.receiveShadow = true;
    houseModelGroup.add(cotBody);

    [
      [-0.71, 0.61, 0.50],
      [0.71, 0.61, 0.50],
      [-0.71, 0.61, -0.50],
      [0.71, 0.61, -0.50],
    ].forEach(([bx, by, bz]) => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.96, 0.08), cottageWoodMat);
      beam.position.set(bx, by, bz);
      beam.castShadow = true;
      houseModelGroup.add(beam);
    });
    const frontTopBeam = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.07, 0.06), cottageWoodMat);
    frontTopBeam.position.set(0, 1.06, 0.50);
    const backTopBeam = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.07, 0.06), cottageWoodMat);
    backTopBeam.position.set(0, 1.06, -0.50);
    houseModelGroup.add(frontTopBeam, backTopBeam);

    const gableShape = new THREE.Shape();
    gableShape.moveTo(-0.72, 0);
    gableShape.lineTo(0.72, 0);
    gableShape.lineTo(0, 0.60);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 1.02, bevelEnabled: false });
    gableGeo.translate(0, 0, -0.51);
    const cotGable = new THREE.Mesh(gableGeo, cottageWallMat);
    cotGable.position.set(0, 1.08, 0);
    cotGable.castShadow = true;
    houseModelGroup.add(cotGable);

    const roofSlopeAngle = Math.atan2(0.60, 0.72);
    const slopeLen = Math.hypot(0.72, 0.60) + 0.24;
    const roofGeo = new THREE.BoxGeometry(slopeLen, 0.095, 1.32);

    const roofL = new THREE.Mesh(roofGeo, cottageRoofMat);
    roofL.position.set(-0.41, 1.40, 0);
    roofL.rotation.z = roofSlopeAngle;
    roofL.castShadow = true;
    roofL.receiveShadow = true;

    const roofR = new THREE.Mesh(roofGeo, cottageRoofMat);
    roofR.position.set(0.41, 1.40, 0);
    roofR.rotation.z = -roofSlopeAngle;
    roofR.castShadow = true;
    roofR.receiveShadow = true;

    const roofRidge = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.38, 10), cottageRoofTrimMat);
    roofRidge.rotation.x = Math.PI / 2;
    roofRidge.position.set(0, 1.73, 0);
    roofRidge.castShadow = true;
    houseModelGroup.add(roofL, roofR, roofRidge);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.24), stoneMat);
    chimney.position.set(0.42, 1.62, -0.22);
    chimney.castShadow = true;
    const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.06, 0.30), cottageRoofTrimMat);
    chimneyCap.position.set(0.42, 1.92, -0.22);
    houseModelGroup.add(chimney, chimneyCap);

    for (let sp = 0; sp < 4; sp++) {
      const sm = new THREE.Mesh(new THREE.SphereGeometry(0.095 + (sp % 2) * 0.03, 8, 8), smokeMat);
      sm.position.set(0.42, 2.02 + sp * 0.18, -0.22);
      sm.userData = { phase: sp * 0.25 };
      houseModelGroup.add(sm);
      chimneyPuffs.push(sm);
    }

    // Clean framed paneled cottage door with glowing window pane & brass doorknob (removed broken arch lump!)
    addDetailedDoor(houseModelGroup, {
      x: 0,
      y: 0.43,
      z: 0.52,
      w: 0.34,
      h: 0.54,
      doorMat: cottageDoorMat,
      frameMat: cottageWoodMat,
      goldMat: cottageGoldMat,
      windowMat: cottageWindowMat,
      style: 'paneled',
    });

    addWindow(-0.44, 0.62, 0.51, 0, 0.22, 0.24);
    addWindow(0.44, 0.62, 0.51, 0, 0.22, 0.24);
    addWindow(-0.72, 0.64, 0.0, -Math.PI / 2, 0.30, 0.26);
    addWindow(0.72, 0.64, 0.0, Math.PI / 2, 0.30, 0.26);

    const atticRim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.026, 8, 18), cottageWoodMat);
    atticRim.position.set(0, 1.32, 0.52);
    const atticGlass = new THREE.Mesh(new THREE.CircleGeometry(0.125, 16), cottageWindowMat);
    atticGlass.position.set(0, 1.32, 0.522);
    houseModelGroup.add(atticRim, atticGlass);

    const flowerBoxColors = [0xf472b6, 0xfef08a, 0x93c5fd];
    [-0.77, 0.77].forEach((fx) => {
      const fbox = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.38), cottageWoodMat);
      fbox.position.set(fx, 0.44, 0);
      houseModelGroup.add(fbox);
      for (let fi = -1; fi <= 1; fi++) {
        const fl = new THREE.Mesh(
          new THREE.SphereGeometry(0.048, 7, 7),
          new THREE.MeshStandardMaterial({ color: flowerBoxColors[fi + 1], roughness: 0.45 })
        );
        fl.position.set(fx + (fx < 0 ? -0.01 : 0.01), 0.51, fi * 0.11);
        houseModelGroup.add(fl);
      }
    });

    const porchLantern = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), cottageWindowMat);
    porchLantern.position.set(0, 0.94, 0.60);
    houseModelGroup.add(porchLantern);
    signGroup.position.set(0, 2.06, 0.24);
  }

  function syncHousePrankMesh(prankObj) {
    while (housePrankGroup.children.length) housePrankGroup.remove(housePrankGroup.children[0]);
    if (!prankObj) return;
    if (prankObj.kind === 'cobweb') {
      const webMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
      [
        [-0.58, 1.25, 0.68, 0.32],
        [0.54, 0.92, 0.62, 0.28],
      ].forEach(([wx, wy, wz, wr]) => {
        const wg = new THREE.Group();
        wg.position.set(wx, wy, wz);
        for (let r = 0; r < 6; r++) {
          const line = new THREE.Mesh(new THREE.BoxGeometry(wr * 1.9, 0.014, 0.014), webMat);
          line.rotation.z = (r * Math.PI) / 6;
          wg.add(line);
        }
        const ring1 = new THREE.Mesh(new THREE.TorusGeometry(wr * 0.55, 0.01, 6, 12), webMat);
        const ring2 = new THREE.Mesh(new THREE.TorusGeometry(wr * 0.92, 0.01, 6, 12), webMat);
        wg.add(ring1, ring2);
        housePrankGroup.add(wg);
      });
    } else {
      [
        [-0.45, 1.32, 0.62, 0.16, 0xec4899],
        [0.42, 0.96, 0.60, 0.14, 0x38bdf8],
        [-0.12, 1.56, 0.66, 0.13, 0xa3e635],
        [0.24, 1.42, 0.63, 0.11, 0xfacc15],
      ].forEach(([px, py, pz, pr, col]) => {
        const splat = new THREE.Mesh(
          new THREE.CircleGeometry(pr, 12),
          new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
        );
        splat.position.set(px, py, pz);
        housePrankGroup.add(splat);
      });
    }
  }

  // =========================================================================
  // CUSTOMIZABLE ROOFTOP NAME SIGNBOARD (3 Frames + 5 Icons + High-DPI Canvas)
  // =========================================================================
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 640;
  signCanvas.height = 172;
  const signTexture = new THREE.CanvasTexture(signCanvas);
  signTexture.colorSpace = THREE.SRGBColorSpace;
  signTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 4);

  let lastDrawnSignKey = '';
  let lastSignFrameId = '';
  let signFrameAnim = {};
  const signBackingMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72, metalness: 0.15 });
  const signOrnamentGroup = new THREE.Group();

  function drawSignVectorIcon(ctx, iconId, cx, cy, size, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.5;
    ctx.lineJoin = 'round';
    if (iconId === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? size : size * 0.45;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
    } else if (iconId === 'heart') {
      const s = size * 0.85;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.85);
      ctx.bezierCurveTo(-s * 1.3, s * 0.1, -s * 1.1, -s * 0.95, 0, -s * 0.3);
      ctx.bezierCurveTo(s * 1.1, -s * 0.95, s * 1.3, s * 0.1, 0, s * 0.85);
      ctx.fill();
    } else if (iconId === 'crown') {
      const s = size * 0.9;
      ctx.beginPath();
      ctx.moveTo(-s, s * 0.65);
      ctx.lineTo(-s * 0.85, -s * 0.55);
      ctx.lineTo(-s * 0.3, s * 0.05);
      ctx.lineTo(0, -s * 0.72);
      ctx.lineTo(s * 0.3, s * 0.05);
      ctx.lineTo(s * 0.85, -s * 0.55);
      ctx.lineTo(s, s * 0.65);
      ctx.closePath();
      ctx.fill();
    } else if (iconId === 'leaf') {
      const s = size * 0.95;
      ctx.beginPath();
      ctx.moveTo(-s * 0.8, s * 0.7);
      ctx.quadraticCurveTo(-s * 0.9, -s * 0.8, s * 0.85, -s * 0.75);
      ctx.quadraticCurveTo(s * 0.75, s * 0.85, -s * 0.8, s * 0.7);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHouseSignboard(rawTitle, signIcon = 'none', signFrame = 'wood') {
    const label = String(rawTitle || 'Khu Vườn Mây').trim() || 'Khu Vườn Mây';
    const fId = signFrame || 'wood';
    if (fId !== lastSignFrameId) {
      lastSignFrameId = fId;
      signFrameAnim = rebuildSignFrame3D(fId, signOrnamentGroup, signBackingMat, signFaceMat);
    }
    const key = `${label}|${signIcon}|${fId}`;
    if (key === lastDrawnSignKey) return;
    lastDrawnSignKey = key;

    const ctx = signCanvas.getContext('2d');
    drawCustomSignCanvas(ctx, signCanvas.width, signCanvas.height, label, signIcon, fId, drawSignVectorIcon);
    signTexture.needsUpdate = true;
  }

  const signGroup = new THREE.Group();
  signGroup.position.set(0, 2.06, 0.24);
  signGroup.rotation.x = -0.10;
  cottageGroup.add(signGroup);

  [-0.38, 0.38].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.56, 8), cottageWoodMat);
    post.position.set(px, -0.44, -0.02);
    post.castShadow = true;
    signGroup.add(post);
  });

  const signBacking = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.52, 0.08), signBackingMat);
  signBacking.castShadow = true;
  signGroup.add(signBacking);
  signGroup.add(signOrnamentGroup);

  const signFaceMat = new THREE.MeshStandardMaterial({
    map: signTexture,
    emissive: 0xffffff,
    emissiveMap: signTexture,
    emissiveIntensity: 0.22,
    roughness: 0.48,
  });
  const signFaceFront = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 0.46), signFaceMat);
  signFaceFront.position.z = 0.044;
  signGroup.add(signFaceFront);

  buildHouseArchitecture('cottage', 'coral');
  drawHouseSignboard('Khu Vườn Mây', 'none', 'wood');

  const houseHitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 2.65, 1.66),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  houseHitMesh.position.set(0, 1.28, 0.04);
  houseHitMesh.userData = { isHouse: true };
  cottageGroup.add(houseHitMesh);

  let houseBounce = 0;
  let houseHovered = false;

  // =========================================================================
  // PERSONALIZATION 3D LAYERS: PETS, GUARD DOG, SKY EFFECTS, DECOR
  // =========================================================================
  const petGroup = new THREE.Group();
  worldGroup.add(petGroup);
  const guardDogGroup = new THREE.Group();
  worldGroup.add(guardDogGroup);
  const skyEffectGroup = new THREE.Group();
  worldGroup.add(skyEffectGroup);
  const decorGroup = new THREE.Group();
  worldGroup.add(decorGroup);
  const biomeGroup = new THREE.Group();
  worldGroup.add(biomeGroup);

  let activePetsKey = '';
  const activeGroundAgentsMap = new Map(); // speciesId -> agent (preserved across toggles!)
  let activePetMeta = { agents: [], dragon: null };
  let activeSkyEffect = 'none';
  let skyShaderAnim = { uniformsList: [], auroraKeyLight: null, auroraFillLight: null };
  let activeDecorKey = '';
  let activeDecorList = [];
  let decorAnim = { swingSeatPivot: null, koiFish: [], fireFlames: [], fireEmbers: [], balloonGrp: null };
  let biomeAnim = { crystals: [] };
  let activeHouseKey = 'cottage|coral';
  let activeBiome = '';
  let guardShieldMesh = null;

  function makeLimbPivot(x, y, z, geo, mat, footGeo = null, footMat = null, legLen = 0.22) {
    const piv = new THREE.Group();
    piv.position.set(x, y, z);
    const leg = new THREE.Mesh(geo, mat);
    leg.position.y = -legLen * 0.5;
    leg.castShadow = true;
    piv.add(leg);
    if (footGeo && footMat) {
      const ft = new THREE.Mesh(footGeo, footMat);
      ft.position.set(0, -legLen, 0.02);
      piv.add(ft);
    }
    return piv;
  }

  function addCuteEyes(parent, eyeX, eyeY, eyeZ, irisHex = 0x1e293b, radius = 0.032, glow = false) {
    const irisMat = glow
      ? new THREE.MeshStandardMaterial({ color: irisHex, emissive: irisHex, emissiveIntensity: 0.65, roughness: 0.2 })
      : new THREE.MeshStandardMaterial({ color: irisHex, roughness: 0.2, metalness: 0.1 });
    const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    [-eyeX, eyeX].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), irisMat);
      eye.position.set(ex, eyeY, eyeZ);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.36, 6, 6), shineMat);
      shine.position.set(ex + (ex > 0 ? -0.008 : 0.008), eyeY + radius * 0.32, eyeZ + radius * 0.78);
      parent.add(eye, shine);
    });
  }

  function buildCuteDogMesh(bodyHex = 0xea580c, accentHex = 0xfef3c7, scale = 1.0, breed = 'shiba') {
    const dg = new THREE.Group();
    const isCorgi = breed === 'corgi';
    const isHusky = breed === 'husky';

    const bMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.62 });
    const aMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.68 });
    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.6 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 });

    const legLen = isCorgi ? 0.14 : isHusky ? 0.26 : 0.20;
    const bodyY = legLen + 0.16;
    const bodyLen = isCorgi ? 0.42 : isHusky ? 0.36 : 0.30;
    const bodyRad = isCorgi ? 0.18 : 0.17;

    // Rounded sculpted torso + chest + fluffy belly
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(bodyRad, bodyLen, 8, 14), bMat);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, bodyY, 0);
    body.castShadow = true;

    const chest = new THREE.Mesh(new THREE.SphereGeometry(bodyRad * 0.94, 12, 10), aMat);
    chest.scale.set(0.95, 0.95, 0.85);
    chest.position.set(0, bodyY - 0.02, bodyLen * 0.48);

    const belly = new THREE.Mesh(new THREE.CapsuleGeometry(bodyRad * 0.72, bodyLen * 0.85, 6, 10), aMat);
    belly.rotation.x = Math.PI / 2;
    belly.position.set(0, bodyY - 0.07, 0);
    dg.add(body, chest, belly);

    if (isCorgi) {
      // Signature fluffy white corgi rump!
      const rump = new THREE.Mesh(new THREE.SphereGeometry(bodyRad * 0.96, 12, 10), aMat);
      rump.scale.set(1.05, 0.96, 0.8);
      rump.position.set(0, bodyY - 0.01, -bodyLen * 0.56);
      dg.add(rump);
    }

    // Collar + golden bell
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.026, 8, 16),
      new THREE.MeshStandardMaterial({ color: isHusky ? 0x0284c7 : 0xef4444, roughness: 0.45 })
    );
    collar.rotation.x = Math.PI / 2 - 0.35;
    collar.position.set(0, bodyY + 0.11, bodyLen * 0.52);
    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.25 })
    );
    bell.position.set(0, bodyY + 0.04, bodyLen * 0.66);
    dg.add(collar, bell);

    // Sculpted Head Pivot
    const headPivot = new THREE.Group();
    headPivot.position.set(0, bodyY + 0.20, bodyLen * 0.58);
    dg.add(headPivot);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), bMat);
    head.scale.set(1.04, 0.96, 1.0);
    head.castShadow = true;
    headPivot.add(head);

    // Chubby cheeks / white mask
    const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), aMat);
    cheekL.position.set(-0.08, -0.04, 0.11);
    const cheekR = cheekL.clone();
    cheekR.position.x = 0.08;
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), aMat);
    snout.scale.set(1.0, 0.78, 1.28);
    snout.position.set(0, -0.04, 0.17);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), darkMat);
    nose.scale.set(1.2, 0.85, 0.9);
    nose.position.set(0, -0.015, 0.28);
    headPivot.add(cheekL, cheekR, snout, nose);

    if (isHusky) {
      // Crisp white husky forehead blaze
      const blaze = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), aMat);
      blaze.scale.set(0.65, 1.4, 0.5);
      blaze.position.set(0, 0.06, 0.165);
      headPivot.add(blaze);
    }

    addCuteEyes(headPivot, 0.082, 0.035, 0.16, isHusky ? 0x38bdf8 : 0x0f172a, 0.031, isHusky);

    // Expressive triangular ears with inner pink ear
    const earH = isCorgi ? 0.21 : isHusky ? 0.17 : 0.15;
    const earR = isCorgi ? 0.082 : 0.066;
    [-1, 1].forEach((side) => {
      const earGrp = new THREE.Group();
      earGrp.position.set(side * 0.115, 0.15, 0.0);
      earGrp.rotation.z = -side * (isCorgi ? 0.34 : 0.20);
      earGrp.rotation.x = 0.12;
      const outer = new THREE.Mesh(new THREE.ConeGeometry(earR, earH, 8), bMat);
      outer.position.y = earH * 0.45;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(earR * 0.55, earH * 0.7, 6), pinkMat);
      inner.position.set(0, earH * 0.4, 0.025);
      earGrp.add(outer, inner);
      headPivot.add(earGrp);
    });

    // Tail Pivot (curled Shiba tail / fluffy Husky tail / bobbed Corgi nub)
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, bodyY + 0.06, -bodyLen * 0.58);
    dg.add(tailPivot);
    if (isCorgi) {
      const nub = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), aMat);
      nub.position.set(0, 0.04, -0.04);
      tailPivot.add(nub);
    } else if (breed === 'shiba') {
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.038, 8, 14, Math.PI * 1.45), bMat);
      curl.rotation.y = Math.PI / 2;
      curl.position.set(0, 0.11, -0.04);
      tailPivot.add(curl);
    } else {
      const tMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 6, 10), bMat);
      tMesh.rotation.x = -0.75;
      tMesh.position.set(0, 0.13, -0.09);
      const tTip = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), aMat);
      tTip.position.set(0, 0.22, -0.17);
      tailPivot.add(tMesh, tTip);
    }

    // 4 articulated legs
    const legGeo = new THREE.CapsuleGeometry(0.048, Math.max(0.05, legLen - 0.08), 5, 8);
    const footGeo = new THREE.SphereGeometry(0.052, 8, 6);
    const legZ = bodyLen * 0.42;
    const legFL = makeLimbPivot(-0.10, legLen + 0.03, legZ, legGeo, bMat, footGeo, aMat, legLen);
    const legFR = makeLimbPivot(0.10, legLen + 0.03, legZ, legGeo, bMat, footGeo, aMat, legLen);
    const legBL = makeLimbPivot(-0.10, legLen + 0.03, -legZ, legGeo, bMat, footGeo, aMat, legLen);
    const legBR = makeLimbPivot(0.10, legLen + 0.03, -legZ, legGeo, bMat, footGeo, aMat, legLen);
    dg.add(legFL, legFR, legBL, legBR);

    dg.userData = {
      tail: tailPivot,
      head: headPivot,
      legs: [legFL, legFR, legBL, legBR],
      baseY: 0.06,
      gait: isCorgi ? 'trot' : 'run',
    };
    dg.scale.setScalar(scale);
    return dg;
  }

  function buildCuteCatMesh(breed = 'calico') {
    const cg = new THREE.Group();
    const isRagdoll = breed === 'ragdoll';
    const whiteMat = new THREE.MeshStandardMaterial({ color: isRagdoll ? 0xfffbeb : 0xffffff, roughness: 0.62 });
    const pointMat = new THREE.MeshStandardMaterial({ color: isRagdoll ? 0x78716c : 0xf97316, roughness: 0.65 });
    const darkPatchMat = new THREE.MeshStandardMaterial({ color: isRagdoll ? 0x57534e : 0x1e293b, roughness: 0.6 });
    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.55 });
    const whiskMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });

    const legLen = 0.21;
    const bodyY = legLen + 0.14;

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.30, 8, 14), whiteMat);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, bodyY, 0);
    body.castShadow = true;
    cg.add(body);

    if (isRagdoll) {
      // Fluffy cream neck ruff
      const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), whiteMat);
      ruff.scale.set(1.05, 0.9, 0.85);
      ruff.position.set(0, bodyY + 0.04, 0.18);
      cg.add(ruff);
    } else {
      // Calico orange & black back patches
      const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), pointMat);
      p1.scale.set(1.05, 0.7, 1.15);
      p1.position.set(-0.04, bodyY + 0.06, 0.05);
      const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), darkPatchMat);
      p2.scale.set(1.0, 0.7, 1.1);
      p2.position.set(0.05, bodyY + 0.06, -0.10);
      cg.add(p1, p2);
    }

    const headPivot = new THREE.Group();
    headPivot.position.set(0, bodyY + 0.18, 0.24);
    cg.add(headPivot);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 12), whiteMat);
    head.scale.set(1.08, 0.95, 0.96);
    head.castShadow = true;
    headPivot.add(head);

    if (isRagdoll) {
      const mask = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), pointMat);
      mask.scale.set(1.15, 0.78, 0.55);
      mask.position.set(0, -0.01, 0.125);
      headPivot.add(mask);
    } else {
      const hp1 = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), pointMat);
      hp1.position.set(-0.08, 0.07, 0.04);
      const hp2 = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), darkPatchMat);
      hp2.position.set(0.08, 0.07, 0.02);
      headPivot.add(hp1, hp2);
    }

    // Pink triangle nose + cute whiskers
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.028, 3), pinkMat);
    nose.rotation.x = Math.PI;
    nose.position.set(0, -0.025, 0.18);
    headPivot.add(nose);
    [-1, 1].forEach((side) => {
      for (let w = -1; w <= 1; w += 2) {
        const wh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.008, 0.008), whiskMat);
        wh.position.set(side * 0.15, -0.03 + w * 0.018, 0.15);
        wh.rotation.z = side * w * 0.14;
        headPivot.add(wh);
      }
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.14, 6), side < 0 ? pointMat : darkPatchMat);
      ear.position.set(side * 0.115, 0.17, 0.0);
      ear.rotation.z = -side * 0.22;
      const inEar = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.09, 5), pinkMat);
      inEar.position.set(side * 0.115, 0.16, 0.022);
      inEar.rotation.z = -side * 0.22;
      headPivot.add(ear, inEar);
    });

    addCuteEyes(headPivot, 0.076, 0.02, 0.155, isRagdoll ? 0x0284c7 : 0x15803d, 0.033, isRagdoll);

    // Graceful S-curved cat tail
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, bodyY + 0.04, -0.22);
    cg.add(tailPivot);
    const t1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.22, 5, 8), isRagdoll ? pointMat : darkPatchMat);
    t1.rotation.x = -0.55;
    t1.position.set(0, 0.13, -0.07);
    const t2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.18, 5, 8), isRagdoll ? darkPatchMat : pointMat);
    t2.rotation.x = 0.22;
    t2.position.set(0, 0.30, -0.12);
    tailPivot.add(t1, t2);

    const legGeo = new THREE.CapsuleGeometry(0.038, legLen - 0.06, 5, 8);
    const pawGeo = new THREE.SphereGeometry(0.044, 8, 6);
    const pawMat = isRagdoll ? pointMat : whiteMat;
    const legFL = makeLimbPivot(-0.085, legLen + 0.03, 0.14, legGeo, whiteMat, pawGeo, pawMat, legLen);
    const legFR = makeLimbPivot(0.085, legLen + 0.03, 0.14, legGeo, whiteMat, pawGeo, pawMat, legLen);
    const legBL = makeLimbPivot(-0.085, legLen + 0.03, -0.14, legGeo, whiteMat, pawGeo, pawMat, legLen);
    const legBR = makeLimbPivot(0.085, legLen + 0.03, -0.14, legGeo, whiteMat, pawGeo, pawMat, legLen);
    cg.add(legFL, legFR, legBL, legBR);

    cg.userData = { tail: tailPivot, head: headPivot, legs: [legFL, legFR, legBL, legBR], baseY: 0.06, gait: 'grace' };
    cg.scale.setScalar(1.05);
    return cg;
  }

  function buildCuteFoxMesh() {
    const fg = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.58 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });

    const legLen = 0.24;
    const bodyY = legLen + 0.15;

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.36, 8, 14), furMat);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, bodyY, 0);
    body.castShadow = true;
    const bib = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), whiteMat);
    bib.scale.set(0.95, 1.05, 0.78);
    bib.position.set(0, bodyY - 0.01, 0.20);
    fg.add(body, bib);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, bodyY + 0.18, 0.28);
    fg.add(headPivot);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), furMat);
    head.scale.set(1.12, 0.92, 1.02);
    head.castShadow = true;
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 10), furMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.03, 0.20);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), whiteMat);
    cheek.scale.set(1.25, 0.68, 0.85);
    cheek.position.set(0, -0.055, 0.08);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), darkMat);
    nose.position.set(0, -0.028, 0.31);
    headPivot.add(head, snout, cheek, nose);

    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.21, 7), furMat);
      ear.position.set(side * 0.115, 0.19, -0.01);
      ear.rotation.z = -side * 0.24;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.085, 7), darkMat);
      tip.position.set(side * 0.132, 0.26, -0.01);
      tip.rotation.z = -side * 0.24;
      headPivot.add(ear, tip);
    });
    addCuteEyes(headPivot, 0.078, 0.028, 0.145, 0x0f172a, 0.029, false);

    // Big signature fluffy fox brush tail with snow-white tip!
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, bodyY + 0.02, -0.24);
    fg.add(tailPivot);
    const tBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.34, 8, 12), furMat);
    tBase.rotation.x = Math.PI / 2 + 0.26;
    tBase.position.set(0, 0.06, -0.22);
    tBase.castShadow = true;
    const tTip = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.22, 10), whiteMat);
    tTip.rotation.x = -Math.PI / 2 + 0.26;
    tTip.position.set(0, 0.13, -0.44);
    tailPivot.add(tBase, tTip);

    const legGeo = new THREE.CapsuleGeometry(0.038, legLen - 0.06, 5, 8);
    const sockGeo = new THREE.SphereGeometry(0.044, 8, 6);
    const legFL = makeLimbPivot(-0.09, legLen + 0.03, 0.16, legGeo, darkMat, sockGeo, darkMat, legLen);
    const legFR = makeLimbPivot(0.09, legLen + 0.03, 0.16, legGeo, darkMat, sockGeo, darkMat, legLen);
    const legBL = makeLimbPivot(-0.09, legLen + 0.03, -0.16, legGeo, darkMat, sockGeo, darkMat, legLen);
    const legBR = makeLimbPivot(0.09, legLen + 0.03, -0.16, legGeo, darkMat, sockGeo, darkMat, legLen);
    fg.add(legFL, legFR, legBL, legBR);

    fg.userData = { tail: tailPivot, head: headPivot, legs: [legFL, legFR, legBL, legBR], baseY: 0.06, gait: 'run' };
    fg.scale.setScalar(1.06);
    return fg;
  }

  function buildCuteHorseMesh() {
    const hg = new THREE.Group();
    const coatMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.48 });
    const maneMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.55 });
    const muzzleMat = new THREE.MeshStandardMaterial({ color: 0xfde2e4, roughness: 0.6 });
    const hoofMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 });

    const legLen = 0.44;
    const bodyY = legLen + 0.18;

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.20, 0.46, 10, 16), coatMat);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, bodyY, 0);
    body.castShadow = true;
    hg.add(body);

    // Graceful arched neck + flowing golden mane tufts
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, bodyY + 0.06, 0.28);
    hg.add(neckPivot);

    const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.34, 8, 12), coatMat);
    neck.position.set(0, 0.22, 0.09);
    neck.rotation.x = 0.42;
    neck.castShadow = true;
    neckPivot.add(neck);

    for (let m = 0; m < 5; m++) {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.068 - m * 0.005, 8, 8), maneMat);
      tuft.scale.set(0.65, 1.15, 1.25);
      tuft.position.set(0, 0.08 + m * 0.09, -0.02 + m * 0.032);
      neckPivot.add(tuft);
    }

    // Sculpted horse head + ears + golden forelock
    const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.20, 8, 12), coatMat);
    head.rotation.x = Math.PI / 2 + 0.36;
    head.position.set(0, 0.40, 0.26);
    head.castShadow = true;
    const muz = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), muzzleMat);
    muz.scale.set(0.95, 0.85, 1.05);
    muz.position.set(0, 0.34, 0.39);
    const forelock = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 7), maneMat);
    forelock.rotation.x = 0.7;
    forelock.position.set(0, 0.50, 0.25);
    neckPivot.add(head, muz, forelock);

    [-0.075, 0.075].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.12, 6), coatMat);
      ear.position.set(ex, 0.54, 0.17);
      ear.rotation.z = ex < 0 ? 0.16 : -0.16;
      neckPivot.add(ear);
    });
    addCuteEyes(neckPivot, 0.085, 0.43, 0.26, 0x1e293b, 0.028, false);

    // Flowing golden horse tail
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, bodyY + 0.06, -0.34);
    hg.add(tailPivot);
    const tail1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.32, 6, 10), maneMat);
    tail1.rotation.x = 0.42;
    tail1.position.set(0, -0.12, -0.12);
    const tail2 = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.24, 8), maneMat);
    tail2.rotation.x = Math.PI + 0.25;
    tail2.position.set(0, -0.32, -0.20);
    tailPivot.add(tail1, tail2);

    // 4 slender articulated horse legs with hooves
    const legGeo = new THREE.CapsuleGeometry(0.044, legLen - 0.10, 5, 8);
    const hoofGeo = new THREE.CylinderGeometry(0.046, 0.052, 0.07, 8);
    const legFL = makeLimbPivot(-0.11, legLen + 0.05, 0.24, legGeo, coatMat, hoofGeo, hoofMat, legLen);
    const legFR = makeLimbPivot(0.11, legLen + 0.05, 0.24, legGeo, coatMat, hoofGeo, hoofMat, legLen);
    const legBL = makeLimbPivot(-0.11, legLen + 0.05, -0.24, legGeo, coatMat, hoofGeo, hoofMat, legLen);
    const legBR = makeLimbPivot(0.11, legLen + 0.05, -0.24, legGeo, coatMat, hoofGeo, hoofMat, legLen);
    hg.add(legFL, legFR, legBL, legBR);

    hg.userData = { tail: tailPivot, head: neckPivot, legs: [legFL, legFR, legBL, legBR], baseY: 0.06, gait: 'gallop' };
    hg.scale.setScalar(1.0);
    return hg;
  }

  function buildCuteBunnyMesh() {
    const bg = new THREE.Group();
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.55 });

    const bBody = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), whiteMat);
    bBody.scale.set(0.95, 0.88, 1.22);
    bBody.position.y = 0.21;
    bBody.castShadow = true;

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.37, 0.19);
    const bHead = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), whiteMat);
    bHead.castShadow = true;
    const bNose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), pinkMat);
    bNose.position.set(0, -0.015, 0.165);
    headPivot.add(bHead, bNose);

    [-0.062, 0.062].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.19, 5, 10), whiteMat);
      ear.position.set(ex, 0.22, -0.02);
      ear.rotation.z = ex < 0 ? 0.14 : -0.14;
      const inEar = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.13, 4, 8), pinkMat);
      inEar.position.set(ex, 0.22, 0.008);
      inEar.rotation.z = ex < 0 ? 0.14 : -0.14;
      headPivot.add(ear, inEar);
    });
    addCuteEyes(headPivot, 0.072, 0.022, 0.145, 0x1e293b, 0.028, false);

    const bTail = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), whiteMat);
    bTail.position.set(0, 0.21, -0.26);

    const legGeo = new THREE.SphereGeometry(0.065, 8, 6);
    const legFL = makeLimbPivot(-0.10, 0.10, 0.14, legGeo, whiteMat, null, null, 0.06);
    const legFR = makeLimbPivot(0.10, 0.10, 0.14, legGeo, whiteMat, null, null, 0.06);
    const legBL = makeLimbPivot(-0.12, 0.12, -0.12, legGeo, whiteMat, null, null, 0.08);
    const legBR = makeLimbPivot(0.12, 0.12, -0.12, legGeo, whiteMat, null, null, 0.08);
    bg.add(bBody, headPivot, bTail, legFL, legFR, legBL, legBR);

    bg.userData = { tail: bTail, head: headPivot, legs: [legFL, legFR, legBL, legBR], baseY: 0.06, gait: 'hop' };
    bg.scale.setScalar(1.06);
    return bg;
  }

  function buildMajesticDragonMesh() {
    const dr = new THREE.Group();
    const emeraldMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x047857,
      emissiveIntensity: 0.28,
      roughness: 0.32,
      metalness: 0.22,
    });
    const darkScaleMat = new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.38, metalness: 0.28 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
      metalness: 0.65,
      roughness: 0.24,
    });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 });
    const wingMemMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.42,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.86,
      roughness: 0.28,
    });

    // Sculpted sinuous spine segments (chest -> tapered tail) that wave gracefully in flight!
    const spineSegs = [];
    const segSpecs = [
      { z: 0.22, y: 0.04, r: 0.19, ridge: true },
      { z: 0.0, y: 0.02, r: 0.21, ridge: true },
      { z: -0.22, y: 0.0, r: 0.17, ridge: true },
      { z: -0.44, y: -0.02, r: 0.135, ridge: true },
      { z: -0.64, y: -0.03, r: 0.105, ridge: true },
      { z: -0.82, y: -0.03, r: 0.08, ridge: true },
      { z: -0.98, y: -0.02, r: 0.058, ridge: false },
    ];
    segSpecs.forEach((s, idx) => {
      const segGrp = new THREE.Group();
      segGrp.position.set(0, s.y, s.z);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(s.r, 12, 10), emeraldMat);
      orb.scale.set(0.95, 0.92, 1.35);
      orb.castShadow = true;
      segGrp.add(orb);
      if (idx < 3) {
        const bel = new THREE.Mesh(new THREE.SphereGeometry(s.r * 0.78, 10, 8), bellyMat);
        bel.scale.set(0.88, 0.65, 1.25);
        bel.position.y = -s.r * 0.42;
        segGrp.add(bel);
      }
      if (s.ridge) {
        const fin = new THREE.Mesh(new THREE.ConeGeometry(s.r * 0.28, s.r * 0.95, 4), goldMat);
        fin.position.set(0, s.r * 0.96, 0);
        fin.rotation.x = -0.32;
        segGrp.add(fin);
      }
      if (idx === segSpecs.length - 1) {
        // Crystal arrowhead tail spade
        const spade = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldMat);
        spade.scale.set(1.2, 0.35, 1.6);
        spade.position.set(0, 0, -0.14);
        segGrp.add(spade);
      }
      segGrp.userData = { baseY: s.y, idx };
      dr.add(segGrp);
      spineSegs.push(segGrp);
    });

    // Arched dragon neck + sculpted horned head
    const headGrp = new THREE.Group();
    headGrp.position.set(0, 0.22, 0.50);
    dr.add(headGrp);

    const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.24, 8, 10), emeraldMat);
    neck.rotation.x = 0.65;
    neck.position.set(0, -0.07, -0.14);
    headGrp.add(neck);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), emeraldMat);
    skull.scale.set(1.0, 0.86, 1.22);
    const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.18, 6, 10), emeraldMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.03, 0.18);
    const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), bellyMat);
    jaw.scale.set(1.0, 0.6, 1.5);
    jaw.position.set(0, -0.09, 0.15);
    headGrp.add(skull, snout, jaw);

    // Glowing amber dragon eyes + swept-back golden horns + whiskers
    addCuteEyes(headGrp, 0.095, 0.035, 0.13, 0xfbbf24, 0.034, true);
    [-1, 1].forEach((side) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.26, 7), goldMat);
      horn.position.set(side * 0.09, 0.14, -0.08);
      horn.rotation.x = -0.82;
      horn.rotation.z = -side * 0.22;
      const whisker = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.18, 4, 6), goldMat);
      whisker.position.set(side * 0.13, -0.04, 0.22);
      whisker.rotation.z = side * 1.15;
      whisker.rotation.y = -side * 0.45;
      headGrp.add(horn, whisker);
    });

    // Sculpted fantasy scalloped dragon wings (THREE.Shape!)
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.quadraticCurveTo(0.42, 0.36, 0.96, 0.22);
    wingShape.quadraticCurveTo(0.76, -0.06, 0.66, -0.26);
    wingShape.quadraticCurveTo(0.46, -0.10, 0.36, -0.28);
    wingShape.quadraticCurveTo(0.18, -0.08, 0, -0.22);
    wingShape.closePath();
    const wingGeo = new THREE.ShapeGeometry(wingShape, 12);

    const makeWingPivot = (side) => {
      const wp = new THREE.Group();
      wp.position.set(side * 0.14, 0.12, 0.12);
      const mem = new THREE.Mesh(wingGeo, wingMemMat);
      mem.rotation.x = -Math.PI / 2;
      if (side < 0) mem.scale.x = -1;
      const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.96, 6), darkScaleMat);
      spar.rotation.z = side * (Math.PI / 2 - 0.18);
      spar.position.set(side * 0.47, 0.04, -0.14);
      wp.add(mem, spar);
      return wp;
    };
    const wL = makeWingPivot(-1);
    const wR = makeWingPivot(1);
    dr.add(wL, wR);

    // 4 small tucked flying claws
    [
      [-0.14, -0.14, 0.16],
      [0.14, -0.14, 0.16],
      [-0.12, -0.14, -0.18],
      [0.12, -0.14, -0.18],
    ].forEach(([cx, cy, cz]) => {
      const claw = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.09, 4, 6), darkScaleMat);
      claw.position.set(cx, cy, cz);
      claw.rotation.x = 0.65;
      dr.add(claw);
    });

    // Shimmering emerald sparkle trail orbs behind the dragon
    const trail = [];
    const trailMat = new THREE.MeshBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.78 });
    for (let i = 0; i < 6; i++) {
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.055 - i * 0.006, 0), trailMat);
      petGroup.add(orb);
      trail.push(orb);
    }

    dr.scale.setScalar(1.08);
    return { mesh: dr, wL, wR, spineSegs, headGrp, trail };
  }

  function syncPet3D(petsInput) {
    const rawList = Array.isArray(petsInput) ? petsInput : petsInput ? [petsInput] : [];
    const list = [...new Set(rawList.map((s) => String(s || '').trim()).filter((s) => s && s !== 'none' && s !== 'fireflies'))].sort();
    const ownerKey = String(
      currentGarden?.ownerId || currentGarden?.userId || currentGarden?.username || currentGarden?.ownerName || 'garden'
    );
    for (const ag of activeGroundAgentsMap.values()) {
      if (ag.ownerKey !== ownerKey) {
        ag.ownerKey = ownerKey;
        ag.sleepCheckClock = 0;
      }
    }
    const key = list.join(',');
    if (key === activePetsKey) return;
    activePetsKey = key;

    const wantSet = new Set(list);

    // 1. Diff Eastern Celestial Dragon (keep flying smoothly if already active!)
    if (wantSet.has('dragon')) {
      if (!activePetMeta.dragon) {
        const built = buildEasternDragonMesh(petGroup);
        petGroup.add(built.mesh);
        activePetMeta.dragon = built;
      }
    } else if (activePetMeta.dragon) {
      petGroup.remove(activePetMeta.dragon.mesh);
      if (Array.isArray(activePetMeta.dragon.trail)) {
        activePetMeta.dragon.trail.forEach((orb) => petGroup.remove(orb));
      }
      if (Array.isArray(activePetMeta.dragon.firePool)) {
        activePetMeta.dragon.firePool.forEach((fp) => petGroup.remove(fp.mesh));
      }
      activePetMeta.dragon = null;
    }

    // 2. Remove ONLY ground pets that were explicitly turned OFF (other pets keep walking/sleeping untouched!)
    for (const [spId, ag] of activeGroundAgentsMap.entries()) {
      if (!wantSet.has(spId)) {
        petGroup.remove(ag.mesh);
        if (ag.bedMesh) petGroup.remove(ag.bedMesh);
        if (Array.isArray(ag.zSprites)) ag.zSprites.forEach((z) => petGroup.remove(z));
        activeGroundAgentsMap.delete(spId);
      }
    }

    const wrapGroundPet = (inner, species, scaleFactor = 0.68) => {
      const wrap = new THREE.Group();
      inner.scale.setScalar(scaleFactor);
      wrap.add(inner);
      wrap.userData = {
        ...inner.userData,
        bodyRoot: inner,
        species,
      };
      return wrap;
    };

    const groundSpecs = [
      { id: 'shiba', speed: 1.45, build: () => wrapGroundPet(buildCuteDogMesh(0xea580c, 0xfef3c7, 1.0, 'shiba'), 'shiba', 0.50) },
      { id: 'corgi', speed: 1.28, build: () => wrapGroundPet(buildCuteDogMesh(0xf59e0b, 0xffffff, 1.0, 'corgi'), 'corgi', 0.49) },
      { id: 'husky', speed: 1.62, build: () => wrapGroundPet(buildCuteDogMesh(0x475569, 0xffffff, 1.04, 'husky'), 'husky', 0.53) },
      { id: 'calico', speed: 1.38, build: () => wrapGroundPet(buildCuteCatMesh('calico'), 'calico', 0.49) },
      { id: 'ragdoll', speed: 1.26, build: () => wrapGroundPet(buildCuteCatMesh('ragdoll'), 'ragdoll', 0.49) },
      { id: 'fox', speed: 1.68, build: () => wrapGroundPet(buildCuteFoxMesh(), 'fox', 0.51) },
      { id: 'bunny', speed: 1.36, build: () => wrapGroundPet(buildCuteBunnyMesh(), 'bunny', 0.46) },
      { id: 'horse', speed: 1.85, build: () => buildGracefulHorseMesh() },
    ];

    // 3. Spawn ONLY newly added ground pets (in random alive states, obstacle-free!)
    const initObs = [...baseStaticObstacles];
    activeDecorList.forEach((dId) => {
      if (DECOR_OBSTACLES[dId]) initObs.push(DECOR_OBSTACLES[dId]);
    });
    if (activeBiome && activeBiome !== 'meadow') {
      BIOME_TREE_SPOTS.forEach(([tx, , tz, tr]) => {
        initObs.push({ tier: tr, x: tx, z: tz, r: 0.72 });
      });
    }
    groundSpecs.forEach((sp) => {
      if (!wantSet.has(sp.id) || activeGroundAgentsMap.has(sp.id)) return;
      const mesh = sp.build();
      const bedInfo = PET_SLEEP_SPOTS[sp.id] || PET_SLEEP_SPOTS.shiba;
      const bedMesh = createPetBedMesh(bedInfo.col);
      if (sp.id !== 'horse') bedMesh.scale.setScalar(0.84);
      bedMesh.position.set(bedInfo.x, bedInfo.y, bedInfo.z);
      petGroup.add(bedMesh, mesh);
      const agent = createMultiTierPetAgent({
        species: sp.id,
        mesh,
        speed: sp.speed,
        bedMesh,
        petGroup,
        initialObstacles: initObs,
        existingAgents: Array.from(activeGroundAgentsMap.values()),
        ownerKey,
      });
      activeGroundAgentsMap.set(sp.id, agent);
    });

    activePetMeta.agents = Array.from(activeGroundAgentsMap.values());
  }

  let activeGuardOn = false;
  function syncGuardDog3D(isOn) {
    const flag = Boolean(isOn);
    if (flag === activeGuardOn) return;
    activeGuardOn = flag;
    while (guardDogGroup.children.length) guardDogGroup.remove(guardDogGroup.children[0]);
    guardShieldMesh = null;
    if (!flag) return;
    const guard = buildCuteDogMesh(0x334155, 0xf59e0b, 0.72);
    guard.position.set(-1.62, 0.88, 1.88);
    guard.rotation.y = 0.42;
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.028, 6, 14),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.7 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.28, 0.17);
    guard.add(collar);
    const shield = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 })
    );
    shield.position.set(-1.62, 1.66, 1.88);
    guardShieldMesh = shield;
    guardDogGroup.add(guard, shield);
  }

  function syncSkyEffect3D(eff) {
    const next = eff || 'none';
    if (next === activeSkyEffect) return;
    activeSkyEffect = next;
    skyShaderAnim = buildSkyEffectShader(next, skyEffectGroup);
  }

  function syncDecor3D(decorArr) {
    const list = Array.isArray(decorArr) ? [...decorArr].sort() : [];
    const key = list.join(',');
    if (key === activeDecorKey) return;
    activeDecorKey = key;
    activeDecorList = list;
    decorAnim = buildDecorAccessories(list, decorGroup, {
      cottageWoodMat,
      cottageDoorMat,
      stoneMat,
      cottageGoldMat,
      cottageWindowMat,
    });
  }

  const biomeTexCache = {};
  function getBiomeGroundTex(themeId) {
    if (biomeTexCache[themeId]) return biomeTexCache[themeId];
    const palettes = {
      meadow: ['#5ec45d', '#74d86e', '#4cb050', '#8ce87c'],
      sakura: ['#86c97a', '#f9a8d4', '#a3d977', '#fbcfe8'],
      autumn: ['#d99b38', '#f59e0b', '#c26d27', '#fbbf24'],
      snow: ['#eef6ff', '#ffffff', '#dbeafe', '#e0f2fe'],
      galaxy: ['#2e2466', '#4c1d95', '#1e1b4b', '#818cf8'],
    };
    const pal = palettes[themeId] || palettes.meadow;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = pal[0];
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const r = themeId === 'galaxy' ? 0.8 + Math.random() * 1.8 : 1 + Math.random() * 3;
      ctx.fillStyle = pal[1 + (i % 3)];
      ctx.globalAlpha = themeId === 'galaxy' ? 0.45 : 0.34;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
    biomeTexCache[themeId] = tex;
    return tex;
  }

  function applyIslandBiome(themeId) {
    const next = themeId || 'meadow';
    if (next === activeBiome) return;
    activeBiome = next;
    const presets = {
      meadow: { g1: 0xffffff, g2: 0xe6ffe6, b1: 0x22c55e, b2: 0x4ade80, amb: 0xfef08a, rock: 0xffffff },
      sakura: { g1: 0xffffff, g2: 0xffe4f0, b1: 0xf472b6, b2: 0xfbcfe8, amb: 0xf9a8d4, rock: 0xf5d0fe },
      autumn: { g1: 0xffffff, g2: 0xfef3c7, b1: 0xea580c, b2: 0xfb923c, amb: 0xfdba74, rock: 0xfed7aa },
      snow: { g1: 0xffffff, g2: 0xf0f9ff, b1: 0x0f766e, b2: 0xe0f2fe, amb: 0xffffff, rock: 0xbae6fd },
      galaxy: { g1: 0xffffff, g2: 0xc4b5fd, b1: 0xa855f7, b2: 0x38bdf8, amb: 0xe879f9, rock: 0x818cf8 },
    };
    const p = presets[next] || presets.meadow;
    const bTex = getBiomeGroundTex(next);
    grassMat.map = bTex;
    grassBrightMat.map = bTex;
    grassMat.needsUpdate = true;
    grassBrightMat.needsUpdate = true;
    grassMat.color.setHex(p.g1);
    grassBrightMat.color.setHex(p.g2);
    rockMat.color.setHex(p.rock);
    bushMat.color.setHex(p.b1);
    bushLightMat.color.setHex(p.b2);
    ambMat.color.setHex(p.amb);
    biomeAnim = buildBiomeEnvironment(next, biomeGroup, { stoneMat, cottageWoodMat });
  }

  function createWorm3DMesh() {
    const wg = new THREE.Group();
    const wMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, emissive: 0x4d7c0f, emissiveIntensity: 0.35, roughness: 0.45 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(new THREE.SphereGeometry(0.072 - i * 0.008, 8, 8), wMat);
      seg.position.set(0.46, 0.56 + Math.sin(i * 1.1) * 0.03, (i - 1.5) * 0.11);
      wg.add(seg);
    }
    const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeMat);
    e1.position.set(0.51, 0.60, -0.18);
    const e2 = e1.clone();
    e2.position.x = 0.42;
    wg.add(e1, e2);
    wg.userData.wormOrbit = true;
    return wg;
  }

  function createWeeds3DMesh() {
    const wg = new THREE.Group();
    const weedMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.85 });
    const darkWeed = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.9 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const clump = new THREE.Group();
      clump.position.set(Math.cos(a) * 0.54, 0.18, Math.sin(a) * 0.54);
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.28 + (b % 2) * 0.1, 4), b % 2 === 0 ? weedMat : darkWeed);
        blade.position.set((b - 1) * 0.05, 0.12, 0);
        blade.rotation.z = (b - 1) * 0.36;
        clump.add(blade);
      }
      wg.add(clump);
    }
    return wg;
  }

  // Animated Miniature Windmill on back-left of Tier 2 (-4.45, 0.88, -2.15) — zero clipping with trees or cliff!
  const windmillGroup = new THREE.Group();
  windmillGroup.position.set(-4.45, 0.88, -2.15);
  windmillGroup.rotation.y = 0.58;
  const wmTower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.48, 1.48, 12),
    new THREE.MeshStandardMaterial({ color: 0xfef9ec, roughness: 0.72 })
  );
  wmTower.position.y = 0.74;
  wmTower.castShadow = true;
  const wmRoof = new THREE.Mesh(
    new THREE.ConeGeometry(0.46, 0.56, 12),
    new THREE.MeshStandardMaterial({ color: 0xd97757, roughness: 0.65 })
  );
  wmRoof.position.y = 1.74;
  wmRoof.castShadow = true;
  const wmDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.42, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
  );
  wmDoor.position.set(0, 0.21, 0.44);
  const wmBlades = new THREE.Group();
  wmBlades.position.set(0, 1.28, 0.42);
  const wmHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.12, 10),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
  );
  wmHub.rotation.x = Math.PI / 2;
  wmBlades.add(wmHub);
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.55, side: THREE.DoubleSide });
  const sparMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 });
  for (let b = 0; b < 4; b++) {
    const arm = new THREE.Group();
    arm.rotation.z = (b * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.92, 0.04), sparMat);
    spar.position.y = 0.46;
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 0.02), sailMat);
    sail.position.set(0.14, 0.54, 0.01);
    sail.castShadow = true;
    arm.add(spar, sail);
    wmBlades.add(arm);
  }
  windmillGroup.add(wmTower, wmRoof, wmDoor, wmBlades);
  worldGroup.add(windmillGroup);

  // Glowing Stone Garden Lanterns flanking stairs (auto-glow warmly at sunset & night!)
  const lanternCoreMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.35,
    roughness: 0.25,
  });
  const lanternLights = [];
  [
    [-1.08, 0.06, 5.85],
    [1.08, 0.06, 5.85],
    [-0.95, 0.88, 1.16],
    [0.95, 0.88, 1.16],
  ].forEach(([lx, ly, lz], idx) => {
    const lg = new THREE.Group();
    lg.position.set(lx, ly, lz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, 0.42, 8), stoneMat);
    post.position.y = 0.21;
    post.castShadow = true;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), lanternCoreMat);
    box.position.y = 0.5;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.14, 4), stoneMat);
    cap.position.y = 0.66;
    cap.rotation.y = Math.PI / 4;
    lg.add(post, box, cap);
    if (idx < 2) {
      const pl = new THREE.PointLight(0xfbbf24, 0.0, 5.5);
      pl.position.set(0, 0.55, 0);
      lg.add(pl);
      lanternLights.push(pl);
    }
    worldGroup.add(lg);
  });

  // Cute lush bushes, wildflowers & hanging cliff vines around the expanded island rim
  const fenceWoodMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.68 });
  const bushLightMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.62 });
  const flowerColors = [0xfef08a, 0xf9a8d4, 0x93c5fd, 0xffffff];
  const bushPositions = [
    [-1.25, 0.16, 8.25],
    [1.25, 0.16, 8.25],
    [-7.25, 0.16, 4.55],
    [7.25, 0.16, 4.55],
    [3.15, 0.98, 2.45],
    [-2.42, 1.78, -3.82],
    [2.42, 1.78, -3.82],
  ];
  bushPositions.forEach(([bx, by, bz], idx) => {
    const bGrp = new THREE.Group();
    const m1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 1), idx % 2 === 0 ? bushMat : bushLightMat);
    const m2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), bushLightMat);
    m2.position.set(0.22, -0.05, 0.15);
    const m3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 1), bushMat);
    m3.position.set(-0.2, -0.06, 0.12);
    const fl = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 6, 6),
      new THREE.MeshBasicMaterial({ color: flowerColors[idx % flowerColors.length] })
    );
    fl.position.set(0.08, 0.24, 0.16);
    bGrp.add(m1, m2, m3, fl);
    bGrp.position.set(bx, by, bz);
    bGrp.traverse((o) => {
      if (o.isMesh) o.castShadow = true;
    });
    worldGroup.add(bGrp);
  });

  // Base static obstacles registry so roaming pets NEVER walk through pots, bushes, windmill, lanterns or house!
  const baseStaticObstacles = [
    ...SLOT_POSITIONS.map((p) => ({ tier: p.tier - 1, x: p.x, z: p.z, r: 0.84 })),
    { tier: 2, x: 0, z: -4.75, r: 1.24 }, // Summit house
    { tier: 1, x: -4.45, z: -2.15, r: 0.86 }, // Windmill
    ...bushPositions.map(([bx, by, bz]) => ({ tier: by > 1.3 ? 2 : by > 0.5 ? 1 : 0, x: bx, z: bz, r: 0.46 })),
    { tier: 0, x: -1.08, z: 5.85, r: 0.28 },
    { tier: 0, x: 1.08, z: 5.85, r: 0.28 },
    { tier: 1, x: -0.95, z: 1.16, r: 0.28 },
    { tier: 1, x: 0.95, z: 1.16, r: 0.28 },
  ];

  // Hanging emerald cliff vines draped along expanded Tier 1 outer rim
  for (let v = 0; v < 12; v++) {
    const a = (v / 12) * Math.PI * 2 + 0.3;
    const vx = Math.cos(a) * 9.88;
    const vz = Math.sin(a) * 9.88;
    const vLen = 0.72 + (v % 3) * 0.38;
    const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.02, vLen, 6), bushMat);
    vine.position.set(vx, -0.38 - vLen / 2, vz);
    worldGroup.add(vine);
  }

  // Mini white wooden fence arcs at outer sides of expanded Tier 1
  for (const side of [-1, 1]) {
    for (let f = 0; f < 4; f++) {
      const a = side * (1.02 + f * 0.14);
      const px = Math.sin(a) * 9.72;
      const pz = Math.cos(a) * 9.72;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.11), fenceWoodMat);
      post.position.set(px, 0.24, pz);
      post.castShadow = true;
      worldGroup.add(post);
    }
  }

  // Soaring White Sky-Birds circling high above the island
  const skyBirds = [];
  const birdMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  for (let b = 0; b < 3; b++) {
    const bg = new THREE.Group();
    const wL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.12), birdMat);
    wL.position.x = -0.16;
    const wR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.12), birdMat);
    wR.position.x = 0.16;
    bg.add(wL, wR);
    bg.userData = { wL, wR, radius: 6.2 + b * 1.4, y: 5.2 + b * 0.7, speed: 0.34 + b * 0.07, phase: b * 2.2 };
    worldGroup.add(bg);
    skyBirds.push(bg);
  }

  // Soft fluffy cumulus 3D Cloud Sea around & beneath the island (clustered organic puffs)
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.95,
  });
  const clouds = [];
  const puffLayouts = [
    [
      [0, 0.25, 0, 1.05],
      [-0.85, -0.02, 0.18, 0.78],
      [0.88, -0.04, -0.15, 0.82],
      [0.12, 0.02, 0.68, 0.72],
      [-0.28, 0.05, -0.62, 0.7],
    ],
    [
      [0, 0.22, 0, 0.95],
      [-0.78, -0.05, -0.1, 0.72],
      [0.72, -0.02, 0.22, 0.76],
      [0.08, -0.08, -0.58, 0.65],
    ],
  ];
  for (let c = 0; c < 11; c++) {
    const cg = new THREE.Group();
    const ang = (c / 11) * Math.PI * 2 + 0.22;
    const dist = 8.4 + (c % 3) * 2.4;
    const cy = -4.2 + (c % 3) * 1.05;
    const layout = puffLayouts[c % puffLayouts.length];
    layout.forEach(([px, py, pz, pr]) => {
      const sph = new THREE.Mesh(new THREE.SphereGeometry(pr, 14, 12), cloudMat);
      sph.position.set(px, py, pz);
      sph.scale.set(1.12, 0.76, 1.05);
      cg.add(sph);
    });
    const sc = 0.85 + (c % 3) * 0.22;
    cg.scale.setScalar(sc);
    cg.rotation.y = ang;
    cg.position.set(Math.cos(ang) * dist, cy, Math.sin(ang) * dist);
    cg.userData = { angle: ang, dist, baseY: cy, speed: 0.012 + (c % 3) * 0.005, phase: c * 1.1 };
    scene.add(cg);
    clouds.push(cg);
  }

  // Ambient sparkling pollen / fireflies
  const ambientCount = 55;
  const ambGeo = new THREE.BufferGeometry();
  const ambPos = new Float32Array(ambientCount * 3);
  const ambMeta = [];
  for (let i = 0; i < ambientCount; i++) {
    const x = (Math.random() - 0.5) * 11;
    const y = Math.random() * 5.2;
    const z = (Math.random() - 0.5) * 10;
    ambPos[i * 3] = x;
    ambPos[i * 3 + 1] = y;
    ambPos[i * 3 + 2] = z;
    ambMeta.push({ x, y, z, speed: 0.25 + Math.random() * 0.4, phase: Math.random() * 6.28 });
  }
  ambGeo.setAttribute('position', new THREE.BufferAttribute(ambPos, 3));
  const ambMat = new THREE.PointsMaterial({ color: 0xfef08a, size: 0.14, transparent: true, opacity: 0.85 });
  const ambientDust = new THREE.Points(ambGeo, ambMat);
  worldGroup.add(ambientDust);

  // Cute 3D Butterflies orbiting mature trees
  const butterflies = [];
  for (let b = 0; b < 3; b++) {
    const bg = new THREE.Group();
    const wMat = new THREE.MeshBasicMaterial({ color: b === 0 ? 0xfde047 : b === 1 ? 0x38bdf8 : 0xf472b6, side: THREE.DoubleSide });
    const wL = new THREE.Mesh(new THREE.CircleGeometry(0.11, 8), wMat);
    wL.position.x = -0.07;
    const wR = new THREE.Mesh(new THREE.CircleGeometry(0.11, 8), wMat);
    wR.position.x = 0.07;
    bg.add(wL, wR);
    bg.userData = { wL, wR, radius: 2.3 + b * 1.2, y: 2.3 + b * 0.45, speed: 0.55 + b * 0.15, phase: b * 2.1 };
    worldGroup.add(bg);
    butterflies.push(bg);
  }

  // =========================================================================
  // 9 INTERACTIVE SLOT PEDESTALS + PLANT HOLDERS
  // =========================================================================
  const slotHolders = [];
  const hitMeshes = [];
  const padRingMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const emptySoilMat = new THREE.MeshStandardMaterial({ color: 0x78563a, roughness: 0.92 });
  const lockedPadMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.7, transparent: true, opacity: 0.68 });

  const selectionRing = new THREE.Mesh(
    new THREE.RingGeometry(0.7, 0.84, 32),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.visible = false;
  worldGroup.add(selectionRing);

  const hoverRing = new THREE.Mesh(
    new THREE.RingGeometry(0.66, 0.78, 32),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
  );
  hoverRing.rotation.x = -Math.PI / 2;
  hoverRing.visible = false;
  worldGroup.add(hoverRing);

  SLOT_POSITIONS.forEach((pos, idx) => {
    const holder = new THREE.Group();
    holder.position.set(pos.x, pos.y, pos.z);

    // Base stone pedestal
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.1, 20), padRingMat);
    ped.position.y = 0.03;
    ped.receiveShadow = true;
    holder.add(ped);

    const innerPad = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.11, 18), emptySoilMat);
    innerPad.position.y = 0.035;
    innerPad.receiveShadow = true;
    holder.add(innerPad);

    // Invisible spacious hit cylinder for effortless mobile tapping
    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.75, 2.2, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 1.05;
    hitMesh.userData.slotIndex = idx;
    holder.add(hitMesh);
    hitMeshes.push(hitMesh);

    const contentGroup = new THREE.Group();
    holder.add(contentGroup);

    worldGroup.add(holder);
    slotHolders.push({ holder, ped, innerPad, contentGroup, plantGroup: null, bounce: 0 });
  });

  // Active 3D particle & watering FX list
  const fxGroup = new THREE.Group();
  worldGroup.add(fxGroup);
  const activeFx = [];

  function spawnParticleBurst(origin, colorHex, count = 26, speed = 2.8) {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex) });
    const geo = new THREE.OctahedronGeometry(0.08, 0);
    const items = [];
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(origin);
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.6 + Math.random() * speed;
      const vy = 1.4 + Math.random() * 2.6;
      fxGroup.add(m);
      items.push({ mesh: m, vx: Math.cos(ang) * spd, vy, vz: Math.sin(ang) * spd, life: 1.0 });
    }
    activeFx.push({ type: 'burst', items, t: 0, maxT: 1.25 });
  }

  function playWaterEffect(slotIndex, justMatured = false) {
    const pos = SLOT_POSITIONS[slotIndex];
    if (!pos) return;
    // Build cute 3D watering can tilting above the pot
    const can = new THREE.Group();
    const canMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.28, metalness: 0.35 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.42, 14), canMat);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 0.42, 8), canMat);
    spout.position.set(-0.28, 0.08, 0);
    spout.rotation.z = 0.95;
    const rose = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.1, 10), new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.6, roughness: 0.25 }));
    rose.position.set(-0.46, 0.2, 0);
    rose.rotation.z = -0.6;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 8, 16, Math.PI * 1.3), canMat);
    handle.position.set(0.2, 0.05, 0);
    handle.rotation.z = -Math.PI / 2;
    can.add(body, spout, rose, handle);
    can.position.set(pos.x + 0.72, pos.y + 1.85, pos.z + 0.12);
    fxGroup.add(can);

    // Droplets pouring from spout into pot
    const dropMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
    const dropGeo = new THREE.SphereGeometry(0.055, 6, 6);
    const drops = [];
    for (let i = 0; i < 30; i++) {
      const dm = new THREE.Mesh(dropGeo, dropMat);
      dm.visible = false;
      fxGroup.add(dm);
      drops.push({
        mesh: dm,
        delay: (i / 30) * 0.75,
        vx: -0.25 + (Math.random() - 0.5) * 0.45,
        vz: (Math.random() - 0.5) * 0.45,
      });
    }
    activeFx.push({ type: 'water', can, drops, pos, t: 0, maxT: 1.45 });
    if (slotHolders[slotIndex]) slotHolders[slotIndex].bounce = 1.0;

    if (justMatured) {
      setTimeout(() => {
        spawnParticleBurst(new THREE.Vector3(pos.x, pos.y + 1.25, pos.z), '#fde047', 36, 3.6);
        spawnParticleBurst(new THREE.Vector3(pos.x, pos.y + 1.15, pos.z), '#f472b6', 20, 2.8);
      }, 450);
    }
  }

  function playHarvestEffect(slotIndex, colorHex = '#fbbf24') {
    const pos = SLOT_POSITIONS[slotIndex];
    if (!pos) return;
    if (slotHolders[slotIndex]) slotHolders[slotIndex].bounce = 1.0;
    spawnParticleBurst(new THREE.Vector3(pos.x, pos.y + 1.25, pos.z), colorHex, 30, 3.2);
  }

  function playStealEffect(slotIndex) {
    const pos = SLOT_POSITIONS[slotIndex];
    if (!pos) return;
    if (slotHolders[slotIndex]) slotHolders[slotIndex].bounce = 0.85;
    spawnParticleBurst(new THREE.Vector3(pos.x, pos.y + 1.15, pos.z), '#f43f5e', 24, 3.4);
    spawnParticleBurst(new THREE.Vector3(pos.x, pos.y + 1.25, pos.z), '#a855f7', 16, 2.6);
  }

  function playSabotageEffect(slotIndex, kind = 'worm') {
    const pos = SLOT_POSITIONS[slotIndex];
    if (!pos) return;
    if (slotHolders[slotIndex]) slotHolders[slotIndex].bounce = 0.85;
    spawnParticleBurst(new THREE.Vector3(pos.x, pos.y + 0.95, pos.z), kind === 'worm' ? '#84cc16' : '#65a30d', 22, 3.0);
  }

  function playCleanEffect(slotIndex) {
    const pos = SLOT_POSITIONS[slotIndex];
    if (!pos) return;
    if (slotHolders[slotIndex]) slotHolders[slotIndex].bounce = 0.9;
    spawnParticleBurst(new THREE.Vector3(pos.x, pos.y + 1.0, pos.z), '#38bdf8', 20, 2.9);
    spawnParticleBurst(new THREE.Vector3(pos.x, pos.y + 1.1, pos.z), '#fef08a', 14, 2.5);
  }

  // =========================================================================
  // STATE SYNC
  // =========================================================================
  let currentGarden = null;
  let selectedSlotIndex = -1;

  function playHouseCelebration() {
    houseBounce = 1.0;
    spawnParticleBurst(new THREE.Vector3(0, 3.85, -4.55), '#fde047', 26, 3.0);
    spawnParticleBurst(new THREE.Vector3(0, 3.75, -4.55), '#fb923c', 14, 2.4);
  }

  function setHouseName(name, signIcon, signFrame) {
    const cust = currentGarden?.customization || {};
    drawHouseSignboard(name, signIcon ?? cust.signIcon ?? 'none', signFrame ?? cust.signFrame ?? 'wood');
  }

  function syncCustomizationFromGarden(garden) {
    const cust = garden?.customization || {};
    const hStyle = cust.houseStyle || 'cottage';
    const rColor = cust.roofColor || 'coral';
    const nextHouseKey = `${hStyle}|${rColor}`;
    if (nextHouseKey !== activeHouseKey) {
      activeHouseKey = nextHouseKey;
      buildHouseArchitecture(hStyle, rColor);
      houseBounce = 0.8;
    }
    drawHouseSignboard(
      garden?.displayGardenName || garden?.gardenName || 'Khu Vườn Mây',
      cust.signIcon || 'none',
      cust.signFrame || 'wood'
    );
    applyIslandBiome(cust.islandTheme || 'meadow');
    syncDecor3D(cust.decor || []);
    const petList = Array.isArray(cust.pets) ? cust.pets : [cust.pet || 'none'];
    syncPet3D(petList);
    syncGuardDog3D(Boolean(cust.guardDogActive));
    syncSkyEffect3D(cust.skyEffect || 'none');
    syncHousePrankMesh(garden?.housePrank || null);
  }

  function setGardenData(garden, selectIdx = null) {
    currentGarden = garden;
    syncCustomizationFromGarden(garden);
    if (selectIdx !== null) {
      selectedSlotIndex = selectIdx >= 0 && selectIdx < SLOT_POSITIONS.length ? selectIdx : -1;
    }
    const unlocked = Number(garden?.unlockedSlots || 6);
    const slots = Array.isArray(garden?.slots) ? garden.slots : [];

    slotHolders.forEach((sh, idx) => {
      // Clear previous plant/pot
      while (sh.contentGroup.children.length) {
        sh.contentGroup.remove(sh.contentGroup.children[0]);
      }
      sh.plantGroup = null;

      const isLocked = idx >= unlocked;
      const slot = slots[idx];
      sh.innerPad.material = isLocked ? lockedPadMat : emptySoilMat;

      if (isLocked) {
        // Golden mini padlock icon mesh on locked pedestals
        const lockBody = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.28, 0.14),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.65, roughness: 0.25 })
        );
        lockBody.position.y = 0.34;
        const shackle = new THREE.Mesh(
          new THREE.TorusGeometry(0.11, 0.032, 8, 16, Math.PI),
          new THREE.MeshStandardMaterial({ color: 0xfef08a, metalness: 0.75, roughness: 0.2 })
        );
        shackle.position.y = 0.48;
        const lockGrp = new THREE.Group();
        lockGrp.add(lockBody, shackle);
        lockGrp.userData.floatSpin = true;
        sh.contentGroup.add(lockGrp);
      } else if (slot) {
        const potMesh = createPotMesh(slot.potStyle, slot.isThirsty, slot.rarityColor);
        sh.contentGroup.add(potMesh);
        const plantMesh = createPlantMesh(slot);
        plantMesh.position.y = 0.5;
        sh.contentGroup.add(plantMesh);
        sh.plantGroup = plantMesh;
        if (slot.sabotage?.kind === 'worm') {
          sh.contentGroup.add(createWorm3DMesh());
        } else if (slot.sabotage?.kind === 'weed') {
          sh.contentGroup.add(createWeeds3DMesh());
        }
        if (slot.wardActive) {
          const wardRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.72, 0.032, 8, 28),
            new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.78 })
          );
          wardRing.rotation.x = Math.PI / 2;
          wardRing.position.y = 0.68;
          wardRing.userData.orbitRing = true;
          const wardDome = new THREE.Mesh(
            new THREE.SphereGeometry(0.76, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
            new THREE.MeshBasicMaterial({
              color: 0xfef08a,
              transparent: true,
              opacity: 0.14,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          wardDome.position.y = 0.22;
          sh.contentGroup.add(wardRing, wardDome);
        }
      }
    });
    updateSelectionRing();
  }

  function updateSelectionRing() {
    const pos = SLOT_POSITIONS[selectedSlotIndex];
    if (!pos) {
      selectionRing.visible = false;
      return;
    }
    selectionRing.visible = true;
    selectionRing.position.set(pos.x, pos.y + 0.095, pos.z);
  }

  function setSelectedSlot(idx) {
    if (idx === null || idx === undefined || idx < 0 || idx >= SLOT_POSITIONS.length) {
      selectedSlotIndex = -1;
      updateSelectionRing();
      updateCameraFocusForSlot(-1);
      return;
    }
    selectedSlotIndex = idx;
    updateSelectionRing();
    updateCameraFocusForSlot(idx);
  }

  let currentTheme = 'day';
  function setTheme(themeName) {
    const p = THEME_PRESETS[themeName] || THEME_PRESETS.day;
    currentTheme = THEME_PRESETS[themeName] ? themeName : 'day';
    skyDome.mat.uniforms.uTopColor.value.setHex(p.topColor);
    skyDome.mat.uniforms.uMidColor.value.setHex(p.midColor);
    skyDome.mat.uniforms.uHorizonColor.value.setHex(p.horizonColor);
    sunLight.color.setHex(p.sunColor);
    sunLight.intensity = p.sunIntensity;
    sunLight.position.set(...p.sunPos);
    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;
    scene.fog.color.setHex(p.fogColor);
    starMat.opacity = p.starOpacity;
    cloudMat.color.setHex(p.cloudTint);
    skyOrbMat.color.setHex(p.orbColor || 0xfff3b0);
    skyOrb.position.set(-14, 11.5, -36);
    const isDim = currentTheme === 'night' || currentTheme === 'sunset';
    lanternCoreMat.emissiveIntensity = currentTheme === 'night' ? 1.45 : currentTheme === 'sunset' ? 0.95 : 0.2;
    cottageWindowMat.emissiveIntensity = currentTheme === 'night' ? 1.55 : currentTheme === 'sunset' ? 1.0 : 0.25;
    cottageLight.intensity = currentTheme === 'night' ? 1.65 : currentTheme === 'sunset' ? 0.85 : 0.18;
    signFaceMat.emissiveIntensity =
      lastSignFrameId === 'neon'
        ? currentTheme === 'night'
          ? 0.95
          : 0.72
        : currentTheme === 'night'
          ? 0.62
          : currentTheme === 'sunset'
            ? 0.42
            : 0.2;
    lanternLights.forEach((pl) => {
      pl.intensity = currentTheme === 'night' ? 1.4 : currentTheme === 'sunset' ? 0.65 : 0.0;
    });
    ambMat.size = isDim ? 0.19 : 0.13;
  }

  // =========================================================================
  // SMOOTH INERTIAL ORBIT + PINCH ZOOM + RAYCASTING
  // =========================================================================
  const camState = {
    theta: 0.34,
    phi: 1.02,
    distance: 21.4,
    targetTheta: 0.34,
    targetPhi: 1.02,
    targetDistance: 21.4,
    look: new THREE.Vector3(0, 0.55, 0.2),
    targetLook: new THREE.Vector3(0, 0.55, 0.2),
  };

  function resetCamera() {
    camState.targetTheta = 0.34;
    camState.targetPhi = 1.02;
    camState.targetDistance = 21.4;
    camState.targetLook.set(0, 0.55, 0.2);
  }

  function updateCameraFocusForSlot(idx) {
    if (idx === null || idx === undefined || idx < 0 || idx >= SLOT_POSITIONS.length) {
      camState.targetLook.set(0, 0.55, 0.3);
      return;
    }
    const pos = SLOT_POSITIONS[idx];
    const w = container.clientWidth || window.innerWidth || 1024;
    const isNarrow = w <= 680;
    if (isNarrow) {
      // Shift look target below the selected pot so the plant rises cleanly into the upper half above the bottom card
      camState.targetLook.set(pos.x * 0.72, pos.y - 1.55, pos.z * 0.72);
    } else {
      // Shift look target toward camera-left so the selected plant frames cleanly to the right of the bottom-left card
      const rightX = Math.cos(camState.theta);
      const rightZ = -Math.sin(camState.theta);
      camState.targetLook.set(pos.x * 0.6 - rightX * 1.55, pos.y + 0.15, pos.z * 0.6 - rightZ * 1.55);
    }
  }

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const activePointers = new Map();
  let dragStart = null;
  let movedPx = 0;
  let pinchStartDist = 0;
  let pinchStartCamDist = 15.8;

  const dom = renderer.domElement;
  dom.style.touchAction = 'none';

  function onPointerDown(e) {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dom.setPointerCapture?.(e.pointerId);
    if (activePointers.size === 1) {
      dragStart = { x: e.clientX, y: e.clientY, theta: camState.targetTheta, phi: camState.targetPhi };
      movedPx = 0;
    } else if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartCamDist = camState.targetDistance;
      movedPx = 99;
    }
  }

  function onPointerMove(e) {
    if (!activePointers.has(e.pointerId)) {
      // Hover detection on desktop mouse so pots glow crisply before click
      if (e.pointerType === 'mouse' && activePointers.size === 0) {
        const rect = dom.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(hitMeshes, false);
        if (hits.length > 0) {
          houseHovered = false;
          const hIdx = hits[0].object.userData.slotIndex;
          const pos = SLOT_POSITIONS[hIdx];
          if (pos) {
            hoverRing.visible = true;
            hoverRing.position.set(pos.x, pos.y + 0.098, pos.z);
            dom.style.cursor = 'pointer';
            return;
          }
        }
        const houseHits = raycaster.intersectObject(houseHitMesh, false);
        if (houseHits.length > 0) {
          hoverRing.visible = false;
          houseHovered = true;
          dom.style.cursor = 'pointer';
          return;
        }
        houseHovered = false;
        hoverRing.visible = false;
        dom.style.cursor = 'grab';
      }
      return;
    }
    hoverRing.visible = false;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 1 && dragStart) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      movedPx = Math.max(movedPx, Math.hypot(dx, dy));
      camState.targetTheta = dragStart.theta - dx * 0.0075;
      camState.targetPhi = Math.max(0.45, Math.min(1.18, dragStart.phi - dy * 0.006));
    } else if (activePointers.size === 2 && pinchStartDist > 0) {
      const pts = Array.from(activePointers.values());
      const curDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const scale = pinchStartDist / Math.max(20, curDist);
      camState.targetDistance = Math.max(11.0, Math.min(32, pinchStartCamDist * scale));
    }
  }

  function onPointerUp(e) {
    const wasTap = activePointers.size === 1 && movedPx < 9;
    activePointers.delete(e.pointerId);
    if (activePointers.size === 0) dragStart = null;
    if (wasTap) {
      const rect = dom.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const sIdx = hits[0].object.userData.slotIndex;
        if (Number.isInteger(sIdx)) {
          setSelectedSlot(sIdx);
          onSelectSlot?.(sIdx);
        }
      } else {
        const houseHits = raycaster.intersectObject(houseHitMesh, false);
        if (houseHits.length > 0) {
          houseBounce = 1.0;
          setSelectedSlot(-1);
          onClickHouse?.();
        } else {
          setSelectedSlot(-1);
          onBackgroundClick?.();
        }
      }
    }
  }

  function onWheel(e) {
    e.preventDefault();
    camState.targetDistance = Math.max(11.0, Math.min(36, camState.targetDistance + e.deltaY * 0.01));
  }

  dom.addEventListener('pointerdown', onPointerDown);
  dom.addEventListener('pointermove', onPointerMove);
  dom.addEventListener('pointerup', onPointerUp);
  dom.addEventListener('pointercancel', onPointerUp);
  dom.addEventListener('wheel', onWheel, { passive: false });

  // Resize observer
  const ro = new ResizeObserver(() => {
    const w = Math.max(280, container.clientWidth || 720);
    const h = Math.max(320, container.clientHeight || 500);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  ro.observe(container);

  // =========================================================================
  // ANIMATION LOOP (60fps smooth)
  // =========================================================================
  let rafId = 0;
  let disposed = false;
  const clock = new THREE.Clock();
  const projVec = new THREE.Vector3();

  function animate() {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    if (document.hidden) {
      clock.getDelta();
      return;
    }
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.getElapsedTime();

    // Smooth inertial camera
    camState.theta += (camState.targetTheta - camState.theta) * 0.1;
    camState.phi += (camState.targetPhi - camState.phi) * 0.1;
    camState.distance += (camState.targetDistance - camState.distance) * 0.12;
    camState.look.lerp(camState.targetLook, 0.11);

    const sinPhi = Math.sin(camState.phi);
    camera.position.set(
      camState.look.x + camState.distance * sinPhi * Math.sin(camState.theta),
      camState.look.y + camState.distance * Math.cos(camState.phi),
      camState.look.z + camState.distance * sinPhi * Math.cos(camState.theta)
    );
    camera.lookAt(camState.look);

    // Gentle island floating bob
    worldGroup.position.y = Math.sin(t * 0.85) * 0.1;

    // Clouds drifting slowly
    clouds.forEach((c) => {
      const u = c.userData;
      u.angle += u.speed * dt;
      c.position.set(
        Math.cos(u.angle) * u.dist,
        u.baseY + Math.sin(t * 0.6 + u.phase) * 0.22,
        Math.sin(u.angle) * u.dist
      );
    });

    // Ambient sparkles
    const arr = ambGeo.attributes.position.array;
    for (let i = 0; i < ambientCount; i++) {
      const m = ambMeta[i];
      m.y += m.speed * dt;
      if (m.y > 5.4) m.y = 0.2;
      arr[i * 3] = m.x + Math.sin(t * 0.8 + m.phase) * 0.35;
      arr[i * 3 + 1] = m.y;
      arr[i * 3 + 2] = m.z + Math.cos(t * 0.7 + m.phase) * 0.35;
    }
    ambGeo.attributes.position.needsUpdate = true;

    // Butterflies
    butterflies.forEach((bf) => {
      const u = bf.userData;
      const a = t * u.speed + u.phase;
      bf.visible = true;
      bf.position.set(Math.cos(a) * u.radius, u.y + Math.sin(t * 2.4 + u.phase) * 0.25, Math.sin(a) * u.radius);
      bf.rotation.y = -a;
      const flap = Math.sin(t * 16 + u.phase) * 0.75;
      u.wL.rotation.y = flap;
      u.wR.rotation.y = -flap;
    });

    // Windmill sails turning gently + new Summit House animations (Windmill / Observatory / Lighthouse)
    wmBlades.rotation.z -= dt * 0.85;
    if (extraHouseAnim.houseWindmillPivot) {
      extraHouseAnim.houseWindmillPivot.rotation.z -= dt * 0.95;
    }
    if (extraHouseAnim.observatoryAstro) {
      extraHouseAnim.observatoryAstro.rotation.y += dt * 0.85;
      extraHouseAnim.observatoryAstro.rotation.x = Math.sin(t * 0.7) * 0.18;
    }
    if (extraHouseAnim.lighthouseBeacon) {
      extraHouseAnim.lighthouseBeacon.rotation.y += dt * 1.15;
    }
    if (signFrameAnim.cloudHalo) {
      signFrameAnim.cloudHalo.position.y = 0.45 + Math.sin(t * 2.4) * 0.04;
      signFrameAnim.cloudHalo.rotation.z = Math.sin(t * 1.2) * 0.06;
    }
    if (Array.isArray(signFrameAnim.signSparks)) {
      signFrameAnim.signSparks.forEach((sp) => {
        const u = sp.userData || {};
        sp.position.set(u.sx || 0, (u.sy || 0) + Math.sin(t * 2.8 + (u.phase || 0)) * 0.06, 0.06);
        sp.rotation.y += dt * 2.4;
      });
    }
    if (Array.isArray(biomeAnim.crystals)) {
      biomeAnim.crystals.forEach((cr) => {
        const u = cr.userData || {};
        cr.position.y = (u.baseY || 2) + Math.sin(t * 2.0 + (u.phase || 0)) * 0.16;
        cr.rotation.y += dt * 1.1;
      });
    }

    // Cottage chimney smoke rising softly + gentle signboard hover/bounce
    chimneyPuffs.forEach((sm) => {
      const cycle = (t * 0.34 + sm.userData.phase) % 1.0;
      const ox = sm.userData.ox ?? 0.42;
      const oy = sm.userData.oy ?? 1.98;
      const oz = sm.userData.oz ?? -0.22;
      sm.position.set(
        ox + Math.sin(t * 1.4 + sm.userData.phase * 6) * 0.06 + cycle * 0.14,
        oy + cycle * 0.82,
        oz - cycle * 0.12
      );
      const sc = 0.55 + Math.sin(cycle * Math.PI) * 0.85;
      sm.scale.setScalar(sc);
    });
    if (houseBounce > 0) {
      houseBounce = Math.max(0, houseBounce - dt * 2.6);
      const s = 1 + Math.sin(houseBounce * Math.PI) * 0.12;
      cottageGroup.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
    } else {
      cottageGroup.scale.set(1, 1, 1);
    }
    const targetSignScale = houseHovered ? 1.06 : 1.0;
    signGroup.scale.x += (targetSignScale - signGroup.scale.x) * 0.16;
    signGroup.scale.y += (targetSignScale - signGroup.scale.y) * 0.16;
    signGroup.scale.z += (targetSignScale - signGroup.scale.z) * 0.16;

    // Animate Multi-Pet 3D Companions (Dragon & Multi-Tier Staircase Roaming/Sleeping Pets!)
    if (Array.isArray(activePetMeta.agents) && activePetMeta.agents.length > 0) {
      const obs = [...baseStaticObstacles];
      activeDecorList.forEach((dId) => {
        if (DECOR_OBSTACLES[dId]) obs.push(DECOR_OBSTACLES[dId]);
      });
      if (activeBiome && activeBiome !== 'meadow') {
        BIOME_TREE_SPOTS.forEach(([tx, , tz, tr]) => {
          obs.push({ tier: tr, x: tx, z: tz, r: 0.60 });
        });
        if (activeBiome === 'snow') {
          obs.push({ tier: 2, x: 1.72, z: -1.05, r: 0.42 });
        }
      }
      if (activeGuardOn) {
        obs.push({ tier: 1, x: -1.62, z: 1.88, r: 0.44 });
      }
      stepMultiTierPets(activePetMeta.agents, dt, t, obs);
    }
    if (activePetMeta.dragon) {
      animateEasternDragon(activePetMeta.dragon, dt, t);
    }
    if (guardShieldMesh) {
      guardShieldMesh.rotation.y += dt * 1.8;
      guardShieldMesh.position.y = 1.66 + Math.sin(t * 2.8) * 0.06;
    }
    // Animate all 6 Decor Accessories!
    if (decorAnim.swingSeatPivot) {
      decorAnim.swingSeatPivot.rotation.x = Math.sin(t * 1.85) * 0.28;
    }
    if (Array.isArray(decorAnim.koiFish)) {
      decorAnim.koiFish.forEach((fg) => {
        const u = fg.userData;
        const a = t * u.speed + u.phase;
        fg.position.set(Math.cos(a) * u.rad, 0.09, Math.sin(a) * u.rad);
        fg.rotation.y = -a + (u.speed > 0 ? 0 : Math.PI);
      });
    }
    if (Array.isArray(decorAnim.fireFlames)) {
      decorAnim.fireFlames.forEach((fl, fi) => {
        fl.scale.set(
          1 + Math.sin(t * 11 + fi * 2) * 0.14,
          1 + Math.cos(t * 13 + fi) * 0.22,
          1 + Math.sin(t * 9 + fi) * 0.14
        );
      });
    }
    if (Array.isArray(decorAnim.fireEmbers)) {
      decorAnim.fireEmbers.forEach((emb) => {
        const cyc = (t * 0.72 + emb.userData.phase) % 1.0;
        emb.position.set(emb.userData.ox + Math.sin(t * 4 + emb.userData.phase * 10) * 0.08, 0.35 + cyc * 0.85, Math.cos(t * 3 + emb.userData.phase * 7) * 0.06);
        emb.scale.setScalar(Math.max(0.1, 1 - cyc));
      });
    }
    if (decorAnim.balloonGrp) {
      decorAnim.balloonGrp.position.y = 3.85 + Math.sin(t * 1.15) * 0.28;
      decorAnim.balloonGrp.rotation.y = Math.sin(t * 0.45) * 0.16;
    }
    // Animate GLSL Sky Shaders (Aurora & Double Rainbow) + Aurora Ambient Garden Spill Light!
    if (Array.isArray(skyShaderAnim.uniformsList) && skyShaderAnim.uniformsList.length > 0) {
      skyShaderAnim.uniformsList.forEach((u, ui) => {
        if (u.uTime) u.uTime.value = t;
        if (u.uStrength && activeSkyEffect === 'aurora') {
          u.uStrength.value = currentTheme === 'night' ? 0.94 : currentTheme === 'sunset' ? 0.68 : 0.36;
        } else if (u.uStrength && activeSkyEffect === 'rainbow') {
          const baseS = ui === 0 ? 0.72 : 0.32;
          u.uStrength.value = currentTheme === 'night' ? baseS * 0.55 : baseS;
        }
      });
      if (skyShaderAnim.auroraKeyLight) {
        const baseI = currentTheme === 'night' ? 0.95 : currentTheme === 'sunset' ? 0.52 : 0.16;
        skyShaderAnim.auroraKeyLight.intensity = baseI * (0.86 + Math.sin(t * 1.4) * 0.18);
        skyShaderAnim.auroraKeyLight.color.setHSL(0.45 + Math.sin(t * 0.55) * 0.08, 0.78, 0.58);
      }
      if (skyShaderAnim.auroraFillLight) {
        const baseF = currentTheme === 'night' ? 1.55 : currentTheme === 'sunset' ? 0.85 : 0.2;
        skyShaderAnim.auroraFillLight.intensity = baseF * (0.85 + Math.cos(t * 1.1) * 0.2);
      }
    }

    // Soaring sky-birds circling high above
    skyBirds.forEach((bd) => {
      const u = bd.userData;
      const a = -t * u.speed + u.phase;
      bd.position.set(Math.cos(a) * u.radius, u.y + Math.sin(t * 1.1 + u.phase) * 0.35, Math.sin(a) * u.radius);
      bd.rotation.y = -a + Math.PI;
      const wing = Math.sin(t * 7.5 + u.phase) * 0.45;
      u.wL.rotation.z = wing;
      u.wR.rotation.z = -wing;
    });

    // Animate plants swaying, spinning rings/gems, fruit bobbing, bounce-pop
    slotHolders.forEach((sh, idx) => {
      if (sh.bounce > 0) {
        sh.bounce = Math.max(0, sh.bounce - dt * 2.4);
        const s = 1 + Math.sin(sh.bounce * Math.PI) * 0.24;
        sh.contentGroup.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
      } else {
        sh.contentGroup.scale.set(1, 1, 1);
      }

      if (sh.plantGroup) {
        sh.plantGroup.rotation.z = Math.sin(t * 1.6 + idx * 1.1) * 0.035;
      }
      sh.contentGroup.traverse((obj) => {
        if (obj.userData.orbitRing) {
          obj.rotation.z += dt * 0.9;
        }
        if (obj.userData.floatSpin) {
          obj.rotation.y += dt * 1.4;
        }
        if (obj.userData.fruitOrb) {
          obj.position.y = obj.userData.baseY + Math.sin(t * 2.4 + obj.userData.phase) * 0.035;
        }
        if (obj.userData.wormOrbit) {
          obj.rotation.y += dt * 1.15;
        }
      });
    });

    // Pulse selection ring
    if (selectionRing.visible) {
      const pulse = 1 + Math.sin(t * 4.5) * 0.06;
      selectionRing.scale.set(pulse, pulse, 1);
    }

    // Active FX updates (Watering can + droplets + bursts)
    for (let i = activeFx.length - 1; i >= 0; i--) {
      const fx = activeFx[i];
      fx.t += dt;
      if (fx.type === 'water') {
        const tilt = fx.t < 0.25 ? (fx.t / 0.25) * 0.65 : fx.t > 1.05 ? Math.max(0, (1.45 - fx.t) / 0.4) * 0.65 : 0.65;
        fx.can.rotation.z = tilt;
        fx.drops.forEach((dr) => {
          const lt = fx.t - dr.delay;
          if (lt >= 0 && lt < 0.6) {
            dr.mesh.visible = true;
            dr.mesh.position.set(
              fx.pos.x + 0.16 + dr.vx * lt,
              fx.pos.y + 1.85 - 2.3 * lt - 3.2 * lt * lt,
              fx.pos.z + 0.1 + dr.vz * lt
            );
          } else {
            dr.mesh.visible = false;
          }
        });
        if (fx.t >= fx.maxT) {
          fxGroup.remove(fx.can);
          fx.drops.forEach((dr) => fxGroup.remove(dr.mesh));
          activeFx.splice(i, 1);
        }
      } else if (fx.type === 'burst') {
        const p = fx.t / fx.maxT;
        fx.items.forEach((it) => {
          it.vy -= 5.2 * dt;
          it.mesh.position.x += it.vx * dt;
          it.mesh.position.y += it.vy * dt;
          it.mesh.position.z += it.vz * dt;
          it.mesh.rotation.x += dt * 4;
          it.mesh.rotation.y += dt * 5;
          const sc = Math.max(0.01, 1 - p);
          it.mesh.scale.setScalar(sc);
        });
        if (fx.t >= fx.maxT) {
          fx.items.forEach((it) => fxGroup.remove(it.mesh));
          activeFx.splice(i, 1);
        }
      }
    }

    renderer.render(scene, camera);

    // Project 9 slot anchors + Summit House anchor to 2D screen coordinates for crisp HTML 3D badges
    if (typeof onProjectPins === 'function') {
      const w = renderer.domElement.clientWidth || width;
      const h = renderer.domElement.clientHeight || height;
      const coords = SLOT_POSITIONS.map((pos, idx) => {
        const slot = currentGarden?.slots?.[idx];
        const yOff = slot ? (slot.isMature ? 2.25 : 1.55) : 0.95;
        projVec.set(pos.x, pos.y + yOff + worldGroup.position.y, pos.z);
        projVec.project(camera);
        return {
          idx,
          x: (projVec.x * 0.5 + 0.5) * w,
          y: (-projVec.y * 0.5 + 0.5) * h,
          visible: projVec.z < 1,
        };
      });
      projVec.set(0, 1.70 + 2.68 + worldGroup.position.y, -4.55);
      projVec.project(camera);
      const houseAnchor = {
        x: (projVec.x * 0.5 + 0.5) * w,
        y: (-projVec.y * 0.5 + 0.5) * h,
        visible: projVec.z < 1,
      };
      onProjectPins(coords, houseAnchor);
    }
  }

  animate();

  return {
    setGardenData,
    setHouseName,
    playHouseCelebration,
    setSelectedSlot,
    setTheme,
    resetCamera,
    playWaterEffect,
    playHarvestEffect,
    playStealEffect,
    playSabotageEffect,
    playCleanEffect,
    getTheme: () => currentTheme,
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      renderer.dispose();
    },
  };
}
