// Motorlu Araçlar Teknolojisi · Arıza Avı — Car Mechanic Simulator-Grade 3D Service Hall.
// 16x14m multi-bay automotive garage, sunlit outdoor yard through 2 wide open bay doors,
// functional 2-post hydraulic lift, hollow-cabin 3D car with real windows, open driver door,
// live illuminated dashboard & rotating cockpit ignition key, and high-detail engine/battery/hose/brake assemblies.
import * as THREE from 'three';
import { textTexture, glowTexture } from '../../core/toon.js';
import { getPBR, createSkyDome, roundedBoxGeo, pipeGeo, contactShadow } from '../../core/pbr.js';
import { sfx2 } from '../../core/audio.js';

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.08, ...o });
const CHROME = () => M(0xe6ebf2, { metalness: 0.92, roughness: 0.14 });
const ALUM = () => M(0xc8cfd8, { metalness: 0.72, roughness: 0.30 });
const BRASS = () => M(0xd4ae4e, { metalness: 0.86, roughness: 0.24 });
const DARK_IRON = () => M(0x2d323a, { metalness: 0.65, roughness: 0.44 });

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

// Active car lift sits centered at x = -1.2, z = 0.0 inside the spacious 16×14m service hall!
const CX = -1.2;

export const VIEWS = {
  garaj: { pos: [CX - 1.75, 1.6, 3.15], look: [CX, 1.05, 0.75] },
  motor: { pos: [CX, 1.6, 2.68], look: [CX, 0.92, 1.12] },
  aku: { pos: [CX + 0.55, 1.6, 2.55], look: [CX + 0.44, 0.88, 1.28] },
  buji: { pos: [CX - 0.08, 1.6, 2.48], look: [CX - 0.04, 0.94, 1.14] },
  kayis: { pos: [CX - 0.65, 1.6, 2.52], look: [CX - 0.38, 0.86, 1.32] },
  hava: { pos: [CX + 0.55, 1.6, 2.42], look: [CX + 0.44, 0.92, 0.94] },
  sigorta: { pos: [CX + 0.78, 1.6, 2.22], look: [CX + 0.55, 0.92, 0.72] },
  su: { pos: [CX - 0.58, 1.6, 2.38], look: [CX - 0.48, 0.92, 0.92] },
  hortum: { pos: [CX - 0.28, 1.58, 2.52], look: [CX - 0.28, 0.92, 1.44] },
  termostat: { pos: [CX - 0.42, 1.56, 2.48], look: [CX - 0.36, 0.96, 1.38] },
  maf: { pos: [CX + 0.44, 1.56, 2.42], look: [CX + 0.36, 1.02, 1.08] },
  // Driver-side view looking cleanly through the outward-opened driver door into the cockpit!
  kabin: { pos: [CX - 1.62, 1.50, -0.58], look: [CX - 0.28, 1.04, 0.28] },
  lift: { pos: [CX - 1.72, 1.48, 1.28], look: [CX - 1.68, 1.32, 0.28] },
  teker: { pos: [CX - 2.08, 1.56, 1.22], look: [CX - 0.86, 1.48, 1.08] },
  fren: { pos: [CX - 1.92, 1.56, 1.18], look: [CX - 0.82, 1.48, 1.08] },
  karter: { pos: [CX - 0.28, 1.52, 2.22], look: [CX, 1.38, 1.15] },
};

export function buildScene(scene, renderer) {
  const HS = {};
  const hs = (id, ad, x, y, z, gorus) => { HS[id] = { id, ad, pos: new THREE.Vector3(x, y, z), gorus }; };
  const anim = [];
  const tween = (apply, init = 0, speed = 5) => { const t = { cur: init, target: init, apply, speed }; anim.push(t); apply(init); return t; };

  // ---- Sky dome outside the two wide open service bay doors
  const sky = createSkyDome({ sunDir: new THREE.Vector3(0.35, 0.62, 0.7).normalize(), radius: 110 });
  scene.add(sky.mesh);

  // ---- Shared PBR Textures
  const concPBR = getPBR('concrete', 8, 7);
  const corrPBR = getPBR('corrugated', 8, 2);
  const tilePBR = getPBR('subway', 9, 2);
  const steelPBR = getPBR('brushedSteel', 2, 2);
  const hotPBR = getPBR('hotSteel', 2, 2);
  const grassPBR = getPBR('grass', 18, 18);
  const stuccoPBR = getPBR('stucco', 4, 3);

  // ------------------------------------------------------------ 1. SPACIOUS 16×14×4.8m MULTI-BAY SERVICE HALL
  const gar = new THREE.Group(); scene.add(gar);
  const floorMat = M(0x747b84, { map: concPBR.map, bumpMap: concPBR.bumpMap, bumpScale: 0.015, roughnessMap: concPBR.roughnessMap, roughness: 0.62 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16.4, 14.4), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; gar.add(floor);

  // Yellow safety bay markings for BOTH service bays!
  const yelMat = M(0xe8ac24, { roughness: 0.52 });
  for (const bx of [CX, 4.4]) {
    for (const sx of [-1.85, 1.85]) box(0.09, 0.005, 5.2, yelMat, bx + sx, 0.003, -0.1, gar, false);
    for (const sz of [-2.7, 2.5]) box(3.79, 0.005, 0.09, yelMat, bx, 0.003, sz, gar, false);
  }
  // Pedestrian walkway lane along rear & center aisle
  box(15.6, 0.004, 0.1, yelMat, 0, 0.002, 4.4, gar, false);

  // Ceiling with exposed steel roof trusses + 8 bright high-bay LED banks
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(16.4, 14.4), M(0x3a414c, { roughness: 0.88 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = 4.8; gar.add(ceil);
  for (let z = -5; z <= 5; z += 2.5) {
    box(16.2, 0.22, 0.14, DARK_IRON(), 0, 4.65, z, gar, false);
  }
  for (const lx of [-4.6, -1.2, 2.2, 5.4]) {
    for (const lz of [-2.4, 2.2]) {
      rbox(0.32, 0.07, 1.65, 0.015, DARK_IRON(), lx, 4.5, lz, gar, false);
      box(0.24, 0.02, 1.55, new THREE.MeshBasicMaterial({ color: 0xf7fbff }), lx, 4.46, lz, gar, false);
    }
  }

  // Walls: lower ceramic tiled shop dado + red accent stripe + upper corrugated steel cladding
  const wallTileMat = M(0xe8ecee, { map: tilePBR.map, bumpMap: tilePBR.bumpMap, bumpScale: 0.01, roughnessMap: tilePBR.roughnessMap, roughness: 0.45 });
  const wallUpMat = M(0x5b6674, { map: corrPBR.map, bumpMap: corrPBR.bumpMap, bumpScale: 0.03, roughnessMap: corrPBR.roughnessMap, metalness: 0.28, roughness: 0.62 });
  // Back wall (z = -7.1)
  box(16.4, 1.55, 0.16, wallTileMat, 0, 0.775, -7.1, gar, false);
  box(16.4, 3.3, 0.16, wallUpMat, 0, 3.2, -7.1, gar, false);
  box(16.4, 0.14, 0.2, M(0xd93829, { roughness: 0.45 }), 0, 1.56, -7.05, gar, false);
  // Left wall (x = -8.1) & Right wall (x = +8.1)
  for (const sx of [-1, 1]) {
    box(0.16, 1.55, 14.4, wallTileMat, sx * 8.1, 0.775, 0, gar, false);
    box(0.16, 3.3, 14.4, wallUpMat, sx * 8.1, 3.2, 0, gar, false);
    box(0.2, 0.14, 14.4, M(0xd93829, { roughness: 0.45 }), sx * 8.05, 1.56, 0, gar, false);
  }
  // Front wall (z = +7.1) with TWO WIDE OPEN GARAGE BAY DOORS (Bay 1: x∈[-3.6, 1.2], Bay 2: x∈[2.2, 6.6], height 3.5m!)
  box(4.6, 4.85, 0.2, wallUpMat, -5.9, 2.42, 7.1, gar, false);
  box(1.0, 4.85, 0.2, wallUpMat, 1.7, 2.42, 7.1, gar, false);
  box(1.6, 4.85, 0.2, wallUpMat, 7.4, 2.42, 7.1, gar, false);
  box(16.4, 1.35, 0.2, wallUpMat, 0, 4.18, 7.1, gar, false);
  // Rolled-up sectional door housings above both bay openings
  for (const [dx, dw] of [[-1.2, 4.8], [4.4, 4.4]]) {
    rbox(dw, 0.34, 0.28, 0.02, M(0x7c8490, { metalness: 0.5, roughness: 0.4 }), dx, 3.46, 6.96, gar, false);
    for (const bx of [dx - dw / 2 + 0.05, dx + dw / 2 - 0.05]) {
      cyl(0.08, 0.9, yelMat, bx, 0.45, 6.82, gar, 12);
    }
  }

  // ---- RICH SUNLIT OUTDOOR SERVICE YARD VISIBLE THROUGH THE TWO OPEN BAY DOORS!
  const outGrp = new THREE.Group(); scene.add(outGrp);
  const outGround = new THREE.Mesh(new THREE.PlaneGeometry(140, 110), M(0x8a9676, { map: grassPBR.map, roughness: 0.95 }));
  outGround.rotation.x = -Math.PI / 2; outGround.position.set(0, -0.04, 52); outGrp.add(outGround);
  const outYard = new THREE.Mesh(new THREE.PlaneGeometry(46, 26), M(0x464b52, { map: concPBR.map, roughness: 0.9 }));
  outYard.rotation.x = -Math.PI / 2; outYard.position.set(0, -0.01, 20); outYard.receiveShadow = true; outGrp.add(outYard);
  // White parking stall lines outside in the sunlit yard
  for (let px = -12; px <= 12; px += 3.2) {
    const sl = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 4.8), M(0xe6e4dc)); sl.rotation.x = -Math.PI / 2; sl.position.set(px, 0.01, 21); outGrp.add(sl);
  }
  // Parked waiting customer car outside in the sunlight!
  const parkCar = new THREE.Group(); parkCar.position.set(4.5, 0, 21.5); parkCar.rotation.y = 0.25; outGrp.add(parkCar);
  rbox(1.7, 0.62, 3.8, 0.14, M(0x2d5488, { metalness: 0.45, roughness: 0.25 }), 0, 0.62, 0, parkCar);
  rbox(1.48, 0.52, 1.85, 0.12, M(0x2d5488, { metalness: 0.45, roughness: 0.25 }), 0, 1.15, -0.25, parkCar);
  rbox(1.52, 0.36, 1.65, 0.04, M(0x1e2c3a, { roughness: 0.1, metalness: 0.3 }), 0, 1.16, -0.25, parkCar);
  for (const [wx, wz] of [[-0.82, 1.2], [0.82, 1.2], [-0.82, -1.2], [0.82, -1.2]]) {
    cyl(0.32, 0.22, M(0x1b1d22), wx, 0.32, wz, parkCar, 16).rotation.z = Math.PI / 2;
  }
  // School perimeter wall, lush courtyard trees & distant campus buildings outside!
  box(64, 1.8, 0.4, M(0xe5ddd0, { map: stuccoPBR.map, roughness: 0.88 }), 0, 0.9, 32, outGrp, false);
  for (const [bx, bz, bw, bh, bd, col] of [[-18, 44, 14, 10, 9, 0xe4dcd0], [16, 46, 16, 11, 9, 0xd9d2c6], [0, 52, 22, 12, 10, 0xe8e0d2]]) {
    box(bw, bh, bd, M(col, { map: stuccoPBR.map, roughness: 0.88 }), bx, bh / 2, bz, outGrp, false);
  }
  for (const [tx, tz] of [[-12, 29], [-4, 30.5], [7, 29.5], [15, 28], [-19, 25], [20, 26]]) {
    const tg = new THREE.Group(); tg.position.set(tx, 0, tz); outGrp.add(tg);
    cyl(0.18, 2.8, M(0x5a4332, { roughness: 0.92 }), 0, 1.4, 0, tg, 10, 0.26);
    for (const [cx, cy, cz, cr, cc] of [[0, 3.6, 0, 1.7, 0x3b6834], [-0.9, 3.2, 0.5, 1.2, 0x48783e], [0.9, 3.3, -0.4, 1.25, 0x325a2c]]) {
      const crw = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 2), M(cc, { roughness: 0.9 }));
      crw.position.set(cx, cy, cz); crw.scale.set(1.12, 0.85, 1.06); tg.add(crw);
    }
  }

  // ---- WORKSHOP EQUIPMENT & PROPS (Tool Chest, Diagnostic Cart, Parts Shelves, Oil Jugs, Tire Rack, Air Compressor!)
  // Red Rolling Mechanic Tool Chest right beside Bay 1
  const chest = new THREE.Group(); chest.position.set(CX + 2.75, 0, 1.65); chest.rotation.y = -0.32; gar.add(chest);
  rbox(1.02, 0.98, 0.54, 0.02, M(0xc82b24, { metalness: 0.35, roughness: 0.3 }), 0, 0.54, 0, chest);
  for (let i = 0; i < 5; i++) {
    rbox(0.9, 0.135, 0.025, 0.005, M(0xd8342c, { roughness: 0.3 }), 0, 0.2 + i * 0.165, 0.275, chest);
    box(0.82, 0.016, 0.02, CHROME(), 0, 0.24 + i * 0.165, 0.29, chest, false);
  }
  rbox(1.04, 0.035, 0.55, 0.006, DARK_IRON(), 0, 1.04, 0, chest);

  // Rolling Diagnostic Oscilloscope / OBD Cart beside driver door
  const diagCart = new THREE.Group(); diagCart.position.set(CX - 3.05, 0, 1.85); diagCart.rotation.y = 0.45; gar.add(diagCart);
  rbox(0.64, 1.05, 0.48, 0.02, M(0x234a80, { roughness: 0.4 }), 0, 0.56, 0, diagCart);
  rbox(0.54, 0.36, 0.04, 0.01, DARK_IRON(), 0, 1.28, -0.05, diagCart);
  const diagScr = canvasPlane(0.48, 0.3, 256, 160);
  {
    const g = diagScr.ctx; g.fillStyle = '#0a1420'; g.fillRect(0, 0, 256, 160);
    g.strokeStyle = '#38d888'; g.lineWidth = 3; g.beginPath();
    for (let x = 10; x < 246; x += 4) g.lineTo(x, 85 + Math.sin(x * 0.12) * 28 + Math.cos(x * 0.31) * 12);
    g.stroke();
    g.fillStyle = '#7fd3ff'; g.font = 'bold 20px monospace'; g.fillText('OBD-II DIAGNOSTICS', 18, 28);
    diagScr.tex.needsUpdate = true;
  }
  diagScr.mesh.position.set(0, 1.28, -0.025); diagCart.add(diagScr.mesh);

  // Heavy Parts Shelving along back wall stocked with 5W-30 Oil Jugs, Spare Batteries & Tires!
  const shelf = new THREE.Group(); shelf.position.set(3.8, 0, -6.45); gar.add(shelf);
  for (const sx of [-1.8, 0, 1.8]) for (const sz of [-0.28, 0.28]) box(0.05, 2.3, 0.05, DARK_IRON(), sx, 1.15, sz, shelf);
  for (const sy of [0.45, 1.1, 1.75, 2.28]) box(3.65, 0.04, 0.62, M(0x9a7a52, { roughness: 0.85 }), 0, sy, 0, shelf);
  // Oil jugs on shelf
  for (let i = 0; i < 6; i++) {
    rbox(0.18, 0.28, 0.11, 0.02, M([0xe6a820, 0x2668c8, 0xc83228][i % 3], { roughness: 0.4 }), -1.4 + i * 0.26, 1.26, 0, shelf);
  }
  // Spare batteries on lower shelf
  for (let i = 0; i < 3; i++) rbox(0.28, 0.22, 0.2, 0.015, M(0x1f232a), 0.35 + i * 0.45, 0.58, 0, shelf);
  // Blue upright Air Compressor in back-left corner
  const comp = new THREE.Group(); comp.position.set(-6.8, 0, -6.0); gar.add(comp);
  cyl(0.28, 1.15, M(0x1e5ea8, { metalness: 0.4, roughness: 0.32 }), 0, 0.65, 0, comp, 20);
  cyl(0.18, 0.35, DARK_IRON(), 0, 1.4, 0, comp, 16);

  // Bay 2 Tire Changer & Wheel Rack on right side of hall
  const tireRack = new THREE.Group(); tireRack.position.set(7.45, 0, -1.2); gar.add(tireRack);
  for (let i = 0; i < 5; i++) {
    const tr = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.12, 12, 22), M(0x1e2026, { roughness: 0.88 }));
    tr.position.set(0, 1.95, -0.9 + i * 0.42); tr.rotation.y = Math.PI / 2; tr.castShadow = true; tireRack.add(tr);
  }
  // Workbench along left wall
  rbox(0.75, 0.9, 3.2, 0.02, M(0x88623c, { roughness: 0.78 }), -7.55, 0.45, -1.4, gar);

  // Workshop Wall Banner ("OTOMOTİV TEKNOLOJİSİ · ELEKTROMEKANİK")
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 0.96),
    M(0xffffff, { map: textTexture('OTOMOTİV TEKNOLOJİSİ · ELEKTROMEKANİK', { w: 1500, h: 240, bg: '#16202c', fg: '#f8fafc', size: 64, stroke: null, border: '#d93829' }), roughness: 0.36 })
  );
  banner.position.set(CX, 3.15, -6.98); gar.add(banner);

  // Red Oil Catch Pan (appears under oil pan when `tava` equipped!)
  const oilPanProp = new THREE.Group(); oilPanProp.position.set(CX, 0.02, 1.09); gar.add(oilPanProp);
  cyl(0.26, 0.13, M(0xc82b24, { roughness: 0.38 }), 0, 0.065, 0, oilPanProp, 24, 0.22);
  cyl(0.23, 0.02, M(0x12100e, { roughness: 0.1, metalness: 0.1 }), 0, 0.115, 0, oilPanProp, 20);
  oilPanProp.visible = false;

  // ------------------------------------------------------------ 2. FUNCTIONAL 2-POST HYDRAULIC LIFT (Wide stance CX ± 1.68 for snag-free walking!)
  const liftBlue = M(0x215892, { metalness: 0.42, roughness: 0.34 });
  for (const sx of [-1, 1]) {
    rbox(0.28, 3.55, 0.34, 0.02, liftBlue, CX + sx * 1.68, 1.775, 0.05, gar);
    box(0.46, 0.04, 0.50, DARK_IRON(), CX + sx * 1.68, 0.02, 0.05, gar);
  }
  rbox(3.68, 0.18, 0.24, 0.02, liftBlue, CX, 3.48, 0.05, gar);
  // Flush, straight Industrial Lift Control Panel mounted squarely on front face (+Z) of left column (`l-kumanda`)
  const liftBox = new THREE.Group(); liftBox.position.set(CX - 1.68, 1.34, 0.28); gar.add(liftBox);
  rbox(0.24, 0.36, 0.12, 0.015, M(0x232830, { roughness: 0.38, metalness: 0.3 }), 0, 0, 0, liftBox);
  const liftPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.20, 0.075),
    M(0xffffff, { map: textTexture('LİFT KUMANDA', { w: 280, h: 100, bg: '#161b22', fg: '#f5c040', size: 32, stroke: null }), roughness: 0.35 })
  );
  liftPlate.position.set(0, 0.12, 0.062); liftBox.add(liftPlate);
  // Crisp green UP button, red DOWN button & Emergency Stop facing straight forward (+Z)
  cyl(0.026, 0.024, M(0x26c462, { emissive: 0x16803e, emissiveIntensity: 0.55 }), -0.048, 0.02, 0.068, liftBox, 18).rotation.x = Math.PI / 2;
  cyl(0.026, 0.024, M(0xe03a2f, { emissive: 0x8a1c18, emissiveIntensity: 0.45 }), 0.048, 0.02, 0.068, liftBox, 18).rotation.x = Math.PI / 2;
  // Yellow/Red Emergency Stop mushroom switch at bottom
  rbox(0.08, 0.08, 0.014, 0.008, yelMat, 0, -0.095, 0.064, liftBox);
  cyl(0.026, 0.028, M(0xd92520, { roughness: 0.28 }), 0, -0.095, 0.082, liftBox, 18).rotation.x = Math.PI / 2;
  // Yellow Mechanical Safety Lock Latch (`kilit`) on inner face of left column
  const lockLatch = rbox(0.12, 0.18, 0.10, 0.012, yelMat, CX - 1.50, 1.52, 0.18, gar);
  lockLatch.visible = false;

  // ------------------------------------------------------------ 3. HOLLOW-CABIN SCULPTED 3D CAR WITH REAL WINDOWS & COCKPIT!
  const carLift = new THREE.Group(); carLift.position.x = CX; gar.add(carLift);
  const carAO = contactShadow(2.45, 4.45, 0.42); carAO.position.set(CX, 0.01, -0.15); gar.add(carAO);

  // Lift carriages + 4 articulated steel swing arms rising with the car
  for (const sx of [-1, 1]) {
    rbox(0.34, 0.54, 0.4, 0.02, DARK_IRON(), sx * 1.68, 0.38, 0.05, carLift);
    for (const sz of [-0.95, 0.92]) {
      const arm = new THREE.Mesh(pipeGeo([[sx * 1.54, 0.22, 0.05], [sx * 0.72, 0.22, sz]], 0.044, 8, 8), liftBlue);
      arm.castShadow = true; carLift.add(arm);
      cyl(0.078, 0.04, M(0x1b1d22, { roughness: 0.9 }), sx * 0.72, 0.25, sz, carLift, 14);
    }
  }

  const car = new THREE.Group(); car.position.set(0, 0.28, -0.15); carLift.add(car);
  const paintMat = M(0xb82822, { metalness: 0.5, roughness: 0.20 });
  const trimBlack = M(0x1c1f26, { roughness: 0.65 });
  const interiorDark = M(0x23262e, { roughness: 0.85 });
  // REAL transparent tinted automotive safety glass (front windshield, rear glass, passenger glass!)
  const carGlass = new THREE.MeshPhysicalMaterial({
    color: 0xaad0e8, roughness: 0.05, metalness: 0.08, transparent: true, opacity: 0.34, reflectivity: 0.95, clearcoat: 1, side: THREE.DoubleSide,
  });

  // Underbody floorpan + lower chassis rails
  rbox(1.56, 0.12, 3.65, 0.03, DARK_IRON(), 0, 0.07, 0.0, car);
  // Rear trunk section (z ∈ [-1.95, -0.95])
  rbox(1.66, 0.66, 1.02, 0.08, paintMat, 0, 0.45, -1.44, car);
  // Right passenger side lower door wall (solid) + left driver rocker sill (open above y = 0.20 for open driver door!)
  rbox(0.14, 0.62, 1.65, 0.04, paintMat, 0.77, 0.44, -0.14, car); // right passenger door body
  rbox(0.14, 0.16, 1.65, 0.03, paintMat, -0.77, 0.19, -0.14, car); // left rocker sill under open door!
  // Firewall separating engine bay from cabin (z = 0.62)
  box(1.52, 0.68, 0.08, interiorDark, 0, 0.46, 0.62, car);

  // TRUE HOLLOW ROOF + SLENDER PILLARS (A, B, C) + REAL GLASS WINDSHIELD & WINDOWS!
  rbox(1.48, 0.055, 1.72, 0.025, paintMat, 0, 1.32, -0.45, car); // roof panel ONLY (not a giant solid block!)
  // A-pillars (slanted front windshield posts), B-pillars, C-pillars
  for (const sx of [-1, 1]) {
    const aPil = new THREE.Mesh(pipeGeo([[sx * 0.73, 0.74, 0.64], [sx * 0.67, 1.31, 0.28]], 0.032, 8, 8), paintMat);
    aPil.castShadow = true; car.add(aPil);
    const bPil = new THREE.Mesh(pipeGeo([[sx * 0.73, 0.74, -0.42], [sx * 0.67, 1.31, -0.42]], 0.032, 8, 8), trimBlack);
    car.add(bPil);
    const cPil = new THREE.Mesh(pipeGeo([[sx * 0.74, 0.74, -1.62], [sx * 0.67, 1.31, -1.24]], 0.045, 8, 8), paintMat);
    car.add(cPil);
  }
  // Slanted Front Windshield Glass (clearly transparent into cabin!)
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.70), carGlass);
  windshield.position.set(0, 1.03, 0.46); windshield.rotation.x = -0.56; car.add(windshield);
  // Slanted Rear Glass + Tail Lights
  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 0.66), carGlass);
  rearGlass.position.set(0, 1.03, -1.43); rearGlass.rotation.x = 0.56; car.add(rearGlass);
  for (const sx of [-0.62, 0.62]) rbox(0.34, 0.15, 0.08, 0.02, M(0xd82018, { emissive: 0x700c08, emissiveIntensity: 0.4 }), sx, 0.56, -1.94, car);
  // Passenger Right Side Windows (front & rear) + Left Rear Window
  const sideWinR = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.52), carGlass);
  sideWinR.position.set(0.71, 1.02, -0.46); sideWinR.rotation.y = Math.PI / 2; car.add(sideWinR);
  const sideWinLR = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.52), carGlass);
  sideWinLR.position.set(-0.71, 1.02, -0.84); sideWinLR.rotation.y = Math.PI / 2; car.add(sideWinLR);

  // HINGED OPEN DRIVER DOOR — swings CLEANLY OUTWARD (+0.82 rad, AWAY from cockpit & steering wheel!)
  const driverDoor = new THREE.Group(); driverDoor.position.set(-0.78, 0.46, 0.60); driverDoor.rotation.y = +0.82; car.add(driverDoor);
  rbox(0.08, 0.56, 0.96, 0.025, paintMat, 0, 0, -0.48, driverDoor);
  rbox(0.03, 0.48, 0.88, 0.01, interiorDark, 0.045, 0, -0.48, driverDoor); // interior door card
  // Door window frame + glass + wing mirror
  box(0.03, 0.52, 0.035, trimBlack, 0, 0.52, -0.94, driverDoor);
  const doorTop = new THREE.Mesh(pipeGeo([[0, 0.28, -0.02], [0, 0.78, -0.34], [0, 0.78, -0.94]], 0.02, 12, 8), paintMat);
  driverDoor.add(doorTop);
  const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.44), carGlass);
  doorGlass.position.set(0, 0.50, -0.56); doorGlass.rotation.y = Math.PI / 2; driverDoor.add(doorGlass);
  rbox(0.12, 0.08, 0.07, 0.02, paintMat, -0.09, 0.30, -0.14, driverDoor); // side wing mirror

  // ---- 3A. REAL 3D INTERIOR COCKPIT (Seats, Dashboard, Live Glowing Gauges, 3D Steering Wheel & Physical Ignition Key!)
  // Sculpted bucket seats (driver left x=-0.36, passenger right x=+0.36)
  for (const sx of [-0.36, 0.36]) {
    rbox(0.46, 0.14, 0.48, 0.04, interiorDark, sx, 0.24, -0.24, car);
    const back = rbox(0.44, 0.56, 0.13, 0.04, interiorDark, sx, 0.54, -0.46, car); back.rotation.x = -0.18;
    rbox(0.24, 0.16, 0.09, 0.03, interiorDark, sx, 0.88, -0.52, car); // headrest
  }
  // Center console & gear stick
  rbox(0.24, 0.24, 0.96, 0.03, interiorDark, 0, 0.26, 0.04, car);
  cyl(0.012, 0.16, CHROME(), 0, 0.44, 0.12, car, 10);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), trimBlack); knob.position.set(0, 0.52, 0.12); car.add(knob);
  // Full-width Dashboard + Instrument Binnacle Hood
  rbox(1.44, 0.32, 0.42, 0.04, interiorDark, 0, 0.66, 0.44, car);
  rbox(0.42, 0.16, 0.22, 0.03, M(0x1b1e25, { roughness: 0.6 }), -0.36, 0.85, 0.42, car);

  // LIVE ILLUMINATED INSTRUMENT CLUSTER (RPM needle + Speedo + Glowing Warning Icons!)
  const dashDisp = canvasPlane(0.34, 0.12, 384, 136);
  dashDisp.mesh.rotation.y = Math.PI; // faces backward (-Z) toward driver!
  dashDisp.mesh.position.set(-0.36, 0.84, 0.305); car.add(dashDisp.mesh);
  function drawDash(rpm = 0, warns = {}) {
    const g = dashDisp.ctx;
    g.fillStyle = '#090e14'; g.fillRect(0, 0, 384, 136);
    g.strokeStyle = 'rgba(120,180,255,0.28)'; g.lineWidth = 3; g.strokeRect(4, 4, 376, 128);
    // Left dial: RPM tachometer (0..7 x1000)
    const dial = (cx, cy, val01, maxLbl, unit) => {
      g.strokeStyle = '#3c4a5c'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, 46, Math.PI * 0.78, Math.PI * 2.22); g.stroke();
      g.strokeStyle = '#38d8ff'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, 46, Math.PI * 0.78, Math.PI * (0.78 + val01 * 1.44)); g.stroke();
      const ang = Math.PI * (0.78 + val01 * 1.44);
      g.strokeStyle = '#ff4a3d'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ang) * 38, cy + Math.sin(ang) * 38); g.stroke();
      g.fillStyle = '#dce6f2'; g.font = '700 13px monospace'; g.textAlign = 'center';
      g.fillText(unit, cx, cy + 28); g.fillText(maxLbl, cx, cy - 16);
    };
    dial(88, 72, Math.min(1, rpm / 6000), rpm ? `${Math.round(rpm)}` : '0', 'RPM');
    dial(296, 72, 0.02, '0', 'km/h');
    // Center warning lights (Battery, Check Engine, Brake)
    g.font = '900 15px system-ui'; g.textAlign = 'center';
    g.fillStyle = warns.bat ? '#ff4238' : '#1d242e'; g.fillText('🔋 AKÜ', 192, 34);
    g.fillStyle = warns.cel ? '#ffaa28' : '#1d242e'; g.fillText('⚠ MOTOR', 192, 66);
    g.fillStyle = warns.brk ? '#ff4238' : '#1d242e'; g.fillText('(!) FREN', 192, 98);
    g.fillStyle = rpm > 300 ? '#5ef0a0' : '#6c7a8c'; g.font = '700 13px monospace';
    g.fillText(rpm > 300 ? 'ÇALIŞIYOR' : 'KONTAK KAPALI', 192, 124);
    dashDisp.tex.needsUpdate = true;
  }

  // 3D Steering Column + 3-Spoke Steering Wheel + PHYSICAL ROTATING IGNITION KEY (`m-kontak`) + OBD-II PORT (`m-obd`)!
  const steerCol = cyl(0.036, 0.24, trimBlack, -0.36, 0.72, 0.24, car, 14); steerCol.rotation.x = Math.PI / 2 - 0.26;
  const wheelGrp = new THREE.Group(); wheelGrp.position.set(-0.36, 0.76, 0.11); wheelGrp.rotation.x = -0.26; car.add(wheelGrp);
  const swRim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.018, 10, 28), trimBlack); wheelGrp.add(swRim);
  cyl(0.052, 0.032, M(0x282d35), 0, 0, 0, wheelGrp, 16).rotation.x = Math.PI / 2;
  for (const a of [0, Math.PI, -Math.PI / 2]) {
    const sp = box(0.022, 0.14, 0.016, M(0x8a929e, { metalness: 0.7 }), Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0, wheelGrp, false);
    sp.rotation.z = a - Math.PI / 2;
  }
  // Physical Ignition Lock Cylinder & Rotating Key facing straight toward driver (-Z) right beside steering wheel (`m-kontak`)!
  const ignGrp = new THREE.Group(); ignGrp.position.set(-0.14, 0.77, 0.22); car.add(ignGrp);
  // Chrome ignition bezel + glowing illumination ring + barrel facing -Z
  const ignRing = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.007, 10, 24), CHROME()); ignGrp.add(ignRing);
  const ignHalo = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.003, 8, 20), M(0x52d6ff, { emissive: 0x38c0ff, emissiveIntensity: 1.1 }));
  ignHalo.position.z = -0.004; ignGrp.add(ignHalo);
  cyl(0.022, 0.036, DARK_IRON(), 0, 0, 0.012, ignGrp, 16).rotation.x = Math.PI / 2;
  // Rotating key sticking straight out toward the driver (-Z) so you clearly watch it twist clockwise!
  const ignKey = new THREE.Group(); ignKey.position.set(0, 0, -0.012); ignGrp.add(ignKey);
  box(0.006, 0.014, 0.044, CHROME(), 0, 0, -0.016, ignKey);
  rbox(0.016, 0.044, 0.052, 0.006, M(0x1b2028, { roughness: 0.32 }), 0, 0, -0.056, ignKey);
  // Silver key-fob trim + brass ring + bright red key tag dangling cleanly in open view
  box(0.018, 0.012, 0.018, CHROME(), 0, 0.006, -0.054, ignKey);
  const keyRing = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.003, 8, 16), M(0xf2be38, { metalness: 0.88, roughness: 0.18 }));
  keyRing.rotation.y = Math.PI / 2; keyRing.position.set(0, -0.004, -0.088); ignKey.add(keyRing);
  rbox(0.008, 0.034, 0.026, 0.004, M(0xe0352b, { roughness: 0.3 }), 0, -0.018, -0.106, ignKey);
  // HIGH-VISIBILITY ILLUMINATED 16-PIN OBD-II DIAGNOSTIC PORT under left dash angled cleanly toward open driver door (`m-obd`)!
  const obdPort = new THREE.Group(); obdPort.position.set(-0.56, 0.60, 0.27); obdPort.rotation.y = 0.35; car.add(obdPort);
  rbox(0.095, 0.056, 0.048, 0.008, M(0x1e66e0, { emissive: 0x2688ff, emissiveIntensity: 0.95 }), 0, 0, 0, obdPort);
  rbox(0.072, 0.034, 0.016, 0.004, M(0x0b1220, { roughness: 0.4 }), 0, 0, -0.022, obdPort);
  const obdLed = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.005, 8, 20), M(0x52e0ff, { emissive: 0x38d0ff, emissiveIntensity: 1.4 }));
  obdLed.position.z = -0.024; obdPort.add(obdLed);

  // ---- 3B. FRONT FENDERS WITH REAL WHEEL-ARCH CUTOUTS + PROPPED OPEN HOOD
  for (const sx of [-1, 1]) {
    rbox(0.22, 0.18, 1.24, 0.04, paintMat, sx * 0.72, 0.63, 1.22, car);
    rbox(0.22, 0.42, 0.28, 0.04, paintMat, sx * 0.72, 0.37, 0.72, car);
    rbox(0.22, 0.42, 0.26, 0.04, paintMat, sx * 0.72, 0.37, 1.71, car);
    box(0.08, 0.46, 0.74, trimBlack, sx * 0.58, 0.32, 1.22, car, false);
  }
  rbox(1.66, 0.34, 0.22, 0.06, paintMat, 0, 0.24, 1.84, car);
  rbox(0.84, 0.18, 0.08, 0.02, trimBlack, 0, 0.42, 1.86, car);
  const hlMat = M(0xfff7e0, { emissive: 0xffe4a0, emissiveIntensity: 0.55, roughness: 0.12 });
  for (const sx of [-0.62, 0.62]) rbox(0.32, 0.16, 0.12, 0.03, hlMat, sx, 0.46, 1.84, car);

  const hood = new THREE.Group(); hood.position.set(0, 0.74, 0.62); hood.rotation.x = -0.94; car.add(hood);
  rbox(1.42, 0.045, 1.2, 0.02, paintMat, 0, 0, 0.6, hood);
  car.add(new THREE.Mesh(pipeGeo([[0.64, 0.72, 1.48], [0.64, 1.44, 1.15]], 0.008, 8, 8), DARK_IRON()));
  const bayLight = new THREE.PointLight(0xfff6e8, 1.25, 2.6, 1.5); bayLight.position.set(0, 1.4, 1.28); car.add(bayLight);

  // ---- 3C. HIGH-DETAIL ENGINE BAY (Car Mechanic Simulator Level!)
  const eng = new THREE.Group(); eng.position.set(0, 0.24, 1.25); car.add(eng);
  const engBlock = new THREE.Group(); eng.add(engBlock);
  rbox(0.60, 0.34, 0.42, 0.03, M(0x525862, { map: hotPBR.map, metalness: 0.6, roughness: 0.48 }), 0, 0.18, 0, engBlock);
  rbox(0.56, 0.11, 0.34, 0.025, ALUM(), 0, 0.39, 0, engBlock);
  // Crisp DOHC 16V valve cover badge
  const vcBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.07), M(0xffffff, { map: textTexture('DOHC 16V', { w: 384, h: 84, bg: '#1e2228', fg: '#e6ebf0', size: 54, stroke: null }), roughness: 0.35 }));
  vcBadge.rotation.x = -Math.PI / 2; vcBadge.position.set(-0.04, 0.448, 0.09); engBlock.add(vcBadge);

  const oilCap = cyl(0.038, 0.028, M(0x1c2026, { roughness: 0.4 }), 0.19, 0.46, 0.06, engBlock, 18);
  const dipstick = new THREE.Group(); dipstick.position.set(0.08, 0.44, 0.2); engBlock.add(dipstick);
  cyl(0.006, 0.14, DARK_IRON(), 0, -0.04, 0, dipstick, 8);
  const dipRing = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 18), M(0xf0bd22, { roughness: 0.35 }));
  dipRing.position.y = 0.04; dipstick.add(dipRing);

  // 4 Realistic Coil-on-Plug (COP) Pencil Ignition Coils + Multi-Part Porcelain Spark Plug (`m-bobin`, `m-buji`)!
  const coils = [];
  for (let i = 0; i < 4; i++) {
    const cx = -0.19 + i * 0.115;
    // Recessed machined spark plug well ring on valve cover
    const wellRim = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.005, 8, 20), DARK_IRON());
    wellRim.rotation.x = Math.PI / 2; wellRim.position.set(cx, 0.448, -0.02); engBlock.add(wellRim);
    cyl(0.023, 0.012, M(0x0b0d11, { roughness: 0.95 }), cx, 0.443, -0.02, engBlock, 16);

    const cg = new THREE.Group(); cg.position.set(cx, 0.452, -0.02); engBlock.add(cg);
    // Molded Coil-on-Plug top housing + angled 3-pin connector + grey latch + hold-down flange + 10mm bolt
    cyl(0.024, 0.028, M(0x1e2228, { roughness: 0.4 }), 0, 0.016, 0, cg, 16);
    rbox(0.056, 0.026, 0.068, 0.008, M(0x232730, { roughness: 0.38 }), 0, 0.032, -0.01, cg);
    // Red high-voltage epoxy potting cap on coil top
    rbox(0.034, 0.006, 0.034, 0.003, M(0xb82822, { roughness: 0.32 }), 0, 0.046, 0, cg);
    // 3-pin electrical plug + release tab + wire bundle
    rbox(0.032, 0.022, 0.026, 0.004, M(0x2e3542, { roughness: 0.48 }), 0, 0.032, -0.052, cg);
    box(0.014, 0.005, 0.012, M(0x9aa4b2), 0, 0.044, -0.052, cg, false);
    // 10mm chrome hold-down ear + hex bolt
    rbox(0.022, 0.010, 0.026, 0.004, M(0x232730), 0, 0.012, 0.034, cg);
    cyl(0.0075, 0.014, CHROME(), 0, 0.022, 0.038, cg, 6);
    // Long tapered ribbed rubber spark-plug boot shaft descending into cylinder head well
    cyl(0.016, 0.088, M(0x191c22, { roughness: 0.85 }), 0, -0.044, 0, cg, 14, 0.012);
    for (let r = 0; r < 3; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0025, 6, 14), M(0x191c22, { roughness: 0.85 }));
      rib.rotation.x = Math.PI / 2; rib.position.y = -0.02 - r * 0.018; cg.add(rib);
    }
    coils.push(cg);
  }
  const targetCoil = coils[1];

  // TRUE MULTI-PART 3D AUTOMOTIVE SPARK PLUG (`m-buji`) — Brass terminal, ribbed white ceramic w/ blue NGK bands, 16mm hex, gasket, M14 threads & L-electrode!
  const sparkPlug = new THREE.Group(); sparkPlug.position.set(-0.075, 0.39, -0.02); engBlock.add(sparkPlug);
  // Knurled brass terminal nut on top
  cyl(0.0048, 0.016, BRASS(), 0, 0.098, 0, sparkPlug, 12);
  // White porcelain ceramic insulator + 5 ceramic flashover ribs + 2 crisp cobalt-blue bands
  const ceramicMat = M(0xf6f7f4, { roughness: 0.16, metalness: 0.04 });
  const blueBandMat = M(0x1b5ec8, { roughness: 0.22 });
  cyl(0.0085, 0.052, ceramicMat, 0, 0.066, 0, sparkPlug, 18, 0.0105);
  for (let r = 0; r < 4; r++) {
    const cr = new THREE.Mesh(new THREE.TorusGeometry(0.0094, 0.002, 8, 18), ceramicMat);
    cr.rotation.x = Math.PI / 2; cr.position.y = 0.072 + r * 0.0055; sparkPlug.add(cr);
  }
  cyl(0.0102, 0.005, blueBandMat, 0, 0.056, 0, sparkPlug, 18);
  cyl(0.0104, 0.003, blueBandMat, 0, 0.048, 0, sparkPlug, 18);
  // Machined 16mm chrome hex nut + steel crush washer gasket
  cyl(0.0155, 0.022, CHROME(), 0, 0.032, 0, sparkPlug, 6);
  const crushWasher = new THREE.Mesh(new THREE.TorusGeometry(0.0135, 0.0026, 8, 18), ALUM());
  crushWasher.rotation.x = Math.PI / 2; crushWasher.position.y = 0.018; sparkPlug.add(crushWasher);
  // M14 threaded steel reach with real helical-look thread rings
  cyl(0.0105, 0.032, M(0x6c7480, { metalness: 0.82, roughness: 0.32 }), 0, 0.001, 0, sparkPlug, 16);
  for (let t = 0; t < 5; t++) {
    const tr = new THREE.Mesh(new THREE.TorusGeometry(0.0108, 0.0013, 6, 16), M(0x8c94a0, { metalness: 0.85, roughness: 0.25 }));
    tr.rotation.x = Math.PI / 2; tr.position.y = -0.011 + t * 0.0052; sparkPlug.add(tr);
  }
  // Visible Center Tip + Curved L-Shaped Ground Strap Electrode (dark soot when fouled, bright iridium when new!)
  const plugTipMat = M(0x2b231d, { metalness: 0.45, roughness: 0.78 });
  cyl(0.0035, 0.009, plugTipMat, 0, -0.019, 0, sparkPlug, 10); // center electrode
  const groundStrap = new THREE.Mesh(pipeGeo([[0.008, -0.014, 0], [0.008, -0.025, 0], [0.001, -0.026, 0]], 0.0022, 8, 8), plugTipMat);
  sparkPlug.add(groundStrap);

  // HIGH-DETAIL 12V CAR BATTERY (`m-aku`, `m-eksi`, `m-arti`) — 6 cell caps, spec sticker, split-ring metallic clamps, 10mm hex clamping nuts & braided cables!
  const batGrp = new THREE.Group(); batGrp.position.set(0.45, 0.22, 0.24); eng.add(batGrp);
  const batBody = rbox(0.28, 0.22, 0.19, 0.016, M(0x1b1e24, { roughness: 0.42 }), 0, 0.11, 0, batGrp);
  const batTop = rbox(0.286, 0.028, 0.196, 0.006, M(0x224c84, { roughness: 0.36 }), 0, 0.222, 0, batGrp);
  // 6 molded cell filler caps + crisp printed battery spec label
  for (let i = 0; i < 6; i++) cyl(0.012, 0.008, M(0x14171c), -0.105 + i * 0.042, 0.238, -0.045, batGrp, 12);
  const batSticker = new THREE.Mesh(
    new THREE.PlaneGeometry(0.19, 0.065),
    M(0xffffff, { map: textTexture('12V 60Ah · 540A', { w: 320, h: 110, bg: '#f4f6f8', fg: '#163a6c', size: 40, stroke: null, border: '#224c84' }), roughness: 0.35 })
  );
  batSticker.rotation.x = -Math.PI / 2; batSticker.position.set(0, 0.238, 0.045); batGrp.add(batSticker);
  // Metal hold-down bar across center of battery
  box(0.032, 0.014, 0.21, DARK_IRON(), 0, 0.24, 0, batGrp);

  // Detailed Negative (−) Lead Post + Split-Ring Brass/Steel Clamp + Protruding 10mm Hex Clamping Nut + Ground Cable!
  const negFixedPost = cyl(0.011, 0.032, M(0xaab0b8, { metalness: 0.85, roughness: 0.35 }), -0.095, 0.246, 0.055, batGrp, 16);
  const negClamp = new THREE.Group(); negClamp.position.set(-0.095, 0.248, 0.055); batGrp.add(negClamp);
  const negRing = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0065, 8, 20), M(0x7c8490, { metalness: 0.85, roughness: 0.32 }));
  negRing.rotation.x = Math.PI / 2; negClamp.add(negRing);
  rbox(0.022, 0.016, 0.028, 0.003, M(0x6e7682, { metalness: 0.82 }), 0, 0, 0.022, negClamp); // clamp lug ears
  const negNut = cyl(0.011, 0.016, BRASS(), 0, 0.015, 0.022, negClamp, 6); // 10mm brass hex nut ON TOP (ratchet wrench engages cleanly!)
  // Thick black braided ground cable running from negative clamp to chassis
  batGrp.add(new THREE.Mesh(pipeGeo([[-0.095, 0.245, 0.08], [-0.14, 0.22, 0.14], [-0.18, 0.14, 0.16]], 0.0085, 12, 8), M(0x16181c, { roughness: 0.72 })));

  // Detailed Positive (+) Lead Post + Flip-Up Red Boot + Split-Ring Clamp + 10mm Hex Nut + Red Starter Cable!
  const posFixedPost = cyl(0.011, 0.032, M(0xaab0b8, { metalness: 0.85, roughness: 0.35 }), 0.095, 0.246, 0.055, batGrp, 16);
  const posClamp = new THREE.Group(); posClamp.position.set(0.095, 0.248, 0.055); batGrp.add(posClamp);
  const posRing = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0065, 8, 20), BRASS());
  posRing.rotation.x = Math.PI / 2; posClamp.add(posRing);
  rbox(0.022, 0.016, 0.028, 0.003, BRASS(), 0, 0, 0.022, posClamp);
  const posNut = cyl(0.011, 0.016, CHROME(), 0, 0.015, 0.022, posClamp, 6); // 10mm chrome hex nut ON TOP!
  const posBoot = rbox(0.036, 0.022, 0.044, 0.006, M(0xd62e26, { roughness: 0.45 }), 0, 0.018, -0.022, posClamp); // hinged red protective collar behind nut!
  batGrp.add(new THREE.Mesh(pipeGeo([[0.095, 0.245, 0.08], [0.14, 0.22, 0.13], [0.06, 0.12, 0.15]], 0.009, 12, 8), M(0xc82b24, { roughness: 0.65 })));

  // Alternator + Crank Pulleys + Serpentine V-Belt & Tensioner Bolt (`m-kayis`)
  const beltGrp = new THREE.Group(); beltGrp.position.set(-0.37, 0.26, 0.12); eng.add(beltGrp);
  const p1 = cyl(0.068, 0.035, ALUM(), 0, 0.08, -0.05, beltGrp, 20); p1.rotation.z = Math.PI / 2;
  const p2 = cyl(0.078, 0.038, DARK_IRON(), 0, -0.1, 0.04, beltGrp, 20); p2.rotation.z = Math.PI / 2;
  const tensBolt = cyl(0.016, 0.032, BRASS(), -0.024, -0.01, 0.14, beltGrp, 6); tensBolt.rotation.z = Math.PI / 2;
  const vBelt = new THREE.Mesh(
    pipeGeo([[0, 0.14, -0.05], [0, 0.04, 0.14], [0, -0.16, 0.04], [0, -0.02, -0.12], [0, 0.14, -0.05]], 0.012, 28, 10),
    M(0x1b1d22, { roughness: 0.85 })
  );
  beltGrp.add(vBelt);

  // Air Filter Housing (`m-hava`) + MAF Sensor (`m-maf`) + Fuse Box (`m-sigorta`)
  const airGrp = new THREE.Group(); airGrp.position.set(0.45, 0.26, -0.18); eng.add(airGrp);
  rbox(0.28, 0.15, 0.28, 0.016, M(0x23272f, { roughness: 0.55 }), 0, 0.075, 0, airGrp);
  const airFilterMat = M(0xe8c860, { roughness: 0.92 });
  const airFilter = rbox(0.23, 0.055, 0.23, 0.008, airFilterMat, 0, 0.12, 0, airGrp);
  const airDirt = box(0.22, 0.012, 0.22, M(0x28221a, { transparent: true, opacity: 0.92, roughness: 1 }), 0, 0.152, 0, airGrp, false);
  const airLid = new THREE.Group(); airLid.position.set(0, 0.16, -0.14); airGrp.add(airLid);
  rbox(0.29, 0.035, 0.29, 0.012, M(0x2a2f38, { roughness: 0.48 }), 0, 0, 0.14, airLid);

  // CLEAR, OPEN-AIR CORRUGATED INTAKE DUCT + MACHINED ALUMINUM MAF SENSOR HOUSING (`m-maf`)!
  const intakePipe = new THREE.Mesh(pipeGeo([[0.42, 0.39, -0.14], [0.36, 0.45, -0.02], [0.24, 0.44, 0.04]], 0.042, 18, 16), M(0x1f232a, { roughness: 0.68 }));
  eng.add(intakePipe);
  const mafTube = cyl(0.048, 0.125, ALUM(), 0.36, 0.455, -0.02, eng, 20);
  mafTube.rotation.z = Math.PI / 2; mafTube.rotation.y = 0.65;
  for (const dx of [-0.048, 0.048]) {
    const cl = cyl(0.052, 0.014, CHROME(), 0.36 + dx * 0.78, 0.455, -0.02 - dx * 0.62, eng, 20);
    cl.rotation.z = Math.PI / 2; cl.rotation.y = 0.65;
  }
  const mafGrp = new THREE.Group(); mafGrp.position.set(0.36, 0.505, -0.02); eng.add(mafGrp);
  rbox(0.088, 0.030, 0.064, 0.008, M(0x1c212a, { roughness: 0.35 }), 0, 0.010, 0, mafGrp);
  cyl(0.0065, 0.014, CHROME(), -0.032, 0.026, 0, mafGrp, 8);
  cyl(0.0065, 0.014, CHROME(), 0.032, 0.026, 0, mafGrp, 8);
  rbox(0.044, 0.032, 0.038, 0.006, M(0x2874e8, { emissive: 0x164499, emissiveIntensity: 0.45, roughness: 0.3 }), 0, 0.022, 0.042, mafGrp);
  rbox(0.030, 0.068, 0.022, 0.004, M(0x252c36, { roughness: 0.4 }), 0, -0.034, 0, mafGrp);
  const mafDirt = rbox(0.034, 0.042, 0.025, 0.003, M(0x5a4224, { transparent: true, opacity: 0, roughness: 0.95 }), 0, -0.040, 0, mafGrp, false);

  const fuseGrp = new THREE.Group(); fuseGrp.position.set(0.55, 0.28, -0.45); eng.add(fuseGrp);
  rbox(0.2, 0.12, 0.22, 0.012, M(0x22262e, { roughness: 0.48 }), 0, 0.06, 0, fuseGrp);
  const fuseColors = [0xd6362b, 0x2668d4, 0xe8b824, 0x2cb060];
  let blownFuse = null;
  for (let i = 0; i < 4; i++) {
    const f = rbox(0.024, 0.028, 0.042, 0.004, M(fuseColors[i], { roughness: 0.35 }), -0.055 + i * 0.036, 0.125, 0, fuseGrp);
    if (i === 1) blownFuse = f;
  }
  const fuseLid = new THREE.Group(); fuseLid.position.set(0, 0.135, -0.11); fuseGrp.add(fuseLid);
  rbox(0.21, 0.024, 0.23, 0.008, M(0x2b303a, { roughness: 0.45 }), 0, 0, 0.11, fuseLid);

  // Radiator + Upper Hose + REAL STAINLESS WORM-DRIVE CLAMP (`m-hortum`) + OPEN EXTERNAL THERMOSTAT HOUSING (`m-termostat`)!
  rbox(1.12, 0.38, 0.08, 0.016, ALUM(), 0, 0.22, 0.46, eng);
  const coolantHose = new THREE.Mesh(pipeGeo([[-0.28, 0.38, 0.42], [-0.32, 0.42, 0.34], [-0.36, 0.42, 0.24]], 0.026, 16, 12), M(0x1d2026, { roughness: 0.72 }));
  eng.add(coolantHose);
  const clampBand = cyl(0.030, 0.020, CHROME(), -0.29, 0.40, 0.38, eng, 20); clampBand.rotation.x = Math.PI / 2;
  rbox(0.022, 0.016, 0.020, 0.003, CHROME(), -0.29, 0.435, 0.38, eng);
  const clampScrew = cyl(0.0085, 0.026, BRASS(), -0.272, 0.435, 0.38, eng, 6);
  clampScrew.rotation.z = Math.PI / 2;

  // EXTERNAL CAST-ALUMINUM THERMOSTAT HOUSING + COPPER WAX CAPSULE (100% OUTSIDE valve cover & unmistakable!)
  cyl(0.056, 0.048, ALUM(), -0.36, 0.39, 0.24, eng, 20);
  const termoGrp = new THREE.Group(); termoGrp.position.set(-0.36, 0.43, 0.24); eng.add(termoGrp);
  cyl(0.052, 0.034, CHROME(), 0, 0.016, 0, termoGrp, 20, 0.042);
  rbox(0.128, 0.016, 0.044, 0.006, ALUM(), 0, 0.004, 0, termoGrp);
  const termoBolt = cyl(0.013, 0.028, BRASS(), -0.048, 0.024, 0, termoGrp, 6);
  cyl(0.013, 0.028, BRASS(), 0.048, 0.024, 0, termoGrp, 6);
  cyl(0.030, 0.046, M(0xd67c3a, { metalness: 0.85, roughness: 0.26 }), 0, -0.026, 0, termoGrp, 18);
  const termoSpring = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.004, 8, 18), CHROME());
  termoSpring.rotation.x = Math.PI / 2; termoSpring.position.y = -0.036; termoGrp.add(termoSpring);

  const tankGrp = new THREE.Group(); tankGrp.position.set(-0.48, 0.3, -0.22); eng.add(tankGrp);
  const tankShell = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0xf0f4f8, roughness: 0.22, transparent: true, opacity: 0.42 }));
  tankGrp.add(tankShell);
  const coolantLiq = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.11, 20), M(0x28c878, { roughness: 0.15, transparent: true, opacity: 0.85 }));
  coolantLiq.position.y = -0.02; tankGrp.add(coolantLiq);
  const tankCap = cyl(0.036, 0.03, M(0x1f5ec4, { roughness: 0.35 }), 0, 0.115, 0, tankGrp, 16);

  // ---- 3D. UNDERBODY OIL PAN & DRAIN PLUG (`m-tapa`)
  rbox(0.54, 0.14, 0.42, 0.025, DARK_IRON(), 0, -0.02, 1.22, car);
  const drainPlug = cyl(0.022, 0.028, BRASS(), 0.0, -0.1, 1.24, car, 6);

  // ---- 3E. TRUE HOLLOW-TIRE 5-SPOKE SCULPTED ALLOY WHEELS + VENTILATED BRAKE DISC & RED CALIPER (`m-teker`, `m-fren`)
  const tireMat = M(0x1c1e24, { roughness: 0.88 });
  const rimMat = M(0xe0e6ee, { map: steelPBR.map, metalness: 0.88, roughness: 0.18 });
  const barrelMat = M(0x282d36, { metalness: 0.7, roughness: 0.42, side: THREE.DoubleSide });
  function makeWheelMesh() {
    const wg = new THREE.Group();
    // True hollow sculpted rubber tire (Torus) so the alloy spokes sit proudly in the open center!
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.258, 0.088, 16, 36), tireMat);
    tire.rotation.y = Math.PI / 2; tire.scale.set(1, 1, 1.18); tire.castShadow = true; tire.receiveShadow = true; wg.add(tire);
    // Open inner rim barrel + recessed dark back-disc so there's real depth behind the 5 spokes
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.198, 0.198, 0.17, 28, 1, true), barrelMat);
    barrel.rotation.z = Math.PI / 2; wg.add(barrel);
    cyl(0.185, 0.018, M(0x16191f, { roughness: 0.6 }), 0.045, 0, 0, wg, 24).rotation.z = Math.PI / 2;
    // Outer gleaming alloy rim lip
    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.017, 10, 32), rimMat);
    rimRing.rotation.y = Math.PI / 2; rimRing.position.x = -0.095; wg.add(rimRing);
    // Center alloy hub cap
    cyl(0.062, 0.048, rimMat, -0.082, 0, 0, wg, 20).rotation.z = Math.PI / 2;
    cyl(0.026, 0.012, M(0x1d2430, { metalness: 0.5, roughness: 0.3 }), -0.108, 0, 0, wg, 16).rotation.z = Math.PI / 2;
    // 5 crisp sculpted alloy spokes + 5 chrome lug bolts sitting proud on the outer face!
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spoke = rbox(0.024, 0.155, 0.036, 0.007, rimMat, -0.092, Math.cos(a) * 0.118, Math.sin(a) * 0.118, wg);
      spoke.rotation.x = a;
      const lug = cyl(0.012, 0.026, CHROME(), -0.106, Math.cos(a) * 0.046, Math.sin(a) * 0.046, wg, 6);
      lug.rotation.z = Math.PI / 2;
    }
    return wg;
  }
  for (const [wx, wy, wz, flip] of [[0.85, 0.16, 1.22, Math.PI], [-0.85, 0.16, -1.24, 0], [0.85, 0.16, -1.24, Math.PI]]) {
    const w = makeWheelMesh(); w.position.set(wx, wy, wz); w.rotation.y = flip; car.add(w);
  }
  const brakeGrp = new THREE.Group(); brakeGrp.position.set(-0.80, 0.16, 1.22); car.add(brakeGrp);
  const rotor = cyl(0.188, 0.028, M(0xd2d8e0, { map: steelPBR.map, metalness: 0.86, roughness: 0.22 }), 0, 0, 0, brakeGrp, 32);
  rotor.rotation.z = Math.PI / 2;
  cyl(0.075, 0.044, DARK_IRON(), -0.008, 0, 0, brakeGrp, 20).rotation.z = Math.PI / 2;
  const caliper = rbox(0.088, 0.175, 0.118, 0.016, M(0xd93226, { metalness: 0.36, roughness: 0.3 }), -0.01, 0.04, -0.145, brakeGrp);
  const brakePad = rbox(0.034, 0.105, 0.072, 0.006, M(0x525a66, { roughness: 0.75 }), -0.034, 0.04, -0.14, brakeGrp);
  const flWheel = makeWheelMesh(); flWheel.position.set(-0.86, 0.16, 1.22); car.add(flWheel);

  // ---- Hotspot registrations (offset by CX)
  hs('l-kumanda', 'Lift kumandası', CX - 1.68, 1.34, 0.32, 'lift');
  hs('m-aku', '12V Akü', CX + 0.45, 0.80, 1.34, 'aku');
  hs('m-eksi', 'Eksi (−) kutup başı (10mm somun)', CX + 0.355, 0.82, 1.40, 'aku');
  hs('m-arti', 'Artı (+) kutup başı (10mm somun)', CX + 0.545, 0.82, 1.40, 'aku');
  hs('m-bobin', 'Ateşleme bobini', CX - 0.075, 0.99, 1.08, 'buji');
  hs('m-buji', 'Ateşleme bujisi', CX - 0.075, 0.96, 1.08, 'buji');
  hs('m-kayis', 'V-Kayışı ve gergi', CX - 0.37, 0.78, 1.22, 'kayis');
  hs('m-hava', 'Hava filtresi kutusu', CX + 0.45, 0.88, 0.92, 'hava');
  hs('m-sigorta', 'Sigorta kutusu', CX + 0.55, 0.88, 0.65, 'sigorta');
  hs('m-su', 'Soğutma suyu kabı', CX - 0.48, 0.88, 0.88, 'su');
  hs('m-hortum', 'Radyatör hortum kelepçesi', CX - 0.29, 0.94, 1.48, 'hortum');
  hs('m-termostat', 'Termostat gövdesi', CX - 0.36, 0.96, 1.34, 'termostat');
  hs('m-maf', 'MAF hava akış sensörü', CX + 0.36, 1.02, 1.08, 'maf');
  hs('m-cubuk', 'Yağ ölçüm çubuğu', CX + 0.08, 0.98, 1.3, 'motor');
  hs('m-yagkapak', 'Motor yağı dolum kapağı', CX + 0.19, 0.99, 1.16, 'motor');
  hs('m-tapa', 'Karter yağ tapası', CX, 1.36, 1.09, 'karter');
  hs('m-teker', 'Ön sol tekerlek (5 bijon)', CX - 0.86, 1.62, 1.07, 'teker');
  hs('m-fren', 'Ön fren kaliperi & balata', CX - 0.80, 1.62, 1.07, 'fren');
  hs('m-kontak', 'Kontak anahtarı (kabin içi)', CX - 0.27, 1.00, 0.07, 'kabin');
  hs('m-obd', 'OBD-II soketi (direksiyon altı)', CX - 0.58, 0.84, 0.19, 'kabin');

  // ------------------------------------------------------------ 4. PARTICLES
  const ND = 240;
  const mkPts = (color, size, op) => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(ND * 3); for (let i = 0; i < ND; i++) pos[i * 3 + 1] = -99;
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, color, map: glowTexture(), transparent: true, opacity: op, depthWrite: false }));
    pts.frustumCulled = false; scene.add(pts);
    return { pts, pos, vel: new Float32Array(ND * 3), life: new Float32Array(ND), idx: 0 };
  };
  const oilDrops = mkPts(0x1a1510, 0.036, 0.95);
  const greenDrops = mkPts(0x28d678, 0.028, 0.92);
  const sparks = mkPts(0xffc84a, 0.058, 0.98);
  const mist = mkPts(0xdff2ff, 0.06, 0.65);

  function emit(sys, p, v, life) {
    const i = sys.idx++ % ND;
    sys.pos[i * 3] = p.x; sys.pos[i * 3 + 1] = p.y; sys.pos[i * 3 + 2] = p.z;
    sys.vel[i * 3] = v.x; sys.vel[i * 3 + 1] = v.y; sys.vel[i * 3 + 2] = v.z; sys.life[i] = life;
  }
  const tmp = new THREE.Vector3(), tv = new THREE.Vector3();

  // ------------------------------------------------------------ 5. ANIMATED VEHICLE, COCKPIT & LIFT STATE
  const st = { warns: {} };
  const tw = {
    lift: tween(v => { carLift.position.y = v * 1.18; carAO.material.opacity = 0.42 * (1 - v * 0.65); }, 0, 2.0),
    eksi: tween(v => { negClamp.position.y = 0.248 + v * 0.055; negNut.position.y = 0.015 + v * 0.018; }, 0, 5),
    arti: tween(v => { posClamp.position.y = 0.248 + v * 0.055; posNut.position.y = 0.015 + v * 0.018; posBoot.rotation.x = -v * 1.2; }, 0, 5),
    key: tween(v => { ignKey.rotation.z = -v * 1.05; }, 0, 8),
    bobin: tween(v => { targetCoil.position.y = 0.452 + v * 0.16; targetCoil.position.z = -0.02 + v * 0.09; }, 0, 4.5),
    buji: tween(v => { sparkPlug.position.y = 0.39 + v * 0.175; sparkPlug.rotation.y = v * 9; }, 0, 5),
    kayis: tween(v => { vBelt.scale.setScalar(1 - v * 0.12); vBelt.position.y = -v * 0.06; }, 0, 4),
    hava: tween(v => { airLid.rotation.x = -v * 1.35; airFilter.position.y = 0.12 + v * 0.14; }, 0, 4),
    sigorta: tween(v => { fuseLid.rotation.x = -v * 1.4; blownFuse.position.y = 0.125 + v * 0.07; }, 0, 5),
    tapa: tween(v => { drainPlug.position.y = -0.1 - v * 0.04; drainPlug.rotation.y = v * 6; }, 0, 5),
    teker: tween(v => { flWheel.position.x = -0.86 - v * 0.56; flWheel.visible = v < 0.96; }, 0, 3.2),
    balata: tween(v => { brakePad.position.y = 0.04 + v * 0.08; }, 0, 5),
    maf: tween(v => { mafGrp.position.y = 0.505 + v * 0.12; }, 0, 5),
    termo: tween(v => { termoGrp.position.y = 0.43 + v * 0.11; }, 0, 5),
  };

  function reset() {
    Object.assign(st, { running: false, misfire: false, squeal: false, coolantLeak: false, oilDrain: 0, sparkBurst: 0, oilLevel: 0.2, coolantLevel: 0.7, warns: {} });
    for (const k of Object.keys(tw)) { tw[k].target = tw[k].cur = 0; tw[k].apply(0); }
    oilPanProp.visible = false; lockLatch.visible = false;
    airDirt.material.opacity = 0; mafDirt.material.opacity = 0;
    airFilterMat.color.set(0xe8c860); brakePad.material.color.set(0x525a66); plugTipMat.color.set(0x2b231d);
    coolantLiq.scale.y = 0.8; coolantLiq.position.y = -0.02;
    drawDash(0, {});
  }

  const setups = {
    aku: () => { st.running = false; st.warns = { bat: true }; drawDash(0, st.warns); },
    buji: () => { st.running = true; st.misfire = true; st.warns = { cel: true }; drawDash(780, st.warns); },
    vkayis: () => { st.running = true; st.squeal = true; st.warns = { bat: true }; drawDash(850, st.warns); },
    'hava-filtre': () => { airDirt.material.opacity = 0.94; airFilterMat.color.set(0x423a2e); st.warns = { cel: true }; drawDash(0, st.warns); },
    'yag-bakim': () => { st.oilLevel = 0.1; st.warns = { cel: true }; drawDash(0, st.warns); },
    'fren-balata': () => { brakePad.material.color.set(0x7a4230); st.warns = { brk: true }; drawDash(0, st.warns); },
    sigorta: () => { st.running = true; drawDash(850, {}); },
    sogutma: () => { st.coolantLeak = true; setCoolantLevel(0.15); st.warns = { cel: true }; drawDash(0, st.warns); },
    'maf-sensor': () => { st.running = true; st.misfire = true; st.warns = { cel: true }; mafDirt.material.opacity = 0.85; drawDash(720, st.warns); },
    termostat: () => { st.warns = { cel: true }; drawDash(0, st.warns); },
  };

  function setCoolantLevel(k) {
    st.coolantLevel = k;
    coolantLiq.scale.y = Math.max(0.08, k * 1.3);
    coolantLiq.position.y = -0.075 + k * 0.08;
  }

  const actions = {
    liftKaldir() { tw.lift.target = 1; sfx2.lift?.(); },
    liftIndir() { tw.lift.target = 0; lockLatch.visible = false; sfx2.lift?.(); },
    kilit() { lockLatch.visible = true; sfx2.kilit?.(); },
    tava() { oilPanProp.visible = true; },
    kkd() {}, multimetre() {}, obd() {}, lokma() {}, sprey() {},
    eksiSok() { tw.eksi.target = 1; },
    artiSok() { tw.arti.target = 1; },
    artiTak() { tw.arti.target = 0; },
    eksiTak() { tw.eksi.target = 0; },
    marsTest() {
      tw.key.target = 1;
      setTimeout(() => { tw.key.target = 0.5; }, 550);
      st.running = true; st.misfire = false; st.squeal = false; st.warns = {};
      drawDash(900, {});
      sfx2.mars?.();
    },
    kontakKapat() { tw.key.target = 0; st.running = false; st.misfire = false; st.squeal = false; drawDash(0, st.warns); sfx2.fisCek?.(); },
    bobinSok() { tw.bobin.target = 1; },
    bobinTak() { tw.bobin.target = 0; st.misfire = false; },
    bujiSok() { tw.buji.target = 1; },
    bujiTak() { plugTipMat.color.set(0xe2ecf6); tw.buji.target = 0; },
    obdSil() { st.misfire = false; st.warns = {}; drawDash(st.running ? 880 : 0, {}); sfx2.obdBip?.(); },
    kayisSok() { tw.kayis.target = 1; },
    kayisTak() { tw.kayis.target = 0; st.squeal = false; },
    havaAc() { tw.hava.target = 1; },
    havaKapat() { tw.hava.target = 0; airFilterMat.color.set(0xf5dc7a); airDirt.material.opacity = 0; },
    tapaSok() { tw.tapa.target = 1; st.oilDrain = 2.4; },
    tapaTak() { tw.tapa.target = 0; st.oilDrain = 0; },
    tekerSok() { tw.teker.target = 1; },
    tekerTak() { tw.teker.target = 0; },
    balataTak() { tw.balata.cur = 1; tw.balata.target = 0; brakePad.material.color.set(0x28a464); st.warns.brk = false; drawDash(0, st.warns); },
    sigortaSok() { tw.sigorta.target = 1; },
    sigortaTak() { tw.sigorta.target = 0; },
    kelepceSik() { st.coolantLeak = false; },
    mafSok() { tw.maf.target = 1; },
    mafTak() { tw.maf.target = 0; mafDirt.material.opacity = 0; },
    termoSok() { tw.termo.target = 1; },
    termoTak() { tw.termo.target = 0; },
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
    if (st.running) {
      p1.rotation.x += dt * 18; p2.rotation.x += dt * 16;
      const vib = st.misfire ? 0.011 : 0.0018;
      engBlock.position.x = Math.sin(t * (st.misfire ? 34 : 58)) * vib;
      engBlock.position.y = Math.cos(t * (st.misfire ? 28 : 52)) * vib * 0.6;
    } else {
      engBlock.position.set(0, 0, 0);
    }
    if (st.coolantLeak && Math.random() < dt * 3.5) emit(greenDrops, tmp.set(CX - 0.26, 0.84 + carLift.position.y, 1.44), tv.set(0, -0.2, 0), 0.9);
    if (st.oilDrain > 0) {
      st.oilDrain -= dt;
      for (let i = 0; i < 4; i++) emit(oilDrops, tmp.set(CX + (Math.random() - 0.5) * 0.015, 0.18 + carLift.position.y, 1.09), tv.set(0, -0.8, 0), 0.75);
    }
    if (st.sparkBurst > 0) {
      st.sparkBurst -= dt;
      for (let i = 0; i < 5; i++) emit(sparks, tmp.copy(st.sparkAt), tv.set((Math.random() - 0.5) * 1.4, 0.6 + Math.random() * 1.1, (Math.random() - 0.5) * 1.4), 0.45);
    }
    for (const sys of [oilDrops, greenDrops, sparks, mist]) {
      const g = sys === mist ? -0.3 : 9.8;
      for (let i = 0; i < ND; i++) {
        if (sys.life[i] <= 0) continue;
        sys.life[i] -= dt; sys.vel[i * 3 + 1] -= g * dt;
        sys.pos[i * 3] += sys.vel[i * 3] * dt; sys.pos[i * 3 + 1] += sys.vel[i * 3 + 1] * dt; sys.pos[i * 3 + 2] += sys.vel[i * 3 + 2] * dt;
        if (sys.pos[i * 3 + 1] < 0.01) { sys.pos[i * 3 + 1] = 0.01; sys.vel[i * 3] *= 0.2; sys.vel[i * 3 + 2] *= 0.2; sys.vel[i * 3 + 1] = 0; }
        if (sys.life[i] <= 0) sys.pos[i * 3 + 1] = -99;
      }
      sys.pts.geometry.attributes.position.needsUpdate = true;
    }
  }

  // ------------------------------------------------------------ 6. HOTSPOT LINKS WITH EXPLICIT ANTI-CLIP WRENCH DIRECTIONS & COCKPIT CAMERA!
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const link = (id, objs, o = {}) => Object.assign(HS[id], { objs }, o);
  link('l-kumanda', [liftBox], { cam: [-0.10, 0.08, 1.0], dist: 0.48 });
  link('m-aku', [batBody, batTop], { cam: [0.15, 0.78, 0.85], dist: 0.44 });
  // Battery 10mm hex nuts: wrenchDir points OUTWARD toward open front (+Z / -X) — NEVER clips into right fender!
  link('m-eksi', [negClamp], { cam: [-0.15, 0.85, 0.78], dist: 0.24, axis: V3(0, 1, 0), wrenchDir: V3(-0.35, 0, 1) });
  link('m-arti', [posClamp], { cam: [-0.15, 0.85, 0.78], dist: 0.24, axis: V3(0, 1, 0), wrenchDir: V3(-0.35, 0, 1) });
  link('m-bobin', [targetCoil], { cam: [0, 0.85, 0.75], dist: 0.34 });
  link('m-buji', [sparkPlug], { cam: [0, 0.9, 0.65], dist: 0.30, axis: V3(0, 1, 0), wrenchDir: V3(0, 0, 1) });
  link('m-kayis', [tensBolt, vBelt], { cam: [-0.4, 0.55, 0.9], dist: 0.42, axis: V3(1, 0, 0), wrenchDir: V3(0, 1, 0.5) });
  link('m-hava', [airLid, airFilter], { cam: [0.25, 0.85, 0.75], dist: 0.44 });
  link('m-sigorta', [fuseLid, blownFuse], { cam: [0.3, 0.9, 0.65], dist: 0.38 });
  link('m-su', [tankShell, tankCap], { cam: [-0.35, 0.72, 0.82], dist: 0.40 });
  // Radiator hose worm-drive clamp screw: ONLY the brass 7mm screw turns on its X axis, wrench handle up/forward!
  link('m-hortum', [clampBand, clampScrew], { cam: [0.2, 0.75, 0.85], dist: 0.28, axis: V3(1, 0, 0), wrenchDir: V3(0, 0.8, 0.6) });
  link('m-termostat', [termoGrp, termoBolt], { cam: [-0.2, 0.88, 0.72], dist: 0.32, axis: V3(0, 1, 0), wrenchDir: V3(0, 0, 1) });
  link('m-maf', [mafGrp], { cam: [0.18, 0.82, 0.8], dist: 0.34 });
  link('m-cubuk', [dipstick], { cam: [0.1, 0.75, 0.85], dist: 0.36 });
  link('m-yagkapak', [oilCap], { cam: [0.15, 0.88, 0.75], dist: 0.34 });
  link('m-tapa', [drainPlug], { cam: [0, -0.52, 0.88], dist: 0.36, axis: V3(0, 1, 0), wrenchDir: V3(0, 0, 1) });
  link('m-teker', [flWheel], { cam: [-1, 0.12, 0.25], dist: 0.72, axis: V3(1, 0, 0), wrenchDir: V3(0, -1, 0) });
  link('m-fren', [caliper, brakePad], { cam: [-1, 0.15, 0.28], dist: 0.44 });
  // TRUE DRIVER-SEAT COCKPIT VIEW for Ignition Key & OBD-II Port — shows BOTH glowing RPM dashboard AND rotating chrome/red key cleanly unobstructed on Desktop & Mobile!
  link('m-kontak', [ignGrp], { cam: [-0.08, 0.22, -0.97], dist: 0.58, lookOffset: V3(-0.08, 0.04, 0.04) });
  link('m-obd', [obdPort], { cam: [-0.45, 0.28, -0.95], dist: 0.48, lookOffset: V3(0.06, 0.05, 0) });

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
      const w = THREE.MathUtils.clamp(_wp.distanceTo(camPos) * (isAim ? 0.011 : 0.0085), 0.002, 0.015);
      const { size: sz, c } = hm.userData;
      const k = (a, sc) => { const d = Math.max(a, 0.002); return (d + (2 * w) / Math.max(sc, 1e-3)) / d; };
      const kx = k(sz.x, _ws.x), ky = k(sz.y, _ws.y), kz = k(sz.z, _ws.z);
      hm.scale.set(kx, ky, kz); hm.position.set(c.x * (1 - kx), c.y * (1 - ky), c.z * (1 - kz));
    }
  }

  // ---- Spacious 16×14m Garage FPS Collision (allows walking freely across both bays & under the lifted car!)
  function collide(pos) {
    const r = 0.26;
    if (pos.x < -7.8 + r) pos.x = -7.8 + r;
    if (pos.x > 7.8 - r) pos.x = 7.8 - r;
    if (pos.z < -6.8 + r) pos.z = -6.8 + r;
    if (pos.z > 6.7 - r) pos.z = 6.7 - r;
    const obs = [
      [CX - 1.84, CX - 1.52, -0.14, 0.24], // left lift column (wide stance!)
      [CX + 1.52, CX + 1.84, -0.14, 0.24], // right lift column
      [CX + 2.35, CX + 3.35, 1.15, 2.15],  // red rolling tool chest
      [CX - 3.55, CX - 2.75, 1.45, 2.25],  // diagnostic cart
      [1.8, 5.8, -6.9, -6.0],              // parts shelf
    ];
    if (carLift.position.y < 0.72) obs.push([CX - 0.94, CX + 0.94, -2.05, 1.85]);
    for (const [x0, x1, z0, z1] of obs) {
      const ex0 = x0 - r, ex1 = x1 + r, ez0 = z0 - r, ez1 = z1 + r;
      if (pos.x > ex0 && pos.x < ex1 && pos.z > ez0 && pos.z < ez1) {
        const dl = pos.x - ex0, dr = ex1 - pos.x, dt2 = pos.z - ez0, db = ez1 - pos.z;
        const m = Math.min(dl, dr, dt2, db);
        if (m === dl) pos.x = ex0; else if (m === dr) pos.x = ex1; else if (m === dt2) pos.z = ez0; else pos.z = ez1;
      }
    }
    return pos;
  }

  return {
    HS, VIEWS, st, reset, focusPoint, meshesOf, setHighlight, setAimed, updateOutline, setups, actions, update, collide, setCoolantLevel,
    isLiftUp: () => carLift.position.y > 0.7,
    sparkAt(at, sec = 0.8) { st.sparkAt = at.clone(); st.sparkBurst = sec; },
    setAirDirt(k) { airDirt.material.opacity = 0.94 * k; },
    setMafDirt(k) { mafDirt.material.opacity = 0.85 * k; },
    mistPuff(p) {
      for (let i = 0; i < 3; i++) emit(mist, tmp.copy(p).add(tv.set((Math.random() - 0.5) * 0.04, (Math.random() - 0.5) * 0.04, 0.02)), tv.set((Math.random() - 0.5) * 0.2, 0.06, 0.14), 0.45);
    },
    footstep() { sfx2.adim(); },
    turnPart(id, a) {
      // Physically accurate rotation of ONLY the actual fastener / nut / screw!
      if (id === 'm-eksi') negNut.rotation.y = a;
      else if (id === 'm-arti') posNut.rotation.y = a;
      else if (id === 'm-buji') sparkPlug.rotation.y = a;
      else if (id === 'm-kayis') tensBolt.rotation.x = a;
      else if (id === 'm-tapa') drainPlug.rotation.y = a;
      else if (id === 'm-teker') flWheel.rotation.x = a * 0.25;
      else if (id === 'm-hortum') clampScrew.rotation.x = a; // ONLY the brass 7mm worm screw spins cleanly!
      else if (id === 'm-termostat') termoBolt.rotation.y = a;
    },
  };
}
