// First-person hands + tools for Acil Servis (viewmodel attached to the camera).
// The right hand rests low-right; actions move it to a world point and play a motion.
import * as THREE from 'three';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
const CHROME = () => M(0xcfd4da, { metalness: 0.95, roughness: 0.22 });

function cap(r, len, mat) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 12), mat); return m; }
function boxM(w, h, d, mat) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); }
function cylM(r, h, mat, seg = 18, r2) { return new THREE.Mesh(new THREE.CylinderGeometry(r, r2 ?? r, h, seg), mat); }

export function createHands(camera, scene) {
  scene.add(camera);
  const root = new THREE.Group(); camera.add(root);   // camera-space
  const hand = new THREE.Group(); root.add(hand);       // animated hand (wrist origin)
  const glove = M(0x3d4654, { roughness: 0.85 });
  const sleeveM = M(0x1d2735, { roughness: 0.95 });
  const cuffM = M(0x2b3340, { roughness: 0.9 });

  // forearm + sleeve (goes back towards the camera, out of view)
  // forearm: a cylinder from the wrist to a fixed "elbow" low-right, rebuilt every frame (never covers the view)
  const sleeve = cylM(0.03, 1, sleeveM, 16, 0.036); sleeve.geometry.translate(0, 0.5, 0); root.add(sleeve);
  const ELBOW = new THREE.Vector3(0.44, -0.33, 0.0), _w = new THREE.Vector3(), _d = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
  const cuff = cylM(0.041, 0.05, cuffM); cuff.rotation.x = Math.PI / 2; cuff.position.set(0.012, -0.012, 0.04); hand.add(cuff);
  // palm + fingers (slightly curled grip)
  const palm = boxM(0.075, 0.03, 0.085, glove); palm.position.set(0, 0, -0.02); hand.add(palm);
  palm.geometry.translate(0, 0, 0);
  const fingers = [];
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Group(); f.position.set(-0.028 + i * 0.019, 0, -0.065); hand.add(f);
    const p1 = cap(0.0085, 0.028, glove); p1.rotation.x = Math.PI / 2; p1.position.z = -0.018; f.add(p1);
    const j = new THREE.Group(); j.position.z = -0.036; f.add(j);
    const p2 = cap(0.008, 0.022, glove); p2.rotation.x = Math.PI / 2; p2.position.z = -0.014; j.add(p2);
    fingers.push({ f, j });
  }
  const thumb = new THREE.Group(); thumb.position.set(0.042, -0.004, -0.02); hand.add(thumb);
  const th = cap(0.01, 0.03, glove); th.rotation.set(Math.PI / 2, 0, 0); th.position.set(0.008, 0, -0.02); thumb.add(th);
  thumb.rotation.y = -0.6;
  function curl(k) { // 0 open … 1 fist/grip
    for (const { f, j } of fingers) { f.rotation.x = -k * 1.0; j.rotation.x = -k * 1.3; }
    thumb.rotation.z = k * 0.6;
  }

  // ------------------------------------------------------------ tools (held in the grip)
  const toolMount = new THREE.Group(); toolMount.position.set(0, -0.005, -0.075); hand.add(toolMount);
  const tools = {};
  { // adjustable spanner (İngiliz anahtarı)
    const g = new THREE.Group();
    const handle = boxM(0.016, 0.006, 0.17, CHROME()); handle.position.z = 0.02; g.add(handle);
    const grip = boxM(0.018, 0.009, 0.08, M(0xb02a24, { roughness: 0.5 })); grip.position.z = 0.07; g.add(grip);
    const head = cylM(0.024, 0.008, CHROME(), 20); head.position.z = -0.075; g.add(head);
    const jaw1 = boxM(0.012, 0.008, 0.03, CHROME()); jaw1.position.set(-0.014, 0, -0.1); g.add(jaw1);
    const jaw2 = boxM(0.012, 0.008, 0.026, CHROME()); jaw2.position.set(0.014, 0, -0.098); g.add(jaw2);
    g.rotation.x = -0.25; tools.anahtar = g;
  }
  { // radiator bleed key
    const g = new THREE.Group();
    const shaft = cylM(0.004, 0.045, M(0xb59a4a, { metalness: 0.8, roughness: 0.35 })); shaft.rotation.x = Math.PI / 2; shaft.position.z = -0.03; g.add(shaft);
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 8, 18), M(0xb59a4a, { metalness: 0.8, roughness: 0.35 })); bow.position.z = 0.0; g.add(bow);
    tools['hava-anahtari'] = g;
  }
  { // leak-detection spray can
    const g = new THREE.Group();
    const can = cylM(0.022, 0.12, M(0x2e6fb0, { metalness: 0.5, roughness: 0.35 })); g.add(can);
    const top = cylM(0.016, 0.02, M(0xe8e8e8)); top.position.y = 0.07; g.add(top);
    const nozzle = boxM(0.008, 0.008, 0.012, M(0x222222)); nozzle.position.set(0, 0.082, -0.01); g.add(nozzle);
    g.rotation.x = -0.4; g.position.y = 0.02; tools.kopuk = g;
  }
  { // manifold gauge set (vacuum + charge)
    const g = new THREE.Group();
    const body = boxM(0.12, 0.035, 0.03, M(0x2a2c30, { roughness: 0.5 })); g.add(body);
    for (const [x, c] of [[-0.035, 0x2f6fd6], [0.035, 0xd63a2f]]) { const d = cylM(0.026, 0.014, M(c), 24); d.rotation.x = Math.PI / 2; d.position.set(x, 0.04, 0); g.add(d); const f = cylM(0.021, 0.002, M(0xf4f4f0), 24); f.rotation.x = Math.PI / 2; f.position.set(x, 0.04, -0.008); g.add(f); }
    g.position.set(0, 0.03, -0.01); tools.vakum = g; tools.tup = g.clone();
  }
  { // sponge (scrubbing)
    const g = new THREE.Group();
    const s = boxM(0.07, 0.03, 0.045, M(0xe8c23a, { roughness: 1 })); g.add(s);
    const pad = boxM(0.07, 0.008, 0.045, M(0x2f7a3a, { roughness: 1 })); pad.position.y = -0.019; g.add(pad);
    tools.sunger = g;
  }
  for (const k in tools) { tools[k].visible = false; toolMount.add(tools[k]); }
  let toolId = null;
  function setTool(id) {
    toolId = id;
    for (const k in tools) tools[k].visible = k === id;
    curl(id && tools[id] ? 0.85 : 0.25);
  }
  setTool(null);

  // ------------------------------------------------------------ poses / motion
  const REST = { p: new THREE.Vector3(0.16, -0.17, -0.36), r: new THREE.Euler(0.15, 0.25, 0.1) };
  const cur = { p: REST.p.clone(), r: new THREE.Vector3(REST.r.x, REST.r.y, REST.r.z) };
  const goal = { p: REST.p.clone(), r: new THREE.Vector3(REST.r.x, REST.r.y, REST.r.z) };
  let mode = 'rest', t = 0, timeline = null, twist = 0, twistGoal = 0, followPt = null, scrubT = 0;
  const tmp = new THREE.Vector3();

  function camLocal(world, back = 0.1) {
    const p = camera.worldToLocal(world.clone());
    const len = p.length();
    if (len > back) p.multiplyScalar((len - back) / len); // stop a bit in front of the part
    return p;
  }
  // world point → hand pose in camera space (keep the hand below/right of the target so the part stays visible)
  function poseAt(world, back = 0.13) {
    const p = camLocal(world, back);
    p.x += 0.045; p.y -= 0.055;
    return p;
  }

  // one-shot reach: go to target, play motion, come back. kind: 'cevir' | 'bas' | 'cek' | 'sprey'
  function reach(world, kind = 'cevir', hold = 0.35) {
    timeline = { world: world.clone(), kind, t: 0, go: 0.22, hold, back: 0.28 };
    mode = 'reach';
    curl(kind === 'bas' ? 0.6 : 0.9);
  }
  // stay at a target (hold / turn gestures)
  function grip(world) { mode = 'grip'; timeline = { world: world.clone() }; twist = twistGoal = 0; curl(0.9); }
  function setTwist(a) { twistGoal = a; }
  function follow(world) { mode = 'follow'; followPt = world.clone(); }
  function release() { mode = 'rest'; timeline = null; twistGoal = 0; curl(toolId && tools[toolId] ? 0.85 : 0.25); }

  function update(dt, walk = 0) {
    t += dt;
    // idle breathing / walking sway
    const sway = new THREE.Vector3(Math.sin(t * 1.3) * 0.004 + Math.sin(t * 7) * walk * 0.012, Math.sin(t * 2.1) * 0.004 + Math.abs(Math.sin(t * 7)) * walk * 0.015, 0);
    if (mode === 'rest') { goal.p.copy(REST.p).add(sway); goal.r.set(REST.r.x, REST.r.y, REST.r.z); }
    else if (mode === 'reach' && timeline) {
      const tl = timeline; tl.t += dt;
      const target = poseAt(tl.world);
      const total = tl.go + tl.hold + tl.back;
      if (tl.t < tl.go + tl.hold) {
        goal.p.copy(target);
        const k = Math.max(0, (tl.t - tl.go) / tl.hold);
        if (tl.kind === 'cevir') { goal.r.set(0.1, 0, -Math.sin(Math.min(1, k) * Math.PI / 2) * 1.3); }
        else if (tl.kind === 'bas') { goal.p.z -= Math.sin(Math.min(1, k) * Math.PI) * 0.02; goal.r.set(0.3, 0, 0); }
        else if (tl.kind === 'cek') { goal.p.z += Math.min(1, k) * 0.06; goal.r.set(0.2, 0, 0); }
        else if (tl.kind === 'sprey') { goal.r.set(0.0, 0.2, 0); }
        else goal.r.set(0.1, 0, 0);
      } else { goal.p.copy(REST.p); goal.r.set(REST.r.x, REST.r.y, REST.r.z); }
      if (tl.t > total) release();
    } else if (mode === 'grip' && timeline) {
      goal.p.copy(poseAt(timeline.world));
      twist += (twistGoal - twist) * Math.min(1, dt * 18);
      goal.r.set(0.1, 0, -twist);
    } else if (mode === 'follow' && followPt) {
      scrubT += dt;
      goal.p.copy(camLocal(followPt, 0.05)); goal.p.y -= 0.01;
      goal.r.set(0.5, 0, Math.sin(scrubT * 14) * 0.25);
    }
    const k = 1 - Math.pow(0.0005, dt);
    cur.p.lerp(goal.p, k);
    cur.r.lerp(goal.r, k);
    hand.position.copy(cur.p);
    hand.rotation.set(cur.r.x, cur.r.y, cur.r.z);
    _w.set(0.012, -0.012, 0.06).applyEuler(hand.rotation).add(hand.position);
    _d.subVectors(ELBOW, _w);
    sleeve.position.copy(_w); sleeve.scale.set(1, _d.length(), 1);
    sleeve.quaternion.setFromUnitVectors(_up, _d.normalize());
  }

  return { setTool, reach, grip, setTwist, follow, release, update, get tool() { return toolId; }, root };
}
