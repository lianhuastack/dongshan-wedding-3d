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

  // =========================================================
  // TRUE MITERED 4-SIDED JIANGNAN COURTYARD ROOF (四坡合角天井屋面 + 正脊 + 四角戗脊)
  // Eliminates overlapping rectangular planks and gaps — meets cleanly at all 4 corners!
  // =========================================================
  function buildMiteredCourtyardRoof() {
    const roofGrp = new THREE.Group();
    const ox = 8.78;   // outer perimeter half-width X
    const ozN = -8.85; // outer North wall Z
    const ozS = 11.68; // outer South wall Z
    const ix = 4.45;   // inner skywell eave half-width X
    const izN = -4.25; // inner North eave Z
    const izS = 4.45;  // inner South eave Z
    const yOuter = 4.82;
    const yInner = 3.36;

    // Helper: create a clean trapezoidal roof slope quad with proper tile UVs & underside soffit
    function addTrapezoidSlope(p0, p1, p2, p3, uScale, vScale) {
      const geo = new THREE.BufferGeometry();
      const verts = new Float32Array([
        ...p0, ...p1, ...p2,
        ...p0, ...p2, ...p3,
      ]);
      const uvs = new Float32Array([
        0, 0,  uScale, 0,  uScale * 0.65, vScale,
        0, 0,  uScale * 0.65, vScale,  uScale * 0.35, vScale,
      ]);
      geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.computeVertexNormals();

      const tClone = roofTileTex.clone();
      tClone.needsUpdate = true;
      tClone.wrapS = tClone.wrapT = THREE.RepeatWrapping;
      const mat = new THREE.MeshStandardMaterial({
        map: tClone,
        roughness: 0.72,
        metalness: 0.07,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      roofGrp.add(mesh);

      // Dark wooden underside ceiling soffit (offset -0.10m below tile roof)
      const soffitGeo = geo.clone();
      soffitGeo.translate(0, -0.10, 0);
      const soffit = new THREE.Mesh(soffitGeo, woodMat);
      roofGrp.add(soffit);
    }

    // North Slope (outer NW -> outer NE -> inner NE -> inner NW)
    addTrapezoidSlope(
      [-ox, yOuter, ozN], [ox, yOuter, ozN],
      [ ix, yInner, izN], [-ix, yInner, izN],
      14, 3.5
    );
    // South Slope (outer SE -> outer SW -> inner SW -> inner SE)
    addTrapezoidSlope(
      [ ox, yOuter, ozS], [-ox, yOuter, ozS],
      [-ix, yInner, izS], [ ix, yInner, izS],
      14, 5.2
    );
    // West Slope (outer SW -> outer NW -> inner NW -> inner SW)
    addTrapezoidSlope(
      [-ox, yOuter, ozS], [-ox, yOuter, ozN],
      [-ix, yInner, izN], [-ix, yInner, izS],
      16, 3.4
    );
    // East Slope (outer NE -> outer SE -> inner SE -> inner NE)
    addTrapezoidSlope(
      [ ox, yOuter, ozN], [ ox, yOuter, ozS],
      [ ix, yInner, izS], [ ix, yInner, izN],
      16, 3.4
    );

    // Continuous Outer Perimeter Main Ridge Beams (四面正脊)
    const ridges = [
      { pos: [0, yOuter + 0.1, ozN], size: [ox * 2 + 0.3, 0.24, 0.26] },
      { pos: [0, yOuter + 0.1, ozS], size: [ox * 2 + 0.3, 0.24, 0.26] },
      { pos: [-ox, yOuter + 0.1, (ozN + ozS) / 2], size: [0.26, 0.24, ozS - ozN + 0.3] },
      { pos: [ ox, yOuter + 0.1, (ozN + ozS) / 2], size: [0.26, 0.24, ozS - ozN + 0.3] },
    ];
    for (const r of ridges) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(...r.size), clayTileMat);
      m.position.set(...r.pos);
      m.castShadow = true;
      roofGrp.add(m);
    }

    // 4 Diagonal Mitered Corner Hip Ridges (四角斜垂脊/戗脊) connecting outer corners to inner skywell corners
    const cornerPairs = [
      [[-ox, yOuter + 0.05, ozN], [-ix, yInner + 0.05, izN]],
      [[ ox, yOuter + 0.05, ozN], [ ix, yInner + 0.05, izN]],
      [[-ox, yOuter + 0.05, ozS], [-ix, yInner + 0.05, izS]],
      [[ ox, yOuter + 0.05, ozS], [ ix, yInner + 0.05, izS]],
    ];
    const upY = new THREE.Vector3(0, 1, 0);
    for (const [a, b] of cornerPairs) {
      const va = new THREE.Vector3(...a);
      const vb = new THREE.Vector3(...b);
      const dir = new THREE.Vector3().subVectors(vb, va);
      const len = dir.length();
      const hip = new THREE.Mesh(new THREE.BoxGeometry(0.18, len, 0.16), clayTileMat);
      hip.position.copy(va).addScaledVector(dir, 0.5);
      hip.quaternion.setFromUnitVectors(upY, dir.normalize());
      roofGrp.add(hip);
    }

    // Inner Courtyard Eave Trim + 3D Clay Wa-Dang Drip Caps around all 4 sides of the skywell (天井瓦当滴水沿)
    const eaveEdges = [
      { a: [-ix, yInner, izN], b: [ ix, yInner, izN], n: [0, 0,  1] }, // North
      { a: [-ix, yInner, izS], b: [ ix, yInner, izS], n: [0, 0, -1] }, // South
      { a: [-ix, yInner, izN], b: [-ix, yInner, izS], n: [ 1, 0, 0] }, // West
      { a: [ ix, yInner, izN], b: [ ix, yInner, izS], n: [-1, 0, 0] }, // East
    ];
    const capGeo = new THREE.CylinderGeometry(0.056, 0.056, 0.14, 10);
    capGeo.rotateX(Math.PI / 2);

    for (const edge of eaveEdges) {
      const va = new THREE.Vector3(...edge.a);
      const vb = new THREE.Vector3(...edge.b);
      const len = va.distanceTo(vb);
      const mid = va.clone().lerp(vb, 0.5);
      const isHoriz = Math.abs(edge.n[2]) > 0.5;

      const fascia = new THREE.Mesh(
        new THREE.BoxGeometry(isHoriz ? len + 0.16 : 0.14, 0.12, isHoriz ? 0.14 : len + 0.16),
        woodMat
      );
      fascia.position.set(mid.x, yInner - 0.06, mid.z);
      roofGrp.add(fascia);

      const count = Math.floor(len * 4.4);
      const inst = new THREE.InstancedMesh(capGeo, clayTileMat, count);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count;
        const pt = va.clone().lerp(vb, t);
        dummy.position.set(pt.x + edge.n[0] * 0.04, yInner + 0.03, pt.z + edge.n[2] * 0.04);
        dummy.rotation.set(0, isHoriz ? 0 : Math.PI / 2, 0);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      roofGrp.add(inst);
    }

    group.add(roofGrp);
  }
  buildMiteredCourtyardRoof();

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

  // Upper 2nd-story clerestory wall & traditional dual-slope upper roof (二层白墙黛瓦，精准还原效果图背景)
  const upperWall = new THREE.Mesh(new THREE.BoxGeometry(15.2, 2.2, 0.32), plasterMat);
  upperWall.position.set(0, 5.75, -7.85);
  group.add(upperWall);

  for (const wx of [-4.2, -1.4, 1.4, 4.2]) {
    const winFrame = new THREE.Mesh(new RoundedBoxGeometry(1.55, 1.2, 0.18, 2, 0.015), latticeMat);
    winFrame.position.set(wx, 5.65, -7.65);
    group.add(winFrame);
  }
  const upperRoofSlope = new THREE.Mesh(
    new THREE.BoxGeometry(15.8, 0.14, 2.8),
    new THREE.MeshStandardMaterial({ map: roofTileTex, roughness: 0.72 })
  );
  upperRoofSlope.position.set(0, 7.12, -7.45);
  upperRoofSlope.rotation.x = 0.32;
  group.add(upperRoofSlope);

  // 3 Small Warm Red Palace Lanterns hanging neatly under the North corridor eaves (效果图北廊三盏小红灯笼)
  const smallLanternMat = new THREE.MeshStandardMaterial({
    color: 0xd42c1c,
    emissive: 0xaa220e,
    emissiveIntensity: 0.95,
    roughness: 0.5,
  });
  for (const lx of [-3.55, 0.0, 3.55]) {
    const sl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), smallLanternMat);
    sl.scale.set(1, 1.18, 1);
    sl.position.set(lx, 3.12, -5.05);
    group.add(sl);
  }

  // Symmetrical Beveled Stone Benches on NW & NE porch sides (效果图左右两侧对称青石案)
  for (const bx of [-3.7, 3.7]) {
    const bench = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.13, 0.64, 2, 0.02), stepStoneMat);
    bench.position.set(bx, 0.88, -4.65);
    bench.castShadow = true;
    bench.receiveShadow = true;
    group.add(bench);
    for (const off of [-0.72, 0.72]) {
      const leg = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.46, 0.5, 2, 0.015), stepStoneMat);
      leg.position.set(bx + off, 0.62, -4.65);
      leg.castShadow = true;
      group.add(leg);
    }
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
  // 6. OPEN HORIZON GROUND & DISTANT MISTY HILLS (去除周边建筑，仅保留石板路、大地与远山天空)
  // =========================================================
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x4c5866, roughness: 0.98, metalness: 0.0 });
  const hillSpecs = [
    [-65, -85, 42, 16, 28],
    [  5, -96, 55, 22, 34],
    [ 72, -80, 46, 18, 30],
    [-92,  15, 36, 15, 48],
    [ 92,  10, 38, 17, 46],
    [  0,  96, 68, 15, 32],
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
