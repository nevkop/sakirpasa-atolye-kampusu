// Tesisat · Acil Servis — Photorealistic 3D Modern Turkish Apartment & Balcony.
// Built with procedural PBR textures, chamfered cabinetry/appliances, curved TubeGeometry piping,
// real recessed window & balcony door openings, dynamic collision bounds for FPS walking, and
// crisp House-Flipper-style glowing target highlights.
import * as THREE from 'three';
import { textTexture, glowTexture } from '../../core/toon.js';
import { getPBR, createSkyDome, roundedBoxGeo, pipeGeo, contactShadow } from '../../core/pbr.js';
import { sfx2 } from '../../core/audio.js';

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.58, metalness: 0.04, ...o });
const CHROME = () => M(0xe6ebf0, { metalness: 0.94, roughness: 0.12 });
const BRASS = () => M(0xd1ab4e, { metalness: 0.88, roughness: 0.24 });
const COPPER = () => M(0xc87a46, { metalness: 0.86, roughness: 0.28 });

function box(w, h, d, mat, x, y, z, parent, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
function rbox(w, h, d, r, mat, x, y, z, parent, cast = true) {
  const m = new THREE.Mesh(roundedBoxGeo(w, h, d, r), mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
function cyl(r, h, mat, x, y, z, parent, seg = 18, r2) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r2 ?? r, h, seg), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function canvasPlane(w, h, pxW, pxH) {
  const cv = document.createElement('canvas'); cv.width = pxW; cv.height = pxH;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  return { mesh, ctx: cv.getContext('2d'), tex, cv };
}

// Reference standing viewpoints (used for quick-walk / focus fallback & initial framing)
export const VIEWS = {
  oda: { pos: [0.65, 1.62, 1.35], look: [-0.7, 1.18, -1.8] },
  kombi: { pos: [-0.3, 1.56, -1.25], look: [-0.3, 1.52, -2.32] },
  'kombi-alt': { pos: [-0.26, 1.4, -1.48], look: [-0.3, 1.18, -2.35] },
  petek: { pos: [1.85, 1.15, -1.18], look: [1.82, 0.52, -2.38] },
  lavabo: { pos: [-2.18, 1.52, -1.25], look: [-2.2, 1.05, -2.32] },
  'lavabo-genis': { pos: [-2.15, 1.36, -0.78], look: [-2.2, 0.78, -2.28] },
  'lavabo-alt': { pos: [-2.18, 1.56, -0.68], look: [-2.14, 0.48, -2.35] },
  klima: { pos: [-2.15, 1.72, 0.72], look: [-3.38, 2.15, 0.45] },
  'klima-ic': { pos: [-2.35, 1.95, 0.35], look: [-3.38, 2.3, 0.3] },
  dis: { pos: [3.72, 1.25, 0.15], look: [4.48, 0.36, 0.25] },
};

export function buildScene(scene, renderer) {
  const HS = {};
  const hs = (id, ad, x, y, z, gorus) => { HS[id] = { id, ad, pos: new THREE.Vector3(x, y, z), gorus }; };
  const anim = [];
  const tween = (apply, init = 0, speed = 6) => { const t = { cur: init, target: init, apply, speed }; anim.push(t); apply(init); return t; };

  // ---- Sky outside windows & balcony
  const sky = createSkyDome({ sunDir: new THREE.Vector3(0.7, 0.55, -0.4).normalize(), radius: 55 });
  scene.add(sky.mesh);

  // ---- Shared PBR Textures & Materials
  const oakPBR = getPBR('oak', 3.5, 2.6);
  const plasterPBR = getPBR('plaster', 3, 2);
  const subwayPBR = getPBR('subway', 4.5, 1.5);
  const balcTilePBR = getPBR('balconyTile', 2.4, 3.6);
  const quartzPBR = getPBR('quartz', 2.6, 0.8);
  const steelPBR = getPBR('brushedSteel', 1.6, 1.6);
  const fabricPBR = getPBR('fabric', 4, 4);
  const rugPBR = getPBR('rug', 1, 1);

  const wallMat = M(0xf0ebe2, { map: plasterPBR.map, bumpMap: plasterPBR.bumpMap, bumpScale: 0.008, roughness: 0.88 });
  const accentWallMat = M(0xdce2e4, { map: plasterPBR.map, bumpMap: plasterPBR.bumpMap, bumpScale: 0.008, roughness: 0.86 });
  const trimMat = M(0xfaf8f5, { roughness: 0.38 });
  const woodWalnut = M(0x5e3f27, { map: oakPBR.map, bumpMap: oakPBR.bumpMap, bumpScale: 0.006, roughness: 0.42 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff2ff, roughness: 0.06, metalness: 0.05, transmission: 0.84, transparent: true, opacity: 0.32, ior: 1.5,
  });

  // ------------------------------------------------------------ 1. APARTMENT ARCHITECTURE
  const room = new THREE.Group(); scene.add(room);

  // Satin oak hardwood floor
  const floorMat = M(0xffffff, {
    map: oakPBR.map, bumpMap: oakPBR.bumpMap, bumpScale: 0.012,
    roughnessMap: oakPBR.roughnessMap, roughness: 0.62, metalness: 0.02,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 5.2), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0.05); floor.receiveShadow = true; room.add(floor);

  // Smooth matte ceiling + recessed LED downlights + crown molding
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 5.2), M(0xf6f3ee, { roughness: 0.94 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 2.75, 0.05); room.add(ceil);

  // Back wall (z = -2.55) WITH REAL WINDOW OPENING at x∈[1.05, 2.55], y∈[1.02, 2.24]
  box(4.55, 2.75, 0.14, wallMat, -1.225, 1.375, -2.57, room, false);  // left of window
  box(0.95, 2.75, 0.14, wallMat, 3.025, 1.375, -2.57, room, false);   // right of window
  box(1.5, 1.02, 0.14, wallMat, 1.8, 0.51, -2.57, room, false);       // below window
  box(1.5, 0.51, 0.14, wallMat, 1.8, 2.495, -2.57, room, false);      // above window

  // Left wall (x = -3.55, accent cool sage-grey plaster behind AC)
  box(0.14, 2.75, 5.2, accentWallMat, -3.57, 1.375, 0.05, room, false);
  // Front wall behind player (z = 2.65) so turning around 360° feels like a real closed apartment!
  box(7.2, 2.75, 0.14, wallMat, 0, 1.375, 2.67, room, false);
  // Apartment entrance door on front-left wall (z = 2.59)
  const entryDoor = rbox(0.96, 2.08, 0.05, 0.012, M(0x4b382a, { map: oakPBR.map, roughness: 0.55 }), -2.35, 1.04, 2.58, room, false);
  box(1.06, 2.14, 0.04, trimMat, -2.35, 1.07, 2.595, room, false);
  cyl(0.015, 0.12, CHROME(), -1.96, 1.02, 2.53, room, 12).rotation.z = Math.PI / 2;

  // Right wall (x = 3.55) WITH REAL BALCONY SLIDING DOOR OPENING at z∈[-0.55, 0.85], y∈[0, 2.16]
  box(0.14, 2.75, 2.0, wallMat, 3.57, 1.375, -1.55, room, false);
  box(0.14, 2.75, 1.8, wallMat, 3.57, 1.375, 1.75, room, false);
  box(0.14, 0.59, 1.4, wallMat, 3.57, 2.455, 0.15, room, false);

  // PVC Balcony Door Frame + Half-open sliding glass leaf
  const pvcMat = M(0xf4f5f6, { roughness: 0.28, metalness: 0.05 });
  box(0.16, 2.18, 0.07, pvcMat, 3.56, 1.09, -0.58, room);
  box(0.16, 2.18, 0.07, pvcMat, 3.56, 1.09, 0.88, room);
  box(0.16, 0.07, 1.52, pvcMat, 3.56, 2.18, 0.15, room);
  box(0.18, 0.04, 1.52, M(0x9ca3ab, { metalness: 0.6, roughness: 0.4 }), 3.56, 0.02, 0.15, room, false); // aluminum threshold
  // Sliding glass door pushed back on track (z = -1.15)
  const slideFrame = new THREE.Group(); slideFrame.position.set(3.47, 1.09, -1.12); room.add(slideFrame);
  box(0.04, 2.1, 0.06, pvcMat, 0, 0, -0.64, slideFrame); box(0.04, 2.1, 0.06, pvcMat, 0, 0, 0.64, slideFrame);
  box(0.04, 0.06, 1.34, pvcMat, 0, 1.02, 0, slideFrame); box(0.04, 0.06, 1.34, pvcMat, 0, -1.02, 0, slideFrame);
  box(0.015, 1.98, 1.22, glassMat, 0, 0, 0, slideFrame, false);

  // Baseboards (süpürgelik) & Ceiling Crown Molding (kartonpiyer)
  box(7.0, 0.09, 0.025, trimMat, 0, 0.045, -2.49, room, false);
  box(0.025, 0.09, 5.2, trimMat, -3.49, 0.045, 0.05, room, false);
  box(7.0, 0.09, 0.025, trimMat, 0, 0.045, 2.59, room, false);
  box(0.025, 0.09, 2.0, trimMat, 3.49, 0.045, -1.55, room, false);
  box(0.025, 0.09, 1.8, trimMat, 3.49, 0.045, 1.75, room, false);
  // ceiling cornice
  box(7.0, 0.07, 0.07, trimMat, 0, 2.71, -2.48, room, false);
  box(0.07, 0.07, 5.2, trimMat, -3.48, 2.71, 0.05, room, false);
  box(7.0, 0.07, 0.07, trimMat, 0, 2.71, 2.58, room, false);
  box(0.07, 0.07, 5.2, trimMat, 3.48, 2.71, 0.05, room, false);

  // Real recessed window with marble sill, double PVC casement & pleated curtains
  const win = new THREE.Group(); room.add(win);
  box(1.54, 0.06, 0.12, pvcMat, 1.8, 1.05, -2.53, win);
  box(1.54, 0.06, 0.12, pvcMat, 1.8, 2.21, -2.53, win);
  box(0.06, 1.22, 0.12, pvcMat, 1.06, 1.63, -2.53, win);
  box(0.06, 1.22, 0.12, pvcMat, 2.54, 1.63, -2.53, win);
  box(0.05, 1.18, 0.09, pvcMat, 1.8, 1.63, -2.52, win); // central mullion
  box(1.42, 1.1, 0.015, glassMat, 1.8, 1.63, -2.53, win, false);
  // marble windowsill
  rbox(1.72, 0.04, 0.24, 0.008, M(0xf0eee9, { roughness: 0.22 }), 1.8, 1.01, -2.44, win);
  // brushed chrome curtain rod + windowsill-length pleated linen drapes (kept cleanly above & outside the radiator bleed valve!)
  cyl(0.012, 2.38, CHROME(), 1.8, 2.42, -2.38, win, 12).rotation.z = Math.PI / 2;
  const curtMat = M(0x6e857b, { map: fabricPBR.map, bumpMap: fabricPBR.bumpMap, bumpScale: 0.01, roughness: 0.92, side: THREE.DoubleSide });
  for (const cx of [0.78, 2.82]) {
    const cg = new THREE.PlaneGeometry(0.32, 1.38, 10, 4);
    const pa = cg.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 42) * 0.03);
    cg.computeVertexNormals();
    const cm = new THREE.Mesh(cg, curtMat); cm.position.set(cx, 1.72, -2.38); cm.castShadow = true; win.add(cm);
  }

  // Live ticking modern wall clock between boiler and window
  const wallClock = new THREE.Group(); wallClock.position.set(0.45, 2.02, -2.49); room.add(wallClock);
  cyl(0.145, 0.025, M(0x282c32, { metalness: 0.5, roughness: 0.35 }), 0, 0, 0, wallClock, 28).rotation.x = Math.PI / 2;
  cyl(0.132, 0.028, M(0xf8f7f3, { roughness: 0.25 }), 0, 0, 0.002, wallClock, 28).rotation.x = Math.PI / 2;
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    const tk = box(0.006, h % 3 === 0 ? 0.022 : 0.012, 0.004, M(0x222), Math.sin(a) * 0.11, Math.cos(a) * 0.11, 0.017, wallClock, false);
    tk.rotation.z = -a;
  }
  const clkHour = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.068, 0.004), M(0x1b1e24)); clkHour.geometry.translate(0, 0.028, 0); clkHour.position.z = 0.019; wallClock.add(clkHour);
  const clkMin = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.095, 0.004), M(0x1b1e24)); clkMin.geometry.translate(0, 0.04, 0); clkMin.position.z = 0.021; wallClock.add(clkMin);
  const clkSec = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.105, 0.004), M(0xd6362b)); clkSec.geometry.translate(0, 0.044, 0); clkSec.position.z = 0.023; wallClock.add(clkSec);
  // Wall light switch beside entrance door
  rbox(0.085, 0.085, 0.014, 0.004, M(0xf8f8f6, { roughness: 0.3 }), -1.68, 1.18, 2.59, room, false);
  rbox(0.046, 0.052, 0.018, 0.003, M(0xefefef, { roughness: 0.35 }), -1.68, 1.18, 2.586, room, false);

  // Modern pendant chandelier + 4 recessed ceiling LED downlights
  cyl(0.006, 0.32, M(0x222222), 0, 2.59, 0.2, room, 8);
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.34, 0.22, 28, 1, true),
    M(0xf3ece0, { roughness: 0.7, side: THREE.DoubleSide, emissive: 0xffe4b3, emissiveIntensity: 0.35 })
  );
  shade.position.set(0, 2.38, 0.2); room.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff5db }));
  bulb.position.set(0, 2.35, 0.2); room.add(bulb);
  for (const [lx, lz] of [[-2.1, -1.6], [1.6, -1.5], [-1.8, 1.4], [1.6, 1.4]]) {
    cyl(0.065, 0.01, M(0xdce0e5, { metalness: 0.7, roughness: 0.3 }), lx, 2.745, lz, room, 16);
    cyl(0.048, 0.012, new THREE.MeshBasicMaterial({ color: 0xfff6e5 }), lx, 2.742, lz, room, 16);
  }

  // ------------------------------------------------------------ 2. LIVING ROOM FURNISHINGS
  // Sculpted modern 3-seat fabric sofa with oak legs & throw cushions
  const sofa = new THREE.Group(); sofa.position.set(0.55, 0, 1.98); room.add(sofa);
  const sofaAO = contactShadow(2.45, 1.25, 0.42); sofaAO.position.y = 0.004; sofa.add(sofaAO);
  const sofaMat = M(0x41526b, { map: fabricPBR.map, bumpMap: fabricPBR.bumpMap, bumpScale: 0.012, roughness: 0.9 });
  const cushionMat = M(0x4d607c, { map: fabricPBR.map, bumpMap: fabricPBR.bumpMap, bumpScale: 0.012, roughness: 0.88 });
  // oak legs
  for (const [lx, lz] of [[-0.95, -0.34], [0.95, -0.34], [-0.95, 0.34], [0.95, 0.34]]) {
    cyl(0.022, 0.14, woodWalnut, lx, 0.07, lz, sofa, 10, 0.032);
  }
  rbox(2.12, 0.18, 0.86, 0.04, sofaMat, 0, 0.22, 0, sofa);         // base frame
  rbox(2.12, 0.54, 0.22, 0.06, sofaMat, 0, 0.52, 0.33, sofa);      // backrest
  rbox(0.22, 0.44, 0.86, 0.06, sofaMat, -0.96, 0.44, 0, sofa);     // left armrest
  rbox(0.22, 0.44, 0.86, 0.06, sofaMat, 0.96, 0.44, 0, sofa);      // right armrest
  // 3 plump seat cushions + 3 back cushions
  for (let i = -1; i <= 1; i++) {
    rbox(0.56, 0.15, 0.66, 0.055, cushionMat, i * 0.58, 0.37, -0.05, sofa);
    rbox(0.54, 0.38, 0.16, 0.055, cushionMat, i * 0.58, 0.62, 0.19, sofa);
  }
  // accent mustard & terracotta throw pillows
  const p1 = rbox(0.32, 0.3, 0.12, 0.05, M(0xd8a33a, { map: fabricPBR.map, roughness: 0.9 }), -0.72, 0.57, 0.08, sofa);
  p1.rotation.set(-0.22, 0.35, 0.15);
  const p2 = rbox(0.3, 0.28, 0.11, 0.05, M(0xb85842, { map: fabricPBR.map, roughness: 0.9 }), 0.72, 0.56, 0.08, sofa);
  p2.rotation.set(-0.2, -0.3, -0.12);

  // Woven geometric area rug
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.012, 1.5),
    M(0xffffff, { map: rugPBR.map, bumpMap: rugPBR.bumpMap, bumpScale: 0.015, roughness: 0.95 })
  );
  rug.position.set(0.55, 0.006, 0.78); rug.receiveShadow = true; room.add(rug);

  // Walnut coffee table + Turkish tea glass (tucked cleanly toward sofa so central walkway is wide open!)
  const tbl = new THREE.Group(); tbl.position.set(0.55, 0, 1.06); room.add(tbl);
  const tblAO = contactShadow(1.2, 0.75, 0.32); tblAO.position.y = 0.014; tbl.add(tblAO);
  rbox(1.06, 0.045, 0.58, 0.016, woodWalnut, 0, 0.41, 0, tbl);
  for (const [lx, lz] of [[-0.45, -0.22], [0.45, -0.22], [-0.45, 0.22], [0.45, 0.22]]) {
    cyl(0.018, 0.4, M(0x282b30, { metalness: 0.6, roughness: 0.35 }), lx, 0.2, lz, tbl, 12);
  }
  // magazine / book
  rbox(0.24, 0.024, 0.18, 0.004, M(0x294466, { roughness: 0.5 }), -0.22, 0.445, 0.04, tbl);
  // saucer + Turkish tea glass
  cyl(0.055, 0.008, M(0xf5f5f3, { roughness: 0.15 }), 0.22, 0.436, -0.06, tbl, 20);
  const teaPts = [new THREE.Vector2(0.016, 0), new THREE.Vector2(0.025, 0.025), new THREE.Vector2(0.017, 0.052), new THREE.Vector2(0.026, 0.088)];
  const teaGlass = new THREE.Mesh(new THREE.LatheGeometry(teaPts, 20), M(0x8a240e, { roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85 }));
  teaGlass.position.set(0.22, 0.44, -0.06); tbl.add(teaGlass);

  // Wall-mounted framed artwork above sofa & left wall
  const makeArt = (x, y, z, ry, palette) => {
    const fg = new THREE.Group(); fg.position.set(x, y, z); fg.rotation.y = ry; room.add(fg);
    rbox(0.76, 0.56, 0.03, 0.006, M(0x2a2520, { roughness: 0.5 }), 0, 0, 0, fg);
    const cv = canvasPlane(0.68, 0.48, 256, 180);
    const g = cv.ctx;
    const gr = g.createLinearGradient(0, 0, 256, 180);
    gr.addColorStop(0, palette[0]); gr.addColorStop(1, palette[1]);
    g.fillStyle = gr; g.fillRect(0, 0, 256, 180);
    g.fillStyle = palette[2]; g.beginPath(); g.arc(170, 62, 34, 0, Math.PI * 2); g.fill();
    g.fillStyle = palette[3]; g.beginPath(); g.moveTo(0, 180); g.lineTo(90, 96); g.lineTo(175, 145); g.lineTo(256, 102); g.lineTo(256, 180); g.fill();
    cv.tex.needsUpdate = true;
    cv.mesh.position.z = 0.018; fg.add(cv.mesh);
  };
  makeArt(0.55, 1.65, 2.58, Math.PI, ['#dce6ee', '#f2d9bf', '#e2884b', '#3d5469']);

  // Potted indoor ficus plant in ceramic planter (right corner by radiator/window)
  const plant = new THREE.Group(); plant.position.set(3.15, 0, -2.15); room.add(plant);
  const plAO = contactShadow(0.5, 0.5, 0.35); plAO.position.y = 0.005; plant.add(plAO);
  cyl(0.16, 0.32, M(0xe6dfd6, { roughness: 0.32 }), 0, 0.16, 0, plant, 20, 0.12);
  cyl(0.14, 0.02, M(0x3a2b1e, { roughness: 0.95 }), 0, 0.31, 0, plant, 16);
  cyl(0.018, 0.45, M(0x5a402c, { roughness: 0.9 }), 0, 0.52, 0, plant, 8);
  const leafMat = M(0x2f6834, { roughness: 0.55, side: THREE.DoubleSide });
  for (let i = 0; i < 14; i++) {
    const a = i * 2.399, r = 0.08 + (i % 3) * 0.06, yy = 0.42 + (i / 14) * 0.42;
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), leafMat);
    lf.scale.set(0.65, 1.3, 0.12);
    lf.position.set(Math.cos(a) * r, yy, Math.sin(a) * r);
    lf.rotation.set(0.55, -a, 0.35); lf.castShadow = true; plant.add(lf);
  }

  // ------------------------------------------------------------ 3. MODERN KITCHEN + HOLLOW SINK + PLUMBING
  const counter = new THREE.Group(); room.add(counter);

  // Glossy subway-tile kitchen backsplash + warm under-cabinet LED glow strip
  const tiles = new THREE.Mesh(
    new THREE.PlaneGeometry(2.55, 0.72),
    M(0xffffff, {
      map: subwayPBR.map, bumpMap: subwayPBR.bumpMap, bumpScale: 0.014,
      roughnessMap: subwayPBR.roughnessMap, roughness: 0.65,
    })
  );
  tiles.position.set(-2.2, 1.26, -2.492); tiles.receiveShadow = true; room.add(tiles);
  // under-cabinet warm LED bar
  box(1.5, 0.016, 0.03, new THREE.MeshBasicMaterial({ color: 0xfff3d4 }), -2.65, 1.835, -2.35, room, false);
  const kitchenLight = new THREE.PointLight(0xffe8c2, 0.75, 2.6, 1.8);
  kitchenLight.position.set(-2.2, 1.72, -2.18); room.add(kitchenLight);

  // Modern brushed-steel refrigerator (left corner)
  const fridge = new THREE.Group(); fridge.position.set(-3.16, 0, -1.42); room.add(fridge);
  const frMat = M(0xd6dce2, { map: steelPBR.map, bumpMap: steelPBR.bumpMap, bumpScale: 0.005, roughnessMap: steelPBR.roughnessMap, metalness: 0.75, roughness: 0.34 });
  rbox(0.64, 1.86, 0.64, 0.025, frMat, 0, 0.93, 0, fridge);
  box(0.65, 0.012, 0.02, M(0x24272c), 0, 0.68, 0.32, fridge); // freezer seam
  cyl(0.01, 0.44, CHROME(), 0.25, 1.22, 0.35, fridge, 12);    // fridge handle
  cyl(0.01, 0.28, CHROME(), 0.25, 0.46, 0.35, fridge, 12);    // freezer handle

  // Upper shaker kitchen cabinets
  const cabMat = M(0xe3d8c6, { roughness: 0.48 });
  const cabDark = M(0x3a3530, { roughness: 0.7 });
  rbox(1.56, 0.66, 0.36, 0.012, cabMat, -2.65, 2.18, -2.32, room);
  for (const dx of [-3.04, -2.26]) {
    rbox(0.74, 0.62, 0.02, 0.006, M(0xede4d5, { roughness: 0.44 }), dx, 2.18, -2.13, room);
    cyl(0.006, 0.14, CHROME(), dx + (dx < -2.6 ? 0.3 : -0.3), 1.98, -2.1, room, 10);
  }

  // Lower cabinets flanking open under-sink cabinet
  rbox(0.82, 0.86, 0.6, 0.012, cabMat, -3.02, 0.43, -2.2, counter);
  rbox(0.82, 0.86, 0.6, 0.012, cabMat, -1.38, 0.43, -2.2, counter);
  // Shaker drawer fronts + handles
  for (const cx of [-3.02, -1.38]) {
    rbox(0.76, 0.2, 0.022, 0.006, M(0xede4d5, { roughness: 0.44 }), cx, 0.72, -1.89, counter);
    rbox(0.76, 0.56, 0.022, 0.006, M(0xede4d5, { roughness: 0.44 }), cx, 0.31, -1.89, counter);
    cyl(0.006, 0.16, CHROME(), cx, 0.72, -1.86, counter, 10).rotation.z = Math.PI / 2;
    cyl(0.006, 0.16, CHROME(), cx, 0.52, -1.86, counter, 10).rotation.z = Math.PI / 2;
  }
  // Under-sink open cabinet carcass + hinged open doors + soft cabinet inspection light
  box(0.82, 0.04, 0.6, cabDark, -2.2, 0.02, -2.2, counter);
  box(0.82, 0.86, 0.025, M(0x9a8c78, { roughness: 0.8 }), -2.2, 0.43, -2.48, counter);
  const cabLight = new THREE.PointLight(0xfff4e4, 0.7, 1.4, 1.8);
  cabLight.position.set(-2.2, 0.68, -2.02); counter.add(cabLight);
  const doorL = rbox(0.4, 0.8, 0.022, 0.006, M(0xede4d5, { roughness: 0.44 }), -2.76, 0.44, -1.72, counter); doorL.rotation.y = -1.25;
  const doorR = rbox(0.4, 0.8, 0.022, 0.006, M(0xede4d5, { roughness: 0.44 }), -1.64, 0.44, -1.72, counter); doorR.rotation.y = 1.25;

  // Dark honed granite/quartz countertop WITH REAL CUTOUT FOR HOLLOW SINK BASIN!
  const topMat = M(0xffffff, { map: quartzPBR.map, roughnessMap: quartzPBR.roughnessMap, roughness: 0.34, metalness: 0.08 });
  // Countertop built around the sink opening x∈[-2.48, -1.92], z∈[-2.39, -2.01]
  rbox(0.99, 0.042, 0.64, 0.008, topMat, -2.975, 0.88, -2.2, counter);  // left slab
  rbox(0.99, 0.042, 0.64, 0.008, topMat, -1.425, 0.88, -2.2, counter);  // right slab
  rbox(0.58, 0.042, 0.13, 0.006, topMat, -2.2, 0.88, -2.455, counter);  // back strip (faucet deck)
  rbox(0.58, 0.042, 0.13, 0.006, topMat, -2.2, 0.88, -1.945, counter);  // front strip

  // TRUE HOLLOW BRUSHED STAINLESS STEEL SINK BASIN!
  const sinkMat = M(0xd8dde4, { map: steelPBR.map, bumpMap: steelPBR.bumpMap, bumpScale: 0.004, metalness: 0.88, roughness: 0.24 });
  // Top rim flanges
  box(0.62, 0.008, 0.035, sinkMat, -2.2, 0.903, -2.395, counter);
  box(0.62, 0.008, 0.035, sinkMat, -2.2, 0.903, -2.005, counter);
  box(0.035, 0.008, 0.42, sinkMat, -2.495, 0.903, -2.2, counter);
  box(0.035, 0.008, 0.42, sinkMat, -1.905, 0.903, -2.2, counter);
  // 4 recessed basin inner walls + basin floor (hollow inside!)
  box(0.56, 0.19, 0.012, sinkMat, -2.2, 0.805, -2.38, counter);   // back wall
  box(0.56, 0.19, 0.012, sinkMat, -2.2, 0.805, -2.02, counter);   // front wall
  box(0.012, 0.19, 0.36, sinkMat, -2.48, 0.805, -2.2, counter);   // left wall
  box(0.012, 0.19, 0.36, sinkMat, -1.92, 0.805, -2.2, counter);   // right wall
  box(0.56, 0.012, 0.36, sinkMat, -2.2, 0.712, -2.2, counter);    // basin floor
  // Drain strainer basket + chrome flange
  const drainRing = cyl(0.044, 0.007, CHROME(), -2.2, 0.72, -2.2, counter, 24);
  cyl(0.032, 0.008, M(0x1f2226, { metalness: 0.7, roughness: 0.5 }), -2.2, 0.721, -2.2, counter, 18);
  // Standing murky water plane inside the hollow basin (for clogged siphon call)
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 0.34),
    new THREE.MeshPhysicalMaterial({ color: 0x5c7d73, roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.78 })
  );
  water.rotation.x = -Math.PI / 2; water.position.set(-2.2, 0.855, -2.2); counter.add(water);

  // Countertop props (electric kettle + dish drying rack)
  const kettle = new THREE.Group(); kettle.position.set(-2.95, 0.902, -2.22); counter.add(kettle);
  cyl(0.072, 0.018, M(0x202226), 0, 0.009, 0, kettle, 20);
  cyl(0.058, 0.18, M(0xd6dce2, { metalness: 0.85, roughness: 0.2 }), 0, 0.105, 0, kettle, 22, 0.072);
  cyl(0.056, 0.015, M(0x202226), 0, 0.2, 0, kettle, 20);
  rbox(0.34, 0.02, 0.26, 0.006, M(0x2d3036, { roughness: 0.5 }), -1.42, 0.912, -2.22, counter);
  for (let i = 0; i < 4; i++) cyl(0.095, 0.01, M(0xf5f5f2, { roughness: 0.18 }), -1.52 + i * 0.065, 1.01, -2.22, counter, 18).rotation.z = Math.PI / 2 - 0.15;

  // SCULPTED CHROME MIXER FAUCET (Cartridge & lever cleanly on TOP, gooseneck spout exits cleanly to front-side so close-up view of cartridge & wrench is 100% unobstructed!)
  const fauc = new THREE.Group(); fauc.position.set(-2.2, 0.902, -2.44); counter.add(fauc);
  cyl(0.03, 0.016, CHROME(), 0, 0.008, 0, fauc, 24);
  cyl(0.022, 0.16, CHROME(), 0, 0.09, 0, fauc, 24);
  // Gooseneck spout exits at mid-body height (y=0.11) curving forward & down cleanly AWAY from the top cartridge!
  const spoutMesh = new THREE.Mesh(
    pipeGeo([[0, 0.11, 0.015], [0, 0.16, 0.075], [0, 0.185, 0.155], [0, 0.15, 0.215], [0, 0.115, 0.22]], 0.0105, 24, 16),
    CHROME()
  );
  spoutMesh.castShadow = true; fauc.add(spoutMesh);
  cyl(0.013, 0.018, CHROME(), 0, 0.108, 0.22, fauc, 18); // aerator tip
  // Brass ceramic cartridge sitting proudly at the top of the mixer body (y = 0.195)
  const cartMat = BRASS();
  const cartridge = new THREE.Group(); cartridge.position.set(0, 0.195, 0); fauc.add(cartridge);
  cyl(0.019, 0.044, cartMat, 0, 0, 0, cartridge, 20);
  cyl(0.021, 0.006, M(0x1f6fd6, { roughness: 0.4 }), 0, -0.015, 0, cartridge, 18); // blue O-ring seal
  cyl(0.007, 0.022, M(0xf4f4f4, { roughness: 0.3 }), 0, 0.032, 0, cartridge, 12);   // ceramic stem
  // Removable chrome lever handle
  const lever = new THREE.Group(); lever.position.set(0, 0.195, 0); fauc.add(lever);
  cyl(0.024, 0.042, CHROME(), 0, 0.016, 0, lever, 22);
  const lv = rbox(0.016, 0.012, 0.095, 0.004, CHROME(), 0, 0.04, 0.045, lever); lv.rotation.x = -0.18;
  box(0.008, 0.004, 0.004, M(0xd63a2f), -0.006, 0.025, 0.024, lever, false);
  box(0.008, 0.004, 0.004, M(0x2f6fd6), 0.006, 0.025, 0.024, lever, false);

  hs('l-kol', 'Batarya kolu', -2.2, 1.13, -2.42, 'lavabo-genis');
  hs('l-kartus', 'Kartuş', -2.2, 1.10, -2.44, 'lavabo');
  hs('l-batarya', 'Batarya', -2.2, 1.08, -2.26, 'lavabo');
  hs('l-gider', 'Lavabo gideri', -2.2, 0.74, -2.2, 'lavabo');

  // Under-sink angle valves (ara musluklar) + curved braided stainless flex hoses!
  const valves = [], valveParts = [], flexMeshes = [];
  const hoseMat = M(0xc8cfd8, { map: steelPBR.map, metalness: 0.78, roughness: 0.32 });
  // Prominent brass/chrome 3/8" hex union nut + red hot-water sleeve on hot flex hose (easy to see & click!)
  const hotFlexNut = new THREE.Group(); hotFlexNut.position.set(-2.03, 0.49, -2.38); counter.add(hotFlexNut);
  cyl(0.022, 0.032, BRASS(), 0, 0, 0, hotFlexNut, 6);
  cyl(0.015, 0.042, M(0xd6362b, { roughness: 0.4 }), 0, 0.036, 0, hotFlexNut, 14);
  for (const dx of [-0.17, 0.17]) {
    const g = new THREE.Group(); g.position.set(-2.2 + dx, 0.42, -2.44); counter.add(g);
    const esc = cyl(0.028, 0.012, CHROME(), 0, 0, 0.006, g, 18); esc.rotation.x = Math.PI / 2;
    const vb1 = cyl(0.015, 0.068, CHROME(), 0, 0, 0.038, g, 14); vb1.rotation.x = Math.PI / 2;
    const vb2 = cyl(0.017, 0.052, CHROME(), 0, 0.03, 0.058, g, 14);
    const handle = new THREE.Group(); handle.position.set(0, 0, 0.078); g.add(handle);
    rbox(0.066, 0.018, 0.014, 0.005, M(dx < 0 ? 0x2668d4 : 0xd6362b, { roughness: 0.35 }), 0, 0, 0, handle);
    const hose = new THREE.Mesh(
      pipeGeo([[0, 0.055, 0.06], [dx * 0.2, 0.22, 0.11], [-dx * 0.3, 0.36, 0.06], [-dx * 0.78, 0.48, 0.02]], 0.0105, 22, 12),
      hoseMat
    );
    g.add(hose);
    if (dx > 0) flexMeshes.push(hose, hotFlexNut);
    valves.push(handle); valveParts.push(vb1, vb2, handle);
  }
  const cabPuddle = new THREE.Mesh(
    new THREE.CircleGeometry(0.18, 22),
    new THREE.MeshPhysicalMaterial({ color: 0x7aa4bc, roughness: 0.05, metalness: 0.08, transparent: true, opacity: 0.62 })
  );
  cabPuddle.rotation.x = -Math.PI / 2; cabPuddle.position.set(-2.05, 0.044, -2.32); counter.add(cabPuddle);
  cabPuddle.visible = false;
  hs('l-aramusluk', 'Ara musluklar', -2.2, 0.42, -2.36, 'lavabo-alt');
  hs('l-flex', 'Sıcak su flex hortumu', -2.03, 0.56, -2.35, 'lavabo-alt');

  // Sculpted bottle-trap siphon (LatheGeometry) + ribbed nut + wall drain collar
  const sifon = new THREE.Group(); sifon.position.set(-2.2, 0.49, -2.2); counter.add(sifon);
  const pvcWhite = M(0xf0f1f0, { roughness: 0.42 });
  cyl(0.019, 0.22, pvcWhite, 0, 0.125, 0, sifon, 20);
  const bottle = new THREE.Group(); sifon.add(bottle);
  const bPts = [
    new THREE.Vector2(0.001, -0.13), new THREE.Vector2(0.044, -0.125),
    new THREE.Vector2(0.048, -0.1), new THREE.Vector2(0.048, 0.02), new THREE.Vector2(0.036, 0.035),
  ];
  const bMesh = new THREE.Mesh(new THREE.LatheGeometry(bPts, 24), pvcWhite);
  bMesh.castShadow = true; bMesh.receiveShadow = true; bottle.add(bMesh);
  const gunk = cyl(0.039, 0.085, M(0x4a3820, { roughness: 0.96 }), 0, -0.05, 0, bottle, 18);
  // ribbed union nut
  const nut = cyl(0.05, 0.034, M(0xe0e2e4, { roughness: 0.38 }), 0, 0.042, 0, sifon, 12);
  const outPipe = new THREE.Mesh(pipeGeo([[0, 0.005, -0.04], [0, 0.005, -0.16], [0, 0.005, -0.27]], 0.018, 12, 16), pvcWhite);
  sifon.add(outPipe);
  cyl(0.032, 0.014, M(0xdedede), 0, 0.005, -0.275, sifon, 18).rotation.x = Math.PI / 2;
  hs('l-sifon', 'Sifon', -2.2, 0.47, -2.18, 'lavabo-alt');

  // Blue utility bucket under siphon (appears when Kova equipped)
  const bucket = new THREE.Group(); bucket.position.set(-2.2, 0.04, -2.12); counter.add(bucket);
  cyl(0.135, 0.22, M(0x2379c8, { roughness: 0.35 }), 0, 0.11, 0, bucket, 24, 0.105);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.008, 8, 24), M(0x1b60a0, { roughness: 0.35 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.22; bucket.add(rim);
  bucket.visible = false;

  // ------------------------------------------------------------ 4. CONDENSING BOILER (KOMBİ)
  const kombi = new THREE.Group(); kombi.position.set(-0.3, 1.66, -2.33); room.add(kombi);
  const kWhite = M(0xf8f8f6, { roughness: 0.24, metalness: 0.06 });
  rbox(0.44, 0.72, 0.31, 0.025, kWhite, 0, 0, 0, kombi);
  // concentric coaxial flue pipe curving cleanly out through the back wall!
  const flue = new THREE.Mesh(pipeGeo([[0, 0.35, -0.02], [0, 0.56, -0.02], [0, 0.62, -0.08], [0, 0.62, -0.2]], 0.052, 20, 18), M(0xefefef, { roughness: 0.35 }));
  flue.castShadow = true; kombi.add(flue);
  cyl(0.068, 0.02, M(0x2a2d33), 0, 0.62, -0.17, kombi, 20).rotation.x = Math.PI / 2;
  // brand strip + dark glass control panel
  const kStrip = rbox(0.425, 0.13, 0.014, 0.006, M(0x1a1d22, { roughness: 0.16, metalness: 0.25 }), 0, -0.24, 0.153, kombi);
  const disp = canvasPlane(0.165, 0.068, 320, 132);
  disp.mesh.position.set(0.02, -0.24, 0.162); kombi.add(disp.mesh);
  // physical red reset button + bezel
  cyl(0.015, 0.006, CHROME(), -0.145, -0.24, 0.158, kombi, 18).rotation.x = Math.PI / 2;
  const resetBtn = cyl(0.011, 0.012, M(0xd9352c, { roughness: 0.28 }), -0.145, -0.24, 0.162, kombi, 18); resetBtn.rotation.x = Math.PI / 2;
  // temperature rotary knobs (decorative)
  for (const kx of [-0.095, -0.06]) {
    cyl(0.011, 0.01, M(0x3a3f48, { metalness: 0.5, roughness: 0.35 }), kx, -0.24, 0.16, kombi, 16).rotation.x = Math.PI / 2;
  }

  // Recessed 3D Analog Manometer (live needle!)
  const dial = canvasPlane(0.072, 0.072, 220, 220);
  dial.mesh.position.set(0.15, -0.24, 0.162); kombi.add(dial.mesh);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.005, 10, 32), CHROME());
  bezel.position.set(0.15, -0.24, 0.163); kombi.add(bezel);
  {
    const g = dial.ctx; g.fillStyle = '#f8f7f2'; g.beginPath(); g.arc(110, 110, 106, 0, Math.PI * 2); g.fill();
    g.lineWidth = 6; g.strokeStyle = '#2a2d33'; g.stroke();
    const ang = b => (-225 + (b / 4) * 270) * Math.PI / 180;
    const arc = (a, b, col) => { g.strokeStyle = col; g.lineWidth = 16; g.beginPath(); g.arc(110, 110, 82, ang(a), ang(b)); g.stroke(); };
    arc(0, 1, '#e6a032'); arc(1, 2, '#34b56a'); arc(2.5, 4, '#d93832');
    g.fillStyle = '#1b1d22'; g.font = 'bold 26px system-ui'; g.textAlign = 'center';
    for (let b = 0; b <= 4; b++) { const a = ang(b); g.fillText(String(b), 110 + Math.cos(a) * 56, 118 + Math.sin(a) * 56); }
    g.font = '700 20px system-ui'; g.fillText('bar', 110, 168); dial.tex.needsUpdate = true;
  }
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.029, 0.002), M(0xd62020));
  needle.geometry.translate(0, 0.012, 0);
  needle.position.set(0.15, -0.24, 0.165); kombi.add(needle);

  // Bottom copper manifold piping sweeping into back wall
  const pipeM = COPPER();
  const pipeX = [-0.15, -0.075, 0, 0.075, 0.15];
  for (const x of pipeX) {
    const pm = new THREE.Mesh(pipeGeo([[x, -0.36, 0], [x, -0.74, 0], [x, -0.78, -0.05], [x, -0.78, -0.17]], 0.0105, 16, 12), pipeM);
    pm.castShadow = true; kombi.add(pm);
    cyl(0.018, 0.008, CHROME(), x, -0.78, -0.165, kombi, 14).rotation.x = Math.PI / 2;
  }
  // Yellow gas ball valve (middle pipe)
  const gasValve = new THREE.Group(); gasValve.position.set(0, -0.5, 0.015); kombi.add(gasValve);
  cyl(0.018, 0.05, BRASS(), 0, 0, 0, gasValve, 16);
  const gasLever = new THREE.Group(); gasLever.position.set(0, 0, 0.02); gasValve.add(gasLever);
  rbox(0.076, 0.013, 0.014, 0.004, M(0xf0bd22, { roughness: 0.35 }), 0.032, 0, 0.005, gasLever);

  // Heating isolation ball valves (red & blue on outer pipes)
  const isoLevers = [], isoGroups = [];
  for (const [x, col] of [[-0.15, 0xd6362b], [0.15, 0x2668d4]]) {
    const g = new THREE.Group(); g.position.set(x, -0.5, 0.015); kombi.add(g); isoGroups.push(g);
    cyl(0.016, 0.046, BRASS(), 0, 0, 0, g, 16);
    const l = new THREE.Group(); l.position.set(0, 0, 0.02); g.add(l);
    const lvM = rbox(0.064, 0.013, 0.014, 0.004, M(col, { roughness: 0.35 }), 0, 0.026, 0.005, l);
    lvM.rotation.z = Math.PI / 2;
    isoLevers.push(l);
  }
  // Prominent winged blue filling valve (dolum musluğu) clearly visible under boiler + soft under-boiler work light!
  const fillValve = new THREE.Group(); fillValve.position.set(0.075, -0.41, 0.095); kombi.add(fillValve);
  cyl(0.011, 0.05, BRASS(), 0, 0.03, 0, fillValve, 14);
  const fillKnob = new THREE.Group(); fillValve.add(fillKnob);
  cyl(0.019, 0.026, M(0x1f76eb, { roughness: 0.28, metalness: 0.1 }), 0, 0, 0, fillKnob, 16);
  rbox(0.062, 0.016, 0.014, 0.005, M(0x2884ff, { roughness: 0.28 }), 0, -0.004, 0, fillKnob);
  const kombiLight = new THREE.PointLight(0xfff4e2, 0.65, 1.5, 1.8);
  kombiLight.position.set(0, -0.5, 0.36); kombi.add(kombiLight);
  // Brass hexagonal union nut (rakor) + fiber gasket ring
  const rakorNut = cyl(0.021, 0.032, BRASS(), -0.15, -0.66, 0, kombi, 6);
  cyl(0.017, 0.006, M(0xa63a2a, { roughness: 0.85 }), -0.15, -0.642, 0, kombi, 16); // red fiber gasket
  const safety = new THREE.Mesh(pipeGeo([[0.19, -0.36, 0.02], [0.22, -0.45, 0.02], [0.22, -0.64, 0.02]], 0.0085, 14, 12), M(0xbcc3cc, { metalness: 0.72, roughness: 0.35 }));
  kombi.add(safety);

  hs('k-ekran', 'Kombi ekranı', -0.28, 1.42, -2.17, 'kombi');
  hs('k-mano', 'Manometre', -0.15, 1.42, -2.17, 'kombi');
  hs('k-reset', 'Reset düğmesi', -0.445, 1.42, -2.17, 'kombi');
  hs('k-dolum', 'Dolum musluğu', -0.225, 1.25, -2.23, 'kombi-alt');
  hs('k-gaz', 'Gaz vanası', -0.3, 1.16, -2.29, 'kombi-alt');
  hs('k-altvana', 'Kombi altı vanaları', -0.45, 1.16, -2.29, 'kombi-alt');
  hs('k-rakor', 'Alt bağlantı rakoru', -0.45, 1.0, -2.32, 'kombi-alt');
  hs('k-emniyet', 'Emniyet ventili', -0.08, 1.08, -2.31, 'kombi-alt');

  // Glossy floor puddle under boiler
  const puddle = new THREE.Mesh(
    new THREE.CircleGeometry(0.28, 28),
    new THREE.MeshPhysicalMaterial({ color: 0x86aec4, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.52 })
  );
  puddle.rotation.x = -Math.PI / 2; puddle.position.set(-0.44, 0.004, -2.2); room.add(puddle);

  // ------------------------------------------------------------ 5. TYPE-22 PANEL RADIATOR (PETEK)
  const rad = new THREE.Group(); rad.position.set(1.8, 0.47, -2.41); room.add(rad);
  const radM = M(0xf6f6f3, { roughness: 0.28, metalness: 0.12 });
  // fluted front panel
  for (let i = 0; i < 22; i++) rbox(0.056, 0.56, 0.095, 0.01, radM, -0.7 + i * 0.0667, 0, 0, rad);
  const radTop = rbox(1.52, 0.032, 0.102, 0.008, M(0xededeb, { roughness: 0.34 }), 0, 0.292, 0, rad);
  const radBot = rbox(1.52, 0.032, 0.102, 0.008, radM, 0, -0.292, 0, rad);
  rbox(0.025, 0.58, 0.102, 0.006, radM, -0.755, 0, 0, rad);
  rbox(0.025, 0.58, 0.102, 0.006, radM, 0.755, 0, 0, rad);
  // copper supply/return pipes + removable thermostatic radiator valve (TRV) with brass pin inside!
  const trvPipe = new THREE.Mesh(pipeGeo([[-0.76, -0.22, 0.02], [-0.84, -0.22, 0.02], [-0.84, -0.42, 0.02], [-0.84, -0.44, -0.09]], 0.01, 14, 10), pipeM);
  rad.add(trvPipe);
  const trvPin = cyl(0.005, 0.026, BRASS(), -0.84, -0.195, 0.02, rad, 12);
  const trvHead = new THREE.Group(); trvHead.position.set(-0.84, -0.165, 0.02); rad.add(trvHead);
  cyl(0.026, 0.082, M(0xf8f8f6, { roughness: 0.25 }), 0, 0, 0, trvHead, 20);
  cyl(0.027, 0.014, CHROME(), 0, -0.044, 0, trvHead, 20);
  // chrome air-bleed valve (pürjör) on top-right — now 100% clear of the curtain!
  const bleed = cyl(0.014, 0.036, CHROME(), 0.78, 0.25, 0.025, rad, 16); bleed.rotation.z = Math.PI / 2;
  hs('p-ust', 'Peteğin üstü', 1.8, 0.75, -2.35, 'petek');
  hs('p-alt', 'Peteğin altı', 1.8, 0.19, -2.35, 'petek');
  hs('p-purjor', 'Pürjör (hava alma)', 2.58, 0.72, -2.38, 'petek');
  hs('p-trv', 'Termostatik vana (TRV)', 0.96, 0.31, -2.39, 'petek');

  // ------------------------------------------------------------ 6. SPLIT AC INDOOR UNIT (TRUE HOLLOW CHASSIS + VISIBLE FILTERS & DRAIN TRAY!)
  const ac = new THREE.Group(); ac.position.set(-3.37, 2.28, 0.3); room.add(ac);
  const acBodyMat = M(0xfafaf8, { roughness: 0.24, metalness: 0.05 });
  // Hollow casing: back wall + top shell + bottom diffuser shell + left/right end cheeks (open front bay!)
  box(0.055, 0.3, 0.94, acBodyMat, -0.082, 0, 0, ac);       // back wall
  box(0.21, 0.036, 0.94, acBodyMat, 0.0, 0.132, 0, ac);    // top cap
  box(0.21, 0.042, 0.94, acBodyMat, 0.0, -0.129, 0, ac);   // bottom housing
  box(0.22, 0.3, 0.035, acBodyMat, 0.0, 0, -0.453, ac);    // left cheek
  box(0.22, 0.3, 0.035, acBodyMat, 0.0, 0, 0.453, ac);     // right cheek
  // Recessed dark interior bay + shimmering silver vertical aluminum evaporator cooling fins!
  box(0.015, 0.22, 0.86, M(0x1f242b, { roughness: 0.85 }), -0.048, 0.005, 0, ac, false);
  const finMat = M(0xc8d2dc, { metalness: 0.88, roughness: 0.28 });
  for (let z = -0.39; z <= 0.391; z += 0.032) {
    box(0.055, 0.18, 0.004, finMat, -0.01, 0.015, z, ac, false);
  }
  // Condensate drain tray along bottom of evaporator bay + removable slime clog (for klima-drenaj call!)
  const drainTray = rbox(0.068, 0.028, 0.84, 0.005, M(0x3a404a, { roughness: 0.5 }), 0.045, -0.092, 0, ac);
  const drainSlime = box(0.04, 0.018, 0.48, M(0x5a4628, { roughness: 0.95 }), 0.052, -0.08, 0, ac, false);
  drainSlime.visible = false;
  // Wet water streak down left wall below AC (visible when drain is clogged!)
  const acLeakStreak = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 1.35),
    M(0x4f7894, { transparent: true, opacity: 0.48, roughness: 0.1 })
  );
  acLeakStreak.rotation.y = Math.PI / 2; acLeakStreak.position.set(-3.495, 1.46, 0.32); room.add(acLeakStreak);
  acLeakStreak.visible = false;

  const filterTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#d4e2ec'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#3c5266'; g.lineWidth = 3;
    for (let i = 0; i < 128; i += 8) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return t;
  })();
  // 2 Crisp Framed Dust Filters sitting clearly IN FRONT of the evaporator fins inside the open bay!
  const filters = new THREE.Group(); ac.add(filters);
  const filterMats = [];
  const frameFilterMat = M(0x2d3540, { roughness: 0.45 });
  for (const dz of [-0.205, 0.205]) {
    const fg = new THREE.Group(); fg.position.set(0.072, 0.018, dz); filters.add(fg);
    // crisp dark filter frame borders
    box(0.014, 0.175, 0.016, frameFilterMat, 0, 0, -0.18, fg);
    box(0.014, 0.175, 0.016, frameFilterMat, 0, 0, 0.18, fg);
    box(0.014, 0.016, 0.376, frameFilterMat, 0, 0.082, 0, fg);
    box(0.014, 0.016, 0.376, frameFilterMat, 0, -0.082, 0, fg);
    // mesh screen
    box(0.008, 0.155, 0.348, M(0xffffff, { map: filterTex, roughness: 0.75 }), 0, 0, 0, fg);
    // visible thick grey-brown lint/dust layer on front face of each filter!
    const dust = new THREE.Mesh(new THREE.PlaneGeometry(0.345, 0.152), M(0x7c6a52, { transparent: true, opacity: 0.94, roughness: 1 }));
    dust.rotation.y = Math.PI / 2; dust.position.set(0.008, 0, 0); fg.add(dust);
    filterMats.push(dust.material);
  }
  // Hinged liftable front cover sitting cleanly in front of the open bay (x = 0.112)
  const panel = new THREE.Group(); panel.position.set(0.11, 0.145, 0); ac.add(panel);
  rbox(0.018, 0.255, 0.93, 0.008, M(0xffffff, { roughness: 0.18 }), 0.004, -0.128, 0, panel);
  box(0.006, 0.008, 0.86, CHROME(), 0.015, -0.21, 0, panel, false);
  const acLed = canvasPlane(0.09, 0.045, 128, 64);
  {
    const g = acLed.ctx; g.fillStyle = '#0f1318'; g.fillRect(0, 0, 128, 64);
    g.fillStyle = '#68f0b8'; g.font = 'bold 42px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('24°', 64, 34); acLed.tex.needsUpdate = true;
  }
  acLed.mesh.rotation.y = Math.PI / 2; acLed.mesh.position.set(0.015, -0.15, 0.34); panel.add(acLed.mesh);
  const louver = rbox(0.055, 0.014, 0.84, 0.005, M(0xededeb, { roughness: 0.3 }), 0.095, -0.135, 0, ac);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), new THREE.MeshBasicMaterial({ color: 0x38ff94 }));
  led.position.set(0.12, -0.09, 0.41); ac.add(led);

  // Wall power socket + removable plug + curved power cable (TubeGeometry)
  rbox(0.02, 0.085, 0.085, 0.006, M(0xf8f8f6, { roughness: 0.3 }), -3.49, 1.98, 0.9, room);
  cyl(0.022, 0.008, M(0xdfe2e6), -3.48, 1.98, 0.9, room, 18).rotation.z = Math.PI / 2;
  const plug = rbox(0.048, 0.044, 0.044, 0.008, M(0x282b30, { roughness: 0.4 }), -3.455, 1.98, 0.9, room);
  const acCable = new THREE.Mesh(
    pipeGeo([[-3.45, 1.98, 0.9], [-3.46, 2.08, 0.88], [-3.46, 2.2, 0.78]], 0.0045, 14, 8),
    M(0x282b30, { roughness: 0.5 })
  );
  room.add(acCable);

  // Wall-mounted AC IR remote with LCD display
  rbox(0.024, 0.165, 0.064, 0.006, M(0xf4f4f2, { roughness: 0.35 }), -3.485, 1.35, 1.1, room);
  const remote = rbox(0.024, 0.145, 0.046, 0.006, M(0xe8eaec, { roughness: 0.3 }), -3.462, 1.375, 1.1, room);
  const remScr = canvasPlane(0.036, 0.044, 96, 112);
  {
    const g = remScr.ctx; g.fillStyle = '#9db5a2'; g.fillRect(0, 0, 96, 112);
    g.fillStyle = '#18241b'; g.font = 'bold 34px monospace'; g.textAlign = 'center';
    g.fillText('24°', 48, 52); g.font = 'bold 18px sans-serif'; g.fillText('COOL', 48, 86); remScr.tex.needsUpdate = true;
  }
  remScr.mesh.rotation.y = Math.PI / 2; remScr.mesh.position.set(-3.448, 1.405, 1.1); room.add(remScr.mesh);

  hs('a-panel', 'Ön panel', -3.25, 2.28, 0.3, 'klima');
  hs('a-filtre', 'Filtreler', -3.24, 2.30, 0.3, 'klima-ic');
  hs('a-drenaj', 'Drenaj tavası', -3.28, 2.19, 0.3, 'klima-ic');
  hs('a-ic', 'Üfleme ağzı', -3.27, 2.15, 0.3, 'klima');
  hs('a-fis', 'Fiş', -3.43, 1.98, 0.9, 'klima');
  hs('a-kumanda', 'Kumanda', -3.43, 1.38, 1.1, 'klima');

  // ------------------------------------------------------------ 7. SUNLIT BALCONY + OUTDOOR AC UNIT (DIŞ ÜNİTE)
  const balc = new THREE.Group(); scene.add(balc);
  // Balcony ceramic floor slab + concrete underside + realistic apartment exterior wall & railing
  const bfloor = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.16, 2.86),
    M(0xffffff, { map: balcTilePBR.map, bumpMap: balcTilePBR.bumpMap, bumpScale: 0.012, roughnessMap: balcTilePBR.roughnessMap, roughness: 0.72 })
  );
  bfloor.position.set(4.42, -0.08, 0.15); bfloor.receiveShadow = true; balc.add(bfloor);
  // Apartment building lower exterior wall descending cleanly to street level so you're on a real 3rd-floor balcony!
  const extStucco = getPBR('stucco', 3, 4);
  const extWallMat = M(0xe6dfd3, { map: extStucco.map, bumpMap: extStucco.bumpMap, bumpScale: 0.02, roughness: 0.85 });
  box(7.2, 6.2, 5.4, extWallMat, 0.0, -3.15, 0.05, balc, false);
  // Balcony terracotta planter box with Mediterranean flowering shrubs
  const bPot = new THREE.Group(); bPot.position.set(4.88, 0, -0.88); balc.add(bPot);
  rbox(0.32, 0.26, 0.62, 0.02, M(0xb86242, { roughness: 0.75 }), 0, 0.13, 0, bPot);
  box(0.26, 0.02, 0.56, M(0x3a2a1c, { roughness: 0.95 }), 0, 0.255, 0, bPot, false);
  for (let i = 0; i < 6; i++) {
    const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 1), M(i % 2 ? 0x3b6e35 : 0x4c8240, { roughness: 0.82 }));
    sh.position.set((Math.random() - 0.5) * 0.1, 0.34 + (i % 2) * 0.05, -0.2 + i * 0.08); bPot.add(sh);
    if (i % 2 === 0) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), M(0xd94b42, { roughness: 0.6 }));
      fl.position.set(sh.position.x - 0.04, sh.position.y + 0.09, sh.position.z); bPot.add(fl);
    }
  }

  // Modern glass & anthracite aluminum balcony railing (3 sides)
  const railM = M(0x2c3038, { metalness: 0.72, roughness: 0.32 });
  box(0.05, 0.05, 2.86, railM, 5.26, 1.04, 0.15, balc);
  box(0.03, 0.03, 2.86, railM, 5.26, 0.08, 0.15, balc);
  for (const rz of [-1.24, -0.32, 0.62, 1.54]) box(0.05, 1.04, 0.05, railM, 5.26, 0.52, rz, balc);
  box(0.015, 0.92, 2.74, glassMat, 5.26, 0.56, 0.15, balc, false);
  for (const rz of [-1.24, 1.54]) {
    box(1.68, 0.05, 0.05, railM, 4.42, 1.04, rz, balc);
    box(1.64, 0.92, 0.015, glassMat, 4.42, 0.56, rz, balc, false);
  }

  // GROUNDED REALISTIC 3D NEIGHBORHOOD (street level y = -6.0 — ZERO floating buildings!)
  const GROUND_Y = -6.0;
  const extGrass = getPBR('grass', 22, 22);
  const extConc = getPBR('concrete', 14, 14);
  const extGround = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 110),
    M(0x7c8c68, { map: extGrass.map, roughness: 0.95 })
  );
  extGround.rotation.x = -Math.PI / 2; extGround.position.set(12, GROUND_Y, -6); balc.add(extGround);
  // Asphalt avenue running parallel to the apartment + concrete sidewalks + dashed road line!
  const road = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 95), M(0x3a3e44, { map: extConc.map, roughness: 0.9 }));
  road.rotation.x = -Math.PI / 2; road.position.set(9.4, GROUND_Y + 0.04, -4); balc.add(road);
  const roadCross = new THREE.Mesh(new THREE.PlaneGeometry(95, 7.2), M(0x3a3e44, { map: extConc.map, roughness: 0.9 }));
  roadCross.rotation.x = -Math.PI / 2; roadCross.position.set(10, GROUND_Y + 0.03, -9.2); balc.add(roadCross);
  for (let z = -30; z <= 22; z += 4.5) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 2.0), M(0xe6e4dc, { roughness: 0.8 }));
    dash.rotation.x = -Math.PI / 2; dash.position.set(9.4, GROUND_Y + 0.06, z); balc.add(dash);
  }
  // Sidewalks flanking the boulevard
  for (const sx of [5.1, 13.7]) {
    box(1.4, 0.16, 80, M(0xc8c2b8, { map: extConc.map, roughness: 0.88 }), sx, GROUND_Y + 0.08, -4, balc, false);
  }
  // Grounded multi-story Mediterranean apartment buildings (each rests solidly at GROUND_Y = -6.0!)
  const bldgSpecs = [
    // [x, z, w, h, d, facadeHex, roofHex]
    [18.5, -5.8, 7.0, 12.2, 6.2, 0xe8dfd0, 0x9b4b38],
    [19.2, 2.4, 7.4, 10.6, 6.8, 0xdad2c4, 0x8a4232],
    [18.0, 11.2, 6.8, 13.4, 6.4, 0xe2d5c1, 0x9e503b],
    [18.8, -14.8, 7.2, 11.4, 6.6, 0xd4d9dc, 0x7e483c],
    [5.2, -16.8, 8.2, 12.6, 6.0, 0xe5dac8, 0x944836],
    [-4.5, -17.5, 8.6, 11.8, 6.2, 0xd8d0c2, 0x864234],
    [12.5, -24.5, 9.0, 14.5, 6.5, 0xd3ccc0, 0x7d4538],
    [29.0, -2.0, 8.0, 15.0, 8.0, 0xcfd4d8, 0x6f4338],
    [28.5, 9.0, 7.8, 13.0, 7.5, 0xdcd4c6, 0x864738],
  ];
  const winPaneMat = M(0x3f5e76, { roughness: 0.18, metalness: 0.45 });
  const winFrameM = M(0xf0f0ee, { roughness: 0.4 });
  const bldgPlinthM = M(0x88847c, { roughness: 0.88 });
  for (const [bx, bz, bw, bh, bd, col, rcol] of bldgSpecs) {
    const bg = new THREE.Group(); bg.position.set(bx, GROUND_Y, bz); balc.add(bg);
    // stone ground floor base + stucco body
    box(bw + 0.16, 2.2, bd + 0.16, bldgPlinthM, 0, 1.1, 0, bg, false);
    box(bw, bh, bd, M(col, { map: extStucco.map, roughness: 0.86 }), 0, bh / 2, 0, bg, false);
    // parapet & pitched terracotta roof
    box(bw + 0.35, 0.35, bd + 0.35, M(0xc8c0b4, { roughness: 0.82 }), 0, bh + 0.17, 0, bg, false);
    const rg = new THREE.ConeGeometry(1, 1.8, 4); rg.rotateY(Math.PI / 4);
    const rm = new THREE.Mesh(rg, M(rcol, { roughness: 0.72 }));
    rm.scale.set(bw * 0.74, 1, bd * 0.74); rm.position.y = bh + 1.2; bg.add(rm);
    // realistic floor windows + recessed balconies on camera-facing sides
    const floors = Math.max(2, Math.floor((bh - 2.2) / 2.6));
    for (let fl = 0; fl < floors; fl++) {
      const wy = 3.2 + fl * 2.55;
      // face toward -X (balcony view) and +Z (window view)
      for (const wz of [-bd * 0.28, bd * 0.28]) {
        box(0.08, 1.25, 1.35, winFrameM, -bw / 2 - 0.02, wy, wz, bg, false);
        box(0.08, 1.1, 1.18, winPaneMat, -bw / 2 - 0.04, wy, wz, bg, false);
      }
      for (const wx of [-bw * 0.28, bw * 0.28]) {
        box(1.35, 1.25, 0.08, winFrameM, wx, wy, bd / 2 + 0.02, bg, false);
        box(1.18, 1.1, 0.08, winPaneMat, wx, wy, bd / 2 + 0.04, bg, false);
      }
      // small balcony slab on middle of front wall
      box(0.55, 0.12, 2.2, M(0xd6d0c6, { roughness: 0.8 }), -bw / 2 - 0.26, wy - 0.65, 0, bg, false);
      box(0.06, 0.75, 2.2, M(0x3a4048, { roughness: 0.5, metalness: 0.5 }), -bw / 2 - 0.5, wy - 0.25, 0, bg, false);
    }
    // classic Mediterranean rooftop solar water heater!
    cyl(0.28, 1.2, M(0xd8dee4, { metalness: 0.75, roughness: 0.28 }), 0.6, bh + 0.85, 0.4, bg, 14).rotation.z = Math.PI / 2;
  }
  // Lush boulevard trees rooted firmly on the sidewalks below!
  const treeCoords = [[13.7, -9], [13.7, -2.5], [13.7, 4.0], [13.7, 10.5], [5.1, -11.5], [-1.0, -12.5], [8.5, -13.5]];
  for (const [tx, tz] of treeCoords) {
    const tg = new THREE.Group(); tg.position.set(tx, GROUND_Y + 0.16, tz); balc.add(tg);
    cyl(0.14, 2.6, M(0x5a4332, { roughness: 0.92 }), 0, 1.3, 0, tg, 10, 0.22);
    for (const [cx, cy, cz, cr, cc] of [[0, 3.2, 0, 1.4, 0x3b6334], [-0.7, 2.9, 0.4, 1.0, 0x48743c], [0.75, 3.0, -0.35, 1.05, 0x34582e]]) {
      const crw = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 2), M(cc, { roughness: 0.9 }));
      crw.position.set(cx, cy, cz); crw.scale.set(1.1, 0.85, 1.05); tg.add(crw);
    }
  }

  // Detailed Outdoor Condenser Unit (Dış Ünite)
  const odu = new THREE.Group(); odu.position.set(4.62, 0.36, 0.14); balc.add(odu);
  const oduAO = contactShadow(0.65, 1.05, 0.38); oduAO.position.set(0, -0.355, 0); odu.add(oduAO);
  // rubber anti-vibration mounting feet
  for (const fz of [-0.28, 0.28]) rbox(0.36, 0.06, 0.09, 0.01, M(0x202226, { roughness: 0.85 }), 0, -0.32, fz, odu);
  rbox(0.32, 0.58, 0.84, 0.02, M(0xf0f0ec, { roughness: 0.36, metalness: 0.12 }), 0, 0, 0, odu);
  // recessed dark fan cavity + spinning 3-blade axial fan + circular wire safety grille
  const grille = new THREE.Mesh(new THREE.CircleGeometry(0.215, 28), M(0x1b1e24, { roughness: 0.75 }));
  grille.rotation.y = -Math.PI / 2; grille.position.set(-0.162, 0.02, -0.12); odu.add(grille);
  const fan = new THREE.Group(); fan.position.set(-0.148, 0.02, -0.12); odu.add(fan);
  cyl(0.042, 0.025, M(0x3a3f46), 0, 0, 0, fan, 14).rotation.z = Math.PI / 2;
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const bl = rbox(0.01, 0.17, 0.072, 0.003, M(0x484f59, { roughness: 0.4 }), 0, Math.cos(a) * 0.09, Math.sin(a) * 0.09, fan);
    bl.rotation.x = a; bl.rotation.y = 0.22;
  }
  for (const r of [0.07, 0.13, 0.19, 0.22]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.004, 6, 28), M(0x2a2e36, { metalness: 0.65, roughness: 0.35 }));
    ring.rotation.y = Math.PI / 2; ring.position.set(-0.168, 0.02, -0.12); odu.add(ring);
  }
  // metallic R32 nameplate
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(0.17, 0.085),
    new THREE.MeshBasicMaterial({ map: textTexture('R32 · INVERTER', { w: 320, h: 160, bg: '#f4f6f8', fg: '#164694', size: 42, stroke: null, border: '#7b8794' }) })
  );
  label.rotation.y = -Math.PI / 2; label.position.set(-0.164, 0.18, 0.26); odu.add(label);
  const labelBack = box(0.005, 0.092, 0.176, M(0xe6eaee), -0.161, 0.18, 0.26, odu);

  // Brass Service Valves + Hexagonal Flare Nuts + Insulated Twin Copper Line-Sets!
  const flare = [];
  for (const [i, y] of [[1, -0.07], [2, -0.18]]) {
    const valveBody = cyl(0.015, 0.045, BRASS(), -0.16, y, 0.35, odu, 12); valveBody.rotation.z = Math.PI / 2;
    const v = cyl(0.018, 0.036, BRASS(), -0.185, y, 0.37, odu, 6); v.rotation.x = Math.PI / 2;
    // copper pipe exiting flare nut, sweeping smoothly into white insulation toward apartment wall
    const cuPipe = new THREE.Mesh(
      pipeGeo([[-0.185, y, 0.39], [-0.185, y, 0.56], [-0.26, y + 0.04, 0.72], [-0.95, y + 0.18, 0.75]], i === 1 ? 0.007 : 0.01, 18, 10),
      COPPER()
    );
    odu.add(cuPipe);
    flare.push(v);
  }
  const port = cyl(0.01, 0.044, BRASS(), -0.175, -0.01, 0.38, odu, 12); port.rotation.z = Math.PI / 2;

  hs('a-dis', 'Dış ünite bağlantısı', 4.43, 0.29, 0.51, 'dis');
  hs('a-rakor1', 'Üst rakor (ince boru)', 4.43, 0.29, 0.51, 'dis');
  hs('a-rakor2', 'Alt rakor (kalın boru)', 4.43, 0.18, 0.51, 'dis');
  hs('a-servis', 'Servis ağzı', 4.44, 0.35, 0.52, 'dis');
  hs('a-etiket', 'Cihaz etiketi', 4.45, 0.54, 0.4, 'dis');

  // Balcony Service Tools — compact technician workstation right beside the outdoor unit so EVERYTHING is visible during vacuum & charging!
  const pump = new THREE.Group(); pump.position.set(4.26, 0.0, 0.76); balc.add(pump);
  rbox(0.24, 0.18, 0.14, 0.016, M(0xd94222, { metalness: 0.3, roughness: 0.36 }), 0, 0.095, 0, pump);
  cyl(0.062, 0.17, M(0x282c32, { metalness: 0.7, roughness: 0.35 }), -0.02, 0.11, 0, pump, 18).rotation.z = Math.PI / 2;
  rbox(0.15, 0.02, 0.024, 0.008, M(0x1f2226), 0, 0.22, 0, pump);
  cyl(0.012, 0.04, BRASS(), 0.04, 0.2, 0, pump, 12); // pump intake port

  // Brass 2-valve Manifold Gauge Set with LIVE animated vacuum/pressure needle!
  const gaugeMani = new THREE.Group(); gaugeMani.position.set(4.28, 0.56, 0.56); gaugeMani.rotation.y = -Math.PI / 2; balc.add(gaugeMani);
  rbox(0.18, 0.055, 0.04, 0.008, BRASS(), 0, 0, 0, gaugeMani);
  // Handwheel valves on manifold
  for (const [hx, col] of [[-0.095, 0x2668d4], [0.095, 0xd6362b]]) {
    cyl(0.02, 0.016, M(col, { roughness: 0.32 }), hx, 0, 0, gaugeMani, 12).rotation.z = Math.PI / 2;
  }
  const maniNeedles = [];
  for (const [x, c] of [[-0.055, 0x2668d4], [0.055, 0xd6362b]]) {
    const gg = cyl(0.042, 0.022, M(c, { roughness: 0.28 }), x, 0.062, 0, gaugeMani, 24); gg.rotation.x = Math.PI / 2;
    const face = cyl(0.036, 0.024, M(0xf8f8f5, { roughness: 0.2 }), x, 0.062, 0.002, gaugeMani, 24); face.rotation.x = Math.PI / 2;
    const nd = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.026, 0.003), M(0x1b1e24));
    nd.geometry.translate(0, 0.011, 0); nd.position.set(x, 0.062, 0.016); gaugeMani.add(nd);
    maniNeedles.push(nd);
  }
  // Blue low-side charging hose: manifold → outdoor unit service port!
  const blueHose = new THREE.Mesh(
    pipeGeo([[4.28, 0.53, 0.51], [4.24, 0.44, 0.50], [4.36, 0.36, 0.52], [4.44, 0.35, 0.52]], 0.0065, 18, 8),
    M(0x2468d4, { roughness: 0.45 })
  );
  balc.add(blueHose);
  // Yellow service hose: manifold → rotary vacuum pump!
  const yellowHose = new THREE.Mesh(
    pipeGeo([[4.28, 0.53, 0.56], [4.20, 0.38, 0.66], [4.30, 0.22, 0.76]], 0.0065, 18, 8),
    M(0xebb826, { roughness: 0.45 })
  );
  balc.add(yellowHose);

  // R32 Refrigerant Cylinder sitting on a LIVE Digital Charging Scale right beside the manifold!
  const tank = new THREE.Group(); tank.position.set(4.18, 0.0, 0.16); balc.add(tank);
  rbox(0.28, 0.048, 0.28, 0.008, M(0x242830, { roughness: 0.38, metalness: 0.4 }), 0, 0.024, 0, tank);
  cyl(0.095, 0.3, M(0x2b92dc, { metalness: 0.35, roughness: 0.28 }), 0, 0.2, 0, tank, 24);
  const tDome = new THREE.Mesh(new THREE.SphereGeometry(0.095, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(0x2b92dc, { metalness: 0.35, roughness: 0.28 }));
  tDome.position.y = 0.35; tank.add(tDome);
  cyl(0.016, 0.05, BRASS(), 0, 0.45, 0, tank, 12);
  // High-contrast tilted LCD digital gram scale panel facing camera!
  const scalePanel = rbox(0.02, 0.075, 0.18, 0.006, M(0x181c22, { roughness: 0.35 }), -0.155, 0.055, 0, tank);
  scalePanel.rotation.z = -0.35;
  const scaleCv = canvasPlane(0.165, 0.06, 256, 92);
  scaleCv.mesh.position.set(-0.166, 0.058, 0); scaleCv.mesh.rotation.y = -Math.PI / 2; scaleCv.mesh.rotation.x = 0.35; tank.add(scaleCv.mesh);
  const tankHose = new THREE.Mesh(
    pipeGeo([[4.18, 0.46, 0.16], [4.12, 0.44, 0.34], [4.28, 0.53, 0.61]], 0.0065, 20, 8),
    M(0xd63a2f, { roughness: 0.45 })
  );
  balc.add(tankHose);

  pump.visible = gaugeMani.visible = tank.visible = blueHose.visible = yellowHose.visible = tankHose.visible = false;

  // Soap foam bubbles on flare nuts
  const foamMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, roughness: 0.1, clearcoat: 1 });
  const foams = [new THREE.Group(), new THREE.Group()];
  foams.forEach((f, i) => {
    f.position.set(4.43, i === 0 ? 0.29 : 0.18, 0.51); balc.add(f);
    for (let k = 0; k < 16; k++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.007 + Math.random() * 0.008, 10, 8), foamMat);
      b.position.set((Math.random() - 0.5) * 0.032, (Math.random() - 0.5) * 0.038, (Math.random() - 0.5) * 0.048);
      f.add(b);
    }
    f.visible = false;
  });

  // ------------------------------------------------------------ 8. PARTICLES (Water drops & Air/Steam puffs)
  const ND = 280;
  const mkPts = (color, size, op) => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(ND * 3); for (let i = 0; i < ND; i++) pos[i * 3 + 1] = -99;
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, color, map: glowTexture(), transparent: true, opacity: op, depthWrite: false }));
    pts.frustumCulled = false; scene.add(pts);
    return { pts, pos, vel: new Float32Array(ND * 3), life: new Float32Array(ND), idx: 0 };
  };
  const drops = mkPts(0x8fd4ff, 0.028, 0.94), puffs = mkPts(0xffffff, 0.068, 0.58);
  function emit(sys, p, v, life) {
    const i = sys.idx++ % ND;
    sys.pos[i * 3] = p.x; sys.pos[i * 3 + 1] = p.y; sys.pos[i * 3 + 2] = p.z;
    sys.vel[i * 3] = v.x; sys.vel[i * 3 + 1] = v.y; sys.vel[i * 3 + 2] = v.z; sys.life[i] = life;
  }
  const tmp = new THREE.Vector3(), tv = new THREE.Vector3();

  // ------------------------------------------------------------ 9. ANIMATED DEVICE STATE
  const st = {};
  const tw = {
    needle: tween(v => { needle.rotation.z = -(-225 + (v / 4) * 270 + 90) * Math.PI / 180; }, 1.4, 5),
    fill: tween(v => { fillKnob.rotation.y = v * (Math.PI * 0.5); }, 0, 7.5),
    gas: tween(v => { gasLever.rotation.z = (1 - v) * Math.PI / 2; }, 0, 3.8),
    iso: tween(v => { for (const l of isoLevers) l.rotation.z = v * Math.PI / 2; }, 0, 3.8),
    ara: tween(v => { for (const l of valves) l.rotation.z = v * Math.PI / 2; }, 0, 3.8),
    lever: tween(v => { lever.position.y = 0.195 + v * 0.11; lever.position.z = v * 0.08; lever.rotation.x = v * 0.85; lever.visible = v < 0.98; }, 0, 2.8),
    cart: tween(v => { cartridge.position.y = 0.195 + v * 0.055; cartridge.rotation.y = v * 6; }, 0, 6),
    sifon: tween(v => { bottle.position.y = -v * 0.2; nut.rotation.y = v * 5; }, 0, 5),
    rakor: tween(v => { rakorNut.position.y = -0.66 - v * 0.032; rakorNut.rotation.y = v * 5; }, 0, 6),
    panel: tween(v => { panel.rotation.z = v * 1.28; }, 0, 3.2),
    filt: tween(v => { filters.position.x = v * 0.28; filters.position.y = -v * 0.08; }, 0, 3.2),
    plug: tween(v => { plug.position.x = -3.455 + v * 0.075; }, 0, 3.8),
    reset: tween(v => { resetBtn.position.z = 0.162 - v * 0.006; }, 0, 14),
    flare1: tween(v => { flare[0].rotation.y = v * 3; }, 0, 6),
    flare2: tween(v => { flare[1].rotation.y = v * 3; }, 0, 6),
    trv: tween(v => { trvHead.position.y = -0.165 + v * 0.09; trvHead.rotation.y = v * 5; trvHead.visible = v < 0.96; }, 0, 4),
    trvPin: tween(v => { trvPin.position.y = -0.203 + v * 0.012; }, 1, 10),
    flex: tween(v => { hotFlexNut.position.y = 0.48 + v * 0.03; hotFlexNut.rotation.y = v * 5; }, 0, 5),
  };

  function drawDisplay(text, color = '#6df59c', sub = '') {
    const g = disp.ctx; g.fillStyle = '#091014'; g.fillRect(0, 0, 320, 132);
    g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 3; g.strokeRect(4, 4, 312, 124);
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fsz = 46; do { g.font = `800 ${fsz}px "Segoe UI", system-ui, sans-serif`; fsz -= 2; } while (g.measureText(text).width > 294 && fsz > 16);
    g.fillText(text, 160, sub ? 50 : 66);
    if (sub) { g.font = '600 26px "Segoe UI", system-ui, sans-serif'; g.fillText(sub, 160, 102); }
    disp.tex.needsUpdate = true;
  }
  function drawScale(gram) {
    const g = scaleCv.ctx; g.fillStyle = '#071710'; g.fillRect(0, 0, 256, 92);
    g.strokeStyle = 'rgba(104,245,154,0.35)'; g.lineWidth = 4; g.strokeRect(3, 3, 250, 86);
    g.fillStyle = '#68f59a'; g.font = '900 54px ui-monospace, Consolas, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(`${Math.round(gram)} g`, 128, 48); scaleCv.tex.needsUpdate = true;
  }

  function reset() {
    Object.assign(st, { pressure: 1.4, drip: false, leak: false, safetyLeak: false, flexLeak: false, acDrip: false, pumpRun: false, spray: 0, bleed: 0, standing: false, gunk: false, dust: 0, fan: true, acOn: true, foam: [false, false], flame: true, waterRun: 0 });
    tw.needle.target = 1.4; tw.fill.target = 0; tw.gas.target = 0; tw.iso.target = 0; tw.ara.target = 0; tw.lever.target = 0; tw.cart.target = 0;
    tw.sifon.target = 0; tw.rakor.target = 0; tw.panel.target = 0; tw.filt.target = 0; tw.plug.target = 0; tw.flare1.target = tw.flare2.target = 0;
    tw.trv.target = 0; tw.trvPin.target = 1; tw.flex.target = 0;
    for (const t of Object.values(tw)) { t.cur = t.target; t.apply(t.cur); }
    bucket.visible = water.visible = gunk.visible = puddle.visible = cabPuddle.visible = drainSlime.visible = acLeakStreak.visible = false;
    filterMats.forEach(m => { m.opacity = 0; });
    foams.forEach(f => { f.visible = false; });
    pump.visible = gaugeMani.visible = tank.visible = blueHose.visible = yellowHose.visible = tankHose.visible = false;
    cartMat.color.set(0xd1ab4e);
    drawDisplay('60°C', '#6df59c', '🔥 çalışıyor'); drawScale(0);
  }

  const setups = {
    'kombi-basinc': v => { setPressure(v.p0); drawDisplay('DÜŞÜK BASINÇ', '#ffb04a', 'su basın'); st.flame = false; },
    'petek-hava': () => {},
    'petek-vana': () => { tw.trvPin.cur = tw.trvPin.target = 0; tw.trvPin.apply(0); },
    'kombi-emniyet': v => { setPressure(v.p0); tw.fill.cur = tw.fill.target = 1; tw.fill.apply(1); st.safetyLeak = true; puddle.visible = true; drawDisplay('YÜKSEK BASINÇ', '#ff6a5a', '3+ bar · emniyet!'); },
    'gaz-vanasi': () => { tw.gas.target = tw.gas.cur = 1; tw.gas.apply(1); drawDisplay('ALEV YOK', '#ff6a5a', 'ateşleme hatası'); st.flame = false; },
    musluk: () => { st.drip = true; },
    sifon: () => { water.visible = true; gunk.visible = true; },
    'flex-hortum': () => { st.flexLeak = true; cabPuddle.visible = true; },
    rakor: () => { st.leak = true; puddle.visible = true; setPressure(0.9); },
    'klima-filtre': () => { filterMats.forEach(m => { m.opacity = 0.94; }); st.dust = 1; },
    'klima-drenaj': () => { drainSlime.visible = true; acLeakStreak.visible = true; st.acDrip = true; },
    'klima-gaz': v => { st.leakFlare = v.kacak; },
  };
  function setPressure(p) { st.pressure = p; tw.needle.target = Math.min(4, p); }

  const actions = {
    reset() { tw.reset.cur = 1; tw.reset.target = 0; drawDisplay('60°C', '#6df59c', '🔥 çalışıyor'); st.flame = true; st.safetyLeak = false; puddle.visible = false; },
    gazAc() { tw.gas.target = 0; },
    dolumKapat() { tw.fill.target = 0; },
    araKapat() { tw.ara.target = 1; st.flexLeak = false; },
    araAc() { tw.ara.target = 0; st.drip = false; st.flexLeak = false; cabPuddle.visible = false; },
    kolSok() { tw.lever.target = 1; },
    kartusSok() { tw.cart.target = 1; },
    kartusTak() { tw.cart.target = 0; tw.lever.target = 0; cartMat.color.set(0xe4ebf2); },
    sifonSok() { tw.sifon.target = 1; },
    sifonTak() { tw.sifon.target = 0; },
    flexSok() { tw.flex.target = 1; },
    flexTak() { tw.flex.target = 0; cabPuddle.visible = false; },
    suAc() { st.waterRun = 2.5; water.visible = false; },
    altKapat() { tw.iso.target = 1; },
    altAc() { tw.iso.target = 0; },
    rakorSok() { tw.rakor.target = 1; st.leak = false; },
    rakorTak() { tw.rakor.target = 0; puddle.visible = false; },
    trvSok() { tw.trv.target = 1; },
    trvPim() { tw.trvPin.target = 1; },
    trvTak() { tw.trv.target = 0; },
    fisCek() { tw.plug.target = 1; st.acOn = false; },
    fisTak() { tw.plug.target = 0; st.acOn = true; },
    panelAc() { tw.panel.target = 1; },
    panelKapat() { tw.panel.target = 0; st.acDrip = false; acLeakStreak.visible = false; },
    filtreCikar() { tw.filt.target = 1; },
    filtreTak() { tw.filt.target = 0; tw.panel.target = 0; },
    kopukSik(id) { const i = id === 'a-rakor1' ? 0 : 1; foams[i].visible = true; st.foam[i] = st.leakFlare === i + 1; },
    rakorSik() { const k = st.leakFlare === 1 ? tw.flare1 : tw.flare2; k.target = 0; foams.forEach(f => { f.visible = false; }); st.foam = [false, false]; },
    kkd() {},
    vakum() { pump.visible = gaugeMani.visible = blueHose.visible = yellowHose.visible = true; },
    tup() { tank.visible = gaugeMani.visible = blueHose.visible = tankHose.visible = true; },
    kova() { bucket.visible = true; },
  };

  let t = 0;
  function update(dt) {
    t += dt;
    sky.update(dt);
    for (const a of anim) {
      if (a.cur !== a.target) {
        const d = a.target - a.cur;
        a.cur = Math.abs(d) < 1e-3 ? a.target : a.cur + d * Math.min(1, dt * a.speed);
        a.apply(a.cur);
      }
    }
    if (st.drip && Math.random() < dt * 2.4) emit(drops, tmp.set(-2.2, 1.00, -2.22), tv.set(0, -0.22, 0), 0.75);
    if (st.waterRun > 0) {
      st.waterRun -= dt;
      for (let i = 0; i < 4; i++) emit(drops, tmp.set(-2.2 + (Math.random() - 0.5) * 0.012, 1.00, -2.22), tv.set(0, -0.65, 0), 0.32);
    }
    if (st.leak && Math.random() < dt * 3.2) emit(drops, tmp.set(-0.45, 0.99, -2.33), tv.set(0, -0.1, 0), 1.2);
    if (st.safetyLeak && Math.random() < dt * 4.5) emit(drops, tmp.set(-0.08, 1.02, -2.31), tv.set(0, -0.25, 0), 1.1);
    if (st.flexLeak && Math.random() < dt * 4.0) emit(drops, tmp.set(-2.03, 0.50, -2.40), tv.set((Math.random() - 0.5) * 0.1, -0.2, 0.12), 0.75);
    if (st.acDrip && Math.random() < dt * 2.6) emit(drops, tmp.set(-3.31, 2.13, 0.32), tv.set(0.02, -0.15, 0), 1.3);
    // Live ticking wall clock hands
    const now = new Date();
    clkSec.rotation.z = -(now.getSeconds() / 60) * Math.PI * 2;
    clkMin.rotation.z = -((now.getMinutes() + now.getSeconds() / 60) / 60) * Math.PI * 2;
    clkHour.rotation.z = -(((now.getHours() % 12) + now.getMinutes() / 60) / 12) * Math.PI * 2;
    if (st.spray > 0) {
      st.spray -= dt;
      for (let i = 0; i < 6; i++) emit(drops, tmp.copy(st.sprayAt), tv.set((Math.random() - 0.5) * 1.2, Math.random() * 1.1, 0.65 + Math.random()), 1.0);
    }
    if (st.bleed === 1 && Math.random() < dt * 32) emit(puffs, tmp.set(2.6, 0.72, -2.38), tv.set(0.16 + Math.random() * 0.1, 0.05, 0.1), 0.5);
    if (st.bleed === 2 && Math.random() < dt * 32) {
      emit(puffs, tmp.set(2.6, 0.72, -2.38), tv.set(0.15, 0.03, 0.1), 0.4);
      if (Math.random() < 0.45) emit(drops, tmp.set(2.6, 0.72, -2.38), tv.set(0.25, 0.1, 0.1), 0.6);
    }
    if (st.bleed === 3) for (let i = 0; i < 2; i++) emit(drops, tmp.set(2.6, 0.72, -2.38), tv.set(0.32, 0.06, 0.12), 0.8);
    if (st.pumpRun && pump.visible) {
      pump.position.x = 4.26 + (Math.random() - 0.5) * 0.005;
      pump.position.z = 0.76 + (Math.random() - 0.5) * 0.005;
      if (Math.random() < dt * 12) emit(puffs, tmp.set(4.26, 0.22, 0.76), tv.set((Math.random() - 0.5) * 0.08, 0.25, (Math.random() - 0.5) * 0.08), 0.45);
    } else if (pump.visible) {
      pump.position.set(4.26, 0.0, 0.76);
    }
    fan.rotation.x += dt * (st.acOn ? 15 : 0);
    louver.rotation.z = st.acOn ? 0.32 + Math.sin(t * 1.1) * 0.12 : 0;
    led.material.color.set(st.acOn ? 0x38ff94 : 0x2a2d33);
    for (const f of foams) {
      if (f.visible) f.children.forEach((b, i) => {
        const s = 1 + (st.foam[foams.indexOf(f)] ? Math.sin(t * 7 + i) * 0.38 + 0.42 : 0);
        b.scale.setScalar(s);
      });
    }
    for (const sys of [drops, puffs]) {
      const g = sys === drops ? 9.8 : -0.22;
      for (let i = 0; i < ND; i++) {
        if (sys.life[i] <= 0) continue;
        sys.life[i] -= dt; sys.vel[i * 3 + 1] -= g * dt;
        sys.pos[i * 3] += sys.vel[i * 3] * dt; sys.pos[i * 3 + 1] += sys.vel[i * 3 + 1] * dt; sys.pos[i * 3 + 2] += sys.vel[i * 3 + 2] * dt;
        if (sys.pos[i * 3 + 1] < 0.005) { sys.pos[i * 3 + 1] = 0.005; sys.vel[i * 3] *= 0.2; sys.vel[i * 3 + 2] *= 0.2; sys.vel[i * 3 + 1] = 0; }
        if (sys.life[i] <= 0) sys.pos[i * 3 + 1] = -99;
      }
      sys.pts.geometry.attributes.position.needsUpdate = true;
    }
  }

  // ------------------------------------------------------------ 10. HOTSPOTS & HOUSE-FLIPPER RIM OUTLINE
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const link = (id, objs, o = {}) => Object.assign(HS[id], { objs }, o);
  link('l-kol', [lever], { cam: [0.55, 0.65, 0.65], dist: 0.34 });
  link('l-kartus', [cartridge], { cam: [0.65, 0.72, 0.55], dist: 0.30, axis: V3(0, 1, 0) });
  link('l-batarya', [fauc], { cam: [0, 0.38, 1], dist: 0.48 });
  link('l-gider', [drainRing], { cam: [0, 1, 0.55], dist: 0.42 });
  link('l-aramusluk', valveParts, { cam: [0, 0.22, 1], dist: 0.46 });
  link('l-flex', flexMeshes, { cam: [0.22, -0.05, 1], dist: 0.34, lookOffset: V3(0, -0.15, 0.02), axis: V3(0, 1, 0) });
  link('l-sifon', [nut, bottle], { cam: [0, 0.25, 1], dist: 0.36, axis: V3(0, 1, 0) });
  link('k-ekran', [kStrip], { cam: [0, 0, 1], dist: 0.35 });
  link('k-mano', [bezel], { cam: [0, 0, 1], dist: 0.22 });
  link('k-reset', [resetBtn], { cam: [0, 0, 1], dist: 0.24 });
  // Frame BOTH the blue filling valve AND the live 3D analog manometer dial together!
  link('k-dolum', [fillKnob], { cam: [0.16, 0.14, 1], dist: 0.44, lookOffset: V3(0.03, 0.09, 0) });
  link('k-gaz', [gasValve], { cam: [0, 0.08, 1], dist: 0.28 });
  link('k-altvana', isoGroups, { cam: [0, 0.08, 1], dist: 0.42 });
  link('k-rakor', [rakorNut], { cam: [0, 0.48, 1], dist: 0.28, axis: V3(0, 1, 0) });
  link('k-emniyet', [safety], { cam: [0, 0, 1], dist: 0.36 });
  link('p-ust', [radTop], { cam: [0, 0.32, 1], dist: 0.72 });
  link('p-alt', [radBot], { cam: [0, 0.18, 1], dist: 0.72 });
  link('p-purjor', [bleed], { cam: [0.75, 0.28, 1], dist: 0.28, axis: V3(1, 0, 0) });
  link('p-trv', [trvHead, trvPin], { cam: [-0.25, 0.38, 1], dist: 0.30, axis: V3(0, 1, 0) });
  link('a-panel', [panel], { cam: [1, -0.15, 0], dist: 0.65 });
  link('a-filtre', [filters], { cam: [1, 0.04, 0], dist: 0.56 });
  link('a-drenaj', [drainTray], { cam: [1, -0.05, 0], dist: 0.50 });
  link('a-ic', [louver], { cam: [1, -0.35, 0], dist: 0.52 });
  link('a-fis', [plug], { cam: [1, 0, 0.25], dist: 0.28 });
  link('a-kumanda', [remote], { cam: [1, 0, 0], dist: 0.3 });
  link('a-dis', [flare[0], flare[1], port], { cam: [-1, 0.32, 0.45], dist: 0.4 });
  link('a-rakor1', [flare[0]], { cam: [-1, 0.38, 0.52], dist: 0.26, axis: V3(0, 0, 1) });
  link('a-rakor2', [flare[1]], { cam: [-1, 0.38, 0.52], dist: 0.26, axis: V3(0, 0, 1) });
  // Wide technician close-up on service port framing manifold gauges, charging hoses, vacuum pump & R32 digital scale together!
  link('a-servis', [port], { cam: [-1, 0.36, 0.16], dist: 0.92, lookOffset: V3(-0.1, -0.04, -0.05) });
  link('a-etiket', [labelBack], { cam: [-1, 0, 0], dist: 0.3 });

  const _b = new THREE.Box3(), _b2 = new THREE.Box3();
  function focusPoint(id) {
    const hs = HS[id];
    if (!hs.objs?.length) return hs.pos.clone();
    _b.makeEmpty();
    for (const o of hs.objs) { o.updateWorldMatrix(true, true); _b2.setFromObject(o); _b.union(_b2); }
    return _b.getCenter(new THREE.Vector3());
  }
  function meshesOf(id) {
    const out = [];
    for (const o of HS[id]?.objs || []) o.traverse(m => { if (m.isMesh && !m.userData.hull && m.geometry.type !== 'PlaneGeometry') out.push(m); });
    return out;
  }

  // House-Flipper-style pulsing outline (soft cyan normally, bright warm gold when aimed at!)
  const hullMat = new THREE.MeshBasicMaterial({ color: 0x6ce0ff, side: THREE.BackSide, transparent: true, opacity: 0.85, toneMapped: false });
  const aimHullMat = new THREE.MeshBasicMaterial({ color: 0xffca4b, side: THREE.BackSide, transparent: true, opacity: 0.95, toneMapped: false });
  const hulls = {};
  function hullsOf(id) {
    if (hulls[id]) return hulls[id];
    return (hulls[id] = meshesOf(id).map(m => {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const hm = new THREE.Mesh(m.geometry, hullMat);
      hm.userData = { hull: true, id, size: m.geometry.boundingBox.getSize(new THREE.Vector3()), c: m.geometry.boundingBox.getCenter(new THREE.Vector3()) };
      hm.visible = false; hm.castShadow = false; hm.receiveShadow = false; hm.raycast = () => {};
      m.add(hm); return hm;
    }));
  }
  let lit = [], aimedId = null;
  function setHighlight(ids) {
    for (const hm of lit) hm.visible = false;
    lit = [];
    for (const id of ids || []) if (HS[id]) for (const hm of hullsOf(id)) { hm.visible = true; lit.push(hm); }
  }
  function setAimed(id) { aimedId = id; }

  const _wp = new THREE.Vector3(), _ws = new THREE.Vector3();
  function updateOutline(camPos, time) {
    hullMat.opacity = 0.58 + Math.sin(time * 4.5) * 0.24;
    aimHullMat.opacity = 0.86 + Math.sin(time * 8) * 0.12;
    for (const hm of lit) {
      const isAim = hm.userData.id === aimedId;
      hm.material = isAim ? aimHullMat : hullMat;
      const m = hm.parent; m.getWorldPosition(_wp); m.getWorldScale(_ws);
      const w = THREE.MathUtils.clamp(_wp.distanceTo(camPos) * (isAim ? 0.011 : 0.0085), 0.0018, 0.014);
      const { size: sz, c } = hm.userData;
      const k = (a, sc) => { const d = Math.max(a, 0.002); return (d + (2 * w) / Math.max(sc, 1e-3)) / d; };
      const kx = k(sz.x, _ws.x), ky = k(sz.y, _ws.y), kz = k(sz.z, _ws.z);
      hm.scale.set(kx, ky, kz); hm.position.set(c.x * (1 - kx), c.y * (1 - ky), c.z * (1 - kz));
    }
  }

  // ------------------------------------------------------------ 11. FPS WALKING COLLISION BOUNDS
  // Allows free walking inside the apartment + right through the open balcony door onto the balcony!
  const obstacles = [
    // [minX, maxX, minZ, maxZ]
    [-3.55, -0.92, -2.55, -1.66], // kitchen counter + open doors
    [-3.55, -2.72, -1.86, -0.98], // refrigerator
    [-0.65, 1.78, 1.38, 2.55],    // sofa
    [-0.02, 1.12, 0.76, 1.34],    // coffee table (tucked near sofa, clear open central walkway)
    [0.95, 2.7, -2.55, -2.1],     // radiator
    [2.85, 3.5, -2.55, -1.85],    // ficus plant
    [4.28, 5.2, -0.42, 0.72],     // outdoor AC unit on balcony
  ];
  function collide(pos) {
    const r = 0.24;
    // Outer apartment vs balcony boundary (balcony door passage z ∈ [-0.42, 0.74])
    const inDoor = pos.z >= -0.42 && pos.z <= 0.74;
    if (pos.x < -3.5 + r) pos.x = -3.5 + r;
    if (pos.x > 3.5 - r && !inDoor) {
      if (pos.x < 3.65) pos.x = 3.5 - r;
      else {
        // on balcony: clamp z inside balcony railings
        if (pos.z < -1.18 + r) pos.z = -1.18 + r;
        if (pos.z > 1.48 - r) pos.z = 1.48 - r;
        if (pos.x < 3.62 + r) pos.x = 3.62 + r;
      }
    }
    if (pos.x > 5.2 - r) pos.x = 5.2 - r;
    if (pos.x <= 3.6) {
      if (pos.z < -2.45 + r) pos.z = -2.45 + r;
      if (pos.z > 2.55 - r) pos.z = 2.55 - r;
    } else {
      if (pos.z < -1.18 + r) pos.z = -1.18 + r;
      if (pos.z > 1.48 - r) pos.z = 1.48 - r;
    }
    // Push out of furniture AABBs
    for (const [x0, x1, z0, z1] of obstacles) {
      const ex0 = x0 - r, ex1 = x1 + r, ez0 = z0 - r, ez1 = z1 + r;
      if (pos.x > ex0 && pos.x < ex1 && pos.z > ez0 && pos.z < ez1) {
        const dl = pos.x - ex0, dr = ex1 - pos.x, dt2 = pos.z - ez0, db = ez1 - pos.z;
        const m = Math.min(dl, dr, dt2, db);
        if (m === dl) pos.x = ex0;
        else if (m === dr) pos.x = ex1;
        else if (m === dt2) pos.z = ez0;
        else pos.z = ez1;
      }
    }
    return pos;
  }

  return {
    HS, VIEWS, st, reset, focusPoint, meshesOf, setHighlight, setAimed, updateOutline, setups, actions, update, setPressure, drawScale, drawDisplay, collide,
    spray(at, sec = 1.2) { st.sprayAt = at.clone(); st.spray = sec; },
    setBleed(n) { st.bleed = n; },
    setDust(k) { filterMats.forEach(m => { m.opacity = 0.94 * k; }); },
    setGunk(k) { gunk.visible = k > 0.05; gunk.scale.y = Math.max(0.05, k); },
    setDrain(k) { drainSlime.visible = k > 0.05; drainSlime.scale.set(1, Math.max(0.05, k), Math.max(0.1, k)); },
    setFillOpen(on) { tw.fill.target = on ? 1 : 0; },
    setPumpRun(on) { st.pumpRun = !!on; },
    setManiNeedle(k) { maniNeedles[0].rotation.z = -(k * 3.8 - 1.9); maniNeedles[1].rotation.z = -(k * 2.2 - 1.1); },
    footstep() { sfx2.adim(); },
    foamPuff(p, small = false) {
      for (let i = 0; i < (small ? 2 : 10); i++) {
        emit(puffs, tmp.copy(p).add(tv.set((Math.random() - 0.5) * 0.04, (Math.random() - 0.5) * 0.04, 0.02)), tv.set((Math.random() - 0.5) * 0.2, 0.05 + Math.random() * 0.1, 0.15), small ? 0.4 : 0.7);
      }
    },
    turnPart(id, a) {
      if (id === 'l-kartus') cartridge.rotation.y = a;
      else if (id === 'l-sifon') nut.rotation.y = a;
      else if (id === 'l-flex') hotFlexNut.rotation.y = a;
      else if (id === 'p-trv') trvHead.rotation.y = a;
      else if (id === 'k-rakor') rakorNut.rotation.y = a;
      else if (id === 'a-rakor1') flare[0].rotation.y = a;
      else if (id === 'a-rakor2') flare[1].rotation.y = a;
    },
  };
}
