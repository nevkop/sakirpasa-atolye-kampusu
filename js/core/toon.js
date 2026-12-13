// Shared cel-shading helpers: 4-step toon ramp, ink outlines, canvas text textures.
import * as THREE from 'three';

export const INK = 0x0c0b14;

let ramp = null;
export function gradientMap() {
  if (ramp) return ramp;
  const data = new Uint8Array([70, 70, 70, 255, 140, 140, 140, 255, 205, 205, 205, 255, 255, 255, 255, 255]);
  ramp = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
  ramp.needsUpdate = true;
  return ramp;
}

export function toon(color, extra = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap: gradientMap(), ...extra });
}

const outlineMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });

// Inverted-hull outline: a slightly bigger black back-face copy of the mesh.
// Scaling per axis keeps the line thickness ~constant for boxes, cylinders and blobs.
export function outline(mesh, t = 0.03) {
  const g = mesh.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  const bb = g.boundingBox, size = new THREE.Vector3(), c = new THREE.Vector3();
  bb.getSize(size); bb.getCenter(c);
  const o = new THREE.Mesh(g, outlineMat);
  o.scale.set(
    size.x > 1e-4 ? (size.x + 2 * t) / size.x : 1,
    size.y > 1e-4 ? (size.y + 2 * t) / size.y : 1,
    size.z > 1e-4 ? (size.z + 2 * t) / size.z : 1,
  );
  o.position.copy(c).multiplyScalar(1).sub(c.clone().multiply(o.scale));
  o.raycast = () => {};
  o.userData.outline = true;
  mesh.add(o);
  return mesh;
}

// Mesh + toon material + outline in one call.
export function part(geo, color, { t = 0.03, cast = true, receive = true, mat } = {}) {
  const m = new THREE.Mesh(geo, mat || toon(color));
  m.castShadow = cast; m.receiveShadow = receive;
  if (t > 0) outline(m, t);
  return m;
}

export function textTexture(text, { w = 1024, h = 256, bg = '#1f1c30', fg = '#ffffff', font = 900, size = 120, stroke = '#0c0b14', border = '#0c0b14', sub = null, subColor = '#ffb423' } = {}) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  if (bg) {
    g.fillStyle = border; roundRect(g, 0, 0, w, h, h * 0.12); g.fill();
    g.fillStyle = bg; roundRect(g, h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1, h * 0.09); g.fill();
  }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  let fs = size;
  g.font = `${font} ${fs}px "Segoe UI", system-ui, sans-serif`;
  while (g.measureText(text).width > w * 0.9 && fs > 10) { fs -= 4; g.font = `${font} ${fs}px "Segoe UI", system-ui, sans-serif`; }
  const y = sub ? h * 0.4 : h / 2;
  if (stroke) { g.lineWidth = fs * 0.14; g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(text, w / 2, y); }
  g.fillStyle = fg; g.fillText(text, w / 2, y);
  if (sub) {
    let ss = size * 0.42;
    g.font = `800 ${ss}px "Segoe UI", system-ui, sans-serif`;
    while (g.measureText(sub).width > w * 0.9 && ss > 8) { ss -= 2; g.font = `800 ${ss}px "Segoe UI", system-ui, sans-serif`; }
    g.fillStyle = subColor; g.fillText(sub, w / 2, h * 0.75);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// Soft round glow sprite texture (for arc light, sparks, smoke).
let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.8)');
  gr.addColorStop(0.6, 'rgba(255,255,255,.15)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(cv);
  return glowTex;
}
