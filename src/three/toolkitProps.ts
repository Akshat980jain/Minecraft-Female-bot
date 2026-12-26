import * as THREE from 'three';
import { renderToolkitTextureCanvas } from '../utils/toolkitTextures';

/** Deterministic PRNG for repeatable Minecraft-style 16×16 pixel textures. */
function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function finalizeCanvasTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.userData.disposeWithTree = true;
  tex.needsUpdate = true;
  return tex;
}

function makePixelTex(
  paint: (px: (x: number, y: number, col: string, w?: number, h?: number) => void, rand: () => number) => void,
  seed: number,
  size = 16,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const px = (x: number, y: number, col: string, w = 1, h = 1) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };
  paint(px, makeRng(seed));
  return finalizeCanvasTex(canvas, repeatX, repeatY);
}

function makeToolkitAssetTex(specId: string): THREE.CanvasTexture {
  return finalizeCanvasTex(renderToolkitTextureCanvas(specId));
}

function matTex(
  tex: THREE.CanvasTexture,
  roughness = 0.86,
  metalness = 0.05,
  emissive = 0x000000,
  emissiveIntensity = 0,
  emissiveMap?: THREE.CanvasTexture,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
    emissiveMap: emissiveMap ?? null,
    envMapIntensity: metalness > 0.3 ? 0.55 : 0.18,
  });
}

function addContactShadow(group: THREE.Group, width: number, depth: number, opacity = 0.28): void {
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0x151b18,
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  );
  shadow.position.y = 0.014;
  group.add(shadow);
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material | THREE.Material[],
  rx = 0,
  ry = 0,
  rz = 0,
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/* ─────────────────────────── Minecraft 16×16 Procedural Textures ─────────────────────────── */

function oakPlankTex(seed = 11): THREE.CanvasTexture {
  const pal = ['#9b703d', '#ab7f49', '#ba8f56', '#c69d64'];
  return makePixelTex((px, rand) => {
    for (let y = 0; y < 16; y++) {
      const seam = y % 4 === 3;
      const hi = y % 4 === 0;
      for (let x = 0; x < 16; x++) {
        if (seam) px(x, y, '#5c3d1e');
        else if (hi && rand() > 0.35) px(x, y, '#cfa76e');
        else px(x, y, pal[Math.floor(rand() * pal.length)]);
      }
    }
    // Vertical plank joints
    px(7, 0, '#5c3d1e', 1, 3);
    px(13, 4, '#5c3d1e', 1, 3);
    px(3, 8, '#5c3d1e', 1, 3);
    px(10, 12, '#5c3d1e', 1, 3);
    // Subtle dark bevel border
    px(0, 0, '#4f3318', 16, 1);
    px(0, 15, '#4f3318', 16, 1);
  }, seed);
}

function darkOakTex(seed = 23): THREE.CanvasTexture {
  const pal = ['#422a16', '#50341c', '#5e3d21', '#382312'];
  return makePixelTex((px, rand) => {
    for (let y = 0; y < 16; y++) {
      const seam = y % 4 === 3;
      for (let x = 0; x < 16; x++) {
        px(x, y, seam ? '#26170b' : pal[Math.floor(rand() * pal.length)]);
      }
    }
    px(0, 0, '#6e4928', 16, 1);
    px(0, 15, '#241509', 16, 1);
  }, seed);
}

function cobbleTex(seed = 37): THREE.CanvasTexture {
  return makePixelTex((px, rand) => {
    px(0, 0, '#4b5057', 16, 16);
    const stones: Array<[number, number, number, number]> = [
      [1, 1, 6, 4], [8, 1, 7, 4],
      [0, 6, 4, 4], [5, 6, 6, 4], [12, 6, 4, 4],
      [1, 11, 7, 4], [9, 11, 6, 4],
    ];
    const tones = ['#7c828a', '#8c929a', '#9ba2ab', '#6f757c'];
    for (const [sx, sy, sw, sh] of stones) {
      const base = tones[Math.floor(rand() * tones.length)];
      px(sx, sy, base, sw, sh);
      px(sx, sy, '#b2b8c0', sw - 1, 1);
      px(sx, sy + sh - 1, '#5d6269', sw, 1);
      if (rand() > 0.45) px(sx + 1, sy + 1, tones[Math.floor(rand() * tones.length)], Math.max(1, sw - 3), 1);
    }
  }, seed);
}

function stoneBrickTex(seed = 41): THREE.CanvasTexture {
  return makePixelTex((px, rand) => {
    px(0, 0, '#4d5259', 16, 16);
    const tones = ['#848b94', '#9198a1', '#777e87'];
    const rows: Array<[number, Array<[number, number]>]> = [
      [0, [[0, 7], [8, 8]]],
      [4, [[0, 4], [5, 7], [13, 3]]],
      [8, [[0, 7], [8, 8]]],
      [12, [[0, 3], [4, 8], [13, 3]]],
    ];
    for (const [ry, bricks] of rows) {
      for (const [bx, bw] of bricks) {
        const c = tones[Math.floor(rand() * tones.length)];
        px(bx, ry, c, bw, 3);
        px(bx, ry, '#aeb5bf', bw, 1);
        px(bx, ry + 2, '#686f78', bw, 1);
        if (rand() > 0.5) px(bx + 1, ry + 1, '#9ca4ad', Math.max(1, bw - 2), 1);
      }
    }
  }, seed);
}

function mossyBrickTex(seed = 53): THREE.CanvasTexture {
  return makePixelTex((px, rand) => {
    // Base stone bricks
    px(0, 0, '#3e4d3a', 16, 16);
    const tones = ['#7d858c', '#8b939a', '#707880'];
    const rows: Array<[number, Array<[number, number]>]> = [
      [0, [[0, 7], [8, 8]]],
      [4, [[0, 4], [5, 7], [13, 3]]],
      [8, [[0, 7], [8, 8]]],
      [12, [[0, 3], [4, 8], [13, 3]]],
    ];
    for (const [ry, bricks] of rows) {
      for (const [bx, bw] of bricks) {
        px(bx, ry, tones[Math.floor(rand() * tones.length)], bw, 3);
        px(bx, ry, '#a7afb8', bw, 1);
      }
    }
    // Rich creeping Minecraft moss clusters across seams and top
    const moss = ['#4a8230', '#5fa33e', '#78c24e', '#3a6924'];
    const blobs: Array<[number, number, number, number]> = [
      [0, 0, 16, 2], [0, 2, 7, 3], [11, 2, 5, 2],
      [2, 5, 5, 4], [9, 6, 4, 3], [0, 9, 4, 4],
      [6, 11, 5, 3], [12, 9, 4, 4],
    ];
    for (const [mx, my, mw, mh] of blobs) {
      for (let y = my; y < Math.min(16, my + mh); y++) {
        for (let x = mx; x < Math.min(16, mx + mw); x++) {
          if (rand() > 0.14) px(x, y, moss[Math.floor(rand() * moss.length)]);
        }
      }
    }
  }, seed);
}

function copperPlateTex(oxidized: boolean, seed = 67): THREE.CanvasTexture {
  const pal = oxidized
    ? ['#43947d', '#54b096', '#67c7ab', '#357865']
    : ['#b8673e', '#cf7a4d', '#e09165', '#9e532f'];
  const edge = oxidized ? '#2b5e50' : '#73381c';
  const hi = oxidized ? '#8be0c7' : '#f2b185';
  return makePixelTex((px, rand) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, pal[Math.floor(rand() * pal.length)]);
      }
    }
    px(0, 0, edge, 16, 1); px(0, 15, edge, 16, 1); px(0, 0, edge, 1, 16); px(15, 0, edge, 1, 16);
    px(1, 1, hi, 14, 1); px(1, 1, hi, 1, 14);
    // Cut-copper quadrant seam
    px(7, 1, edge, 1, 14);
    px(1, 7, edge, 14, 1);
    px(8, 2, hi, 6, 1);
    px(2, 8, hi, 5, 1);
    // Corner rivets
    for (const [rx, ry] of [[2, 2], [13, 2], [2, 13], [13, 13], [5, 5], [10, 10]]) {
      px(rx, ry, edge, 1, 1);
      px(rx, Math.max(1, ry - 1), hi, 1, 1);
    }
  }, seed);
}

function brassTex(seed = 71): THREE.CanvasTexture {
  return makePixelTex((px, rand) => {
    const pal = ['#c79224', '#dea835', '#ecc04d'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) px(x, y, pal[Math.floor(rand() * pal.length)]);
    }
    px(0, 0, '#78520e', 16, 1); px(0, 15, '#78520e', 16, 1);
    px(1, 1, '#fff09d', 14, 2);
    px(2, 13, '#966816', 12, 1);
  }, seed);
}

function ironTex(seed = 79): THREE.CanvasTexture {
  return makePixelTex((px, rand) => {
    const pal = ['#39414a', '#444e59', '#4f5a66', '#313840'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) px(x, y, pal[Math.floor(rand() * pal.length)]);
    }
    // Vertical brushed sheen & rivets
    px(4, 0, '#697785', 2, 16);
    px(11, 0, '#282e36', 2, 16);
    px(0, 0, '#242930', 16, 1); px(0, 15, '#242930', 16, 1);
    for (const ry of [2, 7, 13]) {
      px(2, ry, '#8896a6', 1, 1);
      px(13, ry, '#8896a6', 1, 1);
    }
  }, seed);
}

function lanternCageTex(seed = 83): THREE.CanvasTexture {
  return makePixelTex((px, rand) => {
    // Glowing warm amber lantern glass framed by crisp dark wrought-iron cross-bars
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const dx = Math.abs(x - 7.5);
        const dy = Math.abs(y - 7.5);
        const dist = Math.max(dx, dy);
        if (dist < 2.6) px(x, y, '#fff7be');
        else if (dist < 4.5) px(x, y, rand() > 0.35 ? '#ffd45e' : '#ffbf3b');
        else px(x, y, rand() > 0.4 ? '#ff9c24' : '#e67c14');
      }
    }
    // Wrought-iron outer frame & cross mullions
    const bar = '#282f38';
    px(0, 0, bar, 16, 2); px(0, 14, bar, 16, 2);
    px(0, 0, bar, 2, 16); px(14, 0, bar, 2, 16);
    px(7, 0, bar, 2, 16);
    px(0, 7, bar, 16, 1);
    // Subtle corner iron highlight dots
    px(1, 1, '#586473', 1, 1); px(14, 1, '#586473', 1, 1);
    px(1, 14, '#586473', 1, 1); px(14, 14, '#586473', 1, 1);
  }, seed);
}

function lanternEmissiveTex(): THREE.CanvasTexture {
  return makePixelTex((px) => {
    px(0, 0, '#000000', 16, 16);
    // Only the glass panes emit warm light; wrought-iron frame & crossbars stay pure black
    px(2, 2, '#ffd45e', 5, 5);
    px(9, 2, '#ffd45e', 5, 5);
    px(2, 8, '#ffbf3b', 5, 6);
    px(9, 8, '#ffbf3b', 5, 6);
    px(4, 4, '#fff7c4', 3, 3);
    px(9, 4, '#fff7c4', 3, 3);
  }, 85);
}

function crystalTex(seed = 89): THREE.CanvasTexture {
  return makePixelTex((px, rand) => {
    const pal = ['#29b8d4', '#48d6ed', '#6ee8f7', '#1d97b3'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) px(x, y, pal[Math.floor(rand() * pal.length)]);
    }
    px(0, 0, '#125c70', 16, 1); px(0, 15, '#125c70', 16, 1); px(0, 0, '#125c70', 1, 16); px(15, 0, '#125c70', 1, 16);
    px(2, 2, '#b8f8ff', 6, 4);
    px(3, 3, '#ffffff', 3, 2);
    px(10, 10, '#125c70', 3, 3);
  }, seed);
}

function leatherTex(dark = false, seed = 97): THREE.CanvasTexture {
  const pal = dark
    ? ['#4c2810', '#5c3215', '#6b3b19', '#40200b']
    : ['#73411c', '#854d23', '#96592b', '#633616'];
  const edge = dark ? '#2c1507' : '#3d200b';
  const stitch = dark ? '#b8834b' : '#e0b072';
  return makePixelTex((px, rand) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) px(x, y, pal[Math.floor(rand() * pal.length)]);
    }
    px(0, 0, edge, 16, 1); px(0, 15, edge, 16, 1); px(0, 0, edge, 1, 16); px(15, 0, edge, 1, 16);
    for (let i = 2; i < 14; i += 2) {
      px(i, 2, stitch, 1, 1);
      px(i, 13, stitch, 1, 1);
    }
  }, seed);
}

function logBarkTex(seed = 103): THREE.CanvasTexture {
  const pal = ['#543a20', '#634527', '#483019', '#70502f'];
  return makePixelTex((px, rand) => {
    for (let x = 0; x < 16; x++) {
      const furrow = x % 4 === 2;
      for (let y = 0; y < 16; y++) {
        px(x, y, furrow && rand() > 0.25 ? '#362312' : pal[Math.floor(rand() * pal.length)]);
      }
    }
  }, seed);
}

function logEndTex(seed = 107): THREE.CanvasTexture {
  return makePixelTex((px, rand) => {
    px(0, 0, '#4f361d', 16, 16);
    px(1, 1, '#9c7141', 14, 14);
    px(2, 2, '#c49860', 12, 12);
    px(4, 4, '#a67b48', 8, 8);
    px(5, 5, '#d1a871', 6, 6);
    px(7, 7, '#8c6233', 2, 2);
    // Subtle grain speckle
    for (let i = 0; i < 14; i++) {
      px(2 + Math.floor(rand() * 12), 2 + Math.floor(rand() * 12), '#80592e', 1, 1);
    }
  }, seed);
}

function steelBladeTex(serrated = false, seed = 109): THREE.CanvasTexture {
  return makePixelTex((px, rand) => {
    const pal = ['#adb8c4', '#c2ccd6', '#d6dfe8', '#99a5b3'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) px(x, y, pal[Math.floor(rand() * pal.length)]);
    }
    px(0, 0, '#5a6573', 16, 1);
    px(0, 2, '#f2f7fc', 16, 2);
    if (serrated) {
      for (let x = 0; x < 16; x += 3) {
        px(x, 12, '#3a424d', 2, 4);
        px(x + 1, 11, '#f5f9fc', 1, 3);
      }
    } else {
      px(0, 15, '#4c5661', 16, 1);
      for (let x = 2; x < 16; x += 3) px(x, 9, '#2b323b', 1, 5);
    }
  }, seed);
}

function bambooTex(seed = 113): THREE.CanvasTexture {
  return makePixelTex((px, rand) => {
    const pal = ['#b59843', '#caa94f', '#d9bc62'];
    for (let y = 0; y < 16; y++) {
      const node = y === 4 || y === 11;
      for (let x = 0; x < 16; x++) {
        px(x, y, node ? '#6e5c24' : pal[Math.floor(rand() * pal.length)]);
      }
    }
    px(2, 0, '#ede093', 2, 16);
  }, seed);
}

function mossTex(seed = 127): THREE.CanvasTexture {
  const pal = ['#457d2c', '#589639', '#6eb348', '#83c958', '#386923'];
  return makePixelTex((px, rand) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) px(x, y, pal[Math.floor(rand() * pal.length)]);
    }
    px(0, 0, '#2e541c', 16, 1); px(0, 15, '#2e541c', 16, 1);
  }, seed);
}

function tapeBodyTex(seed = 131): THREE.CanvasTexture {
  return makePixelTex((px, rand) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) px(x, y, rand() > 0.3 ? '#ebbc2f' : '#d9a51c');
    }
    px(0, 0, '#5c410b', 16, 1); px(0, 15, '#5c410b', 16, 1); px(0, 0, '#5c410b', 1, 16); px(15, 0, '#5c410b', 1, 16);
    px(1, 1, '#ffea80', 14, 2);
    px(4, 4, '#3d301f', 8, 8);
    px(5, 5, '#6e5735', 6, 6);
    px(7, 7, '#ebbc2f', 2, 2);
  }, seed);
}

function magnetTex(): THREE.CanvasTexture {
  return makePixelTex((px) => {
    px(0, 0, '#c4372d', 16, 16);
    px(0, 0, '#541410', 16, 1); px(0, 15, '#541410', 16, 1); px(0, 0, '#541410', 1, 16); px(15, 0, '#541410', 1, 16);
    px(1, 1, '#eb685e', 14, 2);
    px(0, 11, '#d8e2eb', 16, 5);
    px(0, 11, '#586470', 16, 1);
    px(5, 4, '#1a2026', 6, 12);
  }, 137);
}

function thermosTex(): THREE.CanvasTexture {
  return makePixelTex((px, rand) => {
    const pal = ['#395e73', '#467087', '#55859e'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) px(x, y, pal[Math.floor(rand() * pal.length)]);
    }
    px(3, 0, '#8ec2de', 2, 16);
    px(11, 0, '#243c4a', 2, 16);
    px(0, 6, '#755212', 16, 4);
    px(0, 7, '#e6b440', 16, 2);
    px(0, 7, '#fff09d', 8, 1);
  }, 149);
}

function emberTex(): THREE.CanvasTexture {
  return makePixelTex((px, rand) => {
    px(0, 0, '#421a09', 16, 16);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const dy = 15 - y;
        const dx = Math.abs(x - 7.5);
        const heat = dy * 0.8 + dx * 1.1 + rand() * 3.2;
        if (heat < 6.5) px(x, y, '#fff7a8');
        else if (heat < 9.5) px(x, y, '#ffbf2e');
        else if (heat < 12.5) px(x, y, '#ff6d14');
        else px(x, y, '#b82d0b');
      }
    }
  }, 157);
}

/* ─────────────────────────── 8 Upgraded Minecraft 3D Props ─────────────────────────── */

/** Pedestal holding the Symmetry Wand + glowing cyan hologram mirror ring & Tape Measure. */
export function createSymmetryStation(): { group: THREE.Group; ring: THREE.Group } {
  const group = new THREE.Group();
  const cobble = matTex(cobbleTex(12), 0.92);
  const oak = matTex(oakPlankTex(14), 0.86);
  const dark = matTex(darkOakTex(16), 0.88);
  const brass = matTex(brassTex(18), 0.32, 0.7);
  const cTex = crystalTex(20);
  const cyan = matTex(cTex, 0.2, 0.12, 0x35d0e8, 0.65, cTex);
  const tape = matTex(tapeBodyTex(22), 0.48, 0.12);
  const blade = matTex(steelBladeTex(false, 24), 0.35, 0.65);

  addBox(group, 1.08, 0.18, 1.08, 0, 0.09, 0, cobble);
  addBox(group, 0.86, 0.54, 0.86, 0, 0.45, 0, oak);
  // Brass corner brackets on plinth
  for (const [bx, bz] of [[-0.41, -0.41], [0.41, -0.41], [-0.41, 0.41], [0.41, 0.41]]) {
    addBox(group, 0.12, 0.56, 0.12, bx, 0.45, bz, brass);
  }
  addBox(group, 1.02, 0.12, 1.02, 0, 0.78, 0, [dark, dark, oak, dark, dark, dark]);

  // Tape measure resting prominently on front-left corner
  addBox(group, 0.3, 0.24, 0.14, -0.26, 0.96, 0.22, tape);
  addBox(group, 0.28, 0.04, 0.07, -0.02, 0.86, 0.22, blade);
  addBox(group, 0.04, 0.08, 0.08, 0.12, 0.86, 0.22, brass);

  // Diagonal Symmetry Wand upright in brass cradle
  const wand = new THREE.Group();
  wand.position.set(0.16, 0.84, -0.08);
  wand.rotation.z = -0.22;
  addBox(wand, 0.11, 0.76, 0.11, 0, 0.38, 0, dark);
  addBox(wand, 0.18, 0.11, 0.18, 0, 0.72, 0, brass);
  addBox(wand, 0.25, 0.25, 0.25, 0, 0.92, 0, cyan);
  group.add(wand);

  const ring = new THREE.Group();
  ring.position.set(0.06, 1.48, -0.04);
  const guideMat = new THREE.MeshBasicMaterial({ color: 0x67ebff, transparent: true, opacity: 0.82 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const pip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.045), guideMat);
    pip.position.set(Math.cos(a) * 0.54, 0, Math.sin(a) * 0.54);
    pip.rotation.y = -a;
    ring.add(pip);
  }
  group.add(ring);
  addContactShadow(group, 1.32, 1.32);
  return { group, ring };
}

/** Stamped Chalk Marker Post using the exact exported marker_post.png stencil face. */
export function createMarkerPost(): THREE.Group {
  const group = new THREE.Group();
  const cobble = matTex(cobbleTex(32), 0.92);
  const oak = matTex(oakPlankTex(34), 0.86);
  const dark = matTex(darkOakTex(36), 0.88);
  const brass = matTex(brassTex(38), 0.35, 0.65);
  const boardFace = matTex(makeToolkitAssetTex('marker_post'), 0.82);
  const cTex = crystalTex(40);
  const glow = matTex(cTex, 0.22, 0.05, 0x3ed5eb, 0.85, cTex);

  addBox(group, 0.78, 0.14, 0.78, 0, 0.07, 0, cobble);
  addBox(group, 0.2, 1.24, 0.2, 0, 0.68, 0, oak);
  addBox(group, 0.26, 0.08, 0.26, 0, 1.34, 0, brass);
  // Framed stencil board: bold cyan arrow on front & back, oak planks on sides
  addBox(group, 0.88, 0.68, 0.14, 0, 1.0, 0.08, [dark, dark, dark, dark, boardFace, boardFace]);
  // Glowing cyan breadcrumb pips beside the base
  addBox(group, 0.13, 0.12, 0.13, -0.26, 0.2, 0.26, glow);
  addBox(group, 0.11, 0.1, 0.11, 0.24, 0.19, 0.28, glow);
  addContactShadow(group, 1.02, 0.95);
  return group;
}

/** Moss Brush resting on a rich mossy stone brick / weathered copper showcase block. */
export function createMossBrushBlock(): THREE.Group {
  const group = new THREE.Group();
  const stoneBrick = matTex(stoneBrickTex(44), 0.9);
  const mossyBrick = matTex(mossyBrickTex(46), 0.92);
  const copper = matTex(copperPlateTex(false, 48), 0.38, 0.68);
  const patina = matTex(copperPlateTex(true, 50), 0.52, 0.45);
  const oak = matTex(oakPlankTex(52), 0.85);
  const dark = matTex(darkOakTex(54), 0.88);
  const brass = matTex(brassTex(56), 0.35, 0.7);
  const moss = matTex(mossTex(58), 0.94);

  // Split Minecraft showcase cube so mossy brick, fresh stone brick, copper & patina all pop vividly
  addBox(group, 0.52, 0.58, 1.02, -0.26, 0.29, 0, mossyBrick);
  addBox(group, 0.52, 0.58, 1.02, 0.26, 0.29, 0, stoneBrick);
  // Top quarter caps showcasing mossy overgrowth + fresh copper + oxidized verdigris copper
  addBox(group, 0.52, 0.09, 1.02, -0.26, 0.625, 0, moss);
  addBox(group, 0.52, 0.09, 0.51, 0.26, 0.625, 0.255, copper);
  addBox(group, 0.52, 0.09, 0.51, 0.26, 0.625, -0.255, patina);

  // Detailed Moss Brush resting angled across the top
  const brush = new THREE.Group();
  brush.position.set(0.02, 0.76, 0.06);
  brush.rotation.set(0.08, 0.32, -0.18);
  addBox(brush, 0.66, 0.13, 0.28, 0.06, 0.13, 0, oak);
  addBox(brush, 0.6, 0.13, 0.26, 0.06, 0.0, 0, moss);
  addBox(brush, 0.1, 0.14, 0.22, -0.28, 0.13, 0, brass);
  addBox(brush, 0.44, 0.09, 0.12, -0.5, 0.13, 0, dark);
  group.add(brush);
  addContactShadow(group, 1.28, 1.28);
  return group;
}

/** Stackable iron & oak streetlamp pole with wrought-iron framed glowing lantern cage. */
export function createLanternPole(isDark: boolean): { group: THREE.Group; glowMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const cobble = matTex(cobbleTex(62), 0.92);
  const iron = matTex(ironTex(64), 0.48, 0.68);
  const brass = matTex(brassTex(66), 0.32, 0.72);
  const cageTex = lanternCageTex(68);
  const glowMask = lanternEmissiveTex();
  const glowMat = matTex(cageTex, 0.28, 0.05, 0xffaa2b, isDark ? 1.25 : 0.72, glowMask);

  addBox(group, 0.62, 0.18, 0.62, 0, 0.09, 0, cobble);
  addBox(group, 0.42, 0.12, 0.42, 0, 0.24, 0, iron);
  addBox(group, 0.22, 1.18, 0.22, 0, 0.89, 0, iron);
  addBox(group, 0.32, 0.1, 0.32, 0, 0.92, 0, brass);
  addBox(group, 0.5, 0.09, 0.5, 0, 1.52, 0, iron);
  // Textured glowing lantern glass with crisp iron cross-bars baked in
  addBox(group, 0.38, 0.42, 0.38, 0, 1.77, 0, glowMat);
  // Pyramid wrought-iron roof cap & brass finial
  addBox(group, 0.52, 0.09, 0.52, 0, 2.02, 0, iron);
  addBox(group, 0.34, 0.08, 0.34, 0, 2.1, 0, iron);
  addBox(group, 0.16, 0.12, 0.16, 0, 2.2, 0, brass);
  addContactShadow(group, 0.86, 0.86);
  return { group, glowMat };
}

/** Stitched Leather Toolbelt draped on an oak rack with brass buckle & steel tool peeking out. */
export function createToolbeltRack(): THREE.Group {
  const group = new THREE.Group();
  const dark = matTex(darkOakTex(72), 0.88);
  const oak = matTex(oakPlankTex(74), 0.85);
  const leather = matTex(leatherTex(false, 76), 0.82);
  const darkLeather = matTex(leatherTex(true, 78), 0.84);
  const brass = matTex(brassTex(80), 0.32, 0.72);
  const steel = matTex(steelBladeTex(false, 82), 0.32, 0.78);

  addBox(group, 1.06, 0.14, 0.66, 0, 0.07, 0, dark);
  addBox(group, 0.14, 1.14, 0.14, -0.4, 0.68, 0, oak);
  addBox(group, 0.14, 1.14, 0.14, 0.4, 0.68, 0, oak);
  addBox(group, 0.98, 0.14, 0.16, 0, 1.24, 0, oak);
  addBox(group, 0.16, 0.1, 0.18, -0.4, 1.26, 0, brass);
  addBox(group, 0.16, 0.1, 0.18, 0.4, 1.26, 0, brass);
  // Stitched leather waist belt + gleaming gold clasp
  addBox(group, 0.88, 0.28, 0.22, 0, 0.88, 0.06, leather);
  addBox(group, 0.24, 0.3, 0.26, 0, 0.88, 0.08, brass);
  // Twin hanging leather tool pouches with brass clasps
  addBox(group, 0.24, 0.32, 0.22, -0.28, 0.56, 0.12, darkLeather);
  addBox(group, 0.24, 0.32, 0.22, 0.28, 0.56, 0.12, darkLeather);
  addBox(group, 0.08, 0.08, 0.06, -0.28, 0.62, 0.24, brass);
  addBox(group, 0.08, 0.08, 0.06, 0.28, 0.62, 0.24, brass);
  // Steel pickaxe blade peeking out of left pouch
  addBox(group, 0.34, 0.1, 0.06, -0.28, 0.78, 0.12, steel);
  addContactShadow(group, 1.22, 0.88);
  return group;
}

/** Oak log sawhorse bearing the serrated Timber Saw & segmented Bamboo Leaf Rake. */
export function createTimberSawHorse(): THREE.Group {
  const group = new THREE.Group();
  const bark = matTex(logBarkTex(84), 0.92);
  const endGrain = matTex(logEndTex(86), 0.88);
  const dark = matTex(darkOakTex(88), 0.88);
  const oak = matTex(oakPlankTex(90), 0.85);
  const brass = matTex(brassTex(92), 0.35, 0.7);
  const sawSteel = matTex(steelBladeTex(true, 94), 0.3, 0.8);
  const bamboo = matTex(bambooTex(96), 0.78);

  // Sturdy sawhorse feet lifting the oak log slightly
  addBox(group, 0.14, 0.24, 0.52, -0.34, 0.12, 0.06, dark);
  addBox(group, 0.14, 0.24, 0.52, 0.18, 0.12, 0.06, dark);
  // Oak log with concentric tree rings on both cut ends (+X, -X)
  addBox(group, 1.0, 0.44, 0.44, -0.08, 0.38, 0.06, [endGrain, endGrain, bark, bark, bark, bark]);
  // Serrated steel Timber Saw resting across the log
  addBox(group, 0.88, 0.16, 0.055, -0.1, 0.68, 0.16, sawSteel, 0, 0, 0.12);
  addBox(group, 0.26, 0.22, 0.1, 0.36, 0.74, 0.16, oak, 0, 0, 0.12);
  addBox(group, 0.07, 0.07, 0.12, 0.28, 0.73, 0.16, brass, 0, 0, 0.12);

  // Bamboo Leaf Rake leaning cleanly at right
  const rake = new THREE.Group();
  rake.position.set(0.54, 0, -0.08);
  rake.rotation.z = 0.16;
  addBox(rake, 0.09, 1.44, 0.09, 0, 0.72, 0, bamboo);
  addBox(rake, 0.52, 0.11, 0.11, 0, 0.16, 0, dark);
  for (let i = -2; i <= 2; i++) {
    addBox(rake, 0.055, 0.24, 0.055, i * 0.1, 0.07, 0, bamboo);
  }
  group.add(rake);
  addContactShadow(group, 1.42, 0.84);
  return group;
}

/** Deposit Lectern with exported sorting arrow parchment texture & horseshoe magnet ring. */
export function createDepositLectern(): THREE.Group {
  const group = new THREE.Group();
  const dark = matTex(darkOakTex(100), 0.88);
  const oak = matTex(oakPlankTex(102), 0.85);
  const brass = matTex(brassTex(104), 0.35, 0.7);
  const manifestFace = matTex(makeToolkitAssetTex('deposit_lectern'), 0.8);
  const magnet = matTex(magnetTex(), 0.48, 0.32);

  addBox(group, 0.88, 0.15, 0.88, 0, 0.075, 0, dark);
  addBox(group, 0.48, 0.68, 0.48, 0, 0.49, 0, oak);
  addBox(group, 0.56, 0.08, 0.56, 0, 0.84, 0, dark);
  const top = new THREE.Group();
  top.position.set(0, 0.92, 0);
  top.rotation.x = 0.34;
  // Exact deposit_lectern.png stencil painted across top reading face
  addBox(top, 0.94, 0.12, 0.8, 0, 0, 0, [dark, dark, manifestFace, dark, dark, dark]);
  addBox(top, 0.96, 0.07, 0.07, 0, 0.08, 0.38, brass);
  group.add(top);

  // Red & silver pocket magnet sitting prominently beside the base
  addBox(group, 0.28, 0.24, 0.16, 0.46, 0.22, 0.22, magnet);
  addContactShadow(group, 1.18, 1.08);
  return group;
}

/** Spread woven plaid Picnic Blanket with campfire, roasting marshmallow skewer & Thermos Flask. */
export function createPicnicCamp(isDark: boolean): { group: THREE.Group; emberMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const blanketTex = makeToolkitAssetTex('picnic_blanket');
  const blanketMat = matTex(blanketTex, 0.95);
  const blanketEdge = matTex(makePixelTex((px) => { px(0, 0, '#7d201a', 16, 16); }, 110), 0.95);
  const bark = matTex(logBarkTex(112), 0.92);
  const endGrain = matTex(logEndTex(114), 0.88);
  const cobble = matTex(cobbleTex(116), 0.92);
  const thermos = matTex(thermosTex(), 0.42, 0.42);
  const redCap = matTex(makePixelTex((px) => {
    px(0, 0, '#bf352c', 16, 16);
    px(0, 0, '#ed6c61', 16, 3);
    px(0, 13, '#781d17', 16, 3);
  }, 118), 0.52, 0.08);
  const eTex = emberTex();
  const emberMat = matTex(eTex, 0.32, 0, 0xff7b1c, isDark ? 1.4 : 0.8, eTex);
  const mallow = matTex(makePixelTex((px) => {
    px(0, 0, '#fff7e6', 16, 16);
    px(0, 0, '#ffffff', 10, 6);
    px(10, 8, '#cf883c', 6, 8);
    px(12, 10, '#96541c', 4, 4);
  }, 120), 0.92);
  const stickMat = matTex(oakPlankTex(122), 0.88);

  // Woven gingham plaid blanket using the exact exported picnic_blanket.png texture
  addBox(group, 1.48, 0.07, 1.32, -0.04, 0.035, 0.06, [
    blanketEdge, blanketEdge, blanketMat, blanketEdge, blanketEdge, blanketEdge,
  ]);
  // Insulated steel-teal Thermos Flask with brass band & red cup cap
  addBox(group, 0.25, 0.4, 0.25, -0.46, 0.27, 0.3, thermos);
  addBox(group, 0.27, 0.12, 0.27, -0.46, 0.53, 0.3, redCap);
  // Small cobble hearth pad + crossed charred oak campfire logs + glowing ember cube
  addBox(group, 0.66, 0.06, 0.66, 0.26, 0.08, -0.22, cobble);
  addBox(group, 0.56, 0.13, 0.15, 0.26, 0.16, -0.22, [endGrain, endGrain, bark, bark, bark, bark], 0, 0.48, 0);
  addBox(group, 0.56, 0.13, 0.15, 0.26, 0.16, -0.22, [endGrain, endGrain, bark, bark, bark, bark], 0, -0.48, 0);
  addBox(group, 0.28, 0.32, 0.28, 0.26, 0.31, -0.22, emberMat, 0, 0.62, 0);
  // Wooden skewer stick with golden-toasted marshmallow puff
  const stick = new THREE.Group();
  stick.position.set(0.0, 0.32, 0.14);
  stick.rotation.set(-0.32, 0.52, -0.78);
  addBox(stick, 0.055, 0.72, 0.055, 0, 0.26, 0, stickMat);
  addBox(stick, 0.17, 0.17, 0.17, 0, 0.62, 0, mallow);
  group.add(stick);
  addContactShadow(group, 1.66, 1.5, 0.22);
  return { group, emberMat };
}
