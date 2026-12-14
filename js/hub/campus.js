// Photorealistic 3D Architectural Campus Hub: Şakirpaşa M.T.A.L.
// Realistic Mediterranean afternoon sunlight, alpha-tested botanical foliage trees,
// curbed interlocking stone courtyard, asphalt entrance road + crosswalk, perimeter campus wall,
// distant city & mountain horizon, architectural workshop details, and First-Person / Aerial modes.
import * as THREE from 'three';
import { textTexture } from '../core/toon.js';
import { getPBR, getEnv, createSkyDome, roundedBoxGeo, pipeGeo, contactShadow } from '../core/pbr.js';
import { sfx2 } from '../core/audio.js';
import { DEPARTMENTS } from '../config.js';
import { OrbitControls } from '../../vendor/OrbitControls.js';

const M = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.76, metalness: 0.04, ...opts });

// Procedural alpha-tested organic botanical leaf-cluster texture (replaces cartoon low-poly tree blobs!)
function createLeafClusterTex(seed = 1, baseHue = [62, 102, 50]) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  let s = seed >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  g.clearRect(0, 0, 256, 256);
  // subtle dark twigs inside cluster
  g.strokeStyle = 'rgba(62,48,34,0.85)'; g.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const a = rnd() * Math.PI * 2;
    g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 85, 128 + Math.sin(a) * 85); g.stroke();
  }
  // 85 layered individual elliptical leaves with realistic sunlit/shaded variation
  for (let i = 0; i < 85; i++) {
    const a = rnd() * Math.PI * 2;
    const rad = Math.pow(rnd(), 0.65) * 96;
    const x = 128 + Math.cos(a) * rad, y = 128 + Math.sin(a) * rad;
    const rx = 14 + rnd() * 14, ry = 6 + rnd() * 6;
    const shade = 0.72 + rnd() * 0.48;
    const cr = Math.min(255, Math.round(baseHue[0] * shade + (rnd() - 0.5) * 16));
    const cg = Math.min(255, Math.round(baseHue[1] * shade + (rnd() - 0.5) * 18));
    const cb = Math.min(255, Math.round(baseHue[2] * shade + (rnd() - 0.5) * 12));
    g.save(); g.translate(x, y); g.rotate(rnd() * Math.PI * 2);
    g.fillStyle = `rgb(${cr},${cg},${cb})`;
    g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = `rgba(${Math.max(0, cr - 28)},${Math.max(0, cg - 28)},${Math.max(0, cb - 20)},0.45)`;
    g.lineWidth = 1.2; g.beginPath(); g.moveTo(-rx * 0.8, 0); g.lineTo(rx * 0.8, 0); g.stroke();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function createCampus(renderer) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xd5e2ee, 0.0072);
  scene.environment = getEnv(renderer, 'outdoor');
  scene.environmentIntensity = 0.72;

  const camera = new THREE.PerspectiveCamera(50, 1, 0.15, 280);

  // ---- Warm Mediterranean Afternoon Sunlight + Sky Dome
  const sunDir = new THREE.Vector3(28, 30, 20).normalize();
  const sky = createSkyDome({ sunDir, radius: 175 });
  scene.add(sky.mesh);

  scene.add(new THREE.HemisphereLight(0xd8e8f8, 0x6b6050, 0.78));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.45);
  sun.position.copy(sunDir).multiplyScalar(52);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 6, far: 120 });
  sun.shadow.bias = -0.00045;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xa3c2e2, 0.52);
  fill.position.set(-28, 14, -22);
  scene.add(fill);

  // ---- Shared Photorealistic PBR Materials (natural desaturated tones)
  const grassPBR = getPBR('grass', 32, 32);
  const paverPBR = getPBR('paver', 14, 14);
  const concretePBR = getPBR('concrete', 8, 8);
  const stuccoPBR = getPBR('stucco', 3, 2);
  const corrPBR = getPBR('corrugated', 4, 2);
  const steelPBR = getPBR('brushedSteel', 2, 2);
  const barkPBR = getPBR('bark', 1, 2);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x35546d, roughness: 0.07, metalness: 0.18, reflectivity: 0.95, clearcoat: 1, clearcoatRoughness: 0.04,
  });
  const darkFrameMat = M(0x282d34, { metalness: 0.55, roughness: 0.42 });
  const stonePlinthMat = M(0x88847c, { map: concretePBR.map, bumpMap: concretePBR.bumpMap, bumpScale: 0.03, roughness: 0.88 });
  const stuccoMat = M(0xeae2d4, { map: stuccoPBR.map, bumpMap: stuccoPBR.bumpMap, bumpScale: 0.025, roughness: 0.86 });
  const roofMetalMat = M(0x525c68, { map: corrPBR.map, bumpMap: corrPBR.bumpMap, bumpScale: 0.045, roughnessMap: corrPBR.roughnessMap, metalness: 0.52, roughness: 0.46 });
  const asphaltMat = M(0x3a3e44, { map: concretePBR.map, bumpMap: concretePBR.bumpMap, bumpScale: 0.025, roughness: 0.92 });
  const curbMat = M(0xc2bbb0, { map: concretePBR.map, roughness: 0.82 });

  const leafTex1 = createLeafClusterTex(11, [66, 98, 52]);
  const leafTex2 = createLeafClusterTex(27, [54, 86, 46]);
  const leafMat1 = new THREE.MeshStandardMaterial({ map: leafTex1, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.82 });
  const leafMat2 = new THREE.MeshStandardMaterial({ map: leafTex2, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.84 });

  // ---- 1. REAL ŞAKİRPAŞA MTAL GROUNDS (Kilit Taşı Meydan + Çimenlikler + Halı Saha + Basket Sahası + Sundurmalar + Otomatik Kapılar!)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(280, 280),
    M(0x9ea88b, { map: grassPBR.map, bumpMap: grassPBR.bumpMap, bumpScale: 0.04, roughness: 0.96 })
  );
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // Exterior East & South access road outside the front automatic gate
  const road = new THREE.Mesh(new THREE.PlaneGeometry(14, 96), asphaltMat);
  road.rotation.x = -Math.PI / 2; road.position.set(32, 0.02, 0); road.receiveShadow = true; scene.add(road);
  const southRoad = new THREE.Mesh(new THREE.PlaneGeometry(110, 9), asphaltMat);
  southRoad.rotation.x = -Math.PI / 2; southRoad.position.set(0, 0.02, 27.5); southRoad.receiveShadow = true; scene.add(southRoad);

  // Main L-Shaped Interlocking Grey Cobblestone (Kilit Taşı) Campus Plaza!
  const kilitMat = M(0xc8c5be, { map: paverPBR.map, bumpMap: paverPBR.bumpMap, bumpScale: 0.032, roughness: 0.88 });
  const upperYard = new THREE.Mesh(new THREE.BoxGeometry(48, 0.08, 34), kilitMat);
  upperYard.position.set(-1, 0.04, -9.5); upperYard.receiveShadow = true; scene.add(upperYard);
  const lowerYard = new THREE.Mesh(new THREE.BoxGeometry(36, 0.08, 17), kilitMat);
  lowerYard.position.set(8, 0.04, 15.2); lowerYard.receiveShadow = true; scene.add(lowerYard);

  // Lush Green Grass Lawn around Basketball Court + Grass in front of Upper Sundurma + 2 Tree Islands!
  const lawnMat = M(0x52823c, { map: grassPBR.map, bumpMap: grassPBR.bumpMap, bumpScale: 0.03, roughness: 0.95 });
  const addLawn = (x, z, w, d) => {
    const grp = new THREE.Group(); grp.position.set(x, 0, z);
    const base = new THREE.Mesh(roundedBoxGeo(w + 0.4, 0.16, d + 0.4, 0.05), curbMat); base.position.y = 0.08; base.receiveShadow = true; grp.add(base);
    const grass = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), lawnMat); grass.position.y = 0.095; grass.receiveShadow = true; grp.add(grass);
    scene.add(grp);
  };
  addLawn(-1.5, 12.2, 12.6, 13.4); // Grass surrounding Basket Sahası
  addLawn(-6.5, -2.5, 11.2, 5.4);  // Grass & trees in front of Upper Sundurma
  addLawn(6.8, -3.2, 9.6, 4.8);    // Second green courtyard island (East)

  // BASKETBOL SAHASI (West of Main School Building, surrounded by green grass!)
  const bCourt = new THREE.Group(); bCourt.position.set(-1.5, 0.19, 11.6); scene.add(bCourt);
  const bFloor = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.04, 10.6), M(0x9ca4ad, { map: concretePBR.map, roughness: 0.82 }));
  bFloor.receiveShadow = true; bCourt.add(bFloor);
  const lineM = M(0xf4f6f8, { roughness: 0.7 });
  const addCLine = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, d), lineM); m.position.set(x, 0.025, z); bCourt.add(m); };
  addCLine(7.0, 0.1, 0, -5.0); addCLine(7.0, 0.1, 0, 5.0); addCLine(0.1, 10.0, -3.5, 0); addCLine(0.1, 10.0, 3.5, 0); addCLine(7.0, 0.09, 0, 0);
  // 2 Basketball Hoops
  for (const sz of [-5.0, 5.0]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 3.2, 12), darkFrameMat);
    pole.position.set(0, 1.6, sz * 1.04); pole.castShadow = true; bCourt.add(pole);
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 0.06), M(0xf8fafc, { roughness: 0.3 }));
    board.position.set(0, 3.1, sz * 0.96); board.castShadow = true; bCourt.add(board);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 20), M(0xe85a20, { metalness: 0.6, roughness: 0.35 }));
    rim.rotation.x = Math.PI / 2; rim.position.set(0, 2.82, sz * 0.90); bCourt.add(rim);
  }

  // HALI SAHA (Green synthetic turf mini-pitch right south of Otomotiv workshop!)
  const hali = new THREE.Group(); hali.position.set(-18.0, 0.10, 3.8); scene.add(hali);
  const turf = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.06, 7.2), M(0x288442, { roughness: 0.92 }));
  turf.receiveShadow = true; hali.add(turf);
  for (const [w, d, x, z] of [[9.0, 0.1, 0, -3.2], [9.0, 0.1, 0, 3.2], [0.1, 6.4, -4.5, 0], [0.1, 6.4, 4.5, 0], [0.1, 6.4, 0, 0]]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, d), lineM); l.position.set(x, 0.036, z); hali.add(l);
  }
  const hRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.05, 28), lineM); hRing.rotation.x = -Math.PI / 2; hRing.position.y = 0.038; hali.add(hRing);
  // Perimeter fence posts + 2 white goals
  for (const px of [-4.8, 0, 4.8]) for (const pz of [-3.6, 3.6]) {
    const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 8), M(0x1f5232)); fp.position.set(px, 1.6, pz); hali.add(fp);
  }
  for (const gx of [-4.45, 4.45]) {
    const goal = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 2.2), M(0xf0f4f8, { wireframe: true }));
    goal.position.set(gx, 0.72, 0); hali.add(goal);
  }

  // TWO REAL CAMPUS SUNDURMALAR (Upper brown-roofed sundurma + Lower main-school sundurma)
  const makeSundurma = (x, z, w, d, roofCol) => {
    const s = new THREE.Group(); s.position.set(x, 0, z);
    const rf = new THREE.Mesh(roundedBoxGeo(w, 0.18, d, 0.03), M(roofCol, { map: corrPBR.map, roughness: 0.6 }));
    rf.position.y = 3.15; rf.castShadow = true; rf.receiveShadow = true; s.add(rf);
    const cols = Math.max(2, Math.round(w / 3.5));
    for (let i = 0; i <= cols; i++) {
      const cx = -w / 2 + 0.4 + (i * (w - 0.8)) / cols;
      for (const cz of [-d / 2 + 0.3, d / 2 - 0.3]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.1, 10), darkFrameMat);
        p.position.set(cx, 1.55, cz); p.castShadow = true; s.add(p);
      }
    }
    scene.add(s);
  };
  makeSundurma(-6.2, 2.2, 9.6, 2.6, 0x6e3a2c);  // Upper brown-roofed sundurma
  makeSundurma(12.2, 19.6, 12.4, 2.4, 0xd8dce0); // Lower sundurma near main school & gate

  // ---- 2. CAMPUS PERIMETER WALL + AUTOMATIC FRONT & BACK GATES + MINI SECURITY BOOTH!
  const makeFenceRun = (x0, z0, x1, z1, segs) => {
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
    const step = len / segs;
    for (let i = 0; i <= segs; i++) {
      const px = x0 + (dx * i) / segs, pz = z0 + (dz * i) / segs;
      const pier = new THREE.Mesh(roundedBoxGeo(0.5, 2.2, 0.5, 0.04), stonePlinthMat);
      pier.position.set(px, 1.1, pz); pier.castShadow = true; pier.receiveShadow = true; scene.add(pier);
      if (i < segs) {
        const mx = px + (dx / segs) * 0.5, mz = pz + (dz / segs) * 0.5;
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.95, step - 0.3), stuccoMat);
        base.position.set(mx, 0.48, mz); base.rotation.y = ang; base.castShadow = true; base.receiveShadow = true; scene.add(base);
        for (const ry of [1.22, 1.98]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, step - 0.3), darkFrameMat);
          rail.position.set(mx, ry, mz); rail.rotation.y = ang; scene.add(rail);
        }
      }
    }
  };
  // North boundary (leaving opening for Automatic Back Gate between Plastik & Tesisat at x=-11.5)
  makeFenceRun(-25, -26, -14.2, -26, 2);
  makeFenceRun(-8.8, -26, 20, -26, 5);
  // West boundary
  makeFenceRun(-25, -26, -25, 8.2, 6);
  // South step boundary (mavi sınır L-şekli!)
  makeFenceRun(-25, 8.2, -8.5, 8.2, 3);
  makeFenceRun(-8.5, 8.2, -8.5, 23, 3);
  makeFenceRun(-8.5, 23, 25, 23, 6);
  // East boundary (leaving opening for Automatic Front Gate at z=+18.2!)
  makeFenceRun(20, -26, 20, 4.5, 5);
  makeFenceRun(20, 4.5, 25, 4.5, 1);
  makeFenceRun(25, 4.5, 25, 14.5, 2);
  makeFenceRun(25, 21.8, 25, 23, 1);

  // AUTOMATIC SLIDING BACK GATE (between Plastik & Tesisat at x=-11.5, z=-26)
  const backGate = new THREE.Mesh(roundedBoxGeo(5.2, 2.0, 0.14, 0.02), darkFrameMat);
  backGate.position.set(-11.5, 1.05, -26); backGate.castShadow = true; scene.add(backGate);
  const backBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 12), M(0xf59e0b, { emissive: 0xf59e0b, emissiveIntensity: 0.9 }));
  backBeacon.position.set(-8.8, 2.35, -26); scene.add(backBeacon);

  // AUTOMATIC SLIDING FRONT GATE (Sağ Alt Giriş at x=+25, z=+18.2!)
  const frontGate = new THREE.Group(); frontGate.position.set(25, 0, 18.2); scene.add(frontGate);
  const gatePanel = new THREE.Mesh(roundedBoxGeo(0.16, 2.1, 7.0, 0.02), M(0x28323e, { metalness: 0.65, roughness: 0.35 }));
  gatePanel.position.y = 1.1; gatePanel.castShadow = true; frontGate.add(gatePanel);
  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.20, 1.85, 0.08), M(0xe0a424, { metalness: 0.5 }));
    bar.position.set(0, 1.1, i * 0.95); frontGate.add(bar);
  }
  const gateBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 12), M(0xf59e0b, { emissive: 0xf59e0b, emissiveIntensity: 1.0 }));
  gateBeacon.position.set(25, 2.38, 14.5); scene.add(gateBeacon);

  // MINI SECURITY BOOTH (Güvenlik Kulübesi — right beside lower sundurma & front gate!)
  const secBooth = new THREE.Group(); secBooth.position.set(21.6, 0, 19.8); scene.add(secBooth);
  const sbBody = new THREE.Mesh(roundedBoxGeo(2.3, 2.45, 2.1, 0.06), M(0xeef2f6, { roughness: 0.42 }));
  sbBody.position.y = 1.22; sbBody.castShadow = true; sbBody.receiveShadow = true; secBooth.add(sbBody);
  const sbRoof = new THREE.Mesh(roundedBoxGeo(2.65, 0.22, 2.45, 0.04), M(0x234a78, { roughness: 0.4 }));
  sbRoof.position.y = 2.52; sbRoof.castShadow = true; secBooth.add(sbRoof);
  const sbGlass = new THREE.Mesh(new THREE.BoxGeometry(2.34, 1.05, 1.75), glassMat);
  sbGlass.position.y = 1.62; secBooth.add(sbGlass);
  const sbSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.85, 0.36),
    M(0xffffff, { map: textTexture('GÜVENLİK', { w: 420, h: 90, bg: '#18365c', fg: '#ffffff', size: 48, stroke: null, border: '#f5b43c' }), roughness: 0.3 })
  );
  sbSign.position.set(1.16, 2.28, 0); sbSign.rotation.y = Math.PI / 2; secBooth.add(sbSign);
  // Friendly Security Guard standing beside the booth welcoming visitors!
  const guard = new THREE.Group(); guard.position.set(23.1, 0, 19.3); scene.add(guard);
  const gLegs = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.85, 12), M(0x1b2738)); gLegs.position.y = 0.42; guard.add(gLegs);
  const gTorso = new THREE.Mesh(roundedBoxGeo(0.46, 0.64, 0.26, 0.06), M(0x285694)); gTorso.position.y = 1.12; gTorso.castShadow = true; guard.add(gTorso);
  const gHead = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), M(0xe8bca0, { roughness: 0.7 })); gHead.position.y = 1.62; guard.add(gHead);
  const gCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.09, 14), M(0x142236)); gCap.position.y = 1.76; guard.add(gCap);

  // Distant surrounding neighborhood silhouettes & mountain horizon
  const horizonColors = [0xd6cfc3, 0xc9c4bc, 0xc5ccd2, 0xd8cdb9];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const dist = 68 + (i % 4) * 14;
    const bw = 9 + (i % 3) * 4, bh = 10 + (i % 5) * 3.8, bd = 8 + (i % 2) * 3;
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), M(horizonColors[i % horizonColors.length], { roughness: 0.92 }));
    b.position.set(Math.cos(a) * dist, bh / 2 - 0.1, Math.sin(a) * dist);
    b.rotation.y = -a;
    scene.add(b);
  }
  const mtnGeo = new THREE.CylinderGeometry(132, 138, 22, 64, 2, true);
  const mPos = mtnGeo.attributes.position;
  for (let i = 0; i < mPos.count; i++) {
    if (mPos.getY(i) > 0) {
      const a = Math.atan2(mPos.getZ(i), mPos.getX(i));
      mPos.setY(i, 7 + Math.sin(a * 5) * 4.5 + Math.cos(a * 11) * 2.5 + Math.sin(a * 19) * 1.2);
    } else mPos.setY(i, -1);
  }
  mtnGeo.computeVertexNormals();
  scene.add(new THREE.Mesh(mtnGeo, new THREE.MeshBasicMaterial({ color: 0xaabccc, side: THREE.BackSide })));

  // ---- 3. PHOTO-ACCURATE 4-STORY U-SHAPED MAIN SCHOOL BUILDING (ADANA - SEYHAN · ŞAKİRPAŞA MTAL!)
  const main = new THREE.Group();
  main.position.set(12.2, 0, 9.6);
  const creamWall = M(0xede5d6, { map: stuccoPBR.map, bumpMap: stuccoPBR.bumpMap, bumpScale: 0.015, roughness: 0.84 });
  const mShadow = contactShadow(22, 13, 0.38); mShadow.position.y = 0.05; main.add(mShadow);
  // Beige stone plinth + 4-story center wing
  const plinth = new THREE.Mesh(roundedBoxGeo(18.6, 1.05, 6.8, 0.04), M(0xd8cbb4, { roughness: 0.85 }));
  plinth.position.y = 0.52; plinth.castShadow = true; plinth.receiveShadow = true; main.add(plinth);
  const mBody = new THREE.Mesh(roundedBoxGeo(18.2, 11.2, 6.4, 0.06), creamWall);
  mBody.position.y = 6.2; mBody.castShadow = true; mBody.receiveShadow = true; main.add(mBody);
  // Symmetrical protruding left & right stair-tower wings (just like Photos 1 & 4!)
  for (const sx of [-7.8, 7.8]) {
    const wing = new THREE.Mesh(roundedBoxGeo(3.4, 11.8, 8.6, 0.06), creamWall);
    wing.position.set(sx, 6.0, 0.9); wing.castShadow = true; wing.receiveShadow = true; main.add(wing);
    const wRoof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.28, 9.0), M(0xb8b2a8, { roughness: 0.7 }));
    wRoof.position.set(sx, 12.0, 0.9); main.add(wRoof);
  }
  const mainRoof = new THREE.Mesh(new THREE.BoxGeometry(19.0, 0.34, 7.0), M(0xb8b2a8, { roughness: 0.72 }));
  mainRoof.position.y = 11.95; main.add(mainRoof);

  // 4 Stories of Crisp Grey-Framed Grid Windows + Outdoor Split AC Units on Facade!
  const winFrameGeo = new THREE.BoxGeometry(1.45, 1.55, 0.2);
  const winGlassGeo = new THREE.BoxGeometry(1.26, 1.36, 0.14);
  for (let f = 0; f < 4; f++) {
    for (let c = 0; c < 6; c++) {
      if (f === 0 && c >= 1 && c <= 4) continue;
      const wx = -5.0 + c * 2.0, wy = 2.0 + f * 2.65, wz = 3.16;
      const fr = new THREE.Mesh(winFrameGeo, darkFrameMat); fr.position.set(wx, wy, wz); main.add(fr);
      const gl = new THREE.Mesh(winGlassGeo, glassMat); gl.position.set(wx, wy, wz + 0.06); main.add(gl);
      if ((f === 1 || f === 2) && (c === 0 || c === 3 || c === 5)) {
        const ac = new THREE.Mesh(roundedBoxGeo(0.68, 0.46, 0.28, 0.02), M(0xe6e8ea, { roughness: 0.4 }));
        ac.position.set(wx + 0.55, wy - 0.55, wz + 0.22); main.add(ac);
      }
    }
    // Stair-tower side windows
    for (const sx of [-7.8, 7.8]) {
      const fr = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.55, 0.2), darkFrameMat); fr.position.set(sx, 2.0 + f * 2.65, 5.18); main.add(fr);
      const gl = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.36, 0.14), glassMat); gl.position.set(sx, 2.0 + f * 2.65, 5.24); main.add(gl);
    }
  }

  // Exact Entrance Portico: 4 Thick Cream Cylindrical Columns + Wide Stone Steps + Gold Accessible Ramp Railings!
  for (let s = 0; s < 5; s++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.18, 2.2 - s * 0.26), M(0xd8ccb8, { roughness: 0.85 }));
    st.position.set(0, 0.09 + s * 0.18, 4.95 - s * 0.13); st.receiveShadow = true; main.add(st);
  }
  const porticoCanopy = new THREE.Mesh(roundedBoxGeo(11.6, 0.95, 2.6, 0.04), M(0xe8dec8, { roughness: 0.72 }));
  porticoCanopy.position.set(0, 3.85, 4.35); porticoCanopy.castShadow = true; main.add(porticoCanopy);
  for (const cx of [-4.2, -1.5, 1.5, 4.2]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 3.25, 20), M(0xe6dbc6, { roughness: 0.65 }));
    col.position.set(cx, 2.22, 4.95); col.castShadow = true; main.add(col);
  }
  // Gold-painted metal handrails flanking steps (exact match to Photos 2-4!)
  const goldRailM = M(0xc89a32, { metalness: 0.72, roughness: 0.32 });
  for (const rx of [-4.6, 4.6]) {
    const rTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.4), goldRailM); rTop.position.set(rx, 1.55, 4.8); main.add(rTop);
    for (const rz of [3.8, 5.8]) {
      const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.2, 8), goldRailM); rp.position.set(rx, 0.95, rz); main.add(rp);
    }
  }
  // Dark glass main entrance doors
  const entFr = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.9, 0.22), darkFrameMat); entFr.position.set(0, 2.2, 3.22); main.add(entFr);
  const entGl = new THREE.Mesh(new THREE.BoxGeometry(6.3, 2.65, 0.14), glassMat); entGl.position.set(0, 2.2, 3.28); main.add(entGl);

  // EXACT REAL SCHOOL SIGNBOARD (White background + Red-Orange MEB border + ADANA - SEYHAN · ŞAKİRPAŞA MESLEKİ VE TEKNİK ANADOLU LİSESİ!)
  const signCv = document.createElement('canvas'); signCv.width = 1800; signCv.height = 240;
  {
    const sg = signCv.getContext('2d');
    sg.fillStyle = '#e05828'; sg.fillRect(0, 0, 1800, 240);
    sg.fillStyle = '#faf8f5'; sg.fillRect(14, 14, 1772, 212);
    // Circular MEB Emblem motif on left
    sg.strokeStyle = '#c82b24'; sg.lineWidth = 7; sg.beginPath(); sg.arc(118, 120, 74, 0, Math.PI * 2); sg.stroke();
    sg.fillStyle = '#c82b24'; sg.font = '900 44px "Segoe UI", sans-serif'; sg.textAlign = 'center'; sg.fillText('MEB', 118, 136);
    sg.fillStyle = '#182028'; sg.textAlign = 'left';
    sg.font = '800 42px "Segoe UI", system-ui, sans-serif'; sg.fillText('ADANA - SEYHAN', 228, 86);
    sg.font = '900 72px "Segoe UI", system-ui, sans-serif'; sg.fillText('ŞAKİRPAŞA MESLEKİ VE TEKNİK ANADOLU LİSESİ', 224, 178);
  }
  const signTex = new THREE.CanvasTexture(signCv); signTex.colorSpace = THREE.SRGBColorSpace; signTex.anisotropy = 8;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 1.02), M(0xffffff, { map: signTex, roughness: 0.32 }));
  sign.position.set(0, 3.92, 5.68); main.add(sign);
  scene.add(main);

  // ---- 4. ATATÜRK BUST PEDESTAL & WAVING TURKISH FLAG (immediately left of main stairs — exact Photo 4 match!)
  const flagBaseGrp = new THREE.Group(); flagBaseGrp.position.set(5.4, 0.08, 15.6); scene.add(flagBaseGrp);
  // Marble Atatürk Bust Pedestal
  const bustPed = new THREE.Mesh(roundedBoxGeo(1.1, 1.55, 0.9, 0.04), M(0xe8e2d8, { roughness: 0.6 }));
  bustPed.position.set(-1.35, 0.78, 0); bustPed.castShadow = true; flagBaseGrp.add(bustPed);
  const bustHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), M(0x9a8466, { metalness: 0.65, roughness: 0.35 }));
  bustHead.position.set(-1.35, 1.85, 0); flagBaseGrp.add(bustHead);
  const bustShoulders = new THREE.Mesh(roundedBoxGeo(0.62, 0.34, 0.34, 0.08), M(0x9a8466, { metalness: 0.65, roughness: 0.35 }));
  bustShoulders.position.set(-1.35, 1.62, 0); flagBaseGrp.add(bustShoulders);
  // Flagpole
  const fp1 = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 0.25, 20), curbMat); fp1.position.y = 0.12; flagBaseGrp.add(fp1);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 10.2, 16), M(0xd9dee4, { metalness: 0.88, roughness: 0.22 }));
  pole.position.y = 5.2; pole.castShadow = true; flagBaseGrp.add(pole);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), M(0xe0b548, { metalness: 0.9, roughness: 0.2 }));
  finial.position.y = 10.35; flagBaseGrp.add(finial);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 1.8, 18, 6),
    new THREE.MeshStandardMaterial({ map: flagTexture(), side: THREE.DoubleSide, roughness: 0.72, metalness: 0.02 })
  );
  flag.position.set(1.4, 9.2, 0); flag.castShadow = true; flagBaseGrp.add(flag);
  const flagBase = flag.geometry.attributes.position.array.slice();

  // ---- 5. FOUR REAL WORKSHOPS (Positioned & Rotated from Real Satellite Map!)
  const pickables = [];
  const buildings = {};
  const animFans = [];
  for (const d of DEPARTMENTS) {
    const b = makeWorkshop(d, { stuccoMat, stonePlinthMat, roofMetalMat, darkFrameMat, glassMat, steelPBR, animFans, concretePBR });
    b.position.set(d.bina.x, 0, d.bina.z);
    b.rotation.y = d.bina.rot;
    scene.add(b);
    buildings[d.id] = b;
    b.traverse(o => { if (o.isMesh && !o.userData.noPick) { o.userData.dept = d.id; pickables.push(o); } });
  }

  // ---- 6. BOTANICAL TREES ON GREEN ISLANDS & COURTYARD EDGES + BENCHES & LAMPS
  const treeList = [
    [-9.5, -2.5, 1.05, 0], [-5.2, -2.2, 0.96, 1], [-2.5, -2.8, 1.02, 0],
    [4.6, -3.2, 1.08, 1], [8.8, -3.0, 0.98, 0],
    [-6.6, 15.8, 1.05, 0], [3.6, 16.2, 0.96, 1],
    [-23.5, -13.0, 1.15, 0], [18.2, -22.5, 1.12, 1], [-12.0, -23.0, 0.92, 0],
    [18.5, -4.5, 1.06, 0], [23.2, 7.5, 1.05, 1],
  ];
  for (const [x, z, s, v] of treeList) scene.add(makeBotanicalTree(x, z, s, barkPBR, v ? leafMat2 : leafMat1));

  for (const [x, z, r] of [[-6.5, 0.5, 0], [6.5, -0.5, 0], [12.0, 18.2, Math.PI]]) scene.add(makeBench(x, z, r));
  for (const [x, z] of [[-11.5, -10.5], [4.5, -10.5], [-11.5, 4.5], [4.5, 17.5], [19.5, 16.5]]) scene.add(makeLamp(x, z));

  // ---- 7. ORBITCONTROLS + FIRST-PERSON CAMPUS WALK MODE + AUTOMATIC FRONT GATE TWEEN!
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 8.5; controls.maxDistance = 72;
  controls.minPolarAngle = 0.30; controls.maxPolarAngle = 1.42;
  controls.target.set(-2, 2.2, -4);
  controls.autoRotate = true; controls.autoRotateSpeed = 0.22;
  controls.rotateSpeed = 0.65;
  camera.position.set(16, 22, 34);

  let idleT = 0, tween = null;
  let gateTarget = 0, gateCur = 0; // 0 = closed, 1 = slid open!
  controls.addEventListener('start', () => { controls.autoRotate = false; idleT = 0; tween = null; });

  const EYE_Y = 1.75;
  const fp = {
    active: true,
    pos: new THREE.Vector3(-2.5, EYE_Y, 1.5),
    yaw: 0.15, pitch: 0.02,
    keys: {}, joyX: 0, joyY: 0,
    walkPh: 0, stepLatch: false,
    drag: false, lastX: 0, lastY: 0,
    aimed: null,
  };
  const state = { t: 0, focus: null, enabled: true };
  const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const _fwd = new THREE.Vector3(), _right = new THREE.Vector3(), _mv = new THREE.Vector3();

  function collideCampus(p) {
    if (p.x < -23.5) p.x = -23.5;
    if (p.x > 31) p.x = 31;
    if (p.z < -24.5) p.z = -24.5;
    if (p.z > 21.8) p.z = 21.8;
    // Main school building box collision
    if (p.x > 2.2 && p.x < 21.5 && p.z > 5.8 && p.z < 15.2) p.z = p.z < 10 ? 5.8 : 15.2;
    for (const d of DEPARTMENTS) {
      const dx = p.x - d.bina.x, dz = p.z - d.bina.z;
      const dist = Math.hypot(dx, dz);
      const minD = 5.4;
      if (dist < minD && dist > 1e-4) {
        p.x = d.bina.x + (dx / dist) * minD;
        p.z = d.bina.z + (dz / dist) * minD;
      }
    }
  }

  function applyMode() {
    const useFp = fp.active && !state.focus && state.enabled;
    controls.enabled = !fp.active && state.enabled;
    if (useFp) { tween = null; controls.autoRotate = false; }
  }
  applyMode();

  const dom = renderer.domElement;
  window.addEventListener('keydown', e => {
    fp.keys[e.code] = true;
    if (e.code === 'KeyV' && state.enabled && !state.focus && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) {
      setWalkMode(!fp.active);
    }
  });
  window.addEventListener('keyup', e => { fp.keys[e.code] = false; });
  dom.addEventListener('pointerdown', e => {
    if (!fp.active || state.focus || !state.enabled) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    fp.drag = true; fp.lastX = e.clientX; fp.lastY = e.clientY;
  });
  window.addEventListener('pointermove', e => {
    if (!fp.active || state.focus || !state.enabled) return;
    if (document.pointerLockElement === dom) {
      fp.yaw -= e.movementX * 0.0022;
      fp.pitch = THREE.MathUtils.clamp(fp.pitch - e.movementY * 0.0022, -0.75, 0.85);
      return;
    }
    if (!fp.drag) return;
    const dx = e.clientX - fp.lastX, dy = e.clientY - fp.lastY;
    fp.lastX = e.clientX; fp.lastY = e.clientY;
    fp.yaw -= dx * 0.0038;
    fp.pitch = THREE.MathUtils.clamp(fp.pitch - dy * 0.0034, -0.75, 0.85);
  });
  window.addEventListener('pointerup', () => { fp.drag = false; });

  function flyTo(pos, target, dur = 0.95) {
    tween = { t: 0, dur, p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target };
  }
  function overview() {
    if (fp.active) { fp.pos.set(-2.5, EYE_Y, 1.5); fp.yaw = 0.15; fp.pitch = 0.02; return; }
    const portrait = camera.aspect < 1;
    flyTo(new THREE.Vector3(14, portrait ? 48 : 22, portrait ? 44 : 34), new THREE.Vector3(-2, portrait ? -1.5 : 2.2, -4));
  }
  function enterGateView() {
    fp.active = true; applyMode();
    fp.pos.set(29.8, EYE_Y, 18.2); fp.yaw = Math.PI / 2; fp.pitch = 0.04;
    gateTarget = 0; gateCur = 0; frontGate.position.z = 18.2;
  }
  function openFrontGate(open = true) {
    gateTarget = open ? 1 : 0;
    sfx2.kapiAc?.();
  }
  function enterCourtyard() {
    fp.pos.set(16.0, EYE_Y, 18.2); fp.yaw = 0.65; fp.pitch = 0.04;
    gateTarget = 1;
  }

  let onModeCb = null;
  function setWalkMode(on) {
    fp.active = !!on;
    if (!fp.active && document.pointerLockElement === dom) try { document.exitPointerLock(); } catch {}
    applyMode();
    if (!fp.active && !state.focus) {
      const portrait = camera.aspect < 1;
      flyTo(new THREE.Vector3(0, portrait ? 44 : 15.5, portrait ? 40 : 29), new THREE.Vector3(0, portrait ? -1.5 : 2.2, -7), 0.7);
      controls.autoRotate = true;
    }
    onModeCb?.(fp.active);
  }

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let hoverId = null;
  function pickCenter() {
    ndc.set(0, 0);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    return hit && hit.distance < 28 ? hit.object.userData.dept : null;
  }

  function update(dt) {
    state.t += dt;
    sky.update(dt);

    if (fp.active && !state.focus && state.enabled) {
      let mx = fp.joyX, mz = fp.joyY;
      if (!/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) {
        if (fp.keys.KeyW || fp.keys.ArrowUp) mz -= 1;
        if (fp.keys.KeyS || fp.keys.ArrowDown) mz += 1;
        if (fp.keys.KeyA || fp.keys.ArrowLeft) mx -= 1;
        if (fp.keys.KeyD || fp.keys.ArrowRight) mx += 1;
      }
      const moving = Math.hypot(mx, mz) > 0.06;
      const spd = (fp.keys.ShiftLeft || fp.keys.ShiftRight) ? 10.2 : 6.4;
      if (moving) {
        const len = Math.max(1, Math.hypot(mx, mz));
        mx /= len; mz /= len;
        _fwd.set(-Math.sin(fp.yaw), 0, -Math.cos(fp.yaw));
        _right.set(Math.cos(fp.yaw), 0, -Math.sin(fp.yaw));
        _mv.set(0, 0, 0).addScaledVector(_fwd, -mz).addScaledVector(_right, mx);
        fp.pos.addScaledVector(_mv, spd * dt);
        collideCampus(fp.pos);
      }
      const walkK = moving ? 1 : 0;
      fp.walkPh += dt * (spd > 8 ? 11.5 : 8.5) * walkK;
      const bob = Math.sin(fp.walkPh) * 0.042 * walkK;
      if (moving && Math.sin(fp.walkPh) < -0.9 && !fp.stepLatch) { fp.stepLatch = true; sfx2.adim(); }
      if (Math.sin(fp.walkPh) > 0) fp.stepLatch = false;

      _euler.set(fp.pitch, fp.yaw, Math.cos(fp.walkPh * 0.5) * 0.008 * walkK);
      camera.quaternion.setFromEuler(_euler);
      camera.position.set(fp.pos.x, EYE_Y + bob, fp.pos.z);

      fp.aimed = pickCenter();
      if (!fp.aimed) {
        for (const d of DEPARTMENTS) {
          if (Math.hypot(fp.pos.x - d.bina.x, fp.pos.z - d.bina.z) < 7.2) { fp.aimed = d.id; break; }
        }
      }
    } else {
      fp.aimed = null;
      if (tween) {
        tween.t += dt;
        const k = Math.min(1, tween.t / tween.dur);
        const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        camera.position.lerpVectors(tween.p0, tween.p1, e);
        controls.target.lerpVectors(tween.t0, tween.t1, e);
        if (k >= 1) tween = null;
      } else if (!state.focus && !controls.autoRotate) {
        idleT += dt;
        if (idleT > 8) controls.autoRotate = true;
      }
      if (controls.enabled) controls.update(dt);
    }

    const pa = flag.geometry.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const x = flagBase[i * 3], y = flagBase[i * 3 + 1];
      const f = (x + 1.35) / 2.7;
      pa.array[i * 3 + 2] = (Math.sin(x * 2.4 - state.t * 5.2) * 0.14 + Math.cos(y * 1.8 - state.t * 3.1) * 0.04) * f;
    }
    pa.needsUpdate = true;
    flag.geometry.computeVertexNormals();

    for (const fan of animFans) fan.rotation.z += dt * 7;
    // Animate automatic sliding front gate smoothly!
    if (Math.abs(gateCur - gateTarget) > 0.002) {
      gateCur += (gateTarget - gateCur) * Math.min(1, dt * 3.2);
      frontGate.position.z = 18.2 - gateCur * 6.8;
    }

    for (const id in buildings) {
      const b = buildings[id];
      const on = id === hoverId || id === state.focus || id === fp.aimed;
      const targetOp = on ? 0.72 : 0.0;
      b.userData.glow.material.opacity += (targetOp - b.userData.glow.material.opacity) * Math.min(1, dt * 10);
      if (on) b.userData.glow.scale.setScalar(1 + Math.sin(state.t * 4) * 0.018);
    }
  }

  function pick(clientX, clientY) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    return hit ? hit.object.userData.dept : null;
  }

  function resize(w, h) {
    camera.aspect = w / h;
    camera.fov = w < h ? 62 : 52;
    camera.updateProjectionMatrix();
  }

  return {
    scene, camera, update, resize,
    focus(id) {
      if (id === state.focus) return;
      state.focus = id;
      controls.autoRotate = false;
      applyMode();
      if (!id) { if (!fp.active) { overview(); controls.autoRotate = true; } return; }
      const d = DEPARTMENTS.find(x => x.id === id);
      const fwd = new THREE.Vector3(Math.sin(d.bina.rot), 0, Math.cos(d.bina.rot));
      const look = new THREE.Vector3(d.bina.x, 2.5, d.bina.z);
      const dist = camera.aspect < 1 ? 21 : 12.8;
      if (camera.aspect < 1) look.y -= 3.2;
      controls.target.copy(look);
      flyTo(look.clone().addScaledVector(fwd, dist).add(new THREE.Vector3(0, camera.aspect < 1 ? 5.5 : 3.6, 0)), look);
    },
    setEnabled(on) { state.enabled = on; applyMode(); },
    setWalkMode,
    isWalkMode: () => fp.active,
    getAimed: () => fp.aimed,
    setJoy(x, y) { fp.joyX = x; fp.joyY = y; },
    onModeChange(cb) { onModeCb = cb; },
    overview, enterGateView, openFrontGate, enterCourtyard,
    hover(x, y) { hoverId = pick(x, y); renderer.domElement.style.cursor = hoverId ? 'pointer' : 'default'; return hoverId; },
    pick,
    dispose() {},
  };
}

function makeWorkshop(d, mats) {
  const { stuccoMat, stonePlinthMat, roofMetalMat, darkFrameMat, glassMat, steelPBR, animFans, concretePBR } = mats;
  const g = new THREE.Group();
  const col = new THREE.Color(d.renk);
  const W = 8.4, H = 4.4, D = 6.8;

  const sh = contactShadow(W + 3.2, D + 3.6, 0.38); sh.position.y = 0.035; sh.userData.noPick = true; g.add(sh);

  // Concrete apron / loading pad + painted yellow safety bay lines in front of roller door!
  const pad = new THREE.Mesh(roundedBoxGeo(W + 1.2, 0.16, D + 2.6, 0.04), M(0x98948c, { map: concretePBR.map, roughness: 0.9 }));
  pad.position.set(0, 0.08, 0.8); pad.receiveShadow = true; g.add(pad);
  const bayMat = M(0xdca024, { roughness: 0.72 });
  for (const bx of [-2.05, 2.05]) {
    const ln = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.015, 2.3), bayMat);
    ln.position.set(bx, 0.172, D / 2 + 1.05); g.add(ln);
  }

  const plinth = new THREE.Mesh(roundedBoxGeo(W + 0.12, 0.72, D + 0.12, 0.04), stonePlinthMat);
  plinth.position.y = 0.48; plinth.castShadow = true; plinth.receiveShadow = true; g.add(plinth);
  const wall = new THREE.Mesh(roundedBoxGeo(W, H - 0.6, D, 0.06), stuccoMat);
  wall.position.y = 0.8 + (H - 0.6) / 2; wall.castShadow = true; wall.receiveShadow = true; g.add(wall);

  // Corner pilasters + galvanized steel rain downspouts & exterior electrical box!
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.36, H - 0.56, 0.36), M(0xd6cfc2, { roughness: 0.82 }));
    pil.position.set(sx * (W / 2 - 0.06), (H - 0.56) / 2 + 0.12, sz * (D / 2 - 0.06)); pil.castShadow = true; g.add(pil);
  }
  const pipeM = M(0x8e96a0, { metalness: 0.75, roughness: 0.35 });
  for (const sx of [-1, 1]) {
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, H + 0.1, 10), pipeM);
    spout.position.set(sx * (W / 2 + 0.12), H / 2 + 0.08, D / 2 - 0.18); spout.castShadow = true; g.add(spout);
  }
  const elecBox = new THREE.Mesh(roundedBoxGeo(0.42, 0.58, 0.18, 0.02), M(0xc8ced4, { metalness: 0.35, roughness: 0.5 }));
  elecBox.position.set(-W / 2 - 0.08, 1.55, 1.4); elecBox.castShadow = true; g.add(elecBox);

  // Industrial corrugated sawtooth roof + clerestory skylights
  for (let i = 0; i < 3; i++) {
    const segD = D / 3;
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(segD, 0); shape.lineTo(segD, 1.35); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: W + 0.4, bevelEnabled: false });
    const r = new THREE.Mesh(geo, roofMetalMat);
    r.rotation.y = -Math.PI / 2;
    r.position.set(W / 2 + 0.2, H + 0.15, D / 2 - i * segD - segD);
    r.castShadow = true; r.receiveShadow = true; g.add(r);
    const skyGl = new THREE.Mesh(new THREE.BoxGeometry(W - 0.4, 0.85, 0.06), glassMat);
    skyGl.position.set(0, H + 0.75, D / 2 - (i + 1) * segD + 0.04); g.add(skyGl);
  }

  const band = new THREE.Mesh(roundedBoxGeo(W + 0.22, 0.48, D + 0.22, 0.04), M(col, { roughness: 0.42, metalness: 0.14 }));
  band.position.y = H - 0.18; band.castShadow = true; g.add(band);

  // Recessed sectional industrial roller door + bollards
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.25, 0.24), darkFrameMat);
  doorFrame.position.set(0, 1.78, D / 2 - 0.02); g.add(doorFrame);
  const doorMat = M(0x525a66, { map: steelPBR.map, bumpMap: steelPBR.bumpMap, bumpScale: 0.02, metalness: 0.58, roughness: 0.44 });
  for (let s = 0; s < 6; s++) {
    const slat = new THREE.Mesh(roundedBoxGeo(3.48, 0.47, 0.12, 0.015), doorMat);
    slat.position.set(0, 0.44 + s * 0.51, D / 2 + 0.04); slat.receiveShadow = true; g.add(slat);
  }
  for (const wx of [-1.05, 0, 1.05]) {
    const vl = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.26, 0.14), glassMat);
    vl.position.set(wx, 2.48, D / 2 + 0.05); g.add(vl);
  }
  for (const bx of [-2.12, 2.12]) {
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.85, 14), M(0xdda322, { roughness: 0.38, metalness: 0.2 }));
    bol.position.set(bx, 0.58, D / 2 + 0.48); bol.castShadow = true; g.add(bol);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.14, 14), M(0x1f2226));
    cap.position.set(bx, 0.85, D / 2 + 0.48); g.add(cap);
  }

  for (const wx of [-3.05, 3.05]) {
    const fr = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.35, 0.18), darkFrameMat); fr.position.set(wx, 2.5, D / 2 + 0.02); g.add(fr);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.16, 0.12), glassMat); gl.position.set(wx, 2.5, D / 2 + 0.07); g.add(gl);
    const sl = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.26), stonePlinthMat); sl.position.set(wx, 1.8, D / 2 + 0.08); g.add(sl);
  }
  for (const lx of [-1.5, 1.5]) {
    const sconce = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.18, 16), darkFrameMat); sconce.position.set(lx, 3.65, D / 2 + 0.28); g.add(sconce);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff0c8 })); bulb.position.set(lx, 3.55, D / 2 + 0.28); g.add(bulb);
  }

  const signFrame = new THREE.Mesh(roundedBoxGeo(5.8, 1.32, 0.22, 0.05), darkFrameMat);
  signFrame.position.set(0, H + 0.95, D / 2 + 0.14); signFrame.castShadow = true; g.add(signFrame);
  const signTex = textTexture(`${d.kisa.toLocaleUpperCase('tr-TR')} ATÖLYESİ`, { w: 1024, h: 220, bg: d.renk, fg: '#ffffff', size: 108, stroke: null, border: '#181c24' });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.52, 1.12), M(0xffffff, { map: signTex, roughness: 0.34 }));
  sign.position.set(0, H + 0.95, D / 2 + 0.26); g.add(sign);

  const glow = new THREE.Mesh(
    new THREE.RingGeometry(5.6, 6.25, 56),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false })
  );
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.08; glow.userData.noPick = true; g.add(glow);
  g.userData.glow = glow;

  addDepartmentProps(g, d.id, D, H, { darkFrameMat, glassMat, steelPBR, animFans });
  return g;
}

function addDepartmentProps(g, id, D, H, { darkFrameMat, glassMat, steelPBR, animFans }) {
  const z = D / 2 + 1.85;
  if (id === 'metal') {
    const steelM = M(0x6d7580, { map: steelPBR.map, metalness: 0.72, roughness: 0.4 });
    for (const bx of [-3.9, -2.5]) {
      const wood = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 1.1), M(0x8a653c, { roughness: 0.9 }));
      wood.position.set(bx, 0.18, z); wood.castShadow = true; g.add(wood);
    }
    for (let i = 0; i < 3; i++) {
      const bg = new THREE.Group(); bg.position.set(-3.2, 0.34 + i * 0.22, z - 0.25 + i * 0.24);
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.04, 0.2), steelM); top.position.y = 0.08; top.castShadow = true; bg.add(top);
      const bot = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.04, 0.2), steelM); bot.position.y = -0.08; bg.add(bot);
      const web = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.16, 0.04), steelM); bg.add(web);
      g.add(bg);
    }
    for (const [x, c] of [[3.05, 0x1d5db8], [3.55, 0x5c6672]]) {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.35, 20), M(c, { metalness: 0.35, roughness: 0.38 }));
      cyl.position.set(x, 0.84, D / 2 + 0.45); cyl.castShadow = true; g.add(cyl);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(c, { metalness: 0.35, roughness: 0.38 }));
      dome.position.set(x, 1.51, D / 2 + 0.45); g.add(dome);
      const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.18, 10), M(0xc8a445, { metalness: 0.85, roughness: 0.28 }));
      valve.position.set(x, 1.74, D / 2 + 0.45); g.add(valve);
    }
    const duct = new THREE.Mesh(pipeGeo([[4.25, 2.8, 0.8], [4.65, 2.8, 0.8], [4.65, 4.9, 0.8]], 0.22, 20, 14), M(0xa5adb8, { metalness: 0.72, roughness: 0.34 }));
    duct.castShadow = true; g.add(duct);
  } else if (id === 'tesisat') {
    for (const x of [-3.05, 3.05]) {
      const odu = new THREE.Group(); odu.position.set(x, 0.86, D / 2 + 0.38);
      const body = new THREE.Mesh(roundedBoxGeo(1.08, 0.74, 0.42, 0.03), M(0xeef0ee, { roughness: 0.35, metalness: 0.15 }));
      body.castShadow = true; odu.add(body);
      const cav = new THREE.Mesh(new THREE.CircleGeometry(0.27, 24), M(0x1f2228, { roughness: 0.8 }));
      cav.position.set(-0.16, 0, 0.215); odu.add(cav);
      const fan = new THREE.Group(); fan.position.set(-0.16, 0, 0.222); odu.add(fan);
      for (let b = 0; b < 3; b++) {
        const bl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.075, 0.012), M(0x4b525c, { roughness: 0.45 }));
        const a = (b * Math.PI * 2) / 3; bl.position.set(Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0); bl.rotation.z = a; fan.add(bl);
      }
      animFans.push(fan);
      for (const r of [0.1, 0.18, 0.26]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 6, 24), darkFrameMat);
        ring.position.set(-0.16, 0, 0.232); odu.add(ring);
      }
      g.add(odu);
    }
    const cuMat = M(0xc87a42, { metalness: 0.85, roughness: 0.28 });
    g.add(new THREE.Mesh(pipeGeo([[-2.4, 0.9, D / 2 + 0.2], [-2.4, 3.6, D / 2 + 0.16], [2.4, 3.6, D / 2 + 0.16], [2.4, 0.9, D / 2 + 0.2]], 0.045, 30, 10), cuMat));
    const solar = new THREE.Mesh(roundedBoxGeo(2.8, 0.1, 1.6, 0.03), M(0x1b3352, { metalness: 0.5, roughness: 0.15 }));
    solar.position.set(-2.3, H + 1.35, -0.5); solar.rotation.x = 0.45; solar.castShadow = true; g.add(solar);
  } else if (id === 'motor') {
    const car = new THREE.Group();
    const paint = M(0xb8342a, { metalness: 0.45, roughness: 0.24 });
    const low = new THREE.Mesh(roundedBoxGeo(2.85, 0.62, 1.42, 0.12), paint); low.position.y = 0.62; low.castShadow = true; car.add(low);
    const cabin = new THREE.Mesh(roundedBoxGeo(1.55, 0.52, 1.24, 0.12), paint); cabin.position.set(-0.24, 1.12, 0); cabin.castShadow = true; car.add(cabin);
    const wind = new THREE.Mesh(roundedBoxGeo(1.42, 0.36, 1.26, 0.04), glassMat); wind.position.set(-0.24, 1.13, 0); car.add(wind);
    const eng = new THREE.Mesh(roundedBoxGeo(0.65, 0.34, 0.72, 0.04), M(0x525862, { metalness: 0.72, roughness: 0.4 })); eng.position.set(0.95, 0.75, 0); car.add(eng);
    const hood = new THREE.Mesh(roundedBoxGeo(0.92, 0.05, 1.3, 0.02), paint); hood.position.set(0.84, 1.22, 0); hood.rotation.z = 0.78; hood.castShadow = true; car.add(hood);
    for (const hz of [-0.48, 0.48]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.26), new THREE.MeshStandardMaterial({ color: 0xfff8e4, emissive: 0xffe4a8, emissiveIntensity: 0.4, roughness: 0.15 }));
      hl.position.set(1.41, 0.68, hz); car.add(hl);
    }
    for (const [wx, wz] of [[-0.9, 0.68], [0.9, 0.68], [-0.9, -0.68], [0.9, -0.68]]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 20), M(0x1e2024, { roughness: 0.88 }));
      tire.rotation.x = Math.PI / 2; tire.position.set(wx, 0.32, wz); tire.castShadow = true; car.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.23, 14), M(0xd2d8e0, { metalness: 0.85, roughness: 0.2 }));
      rim.rotation.x = Math.PI / 2; rim.position.set(wx, 0.32, wz); car.add(rim);
    }
    car.position.set(2.55, 0.16, z + 0.15); car.rotation.y = 0.35; g.add(car);
    for (let i = 0; i < 2; i++) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.11, 10, 20), M(0x1f2126, { roughness: 0.9 }));
      t.rotation.x = Math.PI / 2; t.position.set(-3.3, 0.28 + i * 0.21, z); t.castShadow = true; g.add(t);
    }
  } else if (id === 'plastik') {
    const siloMat = M(0xd2d8df, { map: steelPBR.map, metalness: 0.78, roughness: 0.3 });
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 3.0, 24), siloMat); silo.position.set(3.55, 2.38, D / 2 - 0.5); silo.castShadow = true; g.add(silo);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.75, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), siloMat); dome.position.set(3.55, 3.88, D / 2 - 0.5); g.add(dome);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.8, 24), siloMat); cone.rotation.x = Math.PI; cone.position.set(3.55, 0.5, D / 2 - 0.5); g.add(cone);
    const pal = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 1.1), M(0x9a7446, { roughness: 0.9 })); pal.position.set(-3.3, 0.22, z); pal.castShadow = true; g.add(pal);
    for (let i = 0; i < 4; i++) {
      const sack = new THREE.Mesh(roundedBoxGeo(0.68, 0.24, 0.45, 0.09), M([0x2d8dc0, 0xd9ac32, 0xc44f44, 0x3ba672][i], { roughness: 0.72 }));
      sack.position.set(-3.65 + (i % 2) * 0.72, 0.40 + Math.floor(i / 2) * 0.22, z + (i % 2 ? 0.18 : -0.18));
      sack.rotation.y = (i - 1.5) * 0.08; sack.castShadow = true; g.add(sack);
    }
  }
}

// Realistic Botanical Tree: textured bark trunk + forked 3D branches + 30 crisscrossed alpha-tested leaf cluster cards!
function makeBotanicalTree(x, z, s, barkPBR, leafMat) {
  const g = new THREE.Group();
  const sh = contactShadow(4.6, 4.6, 0.34); sh.position.y = 0.04; g.add(sh);
  const barkMat = M(0xffffff, { map: barkPBR.map, bumpMap: barkPBR.bumpMap, bumpScale: 0.06, roughness: 0.94 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 2.4, 12), barkMat);
  trunk.position.y = 1.2; trunk.castShadow = true; trunk.receiveShadow = true; g.add(trunk);

  // 4 organic angled main branches
  const branches = [
    [0.55, 2.55, 0.35, 0.55, 0.45],
    [-0.6, 2.45, 0.3, -0.52, -0.4],
    [0.2, 2.6, -0.58, -0.48, 0.22],
    [-0.25, 2.75, -0.45, 0.45, -0.32],
  ];
  for (const [bx, by, bz, rx, rz] of branches) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.11, 1.35, 8), barkMat);
    br.position.set(bx * 0.5, by, bz * 0.5); br.rotation.set(rx, 0, rz); br.castShadow = true; g.add(br);
  }

  // 28 layered botanical foliage cards with varied orientations for genuine realistic canopy volume!
  const cardGeo = new THREE.PlaneGeometry(1.55, 1.55);
  const crownCenters = [
    [0, 3.6, 0], [0.95, 3.25, 0.55], [-0.98, 3.15, 0.5], [0.4, 3.35, -0.95], [-0.65, 3.45, -0.82],
    [0.75, 4.15, -0.25], [-0.55, 4.25, 0.35], [0.1, 4.55, -0.1], [1.1, 2.85, -0.35], [-1.05, 2.85, -0.2],
  ];
  crownCenters.forEach(([cx, cy, cz], i) => {
    for (let k = 0; k < 3; k++) {
      const m = new THREE.Mesh(cardGeo, leafMat);
      m.position.set(cx + (k - 1) * 0.16, cy + (k % 2) * 0.12, cz + (1 - k) * 0.14);
      m.rotation.set((k - 1) * 0.55 + (i % 3) * 0.18, (i * 1.15) + k * 1.05, (k - 1) * 0.35);
      m.castShadow = true; m.receiveShadow = true;
      g.add(m);
    }
  });

  g.position.set(x, 0, z); g.scale.setScalar(s);
  return g;
}

function makeShrub(x, y, z, leafMat, flower = false) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const geo = new THREE.PlaneGeometry(0.68, 0.55);
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(geo, leafMat);
    p.rotation.set(0.15, (i * Math.PI) / 4, 0);
    p.position.y = 0.16; p.castShadow = true; g.add(p);
  }
  if (flower) {
    for (let j = 0; j < 3; j++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), M(j % 2 ? 0xd94b42 : 0xeab636, { roughness: 0.6 }));
      fl.position.set((j - 1) * 0.12, 0.34, (j % 2) * 0.08 - 0.04); g.add(fl);
    }
  }
  return g;
}

function makeBench(x, z, r) {
  const g = new THREE.Group();
  const wood = M(0x845430, { roughness: 0.72 });
  const iron = M(0x282c32, { metalness: 0.75, roughness: 0.38 });
  for (let i = 0; i < 3; i++) {
    const sl = new THREE.Mesh(roundedBoxGeo(2.1, 0.055, 0.13, 0.015), wood);
    sl.position.set(0, 0.48, -0.15 + i * 0.15); sl.castShadow = true; g.add(sl);
  }
  for (let i = 0; i < 2; i++) {
    const bk = new THREE.Mesh(roundedBoxGeo(2.1, 0.14, 0.05, 0.015), wood);
    bk.position.set(0, 0.72 + i * 0.18, -0.24 - i * 0.03); bk.rotation.x = -0.16; bk.castShadow = true; g.add(bk);
  }
  for (const lx of [-0.85, 0.85]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.44), iron);
    leg.position.set(lx, 0.24, 0); leg.castShadow = true; g.add(leg);
  }
  const sh = contactShadow(2.4, 0.9, 0.3); sh.position.y = 0.04; g.add(sh);
  g.position.set(x, 0, z); g.rotation.y = r;
  return g;
}

function makeLamp(x, z) {
  const g = new THREE.Group();
  const iron = M(0x262a30, { metalness: 0.75, roughness: 0.36 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.45, 12), iron); base.position.y = 0.22; base.castShadow = true; g.add(base);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 4.0, 12), iron); p.position.y = 2.2; p.castShadow = true; g.add(p);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 0.07), iron); arm.position.set(0.22, 4.15, 0); g.add(arm);
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.12, 16), iron); hood.position.set(0.42, 4.08, 0); g.add(hood);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), new THREE.MeshStandardMaterial({ color: 0xfff5d8, emissive: 0xffe4a8, emissiveIntensity: 0.65, roughness: 0.2 }));
  globe.position.set(0.42, 3.94, 0); g.add(globe);
  g.position.set(x, 0, z);
  return g;
}

function makeBin(x, z) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.68, 16), M(0x3a434e, { metalness: 0.55, roughness: 0.42 }));
  body.position.y = 0.36; body.castShadow = true; g.add(body);
  const lid = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.025, 8, 18), M(0x232830, { metalness: 0.6, roughness: 0.35 }));
  lid.rotation.x = Math.PI / 2; lid.position.y = 0.71; g.add(lid);
  g.position.set(x, 0, z);
  return g;
}

function flagTexture() {
  const cv = document.createElement('canvas'); cv.width = 450; cv.height = 300;
  const g = cv.getContext('2d');
  g.fillStyle = '#d90a17'; g.fillRect(0, 0, 450, 300);
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(150, 150, 75, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#d90a17'; g.beginPath(); g.arc(169, 150, 60, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath();
  const cx = 244, cy = 150, R = 37, r = 14.5;
  for (let i = 0; i < 10; i++) {
    const a = Math.PI + (i * Math.PI) / 5;
    const rr = i % 2 ? r : R;
    g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
