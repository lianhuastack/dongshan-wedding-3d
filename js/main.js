import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildCourtyardArchitecture } from './scene-architecture.js?v=5';
import { buildWeddingDecor } from './scene-decor.js?v=5';

// =========================================================
// 1. STATION PRESETS (Camera Views + Real Empty-Venue Data)
// =========================================================
const STATIONS = {
  entrance: {
    tag: '南侧门庭与穿堂席位',
    title: '東山書院 · 穿堂宾客席与门楣',
    desc: '加深后的南侧穿堂木梁过厅，两侧整齐陈列 16 把香槟金金属竹节椅；大门外斑驳粉墙悬挂「墨池 Tea house」与左上角镶花的「東山書院」铜牌。',
    camPos: new THREE.Vector3(0.0, 1.85, 15.2),
    target: new THREE.Vector3(0.0, 1.45, 4.5),
    img: './assets/photos/entrance-sign.jpg',
    videoSeek: 0,
    pinPos: new THREE.Vector3(-3.6, 2.25, 11.75),
    pinLabel: '东山门庭',
  },
  sachet: {
    tag: '西侧互动区',
    title: '油纸伞下 · 制香囊手作案',
    desc: '手绘梅花油纸伞撑起一方雅致空间，竹节麻绳架悬挂瓷瓶与刺绣香囊，古木桌上陈列 20 味草本香料与陶制研钵。',
    camPos: new THREE.Vector3(-1.85, 1.78, -0.45),
    target: new THREE.Vector3(-5.85, 1.35, -1.55),
    img: './assets/photos/sachet-wide.jpg',
    videoSeek: 14,
    pinPos: new THREE.Vector3(-5.4, 1.95, -1.4),
    pinLabel: '制香囊处',
  },
  fans: {
    tag: '东侧打卡区',
    title: '白墙团扇阵 · 茶歇花艺台',
    desc: '斑驳粉墙前错落悬垂二十余柄彩绘团扇，微风轻旋；原木交叉腿长案与双层展架移至廊沿处，陈列中式茶饮与 NFC 鲜榨果汁。',
    camPos: new THREE.Vector3(1.85, 1.72, 0.35),
    target: new THREE.Vector3(6.2, 1.48, -0.45),
    img: './assets/photos/eave-floral.jpg',
    videoSeek: 25,
    pinPos: new THREE.Vector3(5.85, 2.05, -0.4),
    pinLabel: '团扇茶歇',
  },
};

// =========================================================
// 2. THREE.JS RENDERER, GOLDEN SUNSET HDRI & POST-PROCESSING
// =========================================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
container.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 320);
camera.position.copy(STATIONS.entrance.camPos);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI * 0.488;
controls.minDistance = 1.0;
controls.maxDistance = 42.0;
controls.target.copy(STATIONS.entrance.target);

/**
 * Golden-Hour Sunset Courtyard HDRI Environment Map (夕阳余晖环境反射)
 */
function buildSunsetCourtyardHDRI(webGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(webGLRenderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x6d504d);

  // Soft twilight-rose upper sky canopy
  const skyPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 26),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.85, 1.15), side: THREE.DoubleSide })
  );
  skyPanel.position.set(0, 12, 0);
  skyPanel.rotation.x = Math.PI / 2;
  envScene.add(skyPanel);

  // Low golden-amber setting sun glow disk (West-Southwest)
  const sunsetDisk = new THREE.Mesh(
    new THREE.CircleGeometry(5.2, 24),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(7.5, 3.8, 1.6), side: THREE.DoubleSide })
  );
  sunsetDisk.position.set(-11, 5.5, 6);
  sunsetDisk.lookAt(0, 0, 0);
  envScene.add(sunsetDisk);

  // Warm rose-gold horizon bounce walls
  const wallBounceMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.35, 0.88, 0.62),
    side: THREE.DoubleSide,
  });
  for (const [x, z, ry] of [
    [12, 0, -Math.PI / 2],
    [-12, 0, Math.PI / 2],
    [0, 12, Math.PI],
    [0, -12, 0],
  ]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(24, 10), wallBounceMat);
    wall.position.set(x, 2.5, z);
    wall.rotation.y = ry;
    envScene.add(wall);
  }

  // Warm stone courtyard bounce below
  const groundBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 26),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.45, 0.34, 0.26), side: THREE.DoubleSide })
  );
  groundBounce.position.set(0, -4, 0);
  groundBounce.rotation.x = -Math.PI / 2;
  envScene.add(groundBounce);

  const envRT = pmrem.fromScene(envScene, 0.03);
  pmrem.dispose();
  return envRT.texture;
}

scene.environment = buildSunsetCourtyardHDRI(renderer);
scene.environmentIntensity = 0.82;

// 3-Stop Golden Sunset Sky Dome (夕阳晚霞天空球，取消刺眼白昼)
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    topColor: { value: new THREE.Color(0x283659) },
    midColor: { value: new THREE.Color(0xc4694a) },
    bottomColor: { value: new THREE.Color(0xf3ae66) },
  },
  vertexShader: `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform vec3 topColor;
    uniform vec3 midColor;
    uniform vec3 bottomColor;
    varying vec3 vWorldPos;
    void main() {
      float h = clamp(normalize(vWorldPos).y, -0.1, 1.0);
      vec3 col = mix(bottomColor, midColor, smoothstep(-0.02, 0.22, h));
      col = mix(col, topColor, smoothstep(0.18, 0.65, h));
      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), skyMat);
scene.add(skyDome);
scene.fog = new THREE.FogExp2(0x8e6452, 0.0068);

// Golden Sunset Lighting Hierarchy (低角度夕阳主光 + 晚霞环境补光 + 庭院暖光地灯)
const hemiLight = new THREE.HemisphereLight(0xf6b98e, 0x4b382c, 0.72);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffa756, 2.35);
sunLight.position.set(-10.5, 6.2, 7.5);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 36;
sunLight.shadow.camera.left = -12;
sunLight.shadow.camera.right = 12;
sunLight.shadow.camera.top = 12;
sunLight.shadow.camera.bottom = -12;
sunLight.shadow.bias = -0.00025;
sunLight.shadow.normalBias = 0.025;
scene.add(sunLight);

// Soft twilight-violet cool sky fill from opposite side for rich cinematic contrast
const fillLight = new THREE.DirectionalLight(0x8ea4d2, 0.48);
fillLight.position.set(8.5, 7.0, -4.5);
scene.add(fillLight);

// Warm corridor architectural accent lights
const stageWarmLight = new THREE.PointLight(0xffbd6b, 1.45, 10.5, 1.45);
stageWarmLight.position.set(0, 2.75, -5.05);
scene.add(stageWarmLight);

const sachetWarmLight = new THREE.PointLight(0xffc97d, 1.05, 8.0, 1.5);
sachetWarmLight.position.set(-5.6, 2.4, -1.5);
scene.add(sachetWarmLight);

const fanWarmLight = new THREE.PointLight(0xffd292, 1.15, 8.0, 1.5);
fanWarmLight.position.set(6.4, 2.5, -0.4);
scene.add(fanWarmLight);

// Warm hallway ceiling light over the Chiavari seating
const hallwayWarmLight = new THREE.PointLight(0xffc37a, 1.1, 9.5, 1.5);
hallwayWarmLight.position.set(0, 3.05, 8.2);
scene.add(hallwayWarmLight);

// =========================================================
// 3. BUILD ARCHITECTURE & WEDDING DECOR
// =========================================================
const loaderFill = document.getElementById('loader-fill');
loaderFill.style.width = '40%';

const { lanternLights } = buildCourtyardArchitecture(scene);
loaderFill.style.width = '75%';

const { swayItems, uplights, floralCardsGroup } = buildWeddingDecor(scene);
loaderFill.style.width = '100%';

// Post-Processing: RenderPass -> GTAO (Solid architecture only) -> Restrained Bloom -> ACES Output
const composer = new EffectComposer(renderer);
composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
composer.setSize(window.innerWidth, window.innerHeight);

const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const gtaoPass = new GTAOPass(scene, camera, window.innerWidth, window.innerHeight);
gtaoPass.output = GTAOPass.OUTPUT.Default;
gtaoPass.updateGtaoMaterial({
  radius: 0.42,
  distanceExponent: 1.8,
  thickness: 0.85,
  scale: 1.0,
  samples: 12,
});
gtaoPass.blendIntensity = 0.68;
const origGtaoRender = gtaoPass.render.bind(gtaoPass);
gtaoPass.render = (r, writeBuf, readBuf, dt, mask) => {
  if (floralCardsGroup) floralCardsGroup.visible = false;
  origGtaoRender(r, writeBuf, readBuf, dt, mask);
  if (floralCardsGroup) floralCardsGroup.visible = true;
};
composer.addPass(gtaoPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.18,
  0.45,
  1.0
);
composer.addPass(bloomPass);

const outputPass = new OutputPass();
composer.addPass(outputPass);

setTimeout(() => {
  document.getElementById('loader').classList.add('hidden');
}, 420);

// =========================================================
// 4. AMBIENT PARTICLES: GOLDEN PETALS & IRIDESCENT BUBBLES
// =========================================================
const PETAL_COUNT = 75;
const petalGroup = new THREE.Group();
const petalData = [];
const petalGeo = new THREE.CircleGeometry(0.036, 5);
const petalColors = [0xf7c531, 0xf48422, 0xf7e066, 0xffe3b3];

for (let i = 0; i < PETAL_COUNT; i++) {
  const mat = new THREE.MeshBasicMaterial({
    color: petalColors[i % petalColors.length],
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72,
  });
  const m = new THREE.Mesh(petalGeo, mat);
  m.position.set((Math.random() - 0.5) * 11, 0.5 + Math.random() * 5.5, (Math.random() - 0.5) * 11);
  m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
  petalGroup.add(m);
  petalData.push({
    mesh: m,
    speedY: 0.14 + Math.random() * 0.2,
    driftX: (Math.random() - 0.5) * 0.22,
    phase: Math.random() * Math.PI * 2,
  });
}
scene.add(petalGroup);

const BUBBLE_COUNT = 75;
const bubbleGroup = new THREE.Group();
bubbleGroup.visible = true; // 默认开启泡泡氛围!
const bubbleData = [];
const bubbleGeo = new THREE.SphereGeometry(0.065, 14, 12);
const bubbleMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  roughness: 0.05,
  metalness: 0.1,
  transmission: 0.85,
  transparent: true,
  opacity: 0.48,
  iridescence: 1.0,
  iridescenceIOR: 1.33,
});

for (let i = 0; i < BUBBLE_COUNT; i++) {
  const b = new THREE.Mesh(bubbleGeo, bubbleMat);
  b.scale.setScalar(0.55 + Math.random() * 1.15);
  b.position.set((Math.random() - 0.5) * 9.5, 0.3 + Math.random() * 4.5, (Math.random() - 0.5) * 9.5);
  bubbleGroup.add(b);
  bubbleData.push({
    mesh: b,
    speedY: 0.25 + Math.random() * 0.35,
    phase: Math.random() * Math.PI * 2,
  });
}
scene.add(bubbleGroup);

// =========================================================
// 5. CIRCULAR VIRTUAL JOYSTICK + WASD FREE-WALK ROAMING
// =========================================================
const roamPad = document.getElementById('roam-pad');
const roamRing = roamPad.querySelector('.roam-ring');
const roamKnob = document.getElementById('roam-knob');

const joyVec = { x: 0, y: 0 }; // x: strafe [-1..1], y: forward [-1..1]
const keysPressed = new Set();
let joyDragging = false;
let joyPointerId = null;

function updateJoystickFromPoint(clientX, clientY) {
  const rect = roamRing.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxR = rect.width * 0.36;

  let dx = clientX - cx;
  let dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }
  roamKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  joyVec.x = dx / maxR;
  joyVec.y = -dy / maxR; // up = forward (+1)
}

function resetJoystick() {
  joyDragging = false;
  joyPointerId = null;
  joyVec.x = 0;
  joyVec.y = 0;
  roamKnob.style.transform = 'translate(0px, 0px)';
  roamPad.classList.remove('active');
}

roamRing.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  joyDragging = true;
  joyPointerId = e.pointerId;
  roamRing.setPointerCapture(e.pointerId);
  roamPad.classList.add('active');
  isFlying = false;
  stopCeremonialTour();
  updateJoystickFromPoint(e.clientX, e.clientY);
});

roamRing.addEventListener('pointermove', (e) => {
  if (!joyDragging || e.pointerId !== joyPointerId) return;
  e.stopPropagation();
  updateJoystickFromPoint(e.clientX, e.clientY);
});

roamRing.addEventListener('pointerup', (e) => {
  if (e.pointerId === joyPointerId) resetJoystick();
});
roamRing.addEventListener('pointercancel', resetJoystick);

window.addEventListener('keydown', (e) => {
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    keysPressed.add(e.code);
    isFlying = false;
    stopCeremonialTour();
  }
});
window.addEventListener('keyup', (e) => keysPressed.delete(e.code));

const moveForward = new THREE.Vector3();
const moveRight = new THREE.Vector3();
const moveDelta = new THREE.Vector3();

function applyFreeWalk(dt) {
  let inputX = joyVec.x;
  let inputY = joyVec.y;
  if (keysPressed.has('KeyW') || keysPressed.has('ArrowUp')) inputY += 1;
  if (keysPressed.has('KeyS') || keysPressed.has('ArrowDown')) inputY -= 1;
  if (keysPressed.has('KeyD') || keysPressed.has('ArrowRight')) inputX += 1;
  if (keysPressed.has('KeyA') || keysPressed.has('ArrowLeft')) inputX -= 1;

  const mag = Math.hypot(inputX, inputY);
  if (mag < 0.04) return;
  if (mag > 1) {
    inputX /= mag;
    inputY /= mag;
  }

  camera.getWorldDirection(moveForward);
  moveForward.y = 0;
  if (moveForward.lengthSq() < 1e-4) moveForward.set(0, 0, -1);
  moveForward.normalize();

  moveRight.crossVectors(moveForward, THREE.Object3D.DEFAULT_UP).normalize();

  const walkSpeed = 3.2;
  moveDelta
    .set(0, 0, 0)
    .addScaledVector(moveForward, inputY * walkSpeed * dt)
    .addScaledVector(moveRight, inputX * walkSpeed * dt);

  // Clamp smoothly within expanded ancient-town map bounds (able to stroll out onto the South stone street!)
  const nextX = THREE.MathUtils.clamp(camera.position.x + moveDelta.x, -24.0, 24.0);
  const nextZ = THREE.MathUtils.clamp(camera.position.z + moveDelta.z, -16.0, 26.0);
  const actualDx = nextX - camera.position.x;
  const actualDz = nextZ - camera.position.z;

  camera.position.x = nextX;
  camera.position.z = nextZ;
  controls.target.x += actualDx;
  controls.target.z += actualDz;
}

// =========================================================
// 5B. CIRCULAR ROTATION ANGLE CONTROL KNOB (右下角视角旋转旋钮)
// =========================================================
const rotDial = document.getElementById('rot-dial');
const rotRing = document.getElementById('rot-ring');
const rotPointer = document.getElementById('rot-pointer');
const rotReadout = document.getElementById('rot-readout');

let rotDragging = false;
let rotPointerId = null;
let rotLastAngle = 0;

function getPointerAngleRad(clientX, clientY) {
  const rect = rotRing.getBoundingClientRect();
  return Math.atan2(clientY - (rect.top + rect.height / 2), clientX - (rect.left + rect.width / 2));
}

function rotateViewByDelta(deltaRad) {
  // Rotate camera look direction smoothly around camera position (first-person yaw turn)
  const offset = new THREE.Vector3().subVectors(controls.target, camera.position);
  offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, -deltaRad);
  controls.target.copy(camera.position).add(offset);
}

rotRing.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  rotDragging = true;
  rotPointerId = e.pointerId;
  rotRing.setPointerCapture(e.pointerId);
  rotDial.classList.add('active');
  isFlying = false;
  stopCeremonialTour();
  rotLastAngle = getPointerAngleRad(e.clientX, e.clientY);
});

rotRing.addEventListener('pointermove', (e) => {
  if (!rotDragging || e.pointerId !== rotPointerId) return;
  e.stopPropagation();
  const curAngle = getPointerAngleRad(e.clientX, e.clientY);
  let delta = curAngle - rotLastAngle;
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  rotLastAngle = curAngle;
  rotateViewByDelta(delta * 1.15);
});

function stopRotDrag() {
  rotDragging = false;
  rotPointerId = null;
  rotDial.classList.remove('active');
}
rotRing.addEventListener('pointerup', (e) => {
  if (e.pointerId === rotPointerId) stopRotDrag();
});
rotRing.addEventListener('pointercancel', stopRotDrag);

const lookDirTmp = new THREE.Vector3();
function syncRotationDialUI() {
  camera.getWorldDirection(lookDirTmp);
  const yawDeg = ((Math.atan2(lookDirTmp.x, -lookDirTmp.z) * 180) / Math.PI + 360) % 360;
  rotPointer.style.transform = `rotate(${yawDeg.toFixed(1)}deg)`;
  rotReadout.textContent = `${Math.round(yawDeg)}°`;
}

// =========================================================
// 6. CAMERA FLIGHT & 3D PROJECTED HOTSPOT PINS
// =========================================================
let activeView = 'entrance';
let isFlying = false;
let flightProgress = 1;
const flyStartPos = new THREE.Vector3();
const flyStartTarget = new THREE.Vector3();
const flyEndPos = new THREE.Vector3();
const flyEndTarget = new THREE.Vector3();

// Ceremonial Scripted Walkthrough Tour (礼宾巡游: 正门进入 -> 主仪式台停留 -> 左看制香囊 -> 右看团扇茶歇)
let isTouring = false;
let tourElapsed = 0;
const TOUR_KEYFRAMES = [
  { t: 0.0,  pos: new THREE.Vector3( 0.0, 1.82, 15.6), target: new THREE.Vector3( 0.0,  1.60, -4.5) }, // 正门外起势
  { t: 7.5,  pos: new THREE.Vector3( 0.0, 1.78,  2.6), target: new THREE.Vector3( 0.0,  1.62, -4.6) }, // 缓缓步入穿堂抵达天井
  { t: 13.0, pos: new THREE.Vector3( 0.1, 1.74,  1.5), target: new THREE.Vector3(-0.1,  1.65, -4.7) }, // 主仪式台前缓缓停留欣赏
  { t: 18.5, pos: new THREE.Vector3(-1.85,1.72, -0.4), target: new THREE.Vector3(-5.85, 1.38, -1.55) }, // 缓缓转向左侧制香囊区
  { t: 22.0, pos: new THREE.Vector3(-2.05,1.70, -0.6), target: new THREE.Vector3(-5.85, 1.36, -1.55) }, // 制香囊区停留
  { t: 28.0, pos: new THREE.Vector3( 1.85,1.70,  0.3), target: new THREE.Vector3( 6.15, 1.48, -0.45) }, // 缓缓移向右侧团扇茶歇区
  { t: 32.0, pos: new THREE.Vector3( 2.05,1.68,  0.15),target: new THREE.Vector3( 6.25, 1.46, -0.45) }, // 团扇茶歇停留收尾
];

function startCeremonialTour() {
  isFlying = false;
  isTouring = true;
  tourElapsed = 0;
  document.getElementById('btn-tour')?.classList.add('active');
}

function stopCeremonialTour() {
  if (!isTouring) return;
  isTouring = false;
  document.getElementById('btn-tour')?.classList.remove('active');
}

function updateCeremonialTour(dt) {
  if (!isTouring) return;
  tourElapsed += dt;
  const totalT = TOUR_KEYFRAMES[TOUR_KEYFRAMES.length - 1].t;
  if (tourElapsed >= totalT) {
    stopCeremonialTour();
    return;
  }
  let idx = 0;
  while (idx < TOUR_KEYFRAMES.length - 2 && TOUR_KEYFRAMES[idx + 1].t <= tourElapsed) {
    idx++;
  }
  const k0 = TOUR_KEYFRAMES[idx];
  const k1 = TOUR_KEYFRAMES[idx + 1];
  const u = (tourElapsed - k0.t) / Math.max(0.001, k1.t - k0.t);
  const smoothU = u * u * (3 - 2 * u);
  camera.position.lerpVectors(k0.pos, k1.pos, smoothU);
  controls.target.lerpVectors(k0.target, k1.target, smoothU);
}

let isNoon = false; // false = 傍晚夕阳 (default), true = 正午晴光
let noonFactor = 0;

function flyToStation(key, openCard = true) {
  const st = STATIONS[key];
  if (!st) return;
  stopCeremonialTour();
  activeView = key;

  flyStartPos.copy(camera.position);
  flyStartTarget.copy(controls.target);
  flyEndPos.copy(st.camPos);
  flyEndTarget.copy(st.target);
  flightProgress = 0;
  isFlying = true;

  document.querySelectorAll('.dock-item').forEach((el) => {
    el.classList.toggle('active', el.dataset.view === key);
  });

  if (openCard) {
    document.getElementById('station-tag').textContent = st.tag;
    document.getElementById('station-title').textContent = st.title;
    document.getElementById('station-desc').textContent = st.desc;
    document.getElementById('station-img').src = st.img;
    document.getElementById('station-card').classList.remove('collapsed');
  }
}

controls.addEventListener('start', () => {
  isFlying = false;
  stopCeremonialTour();
});

const hotspotLayer = document.getElementById('hotspot-layer');
const pinElements = [];
for (const [key, st] of Object.entries(STATIONS)) {
  if (!st.pinPos) continue;
  const btn = document.createElement('button');
  btn.className = 'hotspot-pin';
  btn.innerHTML = `<span class="hotspot-dot"></span><span>${st.pinLabel}</span>`;
  btn.addEventListener('click', () => flyToStation(key, true));
  hotspotLayer.appendChild(btn);
  pinElements.push({ key, pos: st.pinPos, el: btn });
}

const tempVec = new THREE.Vector3();
function updateHotspotPins() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  for (const item of pinElements) {
    tempVec.copy(item.pos).project(camera);
    if (tempVec.z > 1) {
      item.el.style.opacity = '0';
      item.el.style.pointerEvents = 'none';
    } else {
      const x = (tempVec.x * 0.5 + 0.5) * w;
      const y = (-tempVec.y * 0.5 + 0.5) * h;
      item.el.style.left = `${x}px`;
      item.el.style.top = `${y}px`;
      item.el.style.opacity = activeView === item.key ? '0.42' : '1';
      item.el.style.pointerEvents = 'auto';
    }
  }
}

// =========================================================
// 7. AUTO-CAPTURE CRISP EMPTY-VENUE FRAMES FROM WALKTHROUGH VIDEO
// =========================================================
function captureVideoThumbnails() {
  const hiddenVideo = document.createElement('video');
  hiddenVideo.src = './assets/video/walkthrough.mp4';
  hiddenVideo.muted = true;
  hiddenVideo.playsInline = true;
  hiddenVideo.crossOrigin = 'anonymous';
  hiddenVideo.preload = 'auto';

  const jobs = [
    { sec: 1.5, stationKeys: ['overview', 'stage'], imgSelector: 'img[data-video-frame="stage"]' },
    { sec: 31.5, stationKeys: ['fans'], imgSelector: 'img[data-video-frame="fans"]' },
  ];
  let idx = 0;

  hiddenVideo.addEventListener('loadeddata', () => {
    hiddenVideo.currentTime = jobs[0].sec;
  });

  hiddenVideo.addEventListener('seeked', () => {
    const job = jobs[idx];
    if (!job) return;
    const canvas = document.createElement('canvas');
    canvas.width = hiddenVideo.videoWidth || 720;
    canvas.height = hiddenVideo.videoHeight || 1280;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(hiddenVideo, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);

    for (const sk of job.stationKeys) {
      if (!STATIONS[sk]) continue;
      STATIONS[sk].img = dataUrl;
      if (activeView === sk) {
        document.getElementById('station-img').src = dataUrl;
      }
    }
    const galleryImg = document.querySelector(job.imgSelector);
    if (galleryImg) galleryImg.src = dataUrl;

    idx++;
    if (idx < jobs.length) {
      hiddenVideo.currentTime = jobs[idx].sec;
    }
  });
}
captureVideoThumbnails();

// =========================================================
// 8. UI CONTROLS & MEDIA MODAL
// =========================================================
document.querySelectorAll('.dock-item').forEach((btn) => {
  btn.addEventListener('click', () => flyToStation(btn.dataset.view, true));
});

document.getElementById('card-close').addEventListener('click', () => {
  document.getElementById('station-card').classList.add('collapsed');
});

const btnTime = document.getElementById('btn-time');
btnTime.addEventListener('click', () => {
  isNoon = !isNoon;
  btnTime.classList.toggle('active', isNoon);
  document.getElementById('time-icon').textContent = isNoon ? '🌇' : '☀';
  document.getElementById('time-label').textContent = isNoon ? '傍晚夕阳' : '正午晴光';
});

const btnPetals = document.getElementById('btn-petals');
btnPetals.addEventListener('click', () => {
  petalGroup.visible = !petalGroup.visible;
  btnPetals.classList.toggle('active', petalGroup.visible);
});

const btnBubbles = document.getElementById('btn-bubbles');
btnBubbles.addEventListener('click', () => {
  bubbleGroup.visible = !bubbleGroup.visible;
  btnBubbles.classList.toggle('active', bubbleGroup.visible);
});

const btnTour = document.getElementById('btn-tour');
if (btnTour) {
  btnTour.addEventListener('click', () => {
    if (isTouring) stopCeremonialTour();
    else startCeremonialTour();
  });
}

const mediaModal = document.getElementById('media-modal');
const walkthroughVideo = document.getElementById('walkthrough-video');

function openModal(tabName = 'video', seekSec = null) {
  mediaModal.hidden = false;
  document.querySelectorAll('.tab-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-pane').forEach((p) => {
    p.classList.toggle('active', p.id === `pane-${tabName}`);
  });
  if (tabName === 'video' && seekSec !== null) {
    walkthroughVideo.currentTime = seekSec;
    walkthroughVideo.play().catch(() => {});
  }
}

function closeModal() {
  mediaModal.hidden = true;
  walkthroughVideo.pause();
}

document.getElementById('btn-gallery').addEventListener('click', () => openModal('video'));
document.getElementById('modal-close').addEventListener('click', closeModal);
mediaModal.addEventListener('click', (e) => {
  if (e.target === mediaModal) closeModal();
});

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => openModal(btn.dataset.tab));
});

document.querySelectorAll('.chapter-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const sec = Number(btn.dataset.time || 0);
    walkthroughVideo.currentTime = sec;
    walkthroughVideo.play().catch(() => {});
  });
});

document.getElementById('btn-station-video').addEventListener('click', () => {
  const st = STATIONS[activeView] || STATIONS.overview;
  openModal('video', st.videoSeek);
});

document.getElementById('btn-station-photo').addEventListener('click', () => openModal('photos'));
document.getElementById('station-preview').addEventListener('click', () => {
  const st = STATIONS[activeView] || STATIONS.overview;
  openLightbox(st.img, st.title);
});

const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxCap = document.getElementById('lightbox-caption');

function openLightbox(src, caption) {
  lightboxImg.src = src;
  lightboxCap.textContent = caption || '';
  lightbox.hidden = false;
}

document.querySelectorAll('.photo-card').forEach((card) => {
  card.addEventListener('click', () => {
    const img = card.querySelector('img');
    const cap = card.querySelector('figcaption');
    openLightbox(img.src, cap ? cap.textContent : '');
  });
});

document.getElementById('lightbox-close').addEventListener('click', () => (lightbox.hidden = true));
lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox) lightbox.hidden = true;
});

// =========================================================
// 9. ANIMATION LOOP (傍晚夕阳 <-> 正午晴光)
// =========================================================
const clock = new THREE.Clock();
const sunsetTop = new THREE.Color(0x283659);
const sunsetMid = new THREE.Color(0xc4694a);
const sunsetBot = new THREE.Color(0xf3ae66);
const noonTop = new THREE.Color(0x4f84c4);
const noonMid = new THREE.Color(0x9bc4e6);
const noonBot = new THREE.Color(0xe6eff5);

const sunsetFog = new THREE.Color(0x8e6452);
const noonFog = new THREE.Color(0xd2dce3);

const sunsetSunColor = new THREE.Color(0xffa756);
const noonSunColor = new THREE.Color(0xfff9ef);
const sunsetSunPos = new THREE.Vector3(-10.5, 6.2, 7.5);
const noonSunPos = new THREE.Vector3(1.8, 17.5, 2.8);

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  applyFreeWalk(dt);
  updateCeremonialTour(dt);

  if (isFlying) {
    flightProgress = Math.min(1, flightProgress + dt * 0.95);
    const ease = 1 - Math.pow(1 - flightProgress, 3);
    camera.position.lerpVectors(flyStartPos, flyEndPos, ease);
    controls.target.lerpVectors(flyStartTarget, flyEndTarget, ease);
    if (flightProgress >= 1) isFlying = false;
  }

  const targetNoon = isNoon ? 1 : 0;
  noonFactor += (targetNoon - noonFactor) * Math.min(1, dt * 3.0);

  skyMat.uniforms.topColor.value.lerpColors(sunsetTop, noonTop, noonFactor);
  skyMat.uniforms.midColor.value.lerpColors(sunsetMid, noonMid, noonFactor);
  skyMat.uniforms.bottomColor.value.lerpColors(sunsetBot, noonBot, noonFactor);
  scene.fog.color.lerpColors(sunsetFog, noonFog, noonFactor);

  sunLight.color.lerpColors(sunsetSunColor, noonSunColor, noonFactor);
  sunLight.position.lerpVectors(sunsetSunPos, noonSunPos, noonFactor);

  scene.environmentIntensity = THREE.MathUtils.lerp(0.82, 0.95, noonFactor);
  hemiLight.intensity = THREE.MathUtils.lerp(0.72, 1.05, noonFactor);
  sunLight.intensity = THREE.MathUtils.lerp(2.35, 2.6, noonFactor);
  fillLight.intensity = THREE.MathUtils.lerp(0.48, 0.35, noonFactor);
  stageWarmLight.intensity = THREE.MathUtils.lerp(1.45, 0.55, noonFactor);
  sachetWarmLight.intensity = THREE.MathUtils.lerp(1.05, 0.45, noonFactor);
  fanWarmLight.intensity = THREE.MathUtils.lerp(1.15, 0.45, noonFactor);
  hallwayWarmLight.intensity = THREE.MathUtils.lerp(1.1, 0.45, noonFactor);

  for (const u of uplights) {
    u.intensity = THREE.MathUtils.lerp(0.85, 0.12, noonFactor);
  }
  for (const l of lanternLights) {
    l.light.intensity = THREE.MathUtils.lerp(1.15, 0.25, noonFactor);
    l.mat.emissiveIntensity = THREE.MathUtils.lerp(0.85, 0.3, noonFactor);
  }

  for (const s of swayItems) {
    s.obj.rotation[s.axis] = s.base + Math.sin(elapsed * s.speed) * s.amp;
  }

  if (petalGroup.visible) {
    for (const p of petalData) {
      p.mesh.position.y -= p.speedY * dt;
      p.mesh.position.x += Math.sin(elapsed * 0.9 + p.phase) * 0.14 * dt + p.driftX * dt;
      p.mesh.rotation.x += 0.9 * dt;
      p.mesh.rotation.y += 1.2 * dt;
      if (p.mesh.position.y < 0.08) {
        p.mesh.position.y = 5.6;
        p.mesh.position.x = (Math.random() - 0.5) * 11;
        p.mesh.position.z = (Math.random() - 0.5) * 11;
      }
    }
  }

  if (bubbleGroup.visible) {
    for (const b of bubbleData) {
      b.mesh.position.y += b.speedY * dt;
      b.mesh.position.x += Math.sin(elapsed * 1.3 + b.phase) * 0.18 * dt;
      if (b.mesh.position.y > 5.8) {
        b.mesh.position.y = 0.2;
        b.mesh.position.x = (Math.random() - 0.5) * 9.5;
        b.mesh.position.z = (Math.random() - 0.5) * 9.5;
      }
    }
  }

  controls.update();
  syncRotationDialUI();
  updateHotspotPins();
  composer.render();
}

animate();

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  gtaoPass.setSize(w, h);
});
