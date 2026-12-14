import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  createLatticeDoorTexture,
  createRoofTileTexture,
  createDongshanPlaqueTexture,
  createMochiSignTexture,
} from './textures.js';
import {
  createFlagstonePBR,
  createChiseledStonePBR,
  createAgedTimberPBR,
  createPlasterWallPBR,
  createClayTilePBR,
  createContactShadowMesh,
} from './pbr-materials.js';

/**
 * Builds the 4-sided Jiangnan Courtyard of Dongshan Academy (东山书院四合院天井)
 * Hero Showcase Upgrade applied to: Courtyard Flagstones + North Main Ceremony Hall
 * (Beveled stone steps, lathe-carved drum plinths, 3D rafters, 3D barrel clay roof tiles,
 *  3D recessed mullioned lattice doors, carved column corbels, detailed sago palms).
 */
export function buildCourtyardArchitecture(scene) {
  const group = new THREE.Group();
  group.name = 'CourtyardArchitecture';

  const stoneMat = createFlagstonePBR(5.2, 5.2);
  const stepStoneMat = createChiseledStonePBR(2.5, 1.0);
  const woodMat = createAgedTimberPBR(1.0, 2.2);
  const plasterMat = createPlasterWallPBR(2.2, 1.0);
  const clayTileMat = createClayTilePBR();

  const latticeTex = createLatticeDoorTexture();
  const latticeMat = new THREE.MeshStandardMaterial({
    map: latticeTex,
    roughness: 0.72,
    metalness: 0.05,
  });
  const roofTileTex = createRoofTileTexture();

  // 1. Expansive Ground Terrain + Courtyard Flagstone Plaza + Ancient Stone Street
  const outerEarthMat = new THREE.MeshStandardMaterial({
    color: 0x4c5243,
    roughness: 0.96,
    metalness: 0.01,
  });
  const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), outerEarthMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.06;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // Extended flagstone ground covering Dongshan Academy + South ancient stone street (青石古街)
  const groundGeo = new THREE.PlaneGeometry(34, 46);
  groundGeo.setAttribute('uv2', new THREE.BufferAttribute(groundGeo.attributes.uv.array, 2));
  const ground = new THREE.Mesh(groundGeo, stoneMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = 7.0;
  ground.receiveShadow = true;
  group.add(ground);

  // Wide cross-street stone avenue in front of the South Gate (东山书院门前青石老街)
  const streetGeo = new THREE.PlaneGeometry(92, 10.5);
  streetGeo.setAttribute('uv2', new THREE.BufferAttribute(streetGeo.attributes.uv.array, 2));
  const street = new THREE.Mesh(streetGeo, stoneMat);
  street.rotation.x = -Math.PI / 2;
  street.position.set(0, -0.008, 17.5);
  street.receiveShadow = true;
  group.add(street);

  // Recessed rainwater stone drainage border around the open sky (天井石砌排水沟)
  const channelMat = new THREE.MeshStandardMaterial({ color: 0x353732, roughness: 0.92 });
  const channelBorders = [
    [0, 0.004, -4.55, 9.6, 0.01, 0.18],
    [0, 0.004, 4.55, 9.6, 0.01, 0.18],
    [-4.72, 0.004, 0, 0.18, 0.01, 9.2],
    [4.72, 0.004, 0, 0.18, 0.01, 9.2],
  ];
  for (const [x, y, z, w, h, d] of channelBorders) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), channelMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
  }

  // Lathe-carved traditional drum stone column base (鼓形石柱础)
  const plinthProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.25, 0.0),
    new THREE.Vector2(0.25, 0.055),
    new THREE.Vector2(0.225, 0.075),
    new THREE.Vector2(0.235, 0.13),
    new THREE.Vector2(0.21, 0.19),
    new THREE.Vector2(0.175, 0.22),
    new THREE.Vector2(0.155, 0.235),
    new THREE.Vector2(0.0, 0.235),
  ];
  const carvedPlinthGeo = new THREE.LatheGeometry(plinthProfile, 24);

  // Helper: Column with carved drum plinth, tapered timber shaft & capital collar
  function addColumn(x, z, baseY = 0, height = 3.25, withBrackets = false) {
    const colGroup = new THREE.Group();

    const plinth = new THREE.Mesh(carvedPlinthGeo, stepStoneMat);
    plinth.position.y = baseY;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    colGroup.add(plinth);

    const shaftH = height - 0.22;
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.122, 0.142, shaftH, 24),
      woodMat
    );
    shaft.position.y = baseY + 0.22 + shaftH / 2;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    colGroup.add(shaft);

    // Decorative wooden capital necking collar (柱头箍)
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.155, 0.145, 0.07, 20),
      woodMat
    );
    collar.position.y = baseY + height - 0.16;
    colGroup.add(collar);

    // Carved wooden corbel brackets (雀替) on Hero North Hall columns
    if (withBrackets) {
      for (const dir of [-1, 1]) {
        const corbel = new THREE.Mesh(
          new RoundedBoxGeometry(0.36, 0.16, 0.1, 3, 0.02),
          woodMat
        );
        corbel.position.set(dir * 0.24, baseY + height - 0.24, 0);
        corbel.castShadow = true;
        colGroup.add(corbel);
      }
    }

    // Ground contact shadow under plinth
    const shadow = createContactShadowMesh(0.38, 0.38, 0.36);
    shadow.position.y = baseY + 0.006;
    colGroup.add(shadow);

    colGroup.position.set(x, 0, z);
    group.add(colGroup);
  }

  function addBeam(x, y, z, w, h, d) {
    const beam = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.018), woodMat);
    beam.position.set(x, y, z);
    beam.castShadow = true;
    beam.receiveShadow = true;
    group.add(beam);
  }

  // Helper: Sloped black-tile roof wing (heroDetail = true adds true 3D barrel tiles & wooden rafters!)
  function addRoofWing({ x, y, z, width, depth, rotY = 0, pitch = 0.35, heroDetail = false }) {
    const roofGroup = new THREE.Group();
    roofGroup.position.set(x, y, z);
    roofGroup.rotation.y = rotY;

    const tileClone = roofTileTex.clone();
    tileClone.needsUpdate = true;
    tileClone.repeat.set(Math.max(2, Math.round(width * 0.9)), Math.max(2, Math.round(depth * 0.8)));
    const wingRoofMat = new THREE.MeshStandardMaterial({
      map: tileClone,
      roughness: 0.72,
      metalness: 0.07,
    });

    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(width, 0.12, depth), wingRoofMat);
    roofSlab.rotation.x = pitch;
    roofSlab.castShadow = true;
    roofSlab.receiveShadow = true;
    roofGroup.add(roofSlab);

    const eaveZ = (depth / 2) * Math.cos(pitch);
    const eaveY = -(depth / 2) * Math.sin(pitch) - 0.05;

    // Eave timber purlin & fascia (檐檩/飞椽板)
    const eaveTrim = new THREE.Mesh(new RoundedBoxGeometry(width + 0.08, 0.11, 0.14, 2, 0.015), woodMat);
    eaveTrim.position.set(0, eaveY - 0.01, eaveZ - 0.04);
    roofGroup.add(eaveTrim);

    // Hero 3D clay barrel tile ribs (筒瓦) + circular carved Wa-Dang medallions (瓦当) + underside rafters (檐椽)
    const tileCols = Math.floor(width * (heroDetail ? 4.8 : 3.8));
    const capGeo = new THREE.CylinderGeometry(0.058, 0.058, 0.14, 12);
    capGeo.rotateX(Math.PI / 2);
    const instCaps = new THREE.InstancedMesh(capGeo, clayTileMat, tileCols);
    instCaps.castShadow = true;
    instCaps.receiveShadow = true;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < tileCols; i++) {
      const cx = -width / 2 + 0.12 + (i / (tileCols - 1)) * (width - 0.24);
      dummy.position.set(cx, eaveY + 0.075, eaveZ + 0.05);
      dummy.rotation.set(pitch * 0.4, 0, 0);
      dummy.updateMatrix();
      instCaps.setMatrixAt(i, dummy.matrix);
    }
    roofGroup.add(instCaps);

    if (heroDetail) {
      // Full-slope 3D half-cylinder clay cover tiles (小青瓦立体瓦垄)
      const ribGeo = new THREE.CylinderGeometry(0.052, 0.052, depth * 0.98, 8, 1, false, 0, Math.PI);
      ribGeo.rotateX(Math.PI / 2 + pitch);
      const instRibs = new THREE.InstancedMesh(ribGeo, clayTileMat, tileCols);
      instRibs.castShadow = true;
      instRibs.receiveShadow = true;
      for (let i = 0; i < tileCols; i++) {
        const cx = -width / 2 + 0.12 + (i / (tileCols - 1)) * (width - 0.24);
        dummy.position.set(cx, 0.075, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        instRibs.setMatrixAt(i, dummy.matrix);
      }
      roofGroup.add(instRibs);

      // Exposed round wooden rafters under the overhanging eave (廊下露明檐椽)
      const rafterCount = Math.floor(width * 3.4);
      const rafterGeo = new THREE.CylinderGeometry(0.032, 0.032, depth * 0.92, 8);
      rafterGeo.rotateX(Math.PI / 2 + pitch);
      const instRafters = new THREE.InstancedMesh(rafterGeo, woodMat, rafterCount);
      for (let i = 0; i < rafterCount; i++) {
        const rx = -width / 2 + 0.18 + (i / (rafterCount - 1)) * (width - 0.36);
        dummy.position.set(rx, -0.09, 0.04);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        instRafters.setMatrixAt(i, dummy.matrix);
      }
      roofGroup.add(instRafters);
    }

    group.add(roofGroup);
  }

  /**
   * Hero 3D Recessed Traditional Chinese Lattice Door Bay (真三维格扇门)
   * Built with real recessed timber stiles, rails, carved waist panels & 3D lattice mullions
   */
  function add3DLatticeDoorRow(centerX, baseY, zPos, leafCount = 6, leafW = 0.72, leafH = 2.95) {
    const doorRow = new THREE.Group();
    const totalW = leafCount * leafW;

    // Dark warm recessed interior backdrop behind lattice windows
    const interiorMat = new THREE.MeshStandardMaterial({ color: 0x120d0a, roughness: 0.95 });
    const backing = new THREE.Mesh(new THREE.PlaneGeometry(totalW, leafH), interiorMat);
    backing.position.set(0, leafH / 2, -0.07);
    doorRow.add(backing);

    // Outer door threshold & lintel frame
    const lintel = new THREE.Mesh(new RoundedBoxGeometry(totalW + 0.18, 0.12, 0.14, 2, 0.015), woodMat);
    lintel.position.set(0, leafH + 0.04, 0);
    doorRow.add(lintel);

    for (let i = 0; i < leafCount; i++) {
      const lx = -totalW / 2 + (i + 0.5) * leafW;
      const leaf = new THREE.Group();
      leaf.position.set(lx, 0, 0);

      // Left & right vertical stiles (边梃)
      for (const sx of [-leafW / 2 + 0.032, leafW / 2 - 0.032]) {
        const stile = new THREE.Mesh(new RoundedBoxGeometry(0.064, leafH, 0.07, 2, 0.01), woodMat);
        stile.position.set(sx, leafH / 2, 0);
        stile.castShadow = true;
        stile.receiveShadow = true;
        leaf.add(stile);
      }

      // Horizontal rails (抹头: top, mid-upper, waist, bottom)
      for (const ry of [0.06, 0.92, 1.24, leafH - 0.06]) {
        const rail = new THREE.Mesh(new RoundedBoxGeometry(leafW - 0.04, 0.075, 0.068, 2, 0.01), woodMat);
        rail.position.set(0, ry, 0);
        rail.castShadow = true;
        leaf.add(rail);
      }

      // Lower solid carved apron panel (裙板) + waist panel (绦环板) recessed slightly
      const apron = new THREE.Mesh(new RoundedBoxGeometry(leafW - 0.11, 0.82, 0.035, 2, 0.008), woodMat);
      apron.position.set(0, 0.49, -0.012);
      apron.receiveShadow = true;
      leaf.add(apron);

      const waist = new THREE.Mesh(new RoundedBoxGeometry(leafW - 0.11, 0.26, 0.035, 2, 0.008), woodMat);
      waist.position.set(0, 1.08, -0.012);
      leaf.add(waist);

      // Upper 3D geometric lattice bars (隔心棂条: vertical + horizontal + diamond)
      const winBot = 1.28;
      const winTop = leafH - 0.1;
      const winH = winTop - winBot;
      const winW = leafW - 0.13;

      // 3 vertical mullions
      for (let v = 1; v <= 3; v++) {
        const vx = -winW / 2 + (v / 4) * winW;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.018, winH, 0.028), woodMat);
        bar.position.set(vx, winBot + winH / 2, -0.01);
        leaf.add(bar);
      }
      // 7 horizontal mullions
      for (let h = 1; h <= 7; h++) {
        const hy = winBot + (h / 8) * winH;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.018, 0.028), woodMat);
        bar.position.set(0, hy, -0.01);
        leaf.add(bar);
      }

      doorRow.add(leaf);
    }

    doorRow.position.set(centerX, baseY, zPos);
    group.add(doorRow);
  }

  // =========================================================
  // 2. NORTH MAIN HALL — HERO SHOWCASE AREA (北侧正厅精修样板区)
  // =========================================================
  // Raised porch terrace with beveled stone coping edge
  const northPorch = new THREE.Mesh(new RoundedBoxGeometry(16.8, 0.44, 3.8, 3, 0.025), stepStoneMat);
  northPorch.position.set(0, 0.22, -6.9);
  northPorch.receiveShadow = true;
  northPorch.castShadow = true;
  group.add(northPorch);

  // 3 Beveled Chiseled Stone Steps with overhanging bullnose tread lips (三级倒角青石阶)
  for (let i = 0; i < 3; i++) {
    const stepY = i * 0.145;
    const stepZ = -4.16 - i * 0.34;
    const riser = new THREE.Mesh(
      new RoundedBoxGeometry(3.52, 0.11, 0.32, 2, 0.015),
      stepStoneMat
    );
    riser.position.set(0, stepY + 0.055, stepZ - 0.015);
    riser.castShadow = true;
    riser.receiveShadow = true;
    group.add(riser);

    // Overhanging beveled stone tread slab (踏面石板)
    const tread = new THREE.Mesh(
      new RoundedBoxGeometry(3.58, 0.048, 0.37, 3, 0.014),
      stepStoneMat
    );
    tread.position.set(0, stepY + 0.125, stepZ + 0.01);
    tread.castShadow = true;
    tread.receiveShadow = true;
    group.add(tread);
  }

  // North Columns with carved corbel brackets & beams
  for (const cx of [-5.0, -2.35, 2.35, 5.0]) {
    addColumn(cx, -5.1, 0.44, 3.05, true);
  }
  addBeam(0, 3.46, -5.1, 16.4, 0.22, 0.24);
  addBeam(0, 3.12, -5.1, 16.4, 0.13, 0.16);
  // Decorative frieze slats between upper & lower beam (檐下花枋)
  for (let fx = -4.6; fx <= 4.6; fx += 0.46) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.08), woodMat);
    slat.position.set(fx, 3.29, -5.1);
    group.add(slat);
  }

  // North Back Wall (full perimeter width X = -8.65..+8.65) + TRUE 3D Mullioned Lattice Doors
  const northBackWall = new THREE.Mesh(new THREE.BoxGeometry(17.4, 4.6, 0.32), plasterMat);
  northBackWall.position.set(0, 2.3, -8.65);
  northBackWall.receiveShadow = true;
  group.add(northBackWall);

  add3DLatticeDoorRow(0, 0.44, -8.35, 8, 0.78, 2.96);
  add3DLatticeDoorRow(-4.85, 0.44, -8.35, 3, 0.78, 2.96);
  add3DLatticeDoorRow(4.85, 0.44, -8.35, 3, 0.78, 2.96);

  // North Lower Eave Roof — HERO 3D clay tiles + wooden rafters!
  addRoofWing({ x: 0, y: 4.18, z: -6.35, width: 17.2, depth: 4.5, rotY: 0, pitch: 0.34, heroDetail: true });

  // Upper 2nd-story clerestory wall & upper roof (二层白墙黛瓦)
  const upperWall = new THREE.Mesh(new THREE.BoxGeometry(14.5, 2.1, 0.3), plasterMat);
  upperWall.position.set(0, 5.65, -7.85);
  group.add(upperWall);

  for (const wx of [-3.4, 0, 3.4]) {
    const winFrame = new THREE.Mesh(new RoundedBoxGeometry(1.72, 1.16, 0.18, 2, 0.015), latticeMat);
    winFrame.position.set(wx, 5.55, -7.65);
    group.add(winFrame);
  }
  addRoofWing({ x: 0, y: 6.95, z: -7.55, width: 15.6, depth: 2.6, rotY: 0, pitch: 0.32, heroDetail: false });

  // Beveled Stone Bench on NW side (左侧青石案台)
  const nwBench = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.13, 0.66, 3, 0.02), stepStoneMat);
  nwBench.position.set(-3.7, 0.88, -4.65);
  nwBench.castShadow = true;
  nwBench.receiveShadow = true;
  group.add(nwBench);
  for (const lx of [-4.45, -2.95]) {
    const leg = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.46, 0.52, 2, 0.015), stepStoneMat);
    leg.position.set(lx, 0.62, -4.65);
    leg.castShadow = true;
    group.add(leg);
  }

  // =========================================================
  // 3. WEST CORRIDOR (西侧廊道 · 制香囊区)
  // =========================================================
  const westPorch = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.34, 10.6, 2, 0.02), stepStoneMat);
  westPorch.position.set(-6.9, 0.17, 0);
  westPorch.receiveShadow = true;
  group.add(westPorch);

  const westStep = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.17, 9.6, 2, 0.015), stepStoneMat);
  westStep.position.set(-5.02, 0.085, 0);
  westStep.receiveShadow = true;
  group.add(westStep);

  for (const cz of [-3.55, 0.75, 3.65]) {
    addColumn(-5.25, cz, 0.34, 3.12);
  }
  addBeam(-5.25, 3.45, 0, 0.22, 0.22, 10.4);

  // Full-length enclosed West outer perimeter wall (Z = -8.65 to +11.55, zero corner gaps!)
  const westBackWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.6, 20.3), plasterMat);
  westBackWall.position.set(-8.55, 2.3, 1.45);
  westBackWall.receiveShadow = true;
  group.add(westBackWall);

  // Close West corridor north & south gable end-walls above eaves so building is 100% enclosed
  const swCrossWall = new THREE.Mesh(new THREE.BoxGeometry(5.8, 4.2, 0.28), plasterMat);
  swCrossWall.position.set(-5.75, 2.1, 5.1);
  group.add(swCrossWall);

  const westDoors = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.95, 7.2), latticeMat);
  westDoors.position.set(-8.32, 1.82, -0.4);
  group.add(westDoors);

  addRoofWing({ x: -6.45, y: 4.15, z: 0, width: 14.2, depth: 4.4, rotY: Math.PI / 2, pitch: 0.35 });

  // =========================================================
  // 4. EAST CORRIDOR (东侧廊道 · 团扇茶歇区)
  // =========================================================
  const eastPorch = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.34, 10.6, 2, 0.02), stepStoneMat);
  eastPorch.position.set(6.9, 0.17, 0);
  eastPorch.receiveShadow = true;
  group.add(eastPorch);

  const eastStep = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.17, 9.6, 2, 0.015), stepStoneMat);
  eastStep.position.set(5.02, 0.085, 0);
  eastStep.receiveShadow = true;
  group.add(eastStep);

  for (const cz of [-2.4, 1.4, 4.4]) {
    addColumn(5.25, cz, 0.34, 3.12);
  }
  addBeam(5.25, 3.45, 0, 0.22, 0.22, 10.4);

  // Full-length enclosed East outer perimeter wall (Z = -8.65 to +11.55, zero corner gaps!)
  const eastBackWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.6, 20.3), plasterMat);
  eastBackWall.position.set(8.55, 2.3, 1.45);
  eastBackWall.receiveShadow = true;
  group.add(eastBackWall);

  // Inner bright white fan-wall bay finish at X = 8.2
  const eastFanBayWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.8, 9.8), plasterMat);
  eastFanBayWall.position.set(8.22, 2.2, -0.2);
  eastFanBayWall.receiveShadow = true;
  group.add(eastFanBayWall);

  // Close East corridor south cross-wall to fully enclose SE corner room
  const seCrossWall = new THREE.Mesh(new THREE.BoxGeometry(5.8, 4.2, 0.28), plasterMat);
  seCrossWall.position.set(5.75, 2.1, 5.1);
  group.add(seCrossWall);

  for (const pz of [-2.5, 1.7]) {
    const post = new THREE.Mesh(new RoundedBoxGeometry(0.24, 3.4, 0.24, 2, 0.015), woodMat);
    post.position.set(8.02, 2.0, pz);
    group.add(post);
  }

  const sePlanter = new THREE.Mesh(new RoundedBoxGeometry(0.85, 0.82, 3.0, 2, 0.02), stepStoneMat);
  sePlanter.position.set(4.85, 0.41, 2.95);
  sePlanter.castShadow = true;
  sePlanter.receiveShadow = true;
  group.add(sePlanter);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b6028, roughness: 0.82 });
  for (let i = 0; i < 18; i++) {
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 + (i % 3) * 0.05, 1), leafMat);
    bush.position.set(
      4.85 + Math.sin(i * 2.1) * 0.22,
      0.86 + (i % 2) * 0.1,
      1.75 + (i / 17) * 2.4
    );
    group.add(bush);
  }

  addRoofWing({ x: 6.45, y: 4.15, z: 0, width: 14.2, depth: 4.4, rotY: -Math.PI / 2, pitch: 0.35 });

  // =========================================================
  // 5. SOUTH ENTRANCE PAVILION (加深版南侧入场穿堂过厅 + 東山書院大门)
  // Deepened from Z=5.1 to Z=11.45 (6.35m depth) to accommodate wedding guest Chiavari chair seating!
  // =========================================================
  for (const cx of [-5.0, -2.75, 2.75, 5.0]) {
    addColumn(cx, 5.1, 0, 3.45);
  }
  // Intermediate hallway columns for architectural depth
  for (const cx of [-2.75, 2.75]) {
    addColumn(cx, 8.25, 0, 3.45);
  }
  addBeam(0, 3.45, 5.1, 16.4, 0.22, 0.22);

  // Exposed dark timber ceiling cross-beams spanning the deepened entrance hall (穿堂露明木梁)
  for (let bz = 5.7; bz <= 11.1; bz += 0.9) {
    addBeam(0, 3.42, bz, 5.8, 0.16, 0.16);
  }
  // Dark timber ceiling deck above hallway
  const hallCeiling = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.1, 6.5), woodMat);
  hallCeiling.position.set(0, 3.58, 8.28);
  group.add(hallCeiling);

  // Deepened side plaster walls framing the central seating hallway (穿堂左右白墙)
  const hallWallL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.55, 6.4), plasterMat);
  hallWallL.position.set(-2.95, 1.78, 8.28);
  hallWallL.receiveShadow = true;
  group.add(hallWallL);
  const hallWallR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.55, 6.4), plasterMat);
  hallWallR.position.set(2.95, 1.78, 8.28);
  hallWallR.receiveShadow = true;
  group.add(hallWallR);

  // Outer South Facade walls flanking the main gate (recessed depth 0.26 so lintel beam never Z-fights!)
  const outerWallL = new THREE.Mesh(new THREE.BoxGeometry(5.75, 4.6, 0.26), plasterMat);
  outerWallL.position.set(-5.88, 2.3, 11.44);
  group.add(outerWallL);
  const outerWallR = new THREE.Mesh(new THREE.BoxGeometry(5.75, 4.6, 0.26), plasterMat);
  outerWallR.position.set(5.88, 2.3, 11.44);
  group.add(outerWallR);
  // South Gate upper lintel gable wall starting strictly ABOVE beam top (y=3.46..4.60, zero Z-fighting!)
  const gateHeaderWall = new THREE.Mesh(new THREE.BoxGeometry(6.1, 1.14, 0.24), plasterMat);
  gateHeaderWall.position.set(0, 4.03, 11.42);
  group.add(gateHeaderWall);

  // Main gate timber lintel (stands cleanly proud of wall at Z=11.46, depth=0.34 -> zero flicker!)
  addBeam(0, 3.3, 11.46, 6.4, 0.32, 0.34);
  addRoofWing({ x: 0, y: 4.22, z: 8.15, width: 17.2, depth: 7.1, rotY: Math.PI, pitch: 0.28 });

  // Signature Entrance Plaques: 墨池 Tea house + 東山書院 (mounted cleanly on outer left wall)
  const dongshanTex = createDongshanPlaqueTexture();
  const dongshanPlaque = new THREE.Mesh(
    new RoundedBoxGeometry(1.15, 0.62, 0.05, 2, 0.008),
    new THREE.MeshStandardMaterial({
      map: dongshanTex,
      roughness: 0.32,
      metalness: 0.68,
    })
  );
  dongshanPlaque.position.set(-3.75, 1.65, 11.64);
  group.add(dongshanPlaque);

  const mochiTex = createMochiSignTexture();
  const mochiPlaque = new THREE.Mesh(
    new RoundedBoxGeometry(0.46, 0.86, 0.05, 2, 0.008),
    new THREE.MeshStandardMaterial({
      map: mochiTex,
      roughness: 0.42,
      metalness: 0.22,
    })
  );
  mochiPlaque.position.set(-3.75, 2.48, 11.64);
  group.add(mochiPlaque);

  // Hanging Red Lanterns at the deepened Main Gate
  const lanternLights = [];
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xc82b1e,
    emissive: 0x8a1c0c,
    emissiveIntensity: 0.5,
    roughness: 0.58,
  });
  for (const lx of [-1.65, 1.65]) {
    const lanternGroup = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), lanternMat);
    body.scale.set(1, 1.25, 1);
    lanternGroup.add(body);

    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.06, 14), woodMat);
    capTop.position.y = 0.3;
    lanternGroup.add(capTop);

    const tassel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.04, 0.32, 8),
      new THREE.MeshStandardMaterial({ color: 0xd93022 })
    );
    tassel.position.y = -0.42;
    lanternGroup.add(tassel);

    lanternGroup.position.set(lx, 2.82, 11.75);
    group.add(lanternGroup);

    const pLight = new THREE.PointLight(0xff7d3b, 0.6, 6.5, 1.6);
    pLight.position.set(lx, 2.65, 11.95);
    group.add(pLight);
    lanternLights.push({ light: pLight, mat: lanternMat });
  }

  // =========================================================
  // 6. SURROUNDING JIANGNAN ANCIENT TOWN ARCHITECTURE (周边古建群落大地图)
  // Neighboring white-wall black-tile residences, horse-head gables (马头墙),
  // ancient street facades, courtyard trees & distant misty hills
  // =========================================================
  function addJiangnanHouse({ x, z, w, d, h = 5.2, rotY = 0, withMatou = true }) {
    const hGrp = new THREE.Group();
    hGrp.position.set(x, 0, z);
    hGrp.rotation.y = rotY;

    // White lime-plaster main volume
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), plasterMat);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    hGrp.add(body);

    // Dark stone base plinth band (墙裙)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.65, d + 0.08), stepStoneMat);
    plinth.position.y = 0.325;
    hGrp.add(plinth);

    // Pitched black-tile dual-slope roof
    const slopeDepth = d * 0.62;
    const tileClone = roofTileTex.clone();
    tileClone.needsUpdate = true;
    tileClone.repeat.set(Math.max(3, Math.round(w * 0.7)), 3);
    const hRoofMat = new THREE.MeshStandardMaterial({ map: tileClone, roughness: 0.74, metalness: 0.06 });

    for (const dir of [-1, 1]) {
      const slope = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.16, slopeDepth), hRoofMat);
      slope.position.set(0, h + 0.55, dir * (d * 0.26));
      slope.rotation.x = dir * 0.42;
      slope.castShadow = true;
      hGrp.add(slope);
    }
    // Roof ridge beam (屋脊)
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.75, 0.24, 0.24), clayTileMat);
    ridge.position.y = h + 1.18;
    hGrp.add(ridge);

    // Stepped Huizhou/Jiangnan Horse-Head Gable Walls (马头墙) on both ends
    if (withMatou) {
      for (const side of [-1, 1]) {
        const gx = side * (w / 2 + 0.12);
        const tiers = [
          { y: h + 0.45, hh: 0.9, dd: d + 0.45 },
          { y: h + 1.15, hh: 0.75, dd: d * 0.66 },
          { y: h + 1.72, hh: 0.55, dd: d * 0.32 },
        ];
        for (const t of tiers) {
          const gable = new THREE.Mesh(new THREE.BoxGeometry(0.28, t.hh, t.dd), plasterMat);
          gable.position.set(gx, t.y, 0);
          hGrp.add(gable);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, t.dd + 0.18), clayTileMat);
          cap.position.set(gx, t.y + t.hh / 2 + 0.05, 0);
          hGrp.add(cap);
        }
      }
    }

    // Traditional wooden lattice windows on front facade
    const winCount = Math.max(2, Math.floor(w / 3.6));
    for (let i = 0; i < winCount; i++) {
      const wx = -w * 0.34 + (winCount === 1 ? 0 : (i / (winCount - 1)) * (w * 0.68));
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 0.12), latticeMat);
      win.position.set(wx, h * 0.62, d / 2 + 0.03);
      hGrp.add(win);
    }

    group.add(hGrp);
  }

  // Neighboring ancient residences flanking East, West, North, and across the South stone street
  addJiangnanHouse({ x: -16.2, z: -2.0, w: 12.0, d: 13.5, h: 5.8, rotY: Math.PI / 2 });
  addJiangnanHouse({ x: -16.8, z: 11.2, w: 10.5, d: 9.5,  h: 4.8, rotY: 0 });
  addJiangnanHouse({ x:  16.4, z: -1.5, w: 12.5, d: 13.5, h: 6.2, rotY: -Math.PI / 2 });
  addJiangnanHouse({ x:  16.8, z: 11.4, w: 11.0, d: 9.2,  h: 5.0, rotY: 0 });
  addJiangnanHouse({ x:  -9.5, z: -17.5, w: 15.0, d: 9.0, h: 7.0, rotY: 0 });
  addJiangnanHouse({ x:   9.8, z: -18.0, w: 14.0, d: 9.5, h: 6.4, rotY: 0 });
  // Across the South ancient street (南街对面古建商铺与茶楼)
  addJiangnanHouse({ x: -12.5, z: 27.5, w: 13.5, d: 9.0, h: 5.4, rotY: Math.PI });
  addJiangnanHouse({ x:   2.5, z: 28.2, w: 12.0, d: 8.5, h: 6.0, rotY: Math.PI });
  addJiangnanHouse({ x:  16.5, z: 27.2, w: 13.0, d: 9.2, h: 5.2, rotY: Math.PI });

  // Courtyard perimeter garden walls along the stone street
  for (const wx of [-24.5, 24.5]) {
    const laneWall = new THREE.Mesh(new THREE.BoxGeometry(11.0, 2.8, 0.32), plasterMat);
    laneWall.position.set(wx, 1.4, 12.2);
    group.add(laneWall);
    const laneCap = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.16, 0.56), clayTileMat);
    laneCap.position.set(wx, 2.88, 12.2);
    group.add(laneCap);
  }

  // Stylized ancient courtyard trees framing the outer town streets
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x453528, roughness: 0.92 });
  const canopyMats = [
    new THREE.MeshStandardMaterial({ color: 0x3b592c, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x4e6c32, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x8f6b2c, roughness: 0.86 }), // autumn ginkgo tint
  ];
  const treePositions = [
    [-11.2, 14.5, 1.15, 2],
    [ 11.4, 14.2, 1.25, 0],
    [-22.0, 17.8, 1.35, 1],
    [ 22.8, 18.2, 1.2,  2],
    [-19.5, -13.5, 1.4, 0],
    [ 19.5, -13.2, 1.3, 1],
    [ -6.8, 22.8, 1.1,  2],
    [ 10.5, 22.6, 1.25, 0],
  ];
  for (const [tx, tz, sc, ci] of treePositions) {
    const tGrp = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 2.8, 8), trunkMat);
    trunk.position.y = 1.4;
    trunk.castShadow = true;
    tGrp.add(trunk);
    for (let k = 0; k < 5; k++) {
      const a = k * 1.25;
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15 + (k % 2) * 0.3, 1), canopyMats[ci]);
      puff.position.set(Math.cos(a) * 0.75, 3.15 + (k % 3) * 0.55, Math.sin(a) * 0.75);
      puff.castShadow = true;
      tGrp.add(puff);
    }
    tGrp.position.set(tx, 0, tz);
    tGrp.scale.setScalar(sc);
    group.add(tGrp);
  }

  // Distant misty Jiangnan mountain silhouettes around the horizon (远山黛影)
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x4c5866, roughness: 0.98, metalness: 0.0 });
  const hillSpecs = [
    [-65, -75, 42, 18, 28],
    [  5, -88, 55, 24, 34],
    [ 72, -70, 46, 20, 30],
    [-85,  15, 36, 16, 48],
    [ 88,  10, 38, 19, 46],
    [  0,  88, 68, 17, 32],
  ];
  for (const [hx, hz, rx, ry, rz] of hillSpecs) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 7), hillMat);
    hill.scale.set(rx, ry, rz);
    hill.position.set(hx, ry * 0.42, hz);
    group.add(hill);
  }

  scene.add(group);
  return { group, lanternLights };
}
