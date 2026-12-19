import * as THREE from './vendor/three.module.min.js';

/**
 * Sky Garden 3D Engine (Three.js r169 WebGL)
 * - Sculpted 3-tier floating cloud island with waterfall, drifting clouds, butterflies & sky dome shader
 * - 9 interactive 3D pot pedestals across 3 elevation terraces
 * - 16 distinct procedural 3D plant models x 4 growth stages + 5 rarity pot styles
 * - Real-time 3D Watering Can splash FX, Harvest fountain FX, & Fruit Steal prank FX
 * - Smooth inertial touch/mouse orbit + zoom + raycasting + 3D-projected floating status pins
 */

// Mathematically verified 3D coordinates for 9 pots across 3 stepped terraces (zero wall clipping!)
export const SLOT_POSITIONS = [
  // Tier 1 (Wide Front Meadow — top y = 0.06, center (0,0), top radius 7.2; Tier 2 bottom r = 4.75 at z=-0.95)
  { x: -4.85, y: 0.06, z: 2.75, tier: 1 },
  { x: -1.85, y: 0.06, z: 5.15, tier: 1 },
  { x: 1.85, y: 0.06, z: 5.15, tier: 1 },
  { x: 4.85, y: 0.06, z: 2.75, tier: 1 },
  // Tier 2 (Mid Terrace — top y = 0.88, center (0,-0.95), top radius 4.45; Tier 3 bottom r = 2.70 at z=-2.55)
  { x: -2.85, y: 0.88, z: 0.85, tier: 2 },
  { x: 0.0, y: 0.88, z: 1.85, tier: 2 },
  { x: 2.85, y: 0.88, z: 0.85, tier: 2 },
  // Tier 3 (Summit Altar — top y = 1.70, center (0,-2.55), top radius 2.45)
  { x: -1.18, y: 1.70, z: -2.05, tier: 3 },
  { x: 1.18, y: 1.70, z: -2.05, tier: 3 },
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

export function createSkyGarden3D({ container, onSelectSlot, onBackgroundClick, onProjectPins }) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(THEME_PRESETS.day.fogColor, 0.0115);

  const width = Math.max(320, container.clientWidth || 720);
  const height = Math.max(340, container.clientHeight || 520);

  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 200);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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
  sunLight.shadow.mapSize.set(1024, 1024);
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

  // Sculpted inverted rocky underside (proportioned to Tier 1 radius 7.2)
  const underRock = new THREE.Mesh(new THREE.ConeGeometry(7.25, 6.2, 13), rockMat);
  underRock.rotation.x = Math.PI;
  underRock.position.y = -3.25;
  underRock.receiveShadow = true;
  worldGroup.add(underRock);

  // Secondary rocky spikes hanging underneath
  [
    [-3.6, -2.7, 2.2, 1.7, 3.1],
    [3.7, -2.6, 2.0, 1.6, 2.9],
    [0.1, -3.5, -2.9, 2.1, 3.5],
  ].forEach(([rx, ry, rz, rad, h]) => {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), rockMat);
    sp.rotation.x = Math.PI;
    sp.position.set(rx, ry, rz);
    worldGroup.add(sp);
  });

  // Tier 1 Main Meadow Platform (top y = 0.06, radius 7.2)
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 6.8, 0.56, 36), grassMat);
  tier1.position.y = -0.22;
  tier1.receiveShadow = true;
  worldGroup.add(tier1);

  // Tier 2 Mid Terrace (top y = 0.88, center z = -0.95, top r = 4.45, bottom r = 4.75)
  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(4.45, 4.75, 0.84, 30), grassBrightMat);
  tier2.position.set(0, 0.46, -0.95);
  tier2.receiveShadow = true;
  tier2.castShadow = true;
  worldGroup.add(tier2);

  // Tier 3 Summit Altar Terrace (top y = 1.70, center z = -2.55, top r = 2.45, bottom r = 2.70)
  const tier3 = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.7, 0.84, 24), grassMat);
  tier3.position.set(0, 1.28, -2.55);
  tier3.receiveShadow = true;
  tier3.castShadow = true;
  worldGroup.add(tier3);

  // Solid architectural Stone Staircases protruding cleanly outside curved terrace walls (zero clipping!)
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
      // Crisp top stone slab overhang for visual definition
      const cap = new THREE.Mesh(new THREE.BoxGeometry(width + 0.05, 0.055, depth + 0.03), stoneTrimMat);
      cap.position.set(0, stepTop + 0.015, midZ + 0.01);
      cap.receiveShadow = true;
      cap.castShadow = true;
      worldGroup.add(cap);
    }
  }
  // Tier 1 (y=0.06) -> Tier 2 (y=0.88); Tier 2 front wall is z=3.79 at base -> z=3.50 at top
  addStoneStaircase(0.06, 0.88, 1.22, [4.46, 4.14, 3.82], [3.70, 3.55, 3.30]);
  // Tier 2 (y=0.88) -> Tier 3 (y=1.70); Tier 3 front wall is z=+0.15 at base -> z=-0.10 at top
  // Clears Slot 5 pedestal (back edge z=1.17) by >0.4 units & projects 0.30 cleanly past Tier 3 rim!
  addStoneStaircase(0.88, 1.70, 1.0, [0.76, 0.48, 0.20], [0.04, -0.08, -0.28]);

  // Crystal Spring, Mini Arched Wooden Bridge & Cascading Waterfall at rear of Summit
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.86,
  });
  const springPool = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.08, 18), waterMat);
  springPool.position.set(0, 1.71, -3.65);
  worldGroup.add(springPool);

  const fallRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.68, 5.6, 0.18), waterMat);
  fallRibbon.position.set(0, -0.95, -5.2);
  fallRibbon.rotation.x = 0.18;
  worldGroup.add(fallRibbon);

  // Waterfall mist puffs rising gently
  const mistPuffs = [];
  const mistMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55 });
  for (let m = 0; m < 6; m++) {
    const mp = new THREE.Mesh(new THREE.SphereGeometry(0.32 + (m % 2) * 0.14, 10, 8), mistMat);
    mp.position.set((m - 2.5) * 0.18, -3.2 + (m % 3) * 0.4, -5.55);
    mp.userData = { baseY: -3.4, phase: m * 1.1 };
    worldGroup.add(mp);
    mistPuffs.push(mp);
  }

  // Animated Miniature Windmill on back-left of Tier 2 (-3.35, 0.88, -2.05)
  const windmillGroup = new THREE.Group();
  windmillGroup.position.set(-3.35, 0.88, -2.05);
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
    [-0.98, 0.06, 4.46],
    [0.98, 0.06, 4.46],
    [-0.86, 0.88, 0.72],
    [0.86, 0.88, 0.72],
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

  // Decorative floating crystal rocks beside summit
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.55,
    roughness: 0.15,
    metalness: 0.4,
  });
  const floatingCrystals = [];
  [
    [-5.6, 2.0, -3.1, 0.35],
    [5.8, 2.2, -2.7, 0.3],
    [0.0, 3.0, -4.4, 0.26],
  ].forEach(([cx, cy, cz, cr], idx) => {
    const crMesh = new THREE.Mesh(new THREE.OctahedronGeometry(cr, 0), crystalMat);
    crMesh.position.set(cx, cy, cz);
    crMesh.userData = { baseY: cy, phase: idx * 2.1 };
    worldGroup.add(crMesh);
    floatingCrystals.push(crMesh);
  });

  // Cute lush bushes, wildflowers & hanging cliff vines around the island rim
  const fenceWoodMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.68 });
  const bushLightMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.62 });
  const flowerColors = [0xfef08a, 0xf9a8d4, 0x93c5fd, 0xffffff];
  [
    [-6.0, 0.16, 1.3],
    [-3.7, 0.16, 4.9],
    [6.0, 0.16, 1.3],
    [3.7, 0.16, 4.9],
    [3.5, 0.98, -1.75],
    [-2.0, 1.78, -3.15],
    [2.0, 1.78, -3.15],
  ].forEach(([bx, by, bz], idx) => {
    const bGrp = new THREE.Group();
    const m1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 1), idx % 2 === 0 ? bushMat : bushLightMat);
    const m2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), bushLightMat);
    m2.position.set(0.22, -0.05, 0.15);
    const m3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 1), bushMat);
    m3.position.set(-0.2, -0.06, 0.12);
    // Tiny wildflower dots on bush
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

  // Hanging emerald cliff vines draped along Tier 1 outer rim
  for (let v = 0; v < 10; v++) {
    const a = (v / 10) * Math.PI * 2 + 0.3;
    const vx = Math.cos(a) * 6.95;
    const vz = Math.sin(a) * 6.95;
    const vLen = 0.65 + (v % 3) * 0.35;
    const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.02, vLen, 6), bushMat);
    vine.position.set(vx, -0.35 - vLen / 2, vz);
    worldGroup.add(vine);
  }

  // Mini white wooden fence arcs at outer sides of Tier 1
  for (const side of [-1, 1]) {
    for (let f = 0; f < 4; f++) {
      const a = side * (0.98 + f * 0.15);
      const px = Math.sin(a) * 6.75;
      const pz = Math.cos(a) * 6.75;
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

  // =========================================================================
  // STATE SYNC
  // =========================================================================
  let currentGarden = null;
  let selectedSlotIndex = -1;

  function setGardenData(garden, selectIdx = null) {
    currentGarden = garden;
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
    phi: 1.05,
    distance: 16.4,
    targetTheta: 0.34,
    targetPhi: 1.05,
    targetDistance: 16.4,
    look: new THREE.Vector3(0, 0.55, 0.3),
    targetLook: new THREE.Vector3(0, 0.55, 0.3),
  };

  function resetCamera() {
    camState.targetTheta = 0.34;
    camState.targetPhi = 1.05;
    camState.targetDistance = 16.4;
    camState.targetLook.set(0, 0.55, 0.3);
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
          const hIdx = hits[0].object.userData.slotIndex;
          const pos = SLOT_POSITIONS[hIdx];
          if (pos) {
            hoverRing.visible = true;
            hoverRing.position.set(pos.x, pos.y + 0.098, pos.z);
            dom.style.cursor = 'pointer';
            return;
          }
        }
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
      camState.targetDistance = Math.max(11.0, Math.min(25, pinchStartCamDist * scale));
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
        setSelectedSlot(-1);
        onBackgroundClick?.();
      }
    }
  }

  function onWheel(e) {
    e.preventDefault();
    camState.targetDistance = Math.max(11.0, Math.min(25, camState.targetDistance + e.deltaY * 0.009));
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

    // Floating crystals
    floatingCrystals.forEach((cr) => {
      cr.position.y = cr.userData.baseY + Math.sin(t * 1.4 + cr.userData.phase) * 0.2;
      cr.rotation.y += dt * 0.9;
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
      bf.position.set(Math.cos(a) * u.radius, u.y + Math.sin(t * 2.4 + u.phase) * 0.25, Math.sin(a) * u.radius);
      bf.rotation.y = -a;
      const flap = Math.sin(t * 16 + u.phase) * 0.75;
      u.wL.rotation.y = flap;
      u.wR.rotation.y = -flap;
    });

    // Windmill sails turning gently in the sky breeze
    wmBlades.rotation.z -= dt * 0.85;

    // Waterfall mist puffs rising continuously
    mistPuffs.forEach((mp) => {
      const cycle = ((t * 0.75 + mp.userData.phase) % 1.0);
      mp.position.y = mp.userData.baseY + cycle * 1.15;
      const sc = 0.65 + Math.sin(cycle * Math.PI) * 0.65;
      mp.scale.setScalar(sc);
    });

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

    // Project 9 slot anchors to 2D screen coordinates for crisp HTML badges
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
      onProjectPins(coords);
    }
  }

  animate();

  return {
    setGardenData,
    setSelectedSlot,
    setTheme,
    resetCamera,
    playWaterEffect,
    playHarvestEffect,
    playStealEffect,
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
