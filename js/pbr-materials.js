import * as THREE from 'three';

/**
 * High-resolution procedural PBR texture generator:
 * Generates synchronized BaseColor, Normal (Sobel-derived from heightmap),
 * Roughness, and AO maps so surfaces look tactile up close without plastic sheen.
 */

function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Deterministic hash noise for reproducible micro-grain
function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x, y, octaves = 4) {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    v += amp * valueNoise(x * freq, y * freq);
    freq *= 2.03;
    amp *= 0.5;
  }
  return v;
}

/**
 * Convert a single-channel Float32 heightmap [0..1] into a tangent-space NormalMap CanvasTexture
 */
function heightToNormalTexture(heightData, w, h, strength = 2.5, repeatX = 1, repeatY = 1) {
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const out = img.data;

  const sample = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return heightData[wy * w + wx];
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1.0 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * w + x) * 4;
      out[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  return tex;
}

function makeDataCanvasTexture(rgbaFunc, w, h, srgb = false, repeatX = 1, repeatY = 1) {
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  rgbaFunc(img.data, w, h);
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  return tex;
}

/**
 * 1. Courtyard Flagstone PBR Material (青石板路: 凹凸石块、缝隙青苔、微湿粗糙度层次)
 */
export function createFlagstonePBR(repeatX = 4.5, repeatY = 4.5) {
  const w = 256;
  const h = 256;
  const height = new Float32Array(w * h);
  const rough = new Float32Array(w * h);
  const ao = new Float32Array(w * h);
  const colorR = new Float32Array(w * h);
  const colorG = new Float32Array(w * h);
  const colorB = new Float32Array(w * h);

  const rows = 4;
  const rowH = h / rows;

  for (let y = 0; y < h; y++) {
    const r = Math.floor(y / rowH);
    const localY = (y - r * rowH) / rowH;
    const cols = r % 2 === 0 ? 3 : 4;
    const colW = w / cols;
    const shift = r % 2 === 0 ? 0 : colW * 0.42;

    for (let x = 0; x < w; x++) {
      const sx = (x + shift) % w;
      const c = Math.floor(sx / colW);
      const localX = (sx - c * colW) / colW;

      // Distance to nearest mortar joint for realistic beveled stone edge
      const edgeX = Math.min(localX, 1 - localX) * colW;
      const edgeY = Math.min(localY, 1 - localY) * rowH;
      const edgeDist = Math.min(edgeX, edgeY);

      const nFine = fbm(x * 0.08, y * 0.08, 4);
      const nMacro = fbm(x * 0.018 + 7, y * 0.018 + 3, 3);
      const cellSeed = hash2(c + r * 13, r * 7 + 1);

      const jointMask = Math.min(1, Math.max(0, (edgeDist - 2.5) / 5.5));
      const bevel = jointMask * jointMask * (3 - 2 * jointMask);

      const idx = y * w + x;
      const stoneH = 0.2 + bevel * (0.62 + nFine * 0.18);
      height[idx] = stoneH;

      // AO darkens mortar seams
      ao[idx] = 0.35 + bevel * 0.65;

      // Base color: weathered blue-grey Jiangnan bluestone + damp moss in seams
      const baseVal = 76 + cellSeed * 28 + (nMacro - 0.5) * 26 + (nFine - 0.5) * 18;
      const moss = (1 - bevel) * (0.45 + nFine * 0.55);
      colorR[idx] = baseVal * (1 - moss * 0.48) + 38 * moss;
      colorG[idx] = (baseVal + 4) * (1 - moss * 0.25) + 58 * moss;
      colorB[idx] = (baseVal - 3) * (1 - moss * 0.55) + 28 * moss;

      // Roughness: stone center slightly worn/damp-satin (0.58-0.78), seams rougher (0.94)
      rough[idx] = 0.94 - bevel * (0.16 + nMacro * 0.22);
    }
  }

  const map = makeDataCanvasTexture(
    (d) => {
      for (let i = 0; i < w * h; i++) {
        d[i * 4] = Math.max(0, Math.min(255, colorR[i]));
        d[i * 4 + 1] = Math.max(0, Math.min(255, colorG[i]));
        d[i * 4 + 2] = Math.max(0, Math.min(255, colorB[i]));
        d[i * 4 + 3] = 255;
      }
    },
    w,
    h,
    true,
    repeatX,
    repeatY
  );

  const roughnessMap = makeDataCanvasTexture(
    (d) => {
      for (let i = 0; i < w * h; i++) {
        const v = Math.round(rough[i] * 255);
        d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
        d[i * 4 + 3] = 255;
      }
    },
    w,
    h,
    false,
    repeatX,
    repeatY
  );

  const aoMap = makeDataCanvasTexture(
    (d) => {
      for (let i = 0; i < w * h; i++) {
        const v = Math.round(ao[i] * 255);
        d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
        d[i * 4 + 3] = 255;
      }
    },
    w,
    h,
    false,
    repeatX,
    repeatY
  );

  const normalMap = heightToNormalTexture(height, w, h, 3.8, repeatX, repeatY);

  return new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap,
    roughness: 1.0,
    aoMap,
    aoMapIntensity: 0.75,
    metalness: 0.04,
  });
}

/**
 * 2. Chiseled Bluestone Step / Plinth PBR (凿面青石台阶与石柱础)
 */
export function createChiseledStonePBR(repeatX = 2, repeatY = 1) {
  const w = 256;
  const h = 256;
  const height = new Float32Array(w * h);

  const map = makeDataCanvasTexture(
    (d) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = y * w + x;
          const grain = fbm(x * 0.09, y * 0.09, 4);
          const chisel = Math.sin(x * 0.55 + grain * 4.5) * 0.08;
          const blotch = fbm(x * 0.015 + 11, y * 0.015 + 5, 3);
          const hVal = 0.5 + (grain - 0.5) * 0.35 + chisel;
          height[idx] = hVal;

          const base = 104 + (blotch - 0.5) * 34 + (grain - 0.5) * 24;
          const mossTint = Math.max(0, blotch - 0.58) * 1.4;
          d[idx * 4] = Math.min(255, Math.max(0, base * (1 - mossTint * 0.35)));
          d[idx * 4 + 1] = Math.min(255, Math.max(0, base + 3 + mossTint * 16));
          d[idx * 4 + 2] = Math.min(255, Math.max(0, base - 4 - mossTint * 18));
          d[idx * 4 + 3] = 255;
        }
      }
    },
    w,
    h,
    true,
    repeatX,
    repeatY
  );

  const roughnessMap = makeDataCanvasTexture(
    (d) => {
      for (let i = 0; i < w * h; i++) {
        const v = Math.round((0.72 + (1 - height[i]) * 0.24) * 255);
        d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
        d[i * 4 + 3] = 255;
      }
    },
    w,
    h,
    false,
    repeatX,
    repeatY
  );

  const normalMap = heightToNormalTexture(height, w, h, 2.8, repeatX, repeatY);

  return new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap,
    roughness: 1.0,
    metalness: 0.04,
  });
}

/**
 * 3. Antique Chinese Dark Timber PBR (古建深栗色老木纹理：细腻木纹 + 漆面哑光反射)
 */
export function createAgedTimberPBR(repeatX = 1, repeatY = 2) {
  const w = 256;
  const h = 256;
  const height = new Float32Array(w * h);

  const map = makeDataCanvasTexture(
    (d) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = y * w + x;
          const warp = fbm(x * 0.025, y * 0.008, 3) * 14;
          const ring = Math.sin((x * 0.24 + warp) * 1.4) * 0.5 + 0.5;
          const fiber = fbm(x * 0.35, y * 0.03, 3);
          const hVal = ring * 0.55 + fiber * 0.45;
          height[idx] = hVal;

          // Rich dark chestnut-umber lacquer tone (warm under HDRI, never flat black)
          const r = 42 + hVal * 34;
          const g = 27 + hVal * 22;
          const b = 20 + hVal * 15;
          d[idx * 4] = r;
          d[idx * 4 + 1] = g;
          d[idx * 4 + 2] = b;
          d[idx * 4 + 3] = 255;
        }
      }
    },
    w,
    h,
    true,
    repeatX,
    repeatY
  );

  const roughnessMap = makeDataCanvasTexture(
    (d) => {
      for (let i = 0; i < w * h; i++) {
        // Satin-aged lacquer: 0.44 in smooth grain, 0.78 in pores
        const v = Math.round((0.46 + (1 - height[i]) * 0.32) * 255);
        d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
        d[i * 4 + 3] = 255;
      }
    },
    w,
    h,
    false,
    repeatX,
    repeatY
  );

  const normalMap = heightToNormalTexture(height, w, h, 2.2, repeatX, repeatY);

  return new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap,
    roughness: 1.0,
    metalness: 0.05,
  });
}

/**
 * 4. Weathered Jiangnan Lime Plaster Wall PBR (江南斑驳粉墙)
 */
export function createPlasterWallPBR(repeatX = 2, repeatY = 1) {
  const w = 256;
  const h = 256;
  const height = new Float32Array(w * h);

  const map = makeDataCanvasTexture(
    (d) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = y * w + x;
          const stucco = fbm(x * 0.06, y * 0.06, 4);
          const stain = fbm(x * 0.012 + 3, y * 0.012 + 9, 3);
          const lowerDamp = Math.pow(y / h, 4.2) * 0.35;
          height[idx] = stucco;

          const base = 222 - (1 - stucco) * 16 - stain * 26 - lowerDamp * 75;
          d[idx * 4] = Math.max(0, Math.min(255, base + 2));
          d[idx * 4 + 1] = Math.max(0, Math.min(255, base));
          d[idx * 4 + 2] = Math.max(0, Math.min(255, base - 8));
          d[idx * 4 + 3] = 255;
        }
      }
    },
    w,
    h,
    true,
    repeatX,
    repeatY
  );

  const normalMap = heightToNormalTexture(height, w, h, 1.5, repeatX, repeatY);

  return new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.91,
    metalness: 0.01,
  });
}

/**
 * 5. Draped Yellow Silk-Crepe Fabric PBR (明黄丝绉路引地布：细密织纹法线 + 丝绸微绒光泽 Sheen)
 */
export function createYellowCrepeFabricPBR() {
  const w = 256;
  const h = 256;
  const height = new Float32Array(w * h);

  const map = makeDataCanvasTexture(
    (d) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = y * w + x;
          // Fine linen/silk crepe weave + subtle micro-crinkle
          const weave = (Math.sin(x * 1.4) * 0.5 + 0.5) * 0.35 + (Math.sin(y * 1.4) * 0.5 + 0.5) * 0.35;
          const crinkle = fbm(x * 0.045, y * 0.045, 3);
          height[idx] = weave * 0.35 + crinkle * 0.65;

          // Rich warm butter-gold silk-crepe (holds fold shadows cleanly under HDRI daylight)
          const v = 0.86 + (crinkle - 0.5) * 0.16 + (weave - 0.35) * 0.06;
          d[idx * 4] = Math.min(255, Math.round(234 * v));
          d[idx * 4 + 1] = Math.min(255, Math.round(202 * v));
          d[idx * 4 + 2] = Math.min(255, Math.round(92 * v));
          d[idx * 4 + 3] = 255;
        }
      }
    },
    w,
    h,
    true,
    5,
    14
  );

  const normalMap = heightToNormalTexture(height, w, h, 2.2, 5, 14);

  return new THREE.MeshPhysicalMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.78,
    metalness: 0.0,
    sheen: 0.35,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xfff0b0),
    side: THREE.DoubleSide,
  });
}

/**
 * 6. Natural Split-Bamboo Strip PBR (天然竹篾纹理：纵向纤维 + 竹节光泽)
 */
export function createBambooStripPBR() {
  const w = 512;
  const h = 128;
  const height = new Float32Array(w * h);

  const map = makeDataCanvasTexture(
    (d) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = y * w + x;
          const fiber = fbm(x * 0.03, y * 0.65, 3);
          const node = Math.exp(-Math.pow(((x % 160) - 80) / 4.5, 2));
          height[idx] = fiber * 0.65 + node * 0.35;

          const baseR = 216 - node * 46 + (fiber - 0.5) * 26;
          const baseG = 178 - node * 42 + (fiber - 0.5) * 22;
          const baseB = 114 - node * 32 + (fiber - 0.5) * 18;
          d[idx * 4] = Math.max(0, Math.min(255, baseR));
          d[idx * 4 + 1] = Math.max(0, Math.min(255, baseG));
          d[idx * 4 + 2] = Math.max(0, Math.min(255, baseB));
          d[idx * 4 + 3] = 255;
        }
      }
    },
    w,
    h,
    true,
    4,
    1
  );

  const normalMap = heightToNormalTexture(height, w, h, 1.8, 4, 1);

  return new THREE.MeshPhysicalMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.46,
    metalness: 0.04,
    clearcoat: 0.22,
    clearcoatRoughness: 0.48,
    side: THREE.DoubleSide,
  });
}

/**
 * 7. Brushed Gold Mirror Acrylic / Brass Cloud Plaque PBR (拉丝镜面金云片)
 */
export function createBrushedGoldPBR() {
  const w = 256;
  const h = 256;
  const height = new Float32Array(w * h);

  const roughnessMap = makeDataCanvasTexture(
    (d) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = y * w + x;
          const streak = fbm(x * 0.04, y * 0.45, 2);
          height[idx] = streak;
          const v = Math.round((0.18 + streak * 0.16) * 255);
          d[idx * 4] = d[idx * 4 + 1] = d[idx * 4 + 2] = v;
          d[idx * 4 + 3] = 255;
        }
      }
    },
    w,
    h,
    false,
    2,
    2
  );

  const normalMap = heightToNormalTexture(height, w, h, 0.45, 2, 2);

  return new THREE.MeshPhysicalMaterial({
    color: 0xf4c960,
    metalness: 0.88,
    roughnessMap,
    roughness: 1.0,
    normalMap,
    normalScale: new THREE.Vector2(0.3, 0.3),
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
  });
}

/**
 * 8. Clay Roof Tile PBR (小青瓦哑光陶土质感)
 */
export function createClayTilePBR() {
  const w = 256;
  const h = 256;
  const height = new Float32Array(w * h);
  const map = makeDataCanvasTexture(
    (d) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = y * w + x;
          const g = fbm(x * 0.07, y * 0.07, 3);
          height[idx] = g;
          const v = 54 + (g - 0.5) * 24;
          d[idx * 4] = v;
          d[idx * 4 + 1] = v + 2;
          d[idx * 4 + 2] = v + 5;
          d[idx * 4 + 3] = 255;
        }
      }
    },
    w,
    h,
    true,
    1,
    1
  );
  const normalMap = heightToNormalTexture(height, w, h, 1.6, 1, 1);

  return new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.78,
    metalness: 0.06,
  });
}

/**
 * 9. Soft Contact Shadow Radial Decal (接地环境阴影贴片，增强物体落地实感)
 */
let cachedShadowTex = null;
export function createContactShadowMesh(radiusX, radiusZ, opacity = 0.42) {
  if (!cachedShadowTex) {
    const c = createCanvas(128, 128);
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, 'rgba(12, 10, 8, 0.9)');
    grad.addColorStop(0.55, 'rgba(12, 10, 8, 0.42)');
    grad.addColorStop(1, 'rgba(12, 10, 8, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    cachedShadowTex = new THREE.CanvasTexture(c);
  }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2),
    new THREE.MeshBasicMaterial({
      map: cachedShadowTex,
      transparent: true,
      opacity,
      depthWrite: false,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}
