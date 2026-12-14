// Motor · Arıza Avı — Dual 3D Mechanic Tool System:
// 1. World-space close-up work props (ratchet socket wrench on bolts/plugs/lugs, contact spray can, cleaning cloth)
// 2. First-Person Handheld Viewmodel attached to camera: black nitrile-gloved mechanic hand carrying
//    Digital Multimeter, OBD-II Diagnostic Scanner, Chrome Ratchet Wrench, Spray Can, Oil Pan & Lift Lock!
import * as THREE from 'three';
import { roundedBoxGeo } from '../../core/pbr.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.08, ...o });
const UP = new THREE.Vector3(0, 1, 0);

function makeRatchetMesh() {
  const g = new THREE.Group();
  const chrome = M(0xe2e7ee, { metalness: 0.92, roughness: 0.14 });
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.018, 18), chrome);
  g.add(head);
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.032, 12), chrome);
  socket.position.y = -0.022; g.add(socket);
  const shank = new THREE.Mesh(roundedBoxGeo(0.16, 0.01, 0.016, 0.004), chrome);
  shank.position.x = 0.095; g.add(shank);
  const grip = new THREE.Mesh(roundedBoxGeo(0.09, 0.018, 0.024, 0.007), M(0xc82b24, { roughness: 0.72 }));
  grip.position.x = 0.165; g.add(grip);
  return g;
}

function makeMultimeterMesh() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(roundedBoxGeo(0.072, 0.125, 0.028, 0.008), M(0xe8a81c, { roughness: 0.45 })));
  const face = new THREE.Mesh(roundedBoxGeo(0.06, 0.112, 0.006, 0.004), M(0x20242c, { roughness: 0.5 }));
  face.position.z = 0.014; g.add(face);
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#8fa892'; ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#121c14'; ctx.font = 'bold 34px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('12.6V', 64, 34);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.028), new THREE.MeshBasicMaterial({ map: tex }));
  scr.position.set(0, 0.032, 0.018); g.add(scr);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.01, 14), M(0x181b20));
  dial.rotation.x = Math.PI / 2; dial.position.set(0, -0.012, 0.019); g.add(dial);
  return g;
}

function makeObdMesh() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(roundedBoxGeo(0.078, 0.135, 0.026, 0.008), M(0x1e4c8a, { roughness: 0.42 })));
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 96;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#0c1824'; ctx.fillRect(0, 0, 128, 96);
  ctx.fillStyle = '#5ef0a0'; ctx.font = 'bold 24px monospace'; ctx.textAlign = 'center';
  ctx.fillText('OBD-II', 64, 32); ctx.fillStyle = '#ffca4b'; ctx.fillText('SCAN', 64, 68);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.056, 0.044), new THREE.MeshBasicMaterial({ map: tex }));
  scr.position.set(0, 0.028, 0.014); g.add(scr);
  return g;
}

function makeSprayCanMesh() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.115, 20), M(0x1f6fd6, { metalness: 0.35, roughness: 0.28 })));
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0244, 0.0244, 0.032, 20), M(0xf4f5f7, { roughness: 0.4 }));
  band.position.y = 0.01; g.add(band);
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 0.022, 20), M(0xdbe0e6, { metalness: 0.85, roughness: 0.22 }));
  dome.position.y = 0.068; g.add(dome);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.008, 0.016, 14), M(0xd6362b));
  nozzle.position.y = 0.084; g.add(nozzle);
  const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.055, 6), M(0xd6362b));
  straw.rotation.x = Math.PI / 2; straw.position.set(0, 0.085, 0.03); g.add(straw);
  return g;
}

function makeClothMesh() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(roundedBoxGeo(0.082, 0.05, 0.022, 0.006), M(0x2d8fd6, { roughness: 0.94 })));
  return g;
}

function makeMechanicHand() {
  const g = new THREE.Group();
  const glove = M(0x1f242c, { roughness: 0.62 }); // black mechanic nitrile/work glove!
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.14, 14), M(0x283548, { roughness: 0.82 }));
  cuff.rotation.x = Math.PI / 2; cuff.position.set(0, -0.01, 0.09); g.add(cuff);
  g.add(new THREE.Mesh(roundedBoxGeo(0.074, 0.044, 0.088, 0.016), glove));
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.036, 4, 8), glove);
    f.rotation.x = Math.PI / 2 + 0.35; f.position.set(-0.024 + i * 0.016, -0.004, -0.052); g.add(f);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.03, 4, 8), glove);
  thumb.rotation.set(Math.PI / 2, 0, -0.55); thumb.position.set(-0.042, 0.008, -0.025); g.add(thumb);
  return g;
}

export function createProps(scene, camera) {
  // ---- 1. World-space close-up props
  const mk = () => { const base = new THREE.Group(), tw = new THREE.Group(); base.add(tw); base.visible = false; scene.add(base); return { base, tw }; };
  const wr = mk(); wr.tw.scale.setScalar(0.72); wr.tw.add(makeRatchetMesh());
  const can = makeSprayCanMesh(); can.visible = false; scene.add(can);
  const cl = makeClothMesh(); cl.visible = false; scene.add(cl);

  let cur = null;
  const basePos = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), back = new THREE.Vector3();
  const all = [wr.base, can, cl];

  function hide() { cur = null; for (const o of all) o.visible = false; }
  function show(kind, pos, axis, backDir, wrenchDir = null) {
    hide(); cur = kind;
    back.copy(backDir).normalize();
    right.copy(UP).cross(back); if (right.lengthSq() < 1e-6) right.set(1, 0, 0); right.normalize();
    up.copy(back).cross(right).normalize();
    basePos.copy(pos);
    if (kind === 'lokma') {
      const y = (axis || UP).clone().normalize();
      let x;
      if (wrenchDir) {
        // Explicit open-space handle direction so ratchet NEVER clips into car fenders or hood!
        x = wrenchDir.clone().addScaledVector(y, -wrenchDir.dot(y));
        if (x.lengthSq() < 0.01) x = right.clone().addScaledVector(y, -right.dot(y));
        x.normalize();
      } else {
        x = new THREE.Vector3().crossVectors(y, back);
        if (x.lengthSq() < 0.04) x = right.clone().addScaledVector(y, -right.dot(y));
        x.normalize();
        if (x.dot(right) - x.dot(up) < 0) x.negate();
      }
      const z = new THREE.Vector3().crossVectors(x, y).normalize();
      wr.base.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
      // Offset socket cleanly onto top of nut along its turn axis
      wr.base.position.copy(pos).addScaledVector(y, 0.026);
      wr.tw.rotation.y = 0; wr.base.visible = true;
    } else if (kind === 'sprey') {
      can.position.copy(pos).addScaledVector(right, 0.075).addScaledVector(back, 0.1).addScaledVector(up, 0.015);
      can.lookAt(pos); can.visible = true;
    } else if (kind === 'bez') {
      cl.position.copy(pos).addScaledVector(back, 0.04);
      cl.lookAt(pos.clone().addScaledVector(back, 1)); cl.visible = true;
    }
  }
  function setTwist(a) { if (cur === 'lokma') wr.tw.rotation.y = a; }
  function scrub(off) {
    if (cur === 'bez') cl.position.copy(basePos).addScaledVector(back, 0.04).addScaledVector(right, off);
    else if (cur === 'sprey') can.position.copy(basePos).addScaledVector(right, 0.075 + off * 0.6).addScaledVector(back, 0.1).addScaledVector(up, 0.015);
  }

  // ---- 2. First-Person Handheld Viewmodel
  const vmRoot = new THREE.Group(), vmSway = new THREE.Group();
  vmRoot.add(vmSway); vmRoot.position.set(0.24, -0.22, -0.38);
  if (camera) {
    const vmLight = new THREE.PointLight(0xfff6e8, 0.6, 1.5, 2);
    vmLight.position.set(0.1, 0.15, 0.05); camera.add(vmLight); camera.add(vmRoot);
  }
  const hand = makeMechanicHand();
  hand.position.set(0.02, -0.02, 0.05); hand.rotation.set(0.18, -0.22, 0.08); vmSway.add(hand);

  const vmTools = {};
  const addVm = (id, mesh, pos, rot, sc = 1) => {
    mesh.position.set(...pos); mesh.rotation.set(...rot); mesh.scale.setScalar(sc);
    mesh.visible = false; vmSway.add(mesh); vmTools[id] = mesh;
  };
  addVm('lokma', makeRatchetMesh(), [0.0, 0.05, -0.05], [0.25, 1.45, -0.95], 1.12);
  addVm('multimetre', makeMultimeterMesh(), [-0.01, 0.04, -0.06], [-0.2, -0.25, 0.08], 1.15);
  addVm('obd', makeObdMesh(), [-0.01, 0.04, -0.06], [-0.2, -0.22, 0.06], 1.12);
  addVm('sprey', makeSprayCanMesh(), [-0.01, 0.03, -0.05], [-0.15, 0.1, 0.12], 1.08);
  const miniPan = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.032, 18), M(0xc82b24, { roughness: 0.4 }));
  addVm('tava', miniPan, [-0.02, 0.0, -0.08], [0.25, 0.2, 0.1], 1.0);
  const miniLock = new THREE.Mesh(roundedBoxGeo(0.032, 0.085, 0.024, 0.006), M(0xe8ac24, { roughness: 0.35 }));
  addVm('kilit', miniLock, [-0.01, 0.03, -0.06], [0.15, 0.2, -0.15], 1.15);

  let equipped = null, equipT = 0, swingT = 0, bobT = 0, swayX = 0, swayY = 0;
  function equip(id) { if (id === equipped) return; equipped = id; equipT = 1.0; for (const k in vmTools) vmTools[k].visible = k === id; }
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
    swayX *= Math.pow(0.001, dt); swayY *= Math.pow(0.001, dt);
    bobT += dt * (moveSpeed > 0.08 ? 9.5 : 1.7);
    const bobAmp = moveSpeed > 0.08 ? 0.016 : 0.003;
    const eqDrop = equipT * equipT * -0.14;
    const swKick = Math.sin(swingT * Math.PI);
    vmSway.position.set(swayX + Math.cos(bobT * 0.5) * bobAmp, swayY + Math.abs(Math.sin(bobT)) * bobAmp + eqDrop + swKick * 0.025, -swKick * 0.06);
    vmSway.rotation.set(-swKick * 0.32 - equipT * 0.35 + Math.sin(tAll * 1.4) * 0.01, swayX * 1.8, -swKick * 0.14);
  }

  return { show, hide, setTwist, scrub, equip, triggerUse, setViewmodelVisible, addLookDelta, updateViewmodel, get cur() { return cur; } };
}
