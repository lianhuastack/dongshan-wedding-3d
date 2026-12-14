import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  createSachetSignTexture,
  createMomentSignTexture,
  createOilPaperUmbrellaTexture,
} from './textures.js?v=2';
import {
  createYellowCrepeFabricPBR,
  createBambooStripPBR,
  createBrushedGoldPBR,
  createClayTilePBR,
  createAgedTimberPBR,
  createContactShadowMesh,
} from './pbr-materials.js';

/**
 * Full-Courtyard High-Craft Wedding Decor:
 * - Main Stage Hero GLB exported from Blender 5.3.1 (grand 11-13 strand calligraphic bamboo ribbons,
 *   beveled gold clouds, sculpted silk-crepe yellow aisle, curved clay tiles, river pebbles, brass uplights)
 * - 7 distinct photographic floral cutout textures composed in multi-depth back/mid/front layers (zero repetition!)
 * - 6 distinct photographic Chinese porcelain & embroidered hanging sachets on knotted bamboo rack
 * - 6 distinct photographic traditional Chinese painted fans suspended across the East white wall
 * - 6 distinct photographic Chinese tea & NFC fruit juice bottles on a 2-tier wooden display stand
 */
export function buildWeddingDecor(scene) {
  const group = new THREE.Group();
  group.name = 'WeddingDecor';

  const swayItems = [];
  const uplights = [];

  // All alpha-cutout photographic cards live in this group so GTAOPass skips their quad bounds
  const floralCardsGroup = new THREE.Group();
  floralCardsGroup.name = 'PhotographicAlphaCards';
  group.add(floralCardsGroup);

  const bambooPBR = createBambooStripPBR();
  const brushedGoldPBR = createBrushedGoldPBR();
  const yellowClothPBR = createYellowCrepeFabricPBR();
  const clayTilePBR = createClayTilePBR();
  const darkWoodPBR = createAgedTimberPBR(1.2, 1.2);

  const palette = {
    bambooPole: new THREE.MeshStandardMaterial({ color: 0xcba668, roughness: 0.58 }),
    bambooNode: new THREE.MeshStandardMaterial({ color: 0x9b7740, roughness: 0.68 }),
    ropeLash: new THREE.MeshStandardMaterial({ color: 0xb69566, roughness: 0.9 }),
    rusticTable: new THREE.MeshStandardMaterial({ color: 0x8e765c, roughness: 0.72 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc9a452, metalness: 0.85, roughness: 0.28 }),
  };

  // =========================================================
  // 1. LOAD BLENDER 5.3.1 HERO GLB (主仪式台大气飘逸竹编与精模)
  // =========================================================
  const gltfLoader = new GLTFLoader();
  gltfLoader.load(
    './assets/models/main_stage_hero.glb',
    (gltf) => {
      const heroRoot = gltf.scene;
      heroRoot.name = 'BlenderMainStageHero';

      heroRoot.traverse((child) => {
        if (!child.isMesh) return;
        child.castShadow = true;
        child.receiveShadow = true;

        const matName = child.material?.name || '';
        if (matName.startsWith('YellowSilkCrepe')) {
          child.material = yellowClothPBR;
        } else if (matName.startsWith('SplitBamboo')) {
          child.material = bambooPBR;
        } else if (matName.startsWith('BrushedGoldCloud')) {
          child.material = brushedGoldPBR;
        } else if (matName.startsWith('ClayRoofTile')) {
          child.material = clayTilePBR;
        }
      });

      group.add(heroRoot);
    },
    undefined,
    (err) => {
      console.error('Failed to load Blender main_stage_hero.glb:', err);
    }
  );

  // =========================================================
  // 1B. LOAD POLY HAVEN CC0 RECOLORED 3D SCANNED FLORAL BOUQUETS
  // =========================================================
  function loadPolyHavenBouquets(url, placements) {
    gltfLoader.load(
      url,
      (gltf) => {
        const root = gltf.scene;
        root.traverse((child) => {
          if (!child.isMesh) return;
          // Hide any flat ground-helper discs embedded in Poly Haven scan files
          child.geometry.computeBoundingBox();
          const bb = child.geometry.boundingBox;
          const size = bb ? bb.getSize(new THREE.Vector3()) : new THREE.Vector3(1, 1, 1);
          if (size.y < 0.015 && (size.x > 0.15 || size.z > 0.15)) {
            child.visible = false;
            return;
          }
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            child.material.side = THREE.DoubleSide;
            if (child.material.transparent) {
              child.material.alphaTest = 0.45;
              child.material.transparent = false;
              child.material.depthWrite = true;
            }
          }
        });
        for (const p of placements) {
          const clone = root.clone(true);
          clone.position.set(p.x, p.y, p.z);
          clone.rotation.y = p.ry || 0;
          clone.scale.setScalar(p.s || 0.38);
          group.add(clone);
        }
      },
      undefined,
      (err) => console.error(`Failed to load ${url}:`, err)
    );
  }

  // Tuck 3D CC0 scanned floral mounds tightly into left/right floral clusters (keeping yellow aisle 100% clean!)
  loadPolyHavenBouquets('./assets/models/polyhaven_floral_a.glb', [
    { x: -2.45, y: 0.42, z: -4.48, ry: 0.4, s: 0.42 },
    { x: -1.98, y: 0.01, z: -2.55, ry: 1.1, s: 0.36 },
    { x:  2.02, y: 0.01, z: -0.35, ry: 2.4, s: 0.36 },
    { x: -2.02, y: 0.01, z:  1.85, ry: 3.6, s: 0.36 },
  ]);
  loadPolyHavenBouquets('./assets/models/polyhaven_floral_b.glb', [
    { x:  2.45, y: 0.42, z: -4.58, ry: -0.6, s: 0.42 },
    { x:  1.98, y: 0.01, z: -2.65, ry: 1.8, s: 0.36 },
    { x: -2.05, y: 0.01, z: -0.45, ry: 0.5, s: 0.36 },
    { x:  2.02, y: 0.01, z:  1.75, ry: 2.9, s: 0.36 },
  ]);

  // =========================================================
  // 2. PHOTOGRAPHIC TEXTURE LIBRARY (7 花艺 + 6 香囊 + 6 团扇 + 6 茶饮)
  // =========================================================
  const texLoader = new THREE.TextureLoader();

  function makeAlphaAsset(url, aspect, alphaTest = 0.36, roughness = 0.78) {
    const tex = texLoader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      alphaTest,
      transparent: false,
      depthWrite: true,
      roughness,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const depthMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: tex,
      alphaTest,
    });
    return { tex, aspect, mat, depthMat };
  }

  // 7 distinct photographic floral assets
  const florals = {
    roofAsym: makeAlphaAsset('./assets/textures/floral_roof_asym.png', 1092 / 679),
    centerVert: makeAlphaAsset('./assets/textures/floral_center_vert.png', 673 / 1176),
    hanging: makeAlphaAsset('./assets/textures/floral_hanging.png', 970 / 624),
    mound: makeAlphaAsset('./assets/textures/floral_mound.png', 935 / 643),
    moundGold: makeAlphaAsset('./assets/textures/floral_mound_gold.png', 1051 / 638),
    aisle: makeAlphaAsset('./assets/textures/floral_aisle.png', 1130 / 559),
    fernFan: makeAlphaAsset('./assets/textures/floral_fern_fan.png', 980 / 721),
  };

  // 6 distinct Chinese porcelain & embroidered hanging sachets
  const sachetAspects = [119 / 621, 118 / 620, 118 / 619, 137 / 622, 195 / 620, 159 / 621];
  const sachetAssets = sachetAspects.map((asp, i) =>
    makeAlphaAsset(`./assets/textures/sachet_${i}.png`, asp, 0.35, 0.55)
  );

  // 6 distinct traditional Chinese painted fans
  const fanAspects = [195 / 393, 190 / 394, 192 / 424, 193 / 393, 194 / 393, 175 / 394];
  const fanAssets = fanAspects.map((asp, i) =>
    makeAlphaAsset(`./assets/textures/fan_${i}.png`, asp, 0.35, 0.72)
  );

  // 6 distinct Chinese tea & NFC fruit juice bottles
  const drinkAspects = [147 / 421, 147 / 422, 146 / 419, 146 / 421, 146 / 422, 146 / 421];
  const drinkAssets = drinkAspects.map((asp, i) =>
    makeAlphaAsset(`./assets/textures/drink_${i}.png`, asp, 0.35, 0.32)
  );

  // Gently curved card plane so photographic cutouts wrap organically in 3D space
  function createCurvedCardGeo(width, height, curveDepth = 0.12, flipX = false) {
    const geo = new THREE.PlaneGeometry(width, height, 10, 4);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const nx = x / (width * 0.5);
      pos.setZ(i, -nx * nx * curveDepth);
      if (flipX) {
        uv.setX(i, 1.0 - uv.getX(i));
      }
    }
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Composes a UNIQUE multi-layered 3D floral arrangement from distinct back/mid/front assets
   * Every layer has its own texture, depth offset, angle, and optional horizontal flip so NO two clusters repeat!
   */
  function createLayeredFloral(layersSpec, rotY = 0) {
    const cluster = new THREE.Group();
    for (const spec of layersSpec) {
      const asset = florals[spec.key];
      const h = spec.h;
      const w = h * asset.aspect;
      const geo = createCurvedCardGeo(w, h, spec.curve ?? 0.14, !!spec.flipX);
      const mesh = new THREE.Mesh(geo, asset.mat);
      mesh.customDepthMaterial = asset.depthMat;
      mesh.position.set(spec.dx ?? 0, (spec.dy ?? 0) + h * 0.5, spec.dz ?? 0);
      mesh.rotation.set(spec.rx ?? 0, spec.ry ?? 0, spec.rz ?? 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      cluster.add(mesh);
    }
    cluster.rotation.y = rotY;
    return cluster;
  }

  // =========================================================
  // 3. HERO MAIN STAGE — DISTINCT LAYERED FLORAL COMPOSITIONS
  // =========================================================
  // 1) Top Roof-Eave Asymmetric Cascade (屋檐主花艺: 右掠绣球垂丝 + 后景文竹羽扇)
  const roofFloral = createLayeredFloral(
    [
      { key: 'fernFan', h: 1.55, dx: 0.25, dy: 0.18, dz: -0.22, ry: -0.15, curve: 0.2 },
      { key: 'roofAsym', h: 1.62, dx: 0.0, dy: 0.0, dz: 0.02, ry: -0.05, curve: 0.18 },
    ],
    -0.06
  );
  roofFloral.position.set(1.08, 2.78, -3.95);
  floralCardsGroup.add(roofFloral);

  // 2) Left-Center Tall Vertical Floating Centerpiece (左中立体主花艺: 跳舞兰 + 橙红玫瑰 + 垂丝缎带)
  const centerFloral = createLayeredFloral(
    [
      { key: 'fernFan', h: 1.25, dx: -0.1, dy: 0.12, dz: -0.18, ry: 0.22, flipX: true, curve: 0.16 },
      { key: 'centerVert', h: 1.48, dx: 0.0, dy: -0.18, dz: 0.02, ry: 0.08, curve: 0.12 },
    ],
    0.12
  );
  centerFloral.position.set(-0.92, 1.12, -4.62);
  floralCardsGroup.add(centerFloral);

  // 3) Stage Left Ground Mound (主舞台左侧大花堆: 橙红大丽花 + 香槟纱 + 侧翼文竹 + 低矮前景跳色)
  const stageLeftFloral = createLayeredFloral(
    [
      { key: 'fernFan', h: 1.22, dx: -0.18, dy: 0.12, dz: -0.24, ry: 0.35, curve: 0.16 },
      { key: 'mound', h: 1.18, dx: 0.0, dy: 0.0, dz: 0.0, ry: 0.12, curve: 0.16 },
      { key: 'aisle', h: 0.72, dx: 0.26, dy: -0.02, dz: 0.22, ry: -0.35, flipX: true, curve: 0.1 },
    ],
    0.22
  );
  stageLeftFloral.position.set(-2.25, 0.38, -4.45);
  floralCardsGroup.add(stageLeftFloral);

  // 4) Stage Right Ground Mound (主舞台右侧大花堆: 金黄杏色玫瑰堆 — 与左侧完全不同品种与形态!)
  const stageRightFloral = createLayeredFloral(
    [
      { key: 'fernFan', h: 1.28, dx: 0.2, dy: 0.14, dz: -0.22, ry: -0.32, flipX: true, curve: 0.16 },
      { key: 'moundGold', h: 1.22, dx: 0.0, dy: 0.0, dz: 0.0, ry: -0.14, curve: 0.16 },
      { key: 'mound', h: 0.74, dx: -0.28, dy: -0.02, dz: 0.2, ry: 0.48, flipX: true, curve: 0.12 },
    ],
    -0.24
  );
  stageRightFloral.position.set(2.25, 0.38, -4.58);
  floralCardsGroup.add(stageRightFloral);

  // 5) Step Inner-Left Accent Cluster (台阶内侧小景: 矮生万寿菊与跳舞兰)
  const stepInnerLeft = createLayeredFloral(
    [
      { key: 'fernFan', h: 0.88, dx: -0.08, dy: 0.08, dz: -0.14, ry: 0.28, curve: 0.12 },
      { key: 'aisle', h: 0.78, dx: 0.0, dy: 0.0, dz: 0.04, ry: 0.05, curve: 0.12 },
    ],
    0.16
  );
  stepInnerLeft.position.set(-1.38, 0.38, -5.02);
  floralCardsGroup.add(stepInnerLeft);

  // =========================================================
  // 4. 6 UNIQUE AISLE-SIDE LAYERED FLORAL CLUSTERS + UPLIGHTS
  // =========================================================
  const aisleRecipes = [
    {
      x: -1.68, z: -2.55, ry: 0.28,
      layers: [
        { key: 'fernFan', h: 0.96, dx: -0.1, dy: 0.08, dz: -0.18, ry: 0.25 },
        { key: 'moundGold', h: 0.84, dx: 0.0, dy: 0.0, dz: 0.02, ry: 0.0 },
      ],
    },
    {
      x: 1.68, z: -2.65, ry: -0.28,
      layers: [
        { key: 'fernFan', h: 0.94, dx: 0.12, dy: 0.08, dz: -0.16, ry: -0.3, flipX: true },
        { key: 'aisle', h: 0.82, dx: 0.0, dy: 0.0, dz: 0.02, ry: 0.05 },
      ],
    },
    {
      x: -1.78, z: -0.45, ry: 0.22,
      layers: [
        { key: 'fernFan', h: 0.98, dx: -0.08, dy: 0.1, dz: -0.16, ry: -0.2, flipX: true },
        { key: 'mound', h: 0.88, dx: 0.0, dy: 0.0, dz: 0.02, ry: 0.08, flipX: true },
      ],
    },
    {
      x: 1.72, z: -0.35, ry: -0.22,
      layers: [
        { key: 'fernFan', h: 0.92, dx: 0.1, dy: 0.06, dz: -0.18, ry: 0.25 },
        { key: 'moundGold', h: 0.86, dx: 0.0, dy: 0.0, dz: 0.02, ry: -0.1, flipX: true },
      ],
    },
    {
      x: -1.72, z: 1.85, ry: 0.18,
      layers: [
        { key: 'fernFan', h: 0.95, dx: -0.12, dy: 0.08, dz: -0.16, ry: 0.35 },
        { key: 'aisle', h: 0.86, dx: 0.0, dy: 0.0, dz: 0.02, ry: -0.08, flipX: true },
      ],
    },
    {
      x: 1.75, z: 1.75, ry: -0.18,
      layers: [
        { key: 'fernFan', h: 0.98, dx: 0.08, dy: 0.08, dz: -0.16, ry: -0.25, flipX: true },
        { key: 'mound', h: 0.86, dx: 0.0, dy: 0.0, dz: 0.02, ry: 0.12 },
      ],
    },
  ];

  for (const item of aisleRecipes) {
    const fl = createLayeredFloral(item.layers, item.ry);
    fl.position.set(item.x, 0.0, item.z);
    floralCardsGroup.add(fl);

    const flShadow = createContactShadowMesh(0.76, 0.58, 0.44);
    flShadow.position.set(item.x, 0.007, item.z);
    group.add(flShadow);

    const lampX = item.x * 0.86;
    const lampZ = item.z - 0.24;
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.048, 16),
      new THREE.MeshBasicMaterial({ color: 0xffe2a8 })
    );
    lens.rotation.x = -Math.PI / 2;
    lens.position.set(lampX, 0.114, lampZ);
    group.add(lens);

    const uLight = new THREE.PointLight(0xffb85c, 0.35, 4.4, 1.7);
    uLight.position.set(lampX, 0.44, lampZ);
    group.add(uLight);
    uplights.push(uLight);
  }

  // =========================================================
  // 5. WEST CORRIDOR: "制香囊处" — PHOTOGRAPHIC SACHETS + DETAILED BAMBOO RACK
  // =========================================================
  const sachetGroup = new THREE.Group();
  sachetGroup.position.set(-5.75, 0.34, -1.65);

  const umbrellaTexCream = createOilPaperUmbrellaTexture('cream');
  const umbrellaTexYellow = createOilPaperUmbrellaTexture('yellow');

  function createOilPaperUmbrella({ radius = 1.45, poleHeight = 2.65, style = 'cream' } = {}) {
    const uGroup = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.032, poleHeight, 14),
      palette.bambooPole
    );
    pole.position.y = poleHeight / 2;
    pole.castShadow = true;
    uGroup.add(pole);

    // Raise umbrella canopy higher up on the pole so ribs sit 100% underneath with ZERO poke-through!
    const canopyHeight = radius * 0.26;
    const canopyCenterY = poleHeight - canopyHeight * 0.15;
    const canopyRimY = canopyCenterY - canopyHeight * 0.5;
    const canopyTex = style === 'yellow' ? umbrellaTexYellow : umbrellaTexCream;
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(radius, canopyHeight, 32, 1, true),
      new THREE.MeshPhysicalMaterial({
        map: canopyTex,
        roughness: 0.62,
        sheen: 0.42,
        sheenColor: new THREE.Color(0xfff4d6),
        side: THREE.DoubleSide,
      })
    );
    canopy.position.y = canopyCenterY;
    canopy.castShadow = true;
    canopy.receiveShadow = true;
    uGroup.add(canopy);

    // Wooden runner hub + 24 bamboo ribs computed geometrically from hub -> underside of rim (guaranteed zero poke-through!)
    const hubY = canopyRimY - radius * 0.12;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.065, 14), palette.bambooNode);
    hub.position.y = hubY;
    uGroup.add(hub);

    const ribMat = new THREE.MeshStandardMaterial({ color: 0xb68b4c, roughness: 0.68 });
    const hubPt = new THREE.Vector3(0, hubY + 0.01, 0);
    const upY = new THREE.Vector3(0, 1, 0);
    for (let r = 0; r < 24; r++) {
      const a = (r / 24) * Math.PI * 2;
      const rimPt = new THREE.Vector3(
        Math.cos(a) * (radius * 0.92),
        canopyRimY - 0.018,
        Math.sin(a) * (radius * 0.92)
      );
      const dir = new THREE.Vector3().subVectors(rimPt, hubPt);
      const ribLen = dir.length();
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, ribLen, 6), ribMat);
      rib.position.copy(hubPt).addScaledVector(dir, 0.5);
      rib.quaternion.setFromUnitVectors(upY, dir.normalize());
      uGroup.add(rib);
    }
    return uGroup;
  }

  // Overhead giant cream oil-paper umbrella (centered in open bay, zero column clipping!)
  const bigUmbrella = createOilPaperUmbrella({ radius: 1.38, poleHeight: 2.76, style: 'cream' });
  bigUmbrella.position.set(-0.35, 0, -0.72);
  sachetGroup.add(bigUmbrella);

  // Two hand-painted yellow oil-paper umbrellas resting cleanly on the courtyard side (zero clipping!)
  const smallU1 = createOilPaperUmbrella({ radius: 0.44, poleHeight: 0.56, style: 'yellow' });
  smallU1.position.set(1.22, -0.02, -0.62);
  smallU1.rotation.set(0.38, 0.25, -0.56);
  sachetGroup.add(smallU1);

  const smallU2 = createOilPaperUmbrella({ radius: 0.41, poleHeight: 0.54, style: 'yellow' });
  smallU2.position.set(0.98, 0.34, -1.32);
  smallU2.rotation.set(0.18, 0.42, -0.44);
  sachetGroup.add(smallU2);

  // Knotted Natural Bamboo Rack with Culm Nodes & Hemp-Rope Lashings (带竹节与麻绳绑结的竹架)
  const rack = new THREE.Group();
  rack.position.set(-0.85, 0, 1.15);
  rack.rotation.y = Math.PI / 2;

  function addBambooPoleWithNodes(len, radius, posVec, rotZ = 0) {
    const bGrp = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.94, radius, len, 14), palette.bambooPole);
    shaft.castShadow = true;
    bGrp.add(shaft);
    const nodeStep = 0.34;
    for (let y = -len / 2 + 0.22; y < len / 2 - 0.15; y += nodeStep) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.02, radius * 0.14, 6, 14), palette.bambooNode);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      bGrp.add(ring);
    }
    bGrp.position.copy(posVec);
    bGrp.rotation.z = rotZ;
    rack.add(bGrp);
  }

  addBambooPoleWithNodes(2.42, 0.034, new THREE.Vector3(-0.82, 1.21, 0), 0);
  addBambooPoleWithNodes(2.42, 0.034, new THREE.Vector3(0.82, 1.21, 0), 0);
  addBambooPoleWithNodes(1.98, 0.028, new THREE.Vector3(0, 1.06, 0.03), Math.PI / 2);
  addBambooPoleWithNodes(1.98, 0.028, new THREE.Vector3(0, 2.08, 0.03), Math.PI / 2);

  // Hemp rope lashings at all 4 joints
  for (const jx of [-0.82, 0.82]) {
    for (const jy of [1.06, 2.08]) {
      const lash = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.016, 8, 14), palette.ropeLash);
      lash.position.set(jx, jy, 0.015);
      lash.rotation.y = 0.6;
      rack.add(lash);
    }
  }
  sachetGroup.add(rack);

  // HANGING PHOTOGRAPHIC CHINESE SACHETS (placed in floralCardsGroup so zero GTAO quad box!)
  // World transform of rack: sachetGroup (-5.75, 0.34, -1.65) + rack (-0.85, 0, 1.15) rotY = PI/2
  const sachetCardsWorld = new THREE.Group();
  sachetCardsWorld.position.set(-5.75 - 0.85, 0.34, -1.65 + 1.15);
  sachetCardsWorld.rotation.y = Math.PI / 2;
  floralCardsGroup.add(sachetCardsWorld);

  // Top Row: 4 Porcelain Mini-Vase Sachets (青花/粉彩小瓷瓶香囊)
  const topSachetIds = [0, 1, 2, 0];
  for (let i = 0; i < 4; i++) {
    const asset = sachetAssets[topSachetIds[i]];
    const h = 0.56 + (i % 2) * 0.08;
    const w = h * asset.aspect;
    const pivot = new THREE.Group();
    pivot.position.set(-0.56 + i * 0.37, 2.08, 0.05);

    const card = new THREE.Mesh(new THREE.PlaneGeometry(w, h), asset.mat);
    card.customDepthMaterial = asset.depthMat;
    card.position.y = -h * 0.5;
    card.castShadow = true;
    pivot.add(card);

    sachetCardsWorld.add(pivot);
    swayItems.push({ obj: pivot, amp: 0.045, speed: 1.3 + i * 0.22, axis: 'z', base: 0 });
  }

  // Bottom Row: 5 Embroidered Silk Brocade Sachets (刺绣葫芦/如意/荷花香囊)
  const botSachetIds = [3, 4, 5, 3, 4];
  for (let i = 0; i < 5; i++) {
    const asset = sachetAssets[botSachetIds[i]];
    const h = 0.58 + (i % 2) * 0.05;
    const w = h * asset.aspect;
    const pivot = new THREE.Group();
    pivot.position.set(-0.62 + i * 0.31, 1.06, 0.05);

    const card = new THREE.Mesh(new THREE.PlaneGeometry(w, h), asset.mat);
    card.customDepthMaterial = asset.depthMat;
    card.position.y = -h * 0.5;
    card.castShadow = true;
    pivot.add(card);

    sachetCardsWorld.add(pivot);
    swayItems.push({ obj: pivot, amp: 0.052, speed: 1.5 + i * 0.2, axis: 'z', base: 0 });
  }

  // Corner floral cascading on bamboo rack
  const rackFloralTop = createLayeredFloral(
    [
      { key: 'fernFan', h: 0.72, dx: -0.05, dy: 0.06, dz: -0.08 },
      { key: 'roofAsym', h: 0.78, dx: 0.0, dy: -0.1, dz: 0.02, flipX: true },
    ],
    0.15
  );
  rackFloralTop.position.set(-0.84, 1.58, 0.1);
  sachetCardsWorld.add(rackFloralTop);

  // Detailed Antique Wooden Sachet Table (倒角古木案 + 抽屉铜拉手 + 香料舟 + 研钵)
  const tableW = 1.68;
  const tableD = 0.74;
  const tableH = 0.76;
  const sTable = new THREE.Group();
  sTable.position.set(0.05, 0, -0.35);
  sTable.rotation.y = Math.PI / 2;

  const tTop = new THREE.Mesh(new RoundedBoxGeometry(tableW, 0.065, tableD, 3, 0.012), darkWoodPBR);
  tTop.position.y = tableH;
  tTop.castShadow = true;
  tTop.receiveShadow = true;
  sTable.add(tTop);

  // Carved drawer apron with two recessed drawer fronts + brass pulls
  const apron = new THREE.Mesh(new RoundedBoxGeometry(tableW - 0.1, 0.14, tableD - 0.08, 2, 0.01), darkWoodPBR);
  apron.position.y = tableH - 0.1;
  sTable.add(apron);

  for (const dx of [-0.38, 0.38]) {
    const drawerFace = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.095, 0.022, 2, 0.006), darkWoodPBR);
    drawerFace.position.set(dx, tableH - 0.1, tableD / 2 - 0.032);
    sTable.add(drawerFace);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), palette.brass);
    knob.position.set(dx, tableH - 0.1, tableD / 2 - 0.012);
    sTable.add(knob);
  }

  for (const lx of [-tableW / 2 + 0.09, tableW / 2 - 0.09]) {
    for (const lz of [-tableD / 2 + 0.09, tableD / 2 - 0.09]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.025, tableH - 0.04, 14), darkWoodPBR);
      leg.position.set(lx, (tableH - 0.04) / 2, lz);
      leg.castShadow = true;
      sTable.add(leg);
    }
  }

  // "制香囊" Tent Sign
  const sachetSignTex = createSachetSignTexture();
  const signPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.48),
    new THREE.MeshStandardMaterial({ map: sachetSignTex, roughness: 0.7, side: THREE.DoubleSide })
  );
  signPlane.position.set(-0.52, tableH + 0.25, -0.05);
  signPlane.rotation.x = -0.22;
  sTable.add(signPlane);

  // 15 Kraft-paper herb boats + sculpted herbs + terracotta mortar & pestle
  const herbColors = [0x4c3a28, 0x7b643b, 0x5c6e3b, 0x8d5232, 0x7e6d88, 0x9b7e48];
  const boatMat = new THREE.MeshStandardMaterial({ color: 0xc9a87c, roughness: 0.85 });
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 5; c++) {
      const bx = -0.18 + c * 0.16;
      const bz = -0.18 + r * 0.18;
      const boat = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.032, 0.14, 2, 0.008), boatMat);
      boat.position.set(bx, tableH + 0.05, bz);
      sTable.add(boat);

      const herb = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.038, 1),
        new THREE.MeshStandardMaterial({ color: herbColors[(r * 5 + c) % herbColors.length], roughness: 0.95 })
      );
      herb.scale.set(1.1, 0.42, 1.3);
      herb.position.set(bx, tableH + 0.068, bz);
      sTable.add(herb);
    }
  }

  const mortar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.088, 0.06, 0.11, 18),
    new THREE.MeshStandardMaterial({ color: 0xc2774c, roughness: 0.74 })
  );
  mortar.position.set(0.64, tableH + 0.09, 0.08);
  sTable.add(mortar);
  const pestle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.024, 0.19, 10),
    new THREE.MeshStandardMaterial({ color: 0xd19462, roughness: 0.72 })
  );
  pestle.position.set(0.66, tableH + 0.16, 0.08);
  pestle.rotation.z = -0.45;
  sTable.add(pestle);

  sachetGroup.add(sTable);
  group.add(sachetGroup);

  // Distinct ground florals in front of Sachet Station (in floralCardsGroup)
  const sFl1 = createLayeredFloral(
    [
      { key: 'fernFan', h: 1.05, dx: -0.08, dy: 0.08, dz: -0.16 },
      { key: 'moundGold', h: 0.96, dx: 0.0, dy: 0.0, dz: 0.02 },
    ],
    Math.PI / 2
  );
  sFl1.position.set(-5.75 + 0.55, 0.34, -1.65 + 1.55);
  floralCardsGroup.add(sFl1);

  const sFl2 = createLayeredFloral(
    [
      { key: 'fernFan', h: 0.92, dx: 0.08, dy: 0.06, dz: -0.14, flipX: true },
      { key: 'aisle', h: 0.82, dx: 0.0, dy: 0.0, dz: 0.02 },
    ],
    Math.PI / 2
  );
  sFl2.position.set(-5.75 + 0.68, 0.34, -1.65 + 0.45);
  floralCardsGroup.add(sFl2);

  // =========================================================
  // 6. EAST CORRIDOR: "团扇茶歇" — PHOTOGRAPHIC FANS + TEA/JUICE DRINKS
  // =========================================================
  const fanGroup = new THREE.Group();
  fanGroup.position.set(6.75, 0.34, -0.4);

  // 26 Hanging Photographic Traditional Chinese Fans (placed in floralCardsGroup!)
  const fanCardsWorld = new THREE.Group();
  fanCardsWorld.position.set(6.75, 0.34, -0.4);
  floralCardsGroup.add(fanCardsWorld);

  for (let i = 0; i < 26; i++) {
    const col = i % 7;
    const row = Math.floor(i / 7);
    const fz = -1.82 + col * 0.58 + ((row % 2) - 0.5) * 0.2;
    const fy = 1.25 + row * 0.52 + Math.sin(i * 1.9) * 0.14;
    const fx = 0.85 + (i % 3) * 0.14;

    const asset = fanAssets[(i * 5 + row) % 6];
    const h = 0.44 + (i % 3) * 0.06;
    const w = h * asset.aspect;

    const fanObj = new THREE.Group();
    fanObj.position.set(fx, fy, fz);

    // Delicate invisible-fishing-line wire up to roof beam
    const wireLen = Math.max(0.2, 3.2 - fy);
    const wire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0025, 0.0025, wireLen, 4),
      new THREE.MeshBasicMaterial({ color: 0xcbc6bc, transparent: true, opacity: 0.35 })
    );
    wire.position.y = wireLen / 2 + h * 0.42;
    fanObj.add(wire);

    const fanCard = new THREE.Mesh(new THREE.PlaneGeometry(w, h), asset.mat);
    fanCard.customDepthMaterial = asset.depthMat;
    fanCard.rotation.y = -Math.PI / 2;
    fanCard.castShadow = true;
    fanObj.add(fanCard);

    fanCardsWorld.add(fanObj);
    swayItems.push({ obj: fanObj, amp: 0.16, speed: 0.72 + (i % 5) * 0.16, axis: 'y', base: (i % 4 - 1.5) * 0.18 });
  }

  // Rustic Wooden X-Brace Console Table shifted outward closer to East corridor edge (X ≈ 5.90)
  const cTable = new THREE.Group();
  cTable.position.set(-0.85, 0, -0.05);
  cTable.rotation.y = -Math.PI / 2;

  const ctTop = new THREE.Mesh(new RoundedBoxGeometry(1.52, 0.075, 0.66, 3, 0.012), palette.rusticTable);
  ctTop.position.y = 0.82;
  ctTop.castShadow = true;
  ctTop.receiveShadow = true;
  cTable.add(ctTop);

  // Drawer apron with dark iron knob
  const cApron = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.15, 0.58, 2, 0.01), palette.rusticTable);
  cApron.position.y = 0.71;
  cTable.add(cApron);
  const cKnob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshStandardMaterial({ color: 0x22201e, metalness: 0.6, roughness: 0.4 }));
  cKnob.position.set(0, 0.71, 0.3);
  cTable.add(cKnob);

  const ctShelf = new THREE.Mesh(new RoundedBoxGeometry(1.4, 0.045, 0.56, 2, 0.008), palette.rusticTable);
  ctShelf.position.y = 0.16;
  cTable.add(ctShelf);

  for (const lx of [-0.66, 0.66]) {
    for (const lz of [-0.26, 0.26]) {
      const leg = new THREE.Mesh(new RoundedBoxGeometry(0.072, 0.82, 0.072, 2, 0.008), palette.rusticTable);
      leg.position.set(lx, 0.41, lz);
      leg.castShadow = true;
      cTable.add(leg);
    }
  }
  const braceMat = new THREE.MeshStandardMaterial({ color: 0x22201e, metalness: 0.5, roughness: 0.55 });
  for (const dir of [-1, 1]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.032, 0.026), braceMat);
    bar.position.y = 0.44;
    bar.rotation.z = dir * 0.44;
    cTable.add(bar);
  }

  // Wooden 2-Tier Stepped Drink Display Riser (双层木质饮品展架)
  const riserMat = new THREE.MeshStandardMaterial({ color: 0xc2a173, roughness: 0.68 });
  const riserBack = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.022, 0.14, 2, 0.004), riserMat);
  riserBack.position.set(0.14, 0.94, -0.08);
  cTable.add(riserBack);
  const riserFront = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.022, 0.14, 2, 0.004), riserMat);
  riserFront.position.set(0.14, 0.87, 0.08);
  cTable.add(riserFront);

  // Yellow sign "捕捉你眼中的婚礼瞬间"
  const momentSign = new THREE.Mesh(
    new RoundedBoxGeometry(0.32, 0.4, 0.018, 2, 0.004),
    new THREE.MeshStandardMaterial({ map: createMomentSignTexture(), roughness: 0.65 })
  );
  momentSign.position.set(-0.48, 1.06, 0.04);
  cTable.add(momentSign);

  fanGroup.add(cTable);

  // PHOTOGRAPHIC TEA & NFC FRUIT JUICE BOTTLES ON THE RISER (aligned with shifted console table X = 5.90)
  const drinksWorld = new THREE.Group();
  drinksWorld.position.set(6.75 - 0.85, 0.34, -0.4 - 0.05);
  drinksWorld.rotation.y = -Math.PI / 2;
  floralCardsGroup.add(drinksWorld);

  const bottlePlacements = [
    // Back upper tier (5 bottles: 蜜桃乌龙, 芒果橙汁, 桑葚葡萄, 茉莉绿茶, 石榴草莓)
    { id: 0, x: -0.14, y: 0.95, z: -0.08 },
    { id: 1, x:  0.00, y: 0.95, z: -0.08 },
    { id: 2, x:  0.14, y: 0.95, z: -0.08 },
    { id: 3, x:  0.28, y: 0.95, z: -0.08 },
    { id: 4, x:  0.42, y: 0.95, z: -0.08 },
    // Front lower tier (5 bottles: 乌龙冰茶 + mixed flavors)
    { id: 5, x: -0.10, y: 0.88, z:  0.08 },
    { id: 0, x:  0.04, y: 0.88, z:  0.08 },
    { id: 3, x:  0.18, y: 0.88, z:  0.08 },
    { id: 1, x:  0.32, y: 0.88, z:  0.08 },
    { id: 4, x:  0.54, y: 0.86, z:  0.02 },
  ];

  for (const bp of bottlePlacements) {
    const asset = drinkAssets[bp.id];
    const h = 0.215;
    const w = h * asset.aspect;
    const bGrp = new THREE.Group();
    bGrp.position.set(bp.x, bp.y + h * 0.5, bp.z);

    // Two crossed planes at ±25° so the bottle reads full-bodied & crisp from any angle!
    for (const ry of [0, Math.PI * 0.48]) {
      const card = new THREE.Mesh(new THREE.PlaneGeometry(w, h), asset.mat);
      card.customDepthMaterial = asset.depthMat;
      card.rotation.y = ry;
      card.castShadow = true;
      bGrp.add(card);
    }
    drinksWorld.add(bGrp);
  }

  // Distinct layered florals flanking the shifted Fan Wall table near the corridor edge
  const fanFlL = createLayeredFloral(
    [
      { key: 'fernFan', h: 1.12, dx: -0.1, dy: 0.1, dz: -0.18 },
      { key: 'mound', h: 1.04, dx: 0.0, dy: 0.0, dz: 0.02 },
    ],
    -Math.PI / 2
  );
  fanFlL.position.set(6.75 - 0.95, 0.34, -0.4 - 1.22);
  floralCardsGroup.add(fanFlL);

  const fanFlR = createLayeredFloral(
    [
      { key: 'fernFan', h: 1.08, dx: 0.12, dy: 0.08, dz: -0.16, flipX: true },
      { key: 'moundGold', h: 1.02, dx: 0.0, dy: 0.0, dz: 0.02, flipX: true },
      { key: 'centerVert', h: 0.92, dx: -0.22, dy: -0.05, dz: 0.16, ry: -0.2 },
    ],
    -Math.PI / 2
  );
  fanFlR.position.set(6.75 - 0.95, 0.34, -0.4 + 1.12);
  floralCardsGroup.add(fanFlR);

  const fanUmbrella = createOilPaperUmbrella({ radius: 0.52, poleHeight: 0.62, style: 'yellow' });
  fanUmbrella.position.set(-0.98, 0.28, 1.85);
  fanUmbrella.rotation.set(0.28, -0.4, 0.64);
  fanGroup.add(fanUmbrella);

  group.add(fanGroup);

  // =========================================================
  // 7. SOUTH ENTRANCE HALLWAY — 16 BLENDER CHAMPAGNE-GOLD CHIAVARI CHAIRS
  // =========================================================
  gltfLoader.load(
    './assets/models/chiavari_chair.glb',
    (gltf) => {
      const chairTemplate = gltf.scene;
      chairTemplate.traverse((child) => {
        if (!child.isMesh) return;
        child.castShadow = true;
        child.receiveShadow = true;
      });

      const seatingGroup = new THREE.Group();
      seatingGroup.name = 'WeddingChiavariSeating';

      // 4 rows along the deepened hallway (Z = 5.85 to 9.45), 2 chairs per row on left & right sides
      const rowZs = [5.85, 7.05, 8.25, 9.45];
      const leftXs = [-2.28, -1.66];
      const rightXs = [1.66, 2.28];

      rowZs.forEach((rz, ri) => {
        // Left side guests facing North (-Z, angled slightly inward toward the ceremony aisle)
        leftXs.forEach((lx, ci) => {
          const chair = chairTemplate.clone(true);
          chair.position.set(lx, 0, rz + ci * 0.08);
          chair.rotation.y = Math.PI - 0.16 + ((ri + ci) % 2 - 0.5) * 0.04;
          seatingGroup.add(chair);

          const sh = createContactShadowMesh(0.28, 0.28, 0.34);
          sh.position.set(lx, 0.006, rz + ci * 0.08);
          seatingGroup.add(sh);
        });

        // Right side guests facing North (-Z, angled slightly inward toward the ceremony aisle)
        rightXs.forEach((rx, ci) => {
          const chair = chairTemplate.clone(true);
          chair.position.set(rx, 0, rz + (1 - ci) * 0.08);
          chair.rotation.y = Math.PI + 0.16 + ((ri + ci) % 2 - 0.5) * 0.04;
          seatingGroup.add(chair);

          const sh = createContactShadowMesh(0.28, 0.28, 0.34);
          sh.position.set(rx, 0.006, rz + (1 - ci) * 0.08);
          seatingGroup.add(sh);
        });
      });

      group.add(seatingGroup);
    },
    undefined,
    (err) => console.error('Failed to load chiavari_chair.glb:', err)
  );

  // =========================================================
  // 8. SOUTH GATE CORNER FLORAL — TUCKED ONTO TOP-LEFT CORNER OF 東山書院 PLAQUE
  // Plaque center is (-3.75, 1.65, 11.64), width 1.15, height 0.62 -> top-left corner (-4.32, 1.96, 11.68)
  // =========================================================
  const gateFloral = createLayeredFloral(
    [{ key: 'roofAsym', h: 0.56, dx: 0, dy: 0, dz: 0, flipX: true, curve: 0.04 }],
    0
  );
  gateFloral.position.set(-4.35, 1.68, 11.69);
  floralCardsGroup.add(gateFloral);

  scene.add(group);
  return { group, swayItems, uplights, floralCardsGroup };
}
