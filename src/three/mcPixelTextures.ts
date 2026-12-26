import * as THREE from 'three';

/** Deterministic PRNG for repeatable Minecraft-style 16×16 pixel textures. */
function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export type PixelPainter = (
  px: (x: number, y: number, col: string, w?: number, h?: number) => void,
  rand: () => number,
) => void;

export function makeMcCanvasTex(
  paint: PixelPainter,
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

export function makeMcMat(
  tex: THREE.CanvasTexture,
  options: {
    roughness?: number;
    metalness?: number;
    emissive?: number;
    emissiveIntensity?: number;
    emissiveMap?: THREE.CanvasTexture;
    transparent?: boolean;
    opacity?: number;
    color?: number;
  } = {},
): THREE.MeshStandardMaterial {
  const metalness = options.metalness ?? 0.04;
  return new THREE.MeshStandardMaterial({
    map: tex,
    color: options.color ?? 0xffffff,
    roughness: options.roughness ?? 0.88,
    metalness,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 0,
    emissiveMap: options.emissiveMap ?? null,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    envMapIntensity: metalness > 0.3 ? 0.55 : 0.16,
  });
}

/* ─────────────────────────── Shared 16×16 Block Textures ─────────────────────────── */

export function mcOakPlankTex(seed = 11, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const pal = ['#9b703d', '#ab7f49', '#ba8f56', '#c69d64'];
  return makeMcCanvasTex(
    (px, rand) => {
      for (let y = 0; y < 16; y++) {
        const seam = y % 4 === 3;
        const hi = y % 4 === 0;
        for (let x = 0; x < 16; x++) {
          if (seam) px(x, y, '#5c3d1e');
          else if (hi && rand() > 0.35) px(x, y, '#cfa76e');
          else px(x, y, pal[Math.floor(rand() * pal.length)]);
        }
      }
      px(7, 0, '#5c3d1e', 1, 3);
      px(13, 4, '#5c3d1e', 1, 3);
      px(3, 8, '#5c3d1e', 1, 3);
      px(10, 12, '#5c3d1e', 1, 3);
    },
    seed,
    16,
    repeatX,
    repeatY,
  );
}

export function mcDarkOakTex(seed = 23, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const pal = ['#422a16', '#50341c', '#5e3d21', '#382312'];
  return makeMcCanvasTex(
    (px, rand) => {
      for (let y = 0; y < 16; y++) {
        const seam = y % 4 === 3;
        const hi = y % 4 === 0;
        for (let x = 0; x < 16; x++) {
          if (seam) px(x, y, '#241509');
          else if (hi && rand() > 0.5) px(x, y, '#6e4928');
          else px(x, y, pal[Math.floor(rand() * pal.length)]);
        }
      }
      px(6, 0, '#241509', 1, 3);
      px(12, 8, '#241509', 1, 3);
    },
    seed,
    16,
    repeatX,
    repeatY,
  );
}

export function mcLogBarkTex(seed = 31): THREE.CanvasTexture {
  const pal = ['#543a20', '#634527', '#483019', '#70502f'];
  return makeMcCanvasTex((px, rand) => {
    for (let x = 0; x < 16; x++) {
      const furrow = x % 4 === 2;
      for (let y = 0; y < 16; y++) {
        px(x, y, furrow && rand() > 0.2 ? '#332010' : pal[Math.floor(rand() * pal.length)]);
      }
    }
  }, seed);
}

export function mcLogEndTex(seed = 33): THREE.CanvasTexture {
  return makeMcCanvasTex((px, rand) => {
    px(0, 0, '#4a321a', 16, 16);
    px(1, 1, '#9c7141', 14, 14);
    px(2, 2, '#c49860', 12, 12);
    px(4, 4, '#a67b48', 8, 8);
    px(5, 5, '#d1a871', 6, 6);
    px(7, 7, '#855d2f', 2, 2);
    for (let i = 0; i < 12; i++) {
      px(2 + Math.floor(rand() * 12), 2 + Math.floor(rand() * 12), '#7d562b', 1, 1);
    }
  }, seed);
}

export function mcGrassSideTex(seed = 35, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  return makeMcCanvasTex(
    (px, rand) => {
      const dirt = ['#735135', '#65452d', '#825d3f', '#593c26'];
      const grass = ['#5f8c36', '#6da13f', '#7cb349', '#527a2d'];
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          px(x, y, dirt[Math.floor(rand() * dirt.length)]);
        }
      }
      // Classic Minecraft jagged grass turf overhang
      for (let x = 0; x < 16; x++) {
        const drop = 3 + ((x * 5 + Math.floor(rand() * 3)) % 3);
        for (let y = 0; y < drop; y++) {
          px(x, y, grass[Math.floor(rand() * grass.length)]);
        }
        px(x, drop, '#466924');
      }
    },
    seed,
    16,
    repeatX,
    repeatY,
  );
}

export function mcCobbleTex(seed = 37, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  return makeMcCanvasTex(
    (px, rand) => {
      px(0, 0, '#4a4f56', 16, 16);
      const stones: Array<[number, number, number, number]> = [
        [1, 1, 6, 4], [8, 1, 7, 4],
        [0, 6, 4, 4], [5, 6, 6, 4], [12, 6, 4, 4],
        [1, 11, 7, 4], [9, 11, 6, 4],
      ];
      const tones = ['#7d838b', '#8d939b', '#9da4ad', '#70767d'];
      for (const [sx, sy, sw, sh] of stones) {
        px(sx, sy, tones[Math.floor(rand() * tones.length)], sw, sh);
        px(sx, sy, '#b6bcc4', sw - 1, 1);
        px(sx, sy + sh - 1, '#5a6067', sw, 1);
        if (rand() > 0.45) px(sx + 1, sy + 1, tones[Math.floor(rand() * tones.length)], Math.max(1, sw - 3), 1);
      }
    },
    seed,
    16,
    repeatX,
    repeatY,
  );
}

export function mcStoneBrickTex(seed = 41, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  return makeMcCanvasTex(
    (px, rand) => {
      px(0, 0, '#4d5259', 16, 16);
      const tones = ['#878e97', '#949ba4', '#798089'];
      const rows: Array<[number, Array<[number, number]>]> = [
        [0, [[0, 7], [8, 8]]],
        [4, [[0, 4], [5, 7], [13, 3]]],
        [8, [[0, 7], [8, 8]]],
        [12, [[0, 3], [4, 8], [13, 3]]],
      ];
      for (const [ry, bricks] of rows) {
        for (const [bx, bw] of bricks) {
          px(bx, ry, tones[Math.floor(rand() * tones.length)], bw, 3);
          px(bx, ry, '#b2b9c2', bw, 1);
          px(bx, ry + 2, '#656c75', bw, 1);
        }
      }
    },
    seed,
    16,
    repeatX,
    repeatY,
  );
}

export function mcIronTex(seed = 51): THREE.CanvasTexture {
  return makeMcCanvasTex((px, rand) => {
    const pal = ['#39414a', '#444e59', '#4f5a66', '#313840'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) px(x, y, pal[Math.floor(rand() * pal.length)]);
    }
    px(3, 0, '#6c7a8a', 2, 16);
    px(11, 0, '#262c33', 2, 16);
    px(0, 0, '#23282e', 16, 1);
    px(0, 15, '#23282e', 16, 1);
    for (const ry of [2, 8, 13]) {
      px(2, ry, '#90a0b0', 1, 1);
      px(13, ry, '#90a0b0', 1, 1);
    }
  }, seed);
}

export function mcSteelTex(seed = 55): THREE.CanvasTexture {
  return makeMcCanvasTex((px, rand) => {
    const pal = ['#acb7c4', '#c1cbd6', '#d6dfe8', '#98a4b2'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) px(x, y, pal[Math.floor(rand() * pal.length)]);
    }
    px(0, 0, '#5a6573', 16, 1);
    px(0, 2, '#f2f7fc', 16, 2);
    px(0, 15, '#525c69', 16, 1);
  }, seed);
}

export function mcBrassTex(seed = 59): THREE.CanvasTexture {
  return makeMcCanvasTex((px, rand) => {
    const pal = ['#c79224', '#dea835', '#ecc04d'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) px(x, y, pal[Math.floor(rand() * pal.length)]);
    }
    px(0, 0, '#78520e', 16, 1);
    px(0, 15, '#78520e', 16, 1);
    px(1, 1, '#fff09d', 14, 2);
    px(2, 13, '#966816', 12, 1);
  }, seed);
}

export function mcLanternCageTex(seed = 61): THREE.CanvasTexture {
  return makeMcCanvasTex((px, rand) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
        if (d < 2.6) px(x, y, '#fff7be');
        else if (d < 4.6) px(x, y, rand() > 0.35 ? '#ffd45e' : '#ffbf3b');
        else px(x, y, rand() > 0.4 ? '#ff9c24' : '#e67c14');
      }
    }
    const bar = '#272e36';
    px(0, 0, bar, 16, 2); px(0, 14, bar, 16, 2);
    px(0, 0, bar, 2, 16); px(14, 0, bar, 2, 16);
    px(7, 0, bar, 2, 16); px(0, 7, bar, 16, 1);
    px(1, 1, '#5d6b7a', 1, 1); px(14, 1, '#5d6b7a', 1, 1);
  }, seed);
}

export function mcLanternEmissiveTex(): THREE.CanvasTexture {
  return makeMcCanvasTex((px) => {
    px(0, 0, '#000000', 16, 16);
    px(2, 2, '#ffd45e', 5, 5); px(9, 2, '#ffd45e', 5, 5);
    px(2, 8, '#ffbf3b', 5, 6); px(9, 8, '#ffbf3b', 5, 6);
    px(4, 4, '#fff7c4', 3, 3); px(9, 4, '#fff7c4', 3, 3);
  }, 63);
}

export function mcFabricTex(base: string, dark: string, light: string, seed = 67): THREE.CanvasTexture {
  return makeMcCanvasTex((px, rand) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const weave = (x + y) % 2 === 0;
        if (rand() > 0.78) px(x, y, light);
        else if (weave && rand() > 0.45) px(x, y, dark);
        else px(x, y, base);
      }
    }
    px(0, 0, dark, 16, 1);
    px(0, 15, dark, 16, 1);
  }, seed);
}

export function mcHayTex(seed = 71): THREE.CanvasTexture {
  const pal = ['#cfa534', '#e0ba45', '#edd068', '#b88f27'];
  return makeMcCanvasTex((px, rand) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, pal[Math.floor(rand() * pal.length)]);
      }
      if (y === 4 || y === 11) {
        px(0, y, '#8f621e', 16, 1);
      }
    }
  }, seed);
}

export function mcWoolTex(seed = 73): THREE.CanvasTexture {
  const pal = ['#f2ede1', '#e8e2d3', '#faf6ed', '#ddd6c5'];
  return makeMcCanvasTex((px, rand) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, pal[Math.floor(rand() * pal.length)]);
      }
    }
    px(0, 0, '#cfc7b4', 16, 1);
  }, seed);
}

export function mcLeatherTex(seed = 79): THREE.CanvasTexture {
  const pal = ['#543118', '#633b1d', '#734624', '#472812'];
  return makeMcCanvasTex((px, rand) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) px(x, y, pal[Math.floor(rand() * pal.length)]);
    }
    for (let i = 2; i < 14; i += 2) {
      px(i, 2, '#d6a469', 1, 1);
      px(i, 13, '#d6a469', 1, 1);
    }
  }, seed);
}

export function mcWaterTex(seed = 83, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const pal = ['#2d7db5', '#3a8ec7', '#49a0d9', '#5ab2e6'];
  return makeMcCanvasTex(
    (px, rand) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          px(x, y, pal[Math.floor(rand() * pal.length)]);
        }
      }
      // Crisp sunlit pixel ripple streaks
      px(2, 3, '#8fd2f7', 4, 1);
      px(9, 7, '#a1dcfb', 5, 1);
      px(3, 12, '#8fd2f7', 4, 1);
      px(11, 14, '#7ac6f0', 3, 1);
    },
    seed,
    16,
    repeatX,
    repeatY,
  );
}

export function mcShingleRoofTex(base = '#7a462b', dark = '#522c18', light = '#995c3b', seed = 89, repeatX = 2, repeatY = 1): THREE.CanvasTexture {
  return makeMcCanvasTex(
    (px, rand) => {
      for (let y = 0; y < 16; y++) {
        const rowEdge = y % 4 === 3;
        const rowTop = y % 4 === 0;
        const offset = (Math.floor(y / 4) % 2) * 3;
        for (let x = 0; x < 16; x++) {
          if (rowEdge) px(x, y, dark);
          else if ((x + offset) % 6 === 0) px(x, y, dark);
          else if (rowTop && rand() > 0.3) px(x, y, light);
          else px(x, y, rand() > 0.6 ? light : base);
        }
      }
    },
    seed,
    16,
    repeatX,
    repeatY,
  );
}

export function mcOakLeavesTex(dark = false, seed = 97): THREE.CanvasTexture {
  const pal = dark
    ? ['#365e28', '#427031', '#4d8239', '#2b4d20']
    : ['#467a33', '#56913f', '#68ab4d', '#3a662a'];
  return makeMcCanvasTex((px, rand) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, pal[Math.floor(rand() * pal.length)]);
      }
    }
    px(0, 0, dark ? '#24421a' : '#325924', 16, 1);
  }, seed);
}

export function mcEmberTex(seed = 101): THREE.CanvasTexture {
  return makeMcCanvasTex((px, rand) => {
    px(0, 0, '#421a09', 16, 16);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const heat = (15 - y) * 0.75 + Math.abs(x - 7.5) * 1.0 + rand() * 3.2;
        if (heat < 6.5) px(x, y, '#fff7a8');
        else if (heat < 9.5) px(x, y, '#ffbf2e');
        else if (heat < 12.5) px(x, y, '#ff6d14');
        else px(x, y, '#b82d0b');
      }
    }
  }, seed);
}

export function mcCottageWindowTex(): THREE.CanvasTexture {
  return makeMcCanvasTex((px) => {
    px(0, 0, '#4a2e16', 16, 16);
    px(2, 2, '#ffd670', 12, 12);
    px(3, 3, '#fff0ad', 10, 10);
    px(7, 0, '#4a2e16', 2, 16);
    px(0, 7, '#4a2e16', 16, 2);
    px(3, 3, '#ffffff', 2, 2);
  }, 103);
}

export function mcCottageDoorTex(): THREE.CanvasTexture {
  return makeMcCanvasTex((px, rand) => {
    const pal = ['#54351c', '#613f22', '#472c16'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) px(x, y, pal[Math.floor(rand() * pal.length)]);
    }
    px(0, 0, '#331e0e', 16, 1); px(0, 15, '#331e0e', 16, 1);
    px(0, 0, '#331e0e', 1, 16); px(15, 0, '#331e0e', 1, 16);
    // Upper recessed door window & gold knob
    px(4, 2, '#331e0e', 8, 5);
    px(5, 3, '#8ec2de', 6, 3);
    px(4, 9, '#3d2411', 8, 5);
    px(11, 8, '#e6b440', 2, 2);
  }, 107);
}

export function mcHeartTex(): THREE.CanvasTexture {
  return makeMcCanvasTex((px) => {
    px(0, 0, '#c42e48', 16, 16);
    px(0, 0, '#801a2c', 16, 1); px(0, 15, '#801a2c', 16, 1);
    px(0, 0, '#801a2c', 1, 16); px(15, 0, '#801a2c', 1, 16);
    px(2, 2, '#f0627a', 5, 4);
    px(3, 3, '#ffb3c0', 2, 2);
    px(9, 2, '#f0627a', 4, 3);
  }, 109);
}

export function mcBurlapTex(seed = 113): THREE.CanvasTexture {
  const pal = ['#c7aa79', '#b89a6a', '#d4b888', '#aa8d5f'];
  return makeMcCanvasTex((px, rand) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(x, y, (x + y) % 2 === 0 ? pal[Math.floor(rand() * 2)] : pal[2 + Math.floor(rand() * 2)]);
      }
    }
  }, seed);
}
