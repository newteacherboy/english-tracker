import * as T from '../vendor/three-0.180.0/three.module.min.js';
import { getAvailableGrades, getUnitsForGrade, getFilteredUniquePool, setExternalBank } from './words.js';

const $ = id => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = T.MathUtils.lerp;

// ===== SOUND ENGINE (Web Audio, zero external dependencies) =====
let soundOn = true;
let audioCtx = null;

function ensureAudio() {
  if (!soundOn) return null;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state !== 'running') void audioCtx.resume().catch(() => {});
    return audioCtx;
  } catch {
    return null;
  }
}

function playSfx(type) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime;

  const tone = (freq, dur, wave = 'triangle', vol = 0.08, delay = 0, endFreq = null) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(freq, now + delay);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, now + delay + dur);
    g.gain.setValueAtTime(0.0001, now + delay);
    g.gain.exponentialRampToValueAtTime(vol, now + delay + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
    o.connect(g).connect(ctx.destination);
    o.start(now + delay);
    o.stop(now + delay + dur + 0.02);
  };

  const noise = (dur, cutoff, vol = 0.25, delay = 0) => {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp((-i / len) * 5);
    const src = ctx.createBufferSource();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    src.buffer = buf;
    flt.type = 'lowpass';
    flt.frequency.value = cutoff;
    g.gain.value = vol;
    src.connect(flt).connect(g).connect(ctx.destination);
    src.start(now + delay);
  };

  if (type === 'launch') {
    tone(190, 0.22, 'sawtooth', 0.07, 0, 420);
    noise(0.14, 900, 0.14);
  } else if (type === 'impact') {
    noise(0.28, 340, 0.34);
    tone(110, 0.24, 'sine', 0.14, 0, 42);
  } else if (type === 'shield-up') {
    tone(440, 0.14, 'sine', 0.07, 0, 660);
    tone(660, 0.18, 'triangle', 0.06, 0.07, 880);
  } else if (type === 'shield-block') {
    tone(780, 0.16, 'triangle', 0.1, 0, 1220);
    tone(520, 0.2, 'sine', 0.08, 0.04, 320);
  } else if (type === 'combo') {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, i * 0.07));
  } else if (type === 'wrong') {
    tone(220, 0.18, 'sawtooth', 0.06, 0, 140);
  } else if (type === 'swap') {
    tone(480, 0.14, 'sine', 0.08, 0, 720);
    tone(720, 0.16, 'sine', 0.08, 0.12, 540);
  } else if (type === 'victory') {
    [523, 659, 784, 1047, 1318].forEach((f, i) => tone(f, 0.32, 'triangle', 0.1, i * 0.1));
  }
}

// ===== 3D STRATEGY SCENE =====
let renderer, scene, camera;
let clock = new T.Clock();
let riverMesh, clouds = [], flags = [];
let castles = {};
let projectiles = [];
let particles = [];
let shakePower = 0;

// ===== MOBILE GPU PERFORMANCE PROFILE =====
const IS_ANDROID = /Android/i.test(navigator.userAgent || '');
const portraitPhone = matchMedia('(orientation: portrait) and (max-width: 820px)');
function nativeOrientation() {
  try { return window.frameElement && parent.dmPhoneOrientation; } catch { return null; }
}
function matchOrientation(playing) {
  document.body.classList.toggle('is-match-playing', playing);
  nativeOrientation()?.setGame(window.frameElement, playing);
}
if (nativeOrientation()?.available()) document.body.classList.add('native-phone-orientation');
window.addEventListener('pagehide', () => matchOrientation(false));
const IS_MOBILE = IS_ANDROID || /iPhone|iPad|iPod/i.test(navigator.userAgent || '') || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
const IS_LOW_END = IS_ANDROID && ((navigator.hardwareConcurrency || 4) <= 6 || (navigator.deviceMemory || 4) <= 4);
const browserMode = window.dmPerf?.browserMode === true;
const lightRenderer = IS_LOW_END || browserMode;
const maxDpr = IS_LOW_END ? 1 : IS_MOBILE ? 1.25 : 2;

function resizeRenderer() {
  const { innerWidth: width, innerHeight: height } = window;
  const ratio = Math.min(window.devicePixelRatio || 1, maxDpr);
  if (browserMode) {
    const nextRatio = window.dmPerf.gameDpr(width, height, ratio);
    if (renderer.getPixelRatio() !== nextRatio) renderer.setPixelRatio(nextRatio);
  }
  renderer.setSize(width, height);
}

function init3D() {
  const container = $('arena');
  renderer = new T.WebGLRenderer({ antialias: !lightRenderer, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  resizeRenderer();
  renderer.shadowMap.enabled = !lightRenderer;
  renderer.shadowMap.type = IS_MOBILE ? T.BasicShadowMap : T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.appendChild(renderer.domElement);

  scene = new T.Scene();
  scene.background = new T.Color('#8ec5fc');
  scene.fog = new T.Fog('#b5d8f8', 38, 86);

  camera = new T.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.5, 160);
  camera.position.set(0, 12.6, 24.5);
  camera.lookAt(0, -1.5, 0);

  // Lighting — crisp medieval strategy daylight
  const hemi = new T.HemisphereLight('#eef7ff', '#3a5a40', 0.95);
  scene.add(hemi);

  const sun = new T.DirectionalLight('#fff7e0', 1.45);
  sun.position.set(14, 26, 16);
  sun.castShadow = !lightRenderer;
  const shadowRes = IS_MOBILE ? 512 : 1024;
  sun.shadow.mapSize.set(shadowRes, shadowRes);
  sun.shadow.camera.left = -22;
  sun.shadow.camera.right = 22;
  sun.shadow.camera.top = 16;
  sun.shadow.camera.bottom = -16;
  sun.shadow.camera.near = 4;
  sun.shadow.camera.far = 65;
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  buildBattlefield();
  castles.blue = buildCastle('blue', -8.0);
  castles.red = buildCastle('red', 8.0);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    resizeRenderer();
  });
}

function buildBattlefield() {
  // Base meadow board
  const grassMat = new T.MeshStandardMaterial({ color: '#5fa052', roughness: 0.92, flatShading: true });
  const darkGrassMat = new T.MeshStandardMaterial({ color: '#4d8b44', roughness: 0.94, flatShading: true });
  const dirtMat = new T.MeshStandardMaterial({ color: '#c2a072', roughness: 0.95, flatShading: true });
  const stoneMat = new T.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85, flatShading: true });

  // Left & Right land plateaus
  const leftLand = new T.Mesh(new T.BoxGeometry(28, 2, 26), grassMat);
  leftLand.position.set(-16.2, -1, 0);
  leftLand.receiveShadow = true;
  scene.add(leftLand);

  const rightLand = new T.Mesh(new T.BoxGeometry(28, 2, 26), grassMat);
  rightLand.position.set(16.2, -1, 0);
  rightLand.receiveShadow = true;
  scene.add(rightLand);

  // Subtle hills in background
  const hillGeo = new T.ConeGeometry(8, 5, 7);
  [[-16, -13, 1.1], [-6, -15, 0.9], [7, -15, 1.0], [17, -13, 1.15]].forEach(([x, z, s]) => {
    const h = new T.Mesh(hillGeo, darkGrassMat);
    h.position.set(x, 1.2, z);
    h.scale.set(s * 1.4, s, s);
    scene.add(h);
  });

  // River bed & animated water
  const bed = new T.Mesh(new T.BoxGeometry(6, 0.6, 30), new T.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.9 }));
  bed.position.set(0, -1.5, 0);
  scene.add(bed);

  const waterGeo = new T.PlaneGeometry(4.8, 30, 8, 24);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new T.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.18,
    roughness: 0.25,
    metalness: 0.15,
    flatShading: true
  });
  riverMesh = new T.Mesh(waterGeo, waterMat);
  riverMesh.position.set(0, -0.55, 0);
  riverMesh.receiveShadow = true;
  scene.add(riverMesh);

  // Dirt road connecting both castles
  const road = new T.Mesh(new T.BoxGeometry(19, 0.08, 2.4), dirtMat);
  road.position.set(0, 0.02, 0);
  road.receiveShadow = true;
  scene.add(road);

  // Classic Stone Arch Bridge over the river
  const bridgeGroup = new T.Group();
  const deck = new T.Mesh(new T.BoxGeometry(6.2, 0.42, 2.9), stoneMat);
  deck.position.set(0, 0.22, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  bridgeGroup.add(deck);

  [-1.32, 1.32].forEach(z => {
    const rail = new T.Mesh(new T.BoxGeometry(6.2, 0.52, 0.28), stoneMat);
    rail.position.set(0, 0.62, z);
    rail.castShadow = true;
    bridgeGroup.add(rail);
  });
  [-2.6, 2.6].forEach(x => {
    const pillar = new T.Mesh(new T.BoxGeometry(0.65, 1.6, 2.8), stoneMat);
    pillar.position.set(x, -0.55, 0);
    bridgeGroup.add(pillar);
  });
  scene.add(bridgeGroup);

  // Stylized low-poly pine trees & boulders (clean strategy look)
  const trunkMat = new T.MeshStandardMaterial({ color: '#6b4423', roughness: 0.9, flatShading: true });
  const leafMat = new T.MeshStandardMaterial({ color: '#2d6a4f', roughness: 0.85, flatShading: true });
  const treeCoords = [
    [-5.2, -5.8, 1.0], [-7.5, -7.2, 1.2], [-14.5, -6.5, 1.1], [-5.5, 5.8, 0.9], [-14.2, 6.2, 1.0],
    [5.2, -5.8, 1.0], [7.5, -7.2, 1.2], [14.5, -6.5, 1.1], [5.5, 5.8, 0.9], [14.2, 6.2, 1.0]
  ];
  treeCoords.forEach(([x, z, s]) => {
    const t = new T.Group();
    const trunk = new T.Mesh(new T.CylinderGeometry(0.16, 0.24, 1.0, 6), trunkMat);
    trunk.position.y = 0.5;
    trunk.castShadow = true;
    t.add(trunk);

    const c1 = new T.Mesh(new T.ConeGeometry(0.95, 1.7, 6), leafMat);
    c1.position.y = 1.6;
    c1.castShadow = true;
    t.add(c1);

    const c2 = new T.Mesh(new T.ConeGeometry(0.7, 1.35, 6), leafMat);
    c2.position.y = 2.45;
    c2.castShadow = true;
    t.add(c2);

    t.position.set(x, 0, z);
    t.scale.setScalar(s);
    scene.add(t);
  });

  // Soft low-poly clouds
  const cloudMat = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true });
  for (let i = 0; i < 6; i++) {
    const cg = new T.Group();
    [[-1, 0, 0, 1.1], [0, 0.35, 0, 1.4], [1.1, 0, 0.1, 1.0]].forEach(([x, y, z, r]) => {
      const puff = new T.Mesh(new T.DodecahedronGeometry(r, 0), cloudMat);
      puff.position.set(x, y, z);
      cg.add(puff);
    });
    cg.position.set(-22 + i * 9, 10 + (i % 3) * 1.6, -12 - (i % 2) * 5);
    cg.userData.speed = 0.25 + (i % 3) * 0.12;
    scene.add(cg);
    clouds.push(cg);
  }
}

function buildPapiMascot(teamColor) {
  // Clean, iconic low-poly Papi parrot commander with medieval helmet
  const papi = new T.Group();
  const bodyMat = new T.MeshStandardMaterial({ color: '#22c55e', roughness: 0.65, flatShading: true });
  const bellyMat = new T.MeshStandardMaterial({ color: '#fde047', roughness: 0.7, flatShading: true });
  const beakMat = new T.MeshStandardMaterial({ color: '#f97316', roughness: 0.55, flatShading: true });
  const helmMat = new T.MeshStandardMaterial({ color: teamColor, roughness: 0.45, metalness: 0.25, flatShading: true });
  const eyeMat = new T.MeshStandardMaterial({ color: '#0f172a', roughness: 0.2 });

  const body = new T.Mesh(new T.CapsuleGeometry(0.36, 0.42, 4, 8), bodyMat);
  body.position.y = 0.58;
  body.castShadow = true;
  papi.add(body);

  const belly = new T.Mesh(new T.SphereGeometry(0.27, 8, 6), bellyMat);
  belly.position.set(0.16, 0.5, 0);
  papi.add(belly);

  const beak = new T.Mesh(new T.ConeGeometry(0.14, 0.32, 5), beakMat);
  beak.rotation.z = -Math.PI / 2;
  beak.position.set(0.42, 0.78, 0);
  papi.add(beak);

  [-0.14, 0.14].forEach(z => {
    const eye = new T.Mesh(new T.SphereGeometry(0.055, 6, 6), eyeMat);
    eye.position.set(0.28, 0.85, z);
    papi.add(eye);
  });

  // Medieval knight helmet cap + plume
  const helm = new T.Mesh(new T.SphereGeometry(0.34, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), helmMat);
  helm.position.y = 0.88;
  papi.add(helm);

  const crest = new T.Mesh(new T.BoxGeometry(0.36, 0.22, 0.08), helmMat);
  crest.position.set(-0.04, 1.2, 0);
  papi.add(crest);

  return papi;
}

function buildCastle(side, xPos) {
  const dir = side === 'blue' ? 1 : -1;
  const teamColor = side === 'blue' ? '#2563eb' : '#dc2626';
  const roofColor = side === 'blue' ? '#1d4ed8' : '#b91c1c';

  const root = new T.Group();
  root.position.set(xPos, 0, 0);
  root.scale.setScalar(0.92);

  const stoneMat = new T.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.84, flatShading: true });
  const darkStoneMat = new T.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.88, flatShading: true });
  const woodMat = new T.MeshStandardMaterial({ color: '#78350f', roughness: 0.9, flatShading: true });
  const roofMat = new T.MeshStandardMaterial({ color: roofColor, roughness: 0.6, flatShading: true });
  const flagMat = new T.MeshStandardMaterial({ color: teamColor, roughness: 0.5, side: T.DoubleSide });

  const structure = new T.Group();
  root.add(structure);

  // Stone foundation plinth
  const base = new T.Mesh(new T.BoxGeometry(5.2, 0.5, 5.6), darkStoneMat);
  base.position.y = 0.25;
  base.receiveShadow = true;
  structure.add(base);

  // Main keep walls
  const keep = new T.Mesh(new T.BoxGeometry(3.8, 3.1, 4.0), stoneMat);
  keep.position.y = 2.05;
  keep.castShadow = true;
  keep.receiveShadow = true;
  structure.add(keep);

  // Battlements on top of keep
  for (let i = -1.5; i <= 1.5; i += 1.0) {
    const b1 = new T.Mesh(new T.BoxGeometry(0.55, 0.45, 0.45), darkStoneMat);
    b1.position.set(i, 3.82, 1.85);
    structure.add(b1);
    const b2 = b1.clone();
    b2.position.z = -1.85;
    structure.add(b2);
  }

  // Wooden gate facing the bridge
  const gate = new T.Mesh(new T.BoxGeometry(0.28, 1.75, 1.35), woodMat);
  gate.position.set(dir * 1.88, 1.38, 0);
  structure.add(gate);

  // 4 Corner Towers with conical team roofs
  const towerPositions = [[-1.95, -2.0], [1.95, -2.0], [-1.95, 2.0], [1.95, 2.0]];
  const towers = [];
  towerPositions.forEach(([tx, tz]) => {
    const tg = new T.Group();
    const cyl = new T.Mesh(new T.CylinderGeometry(0.72, 0.82, 4.2, 8), stoneMat);
    cyl.position.y = 2.3;
    cyl.castShadow = true;
    cyl.receiveShadow = true;
    tg.add(cyl);

    const roof = new T.Mesh(new T.ConeGeometry(0.95, 1.55, 8), roofMat);
    roof.position.y = 5.15;
    roof.castShadow = true;
    tg.add(roof);

    tg.position.set(tx, 0, tz);
    structure.add(tg);
    towers.push(tg);
  });

  // Central high tower + Flag + Papi Mascot Commander
  const centerTower = new T.Mesh(new T.CylinderGeometry(0.95, 1.05, 4.9, 8), darkStoneMat);
  centerTower.position.y = 2.7;
  centerTower.castShadow = true;
  structure.add(centerTower);

  // Flagpole
  const pole = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 2.2, 6), woodMat);
  pole.position.set(-dir * 0.5, 6.2, 0);
  structure.add(pole);

  const flag = new T.Mesh(new T.PlaneGeometry(1.3, 0.72, 6, 1), flagMat);
  flag.position.set(-dir * 0.5 + dir * 0.65, 6.85, 0);
  structure.add(flag);
  flags.push({ mesh: flag, phase: side === 'blue' ? 0 : Math.PI });

  // Papi Mascot perched on central tower!
  const papi = buildPapiMascot(teamColor);
  papi.position.set(dir * 0.15, 5.18, 0);
  if (side === 'red') papi.rotation.y = Math.PI;
  structure.add(papi);

  // 3D Wooden Catapult in front of castle
  const catapult = new T.Group();
  catapult.position.set(dir * 3.8, 0.15, 1.65);
  const frame = new T.Mesh(new T.BoxGeometry(1.4, 0.25, 0.95), woodMat);
  frame.position.y = 0.25;
  frame.castShadow = true;
  catapult.add(frame);

  const armPivot = new T.Group();
  armPivot.position.set(-dir * 0.2, 0.42, 0);
  const arm = new T.Mesh(new T.BoxGeometry(1.5, 0.16, 0.18), woodMat);
  arm.position.set(-dir * 0.55, 0.42, 0);
  arm.rotation.z = dir * -0.5;
  arm.castShadow = true;
  armPivot.add(arm);

  const cup = new T.Mesh(new T.CylinderGeometry(0.28, 0.18, 0.22, 7), darkStoneMat);
  cup.position.set(-dir * 1.15, 0.75, 0);
  armPivot.add(cup);
  catapult.add(armPivot);
  root.add(catapult);

  // Translucent 3D Energy Shield Dome
  const shieldMat = new T.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.0,
    roughness: 0.2,
    side: T.DoubleSide,
    depthWrite: false
  });
  const shieldDome = new T.Mesh(new T.SphereGeometry(3.9, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), shieldMat);
  shieldDome.position.y = 0.1;
  root.add(shieldDome);

  scene.add(root);

  return {
    side,
    dir,
    root,
    structure,
    towers,
    papi,
    armPivot,
    shieldDome,
    shieldMat,
    catapultAnim: 0,
    papiBounce: 0,
    hitFlash: 0,
    smokeTimer: 0
  };
}

function spawnParticles(pos, color, count = 14, speed = 5.5, size = 0.24) {
  if (browserMode) count = Math.max(1, Math.ceil(count / 3));
  const geo = new T.DodecahedronGeometry(size, 0);
  const mat = new T.MeshStandardMaterial({ color, roughness: 0.7, flatShading: true });
  for (let i = 0; i < count; i++) {
    const m = new T.Mesh(geo, mat);
    m.position.copy(pos);
    scene.add(m);
    particles.push({
      mesh: m,
      vel: new T.Vector3(
        (Math.random() - 0.5) * speed * 1.4,
        Math.random() * speed + 1.8,
        (Math.random() - 0.5) * speed * 1.4
      ),
      life: 0.55 + Math.random() * 0.45,
      age: 0,
      gravity: 13
    });
  }
}

function launchBoulder(fromSide, damage, kind = 'normal') {
  const attacker = castles[fromSide];
  const targetSide = fromSide === 'blue' ? 'red' : 'blue';
  const target = castles[targetSide];

  attacker.catapultAnim = 1.0;
  attacker.papiBounce = 1.0;
  playSfx('launch');

  const isFire = kind === 'fire' || kind === 'super';
  const radius = kind === 'super' ? 0.68 : isFire ? 0.5 : 0.36;

  const mat = new T.MeshStandardMaterial({
    color: isFire ? '#f97316' : '#64748b',
    emissive: isFire ? '#ea580c' : '#000000',
    emissiveIntensity: isFire ? 1.1 : 0,
    roughness: 0.75,
    flatShading: true
  });
  const mesh = new T.Mesh(new T.DodecahedronGeometry(radius, 0), mat);
  mesh.castShadow = true;

  const start = new T.Vector3(attacker.root.position.x + attacker.dir * 2.8, 1.9, 1.35);
  const end = new T.Vector3(
    target.root.position.x - target.dir * 0.5 + (Math.random() - 0.5) * 1.6,
    2.5 + Math.random() * 1.2,
    (Math.random() - 0.5) * 2.2
  );
  mesh.position.copy(start);
  scene.add(mesh);

  projectiles.push({
    mesh,
    start,
    end,
    t: 0,
    duration: kind === 'super' ? 0.85 : 0.78,
    arcHeight: (window.innerHeight <= 540 ? 0.68 : 1.0) * (kind === 'super' ? 9.0 : 7.0),
    fromSide,
    targetSide,
    damage,
    isFire,
    kind,
    trailTimer: 0
  });
}

// ===== GAME STATE =====
const MATCH_SECONDS = 45;
const COLLAPSE_CORRECT = 25;
const state = {
  running: false,
  playerMode: 4, // 2 (1v1) or 4 (2v2)
  grade: '7',
  selectedUnits: new Set(), // empty = all units of grade
  timeLimit: MATCH_SECONDS,
  timeLeft: MATCH_SECONDS,
  choiceCount: 3,
  swapInterval: 50,
  nextSwapAt: 50,
  pool: [],
  deck: [], // Fisher-Yates shuffled unique deck
  teams: {
    blue: { score: 0, damage: 0, hp: 100, shield: 0, buff: false, razed: 0, comboCount: 0, correct: 0, blocked: 0, rebuilding: false, lastRoleOk: { attack: 0, defense: 0 } },
    red: { score: 0, damage: 0, hp: 100, shield: 0, buff: false, razed: 0, comboCount: 0, correct: 0, blocked: 0, rebuilding: false, lastRoleOk: { attack: 0, defense: 0 } }
  },
  slots: [
    { id: 0, team: 'blue', role: 'attack', streak: 0, q: null },
    { id: 1, team: 'blue', role: 'defense', streak: 0, q: null },
    { id: 2, team: 'red', role: 'attack', streak: 0, q: null },
    { id: 3, team: 'red', role: 'defense', streak: 0, q: null }
  ],
  mistakes: new Map(),
  bannerTimer: null
};

function activeSlots() {
  return state.playerMode === 2 ? [state.slots[0], state.slots[2]] : state.slots;
}

function shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function refillDeck(excludeKeys) {
  const fresh = shuffleArray(state.pool);
  // Push any currently visible words to the very end so they never collide across stations
  const safe = fresh.filter(w => !excludeKeys.has(w.en.toLowerCase()));
  const held = fresh.filter(w => excludeKeys.has(w.en.toLowerCase()));
  state.deck = [...held, ...safe]; // pop() draws from the end (safe first!)
}

function drawUniqueWord(currentSlot) {
  const activeKeys = new Set();
  for (const s of activeSlots()) {
    if (s.q?.en) activeKeys.add(s.q.en.toLowerCase());
  }
  if (currentSlot?.q?.en) activeKeys.add(currentSlot.q.en.toLowerCase());

  if (state.deck.length === 0) refillDeck(activeKeys);

  // Find a word from the deck not currently visible on any station
  for (let i = state.deck.length - 1; i >= 0; i--) {
    const cand = state.deck[i];
    if (!activeKeys.has(cand.en.toLowerCase())) {
      state.deck.splice(i, 1);
      return cand;
    }
  }

  // If pool is very small and all remaining deck items are active, refill & draw
  refillDeck(activeKeys);
  return state.deck.pop() || state.pool[Math.floor(Math.random() * state.pool.length)];
}

function showBanner(text, tone = '') {
  const el = $('banner');
  el.textContent = text;
  el.className = 'banner show ' + tone;
  clearTimeout(state.bannerTimer);
  state.bannerTimer = setTimeout(() => {
    el.className = 'banner';
  }, 1900);
}

function updateHud() {
  for (const side of ['blue', 'red']) {
    const t = state.teams[side];
    $(side + '-score').textContent = `${t.damage} HASAR`;
    $(side + '-hp-text').textContent = `${Math.max(0, Math.round(t.hp))}`;
    $(side + '-hp-fill').style.width = `${clamp(t.hp / 100) * 100}%`;

    const sp = $(side + '-shield-pill');
    sp.textContent = `🛡️ Kalkan: ${t.shield}`;
    sp.classList.toggle('active', t.shield > 0);

    $(side + '-buff-pill').hidden = !t.buff;
    $(side + '-razed-pill').textContent = `✓ ${t.correct}/${COLLAPSE_CORRECT}`;
  }

  const secs = Math.max(0, Math.ceil(state.timeLeft));
  const timerEl = $('timer-box');
  timerEl.textContent = `${secs} sn`;
  timerEl.classList.toggle('urgent', state.running && secs <= 10);
}

function buildQuestion(slot) {
  const pool = state.pool;
  const pick = drawUniqueWord(slot);
  const distractors = new Set();
  const distractorPool = shuffleArray(pool);
  for (const cand of distractorPool) {
    if (distractors.size >= state.choiceCount - 1) break;
    if (cand.tr.toLowerCase() !== pick.tr.toLowerCase()) distractors.add(cand.tr);
  }
  const options = shuffleArray([pick.tr, ...distractors]);
  return { en: pick.en, tr: pick.tr, options, answered: false };
}

function renderSlot(slot) {
  const el = $('station-' + slot.id);
  const badge = el.querySelector('[data-role-badge]');
  const streakEl = el.querySelector('[data-streak]');
  const wordEl = el.querySelector('[data-word]');
  const optsEl = el.querySelector('[data-options]');
  const footEl = el.querySelector('[data-foot]');

  const is2p = state.playerMode === 2;
  const isAtk = is2p || slot.role === 'attack';
  badge.textContent = is2p
    ? (slot.team === 'blue' ? '🔵 1. OYUNCU • KALE' : '🔴 2. OYUNCU • KALE')
    : (isAtk ? '⚔️ SALDIRI' : '🛡️ SAVUNMA');
  badge.className = 'role-badge ' + (isAtk ? 'attack' : 'defense');

  streakEl.textContent = slot.streak >= 3 ? `🔥 Seri: ${slot.streak}` : `Seri: ${slot.streak}`;
  streakEl.classList.toggle('hot', slot.streak >= 3);

  footEl.textContent = is2p
    ? (slot.streak >= 2 ? '1 doğru → 🔥 Alevli Gülle + 🛡️ Kalkan!' : '+10 Puan · Doğru bil, kaleye saldır!')
    : isAtk
      ? (slot.streak >= 2 ? '1 doğru → 🔥 +15 Alevli Gülle!' : '+10 Puan · Rakip kaleye gülle!')
      : '+10 Puan · Kalkan + 2x Güç!';

  slot.q = buildQuestion(slot);
  wordEl.textContent = slot.q.en;

  optsEl.className = 'options' + (state.choiceCount === 4 ? ' four' : '');
  optsEl.replaceChildren();

  slot.q.options.forEach(opt => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'opt-btn';
    btn.textContent = opt;
    // Use pointerdown for instant, true 4-finger multi-touch on smartboards!
    btn.addEventListener('pointerdown', e => {
      e.preventDefault();
      handleAnswer(slot, opt, btn);
    });
    optsEl.appendChild(btn);
  });
}

function handleAnswer(slot, chosen, btn) {
  if (!state.running) return;
  const now = performance.now();
  const question = slot.q;
  if (!question || question.answered) return;
  question.answered = true;

  const el = $('station-' + slot.id);
  const team = state.teams[slot.team];
  const isCorrect = chosen === slot.q.tr;

  if (isCorrect) {
    btn.classList.add('correct');
    slot.streak += 1;
    team.correct += 1;
    if (team.correct === COLLAPSE_CORRECT) {
      collapseCastle(slot.team);
      return;
    }

    el.classList.remove('flash-ok', 'flash-bad');
    if (!browserMode) void el.offsetWidth;
    el.classList.add('flash-ok');

    // Check 2v2 Team Synergy Combo (both teammates correct within 3.5s)
    let isSuperCombo = false;
    if (state.playerMode === 4) {
      team.lastRoleOk[slot.role] = now;
      const otherRole = slot.role === 'attack' ? 'defense' : 'attack';
      isSuperCombo = now - team.lastRoleOk[otherRole] <= 3500;
    }

    if (state.playerMode === 2 || slot.role === 'attack') {
      const isFire = slot.streak >= 3 || team.buff;
      let dmg = slot.streak >= 3 ? 16 : 12;
      let pts = slot.streak >= 3 ? 15 : 10;
      if (team.buff) {
        dmg = Math.round(dmg * 1.7);
        pts = 25;
        team.buff = false;
      }
      // In 2-player 1v1 mode, hitting a 3x streak also grants a protective shield!
      if (state.playerMode === 2 && slot.streak > 0 && slot.streak % 3 === 0) {
        team.shield = Math.min(3, team.shield + 1);
      }
      team.score += pts;
      launchBoulder(slot.team, dmg, isFire ? 'fire' : 'normal');
    } else {
      // Defense: +10 Points + Shield + Repair + 2x Buff for teammate
      team.score += 10;
      team.shield = Math.min(3, team.shield + 1);
      team.hp = Math.min(100, team.hp + 5);
      team.buff = true;
      castles[slot.team].papiBounce = 0.8;
      playSfx('shield-up');
      spawnParticles(
        new T.Vector3(castles[slot.team].root.position.x, 3.2, 0),
        '#38bdf8',
        10,
        4.2,
        0.18
      );
    }

    if (isSuperCombo) {
      team.lastRoleOk.attack = 0;
      team.lastRoleOk.defense = 0;
      team.comboCount += 1;
      team.score += 40;
      playSfx('combo');
      const label = slot.team === 'blue' ? '🔥 MAVİ SÜPER KUŞATMA! (+40 PUAN)' : '🔥 KIRMIZI SÜPER KUŞATMA! (+40 PUAN)';
      showBanner(label, slot.team);
      // Launch 3-boulder super barrage!
      launchBoulder(slot.team, 14, 'super');
      setTimeout(() => state.running && launchBoulder(slot.team, 9, 'fire'), 170);
      setTimeout(() => state.running && launchBoulder(slot.team, 9, 'fire'), 340);
    }

    updateHud();

  } else {
    btn.classList.add('wrong');
    slot.streak = 0;
    el.querySelectorAll('.opt-btn').forEach(option => {
      option.disabled = true;
      if (option.textContent === question.tr) option.classList.add('correct');
    });
    el.querySelector('[data-word]').textContent = question.tr;
    playSfx('wrong');

    const key = `${slot.q.en} = ${slot.q.tr}`;
    state.mistakes.set(key, (state.mistakes.get(key) || 0) + 1);

    el.classList.remove('flash-ok', 'flash-bad');
    if (!browserMode) void el.offsetWidth;
    el.classList.add('flash-bad');

    const streakEl = el.querySelector('[data-streak]');
    streakEl.textContent = 'Doğru cevap · 2 sn';
    streakEl.classList.remove('hot');

  }

  setTimeout(() => {
    if (state.running && slot.q === question) renderSlot(slot);
  }, isCorrect ? 240 : 2000);
}

function swapRoles() {
  for (const s of state.slots) {
    s.role = s.role === 'attack' ? 'defense' : 'attack';
    if (!s.q?.answered) renderSlot(s);
  }
  playSfx('swap');
  showBanner('🔄 ROL DEĞİŞTİR! Saldırı ↔ Savunma');
}

function applyImpact(p) {
  const attackerTeam = state.teams[p.fromSide];
  const targetTeam = state.teams[p.targetSide];
  const targetCastle = castles[p.targetSide];

  if (!state.running || targetTeam.rebuilding) return;
  let damage = p.damage;

  if (targetTeam.shield > 0) {
    targetTeam.shield -= 1;
    targetTeam.blocked += 1;
    targetTeam.score += 15; // Defending successfully earns points!
    playSfx('shield-block');
    spawnParticles(p.end, '#38bdf8', 18, 6.5, 0.22);
    shakePower = Math.max(shakePower, 0.22);
    damage = p.kind === 'super' ? Math.round(damage * 0.4) : 0;
  } else {
    targetCastle.hitFlash = 1.0;
    playSfx('impact');
    spawnParticles(p.end, p.isFire ? '#fb923c' : '#cbd5e1', p.kind === 'super' ? 28 : 16, 7.5, 0.26);
    shakePower = Math.max(shakePower, p.kind === 'super' ? 0.65 : 0.36);
  }

  // A castle can only be destroyed by reaching the answer target.
  const appliedDamage = Math.min(damage, Math.max(0, targetTeam.hp - 1));
  targetTeam.hp -= appliedDamage;
  attackerTeam.damage += appliedDamage;
  updateHud();
}

function collapseCastle(winner) {
  const loser = winner === 'blue' ? 'red' : 'blue';
  const team = state.teams[winner];
  state.teams[loser].hp = 0;
  team.razed += 1;
  team.score += 100;
  shakePower = 0.9;
  const burstPos = castles[loser].root.position.clone().add(new T.Vector3(0, 4.5, 0));
  spawnParticles(burstPos, '#fbbf24', 34, 9.5, 0.3);
  spawnParticles(burstPos, '#cbd5e1', 28, 8.0, 0.28);
  updateHud();
  finishMatch(winner, 'collapse');
}

function damageWinner() {
  const {blue, red} = state.teams;
  if (blue.damage === red.damage) return 'draw';
  return blue.damage > red.damage ? 'blue' : 'red';
}

function startMatch() {
  ensureAudio();
  state.grade = $('opt-grade').value;
  state.timeLimit = MATCH_SECONDS;
  state.timeLeft = state.timeLimit;
  state.choiceCount = Number($('opt-choices').value);
  state.swapInterval = state.playerMode === 4 ? Number($('opt-swap').value) : 0;
  state.nextSwapAt = state.swapInterval > 0 ? Math.max(15, state.timeLimit - state.swapInterval) : -1;
  state.pool = getFilteredUniquePool(state.grade, [...state.selectedUnits]);
  if (state.pool.length < 4) {
    state.pool = getFilteredUniquePool('all', []);
  }
  state.deck = [];
  state.mistakes.clear();

  $('brand-tag').textContent = state.playerMode === 2 ? 'KALE SAVAŞLARI 3D • 1v1' : 'KALE SAVAŞLARI 3D • 2v2';
  $('stations').classList.toggle('mode-2p', state.playerMode === 2);

  for (const side of ['blue', 'red']) {
    state.teams[side] = { score: 0, damage: 0, hp: 100, shield: 0, buff: false, razed: 0, comboCount: 0, correct: 0, blocked: 0, rebuilding: false, lastRoleOk: { attack: 0, defense: 0 } };
    const c = castles[side];
    c.structure.position.y = 0;
    c.structure.rotation.z = 0;
    c.towers.forEach(tw => { tw.rotation.set(0, 0, 0); tw.position.y = 0; });
  }

  state.slots[0].role = 'attack';
  state.slots[1].role = 'defense';
  state.slots[2].role = 'attack';
  state.slots[3].role = 'defense';
  state.slots.forEach(s => { s.streak = 0; s.q = null; });
  activeSlots().forEach(s => renderSlot(s));

  projectiles.forEach(p => scene.remove(p.mesh));
  projectiles = [];

  $('setup-overlay').hidden = true;
  $('end-overlay').hidden = true;
  $('stations').hidden = false;

  state.running = true;
  matchOrientation(true);
  state.elapsed = 0;
  updateHud();
  playSfx('combo');
  showBanner(`⚔️ ${state.timeLimit} SANİYE BAŞLADI! 25 DOĞRUYA ULAŞ!`);
}

function finishMatch(winnerSide, reason = 'time') {
  state.running = false;
  matchOrientation(false);
  $('stations').hidden = true;
  playSfx('victory');

  const b = state.teams.blue;
  const r = state.teams.red;

  $('end-eyebrow').textContent = reason === 'collapse' ? '🏰 KALE ÇÖKTÜ!' : '⏱️ SÜRE DOLDU';

  let title = '🤝 BERABERE!';
  let desc = `İki takım da ${b.damage} hasar verdi.`;
  if (winnerSide === 'blue') {
    title = '🏆 MAVİ TAKIM KAZANDI!';
    desc = reason === 'collapse'
      ? `Mavi Takım ${COLLAPSE_CORRECT} doğru cevapla rakip kaleyi yıktı!`
      : `Mavi Takım ${b.damage} hasarla (${b.damage - r.damage} farkla) kazandı!`;
  } else if (winnerSide === 'red') {
    title = '🏆 KIRMIZI TAKIM KAZANDI!';
    desc = reason === 'collapse'
      ? `Kırmızı Takım ${COLLAPSE_CORRECT} doğru cevapla rakip kaleyi yıktı!`
      : `Kırmızı Takım ${r.damage} hasarla (${r.damage - b.damage} farkla) kazandı!`;
  }

  if (winnerSide === 'blue' || winnerSide === 'red') {
    const pos = castles[winnerSide].root.position.clone().add(new T.Vector3(0, 7, 0));
    spawnParticles(pos, '#fbbf24', 36, 9, 0.28);
    spawnParticles(pos, winnerSide === 'blue' ? '#60a5fa' : '#f87171', 28, 8, 0.24);
  }

  $('end-title').textContent = title;
  $('end-desc').textContent = desc;

  $('end-stats').innerHTML = `
    <div class="stat-card blue">
      <h4>🔵 Mavi Takım — ${b.damage} HASAR</h4>
      <p>Toplam Doğru: <strong>${b.correct}</strong> · Yıkılan Kale: <strong>${b.razed}</strong></p>
      <p>Süper Kuşatma: <strong>${b.comboCount}</strong> · Engellenen: <strong>${b.blocked}</strong></p>
    </div>
    <div class="stat-card red">
      <h4>🔴 Kırmızı Takım — ${r.damage} HASAR</h4>
      <p>Toplam Doğru: <strong>${r.correct}</strong> · Yıkılan Kale: <strong>${r.razed}</strong></p>
      <p>Süper Kuşatma: <strong>${r.comboCount}</strong> · Engellenen: <strong>${r.blocked}</strong></p>
    </div>
  `;

  const topMistakes = [...state.mistakes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const reviewBox = $('review-box');
  const reviewList = $('review-list');
  if (topMistakes.length) {
    reviewBox.hidden = false;
    reviewList.innerHTML = topMistakes
      .map(([word]) => `<span class="review-chip">${word}</span>`)
      .join('');
  } else {
    reviewBox.hidden = true;
  }

  setTimeout(() => {
    $('end-overlay').hidden = false;
    window.dmGuardClassroomResult?.($('end-overlay'));
  }, 650);
}

// ===== MAIN 60 FPS ANIMATION LOOP =====
let lastHudSec = -1, animationFrame = 0;
function animate() {
  animationFrame = 0;
  if (document.hidden) return;
  animationFrame = requestAnimationFrame(animate);
  const elapsed = clock.getDelta();
  const dt = Math.min(elapsed, 0.05);
  const t = clock.elapsedTime;

  // Match timer & role swap
  if (state.running && !(nativeOrientation()?.available() && portraitPhone.matches)) {
    const timerDelta = elapsed;
    state.elapsed += timerDelta;
    if (state.timeLimit > 0) {
      state.timeLeft -= timerDelta;
      if (state.swapInterval > 0 && state.timeLeft <= state.nextSwapAt && state.timeLeft > 8) {
        state.nextSwapAt -= state.swapInterval;
        swapRoles();
      }
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        finishMatch(damageWinner());
      }
      const secNow = Math.ceil(state.timeLeft);
      if (secNow !== lastHudSec) { lastHudSec = secNow; updateHud(); }
    } else if (state.swapInterval > 0 && state.elapsed >= state.nextSwapAt) {
      state.nextSwapAt += state.swapInterval;
      swapRoles();
    }
  }

  // Gentle water ripple
  if (riverMesh) {
    riverMesh.position.y = -0.55 + Math.sin(t * 2.2) * 0.04;
  }

  // Drifting clouds
  clouds.forEach(c => {
    c.position.x += c.userData.speed * dt;
    if (c.position.x > 26) c.position.x = -26;
  });

  // Fluttering castle flags
  flags.forEach(f => {
    f.mesh.rotation.y = Math.sin(t * 4.5 + f.phase) * 0.22;
  });

  // Castle animations (catapult throw, Papi bounce, shield glow, damage smoke)
  for (const side of ['blue', 'red']) {
    const c = castles[side];
    const team = state.teams[side];

    // Catapult arm snap
    if (c.catapultAnim > 0) {
      c.catapultAnim = Math.max(0, c.catapultAnim - dt * 2.6);
      const swing = Math.sin(c.catapultAnim * Math.PI);
      c.armPivot.rotation.z = -c.dir * swing * 1.15;
    } else {
      c.armPivot.rotation.z = lerp(c.armPivot.rotation.z, 0, dt * 8);
    }

    // Papi mascot cheer bounce
    if (c.papiBounce > 0) {
      c.papiBounce = Math.max(0, c.papiBounce - dt * 2.2);
      c.papi.position.y = 5.18 + Math.sin(c.papiBounce * Math.PI) * 0.75;
    } else {
      c.papi.position.y = 5.18 + Math.sin(t * 2.5 + (side === 'blue' ? 0 : 1.5)) * 0.05;
    }

    // Energy shield dome opacity & pulse
    const targetShieldOp = team.shield > 0 ? 0.22 + team.shield * 0.07 + Math.sin(t * 4) * 0.04 : 0;
    c.shieldMat.opacity = lerp(c.shieldMat.opacity, targetShieldOp, dt * 6);
    c.shieldDome.rotation.y += dt * 0.35;

    // Hit wobble
    if (c.hitFlash > 0) {
      c.hitFlash = Math.max(0, c.hitFlash - dt * 3.5);
      c.structure.rotation.z = Math.sin(c.hitFlash * 24) * 0.045 * c.hitFlash;
    } else {
      c.structure.rotation.z = 0;
    }

    // Progressive damage visual (smoke + collapse at 0 HP)
    if (team.hp <= 0) {
      c.structure.position.y = lerp(c.structure.position.y, -1.2, dt * 2.5);
      c.towers.forEach((tw, i) => {
        tw.rotation.z = lerp(tw.rotation.z, (i % 2 ? 1 : -1) * 0.28, dt * 2.2);
      });
    } else if (team.hp < 55) {
      c.smokeTimer -= dt;
      if (c.smokeTimer <= 0) {
        c.smokeTimer = team.hp < 30 ? 0.18 : 0.38;
        spawnParticles(
          new T.Vector3(c.root.position.x + (Math.random() - 0.5) * 2.5, 4.2, (Math.random() - 0.5) * 2),
          '#475569',
          1,
          1.4,
          0.26
        );
      }
    }
  }

  // Update parabolic projectiles
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.t += dt / p.duration;
    if (p.t >= 1) {
      scene.remove(p.mesh);
      projectiles.splice(i, 1);
      applyImpact(p);
      continue;
    }
    const pos = new T.Vector3().lerpVectors(p.start, p.end, p.t);
    pos.y += Math.sin(p.t * Math.PI) * p.arcHeight;
    p.mesh.position.copy(pos);
    p.mesh.rotation.x += dt * 7;
    p.mesh.rotation.z += dt * 5;

    p.trailTimer -= dt;
    if (p.trailTimer <= 0) {
      p.trailTimer = p.isFire ? 0.035 : 0.07;
      spawnParticles(pos, p.isFire ? '#fbbf24' : '#e2e8f0', 1, 1.1, p.isFire ? 0.2 : 0.13);
    }
  }

  // Update particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.age += dt;
    if (pt.age >= pt.life) {
      scene.remove(pt.mesh);
      particles.splice(i, 1);
      continue;
    }
    pt.vel.y -= pt.gravity * dt;
    pt.mesh.position.addScaledVector(pt.vel, dt);
    const s = 1 - pt.age / pt.life;
    pt.mesh.scale.setScalar(Math.max(0.01, s));
  }

  // Subtle living strategy camera + impact shake (adapts cleanly for desktop smartboards & short mobile landscape)
  const shortMobile = window.innerHeight <= 540;
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const camZ = shortMobile ? (aspect > 1.9 ? 28.8 : 30.8) : (aspect < 1.45 ? 28.5 : 24.5);
  const camY = shortMobile ? 12.2 : 12.6;
  const lookY = shortMobile ? -1.1 : -1.5;

  const baseX = Math.sin(t * 0.28) * 0.45;
  const baseY = camY + Math.cos(t * 0.35) * 0.18;
  let sx = 0, sy = 0;
  if (shakePower > 0.005) {
    sx = (Math.random() - 0.5) * shakePower;
    sy = (Math.random() - 0.5) * shakePower;
    shakePower = Math.max(0, shakePower - dt * 1.9);
  }
  camera.position.set(baseX + sx, baseY + sy, camZ);
  camera.lookAt(0, lookY, 0);

  renderer.render(scene, camera);
}

// ===== SETUP UI (GRADES, MULTI-UNIT CHIPS, 2P/4P MODE, EMBED BRIDGE) =====
function populateGrades() {
  const select = $('opt-grade');
  const grades = getAvailableGrades();
  const prev = select.value || (grades.includes(7) ? '7' : String(grades[0] || '7'));
  select.replaceChildren();
  grades.forEach(g => {
    const opt = document.createElement('option');
    opt.value = String(g);
    opt.textContent = `${g}. Sınıf`;
    select.appendChild(opt);
  });
  const allOpt = document.createElement('option');
  allOpt.value = 'all';
  allOpt.textContent = 'Karma (Tüm Sınıflar)';
  select.appendChild(allOpt);
  select.value = [...select.options].some(o => o.value === prev) ? prev : select.options[0].value;
  renderUnitChips();
}

function updatePoolBadge() {
  const list = getFilteredUniquePool($('opt-grade').value, [...state.selectedUnits]);
  $('pool-count-badge').textContent = `${list.length} benzersiz soru`;
  $('btn-start').disabled = list.length < 4 || (portraitPhone.matches && !nativeOrientation()?.available());
}

function renderUnitChips() {
  const grade = $('opt-grade').value;
  const wrap = $('unit-chips');
  wrap.replaceChildren();
  state.selectedUnits.clear();

  if (grade === 'all') {
    const info = document.createElement('span');
    info.className = 'unit-chip all-chip selected';
    info.textContent = '✓ Tüm Sınıflar & Üniteler';
    wrap.appendChild(info);
    updatePoolBadge();
    return;
  }

  const units = getUnitsForGrade(grade);
  const allBtn = document.createElement('button');
  allBtn.type = 'button';
  allBtn.className = 'unit-chip all-chip selected';
  allBtn.textContent = '✓ Tüm Üniteler';
  allBtn.addEventListener('click', () => {
    state.selectedUnits.clear();
    allBtn.classList.add('selected');
    wrap.querySelectorAll('.unit-chip[data-unit]').forEach(b => b.classList.remove('selected'));
    updatePoolBadge();
  });
  wrap.appendChild(allBtn);

  units.forEach(u => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'unit-chip';
    btn.dataset.unit = String(u.unit);
    btn.textContent = `Ünite ${u.unit}: ${u.name}`;
    btn.addEventListener('click', () => {
      if (state.selectedUnits.has(u.unit)) {
        state.selectedUnits.delete(u.unit);
        btn.classList.remove('selected');
      } else {
        state.selectedUnits.add(u.unit);
        btn.classList.add('selected');
      }
      allBtn.classList.toggle('selected', state.selectedUnits.size === 0);
      updatePoolBadge();
    });
    wrap.appendChild(btn);
  });

  updatePoolBadge();
}

function setPlayerMode(count) {
  state.playerMode = count === 2 ? 2 : 4;
  document.querySelectorAll('.mode-btn').forEach(btn => {
    const on = Number(btn.dataset.players) === state.playerMode;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
  });
  $('swap-field').style.opacity = state.playerMode === 4 ? '1' : '0.45';
  $('opt-swap').disabled = state.playerMode !== 4;
}

function closeEmbedded() {
  matchOrientation(false);
  if (window.parent && window.parent !== window) {
    window.parent.postMessage({ channel: 'dm-kale-savaslari', type: 'close' }, location.origin);
  }
}

if (window.parent && window.parent !== window) {
  $('btn-exit').hidden = false;
  $('btn-modal-exit').hidden = false;
}

window.addEventListener('message', e => {
  if (e.origin !== location.origin || e.data?.channel !== 'dm-kale-savaslari') return;
  if (e.data.type === 'bank' && Array.isArray(e.data.rows)) {
    if (setExternalBank(e.data.rows)) populateGrades();
  }
});

// ===== UI WIRING =====
portraitPhone.addEventListener('change', updatePoolBadge);
document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => setPlayerMode(Number(btn.dataset.players)));
});
$('opt-grade').addEventListener('change', renderUnitChips);
$('btn-exit').addEventListener('click', closeEmbedded);
$('btn-modal-exit').addEventListener('click', closeEmbedded);
$('btn-start').addEventListener('click', startMatch);
$('btn-rematch').addEventListener('click', startMatch);
$('btn-back-setup').addEventListener('click', () => {
  $('end-overlay').hidden = true;
  $('setup-overlay').hidden = false;
});
$('btn-setup').addEventListener('click', () => {
  state.running = false;
  matchOrientation(false);
  $('stations').hidden = true;
  $('end-overlay').hidden = true;
  $('setup-overlay').hidden = false;
});
$('btn-sound').addEventListener('click', () => {
  soundOn = !soundOn;
  $('btn-sound').textContent = soundOn ? '🔊' : '🔇';
});

init3D();
populateGrades();
setPlayerMode(4);
updateHud();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
  } else if (!animationFrame) animationFrame = requestAnimationFrame(animate);
});
if (!document.hidden) animate();
