import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * True Botanical 3D Flora & 3D Split-Bamboo Installation Library
 * Replaces low-poly spheres/cones with multi-petal cupped roses, ruffled dahlias,
 * arched compound fern sprays, beaded hanging amaranthus, and real multi-strand bamboo slats.
 */

function safeMerge(parts) {
  const normalized = parts.map((g) => {
    const nonIdx = g.index ? g.toNonIndexed() : g.clone();
    if (!nonIdx.attributes.normal) nonIdx.computeVertexNormals();
    // Strip any extra attributes so all geometries share identical attribute keys
    for (const key of Object.keys(nonIdx.attributes)) {
      if (key !== 'position' && key !== 'normal' && key !== 'uv') {
        nonIdx.deleteAttribute(key);
      }
    }
    return nonIdx;
  });
  const merged = mergeGeometries(normalized, false);
  parts.forEach((p) => p.dispose());
  normalized.forEach((n) => n.dispose());
  return merged;
}

// ---------------------------------------------------------------------------
// 1. Curved Organic Cupped Petal Mesh Builder (single petal, merged into blooms)
// ---------------------------------------------------------------------------
function buildCuppedPetalGeo(length = 0.058, width = 0.044, cup = 0.014, curl = 0.016) {
  const segU = 4;
  const segV = 5;
  const geo = new THREE.PlaneGeometry(width, length, segU, segV);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i); // -w/2 .. w/2
    const y = pos.getY(i); // -l/2 .. l/2
    const u = Math.max(-1, Math.min(1, x / (width * 0.5))); // -1 .. 1
    const v = Math.max(0, Math.min(1, (y + length * 0.5) / length)); // 0 (base) .. 1 (tip)

    // Taper narrow at base, broad at 0.65, softly rounded at tip
    const profile = Math.sin(Math.pow(v, 0.72) * Math.PI) * 0.92 + 0.08 * (1 - v);
    const nx = x * profile;
    const ny = v * length; // pivot at base (y=0)

    // Cupping across width + gentle outward curl near tip
    const cupZ = (1 - u * u) * cup * Math.sin(v * Math.PI);
    const tipCurl = -Math.pow(v, 2.4) * curl;
    const nz = cupZ + tipCurl;

    pos.setXYZ(i, nx, ny, nz);
  }
  geo.computeVertexNormals();
  return geo;
}

// Cached merged geometries for high-FPS instancing & crisp silhouettes
let cachedRoseGeo = null;
let cachedDahliaGeo = null;
let cachedFernSprayGeo = null;
let cachedAmaranthusGeo = null;

/**
 * 18-petal multi-whorl Garden Rose (橙黄重瓣玫瑰)
 */
export function getRoseGeometry() {
  if (cachedRoseGeo) return cachedRoseGeo;
  const parts = [];

  // 3 concentric whorls: inner tight bud -> mid cupped -> outer reflexed
  const whorls = [
    { count: 5, len: 0.036, wid: 0.03, tilt: 0.32, r: 0.006, y: 0.008, curl: 0.005 },
    { count: 6, len: 0.048, wid: 0.04, tilt: 0.68, r: 0.013, y: 0.004, curl: 0.014 },
    { count: 7, len: 0.058, wid: 0.048, tilt: 1.08, r: 0.02, y: 0.0, curl: 0.024 },
  ];

  whorls.forEach((w, wi) => {
    for (let i = 0; i < w.count; i++) {
      const angle = (i / w.count) * Math.PI * 2 + wi * 0.55;
      const g = buildCuppedPetalGeo(w.len, w.wid, 0.012, w.curl);
      g.rotateX(w.tilt);
      g.translate(0, w.y, w.r);
      g.rotateY(angle);
      parts.push(g);
    }
  });

  cachedRoseGeo = safeMerge(parts);
  return cachedRoseGeo;
}

/**
 * 24-petal multi-tiered Marigold / Dahlia rosette (万寿菊/大丽花)
 */
export function getDahliaGeometry() {
  if (cachedDahliaGeo) return cachedDahliaGeo;
  const parts = [];

  const tiers = [
    { count: 7, len: 0.032, wid: 0.016, tilt: 0.42, r: 0.007, y: 0.014 },
    { count: 8, len: 0.046, wid: 0.02, tilt: 0.85, r: 0.013, y: 0.007 },
    { count: 10, len: 0.058, wid: 0.022, tilt: 1.25, r: 0.018, y: 0.0 },
  ];

  tiers.forEach((t, ti) => {
    for (let i = 0; i < t.count; i++) {
      const angle = (i / t.count) * Math.PI * 2 + ti * 0.4;
      const g = buildCuppedPetalGeo(t.len, t.wid, 0.008, 0.012);
      g.rotateX(t.tilt);
      g.translate(0, t.y, t.r);
      g.rotateY(angle);
      parts.push(g);
    }
  });

  cachedDahliaGeo = safeMerge(parts);
  return cachedDahliaGeo;
}

/**
 * Arched Compound Asparagus Fern Spray (自然弯曲的文竹/蓬莱松羽叶枝)
 */
export function getFernSprayGeometry() {
  if (cachedFernSprayGeo) return cachedFernSprayGeo;
  const parts = [];

  // Curved rachis stem
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.16, 0.05),
    new THREE.Vector3(0, 0.3, 0.16),
    new THREE.Vector3(0, 0.38, 0.31),
  ]);
  const stem = new THREE.TubeGeometry(curve, 10, 0.0035, 5, false);
  parts.push(stem);

  // Paired delicate leaflets along the arched stem
  const pairs = 11;
  for (let i = 1; i <= pairs; i++) {
    const t = i / (pairs + 0.5);
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const taper = Math.sin(t * Math.PI) * 0.85 + 0.2;
    const leafLen = 0.095 * taper;
    const leafWid = 0.022 * taper;

    for (const side of [-1, 1]) {
      const leaf = buildCuppedPetalGeo(leafLen, leafWid, 0.004, 0.012);
      leaf.rotateX(Math.PI * 0.42);
      leaf.rotateY(side * (Math.PI * 0.36 + t * 0.15));
      leaf.rotateZ(side * -0.25);
      // Slight pitch following stem tangent
      leaf.rotateX(Math.atan2(tan.z, tan.y) * 0.45);
      leaf.translate(pt.x, pt.y, pt.z);
      parts.push(leaf);
    }
  }

  cachedFernSprayGeo = safeMerge(parts);
  return cachedFernSprayGeo;
}

/**
 * Beaded Hanging Amaranthus Strand (垂丝尾穗苋: 自然垂落的绒球串)
 */
export function getAmaranthusGeometry() {
  if (cachedAmaranthusGeo) return cachedAmaranthusGeo;
  const parts = [];

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.015, -0.16, 0.012),
    new THREE.Vector3(-0.012, -0.34, 0.025),
    new THREE.Vector3(0.01, -0.52, 0.018),
  ]);
  const stem = new THREE.TubeGeometry(curve, 12, 0.0028, 4, false);
  parts.push(stem);

  const beads = 26;
  for (let i = 0; i < beads; i++) {
    const t = i / (beads - 1);
    const pt = curve.getPointAt(t);
    const r = (0.018 * (1 - t * 0.72) + 0.004) * (0.85 + (i % 3) * 0.12);
    const floret = new THREE.IcosahedronGeometry(r, 0);
    floret.scale(1.15, 0.85, 1.15);
    const a = i * 2.1;
    floret.translate(pt.x + Math.cos(a) * r * 0.45, pt.y, pt.z + Math.sin(a) * r * 0.45);
    parts.push(floret);
  }

  cachedAmaranthusGeo = safeMerge(parts);
  return cachedAmaranthusGeo;
}

// ---------------------------------------------------------------------------
// 2. Shared Botanical PBR Materials (Subtle velvety petal sheen, non-plastic)
// ---------------------------------------------------------------------------
let floralMats = null;
function getFloralMaterials() {
  if (floralMats) return floralMats;
  const makePetalMat = (hex, sheenHex) =>
    new THREE.MeshPhysicalMaterial({
      color: hex,
      roughness: 0.68,
      metalness: 0.0,
      sheen: 0.55,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(sheenHex),
      side: THREE.DoubleSide,
    });

  floralMats = {
    tangerineRose: makePetalMat(0xea641b, 0xffb36b),
    apricotRose: makePetalMat(0xf48b28, 0xffd08a),
    saffronYellow: makePetalMat(0xf6be2c, 0xfff0a3),
    butterYellow: makePetalMat(0xf7dc6f, 0xfff8cf),
    vermilionAccent: makePetalMat(0xcf3d1e, 0xff8a65),
    amaranthusOrange: makePetalMat(0xd95f18, 0xffa65c),
    amaranthusGold: makePetalMat(0xe59c24, 0xffd97d),
    fernDeep: new THREE.MeshStandardMaterial({
      color: 0x3b6324,
      roughness: 0.74,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
    fernBright: new THREE.MeshStandardMaterial({
      color: 0x5c852e,
      roughness: 0.76,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
    berryGlossy: new THREE.MeshPhysicalMaterial({
      color: 0xb81d18,
      roughness: 0.22,
      clearcoat: 0.75,
      clearcoatRoughness: 0.15,
    }),
    tulleOrganza: new THREE.MeshPhysicalMaterial({
      color: 0xf4bfa0,
      transparent: true,
      opacity: 0.38,
      roughness: 0.85,
      sheen: 0.7,
      sheenColor: new THREE.Color(0xffe7d6),
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  };
  return floralMats;
}

/**
 * High-Craft Botanical Floral Arrangement (高品质多品种花艺组)
 */
export function createBotanicalArrangement({
  scale = 1,
  bloomCount = 26,
  fernCount = 16,
  hanging = false,
  berries = true,
  tulle = false,
  seed = 1,
} = {}) {
  const group = new THREE.Group();
  const mats = getFloralMaterials();
  const roseGeo = getRoseGeometry();
  const dahliaGeo = getDahliaGeometry();
  const fernGeo = getFernSprayGeometry();
  const amaranthusGeo = getAmaranthusGeometry();

  const rand = (n) => {
    const x = Math.sin(seed * 91.7 + n * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };

  const bloomPalette = [
    mats.tangerineRose,
    mats.apricotRose,
    mats.saffronYellow,
    mats.butterYellow,
    mats.vermilionAccent,
  ];

  // 1. Natural mound of layered Roses & Dahlias facing organically outward
  for (let i = 0; i < bloomCount; i++) {
    const t = i / bloomCount;
    const angle = i * 2.39996 + seed * 1.1;
    const r = 0.05 + Math.sqrt(t) * 0.42;
    const y = (1 - t * 0.82) * 0.34 + (rand(i * 3) - 0.5) * 0.07;

    const isRose = i % 5 !== 0;
    const bloom = new THREE.Mesh(isRose ? roseGeo : dahliaGeo, bloomPalette[i % bloomPalette.length]);
    bloom.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r * 0.82);

    // Orient bloom outward from mound center like real florist foam placement
    const tiltOut = 0.25 + t * 0.78;
    bloom.rotation.order = 'YXZ';
    bloom.rotation.y = -angle + Math.PI / 2;
    bloom.rotation.x = tiltOut;
    bloom.rotation.z = (rand(i * 7) - 0.5) * 0.4;

    const s = 0.82 + rand(i * 11) * 0.52;
    bloom.scale.setScalar(s);
    bloom.castShadow = true;
    bloom.receiveShadow = true;
    group.add(bloom);
  }

  // 2. Feathery Asparagus Fern sprays arching gracefully out of the arrangement
  for (let f = 0; f < fernCount; f++) {
    const angle = (f / fernCount) * Math.PI * 2 + rand(f * 13) * 0.4;
    const r = 0.14 + rand(f * 17) * 0.24;
    const fern = new THREE.Mesh(fernGeo, f % 2 === 0 ? mats.fernDeep : mats.fernBright);
    fern.position.set(Math.cos(angle) * r, 0.08 + rand(f * 19) * 0.18, Math.sin(angle) * r * 0.85);
    fern.rotation.order = 'YXZ';
    fern.rotation.y = -angle + Math.PI / 2;
    fern.rotation.x = 0.15 + rand(f * 23) * 0.55;
    fern.scale.setScalar(0.85 + rand(f * 29) * 0.55);
    fern.castShadow = true;
    group.add(fern);
  }

  // 3. Glossy crimson Hypericum berry sprigs (红豆点缀)
  if (berries) {
    const berryGeo = new THREE.SphereGeometry(0.015, 8, 6);
    for (let b = 0; b < 4; b++) {
      const a = b * 1.6 + seed;
      const bx = Math.cos(a) * 0.26;
      const bz = Math.sin(a) * 0.22;
      const by = 0.22 + (b % 2) * 0.08;
      for (let k = 0; k < 4; k++) {
        const berry = new THREE.Mesh(berryGeo, mats.berryGlossy);
        berry.position.set(
          bx + (rand(b * 10 + k) - 0.5) * 0.07,
          by + (rand(b * 20 + k) - 0.5) * 0.06,
          bz + (rand(b * 30 + k) - 0.5) * 0.07
        );
        group.add(berry);
      }
    }
  }

  // 4. Beaded Hanging Amaranthus cascades (垂丝尾穗苋)
  if (hanging) {
    for (let h = 0; h < 6; h++) {
      const strand = new THREE.Mesh(
        amaranthusGeo,
        h % 3 === 0 ? mats.amaranthusGold : mats.amaranthusOrange
      );
      strand.position.set(
        (h - 2.5) * 0.095 + (rand(h * 5) - 0.5) * 0.04,
        0.04 + (h % 2) * 0.05,
        0.08 + (rand(h * 9) - 0.5) * 0.14
      );
      strand.scale.set(1, 0.78 + rand(h * 15) * 0.58, 1);
      strand.rotation.y = rand(h * 21) * Math.PI * 2;
      strand.castShadow = true;
      group.add(strand);
    }
  }

  // 5. Soft gathered Peach Organza Tulle base (香槟粉软纱托底)
  if (tulle) {
    for (let t = 0; t < 4; t++) {
      const a = (t / 4) * Math.PI * 2 + seed;
      const ruffle = new THREE.Mesh(new THREE.TorusKnotGeometry(0.14, 0.045, 28, 6, 2, 3), mats.tulleOrganza);
      ruffle.scale.set(1.4, 0.32, 1.1);
      ruffle.position.set(Math.cos(a) * 0.18, 0.04, Math.sin(a) * 0.14);
      ruffle.rotation.y = a;
      group.add(ruffle);
    }
  }

  group.scale.setScalar(scale);
  return group;
}

// ---------------------------------------------------------------------------
// 3. True 3D Multi-Strand Woven Bamboo Ribbon (实心三维竹篾束 + 捆扎竹节)
// ---------------------------------------------------------------------------
export function create3DWovenBambooRibbon(points, width = 0.44, strandCount = 7, material) {
  const ribbonGroup = new THREE.Group();
  const baseCurve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const upRef = new THREE.Vector3(0, 1, 0.22).normalize();
  const sampleCount = 44;

  // Build individual parallel curved 3D bamboo strips with tiny air gaps between them
  for (let s = 0; s < strandCount; s++) {
    const frac = strandCount === 1 ? 0 : s / (strandCount - 1) - 0.5; // -0.5 .. +0.5
    const stripPts = [];

    for (let i = 0; i <= sampleCount; i++) {
      const t = i / sampleCount;
      const pt = baseCurve.getPointAt(t);
      const tan = baseCurve.getTangentAt(t).normalize();
      const side = new THREE.Vector3().crossVectors(tan, upRef).normalize();
      if (side.lengthSq() < 0.01) side.set(1, 0, 0);
      const binorm = new THREE.Vector3().crossVectors(side, tan).normalize();

      // Gentle width fan-out in the middle, slight organic wave per strand
      const localW = width * (0.72 + 0.34 * Math.sin(t * Math.PI));
      const offsetSide = frac * localW;
      const microDepth = Math.sin(t * Math.PI * 3 + s * 0.7) * 0.012;

      stripPts.push(
        pt.clone().addScaledVector(side, offsetSide).addScaledVector(binorm, microDepth)
      );
    }

    const stripCurve = new THREE.CatmullRomCurve3(stripPts);
    const tubeGeo = new THREE.TubeGeometry(stripCurve, 56, 0.011, 5, false);
    // Flatten slightly into a crisp split-bamboo slat look
    const stripMesh = new THREE.Mesh(tubeGeo, material);
    stripMesh.castShadow = true;
    stripMesh.receiveShadow = true;
    ribbonGroup.add(stripMesh);
  }

  // Add subtle cross-tie bindings every ~18% along the ribbon length (竹篾捆扎横箍)
  const tieMat = new THREE.MeshStandardMaterial({ color: 0x9b7440, roughness: 0.72 });
  for (const t of [0.16, 0.38, 0.62, 0.84]) {
    const pt = baseCurve.getPointAt(t);
    const tan = baseCurve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tan, upRef).normalize();
    const localW = width * (0.72 + 0.34 * Math.sin(t * Math.PI)) * 1.03;

    const tie = new THREE.Mesh(new THREE.BoxGeometry(localW, 0.026, 0.032), tieMat);
    tie.position.copy(pt);
    const m = new THREE.Matrix4().makeBasis(
      side,
      new THREE.Vector3().crossVectors(tan, side).normalize(),
      tan
    );
    tie.quaternion.setFromRotationMatrix(m);
    ribbonGroup.add(tie);
  }

  return ribbonGroup;
}

// ---------------------------------------------------------------------------
// 4. High-Craft 3D Sago Palm (精细苏铁盆栽：釉面翻沿花盆 + 羽状拱形铁树叶)
// ---------------------------------------------------------------------------
export function createDetailedSagoPalm(scale = 1) {
  const palm = new THREE.Group();

  // Lathe-turned ceramic planter with rim & foot
  const potProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.25, 0.0),
    new THREE.Vector2(0.27, 0.05),
    new THREE.Vector2(0.35, 0.42),
    new THREE.Vector2(0.39, 0.46),
    new THREE.Vector2(0.38, 0.51),
    new THREE.Vector2(0.32, 0.51),
    new THREE.Vector2(0.31, 0.43),
  ];
  const pot = new THREE.Mesh(
    new THREE.LatheGeometry(potProfile, 28),
    new THREE.MeshPhysicalMaterial({
      color: 0x2a2b2d,
      roughness: 0.42,
      clearcoat: 0.35,
      clearcoatRoughness: 0.3,
    })
  );
  pot.castShadow = true;
  pot.receiveShadow = true;
  palm.add(pot);

  // Soil bed & fibrous palm trunk crown
  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.31, 0.3, 0.06, 20),
    new THREE.MeshStandardMaterial({ color: 0x2c2219, roughness: 0.96 })
  );
  soil.position.y = 0.43;
  palm.add(soil);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.14, 0.26, 14),
    new THREE.MeshStandardMaterial({ color: 0x4b3827, roughness: 0.92 })
  );
  trunk.position.y = 0.54;
  palm.add(trunk);

  // 20 arched pinnate sago fronds
  const frondGeo = getFernSprayGeometry();
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x264c1f,
    roughness: 0.58,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });

  const frondCount = 20;
  for (let i = 0; i < frondCount; i++) {
    const tier = i % 2;
    const angle = (i / frondCount) * Math.PI * 2 + tier * 0.15;
    const f = new THREE.Mesh(frondGeo, frondMat);
    f.position.set(0, 0.62 + tier * 0.05, 0);
    f.rotation.order = 'YXZ';
    f.rotation.y = angle;
    f.rotation.x = 0.38 + tier * 0.36;
    f.scale.set(1.55, 2.35 - tier * 0.2, 2.35 - tier * 0.2);
    f.castShadow = true;
    palm.add(f);
  }

  palm.scale.setScalar(scale);
  return palm;
}
