import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const host = document.querySelector('#scene');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
camera.position.set(0, 0.2, 8.2);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);
host.appendChild(renderer.domElement);

const rose = new THREE.Group();
scene.add(rose);

const red = new THREE.Color('#ff174f');
const pale = new THREE.Color('#ff9aad');
const points = [];
// Layered, curved rose petals, built from thousands of glowing points.
for (let layer = 0; layer < 7; layer++) {
  const count = 1450;
  const radius = 0.38 + layer * 0.18;
  const height = 0.12 + layer * 0.075;
  for (let i = 0; i < count; i++) {
    const u = Math.random();
    const angle = (i / count) * Math.PI * 2 + layer * 0.72;
    const petalWave = Math.sin(angle * 5 + layer * 0.8);
    const r = radius * (0.25 + 0.78 * u) * (1 + 0.19 * petalWave);
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r * 0.72;
    const y = height * Math.sin(u * Math.PI) + 0.13 * Math.cos(angle * 2) - layer * 0.045;
    points.push(x, y, z);
  }
}
// Bright central spiral.
for (let i = 0; i < 1800; i++) {
  const t = i / 1800;
  const a = t * Math.PI * 13;
  const r = 0.025 + t * 0.53;
  points.push(Math.cos(a) * r, 0.22 * Math.sin(a) * t, Math.sin(a) * r * 0.72);
}
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
const material = new THREE.PointsMaterial({
  color: red, size: 0.027, transparent: true, opacity: 0.92,
  blending: THREE.AdditiveBlending, depthWrite: false
});
const petals = new THREE.Points(geometry, material);
rose.add(petals);

// Stem and leaves made from glowing curves.
function tube(points, color, radius) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const mesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 48, radius, 8, false),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 })
  );
  rose.add(mesh);
}
tube([[0,-0.05,0],[0.02,-0.7,0],[0.12,-1.45,0],[0.05,-2.25,0]], 0x4cff9a, 0.018);
tube([[0.08,-1.15,0],[0.55,-0.95,0.02],[0.92,-0.65,0]], 0x36d982, 0.014);
tube([[0.02,-1.65,0],[-0.42,-1.45,0],[-0.78,-1.1,0]], 0x36d982, 0.014);

let spinning = true, glowing = true, dragging = false, lastX = 0, lastY = 0;
host.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; host.setPointerCapture(e.pointerId); });
host.addEventListener('pointermove', e => {
  if (!dragging) return;
  rose.rotation.y += (e.clientX - lastX) * 0.008;
  rose.rotation.x += (e.clientY - lastY) * 0.004;
  lastX = e.clientX; lastY = e.clientY;
});
host.addEventListener('pointerup', () => dragging = false);
document.querySelector('#toggle').onclick = () => {
  spinning = !spinning;
  document.querySelector('#toggle').textContent = spinning ? 'Пауза вращения' : 'Продолжить вращение';
};
document.querySelector('#glow').onclick = () => {
  glowing = !glowing;
  material.opacity = glowing ? 0.92 : 0.35;
  document.querySelector('#glow').textContent = glowing ? 'Свечение: вкл.' : 'Свечение: выкл.';
};

function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(host); resize();

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  if (spinning && !dragging) rose.rotation.y = t * 0.22;
  rose.rotation.z = Math.sin(t * 0.35) * 0.035;
  material.size = 0.023 + (glowing ? 0.006 * (0.5 + 0.5 * Math.sin(t * 2)) : 0);
  renderer.render(scene, camera);
}
animate();

// Telegram Mini App integration.
if (window.Telegram?.WebApp) {
  const tg = window.Telegram.WebApp;
  tg.ready();
  tg.expand();
  tg.setHeaderColor('#160611');
  tg.setBackgroundColor('#09030a');
}
