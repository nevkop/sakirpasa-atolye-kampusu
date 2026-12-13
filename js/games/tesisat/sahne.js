// Tesisat · Acil Servis — apartment scene: room, kitchen, boiler, radiator, split AC, balcony.
// Returns hotspots (HS), camera views (VIEWS) and a small device API used by the game.
import * as THREE from 'three';
import { part, textTexture, glowTexture, grainTexture } from '../../core/toon.js';
import { sfx2 } from '../../core/audio.js';

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const CHROME = () => M(0xd8dde3, { metalness: 0.9, roughness: 0.18 });
const BRASS = () => M(0xc9a447, { metalness: 0.85, roughness: 0.3 });

function box(w, h, d, mat, x, y, z, parent, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
function cyl(r, h, mat, x, y, z, parent, seg = 16, r2) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r2 ?? r, h, seg), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function canvasPlane(w, h, pxW, pxH) {
  const cv = document.createElement('canvas'); cv.width = pxW; cv.height = pxH;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  return { mesh, ctx: cv.getContext('2d'), tex, cv };
}

export const VIEWS = {
  oda: { pos: [0.8, 1.62, 2.3], look: [-0.6, 1.15, -1.6] },
  kombi: { pos: [-0.3, 1.62, -1.32], look: [-0.3, 1.52, -2.3] },
  'kombi-alt': { pos: [-0.22, 1.42, -1.6], look: [-0.3, 1.2, -2.35] },
  petek: { pos: [2.05, 1.15, -1.25], look: [1.85, 0.48, -2.4] },
  lavabo: { pos: [-2.2, 1.55, -1.4], look: [-2.2, 1.06, -2.35] },
  'lavabo-genis': { pos: [-2.15, 1.35, -0.75], look: [-2.2, 0.72, -2.3] },
  'lavabo-alt': { pos: [-2.2, 0.8, -1.15], look: [-2.2, 0.42, -2.3] },
  klima: { pos: [-2.3, 1.85, 0.8], look: [-3.4, 2.08, 0.55] },
  'klima-ic': { pos: [-2.55, 2.12, 0.3], look: [-3.4, 2.3, 0.3] },
  dis: { pos: [3.15, 1.15, 0.25], look: [4.35, 0.32, 0.12] },
};

export function buildScene(scene, renderer) {
  const HS = {};
  const hs = (id, ad, x, y, z, gorus) => { HS[id] = { id, ad, pos: new THREE.Vector3(x, y, z), gorus }; };
  const anim = []; // { obj, prop path setter, cur, target, speed }
  const tween = (apply, init = 0, speed = 6) => { const t = { cur: init, target: init, apply, speed }; anim.push(t); apply(init); return t; };

  // ------------------------------------------------------------ room shell
  const room = new THREE.Group(); scene.add(room);
  const wallMat = M(0xe6e1d8, { roughness: 0.95 });
  const plankTex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
    for (let row = 0; row < 8; row++) {
      let x = -Math.random() * 200;
      while (x < 512) {
        const w = 160 + Math.random() * 220, tone = 120 + Math.random() * 40;
        g.fillStyle = `rgb(${tone + 40},${tone - 5},${tone - 50})`; g.fillRect(x, row * 64, w, 64);
        for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(70,40,15,${0.05 + Math.random() * 0.08})`; g.beginPath(); const yy = row * 64 + Math.random() * 64; g.moveTo(x, yy); g.bezierCurveTo(x + w * 0.3, yy + 4, x + w * 0.6, yy - 4, x + w, yy + 2); g.stroke(); }
        g.fillStyle = 'rgba(40,22,8,.55)'; g.fillRect(x, row * 64, 2, 64);
        x += w;
      }
      g.fillStyle = 'rgba(40,22,8,.5)'; g.fillRect(0, row * 64, 512, 2);
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2.2); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  })();
  const floorMat = M(0xffffff, { map: plankTex, roughness: 0.55 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7, 5), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; room.add(floor);
  // parquet lines
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(7, 5), M(0xf4f1ea, { roughness: 1 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = 2.7; room.add(ceil);
  const back = box(7, 2.7, 0.1, wallMat, 0, 1.35, -2.55, room, false);
  // back wall window hole is faked with a bright window plane in front of the wall
  box(0.1, 2.7, 5, wallMat, -3.55, 1.35, 0, room, false);
  // right wall with balcony door opening z∈[-0.5,0.8]
  box(0.1, 2.7, 2.0, wallMat, 3.55, 1.35, -1.5, room, false);
  box(0.1, 2.7, 1.7, wallMat, 3.55, 1.35, 1.65, room, false);
  box(0.1, 0.6, 1.3, wallMat, 3.55, 2.4, 0.15, room, false);
  box(0.12, 2.12, 0.06, M(0xffffff), 3.55, 1.06, -0.53, room); box(0.12, 2.12, 0.06, M(0xffffff), 3.55, 1.06, 0.83, room);
  // skirting
  box(7, 0.08, 0.02, M(0xffffff), 0, 0.04, -2.49, room, false);
  // tiles behind kitchen counter
  const tileTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#dfe9ec'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#aebec4'; g.lineWidth = 3; g.strokeRect(0, 0, 64, 64); g.strokeRect(64, 0, 64, 64); g.strokeRect(0, 64, 64, 64); g.strokeRect(64, 64, 64, 64); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 2); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const tiles = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.7), M(0xffffff, { map: tileTex, roughness: 0.3 }));
  tiles.position.set(-2.15, 1.25, -2.495); room.add(tiles);

  // window above radiator
  const win = new THREE.Group(); room.add(win);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshBasicMaterial({ color: 0xbfe3ff }));
  sky.position.set(1.8, 1.65, -2.49); win.add(sky);
  const frameM = M(0xffffff, { roughness: 0.4 });
  box(1.6, 0.06, 0.08, frameM, 1.8, 1.08, -2.47, win); box(1.6, 0.06, 0.08, frameM, 1.8, 2.22, -2.47, win);
  box(0.06, 1.2, 0.08, frameM, 1.03, 1.65, -2.47, win); box(0.06, 1.2, 0.08, frameM, 2.57, 1.65, -2.47, win); box(0.04, 1.2, 0.06, frameM, 1.8, 1.65, -2.46, win);
  box(1.7, 0.04, 0.22, M(0xf0f0f0), 1.8, 1.04, -2.4, win);
  // curtains
  const curtM = M(0x7d9a8c, { roughness: 0.95, side: THREE.DoubleSide });
  for (const x of [0.85, 2.75]) { const c = box(0.3, 1.6, 0.05, curtM, x, 1.75, -2.4, win); c.castShadow = false; }

  // sofa, rug, coffee table, tv unit, plant (living room side)
  const sofaM = M(0x4a5a78, { roughness: 0.9 });
  box(2.0, 0.42, 0.85, sofaM, 0.6, 0.21, 1.9, room); box(2.0, 0.5, 0.2, sofaM, 0.6, 0.6, 2.28, room);
  box(0.2, 0.62, 0.85, sofaM, -0.45, 0.31, 1.9, room); box(0.2, 0.62, 0.85, sofaM, 1.65, 0.31, 1.9, room);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), M(0xb04a3a, { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0.7, 0.004, 0.75); room.add(rug);
  box(1.0, 0.05, 0.55, M(0x6b4a2a, { roughness: 0.5 }), 0.7, 0.4, 0.8, room);
  for (const [x, z] of [[0.25, 0.58], [1.15, 0.58], [0.25, 1.02], [1.15, 1.02]]) box(0.04, 0.38, 0.04, M(0x3b2a18), x, 0.19, z, room);
  box(0.18, 0.1, 0.12, M(0xd9cbb0), 0.55, 0.47, 0.8, room); // tea box
  cyl(0.04, 0.09, M(0xffffff, { roughness: 0.2 }), 0.9, 0.47, 0.75, room);
  box(1.4, 0.45, 0.4, M(0x2f2a26), 1.4, 0.23, -0.1, room).rotation.y = -Math.PI / 2;
  const plantPot = cyl(0.15, 0.3, M(0xc56a3c), 3.2, 0.15, -2.2, room, 14, 0.12);
  for (let i = 0; i < 7; i++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), M(0x3f7a3a, { roughness: 0.8 })); lf.scale.set(0.6, 1.4, 0.3); lf.position.set(3.2 + Math.cos(i) * 0.12, 0.55 + (i % 3) * 0.12, -2.2 + Math.sin(i) * 0.12); lf.rotation.z = Math.cos(i * 2) * 0.5; room.add(lf); }
  // ceiling lamp
  cyl(0.25, 0.12, M(0xfaf3e0, { emissive: 0xfff1c9, emissiveIntensity: 0.6 }), 0, 2.62, 0, room, 20, 0.32);
  // fridge + upper cabinets in kitchen corner
  box(0.65, 1.8, 0.62, M(0xf2f3f5, { roughness: 0.3 }), -3.1, 0.9, -1.45, room);
  box(0.02, 0.5, 0.03, CHROME(), -2.78, 1.3, -1.12, room);
  const cabM = M(0xd8c3a1, { roughness: 0.6 });
  box(1.5, 0.6, 0.35, cabM, -2.65, 2.15, -2.35, room);
  // dish rack / kettle props on counter
  box(0.3, 0.16, 0.22, M(0x9aa0a8, { metalness: 0.6, roughness: 0.4 }), -1.45, 0.98, -2.25, room);
  cyl(0.08, 0.2, M(0x222222, { roughness: 0.3 }), -2.95, 1.0, -2.25, room);

  // ------------------------------------------------------------ kitchen counter + sink
  const counter = new THREE.Group(); room.add(counter);
  const carcass = M(0xd8c3a1, { roughness: 0.6 });
  box(2.4, 0.86, 0.6, carcass, -2.2, 0.43, -2.2, counter).visible = false; // replaced by open cabinet parts below
  // side panels + doors left/right, open cabinet under the sink
  box(0.8, 0.86, 0.6, carcass, -3.0, 0.43, -2.2, counter);
  box(0.8, 0.86, 0.6, carcass, -1.4, 0.43, -2.2, counter);
  box(0.8, 0.04, 0.6, M(0x3a3430), -2.2, 0.02, -2.2, counter); // cabinet floor
  box(0.8, 0.86, 0.02, M(0x8c7a62), -2.2, 0.43, -2.49, counter); // cabinet back
  const doorL = box(0.4, 0.8, 0.02, carcass, -2.6, 0.45, -1.9, counter); doorL.position.set(-2.78, 0.45, -1.72); doorL.rotation.y = -1.3;
  const doorR = box(0.4, 0.8, 0.02, carcass, -1.8, 0.45, -1.9, counter); doorR.position.set(-1.62, 0.45, -1.72); doorR.rotation.y = 1.3;
  const top = box(2.45, 0.04, 0.64, M(0x2e2d2b, { roughness: 0.35 }), -2.2, 0.88, -2.2, counter);
  top.material.map = grainTexture('beton', 2);
  // basin (steel) – rim + inner box
  const steel = M(0xc7ccd2, { metalness: 0.85, roughness: 0.28 });
  box(0.56, 0.01, 0.44, steel, -2.2, 0.905, -2.2, counter);
  const basin = box(0.48, 0.18, 0.36, M(0x9da3aa, { metalness: 0.8, roughness: 0.35 }), -2.2, 0.82, -2.2, counter);
  const drainRing = cyl(0.035, 0.005, CHROME(), -2.2, 0.732, -2.2, counter);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.34), M(0x6e8f86, { transparent: true, opacity: 0.75, roughness: 0.1 }));
  water.rotation.x = -Math.PI / 2; water.position.set(-2.2, 0.86, -2.2); counter.add(water);
  // faucet (batarya)
  const fauc = new THREE.Group(); fauc.position.set(-2.2, 0.91, -2.44); counter.add(fauc);
  cyl(0.028, 0.03, CHROME(), 0, 0.015, 0, fauc);
  cyl(0.022, 0.22, CHROME(), 0, 0.13, 0, fauc);
  const spout = cyl(0.012, 0.22, CHROME(), 0, 0.22, 0.1, fauc); spout.rotation.x = Math.PI / 2;
  cyl(0.014, 0.03, CHROME(), 0, 0.205, 0.205, fauc);
  const cartridge = cyl(0.02, 0.05, BRASS(), 0, 0.26, 0, fauc);
  const lever = new THREE.Group(); lever.position.set(0, 0.25, 0); fauc.add(lever);
  cyl(0.026, 0.035, CHROME(), 0, 0.015, 0, lever);
  const lv = box(0.014, 0.012, 0.11, CHROME(), 0, 0.035, 0.045, lever); lv.rotation.x = -0.25;
  hs('l-kol', 'Batarya kolu', -2.2, 1.18, -2.44, 'lavabo-genis');
  hs('l-kartus', 'Kartuş', -2.2, 1.17, -2.44, 'lavabo');
  hs('l-batarya', 'Batarya', -2.2, 1.1, -2.24, 'lavabo');
  hs('l-gider', 'Lavabo gideri', -2.2, 0.88, -2.2, 'lavabo');
  // angle valves + flex hoses
  const valves = [], valveGroups = [], valveParts = [];
  for (const dx of [-0.16, 0.16]) {
    const g = new THREE.Group(); g.position.set(-2.2 + dx, 0.42, -2.45); counter.add(g); valveGroups.push(g);
    const vb1 = cyl(0.014, 0.06, CHROME(), 0, 0, 0.03, g); vb1.rotation.x = Math.PI / 2;
    const vb2 = cyl(0.016, 0.05, CHROME(), 0, 0.03, 0.05, g);
    const handle = new THREE.Group(); handle.position.set(0, 0, 0.07); g.add(handle);
    const hd = box(0.05, 0.016, 0.012, M(dx < 0 ? 0x2f6fd6 : 0xd63a2f, { roughness: 0.4 }), 0, 0, 0, handle);
    const hose = cyl(0.007, 0.45, M(0xb9bfc6, { metalness: 0.7, roughness: 0.5 }), dx * 0.4, 0.27, -0.02, g); hose.rotation.z = -dx * 0.3;
    valves.push(handle); valveParts.push(vb1, vb2, handle);
  }
  hs('l-aramusluk', 'Ara musluklar', -2.2, 0.43, -2.38, 'lavabo-alt');
  // siphon (bottle trap style) + wall drain
  const sifon = new THREE.Group(); sifon.position.set(-2.2, 0.5, -2.2); counter.add(sifon);
  const white = M(0xeeeeee, { roughness: 0.5 });
  cyl(0.02, 0.22, white, 0, 0.13, 0, sifon);           // tail piece from basin
  const bottle = new THREE.Group(); sifon.add(bottle);
  cyl(0.045, 0.16, white, 0, -0.04, 0, bottle);          // bottle body
  const gunk = cyl(0.04, 0.08, M(0x4a3b22, { roughness: 1 }), 0, -0.07, 0, bottle);
  const nut = cyl(0.05, 0.035, M(0xdcdcdc, { roughness: 0.45 }), 0, 0.045, 0, sifon);
  const outPipe = cyl(0.018, 0.28, white, 0, 0.0, -0.15, sifon); outPipe.rotation.x = Math.PI / 2;
  hs('l-sifon', 'Sifon', -2.2, 0.48, -2.18, 'lavabo-alt');
  const bucket = cyl(0.13, 0.22, M(0x2f8fd6, { roughness: 0.5 }), -2.2, 0.13, -2.1, counter, 18, 0.11);
  bucket.visible = false;

  // ------------------------------------------------------------ boiler (kombi)
  const kombi = new THREE.Group(); kombi.position.set(-0.3, 1.65, -2.35); room.add(kombi);
  const kWhite = M(0xf7f7f5, { roughness: 0.35 });
  box(0.42, 0.7, 0.3, kWhite, 0, 0, 0, kombi);
  const kStrip = box(0.42, 0.12, 0.005, M(0x2a2d33, { roughness: 0.3 }), 0, -0.24, 0.151, kombi);
  const disp = canvasPlane(0.17, 0.07, 256, 104);
  disp.mesh.position.set(0.04, -0.235, 0.155); kombi.add(disp.mesh);
  const resetBtn = cyl(0.012, 0.01, M(0xd63a2f, { roughness: 0.3 }), -0.15, -0.235, 0.155, kombi); resetBtn.rotation.x = Math.PI / 2;
  // manometer dial
  const dial = canvasPlane(0.07, 0.07, 160, 160);
  dial.mesh.position.set(0.15, -0.235, 0.158); kombi.add(dial.mesh);
  const bezel = cyl(0.038, 0.006, CHROME(), 0.15, -0.235, 0.154, kombi, 28); bezel.rotation.x = Math.PI / 2;
  {
    const g = dial.ctx; g.fillStyle = '#f4f4f0'; g.beginPath(); g.arc(80, 80, 78, 0, Math.PI * 2); g.fill();
    g.lineWidth = 6; g.strokeStyle = '#333'; g.stroke();
    // zones 0..4 bar over 270°
    const ang = b => (-225 + b / 4 * 270) * Math.PI / 180;
    const arc = (a, b, col) => { g.strokeStyle = col; g.lineWidth = 12; g.beginPath(); g.arc(80, 80, 60, ang(a), ang(b)); g.stroke(); };
    arc(0, 1, '#e8a33a'); arc(1, 2, '#3fb06b'); arc(2.5, 4, '#d23b3b');
    g.fillStyle = '#222'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center';
    for (let b = 0; b <= 4; b++) { const a = ang(b); g.fillText(String(b), 80 + Math.cos(a) * 40, 86 + Math.sin(a) * 40); }
    g.font = 'bold 15px sans-serif'; g.fillText('bar', 80, 125); dial.tex.needsUpdate = true;
  }
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.028, 0.002), M(0xd02020));
  needle.geometry.translate(0, 0.012, 0);
  needle.position.set(0.15, -0.235, 0.16); kombi.add(needle);
  // pipes below the boiler
  const pipeM = M(0xb87333, { metalness: 0.8, roughness: 0.35 });
  const pipeX = [-0.15, -0.075, 0, 0.075, 0.15];
  for (const x of pipeX) cyl(0.011, 0.45, pipeM, x, -0.58, 0, kombi);
  // gas valve (yellow lever) on the middle pipe
  const gasValve = new THREE.Group(); gasValve.position.set(0, -0.5, 0.02); kombi.add(gasValve);
  cyl(0.018, 0.05, BRASS(), 0, 0, 0, gasValve);
  const gasLever = new THREE.Group(); gasLever.position.set(0, 0, 0.02); gasValve.add(gasLever);
  box(0.07, 0.012, 0.014, M(0xf2c230, { roughness: 0.4 }), 0.03, 0, 0.005, gasLever);
  // heating isolation valves (red / blue) on the outer pipes
  const isoLevers = [], isoGroups = [];
  for (const [x, col] of [[-0.15, 0xd63a2f], [0.15, 0x2f6fd6]]) {
    const g = new THREE.Group(); g.position.set(x, -0.5, 0.02); kombi.add(g); isoGroups.push(g);
    cyl(0.016, 0.045, BRASS(), 0, 0, 0, g);
    const l = new THREE.Group(); l.position.set(0, 0, 0.02); g.add(l);
    box(0.06, 0.012, 0.014, M(col, { roughness: 0.4 }), 0, 0.025, 0.005, l).rotation.z = Math.PI / 2;
    isoLevers.push(l);
  }
  // filling valve (blue knob) under the body
  const fillKnob = cyl(0.016, 0.022, M(0x2f6fd6, { roughness: 0.4 }), 0.075, -0.39, 0.06, kombi); fillKnob.rotation.x = Math.PI / 2;
  // union nut (rakor) on the leftmost pipe + safety valve outlet
  const rakorNut = cyl(0.02, 0.03, BRASS(), -0.15, -0.66, 0, kombi, 6);
  const safety = cyl(0.009, 0.22, M(0xb9bfc6, { metalness: 0.6, roughness: 0.4 }), 0.22, -0.48, 0.02, kombi);
  hs('k-ekran', 'Kombi ekranı', -0.26, 1.415, -2.19, 'kombi');
  hs('k-mano', 'Manometre', -0.15, 1.415, -2.19, 'kombi');
  hs('k-reset', 'Reset düğmesi', -0.45, 1.415, -2.19, 'kombi');
  hs('k-dolum', 'Dolum musluğu', -0.225, 1.26, -2.29, 'kombi-alt');
  hs('k-gaz', 'Gaz vanası', -0.3, 1.15, -2.31, 'kombi-alt');
  hs('k-altvana', 'Kombi altı vanaları', -0.45, 1.15, -2.31, 'kombi-alt');
  hs('k-rakor', 'Alt bağlantı rakoru', -0.45, 0.99, -2.33, 'kombi-alt');
  hs('k-emniyet', 'Emniyet ventili', -0.08, 1.06, -2.33, 'kombi-alt');
  // floor puddle under boiler
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.25, 24), M(0x8fb3c9, { transparent: true, opacity: 0.55, roughness: 0.05 }));
  puddle.rotation.x = -Math.PI / 2; puddle.position.set(-0.4, 0.003, -2.2); room.add(puddle);

  // ------------------------------------------------------------ radiator (petek)
  const rad = new THREE.Group(); rad.position.set(1.8, 0.45, -2.42); room.add(rad);
  const radM = M(0xf5f5f2, { roughness: 0.4 });
  for (let i = 0; i < 22; i++) box(0.055, 0.56, 0.1, radM, -0.7 + i * 0.0667, 0, 0, rad);
  const radTop = box(1.5, 0.03, 0.08, radM, 0, 0.29, 0, rad), radBot = box(1.5, 0.03, 0.08, radM, 0, -0.29, 0, rad);
  const bleed = cyl(0.012, 0.03, CHROME(), 0.76, 0.25, 0.03, rad); bleed.rotation.z = Math.PI / 2;
  const trv = cyl(0.025, 0.08, M(0xffffff), -0.8, -0.22, 0.05, rad);
  hs('p-ust', 'Peteğin üstü', 1.8, 0.7, -2.36, 'petek');
  hs('p-alt', 'Peteğin altı', 1.8, 0.2, -2.36, 'petek');
  hs('p-purjor', 'Pürjör (hava alma)', 2.58, 0.7, -2.38, 'petek');

  // ------------------------------------------------------------ split AC indoor unit (left wall)
  const ac = new THREE.Group(); ac.position.set(-3.38, 2.3, 0.3); room.add(ac);
  box(0.22, 0.29, 0.9, M(0xfbfbfb, { roughness: 0.3 }), 0, 0, 0, ac);
  const filterTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#e8eef2'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#9fb3c0'; for (let i = 0; i < 64; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 3); return t; })();
  const filters = new THREE.Group(); ac.add(filters);
  const filterMats = [];
  for (const dz of [-0.2, 0.2]) {
    const fm = M(0xffffff, { map: filterTex, roughness: 0.9 });
    const f = box(0.01, 0.18, 0.36, fm, 0.085, 0.04, dz, filters);
    const dust = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.18), M(0x7a6a52, { transparent: true, opacity: 0.9, roughness: 1 }));
    dust.rotation.y = Math.PI / 2; dust.position.set(0.091, 0.04, dz); filters.add(dust);
    filterMats.push(dust.material);
  }
  const panel = new THREE.Group(); panel.position.set(0.112, 0.145, 0); ac.add(panel); // hinge at top front
  box(0.012, 0.24, 0.88, M(0xffffff, { roughness: 0.25 }), 0.004, -0.12, 0, panel);
  const louver = box(0.06, 0.012, 0.8, M(0xeeeeee), 0.09, -0.13, 0, ac);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshBasicMaterial({ color: 0x33ff88 }));
  led.position.set(0.122, -0.08, 0.38); ac.add(led);
  // socket + plug
  box(0.02, 0.08, 0.08, M(0xffffff), -3.49, 1.98, 0.9, room);
  const plug = box(0.05, 0.045, 0.045, M(0xf0f0f0), -3.46, 1.98, 0.9, room);
  const acCable = cyl(0.005, 0.32, M(0xf0f0f0), -3.47, 2.15, 0.9, room);
  // remote on a wall holder
  box(0.02, 0.17, 0.06, M(0xffffff), -3.48, 1.35, 1.1, room);
  const remote = box(0.025, 0.14, 0.045, M(0xe8e8e8), -3.46, 1.37, 1.1, room);
  hs('a-panel', 'Ön panel', -3.26, 2.3, 0.3, 'klima');
  hs('a-filtre', 'Filtreler', -3.25, 2.34, 0.3, 'klima-ic');
  hs('a-ic', 'Üfleme ağzı', -3.27, 2.18, 0.3, 'klima');
  hs('a-fis', 'Fiş', -3.43, 1.98, 0.9, 'klima');
  hs('a-kumanda', 'Kumanda', -3.43, 1.37, 1.1, 'klima');

  // ------------------------------------------------------------ balcony + outdoor unit
  const balc = new THREE.Group(); scene.add(balc);
  const bfloor = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.4), M(0x9c9a94, { map: grainTexture('beton', 2), roughness: 0.9 }));
  bfloor.rotation.x = -Math.PI / 2; bfloor.position.set(4.35, 0.0, 0.15); bfloor.receiveShadow = true; balc.add(bfloor);
  const railM = M(0x3a3d42, { metalness: 0.6, roughness: 0.5 });
  box(0.04, 0.04, 2.4, railM, 5.12, 1.0, 0.15, balc);
  for (let z = -1.0; z <= 1.3; z += 0.12) box(0.015, 1.0, 0.015, railM, 5.12, 0.5, z, balc);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshBasicMaterial({ color: 0xa9d3f2 }));
  outside.position.set(9, 2, 0); outside.rotation.y = -Math.PI / 2; balc.add(outside);
  for (let i = 0; i < 6; i++) { const b = box(1.2, 2 + i % 3, 1, M(0xd8cfc0 - i * 0x050505), 8, 1 + (i % 3) * 0.5, -4 + i * 1.6, balc, false); }
  const odu = new THREE.Group(); odu.position.set(4.5, 0.38, 0.12); balc.add(odu);
  box(0.3, 0.55, 0.8, M(0xeeeeea, { roughness: 0.4 }), 0, 0, 0, odu);
  const grille = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), M(0x2a2c30, { roughness: 0.6 }));
  grille.rotation.y = -Math.PI / 2; grille.position.set(-0.152, 0.02, -0.12); odu.add(grille);
  const fan = new THREE.Group(); fan.position.set(-0.14, 0.02, -0.12); odu.add(fan);
  for (let i = 0; i < 3; i++) { const bl = box(0.01, 0.17, 0.06, M(0x555a60), 0, 0, 0, fan); bl.rotation.x = i * Math.PI * 2 / 3; bl.position.set(0, Math.cos(i * 2.09) * 0.08, Math.sin(i * 2.09) * 0.08); }
  box(0.31, 0.06, 0.8, M(0xdedbd2), 0, -0.3, 0, odu);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), new THREE.MeshBasicMaterial({ map: textTexture('R32', { w: 256, h: 128, bg: '#ffffff', fg: '#1f4fa0', size: 64, stroke: null, border: '#888' }) }));
  label.rotation.y = -Math.PI / 2; label.position.set(-0.155, 0.17, 0.25); odu.add(label);
  const labelBack = box(0.004, 0.088, 0.168, M(0xffffff), -0.152, 0.17, 0.25, odu);
  // service valves + flare joints on the front-right
  const flare = [];
  for (const [i, y] of [[1, -0.08], [2, -0.18]]) {
    const v = cyl(0.017, 0.04, BRASS(), -0.18, y, 0.34, odu, 6); v.rotation.x = Math.PI / 2;
    const p = cyl(i === 1 ? 0.007 : 0.01, 0.9, pipeM, -0.18, y, 0.8, odu); p.rotation.x = Math.PI / 2;
    flare.push(v);
  }
  const port = cyl(0.009, 0.04, BRASS(), -0.17, -0.02, 0.36, odu); port.rotation.z = Math.PI / 2;
  hs('a-dis', 'Dış ünite bağlantısı', 4.32, 0.3, 0.45, 'dis');
  hs('a-rakor1', 'Üst rakor (ince boru)', 4.32, 0.3, 0.45, 'dis');
  hs('a-rakor2', 'Alt rakor (kalın boru)', 4.32, 0.2, 0.45, 'dis');
  hs('a-servis', 'Servis ağzı', 4.33, 0.36, 0.48, 'dis');
  hs('a-etiket', 'Cihaz etiketi', 4.35, 0.55, 0.37, 'dis');
  // tools that appear on the balcony floor
  const pump = new THREE.Group(); pump.position.set(4.3, 0.1, 0.95); balc.add(pump);
  box(0.3, 0.2, 0.14, M(0xe0461f, { roughness: 0.4 }), 0, 0, 0, pump); cyl(0.07, 0.2, M(0x2a2c30), 0, 0.15, 0, pump);
  const gaugeMani = new THREE.Group(); gaugeMani.position.set(4.2, 0.62, 0.62); gaugeMani.rotation.y = -Math.PI / 2; balc.add(gaugeMani);
  box(0.16, 0.06, 0.04, M(0x2a2c30), 0, 0, 0, gaugeMani);
  for (const [x, c] of [[-0.05, 0x2f6fd6], [0.05, 0xd63a2f]]) { const gg = cyl(0.035, 0.02, M(c), x, 0.05, 0, gaugeMani, 20); gg.rotation.x = Math.PI / 2; }
  const tank = new THREE.Group(); tank.position.set(4.05, 0.0, -0.62); balc.add(tank);
  box(0.28, 0.04, 0.28, M(0x2a2c30), 0, 0.02, 0, tank);
  cyl(0.1, 0.38, M(0x46a3d9, { roughness: 0.4 }), 0, 0.24, 0, tank);
  const scaleCv = canvasPlane(0.12, 0.04, 192, 64); scaleCv.mesh.position.set(-0.141, 0.025, 0); scaleCv.mesh.rotation.y = -Math.PI / 2; tank.add(scaleCv.mesh);
  pump.visible = gaugeMani.visible = tank.visible = false;
  // foam bubbles
  const foamMat = M(0xffffff, { transparent: true, opacity: 0.9, roughness: 0.2 });
  const foams = [new THREE.Group(), new THREE.Group()];
  foams.forEach((f, i) => { f.position.set(4.32, i === 0 ? 0.3 : 0.2, 0.45); balc.add(f); for (let k = 0; k < 14; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.008 + Math.random() * 0.008, 8, 6), foamMat); b.position.set((Math.random() - 0.5) * 0.03, (Math.random() - 0.5) * 0.04, (Math.random() - 0.5) * 0.05); f.add(b); } f.visible = false; });

  // ------------------------------------------------------------ particles (drops + puffs)
  const ND = 240;
  const mkPts = (color, size, op) => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(ND * 3); for (let i = 0; i < ND; i++) pos[i * 3 + 1] = -99;
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, color, map: glowTexture(), transparent: true, opacity: op, depthWrite: false }));
    pts.frustumCulled = false; scene.add(pts);
    return { pts, pos, vel: new Float32Array(ND * 3), life: new Float32Array(ND), idx: 0 };
  };
  const drops = mkPts(0x7fc4ff, 0.03, 0.95), puffs = mkPts(0xffffff, 0.07, 0.6);
  function emit(sys, p, v, life) {
    const i = sys.idx++ % ND;
    sys.pos[i * 3] = p.x; sys.pos[i * 3 + 1] = p.y; sys.pos[i * 3 + 2] = p.z;
    sys.vel[i * 3] = v.x; sys.vel[i * 3 + 1] = v.y; sys.vel[i * 3 + 2] = v.z; sys.life[i] = life;
  }
  const tmp = new THREE.Vector3(), tv = new THREE.Vector3();

  // ------------------------------------------------------------ device state
  const st = {};
  const tw = {
    needle: tween(v => { needle.rotation.z = -(-225 + v / 4 * 270 + 90) * Math.PI / 180; }, 1.4, 5),
    gas: tween(v => { gasLever.rotation.z = (1 - v) * Math.PI / 2; }, 0, 3.5), // 0 open (lever parallel to the pipe), 1 closed
    iso: tween(v => { for (const l of isoLevers) l.rotation.z = v * Math.PI / 2; }, 0, 3.5),
    ara: tween(v => { for (const l of valves) l.rotation.z = v * Math.PI / 2; }, 0, 3.5),
    lever: tween(v => { lever.position.y = 0.25 + v * 0.12; lever.position.z = v * 0.1; lever.rotation.x = v * 0.9; lever.visible = v < 0.98; }, 0, 2.6),
    cart: tween(v => { cartridge.position.y = 0.26 + v * 0.05; cartridge.rotation.y = v * 6; }, 0, 6),
    sifon: tween(v => { bottle.position.y = -v * 0.2; nut.rotation.y = v * 5; }, 0, 5),
    rakor: tween(v => { rakorNut.position.y = -0.66 - v * 0.03; rakorNut.rotation.y = v * 5; }, 0, 6),
    panel: tween(v => { panel.rotation.z = v * 1.15; }, 0, 3),
    filt: tween(v => { filters.position.x = v * 0.35; filters.position.y = -v * 0.12; }, 0, 3),
    plug: tween(v => { plug.position.x = -3.46 + v * 0.07; }, 0, 3.5),
    reset: tween(v => { resetBtn.position.z = 0.155 - v * 0.006; }, 0, 14),
    flare1: tween(v => { flare[0].rotation.y = v * 3; }, 0, 6),
    flare2: tween(v => { flare[1].rotation.y = v * 3; }, 0, 6),
  };
  function drawDisplay(text, color = '#7dffa0', sub = '') {
    const g = disp.ctx; g.fillStyle = '#0d1418'; g.fillRect(0, 0, 256, 104);
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fsz = 38; do { g.font = `900 ${fsz}px "Segoe UI", sans-serif`; fsz -= 2; } while (g.measureText(text).width > 236 && fsz > 14);
    g.fillText(text, 128, sub ? 40 : 52);
    if (sub) { g.font = '700 22px "Segoe UI", sans-serif'; g.fillText(sub, 128, 82); }
    disp.tex.needsUpdate = true;
  }
  function drawScale(gram, target) {
    const g = scaleCv.ctx; g.fillStyle = '#0d1a10'; g.fillRect(0, 0, 192, 64);
    g.fillStyle = '#7dffa0'; g.font = '900 40px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(`${Math.round(gram)} g`, 96, 34); scaleCv.tex.needsUpdate = true;
  }

  function reset() {
    Object.assign(st, { pressure: 1.4, drip: false, leak: false, spray: 0, bleed: 0, standing: false, gunk: false, dust: 0, fan: true, acOn: true, foam: [false, false], flame: true, waterRun: 0 });
    tw.needle.target = 1.4; tw.gas.target = 0; tw.iso.target = 0; tw.ara.target = 0; tw.lever.target = 0; tw.cart.target = 0;
    tw.sifon.target = 0; tw.rakor.target = 0; tw.panel.target = 0; tw.filt.target = 0; tw.plug.target = 0; tw.flare1.target = tw.flare2.target = 0;
    for (const t of Object.values(tw)) { t.cur = t.target; t.apply(t.cur); }
    bucket.visible = false; water.visible = false; gunk.visible = false; puddle.visible = false;
    filterMats.forEach(m => m.opacity = 0);
    foams.forEach(f => f.visible = false);
    pump.visible = gaugeMani.visible = tank.visible = false;
    cartridge.material.color.set(0xc9a447);
    drawDisplay('60°C', '#7dffa0', '🔥 çalışıyor'); drawScale(0);
  }

  // job-specific broken states
  const setups = {
    'kombi-basinc': v => { setPressure(v.p0); drawDisplay('DÜŞÜK BASINÇ', '#ffb04a', 'su basın'); st.flame = false; },
    'petek-hava': () => {},
    'gaz-vanasi': () => { tw.gas.target = tw.gas.cur = 1; tw.gas.apply(1); drawDisplay('ALEV YOK', '#ff6a5a', 'ateşleme hatası'); st.flame = false; },
    musluk: () => { st.drip = true; },
    sifon: () => { water.visible = true; gunk.visible = true; },
    rakor: () => { st.leak = true; puddle.visible = true; setPressure(0.9); },
    'klima-filtre': () => { filterMats.forEach(m => m.opacity = 0.9); st.dust = 1; },
    'klima-gaz': v => { st.leakFlare = v.kacak; },
  };
  function setPressure(p) { st.pressure = p; tw.needle.target = Math.min(4, p); }

  // named actions used by job steps
  const actions = {
    reset() { tw.reset.cur = 1; tw.reset.target = 0; drawDisplay('60°C', '#7dffa0', '🔥 çalışıyor'); st.flame = true; },
    gazAc() { tw.gas.target = 0; },
    araKapat() { tw.ara.target = 1; },
    araAc() { tw.ara.target = 0; st.drip = false; },
    kolSok() { tw.lever.target = 1; },
    kartusSok() { tw.cart.target = 1; },
    kartusTak() { tw.cart.target = 0; tw.lever.target = 0; cartridge.material.color.set(0xd8dde3); },
    sifonSok() { tw.sifon.target = 1; },
    sifonTak() { tw.sifon.target = 0; },
    suAc() { st.waterRun = 2.5; water.visible = false; },
    altKapat() { tw.iso.target = 1; },
    altAc() { tw.iso.target = 0; },
    rakorSok() { tw.rakor.target = 1; st.leak = false; },
    rakorTak() { tw.rakor.target = 0; puddle.visible = false; },
    fisCek() { tw.plug.target = 1; st.acOn = false; },
    fisTak() { tw.plug.target = 0; st.acOn = true; },
    panelAc() { tw.panel.target = 1; },
    filtreCikar() { tw.filt.target = 1; },
    filtreTak() { tw.filt.target = 0; tw.panel.target = 0; },
    kopuk(id) { const i = id === 'a-rakor1' ? 0 : 1; foams[i].visible = true; st.foam[i] = st.leakFlare === i + 1; },
    rakorSik() { const k = st.leakFlare === 1 ? tw.flare1 : tw.flare2; k.target = 0; foams.forEach(f => f.visible = false); st.foam = [false, false]; },
    kkd() {}, vakum() { pump.visible = gaugeMani.visible = true; }, tup() { tank.visible = true; },
    kova() { bucket.visible = true; },
  };

  // continuous effects
  let t = 0;
  function update(dt) {
    t += dt;
    for (const a of anim) { if (a.cur !== a.target) { const d = a.target - a.cur; a.cur = Math.abs(d) < 1e-3 ? a.target : a.cur + d * Math.min(1, dt * a.speed); a.apply(a.cur); } }
    // faucet drip
    if (st.drip && Math.random() < dt * 2.2) emit(drops, tmp.set(-2.2, 1.11, -2.235), tv.set(0, -0.2, 0), 1.0);
    if (st.waterRun > 0) { st.waterRun -= dt; for (let i = 0; i < 4; i++) emit(drops, tmp.set(-2.2 + (Math.random() - 0.5) * 0.01, 1.11, -2.235), tv.set(0, -0.6, 0), 0.35); }
    if (st.leak && Math.random() < dt * 3) emit(drops, tmp.set(-0.45, 0.98, -2.33), tv.set(0, -0.1, 0), 1.2);
    if (st.spray > 0) { st.spray -= dt; for (let i = 0; i < 6; i++) emit(drops, tmp.copy(st.sprayAt), tv.set((Math.random() - 0.5) * 1.2, Math.random() * 1.2, 0.6 + Math.random()), 1.0); }
    if (st.bleed === 1 && Math.random() < dt * 30) emit(puffs, tmp.set(2.6, 0.7, -2.38), tv.set(0.15 + Math.random() * 0.1, 0.05, 0.1), 0.5);
    if (st.bleed === 2 && Math.random() < dt * 30) { emit(puffs, tmp.set(2.6, 0.7, -2.38), tv.set(0.15, 0.03, 0.1), 0.4); if (Math.random() < 0.4) emit(drops, tmp.set(2.6, 0.7, -2.38), tv.set(0.25, 0.1, 0.1), 0.6); }
    if (st.bleed === 3) for (let i = 0; i < 2; i++) emit(drops, tmp.set(2.6, 0.7, -2.38), tv.set(0.3, 0.05, 0.12), 0.8);
    if (st.fill > 0) { st.fill -= dt; fillKnob.rotation.y += dt * 4; }
    fan.rotation.x += dt * (st.acOn ? 14 : 0);
    louver.rotation.z = st.acOn ? 0.3 + Math.sin(t) * 0.1 : 0;
    led.material.color.set(st.acOn ? 0x33ff88 : 0x333333);
    for (const f of foams) if (f.visible) f.children.forEach((b, i) => { const s = 1 + (st.foam[foams.indexOf(f)] ? Math.sin(t * 6 + i) * 0.35 + 0.4 : 0); b.scale.setScalar(s); });
    for (const sys of [drops, puffs]) {
      const g = sys === drops ? 9.8 : -0.2;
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

  // ------------------------------------------------------------ hotspot → objects, close-up camera, turn axis
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const link = (id, objs, o = {}) => Object.assign(HS[id], { objs }, o);
  link('l-kol', [lever], { cam: [0, 0.7, 1], dist: 0.3 });
  link('l-kartus', [cartridge], { cam: [0, 1, 0.75], dist: 0.28, axis: V3(0, 1, 0) });
  link('l-batarya', [fauc], { cam: [0, 0.45, 1], dist: 0.45 });
  link('l-gider', [drainRing], { cam: [0, 1, 0.55], dist: 0.4 });
  link('l-aramusluk', valveParts, { cam: [0, 0.3, 1], dist: 0.42 });
  link('l-sifon', [nut, bottle], { cam: [0, 0.3, 1], dist: 0.36, axis: V3(0, 1, 0) });
  link('k-ekran', [kStrip], { cam: [0, 0, 1], dist: 0.34 });
  link('k-mano', [bezel], { cam: [0, 0, 1], dist: 0.22 });
  link('k-reset', [resetBtn], { cam: [0, 0, 1], dist: 0.24 });
  link('k-dolum', [fillKnob], { cam: [0, -0.15, 1], dist: 0.26 });
  link('k-gaz', [gasValve], { cam: [0, 0.1, 1], dist: 0.28 });
  link('k-altvana', isoGroups, { cam: [0, 0.1, 1], dist: 0.42 });
  link('k-rakor', [rakorNut], { cam: [0, 0.55, 1], dist: 0.28, axis: V3(0, 1, 0) });
  link('k-emniyet', [safety], { cam: [0, 0, 1], dist: 0.36 });
  link('p-ust', [radTop], { cam: [0, 0.35, 1], dist: 0.75 });
  link('p-alt', [radBot], { cam: [0, 0.2, 1], dist: 0.75 });
  link('p-purjor', [bleed], { cam: [0.75, 0.3, 1], dist: 0.26, axis: V3(1, 0, 0) });
  link('a-panel', [panel], { cam: [1, -0.15, 0], dist: 0.62 });
  link('a-filtre', [filters], { cam: [1, 0.05, 0], dist: 0.5 });
  link('a-ic', [louver], { cam: [1, -0.35, 0], dist: 0.5 });
  link('a-fis', [plug], { cam: [1, 0, 0.25], dist: 0.26 });
  link('a-kumanda', [remote], { cam: [1, 0, 0], dist: 0.3 });
  link('a-dis', [flare[0], flare[1], port], { cam: [-1, 0.35, 0.45], dist: 0.38 });
  link('a-rakor1', [flare[0]], { cam: [-1, 0.4, 0.55], dist: 0.26, axis: V3(0, 0, 1) });
  link('a-rakor2', [flare[1]], { cam: [-1, 0.4, 0.55], dist: 0.26, axis: V3(0, 0, 1) });
  link('a-servis', [port], { cam: [-1, 0.3, 0.3], dist: 0.28 });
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
  // House-Flipper-like outline: an inverted hull (back faces, slightly bigger) around each mesh of a hotspot
  const hullMat = new THREE.MeshBasicMaterial({ color: 0xdff2ff, side: THREE.BackSide, toneMapped: false });
  const hulls = {};
  function hullsOf(id) {
    if (hulls[id]) return hulls[id];
    return (hulls[id] = meshesOf(id).map(m => {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const hm = new THREE.Mesh(m.geometry, hullMat);
      hm.userData = { hull: true, size: m.geometry.boundingBox.getSize(new THREE.Vector3()), c: m.geometry.boundingBox.getCenter(new THREE.Vector3()) };
      hm.visible = false; hm.castShadow = false; hm.receiveShadow = false; hm.raycast = () => {};
      m.add(hm); return hm;
    }));
  }
  let lit = [];
  function setHighlight(ids) {
    for (const hm of lit) hm.visible = false;
    lit = [];
    for (const id of ids || []) if (HS[id]) for (const hm of hullsOf(id)) { hm.visible = true; lit.push(hm); }
  }
  const _wp = new THREE.Vector3(), _ws = new THREE.Vector3();
  function updateOutline(camPos, time) {
    hullMat.color.setHSL(0.56, 1, 0.82 + Math.sin(time * 5) * 0.1);
    for (const hm of lit) {
      const m = hm.parent; m.getWorldPosition(_wp); m.getWorldScale(_ws);
      const w = THREE.MathUtils.clamp(_wp.distanceTo(camPos) * 0.011, 0.0022, 0.016);
      const { size: sz, c } = hm.userData;
      const k = (a, sc) => { const d = Math.max(a, 0.002); return (d + 2 * w / Math.max(sc, 1e-3)) / d; };
      const kx = k(sz.x, _ws.x), ky = k(sz.y, _ws.y), kz = k(sz.z, _ws.z);
      hm.scale.set(kx, ky, kz); hm.position.set(c.x * (1 - kx), c.y * (1 - ky), c.z * (1 - kz));
    }
  }

  return {
    HS, VIEWS, st, reset, focusPoint, meshesOf, setHighlight, updateOutline, setups, actions, update, setPressure, drawScale, drawDisplay,
    spray(at, sec = 1.2) { st.sprayAt = at.clone(); st.spray = sec; },
    setBleed(n) { st.bleed = n; },
    setDust(k) { filterMats.forEach(m => m.opacity = 0.9 * k); },
    setGunk(k) { gunk.visible = k > 0.05; gunk.scale.y = Math.max(0.05, k); },
    fillTick() { st.fill = 0.1; },
    footstep() { sfx2.adim(); },
    foamPuff(p, small = false) { for (let i = 0; i < (small ? 2 : 10); i++) emit(puffs, tmp.copy(p).add(tv.set((Math.random() - 0.5) * 0.04, (Math.random() - 0.5) * 0.04, 0.02)), tv.set((Math.random() - 0.5) * 0.2, 0.05 + Math.random() * 0.1, 0.15), small ? 0.4 : 0.7); },
    turnPart(id, a) {
      if (id === 'l-kartus') cartridge.rotation.y = a; else if (id === 'l-sifon') nut.rotation.y = a;
      else if (id === 'k-rakor') rakorNut.rotation.y = a; else if (id === 'a-rakor1') flare[0].rotation.y = a; else if (id === 'a-rakor2') flare[1].rotation.y = a;
    },
  };
}
