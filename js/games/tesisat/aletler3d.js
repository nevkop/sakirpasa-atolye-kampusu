// Acil Servis 3D tool props: they appear ON the part being worked (no floating hand).
// wrench / bleed key turn about the part's axis, spray can points at the part, sponge scrubs it.
import * as THREE from 'three';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
const UP = new THREE.Vector3(0, 1, 0);

export function createProps(scene) {
  const chrome = M(0xc9ced4, { metalness: 0.9, roughness: 0.25 });
  const mk = () => { const base = new THREE.Group(), tw = new THREE.Group(); base.add(tw); base.visible = false; scene.add(base); return { base, tw }; };

  // open-end spanner, pivot = nut centre, lies in the plane perpendicular to the axis (local y)
  const wr = mk(); wr.tw.scale.setScalar(0.85);
  const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.0065, 8, 28, Math.PI * 1.45), chrome);
  jaw.geometry.rotateX(Math.PI / 2); jaw.geometry.rotateY(-1.275 * Math.PI); wr.tw.add(jaw);
  const shank = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.008, 0.024), chrome); shank.position.x = 0.027 + 0.085; wr.tw.add(shank);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.013, 0.03), M(0xb8322a, { roughness: 0.75 })); grip.position.x = 0.165; wr.tw.add(grip);

  // radiator bleed key
  const ky = mk();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.03, 10), chrome); shaft.position.y = 0.02; ky.tw.add(shaft);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.008, 0.017), M(0x2a2c30, { roughness: 0.6 })); wing.position.y = 0.038; ky.tw.add(wing);

  // leak-detector spray can
  const can = new THREE.Group(); can.visible = false; scene.add(can);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 18), M(0xd8402f, { roughness: 0.35, metalness: 0.3 })); can.add(body);
  const capM = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.022, 0.02, 18), M(0xf2f2f2, { roughness: 0.4 })); capM.position.y = 0.06; can.add(capM);
  const nozzle = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.014), M(0x222222)); nozzle.position.set(0, 0.07, 0.012); can.add(nozzle);

  // sponge (scrub side faces the part)
  const sp = new THREE.Group(); sp.visible = false; scene.add(sp);
  const foam = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.045, 0.026), M(0xf2c94c, { roughness: 0.95 })); foam.position.z = 0.006; sp.add(foam);
  const scrub = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.045, 0.008), M(0x2f8f4a, { roughness: 1 })); scrub.position.z = -0.012; sp.add(scrub);

  let cur = null;
  const basePos = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), back = new THREE.Vector3();
  const all = [wr.base, ky.base, can, sp];

  function hide() { cur = null; for (const o of all) o.visible = false; }
  // kind: 'anahtar' | 'key' | 'kopuk' | 'sunger'; pos = part centre; axis = turn axis; backDir = part → camera
  function show(kind, pos, axis, backDir) {
    hide(); cur = kind;
    back.copy(backDir).normalize();
    right.copy(UP).cross(back); if (right.lengthSq() < 1e-6) right.set(1, 0, 0); right.normalize();
    up.copy(back).cross(right).normalize();
    basePos.copy(pos);
    if (kind === 'anahtar' || kind === 'key') {
      const o = kind === 'anahtar' ? wr : ky;
      const y = (axis || UP).clone().normalize();
      // handle in the screen plane (perpendicular to both the turn axis and the view), pointing right/down
      let x = new THREE.Vector3().crossVectors(y, back);
      if (x.lengthSq() < 0.04) x = right.clone().addScaledVector(y, -right.dot(y));
      x.normalize();
      if (x.dot(right) - x.dot(up) < 0) x.negate();
      const z = new THREE.Vector3().crossVectors(x, y).normalize();
      o.base.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
      o.base.position.copy(pos); o.tw.rotation.y = 0; o.base.visible = true;
    } else if (kind === 'kopuk') {
      can.position.copy(pos).addScaledVector(right, 0.065).addScaledVector(back, 0.08).addScaledVector(up, 0.015);
      can.lookAt(pos); can.visible = true;
    } else if (kind === 'sunger') {
      sp.position.copy(pos).addScaledVector(back, 0.035);
      sp.lookAt(pos.clone().addScaledVector(back, 1)); sp.visible = true;
    }
  }
  function setTwist(a) { if (cur === 'anahtar') wr.tw.rotation.y = a; else if (cur === 'key') ky.tw.rotation.y = a; }
  function sponge(off) { if (cur === 'sunger') sp.position.copy(basePos).addScaledVector(back, 0.035).addScaledVector(right, off); }
  function nozzlePos() { return nozzle.getWorldPosition(new THREE.Vector3()); }
  return { show, hide, setTwist, sponge, nozzlePos, get cur() { return cur; } };
}
