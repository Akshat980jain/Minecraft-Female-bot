import { BED_DYE_HEX, resolveModRecipeVisual } from '../utils/recipeIconMap';

interface CraftingIconProps {
  itemId: string;
  size?: number;
  label?: string;
}

function IsometricBlockIcon({
  topUrl,
  sideUrl,
  frontUrl,
  size,
  label,
}: {
  topUrl: string;
  sideUrl: string;
  frontUrl?: string;
  size: number;
  label: string;
}) {
  // Crisp isometric Minecraft-style 3D block using the mod's real top & side pixel-art PNGs
  const faceSize = Math.round(size * 0.56);
  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={label}
      title={label}
    >
      <div
        className="relative"
        style={{
          width: faceSize,
          height: faceSize,
          transformStyle: 'preserve-3d',
          transform: 'rotateX(30deg) rotateY(-45deg)',
        }}
      >
        {/* Top face */}
        <img
          src={topUrl}
          alt=""
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover select-none"
          style={{
            imageRendering: 'pixelated',
            transform: `rotateX(90deg) translateZ(${faceSize / 2}px)`,
            filter: 'brightness(1.06)',
          }}
        />
        {/* Front-left face */}
        <img
          src={frontUrl ?? sideUrl}
          alt=""
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover select-none"
          style={{
            imageRendering: 'pixelated',
            transform: `translateZ(${faceSize / 2}px)`,
            filter: 'brightness(0.92)',
          }}
        />
        {/* Right face */}
        <img
          src={sideUrl}
          alt=""
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover select-none"
          style={{
            imageRendering: 'pixelated',
            transform: `rotateY(90deg) translateZ(${faceSize / 2}px)`,
            filter: 'brightness(0.75)',
          }}
        />
      </div>
    </div>
  );
}

function PixelDoubleBedIcon({
  colorHex,
  colorDark,
  size,
  label,
}: {
  colorHex: string;
  colorDark: string;
  size: number;
  label: string;
}) {
  // Crisp top-down isometric 4x4 double bed showing twin pillows + shared blanket + oak frame
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
    >
      {/* Shadow base */}
      <rect x="1" y="13" width="14" height="2" fill="#3a2614" />
      {/* Wood legs */}
      <rect x="1" y="12" width="2" height="2" fill="#6b4423" />
      <rect x="13" y="12" width="2" height="2" fill="#6b4423" />
      {/* Oak bed frame */}
      <rect x="1" y="3" width="14" height="9" fill="#9c6c3b" />
      <rect x="1" y="3" width="14" height="1" fill="#b88752" />
      <rect x="1" y="11" width="14" height="1" fill="#7c5228" />
      {/* Shared wide wool blanket */}
      <rect x="2" y="6" width="12" height="5" fill={colorHex} />
      <rect x="2" y="10" width="12" height="1" fill={colorDark} />
      <rect x="2" y="6" width="12" height="1" fill="#ffffff" fillOpacity="0.22" />
      {/* Twin side-by-side white pillows */}
      <rect x="2" y="3" width="5" height="3" fill="#f7f7f5" />
      <rect x="2" y="5" width="5" height="1" fill="#dcdcd6" />
      <rect x="9" y="3" width="5" height="3" fill="#f7f7f5" />
      <rect x="9" y="5" width="5" height="1" fill="#dcdcd6" />
      {/* Center seam line between pillows */}
      <rect x="7" y="3" width="2" height="3" fill="#e6e6e0" />
      <rect x="7.5" y="3" width="1" height="3" fill="#bdbdb5" />
      {/* Heart accent hinting couple-only */}
      <rect x="7" y="8" width="1" height="1" fill="#fff5f5" fillOpacity="0.7" />
      <rect x="8" y="8" width="1" height="1" fill="#fff5f5" fillOpacity="0.7" />
    </svg>
  );
}

function PixelVanillaBed({ colorHex, colorDark, size, label }: { colorHex: string; colorDark: string; size: number; label: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" role="img" aria-label={label}>
      <rect x="2" y="11" width="2" height="3" fill="#6b4423" />
      <rect x="12" y="11" width="2" height="3" fill="#6b4423" />
      <rect x="1" y="7" width="14" height="5" fill="#9c6c3b" />
      <rect x="1" y="6" width="14" height="1" fill="#b88752" />
      {/* Pillow */}
      <rect x="1" y="4" width="5" height="3" fill="#f7f7f5" />
      <rect x="1" y="6" width="5" height="1" fill="#d4d4cc" />
      {/* Blanket */}
      <rect x="6" y="4" width="9" height="4" fill={colorHex} />
      <rect x="6" y="7" width="9" height="2" fill={colorDark} />
      <rect x="6" y="4" width="9" height="1" fill="#ffffff" fillOpacity="0.25" />
    </svg>
  );
}

function renderVanillaSvgBody(path: string): React.ReactNode {
  switch (path) {
    // Wood & Planks
    case 'oak_planks':
    case 'planks':
      return (
        <>
          <rect x="1" y="1" width="14" height="14" fill="#a2824e" />
          <rect x="1" y="4" width="14" height="1" fill="#7c6035" />
          <rect x="1" y="8" width="14" height="1" fill="#7c6035" />
          <rect x="1" y="12" width="14" height="1" fill="#7c6035" />
          <rect x="6" y="1" width="1" height="3" fill="#7c6035" />
          <rect x="11" y="5" width="1" height="3" fill="#7c6035" />
          <rect x="4" y="9" width="1" height="3" fill="#7c6035" />
          <rect x="2" y="2" width="3" height="1" fill="#bc9b63" />
          <rect x="3" y="6" width="6" height="1" fill="#bc9b63" />
        </>
      );
    case 'spruce_planks':
      return (
        <>
          <rect x="1" y="1" width="14" height="14" fill="#725430" />
          <rect x="1" y="4" width="14" height="1" fill="#523b1e" />
          <rect x="1" y="8" width="14" height="1" fill="#523b1e" />
          <rect x="1" y="12" width="14" height="1" fill="#523b1e" />
          <rect x="2" y="2" width="6" height="1" fill="#89663d" />
          <rect x="7" y="6" width="6" height="1" fill="#89663d" />
        </>
      );
    case 'dark_oak_planks':
      return (
        <>
          <rect x="1" y="1" width="14" height="14" fill="#422b14" />
          <rect x="1" y="4" width="14" height="1" fill="#2d1c0c" />
          <rect x="1" y="8" width="14" height="1" fill="#2d1c0c" />
          <rect x="1" y="12" width="14" height="1" fill="#2d1c0c" />
          <rect x="3" y="2" width="5" height="1" fill="#5a3c1f" />
          <rect x="6" y="10" width="6" height="1" fill="#5a3c1f" />
        </>
      );
    case 'oak_slab':
    case 'wooden_slabs':
      return (
        <>
          <rect x="1" y="7" width="14" height="2" fill="#bc9b63" />
          <rect x="1" y="9" width="14" height="4" fill="#a2824e" />
          <rect x="1" y="11" width="14" height="1" fill="#7c6035" />
          <rect x="1" y="13" width="14" height="1" fill="#634a26" />
        </>
      );
    case 'logs':
      return (
        <>
          <rect x="2" y="1" width="12" height="14" fill="#664f2f" />
          <rect x="4" y="2" width="2" height="12" fill="#4d3b22" />
          <rect x="9" y="2" width="2" height="12" fill="#4d3b22" />
          <rect x="2" y="1" width="12" height="3" fill="#a88856" />
          <rect x="4" y="2" width="8" height="1" fill="#82653b" />
        </>
      );
    case 'stick':
      return (
        <>
          <rect x="11" y="2" width="2" height="2" fill="#8b6533" />
          <rect x="9" y="4" width="2" height="2" fill="#765326" />
          <rect x="7" y="6" width="2" height="2" fill="#8b6533" />
          <rect x="5" y="8" width="2" height="2" fill="#684821" />
          <rect x="3" y="10" width="2" height="3" fill="#5a3d1c" />
        </>
      );
    case 'oak_fence':
      return (
        <>
          <rect x="2" y="2" width="3" height="12" fill="#9c7a45" />
          <rect x="11" y="2" width="3" height="12" fill="#9c7a45" />
          <rect x="4" y="5" width="8" height="2" fill="#b48f56" />
          <rect x="4" y="10" width="8" height="2" fill="#b48f56" />
        </>
      );
    case 'oak_sign':
      return (
        <>
          <rect x="2" y="3" width="12" height="7" fill="#a9844e" />
          <rect x="3" y="4" width="10" height="5" fill="#bc9760" />
          <rect x="4" y="5" width="8" height="1" fill="#6b4e26" />
          <rect x="4" y="7" width="6" height="1" fill="#6b4e26" />
          <rect x="7" y="10" width="2" height="4" fill="#78572d" />
        </>
      );
    case 'oak_boat':
      return (
        <>
          <rect x="2" y="7" width="12" height="5" fill="#8b6434" />
          <rect x="4" y="8" width="8" height="2" fill="#5a3e1c" />
          <rect x="1" y="8" width="1" height="3" fill="#704f26" />
          <rect x="14" y="8" width="1" height="3" fill="#704f26" />
          <rect x="3" y="12" width="10" height="1" fill="#5a3e1c" />
        </>
      );
    case 'bamboo':
      return (
        <>
          <rect x="6" y="1" width="4" height="14" fill="#6da02b" />
          <rect x="6" y="5" width="4" height="1" fill="#4f781c" />
          <rect x="6" y="10" width="4" height="1" fill="#4f781c" />
          <rect x="10" y="3" width="3" height="2" fill="#80b835" />
          <rect x="3" y="8" width="3" height="2" fill="#80b835" />
        </>
      );
    // Stone, Earth, Bricks
    case 'cobblestone':
      return (
        <>
          <rect x="1" y="1" width="14" height="14" fill="#686868" />
          <rect x="2" y="2" width="5" height="4" fill="#9a9a9a" />
          <rect x="8" y="2" width="6" height="5" fill="#888888" />
          <rect x="2" y="7" width="7" height="4" fill="#7d7d7d" />
          <rect x="10" y="8" width="4" height="6" fill="#999999" />
          <rect x="2" y="12" width="7" height="2" fill="#949494" />
        </>
      );
    case 'deepslate_tiles':
    case 'polished_deepslate':
      return (
        <>
          <rect x="1" y="1" width="14" height="14" fill="#36363c" />
          <rect x="2" y="2" width="5" height="5" fill="#4f4f58" />
          <rect x="9" y="2" width="5" height="5" fill="#474750" />
          <rect x="2" y="9" width="5" height="5" fill="#44444c" />
          <rect x="9" y="9" width="5" height="5" fill="#52525c" />
        </>
      );
    case 'dirt':
      return (
        <>
          <rect x="1" y="1" width="14" height="14" fill="#866043" />
          <rect x="3" y="3" width="2" height="2" fill="#6e4b30" />
          <rect x="9" y="4" width="3" height="2" fill="#9c7352" />
          <rect x="5" y="9" width="3" height="2" fill="#6e4b30" />
          <rect x="11" y="11" width="2" height="2" fill="#5b3d25" />
        </>
      );
    case 'moss_block':
      return (
        <>
          <rect x="1" y="1" width="14" height="14" fill="#5a7332" />
          <rect x="2" y="2" width="4" height="3" fill="#73943f" />
          <rect x="8" y="4" width="4" height="3" fill="#465c24" />
          <rect x="3" y="9" width="5" height="3" fill="#6c8b3b" />
          <rect x="10" y="10" width="3" height="3" fill="#7ca044" />
        </>
      );
    case 'obsidian':
      return (
        <>
          <rect x="1" y="1" width="14" height="14" fill="#171124" />
          <rect x="3" y="2" width="4" height="3" fill="#3a2359" />
          <rect x="9" y="6" width="3" height="4" fill="#2c1945" />
          <rect x="3" y="10" width="3" height="3" fill="#4b2f70" />
        </>
      );
    case 'calcite':
      return (
        <>
          <rect x="1" y="1" width="14" height="14" fill="#e4e4df" />
          <rect x="3" y="3" width="4" height="2" fill="#c8cac4" />
          <rect x="8" y="9" width="5" height="3" fill="#f2f2ee" />
          <rect x="2" y="11" width="4" height="2" fill="#bfc1ba" />
        </>
      );
    case 'bricks':
      return (
        <>
          <rect x="1" y="1" width="14" height="14" fill="#c8c2b6" />
          <rect x="1" y="1" width="6" height="4" fill="#9c4f3d" />
          <rect x="8" y="1" width="7" height="4" fill="#a85744" />
          <rect x="1" y="6" width="3" height="4" fill="#8f4534" />
          <rect x="5" y="6" width="6" height="4" fill="#a65643" />
          <rect x="12" y="6" width="3" height="4" fill="#944837" />
          <rect x="1" y="11" width="6" height="4" fill="#a0513f" />
          <rect x="8" y="11" width="7" height="4" fill="#924635" />
        </>
      );
    case 'brick':
      return (
        <>
          <rect x="2" y="5" width="12" height="6" fill="#a0513f" />
          <rect x="3" y="6" width="10" height="2" fill="#be6651" />
          <rect x="2" y="10" width="12" height="1" fill="#783728" />
        </>
      );
    // Metals & Gems
    case 'iron_ingot':
      return (
        <>
          <rect x="2" y="6" width="12" height="5" fill="#d8d8d8" />
          <rect x="4" y="4" width="8" height="2" fill="#f2f2f2" />
          <rect x="2" y="10" width="12" height="2" fill="#8c8c8c" />
        </>
      );
    case 'iron_nugget':
      return (
        <>
          <rect x="5" y="5" width="6" height="6" fill="#cfcfcf" />
          <rect x="6" y="4" width="4" height="2" fill="#efefef" />
          <rect x="6" y="10" width="4" height="2" fill="#808080" />
        </>
      );
    case 'iron_block':
      return (
        <>
          <rect x="1" y="1" width="14" height="14" fill="#dcdcdc" />
          <rect x="2" y="2" width="12" height="12" fill="#efefef" />
          <rect x="1" y="13" width="14" height="2" fill="#9e9e9e" />
          <rect x="13" y="1" width="2" height="14" fill="#a8a8a8" />
        </>
      );
    case 'gold_ingot':
      return (
        <>
          <rect x="2" y="6" width="12" height="5" fill="#e6b62e" />
          <rect x="4" y="4" width="8" height="2" fill="#fff07a" />
          <rect x="2" y="10" width="12" height="2" fill="#a47412" />
        </>
      );
    case 'gold_nugget':
      return (
        <>
          <rect x="5" y="5" width="6" height="6" fill="#f2c437" />
          <rect x="6" y="4" width="4" height="2" fill="#fff085" />
          <rect x="6" y="10" width="4" height="2" fill="#9f6e10" />
        </>
      );
    case 'diamond':
      return (
        <>
          <rect x="6" y="2" width="4" height="2" fill="#99fff7" />
          <rect x="4" y="4" width="8" height="3" fill="#4ae3d8" />
          <rect x="3" y="7" width="10" height="3" fill="#2cc2b8" />
          <rect x="5" y="10" width="6" height="2" fill="#1b948c" />
          <rect x="7" y="12" width="2" height="2" fill="#146e68" />
        </>
      );
    case 'emerald':
      return (
        <>
          <rect x="6" y="2" width="4" height="2" fill="#89ff9e" />
          <rect x="4" y="4" width="8" height="8" fill="#1dc94c" />
          <rect x="5" y="5" width="3" height="3" fill="#5cff80" />
          <rect x="6" y="12" width="4" height="2" fill="#0d872f" />
        </>
      );
    case 'lapis_lazuli':
      return (
        <>
          <rect x="4" y="3" width="8" height="10" fill="#2355b8" />
          <rect x="5" y="4" width="4" height="4" fill="#4f82e8" />
          <rect x="6" y="11" width="5" height="2" fill="#163578" />
        </>
      );
    case 'amethyst_shard':
      return (
        <>
          <rect x="7" y="2" width="3" height="3" fill="#e8b8ff" />
          <rect x="5" y="5" width="6" height="5" fill="#b46be6" />
          <rect x="4" y="10" width="8" height="3" fill="#7c3ab3" />
        </>
      );
    case 'quartz':
      return (
        <>
          <rect x="5" y="3" width="6" height="10" fill="#ede6dc" />
          <rect x="6" y="4" width="3" height="4" fill="#ffffff" />
          <rect x="4" y="7" width="8" height="4" fill="#d9cfc0" />
        </>
      );
    case 'flint':
      return (
        <>
          <rect x="6" y="3" width="5" height="3" fill="#595959" />
          <rect x="4" y="6" width="8" height="6" fill="#2c2c2c" />
          <rect x="5" y="7" width="3" height="2" fill="#787878" />
        </>
      );
    case 'redstone':
      return (
        <>
          <rect x="5" y="4" width="6" height="8" fill="#d91a1a" />
          <rect x="3" y="6" width="10" height="5" fill="#ff2e2e" />
          <rect x="6" y="5" width="3" height="2" fill="#ff8f8f" />
          <rect x="4" y="11" width="8" height="2" fill="#8f0c0c" />
        </>
      );
    // Functional Blocks
    case 'crafting_table':
      return (
        <>
          <rect x="1" y="1" width="14" height="5" fill="#a87c45" />
          <rect x="2" y="2" width="12" height="3" fill="#c49558" />
          <rect x="4" y="2" width="1" height="3" fill="#5a3e1f" />
          <rect x="8" y="2" width="1" height="3" fill="#5a3e1f" />
          <rect x="1" y="6" width="14" height="9" fill="#805b32" />
          <rect x="3" y="8" width="3" height="5" fill="#525252" />
          <rect x="10" y="8" width="3" height="4" fill="#b8b8b8" />
        </>
      );
    case 'chest':
      return (
        <>
          <rect x="2" y="3" width="12" height="11" fill="#9c6c2d" />
          <rect x="2" y="3" width="12" height="1" fill="#4f3310" />
          <rect x="2" y="7" width="12" height="1" fill="#3a2308" />
          <rect x="7" y="6" width="2" height="4" fill="#d4d4d4" />
          <rect x="2" y="13" width="12" height="1" fill="#543611" />
        </>
      );
    case 'barrel':
      return (
        <>
          <rect x="2" y="1" width="12" height="14" fill="#7d5a34" />
          <rect x="2" y="4" width="12" height="2" fill="#4d4d4d" />
          <rect x="2" y="10" width="12" height="2" fill="#4d4d4d" />
          <rect x="4" y="2" width="2" height="12" fill="#966e40" />
        </>
      );
    case 'furnace':
      return (
        <>
          <rect x="1" y="1" width="14" height="14" fill="#7d7d7d" />
          <rect x="3" y="3" width="10" height="3" fill="#333333" />
          <rect x="4" y="9" width="8" height="5" fill="#2a2a2a" />
          <rect x="5" y="11" width="6" height="2" fill="#545454" />
        </>
      );
    case 'dispenser':
      return (
        <>
          <rect x="1" y="1" width="14" height="14" fill="#828282" />
          <rect x="5" y="4" width="6" height="5" fill="#222222" />
          <rect x="6" y="11" width="4" height="2" fill="#333333" />
        </>
      );
    case 'cauldron':
      return (
        <>
          <rect x="2" y="3" width="12" height="10" fill="#424242" />
          <rect x="4" y="3" width="8" height="2" fill="#212121" />
          <rect x="2" y="13" width="3" height="2" fill="#2e2e2e" />
          <rect x="11" y="13" width="3" height="2" fill="#2e2e2e" />
        </>
      );
    case 'lectern':
      return (
        <>
          <rect x="2" y="2" width="12" height="5" fill="#a87c45" />
          <rect x="4" y="3" width="8" height="3" fill="#f0ead6" />
          <rect x="6" y="7" width="4" height="6" fill="#7c5a2c" />
          <rect x="3" y="13" width="10" height="2" fill="#634620" />
        </>
      );
    case 'lantern':
      return (
        <>
          <rect x="6" y="1" width="4" height="2" fill="#474750" />
          <rect x="4" y="3" width="8" height="2" fill="#343844" />
          <rect x="4" y="5" width="8" height="7" fill="#ffcc4d" />
          <rect x="6" y="6" width="4" height="5" fill="#fff2a6" />
          <rect x="4" y="12" width="8" height="2" fill="#343844" />
        </>
      );
    case 'torch':
      return (
        <>
          <rect x="7" y="7" width="2" height="7" fill="#7a572d" />
          <rect x="6" y="3" width="4" height="4" fill="#ff9f1c" />
          <rect x="7" y="4" width="2" height="2" fill="#fff48f" />
        </>
      );
    case 'campfire':
      return (
        <>
          <rect x="2" y="10" width="12" height="3" fill="#694624" />
          <rect x="3" y="12" width="10" height="2" fill="#4a3018" />
          <rect x="5" y="4" width="6" height="6" fill="#ff7b00" />
          <rect x="7" y="2" width="2" height="3" fill="#ff9f1c" />
          <rect x="6" y="6" width="4" height="4" fill="#fff07a" />
        </>
      );
    case 'white_candle':
      return (
        <>
          <rect x="7" y="2" width="2" height="3" fill="#ffbe2b" />
          <rect x="6" y="5" width="4" height="9" fill="#ebe9e1" />
          <rect x="6" y="12" width="4" height="2" fill="#c9c6bd" />
        </>
      );
    case 'rail':
      return (
        <>
          <rect x="3" y="1" width="2" height="14" fill="#a8a8a8" />
          <rect x="11" y="1" width="2" height="14" fill="#a8a8a8" />
          <rect x="2" y="3" width="12" height="2" fill="#825e34" />
          <rect x="2" y="7" width="12" height="2" fill="#825e34" />
          <rect x="2" y="11" width="12" height="2" fill="#825e34" />
        </>
      );
    case 'repeater':
      return (
        <>
          <rect x="1" y="9" width="14" height="5" fill="#9c9c9c" />
          <rect x="4" y="5" width="2" height="5" fill="#c91d1d" />
          <rect x="10" y="5" width="2" height="5" fill="#c91d1d" />
          <rect x="4" y="4" width="2" height="2" fill="#ff7373" />
          <rect x="10" y="4" width="2" height="2" fill="#ff7373" />
        </>
      );
    case 'comparator':
      return (
        <>
          <rect x="1" y="9" width="14" height="5" fill="#9c9c9c" />
          <rect x="3" y="5" width="2" height="4" fill="#c91d1d" />
          <rect x="11" y="5" width="2" height="4" fill="#c91d1d" />
          <rect x="7" y="4" width="2" height="5" fill="#f0f0f0" />
        </>
      );
    // Tools & Gear
    case 'iron_pickaxe':
      return (
        <>
          <rect x="3" y="11" width="2" height="2" fill="#70502a" />
          <rect x="5" y="9" width="2" height="2" fill="#70502a" />
          <rect x="7" y="7" width="2" height="2" fill="#70502a" />
          <rect x="9" y="5" width="2" height="2" fill="#70502a" />
          <rect x="5" y="2" width="6" height="2" fill="#d8d8d8" />
          <rect x="11" y="3" width="2" height="6" fill="#c4c4c4" />
        </>
      );
    case 'iron_axe':
      return (
        <>
          <rect x="4" y="11" width="2" height="2" fill="#70502a" />
          <rect x="6" y="9" width="2" height="2" fill="#70502a" />
          <rect x="8" y="7" width="2" height="2" fill="#70502a" />
          <rect x="7" y="2" width="6" height="5" fill="#dcdcdc" />
          <rect x="11" y="5" width="2" height="3" fill="#a8a8a8" />
        </>
      );
    case 'iron_shovel':
      return (
        <>
          <rect x="3" y="11" width="2" height="2" fill="#70502a" />
          <rect x="5" y="9" width="2" height="2" fill="#70502a" />
          <rect x="7" y="7" width="2" height="2" fill="#70502a" />
          <rect x="9" y="2" width="5" height="5" fill="#dcdcdc" />
          <rect x="10" y="3" width="2" height="2" fill="#f5f5f5" />
        </>
      );
    case 'shears':
      return (
        <>
          <rect x="3" y="9" width="3" height="4" fill="#9c9c9c" />
          <rect x="10" y="9" width="3" height="4" fill="#9c9c9c" />
          <rect x="5" y="4" width="2" height="6" fill="#e0e0e0" />
          <rect x="9" y="4" width="2" height="6" fill="#e0e0e0" />
          <rect x="7" y="6" width="2" height="2" fill="#525252" />
        </>
      );
    case 'shield':
      return (
        <>
          <rect x="3" y="2" width="10" height="10" fill="#a87c45" />
          <rect x="4" y="3" width="8" height="8" fill="#8f6532" />
          <rect x="2" y="2" width="1" height="9" fill="#9e9e9e" />
          <rect x="13" y="2" width="1" height="9" fill="#9e9e9e" />
          <rect x="5" y="12" width="6" height="2" fill="#8f6532" />
          <rect x="7" y="5" width="2" height="4" fill="#b8b8b8" />
        </>
      );
    case 'crossbow':
      return (
        <>
          <rect x="3" y="4" width="10" height="2" fill="#78562b" />
          <rect x="6" y="3" width="4" height="10" fill="#8c6738" />
          <rect x="2" y="5" width="2" height="4" fill="#b8b8b8" />
          <rect x="12" y="5" width="2" height="4" fill="#b8b8b8" />
          <rect x="7" y="2" width="2" height="4" fill="#d4d4d4" />
        </>
      );
    case 'arrow':
      return (
        <>
          <rect x="10" y="2" width="3" height="3" fill="#c8c8c8" />
          <rect x="8" y="5" width="2" height="2" fill="#8a6232" />
          <rect x="6" y="7" width="2" height="2" fill="#8a6232" />
          <rect x="3" y="10" width="3" height="3" fill="#f0f0f0" />
        </>
      );
    case 'fishing_rod':
      return (
        <>
          <rect x="3" y="11" width="2" height="2" fill="#704f26" />
          <rect x="5" y="9" width="2" height="2" fill="#704f26" />
          <rect x="7" y="7" width="2" height="2" fill="#704f26" />
          <rect x="9" y="5" width="2" height="2" fill="#704f26" />
          <rect x="11" y="3" width="2" height="2" fill="#704f26" />
          <rect x="12" y="5" width="1" height="8" fill="#d8d8d8" />
        </>
      );
    case 'spyglass':
      return (
        <>
          <rect x="3" y="10" width="3" height="3" fill="#3a9db8" />
          <rect x="5" y="8" width="3" height="3" fill="#c4783a" />
          <rect x="7" y="6" width="3" height="3" fill="#e6b62e" />
          <rect x="9" y="4" width="4" height="4" fill="#b0652d" />
        </>
      );
    case 'compass':
      return (
        <>
          <rect x="4" y="2" width="8" height="12" fill="#b5b5b5" />
          <rect x="2" y="4" width="12" height="8" fill="#9c9c9c" />
          <rect x="4" y="4" width="8" height="8" fill="#4f4f4f" />
          <rect x="7" y="4" width="2" height="4" fill="#ff2e2e" />
          <rect x="7" y="8" width="2" height="3" fill="#e0e0e0" />
        </>
      );
    // Books, Paper, Maps, Ink
    case 'book':
      return (
        <>
          <rect x="3" y="2" width="10" height="12" fill="#6b4423" />
          <rect x="4" y="3" width="8" height="9" fill="#855630" />
          <rect x="4" y="11" width="8" height="2" fill="#f0ead6" />
          <rect x="5" y="4" width="2" height="7" fill="#a06c42" />
        </>
      );
    case 'paper':
      return (
        <>
          <rect x="3" y="2" width="10" height="12" fill="#f0eee6" />
          <rect x="4" y="4" width="8" height="1" fill="#d0ccc0" />
          <rect x="4" y="7" width="8" height="1" fill="#d0ccc0" />
          <rect x="4" y="10" width="6" height="1" fill="#d0ccc0" />
        </>
      );
    case 'map':
      return (
        <>
          <rect x="2" y="2" width="12" height="12" fill="#dfd2ad" />
          <rect x="4" y="4" width="4" height="3" fill="#70a143" />
          <rect x="8" y="6" width="4" height="5" fill="#4784c9" />
          <rect x="4" y="9" width="4" height="3" fill="#c4a262" />
        </>
      );
    case 'ink_sac':
      return (
        <>
          <rect x="4" y="3" width="8" height="10" fill="#1e1e26" />
          <rect x="5" y="4" width="3" height="4" fill="#3a3a4a" />
          <rect x="6" y="11" width="4" height="2" fill="#111117" />
        </>
      );
    case 'feather':
      return (
        <>
          <rect x="9" y="2" width="4" height="5" fill="#f5f5f2" />
          <rect x="6" y="5" width="5" height="5" fill="#e6e6e0" />
          <rect x="4" y="9" width="3" height="3" fill="#cfcfc8" />
          <rect x="3" y="12" width="2" height="2" fill="#a8a8a0" />
        </>
      );
    case 'blue_dye':
      return (
        <>
          <rect x="4" y="4" width="8" height="8" fill="#2f56c9" />
          <rect x="5" y="5" width="4" height="4" fill="#547df2" />
        </>
      );
    case 'red_dye':
      return (
        <>
          <rect x="4" y="4" width="8" height="8" fill="#c42b23" />
          <rect x="5" y="5" width="4" height="4" fill="#f0564d" />
        </>
      );
    // Textiles
    case 'white_wool':
      return (
        <>
          <rect x="1" y="1" width="14" height="14" fill="#ebeae6" />
          <rect x="2" y="3" width="4" height="3" fill="#ffffff" />
          <rect x="8" y="8" width="5" height="4" fill="#d9d8d2" />
        </>
      );
    case 'red_wool':
      return (
        <>
          <rect x="1" y="1" width="14" height="14" fill="#a12722" />
          <rect x="2" y="3" width="4" height="3" fill="#c43933" />
          <rect x="8" y="8" width="5" height="4" fill="#821c18" />
        </>
      );
    case 'blue_wool':
      return (
        <>
          <rect x="1" y="1" width="14" height="14" fill="#35399d" />
          <rect x="2" y="3" width="4" height="3" fill="#4f54bf" />
          <rect x="8" y="8" width="5" height="4" fill="#262978" />
        </>
      );
    case 'red_carpet':
      return <rect x="1" y="10" width="14" height="4" fill="#a12722" />;
    case 'white_carpet':
      return <rect x="1" y="10" width="14" height="4" fill="#ebeae6" />;
    case 'string':
      return (
        <>
          <rect x="4" y="3" width="6" height="2" fill="#ebebeb" />
          <rect x="3" y="5" width="2" height="4" fill="#d4d4d4" />
          <rect x="5" y="7" width="6" height="2" fill="#f5f5f5" />
          <rect x="10" y="9" width="2" height="4" fill="#cfcfcf" />
        </>
      );
    case 'leather':
      return (
        <>
          <rect x="3" y="3" width="10" height="10" fill="#a85932" />
          <rect x="4" y="4" width="6" height="5" fill="#c46c40" />
          <rect x="5" y="11" width="7" height="2" fill="#824021" />
        </>
      );
    // Crops, Food & Nature
    case 'hay_block':
      return (
        <>
          <rect x="1" y="1" width="14" height="14" fill="#d4b32a" />
          <rect x="1" y="4" width="14" height="2" fill="#9c2b23" />
          <rect x="1" y="10" width="14" height="2" fill="#9c2b23" />
          <rect x="3" y="2" width="2" height="2" fill="#f0cf4a" />
        </>
      );
    case 'wheat':
      return (
        <>
          <rect x="7" y="2" width="2" height="12" fill="#b89828" />
          <rect x="4" y="4" width="3" height="8" fill="#dfc03b" />
          <rect x="9" y="5" width="3" height="7" fill="#dfc03b" />
        </>
      );
    case 'carrot':
      return (
        <>
          <rect x="9" y="2" width="4" height="3" fill="#4f9c24" />
          <rect x="7" y="5" width="4" height="3" fill="#f07613" />
          <rect x="5" y="8" width="4" height="3" fill="#d9650b" />
          <rect x="3" y="11" width="3" height="2" fill="#f07613" />
        </>
      );
    case 'baked_potato':
      return (
        <>
          <rect x="3" y="5" width="10" height="7" fill="#a87032" />
          <rect x="5" y="4" width="6" height="2" fill="#c98e49" />
          <rect x="4" y="8" width="3" height="2" fill="#825321" />
        </>
      );
    case 'brown_mushroom':
      return (
        <>
          <rect x="3" y="4" width="10" height="5" fill="#946c47" />
          <rect x="5" y="3" width="6" height="2" fill="#ab825c" />
          <rect x="6" y="9" width="4" height="5" fill="#d4cbb8" />
        </>
      );
    case 'bowl':
      return (
        <>
          <rect x="2" y="7" width="12" height="4" fill="#9c6c3b" />
          <rect x="4" y="11" width="8" height="2" fill="#734d26" />
          <rect x="4" y="7" width="8" height="2" fill="#5e3e1e" />
        </>
      );
    case 'cod':
      return (
        <>
          <rect x="3" y="6" width="9" height="5" fill="#c49e7c" />
          <rect x="12" y="5" width="2" height="7" fill="#a88060" />
          <rect x="4" y="7" width="2" height="2" fill="#212121" />
        </>
      );
    case 'glass_bottle':
      return (
        <>
          <rect x="6" y="2" width="4" height="2" fill="#9c6c3b" />
          <rect x="5" y="4" width="6" height="2" fill="#c9e8ed" />
          <rect x="3" y="6" width="10" height="7" fill="#d9f4f8" />
          <rect x="4" y="7" width="3" height="4" fill="#ffffff" />
        </>
      );
    case 'sugar':
      return (
        <>
          <rect x="4" y="8" width="8" height="5" fill="#f7f7f7" />
          <rect x="6" y="6" width="4" height="2" fill="#ffffff" />
          <rect x="5" y="10" width="2" height="2" fill="#dedede" />
        </>
      );
    case 'bone_meal':
      return (
        <>
          <rect x="4" y="7" width="8" height="6" fill="#e6e4dc" />
          <rect x="6" y="4" width="4" height="3" fill="#ffffff" />
          <rect x="5" y="9" width="3" height="2" fill="#cfccc2" />
        </>
      );
    case 'honeycomb':
      return (
        <>
          <rect x="3" y="3" width="10" height="10" fill="#f0a818" />
          <rect x="5" y="5" width="2" height="2" fill="#ffdf5d" />
          <rect x="9" y="5" width="2" height="2" fill="#ffdf5d" />
          <rect x="7" y="8" width="2" height="2" fill="#b8760b" />
        </>
      );
    case 'flower_pot':
      return (
        <>
          <rect x="3" y="5" width="10" height="3" fill="#a8553b" />
          <rect x="4" y="8" width="8" height="6" fill="#8f432b" />
          <rect x="5" y="5" width="6" height="2" fill="#4f3520" />
        </>
      );
    case 'sweet_berries':
      return (
        <>
          <rect x="6" y="3" width="4" height="3" fill="#3a7d23" />
          <rect x="4" y="6" width="4" height="4" fill="#c92424" />
          <rect x="8" y="8" width="4" height="4" fill="#9e1414" />
          <rect x="5" y="7" width="1" height="1" fill="#ff9e9e" />
        </>
      );
    case 'small_flowers':
    case 'poppy':
      return (
        <>
          <rect x="7" y="7" width="2" height="7" fill="#3d8226" />
          <rect x="5" y="3" width="6" height="4" fill="#e62e2e" />
          <rect x="6" y="2" width="4" height="1" fill="#ff5c5c" />
          <rect x="7" y="4" width="2" height="2" fill="#1e1b18" />
        </>
      );
    case 'carved_pumpkin':
      return (
        <>
          <rect x="7" y="1" width="2" height="2" fill="#4f6d24" />
          <rect x="2" y="3" width="12" height="11" fill="#d97b1e" />
          <rect x="4" y="3" width="2" height="11" fill="#e58c2d" />
          <rect x="10" y="3" width="2" height="11" fill="#c66912" />
          <rect x="2" y="12" width="12" height="2" fill="#9c4f0a" />
          <rect x="4" y="6" width="2" height="2" fill="#2b1708" />
          <rect x="10" y="6" width="2" height="2" fill="#2b1708" />
          <rect x="7" y="8" width="2" height="1" fill="#2b1708" />
          <rect x="4" y="10" width="8" height="2" fill="#2b1708" />
          <rect x="6" y="10" width="1" height="1" fill="#d97b1e" />
          <rect x="9" y="11" width="1" height="1" fill="#d97b1e" />
        </>
      );
    case 'egg':
      return (
        <>
          <rect x="6" y="2" width="4" height="1" fill="#dcd4c0" />
          <rect x="5" y="3" width="6" height="2" fill="#efe9d8" />
          <rect x="4" y="5" width="8" height="5" fill="#f7f2e3" />
          <rect x="4" y="10" width="8" height="2" fill="#e5dcc5" />
          <rect x="5" y="12" width="6" height="2" fill="#d4cab2" />
          <rect x="6" y="5" width="2" height="2" fill="#ffffff" />
        </>
      );
    case 'pink_dye':
      return (
        <>
          <rect x="5" y="4" width="6" height="2" fill="#f7a8c4" />
          <rect x="4" y="6" width="8" height="5" fill="#ed7ba8" />
          <rect x="5" y="11" width="6" height="2" fill="#c75482" />
          <rect x="6" y="5" width="2" height="2" fill="#ffd6e5" />
        </>
      );
    case 'coal':
      return (
        <>
          <rect x="5" y="3" width="6" height="2" fill="#3a3a42" />
          <rect x="4" y="5" width="8" height="6" fill="#24242a" />
          <rect x="5" y="11" width="6" height="2" fill="#121216" />
          <rect x="6" y="5" width="2" height="2" fill="#52525c" />
        </>
      );
    case 'copper_ingot':
      return (
        <>
          <rect x="3" y="7" width="10" height="5" fill="#b85d3b" />
          <rect x="4" y="5" width="8" height="4" fill="#d97b54" />
          <rect x="5" y="6" width="5" height="1" fill="#f0a886" />
          <rect x="3" y="11" width="10" height="1" fill="#7d3b23" />
        </>
      );
    case 'netherite_ingot':
      return (
        <>
          <rect x="3" y="7" width="10" height="5" fill="#3b3438" />
          <rect x="4" y="5" width="8" height="4" fill="#52494d" />
          <rect x="5" y="6" width="5" height="1" fill="#756a6f" />
          <rect x="3" y="11" width="10" height="1" fill="#211d20" />
        </>
      );
    case 'coal_block':
      return (
        <>
          <rect x="2" y="2" width="12" height="12" fill="#212126" />
          <rect x="3" y="3" width="10" height="10" fill="#2e2e35" />
          <rect x="4" y="4" width="3" height="3" fill="#3e3e47" />
          <rect x="9" y="9" width="3" height="3" fill="#151519" />
          <rect x="2" y="12" width="12" height="2" fill="#111114" />
        </>
      );
    case 'copper_block':
      return (
        <>
          <rect x="2" y="2" width="12" height="12" fill="#b85e3c" />
          <rect x="3" y="3" width="10" height="10" fill="#cf724e" />
          <rect x="3" y="3" width="4" height="4" fill="#e69270" />
          <rect x="9" y="9" width="3" height="3" fill="#8e4429" />
          <rect x="2" y="12" width="12" height="2" fill="#7c3a22" />
        </>
      );
    case 'gold_block':
      return (
        <>
          <rect x="2" y="2" width="12" height="12" fill="#e3ae1f" />
          <rect x="3" y="3" width="10" height="10" fill="#f7cf3e" />
          <rect x="4" y="4" width="4" height="4" fill="#fff094" />
          <rect x="2" y="12" width="12" height="2" fill="#b8840f" />
        </>
      );
    case 'redstone_block':
      return (
        <>
          <rect x="2" y="2" width="12" height="12" fill="#8f1812" />
          <rect x="3" y="3" width="10" height="10" fill="#c7261c" />
          <rect x="4" y="4" width="4" height="3" fill="#f05a4f" />
          <rect x="2" y="12" width="12" height="2" fill="#630f0b" />
        </>
      );
    case 'lapis_block':
      return (
        <>
          <rect x="2" y="2" width="12" height="12" fill="#1d3f8f" />
          <rect x="3" y="3" width="10" height="10" fill="#2c59bf" />
          <rect x="4" y="4" width="3" height="3" fill="#5284e8" />
          <rect x="9" y="7" width="2" height="2" fill="#152e6b" />
          <rect x="2" y="12" width="12" height="2" fill="#13285c" />
        </>
      );
    case 'quartz_block':
      return (
        <>
          <rect x="2" y="2" width="12" height="12" fill="#d9d2c5" />
          <rect x="3" y="3" width="10" height="10" fill="#f0ebe1" />
          <rect x="4" y="4" width="5" height="2" fill="#ffffff" />
          <rect x="2" y="12" width="12" height="2" fill="#bfb6a6" />
        </>
      );
    case 'amethyst_block':
      return (
        <>
          <rect x="2" y="2" width="12" height="12" fill="#6f439c" />
          <rect x="3" y="3" width="10" height="10" fill="#9263c7" />
          <rect x="4" y="4" width="4" height="4" fill="#c799f7" />
          <rect x="9" y="9" width="3" height="3" fill="#523075" />
          <rect x="2" y="12" width="12" height="2" fill="#462866" />
        </>
      );
    case 'emerald_block':
      return (
        <>
          <rect x="2" y="2" width="12" height="12" fill="#16873d" />
          <rect x="3" y="3" width="10" height="10" fill="#2bc45e" />
          <rect x="4" y="4" width="4" height="4" fill="#7ff2a4" />
          <rect x="2" y="12" width="12" height="2" fill="#0d5e29" />
        </>
      );
    case 'diamond_block':
      return (
        <>
          <rect x="2" y="2" width="12" height="12" fill="#2ba3a8" />
          <rect x="3" y="3" width="10" height="10" fill="#58e3e8" />
          <rect x="4" y="4" width="4" height="4" fill="#aefafa" />
          <rect x="2" y="12" width="12" height="2" fill="#1c787c" />
        </>
      );
    case 'netherite_block':
      return (
        <>
          <rect x="2" y="2" width="12" height="12" fill="#352f33" />
          <rect x="3" y="3" width="10" height="10" fill="#4a4247" />
          <rect x="4" y="4" width="4" height="4" fill="#695f65" />
          <rect x="2" y="12" width="12" height="2" fill="#211d20" />
        </>
      );
    default:
      return (
        <>
          <rect x="2" y="2" width="12" height="12" fill="#b8ae9e" />
          <rect x="4" y="4" width="8" height="8" fill="#d9d1c5" />
          <rect x="6" y="6" width="4" height="4" fill="#6b6257" />
        </>
      );
  }
}

export function CraftingIcon({ itemId, size = 34, label }: CraftingIconProps) {
  const displayLabel = label ?? itemId;
  const modVisual = resolveModRecipeVisual(itemId);

  if (modVisual) {
    if (modVisual.kind === 'double_bed') {
      return (
        <PixelDoubleBedIcon
          colorHex={modVisual.colorHex}
          colorDark={modVisual.colorDark}
          size={size}
          label={displayLabel}
        />
      );
    }
    if (modVisual.kind === 'cube') {
      return (
        <IsometricBlockIcon
          topUrl={modVisual.topUrl}
          sideUrl={modVisual.sideUrl}
          frontUrl={modVisual.frontUrl}
          size={size}
          label={displayLabel}
        />
      );
    }
    return (
      <img
        src={modVisual.url}
        alt={displayLabel}
        title={displayLabel}
        draggable={false}
        style={{
          width: size,
          height: size,
          imageRendering: 'pixelated',
        }}
        className="object-contain select-none shrink-0"
      />
    );
  }

  // Strip namespace & tag prefix for vanilla items
  const path = itemId.replace(/^#/, '').replace(/^minecraft:/, '');

  // Handle all 16 vanilla colored beds cleanly
  if (path.endsWith('_bed')) {
    const colorKey = path.replace(/_bed$/, '');
    const swatch = BED_DYE_HEX[colorKey] ?? BED_DYE_HEX.red;
    return (
      <PixelVanillaBed
        colorHex={swatch.main}
        colorDark={swatch.dark}
        size={size}
        label={displayLabel}
      />
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      role="img"
      aria-label={displayLabel}
      className="shrink-0 select-none"
    >
      {renderVanillaSvgBody(path)}
    </svg>
  );
}
