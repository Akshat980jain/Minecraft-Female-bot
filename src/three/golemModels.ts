import * as THREE from 'three';
import { createMinecraftBox, type ArticulatedModel } from './minecraftModels';

function makeGolemMat(
  texture: THREE.Texture,
  transparent = false,
  doubleSide = false,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.88,
    metalness: 0.04,
    envMapIntensity: 0.16,
    transparent,
    alphaTest: transparent ? 0.15 : 0.0,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  });
}

/**
 * Adds a crisp, subtle 3D flower crown wreath wrapping the forehead of the
 * female iron golem so her signature silhouette reads prominently from every angle.
 */
function addFlowerCrownAccent(head: THREE.Group): void {
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b8f38, roughness: 0.85, metalness: 0.0 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xff6b94, roughness: 0.72, metalness: 0.0 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xffd84a, roughness: 0.72, metalness: 0.0 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff1f4, roughness: 0.75, metalness: 0.0 });

  const crown = new THREE.Group();
  crown.position.set(0, 9.7, 0);

  // Subtle vine band wrapping front, sides, and back of 8×10×8 head
  const bandFront = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.9, 0.65), leafMat);
  bandFront.position.set(0, 0, 4.1);
  const bandBack = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.9, 0.65), leafMat);
  bandBack.position.set(0, 0, -4.1);
  const bandLeft = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.9, 8.5), leafMat);
  bandLeft.position.set(4.1, 0, 0);
  const bandRight = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.9, 8.5), leafMat);
  bandRight.position.set(-4.1, 0, 0);
  crown.add(bandFront, bandBack, bandLeft, bandRight);

  const blossoms: Array<[number, number, number, THREE.Material]> = [
    [-3.1, 0.65, 4.15, pinkMat],
    [-1.1, 0.8, 4.2, yellowMat],
    [1.1, 0.85, 4.2, pinkMat],
    [3.1, 0.65, 4.15, yellowMat],
    [0.0, 0.45, 4.35, creamMat],
    [4.15, 0.55, 1.8, pinkMat],
    [-4.15, 0.55, 1.8, yellowMat],
    [2.1, 0.6, -4.15, pinkMat],
    [-2.1, 0.6, -4.15, yellowMat],
  ];
  const flowerGeo = new THREE.BoxGeometry(1.35, 1.25, 0.9);
  for (const [fx, fy, fz, fmat] of blossoms) {
    const f = new THREE.Mesh(flowerGeo, fmat);
    f.position.set(fx, fy, fz);
    crown.add(f);
  }

  head.add(crown);
}

/**
 * Exact Vanilla Minecraft Iron Golem model (128×128 UV layout).
 * Used identically for Male, converted Female, and converted Baby golems
 * so Studio 3D previews match in-game rendering 1:1.
 * Feet sit flush at y = 0.
 */
export function buildIronGolemModel(
  texture: THREE.Texture,
  options?: {
    isFemale?: boolean;
    isBaby?: boolean;
    elderTint?: boolean;
    sizeScale?: number;
    metalness?: number;
    roughness?: number;
    emissiveHex?: number;
    emissiveIntensity?: number;
  },
): ArticulatedModel {
  const group = new THREE.Group();
  const mat = makeGolemMat(texture, false);
  mat.name = 'golemBodyMaterial';
  if (options?.metalness !== undefined) mat.metalness = options.metalness;
  if (options?.roughness !== undefined) mat.roughness = options.roughness;
  if (options?.emissiveHex !== undefined) mat.emissive.setHex(options.emissiveHex);
  if (options?.emissiveIntensity !== undefined) mat.emissiveIntensity = options.emissiveIntensity;
  if (options?.elderTint) {
    mat.color.setHex(0xd6d3c9);
  }

  // Right Leg (-X): 6×16×5 at UV (37, 0) -> y = 0..16
  const rightLeg = new THREE.Mesh(
    createMinecraftBox(6, 16, 5, 37, 0, 128, 128),
    mat,
  );
  rightLeg.position.set(-4.5, 8, 0);
  rightLeg.castShadow = true;
  rightLeg.receiveShadow = true;
  group.add(rightLeg);

  // Left Leg (+X): 6×16×5 at UV (60, 0) -> y = 0..16
  const leftLeg = new THREE.Mesh(
    createMinecraftBox(6, 16, 5, 60, 0, 128, 128),
    mat,
  );
  leftLeg.position.set(4.5, 8, 0);
  leftLeg.castShadow = true;
  leftLeg.receiveShadow = true;
  group.add(leftLeg);

  // Lower Torso / Waist: 9×5×6 at UV (0, 70) -> y = 16..21
  const waist = new THREE.Mesh(
    createMinecraftBox(9, 5, 6, 0, 70, 128, 128, 0.5),
    mat,
  );
  waist.position.set(0, 18.5, 0);
  waist.castShadow = true;
  waist.receiveShadow = true;
  group.add(waist);

  // Upper Torso / Chest: 18×12×11 at UV (0, 40) -> y = 21..33
  const chest = new THREE.Mesh(
    createMinecraftBox(18, 12, 11, 0, 40, 128, 128),
    mat,
  );
  chest.position.set(0, 27, 0);
  chest.castShadow = true;
  chest.receiveShadow = true;
  group.add(chest);

  // Right Arm (-X): 4×30×6 at UV (60, 21) -> hanging from shoulder y=33 to y=3
  const rightArm = new THREE.Mesh(
    createMinecraftBox(4, 30, 6, 60, 21, 128, 128),
    mat,
  );
  rightArm.position.set(-11, 18, 0);
  rightArm.rotation.x = -0.06;
  rightArm.castShadow = true;
  rightArm.receiveShadow = true;
  group.add(rightArm);

  // Left Arm (+X): 4×30×6 at UV (60, 58)
  const leftArm = new THREE.Mesh(
    createMinecraftBox(4, 30, 6, 60, 58, 128, 128),
    mat,
  );
  leftArm.position.set(11, 18, 0);
  leftArm.rotation.x = 0.04;
  leftArm.castShadow = true;
  leftArm.receiveShadow = true;
  group.add(leftArm);

  // Head group anchored at neck (y=33, slightly forward)
  const head = new THREE.Group();
  head.position.set(0, 33, 2);

  const headMesh = new THREE.Mesh(
    createMinecraftBox(8, 10, 8, 0, 0, 128, 128),
    mat,
  );
  headMesh.position.set(0, 5, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  head.add(headMesh);

  // Classic Golem Nose (2×4×2 at UV 24, 0)
  const nose = new THREE.Mesh(
    createMinecraftBox(2, 4, 2, 24, 0, 128, 128),
    mat,
  );
  nose.position.set(0, 1.4, 4.9);
  nose.castShadow = true;
  head.add(nose);

  const sizeScale = options?.sizeScale ?? 1.0;
  if (options?.isFemale) {
    addFlowerCrownAccent(head);
    // Subtle graceful feminine silhouette matching IronGolemRendererMixin scale()
    group.scale.set(0.9 * sizeScale, 0.94 * sizeScale, 0.9 * sizeScale);
  } else if (options?.isBaby) {
    group.scale.setScalar(0.55 * sizeScale);
  } else {
    group.scale.setScalar(sizeScale);
  }

  group.add(head);

  return {
    group,
    head,
    rightArm,
    leftArm,
    nametagAnchorY: (options?.isBaby ? 27 : options?.isFemale ? 45.5 : 47.5) * sizeScale,
  };
}

/**
 * Custom Baby Iron Golem model mapped pixel-accurately to the uploaded 64×64 sheet:
 * - Head: 8×8×8 at UV (0, 0)
 * - Right Arm: 4×12×4 at UV (0, 16)
 * - Body: 8×12×4 at UV (16, 16)
 * - Left Arm: 4×12×4 at UV (40, 16)
 * - Right Leg: 4×12×4 at UV (16, 48)
 * - Left Leg: 4×12×4 at UV (32, 48)
 */
export function buildBabyIronGolemModel(texture: THREE.Texture): ArticulatedModel {
  const group = new THREE.Group();
  const mat = makeGolemMat(texture, true);

  // Right Leg (-X): 4×12×4 at UV (16, 48) -> y = 0..12
  const rightLeg = new THREE.Mesh(
    createMinecraftBox(4, 12, 4, 16, 48, 64, 64),
    mat,
  );
  rightLeg.position.set(-2.2, 6, 0);
  rightLeg.castShadow = true;
  rightLeg.receiveShadow = true;
  group.add(rightLeg);

  // Left Leg (+X): 4×12×4 at UV (32, 48) -> y = 0..12
  const leftLeg = new THREE.Mesh(
    createMinecraftBox(4, 12, 4, 32, 48, 64, 64),
    mat,
  );
  leftLeg.position.set(2.2, 6, 0);
  leftLeg.castShadow = true;
  leftLeg.receiveShadow = true;
  group.add(leftLeg);

  // Body: 8×12×4 at UV (16, 16) -> y = 12..24
  const body = new THREE.Mesh(
    createMinecraftBox(8, 12, 4, 16, 16, 64, 64),
    mat,
  );
  body.position.set(0, 18, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Right Arm (-X): 4×12×4 at UV (0, 16)
  const rightArm = new THREE.Mesh(
    createMinecraftBox(4, 12, 4, 0, 16, 64, 64),
    mat,
  );
  rightArm.position.set(-6.1, 18, 0);
  rightArm.rotation.z = 0.08;
  rightArm.castShadow = true;
  rightArm.receiveShadow = true;
  group.add(rightArm);

  // Left Arm (+X): 4×12×4 at UV (40, 16)
  const leftArm = new THREE.Mesh(
    createMinecraftBox(4, 12, 4, 40, 16, 64, 64),
    mat,
  );
  leftArm.position.set(6.1, 18, 0);
  leftArm.rotation.z = -0.08;
  leftArm.castShadow = true;
  leftArm.receiveShadow = true;
  group.add(leftArm);

  // Head group anchored at neck y = 24
  const head = new THREE.Group();
  head.position.set(0, 24, 0);

  const headMesh = new THREE.Mesh(
    createMinecraftBox(8, 8, 8, 0, 0, 64, 64),
    mat,
  );
  headMesh.position.set(0, 4, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  head.add(headMesh);

  // Cute tiny baby nose sampled from the brown nose swatch at (43, 13)
  const noseMat = new THREE.MeshStandardMaterial({
    color: 0x7c6a58,
    roughness: 0.9,
    metalness: 0.0,
  });
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 1.4), noseMat);
  nose.position.set(0, 1.4, 4.4);
  head.add(nose);

  group.add(head);

  // Scale to authentic baby-to-adult Iron Golem height ratio (~0.66×)
  group.scale.setScalar(0.68);

  return {
    group,
    head,
    nametagAnchorY: 27,
  };
}
