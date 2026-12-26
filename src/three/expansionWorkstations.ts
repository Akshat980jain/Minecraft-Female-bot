import * as THREE from 'three';
import { renderExpansionTextureCanvas } from '../utils/expansionTextures';

function makeExpansionTex(specId: string, fallbackHex: string): THREE.CanvasTexture {
  const canvas = renderExpansionTextureCanvas(specId);
  if (canvas) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.userData.disposeWithTree = true;
    return tex;
  }
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 4;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = fallbackHex;
  ctx.fillRect(0, 0, 4, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.userData.disposeWithTree = true;
  return tex;
}

function addContactShadow(group: THREE.Group, width: number, depth: number, opacity = 0.25): void {
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0x1a221c,
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  );
  shadow.position.y = 0.015;
  group.add(shadow);
}

/**
 * Multi-part voxel Charter Lectern (`villagecharter:charter_lectern`)
 * Stepped stone/oak plinth, carved royal-crested column, crimson velvet drape,
 * slanted reading deck, open Charter Book with wax seal, crimson ribbon & brass inkwell + quill.
 */
export function createCharterLectern(): THREE.Group {
  const group = new THREE.Group();

  const topMat = new THREE.MeshStandardMaterial({
    map: makeExpansionTex('charter_lectern_top', '#a87d48'),
    roughness: 0.78,
  });
  const frontMat = new THREE.MeshStandardMaterial({
    map: makeExpansionTex('charter_lectern_front', '#4e331c'),
    roughness: 0.82,
  });
  const sideMat = new THREE.MeshStandardMaterial({
    map: makeExpansionTex('charter_lectern_side', '#4a2f18'),
    roughness: 0.84,
  });
  const darkOakMat = new THREE.MeshStandardMaterial({ color: 0x452c17, roughness: 0.88 });
  const oakTrimMat = new THREE.MeshStandardMaterial({ color: 0xb68a4f, roughness: 0.84 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x767b82, roughness: 0.9 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6b23d, metalness: 0.65, roughness: 0.3 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xa62e31, roughness: 0.82 });
  const royalMat = new THREE.MeshStandardMaterial({ color: 0x1f476c, roughness: 0.76 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf4ebd6, roughness: 0.92 });
  const inkMat = new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.35, metalness: 0.25 });

  // Tiered stone & dark-oak plinth grounded flush at y = 0
  const stonePlinth = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.14, 1.06), stoneMat);
  stonePlinth.position.y = 0.07;
  stonePlinth.castShadow = true;
  stonePlinth.receiveShadow = true;
  group.add(stonePlinth);

  const woodStep = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.1, 0.88), darkOakMat);
  woodStep.position.y = 0.19;
  woodStep.castShadow = true;
  woodStep.receiveShadow = true;
  group.add(woodStep);

  // Brass corner brackets on plinth
  for (const [bx, bz] of [[-0.55, -0.5], [0.55, -0.5], [-0.55, 0.5], [0.55, 0.5]]) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.1), brassMat);
    cap.position.set(bx, 0.08, bz);
    group.add(cap);
  }

  // Carved pedestal column with per-face royal crest textures
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.88, 0.62), [
    sideMat,
    sideMat,
    oakTrimMat,
    darkOakMat,
    frontMat,
    sideMat,
  ]);
  pedestal.position.y = 0.68;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  group.add(pedestal);

  // Collar molding ring under sloped reading desk
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.1, 0.78), oakTrimMat);
  collar.position.y = 1.15;
  collar.castShadow = true;
  group.add(collar);

  // Crimson velvet front banner hanging over pedestal lip with gold tassel bar
  const drape = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.05), crimsonMat);
  drape.position.set(0, 0.9, 0.335);
  drape.castShadow = true;
  const drapeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.065), brassMat);
  drapeTrim.position.set(0, 0.64, 0.34);
  group.add(drape, drapeTrim);

  // Sloped reading desk assembly
  const slopeGroup = new THREE.Group();
  slopeGroup.position.set(0, 1.24, 0.02);
  slopeGroup.rotation.x = 0.34;

  const deskBoard = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.1, 0.88), [
    sideMat,
    sideMat,
    topMat,
    darkOakMat,
    sideMat,
    sideMat,
  ]);
  deskBoard.castShadow = true;
  deskBoard.receiveShadow = true;
  slopeGroup.add(deskBoard);

  // Brass bottom ledge preventing book from sliding off
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.09, 0.08), brassMat);
  ledge.position.set(0, 0.085, 0.4);
  slopeGroup.add(ledge);

  // Open Royal Charter Book resting on the slope
  const coverLeft = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.52), royalMat);
  coverLeft.position.set(-0.21, 0.08, -0.02);
  coverLeft.rotation.z = 0.07;
  const coverRight = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.52), royalMat);
  coverRight.position.set(0.21, 0.08, -0.02);
  coverRight.rotation.z = -0.07;
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.54), brassMat);
  spine.position.set(0, 0.065, -0.02);

  const pageLeft = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.065, 0.46), creamMat);
  pageLeft.position.set(-0.19, 0.115, -0.02);
  pageLeft.rotation.z = 0.07;
  const pageRight = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.065, 0.46), creamMat);
  pageRight.position.set(0.19, 0.115, -0.02);
  pageRight.rotation.z = -0.07;

  // Glossy crimson wax seal + hanging bookmark ribbon
  const seal = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.11), crimsonMat);
  seal.position.set(0.22, 0.155, 0.1);
  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.24), crimsonMat);
  ribbon.position.set(-0.08, 0.14, 0.22);

  // Brass inkwell + feather quill on top-right corner
  const inkwell = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.12, 0.13), inkMat);
  inkwell.position.set(0.46, 0.11, -0.26);
  const inkRim = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.15), brassMat);
  inkRim.position.set(0.46, 0.175, -0.26);
  const quill = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.28, 0.06), creamMat);
  quill.position.set(0.48, 0.29, -0.28);
  quill.rotation.z = -0.35;
  quill.rotation.x = -0.2;

  slopeGroup.add(coverLeft, coverRight, spine, pageLeft, pageRight, seal, ribbon, inkwell, inkRim, quill);
  group.add(slopeGroup);

  addContactShadow(group, 1.4, 1.3);
  return group;
}

/**
 * Multi-part voxel Oak Hall Table (`villagecharter:oak_table`)
 * Turned dark-oak legs with brass feet, stretcher rail, embroidered cream/crimson runner,
 * warm brass tabletop lantern, rolled parchment scroll & gold Claim Key.
 */
export function createOakHallTable(isDark = false): {
  group: THREE.Group;
  lanternMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  const topMat = new THREE.MeshStandardMaterial({
    map: makeExpansionTex('oak_table', '#b48850'),
    roughness: 0.78,
  });
  const darkOakMat = new THREE.MeshStandardMaterial({ color: 0x4b311b, roughness: 0.88 });
  const oakSideMat = new THREE.MeshStandardMaterial({ color: 0x9b703d, roughness: 0.84 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6b23d, metalness: 0.65, roughness: 0.3 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b4046, metalness: 0.55, roughness: 0.42 });
  const runnerMat = new THREE.MeshStandardMaterial({ color: 0xede2c8, roughness: 0.9 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xb93e36, roughness: 0.82 });

  // 4 legs with brass foot caps grounded flush at y = 0
  const legPositions: Array<[number, number]> = [
    [-0.56, -0.32],
    [0.56, -0.32],
    [-0.56, 0.32],
    [0.56, 0.32],
  ];
  for (const [lx, lz] of legPositions) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.76, 0.14), darkOakMat);
    leg.position.set(lx, 0.38, lz);
    leg.castShadow = true;
    leg.receiveShadow = true;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.16), brassMat);
    foot.position.set(lx, 0.04, lz);
    group.add(leg, foot);
  }

  // Lower cross-stretcher beam between leg pairs
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 0.09), darkOakMat);
  beam.position.set(0, 0.24, 0);
  group.add(beam);
  for (const sx of [-0.56, 0.56]) {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.64), darkOakMat);
    cross.position.set(sx, 0.24, 0);
    group.add(cross);
  }

  // Apron trim frame under tabletop
  const apron = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.14, 0.76), darkOakMat);
  apron.position.y = 0.72;
  group.add(apron);

  // Polished tabletop slab with embroidered linen runner texture
  const tabletop = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 0.94), [
    oakSideMat,
    oakSideMat,
    topMat,
    darkOakMat,
    oakSideMat,
    oakSideMat,
  ]);
  tabletop.position.y = 0.85;
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  group.add(tabletop);

  // Overhanging crimson-tipped linen runner flaps on front & back
  for (const side of [-1, 1]) {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.03), runnerMat);
    flap.position.set(0, 0.8, side * 0.485);
    const hem = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.04), crimsonMat);
    hem.position.set(0, 0.7, side * 0.49);
    const tassel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.05), brassMat);
    tassel.position.set(0, 0.72, side * 0.495);
    group.add(flap, hem, tassel);
  }

  // Brass tabletop lantern (left)
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffd27a,
    emissive: 0xffaa33,
    emissiveIntensity: isDark ? 1.55 : 0.72,
    roughness: 0.22,
  });
  const lantern = new THREE.Group();
  const lBase = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.26), ironMat);
  const lCore = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.24, 0.19), lanternMat);
  lCore.position.y = 0.15;
  const lCap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.28), ironMat);
  lCap.position.y = 0.3;
  const lRing = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.1), brassMat);
  lRing.position.y = 0.36;
  lantern.add(lBase, lCore, lCap, lRing);
  lantern.position.set(-0.36, 0.95, -0.1);
  group.add(lantern);

  // Rolled parchment charter scroll + small gold Claim Key (right)
  const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.44, 10), runnerMat);
  scroll.rotation.z = Math.PI / 2;
  scroll.rotation.y = 0.25;
  scroll.position.set(0.32, 0.975, 0.14);
  const scrollBand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.07, 10), crimsonMat);
  scrollBand.rotation.z = Math.PI / 2;
  scrollBand.rotation.y = 0.25;
  scrollBand.position.set(0.32, 0.975, 0.14);
  const keyHead = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.1), brassMat);
  keyHead.position.set(0.36, 0.935, -0.2);
  const keyShaft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.04), brassMat);
  keyShaft.position.set(0.46, 0.935, -0.2);
  group.add(scroll, scrollBand, keyHead, keyShaft);

  addContactShadow(group, 1.72, 1.2);
  return { group, lanternMat };
}

/**
 * Multi-part voxel Feed Trough (`villageworld:feed_trough`) — Barnkeeper's Workstation
 * Hollow open-basin oak trough on sturdy trestle legs, iron strap bands & rivets,
 * mounded golden hay & grain inside, wooden pitchfork leaning beside it & tin water bucket.
 */
export function createFeedTrough(): THREE.Group {
  const group = new THREE.Group();

  const sideMat = new THREE.MeshStandardMaterial({
    map: makeExpansionTex('feed_trough_side', '#9e743d'),
    roughness: 0.86,
  });
  const topMat = new THREE.MeshStandardMaterial({
    map: makeExpansionTex('feed_trough_top', '#d8b243'),
    roughness: 0.92,
  });
  const darkOakMat = new THREE.MeshStandardMaterial({ color: 0x4b311b, roughness: 0.88 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x464c54, metalness: 0.62, roughness: 0.38 });
  const hayLightMat = new THREE.MeshStandardMaterial({ color: 0xecd06b, roughness: 0.94 });
  const hayMidMat = new THREE.MeshStandardMaterial({ color: 0xd0a636, roughness: 0.94 });
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x3b8ec4, roughness: 0.18, metalness: 0.1 });

  // Sturdy timber trestle X-legs lifting trough off the ground
  for (const sx of [-0.54, 0.54]) {
    const legA = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.54, 0.14), darkOakMat);
    legA.position.set(sx, 0.24, -0.26);
    legA.rotation.x = 0.24;
    legA.castShadow = true;
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.54, 0.14), darkOakMat);
    legB.position.set(sx, 0.24, 0.26);
    legB.rotation.x = -0.24;
    legB.castShadow = true;
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.66), darkOakMat);
    crossBar.position.set(sx, 0.32, 0);
    group.add(legA, legB, crossBar);
  }

  // Hollow basin floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 0.74), darkOakMat);
  floor.position.y = 0.34;
  floor.castShadow = true;
  floor.receiveShadow = true;
  group.add(floor);

  // 4 distinct oak plank walls creating a real recessed trough cavity
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.42, 0.12), sideMat);
  frontWall.position.set(0, 0.55, 0.34);
  frontWall.castShadow = true;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.42, 0.12), sideMat);
  backWall.position.set(0, 0.55, -0.34);
  backWall.castShadow = true;
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 0.78), sideMat);
  leftWall.position.set(-0.69, 0.56, 0);
  leftWall.castShadow = true;
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 0.78), sideMat);
  rightWall.position.set(0.69, 0.56, 0);
  rightWall.castShadow = true;
  group.add(frontWall, backWall, leftWall, rightWall);

  // Forged iron corner straps wrapping basin rim
  for (const bx of [-0.42, 0.42]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.84), ironMat);
    strap.position.set(bx, 0.55, 0);
    group.add(strap);
  }

  // Recessed hay bed inside the hollow basin + mounded golden hay tufts peeking out
  const hayBed = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.22, 0.58), topMat);
  hayBed.position.set(0, 0.56, 0);
  hayBed.receiveShadow = true;
  group.add(hayBed);

  const tuft1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.34), hayLightMat);
  tuft1.position.set(-0.3, 0.7, -0.04);
  tuft1.rotation.y = 0.22;
  tuft1.castShadow = true;
  const tuft2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.32), hayMidMat);
  tuft2.position.set(0.24, 0.72, 0.06);
  tuft2.rotation.y = -0.18;
  tuft2.castShadow = true;
  const wisp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.1), hayLightMat);
  wisp.position.set(-0.18, 0.76, 0.34);
  wisp.rotation.z = -0.15;
  group.add(tuft1, tuft2, wisp);

  // Small iron water bucket tucked beside the left leg
  const bucket = new THREE.Group();
  const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.32, 8), ironMat);
  bBody.position.y = 0.16;
  bBody.castShadow = true;
  const bWater = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.04, 8), waterMat);
  bWater.position.y = 0.29;
  bucket.add(bBody, bWater);
  bucket.position.set(-0.92, 0, 0.16);
  group.add(bucket);

  // Wooden pitchfork leaning casually against the right end post
  const fork = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.32, 0.06), darkOakMat);
  handle.position.y = 0.66;
  handle.castShadow = true;
  const forkHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.06), ironMat);
  forkHead.position.y = 1.3;
  for (const px of [-0.11, 0, 0.11]) {
    const tine = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.04), ironMat);
    tine.position.set(px, 1.44, 0);
    fork.add(tine);
  }
  fork.add(handle, forkHead);
  fork.position.set(0.86, 0, -0.06);
  fork.rotation.z = 0.2;
  fork.rotation.y = -0.25;
  group.add(fork);

  addContactShadow(group, 1.9, 1.05);
  return group;
}

/**
 * Multi-part voxel Surveyor's Post (`villageworld:surveyors_post`) — Road & Bridge Planner Workstation
 * Cobblestone footing, oak drafting pedestal with brass badge, angled compass map tabletop,
 * 3D mounted brass compass dial, angled spyglass/telescope, rolled blueprint & corner marker lamp.
 */
export function createSurveyorsPost(isDark = false): {
  group: THREE.Group;
  lanternMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  const topMat = new THREE.MeshStandardMaterial({
    map: makeExpansionTex('surveyors_post_top', '#828890'),
    roughness: 0.78,
  });
  const sideMat = new THREE.MeshStandardMaterial({
    map: makeExpansionTex('surveyors_post_side', '#9e743d'),
    roughness: 0.84,
  });
  const cobbleMat = new THREE.MeshStandardMaterial({ color: 0x7c8188, roughness: 0.92 });
  const darkOakMat = new THREE.MeshStandardMaterial({ color: 0x4b311b, roughness: 0.88 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6b23d, metalness: 0.7, roughness: 0.28 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b4046, metalness: 0.55, roughness: 0.42 });
  const tealMat = new THREE.MeshStandardMaterial({ color: 0x1f6f65, roughness: 0.76 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xc93a3a, roughness: 0.75 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xede2c6, roughness: 0.9 });

  // Cobblestone foundation footing grounded flush at y = 0
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.24, 1.04), cobbleMat);
  base.position.y = 0.12;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Oak drafting pedestal with brass compass crest plates
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.76), [
    sideMat,
    sideMat,
    darkOakMat,
    cobbleMat,
    sideMat,
    sideMat,
  ]);
  body.position.y = 0.6;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Slanted stone-and-brass compass map table top
  const tableDeck = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 1.0), [
    cobbleMat,
    cobbleMat,
    topMat,
    darkOakMat,
    cobbleMat,
    cobbleMat,
  ]);
  tableDeck.position.set(0, 1.02, 0);
  tableDeck.castShadow = true;
  tableDeck.receiveShadow = true;
  group.add(tableDeck);

  // Mounted 3D brass compass dial with crimson north needle
  const dialRing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.06, 12), brassMat);
  dialRing.position.set(-0.22, 1.12, 0.08);
  const dialFace = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.065, 12), tealMat);
  dialFace.position.set(-0.22, 1.125, 0.08);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.26), crimsonMat);
  needle.position.set(-0.22, 1.14, 0.08);
  needle.rotation.y = 0.35;
  group.add(dialRing, dialFace, needle);

  // Angled brass spyglass/theodolite telescope mounted on mini tripod fork
  const forkPost = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.1), ironMat);
  forkPost.position.set(0.28, 1.22, -0.18);
  const spyglass = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.56, 8), brassMat);
  spyglass.rotation.x = Math.PI / 2 - 0.32;
  spyglass.rotation.z = 0.2;
  spyglass.position.set(0.28, 1.38, -0.14);
  spyglass.castShadow = true;
  const lensRim = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 8), ironMat);
  lensRim.rotation.x = Math.PI / 2 - 0.32;
  lensRim.rotation.z = 0.2;
  lensRim.position.set(0.23, 1.47, 0.1);
  group.add(forkPost, spyglass, lensRim);

  // Rolled road blueprint scroll tucked under front corner
  const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.58, 10), creamMat);
  scroll.rotation.z = Math.PI / 2;
  scroll.position.set(0.16, 1.14, 0.34);
  const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.08, 10), tealMat);
  tie.rotation.z = Math.PI / 2;
  tie.position.set(0.16, 1.14, 0.34);
  group.add(scroll, tie);

  // Mini corner brass lantern glowing at dusk
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffd27a,
    emissive: 0xffaa33,
    emissiveIntensity: isDark ? 1.5 : 0.65,
    roughness: 0.25,
  });
  const lampPost = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.08), ironMat);
  lampPost.position.set(-0.44, 1.22, -0.38);
  const lampBulb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.16), lanternMat);
  lampBulb.position.set(-0.44, 1.42, -0.38);
  const lampCap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.2), ironMat);
  lampCap.position.set(-0.44, 1.53, -0.38);
  group.add(lampPost, lampBulb, lampCap);

  addContactShadow(group, 1.38, 1.32);
  return { group, lanternMat };
}

/**
 * Multi-part voxel Festival Pole (`villagecharter:festival_pole`)
 * Turned bunting shaft, stone/oak footing, brass finial, and animated hanging ribbons.
 */
export function createFestivalPole(): { group: THREE.Group; ribbons: THREE.Group[] } {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({
    map: makeExpansionTex('festival_pole', '#c9a15c'),
    roughness: 0.78,
  });
  const darkOakMat = new THREE.MeshStandardMaterial({ color: 0x452c17, roughness: 0.88 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7a7f86, roughness: 0.9 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6b23d, metalness: 0.65, roughness: 0.3 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xd93d3d, roughness: 0.8 });
  const goldClothMat = new THREE.MeshStandardMaterial({ color: 0xf2be32, roughness: 0.82 });
  const pineClothMat = new THREE.MeshStandardMaterial({ color: 0x287551, roughness: 0.82 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.62), stoneMat);
  base.position.y = 0.07;
  base.castShadow = true;
  base.receiveShadow = true;
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.42), darkOakMat);
  collar.position.y = 0.2;
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.95, 0.24), poleMat);
  shaft.position.y = 1.22;
  shaft.castShadow = true;
  const topCollar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.32), darkOakMat);
  topCollar.position.y = 2.22;
  const finial = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), brassMat);
  finial.position.y = 2.4;
  finial.rotation.y = Math.PI / 4;
  group.add(base, collar, shaft, topCollar, finial);

  const ribbonDefs: Array<{ y: number; w: number; h: number; mat: THREE.MeshStandardMaterial; side: number }> = [
    { y: 2.02, w: 0.68, h: 0.32, mat: crimsonMat, side: 1 },
    { y: 1.64, w: 0.54, h: 0.26, mat: goldClothMat, side: 1 },
    { y: 1.3, w: 0.46, h: 0.24, mat: pineClothMat, side: 1 },
  ];
  const ribbons: THREE.Group[] = [];
  for (const r of ribbonDefs) {
    const pivot = new THREE.Group();
    pivot.position.set(0.12 * r.side, r.y, 0);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(r.w, r.h, 0.055), r.mat);
    flag.position.set((r.w / 2) * r.side, 0, 0);
    flag.castShadow = true;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.12, r.h * 0.56, 0.06), brassMat);
    tip.position.set((r.w - 0.06) * r.side, 0, 0);
    pivot.add(flag, tip);
    group.add(pivot);
    ribbons.push(pivot);
  }

  addContactShadow(group, 0.9, 0.9);
  return { group, ribbons };
}

/**
 * Multi-part voxel House Signpost (`villagecharter:house_signpost`)
 * Cobble footing, oak post, overhanging crossbar, iron chains & textured nameplate plaque.
 */
export function createHouseSignpost(): THREE.Group {
  const group = new THREE.Group();
  const signMat = new THREE.MeshStandardMaterial({
    map: makeExpansionTex('house_signpost', '#efe5cc'),
    roughness: 0.8,
  });
  const oakMat = new THREE.MeshStandardMaterial({ color: 0xa47944, roughness: 0.86 });
  const darkOakMat = new THREE.MeshStandardMaterial({ color: 0x452c17, roughness: 0.88 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x767b82, roughness: 0.9 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b4046, metalness: 0.55, roughness: 0.45 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6b23d, metalness: 0.65, roughness: 0.3 });

  const footing = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.56), stoneMat);
  footing.position.y = 0.07;
  footing.castShadow = true;
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.56, 0.18), oakMat);
  post.position.set(-0.32, 0.86, 0);
  post.castShadow = true;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.24), brassMat);
  cap.position.set(-0.32, 1.66, 0);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.14, 0.16), darkOakMat);
  arm.position.set(0.06, 1.48, 0);
  arm.castShadow = true;
  group.add(footing, post, cap, arm);

  for (const cx of [-0.05, 0.36]) {
    const chain = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.05), ironMat);
    chain.position.set(cx, 1.32, 0);
    group.add(chain);
  }
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.58, 0.08), [
    darkOakMat,
    darkOakMat,
    darkOakMat,
    darkOakMat,
    signMat,
    signMat,
  ]);
  plaque.position.set(0.16, 0.96, 0);
  plaque.castShadow = true;
  group.add(plaque);

  addContactShadow(group, 1.1, 0.72);
  return group;
}

/**
 * Multi-part voxel Road Lantern (`villageworld:road_lantern`)
 * Cobble base, tall timber lamp post, bracket arm, forged iron chain & textured glowing lantern cube.
 */
export function createRoadLantern(isDark = false): { group: THREE.Group; lanternMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const darkOakMat = new THREE.MeshStandardMaterial({ color: 0x452c17, roughness: 0.88 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x767b82, roughness: 0.9 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b4046, metalness: 0.55, roughness: 0.45 });
  const lampTex = makeExpansionTex('road_lantern', '#ffd27a');
  const lanternMat = new THREE.MeshStandardMaterial({
    map: lampTex,
    color: 0xfff0be,
    emissive: 0xffaa33,
    emissiveIntensity: isDark ? 1.55 : 0.78,
    roughness: 0.25,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.46), stoneMat);
  base.position.y = 0.08;
  base.castShadow = true;
  base.receiveShadow = true;
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.88, 0.16), darkOakMat);
  post.position.y = 1.08;
  post.castShadow = true;
  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.1), ironMat);
  brace.rotation.z = -Math.PI / 4;
  brace.position.set(0.18, 1.76, 0);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.14), darkOakMat);
  arm.position.set(0.22, 1.98, 0);
  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.12), ironMat);
  tip.position.set(0.48, 1.98, 0);
  const chain = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.05), ironMat);
  chain.position.set(0.42, 1.82, 0);
  const lanternBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.28), lanternMat);
  lanternBody.position.set(0.42, 1.58, 0);
  const lCap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.34), ironMat);
  lCap.position.set(0.42, 1.74, 0);
  const lBase = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.34), ironMat);
  lBase.position.set(0.42, 1.42, 0);
  const lRing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.14), ironMat);
  lRing.position.set(0.42, 1.78, 0);
  group.add(base, post, brace, arm, tip, chain, lanternBody, lCap, lBase, lRing);

  addContactShadow(group, 0.72, 0.72);
  return { group, lanternMat };
}

/**
 * Multi-part voxel Directional Signpost (`villageworld:directional_signpost`)
 * Cobble footing, weathered oak post, two angled arrow trail boards & forged iron bolt caps.
 */
export function createDirectionalSignpost(): THREE.Group {
  const group = new THREE.Group();
  const signMat = new THREE.MeshStandardMaterial({
    map: makeExpansionTex('directional_signpost', '#efe5cc'),
    roughness: 0.82,
  });
  const oakMat = new THREE.MeshStandardMaterial({ color: 0xa47944, roughness: 0.86 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xefe5cc, roughness: 0.9 });
  const tealMat = new THREE.MeshStandardMaterial({ color: 0x1f6f65, roughness: 0.78 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x767b82, roughness: 0.9 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b4046, metalness: 0.55, roughness: 0.45 });

  const footing = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.48), stoneMat);
  footing.position.y = 0.08;
  footing.castShadow = true;
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.62, 0.18), oakMat);
  post.position.y = 0.89;
  post.castShadow = true;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.24), ironMat);
  cap.position.y = 1.72;
  group.add(footing, post, cap);

  const upperBoard = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.08), [
    creamMat,
    creamMat,
    oakMat,
    oakMat,
    signMat,
    signMat,
  ]);
  upperBoard.position.set(0.32, 1.38, 0.09);
  upperBoard.rotation.y = -0.18;
  const upperTip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.08), creamMat);
  upperTip.position.set(0.7, 1.38, 0.16);
  upperTip.rotation.set(0, -0.18, Math.PI / 4);

  const lowerBoard = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.24, 0.08), [
    tealMat,
    tealMat,
    oakMat,
    oakMat,
    signMat,
    signMat,
  ]);
  lowerBoard.position.set(-0.3, 1.02, -0.09);
  lowerBoard.rotation.y = 0.22;
  const lowerTip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.08), tealMat);
  lowerTip.position.set(-0.68, 1.02, -0.17);
  lowerTip.rotation.set(0, 0.22, Math.PI / 4);

  group.add(upperBoard, upperTip, lowerBoard, lowerTip);
  addContactShadow(group, 0.9, 0.72);
  return group;
}

/**
 * Multi-part voxel Storm Umbrella (`villageworld:umbrella`)
 * Turned wooden shaft, brass ferrule tip, stepped crimson & cream scalloped canopy with iron ribs.
 */
export function createStormUmbrella(): THREE.Group {
  const group = new THREE.Group();
  const darkOakMat = new THREE.MeshStandardMaterial({ color: 0x452c17, roughness: 0.88 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6b23d, metalness: 0.65, roughness: 0.3 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xc93a3a, roughness: 0.74 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.8 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b4046, metalness: 0.55, roughness: 0.45 });

  // Ground stand base / handle hook
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.28), ironMat);
  stand.position.y = 0.04;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.18, 0.08), darkOakMat);
  handle.position.y = 0.65;
  handle.castShadow = true;
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.12), brassMat);
  grip.position.y = 0.18;
  group.add(stand, handle, grip);

  // Layered octagonal-ish stepped voxel canopy
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 1.12), crimsonMat);
  skirt.position.y = 1.06;
  skirt.castShadow = true;
  const mid = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.84), creamMat);
  mid.position.y = 1.2;
  mid.castShadow = true;
  const crown = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.48), crimsonMat);
  crown.position.y = 1.32;
  const ferrule = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.09), brassMat);
  ferrule.position.y = 1.44;
  group.add(skirt, mid, crown, ferrule);

  // Subtle brass corner rib tips around skirt
  for (const [rx, rz] of [[-0.56, -0.56], [0.56, -0.56], [-0.56, 0.56], [0.56, 0.56]]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), brassMat);
    tip.position.set(rx, 0.98, rz);
    group.add(tip);
  }

  addContactShadow(group, 1.0, 1.0, 0.22);
  return group;
}

/**
 * Multi-part voxel Guard Post (`villagewatch:guard_post`)
 * Stepped stone plinth, burgundy heraldic column, leaning halberd, crimson kite shield,
 * brass rally hook & flickering amber watch brazier.
 */
export function createGuardPost(isDark = false): {
  group: THREE.Group;
  lanternMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({
    map: makeExpansionTex('guard_post_top', '#6f757e'),
    roughness: 0.72,
  });
  const sideMat = new THREE.MeshStandardMaterial({
    map: makeExpansionTex('guard_post_side', '#4a2f18'),
    roughness: 0.8,
  });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x70767e, roughness: 0.9 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x4b525c, metalness: 0.58, roughness: 0.42 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xbac3ce, metalness: 0.68, roughness: 0.28 });
  const burgundyMat = new THREE.MeshStandardMaterial({ color: 0x7f2f3c, roughness: 0.76 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6b23d, metalness: 0.65, roughness: 0.3 });
  const oakMat = new THREE.MeshStandardMaterial({ color: 0x6b4822, roughness: 0.86 });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffe48c,
    emissive: 0xff9b28,
    emissiveIntensity: isDark ? 1.55 : 0.78,
    roughness: 0.3,
  });

  // Stepped stone & iron footing
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.16, 1.08), stoneMat);
  plinth.position.y = 0.08;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const column = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.84, 0.72), [
    sideMat, sideMat, topMat, stoneMat, sideMat, sideMat,
  ]);
  column.position.y = 0.58;
  column.castShadow = true;
  column.receiveShadow = true;
  group.add(column);

  // Top forged iron cap & brass corner studs
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.14, 0.9), [
    ironMat, ironMat, topMat, ironMat, ironMat, ironMat,
  ]);
  cap.position.y = 1.07;
  cap.castShadow = true;
  group.add(cap);
  for (const [bx, bz] of [[-0.44, -0.42], [0.44, -0.42], [-0.44, 0.42], [0.44, 0.42]]) {
    const rivet = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), brassMat);
    rivet.position.set(bx, 1.15, bz);
    group.add(rivet);
  }

  // Flickering corner watch brazier on post arm
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.48, 0.09), ironMat);
  arm.position.set(-0.32, 1.38, -0.26);
  const cage = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.28), ironMat);
  cage.position.set(-0.32, 1.62, -0.26);
  const flame = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.2), lanternMat);
  flame.position.set(-0.32, 1.76, -0.26);
  group.add(arm, cage, flame);

  // Leaning steel halberd on right side
  const halberd = new THREE.Group();
  halberd.position.set(0.56, 0.02, 0.12);
  halberd.rotation.z = -0.18;
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.72, 0.06), oakMat);
  shaft.position.y = 0.86;
  shaft.castShadow = true;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.04), steelMat);
  blade.position.set(0.11, 1.56, 0);
  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.06), steelMat);
  tip.position.set(0, 1.82, 0);
  halberd.add(shaft, blade, tip);
  group.add(halberd);

  // Painted crimson kite shield resting on the front
  const shield = new THREE.Group();
  shield.position.set(0.05, 0.52, 0.42);
  shield.rotation.x = -0.14;
  const sFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.06), steelMat);
  const sFace = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.075), burgundyMat);
  const sCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.36, 0.09), brassMat);
  const sCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.09), brassMat);
  sFrame.castShadow = true;
  shield.add(sFrame, sFace, sCrossV, sCrossH);
  group.add(shield);

  addContactShadow(group, 1.38, 1.28);
  return { group, lanternMat };
}

/**
 * Multi-part voxel Training Dummy (`villagewatch:training_dummy`)
 * Crossed timber stand, burlap bullseye torso, straw-padded arms & tilted practice helm.
 */
export function createTrainingDummy(): THREE.Group {
  const group = new THREE.Group();
  const torsoMat = new THREE.MeshStandardMaterial({
    map: makeExpansionTex('training_dummy', '#c9ae7e'),
    roughness: 0.9,
  });
  const oakMat = new THREE.MeshStandardMaterial({ color: 0x6b4822, roughness: 0.88 });
  const strawMat = new THREE.MeshStandardMaterial({ color: 0xdfb94e, roughness: 0.94 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x5c381c, roughness: 0.84 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ae, metalness: 0.58, roughness: 0.38 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xb9383b, roughness: 0.78 });

  // Crossed timber feet grounded flush at y = 0
  const baseA = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 0.18), oakMat);
  baseA.position.y = 0.05;
  const baseB = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.92), oakMat);
  baseB.position.y = 0.05;
  baseA.receiveShadow = true;
  baseB.receiveShadow = true;
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 0.16), oakMat);
  post.position.y = 0.68;
  post.castShadow = true;
  group.add(baseA, baseB, post);

  // Burlap bullseye torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.38), torsoMat);
  torso.position.y = 0.92;
  torso.castShadow = true;
  group.add(torso);

  // Crossbar arms with straw cuff tufts
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 0.12), oakMat);
  bar.position.y = 1.1;
  bar.castShadow = true;
  group.add(bar);
  for (const sx of [-0.56, 0.56]) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.18), strawMat);
    pad.position.set(sx, 1.1, 0);
    group.add(pad);
  }

  // Head + tilted iron practice helm with crimson plume
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.36), new THREE.MeshStandardMaterial({ color: 0xc9ae7e, roughness: 0.9 }));
  head.position.y = 1.44;
  head.castShadow = true;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.09, 0.42), leatherMat);
  belt.position.y = 0.64;
  const helm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.4), steelMat);
  helm.position.set(0, 1.56, 0);
  helm.rotation.z = 0.1;
  const plume = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.32), crimsonMat);
  plume.position.set(0, 1.72, 0);
  plume.rotation.z = 0.1;
  group.add(head, belt, helm, plume);

  addContactShadow(group, 1.05, 1.05);
  return group;
}

/**
 * Multi-part voxel Hearth Kettle (`villagewatch:hearth_kettle`)
 * River-stone fire ring, flickering ember coals, wrought-iron tripod hooks,
 * cast-iron cauldron of bubbling herb stew, leaning wooden ladle & rising steam wisps.
 */
export function createHearthKettle(isDark = false): {
  group: THREE.Group;
  emberMat: THREE.MeshStandardMaterial;
  steamPuffs: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({
    map: makeExpansionTex('hearth_kettle_top', '#d8802c'),
    roughness: 0.42,
  });
  const sideMat = new THREE.MeshStandardMaterial({
    map: makeExpansionTex('hearth_kettle_side', '#34383f'),
    roughness: 0.65,
    metalness: 0.35,
  });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6f7378, roughness: 0.92 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x353940, metalness: 0.55, roughness: 0.42 });
  const oakMat = new THREE.MeshStandardMaterial({ color: 0x8b5a32, roughness: 0.84 });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xffa030,
    emissive: 0xff5a18,
    emissiveIntensity: isDark ? 1.6 : 0.95,
    roughness: 0.4,
  });
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xf4eee0,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });

  // Stone fire ring & glowing embers
  const ring = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.18, 1.18), stoneMat);
  ring.position.y = 0.09;
  ring.receiveShadow = true;
  ring.castShadow = true;
  const coals = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, 0.84), emberMat);
  coals.position.y = 0.18;
  group.add(ring, coals);

  // Cast-iron cauldron kettle with textured bubbling stew surface
  const kettle = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.62, 0.88), [
    sideMat, sideMat, topMat, ironMat, sideMat, sideMat,
  ]);
  kettle.position.y = 0.56;
  kettle.castShadow = true;
  const rim = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.1, 0.98), [
    ironMat, ironMat, topMat, ironMat, ironMat, ironMat,
  ]);
  rim.position.y = 0.88;
  rim.castShadow = true;
  group.add(kettle, rim);

  // Wrought-iron hanging tripod legs meeting over kettle
  for (const [lx, lz, rx, rz] of [
    [-0.5, -0.42, 0.25, -0.3],
    [0.5, -0.42, 0.25, 0.3],
    [0, 0.56, -0.32, 0],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.66, 0.06), ironMat);
    leg.position.set(lx * 0.65, 0.82, lz * 0.65);
    leg.rotation.set(rx, 0, rz);
    group.add(leg);
  }
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.06), ironMat);
  hook.position.set(0, 1.38, 0);
  group.add(hook);

  // Leaning wooden stew ladle sticking out of cauldron
  const ladle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 0.06), oakMat);
  ladle.position.set(0.24, 1.04, 0.14);
  ladle.rotation.z = -0.42;
  group.add(ladle);

  // Translucent rising steam cubes
  const steamPuffs: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.BoxGeometry(0.16 + i * 0.03, 0.12, 0.16 + i * 0.03), steamMat);
    puff.position.set((i - 1) * 0.14, 1.15 + i * 0.22, (i % 2 === 0 ? 1 : -1) * 0.08);
    steamPuffs.push(puff);
    group.add(puff);
  }

  addContactShadow(group, 1.34, 1.34);
  return { group, emberMat, steamPuffs };
}

/**
 * Multi-part voxel Notice Board (`villagewatch:notice_board`)
 * Twin oak posts, framed bulletin board with pinned bounties & red wax seals,
 * pitched shingled canopy eaves & corner brass rivets.
 */
export function createNoticeBoard(): THREE.Group {
  const group = new THREE.Group();
  const boardMat = new THREE.MeshStandardMaterial({
    map: makeExpansionTex('notice_board', '#9c7a4d'),
    roughness: 0.84,
  });
  const oakMat = new THREE.MeshStandardMaterial({ color: 0x6b4822, roughness: 0.86 });
  const darkOakMat = new THREE.MeshStandardMaterial({ color: 0x462d17, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x7a2f3a, roughness: 0.82 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6b23d, metalness: 0.62, roughness: 0.3 });

  // Twin oak support posts grounded flush at y = 0
  for (const sx of [-0.52, 0.52]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.48, 0.12), oakMat);
    post.position.set(sx, 0.74, 0);
    post.castShadow = true;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.22), darkOakMat);
    foot.position.set(sx, 0.05, 0);
    group.add(post, foot);
  }

  // Framed cork bulletin panel with textured bounties on front & back
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.86, 0.14), [
    darkOakMat, darkOakMat, darkOakMat, darkOakMat, boardMat, boardMat,
  ]);
  panel.position.set(0, 1.0, 0);
  panel.castShadow = true;
  panel.receiveShadow = true;
  group.add(panel);

  // Shingled gable eaves sheltering notices from rain
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 0.36), roofMat);
  roofL.position.set(0, 1.56, 0.12);
  roofL.rotation.x = 0.42;
  roofL.castShadow = true;
  const roofR = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 0.36), roofMat);
  roofR.position.set(0, 1.56, -0.12);
  roofR.rotation.x = -0.42;
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.09, 0.14), brassMat);
  ridge.position.set(0, 1.66, 0);
  group.add(roofL, roofR, ridge);

  addContactShadow(group, 1.32, 0.68);
  return group;
}

