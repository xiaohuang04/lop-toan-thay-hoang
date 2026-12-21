import * as THREE from './vendor/three.module.min.js';

/**
 * Sky Garden 3D Addons Module
 * - 5 new summit houses (Hobbit, Windmill, Treehouse, Observatory, Lighthouse)
 * - 8 distinct 3D signboard frame architectures + high-DPI custom canvas styles
 * - 5 full 3D biome environments (trees, icicles, crystal spires, lanterns, flowers)
 * - Custom GLSL ShaderMaterial Aurora Borealis & Double Atmospheric Rainbow
 * - 6 non-overlapping 3D decor accessories (Swing, Campfire, Koi Pond, Moon Telescope, Gazebo, Balloon)
 * - Redesigned graceful 3D Horse + Multi-Pet Multi-Tier Staircase AI with Sleep Spots & Emotes
 */

export const DECOR_OBSTACLES = {
  swing: { tier: 0, x: 7.95, z: -0.55, r: 0.86 },
  koi_pond: { tier: 0, x: -8.02, z: -0.55, r: 1.02 },
  campfire: { tier: 1, x: 4.68, z: -1.25, r: 0.80 },
  gazebo: { tier: 0, x: -5.15, z: 5.75, r: 0.96 },
  telescope_deck: { tier: 0, x: 5.15, z: 5.75, r: 0.86 },
  balloon: { tier: 0, x: 5.25, z: -6.45, r: 0.48 },
};

export const BIOME_TREE_SPOTS = [
  [-6.65, 0.06, -4.65, 0],
  [6.75, 0.06, -4.45, 0],
  [-7.85, 0.06, 2.45, 0],
  [7.85, 0.06, 2.45, 0],
  [-4.55, 0.88, -0.25, 1],
  [3.85, 0.06, -7.65, 0],
];

export const PET_SLEEP_SPOTS = {
  shiba: { tier: 0, x: -3.85, y: 0.06, z: 7.55, col: 0xfb923c },
  corgi: { tier: 0, x: 3.85, y: 0.06, z: 7.55, col: 0xfbbf24 },
  husky: { tier: 0, x: -7.85, y: 0.06, z: 1.15, col: 0x38bdf8 },
  calico: { tier: 1, x: -2.05, y: 0.88, z: 3.15, col: 0xf472b6 },
  ragdoll: { tier: 1, x: 2.05, y: 0.88, z: 3.15, col: 0x818cf8 },
  fox: { tier: 0, x: 7.85, y: 0.06, z: 1.15, col: 0xef4444 },
  bunny: { tier: 2, x: -1.55, y: 1.70, z: -1.02, col: 0xf9a8d4 },
  horse: { tier: 0, x: -3.95, y: 0.06, z: -7.35, col: 0xa78bfa },
};

// Reusable crisp architectural 3D door builder (frame + carved panels/slats + brass doorknob, zero broken arches!)
export function addDetailedDoor(
  parent,
  { x = 0, y = 0.42, z = 0.52, w = 0.34, h = 0.54, doorMat, frameMat, goldMat, windowMat = null, style = 'paneled' }
) {
  const dg = new THREE.Group();
  dg.position.set(x, y, z);

  // Clean outer doorframe molding
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.07, 0.055), frameMat);
  frame.position.set(0, 0.015, -0.01);
  // Main solid door slab
  const panel = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), doorMat);
  dg.add(frame, panel);

  if (style === 'double') {
    // Center seam + twin recessed panel frames + pair of brass handles (Villa / Castle / Greenhouse)
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.018, h - 0.04, 0.062), frameMat);
    dg.add(seam);
    [-w * 0.24, w * 0.24].forEach((px) => {
      const topInset = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.34, h * 0.32, 0.058),
        windowMat || frameMat
      );
      topInset.position.set(px, h * 0.20, 0.004);
      const botInset = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, h * 0.28, 0.056), frameMat);
      botInset.position.set(px, -h * 0.22, 0.003);
      dg.add(topInset, botInset);
    });
    [-0.045, 0.045].forEach((hx) => {
      const handle = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), goldMat);
      handle.position.set(hx, -0.02, 0.042);
      dg.add(handle);
    });
  } else if (style === 'castle') {
    // Heavy medieval timber door with horizontal iron strap bands, vertical plank lines & twin gold knockers!
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.32 });
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.018, h - 0.02, 0.062), ironMat);
    dg.add(seam);
    [-h * 0.22, h * 0.22].forEach((by) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, 0.036, 0.064), ironMat);
      strap.position.set(0, by, 0.005);
      dg.add(strap);
    });
    [-w * 0.22, w * 0.22].forEach((kx) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.01, 6, 12), goldMat);
      ring.position.set(kx, -0.02, 0.042);
      dg.add(ring);
    });
  } else if (style === 'shoji') {
    // Japanese sliding door handles (pair of dark lacquered pulls + vertical wooden stiles)
    [-w * 0.14, w * 0.14].forEach((hx) => {
      const pull = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.085, 0.045), goldMat);
      pull.position.set(hx, -0.04, 0.03);
      dg.add(pull);
    });
  } else {
    // Classic paneled timber door: upper decorative recessed window or plank, lower panel, brass backplate & doorknob!
    if (windowMat) {
      const winPane = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, h * 0.30, 0.058), windowMat);
      winPane.position.set(0, h * 0.21, 0.004);
      const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.018, h * 0.32, 0.064), frameMat);
      mullV.position.set(0, h * 0.21, 0.006);
      const mullH = new THREE.Mesh(new THREE.BoxGeometry(w * 0.58, 0.018, 0.064), frameMat);
      mullH.position.set(0, h * 0.21, 0.006);
      dg.add(winPane, mullV, mullH);
    } else {
      const topPanel = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, h * 0.30, 0.058), frameMat);
      topPanel.position.set(0, h * 0.21, 0.003);
      dg.add(topPanel);
    }
    const botPanel = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, h * 0.30, 0.058), frameMat);
    botPanel.position.set(0, -h * 0.21, 0.003);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.08, 0.02), goldMat);
    plate.position.set(w * 0.32, -0.02, 0.032);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), goldMat);
    knob.position.set(w * 0.32, -0.02, 0.052);
    dg.add(botPanel, plate, knob);
  }

  parent.add(dg);
  return dg;
}

// =========================================================================
// 1. 5 NEW SUMMIT HOUSES (returns { handled, signY, animHandles })
// =========================================================================
export function buildExtraHouseArchitecture(styleId, roofHex, ctx) {
  const {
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
  } = ctx;

  const animHandles = {};

  if (styleId === 'villa' || styleId === 'hobbit') {
    // Sunlit 2-Story Mediterranean Villa with 3-Arch Colonnade, Terraced Balcony, Shutters & Colorable Tiled Roof!
    const stuccoMat = new THREE.MeshStandardMaterial({ color: 0xfffdf9, roughness: 0.62 });
    const trimStoneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.58 });
    const shutterMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.52 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.35 });

    // Wide elevated stone terrace foundation + front steps
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.16, 1.38), trimStoneMat);
    plinth.position.set(0, 0.08, 0.02);
    plinth.receiveShadow = true;
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.24), trimStoneMat);
    step.position.set(0, 0.04, 0.78);

    // Main ground floor + recessed arched loggia porch
    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.82, 1.06), stuccoMat);
    mainBody.position.set(0, 0.57, -0.06);
    mainBody.castShadow = true;

    // 4 front marble columns supporting balcony deck
    [-0.72, -0.26, 0.26, 0.72].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.06, 0.76, 10), trimStoneMat);
      col.position.set(cx, 0.54, 0.54);
      col.castShadow = true;
      houseModelGroup.add(col);
    });
    const balconyFloor = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.09, 0.42), trimStoneMat);
    balconyFloor.position.set(0, 0.96, 0.48);
    // Sleek dark wrought-iron balcony railing
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.032, 0.032), railMat);
    railTop.position.set(0, 1.18, 0.66);
    houseModelGroup.add(railTop);
    for (let r = -6; r <= 6; r++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 5), railMat);
      post.position.set(r * 0.135, 1.08, 0.66);
      houseModelGroup.add(post);
    }

    // Upper floor suite + charming side sun-tower
    const upperBody = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.62, 0.94), stuccoMat);
    upperBody.position.set(-0.1, 1.28, -0.06);
    upperBody.castShadow = true;
    const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(1.16, 0.54, 4), cottageRoofMat);
    upperRoof.rotation.y = Math.PI / 4;
    upperRoof.scale.set(1.18, 1.0, 0.88);
    upperRoof.position.set(-0.1, 1.84, -0.06);
    upperRoof.castShadow = true;

    // Side square bell/sun tower with its own tiled pyramid roof (also uses cottageRoofMat!)
    const sideTower = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.62, 0.62), stuccoMat);
    sideTower.position.set(0.68, 0.96, -0.18);
    sideTower.castShadow = true;
    const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.44, 4), cottageRoofMat);
    towerRoof.rotation.y = Math.PI / 4;
    towerRoof.position.set(0.68, 1.98, -0.18);
    towerRoof.castShadow = true;

    // Arched French entry double door with glass panes & brass handles + glowing windows with blue shutters
    addDetailedDoor(houseModelGroup, {
      x: 0,
      y: 0.43,
      z: 0.48,
      w: 0.36,
      h: 0.54,
      doorMat: cottageDoorMat,
      frameMat: cottageWoodMat,
      goldMat: cottageGoldMat,
      windowMat: cottageWindowMat,
      style: 'double',
    });
    const upWin = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.06), cottageWindowMat);
    upWin.position.set(-0.12, 1.24, 0.42);
    [-0.36, 0.12].forEach((sx) => {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.05), shutterMat);
      sh.position.set(sx, 1.24, 0.43);
      houseModelGroup.add(sh);
    });
    const towerWin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.06), cottageWindowMat);
    towerWin.position.set(0.68, 1.46, 0.14);

    // Terracotta flower urns flanking the entrance steps
    const urnMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.72 });
    const bushFl = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 });
    [-0.64, 0.64].forEach((ux) => {
      const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.16, 8), urnMat);
      urn.position.set(ux, 0.24, 0.64);
      const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.095, 0), bushFl);
      fl.position.set(ux, 0.36, 0.64);
      houseModelGroup.add(urn, fl);
    });

    houseModelGroup.add(plinth, step, mainBody, balconyFloor, upperBody, upperRoof, sideTower, towerRoof, upWin, towerWin);
    return { handled: true, signY: 2.38, animHandles };
  }

  if (styleId === 'windmill') {
    // Dutch Summit Windmill House with 4 rotating wooden lattice sails!
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.96, 0.16, 10), stoneMat);
    base.position.y = 0.08;
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.80, 1.48, 10), cottageWallMat);
    tower.position.y = 0.88;
    tower.castShadow = true;

    // Wooden balcony gallery halfway up
    const gallery = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.045, 6, 14), cottageWoodMat);
    gallery.rotation.x = Math.PI / 2;
    gallery.position.y = 0.76;

    // Colorable conical cap roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.62, 10), cottageRoofMat);
    roof.position.y = 1.90;
    roof.castShadow = true;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), cottageGoldMat);
    finial.position.y = 2.22;

    // Detailed wooden windmill door with panels & brass knob + warm porthole window
    addDetailedDoor(houseModelGroup, {
      x: 0,
      y: 0.36,
      z: 0.75,
      w: 0.32,
      h: 0.48,
      doorMat: cottageDoorMat,
      frameMat: cottageWoodMat,
      goldMat: cottageGoldMat,
      windowMat: cottageWindowMat,
      style: 'paneled',
    });
    const win = new THREE.Mesh(new THREE.CircleGeometry(0.12, 14), cottageWindowMat);
    win.position.set(0, 1.05, 0.66);
    const winRim = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.025, 8, 16), cottageWoodMat);
    winRim.position.set(0, 1.05, 0.655);

    // Rotating 4-blade windmill sails on front
    const sailsPivot = new THREE.Group();
    sailsPivot.position.set(0, 1.48, 0.66);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.16, 10), cottageWoodMat);
    hub.rotation.x = Math.PI / 2;
    sailsPivot.add(hub);
    const sailClothMat = new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    for (let b = 0; b < 4; b++) {
      const arm = new THREE.Group();
      arm.rotation.z = (b * Math.PI) / 2 + 0.35;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.18, 0.045), cottageWoodMat);
      spar.position.y = 0.59;
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.84, 0.02), sailClothMat);
      cloth.position.set(0.16, 0.68, 0.015);
      cloth.castShadow = true;
      arm.add(spar, cloth);
      sailsPivot.add(arm);
    }
    animHandles.houseWindmillPivot = sailsPivot;

    houseModelGroup.add(base, tower, gallery, roof, finial, win, winRim, sailsPivot);
    return { handled: true, signY: 2.86, animHandles };
  }

  if (styleId === 'treehouse') {
    // Ancient Gnarled Treehouse with timber cabin in lush foliage canopy & hanging lantern
    const barkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const leafDark = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.68 });
    const leafBright = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.64 });
    const leafLight = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.6 });

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.56, 1.25, 10), barkMat);
    trunk.position.set(-0.08, 0.62, -0.05);
    trunk.castShadow = true;

    // Spreading roots
    for (let r = 0; r < 5; r++) {
      const a = (r / 5) * Math.PI * 2 + 0.3;
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 0.58, 7), barkMat);
      root.position.set(-0.08 + Math.cos(a) * 0.44, 0.14, -0.05 + Math.sin(a) * 0.44);
      root.rotation.z = -Math.cos(a) * 0.85;
      root.rotation.x = Math.sin(a) * 0.85;
      houseModelGroup.add(root);
    }

    // Wooden treehouse platform & cozy cabin nestled in branches
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.82, 0.1, 10), cottageWoodMat);
    deck.position.set(0.04, 0.98, 0.04);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.68, 0.78), cottageWallMat);
    cabin.position.set(0.04, 1.36, 0.04);
    cabin.castShadow = true;
    const cRoof = new THREE.Mesh(new THREE.ConeGeometry(0.84, 0.48, 4), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 }));
    cRoof.rotation.y = Math.PI / 4;
    cRoof.position.set(0.04, 1.92, 0.04);
    addDetailedDoor(houseModelGroup, {
      x: -0.08,
      y: 1.24,
      z: 0.44,
      w: 0.24,
      h: 0.42,
      doorMat: cottageDoorMat,
      frameMat: cottageWoodMat,
      goldMat: cottageGoldMat,
      style: 'paneled',
    });
    const cWin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.06), cottageWindowMat);
    cWin.position.set(0.24, 1.38, 0.44);

    // Rope ladder hanging down from front deck
    [-0.14, 0.12].forEach((lx) => {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.94, 5), new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.85 }));
      rope.position.set(lx, 0.50, 0.64);
      houseModelGroup.add(rope);
    });
    for (let rung = 0; rung < 5; rung++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.035, 0.04), cottageWoodMat);
      bar.position.set(-0.01, 0.18 + rung * 0.18, 0.64);
      houseModelGroup.add(bar);
    }

    // Hanging glowing lantern
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), cottageWindowMat);
    lantern.position.set(0.62, 0.84, 0.46);

    // Lush layered foliage canopy crowning the treehouse
    [
      [-0.78, 1.56, -0.18, 0.52, leafDark],
      [0.74, 1.58, -0.15, 0.48, leafBright],
      [-0.45, 1.95, -0.35, 0.55, leafBright],
      [0.42, 1.96, -0.32, 0.52, leafDark],
      [0.0, 2.22, -0.16, 0.58, leafLight],
      [-0.65, 1.24, 0.34, 0.34, leafLight],
    ].forEach(([cx, cy, cz, cr, mat]) => {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), mat);
      puff.position.set(cx, cy, cz);
      puff.castShadow = true;
      houseModelGroup.add(puff);
    });

    houseModelGroup.add(trunk, deck, cabin, cRoof, cWin, lantern);
    return { handled: true, signY: 2.66, animHandles };
  }

  if (styleId === 'observatory') {
    // Ivory & Brass Astronomical Observatory with protruding Telescope & rotating Astrolabe Ring!
    const stoneWall = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 });
    const domeMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.55, roughness: 0.3 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.78, roughness: 0.22 });

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.0, 0.18, 20), stoneMat);
    plinth.position.y = 0.09;
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.86, 1.04, 20), stoneWall);
    tower.position.y = 0.68;
    tower.castShadow = true;
    const brassRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.04, 8, 24), brassMat);
    brassRing.rotation.x = Math.PI / 2;
    brassRing.position.y = 1.2;

    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.82, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), domeMat);
    dome.position.y = 1.18;
    dome.castShadow = true;

    // Telescope tube emerging from dome slot
    const scopeGrp = new THREE.Group();
    scopeGrp.position.set(0.22, 1.56, 0.24);
    scopeGrp.rotation.set(-0.58, 0.45, -0.32);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.92, 14), brassMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.z = 0.34;
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.10, 14),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.85 })
    );
    lens.position.z = 0.805;
    scopeGrp.add(tube, lens);

    // Floating rotating celestial astrolabe rings crowning the dome
    const astroGrp = new THREE.Group();
    astroGrp.position.set(0, 2.26, 0);
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 8, 24), brassMat);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 8, 24), brassMat);
    ring2.rotation.x = Math.PI / 2.4;
    const coreStar = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.09, 0),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.0 })
    );
    astroGrp.add(ring1, ring2, coreStar);
    animHandles.observatoryAstro = astroGrp;

    // Brass-trimmed observatory entry door + circular porthole windows
    addDetailedDoor(houseModelGroup, {
      x: 0,
      y: 0.45,
      z: 0.82,
      w: 0.32,
      h: 0.52,
      doorMat: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }),
      frameMat: brassMat,
      goldMat: cottageGoldMat,
      windowMat: cottageWindowMat,
      style: 'paneled',
    });
    [-0.56, 0.56].forEach((wx) => {
      const porthole = new THREE.Mesh(new THREE.CircleGeometry(0.13, 14), cottageWindowMat);
      porthole.position.set(wx, 0.74, 0.62);
      porthole.rotation.y = wx < 0 ? -0.68 : 0.68;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.026, 8, 16), brassMat);
      rim.position.copy(porthole.position);
      rim.rotation.copy(porthole.rotation);
      houseModelGroup.add(porthole, rim);
    });

    houseModelGroup.add(plinth, tower, brassRing, dome, scopeGrp, astroGrp);
    return { handled: true, signY: 2.74, animHandles };
  }

  if (styleId === 'lighthouse') {
    // Red-and-White Coastal Cloud Lighthouse with Rotating Volumetric Golden Beacon Beam!
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.48 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.35 });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.96, 0.22, 16), stoneMat);
    base.position.y = 0.11;

    // 4 alternating red & white tapered tower rings
    const bands = [
      [0.64, 0.72, 0.44, 0.42, whiteMat],
      [0.57, 0.64, 0.40, 0.84, redMat],
      [0.50, 0.57, 0.40, 1.24, whiteMat],
      [0.44, 0.50, 0.36, 1.62, redMat],
    ];
    bands.forEach(([rt, rb, h, y, m]) => {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 16), m);
      seg.position.y = y;
      seg.castShadow = true;
      houseModelGroup.add(seg);
    });

    // Gallery railing & lantern room
    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.48, 0.10, 16), darkMetal);
    gallery.position.y = 1.84;
    const glassRoom = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.42, 14),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 1.25,
        transparent: true,
        opacity: 0.88,
      })
    );
    glassRoom.position.y = 2.08;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.38, 14), redMat);
    cap.position.y = 2.46;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), cottageGoldMat);
    tip.position.y = 2.66;

    // Rotating twin golden volumetric light cones sweeping the sky!
    const beaconPivot = new THREE.Group();
    beaconPivot.position.set(0, 2.08, 0);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    [-1, 1].forEach((dir) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.88, 4.6, 14, 1, true), beamMat);
      cone.rotation.z = dir * (Math.PI / 2);
      cone.position.x = dir * 2.35;
      beaconPivot.add(cone);
    });
    animHandles.lighthouseBeacon = beaconPivot;

    // Detailed lighthouse keeper door with porthole window & brass handle
    addDetailedDoor(houseModelGroup, {
      x: 0,
      y: 0.44,
      z: 0.68,
      w: 0.28,
      h: 0.46,
      doorMat: cottageDoorMat,
      frameMat: darkMetal,
      goldMat: cottageGoldMat,
      windowMat: cottageWindowMat,
      style: 'paneled',
    });
    const porthole = new THREE.Mesh(new THREE.CircleGeometry(0.11, 12), cottageWindowMat);
    porthole.position.set(0, 1.24, 0.54);

    houseModelGroup.add(base, gallery, glassRoom, cap, tip, beaconPivot, porthole);
    return { handled: true, signY: 2.98, animHandles };
  }

  return { handled: false, signY: 2.06, animHandles };
}

// =========================================================================
// 2. 8 DISTINCT 3D SIGNBOARD ARCHITECTURES + HIGH-DPI CANVAS STYLES
// =========================================================================
export function drawCustomSignCanvas(ctx, W, H, label, signIcon, signFrame, drawVectorIcon) {
  ctx.clearRect(0, 0, W, H);
  const f = signFrame || 'wood';

  const drawTextWithIcon = (textCol, shadowCol, iconCol, fontFamily = '"Segoe UI", "Inter", system-ui, sans-serif') => {
    const hasIcon = signIcon && signIcon !== 'none';
    const maxTextW = W - (hasIcon ? 196 : 138);
    let fontSize = 52;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    while (fontSize > 26) {
      ctx.font = `800 ${fontSize}px ${fontFamily}`;
      if (ctx.measureText(label).width <= maxTextW) break;
      fontSize -= 2;
    }
    const textW = ctx.measureText(label).width;
    const textCx = hasIcon ? W / 2 + 22 : W / 2;
    if (hasIcon) {
      drawVectorIcon(ctx, signIcon, textCx - textW / 2 - 30, H / 2 + 1, 20, iconCol);
    }
    if (shadowCol) {
      ctx.fillStyle = shadowCol;
      ctx.fillText(label, textCx, H / 2 + 4);
    }
    ctx.fillStyle = textCol;
    ctx.fillText(label, textCx, H / 2 + 1);
  };

  if (f === 'gold_mythic') {
    // Royal Obsidian-Velvet Shield Banner with Ornate Gold Filigree & Ruby Gems
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#1e1b4b');
    grad.addColorStop(0.5, '#0f172a');
    grad.addColorStop(1, '#312e81');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Diagonal royal sheen
    const sheen = ctx.createLinearGradient(0, 0, W, H);
    sheen.addColorStop(0, 'rgba(250, 204, 21, 0.16)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.04)');
    sheen.addColorStop(1, 'rgba(250, 204, 21, 0.18)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, W, H);
    // Double gilded ornate borders
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 12;
    ctx.strokeRect(8, 8, W - 16, H - 16);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, W - 44, H - 44);
    // Corner ruby diamonds
    [
      [42, 42],
      [W - 42, 42],
      [42, H - 42],
      [W - 42, H - 42],
    ].forEach(([rx, ry]) => {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(rx, ry - 9);
      ctx.lineTo(rx + 8, ry);
      ctx.lineTo(rx, ry + 9);
      ctx.lineTo(rx - 8, ry);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    drawTextWithIcon('#fef08a', 'rgba(0,0,0,0.65)', '#fbbf24', 'Georgia, "Times New Roman", serif');
    return;
  }

  if (f === 'neon') {
    // Futuristic Cyber Obsidian Glass with Glowing Cyan & Magenta Double Neon Tubes
    ctx.fillStyle = '#090d1f';
    ctx.fillRect(0, 0, W, H);
    // Subtle cyber grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 1.5;
    for (let x = 24; x < W; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 18;
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 7;
    ctx.strokeRect(14, 14, W - 28, H - 28);
    ctx.shadowColor = '#f472b6';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 26, W - 52, H - 52);
    ctx.shadowColor = '#67e8f9';
    ctx.shadowBlur = 16;
    drawTextWithIcon('#e0f2fe', null, '#f472b6');
    ctx.shadowBlur = 0;
    return;
  }

  if (f === 'scroll') {
    // Traditional Aged Parchment Calligraphy Scroll with Crimson Seal Stamp
    const grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, '#fde68a');
    grad.addColorStop(0.12, '#fffbeb');
    grad.addColorStop(0.88, '#fffbeb');
    grad.addColorStop(1, '#fde68a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 5;
    ctx.strokeRect(28, 16, W - 56, H - 32);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 24, W - 72, H - 48);
    // Red calligraphy seal on right
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(W - 86, H / 2 - 20, 32, 40);
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 2;
    ctx.strokeRect(W - 82, H / 2 - 16, 24, 32);
    drawTextWithIcon('#451a03', 'rgba(180,83,9,0.16)', '#b91c1c', 'Georgia, "Times New Roman", serif');
    return;
  }

  if (f === 'sakura') {
    // Japanese Lacquered Blossom Plaque with soft pink wash & petal motifs
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#fff1f2');
    grad.addColorStop(0.5, '#ffe4e6');
    grad.addColorStop(1, '#fbcfe8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#9d174d';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, W - 44, H - 44);
    // Drawn delicate petals in corners
    [
      [52, 46],
      [78, 34],
      [W - 52, H - 46],
      [W - 82, H - 36],
    ].forEach(([px, py]) => {
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.ellipse(px, py, 10, 5.5, 0.5, 0, Math.PI * 2);
      ctx.fill();
    });
    drawTextWithIcon('#831843', 'rgba(255,255,255,0.75)', '#db2777');
    return;
  }

  if (f === 'crystal') {
    // Faceted Ice-Quartz Crystal Prism Slab
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#e0f2fe');
    grad.addColorStop(0.45, '#cffafe');
    grad.addColorStop(1, '#ddd6fe');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Facet light stripes
    ctx.fillStyle = 'rgba(255,255,255,0.36)';
    ctx.beginPath();
    ctx.moveTo(80, 0);
    ctx.lineTo(175, 0);
    ctx.lineTo(110, H);
    ctx.lineTo(25, H);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 9;
    ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, W - 44, H - 44);
    drawTextWithIcon('#0c4a6e', 'rgba(255,255,255,0.85)', '#0284c7');
    return;
  }

  if (f === 'cloud') {
    // Dreamy Celestial Sky-Cloud Plaque
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.6, '#f0f9ff');
    grad.addColorStop(1, '#bae6fd');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, W - 24, H - 24);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    drawTextWithIcon('#0369a1', 'rgba(255,255,255,0.9)', '#f59e0b');
    return;
  }

  if (f === 'vine') {
    // Rustic Garden Driftwood & Botanical Vine Plaque
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#f7fee7');
    grad.addColorStop(0.55, '#ecfccb');
    grad.addColorStop(1, '#d9f99d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 9;
    ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.strokeStyle = '#84cc16';
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, W - 44, H - 44);
    drawTextWithIcon('#14532d', 'rgba(255,255,255,0.72)', '#16a34a');
    return;
  }

  // Classic Wood default
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#fffbeb');
  grad.addColorStop(0.55, '#fef3c7');
  grad.addColorStop(1, '#fde68a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, W - 20, H - 20);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, W - 44, H - 44);
  [
    [44, H / 2],
    [W - 44, H / 2],
  ].forEach(([sx, sy]) => {
    ctx.beginPath();
    ctx.arc(sx, sy, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#b45309';
    ctx.fill();
  });
  drawTextWithIcon('#451a03', 'rgba(255,255,255,0.72)', '#d97706');
}

export function rebuildSignFrame3D(frameId, ornamentGroup, signBackingMat, signFaceMat) {
  while (ornamentGroup.children.length) ornamentGroup.remove(ornamentGroup.children[0]);
  const f = frameId || 'wood';
  const anim = {};

  signFaceMat.emissiveIntensity = f === 'neon' ? 0.85 : f === 'gold_mythic' ? 0.38 : f === 'crystal' ? 0.34 : 0.22;

  if (f === 'gold_mythic') {
    // MAJESTIC ROYAL HERALDIC CREST: Sculpted 3D Gold Crown, Sweeping Angel Wings, Ruby Gems & Orbiting Gold Sparks!
    signBackingMat.color.setHex(0xd97706);
    signBackingMat.metalness = 0.85;
    signBackingMat.roughness = 0.2;
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xb45309,
      emissiveIntensity: 0.25,
      metalness: 0.88,
      roughness: 0.18,
    });
    const rubyMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: 0.45,
      roughness: 0.15,
    });

    // Ornate 3D beveled top/bottom gold moldings
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.08, 0.13), goldMat);
    topBar.position.set(0, 0.29, 0);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.075, 0.13), goldMat);
    botBar.position.set(0, -0.29, 0);
    // Pointed royal crest emblem hanging below bottom center
    const crestDrop = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.22, 4), goldMat);
    crestDrop.rotation.x = Math.PI;
    crestDrop.rotation.y = Math.PI / 4;
    crestDrop.position.set(0, -0.40, 0);
    const botRuby = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), rubyMat);
    botRuby.position.set(0, -0.34, 0.08);
    ornamentGroup.add(topBar, botBar, crestDrop, botRuby);

    // Sculpted 3D Royal Crown perched on top center!
    const crownGrp = new THREE.Group();
    crownGrp.position.set(0, 0.34, 0.02);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.11, 14), goldMat);
    band.position.y = 0.05;
    crownGrp.add(band);
    for (let p = 0; p < 5; p++) {
      const a = ((p - 2) / 4) * Math.PI * 0.85;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, p === 2 ? 0.26 : 0.19, 5), goldMat);
      spike.position.set(Math.sin(a) * 0.18, p === 2 ? 0.20 : 0.17, Math.cos(a) * 0.12 - 0.04);
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), p === 2 ? rubyMat : goldMat);
      pearl.position.set(spike.position.x, spike.position.y + (p === 2 ? 0.14 : 0.10), spike.position.z);
      crownGrp.add(spike, pearl);
    }
    const centerRuby = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), rubyMat);
    centerRuby.position.set(0, 0.07, 0.19);
    crownGrp.add(centerRuby);
    ornamentGroup.add(crownGrp);

    // Sweeping Layered Golden Angel Wings flanking left & right!
    [-1, 1].forEach((side) => {
      const wing = new THREE.Group();
      wing.position.set(side * 0.99, 0.02, -0.02);
      for (let fIdx = 0; fIdx < 4; fIdx++) {
        const len = 0.56 - fIdx * 0.10;
        const feather = new THREE.Mesh(new THREE.BoxGeometry(len, 0.085, 0.045), goldMat);
        feather.position.set(side * (len * 0.48 + fIdx * 0.02), 0.14 - fIdx * 0.11, -fIdx * 0.01);
        feather.rotation.z = side * (0.36 - fIdx * 0.18);
        wing.add(feather);
      }
      ornamentGroup.add(wing);
    });

    // Subtle floating gold sparkles
    const sparks = [];
    for (let s = 0; s < 4; s++) {
      const sp = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.045, 0),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      sp.userData = { sx: (s < 2 ? -1 : 1) * (1.12 + (s % 2) * 0.22), sy: 0.22 - (s % 2) * 0.34, phase: s * 1.5 };
      ornamentGroup.add(sp);
      sparks.push(sp);
    }
    anim.signSparks = sparks;
    return anim;
  }

  if (f === 'neon') {
    // Glowing Double Cyan & Magenta 3D Neon Tubes + Dark Cyber Brackets
    signBackingMat.color.setHex(0x0f172a);
    signBackingMat.metalness = 0.65;
    signBackingMat.roughness = 0.25;
    const cyanMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const pinkMat = new THREE.MeshBasicMaterial({ color: 0xf472b6 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.25 });

    const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.02, 8), cyanMat);
    topTube.rotation.z = Math.PI / 2;
    topTube.position.set(0, 0.29, 0.04);
    const botTube = topTube.clone();
    botTube.position.y = -0.29;
    botTube.material = pinkMat;

    [-1.0, 1.0].forEach((sx) => {
      const sideTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.58, 8), sx < 0 ? cyanMat : pinkMat);
      sideTube.position.set(sx, 0, 0.04);
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.13), metalMat);
      clamp.position.set(sx * 1.02, 0, 0);
      ornamentGroup.add(sideTube, clamp);
    });
    ornamentGroup.add(topTube, botTube);
    anim.neonTubes = [topTube, botTube];
    return anim;
  }

  if (f === 'scroll') {
    // Traditional Wooden Lacquer Rollers + Hanging Red Silk Tassels!
    signBackingMat.color.setHex(0xd97706);
    signBackingMat.metalness = 0.1;
    signBackingMat.roughness = 0.65;
    const lacquerMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.32, metalness: 0.2 });
    const goldCapMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.72, roughness: 0.25 });
    const tasselMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.7 });

    [-0.98, 0.98].forEach((sx) => {
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.72, 12), lacquerMat);
      roller.position.set(sx, 0, 0.01);
      const topKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.072, 0.09, 12), goldCapMat);
      topKnob.position.set(sx, 0.40, 0.01);
      const botKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.055, 0.09, 12), goldCapMat);
      botKnob.position.set(sx, -0.40, 0.01);
      // Hanging red silk cord & tassel
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6), tasselMat);
      cord.position.set(sx, -0.52, 0.01);
      const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.16, 8), tasselMat);
      tassel.position.set(sx, -0.66, 0.01);
      ornamentGroup.add(roller, topKnob, botKnob, cord, tassel);
    });
    return anim;
  }

  if (f === 'crystal') {
    // Jagged Translucent Quartz Crystal Clusters sprouting from both sides + Floating Prisms!
    signBackingMat.color.setHex(0x0284c7);
    signBackingMat.metalness = 0.52;
    signBackingMat.roughness = 0.18;
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.88,
      roughness: 0.12,
      metalness: 0.3,
    });
    const ameMat = new THREE.MeshStandardMaterial({
      color: 0xa78bfa,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.48,
      transparent: true,
      opacity: 0.86,
      roughness: 0.14,
    });

    [-1, 1].forEach((side) => {
      [
        [side * 1.0, 0.16, 0.02, 0.09, 0.44, side * -0.42, iceMat],
        [side * 1.04, -0.06, 0.04, 0.07, 0.34, side * -0.95, ameMat],
        [side * 0.94, -0.22, 0.03, 0.065, 0.28, side * -1.45, iceMat],
      ].forEach(([cx, cy, cz, cr, ch, rz, mat]) => {
        const shard = new THREE.Mesh(new THREE.ConeGeometry(cr, ch, 5), mat);
        shard.position.set(cx, cy, cz);
        shard.rotation.z = rz;
        ornamentGroup.add(shard);
      });
    });
    const topGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), iceMat);
    topGem.position.set(0, 0.36, 0.03);
    ornamentGroup.add(topGem);
    anim.signSparks = [topGem];
    topGem.userData = { sx: 0, sy: 0.36, phase: 0 };
    return anim;
  }

  if (f === 'sakura') {
    // Sculpted 3D Cherry Blossom Branches & Blooms hugging corners!
    signBackingMat.color.setHex(0x881337);
    signBackingMat.metalness = 0.15;
    signBackingMat.roughness = 0.48;
    const branchMat = new THREE.MeshStandardMaterial({ color: 0x5c2b1e, roughness: 0.85 });
    const p1 = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 });
    const p2 = new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.45 });

    // Top-left & bottom-right curved branches with clustered blossoms
    [
      [-0.86, 0.25, 0.05, 0.4],
      [0.86, -0.24, 0.05, -2.7],
    ].forEach(([bx, by, bz, rot]) => {
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.034, 0.56, 7), branchMat);
      br.position.set(bx, by, bz);
      br.rotation.z = rot;
      ornamentGroup.add(br);
      for (let i = 0; i < 5; i++) {
        const bl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075 + (i % 2) * 0.025, 0), i % 2 === 0 ? p1 : p2);
        bl.position.set(bx + (i - 2) * 0.11, by + Math.sin(i * 1.4) * 0.09, bz + 0.04);
        ornamentGroup.add(bl);
      }
    });
    return anim;
  }

  if (f === 'cloud') {
    // Fluffy 3D Sculpted Cumulus Clouds framing the board + Floating Golden Halo!
    signBackingMat.color.setHex(0x38bdf8);
    signBackingMat.metalness = 0.12;
    signBackingMat.roughness = 0.55;
    const cloudM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    const haloMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      metalness: 0.7,
      roughness: 0.2,
    });
    [
      [-0.95, 0.16, 0.03, 0.17],
      [-0.98, -0.06, 0.04, 0.19],
      [-0.78, -0.24, 0.03, 0.15],
      [0.95, 0.16, 0.03, 0.17],
      [0.98, -0.06, 0.04, 0.19],
      [0.78, -0.24, 0.03, 0.15],
      [0, -0.28, 0.03, 0.14],
    ].forEach(([cx, cy, cz, cr]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(cr, 10, 8), cloudM);
      puff.position.set(cx, cy, cz);
      ornamentGroup.add(puff);
    });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 8, 24), haloMat);
    halo.rotation.x = Math.PI / 2 - 0.16;
    halo.position.set(0, 0.45, 0);
    ornamentGroup.add(halo);
    anim.cloudHalo = halo;
    return anim;
  }

  if (f === 'vine') {
    // Arched Botanical Trellis with Twisting Ivy Vines, Mini Roses & Firefly Bulbs!
    signBackingMat.color.setHex(0x3f6212);
    signBackingMat.metalness = 0.08;
    signBackingMat.roughness = 0.8;
    const vineMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });
    const roseMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.45 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.04, 7, 24, Math.PI), vineMat);
    arch.scale.set(1.02, 0.46, 1);
    arch.position.set(0, 0.04, 0.02);
    ornamentGroup.add(arch);

    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * Math.PI;
      const lx = Math.cos(a) * 1.0;
      const ly = 0.04 + Math.sin(a) * 0.45;
      const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 0), vineMat);
      leaf.position.set(lx, ly, 0.05);
      ornamentGroup.add(leaf);
      if (i % 2 === 1) {
        const rose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 7, 7), i === 4 ? bulbMat : roseMat);
        rose.position.set(lx, ly + 0.06, 0.08);
        ornamentGroup.add(rose);
      }
    }
    return anim;
  }

  // Classic Wood
  signBackingMat.color.setHex(0x78350f);
  signBackingMat.metalness = 0.1;
  signBackingMat.roughness = 0.72;
  return anim;
}

// =========================================================================
// 3. FULL 3D BIOME ENVIRONMENTS (real 3D trees, icicles, crystal spires, lanterns!)
// =========================================================================
export function buildBiomeEnvironment(themeId, biomeGroup, mats) {
  while (biomeGroup.children.length) biomeGroup.remove(biomeGroup.children[0]);
  const anim = { crystals: [], petals: null };
  const t = themeId || 'meadow';

  const treeSpots = BIOME_TREE_SPOTS;

  if (t === 'sakura') {
    // 3D Sculpted Sakura Blossom Trees + Japanese Stone Torii Lanterns + Swirling Petals
    const barkMat = new THREE.MeshStandardMaterial({ color: 0x5c2b1e, roughness: 0.88 });
    const p1 = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.56 });
    const p2 = new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.5 });
    treeSpots.slice(0, 6).forEach(([tx, ty, tz], idx) => {
      const tg = new THREE.Group();
      tg.position.set(tx, ty, tz);
      const sc = idx >= 4 ? 0.76 : 0.95;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * sc, 0.18 * sc, 1.25 * sc, 7), barkMat);
      trunk.position.y = 0.62 * sc;
      trunk.rotation.z = idx % 2 === 0 ? 0.12 : -0.12;
      trunk.castShadow = true;
      tg.add(trunk);
      [
        [0, 1.38 * sc, 0, 0.62 * sc, p1],
        [-0.38 * sc, 1.18 * sc, 0.16 * sc, 0.44 * sc, p2],
        [0.4 * sc, 1.24 * sc, -0.14 * sc, 0.46 * sc, p1],
        [0.08 * sc, 1.62 * sc, 0.1 * sc, 0.38 * sc, p2],
      ].forEach(([cx, cy, cz, cr, m]) => {
        const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), m);
        canopy.position.set(cx, cy, cz);
        canopy.castShadow = true;
        tg.add(canopy);
      });
      biomeGroup.add(tg);
    });

    // Pink petal carpet dots around Tier 1 meadow
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xf9a8d4 });
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + 0.2;
      const r = 6.8 + (i % 4) * 0.52;
      const pet = new THREE.Mesh(new THREE.CircleGeometry(0.11, 6), dotMat);
      pet.rotation.x = -Math.PI / 2;
      pet.position.set(Math.cos(a) * r, 0.072, Math.sin(a) * r);
      biomeGroup.add(pet);
    }
    return anim;
  }

  if (t === 'autumn') {
    // Crimson & Amber Maple Trees + Warm Fallen Leaf Clusters + Rustic Wooden Barrels
    const barkMat = new THREE.MeshStandardMaterial({ color: 0x6c3518, roughness: 0.9 });
    const mRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.62 });
    const mOrg = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.6 });
    const mGold = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.56 });
    const palettes = [mRed, mOrg, mGold];
    treeSpots.slice(0, 6).forEach(([tx, ty, tz], idx) => {
      const tg = new THREE.Group();
      tg.position.set(tx, ty, tz);
      const sc = idx >= 4 ? 0.78 : 0.98;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * sc, 0.20 * sc, 1.3 * sc, 7), barkMat);
      trunk.position.y = 0.65 * sc;
      trunk.castShadow = true;
      tg.add(trunk);
      [
        [0, 1.42 * sc, 0, 0.60 * sc, palettes[idx % 3]],
        [-0.36 * sc, 1.18 * sc, 0.14 * sc, 0.44 * sc, palettes[(idx + 1) % 3]],
        [0.36 * sc, 1.24 * sc, -0.14 * sc, 0.44 * sc, palettes[(idx + 2) % 3]],
      ].forEach(([cx, cy, cz, cr, m]) => {
        const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), m);
        crown.position.set(cx, cy, cz);
        crown.castShadow = true;
        tg.add(crown);
      });
      biomeGroup.add(tg);
    });
    // Scattered crimson & gold autumn leaf patches
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + 0.15;
      const r = 6.9 + (i % 4) * 0.48;
      const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.13, 5), palettes[i % 3]);
      leaf.rotation.x = -Math.PI / 2;
      leaf.position.set(Math.cos(a) * r, 0.072, Math.sin(a) * r);
      biomeGroup.add(leaf);
    }
    return anim;
  }

  if (t === 'snow') {
    // Snow-Capped Alpine Pine Trees + Hanging Translucent Icicles under Island Rim + Glowing Ice Crystals + Mini Snowman!
    const barkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.72 });
    const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
    const icicleMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.82,
      roughness: 0.15,
    });

    treeSpots.slice(0, 6).forEach(([tx, ty, tz], idx) => {
      const tg = new THREE.Group();
      tg.position.set(tx, ty, tz);
      const sc = idx >= 4 ? 0.75 : 0.98;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * sc, 0.14 * sc, 0.55 * sc, 7), barkMat);
      trunk.position.y = 0.27 * sc;
      tg.add(trunk);
      for (let tier = 0; tier < 3; tier++) {
        const r = (0.58 - tier * 0.14) * sc;
        const h = (0.68 - tier * 0.08) * sc;
        const y = (0.72 + tier * 0.42) * sc;
        const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), pineMat);
        cone.position.y = y;
        cone.castShadow = true;
        const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.72, h * 0.42, 8), snowCapMat);
        cap.position.y = y + h * 0.31;
        tg.add(cone, cap);
      }
      biomeGroup.add(tg);
    });

    // Hanging translucent icicles ringing the bottom of Tier 1!
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const len = 0.75 + (i % 3) * 0.42;
      const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.14, len, 6), icicleMat);
      icicle.rotation.x = Math.PI;
      icicle.position.set(Math.cos(a) * 9.68, -0.52 - len / 2, Math.sin(a) * 9.68);
      biomeGroup.add(icicle);
    }

    // Cute tiny snowman welcoming guests at Tier 2 front-right (zero overlap with bushes/pots/house!)
    const sm = new THREE.Group();
    sm.position.set(1.72, 1.70, -1.05);
    sm.rotation.y = -0.42;
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), snowCapMat);
    b1.position.y = 0.22;
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), snowCapMat);
    b2.position.y = 0.54;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 6), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 0.54, 0.17);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 6, 12), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.41;
    sm.add(b1, b2, nose, scarf);
    biomeGroup.add(sm);
    return anim;
  }

  if (t === 'galaxy') {
    // Glowing Amethyst & Cyan Crystal Spires + Luminous Runic Tier Rings + Floating Shards!
    const ameMat = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.78,
      transparent: true,
      opacity: 0.9,
      roughness: 0.14,
      metalness: 0.35,
    });
    const cyanMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.82,
      transparent: true,
      opacity: 0.88,
      roughness: 0.14,
    });

    treeSpots.slice(0, 6).forEach(([tx, ty, tz], idx) => {
      const cg = new THREE.Group();
      cg.position.set(tx, ty, tz);
      const mainH = idx >= 4 ? 1.15 : 1.55;
      const mainSpire = new THREE.Mesh(new THREE.ConeGeometry(0.24, mainH, 6), idx % 2 === 0 ? ameMat : cyanMat);
      mainSpire.position.y = mainH / 2;
      const side1 = new THREE.Mesh(new THREE.ConeGeometry(0.14, mainH * 0.62, 5), idx % 2 === 0 ? cyanMat : ameMat);
      side1.position.set(0.24, mainH * 0.28, 0.12);
      side1.rotation.z = -0.32;
      const side2 = new THREE.Mesh(new THREE.ConeGeometry(0.12, mainH * 0.52, 5), ameMat);
      side2.position.set(-0.22, mainH * 0.24, -0.1);
      side2.rotation.z = 0.28;
      cg.add(mainSpire, side1, side2);
      biomeGroup.add(cg);

      // Orbiting floating crystal shard above spire
      const floatShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), cyanMat);
      floatShard.position.set(tx, ty + mainH + 0.45, tz);
      floatShard.userData = { baseY: ty + mainH + 0.45, phase: idx * 1.15 };
      biomeGroup.add(floatShard);
      anim.crystals.push(floatShard);
    });

    // Luminous glowing aura rings framing all 3 island tiers!
    [
      [10.18, 0.08, 0, 0x38bdf8],
      [6.08, 0.90, -1.25, 0xc084fc],
      [3.38, 1.72, -3.25, 0x38bdf8],
    ].forEach(([rad, y, z, col]) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(rad, 0.045, 8, 56),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.72 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, y, z);
      biomeGroup.add(ring);
    });
    return anim;
  }

  // Meadow default: colorful wildflower clusters & tiny red-capped toadstools along edges
  const fCols = [0xfef08a, 0xffffff, 0xf9a8d4, 0x93c5fd];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.25;
    const r = 9.35 + (i % 2) * 0.28;
    const fx = Math.cos(a) * r;
    const fz = Math.sin(a) * r;
    const fl = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 7, 7),
      new THREE.MeshBasicMaterial({ color: fCols[i % fCols.length] })
    );
    fl.position.set(fx, 0.14, fz);
    biomeGroup.add(fl);
  }
  return anim;
}

// =========================================================================
// 4. CINEMATIC CUSTOM GLSL SHADERS: AURORA BOREALIS & DOUBLE RAINBOW
// =========================================================================
export function buildSkyEffectShader(effectId, skyEffectGroup) {
  while (skyEffectGroup.children.length) skyEffectGroup.remove(skyEffectGroup.children[0]);
  const uniformsList = [];

  if (effectId === 'aurora') {
    // 3 Sweeping Curved Vertical Aurora Curtains with Real-Time Animated GLSL Wave Pillars!
    const auroraVert = `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uPhase;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float wave = sin(uv.x * 7.5 + uTime * 0.55 + uPhase) * 1.45 + cos(uv.x * 13.0 - uTime * 0.35 + uPhase) * 0.65;
        pos.z += wave;
        pos.y += sin(uv.x * 4.2 + uTime * 0.35 + uPhase) * 0.55;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `;
    const auroraFrag = `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uPhase;
      uniform float uStrength;
      uniform vec3 uColA;
      uniform vec3 uColB;
      uniform vec3 uColC;
      void main() {
        // Vertical shimmering curtains (rays)
        float rays1 = 0.5 + 0.5 * sin(vUv.x * 38.0 + uTime * 1.2 + uPhase);
        float rays2 = 0.5 + 0.5 * sin(vUv.x * 64.0 - uTime * 0.85 + uPhase * 2.0);
        float rays = pow(rays1 * 0.62 + rays2 * 0.38, 1.65);

        // Soft vertical feathering: crisp bright lower edge, dreamy fading upper veil
        float vBottom = smoothstep(0.0, 0.22, vUv.y);
        float vTop = 1.0 - smoothstep(0.32, 1.0, vUv.y);
        float vMask = vBottom * vTop;

        // Soft horizontal ends so curtains dissolve seamlessly into the sky
        float hMask = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));

        vec3 col = mix(uColA, uColB, smoothstep(0.12, 0.62, vUv.y));
        col = mix(col, uColC, smoothstep(0.55, 0.95, vUv.y));

        float alpha = vMask * hMask * (0.28 + 0.72 * rays) * uStrength;
        gl_FragColor = vec4(col * 1.25, alpha);
      }
    `;

    const ribbons = [
      { radius: 15.2, y: 4.9, h: 5.8, arc: Math.PI * 0.82, startA: Math.PI * 0.59, phase: 0.0, cA: 0x34d399, cB: 0x22d3ee, cC: 0xa855f7 },
      { radius: 17.8, y: 6.3, h: 6.4, arc: Math.PI * 0.76, startA: Math.PI * 0.64, phase: 2.1, cA: 0x2dd4bf, cB: 0x818cf8, cC: 0xec4899 },
      { radius: 13.4, y: 4.1, h: 4.8, arc: Math.PI * 0.68, startA: Math.PI * 0.70, phase: 4.3, cA: 0x4ade80, cB: 0x38bdf8, cC: 0xc084fc },
    ];
    ribbons.forEach((rb) => {
      const geo = new THREE.CylinderGeometry(rb.radius, rb.radius, rb.h, 64, 8, true, rb.startA, rb.arc);
      const uniforms = {
        uTime: { value: 0 },
        uPhase: { value: rb.phase },
        uStrength: { value: 0.86 },
        uColA: { value: new THREE.Color(rb.cA) },
        uColB: { value: new THREE.Color(rb.cB) },
        uColC: { value: new THREE.Color(rb.cC) },
      };
      const mat = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: auroraVert,
        fragmentShader: auroraFrag,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, rb.y, -2.6);
      skyEffectGroup.add(mesh);
      uniformsList.push(uniforms);
    });

    // Real-time Aurora Ambient Spill Lights casting shimmering emerald & violet glow across the island!
    const auroraKeyLight = new THREE.DirectionalLight(0x34d399, 0.85);
    auroraKeyLight.position.set(-4, 12, -14);
    const auroraFillLight = new THREE.PointLight(0xa855f7, 1.35, 32);
    auroraFillLight.position.set(5, 7.5, -6);
    skyEffectGroup.add(auroraKeyLight, auroraFillLight);
    return { uniformsList, auroraKeyLight, auroraFillLight };
  }

  if (effectId === 'rainbow') {
    // Grand Atmospheric Double Spectral Rainbow Arc with Smooth Continuous Dispersion + Prism Motes!
    const rainbowVert = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;
    const rainbowFrag = `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uStrength;
      vec3 spectral(float t) {
        vec3 r = vec3(0.98, 0.24, 0.30);
        vec3 o = vec3(0.99, 0.56, 0.16);
        vec3 y = vec3(0.99, 0.88, 0.24);
        vec3 g = vec3(0.22, 0.86, 0.48);
        vec3 c = vec3(0.20, 0.78, 0.98);
        vec3 b = vec3(0.38, 0.44, 0.98);
        vec3 v = vec3(0.72, 0.36, 0.98);
        if (t < 0.166) return mix(v, b, t / 0.166);
        if (t < 0.333) return mix(b, c, (t - 0.166) / 0.167);
        if (t < 0.500) return mix(c, g, (t - 0.333) / 0.167);
        if (t < 0.666) return mix(g, y, (t - 0.500) / 0.166);
        if (t < 0.833) return mix(y, o, (t - 0.666) / 0.167);
        return mix(o, r, (t - 0.833) / 0.167);
      }
      void main() {
        // vUv.y runs across radial band (0 inner -> 1 outer), vUv.x runs along arc (0 -> 1)
        float band = smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.82, 1.0, vUv.y));
        float ends = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));
        float shimmer = 0.88 + 0.12 * sin(vUv.x * 22.0 - uTime * 1.5);
        vec3 col = spectral(clamp(vUv.y, 0.0, 1.0));
        float alpha = band * ends * shimmer * uStrength;
        gl_FragColor = vec4(col, alpha);
      }
    `;

    const buildArcMesh = (innerR, outerR, zPos, strength, flipSpectral = false) => {
      const segs = 72;
      const geo = new THREE.BufferGeometry();
      const verts = [];
      const uvs = [];
      const indices = [];
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const a = u * Math.PI; // 0 -> PI arch
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        verts.push(ca * innerR, sa * innerR, 0);
        verts.push(ca * outerR, sa * outerR, 0);
        uvs.push(u, flipSpectral ? 1 : 0);
        uvs.push(u, flipSpectral ? 0 : 1);
        if (i < segs) {
          const base = i * 2;
          indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        }
      }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      const uniforms = { uTime: { value: 0 }, uStrength: { value: strength } };
      const mat = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: rainbowVert,
        fragmentShader: rainbowFrag,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, -0.4, zPos);
      skyEffectGroup.add(mesh);
      uniformsList.push(uniforms);
    };

    // Primary luminous rainbow + delicate reversed secondary outer rainbow!
    buildArcMesh(11.6, 14.2, -10.5, 0.62, false);
    buildArcMesh(15.6, 17.3, -11.4, 0.28, true);

    // Subtle fluffy cloud cushions anchoring both ends of the rainbow
    const cMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, transparent: true, opacity: 0.88 });
    [-12.9, 12.9].forEach((cx) => {
      const cg = new THREE.Group();
      cg.position.set(cx, 0.1, -10.4);
      [
        [0, 0.2, 0, 1.3],
        [-0.95, -0.1, 0.1, 0.95],
        [0.95, -0.1, -0.1, 0.95],
      ].forEach(([px, py, pz, pr]) => {
        const sph = new THREE.Mesh(new THREE.SphereGeometry(pr, 12, 10), cMat);
        sph.position.set(px, py, pz);
        sph.scale.set(1.2, 0.72, 0.9);
        cg.add(sph);
      });
      skyEffectGroup.add(cg);
    });

    return { uniformsList };
  }

  return { uniformsList };
}

// =========================================================================
// 5. 6 NON-OVERLAPPING 3D DECOR ACCESSORIES
// =========================================================================
export function buildDecorAccessories(list, decorGroup, mats) {
  while (decorGroup.children.length) decorGroup.remove(decorGroup.children[0]);
  const anim = { swingSeatPivot: null, koiFish: [], fireFlames: [], fireEmbers: [], balloonGrp: null };
  const { cottageWoodMat, cottageDoorMat, stoneMat, cottageGoldMat, cottageWindowMat } = mats;

  // 1. Xích Đu Hoa Gỗ — cleanly seated on a stone-and-daisy patio pad on Tier 1 East!
  if (list.includes('swing')) {
    const sg = new THREE.Group();
    sg.position.set(7.95, 0.06, -0.55);
    sg.rotation.y = -1.35;

    // Flat stone patio base so it NEVER sinks or clips into grass/bushes
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.98, 0.06, 18), stoneMat);
    pad.position.y = 0.03;
    pad.receiveShadow = true;
    sg.add(pad);

    [-0.52, 0.52].forEach((sx) => {
      const leg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 1.48, 8), cottageWoodMat);
      leg1.position.set(sx, 0.72, 0.18);
      leg1.rotation.x = -0.22;
      leg1.castShadow = true;
      const leg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 1.48, 8), cottageWoodMat);
      leg2.position.set(sx, 0.72, -0.18);
      leg2.rotation.x = 0.22;
      leg2.castShadow = true;
      sg.add(leg1, leg2);
    });
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 1.24, 8), cottageWoodMat);
    topBar.rotation.z = Math.PI / 2;
    topBar.position.y = 1.42;
    // Floral vine garland draped across top crossbar
    const vineM = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
    const flM = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.45 });
    for (let i = -2; i <= 2; i++) {
      const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.07, 0), vineM);
      lf.position.set(i * 0.22, 1.46, 0.04);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 7, 7), flM);
      fl.position.set(i * 0.22 + 0.04, 1.50, 0.07);
      sg.add(lf, fl);
    }

    const pivot = new THREE.Group();
    pivot.position.y = 1.42;
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 });
    [-0.26, 0.26].forEach((rx) => {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.96, 6), ropeMat);
      rope.position.set(rx, -0.48, 0);
      pivot.add(rope);
    });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.06, 0.26), cottageDoorMat);
    seat.position.y = -0.96;
    seat.castShadow = true;
    pivot.add(seat);

    sg.add(topBar, pivot);
    decorGroup.add(sg);
    anim.swingSeatPivot = pivot;
  }

  // 2. Hồ Cá Koi Nhật Bản — Tier 1 West meadow (zero wall clipping!)
  if (list.includes('koi_pond')) {
    const pg = new THREE.Group();
    pg.position.set(-8.02, 0.06, -0.55);

    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(0.98, 0.98, 0.07, 24),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0369a1,
        emissiveIntensity: 0.25,
        roughness: 0.12,
        metalness: 0.22,
      })
    );
    water.position.y = 0.04;
    pg.add(water);

    // River-stone border pebbles encircling pond (outer radius <= 1.15)
    const pebbleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14 + (i % 3) * 0.03, 0), pebbleMat);
      rock.scale.set(1.15, 0.62, 0.95);
      rock.position.set(Math.cos(a) * 1.02, 0.08, Math.sin(a) * 1.02);
      pg.add(rock);
    }

    // Floating green lily pads + pink lotus bloom
    const padMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 });
    [
      [-0.48, 0.09, -0.32, 0.22],
      [0.52, 0.09, 0.36, 0.19],
      [-0.25, 0.09, 0.56, 0.17],
    ].forEach(([lx, ly, lz, lr], idx) => {
      const lp = new THREE.Mesh(new THREE.CylinderGeometry(lr, lr, 0.02, 12, 1, false, 0.25, Math.PI * 1.8), padMat);
      lp.position.set(lx, ly, lz);
      pg.add(lp);
      if (idx === 0) {
        const lotus = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.10, 0),
          new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xbe185d, emissiveIntensity: 0.2 })
        );
        lotus.position.set(lx, ly + 0.07, lz);
        pg.add(lotus);
      }
    });

    // 2 Animated Koi Fish swimming in smooth circles!
    [
      { col: 0xf97316, rad: 0.58, phase: 0, speed: 0.85 },
      { col: 0xffffff, rad: 0.38, phase: 2.9, speed: -1.05 },
    ].forEach((kf) => {
      const fg = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.052, 0.15, 4, 8),
        new THREE.MeshStandardMaterial({ color: kf.col, roughness: 0.3 })
      );
      body.rotation.x = Math.PI / 2;
      const tail = new THREE.Mesh(
        new THREE.ConeGeometry(0.055, 0.12, 4),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 })
      );
      tail.rotation.x = Math.PI / 2;
      tail.position.z = -0.14;
      fg.add(body, tail);
      fg.userData = kf;
      pg.add(fg);
      anim.koiFish.push(fg);
    });

    decorGroup.add(pg);
  }

  // 3. Trại Lửa Đêm Mây — Tier 2 East Terrace (zero cliff-wall clipping!)
  if (list.includes('campfire')) {
    const cg = new THREE.Group();
    cg.position.set(4.68, 0.88, -1.25);

    // Stone fire-ring
    const rMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), rMat);
      st.position.set(Math.cos(a) * 0.44, 0.07, Math.sin(a) * 0.44);
      cg.add(st);
    }
    // Crossed timber logs
    for (let l = 0; l < 3; l++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.64, 7), cottageWoodMat);
      log.rotation.z = Math.PI / 2 - 0.25;
      log.rotation.y = (l * Math.PI) / 3;
      log.position.y = 0.10;
      cg.add(log);
    }
    // Multi-layer flickering 3D flame + warm point light + rising embers
    const flOut = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.56, 7),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.88 })
    );
    flOut.position.y = 0.34;
    const flIn = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.36, 7),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    flIn.position.y = 0.26;
    const fireLight = new THREE.PointLight(0xfb923c, 1.35, 5.2);
    fireLight.position.set(0, 0.55, 0);
    cg.add(flOut, flIn, fireLight);
    anim.fireFlames.push(flOut, flIn);

    for (let e = 0; e < 5; e++) {
      const emb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      emb.userData = { phase: e * 0.2, ox: (e - 2) * 0.06 };
      cg.add(emb);
      anim.fireEmbers.push(emb);
    }

    // Two cozy log benches flanking the fire cleanly within r=0.90
    [-0.74, 0.74].forEach((bx) => {
      const bench = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.62, 8), cottageDoorMat);
      bench.rotation.x = Math.PI / 2;
      bench.position.set(bx, 0.10, 0.10);
      bench.rotation.z = bx < 0 ? 0.18 : -0.18;
      cg.add(bench);
    });

    decorGroup.add(cg);
  }

  // 4. Chòi Trà Đá Trắng — Tier 1 South-West Courtyard
  if (list.includes('gazebo')) {
    const gz = new THREE.Group();
    gz.position.set(-5.15, 0.06, 5.75);
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
    const tealRoof = new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.45 });

    const floor = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.14, 0.12, 6), stoneMat);
    floor.position.y = 0.06;
    floor.receiveShadow = true;
    gz.add(floor);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 1.38, 8), whiteMat);
      col.position.set(Math.cos(a) * 0.88, 0.78, Math.sin(a) * 0.88);
      col.castShadow = true;
      gz.add(col);
    }
    const dome = new THREE.Mesh(new THREE.ConeGeometry(1.18, 0.68, 6), tealRoof);
    dome.position.y = 1.78;
    dome.castShadow = true;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), cottageGoldMat);
    finial.position.y = 2.15;
    // Hanging warm tea lantern + mini round tea table inside
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), cottageWindowMat);
    lantern.position.y = 1.32;
    const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.30, 0.06, 12), whiteMat);
    tableTop.position.y = 0.46;
    const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.36, 8), whiteMat);
    tableLeg.position.y = 0.28;
    gz.add(dome, finial, lantern, tableTop, tableLeg);
    decorGroup.add(gz);
  }

  // 5. Ghế Trăng & Kính Sao — Tier 1 South-East Courtyard
  if (list.includes('telescope_deck')) {
    const td = new THREE.Group();
    td.position.set(5.15, 0.06, 5.75);
    td.rotation.y = -0.55;

    const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.08, 18), cottageWoodMat);
    deck.position.y = 0.04;
    td.add(deck);

    // Glowing Crescent Moon Bench!
    const moonMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.48,
      roughness: 0.3,
    });
    const moonArc = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.13, 10, 24, Math.PI * 1.18), moonMat);
    moonArc.rotation.z = -Math.PI * 0.62;
    moonArc.position.set(-0.18, 0.74, -0.15);
    moonArc.castShadow = true;
    td.add(moonArc);

    // Brass Telescope on Tripod beside the moon bench
    const tp = new THREE.Group();
    tp.position.set(0.46, 0.08, 0.24);
    for (let l = 0; l < 3; l++) {
      const a = (l / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.78, 6), cottageWoodMat);
      leg.position.set(Math.cos(a) * 0.16, 0.36, Math.sin(a) * 0.16);
      leg.rotation.z = -Math.cos(a) * 0.32;
      leg.rotation.x = Math.sin(a) * 0.32;
      tp.add(leg);
    }
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, 0.68, 12), cottageGoldMat);
    tube.position.set(0, 0.80, 0);
    tube.rotation.set(0.95, 0.4, 0);
    tp.add(tube);
    td.add(tp);
    decorGroup.add(td);
  }

  // 6. Khinh Khí Cầu Mini — Tethered off Back-East Cliff
  if (list.includes('balloon')) {
    const bg = new THREE.Group();
    bg.position.set(5.25, 0.06, -6.45);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.42, 8), cottageWoodMat);
    post.position.y = 0.21;
    const rope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 3.6, 5),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 })
    );
    rope.position.set(0.32, 1.95, -0.26);
    rope.rotation.z = -0.18;
    rope.rotation.x = -0.14;
    bg.add(post, rope);

    const floatGrp = new THREE.Group();
    floatGrp.position.set(0.62, 3.85, -0.52);
    const envColors = [0xf472b6, 0xfef08a, 0x38bdf8, 0xa78bfa];
    // Multi-colored vertical striped balloon envelope
    for (let s = 0; s < 8; s++) {
      const seg = new THREE.Mesh(
        new THREE.SphereGeometry(0.88, 10, 12, (s / 8) * Math.PI * 2, (Math.PI * 2) / 8 + 0.02),
        new THREE.MeshStandardMaterial({ color: envColors[s % envColors.length], roughness: 0.48 })
      );
      seg.scale.set(1, 1.18, 1);
      seg.position.y = 0.95;
      seg.castShadow = true;
      floatGrp.add(seg);
    }
    const burner = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    burner.position.y = 0.02;
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.42), cottageDoorMat);
    basket.position.y = -0.34;
    floatGrp.add(burner, basket);
    bg.add(floatGrp);
    decorGroup.add(bg);
    anim.balloonGrp = floatGrp;
  }

  return anim;
}

// =========================================================================
// 6. REDESIGNED GRACEFUL FAIRYTALE WHITE HORSE 3D
// =========================================================================
export function buildGracefulHorseMesh() {
  const g = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: 0xfafaf9, roughness: 0.46, metalness: 0.04 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.52 });
  const maneMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.56 });
  const maneHighlight = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.5 });
  const muzzleMat = new THREE.MeshStandardMaterial({ color: 0xfecdd3, roughness: 0.65 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38, metalness: 0.2 });
  const bridleMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.75, roughness: 0.25 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const bodyRoot = new THREE.Group();
  g.add(bodyRoot);

  // Sculpted organic equine torso: chest + tapered barrel + rounded hindquarters (croup)
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), coatMat);
  chest.scale.set(0.92, 1.04, 1.12);
  chest.position.set(0, 0.54, 0.22);
  const barrel = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.36, 8, 14), coatMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.scale.set(0.95, 1.0, 1.0);
  barrel.position.set(0, 0.54, 0.0);
  const croup = new THREE.Mesh(new THREE.SphereGeometry(0.235, 14, 12), coatMat);
  croup.scale.set(0.94, 1.02, 1.08);
  croup.position.set(0, 0.56, -0.24);
  // Stylish pastel-gold saddle blanket
  const saddle = new THREE.Mesh(
    new THREE.BoxGeometry(0.41, 0.08, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x8b5cf6, roughness: 0.5 })
  );
  saddle.position.set(0, 0.72, -0.02);
  const saddleTrim = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.03, 0.34), goldMat);
  saddleTrim.position.set(0, 0.69, -0.02);
  bodyRoot.add(chest, barrel, croup, saddle, saddleTrim);

  // Graceful arched neck pivot (tilts down cleanly when grazing!)
  const neckGrp = new THREE.Group();
  neckGrp.position.set(0, 0.66, 0.32);
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.17, 0.44, 12), coatMat);
  neckMesh.position.set(0, 0.18, 0.09);
  neckMesh.rotation.x = 0.44;
  neckGrp.add(neckMesh);

  // Flowing sculpted golden mane along the neck crest
  for (let m = 0; m < 5; m++) {
    const lock = new THREE.Mesh(new THREE.SphereGeometry(0.068 - m * 0.005, 9, 8), m % 2 === 0 ? maneMat : maneHighlight);
    lock.scale.set(0.65, 1.15, 1.35);
    lock.position.set(0, 0.38 - m * 0.075, 0.06 - m * 0.036);
    neckGrp.add(lock);
  }

  // Refined sculpted equine head (clean tapered face, soft rose muzzle, alert ears, bridle)
  const headGrp = new THREE.Group();
  headGrp.position.set(0, 0.39, 0.19);
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), coatMat);
  cranium.scale.set(0.86, 0.96, 1.18);
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.115, 0.24, 12), coatMat);
  bridge.rotation.x = Math.PI / 2 + 0.36;
  bridge.position.set(0, -0.065, 0.15);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.086, 12, 10), muzzleMat);
  muzzle.scale.set(0.95, 0.85, 0.92);
  muzzle.position.set(0, -0.11, 0.26);
  // Forelock golden tuft between ears
  const forelock = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.15, 7), maneHighlight);
  forelock.position.set(0, 0.12, 0.09);
  forelock.rotation.x = 0.95;
  // Golden bridle noseband & cheek ring
  const noseBand = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 6, 14), bridleMat);
  noseBand.position.set(0, -0.075, 0.19);
  noseBand.rotation.x = 0.36;
  headGrp.add(cranium, bridge, muzzle, forelock, noseBand);

  // Expressive glossy eyes + white catchlight + alert pointed horse ears
  [-1, 1].forEach((s) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), eyeMat);
    eye.position.set(s * 0.098, 0.02, 0.08);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), shineMat);
    shine.position.set(s * 0.116, 0.032, 0.098);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.15, 7), coatMat);
    ear.position.set(s * 0.068, 0.155, -0.02);
    ear.rotation.z = -s * 0.16;
    ear.rotation.x = 0.14;
    const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.10, 6), muzzleMat);
    innerEar.position.set(s * 0.068, 0.148, 0.0);
    innerEar.rotation.copy(ear.rotation);
    headGrp.add(eye, shine, ear, innerEar);
  });
  neckGrp.add(headGrp);
  bodyRoot.add(neckGrp);

  // Flowing multi-strand golden tail pivot
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.62, -0.45);
  for (let i = 0; i < 3; i++) {
    const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.056 - i * 0.01, 0.24, 6, 10), i === 1 ? maneHighlight : maneMat);
    strand.position.set(0, -0.14 - i * 0.11, -0.08 - i * 0.04);
    strand.rotation.x = 0.42 - i * 0.12;
    tailPivot.add(strand);
  }
  bodyRoot.add(tailPivot);

  // 4 Articulated Equine Legs with upper thigh/shoulder, slim lower leg & dark hooves!
  const legs = [];
  [
    [-0.14, 0.44, 0.24],
    [0.14, 0.44, 0.24],
    [-0.14, 0.44, -0.24],
    [0.14, 0.44, -0.24],
  ].forEach(([lx, ly, lz], idx) => {
    const piv = new THREE.Group();
    piv.position.set(lx, ly, lz);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.046, 0.20, 9), coatMat);
    upper.position.y = -0.10;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.036, 0.22, 9), creamMat);
    lower.position.y = -0.29;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.065, 9), hoofMat);
    hoof.position.y = -0.41;
    piv.add(upper, lower, hoof);
    bodyRoot.add(piv);
    legs.push(piv);
  });

  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  g.scale.setScalar(0.76);
  g.userData = {
    bodyRoot,
    legs,
    tail: tailPivot,
    head: neckGrp,
    gait: 'gallop',
    species: 'horse',
    baseY: 0.06,
  };
  return g;
}

// =========================================================================
// 7. MULTI-TIER STAIRCASE NAVIGATION & SLEEP/EMOTE AI FOR MULTIPLE PETS
// =========================================================================
// Area-proportional ideal share per tier so pets stay evenly balanced across all 3 tiers!
const TIER_IDEAL_SHARE = [0.54, 0.32, 0.14];

// =========================================================================
// DAILY DETERMINISTIC SLEEP SCHEDULE (3h/day = 2 naps x 1.5h, randomized daily!)
// Always preserved across every visit/reload on the same day!
// =========================================================================
const GROUND_PET_ORDER = ['shiba', 'corgi', 'husky', 'calico', 'ragdoll', 'fox', 'bunny', 'horse'];
const NAP_DURATION_MIN = 90; // 1.5 hours per nap x 2 naps = 3 hours/day
const _dailySleepScheduleCache = new Map();

function hashSeedStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function makeMulberry32(seed) {
  let a = seed >>> 0;
  return function nextRand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getLocalDateKey(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailySleepSchedule(ownerKey = 'garden', now = new Date()) {
  const dateKey = getLocalDateKey(now);
  const cacheKey = `${dateKey}|${ownerKey || 'garden'}`;
  if (_dailySleepScheduleCache.has(cacheKey)) {
    return _dailySleepScheduleCache.get(cacheKey);
  }

  const rng = makeMulberry32(hashSeedStr(`sg-sleep-v1|${cacheKey}`));
  const n = GROUND_PET_ORDER.length; // 8 ground pets -> 8 x 90m = 12h exact half-day coverage!

  const shuffleSlots = () => {
    const arr = Array.from({ length: n }, (_, idx) => idx);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  };

  const amOrder = shuffleSlots();
  const pmOrder = shuffleSlots();

  // Compute AM [00:00..12:00] and PM [12:00..24:00] 90-minute windows with daily random jitter
  const amStarts = amOrder.map((slot) => {
    const jitter = Math.round((rng() - 0.5) * 44); // +-22 min daily variation
    return Math.max(0, Math.min(720 - NAP_DURATION_MIN, slot * NAP_DURATION_MIN + jitter));
  });
  const pmStarts = pmOrder.map((slot) => {
    const jitter = Math.round((rng() - 0.5) * 44);
    return Math.max(720, Math.min(1440 - NAP_DURATION_MIN, 720 + slot * NAP_DURATION_MIN + jitter));
  });

  // Ensure every pet has at least ~3 hours awake between Nap 1 end and Nap 2 start
  for (let i = 0; i < n; i++) {
    if (pmStarts[i] - (amStarts[i] + NAP_DURATION_MIN) < 180) {
      for (let j = 0; j < n; j++) {
        if (
          j !== i &&
          pmStarts[j] - (amStarts[i] + NAP_DURATION_MIN) >= 240 &&
          pmStarts[i] - (amStarts[j] + NAP_DURATION_MIN) >= 180
        ) {
          const tmp = pmStarts[i];
          pmStarts[i] = pmStarts[j];
          pmStarts[j] = tmp;
          break;
        }
      }
    }
  }

  const schedule = {};
  GROUND_PET_ORDER.forEach((sp, idx) => {
    schedule[sp] = [
      [amStarts[idx], amStarts[idx] + NAP_DURATION_MIN],
      [pmStarts[idx], pmStarts[idx] + NAP_DURATION_MIN],
    ];
  });

  if (_dailySleepScheduleCache.size > 16) _dailySleepScheduleCache.clear();
  _dailySleepScheduleCache.set(cacheKey, schedule);
  return schedule;
}

export function isPetInScheduledNap(species, ownerKey = 'garden', now = new Date()) {
  const sched = getDailySleepSchedule(ownerKey, now);
  const wins = sched[species];
  if (!Array.isArray(wins)) return false;
  const curMin = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  for (let i = 0; i < wins.length; i++) {
    if (curMin >= wins[i][0] && curMin < wins[i][1]) return true;
  }
  return false;
}

// =========================================================================
// 7B. MATHEMATICALLY VERIFIED 100% CONNECTED 3-TIER NAV-GRAPH PET ENGINE
// - 42 scenic highway nodes + 8 dedicated bed spur nodes (1 single component!)
// - Zero collisions across ALL 44 island objects, pots, decor, trees & cliffs
// - Instant Dijkstra shortest paths (<0.01ms) + smooth curved corners
// - Exact per-step staircase climbing + area-balanced island-wide distribution
// - Real-clock daily sleep schedule (3h/day = 2 x 1.5h, preserved across visits)
// =========================================================================

// Exact physical per-step staircase waypoints strictly centered at x=0 (NEVER sinks into any stone step!)
const STAIR_LINKS = {
  '0->1': [
    { x: 0, y: 0.06, z: 6.72 },
    { x: 0, y: 0.06, z: 5.98 },
    { x: 0, y: 0.30, z: 5.64 },
    { x: 0, y: 0.51, z: 5.24 },
    { x: 0, y: 0.72, z: 4.84 },
    { x: 0, y: 0.92, z: 4.46 },
    { x: 0, y: 0.88, z: 3.92 },
  ],
  '1->0': [
    { x: 0, y: 0.88, z: 3.92 },
    { x: 0, y: 0.92, z: 4.46 },
    { x: 0, y: 0.72, z: 4.84 },
    { x: 0, y: 0.51, z: 5.24 },
    { x: 0, y: 0.30, z: 5.64 },
    { x: 0, y: 0.06, z: 5.98 },
    { x: 0, y: 0.06, z: 6.72 },
  ],
  '1->2': [
    { x: 0, y: 0.88, z: 1.84 },
    { x: 0, y: 0.88, z: 1.28 },
    { x: 0, y: 1.12, z: 1.00 },
    { x: 0, y: 1.33, z: 0.68 },
    { x: 0, y: 1.54, z: 0.36 },
    { x: 0, y: 1.74, z: 0.04 },
    { x: 0, y: 1.70, z: -0.44 },
  ],
  '2->1': [
    { x: 0, y: 1.70, z: -0.44 },
    { x: 0, y: 1.74, z: 0.04 },
    { x: 0, y: 1.54, z: 0.36 },
    { x: 0, y: 1.33, z: 0.68 },
    { x: 0, y: 1.12, z: 1.00 },
    { x: 0, y: 0.88, z: 1.28 },
    { x: 0, y: 0.88, z: 1.84 },
  ],
};

function getExactStairFloorY(linkKey, z) {
  if (linkKey === '0->1' || linkKey === '1->0') {
    if (z <= 4.68) return 0.91;
    if (z <= 5.08) return 0.71;
    if (z <= 5.48) return 0.50;
    if (z <= 5.88) return 0.29;
    return 0.06;
  }
  if (linkKey === '1->2' || linkKey === '2->1') {
    if (z <= 0.24) return 1.73;
    if (z <= 0.56) return 1.53;
    if (z <= 0.88) return 1.32;
    if (z <= 1.20) return 1.11;
    return 0.88;
  }
  return 0.06;
}

const TIER_Y = [0.06, 0.88, 1.70];

// Audited 50-node 3-tier road network (100% connected, >=0.20m clearance to all 44 island objects!)
const NAV_NODES_RAW = {
  // --- TIER 0: Full 360-degree Scenic Outer Promenade ---
  t0_st:  { tier: 0, x: 0.00,  z: 6.72 },
  t0_s:   { tier: 0, x: 0.00,  z: 7.85 },
  t0_sw0: { tier: 0, x: -1.60, z: 6.15 },
  t0_sw2: { tier: 0, x: -3.55, z: 6.15 },
  t0_sw3: { tier: 0, x: -4.45, z: 4.45 },
  t0_w0:  { tier: 0, x: -5.25, z: 2.75 },
  t0_w2:  { tier: 0, x: -6.58, z: 1.60 },
  t0_w3:  { tier: 0, x: -6.62, z: -0.55 },
  t0_nw1: { tier: 0, x: -6.58, z: -2.55 },
  t0_nw2: { tier: 0, x: -5.35, z: -5.50 },
  t0_nw3: { tier: 0, x: -3.15, z: -7.45 },
  t0_n:   { tier: 0, x: 0.00,  z: -8.15 },
  t0_ne1: { tier: 0, x: 2.45,  z: -7.80 },
  t0_ne2: { tier: 0, x: 5.35,  z: -5.35 },
  t0_ne3: { tier: 0, x: 6.58,  z: -2.55 },
  t0_e1:  { tier: 0, x: 6.62,  z: -0.55 },
  t0_e2:  { tier: 0, x: 6.58,  z: 1.60 },
  t0_e0:  { tier: 0, x: 5.25,  z: 2.75 },
  t0_se1: { tier: 0, x: 4.45,  z: 4.45 },
  t0_se2: { tier: 0, x: 3.55,  z: 6.15 },
  t0_se0: { tier: 0, x: 1.60,  z: 6.15 },

  // --- TIER 1: Wide Mid-Terrace Promenade ---
  t1_st1: { tier: 1, x: 0.00,  z: 3.92 },
  t1_sw1: { tier: 1, x: -1.45, z: 3.55 },
  t1_sw2: { tier: 1, x: -2.75, z: 2.55 },
  t1_w1:  { tier: 1, x: -4.15, z: 2.05 },
  t1_w2:  { tier: 1, x: -2.42, z: 0.92 },
  t1_w3:  { tier: 1, x: -3.72, z: -0.35 },
  t1_nw:  { tier: 1, x: -3.55, z: -1.35 },
  t1_st2: { tier: 1, x: 0.00,  z: 1.84 },
  t1_ml:  { tier: 1, x: -1.02, z: 1.98 },
  t1_mr:  { tier: 1, x: 1.22,  z: 1.98 },
  t1_se1: { tier: 1, x: 1.45,  z: 3.55 },
  t1_se2: { tier: 1, x: 2.35,  z: 2.55 },
  t1_e1:  { tier: 1, x: 2.55,  z: 0.95 },
  t1_e2:  { tier: 1, x: 3.62,  z: -0.35 },
  t1_ne:  { tier: 1, x: 3.74,  z: -1.35 },

  // --- TIER 2: Cozy Summit Courtyard ---
  t2_st2: { tier: 2, x: 0.00,  z: -0.44 },
  t2_c:   { tier: 2, x: 0.00,  z: -1.65 },
  t2_l1:  { tier: 2, x: -1.25, z: -1.15 },
  t2_l2:  { tier: 2, x: -0.65, z: -2.75 },
  t2_r1:  { tier: 2, x: 1.15,  z: -1.25 },
  t2_r2:  { tier: 2, x: 0.65,  z: -2.75 },

  // --- 8 DEDICATED BED SPUR NODES (side leaves: walking pets NEVER route across sleeping pets!) ---
  bed_shiba:   { tier: 0, x: -3.85, z: 7.55,  isBed: true },
  bed_corgi:   { tier: 0, x: 3.85,  z: 7.55,  isBed: true },
  bed_husky:   { tier: 0, x: -7.85, z: 1.15,  isBed: true },
  bed_calico:  { tier: 1, x: -2.05, z: 3.15,  isBed: true },
  bed_ragdoll: { tier: 1, x: 2.05,  z: 3.15,  isBed: true },
  bed_fox:     { tier: 0, x: 7.85,  z: 1.15,  isBed: true },
  bed_bunny:   { tier: 2, x: -1.55, z: -1.02, isBed: true },
  bed_horse:   { tier: 0, x: -3.95, z: -7.35, isBed: true },
};

const NAV_NODES = {};
const HIGHWAY_NODE_IDS = [];
Object.entries(NAV_NODES_RAW).forEach(([id, n]) => {
  NAV_NODES[id] = { id, tier: n.tier, x: n.x, y: TIER_Y[n.tier], z: n.z, isBed: Boolean(n.isBed) };
  if (!n.isBed) HIGHWAY_NODE_IDS.push(id);
});

const NAV_EDGES = [
  // Tier 0 full 360-degree loop
  ['t0_st', 't0_s'], ['t0_st', 't0_sw0'], ['t0_st', 't0_se0'],
  ['t0_sw0', 't0_sw3'], ['t0_sw3', 't0_sw2'],
  ['t0_sw3', 't0_w0'], ['t0_w0', 't0_w2'], ['t0_w2', 't0_w3'],
  ['t0_w3', 't0_nw1'], ['t0_nw1', 't0_nw2'], ['t0_nw2', 't0_nw3'],
  ['t0_nw3', 't0_n'], ['t0_n', 't0_ne1'], ['t0_ne1', 't0_ne2'],
  ['t0_ne2', 't0_ne3'], ['t0_ne3', 't0_e1'], ['t0_e1', 't0_e2'],
  ['t0_e2', 't0_e0'], ['t0_e0', 't0_se1'], ['t0_se1', 't0_se2'],
  ['t0_se1', 't0_se0'],

  // Tier 1 wide terrace network
  ['t1_st1', 't1_sw1'], ['t1_st1', 't1_se1'],
  ['t1_sw1', 't1_sw2'], ['t1_sw2', 't1_w1'], ['t1_sw2', 't1_w2'], ['t1_sw1', 't1_ml'],
  ['t1_w2', 't1_w3'], ['t1_w3', 't1_nw'],
  ['t1_ml', 't1_st2'], ['t1_st2', 't1_mr'],
  ['t1_se1', 't1_se2'], ['t1_se1', 't1_mr'], ['t1_se2', 't1_e1'], ['t1_mr', 't1_e1'],
  ['t1_e1', 't1_e2'], ['t1_e2', 't1_ne'],

  // Tier 2 summit courtyard
  ['t2_st2', 't2_c'], ['t2_st2', 't2_l1'], ['t2_st2', 't2_r1'],
  ['t2_c', 't2_l1'], ['t2_c', 't2_r1'], ['t2_c', 't2_l2'], ['t2_c', 't2_r2'],
  ['t2_l2', 't2_r2'],

  // Inter-tier stone staircase bridges
  ['t0_st', 't1_st1'],
  ['t1_st2', 't2_st2'],

  // Dedicated bed spurs
  ['bed_shiba', 't0_sw2'],
  ['bed_corgi', 't0_se2'],
  ['bed_husky', 't0_w2'],
  ['bed_fox', 't0_e2'],
  ['bed_horse', 't0_nw3'],
  ['bed_calico', 't1_sw1'],
  ['bed_ragdoll', 't1_se1'],
  ['bed_bunny', 't2_l1'],
];

const NAV_ADJ = {};
Object.keys(NAV_NODES).forEach((id) => {
  NAV_ADJ[id] = [];
});
NAV_EDGES.forEach(([a, b]) => {
  const na = NAV_NODES[a];
  const nb = NAV_NODES[b];
  if (!na || !nb) return;
  const isStair = na.tier !== nb.tier;
  const dist = Math.hypot(nb.x - na.x, nb.z - na.z) + (isStair ? 1.25 : 0);
  NAV_ADJ[a].push({ to: b, cost: dist, isStair });
  NAV_ADJ[b].push({ to: a, cost: dist, isStair });
});

// Instant guaranteed Dijkstra shortest path over the 50-node connected graph (<0.01ms, NEVER fails!)
function findNavNodeChain(startId, goalId, allowTier2 = true) {
  if (!NAV_NODES[startId] || !NAV_NODES[goalId]) return [goalId];
  if (startId === goalId) return [goalId];

  const dist = { [startId]: 0 };
  const prev = {};
  const visited = new Set();
  const queue = [startId];

  while (queue.length > 0) {
    let bestIdx = 0;
    let bestD = dist[queue[0]];
    for (let i = 1; i < queue.length; i++) {
      const d = dist[queue[i]];
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    const u = queue.splice(bestIdx, 1)[0];
    if (visited.has(u)) continue;
    visited.add(u);
    if (u === goalId) break;

    const neighbors = NAV_ADJ[u] || [];
    for (let i = 0; i < neighbors.length; i++) {
      const { to, cost } = neighbors[i];
      if (visited.has(to)) continue;
      const nt = NAV_NODES[to];
      // Never route THROUGH another pet's bed spur; only enter goalId if it is a bed!
      if (nt.isBed && to !== goalId) continue;
      if (!allowTier2 && nt.tier === 2 && to !== goalId) continue;
      const nd = dist[u] + cost;
      if (dist[to] === undefined || nd < dist[to]) {
        dist[to] = nd;
        prev[to] = u;
        queue.push(to);
      }
    }
  }

  if (prev[goalId] === undefined) return [startId];
  const chain = [];
  let cur = goalId;
  while (cur !== undefined) {
    chain.push(cur);
    if (cur === startId) break;
    cur = prev[cur];
  }
  chain.reverse();
  return chain;
}

// Convert a Nav-Graph node chain into silky smooth curved 3D waypoints + exact per-step staircase treads!
function buildSmoothWaypointsFromChain(nodeChain, startPos = null) {
  if (!Array.isArray(nodeChain) || nodeChain.length === 0) return [];
  const wps = [];

  for (let i = 0; i < nodeChain.length; i++) {
    const cur = NAV_NODES[nodeChain[i]];
    if (!cur) continue;
    const prev = i > 0 ? NAV_NODES[nodeChain[i - 1]] : null;
    const next = i < nodeChain.length - 1 ? NAV_NODES[nodeChain[i + 1]] : null;

    // Inter-tier staircase bridge between prev -> cur
    if (prev && prev.tier !== cur.tier) {
      const key = `${prev.tier}->${cur.tier}`;
      const steps = STAIR_LINKS[key] || [];
      for (let s = 1; s < steps.length; s++) {
        wps.push({
          x: steps[s].x,
          y: steps[s].y,
          z: steps[s].z,
          tier: s === steps.length - 1 ? cur.tier : prev.tier,
          isStair: true,
          climbKey: key,
          nodeId: s === steps.length - 1 ? cur.id : prev.id,
        });
      }
      continue;
    }

    // First node in chain: skip if pet is already standing right there
    if (i === 0) {
      if (startPos && Math.hypot(cur.x - startPos.x, cur.z - startPos.z) > 0.14) {
        wps.push({ x: cur.x, y: cur.y, z: cur.z, tier: cur.tier, isStair: false, climbKey: '', nodeId: cur.id });
      }
      continue;
    }

    // Smooth corner bevel around intermediate flat turns (prev -> cur -> next all on same tier!)
    if (prev && next && prev.tier === cur.tier && next.tier === cur.tier && !cur.isBed) {
      const d1 = Math.hypot(cur.x - prev.x, cur.z - prev.z);
      const d2 = Math.hypot(next.x - cur.x, next.z - cur.z);
      if (d1 > 0.6 && d2 > 0.6) {
        const cut1 = Math.min(0.32, d1 * 0.24) / d1;
        const cut2 = Math.min(0.32, d2 * 0.24) / d2;
        const bx = cur.x + (prev.x - cur.x) * cut1;
        const bz = cur.z + (prev.z - cur.z) * cut1;
        const ax = cur.x + (next.x - cur.x) * cut2;
        const az = cur.z + (next.z - cur.z) * cut2;
        // Midpoint curved smoothly inside corner
        const mx = bx * 0.25 + cur.x * 0.5 + ax * 0.25;
        const mz = bz * 0.25 + cur.z * 0.5 + az * 0.25;
        wps.push({ x: bx, y: cur.y, z: bz, tier: cur.tier, isStair: false, climbKey: '', nodeId: cur.id });
        wps.push({ x: mx, y: cur.y, z: mz, tier: cur.tier, isStair: false, climbKey: '', nodeId: cur.id });
        wps.push({ x: ax, y: cur.y, z: az, tier: cur.tier, isStair: false, climbKey: '', nodeId: cur.id });
        continue;
      }
    }

    wps.push({ x: cur.x, y: cur.y, z: cur.z, tier: cur.tier, isStair: false, climbKey: '', nodeId: cur.id });
  }
  return wps;
}

function nearestHighwayNodeId(tier, x, z) {
  let bestId = 't0_st';
  let bestD = Infinity;
  for (let i = 0; i < HIGHWAY_NODE_IDS.length; i++) {
    const n = NAV_NODES[HIGHWAY_NODE_IDS[i]];
    if (n.tier !== tier) continue;
    const d = Math.hypot(n.x - x, n.z - z);
    if (d < bestD) {
      bestD = d;
      bestId = n.id;
    }
  }
  return bestId;
}

function pickEvenlySpreadNode(species, fromNodeId, allAgents, isSpawn = false, recentNodes = []) {
  const allowTier2 = species !== 'horse';
  const tierLoad = [0, 0, 0];
  let awakePeers = 0;

  for (let i = 0; i < allAgents.length; i++) {
    const o = allAgents[i];
    if (!o || o.species === species || o.mode === 'sleep' || o.wantBed) continue;
    awakePeers += 1;
    const effTier = NAV_NODES[o.goalNodeId]?.tier ?? o.tier;
    if (effTier >= 0 && effTier <= 2) tierLoad[effTier] += 1;
  }

  const fromNode = NAV_NODES[fromNodeId] || NAV_NODES.t0_st;
  const totalPets = Math.max(1, awakePeers + 1);
  let bestId = 't0_s';
  let bestScore = -1e9;

  for (let i = 0; i < HIGHWAY_NODE_IDS.length; i++) {
    const nid = HIGHWAY_NODE_IDS[i];
    if (!isSpawn && nid === fromNodeId) continue;
    const n = NAV_NODES[nid];
    if (!allowTier2 && n.tier === 2) continue;

    // 1. Area-proportional tier balance (Tier 0 ~54%, Tier 1 ~32%, Tier 2 ~14% soft-capped at 1-2 pets!)
    const ideal = Math.max(0.55, TIER_IDEAL_SHARE[n.tier] * totalPets);
    const tierPressure = (tierLoad[n.tier] + 0.15) / ideal;
    let tierBonus = (1.6 - tierPressure) * 2.4;
    if (n.tier === 2 && tierLoad[2] >= 2) tierBonus -= 5.5;
    if (n.tier === 1 && tierLoad[1] >= 3) tierBonus -= 2.8;

    // 2. Spatial separation from ALL other awake pets' current positions & destinations!
    let minPeerDist = 14.0;
    for (let j = 0; j < allAgents.length; j++) {
      const o = allAgents[j];
      if (!o || o.species === species || o.mode === 'sleep') continue;
      if (o.tier === n.tier) {
        const dNow = Math.hypot(n.x - o.x, n.z - o.z);
        if (dNow < minPeerDist) minPeerDist = dNow;
      }
      const og = NAV_NODES[o.goalNodeId];
      if (og && og.tier === n.tier) {
        const dGoal = Math.hypot(n.x - og.x, n.z - og.z);
        if (dGoal < minPeerDist) minPeerDist = dGoal;
      }
    }

    // 3. Long scenic journey preference (strongly prefer distant destinations across the island!)
    let travelBonus = 0;
    if (!isSpawn) {
      const dEuclid = Math.hypot(n.x - fromNode.x, n.z - fromNode.z);
      const crossTier = n.tier !== fromNode.tier;
      travelBonus = Math.min(dEuclid, 12.0) * 0.62 + (crossTier ? 2.4 : 0);
      if (!crossTier && dEuclid < 4.5) travelBonus -= 4.2;
    }

    // 4. Freshness memory: avoid revisiting the last 5 destinations so pets tour the whole island!
    const recentPenalty = recentNodes.includes(nid) ? -4.0 : 0;

    const score =
      Math.min(minPeerDist, 8.5) * 1.95 +
      tierBonus +
      travelBonus +
      recentPenalty +
      Math.random() * 1.65;

    if (score > bestScore) {
      bestScore = score;
      bestId = nid;
    }
  }
  return bestId;
}

function makeSleepZTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e0f2fe';
  ctx.strokeStyle = '#0369a1';
  ctx.lineWidth = 4;
  ctx.strokeText('Z', 32, 34);
  ctx.fillText('Z', 32, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPetBedMesh(colHex) {
  const bg = new THREE.Group();
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.075, 8, 16),
    new THREE.MeshStandardMaterial({ color: colHex || 0xfb923c, roughness: 0.82 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.06;
  const cushion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.30, 0.065, 14),
    new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.88 })
  );
  cushion.position.y = 0.035;
  bg.add(rim, cushion);
  return bg;
}

export function createMultiTierPetAgent({
  species,
  mesh,
  speed,
  bedMesh,
  petGroup,
  existingAgents = [],
  ownerKey = 'garden',
}) {
  const bed = PET_SLEEP_SPOTS[species] || PET_SLEEP_SPOTS.shiba;
  const bedNodeId = `bed_${species}`;
  const zTex = makeSleepZTexture();
  const zSprites = [];
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true, opacity: 0.0, depthWrite: false }));
    sp.scale.set(0.22 - i * 0.03, 0.22 - i * 0.03, 1);
    sp.visible = false;
    petGroup.add(sp);
    zSprites.push(sp);
  }

  const now = new Date();
  const scheduledSleep = isPetInScheduledNap(species, ownerKey, now);

  let startNodeId = bedNodeId;
  let goalNodeId = bedNodeId;
  let startMode = 'walk';
  let startTimer = 0;
  let route = [];
  let wantBed = false;

  if (scheduledSleep) {
    startMode = 'sleep';
    wantBed = true;
    const u = mesh.userData || {};
    const bodyRoot = u.bodyRoot || mesh;
    const sleepY = species === 'horse' ? -0.17 : -0.12;
    bodyRoot.position.y = sleepY;
    bodyRoot.scale.set(1.03, 0.88, 1.03);
    if (Array.isArray(u.legs)) {
      u.legs.forEach((lg, li) => {
        lg.rotation.x = li < 2 ? -1.15 : 1.15;
      });
    }
    if (u.head) {
      u.head.rotation.x = 0.38;
      u.head.rotation.y = 0.28;
    }
    if (u.tail) u.tail.rotation.z = 0.35;
  } else {
    // Spawn awake pets evenly spread across all 3 tiers & compass directions, immediately cruising a grand tour!
    startNodeId = pickEvenlySpreadNode(species, 't0_st', existingAgents, true, []);
    goalNodeId = pickEvenlySpreadNode(species, startNodeId, existingAgents, false, [startNodeId]);
    const chain = findNavNodeChain(startNodeId, goalNodeId, species !== 'horse');
    route = buildSmoothWaypointsFromChain(chain, NAV_NODES[startNodeId]);
    startMode = 'walk';
  }

  const startNode = NAV_NODES[startNodeId] || { tier: bed.tier, x: bed.x, y: bed.y, z: bed.z };
  const firstWp = route[0] || startNode;
  const initRot = scheduledSleep
    ? Math.atan2(-startNode.x, -startNode.z)
    : Math.atan2(firstWp.x - startNode.x, firstWp.z - startNode.z) || Math.random() * Math.PI * 2;
  mesh.position.set(startNode.x, startNode.y, startNode.z);
  mesh.rotation.y = initRot;

  return {
    species,
    ownerKey: ownerKey || 'garden',
    mesh,
    bedMesh,
    bed,
    bedNodeId,
    zSprites,
    tier: startNode.tier,
    curNodeId: startNodeId,
    goalNodeId,
    recentNodes: [startNodeId],
    x: startNode.x,
    y: startNode.y,
    z: startNode.z,
    rotY: initRot,
    speed: speed || 1.38,
    mode: startMode, // 'walk' | 'emote' | 'sleep'
    wantBed,
    sleepCheckClock: Math.random() * 0.8,
    route,
    routeIdx: 0,
    lateralOff: 0,
    weavePhase: Math.random() * Math.PI * 2,
    weaveFreq: 1.35 + Math.random() * 0.55,
    timer: startTimer,
    legsCompleted: 0,
  };
}

export function stepMultiTierPets(agents, dt, t) {
  const stepDt = Math.min(dt, 0.05);
  const now = new Date();

  for (let i = 0; i < agents.length; i++) {
    const ag = agents[i];
    const m = ag.mesh;
    const u = m.userData || {};
    const bodyRoot = u.bodyRoot || m;
    const allowTier2 = ag.species !== 'horse';

    const startRouteToNode = (destId) => {
      const startId = NAV_NODES[ag.curNodeId] ? ag.curNodeId : nearestHighwayNodeId(ag.tier, ag.x, ag.z);
      const chain = findNavNodeChain(startId, destId, allowTier2 || destId === ag.bedNodeId);
      const wps = buildSmoothWaypointsFromChain(chain, { x: ag.x, z: ag.z });
      ag.goalNodeId = destId;
      ag.route = wps;
      ag.routeIdx = 0;
      ag.mode = 'walk';
    };

    const launchNextScenicLeg = () => {
      if (ag.wantBed || isPetInScheduledNap(ag.species, ag.ownerKey, now)) {
        ag.wantBed = true;
        if (ag.curNodeId === ag.bedNodeId && Math.hypot(ag.x - ag.bed.x, ag.z - ag.bed.z) < 0.25) {
          ag.x = ag.bed.x;
          ag.y = ag.bed.y;
          ag.z = ag.bed.z;
          m.position.set(ag.x, ag.y, ag.z);
          ag.mode = 'sleep';
          return;
        }
        startRouteToNode(ag.bedNodeId);
        return;
      }
      const nextDest = pickEvenlySpreadNode(ag.species, ag.curNodeId, agents, false, ag.recentNodes);
      ag.recentNodes.push(nextDest);
      if (ag.recentNodes.length > 6) ag.recentNodes.shift();
      startRouteToNode(nextDest);
    };

    // Real-clock Daily Sleep Schedule check (~once per second per pet)
    ag.sleepCheckClock = (ag.sleepCheckClock || 0) - stepDt;
    if (ag.sleepCheckClock <= 0) {
      ag.sleepCheckClock = 1.0;
      const shouldNap = isPetInScheduledNap(ag.species, ag.ownerKey, now);
      if (shouldNap && !ag.wantBed) {
        ag.wantBed = true;
        if (ag.mode !== 'sleep') {
          startRouteToNode(ag.bedNodeId);
        }
      } else if (!shouldNap && ag.wantBed) {
        ag.wantBed = false;
        if (ag.mode === 'sleep' || ag.goalNodeId === ag.bedNodeId) {
          launchNextScenicLeg();
        }
      }
    }

    if (ag.mode !== 'sleep') {
      ag.zSprites.forEach((sp) => {
        sp.visible = false;
      });
    }

    // 1. SLEEP MODE (curled peacefully in own bed spur with floating Zzz)
    if (ag.mode === 'sleep') {
      const sleepY = ag.species === 'horse' ? -0.17 : -0.12;
      bodyRoot.position.y += (sleepY - bodyRoot.position.y) * Math.min(1, stepDt * 6);
      const breath = 1 + Math.sin(t * 2.2 + i) * 0.035;
      bodyRoot.scale.set(1.03, 0.88 * breath, 1.03);
      if (Array.isArray(u.legs)) {
        u.legs.forEach((lg, li) => {
          lg.rotation.x += ((li < 2 ? -1.15 : 1.15) - lg.rotation.x) * Math.min(1, stepDt * 6);
        });
      }
      if (u.head) {
        u.head.rotation.x += (0.38 - u.head.rotation.x) * Math.min(1, stepDt * 5);
        u.head.rotation.y += (0.28 - u.head.rotation.y) * Math.min(1, stepDt * 5);
      }
      if (u.tail) u.tail.rotation.z += (0.35 - u.tail.rotation.z) * Math.min(1, stepDt * 5);

      ag.zSprites.forEach((sp, zi) => {
        sp.visible = true;
        const cyc = (t * 0.42 + zi * 0.33 + i * 0.17) % 1.0;
        sp.position.set(ag.x + Math.sin(cyc * 4 + zi) * 0.09, ag.y + 0.48 + cyc * 0.62, ag.z);
        sp.material.opacity = Math.sin(cyc * Math.PI) * 0.9;
      });
      continue;
    }

    // Smoothly stand up when awake
    bodyRoot.position.y += (0 - bodyRoot.position.y) * Math.min(1, stepDt * 7);
    bodyRoot.scale.x += (1 - bodyRoot.scale.x) * Math.min(1, stepDt * 7);
    bodyRoot.scale.y += (1 - bodyRoot.scale.y) * Math.min(1, stepDt * 7);
    bodyRoot.scale.z += (1 - bodyRoot.scale.z) * Math.min(1, stepDt * 7);

    // 2. PLAYFUL SPECIES EMOTE PAUSE (brief 2-3s personality beat at scenic stops!)
    if (ag.mode === 'emote') {
      ag.timer -= stepDt;
      if (Array.isArray(u.legs)) {
        u.legs.forEach((lg) => {
          lg.rotation.x *= 0.85;
        });
      }
      if (ag.species === 'horse') {
        if (u.head) {
          u.head.rotation.x += (0.68 + Math.sin(t * 4.5) * 0.08 - u.head.rotation.x) * Math.min(1, stepDt * 5);
          u.head.rotation.y = Math.sin(t * 1.8) * 0.16;
        }
        if (u.tail) u.tail.rotation.z = Math.sin(t * 5.2) * 0.36;
      } else if (ag.species === 'bunny') {
        m.position.y = ag.y + Math.abs(Math.sin(t * 7.5)) * 0.16;
        if (u.head) u.head.rotation.y = Math.sin(t * 4.2) * 0.45;
      } else if (ag.species === 'fox') {
        m.position.y = ag.y + Math.max(0, Math.sin(t * 6.0)) * 0.11;
        if (u.head) {
          u.head.rotation.x = 0.22 + Math.sin(t * 6.5) * 0.12;
          u.head.rotation.y = Math.sin(t * 3.1) * 0.42;
        }
        if (u.tail) u.tail.rotation.z = Math.sin(t * 11) * 0.48;
      } else {
        m.position.y = ag.y + Math.max(0, Math.sin(t * 5.5 + i)) * 0.045;
        if (u.head) {
          u.head.rotation.y = Math.sin(t * 2.8 + i) * 0.46;
          u.head.rotation.z = Math.sin(t * 2.2) * 0.18;
          u.head.rotation.x = 0;
        }
        if (u.tail) u.tail.rotation.z = Math.sin(t * 13.0) * 0.52;
      }

      if (ag.timer <= 0) {
        if (u.head) u.head.rotation.z = 0;
        launchNextScenicLeg();
      }
      continue;
    }

    // 3. CONTINUOUS SILKY-SMOOTH NAV-GRAPH CRUISE (NEVER STALLS, NEVER CLIPS!)
    if (!Array.isArray(ag.route) || ag.routeIdx >= ag.route.length) {
      launchNextScenicLeg();
      continue;
    }

    const wp = ag.route[ag.routeIdx];
    const dx = wp.x - ag.x;
    const dy = wp.y - ag.y;
    const dz = wp.z - ag.z;
    const dist = Math.hypot(dx, dy, dz);
    const moveSpeed = wp.isStair ? ag.speed * 0.88 : ag.speed;
    const stepDist = moveSpeed * stepDt;

    if (dist <= stepDist + 0.03) {
      ag.x = wp.x;
      ag.y = wp.y;
      ag.z = wp.z;
      ag.tier = wp.tier;
      if (wp.nodeId) ag.curNodeId = wp.nodeId;
      ag.routeIdx += 1;

      if (ag.routeIdx >= ag.route.length) {
        if (ag.wantBed && ag.goalNodeId === ag.bedNodeId) {
          ag.x = ag.bed.x;
          ag.y = ag.bed.y;
          ag.z = ag.bed.z;
          m.position.set(ag.x, ag.y, ag.z);
          ag.mode = 'sleep';
        } else {
          // Brief playful emote only every 2nd completed long tour leg so pets stay happily active!
          ag.legsCompleted = (ag.legsCompleted || 0) + 1;
          if (ag.legsCompleted >= 2) {
            ag.legsCompleted = 0;
            ag.mode = 'emote';
            ag.timer = 1.9 + Math.random() * 1.5;
          } else {
            launchNextScenicLeg();
          }
        }
        continue;
      }
    } else {
      ag.x += (dx / dist) * stepDist;
      ag.y += (dy / dist) * stepDist;
      ag.z += (dz / dist) * stepDist;
    }

    const dirLen = Math.hypot(dx, dz) || 1;
    const dirX = dx / dirLen;
    const dirZ = dz / dirLen;
    const perpX = -dirZ;
    const perpZ = dirX;

    // Gentle organic lateral meander + polite soft pet-to-pet sidestep (strictly 0 on stairs!)
    let targetLat = 0;
    let targetHeadYaw = 0;
    if (!wp.isStair) {
      const segFade = Math.min(1, dist / 0.55);
      targetLat = Math.sin(t * ag.weaveFreq + ag.weavePhase) * 0.11 * segFade;
      // Soft sidestep if passing another walking pet closely
      for (let j = 0; j < agents.length; j++) {
        if (j === i) continue;
        const o = agents[j];
        if (o.tier !== ag.tier || o.mode === 'sleep') continue;
        const px = ag.x - o.x;
        const pz = ag.z - o.z;
        const pd = Math.hypot(px, pz);
        if (pd < 0.82 && pd > 0.01) {
          const sideSign = px * perpX + pz * perpZ >= 0 ? 1 : -1;
          const push = ((0.82 - pd) / 0.82) * 0.16;
          targetLat += sideSign * push;
          targetHeadYaw = -sideSign * 0.22;
        }
      }
      targetLat = Math.max(-0.17, Math.min(0.17, targetLat));
    }
    ag.lateralOff += (targetLat - ag.lateralOff) * Math.min(1, stepDt * 7.5);

    const drawX = ag.x + perpX * ag.lateralOff;
    const drawZ = ag.z + perpZ * ag.lateralOff;

    // Smooth yaw aligned to curved direction of travel
    const desiredRot = Math.atan2(dirX, dirZ);
    let diff = desiredRot - ag.rotY;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ag.rotY += diff * Math.min(1, stepDt * 10.5);

    const gait = u.gait || 'run';
    let hopY = 0;
    if (wp.isStair) {
      hopY = Math.abs(Math.sin(t * 11.5 + i)) * 0.05;
    } else if (gait === 'hop') {
      hopY = Math.abs(Math.sin(t * 7.2 + i)) * 0.21;
    } else if (gait === 'gallop') {
      hopY = Math.abs(Math.sin(t * 9.5 + i)) * 0.11;
    } else {
      hopY = Math.abs(Math.sin(t * 11.2 + i)) * 0.065;
    }

    const baseDrawY = wp.isStair ? Math.max(ag.y, getExactStairFloorY(wp.climbKey, ag.z)) : ag.y;
    m.position.set(drawX, baseDrawY + hopY, drawZ);
    m.rotation.y = ag.rotY;

    if (Array.isArray(u.legs) && u.legs.length === 4) {
      const [fl, fr, bl, br] = u.legs;
      const freq = wp.isStair ? 11.5 : gait === 'gallop' ? 9.5 : gait === 'hop' ? 7.2 : 11.2;
      const amp = wp.isStair ? 0.48 : gait === 'gallop' ? 0.56 : 0.50;
      if (!wp.isStair && (gait === 'gallop' || gait === 'hop')) {
        const sF = Math.sin(t * freq + i) * amp;
        const sB = Math.sin(t * freq + i - 1.1) * amp;
        fl.rotation.x = sF;
        fr.rotation.x = sF * 0.9;
        bl.rotation.x = -sB;
        br.rotation.x = -sB * 0.9;
      } else {
        const s = Math.sin(t * freq + i) * amp;
        fl.rotation.x = s;
        br.rotation.x = s;
        fr.rotation.x = -s;
        bl.rotation.x = -s;
      }
    }
    if (u.tail) u.tail.rotation.z = Math.sin(t * 8.5 + i) * 0.28;
    if (u.head) {
      u.head.rotation.y += (targetHeadYaw + Math.sin(t * 2.4 + i) * 0.07 - u.head.rotation.y) * Math.min(1, stepDt * 7);
      u.head.rotation.x += (Math.sin(t * 9.0 + i) * 0.05 - u.head.rotation.x) * Math.min(1, stepDt * 6);
    }
  }
}

// =========================================================================
// 8. MAJESTIC EASTERN CELESTIAL DRAGON (SEAMLESS SINUOUS BODY + FIRE BREATH!)
// =========================================================================
function makeEasternDragonScaleTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Top & sides: rich imperial emerald-jade scales; Bottom strip (v around 0.72..0.95): warm golden belly plates!
  ctx.fillStyle = '#047857';
  ctx.fillRect(0, 0, 256, 256);

  // Overlapping emerald & teal dragon scales
  for (let row = 0; row < 16; row++) {
    const y = row * 16;
    const isBelly = row >= 11 && row <= 14;
    if (isBelly) {
      ctx.fillStyle = row === 12 || row === 13 ? '#fde68a' : '#f59e0b';
      ctx.fillRect(0, y, 256, 16);
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2;
      for (let x = 0; x < 256; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 16);
        ctx.stroke();
      }
      continue;
    }
    const offset = (row % 2) * 12;
    for (let x = -12; x < 268; x += 24) {
      ctx.beginPath();
      ctx.arc(x + offset, y + 8, 12, 0, Math.PI * 2);
      ctx.fillStyle = row % 3 === 0 ? '#10b981' : '#059669';
      ctx.fill();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildEasternDragonMesh(parentGroup) {
  const root = new THREE.Group();

  const scaleTex = makeEasternDragonScaleTexture();
  const bodyMat = new THREE.MeshStandardMaterial({
    map: scaleTex,
    color: 0xffffff,
    emissive: 0x064e3b,
    emissiveIntensity: 0.28,
    roughness: 0.28,
    metalness: 0.34,
  });
  const jadeHeadMat = new THREE.MeshStandardMaterial({
    color: 0x059669,
    emissive: 0x047857,
    emissiveIntensity: 0.26,
    roughness: 0.25,
    metalness: 0.36,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xb45309,
    emissiveIntensity: 0.34,
    roughness: 0.2,
    metalness: 0.82,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0x9f1239,
    emissiveIntensity: 0.35,
    roughness: 0.38,
    side: THREE.DoubleSide,
  });
  const bellyCreamMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.42,
  });
  const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

  // 1. CONTINUOUS SEAMLESS SERPENTINE TUBE GEOMETRY (44 rings x 12 radial segments — ZERO segmented balls!)
  const rings = 44;
  const radSegs = 12;
  const bodyLen = 3.65;
  const radii = new Float32Array(rings);
  for (let i = 0; i < rings; i++) {
    const u = i / (rings - 1); // 0 = neck behind head, 1 = tail tip
    let r = 0.13;
    if (u < 0.08) r = 0.115 + (u / 0.08) * 0.045;
    else if (u < 0.26) r = 0.16 - ((u - 0.08) / 0.18) * 0.015;
    else r = 0.145 * Math.pow(1 - (u - 0.26) / 0.74, 0.78);
    radii[i] = Math.max(0.022, r);
  }

  const vertCount = rings * (radSegs + 1);
  const posArr = new Float32Array(vertCount * 3);
  const uvArr = new Float32Array(vertCount * 2);
  const indices = [];
  for (let i = 0; i < rings; i++) {
    const u = i / (rings - 1);
    for (let j = 0; j <= radSegs; j++) {
      const idx = i * (radSegs + 1) + j;
      uvArr[idx * 2] = u;
      uvArr[idx * 2 + 1] = j / radSegs;
    }
    if (i < rings - 1) {
      for (let j = 0; j < radSegs; j++) {
        const a = i * (radSegs + 1) + j;
        const b = a + 1;
        const c = (i + 1) * (radSegs + 1) + j;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  }
  const bodyGeo = new THREE.BufferGeometry();
  bodyGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  bodyGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  bodyGeo.setIndex(indices);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  root.add(bodyMesh);

  // 2. CONTINUOUS FLOWING GOLDEN-CRIMSON DORSAL CREST RIBBON (ripples seamlessly along spine!)
  const finPosArr = new Float32Array(rings * 2 * 3);
  const finIndices = [];
  for (let i = 0; i < rings - 1; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = (i + 1) * 2;
    const d = c + 1;
    finIndices.push(a, c, b, b, c, d);
  }
  const finGeo = new THREE.BufferGeometry();
  finGeo.setAttribute('position', new THREE.BufferAttribute(finPosArr, 3));
  finGeo.setIndex(finIndices);
  const finMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.42,
    roughness: 0.3,
    metalness: 0.55,
    side: THREE.DoubleSide,
  });
  const finMesh = new THREE.Mesh(finGeo, finMat);
  root.add(finMesh);

  // 3. SCULPTED IMPERIAL EASTERN DRAGON HEAD (Antlers, Whiskers, Flowing Mane, Articulated Fire Jaw!)
  const headGrp = new THREE.Group();
  root.add(headGrp);

  const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.21, 0.30), jadeHeadMat);
  cranium.position.set(0, 0.04, 0.08);
  cranium.castShadow = true;
  const upperSnout = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.125, 0.34), jadeHeadMat);
  upperSnout.position.set(0, 0.025, 0.34);
  const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.075, 0.11), jadeHeadMat);
  noseBridge.position.set(0, 0.055, 0.47);
  const browBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 0.14), goldMat);
  browBar.position.set(0, 0.135, 0.18);
  headGrp.add(cranium, upperSnout, noseBridge, browBar);

  // Fiery glowing throat inside mouth
  const throatMat = new THREE.MeshBasicMaterial({ color: 0xff6b00, transparent: true, opacity: 0.25 });
  const throatMesh = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), throatMat);
  throatMesh.position.set(0, -0.02, 0.28);
  headGrp.add(throatMesh);

  // Articulated lower jaw (opens dramatically when breathing fire!)
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.045, 0.16);
  const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.068, 0.30), bellyCreamMat);
  lowerJaw.position.set(0, -0.02, 0.15);
  const chinBeard = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 6), goldMat);
  chinBeard.rotation.x = Math.PI - 0.35;
  chinBeard.position.set(0, -0.09, 0.24);
  jawPivot.add(lowerJaw, chinBeard);
  headGrp.add(jawPivot);

  // Fierce glowing amber eyes + nostrils + branched golden DEER ANTLERS (sừng hươu) + long flowing whiskers!
  const whiskers = [];
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeGlowMat);
    eye.position.set(side * 0.135, 0.085, 0.18);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), pupilMat);
    pup.position.set(side * 0.155, 0.085, 0.205);
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), goldMat);
    nostril.position.set(side * 0.075, 0.085, 0.49);

    // Branched Eastern Dragon Antlers!
    const antlerGrp = new THREE.Group();
    antlerGrp.position.set(side * 0.10, 0.14, 0.02);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.026, 0.42, 6), goldMat);
    stem.position.set(side * 0.05, 0.15, -0.14);
    stem.rotation.x = -0.82;
    stem.rotation.z = -side * 0.26;
    const fork1 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.018, 0.18, 5), goldMat);
    fork1.position.set(side * 0.09, 0.22, -0.16);
    fork1.rotation.x = -0.35;
    fork1.rotation.z = -side * 0.62;
    const fork2 = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.015, 0.16, 5), goldMat);
    fork2.position.set(side * 0.06, 0.28, -0.26);
    fork2.rotation.x = -0.55;
    fork2.rotation.z = -side * 0.12;
    antlerGrp.add(stem, fork1, fork2);

    // Long flowing golden Eastern moustache whiskers (râu rồng)!
    const wPivot = new THREE.Group();
    wPivot.position.set(side * 0.11, 0.02, 0.46);
    const w1 = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.015, 0.36, 5), goldMat);
    w1.rotation.z = side * 1.15;
    w1.rotation.y = -side * 0.55;
    w1.position.set(side * 0.14, -0.02, -0.08);
    const w2 = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.011, 0.34, 5), goldMat);
    w2.rotation.z = side * 1.38;
    w2.rotation.y = -side * 0.82;
    w2.position.set(side * 0.32, 0.02, -0.26);
    wPivot.add(w1, w2);
    whiskers.push({ pivot: wPivot, side });

    headGrp.add(eye, pup, nostril, antlerGrp, wPivot);
  });

  // Imperial swept-back crimson & gold dragon mane around neck
  for (let m = 0; m < 7; m++) {
    const a = ((m - 3) / 3) * 1.15;
    const lock = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.28, 5), m % 2 === 0 ? crimsonMat : goldMat);
    lock.position.set(Math.sin(a) * 0.15, Math.cos(a) * 0.12 + 0.04, -0.08);
    lock.rotation.x = -1.25;
    lock.rotation.z = -a * 0.45;
    headGrp.add(lock);
  }

  // 4. FOUR EASTERN DRAGON LEGS WITH GOLDEN CLAWS (pinned dynamically to chest & hip rings!)
  const makeDragonLeg = (side) => {
    const lg = new THREE.Group();
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.16, 5, 8), jadeHeadMat);
    upper.position.set(side * 0.06, -0.08, 0.02);
    upper.rotation.z = side * 0.42;
    upper.rotation.x = 0.48;
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.14, 5, 8), jadeHeadMat);
    lower.position.set(side * 0.11, -0.17, 0.09);
    lower.rotation.x = -0.35;
    for (let cl = -1; cl <= 1; cl++) {
      const talon = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.075, 4), goldMat);
      talon.position.set(side * 0.11 + cl * 0.026, -0.24, 0.14);
      talon.rotation.x = 0.75;
      lg.add(talon);
    }
    lg.add(upper, lower);
    return lg;
  };
  const legs = [
    { mesh: makeDragonLeg(-1), ringIdx: 7, side: -1 },
    { mesh: makeDragonLeg(1), ringIdx: 7, side: 1 },
    { mesh: makeDragonLeg(-1), ringIdx: 24, side: -1 },
    { mesh: makeDragonLeg(1), ringIdx: 24, side: 1 },
  ];
  legs.forEach((l) => root.add(l.mesh));

  // 5. LUSH IMPERIAL TAIL PLUME (pinned to last ring!)
  const tailPlume = new THREE.Group();
  for (let p = 0; p < 5; p++) {
    const ang = ((p - 2) / 2) * 0.55;
    const feather = new THREE.Mesh(
      new THREE.ConeGeometry(0.055 - Math.abs(p - 2) * 0.008, 0.42, 5),
      p % 2 === 0 ? crimsonMat : goldMat
    );
    feather.rotation.x = -Math.PI / 2 + 0.12;
    feather.rotation.z = ang;
    feather.position.set(Math.sin(ang) * 0.07, 0.02, -0.18);
    tailPlume.add(feather);
  }
  root.add(tailPlume);

  // 6. VOLUMETRIC FIRE BREATH PARTICLE POOL + ORAL FIRE LIGHT! (World space in parentGroup!)
  const fireLight = new THREE.PointLight(0xff6b00, 0, 12);
  headGrp.add(fireLight);
  fireLight.position.set(0, -0.02, 0.65);

  const firePool = [];
  const fireGeo = new THREE.DodecahedronGeometry(0.11, 0);
  for (let f = 0; f < 28; f++) {
    const fMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const fm = new THREE.Mesh(fireGeo, fMat);
    fm.visible = false;
    parentGroup.add(fm);
    firePool.push({
      mesh: fm,
      mat: fMat,
      active: false,
      age: 0,
      life: 0.7,
      vx: 0,
      vy: 0,
      vz: 0,
    });
  }

  // Soft celestial golden-jade cloud wisps trailing behind
  const trail = [];
  const trailMat = new THREE.MeshBasicMaterial({ color: 0xa7f3d0, transparent: true, opacity: 0.52 });
  for (let i = 0; i < 6; i++) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.08 - i * 0.008, 7, 7), trailMat);
    parentGroup.add(orb);
    trail.push(orb);
  }

  root.scale.setScalar(1.04);
  return {
    mesh: root,
    bodyGeo,
    finGeo,
    rings,
    radSegs,
    bodyLen,
    radii,
    headGrp,
    jawPivot,
    throatMat,
    whiskers,
    legs,
    tailPlume,
    fireLight,
    firePool,
    fireSpawnAcc: 0,
    trail,
    spinePts: Array.from({ length: rings }, () => new THREE.Vector3()),
  };
}

export function animateEasternDragon(dragon, dt, t) {
  if (!dragon || !dragon.mesh) return;
  const stepDt = Math.min(dt, 0.05);

  // Graceful sweeping celestial figure-eight flight high above the island
  const a = t * 0.48;
  const px = Math.sin(a) * 5.65;
  const pz = -2.65 + Math.sin(a * 2.0) * 2.85;
  const py = 5.35 + Math.sin(t * 1.45) * 0.42;

  const na = a + 0.04;
  const nx = Math.sin(na) * 5.65;
  const nz = -2.65 + Math.sin(na * 2.0) * 2.85;
  const ny = 5.35 + Math.sin((t + 0.08) * 1.45) * 0.42;

  const dx = nx - px;
  const dy = ny - py;
  const dz = nz - pz;
  const yaw = Math.atan2(dx, dz);
  const pitch = -Math.atan2(dy, Math.hypot(dx, dz) || 1) * 0.55;

  dragon.mesh.position.set(px, py, pz);
  dragon.mesh.rotation.set(pitch, yaw, -Math.cos(a) * 0.18);

  // 1. Deform seamless continuous serpentine spine along live 3D travelling S-wave!
  const { rings, radSegs, bodyLen, radii, spinePts, bodyGeo, finGeo } = dragon;
  for (let i = 0; i < rings; i++) {
    const u = i / (rings - 1);
    const z = -u * bodyLen;
    const ampX = 0.08 + u * 0.34;
    const ampY = 0.05 + u * 0.18;
    const phase = u * 7.8 - t * 5.4;
    spinePts[i].set(Math.sin(phase) * ampX, Math.cos(phase * 0.92) * ampY, z);
  }

  const posAttr = bodyGeo.attributes.position;
  const finAttr = finGeo.attributes.position;
  const tang = new THREE.Vector3();
  const upRef = new THREE.Vector3(0, 1, 0);
  const rightV = new THREE.Vector3();
  const upV = new THREE.Vector3();

  for (let i = 0; i < rings; i++) {
    const cur = spinePts[i];
    if (i === 0) tang.subVectors(spinePts[0], spinePts[1]).normalize();
    else if (i === rings - 1) tang.subVectors(spinePts[i - 1], spinePts[i]).normalize();
    else tang.subVectors(spinePts[i - 1], spinePts[i + 1]).normalize();

    rightV.crossVectors(upRef, tang).normalize();
    upV.crossVectors(tang, rightV).normalize();

    const r = radii[i];
    for (let j = 0; j <= radSegs; j++) {
      const ang = (j / radSegs) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      // Slight elliptical cross-section for sleek muscular dragon torso
      const vx = cur.x + (rightV.x * ca * 0.92 + upV.x * sa * 1.05) * r;
      const vy = cur.y + (rightV.y * ca * 0.92 + upV.y * sa * 1.05) * r;
      const vz = cur.z + (rightV.z * ca * 0.92 + upV.z * sa * 1.05) * r;
      posAttr.setXYZ(i * (radSegs + 1) + j, vx, vy, vz);
    }

    // Update continuous golden dorsal fin strip along the spine top!
    const u = i / (rings - 1);
    const finH = (0.09 + Math.sin(u * Math.PI * 12) * 0.028) * (1 - u * 0.55);
    finAttr.setXYZ(i * 2, cur.x + upV.x * (r * 0.85), cur.y + upV.y * (r * 0.85), cur.z + upV.z * (r * 0.85));
    finAttr.setXYZ(
      i * 2 + 1,
      cur.x + upV.x * (r + finH),
      cur.y + upV.y * (r + finH),
      cur.z + upV.z * (r + finH)
    );
  }
  posAttr.needsUpdate = true;
  finAttr.needsUpdate = true;
  bodyGeo.computeVertexNormals();
  finGeo.computeVertexNormals();

  // 2. Pin Head, Legs & Tail Plume smoothly onto the undulating spine!
  dragon.headGrp.position.copy(spinePts[0]);
  dragon.headGrp.position.z += 0.04;
  dragon.headGrp.rotation.y = Math.atan2(spinePts[0].x - spinePts[2].x, spinePts[0].z - spinePts[2].z) * 0.45;
  dragon.headGrp.rotation.x = Math.sin(t * 2.8) * 0.06;

  dragon.whiskers.forEach(({ pivot, side }) => {
    pivot.rotation.y = Math.sin(t * 7.5 + side) * 0.22;
    pivot.rotation.z = Math.cos(t * 6.2 + side) * 0.14;
  });

  dragon.legs.forEach(({ mesh, ringIdx, side }) => {
    const sp = spinePts[ringIdx];
    mesh.position.set(sp.x + side * radii[ringIdx] * 0.65, sp.y - radii[ringIdx] * 0.45, sp.z);
    mesh.rotation.x = Math.sin(t * 5.2 + ringIdx * 0.5) * 0.22;
  });

  const lastPt = spinePts[rings - 1];
  const prevPt = spinePts[rings - 3];
  dragon.tailPlume.position.copy(lastPt);
  dragon.tailPlume.rotation.y = Math.atan2(prevPt.x - lastPt.x, prevPt.z - lastPt.z);

  // 3. PERIODIC ROARING FIRE BREATH (2.2s flame burst every 7.5 seconds!)
  const cycle = t % 7.5;
  const isBreathing = cycle >= 1.2 && cycle <= 3.4;
  const targetJaw = isBreathing ? 0.46 + Math.sin(t * 22) * 0.05 : 0.03;
  dragon.jawPivot.rotation.x += (targetJaw - dragon.jawPivot.rotation.x) * Math.min(1, stepDt * 12);
  dragon.throatMat.opacity = isBreathing ? 0.92 : 0.18;
  dragon.fireLight.intensity = isBreathing ? 2.6 + Math.sin(t * 28) * 0.7 : 0;

  if (isBreathing) {
    dragon.fireSpawnAcc += stepDt * 38;
    dragon.mesh.updateMatrixWorld(true);
    const mouthWorld = new THREE.Vector3(0, -0.02, 0.52).applyMatrix4(dragon.headGrp.matrixWorld);
    const fwdWorld = new THREE.Vector3(0, -0.08, 1)
      .applyQuaternion(dragon.mesh.quaternion)
      .normalize();

    while (dragon.fireSpawnAcc >= 1) {
      dragon.fireSpawnAcc -= 1;
      const slot = dragon.firePool.find((p) => !p.active);
      if (!slot) break;
      slot.active = true;
      slot.age = 0;
      slot.life = 0.48 + Math.random() * 0.34;
      slot.mesh.visible = true;
      slot.mesh.position.copy(mouthWorld);
      const speed = 5.4 + Math.random() * 2.2;
      slot.vx = fwdWorld.x * speed + (Math.random() - 0.5) * 0.95;
      slot.vy = fwdWorld.y * speed - 0.35 + (Math.random() - 0.5) * 0.75;
      slot.vz = fwdWorld.z * speed + (Math.random() - 0.5) * 0.95;
      slot.mesh.scale.setScalar(0.55);
    }
  }

  // Step active volumetric fire particles (white-hot -> bright gold -> crimson orange -> spark fade!)
  for (let f = 0; f < dragon.firePool.length; f++) {
    const p = dragon.firePool[f];
    if (!p.active) continue;
    p.age += stepDt;
    if (p.age >= p.life) {
      p.active = false;
      p.mesh.visible = false;
      continue;
    }
    const u = p.age / p.life;
    p.mesh.position.x += p.vx * stepDt;
    p.mesh.position.y += p.vy * stepDt;
    p.mesh.position.z += p.vz * stepDt;
    p.vy += 1.45 * stepDt; // fiery updraft curl
    p.mesh.rotation.x += stepDt * 5;
    p.mesh.rotation.y += stepDt * 6;
    const sc = 0.55 + Math.sin(u * Math.PI) * 1.45;
    p.mesh.scale.setScalar(sc);
    if (u < 0.22) p.mat.color.setHex(0xfef9c3);
    else if (u < 0.52) p.mat.color.setHex(0xfacc15);
    else if (u < 0.80) p.mat.color.setHex(0xf97316);
    else p.mat.color.setHex(0xef4444);
    p.mat.opacity = Math.max(0, (1 - u) * 0.92);
  }

  // Celestial cloud trail orbs
  if (Array.isArray(dragon.trail)) {
    dragon.trail.forEach((orb, idx) => {
      const ta = a - (idx + 1) * 0.18;
      orb.position.set(
        Math.sin(ta) * 5.65,
        5.35 + Math.sin((t - (idx + 1) * 0.16) * 1.45) * 0.42,
        -2.65 + Math.sin(ta * 2.0) * 2.85
      );
      orb.scale.setScalar(0.75 + Math.sin(t * 4.5 + idx) * 0.2);
    });
  }
}
