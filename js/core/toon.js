// Shared material helpers. User feedback (2026-12-13): the cartoon look was too much, so the
// default is now a realistic PBR look (MeshStandardMaterial, no ink outlines). Set REALISTIC=false
// to get the old cel-shaded style back.
export const REALISTIC = true;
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
  if (REALISTIC) return new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.04, ...extra });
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
  if (t > 0 && !REALISTIC) outline(m, t);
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

// Procedural grain texture (mill scale on steel, concrete, etc.). Tinted by the material color.
const grainCache = {};
export function grainTexture(kind = 'celik', repeat = 1) {
  const key = kind + repeat;
  if (grainCache[key]) return grainCache[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, 256, 256);
  const img = g.getImageData(0, 0, 256, 256), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * (kind === 'beton' ? 60 : 26);
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  // blotches / streaks
  for (let i = 0; i < (kind === 'beton' ? 70 : 40); i++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = 6 + Math.random() * (kind === 'beton' ? 30 : 18);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const v = kind === 'beton' ? (Math.random() < 0.5 ? '90,90,90' : '235,235,235') : (Math.random() < 0.6 ? '70,75,85' : '230,230,230');
    gr.addColorStop(0, 'rgba(' + v + ',0.14)'); gr.addColorStop(1, 'rgba(' + v + ',0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  if (kind === 'celik') {
    g.globalAlpha = 0.18;
    for (let i = 0; i < 120; i++) { g.fillStyle = Math.random() < 0.5 ? '#ffffff' : '#555a66'; g.fillRect(0, Math.random() * 256, 256, 1); }
    g.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  grainCache[key] = tex;
  return tex;
}
