// 3D campus hub: courtyard, main school building, one workshop per department.
import * as THREE from 'three';
import { toon, part, textTexture, grainTexture, INK } from '../core/toon.js';
import { DEPARTMENTS } from '../config.js';
import { OrbitControls } from '../../vendor/OrbitControls.js';

export function createCampus(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fd3ff);
  scene.fog = new THREE.Fog(0xbfe3ff, 40, 95);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);

  // ---- light: warm key, cool fill
  scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x6b5a3a, 0.75));
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.0);
  sun.position.set(18, 28, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 80 });
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  // ---- ground
  const grass = new THREE.Mesh(new THREE.CircleGeometry(80, 48), toon(0x7cc35a));
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
  const yard = new THREE.Mesh(new THREE.CircleGeometry(21, 48), new THREE.MeshStandardMaterial({ color: 0x9a948a, map: grainTexture('beton', 8), roughness: 0.95 }));
  yard.rotation.x = -Math.PI / 2; yard.position.y = 0.02; yard.receiveShadow = true; scene.add(yard);
  // walkway to each workshop + to main building
  const pathMat = toon(0xd8d0bf);
  const addPath = (x, z, len, rot) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, len), pathMat);
    p.rotation.x = -Math.PI / 2; p.rotation.z = rot; p.position.set(x, 0.03, z); p.receiveShadow = true; scene.add(p);
  };
  addPath(0, -18, 20, 0);
  // court lines
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const ring = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.45, 48), lineMat);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; scene.add(ring);

  // ---- main school building (back)
  const main = new THREE.Group();
  const body = part(new THREE.BoxGeometry(30, 9, 6), 0xf2e6d0, { t: 0.08 });
  body.position.y = 4.5; main.add(body);
  const roof = part(new THREE.BoxGeometry(31, 0.6, 7), 0xb5523b, { t: 0.06 });
  roof.position.y = 9.3; main.add(roof);
  const winMat = toon(0x7fc4ef);
  const winGeo = new THREE.BoxGeometry(1.6, 1.5, 0.2);
  const wins = new THREE.InstancedMesh(winGeo, winMat, 3 * 11);
  let wi = 0;
  const mtx = new THREE.Matrix4();
  for (let f = 0; f < 3; f++) for (let c = 0; c < 11; c++) {
    if (f === 0 && c === 5) continue;
    if (f === 2 && c >= 2 && c <= 8) continue; // keep the name sign clear
    mtx.makeTranslation(-12.5 + c * 2.5, 1.8 + f * 2.8, 3.05); wins.setMatrixAt(wi++, mtx);
  }
  wins.count = wi; main.add(wins);
  const door = part(new THREE.BoxGeometry(2.6, 3, 0.3), 0x6b4a2f, { t: 0.04 });
  door.position.set(0, 1.5, 3.05); main.add(door);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.75),
    new THREE.MeshBasicMaterial({ map: textTexture('ŞAKİRPAŞA M.T.A.L.', { w: 1792, h: 224, bg: '#1f3b6b', size: 130 }) }));
  sign.position.set(0, 7.6, 3.12); main.add(sign);
  main.position.set(0, 0, -30);
  scene.add(main);

  // flag pole
  const pole = part(new THREE.CylinderGeometry(0.08, 0.1, 9, 10), 0xdddddd, { t: 0.02 });
  pole.position.set(-19, 4.5, -22); scene.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6, 12, 4), new THREE.MeshBasicMaterial({ map: flagTexture(), side: THREE.DoubleSide }));
  flag.position.set(-17.75, 8.1, -22); scene.add(flag);
  const flagBase = flag.geometry.attributes.position.array.slice();

  // ---- workshops
  const pickables = [];
  const buildings = {};
  for (const d of DEPARTMENTS) {
    const b = makeWorkshop(d);
    b.position.set(d.bina.x, 0, d.bina.z);
    b.rotation.y = d.bina.rot;
    scene.add(b);
    buildings[d.id] = b;
    b.traverse(o => { if (o.isMesh && !o.userData.outline) { o.userData.dept = d.id; pickables.push(o); } });
  }

  // ---- props: trees, benches, lamps
  const trees = [[-24, -16], [24, -16], [-25, 9], [25, 9], [-10, 15], [10, 15], [-24, -28], [24, -28], [-30, -4], [30, -4]];
  for (const [x, z] of trees) scene.add(makeTree(x, z, 0.8 + Math.random() * 0.5));
  for (const [x, z, r] of [[-5, 6, 0.3], [5, 6, -0.3], [0, 9, 0]]) scene.add(makeBench(x, z, r));
  for (const [x, z] of [[-11, -16], [11, -16], [-17, 8], [17, 8]]) scene.add(makeLamp(x, z));

  // ---- camera: free orbit (drag to look around, pinch / wheel to zoom), slow auto-tour when idle
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 9; controls.maxDistance = 75;
  controls.minPolarAngle = 0.35; controls.maxPolarAngle = 1.38;
  controls.target.set(0, 2, -6);
  controls.autoRotate = true; controls.autoRotateSpeed = 0.35;
  controls.rotateSpeed = 0.7;
  camera.position.set(0, 17, 30);
  let idleT = 0, tween = null;
  controls.addEventListener('start', () => { controls.autoRotate = false; idleT = 0; tween = null; });
  const state = { t: 0, focus: null };

  function flyTo(pos, target, dur = 1.0) {
    tween = { t: 0, dur, p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target };
  }
  function overview() {
    const portrait = camera.aspect < 1;
    flyTo(new THREE.Vector3(0, portrait ? 48 : 17, portrait ? 42 : 30), new THREE.Vector3(0, portrait ? -2 : 2, -6));
  }

  function update(dt) {
    state.t += dt;
    if (tween) {
      tween.t += dt;
      const k = Math.min(1, tween.t / tween.dur), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      camera.position.lerpVectors(tween.p0, tween.p1, e);
      controls.target.lerpVectors(tween.t0, tween.t1, e);
      if (k >= 1) tween = null;
    } else if (!state.focus && !controls.autoRotate) {
      idleT += dt;
      if (idleT > 8) controls.autoRotate = true;
    }
    if (controls.enabled) controls.update(dt);
    // flag wave
    const pa = flag.geometry.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const x = flagBase[i * 3];
      pa.array[i * 3 + 2] = Math.sin(x * 2.2 - state.t * 5) * 0.12 * (x + 1.2) / 2.4;
    }
    pa.needsUpdate = true;
    // hover / focus glow
    for (const id in buildings) {
      const b = buildings[id];
      const on = id === hoverId || id === state.focus;
      b.userData.glow.material.opacity += ((on ? 0.55 : 0) - b.userData.glow.material.opacity) * Math.min(1, dt * 10);
    }
  }

  // ---- picking
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let hoverId = null;
  function pick(clientX, clientY) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    return hit ? hit.object.userData.dept : null;
  }

  function resize(w, h) { camera.aspect = w / h; camera.fov = w < h ? 60 : 50; camera.updateProjectionMatrix(); }

  return {
    scene, camera, update, resize,
    focus(id) {
      if (id === state.focus) return;
      state.focus = id;
      controls.autoRotate = false;
      if (!id) { overview(); controls.autoRotate = true; return; }
      const d = DEPARTMENTS.find(x => x.id === id);
      const fwd = new THREE.Vector3(Math.sin(d.bina.rot), 0, Math.cos(d.bina.rot));
      const look = new THREE.Vector3(d.bina.x, 2.6, d.bina.z);
      const dist = camera.aspect < 1 ? 22 : 13;
      // portrait: the info panel covers the lower half, so aim the building into the upper half
      if (camera.aspect < 1) look.y -= 3.5;
      flyTo(look.clone().addScaledVector(fwd, dist).add(new THREE.Vector3(0, camera.aspect < 1 ? 6 : 4, 0)), look);
    },
    setEnabled(on) { controls.enabled = on; },
    overview,
    hover(x, y) { hoverId = pick(x, y); renderer.domElement.style.cursor = hoverId ? 'pointer' : 'default'; return hoverId; },
    pick,
    dispose() { /* campus is kept alive and reused */ },
  };
}

function makeWorkshop(d) {
  const g = new THREE.Group();
  const col = new THREE.Color(d.renk);
  const W = 8, H = 4.2, D = 6.5;
  const wall = part(new THREE.BoxGeometry(W, H, D), 0xe9e4da, { t: 0.06 });
  wall.position.y = H / 2; g.add(wall);
  // sawtooth roof (classic workshop)
  for (let i = 0; i < 3; i++) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(D / 3, 0); shape.lineTo(D / 3, 1.3); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: W + 0.3, bevelEnabled: false });
    const r = part(geo, i % 2 ? 0x9aa3ad : 0xaab3bd, { t: 0.04 });
    r.rotation.y = Math.PI / 2;
    r.position.set(-W / 2 - 0.15, H, -D / 2 + i * D / 3 + D / 3);
    r.rotation.y = -Math.PI / 2;
    r.position.set(W / 2 + 0.15, H, D / 2 - i * D / 3 - D / 3);
    g.add(r);
  }
  // colored band + roller door
  const band = part(new THREE.BoxGeometry(W + 0.05, 0.5, D + 0.05), col, { t: 0.03 });
  band.position.y = H - 0.45; g.add(band);
  const door = part(new THREE.BoxGeometry(3.4, 3, 0.2), 0x5b6470, { t: 0.04 });
  door.position.set(0, 1.5, D / 2 + 0.05); g.add(door);
  const slats = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 2.9), new THREE.MeshBasicMaterial({ map: slatTexture(), transparent: true }));
  slats.position.set(0, 1.5, D / 2 + 0.16); g.add(slats);
  // windows
  for (const x of [-2.9, 2.9]) {
    const w = part(new THREE.BoxGeometry(1.4, 1.2, 0.15), 0x7fc4ef, { t: 0.03 });
    w.position.set(x, 2.3, D / 2 + 0.05); g.add(w);
  }
  // sign
  const signTex = textTexture(`${d.kisa.toLocaleUpperCase('tr-TR')} ATÖLYESİ`, { w: 1024, h: 220, bg: d.renk, fg: '#fff', size: 120 });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.2), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(0, H + 0.9, D / 2 + 0.25); g.add(sign);
  const post = part(new THREE.BoxGeometry(5.8, 1.35, 0.15), INK, { t: 0 });
  post.position.set(0, H + 0.9, D / 2 + 0.16); g.add(post);
  g.userData.sign = sign;
  // selection glow ring
  const glow = new THREE.Mesh(new THREE.RingGeometry(5.3, 6.1, 48), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.06; g.add(glow);
  g.userData.glow = glow;
  // department props in front
  addProps(g, d.id, D);
  return g;
}

function addProps(g, id, D) {
  const z = D / 2 + 1.6;
  if (id === 'metal') {
    for (let i = 0; i < 4; i++) {
      const beam = part(new THREE.BoxGeometry(2.6, 0.18, 0.3), 0x6d737c, { t: 0.02 });
      beam.position.set(-3.2, 0.1 + i * 0.19, z + (i % 2) * 0.05); g.add(beam);
    }
    for (const [x, c] of [[3, 0x2e6fd1], [3.5, 0x8c8c8c]]) {
      const cyl = part(new THREE.CylinderGeometry(0.22, 0.22, 1.4, 14), c, { t: 0.025 });
      cyl.position.set(x, 0.7, D / 2 + 0.4); g.add(cyl);
      const cap = part(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), c, { t: 0.02 });
      cap.position.set(x, 1.4, D / 2 + 0.4); g.add(cap);
    }
  } else if (id === 'tesisat') {
    for (const x of [-2.9, 2.9]) {
      const ac = part(new THREE.BoxGeometry(1.1, 0.75, 0.45), 0xf4f4f2, { t: 0.025 });
      ac.position.set(x, 0.9, D / 2 + 0.3); g.add(ac);
      const fan = new THREE.Mesh(new THREE.CircleGeometry(0.26, 18), toon(0x30343b));
      fan.position.set(x - 0.15, 0.9, D / 2 + 0.53); g.add(fan);
    }
    const pipe = part(new THREE.CylinderGeometry(0.06, 0.06, 3, 8), 0xc77b3a, { t: 0.015 });
    pipe.rotation.z = Math.PI / 2; pipe.position.set(0, 3.5, D / 2 + 0.12); g.add(pipe);
  } else if (id === 'motor') {
    const car = new THREE.Group();
    const bd = part(new THREE.BoxGeometry(2.6, 0.6, 1.3), 0xd8473c, { t: 0.03 }); bd.position.y = 0.6; car.add(bd);
    const cab = part(new THREE.BoxGeometry(1.4, 0.5, 1.2), 0xd8473c, { t: 0.03 }); cab.position.set(-0.2, 1.15, 0); car.add(cab);
    const gl = part(new THREE.BoxGeometry(1.42, 0.35, 1.0), 0x9fd6f5, { t: 0 }); gl.position.set(-0.2, 1.17, 0); car.add(gl);
    for (const [x, zz] of [[-0.85, 0.62], [0.85, 0.62], [-0.85, -0.62], [0.85, -0.62]]) {
      const w = part(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 16), 0x22252b, { t: 0.02 });
      w.rotation.x = Math.PI / 2; w.position.set(x, 0.3, zz); car.add(w);
    }
    const hood = part(new THREE.BoxGeometry(0.9, 0.05, 1.2), 0xd8473c, { t: 0.02 });
    hood.position.set(0.85, 1.1, 0); hood.rotation.z = 0.9; car.add(hood);
    car.position.set(2.8, 0, z); car.rotation.y = 0.3; g.add(car);
    const tire = part(new THREE.TorusGeometry(0.28, 0.12, 8, 16), 0x22252b, { t: 0.02 });
    tire.rotation.x = Math.PI / 2; tire.position.set(-3.2, 0.12, z); g.add(tire);
  } else if (id === 'plastik') {
    const silo = part(new THREE.CylinderGeometry(0.7, 0.7, 3.2, 16), 0xd9dde3, { t: 0.03 });
    silo.position.set(3.4, 1.9, D / 2 - 0.6); g.add(silo);
    const cone = part(new THREE.ConeGeometry(0.7, 0.7, 16), 0xd9dde3, { t: 0.03 });
    cone.rotation.x = Math.PI; cone.position.set(3.4, 0.0 + 0.35, D / 2 - 0.6); g.add(cone);
    for (let i = 0; i < 3; i++) {
      const sack = part(new THREE.SphereGeometry(0.4, 12, 8), [0x3fb6e8, 0xffd23f, 0xff6b6b][i], { t: 0.02 });
      sack.scale.set(1, 0.6, 0.8); sack.position.set(-3.4 + i * 0.75, 0.25, z); g.add(sack);
    }
  }
}

function makeTree(x, z, s) {
  const g = new THREE.Group();
  const trunk = part(new THREE.CylinderGeometry(0.18, 0.25, 1.6, 8), 0x7a5230, { t: 0.03 });
  trunk.position.y = 0.8; g.add(trunk);
  const crown = part(new THREE.IcosahedronGeometry(1.3, 1), 0x4f9a3c, { t: 0.05 });
  crown.position.y = 2.6; g.add(crown);
  const c2 = part(new THREE.IcosahedronGeometry(0.9, 1), 0x5aae45, { t: 0.04 });
  c2.position.set(0.5, 3.3, 0.2); g.add(c2);
  g.position.set(x, 0, z); g.scale.setScalar(s);
  return g;
}

function makeBench(x, z, r) {
  const g = new THREE.Group();
  const seat = part(new THREE.BoxGeometry(2, 0.12, 0.5), 0xa86d3c, { t: 0.02 }); seat.position.y = 0.5; g.add(seat);
  const back = part(new THREE.BoxGeometry(2, 0.5, 0.1), 0xa86d3c, { t: 0.02 }); back.position.set(0, 0.85, -0.22); g.add(back);
  for (const xx of [-0.85, 0.85]) {
    const leg = part(new THREE.BoxGeometry(0.1, 0.5, 0.45), 0x30343b, { t: 0.015 }); leg.position.set(xx, 0.25, 0); g.add(leg);
  }
  g.position.set(x, 0, z); g.rotation.y = r;
  return g;
}

function makeLamp(x, z) {
  const g = new THREE.Group();
  const p = part(new THREE.CylinderGeometry(0.06, 0.08, 3.6, 8), 0x30343b, { t: 0.02 }); p.position.y = 1.8; g.add(p);
  const head = part(new THREE.SphereGeometry(0.25, 12, 8), 0xfff2b3, { t: 0.02 }); head.position.y = 3.7; g.add(head);
  g.position.set(x, 0, z);
  return g;
}

function slatTexture() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256;
  const g = cv.getContext('2d');
  g.strokeStyle = 'rgba(12,11,20,.45)'; g.lineWidth = 3;
  for (let y = 8; y < 256; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y); g.stroke(); }
  return new THREE.CanvasTexture(cv);
}

function flagTexture() {
  const cv = document.createElement('canvas'); cv.width = 300; cv.height = 200;
  const g = cv.getContext('2d');
  g.fillStyle = '#e30a17'; g.fillRect(0, 0, 300, 200);
  // Crescent and star (proportions after the Turkish Flag Law, simplified)
  g.fillStyle = '#fff'; g.beginPath(); g.arc(100, 100, 50, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e30a17'; g.beginPath(); g.arc(112.5, 100, 40, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff'; g.beginPath();
  const cx = 162, cy = 100, R = 25, r = 10;
  for (let i = 0; i < 10; i++) {
    const a = Math.PI + i * Math.PI / 5;
    const rr = i % 2 ? r : R;
    g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
