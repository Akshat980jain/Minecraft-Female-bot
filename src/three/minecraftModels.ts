import * as THREE from 'three';

/**
 * Creates a Three.js BoxGeometry with EXACT Minecraft entity box-UV unwrapping.
 *
 * Minecraft UV layout for a box of size (w, h, d) anchored at top-left texture coord (u, v):
 * - Top:    (u + d,         v,     w, d)
 * - Bottom: (u + d + w,     v,     w, d)
 * - Right:  (u,             v + d, d, h)  (-X side)
 * - Front:  (u + d,         v + d, w, h)  (+Z side)
 * - Left:   (u + d + w,     v + d, d, h)  (+X side)
 * - Back:   (u + d + w + d, v + d, w, h)  (-Z side)
 *
 * Three.js BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z
 */
export function createMinecraftBox(
  w: number,
  h: number,
  d: number,
  u: number,
  v: number,
  texW = 64,
  texH = 64,
  inflate = 0,
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w + inflate * 2, h + inflate * 2, d + inflate * 2);
  const uv = geo.attributes.uv as THREE.BufferAttribute;

  const setFace = (faceIdx: number, fx: number, fy: number, fw: number, fh: number, flipX = false, flipY = false) => {
    const u0 = (fx + (flipX ? fw : 0)) / texW;
    const u1 = (fx + (flipX ? 0 : fw)) / texW;
    const vTop = 1 - (fy + (flipY ? fh : 0)) / texH;
    const vBot = 1 - (fy + (flipY ? 0 : fh)) / texH;

    // Each BoxGeometry face has 4 vertices: TL, TR, BL, BR
    const base = faceIdx * 4;
    uv.setXY(base + 0, u0, vTop);
    uv.setXY(base + 1, u1, vTop);
    uv.setXY(base + 2, u0, vBot);
    uv.setXY(base + 3, u1, vBot);
  };

  // Three.js +X is viewer's right (character's left side)
  setFace(0, u + d + w, v + d, d, h); // +X Left
  setFace(1, u, v + d, d, h); // -X Right
  setFace(2, u + d, v, w, d); // +Y Top
  setFace(3, u + d + w, v, w, d, false, true); // -Y Bottom
  setFace(4, u + d, v + d, w, h); // +Z Front
  setFace(5, u + d + w + d, v + d, w, h); // -Z Back

  uv.needsUpdate = true;
  return geo;
}

export interface ArticulatedModel {
  group: THREE.Group;
  head: THREE.Group;
  rightArm?: THREE.Mesh;
  leftArm?: THREE.Mesh;
  overlayGroup?: THREE.Group;
  hatBrim?: THREE.Mesh;
  nametagAnchorY: number;
}

function makeMat(texture: THREE.Texture, transparent = false, doubleSide = false): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.14,
    transparent,
    alphaTest: transparent ? 0.1 : 0.0,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  });
}

/**
 * Builds an exact Vanilla Minecraft Villager 3D model (scale: 1 unit = 1 pixel, feet at y = 0).
 */
export function buildVillagerModel(
  baseTexture: THREE.Texture,
  overlayTexture?: THREE.Texture | null,
  showStrawBrim = false,
): ArticulatedModel {
  const group = new THREE.Group();
  const mat = makeMat(baseTexture, true);

  // Legs (4x12x4) — pivot at y=12, bottom at y=0
  const rLegGeo = createMinecraftBox(4, 12, 4, 0, 22);
  const rLeg = new THREE.Mesh(rLegGeo, mat);
  rLeg.position.set(-2, 6, 0);
  rLeg.castShadow = true;
  rLeg.receiveShadow = true;
  group.add(rLeg);

  const lLegGeo = createMinecraftBox(4, 12, 4, 0, 22);
  const lLeg = new THREE.Mesh(lLegGeo, mat);
  lLeg.position.set(2, 6, 0);
  lLeg.castShadow = true;
  lLeg.receiveShadow = true;
  group.add(lLeg);

  // Inner Body (8x12x6 at 16,20) -> y=12..24
  const bodyGeo = createMinecraftBox(8, 12, 6, 16, 20);
  const body = new THREE.Mesh(bodyGeo, mat);
  body.position.set(0, 18, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Outer Robe (8x20x6 at 0,38, inflate 0.5) -> y=4..24
  const robeGeo = createMinecraftBox(8, 20, 6, 0, 38, 64, 64, 0.5);
  const robe = new THREE.Mesh(robeGeo, mat);
  robe.position.set(0, 14, 0);
  robe.castShadow = true;
  robe.receiveShadow = true;
  group.add(robe);

  // Crossed Arms group tilted forward like vanilla villagers
  const armsGroup = new THREE.Group();
  armsGroup.position.set(0, 21.5, 1.5);
  armsGroup.rotation.x = -0.75;

  const rArm = new THREE.Mesh(createMinecraftBox(4, 8, 4, 44, 22), mat);
  rArm.position.set(-6, -1.5, 0);
  rArm.castShadow = true;
  armsGroup.add(rArm);

  const lArm = new THREE.Mesh(createMinecraftBox(4, 8, 4, 44, 22), mat);
  lArm.position.set(6, -1.5, 0);
  lArm.castShadow = true;
  armsGroup.add(lArm);

  const midArm = new THREE.Mesh(createMinecraftBox(8, 4, 4, 40, 38), mat);
  midArm.position.set(0, -3.5, 0);
  midArm.castShadow = true;
  armsGroup.add(midArm);

  group.add(armsGroup);

  // Head group (pivot at neck y=24)
  const head = new THREE.Group();
  head.position.set(0, 24, 0);

  const headMesh = new THREE.Mesh(createMinecraftBox(8, 10, 8, 0, 0), mat);
  headMesh.position.set(0, 5, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  head.add(headMesh);

  // Iconic Villager Nose (2x4x2 at 24,0)
  const noseMesh = new THREE.Mesh(createMinecraftBox(2, 4, 2, 24, 0), mat);
  noseMesh.position.set(0, 1.5, 5);
  noseMesh.castShadow = true;
  head.add(noseMesh);

  // Optional Profession Overlay layer (slightly inflated)
  let overlayGroup: THREE.Group | undefined;
  let hatBrim: THREE.Mesh | undefined;
  if (overlayTexture) {
    overlayGroup = new THREE.Group();
    const oMat = makeMat(overlayTexture, true, true);
    const hatMesh = new THREE.Mesh(createMinecraftBox(8, 10, 8, 32, 0, 64, 64, 0.55), oMat);
    hatMesh.position.set(0, 5, 0);
    head.add(hatMesh);

    const oRobe = new THREE.Mesh(createMinecraftBox(8, 20, 6, 0, 38, 64, 64, 0.8), oMat);
    oRobe.position.set(0, 14, 0);
    overlayGroup.add(oRobe);
    group.add(overlayGroup);

    if (showStrawBrim) {
      const brimGeo = new THREE.BoxGeometry(16, 0.6, 16);
      const brimMat = new THREE.MeshStandardMaterial({
        color: 0xd9ba57,
        roughness: 0.92,
      });
      hatBrim = new THREE.Mesh(brimGeo, brimMat);
      hatBrim.position.set(0, 7.6, 0);
      hatBrim.castShadow = true;
      head.add(hatBrim);
    }
  }

  group.add(head);

  return { group, head, overlayGroup, hatBrim, nametagAnchorY: 38.5 };
}

/**
 * Builds an exact 1.8+ Minecraft Player-Skin Rig model for rendering the user's
 * Female-Base-img_7d7eb709.png pixel-for-pixel with zero UV distortion.
 */
export function buildHumanoidFemaleModel(
  baseTexture: THREE.Texture,
  overlayTexture?: THREE.Texture | null,
  showStrawBrim = false,
): ArticulatedModel {
  const group = new THREE.Group();
  const mat = makeMat(baseTexture, true);

  // Right & Left Legs (4x12x4) — pivot bottom at y=0
  const rLeg = new THREE.Mesh(createMinecraftBox(4, 12, 4, 0, 16), mat);
  rLeg.position.set(-2, 6, 0);
  rLeg.castShadow = true;
  rLeg.receiveShadow = true;
  group.add(rLeg);

  const lLeg = new THREE.Mesh(createMinecraftBox(4, 12, 4, 16, 48), mat);
  lLeg.position.set(2, 6, 0);
  lLeg.castShadow = true;
  lLeg.receiveShadow = true;
  group.add(lLeg);

  // Torso (8x12x4 at 16,16) -> y=12..24
  const body = new THREE.Mesh(createMinecraftBox(8, 12, 4, 16, 16), mat);
  body.position.set(0, 18, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Arms (classic 4x12x4: right at 40,16; left at 32,48)
  const rArm = new THREE.Mesh(createMinecraftBox(4, 12, 4, 40, 16), mat);
  rArm.position.set(-6, 18, 0);
  rArm.castShadow = true;
  rArm.receiveShadow = true;
  group.add(rArm);

  const lArm = new THREE.Mesh(createMinecraftBox(4, 12, 4, 32, 48), mat);
  lArm.position.set(6, 18, 0);
  lArm.castShadow = true;
  lArm.receiveShadow = true;
  group.add(lArm);

  // Head (8x8x8 at 0,0) + Hat overlay (32,0)
  const head = new THREE.Group();
  head.position.set(0, 24, 0);

  const headMesh = new THREE.Mesh(createMinecraftBox(8, 8, 8, 0, 0), mat);
  headMesh.position.set(0, 4, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  head.add(headMesh);

  const hatLayer = new THREE.Mesh(createMinecraftBox(8, 8, 8, 32, 0, 64, 64, 0.45), makeMat(baseTexture, true, true));
  hatLayer.position.set(0, 4, 0);
  head.add(hatLayer);

  let overlayGroup: THREE.Group | undefined;
  let hatBrim: THREE.Mesh | undefined;
  if (overlayTexture) {
    overlayGroup = new THREE.Group();
    const oMat = makeMat(overlayTexture, true, true);
    // Demonstrate vanilla villager overlay clipping over player-rig torso & head
    const oHat = new THREE.Mesh(createMinecraftBox(8, 8, 8, 32, 0, 64, 64, 0.55), oMat);
    oHat.position.set(0, 4, 0);
    head.add(oHat);

    const oApron = new THREE.Mesh(createMinecraftBox(8, 12, 4, 0, 44, 64, 64, 0.45), oMat);
    oApron.position.set(0, 18, 0);
    overlayGroup.add(oApron);
    group.add(overlayGroup);

    if (showStrawBrim) {
      const brimGeo = new THREE.BoxGeometry(15, 0.6, 15);
      const brimMat = new THREE.MeshStandardMaterial({
        color: 0xd9ba57,
        roughness: 0.92,
      });
      hatBrim = new THREE.Mesh(brimGeo, brimMat);
      hatBrim.position.set(0, 6.2, 0);
      hatBrim.castShadow = true;
      head.add(hatBrim);
    }
  }

  group.add(head);

  return { group, head, overlayGroup, hatBrim, nametagAnchorY: 36.5 };
}

/**
 * Builds the Minecraft 26.2 ("Tiny Takeover") Baby Villager 3D model
 * (scale: 1 unit = 1 pixel, feet at y = 0, total height = 16 px).
 * Matches both villager_baby_29cd846e.png and downscaled Girl_Baby_villager_83def20a.png
 * using the compact 64x64 baby UV map packed in x: 0..43, y: 0..27.
 */
export function buildBabyVillagerModel(
  baseTexture: THREE.Texture,
  options?: { isGirl?: boolean },
): ArticulatedModel {
  const group = new THREE.Group();
  const mat = makeMat(baseTexture, true, false);

  // Tiny Legs (2x3x2 each) — right at (0,23), left at (8,23); feet sit flush on y = 0
  const rLeg = new THREE.Mesh(createMinecraftBox(2, 3, 2, 0, 23), mat);
  rLeg.position.set(-1.1, 1.5, 0);
  rLeg.castShadow = true;
  rLeg.receiveShadow = true;
  group.add(rLeg);

  const lLeg = new THREE.Mesh(createMinecraftBox(2, 3, 2, 8, 23), mat);
  lLeg.position.set(1.1, 1.5, 0);
  lLeg.castShadow = true;
  lLeg.receiveShadow = true;
  group.add(lLeg);

  // Compact Tunic / Body (4x5x3 at 0,15) -> y = 3..8
  const body = new THREE.Mesh(createMinecraftBox(4, 5, 3, 0, 15), mat);
  body.position.set(0, 5.5, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Folded baby arms tilted slightly forward (rArm 2x4x2 at 16,15; lArm 2x4x2 at 36,15; mid 4x2x2 at 24,17)
  const armsGroup = new THREE.Group();
  armsGroup.position.set(0, 7.1, 0.9);
  armsGroup.rotation.x = -0.75;

  const rArm = new THREE.Mesh(createMinecraftBox(2, 4, 2, 16, 15), mat);
  rArm.position.set(-3.0, -0.5, 0);
  rArm.castShadow = true;
  armsGroup.add(rArm);

  const lArm = new THREE.Mesh(createMinecraftBox(2, 4, 2, 36, 15), mat);
  lArm.position.set(3.0, -0.5, 0);
  lArm.castShadow = true;
  armsGroup.add(lArm);

  const midArm = new THREE.Mesh(createMinecraftBox(4, 2, 2, 24, 17), mat);
  midArm.position.set(0, -1.5, 0);
  midArm.castShadow = true;
  armsGroup.add(midArm);

  group.add(armsGroup);

  // Big cute baby head (8x8x7 at 0,0) -> pivot at neck y = 8, top at y = 16
  const head = new THREE.Group();
  head.position.set(0, 8, 0);

  const headMesh = new THREE.Mesh(createMinecraftBox(8, 8, 7, 0, 0), mat);
  headMesh.position.set(0, 4, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  head.add(headMesh);

  // Compact baby nose (2x2x1 at 23,0)
  const noseMesh = new THREE.Mesh(createMinecraftBox(2, 2, 1, 23, 0), mat);
  noseMesh.position.set(0, 1.4, 4.0);
  noseMesh.castShadow = true;
  head.add(noseMesh);

  // Slight natural visual polish: keep both babies aligned identically on the pedestal
  if (options?.isGirl) {
    head.userData.isGirlBaby = true;
  }

  group.add(head);

  // Slight overall scale bump so babies feel naturally proportional next to 34px adults (~55% height)
  group.scale.setScalar(1.08);

  return { group, head, nametagAnchorY: 20.5 };
}

export function disposeObjectTree(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        if (m instanceof THREE.MeshStandardMaterial) {
          if (m.map?.userData?.disposeWithTree) m.map.dispose();
          if (m.emissiveMap && m.emissiveMap !== m.map && m.emissiveMap.userData?.disposeWithTree) {
            m.emissiveMap.dispose();
          }
        }
        m.dispose();
      });
    }
  });
}
