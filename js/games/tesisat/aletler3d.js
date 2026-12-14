// Acil Servis Dual 3D Tool System:
// 1. World-space close-up work props (spanner on nut, bleed key on pürjör, spray can, sponge)
// 2. First-Person Handheld Viewmodel attached to camera (House Flipper style): gloved technician
//    hand carrying the currently selected tool, with walking bob, look sway, equip & use animations!
import * as THREE from 'three';
import { roundedBoxGeo } from '../../core/pbr.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.05, ...o });
const UP = new THREE.Vector3(0, 1, 0);

function makeWrenchMesh() {
  const g = new THREE.Group();
  const chrome = M(0xdce2e8, { metalness: 0.92, roughness: 0.16 });
  const dark = M(0x282c32, { metalness: 0.65, roughness: 0.4 });
  const gripMat = M(0xc43228, { roughness: 0.72 });
  // sculpted open jaw head
  const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 10, 28, Math.PI * 1.48), chrome);
  jaw.geometry.rotateX(Math.PI / 2); jaw.geometry.rotateY(-1.26 * Math.PI); g.add(jaw);
  // worm adjustment wheel
  const worm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.016, 12), dark);
  worm.rotation.z = Math.PI / 2; worm.position.set(0.036, 0, 0.006); g.add(worm);
  // forged I-beam shank
  const shank = new THREE.Mesh(roundedBoxGeo(0.165, 0.009, 0.023, 0.003), chrome);
  shank.position.x = 0.11; g.add(shank);
  // rubberized red ergonomic grip
  const grip = new THREE.Mesh(roundedBoxGeo(0.088, 0.015, 0.03, 0.006), gripMat);
  grip.position.x = 0.168; g.add(grip);
  return g;
}

function makeBleedKeyMesh() {
  const g = new THREE.Group();
  const brass = M(0xd4ae4c, { metalness: 0.88, roughness: 0.22 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.034, 12), brass);
  shaft.position.y = 0.018; g.add(shaft);
  const wing = new THREE.Mesh(roundedBoxGeo(0.05, 0.01, 0.018, 0.004), brass);
  wing.position.y = 0.038; g.add(wing);
  const hole = new THREE.Mesh(new THREE.TorusGeometry(0.006, 0.002, 8, 16), brass);
  hole.position.set(0, 0.048, 0); g.add(hole);
  return g;
}

function makeSprayCanMesh() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.115, 20), M(0xd63c2c, { metalness: 0.35, roughness: 0.28 }));
  g.add(body);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0244, 0.0244, 0.034, 20), M(0xf4f5f7, { roughness: 0.4 }));
  band.position.y = 0.01; g.add(band);
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 0.022, 20), M(0xdbe0e6, { metalness: 0.85, roughness: 0.22 }));
  dome.position.y = 0.068; g.add(dome);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.008, 0.016, 14), M(0xf8f8f6, { roughness: 0.4 }));
  nozzle.position.y = 0.084; g.add(nozzle);
  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.01), M(0xd63c2c));
  tip.position.set(0, 0.086, 0.007); g.add(tip);
  return g;
}

function makeSpongeMesh() {
  const g = new THREE.Group();
  const foam = new THREE.Mesh(roundedBoxGeo(0.078, 0.048, 0.028, 0.006), M(0xf2c844, { roughness: 0.94 }));
  foam.position.z = 0.006; g.add(foam);
  const scrub = new THREE.Mesh(roundedBoxGeo(0.078, 0.048, 0.009, 0.003), M(0x288444, { roughness: 0.98 }));
  scrub.position.z = -0.012; g.add(scrub);
  return g;
}

function makeGlovedHand() {
  const g = new THREE.Group();
  const glove = M(0x2e4a6b, { roughness: 0.75 });
  const rubber = M(0x1f242c, { roughness: 0.6 });
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.14, 14), M(0x203550, { roughness: 0.8 }));
  cuff.rotation.x = Math.PI / 2; cuff.position.set(0, -0.01, 0.09); g.add(cuff);
  const palm = new THREE.Mesh(roundedBoxGeo(0.074, 0.044, 0.088, 0.016), glove);
  g.add(palm);
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.036, 4, 8), rubber);
    f.rotation.x = Math.PI / 2 + 0.35;
    f.position.set(-0.024 + i * 0.016, -0.004, -0.052);
    g.add(f);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.03, 4, 8), rubber);
  thumb.rotation.set(Math.PI / 2, 0, -0.55);
  thumb.position.set(-0.042, 0.008, -0.025);
  g.add(thumb);
  return g;
}

export function createProps(scene, camera) {
  // ---- 1. World-space close-up work props
  const mk = () => { const base = new THREE.Group(), tw = new THREE.Group(); base.add(tw); base.visible = false; scene.add(base); return { base, tw }; };
  const wr = mk(); wr.tw.scale.setScalar(0.85); wr.tw.add(makeWrenchMesh());
  const ky = mk(); ky.tw.add(makeBleedKeyMesh());
  const can = makeSprayCanMesh(); can.visible = false; scene.add(can);
  const sp = makeSpongeMesh(); sp.visible = false; scene.add(sp);
  const nozzle = can.children[can.children.length - 1];

  let cur = null;
  const basePos = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), back = new THREE.Vector3();
  const all = [wr.base, ky.base, can, sp];

  function hide() { cur = null; for (const o of all) o.visible = false; }
  function show(kind, pos, axis, backDir) {
    hide(); cur = kind;
    back.copy(backDir).normalize();
    right.copy(UP).cross(back); if (right.lengthSq() < 1e-6) right.set(1, 0, 0); right.normalize();
    up.copy(back).cross(right).normalize();
    basePos.copy(pos);
    if (kind === 'anahtar' || kind === 'key') {
      const o = kind === 'anahtar' ? wr : ky;
      const y = (axis || UP).clone().normalize();
      let x = new THREE.Vector3().crossVectors(y, back);
      if (x.lengthSq() < 0.04) x = right.clone().addScaledVector(y, -right.dot(y));
      x.normalize();
      if (x.dot(right) - x.dot(up) < 0) x.negate();
      const z = new THREE.Vector3().crossVectors(x, y).normalize();
      o.base.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
      o.base.position.copy(pos); o.tw.rotation.y = 0; o.base.visible = true;
    } else if (kind === 'kopuk') {
      can.position.copy(pos).addScaledVector(right, 0.068).addScaledVector(back, 0.085).addScaledVector(up, 0.015);
      can.lookAt(pos); can.visible = true;
    } else if (kind === 'sunger') {
      sp.position.copy(pos).addScaledVector(back, 0.036);
      sp.lookAt(pos.clone().addScaledVector(back, 1)); sp.visible = true;
    }
  }
  function setTwist(a) { if (cur === 'anahtar') wr.tw.rotation.y = a; else if (cur === 'key') ky.tw.rotation.y = a; }
  function sponge(off) { if (cur === 'sunger') sp.position.copy(basePos).addScaledVector(back, 0.036).addScaledVector(right, off); }
  function nozzlePos() { return nozzle.getWorldPosition(new THREE.Vector3()); }

  // ---- 2. First-Person Handheld Viewmodel (attached to camera!)
  const vmRoot = new THREE.Group();
  const vmSway = new THREE.Group();
  vmRoot.add(vmSway);
  vmRoot.position.set(0.24, -0.22, -0.38);
  if (camera) {
    // Give the viewmodel a subtle warm fill light so the tool always reads crisply
    const vmLight = new THREE.PointLight(0xfff5e4, 0.55, 1.4, 2);
    vmLight.position.set(0.1, 0.15, 0.05);
    camera.add(vmLight);
    camera.add(vmRoot);
  }

  const hand = makeGlovedHand();
  hand.position.set(0.02, -0.02, 0.05);
  hand.rotation.set(0.18, -0.22, 0.08);
  vmSway.add(hand);

  const vmTools = {};
  const addVmTool = (id, mesh, pos, rot, sc = 1) => {
    mesh.position.set(...pos); mesh.rotation.set(...rot); mesh.scale.setScalar(sc);
    mesh.visible = false; vmSway.add(mesh); vmTools[id] = mesh;
  };
  addVmTool('anahtar', makeWrenchMesh(), [0.0, 0.05, -0.05], [0.25, 1.45, -0.95], 1.15);
  addVmTool('hava-anahtari', makeBleedKeyMesh(), [-0.01, 0.01, -0.06], [1.4, 0.2, 0.2], 1.45);
  addVmTool('kopuk', makeSprayCanMesh(), [-0.01, 0.03, -0.05], [-0.15, 0.1, 0.12], 1.1);
  // Bucket mini-handle viewmodel
  const miniBucket = new THREE.Group();
  const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.1, 18), M(0x2379c8, { roughness: 0.35 }));
  miniBucket.add(bBody);
  const bCloth = new THREE.Mesh(roundedBoxGeo(0.06, 0.014, 0.05, 0.004), M(0xf2c844, { roughness: 0.9 }));
  bCloth.position.set(0.01, 0.05, 0.02); miniBucket.add(bCloth);
  addVmTool('kova', miniBucket, [-0.03, -0.02, -0.09], [0.15, 0.4, 0.1], 1.0);
  // Manifold / Vacuum indicator gauge in hand
  const miniGauge = new THREE.Group();
  miniGauge.add(new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.018, 20), M(0x2668d4, { roughness: 0.3 })));
  const gFace = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 20), M(0xf8f8f5, { roughness: 0.2 }));
  miniGauge.add(gFace);
  addVmTool('vakum', miniGauge, [-0.01, 0.03, -0.06], [1.25, 0.25, 0.1], 1.1);
  const miniTank = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.12, 18), M(0x2f8fd4, { metalness: 0.35, roughness: 0.3 }));
  addVmTool('tup', miniTank, [-0.02, 0.02, -0.07], [0.2, 0.2, 0.15], 1.0);

  let equipped = null, equipT = 0, swingT = 0, bobT = 0;
  let swayX = 0, swayY = 0;

  function equip(id) {
    if (id === equipped) return;
    equipped = id;
    equipT = 1.0;
    for (const k in vmTools) vmTools[k].visible = k === id;
  }
  function triggerUse() { swingT = 1.0; }
  function setViewmodelVisible(on) { vmRoot.visible = on; }
  function addLookDelta(dx, dy) {
    swayX = THREE.MathUtils.clamp(swayX - dx * 0.00035, -0.04, 0.04);
    swayY = THREE.MathUtils.clamp(swayY + dy * 0.00035, -0.03, 0.03);
  }
  function updateViewmodel(dt, moveSpeed, tAll) {
    if (!vmRoot.visible) return;
    if (equipT > 0) equipT = Math.max(0, equipT - dt * 4.5);
    if (swingT > 0) swingT = Math.max(0, swingT - dt * 5.2);
    swayX *= Math.pow(0.001, dt);
    swayY *= Math.pow(0.001, dt);
    bobT += dt * (moveSpeed > 0.08 ? 9.5 : 1.7);
    const bobAmp = moveSpeed > 0.08 ? 0.016 : 0.003;
    const eqDrop = equipT * equipT * -0.14;
    const swKick = Math.sin(swingT * Math.PI);
    vmSway.position.set(
      swayX + Math.cos(bobT * 0.5) * bobAmp,
      swayY + Math.abs(Math.sin(bobT)) * bobAmp + eqDrop + swKick * 0.025,
      -swKick * 0.06
    );
    vmSway.rotation.set(
      -swKick * 0.32 - equipT * 0.35 + Math.sin(tAll * 1.4) * 0.01,
      swayX * 1.8,
      -swKick * 0.14
    );
  }

  return {
    show, hide, setTwist, sponge, nozzlePos,
    equip, triggerUse, setViewmodelVisible, addLookDelta, updateViewmodel,
    get cur() { return cur; },
  };
}
