import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const host = document.querySelector('#scene');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
camera.position.set(0, 0.05, 8.7);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
host.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xff9aae, 1.15));
const keyLight = new THREE.PointLight(0xff315f, 3.2, 12);
keyLight.position.set(2.5, 3.5, 4);
scene.add(keyLight);
const rimLight = new THREE.PointLight(0x9b174e, 2.8, 10);
rimLight.position.set(-3, 1, -2);
scene.add(rimLight);

const rose = new THREE.Group();
scene.add(rose);
const bloom = new THREE.Group();
rose.add(bloom);

const petalMaterials = [
  new THREE.MeshPhysicalMaterial({ color: 0x9e082e, roughness: 0.34, metalness: 0.04, clearcoat: 0.8, clearcoatRoughness: 0.22, side: THREE.DoubleSide }),
  new THREE.MeshPhysicalMaterial({ color: 0xe20d43, roughness: 0.3, metalness: 0.03, clearcoat: 0.9, clearcoatRoughness: 0.2, side: THREE.DoubleSide }),
  new THREE.MeshPhysicalMaterial({ color: 0xff315e, roughness: 0.28, metalness: 0.02, clearcoat: 0.95, clearcoatRoughness: 0.18, side: THREE.DoubleSide }),
  new THREE.MeshPhysicalMaterial({ color: 0xff7891, roughness: 0.32, metalness: 0.02, clearcoat: 0.9, side: THREE.DoubleSide })
];

const petalGroups = [];
function makePetalGeometry(length, width, curl = 0) {
  const vertices = [], indices = [], uSteps = 22, vSteps = 18;
  for (let i = 0; i <= uSteps; i++) {
    const u = i / uSteps;
    const w = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.82)), 0.72) * width * (0.72 + 0.45 * u);
    for (let j = 0; j <= vSteps; j++) {
      const v = (j / vSteps) * 2 - 1;
      const x = v * w;
      const z = length * u;
      const cup = 0.20 * (1 - v * v) * Math.sin(Math.PI * u);
      const edge = 0.10 * Math.pow(Math.abs(v), 2.2) * Math.sin(Math.PI * u);
      const y = cup + edge + curl * u * u + 0.04 * Math.sin(u * Math.PI * 2);
      vertices.push(x, y, z);
    }
  }
  for (let i = 0; i < uSteps; i++) {
    for (let j = 0; j < vSteps; j++) {
      const a = i * (vSteps + 1) + j;
      const b = a + vSteps + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Three overlapping rings create a dense, full rose rather than a sparse particle ball.
const rings = [
  { count: 8, length: 0.92, width: 0.43, radius: 0.10, open: 1.02, height: 0.04 },
  { count: 9, length: 1.18, width: 0.48, radius: 0.19, open: 0.91, height: 0.00 },
  { count: 11, length: 1.34, width: 0.50, radius: 0.28, open: 0.79, height: -0.07 }
];
rings.forEach((ring, ringIndex) => {
  for (let i = 0; i < ring.count; i++) {
    const angle = (i / ring.count) * Math.PI * 2 + ringIndex * 0.24;
    const group = new THREE.Group();
    group.position.set(Math.cos(angle) * ring.radius, ring.height, Math.sin(angle) * ring.radius);
    group.rotation.y = -angle;
    // A closed bud starts upright; petals slowly lower and spread as the flower opens.
    group.rotation.x = -1.15;
    group.userData = {
      startX: -1.15,
      endX: ring.open,
      delay: ringIndex * 0.72 + i * 0.095,
      duration: 3.8 + ringIndex * 0.35,
      ring: ringIndex
    };
    const petal = new THREE.Mesh(
      makePetalGeometry(ring.length, ring.width, (i % 3 - 1) * 0.07),
      petalMaterials[(i + ringIndex) % petalMaterials.length]
    );
    petal.position.z = 0.02;
    group.add(petal);

    // Fine luminous veins follow the shape of each petal.
    const veinPoints = [];
    for (let k = 0; k <= 18; k++) {
      const u = k / 18;
      veinPoints.push(new THREE.Vector3(0, 0.205 * Math.sin(Math.PI * u), ring.length * u));
    }
    const veinCurve = new THREE.CatmullRomCurve3(veinPoints);
    const vein = new THREE.Mesh(
      new THREE.TubeGeometry(veinCurve, 28, 0.006, 5, false),
      new THREE.MeshBasicMaterial({ color: 0xff9bad, transparent: true, opacity: 0.32 })
    );
    petal.add(vein);

    bloom.add(group);
    petalGroups.push(group);
  }
});

// Inner curled petals form the tightly folded centre of the bloom.
for (let i = 0; i < 7; i++) {
  const angle = i * Math.PI * 2 / 7;
  const g = new THREE.Group();
  g.rotation.y = angle;
  g.rotation.x = -1.18;
  g.userData = { startX: -1.18, endX: 0.52, delay: 0.25 + i * 0.16, duration: 3.2, inner: true };
  const m = new THREE.Mesh(makePetalGeometry(0.58, 0.24, 0.08), petalMaterials[(i + 1) % petalMaterials.length]);
  m.position.z = 0.015;
  g.add(m);
  bloom.add(g);
  petalGroups.push(g);
}

// A small golden-pink heart glows inside the opening flower.
const heart = new THREE.Mesh(
  new THREE.SphereGeometry(0.105, 24, 18),
  new THREE.MeshBasicMaterial({ color: 0xffa0ad })
);
heart.position.set(0, 0.10, 0.03);
bloom.add(heart);

// Thick, gently curved stem with a tapered silhouette.
function makeStem() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, -0.04, 0),
    new THREE.Vector3(-0.02, -0.62, 0.02),
    new THREE.Vector3(0.12, -1.22, -0.02),
    new THREE.Vector3(0.05, -1.88, 0.03),
    new THREE.Vector3(-0.10, -2.55, 0.02)
  ]);
  const mesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 90, 0.052, 12, false),
    new THREE.MeshStandardMaterial({ color: 0x167b42, roughness: 0.42, metalness: 0.08, emissive: 0x062b17, emissiveIntensity: 0.65 })
  );
  rose.add(mesh);
}
makeStem();

// Sculpted leaves with a visible midrib; each leaf tapers to a sharp tip.
function makeLeaf(length, width) {
  const verts = [], idx = [], rows = 24, cols = 12;
  for (let i = 0; i <= rows; i++) {
    const u = i / rows;
    const half = Math.sin(Math.PI * u) * width * (0.82 + 0.18 * u);
    for (let j = 0; j <= cols; j++) {
      const v = j / cols * 2 - 1;
      verts.push(v * half, 0.12 * Math.sin(Math.PI * u) * (1 - v * v), length * u);
    }
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = i * (cols + 1) + j, b = a + cols + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const leaf = new THREE.Group();
  leaf.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    color: 0x16884b, roughness: 0.48, side: THREE.DoubleSide,
    emissive: 0x06351b, emissiveIntensity: 0.55
  })));
  const mid = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.012, 0),
    new THREE.Vector3(0, 0.08, length * 0.5),
    new THREE.Vector3(0, 0.01, length)
  ]);
  leaf.add(new THREE.Mesh(new THREE.TubeGeometry(mid, 24, 0.009, 5, false),
    new THREE.MeshBasicMaterial({ color: 0x70e69a, transparent: true, opacity: 0.72 })));
  return leaf;
}
const leafA = makeLeaf(0.98, 0.30);
leafA.position.set(0.05, -1.08, 0.02);
leafA.rotation.set(-0.28, 0.3, -1.03);
rose.add(leafA);
const leafB = makeLeaf(0.82, 0.27);
leafB.position.set(0.08, -1.72, 0.02);
leafB.rotation.set(0.18, Math.PI - 0.35, 0.92);
rose.add(leafB);

// Small pointed thorns along the stem.
const thornMat = new THREE.MeshStandardMaterial({ color: 0x287d45, roughness: 0.5 });
for (let i = 0; i < 4; i++) {
  const thorn = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.19, 8), thornMat);
  thorn.position.set(i % 2 ? 0.08 : -0.015, -0.62 - i * 0.39, 0.03);
  thorn.rotation.z = i % 2 ? -1.05 : 1.05;
  rose.add(thorn);
}

// Floating glints around the flower.
const sparkPositions = [];
for (let i = 0; i < 520; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 1.15 + Math.random() * 1.25;
  sparkPositions.push(Math.cos(a) * r, (Math.random() - 0.35) * 3.8, Math.sin(a) * r * 0.65);
}
const sparkGeo = new THREE.BufferGeometry();
sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute(sparkPositions, 3));
const sparkMat = new THREE.PointsMaterial({
  color: 0xff6d98, size: 0.022, transparent: true, opacity: 0.72,
  blending: THREE.AdditiveBlending, depthWrite: false
});
const sparks = new THREE.Points(sparkGeo, sparkMat);
rose.add(sparks);

let spinning = true, glowing = true, dragging = false, lastX = 0, lastY = 0;
let bloomStart = performance.now();
let bloomPaused = false;
let bloomProgress = 0;
const ease = t => t * t * (3 - 2 * t);

host.addEventListener('pointerdown', e => {
  dragging = true; lastX = e.clientX; lastY = e.clientY;
  host.setPointerCapture(e.pointerId);
});
host.addEventListener('pointermove', e => {
  if (!dragging) return;
  rose.rotation.y += (e.clientX - lastX) * 0.008;
  rose.rotation.x += (e.clientY - lastY) * 0.004;
  lastX = e.clientX; lastY = e.clientY;
});
host.addEventListener('pointerup', () => dragging = false);
host.addEventListener('pointercancel', () => dragging = false);

document.querySelector('#toggle').onclick = () => {
  spinning = !spinning;
  document.querySelector('#toggle').textContent = spinning ? 'Пауза вращения' : 'Продолжить вращение';
};
document.querySelector('#glow').onclick = () => {
  glowing = !glowing;
  sparkMat.opacity = glowing ? 0.72 : 0.16;
  heart.material.color.set(glowing ? 0xffa0ad : 0x7d3448);
  document.querySelector('#glow').textContent = glowing ? 'Свечение: вкл.' : 'Свечение: выкл.';
};

function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(host);
resize();

const clock = new THREE.Clock();
function animate(now) {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  const elapsed = (now - bloomStart) / 1000;
  bloomProgress = Math.min(1, Math.max(0, elapsed / 7.2));
  petalGroups.forEach(group => {
    const d = group.userData;
    const local = Math.min(1, Math.max(0, (elapsed - d.delay) / d.duration));
    const k = ease(local);
    group.rotation.x = d.startX + (d.endX - d.startX) * k;
    const targetScale = d.inner ? 1 : 1;
    group.scale.setScalar(0.78 + 0.22 * k);
  });
  heart.scale.setScalar(0.65 + 0.35 * ease(Math.min(1, elapsed / 5.5)));
  heart.material.opacity = 0.75 + 0.25 * Math.sin(t * 2.8);
  if (spinning && !dragging) rose.rotation.y += 0.0025;
  rose.rotation.z = Math.sin(t * 0.45) * 0.025;
  sparks.rotation.y = -t * 0.035;
  sparkMat.size = glowing ? 0.018 + 0.008 * (0.5 + 0.5 * Math.sin(t * 2.4)) : 0.012;
  keyLight.intensity = glowing ? 3.2 + Math.sin(t * 1.8) * 0.35 : 1.4;
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);

// Telegram Mini App integration.
if (window.Telegram?.WebApp) {
  const tg = window.Telegram.WebApp;
  tg.ready(); tg.expand();
  tg.setHeaderColor('#160611');
  tg.setBackgroundColor('#09030a');
}
