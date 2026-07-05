/* ============================================================
   MLG·IA — Hero 3D
   Campo de partículas + placa NFC flotante (Three.js)
   ============================================================ */
import * as THREE from "three";

const canvas = document.getElementById("webgl");
const prefersReduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Base ----------
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x05060a, 8, 22);

const sizes = { w: innerWidth, h: innerHeight };
const camera = new THREE.PerspectiveCamera(42, sizes.w / sizes.h, 0.1, 40);
camera.position.set(0, 0, 9);
scene.add(camera);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: "high-performance",
});
renderer.setSize(sizes.w, sizes.h);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

// ---------- Luces ----------
scene.add(new THREE.AmbientLight(0xffffff, 0.55));

const keyLight = new THREE.PointLight(0x4be1ff, 26, 30);
keyLight.position.set(4, 3, 5);
scene.add(keyLight);

const fillLight = new THREE.PointLight(0x8b6bff, 20, 30);
fillLight.position.set(-5, -2, 4);
scene.add(fillLight);

// ---------- Partículas (datos + IA) ----------
const COUNT = innerWidth < 760 ? 900 : 1800;
const positions = new Float32Array(COUNT * 3);
const colors = new Float32Array(COUNT * 3);
const seeds = new Float32Array(COUNT);

const palette = [new THREE.Color(0x4be1ff), new THREE.Color(0x8b6bff), new THREE.Color(0xffa14e)];

for (let i = 0; i < COUNT; i++) {
  // Distribución en disco profundo alrededor de la escena
  const r = 4 + Math.random() * 9;
  const theta = Math.random() * Math.PI * 2;
  positions[i * 3] = Math.cos(theta) * r;
  positions[i * 3 + 1] = (Math.random() - 0.5) * 9;
  positions[i * 3 + 2] = Math.sin(theta) * r - 4;

  const c = palette[(Math.random() * palette.length) | 0];
  colors[i * 3] = c.r;
  colors[i * 3 + 1] = c.g;
  colors[i * 3 + 2] = c.b;
  seeds[i] = Math.random() * Math.PI * 2;
}

const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
pGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

const pMat = new THREE.PointsMaterial({
  size: 0.035,
  vertexColors: true,
  transparent: true,
  opacity: 0.85,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  sizeAttenuation: true,
});
const particles = new THREE.Points(pGeo, pMat);
scene.add(particles);

// ---------- Placa NFC 3D ----------
const plateGroup = new THREE.Group();
scene.add(plateGroup);

const texLoader = new THREE.TextureLoader();
const plateTex = texLoader.load("assets/img/placa-blb-nfc.png", (t) => {
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
});

const faceMat = new THREE.MeshPhysicalMaterial({
  map: plateTex,
  roughness: 0.25,
  metalness: 0.05,
  clearcoat: 1,
  clearcoatRoughness: 0.15,
});
const edgeMat = new THREE.MeshPhysicalMaterial({
  color: 0xdfe6f0,
  roughness: 0.1,
  metalness: 0.15,
  transmission: 0.5,
  thickness: 0.4,
  clearcoat: 1,
});

// Proporción del diseño real (~2:3) sobre "metacrilato"
const plate = new THREE.Mesh(
  new THREE.BoxGeometry(2.1, 3.1, 0.09),
  [edgeMat, edgeMat, edgeMat, edgeMat, faceMat, edgeMat]
);
plateGroup.add(plate);

// Aro de halo detrás de la placa
const halo = new THREE.Mesh(
  new THREE.RingGeometry(1.9, 2.4, 80),
  new THREE.MeshBasicMaterial({
    color: 0x4be1ff,
    transparent: true,
    opacity: 0.07,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
);
halo.position.z = -0.6;
plateGroup.add(halo);

// Posición base: a la derecha del titular en desktop, centrada en móvil
const layoutPlate = () => {
  const mobile = innerWidth < 900;
  plateGroup.position.set(mobile ? 0 : 2.9, mobile ? 1.9 : 0.1, mobile ? -2.5 : 0);
  const s = mobile ? 0.62 : 1;
  plateGroup.scale.set(s, s, s);
};
layoutPlate();

// ---------- Interacción ----------
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener("pointermove", (e) => {
  mouse.tx = (e.clientX / innerWidth) * 2 - 1;
  mouse.ty = -((e.clientY / innerHeight) * 2 - 1);
}, { passive: true });

// Scroll: la placa se inclina y se aleja al salir del hero
let scrollP = 0;
addEventListener("scroll", () => {
  scrollP = Math.min(scrollY / innerHeight, 1.4);
}, { passive: true });

// ---------- Loop ----------
const clock = new THREE.Clock();
let raf = null;
let running = true;

function tick() {
  const t = clock.getElapsedTime();

  // Suavizado del ratón (lerp)
  mouse.x += (mouse.tx - mouse.x) * 0.045;
  mouse.y += (mouse.ty - mouse.y) * 0.045;

  // Partículas: deriva lenta + parallax de ratón
  particles.rotation.y = t * 0.02 + mouse.x * 0.12;
  particles.rotation.x = mouse.y * 0.06;

  // Placa: flotación senoidal + tilt hacia el cursor + reacción al scroll
  plate.rotation.x = Math.sin(t * 0.6) * 0.05 + -mouse.y * 0.22 + scrollP * 0.5;
  plate.rotation.y = Math.sin(t * 0.4) * 0.08 + mouse.x * 0.35 + scrollP * 0.8;
  plateGroup.position.y += (Math.sin(t * 0.8) * 0.001);
  plateGroup.rotation.z = Math.sin(t * 0.3) * 0.03;

  halo.material.opacity = 0.05 + (Math.sin(t * 1.4) * 0.5 + 0.5) * 0.05;
  halo.rotation.z = t * 0.1;

  // Luz clave sigue suavemente al cursor
  keyLight.position.x = 4 + mouse.x * 2.5;
  keyLight.position.y = 3 + mouse.y * 2;

  renderer.render(scene, camera);
  if (running) raf = requestAnimationFrame(tick);
}

if (!prefersReduced) {
  tick();
} else {
  renderer.render(scene, camera); // frame estático
}

// Pausar cuando la pestaña no está visible (ahorro de batería)
document.addEventListener("visibilitychange", () => {
  running = !document.hidden && !prefersReduced;
  if (running && raf === null) tick();
  if (!running && raf) { cancelAnimationFrame(raf); raf = null; }
});

// ---------- Resize ----------
addEventListener("resize", () => {
  sizes.w = innerWidth;
  sizes.h = innerHeight;
  camera.aspect = sizes.w / sizes.h;
  camera.updateProjectionMatrix();
  renderer.setSize(sizes.w, sizes.h);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  layoutPlate();
});
