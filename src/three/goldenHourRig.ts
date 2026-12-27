import * as THREE from 'three';
import {
  makeMcCanvasTex,
  makeMcMat,
  mcDarkOakTex,
  mcIronTex,
  mcLanternCageTex,
  mcLanternEmissiveTex,
} from './mcPixelTextures';

export interface GoldenHourPalette {
  skyHex: number;
  fogHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  keyHex: number;
  keyIntensity: number;
  rimHex: number;
  rimIntensity: number;
  exposure: number;
  envIntensity: number;
  pedestalTopHex: number;
  pedestalSideHex: number;
  gridPrimaryHex: number;
  gridSecondaryHex: number;
  sunHex: number;
  sunOpacity: number;
  lanternEmissiveHex: number;
  lanternIntensity: number;
}

export const GOLDEN_MORNING_PALETTE: GoldenHourPalette = {
  skyHex: 0xefe3cb,
  fogHex: 0xeedfc4,
  hemiSkyHex: 0xfff0d4,
  hemiGroundHex: 0x6b6a46,
  hemiIntensity: 0.78,
  keyHex: 0xffd79a,
  keyIntensity: 1.55,
  rimHex: 0x99c6ee,
  rimIntensity: 0.5,
  exposure: 0.96,
  envIntensity: 0.34,
  pedestalTopHex: 0xc9be9f,
  pedestalSideHex: 0x7b7161,
  gridPrimaryHex: 0xb09f80,
  gridSecondaryHex: 0xc7ba9d,
  sunHex: 0xffe49e,
  sunOpacity: 0.92,
  lanternEmissiveHex: 0xf4a63a,
  lanternIntensity: 0.55,
};

export const LANTERN_DUSK_PALETTE: GoldenHourPalette = {
  skyHex: 0x1b1a29,
  fogHex: 0x1f1c2e,
  hemiSkyHex: 0x5c6998,
  hemiGroundHex: 0x3b2d22,
  hemiIntensity: 0.65,
  keyHex: 0xffb36b,
  keyIntensity: 1.15,
  rimHex: 0x6c88c4,
  rimIntensity: 0.55,
  exposure: 0.95,
  envIntensity: 0.28,
  pedestalTopHex: 0x2c2934,
  pedestalSideHex: 0x1f1d26,
  gridPrimaryHex: 0x433d50,
  gridSecondaryHex: 0x2d2938,
  sunHex: 0xe8d9b5,
  sunOpacity: 0.78,
  lanternEmissiveHex: 0xffb23f,
  lanternIntensity: 1.35,
};

export function getGoldenHourPalette(darkMode: boolean): GoldenHourPalette {
  return darkMode ? LANTERN_DUSK_PALETTE : GOLDEN_MORNING_PALETTE;
}

export function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface GoldenHourLightRefs {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  hemi: THREE.HemisphereLight;
  keyLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  sunDisc?: THREE.Mesh;
  lanternMats?: THREE.MeshStandardMaterial[];
  fogNear: number;
  fogFar: number;
}

export function createGoldenHourLighting(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  options: {
    darkMode: boolean;
    isSoftwareGl: boolean;
    shadowBounds?: number;
    keyPosition?: [number, number, number];
    rimPosition?: [number, number, number];
    fogNear?: number;
    fogFar?: number;
  },
): GoldenHourLightRefs {
  const {
    darkMode,
    isSoftwareGl,
    shadowBounds = 45,
    keyPosition = [42, 54, 48],
    rimPosition = [-42, 26, -38],
    fogNear = 110,
    fogFar = 260,
  } = options;

  const p = getGoldenHourPalette(darkMode);
  scene.background = new THREE.Color(p.skyHex);
  scene.fog = new THREE.Fog(p.fogHex, fogNear, fogFar);
  scene.environmentIntensity = p.envIntensity;
  renderer.toneMappingExposure = p.exposure;

  const hemi = new THREE.HemisphereLight(p.hemiSkyHex, p.hemiGroundHex, p.hemiIntensity);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(p.keyHex, p.keyIntensity);
  keyLight.position.set(...keyPosition);
  keyLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -shadowBounds;
    keyLight.shadow.camera.right = shadowBounds;
    keyLight.shadow.camera.top = shadowBounds;
    keyLight.shadow.camera.bottom = -shadowBounds;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(p.rimHex, p.rimIntensity);
  rimLight.position.set(...rimPosition);
  scene.add(rimLight);

  return { scene, renderer, hemi, keyLight, rimLight, fogNear, fogFar };
}

export function applyGoldenHourMood(refs: GoldenHourLightRefs, darkMode: boolean): void {
  const p = getGoldenHourPalette(darkMode);
  refs.scene.background = new THREE.Color(p.skyHex);
  refs.scene.fog = new THREE.Fog(p.fogHex, refs.fogNear, refs.fogFar);
  refs.scene.environmentIntensity = p.envIntensity;
  refs.renderer.toneMappingExposure = p.exposure;
  refs.hemi.color.setHex(p.hemiSkyHex);
  refs.hemi.groundColor.setHex(p.hemiGroundHex);
  refs.hemi.intensity = p.hemiIntensity;
  refs.keyLight.color.setHex(p.keyHex);
  refs.keyLight.intensity = p.keyIntensity;
  refs.rimLight.color.setHex(p.rimHex);
  refs.rimLight.intensity = p.rimIntensity;

  if (refs.sunDisc) {
    const mat = refs.sunDisc.material as THREE.MeshBasicMaterial;
    mat.color.setHex(p.sunHex);
    mat.opacity = p.sunOpacity;
  }
  if (refs.lanternMats) {
    refs.lanternMats.forEach((m) => {
      m.emissive.setHex(p.lanternEmissiveHex);
      m.emissiveIntensity = p.lanternIntensity;
    });
  }
}

export function createRadialContactShadowTexture(opacity = 0.34): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
  grad.addColorStop(0, `rgba(28, 22, 14, ${opacity})`);
  grad.addColorStop(1, 'rgba(28, 22, 14, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAfterDrawPacer(
  renderer: THREE.WebGLRenderer,
  isDisposed: () => boolean,
  onTimer: (id: number) => void,
  delayMs = 80,
): (cb: () => void) => void {
  return (cb: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (isDisposed()) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        onTimer(window.setTimeout(poll, 5));
      } else {
        if (sync) gl.deleteSync(sync);
        onTimer(window.setTimeout(cb, delayMs));
      }
    };
    onTimer(window.setTimeout(poll, 5));
  };
}

/**
 * Creates a crisp voxel-styled sky dome texture so every golden-hour scene feels warm and atmospheric.
 */
export function createSkyGradientTexture(darkMode: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  if (darkMode) {
    grad.addColorStop(0.0, '#111220');
    grad.addColorStop(0.45, '#1d1b30');
    grad.addColorStop(0.75, '#3b2c3d');
    grad.addColorStop(1.0, '#231c26');
  } else {
    grad.addColorStop(0.0, '#78aad4');
    grad.addColorStop(0.42, '#c8d9df');
    grad.addColorStop(0.72, '#f5d9aa');
    grad.addColorStop(1.0, '#edd8b7');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a warm stone & moss voxel pedestal for inspector viewers.
 */
export function createWarmStonePedestal(options: {
  topRadius: number;
  bottomRadius: number;
  height: number;
  darkMode: boolean;
}): {
  group: THREE.Group;
  topMat: THREE.MeshStandardMaterial;
  sideMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  dispose: () => void;
} {
  const { topRadius, bottomRadius, height, darkMode } = options;
  const p = getGoldenHourPalette(darkMode);
  const group = new THREE.Group();

  const sideGeo = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 32);
  const sideMat = new THREE.MeshStandardMaterial({
    color: p.pedestalSideHex,
    roughness: 0.92,
    metalness: 0.03,
  });
  const side = new THREE.Mesh(sideGeo, sideMat);
  side.position.y = -height / 2 - 0.15;
  side.receiveShadow = true;
  group.add(side);

  const topGeo = new THREE.CylinderGeometry(topRadius * 0.98, topRadius, 0.35, 32);
  const topMat = new THREE.MeshStandardMaterial({
    color: p.pedestalTopHex,
    roughness: 0.88,
    metalness: 0.02,
  });
  const top = new THREE.Mesh(topGeo, topMat);
  top.position.y = -0.175;
  top.receiveShadow = true;
  group.add(top);

  const trimGeo = new THREE.TorusGeometry(topRadius * 0.99, 0.22, 8, 48).rotateX(Math.PI / 2);
  const trimMat = new THREE.MeshStandardMaterial({
    color: darkMode ? 0x6b5332 : 0xb88f4c,
    roughness: 0.45,
    metalness: 0.45,
  });
  const trim = new THREE.Mesh(trimGeo, trimMat);
  trim.position.y = -0.05;
  group.add(trim);

  return {
    group,
    topMat,
    sideMat,
    trimMat,
    dispose: () => {
      sideGeo.dispose();
      sideMat.dispose();
      topGeo.dispose();
      topMat.dispose();
      trimGeo.dispose();
      trimMat.dispose();
    },
  };
}

/**
 * Builds a blocky Minecraft-style hanging/standing brass lantern with warm glowing core.
 */
export function createVoxelLantern(
  darkMode: boolean,
  scale = 1,
): { group: THREE.Group; glassMat: THREE.MeshStandardMaterial } {
  const p = getGoldenHourPalette(darkMode);
  const group = new THREE.Group();

  const ironMat = makeMcMat(mcIronTex(211), { roughness: 0.45, metalness: 0.65 });
  const darkOakMat = makeMcMat(mcDarkOakTex(213), { roughness: 0.9 });
  const cageTex = mcLanternCageTex(215);
  const glowMask = mcLanternEmissiveTex();
  const glassMat = makeMcMat(cageTex, {
    roughness: 0.25,
    metalness: 0.05,
    emissive: p.lanternEmissiveHex,
    emissiveIntensity: p.lanternIntensity,
    emissiveMap: glowMask,
  });

  const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.4, 0.22), darkOakMat);
  post.position.y = 1.2;
  post.castShadow = true;

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.18, 0.18), darkOakMat);
  arm.position.set(0.32, 2.35, 0);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.46), ironMat);
  cap.position.set(0.62, 2.16, 0);
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.34), glassMat);
  core.position.set(0.62, 1.92, 0);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.44), ironMat);
  base.position.set(0.62, 1.7, 0);

  group.add(post, arm, cap, core, base);
  group.scale.setScalar(scale);
  return { group, glassMat };
}

/**
 * Builds just the iron-caged glowing lantern head (no vertical wooden post),
 * pivoted at its bottom center so it sits flush on rooftops, keeps, or banner caps.
 */
export function createLanternHead(
  darkMode: boolean,
  scale = 1,
): { group: THREE.Group; glassMat: THREE.MeshStandardMaterial } {
  const p = getGoldenHourPalette(darkMode);
  const group = new THREE.Group();

  const ironMat = makeMcMat(mcIronTex(211), { roughness: 0.42, metalness: 0.7 });
  const cageTex = mcLanternCageTex(215);
  const glowMask = mcLanternEmissiveTex();
  const glassMat = makeMcMat(cageTex, {
    roughness: 0.25,
    metalness: 0.05,
    emissive: p.lanternEmissiveHex,
    emissiveIntensity: p.lanternIntensity,
    emissiveMap: glowMask,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.42), ironMat);
  base.position.y = 0.04;
  base.castShadow = true;

  const core = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.32), glassMat);
  core.position.y = 0.25;

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.44), ironMat);
  cap.position.y = 0.47;
  cap.castShadow = true;

  const topKnob = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.18), ironMat);
  topKnob.position.y = 0.56;

  group.add(base, core, cap, topKnob);
  group.scale.setScalar(scale);
  return { group, glassMat };
}

/**
 * Builds a blocky Minecraft poppy flower with green stem and crimson blossom.
 */
export function createVoxelPoppy(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const stemTex = makeMcCanvasTex((px, rand) => {
    for (let y = 0; y < 16; y++) px(0, y, rand() > 0.5 ? '#3d7829' : '#4e8f35', 16, 1);
  }, 221);
  const petalTex = makeMcCanvasTex((px, rand) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) px(x, y, rand() > 0.5 ? '#d93838' : '#bf2a2a');
    }
    px(2, 2, '#f26161', 5, 4);
  }, 223);
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.12), makeMcMat(stemTex, { roughness: 0.9 }));
  stem.position.y = 0.23;
  const petal = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.3), makeMcMat(petalTex, { roughness: 0.72 }));
  petal.position.y = 0.5;
  const core = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.24, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x241010, roughness: 0.85 }),
  );
  core.position.y = 0.52;
  g.add(stem, petal, core);
  g.scale.setScalar(scale);
  return g;
}

/**
 * Builds a blocky Minecraft dandelion flower.
 */
export function createVoxelDandelion(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const stemTex = makeMcCanvasTex((px, rand) => {
    for (let y = 0; y < 16; y++) px(0, y, rand() > 0.5 ? '#437d2d' : '#56963c', 16, 1);
  }, 227);
  const petalTex = makeMcCanvasTex((px, rand) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) px(x, y, rand() > 0.5 ? '#f5cb36' : '#e0b024');
    }
    px(3, 3, '#fff099', 6, 4);
  }, 229);
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.38, 0.1), makeMcMat(stemTex, { roughness: 0.9 }));
  stem.position.y = 0.19;
  const petal = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.26), makeMcMat(petalTex, { roughness: 0.72 }));
  petal.position.y = 0.42;
  g.add(stem, petal);
  g.scale.setScalar(scale);
  return g;
}
