// Plastik Teknolojisi: Seri Üretim — 3D Industrial Plastic Injection Molding Factory Hall!
// Features: Full animated horizontal hydraulic injection machine (hopper, glowing 3-zone heater barrel,
// clamping platen, 2-half steel mold, sliding polycarbonate safety guard door, live PLC canvas screen,
// output conveyor belt with ejected molded parts, granule silos, overhead gantry & QC workbench).
import * as THREE from 'three';
import { textTexture } from '../../core/toon.js';
import { getPBR, createSkyDome, roundedBoxGeo, pipeGeo, contactShadow } from '../../core/pbr.js';
import { sfx2 } from '../../core/audio.js';

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.1, ...o });
const CHROME = () => M(0xe6ecf4, { metalness: 0.94, roughness: 0.14 });
const STEEL = () => M(0xb4beca, { metalness: 0.78, roughness: 0.28 });
const DARK = () => M(0x232830, { metalness: 0.55, roughness: 0.45 });

function box(w, h, d, mat, x, y, z, p, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; p.add(m); return m;
}
function rbox(w, h, d, r, mat, x, y, z, p, cast = true) {
  const m = new THREE.Mesh(roundedBoxGeo(w, h, d, r), mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; p.add(m); return m;
}
function cyl(r, h, mat, x, y, z, p, seg = 18, r2) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r2 ?? r, h, seg), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m;
}

export const PLASTIK_VIEWS = {
  genel: { pos: [-0.4, 2.05, 4.65], look: [0.1, 1.18, 0.0] },
  huni: { pos: [1.55, 2.35, 2.35], look: [1.35, 1.95, 0.0] },
  kalip: { pos: [-1.05, 1.55, 2.15], look: [-0.95, 1.25, 0.0] },
  plc: { pos: [0.45, 1.62, 1.95], look: [0.22, 1.48, 0.62] },
  kalite: { pos: [-3.4, 1.72, 2.45], look: [-3.15, 1.05, 0.15] },
};

export function buildPlastikScene(scene, renderer) {
  const concretePBR = getPBR('concrete', 4, 4);
  const steelPBR = getPBR('brushedSteel', 2, 2);
  const wallPBR = getPBR('plaster', 5, 2);

  scene.add(createSkyDome(95).mesh);
  scene.fog = new THREE.FogExp2(0xd2e2f2, 0.008);

  const hall = new THREE.Group();
  scene.add(hall);

  // ---- 1. SPACIOUS 16×12m SUNLIT INDUSTRIAL INJECTION HALL
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xc2ccd6, map: concretePBR.map, bumpMap: concretePBR.bumpMap, bumpScale: 0.004,
    roughnessMap: concretePBR.roughnessMap, roughness: 0.42, metalness: 0.08,
  });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; hall.add(fl);

  // Yellow & blue factory safety aisle lines
  const yelMat = M(0xf0bd24, { roughness: 0.45 });
  box(7.4, 0.005, 0.08, yelMat, -0.2, 0.003, 1.55, hall, false);
  box(7.4, 0.005, 0.08, yelMat, -0.2, 0.003, -1.55, hall, false);
  box(0.08, 0.005, 3.18, yelMat, -3.9, 0.003, 0, hall, false);
  box(0.08, 0.005, 3.18, yelMat, 3.5, 0.003, 0, hall, false);

  // Walls + Clerestory Sunlight Windows + Overhead Crane Gantry
  const wallMat = M(0xdfe6ee, { map: wallPBR.map, roughness: 0.85 });
  const dadoMat = M(0x2a4f78, { roughness: 0.55 });
  box(16, 4.8, 0.2, wallMat, 0, 2.4, -6, hall, false);
  box(16, 1.15, 0.22, dadoMat, 0, 0.58, -5.98, hall, false);
  box(0.2, 4.8, 12, wallMat, -8, 2.4, 0, hall, false);
  box(0.2, 4.8, 12, wallMat, 8, 2.4, 0, hall, false);
  box(16, 0.18, 12, M(0x465260, { roughness: 0.8 }), 0, 4.85, 0, hall, false);
  for (const sx of [-5.2, -1.8, 1.8, 5.2]) {
    box(0.18, 0.24, 11.8, DARK(), sx, 4.55, 0, hall, false);
    // High-bay LED fixture
    box(1.5, 0.07, 0.34, M(0xffffff, { emissive: 0xf4faff, emissiveIntensity: 1.5 }), sx, 4.4, 0.4, hall, false);
  }
  // Overhead yellow industrial crane bridge beam
  box(15.6, 0.32, 0.26, yelMat, 0, 3.92, -0.4, hall);

  // Factory Wall Banner
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 0.95),
    M(0xffffff, { map: textTexture('PLASTİK ENJEKSİYON & KALIP ATÖLYESİ', { w: 1500, h: 240, bg: '#132436', fg: '#f8fafc', size: 64, stroke: null, border: '#3fb6e8' }), roughness: 0.35 })
  );
  banner.position.set(0, 3.25, -5.86); hall.add(banner);

  // ---- 2. HORIZONTAL HYDRAULIC INJECTION MOLDING MACHINE ("ŞAKİRPAŞA INJ-120T")
  const mach = new THREE.Group();
  hall.add(mach);
  const machAO = contactShadow(5.4, 2.2, 0.42); machAO.position.set(0.3, 0.01, 0); hall.add(machAO);

  const machBlue = M(0x1f6aa0, { metalness: 0.38, roughness: 0.32 });
  const machWhite = M(0xe6ecf2, { metalness: 0.18, roughness: 0.36 });
  // Heavy cast-steel machine bed base
  rbox(4.8, 0.72, 1.32, 0.04, machBlue, 0.3, 0.36, 0, mach);
  rbox(4.6, 0.12, 1.24, 0.02, DARK(), 0.3, 0.78, 0, mach);

  // --- RIGHT HALF: INJECTION UNIT (Reciprocating Carriage + Heated Barrel + 3 Heater Bands + Hopper!) ---
  const injUnit = new THREE.Group(); injUnit.position.set(1.35, 1.24, 0); mach.add(injUnit);
  // Hydraulic drive housing
  rbox(1.15, 0.62, 0.74, 0.04, machWhite, 0.75, 0, 0, injUnit);
  cyl(0.20, 0.65, machBlue, 1.48, 0, 0, injUnit, 20).rotation.z = Math.PI / 2;
  // Heated Screw Barrel extending toward mold (-X)
  cyl(0.115, 1.55, STEEL(), -0.52, 0, 0, injUnit, 22).rotation.z = Math.PI / 2;
  // Nozzle tip touching mold sprue bushing
  cyl(0.045, 0.24, CHROME(), -1.38, 0, 0, injUnit, 16, 0.095).rotation.z = Math.PI / 2;
  // 3 Glowing Ceramic Thermal Heater Bands around barrel!
  const heaterMats = [];
  for (let i = 0; i < 3; i++) {
    const hm = M(0x9a4822, { metalness: 0.55, roughness: 0.35, emissive: 0xff4510, emissiveIntensity: 0.18 });
    heaterMats.push(hm);
    cyl(0.132, 0.24, hm, -0.22 - i * 0.36, 0, 0, injUnit, 22).rotation.z = Math.PI / 2;
  }

  // Conical Stainless Polymer Granule Hopper (`p-huni`) sitting above feed throat
  const hopperGrp = new THREE.Group(); hopperGrp.position.set(0.05, 0.58, 0); injUnit.add(hopperGrp);
  cyl(0.38, 0.68, CHROME(), 0, 0.22, 0, hopperGrp, 24, 0.11);
  // Glass sight window + live colored polymer pellets inside hopper!
  const pelletMat = M(0x38c28a, { roughness: 0.55 });
  const pelletsMesh = cyl(0.33, 0.18, pelletMat, 0, 0.34, 0, hopperGrp, 20, 0.22);
  pelletsMesh.scale.y = 0.25;
  // Hopper lid ring
  const hopRim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.02, 8, 24), DARK());
  hopRim.rotation.x = Math.PI / 2; hopRim.position.y = 0.56; hopperGrp.add(hopRim);

  // --- LEFT HALF: HYDRAULIC CLAMPING UNIT + 4 CHROME TIE-BARS + 2-HALF STEEL MOLD (`p-kalip`) ---
  // Stationary Platen (right side of mold) & Rear Tailstock Platen
  rbox(0.22, 1.05, 1.08, 0.02, machWhite, -0.28, 1.32, 0, mach);
  rbox(0.24, 1.05, 1.08, 0.02, machBlue, -1.96, 1.32, 0, mach);
  // 4 gleaming chrome tie-bars spanning between platens
  for (const ty of [0.92, 1.72]) for (const tz of [-0.40, 0.40]) {
    cyl(0.036, 1.72, CHROME(), -1.12, ty, tz, mach, 14).rotation.z = Math.PI / 2;
  }

  // Fixed Mold Half (Stationary Cavity Side)
  const moldFixed = new THREE.Group(); moldFixed.position.set(-0.48, 1.32, 0); mach.add(moldFixed);
  rbox(0.22, 0.66, 0.66, 0.015, M(0x8894a4, { map: steelPBR.map, metalness: 0.85, roughness: 0.24 }), 0, 0, 0, moldFixed);
  // Recessed dark cavity pocket inside fixed mold half
  box(0.03, 0.34, 0.38, M(0x1b222c, { metalness: 0.8, roughness: 0.22 }), -0.105, 0, 0, moldFixed, false);

  // Moving Platen + Moving Mold Half (slides along X from closed `-0.70` to open `-1.22`!)
  const movingClamp = new THREE.Group(); movingClamp.position.set(-0.70, 1.32, 0); mach.add(movingClamp);
  rbox(0.20, 0.96, 1.00, 0.02, machWhite, -0.22, 0, 0, movingClamp);
  rbox(0.22, 0.66, 0.66, 0.015, M(0x94a0b0, { map: steelPBR.map, metalness: 0.85, roughness: 0.24 }), 0, 0, 0, movingClamp);
  // Raised precision steel core block inside moving half
  rbox(0.08, 0.28, 0.32, 0.015, CHROME(), 0.12, 0, 0, movingClamp);
  // Hydraulic clamping cylinder rod pushing from tailstock
  cyl(0.065, 0.85, CHROME(), -0.68, 0, 0, movingClamp, 16).rotation.z = Math.PI / 2;

  // Freshly Ejected 3D Molded Part (drops from mold onto green conveyor belt!)
  const partMat = M(0x38c28a, { roughness: 0.28, metalness: 0.06 });
  const moldedPart = rbox(0.14, 0.16, 0.22, 0.025, partMat, -0.62, 1.24, 0, mach);
  moldedPart.visible = false;

  // SLIDING TRANSPARENT POLYCARBONATE SAFETY GUARD DOOR (`p-kapak`) — İSG Interlock!
  const safetyDoor = new THREE.Group(); safetyDoor.position.set(-1.10, 1.38, 0.64); mach.add(safetyDoor);
  const doorGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.92, 0.025),
    new THREE.MeshPhysicalMaterial({ color: 0x9cd8ff, roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.34 })
  );
  safetyDoor.add(doorGlass);
  // Yellow steel safety frame + handle
  box(1.54, 0.05, 0.045, yelMat, 0, 0.48, 0, safetyDoor);
  box(1.54, 0.05, 0.045, yelMat, 0, -0.48, 0, safetyDoor);
  box(0.05, 0.98, 0.045, yelMat, -0.74, 0, 0, safetyDoor);
  box(0.05, 0.98, 0.045, yelMat, 0.74, 0, 0, safetyDoor);
  rbox(0.04, 0.24, 0.06, 0.01, DARK(), 0.66, 0, 0.04, safetyDoor); // pull handle

  // --- SWIVEL INDUSTRIAL PLC TOUCH CONTROL PANEL (`p-plc`) ---
  const plcGrp = new THREE.Group(); plcGrp.position.set(0.22, 1.48, 0.76); mach.add(plcGrp);
  rbox(0.54, 0.42, 0.07, 0.02, DARK(), 0, 0, 0, plcGrp);
  const plcCv = document.createElement('canvas'); plcCv.width = 512; plcCv.height = 384;
  const plcTex = new THREE.CanvasTexture(plcCv); plcTex.colorSpace = THREE.SRGBColorSpace;
  const plcCtx = plcCv.getContext('2d');
  const plcScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.34), new THREE.MeshBasicMaterial({ map: plcTex }));
  plcScreen.position.z = 0.038; plcGrp.add(plcScreen);

  function drawPlc(temp = 215, bar = 85, cool = 12, status = 'HAZIR', doorClosed = true) {
    const g = plcCtx;
    g.fillStyle = '#081420'; g.fillRect(0, 0, 512, 384);
    g.fillStyle = '#102840'; g.fillRect(0, 0, 512, 54);
    g.fillStyle = '#56d4ff'; g.font = 'bold 24px monospace'; g.fillText('ŞAKİRPAŞA INJ-120T PLC', 18, 36);
    g.fillStyle = doorClosed ? '#3ee082' : '#ff5548';
    g.fillText(doorClosed ? 'KAPI: KAPALI' : 'KAPI: AÇIK!', 335, 36);
    const card = (x, y, lbl, val, col) => {
      g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x, y, 224, 96);
      g.strokeStyle = col; g.lineWidth = 3; g.strokeRect(x, y, 224, 96);
      g.fillStyle = '#9db4c8'; g.font = 'bold 18px sans-serif'; g.fillText(lbl, x + 14, y + 30);
      g.fillStyle = col; g.font = 'bold 38px monospace'; g.fillText(val, x + 14, y + 76);
    };
    card(20, 76, 'SİLİNDİR SICAKLIĞI', `${temp} °C`, '#ff9440');
    card(268, 76, 'ENJEKSİYON BASINCI', `${bar} bar`, '#56d4ff');
    card(20, 192, 'SOĞUTMA SÜRESİ', `${cool} sn`, '#48e08a');
    card(268, 192, 'DÖNGÜ DURUMU', status, '#f5c040');
    g.fillStyle = '#6f8ea8'; g.font = '18px monospace';
    g.fillText('DOKUNARAK PLC PANELİNİ AÇ', 110, 344);
    plcTex.needsUpdate = true;
  }
  drawPlc();

  // ---- 3. OUTPUT CONVEYOR BELT & QUALITY CONTROL WORKBENCH (`p-kalite`)
  const conv = new THREE.Group(); conv.position.set(-2.95, 0, 0.05); hall.add(conv);
  rbox(1.9, 0.14, 0.72, 0.02, DARK(), 0, 0.84, 0, conv);
  box(1.82, 0.03, 0.62, M(0x1f7a4c, { roughness: 0.75 }), 0, 0.92, 0, conv); // green conveyor belt
  for (const sx of [-0.82, 0.82]) for (const sz of [-0.28, 0.28]) box(0.06, 0.82, 0.06, STEEL(), sx, 0.41, sz, conv);
  // Quality control inspection part sitting on workbench (`p-kalite`)
  const qcTray = rbox(0.52, 0.04, 0.44, 0.01, M(0x284e78), -0.45, 0.95, 0, conv);
  const qcPart = rbox(0.18, 0.12, 0.24, 0.025, partMat, -0.45, 1.03, 0, conv);
  qcPart.visible = false;

  // Granule Resin Bags stacked on wooden pallet in background
  const pallet = new THREE.Group(); pallet.position.set(4.6, 0, -2.8); hall.add(pallet);
  box(1.4, 0.14, 1.2, M(0xa67c4e, { roughness: 0.88 }), 0, 0.07, 0, pallet);
  const sackCols = [0x38c28a, 0xe04a3f, 0xf0b828, 0x3da8f0];
  for (let i = 0; i < 4; i++) {
    rbox(0.56, 0.22, 0.44, 0.08, M(sackCols[i], { roughness: 0.75 }), (i % 2 ? 0.3 : -0.3), 0.25 + Math.floor(i / 2) * 0.23, 0, pallet);
  }

  // ---- 4. HOTSPOTS, HIGHLIGHTS & ANIMATIONS
  const HS = {
    'p-huni': { id: 'p-huni', ad: 'Hammadde Hunisi (Granül)', objs: [hopperGrp], gorus: 'huni' },
    'p-kapak': { id: 'p-kapak', ad: 'Emniyet Kapısı (İSG)', objs: [safetyDoor], gorus: 'kalip' },
    'p-kalip': { id: 'p-kalip', ad: 'Çelik Enjeksiyon Kalıbı', objs: [moldFixed, movingClamp], gorus: 'kalip' },
    'p-plc': { id: 'p-plc', ad: 'PLC Kontrol Paneli', objs: [plcGrp], gorus: 'plc' },
    'p-kalite': { id: 'p-kalite', ad: 'Kalite Kontrol & Dijital Kumpas', objs: [qcTray, qcPart], gorus: 'kalite' },
  };

  const _b = new THREE.Box3(), _b2 = new THREE.Box3();
  function focusPoint(id) {
    _b.makeEmpty();
    for (const o of HS[id].objs) { o.updateWorldMatrix(true, true); _b2.setFromObject(o); _b.union(_b2); }
    return _b.getCenter(new THREE.Vector3());
  }
  function meshesOf(id) {
    const out = [];
    for (const o of HS[id]?.objs || []) o.traverse(m => { if (m.isMesh && !m.userData.hull) out.push(m); });
    return out;
  }

  const hullMat = new THREE.MeshBasicMaterial({ color: 0x56d8ff, side: THREE.BackSide, transparent: true, opacity: 0.85, toneMapped: false });
  const hulls = {};
  let lit = [];
  function setHighlight(ids) {
    for (const hm of lit) hm.visible = false;
    lit = [];
    for (const id of ids || []) {
      if (!HS[id]) continue;
      if (!hulls[id]) {
        hulls[id] = meshesOf(id).map(m => {
          if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
          const hm = new THREE.Mesh(m.geometry, hullMat);
          hm.userData = { hull: true, size: m.geometry.boundingBox.getSize(new THREE.Vector3()), c: m.geometry.boundingBox.getCenter(new THREE.Vector3()) };
          hm.visible = false; hm.raycast = () => {};
          m.add(hm); return hm;
        });
      }
      for (const hm of hulls[id]) { hm.visible = true; lit.push(hm); }
    }
  }

  const anim = [];
  const tween = (apply, init = 0, speed = 4.5) => { const t = { cur: init, target: init, apply, speed }; anim.push(t); apply(init); return t; };
  const tw = {
    door: tween(v => { safetyDoor.position.x = -1.10 - v * 1.15; }, 0, 5),      // 0=closed, 1=open
    mold: tween(v => { movingClamp.position.x = -0.70 - v * 0.56; }, 0, 4),    // 0=clamped shut, 1=open
    inj: tween(v => { injUnit.position.x = 1.35 - v * 0.22; }, 0, 6),          // 1=injected forward
    pellet: tween(v => { pelletsMesh.scale.y = 0.2 + v * 1.25; pelletsMesh.position.y = 0.16 + v * 0.24; }, 0, 3.5),
  };

  let ejectT = -1;
  const st = { doorClosed: true, temp: 215, bar: 85, cool: 12, status: 'HAZIR' };

  function setResinColor(hex) {
    pelletMat.color.setHex(hex);
    partMat.color.setHex(hex);
  }
  function setDoorOpen(open) {
    st.doorClosed = !open;
    tw.door.target = open ? 1 : 0;
    sfx2.kapiAc?.();
    drawPlc(st.temp, st.bar, st.cool, st.status, st.doorClosed);
  }
  function setMoldOpen(open) {
    tw.mold.target = open ? 1 : 0;
    sfx2.lift?.();
  }
  function runInjectionCycle(temp, bar, cool, onEjected) {
    st.temp = temp; st.bar = bar; st.cool = cool; st.status = 'ENJEKSİYON';
    drawPlc(temp, bar, cool, 'ENJEKSİYON', st.doorClosed);
    // Heat bands glow hot orange-red!
    const heatK = Math.min(1.6, Math.max(0.25, (temp - 160) / 110));
    heaterMats.forEach(m => { m.emissiveIntensity = heatK; });
    tw.mold.target = 0; // clamp shut!
    sfx2.kilit?.();
    setTimeout(() => {
      tw.inj.target = 1; sfx2.lift?.();
      drawPlc(temp, bar, cool, 'SOĞUTMA...', st.doorClosed);
    }, 550);
    setTimeout(() => {
      tw.inj.target = 0;
      tw.mold.target = 1; // mold opens!
      sfx2.kapiAc?.();
      moldedPart.visible = true;
      moldedPart.position.set(-0.62, 1.24, 0);
      ejectT = 0;
      st.status = 'PARÇA ÇIKTI';
      drawPlc(temp, bar, cool, 'PARÇA ÇIKTI', st.doorClosed);
    }, 1750);
    setTimeout(() => {
      qcPart.visible = true;
      onEjected?.();
    }, 2600);
  }

  function resetOrder() {
    tw.door.target = 0; tw.mold.target = 0; tw.inj.target = 0; tw.pellet.target = 0;
    st.doorClosed = true; st.status = 'HAZIR';
    moldedPart.visible = false; qcPart.visible = false; ejectT = -1;
    heaterMats.forEach(m => { m.emissiveIntensity = 0.22; });
    drawPlc(st.temp, st.bar, st.cool, 'HAZIR', true);
  }

  const _wp = new THREE.Vector3(), _ws = new THREE.Vector3();
  function update(dt, camPos, time) {
    for (const t of anim) if (Math.abs(t.cur - t.target) > 1e-4) {
      t.cur += (t.target - t.cur) * Math.min(1, dt * t.speed);
      t.apply(t.cur);
    }
    if (ejectT >= 0) {
      ejectT += dt;
      const k = Math.min(1, ejectT / 0.85);
      // Drop from mold onto green conveyor belt and slide to QC tray
      moldedPart.position.set(-0.62 - k * 2.75, 1.24 - Math.sin(k * Math.PI * 0.5) * 0.24, 0.05);
      if (k >= 1) { moldedPart.visible = false; ejectT = -1; }
    }
    hullMat.opacity = 0.55 + Math.sin(time * 4.5) * 0.25;
    for (const hm of lit) {
      const m = hm.parent; m.getWorldPosition(_wp); m.getWorldScale(_ws);
      const w = THREE.MathUtils.clamp(_wp.distanceTo(camPos) * 0.009, 0.003, 0.018);
      const { size: sz, c } = hm.userData;
      const k = (a, sc) => { const d = Math.max(a, 0.002); return (d + (2 * w) / Math.max(sc, 1e-3)) / d; };
      const kx = k(sz.x, _ws.x), ky = k(sz.y, _ws.y), kz = k(sz.z, _ws.z);
      hm.scale.set(kx, ky, kz); hm.position.set(c.x * (1 - kx), c.y * (1 - ky), c.z * (1 - kz));
    }
  }

  return {
    HS, st, focusPoint, meshesOf, setHighlight, update, resetOrder,
    setResinColor, setDoorOpen, setMoldOpen, runInjectionCycle,
    fillHopper: () => { tw.pellet.target = 1; },
  };
}
