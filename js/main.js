import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildCourtyardArchitecture } from './scene-architecture.js?v=16';
import { buildWeddingDecor } from './scene-decor.js?v=16';

// =========================================================
// 1. STATION PRESETS (Camera Views)
// =========================================================
const STATIONS = {
  entrance: {
    camPos: new THREE.Vector3(0.0, 1.85, 15.2),
    target: new THREE.Vector3(0.0, 1.45, 4.5),
    pinPos: new THREE.Vector3(-3.6, 2.25, 11.75),
    pinLabel: '东山门庭',
  },
  sachet: {
    camPos: new THREE.Vector3(-1.85, 1.78, -0.45),
    target: new THREE.Vector3(-5.85, 1.35, -1.55),
    pinPos: new THREE.Vector3(-5.4, 1.95, -1.4),
    pinLabel: '制香囊处',
  },
  fans: {
    camPos: new THREE.Vector3(1.85, 1.72, 0.35),
    target: new THREE.Vector3(6.2, 1.48, -0.45),
    pinPos: new THREE.Vector3(5.85, 2.05, -0.4),
    pinLabel: '团扇茶歇',
  },
};

// =========================================================
// 2. THREE.JS RENDERER, GOLDEN SUNSET HDRI & POST-PROCESSING
// =========================================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.innerWidth < 820;
const renderer = new THREE.WebGLRenderer({
  antialias: !isMobile,
  powerPreference: 'high-performance',
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.25 : 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
container.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 320);
camera.position.copy(STATIONS.entrance.camPos);

const EYE_HEIGHT = 1.68;
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = false;
controls.enableRotate = false; // 由自定义原地滑动旋转接管，与右下角旋钮 100% 一致
controls.enablePan = false;
controls.enableZoom = true;
controls.minDistance = 0.8;
controls.maxDistance = 24.0;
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
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 36;
sunLight.shadow.camera.left = -12;
sunLight.shadow.camera.right = 12;
sunLight.shadow.camera.top = 12;
sunLight.shadow.camera.bottom = -12;
sunLight.shadow.bias = -0.0003;
sunLight.shadow.normalBias = 0.03;
scene.add(sunLight);

// Soft twilight-violet cool sky fill from opposite side for rich cinematic contrast
const fillLight = new THREE.DirectionalLight(0x8ea4d2, 0.52);
fillLight.position.set(8.5, 7.0, -4.5);
scene.add(fillLight);

// 2 lean warm corridor fill lights (replacing 10+ heavy PointLights for 60fps mobile performance!)
const stageWarmLight = new THREE.PointLight(0xffbd6b, 1.5, 13.0, 1.4);
stageWarmLight.position.set(0, 2.75, -5.05);
scene.add(stageWarmLight);

const hallwayWarmLight = new THREE.PointLight(0xffc37a, 1.15, 11.0, 1.45);
hallwayWarmLight.position.set(0, 3.05, 8.2);
scene.add(hallwayWarmLight);

// =========================================================
// 3. BUILD ARCHITECTURE & WEDDING DECOR
// =========================================================
const loaderFill = document.getElementById('loader-fill');
loaderFill.style.width = '40%';

const { lanternLights } = buildCourtyardArchitecture(scene);
loaderFill.style.width = '75%';

const { swayItems, uplights } = buildWeddingDecor(scene);
loaderFill.style.width = '100%';

setTimeout(() => {
  document.getElementById('loader').classList.add('hidden');
}, 260);

// =========================================================
// 4. AMBIENT PARTICLES: GOLDEN GINKGO LEAVES (银杏叶飘落) & IRIDESCENT BUBBLES
// =========================================================
function createGinkgoLeafGeometry() {
  // Authentic photo-matched fan-shaped Ginkgo biloba leaf:
  // long slender gently curved stem + ~116° straight-concave V-sides + wavy scalloped fan arc (no heart cleft!)
  const s = new THREE.Shape();
  // Curved slender petiole stem
  s.moveTo(-0.014, -0.058);
  s.quadraticCurveTo(-0.005, -0.028, 0.002, -0.002);
  // Right slightly-concave fan edge
  s.quadraticCurveTo(0.022, 0.014, 0.048, 0.032);
  // Broad organic wavy fan outer arc (right corner -> gentle wave -> subtle center dip -> left corner)
  s.bezierCurveTo(0.052, 0.044, 0.034, 0.056, 0.018, 0.054);
  s.quadraticCurveTo(0.004, 0.050, -0.004, 0.052);
  s.bezierCurveTo(-0.022, 0.058, -0.046, 0.048, -0.048, 0.034);
  // Left slightly-concave fan edge back to stem
  s.quadraticCurveTo(-0.022, 0.014, -0.003, -0.002);
  s.quadraticCurveTo(-0.009, -0.028, -0.017, -0.058);
  s.closePath();

  const geo = new THREE.ShapeGeometry(s, 8);
  // Subtle natural 3D cup curvature on the falling Ginkgo leaf
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = y > 0 ? (x * x) * 1.8 : 0;
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return geo;
}

const LEAF_COUNT = isMobile ? 55 : 85;
const petalGroup = new THREE.Group();
const petalData = [];
const ginkgoGeo = createGinkgoLeafGeometry();
const ginkgoColors = [0xf7cf38, 0xeeb824, 0xfae16c, 0xe29b22, 0xf2c641];

for (let i = 0; i < LEAF_COUNT; i++) {
  const mat = new THREE.MeshStandardMaterial({
    color: ginkgoColors[i % ginkgoColors.length],
    roughness: 0.55,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const m = new THREE.Mesh(ginkgoGeo, mat);
  const scale = 0.85 + Math.random() * 0.7;
  m.scale.setScalar(scale);
  m.position.set((Math.random() - 0.5) * 11, 0.5 + Math.random() * 5.8, (Math.random() - 0.5) * 11);
  m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
  petalGroup.add(m);
  petalData.push({
    mesh: m,
    speedY: 0.16 + Math.random() * 0.22,
    driftX: (Math.random() - 0.5) * 0.26,
    phase: Math.random() * Math.PI * 2,
    spin: 0.7 + Math.random() * 0.9,
  });
}
scene.add(petalGroup);

// Lightweight physical bubbles (avoid expensive transmission refraction pass on mobile!)
const BUBBLE_COUNT = isMobile ? 38 : 60;
const bubbleGroup = new THREE.Group();
bubbleGroup.visible = true; // 默认开启泡泡氛围!
const bubbleData = [];
const bubbleGeo = new THREE.SphereGeometry(0.065, 10, 8);
const bubbleMat = new THREE.MeshPhysicalMaterial({
  color: 0xfff8f0,
  roughness: 0.08,
  metalness: 0.15,
  transparent: true,
  opacity: 0.36,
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

  const walkSpeed = 2.6;
  moveDelta
    .set(0, 0, 0)
    .addScaledVector(moveForward, inputY * walkSpeed * dt)
    .addScaledVector(moveRight, inputX * walkSpeed * dt);

  // Ground-locked walking: strictly horizontal movement at human eye height (never flies up!)
  const nextX = THREE.MathUtils.clamp(camera.position.x + moveDelta.x, -22.0, 22.0);
  const nextZ = THREE.MathUtils.clamp(camera.position.z + moveDelta.z, -14.0, 25.0);
  const actualDx = nextX - camera.position.x;
  const actualDz = nextZ - camera.position.z;

  camera.position.x = nextX;
  camera.position.z = nextZ;
  // Gently keep camera at ground eye-level while walking
  const dy = (EYE_HEIGHT - camera.position.y) * Math.min(1, dt * 6.0);
  camera.position.y += dy;
  controls.target.x += actualDx;
  controls.target.z += actualDz;
  controls.target.y += dy;
}

// =========================================================
// 5B. CIRCULAR 2D LOOK CONTROL (右下角：滑一下动一下、停手即停，绝不吸住一直旋转)
// =========================================================
const rotDial = document.getElementById('rot-dial');
const rotRing = document.getElementById('rot-ring');
const rotKnob = document.getElementById('rot-knob');

let rotDragging = false;
let rotPointerId = null;
let rotLastX = 0;
let rotLastY = 0;

function rotateCameraBySwipe(dx, dy) {
  const offset = new THREE.Vector3().subVectors(controls.target, camera.position);
  const dist = Math.max(1.5, offset.length());

  // Gentle direct delta rotation: move mouse/finger -> view turns proportionally and stops immediately!
  const yawDelta = -dx * 0.0045;
  const pitchDelta = -dy * 0.0032;

  const spherical = new THREE.Spherical().setFromVector3(offset);
  spherical.theta += yawDelta;
  spherical.phi = THREE.MathUtils.clamp(spherical.phi - pitchDelta, Math.PI * 0.33, Math.PI * 0.64);
  spherical.radius = dist;

  offset.setFromSpherical(spherical);
  controls.target.copy(camera.position).add(offset);
}

function updateLookKnobVisual(clientX, clientY) {
  const rect = rotRing.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxR = rect.width * 0.34;
  let ox = clientX - cx;
  let oy = clientY - cy;
  const d = Math.hypot(ox, oy);
  if (d > maxR) {
    ox = (ox / d) * maxR;
    oy = (oy / d) * maxR;
  }
  rotKnob.style.transform = `translate(${ox}px, ${oy}px)`;
}

function resetLookPad() {
  rotDragging = false;
  rotPointerId = null;
  rotKnob.style.transform = 'translate(0px, 0px)';
  rotDial.classList.remove('active');
}

rotRing.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  rotDragging = true;
  rotPointerId = e.pointerId;
  rotLastX = e.clientX;
  rotLastY = e.clientY;
  rotRing.setPointerCapture(e.pointerId);
  rotDial.classList.add('active');
  isFlying = false;
  stopCeremonialTour();
  updateLookKnobVisual(e.clientX, e.clientY);
});

rotRing.addEventListener('pointermove', (e) => {
  if (!rotDragging || e.pointerId !== rotPointerId) return;
  e.stopPropagation();
  const dx = e.clientX - rotLastX;
  const dy = e.clientY - rotLastY;
  rotLastX = e.clientX;
  rotLastY = e.clientY;
  updateLookKnobVisual(e.clientX, e.clientY);
  rotateCameraBySwipe(dx, dy);
});

rotRing.addEventListener('pointerup', (e) => {
  if (e.pointerId === rotPointerId) resetLookPad();
});
rotRing.addEventListener('pointercancel', resetLookPad);

// Main 3D canvas drag: identical in-place swipe look rotation as the bottom-right control!
let canvasDragging = false;
let canvasPointerId = null;
let canvasLastX = 0;
let canvasLastY = 0;

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  canvasDragging = true;
  canvasPointerId = e.pointerId;
  canvasLastX = e.clientX;
  canvasLastY = e.clientY;
  isFlying = false;
  stopCeremonialTour();
});

window.addEventListener('pointermove', (e) => {
  if (!canvasDragging || e.pointerId !== canvasPointerId) return;
  const dx = e.clientX - canvasLastX;
  const dy = e.clientY - canvasLastY;
  canvasLastX = e.clientX;
  canvasLastY = e.clientY;
  rotateCameraBySwipe(dx, dy);
});

window.addEventListener('pointerup', (e) => {
  if (e.pointerId === canvasPointerId) {
    canvasDragging = false;
    canvasPointerId = null;
  }
});
window.addEventListener('pointercancel', () => {
  canvasDragging = false;
  canvasPointerId = null;
});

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

function flyToStation(key) {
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
// 7. UI CONTROLS
// =========================================================
document.querySelectorAll('.dock-item').forEach((btn) => {
  btn.addEventListener('click', () => flyToStation(btn.dataset.view));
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
  stageWarmLight.intensity = THREE.MathUtils.lerp(1.5, 0.55, noonFactor);
  hallwayWarmLight.intensity = THREE.MathUtils.lerp(1.15, 0.45, noonFactor);

  for (const u of uplights) {
    if (u.mat) u.mat.opacity = THREE.MathUtils.lerp(0.24, 0.04, noonFactor);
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
  updateHotspotPins();
  renderer.render(scene, camera);
}

animate();

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});
