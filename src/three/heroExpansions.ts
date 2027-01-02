import * as THREE from 'three';
import { GOLEM_ALLOYS, GOLEM_COMMAND_BATON_ID, buildAlloyBlockRgba, buildAlloyIngotRgba, buildCommandBatonRgba } from '../utils/golemAlloysAndJobs';
import {
  makeMcMat,
  mcBrassTex,
  mcCobbleTex,
  mcDarkOakTex,
  mcFabricTex,
  mcLogBarkTex,
  mcOakPlankTex,
  mcShingleRoofTex,
  mcStoneBrickTex,
  mcWaterTex,
  mcWoolTex,
} from './mcPixelTextures';
import { createLanternHead } from './goldenHourRig';

function rgbaToNearestTexture(rgba: Uint8ClampedArray, size = 16): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(size, size);
  imgData.data.set(rgba);
  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.userData.disposeWithTree = true;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 1. Grand Architect Windmill Landmark (multi-part cobble tower, timber trim, pitched roof & spinning linen sails).
 */
export function buildWindmillLandmark(darkMode: boolean): {
  group: THREE.Group;
  blades: THREE.Group;
  windowMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const cobbleMat = makeMcMat(mcCobbleTex(401, 2, 2), { roughness: 0.92 });
  const stoneMat = makeMcMat(mcStoneBrickTex(403, 2, 2), { roughness: 0.88 });
  const oakMat = makeMcMat(mcOakPlankTex(405, 2, 2), { roughness: 0.86 });
  const darkOakMat = makeMcMat(mcDarkOakTex(407, 1, 1), { roughness: 0.9 });
  const roofMat = makeMcMat(mcShingleRoofTex('#7a482b', '#4d2b18', '#9c5f3b', 409, 2, 1), { roughness: 0.88 });
  const sailMat = makeMcMat(mcWoolTex(411), { roughness: 0.92 });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffd27a,
    emissive: 0xff9f38,
    emissiveIntensity: darkMode ? 1.15 : 0.42,
    roughness: 0.25,
  });

  // Stone pedestal & base
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.36, 3.8), cobbleMat);
  plinth.position.y = 0.18;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const lowerTower = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.3, 2.8), stoneMat);
  lowerTower.position.y = 1.51;
  lowerTower.castShadow = true;
  lowerTower.receiveShadow = true;
  group.add(lowerTower);

  // Upper timber mill room
  const upperTower = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.2, 2.45), oakMat);
  upperTower.position.y = 3.76;
  upperTower.castShadow = true;
  upperTower.receiveShadow = true;
  group.add(upperTower);

  // Corner timber framing beams
  for (const [cx, cz] of [[-1.22, -1.22], [1.22, -1.22], [-1.22, 1.22], [1.22, 1.22]]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.25, 0.24), darkOakMat);
    beam.position.set(cx, 3.76, cz);
    beam.castShadow = true;
    group.add(beam);
  }

  // Front oak door & warm glowing windows
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.35, 0.14), darkOakMat);
  door.position.set(0, 1.05, 1.42);
  const win1 = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.12), windowMat);
  win1.position.set(0, 2.15, 1.42);
  const win2 = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.12), windowMat);
  win2.position.set(0, 3.75, 1.24);
  group.add(door, win1, win2);

  // Stepped shingle roof
  for (let tier = 0; tier < 3; tier++) {
    const w = 2.85 - tier * 0.72;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w, 0.36, w), roofMat);
    cap.position.y = 5.04 + tier * 0.36;
    cap.castShadow = true;
    group.add(cap);
  }

  // Rotor hub & 4 voxel sail arms facing forward (+Z)
  const axle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.85), darkOakMat);
  axle.position.set(0, 4.35, 1.45);
  group.add(axle);

  const blades = new THREE.Group();
  blades.position.set(0, 4.35, 1.78);
  for (let i = 0; i < 4; i++) {
    const armGroup = new THREE.Group();
    armGroup.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.7, 0.12), darkOakMat);
    spar.position.set(0, 1.35, 0);
    spar.castShadow = true;
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.0, 0.06), sailMat);
    cloth.position.set(0.46, 1.55, 0.03);
    cloth.castShadow = true;
    const crossbar1 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.1), darkOakMat);
    crossbar1.position.set(0.44, 0.9, 0.04);
    const crossbar2 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.1), darkOakMat);
    crossbar2.position.set(0.44, 2.2, 0.04);
    armGroup.add(spar, cloth, crossbar1, crossbar2);
    blades.add(armGroup);
  }
  group.add(blades);

  return { group, blades, windowMat };
}

/**
 * 2. Grand Architect Bell / Beacon Watchtower (North-East Ridge counterbalance to Windmill).
 */
export function buildArchitectBeaconTower(darkMode: boolean): {
  group: THREE.Group;
  beaconMat: THREE.MeshStandardMaterial;
  crystal: THREE.Mesh;
} {
  const group = new THREE.Group();
  const cobbleMat = makeMcMat(mcCobbleTex(421, 2, 2), { roughness: 0.92 });
  const stoneMat = makeMcMat(mcStoneBrickTex(423, 2, 2), { roughness: 0.88 });
  const brassMat = makeMcMat(mcBrassTex(425), { metalness: 0.72, roughness: 0.28 });
  const darkOakMat = makeMcMat(mcDarkOakTex(427), { roughness: 0.88 });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: darkMode ? 1.35 : 0.65,
    roughness: 0.18,
    metalness: 0.15,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.36, 3.4), cobbleMat);
  base.position.y = 0.18;
  base.receiveShadow = true;
  base.castShadow = true;

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.6, 2.2), stoneMat);
  shaft.position.y = 2.16;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  const collar = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.26, 2.65), brassMat);
  collar.position.y = 4.05;

  const lanternRoom = new THREE.Group();
  lanternRoom.position.y = 4.18;
  for (const [px, pz] of [[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95]]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.3, 0.24), darkOakMat);
    pillar.position.set(px, 0.65, pz);
    lanternRoom.add(pillar);
  }
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), beaconMat);
  crystal.position.set(0, 0.68, 0);
  lanternRoom.add(crystal);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.28, 2.55), stoneMat);
  roof.position.y = 5.62;
  const spire = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 0.85), brassMat);
  spire.position.y = 6.12;

  group.add(base, shaft, collar, lanternRoom, roof, spire);
  return { group, beaconMat, crystal };
}

/**
 * 3. Builder Villager Live Scaffolding & Crane Hoist beside the Oak Cottage.
 */
export function buildBuilderScaffolding(): {
  group: THREE.Group;
  hoistBlock: THREE.Group;
} {
  const group = new THREE.Group();
  const oakMat = makeMcMat(mcOakPlankTex(431), { roughness: 0.88 });
  const logMat = makeMcMat(mcLogBarkTex(433), { roughness: 0.92 });
  const stoneMat = makeMcMat(mcStoneBrickTex(435), { roughness: 0.9 });
  const ropeMat = makeMcMat(mcBrassTex(437), { roughness: 0.6, metalness: 0.2 });

  // Vertical bamboo/oak poles
  for (const [px, pz] of [[-0.9, -0.8], [0.9, -0.8], [-0.9, 0.8], [0.9, 0.8]]) {
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.3, 0.14), logMat);
    pole.position.set(px, 1.65, pz);
    pole.castShadow = true;
    group.add(pole);
  }

  // Stepped plank catwalks + ladder rungs
  for (const py of [1.25, 2.45]) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.12, 1.8), oakMat);
    deck.position.set(0, py, 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);
  }

  // Top crane jib arm reaching left toward the cottage roof
  const craneArm = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 0.18), logMat);
  craneArm.position.set(-0.55, 3.36, 0);
  craneArm.castShadow = true;
  group.add(craneArm);

  // Suspended stone brick pallet bobbing gently
  const hoistBlock = new THREE.Group();
  hoistBlock.position.set(-1.18, 2.35, 0);
  const rope = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.06), ropeMat);
  rope.position.y = 0.48;
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), stoneMat);
  crate.castShadow = true;
  hoistBlock.add(rope, crate);
  group.add(hoistBlock);

  // Ground stacked supply blocks
  const stackA = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.62), stoneMat);
  stackA.position.set(0.35, 0.26, 0.2);
  stackA.castShadow = true;
  const stackB = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.58), oakMat);
  stackB.position.set(-0.32, 0.26, -0.22);
  stackB.castShadow = true;
  group.add(stackA, stackB);

  return { group, hoistBlock };
}

/**
 * 4. Villager Relations Double Bed Wedding Arbor (twin pillows + crimson blanket + floral pergola).
 */
export function buildDoubleBedArbor(darkMode: boolean): {
  group: THREE.Group;
  lanternMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const cobbleMat = makeMcMat(mcCobbleTex(441, 2, 2), { roughness: 0.92 });
  const oakMat = makeMcMat(mcOakPlankTex(443), { roughness: 0.86 });
  const darkOakMat = makeMcMat(mcDarkOakTex(445), { roughness: 0.9 });
  const crimsonMat = makeMcMat(mcFabricTex('#a12722', '#721814', '#c93a34', 447), { roughness: 0.78 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xf7f7f5, roughness: 0.8 });
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x3f8f3b, roughness: 0.88 });
  const blossomMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.72 });

  const pad = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 2.8), cobbleMat);
  pad.position.y = 0.07;
  pad.receiveShadow = true;
  group.add(pad);

  // Pergola corner posts + trellis beams
  for (const [px, pz] of [[-1.35, -1.15], [1.35, -1.15], [-1.35, 1.15], [1.35, 1.15]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.95, 0.16), darkOakMat);
    post.position.set(px, 1.11, pz);
    post.castShadow = true;
    group.add(post);
  }
  for (const bz of [-1.15, 0, 1.15]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.14, 0.16), oakMat);
    beam.position.set(0, 2.12, bz);
    beam.castShadow = true;
    group.add(beam);
  }
  // Vine garlands & pink blossoms across pergola roof
  const vineStrip = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 1.9), vineMat);
  vineStrip.position.set(0, 2.22, 0);
  group.add(vineStrip);
  for (const [bx, bz] of [[-0.8, -0.6], [0.7, -0.5], [-0.4, 0.5], [0.9, 0.6], [0, 0]]) {
    const flower = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), blossomMat);
    flower.position.set(bx, 2.29, bz);
    group.add(flower);
  }

  // Crimson Oak Double Bed (centered under arbor)
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.34, 1.85), oakMat);
  bedFrame.position.set(0, 0.35, 0.05);
  bedFrame.castShadow = true;
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.55, 0.16), darkOakMat);
  headboard.position.set(0, 0.62, -0.82);
  const quilt = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.22, 1.24), crimsonMat);
  quilt.position.set(0, 0.56, 0.32);
  quilt.castShadow = true;
  const pillowL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.44), pillowMat);
  pillowL.position.set(-0.4, 0.58, -0.5);
  const pillowR = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.44), pillowMat);
  pillowR.position.set(0.4, 0.58, -0.5);
  group.add(bedFrame, headboard, quilt, pillowL, pillowR);

  // Hanging lantern on front-right pergola post
  const lantern = createLanternHead(darkMode, 0.78);
  lantern.group.position.set(1.35, 1.88, 1.22);
  group.add(lantern.group);

  return { group, lanternMat: lantern.glassMat };
}

/**
 * 5. Village Market Stall (striped canvas awning, counter, barrels, crates, lantern).
 */
export function buildMarketStall(
  darkMode: boolean,
  stripeA: string,
  stripeB: string,
  seed: number,
): { group: THREE.Group; lanternMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const oakMat = makeMcMat(mcOakPlankTex(seed), { roughness: 0.86 });
  const darkOakMat = makeMcMat(mcDarkOakTex(seed + 1), { roughness: 0.9 });
  const roofMatA = makeMcMat(mcFabricTex(stripeA, stripeA, stripeA, seed + 2), { roughness: 0.84 });
  const roofMatB = makeMcMat(mcFabricTex(stripeB, stripeB, stripeB, seed + 3), { roughness: 0.84 });
  const crateMat = makeMcMat(mcStoneBrickTex(seed + 4), { roughness: 0.9 });
  const appleMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
  const goldMelonMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });

  // Counter & side poles
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.68, 0.88), oakMat);
  counter.position.set(0, 0.34, 0.15);
  counter.castShadow = true;
  counter.receiveShadow = true;
  group.add(counter);

  for (const [px, pz] of [[-0.95, -0.35], [0.95, -0.35], [-0.95, 0.55], [0.95, 0.55]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 0.14), darkOakMat);
    post.position.set(px, 0.925, pz);
    post.castShadow = true;
    group.add(post);
  }

  // Striped market awning (5 panels)
  for (let i = 0; i < 5; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.14, 1.35),
      i % 2 === 0 ? roofMatA : roofMatB,
    );
    stripe.position.set(-0.9 + i * 0.45, 1.92, 0.12);
    stripe.rotation.x = 0.14;
    stripe.castShadow = true;
    group.add(stripe);
  }

  // Goods on counter: fruit basket + ceramic pot
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.44), darkOakMat);
  basket.position.set(-0.5, 0.77, 0.16);
  const fruit1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.18), appleMat);
  fruit1.position.set(-0.58, 0.9, 0.16);
  const fruit2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.18), goldMelonMat);
  fruit2.position.set(-0.38, 0.9, 0.18);
  const jar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.36), crateMat);
  jar.position.set(0.48, 0.87, 0.14);
  group.add(basket, fruit1, fruit2, jar);

  const lantern = createLanternHead(darkMode, 0.72);
  lantern.group.position.set(0.95, 1.62, 0.6);
  group.add(lantern.group);

  return { group, lanternMat: lantern.glassMat };
}

/**
 * 6. Mixed Alloys Foundry Pavilion (Bronze, Rose Gold, Starforge blocks + spinning ingots + Command Baton).
 */
export function buildAlloyFoundryZone(darkMode: boolean): {
  group: THREE.Group;
  spinningIngots: THREE.Mesh[];
  batonGroup: THREE.Group;
  emberMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const cobbleMat = makeMcMat(mcCobbleTex(451, 2, 2), { roughness: 0.92 });
  const stoneMat = makeMcMat(mcStoneBrickTex(453, 2, 2), { roughness: 0.88 });
  const brassMat = makeMcMat(mcBrassTex(455), { metalness: 0.72, roughness: 0.28 });
  const darkOakMat = makeMcMat(mcDarkOakTex(457), { roughness: 0.88 });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xff8a2b,
    emissive: 0xff5a1f,
    emissiveIntensity: darkMode ? 1.45 : 0.7,
    roughness: 0.35,
  });

  const outerPad = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.14, 4.4), cobbleMat);
  outerPad.position.y = 0.07;
  outerPad.receiveShadow = true;
  const innerPad = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.09, 3.8), stoneMat);
  innerPad.position.y = 0.18;
  innerPad.receiveShadow = true;
  group.add(outerPad, innerPad);

  // Back Foundry Forge Hearth
  const forgeBody = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.25, 1.15), cobbleMat);
  forgeBody.position.set(0, 0.84, -1.15);
  forgeBody.castShadow = true;
  const forgeOpening = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.56, 0.18), emberMat);
  forgeOpening.position.set(0, 0.62, -0.58);
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.4, 0.72), stoneMat);
  chimney.position.set(0, 2.05, -1.25);
  chimney.castShadow = true;
  group.add(forgeBody, forgeOpening, chimney);

  const spinningIngots: THREE.Mesh[] = [];

  // 3 Alloy Plinths: Bronze, Rose Gold, Starforge
  GOLEM_ALLOYS.forEach((alloy, idx) => {
    const px = (idx - 1) * 1.95;
    const pz = 0.35;
    const blockTex = rgbaToNearestTexture(buildAlloyBlockRgba(alloy), 16);
    const ingotTex = rgbaToNearestTexture(buildAlloyIngotRgba(alloy), 16);
    const blockMat = makeMcMat(blockTex, {
      metalness: 0.68,
      roughness: 0.28,
      emissive: alloy.id === 'starforge' ? 0x115e75 : 0x000000,
      emissiveIntensity: alloy.id === 'starforge' ? 0.35 : 0,
    });
    const alloyBlock = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.92), blockMat);
    alloyBlock.position.set(px, 0.68, pz);
    alloyBlock.castShadow = true;
    alloyBlock.receiveShadow = true;

    const ingotMat = new THREE.MeshStandardMaterial({
      map: ingotTex,
      transparent: true,
      alphaTest: 0.2,
      side: THREE.DoubleSide,
      roughness: 0.3,
      metalness: 0.55,
      emissive: alloy.id === 'starforge' ? 0x22d3ee : 0x000000,
      emissiveIntensity: alloy.id === 'starforge' ? 0.4 : 0,
    });
    const ingotPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), ingotMat);
    ingotPlane.position.set(px, 1.56, pz);
    spinningIngots.push(ingotPlane);
    group.add(alloyBlock, ingotPlane);
  });

  // Command Baton Pedestal in front-center of Forge
  const batonPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.52, 0.72), darkOakMat);
  batonPedestal.position.set(0, 0.48, 1.48);
  batonPedestal.castShadow = true;
  const batonCap = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.8), brassMat);
  batonCap.position.set(0, 0.79, 1.48);

  const batonGroup = new THREE.Group();
  batonGroup.position.set(0, 1.28, 1.48);
  const batonTex = rgbaToNearestTexture(buildCommandBatonRgba(), 16);
  const batonMat = new THREE.MeshStandardMaterial({
    map: batonTex,
    transparent: true,
    alphaTest: 0.2,
    side: THREE.DoubleSide,
    roughness: 0.35,
    metalness: 0.25,
  });
  const batonSprite = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), batonMat);
  batonSprite.name = GOLEM_COMMAND_BATON_ID;
  batonGroup.add(batonSprite);
  group.add(batonPedestal, batonCap, batonGroup);

  return { group, spinningIngots, batonGroup, emberMat };
}

/**
 * 7. Worker Golems Showcase Yard Props (Hauler chest pads + Creeper crater + Leveler terrace stakes).
 */
export function buildWorkerGolemYardProps(): {
  group: THREE.Group;
  carriedDoubleChest: THREE.Group;
} {
  const group = new THREE.Group();
  const cobbleMat = makeMcMat(mcCobbleTex(461, 2, 2), { roughness: 0.92 });
  const stoneMat = makeMcMat(mcStoneBrickTex(463, 2, 2), { roughness: 0.9 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x628e3c, roughness: 0.95 });
  const dirtMat = new THREE.MeshStandardMaterial({ color: 0x765438, roughness: 0.96 });
  const oakMat = makeMcMat(mcOakPlankTex(465), { roughness: 0.85 });
  const darkOakMat = makeMcMat(mcDarkOakTex(467), { roughness: 0.9 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.75 });

  // Shared cobbled yard base
  const yardBase = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.14, 4.4), cobbleMat);
  yardBase.position.y = 0.07;
  yardBase.receiveShadow = true;
  group.add(yardBase);

  // Left sub-zone: Hauler chest loading pads (source pad + destination gold-trimmed pad)
  const srcPad = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 1.1), stoneMat);
  srcPad.position.set(-2.5, 0.19, -0.95);
  const dstPad = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 1.1), stoneMat);
  dstPad.position.set(-2.5, 0.19, 1.25);
  const dstRing = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 1.2), goldMat);
  dstRing.position.set(-2.5, 0.16, 1.25);
  group.add(srcPad, dstPad, dstRing);

  // Double chest mesh to mount into the Hauler Golem's raised arms
  const carriedDoubleChest = new THREE.Group();
  const chestBody = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.72, 0.68), oakMat);
  chestBody.castShadow = true;
  const chestBandL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.72), ironMat);
  chestBandL.position.set(-0.34, 0.04, 0);
  const chestBandR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.72), ironMat);
  chestBandR.position.set(0.34, 0.04, 0);
  carriedDoubleChest.add(chestBody, chestBandL, chestBandR);

  // Center sub-zone: Mason Crater Repair + fresh Cobble Road strip
  const craterRim = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 1.9), dirtMat);
  craterRim.position.set(0, 0.2, 0.85);
  const cobbleStep1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.34, 0.65), cobbleMat);
  cobbleStep1.position.set(-0.48, 0.31, 0.95);
  cobbleStep1.castShadow = true;
  const cobbleStep2 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.24, 0.65), stoneMat);
  cobbleStep2.position.set(0.38, 0.26, 0.68);
  cobbleStep2.castShadow = true;
  const roadStrip = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.85), stoneMat);
  roadStrip.position.set(0, 0.2, -1.2);
  group.add(craterRim, cobbleStep1, cobbleStep2, roadStrip);

  // Right sub-zone: Village Leveler terraced earth pad + wooden corner stakes
  const flatTier = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 2.2), grassMat);
  flatTier.position.set(2.45, 0.22, 0.2);
  flatTier.receiveShadow = true;
  const cutMound = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.44, 1.05), dirtMat);
  cutMound.position.set(2.9, 0.46, 0.8);
  cutMound.castShadow = true;
  const cutGrassCap = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 1.05), grassMat);
  cutGrassCap.position.set(2.9, 0.74, 0.8);
  group.add(flatTier, cutMound, cutGrassCap);

  for (const [sx, sz] of [[1.48, -0.82], [3.42, -0.82], [1.48, 1.25], [3.42, 1.25]]) {
    const stake = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.68, 0.1), darkOakMat);
    stake.position.set(sx, 0.48, sz);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.14), goldMat);
    tip.position.set(sx, 0.82, sz);
    group.add(stake, tip);
  }

  return { group, carriedDoubleChest };
}

/**
 * 8. Extra Workforce Guild Stations (Ballista Anvil, Brick Oven, Map Stand, Tackle Bench) + Guild Terrace.
 */
export function buildExtraWorkforceStalls(makeWfTex: (id: string) => THREE.Texture): THREE.Group {
  const grp = new THREE.Group();
  const cobbleMat = makeMcMat(mcCobbleTex(471), { roughness: 0.92 });
  const stoneMat = makeMcMat(mcStoneBrickTex(473), { roughness: 0.9 });
  const darkOakMat = makeMcMat(mcDarkOakTex(475), { roughness: 0.88 });
  const brassMat = makeMcMat(mcBrassTex(477), { roughness: 0.3, metalness: 0.78 });
  const creamMat = makeMcMat(mcWoolTex(479), { roughness: 0.9 });

  const pad = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.12, 2.2), cobbleMat);
  pad.position.set(0, 0.06, 0);
  pad.receiveShadow = true;
  const inner = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.08, 1.8), stoneMat);
  inner.position.set(0, 0.16, 0);
  inner.receiveShadow = true;
  grp.add(pad, inner);

  const stations: Array<{ x: number; z: number; topId: string; sideId: string; accentColor: number }> = [
    { x: -0.92, z: -0.4, topId: 'ws_ballista_anvil_top', sideId: 'ws_ballista_anvil_side', accentColor: 0x94a3b8 },
    { x: 0.0, z: -0.4, topId: 'ws_brick_oven_top', sideId: 'ws_brick_oven_side', accentColor: 0xf97316 },
    { x: 0.92, z: -0.4, topId: 'ws_map_stand_top', sideId: 'ws_map_stand_side', accentColor: 0x38bdf8 },
    { x: 0.0, z: 0.45, topId: 'ws_tackle_bench_top', sideId: 'ws_tackle_bench_side', accentColor: 0x22c55e },
  ];

  for (const st of stations) {
    const sg = new THREE.Group();
    sg.position.set(st.x, 0.2, st.z);
    const sideM = makeMcMat(makeWfTex(st.sideId), { roughness: 0.84 });
    const topM = makeMcMat(makeWfTex(st.topId), { roughness: 0.72 });
    const cube = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.6, 0.64),
      [sideM, sideM, topM, darkOakMat, sideM, sideM],
    );
    cube.position.y = 0.3;
    cube.castShadow = true;
    cube.receiveShadow = true;

    const badge = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.12, 0.24),
      new THREE.MeshStandardMaterial({ color: st.accentColor, roughness: 0.35, metalness: 0.3 }),
    );
    badge.position.set(0, 0.66, 0);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.22), creamMat);
    rim.position.set(0.14, 0.62, 0.14);
    const rivet = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.08), brassMat);
    rivet.position.set(-0.22, 0.62, -0.22);

    sg.add(cube, badge, rim, rivet);
    grp.add(sg);
  }

  return grp;
}

/**
 * 9. Stone Arch Brook Extension & Floating Wooden Skiff on the East Meadow.
 */
export function buildEastCanalAndSkiff(darkMode: boolean): {
  group: THREE.Group;
  skiff: THREE.Group;
} {
  const group = new THREE.Group();
  const cobbleMat = makeMcMat(mcCobbleTex(481, 2, 1), { roughness: 0.92 });
  const oakMat = makeMcMat(mcOakPlankTex(483), { roughness: 0.86 });
  const waterMat = makeMcMat(mcWaterTex(485, 4, 2), {
    roughness: 0.18,
    metalness: 0.08,
    transparent: true,
    opacity: darkMode ? 0.84 : 0.9,
  });

  const canalWater = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 7.6), waterMat);
  canalWater.position.set(0, 0.04, 0);
  const westBank = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 7.8), cobbleMat);
  westBank.position.set(-1.38, 0.08, 0);
  const eastBank = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 7.8), cobbleMat);
  eastBank.position.set(1.38, 0.08, 0);

  // Small stone & oak footbridge crossing the canal
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.16, 1.35), oakMat);
  bridge.position.set(0, 0.24, -1.35);
  bridge.castShadow = true;

  const skiff = new THREE.Group();
  skiff.position.set(0.12, 0.12, 1.55);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.22, 1.4), oakMat);
  hull.castShadow = true;
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.34, 0.45), cobbleMat);
  crate.position.set(0, 0.24, -0.15);
  skiff.add(hull, crate);

  group.add(canalWater, westBank, eastBank, bridge, skiff);
  return { group, skiff };
}

/**
 * 10. Mosaic Water Fountain & Lilypad Basin (flanked by Twin Market Stalls on South Plaza).
 */
export function buildMosaicFountain(darkMode: boolean): {
  group: THREE.Group;
  lanternMat: THREE.MeshStandardMaterial;
  dropletRing: THREE.Group;
} {
  const group = new THREE.Group();
  const cobbleMat = makeMcMat(mcCobbleTex(501, 2, 2), { roughness: 0.92 });
  const stoneMat = makeMcMat(mcStoneBrickTex(503, 2, 2), { roughness: 0.88 });
  const brassMat = makeMcMat(mcBrassTex(505), { metalness: 0.72, roughness: 0.28 });
  const waterMat = makeMcMat(mcWaterTex(507, 2, 2), {
    roughness: 0.16,
    metalness: 0.1,
    transparent: true,
    opacity: darkMode ? 0.85 : 0.9,
  });
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x3b8c32, roughness: 0.8 });
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.65 });

  // Outer carved rim + inner shimmering water pool
  const outerRim = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.34, 3.3), stoneMat);
  outerRim.position.y = 0.17;
  outerRim.castShadow = true;
  outerRim.receiveShadow = true;

  const poolWater = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.28, 2.65), waterMat);
  poolWater.position.y = 0.24;

  // Central carved spire & upper splash basin
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.35, 0.74), cobbleMat);
  pillar.position.y = 0.78;
  pillar.castShadow = true;

  const basin = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.18, 1.36), stoneMat);
  basin.position.y = 1.44;
  basin.castShadow = true;

  const basinWater = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.1, 1.06), waterMat);
  basinWater.position.y = 1.54;

  const finial = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.42), brassMat);
  finial.position.y = 1.78;

  const lantern = createLanternHead(darkMode, 0.86);
  lantern.group.position.set(0, 2.08, 0);

  // Lilypads + lotus blossom floating in pool
  for (const [lx, lz, hasLotus] of [
    [-0.86, 0.84, true],
    [0.88, -0.78, false],
    [-0.78, -0.86, false],
  ] as Array<[number, number, boolean]>) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), lilyMat);
    pad.position.set(lx, 0.4, lz);
    group.add(pad);
    if (hasLotus) {
      const lotus = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.2), lotusMat);
      lotus.position.set(lx, 0.48, lz);
      group.add(lotus);
    }
  }

  // Animated water splash droplets falling around the spire
  const dropletRing = new THREE.Group();
  dropletRing.position.y = 1.15;
  for (const [dx, dz] of [
    [0.64, 0],
    [-0.64, 0],
    [0, 0.64],
    [0, -0.64],
  ]) {
    const drop = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.26, 0.12), waterMat);
    drop.position.set(dx, 0, dz);
    dropletRing.add(drop);
  }

  group.add(outerRim, poolWater, pillar, basin, basinWater, finial, lantern.group, dropletRing);
  return { group, lanternMat: lantern.glassMat, dropletRing };
}

/**
 * 11. Harvest Pumpkin Patch, Hay Bales & Oak Farm Cart (Northwest Meadow Corner).
 */
export function buildPumpkinPatchAndCart(): THREE.Group {
  const group = new THREE.Group();
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.96 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x3f7a2d, roughness: 0.88 });
  const pumpkinMat = new THREE.MeshStandardMaterial({ color: 0xe66f19, roughness: 0.72 });
  const melonMat = new THREE.MeshStandardMaterial({ color: 0x6ca832, roughness: 0.76 });
  const hayMat = makeMcMat(mcFabricTex('#d9b23b', '#b88c21', '#edd064', 515), { roughness: 0.92 });
  const oakMat = makeMcMat(mcOakPlankTex(517), { roughness: 0.86 });
  const darkOakMat = makeMcMat(mcDarkOakTex(519), { roughness: 0.9 });

  // Farmland strips
  for (const fz of [-0.95, 0.85]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 1.35), soilMat);
    strip.position.set(0, 0.06, fz);
    strip.receiveShadow = true;
    group.add(strip);
  }

  // Pumpkins & melons with stems
  const crops: Array<[number, number, number, boolean]> = [
    [-1.45, -1.0, 0.68, false],
    [-0.35, -0.92, 0.56, false],
    [0.85, -1.02, 0.64, true],
    [-1.25, 0.85, 0.62, true],
    [-0.1, 0.9, 0.72, false],
  ];
  for (const [cx, cz, sz, isMelon] of crops) {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(sz, sz * 0.9, sz),
      isMelon ? melonMat : pumpkinMat,
    );
    body.position.set(cx, 0.12 + sz * 0.45, cz);
    body.castShadow = true;
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.14), stemMat);
    stem.position.set(cx, 0.12 + sz * 0.9 + 0.06, cz);
    group.add(body, stem);
  }

  // Stacked hay bales + wooden farm cart on east side
  const hay1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.95), hayMat);
  hay1.position.set(1.75, 0.425, -0.95);
  hay1.castShadow = true;
  const hay2 = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.8, 0.88), hayMat);
  hay2.position.set(1.75, 1.24, -0.95);
  hay2.castShadow = true;
  group.add(hay1, hay2);

  // Wooden cart with wheels & cargo pumpkin
  const cart = new THREE.Group();
  cart.position.set(1.45, 0, 1.05);
  cart.rotation.y = -0.26;
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.18, 1.05), oakMat);
  bed.position.y = 0.42;
  bed.castShadow = true;
  const railBack = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.36, 0.12), darkOakMat);
  railBack.position.set(0, 0.68, -0.46);
  const railFront = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.36, 0.12), darkOakMat);
  railFront.position.set(0, 0.68, 0.46);
  const handleL = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.1), darkOakMat);
  handleL.position.set(-1.05, 0.42, -0.32);
  const handleR = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.1), darkOakMat);
  handleR.position.set(-1.05, 0.42, 0.32);
  for (const [wx, wz] of [
    [-0.5, -0.58],
    [0.5, -0.58],
    [-0.5, 0.58],
    [0.5, 0.58],
  ]) {
    const wheel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.12), darkOakMat);
    wheel.position.set(wx, 0.28, wz);
    wheel.castShadow = true;
    cart.add(wheel);
  }
  const cartLoad = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.58), pumpkinMat);
  cartLoad.position.set(0.15, 0.76, 0);
  cartLoad.castShadow = true;
  cart.add(bed, railBack, railFront, handleL, handleR, cartLoad);
  group.add(cart);

  return group;
}

/**
 * 12. Meadow Honey Apiary, Flower Beds & Lantern Shrine (Northeast Meadow Corner).
 */
export function buildBeeApiaryShrine(darkMode: boolean): {
  group: THREE.Group;
  lanternMat: THREE.MeshStandardMaterial;
  bees: THREE.Group[];
} {
  const group = new THREE.Group();
  const cobbleMat = makeMcMat(mcCobbleTex(521), { roughness: 0.92 });
  const oakMat = makeMcMat(mcOakPlankTex(523), { roughness: 0.86 });
  const darkOakMat = makeMcMat(mcDarkOakTex(525), { roughness: 0.9 });
  const hiveMat = makeMcMat(mcFabricTex('#e0a63a', '#b67b1f', '#f4c65c', 527), { roughness: 0.76 });
  const honeyStripMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x5c8d36, roughness: 0.94 });
  const flowerMats = [
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.7 }),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 }),
    new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.7 }),
  ];

  // Cobble courtyard strip + timber garden trellis
  const cobblePad = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 3.6), cobbleMat);
  cobblePad.position.y = 0.06;
  cobblePad.receiveShadow = true;
  group.add(cobblePad);

  // Flower bed borders
  const flowerBed = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.18, 1.05), grassMat);
  flowerBed.position.set(0, 0.16, 1.05);
  group.add(flowerBed);
  for (let i = 0; i < 6; i++) {
    const blossom = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.24, 0.28),
      flowerMats[i % flowerMats.length],
    );
    blossom.position.set(-1.35 + i * 0.54, 0.36, 1.05 + (i % 2 === 0 ? 0.12 : -0.14));
    group.add(blossom);
  }

  // Twin golden beehives under oak overhang
  for (const hx of [-1.05, 1.05]) {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 0.76), darkOakMat);
    stand.position.set(hx, 0.32, -0.75);
    const hive = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.78), hiveMat);
    hive.position.set(hx, 0.92, -0.75);
    hive.castShadow = true;
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.1), honeyStripMat);
    slot.position.set(hx, 0.88, -0.35);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.92), oakMat);
    roof.position.set(hx, 1.38, -0.75);
    roof.castShadow = true;
    group.add(stand, hive, slot, roof);
  }

  // Center lantern shrine pillar
  const shrineBase = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.56, 0.78), cobbleMat);
  shrineBase.position.set(0, 0.38, -0.75);
  const shrinePost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.35, 0.24), darkOakMat);
  shrinePost.position.set(0, 1.32, -0.75);
  const lantern = createLanternHead(darkMode, 0.92);
  lantern.group.position.set(0, 2.02, -0.75);
  group.add(shrineBase, shrinePost, lantern.group);

  // Two cute voxel bees hovering over the flower garden
  const bees: THREE.Group[] = [];
  const beeYellowMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.55 });
  const beeDarkMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.65 });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.72,
    roughness: 0.2,
  });

  for (const [bx, by, bz] of [
    [-0.7, 1.45, 0.55],
    [0.85, 1.58, 0.35],
  ]) {
    const bee = new THREE.Group();
    bee.position.set(bx, by, bz);
    const bBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.42), beeYellowMat);
    const bStripe = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.29, 0.14), beeDarkMat);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.22), wingMat);
    wingL.position.set(-0.22, 0.16, 0);
    const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.22), wingMat);
    wingR.position.set(0.22, 0.16, 0);
    bee.add(bBody, bStripe, wingL, wingR);
    group.add(bee);
    bees.push(bee);
  }

  return { group, lanternMat: lantern.glassMat, bees };
}
