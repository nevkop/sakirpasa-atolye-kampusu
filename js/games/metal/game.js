// Metal · Kaynak Atölyesi — single-player, 180 s time attack, stick (örtülü elektrot) welding.
import * as THREE from 'three';
import { toon, part, textTexture, glowTexture, grainTexture, INK } from '../../core/toon.js';
import { getPBR, getEnv, roundedBoxGeo, pipeGeo } from '../../core/pbr.js';
import { h, fmt, BULENT_SVG } from '../../core/ui.js';
import { OKSIGAZ_CSS, openOksigazMiniGame } from './oksigaz.js';
import { sfx, ArcSound } from '../../core/audio.js';
import { PARCALAR, ELEKTROT, ACI_SECENEKLERI, KUSURLAR, partSequence } from './parts.js';
import { AKIM_TABLOSU_HTML } from './rehber.js';

const S = 0.01;              // world units per mm
const CELL = 3;              // mm per bead cell
const V_MIN = 26, V_MAX = 70; // ideal travel speed band (game-time mm/s; real welding is slower)
const V_SCALE = 100;          // gauge full scale
const ARC_FULL = 2.2;         // gauge full scale (× electrode diameter) → arc goes out here
const ARC_OK = [0.6, 1.45];  // ideal arc length band (× d) ≈ "arc length ≈ core diameter"
const ARC_STICK = 0.3;        // below → electrode sticks
const BURN = 0.35, FEED = 1.4; // × d per second
const LAT_OK = 4, LAT_MAX = 14; // mm sideways tolerance
const TEST_PASS = 60;           // seam quality needed to survive the break test

export function createGame({ renderer, env, profile, config, mode = 'egitim', onExit, onFinish }) {
  const isPractice = mode === 'egitim';
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x14171e);
  scene.fog = new THREE.FogExp2(0x14171e, 0.055);
  scene.environment = getEnv(renderer, 'workshop');
  scene.environmentIntensity = 0.85;
  const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 60);
  const camBase = { pos: new THREE.Vector3(0, 1.95, 1.95), look: new THREE.Vector3(0, 0.02, 0.1) };
  const camCur = { pos: camBase.pos.clone(), look: camBase.look.clone() };
  let camShake = 0, camT = 0;
  const LOOK_AHEAD = new THREE.Vector3(0.12, 0, -0.02);
  // offset given in the seam frame (x = along seam, z = towards the welder) → world
  function fpOffset(o) { return new THREE.Vector3(-camTan.z, 0, camTan.x).multiplyScalar(o.z).addScaledVector(camTan, o.x).setY(o.y); }
  const FP_LAND = new THREE.Vector3(-0.3, 1.8, 1.6), FP_PORTRAIT = new THREE.Vector3(-0.2, 2.2, 2.05);
  const HAM_OFF = new THREE.Vector3(-2.15, -1.0, 0), HAM_YAW = new THREE.Euler(0, -0.6, 0);
  camera.position.copy(camBase.pos); camera.lookAt(camBase.look);

  // ------------------------------------------------------------ lights
  const hemi = new THREE.HemisphereLight(0xf0f6ff, 0x454d58, 1.15);
  scene.add(hemi);
  const LIGHT = { hemi: 1.15, key: 2.5, env: 1.05 };
  scene.environmentIntensity = 1.05;
  let lensK = 1; // 1 = normal, ~0.16 = auto-darkening lens with the arc burning
  const key = new THREE.DirectionalLight(0xfff6e8, 2.5);
  key.position.set(-1.8, 5.8, 3.6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -4.2, right: 4.2, top: 4.2, bottom: -4.2, near: 0.5, far: 16 });
  key.shadow.bias = -0.00045;
  key.shadow.normalBias = 0.015;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xbad6ff, 1.1);
  rim.position.set(3.5, 3.2, -1.8);
  scene.add(rim);
  const frontFill = new THREE.DirectionalLight(0xeef4ff, 0.75);
  frontFill.position.set(0.5, 2.4, 4.5);
  scene.add(frontFill);
  const boothLamp = new THREE.PointLight(0xffefd6, 3.8, 13, 1.1);
  boothLamp.position.set(0.2, 2.0, -1.5);
  scene.add(boothLamp);
  const arcLight = new THREE.PointLight(0xaad4ff, 0, 5.5, 1.7);
  scene.add(arcLight);

  buildBooth(scene);
  const machine = buildMachine(scene);

  // ------------------------------------------------------------ electrode holder
  const holder = new THREE.Group();
  const rodMat = new THREE.MeshStandardMaterial({ color: 0x9a8461, roughness: 0.85 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8), rodMat);
  holder.add(rod);
  const tipGlow = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd080 }));
  holder.add(tipGlow);
  // electrode holder (pense) ~ real size: jaw + insulated grip + cable; held in a leather glove
  const handle = new THREE.Group();
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2f3237, metalness: 0.7, roughness: 0.4 });
  const jaw = part(new THREE.BoxGeometry(0.34, 0.22, 0.26), 0, { mat: darkMetal }); jaw.position.y = 0.08; handle.add(jaw);
  const lever = part(new THREE.BoxGeometry(0.08, 0.5, 0.08), 0, { mat: darkMetal }); lever.position.set(0.1, 0.42, 0.12); lever.rotation.x = 0.35; handle.add(lever);
  const grip = part(new THREE.CylinderGeometry(0.15, 0.17, 1.5, 16), 0, { mat: new THREE.MeshStandardMaterial({ color: 0xd08a1c, roughness: 0.55 }) });
  grip.position.y = 0.95; handle.add(grip);
  const cable = part(new THREE.CylinderGeometry(0.09, 0.09, 3.2, 10), 0, { mat: new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.6 }) });
  cable.position.y = 3.3; handle.add(cable);
  const leather = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.92 });
  const glove = new THREE.Group();
  const palm = part(new THREE.BoxGeometry(0.42, 0.62, 0.36), 0, { mat: leather }); palm.position.set(-0.22, 0, 0); glove.add(palm);
  for (let i = 0; i < 4; i++) {
    const fing = part(new THREE.CapsuleGeometry(0.075, 0.32, 4, 8), 0, { mat: leather });
    fing.rotation.x = Math.PI / 2; fing.position.set(0.02, 0.22 - i * 0.15, 0.2); glove.add(fing);
  }
  const thumb = part(new THREE.CapsuleGeometry(0.08, 0.3, 4, 8), 0, { mat: leather });
  thumb.rotation.z = 0.6; thumb.position.set(0.12, 0.3, -0.12); glove.add(thumb);
  const cuff = part(new THREE.CylinderGeometry(0.3, 0.36, 0.9, 14), 0, { mat: new THREE.MeshStandardMaterial({ color: 0x9a6a38, roughness: 0.95 }) });
  cuff.rotation.z = Math.PI / 2; cuff.position.set(-0.75, -0.05, 0); glove.add(cuff);
  glove.position.y = 1.0; handle.add(glove);
  handle.scale.setScalar(0.6); holder.add(handle);
  const GRIP_DIR = new THREE.Vector3(); // grip points back towards the welder (right hand), set per frame from the seam tangent
  const camTan = new THREE.Vector3(1, 0, 0); // smoothed horizontal seam tangent: the welder's head turns with curved seams
  const arcPoint = new THREE.Vector3();
  holder.visible = false;
  scene.add(holder);

  function setElectrodeLength(mm, d) {
    const L = mm * S;
    rod.scale.set(d * S / 2, L, d * S / 2);
    rod.position.y = L / 2;
    tipGlow.scale.setScalar(d * S * 0.7);
    handle.position.y = L + 0.02;
  }

  // ------------------------------------------------------------ FX: arc glow, sparks, smoke
  const glowMat = new THREE.SpriteMaterial({ map: glowTexture(), color: 0x8fb4ff, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const arcGlow = new THREE.Sprite(glowMat); arcGlow.visible = false; scene.add(arcGlow);
  const arcCore = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  arcCore.visible = false; scene.add(arcCore);

  const NS = 260;
  const sparkGeo = new THREE.BufferGeometry();
  const sparkPos = new Float32Array(NS * 3), sparkVel = new Float32Array(NS * 3), sparkLife = new Float32Array(NS);
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ size: 0.035, map: glowTexture(), color: 0xffb347, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  sparks.frustumCulled = false; scene.add(sparks);
  for (let i = 0; i < NS; i++) sparkPos[i * 3 + 1] = -99;
  let sparkIdx = 0;
  function emitSpark(p, power = 1) {
    const i = sparkIdx++ % NS;
    sparkPos[i * 3] = p.x; sparkPos[i * 3 + 1] = p.y; sparkPos[i * 3 + 2] = p.z;
    const a = Math.random() * Math.PI * 2, sp = (0.6 + Math.random() * 1.6) * power;
    sparkVel[i * 3] = Math.cos(a) * sp; sparkVel[i * 3 + 1] = (0.8 + Math.random() * 1.8) * power; sparkVel[i * 3 + 2] = Math.sin(a) * sp;
    sparkLife[i] = 0.25 + Math.random() * 0.45;
  }

  const smokeMat = new THREE.SpriteMaterial({ map: glowTexture(), color: 0x8c8f99, transparent: true, opacity: 0.0, depthWrite: false });
  const smokes = [];
  for (let i = 0; i < 18; i++) { const s = new THREE.Sprite(smokeMat.clone()); s.visible = false; scene.add(s); smokes.push({ s, life: 0 }); }
  let smokeIdx = 0;
  function emitSmoke(p) {
    const k = smokes[smokeIdx++ % smokes.length];
    k.s.position.copy(p); k.s.visible = true; k.life = 1.6; k.s.scale.setScalar(0.08);
  }

  // ------------------------------------------------------------ HUD
  const hud = h('div', { class: 'hud' });
  const timeEl = h('div', { class: 'hud-kutu sure' }, isPractice ? '∞' : config.sure);
  const scoreEl = h('div', { class: 'p' }, '0');
  const comboEl = h('div', { class: 'kombo' }, isPractice ? 'ÖĞRENME' : '');
  const partEl = h('div', { class: 'hud-kutu parca-ad' }, '');
  const oxyStyle = document.createElement('style'); oxyStyle.id = 'oksigaz-css'; oxyStyle.textContent = OKSIGAZ_CSS; document.head.append(oxyStyle);
  let oxyModal = null;
  const oxyBtn = h('button', { class: 'cikis', style: { position: 'static', marginTop: '0', background: 'rgba(255,138,61,.22)', borderColor: '#ff8a3d', color: '#ffd4b0' }, onclick: () => {
    if (oxyModal) return;
    sfx.click();
    oxyModal = openOksigazMiniGame({
      onAward: (pts) => { addScore(pts); G.parts++; if (isPractice) finishPracticeBtn.style.display = ''; },
      onClose: () => { oxyModal = null; },
    });
  } }, '🔥 Oksigaz');
  const finishPracticeBtn = h('button', { class: 'cikis', style: { display: 'none', position: 'static', marginTop: '0', background: 'rgba(63,216,134,.22)', borderColor: '#3fd886', color: '#a8f8cc' }, onclick: () => endGame() }, '✓ Bitir');
  const exitBtn = h('button', { class: 'cikis', style: { position: 'static', marginTop: '0' }, onclick: () => { cleanupInput(); onExit(); } }, '✕ Çık');
  hud.append(h('div', { class: 'ust' },
    h('div', {}, timeEl, h('div', { style: { display: 'flex', gap: '5px', marginTop: '5px', flexWrap: 'wrap' } }, exitBtn, oxyBtn, finishPracticeBtn)),
    partEl,
    h('div', { class: 'hud-kutu puan-k' }, scoreEl, comboEl)));
  const gauge = (title) => {
    const val = h('b', {}, '–');
    const needle = h('div', { class: 'ibre', style: { left: '50%' } });
    const el = h('div', { class: 'olcer' }, h('div', { class: 'baslik' }, h('span', {}, title), val), h('div', { class: 'serit' }, needle));
    return { el, val, needle };
  };
  const gSpeed = gauge('İlerleme hızı');
  const gArc = gauge('Ark boyu');
  hud.append(h('div', { class: 'olcerler' }, gSpeed.el, gArc.el));
  const feedBtn = h('button', { class: 'k-btn besle' }, 'BESLE', h('span', { class: 'tus' }, 'Boşluk / sağ tık'));
  const maskBtn = h('button', { class: 'k-btn maske' }, 'MASKE', h('span', { class: 'tus' }, 'M'));
  hud.append(h('div', { class: 'kontroller' }, maskBtn, feedBtn));
  const hintEl = h('div', { class: 'ipucu-serit', style: { display: 'none' } });
  hud.append(hintEl);
  const centerEl = h('div', { class: 'mesaj-orta' });
  hud.append(centerEl);
  const reportEl = h('div', { class: 'rapor' });
  hud.append(reportEl);
  const maskFilter = h('div', { class: 'maske-cam' });
  const maskFrame = h('div', { class: 'maske-cerceve' }, h('div', { class: 'maske-pencere' }), h('div', { class: 'maske-etiket' }, 'DIN 11 · otomatik kararan'));
  const flash = h('div', { class: 'flas' });
  document.body.append(maskFilter, maskFrame, flash, hud);

  function hint(html) { if (!html) { hintEl.style.display = 'none'; return; } hintEl.innerHTML = html; hintEl.style.display = ''; }
  let centerTimer = 0;
  function bigText(text, cls = '', sub = '', ms = 1100) {
    centerEl.innerHTML = '';
    centerEl.append(h('div', { class: 'buyuk-yazi ' + cls }, text));
    if (sub) centerEl.append(h('div', { class: 'kucuk-yazi' }, sub));
    centerTimer = ms / 1000;
  }

  // ------------------------------------------------------------ game state
  let recent = []; try { recent = JSON.parse(localStorage.getItem('kaynak_son') || '[]'); } catch {}
  const seq = partSequence(30, recent);
  { const force = new URLSearchParams(location.search).get('parca'); const fp = force && PARCALAR.find(p => p.id === force); if (fp) seq.unshift(fp); }
  try { localStorage.setItem('kaynak_son', JSON.stringify(seq.slice(0, 5).map(p => p.id))); } catch {}
  let seqIdx = 0;
  const G = {
    phase: 'intro', time: config.sure, score: 0, combo: 1, maxCombo: 1,
    parts: 0, broken: 0, isg: 0, setupWrong: 0, qualities: [], defects: {},
    elapsed: 0,
  };
  let P = null; // current part runtime

  // input state
  const input = { down: false, feed: false, x: 0, y: 0, touch: false };
  let maskDown = false;
  // touch screens use relative one-finger control (see rehber.js): right = advance, down = shorten arc
  const touchMode = true; // relative drag control for everyone (user feedback: easier, FPS-like)
  const coarse = matchMedia('(pointer: coarse)').matches;
  document.body.classList.toggle('dokunmatik', coarse);
  const TOUCH_ARC_PX = 250; // drag travel (px) for the whole arc-length scale

  // ------------------------------------------------------------ part building
  function buildPart(def) {
    const grp = new THREE.Group();
    const bs = getPBR('brushedSteel', 1.6, 1.6);
    const hs = getPBR('hotSteel', 1.4, 1.4);
    // High-contrast bright machined/brushed steel workpieces so they POP unmistakably against the dark welding table!
    const steel = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, map: bs.map, bumpMap: bs.bumpMap, bumpScale: 0.005, roughnessMap: bs.roughnessMap, metalness: 0.42, roughness: 0.34 });
    const steel2 = new THREE.MeshStandardMaterial({ color: 0xc5ceda, map: hs.map, bumpMap: hs.bumpMap, bumpScale: 0.006, roughnessMap: hs.roughnessMap, metalness: 0.46, roughness: 0.38 });
    const jigRed = new THREE.MeshStandardMaterial({ color: 0xd93829, metalness: 0.25, roughness: 0.4 });
    const t = def.kalinlik;
    const A = new THREE.Group(), B = new THREE.Group();
    grp.add(A, B);
    const seams = []; // { pts:[Vector3 local], out:[Vector3 local], yaw }
    const box = (w, hgt, d, color, x, y, z, parent) => {
      const m = part(new THREE.BoxGeometry(w * S, hgt * S, d * S), 0, { mat: color });
      m.position.set(x * S, y * S, z * S); parent.add(m); return m;
    };
    const L = P0len(def);
    const line = (z, y, out, len = L) => {
      const pts = [], outs = [];
      for (let x = -len / 2; x <= len / 2 + 0.01; x += 10) { pts.push(new THREE.Vector3(x * S, y * S, z * S)); outs.push(out.clone()); }
      return { pts, outs };
    };
    if (def.tip === 'alin') {
      box(L + 30, t, 70, steel, 0, t / 2, -36, A);
      box(L + 30, t, 70, steel2, 0, t / 2, 36, B);
      seams.push({ ...line(0, t, new THREE.Vector3(0, 0, 1)), yaw: 0, fillet: false });
    } else if (def.tip === 't') {
      box(L + 30, t, 120, steel, 0, t / 2, 0, A);
      box(L + 30, 60, t, steel2, 0, t + 30, 0, B);
      seams.push({ ...line(t / 2, t, new THREE.Vector3(0, 0, 1)), yaw: 0, fillet: true });
      if (def.ikiTaraf) {
        const s2 = line(-t / 2, t, new THREE.Vector3(0, 0, -1));
        s2.pts.reverse(); s2.outs.reverse();
        seams.push({ ...s2, yaw: Math.PI, fillet: true });
      }
    } else if (def.tip === 'bindirme') {
      box(L + 30, t, 90, steel, 0, t / 2, 25, A);
      box(L + 30, t, 90, steel2, 0, t * 1.5, -25, B);
      seams.push({ ...line(20, t, new THREE.Vector3(0, 0, 1)), yaw: 0, fillet: true });
    } else if (def.tip === 'kose') {
      // L-Corner joint held by a bright red magnetic 90° welding square!
      box(L + 26, t, 76, steel, 0, t / 2, 34, A);
      box(L + 26, 68, t, steel2, 0, t + 34, -4, B);
      // Red magnetic 90° arrow jig behind the corner
      const mag = part(new THREE.BoxGeometry(16 * S, 42 * S, 42 * S), 0, { mat: jigRed });
      mag.position.set((-L / 2 - 2) * S, (t + 22) * S, 20 * S); A.add(mag);
      seams.push({ ...line(t / 2 - 4, t, new THREE.Vector3(0, 0, 1)), yaw: 0, fillet: true });
    } else if (def.tip === 'profil') {
      // Hollow Square RHS Tube welded onto a heavy mounting baseplate with 4 bolt holes
      const Wp = def.genislik || 65, H = def.yukseklik || 95, wallT = Math.max(4, t);
      const baseSz = Wp + 86;
      box(baseSz, t, baseSz, steel, 0, t / 2, 0, A);
      // 4 decorative dark mounting bolt holes on base corners
      const holeMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.9 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const hl = new THREE.Mesh(new THREE.CylinderGeometry(5 * S, 5 * S, (t + 0.5) * S, 14), holeMat);
        hl.position.set(sx * (baseSz / 2 - 16) * S, (t / 2) * S, sz * (baseSz / 2 - 16) * S); A.add(hl);
      }
      // Hollow square tube (4 side walls)
      box(Wp, H, wallT, steel2, 0, t + H / 2, Wp / 2 - wallT / 2, B);
      box(Wp, H, wallT, steel2, 0, t + H / 2, -Wp / 2 + wallT / 2, B);
      box(wallT, H, Wp - wallT * 2, steel2, -Wp / 2 + wallT / 2, t + H / 2, 0, B);
      box(wallT, H, Wp - wallT * 2, steel2, Wp / 2 - wallT / 2, t + H / 2, 0, B);
      // Two front/back fillet seams (front face, then rotate 180° for rear face)
      seams.push({ ...line(Wp / 2, t, new THREE.Vector3(0, 0, 1), Wp), yaw: 0, fillet: true });
      const s2 = line(-Wp / 2, t, new THREE.Vector3(0, 0, -1), Wp);
      s2.pts.reverse(); s2.outs.reverse();
      seams.push({ ...s2, yaw: Math.PI, fillet: true });
    } else if (def.tip === 'mentese') {
      // Heavy steel horizontal cylindrical hinge/tow boss welded onto a thick steel bracket
      const r = def.yaricap || 24;
      box(L + 36, t, 105, steel, 0, t / 2, 10, A);
      const sleeve = part(new THREE.CylinderGeometry(r * S, r * S, (L + 10) * S, 28), 0, { mat: steel2 });
      sleeve.rotation.z = Math.PI / 2;
      sleeve.position.set(0, (t + r) * S, -r * 0.55 * S); B.add(sleeve);
      // Dark inner bore visible on both ends of the hinge sleeve
      const bore = new THREE.Mesh(new THREE.CylinderGeometry((r * 0.54) * S, (r * 0.54) * S, (L + 11) * S, 20), new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.7 }));
      bore.rotation.z = Math.PI / 2; bore.position.copy(sleeve.position); B.add(bore);
      seams.push({ ...line(r * 0.25, t, new THREE.Vector3(0, 0, 1)), yaw: 0, fillet: true });
    } else if (def.tip === 'boru-ek') {
      // Two horizontal steel pipes resting in V-blocks, butt-welded along top/front crest
      const r = def.yaricap || 32, lenEach = (L * 0.55) + 25;
      const pA = part(new THREE.CylinderGeometry(r * S, r * S, lenEach * S, 32), 0, { mat: steel });
      pA.rotation.z = Math.PI / 2; pA.position.set((-lenEach / 2 - 1) * S, (r + 12) * S, 0); A.add(pA);
      const pB = part(new THREE.CylinderGeometry(r * S, r * S, lenEach * S, 32), 0, { mat: steel2 });
      pB.rotation.z = Math.PI / 2; pB.position.set((lenEach / 2 + 1) * S, (r + 12) * S, 0); B.add(pB);
      // V-block stands supporting pipes on table
      for (const sx of [-1, 1]) {
        const vb = part(new THREE.BoxGeometry(22 * S, 18 * S, (r * 2.1) * S), 0, { mat: jigRed });
        vb.position.set(sx * (lenEach * 0.6) * S, 9 * S, 0); A.add(vb);
      }
      // Seam arcs across front-top 140° of the pipe joint (left-to-right along z/y curve rotated around X)
      const pts = [], outs = [];
      for (let i = 0; i <= 20; i++) {
        const a = -0.35 + (i / 20) * (Math.PI * 0.72); // front-low to top-back
        const ny = Math.sin(a), nz = Math.cos(a);
        pts.push(new THREE.Vector3(0, (r + 12 + ny * r) * S, (nz * r) * S));
        outs.push(new THREE.Vector3(0, ny, nz).normalize());
      }
      seams.push({ pts, outs, yaw: -Math.PI / 2, fillet: false, curved: true });
    } else if (def.tip === 'boru') {
      const r = def.yaricap, H = def.yukseklik;
      const size = r * 2 + 90;
      box(size, t, size, steel, 0, t / 2, 0, A);
      const pipeMat = steel2.clone(); pipeMat.side = THREE.DoubleSide;
      const pipe = part(new THREE.CylinderGeometry(r * S, r * S, H * S, 40, 1, true), 0, { mat: pipeMat });
      pipe.position.y = (t + H / 2) * S; B.add(pipe);
      const rim = new THREE.Mesh(new THREE.RingGeometry((r - 3) * S, r * S, 32), toon(0x5d636c));
      rim.rotation.x = -Math.PI / 2; rim.position.y = (t + H) * S + 0.0005; B.add(rim);
      for (let half = 0; half < 2; half++) {
        const pts = [], outs = [];
        const a0 = half === 0 ? Math.PI : 0, a1 = half === 0 ? 0 : -Math.PI;
        for (let i = 0; i <= 24; i++) {
          const a = a0 + (a1 - a0) * i / 24;
          const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
          pts.push(new THREE.Vector3(dir.x * r * S, t * S, dir.z * r * S));
          outs.push(dir.clone());
        }
        seams.push({ pts, outs, yaw: half === 0 ? 0 : Math.PI, fillet: true, curved: true });
      }
    }
    // chalk guide (soapstone mark) along every seam, drawn on the part
    const dashGeo = new THREE.BoxGeometry(5 * S, 0.4 * S, 1.2 * S);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xf3f0e6 });
    for (const sm of seams) {
      const total = polyLength(sm.pts);
      const n = Math.floor(total / (10 * S));
      const dashes = new THREE.InstancedMesh(dashGeo, dashMat, n);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1);
      for (let i = 0; i < n; i++) {
        const { p, tan, out } = samplePoly(sm.pts, sm.outs, (i + 0.5) / n);
        const pos = p.clone().addScaledVector(out, (sm.fillet ? 1.0 : 0) * S); pos.y += 0.3 * S;
        q.setFromUnitVectors(new THREE.Vector3(1, 0, 0), tan);
        m4.compose(pos, q, sc); dashes.setMatrixAt(i, m4);
      }
      sm.guide = dashes; grp.add(dashes);
    }
    // bead / spatter / pores (instanced) — metallic iridescent weld seam beneath dark glassy slag!
    const beadMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(S, 14, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.92, roughness: 0.22 }), 900);
    beadMesh.count = 0; beadMesh.castShadow = true; beadMesh.receiveShadow = true; beadMesh.frustumCulled = false;
    beadMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    beadMesh.setColorAt(0, new THREE.Color());
    grp.add(beadMesh);
    const heat = new THREE.InstancedMesh(new THREE.SphereGeometry(S, 10, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }), 900);
    heat.count = 0; heat.frustumCulled = false; heat.setColorAt(0, new THREE.Color()); grp.add(heat);
    const slagShell = new THREE.InstancedMesh(new THREE.SphereGeometry(S, 10, 6), new THREE.MeshStandardMaterial({ color: 0x26201c, metalness: 0.25, roughness: 0.22 }), 900);
    slagShell.count = 0; slagShell.frustumCulled = false; slagShell.castShadow = true; grp.add(slagShell);
    const spatter = new THREE.InstancedMesh(new THREE.SphereGeometry(S, 6, 4), new THREE.MeshStandardMaterial({ color: 0x3a3c40, metalness: 0.6, roughness: 0.5 }), 400);
    spatter.count = 0; spatter.frustumCulled = false; grp.add(spatter);
    const pores = new THREE.InstancedMesh(new THREE.SphereGeometry(S, 6, 4), new THREE.MeshBasicMaterial({ color: 0x050505 }), 200);
    pores.count = 0; pores.frustumCulled = false; grp.add(pores);
    return { grp, A, B, seams, beadMesh, heat, slagShell, spatter, pores };
  }

  function startPart() {
    const def = seq[seqIdx++];
    const built = buildPart(def);
    const ed = ELEKTROT[def.elektrot];
    clearFlakes();
    P = {
      def, ...built, seamIdx: 0, ed,
      chosenAmp: null, chosenAngle: null, ampState: 'ok', angleOk: true,
      ampOptions: ampChoices(ed.aralik), angleOptions: shuffleArr(ACI_SECENEKLERI.slice()),
      seamResults: [], beadHot: [], beadLocal: [], beadClean: [], electrodeMM: 110, isgHit: false,
      yaw: 0, targetYaw: 0, enterT: 0,
    };
    P.grp.position.x = -4;
    P.groundY = (def.tip === 'bindirme' ? def.kalinlik : def.kalinlik) * S; // flakes land on the bottom plate top
    scene.add(P.grp);
    partEl.innerHTML = '';
    partEl.append(def.ad, h('small', {}, `${def.birlesim} · ${def.kalinlik} mm · Ø${dTxt(def.elektrot)} elektrot`));
    maskDown = false; updateMask();
    reportEl.innerHTML = '';
    G.phase = 'giris';
    sfx.fis();
  }

  // ------------------------------------------------------------ setup card (amps + work angle)
  let setupEl = null;
  function openSetup() {
    G.phase = 'ayar';
    const def = P.def;
    const ed = P.ed;
    let answered = 0;
    const done = () => { if (++answered === 2) setTimeout(() => { setupEl?.remove(); setupEl = null; beginSeam(); }, 900); };
    const ampRow = h('div', { class: 'secenekler' });
    const ampInfo = h('div', { class: 'not' });
    P.ampOptions.forEach(a => {
      const ok = a >= ed.aralik[0] && a <= ed.aralik[1];
      const b = h('button', { class: 'secenek', onclick: () => {
        if (P.chosenAmp != null) return;
        P.chosenAmp = a;
        P.ampState = ok ? 'ok' : (a < ed.aralik[0] ? 'dusuk' : 'yuksek');
        [...ampRow.children].forEach((c, i) => {
          const v = P.ampOptions[i]; c.disabled = true;
          if (v >= ed.aralik[0] && v <= ed.aralik[1]) c.classList.add('dogru'); else if (c === b) c.classList.add('yanlis');
        });
        ampInfo.innerHTML = `Ø${dTxt(def.elektrot)} rutil elektrot için üretici aralığı <b>${ed.aralik[0]}–${ed.aralik[1]} A</b>. Her zaman kutudaki değere bak.`;
        machine.setAmps(a);
        if (ok) { sfx.dogru(); addScore(100); } else { sfx.yanlis(); G.setupWrong++; addDefect(a < ed.aralik[0] ? 'dusukAkim' : 'yuksekAkim'); }
        done();
      } }, `${a} A`);
      ampRow.append(b);
    });
    const angRow = h('div', { class: 'secenekler' });
    const angInfo = h('div', { class: 'not' });
    P.angleOptions.forEach(a => {
      const ok = a === def.aci;
      const b = h('button', { class: 'secenek', onclick: () => {
        if (P.chosenAngle != null) return;
        P.chosenAngle = a; P.angleOk = ok;
        [...angRow.children].forEach((c, i) => {
          c.disabled = true;
          if (P.angleOptions[i] === def.aci) c.classList.add('dogru'); else if (c === b) c.classList.add('yanlis');
        });
        angInfo.innerHTML = def.aci === 45 ? 'Köşe dikişinde elektrot iki parçanın arasındaki açıyı ikiye böler: <b>45°</b>.' : 'Düz alın dikişinde elektrot parçaya <b>dik (90°)</b> tutulur.';
        if (ok) { sfx.dogru(); addScore(100); } else { sfx.yanlis(); G.setupWrong++; addDefect('aci'); }
        done();
      } }, `${a}°`, h('small', {}, a === 45 ? 'eğik' : 'dik'));
      angRow.append(b);
    });
    setupEl = h('div', { class: 'ayar-kart alt' }, h('div', { class: 'kart' },
      h('div', { class: 'alt-baslik' }, `${def.zor ? '🔥 ZORLU · ' : ''}Parça ${G.parts + 1} · ${def.birlesim}`),
      h('h2', {}, def.ad),
      h('p', { style: { margin: '4px 0' } }, def.aciklama),
      h('div', { class: 'parca-bilgi' },
        h('div', { class: 'bilgi-cip' }, h('span', {}, 'Malzeme kalınlığı'), `${def.kalinlik} mm`),
        h('div', { class: 'bilgi-cip' }, h('span', {}, 'Elektrot'), `Ø${dTxt(def.elektrot)} mm rutil`),
        h('div', { class: 'bilgi-cip' }, h('span', {}, 'Dikiş'), P.seams.length > 1 ? `${P.seams.length} parça` : 'tek')),
      h('div', { class: 'secim-grup' }, h('div', { class: 'soru' }, '1) Makinede akımı kaça ayarlarsın?'),
        h('details', { class: 'ipucu-tablo' }, h('summary', {}, '📘 Nasıl bulurum? (akım tablosu)'),
          h('div', { html: 'Elektrot çapını tabloda bul, seçeneklerden <b>aralığın içindekini</b> seç.' + AKIM_TABLOSU_HTML })),
        ampRow, ampInfo),
      h('div', { class: 'secim-grup' }, h('div', { class: 'soru' }, '2) Elektrodun çalışma açısı?'), angRow, angInfo),
    ));
    document.body.append(setupEl);
  }

  // ------------------------------------------------------------ seams
  let W = null; // current seam runtime
  function beginSeam() {
    const sm = P.seams[P.seamIdx];
    P.targetYaw = sm.yaw;
    G.phase = 'donus';
    W = null;
  }

  function armSeam() {
    const sm = P.seams[P.seamIdx];
    P.grp.updateMatrixWorld(true);
    const wpts = sm.pts.map(p => P.grp.localToWorld(p.clone()));
    const rot = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), P.grp.rotation.y);
    const wouts = sm.outs.map(o => o.clone().applyQuaternion(rot));
    const cum = [0];
    for (let i = 1; i < wpts.length; i++) cum.push(cum[i - 1] + wpts[i].distanceTo(wpts[i - 1]) / S);
    const L = cum[cum.length - 1];
    const n = Math.max(8, Math.round(L / CELL));
    W = {
      sm, wpts, wouts, cum, L, n,
      cells: new Float32Array(n).fill(-1), // -1 = not welded, else quality 0..100
      cellFlags: Array.from({ length: n }, () => ({})),
      s: 0, arcOn: false, needRestrike: false, stuck: 0, arc: 1.0, v: 0, lat: 0,
      started: false, endReached: false, finishT: 0, lastS: null,
      y: wpts[0].y,
    };
    // markers
    W.startMark = marker('BAŞLA', '#2fbf5b', wpts[0]);
    W.endMark = marker('BİTİŞ', '#e04848', wpts[wpts.length - 1]);
    holder.visible = true;
    setElectrodeLength(P.electrodeMM, P.def.elektrot);
    G.phase = 'kaynak';
    hint(startHint());
  }

  function marker(text, color, p) {
    const tex = textTexture(text, { w: 256, h: 96, bg: color, size: 56 });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    sp.scale.set(0.17, 0.064, 1); sp.position.copy(p).add(new THREE.Vector3(0, 0.07, 0.12));
    sp.renderOrder = 10; scene.add(sp);
    return sp;
  }
  function clearMarkers() {
    for (const m of [W?.startMark, W?.endMark]) if (m) { scene.remove(m); m.material.map.dispose(); m.material.dispose(); }
  }

  // closest point on the seam polyline, optionally inside an [sLo, sHi] window (mm)
  function project(p, sLo = 0, sHi = Infinity) {
    let best = null;
    const a = new THREE.Vector3(), ab = new THREE.Vector3(), ap = new THREE.Vector3();
    for (let i = 0; i < W.wpts.length - 1; i++) {
      if (W.cum[i + 1] < sLo || W.cum[i] > sHi) continue;
      a.copy(W.wpts[i]); ab.subVectors(W.wpts[i + 1], a);
      const len2 = ab.lengthSq();
      let tt = len2 > 0 ? ap.subVectors(p, a).dot(ab) / len2 : 0;
      tt = Math.max(0, Math.min(1, tt));
      const q = a.clone().addScaledVector(ab, tt);
      const d = q.distanceTo(p) / S;
      const s = W.cum[i] + (W.cum[i + 1] - W.cum[i]) * tt;
      if (s < sLo - 0.01 || s > sHi + 0.01) continue;
      if (!best || d < best.d) best = { d, s, q, i, tt };
    }
    if (!best) return null;
    const out = W.wouts[best.i].clone().lerp(W.wouts[Math.min(best.i + 1, W.wouts.length - 1)], best.tt).normalize();
    const tan = new THREE.Vector3().subVectors(W.wpts[best.i + 1], W.wpts[best.i]).normalize();
    // signed lateral offset (towards "out" is positive)
    const lat = new THREE.Vector3().subVectors(p, best.q).dot(out) / S;
    return { ...best, out, tan, lat };
  }

  function closeEnd() {
    const last = Math.min(W.n - 1, Math.floor(W.s / CELL));
    let qv = 70; for (let i = last; i >= 0; i--) if (W.cells[i] >= 0) { qv = W.cells[i]; break; }
    for (let i = last; i < W.n; i++) if (W.cells[i] < 0) W.cells[i] = qv;
    W.endReached = true; arcOff(); finishSeam();
  }
  const _sa = new THREE.Vector3(), _sb = new THREE.Vector3();
  function screenTan(s) {
    const s0 = Math.min(s, W.L - 4), s1 = s0 + 4;
    _sa.copy(pointAt(s0).p).project(camera); _sb.copy(pointAt(s1).p).project(camera);
    const x = (_sb.x - _sa.x) * window.innerWidth, y = -(_sb.y - _sa.y) * window.innerHeight;
    const l = Math.hypot(x, y) || 1;
    return { x: x / l, y: y / l };
  }
  function pointAt(s) {
    let i = 0;
    while (i < W.cum.length - 2 && W.cum[i + 1] < s) i++;
    const tt = (s - W.cum[i]) / Math.max(1e-6, W.cum[i + 1] - W.cum[i]);
    const p = W.wpts[i].clone().lerp(W.wpts[i + 1], Math.max(0, Math.min(1, tt)));
    const out = W.wouts[i].clone().lerp(W.wouts[i + 1], Math.max(0, Math.min(1, tt))).normalize();
    const tan = new THREE.Vector3().subVectors(W.wpts[i + 1], W.wpts[i]).normalize();
    return { p, out, tan };
  }

  // ------------------------------------------------------------ input
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function pointerWorld() {
    const r = renderer.domElement.getBoundingClientRect();
    const yOff = input.touch ? -70 : 0; // keep the finger from covering the arc
    ndc.set(((input.x - r.left) / r.width) * 2 - 1, -((input.y + yOff - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    plane.constant = -(W ? W.y : 0);
    const out = new THREE.Vector3();
    return ray.ray.intersectPlane(plane, out) ? out : null;
  }
  const cv = renderer.domElement;
  const onDown = e => {
    if (e.button === 2) { input.feed = true; feedBtn.classList.add('basili'); return; }
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    input.down = true; input.touch = e.pointerType !== 'mouse';
    input.x = e.clientX; input.y = e.clientY;
    if (G.phase === 'curuf' && P) { chipAt(e.clientX, e.clientY); return; }
    try { cv.setPointerCapture(e.pointerId); } catch {}
    tryStrike();
  };
  const onMove = e => { if (e.pointerType === 'mouse' || input.down) { input.x = e.clientX; input.y = e.clientY; } };
  const onUp = e => {
    if (e.button === 2) { input.feed = false; feedBtn.classList.remove('basili'); return; }
    input.down = false; if (W) { arcOff(); W.needRestrike = false; }
  };
  const onKey = e => {
    if (e.code === 'Space') { e.preventDefault(); input.feed = e.type === 'keydown'; feedBtn.classList.toggle('basili', input.feed); }
    if (e.code === 'KeyM' && e.type === 'keydown' && !e.repeat) toggleMask();
  };
  const noMenu = e => e.preventDefault();
  cv.addEventListener('pointerdown', onDown); window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
  cv.addEventListener('contextmenu', noMenu);
  const feedDown = e => { e.preventDefault(); input.feed = true; feedBtn.classList.add('basili'); };
  const feedUp = e => { e.preventDefault(); input.feed = false; feedBtn.classList.remove('basili'); };
  feedBtn.addEventListener('pointerdown', feedDown); feedBtn.addEventListener('pointerup', feedUp);
  feedBtn.addEventListener('pointerleave', feedUp); feedBtn.addEventListener('pointercancel', feedUp);
  maskBtn.addEventListener('click', toggleMask);
  function cleanupInput() {
    cv.removeEventListener('pointerdown', onDown); window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
    window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey);
    cv.removeEventListener('contextmenu', noMenu);
  }

  function toggleMask() {
    if (W?.arcOn) return; // never lift the mask while the arc burns
    maskDown = !maskDown; sfx.maske(); updateMask();
    if (G.phase === 'kaynak' && !W?.started) hint(startHint());
  }
  function startHint() {
    if (!maskDown) return 'Önce <b>MASKE</b>yi indir' + (touchMode ? '.' : ' (M).');
    return touchMode
      ? 'Basılı tut ve <b>sağa</b> sürükle. Elektrot eridikçe hafif <b>aşağı</b> indir' + (coarse ? '.' : ' ya da <b>Boşluk</b> ile besle.')
      : 'Yeşil <b>BAŞLA</b> noktasından basılı tutup sürükle. Ark uzarsa <b>BESLE</b> (Boşluk).';
  }
  function updateMask() {
    maskBtn.classList.toggle('indi', maskDown);
    maskBtn.firstChild.textContent = maskDown ? 'MASKE ✓' : 'MASKE';
    const lit = maskDown && !!W?.arcOn;
    maskFilter.classList.toggle('indi', maskDown);
    maskFilter.classList.toggle('karanlik', lit);
    maskFrame.classList.toggle('indi', maskDown);
  }

  const arcSound = new ArcSound();
  function tryStrike() {
    if (G.phase !== 'kaynak' || !W || W.endReached || W.stuck > 0) return;
    if (touchMode) {
      if (!maskDown) bulent();
      W.arcOn = true; W.started = true; W.v = (V_MIN + V_MAX) / 2;
      W.anchor = true; W.px = input.x; W.py = input.y; W.sAcc = W.s; W.burn = 0; W.arc = 1.0;
      arcSound.start(); updateMask();
      const p0 = pointAt(W.s).p;
      for (let i = 0; i < 14; i++) emitSpark(p0, 1.2);
      hint(null);
      return;
    }
    const wp = pointerWorld(); if (!wp) return;
    const lo = W.lastS != null ? Math.max(0, W.lastS - 40) : 0;
    const hi = W.lastS != null ? W.lastS + 40 : (W.started ? W.L : Math.min(W.L, 60));
    let pr = project(wp, lo, hi) || project(wp);
    if (!pr || pr.d > 22) { hint('Elektrodu <b>dikiş hattına</b> yaklaştırıp öyle ark yak.'); return; }
    if (!maskDown) bulent();
    W.arcOn = true; W.arc = 1.0; W.s = pr.s; W.lastS = pr.s; W.started = true; W.v = (V_MIN + V_MAX) / 2;
    arcSound.start(); updateMask();
    for (let i = 0; i < 14; i++) emitSpark(pr.q, 1.2);
    hint(null);
  }
  function arcOff() {
    if (!W?.arcOn) return;
    W.arcOn = false; arcSound.stop(); updateMask();
  }

  function bulent() {
    G.isg++; P.isgHit = true; addDefect('isg');
    flash.classList.remove('vur'); void flash.offsetWidth; flash.classList.add('vur');
    sfx.bulent();
    const lines = ['Bir şey olmaz ya, iki saniyelik iş!', 'Maske mi? Ben gözümü kısarım!', 'Usta işi bu, maskeye gerek yok!'];
    const b = h('div', { class: 'bulent', html: BULENT_SVG },
      h('div', { class: 'balon' }, lines[Math.floor(Math.random() * lines.length)], h('small', {}, 'İSG ihlali! Maskesiz ark gözü yakar. Bu parçanın puanı yarıya düştü.')));
    document.body.append(b);
    setTimeout(() => b.remove(), 2600);
    maskDown = true; updateMask();
  }

  // ------------------------------------------------------------ welding simulation (per frame)
  const tmpC = new THREE.Color();
  function weldStep(dt) {
    const d = P.def.elektrot;
    // stuck electrode
    if (W.stuck > 0) {
      W.stuck -= dt;
      if (W.stuck <= 0 && input.down) {
        W.arcOn = true; W.arc = 1.0; arcSound.start(); updateMask();
        W.anchor = true; W.px = input.x; W.py = input.y; W.sAcc = W.s; W.burn = 0;
      }
    }
    let pr = null, wp = null;
    if (touchMode) {
      let ts = W.s;
      if (W.arcOn && input.down && W.anchor) {
        // finger motion is split along / across the seam as it appears on screen,
        // so curved seams (pipe) can be followed naturally without changing the arc
        const st = screenTan(W.s);
        const dx = input.x - W.px, dy = input.y - W.py; W.px = input.x; W.py = input.y;
        const along = dx * st.x + dy * st.y, across = -dx * st.y + dy * st.x;
        const gain = W.L / (0.62 * window.innerWidth);
        W.sAcc += along * gain;
        if (input.x > window.innerWidth * 0.94) W.sAcc += 45 * dt; // finger at the screen edge: keep going
        W.sAcc = Math.max(W.s - 30, Math.min(W.s + 30, Math.max(0, Math.min(W.L, W.sAcc))));
        ts = W.sAcc;
        W.across = across;
      }
      const pa = pointAt(ts);
      pr = { s: ts, q: pa.p, out: pa.out, tan: pa.tan, lat: 0, d: 0 };
    } else {
      wp = pointerWorld();
      if (wp && W.started) pr = project(wp, Math.max(0, W.s - 30), Math.min(W.L, W.s + 30));
    }
    // holder follows the pointer, snapped to the seam height
    const target = pr ? pr.q.clone().addScaledVector(pr.out, pr.lat * S) : (wp || W.wpts[0]);
    if (W.arcOn && pr) {
      // electrode consumption + feeding
      if (touchMode && W.anchor) {
        W.arc += (BURN - (input.feed ? FEED : 0)) * dt - (W.across || 0) * (ARC_FULL / TOUCH_ARC_PX);
        W.across = 0;
      } else {
        W.arc += (BURN - (input.feed ? FEED : 0)) * dt;
      }
      const ds = Math.max(-40, Math.min(40, pr.s - W.s));
      const vInst = Math.abs(ds) / Math.max(dt, 1e-3);
      W.v += (vInst - W.v) * (1 - Math.exp(-dt * 7));
      W.lat = pr.lat;
      P.electrodeMM = Math.max(45, P.electrodeMM - dt * 6);
      setElectrodeLength(P.electrodeMM, d);
      if ((W.arc < ARC_STICK || W.arc >= ARC_FULL) && W.s >= W.L - 10) { closeEnd(); return; }
      if (W.arc < ARC_STICK) { // stuck
        W.arcOn = false; W.stuck = 0.9; arcSound.stop(); updateMask(); sfx.yapisma(); addDefect('yapisma');
        bigText('YAPIŞTI!', 'kotu', touchMode ? 'Ark çok kısaldı. Bu kadar aşağı inme.' : 'Ark çok kısaldı. Elektrodu kopar, beslemeyi azalt.', 900);
        markCells(W.s - 6, W.s + 6, 'yapisma', 0.6);
      } else if (W.arc >= ARC_FULL) { // arc goes out
        W.arcOn = false; arcSound.stop(); updateMask(); W.needRestrike = true;
        bigText('ARK SÖNDÜ', 'kotu', touchMode ? 'Ark çok uzadı. Bırakıp yeniden bas.' : 'Ark çok uzadı. BESLE ile elektrodu yaklaştır, tekrar bas.', 1100);
        addDefect('uzunArk');
      } else {
        deposit(W.s, pr.s, dt);
        W.s = pr.s; W.lastS = pr.s;
        if (W.s >= W.L - CELL * 0.6) { W.endReached = true; arcOff(); finishSeam(); return; }
      }
    } else if (!W.arcOn) {
      W.v += (0 - W.v) * (1 - Math.exp(-dt * 6));
    }
    // ----- holder pose
    const sinfo = pr ? pr : (W.started ? null : project(target));
    const out = sinfo ? sinfo.out : new THREE.Vector3(0, 0, 1);
    let tan = sinfo ? sinfo.tan : new THREE.Vector3(1, 0, 0);
    const wa = THREE.MathUtils.degToRad(P.chosenAngle || 90);
    const up = new THREE.Vector3(0, 1, 0);
    const axis = up.clone().multiplyScalar(Math.sin(wa)).addScaledVector(out, Math.cos(wa));
    axis.addScaledVector(tan, Math.tan(THREE.MathUtils.degToRad(10))).normalize(); // 10° drag
    const gap = (W.arcOn || W.stuck > 0 ? Math.max(0.2, W.arc) * d : 6) * S;
    const tipPos = target.clone().addScaledVector(axis, gap + (W.sm.fillet ? 2 * S : 0));
    holder.position.lerp(tipPos, W.arcOn ? 1 : 0.5);
    holder.quaternion.setFromUnitVectors(up, axis);
    // grip direction in world space, expressed in the holder's local frame
    if (W.started) { const th = new THREE.Vector3(tan.x, 0, tan.z); if (th.lengthSq() > 1e-6) camTan.lerp(th.normalize(), Math.min(1, dt * 4)).normalize(); }
    GRIP_DIR.set(0, 0.12, 0).addScaledVector(camTan, 0.5).add(new THREE.Vector3(-camTan.z, 0, camTan.x)).normalize();
    handle.quaternion.copy(holder.quaternion).invert().multiply(new THREE.Quaternion().setFromUnitVectors(up, GRIP_DIR));
    arcPoint.copy(target);
    tipGlow.material.color.set(W.arcOn ? 0xfff3c0 : 0x5a3a20);
    // ----- arc FX
    const arcP = target.clone(); arcP.y += 1.5 * S;
    if (W.arcOn) {
      const longArc = Math.max(0, (W.arc - ARC_OK[1]) / (ARC_FULL - ARC_OK[1]));
      const ampHi = P.ampState === 'yuksek' ? 1 : 0;
      arcGlow.visible = arcCore.visible = true;
      arcGlow.position.copy(arcP); arcCore.position.copy(arcP);
      const fl = 0.75 + Math.random() * 0.5;
      arcGlow.scale.setScalar((maskDown ? 0.42 : 0.26) * (1 + longArc * 0.8) * fl);
      arcCore.scale.setScalar((maskDown ? 0.08 : 0.05) * fl);
      arcLight.position.copy(arcP).y += 0.12;
      arcLight.intensity = (4.2 + Math.random() * 2.6) * (1 + longArc * 0.65);
      const rate = 120 * (1 + longArc * 2.5 + ampHi * 1.5);
      const nSp = Math.floor(rate * dt + Math.random());
      for (let i = 0; i < nSp; i++) emitSpark(arcP, 0.8 + longArc + ampHi * 0.6);
      if (Math.random() < dt * 9) emitSmoke(arcP);
      // spatter that sticks to the plate
      if (Math.random() < dt * (longArc * 18 + ampHi * 10)) addSpatter(target);
      arcSound.update(1, longArc);
    } else {
      arcGlow.visible = arcCore.visible = false;
      arcLight.intensity = 0;
    }
    // ----- gauges
    setGauge(gSpeed, W.v / V_SCALE, W.arcOn ? `${Math.round(W.v)}` : '–', W.arcOn ? speedLabel(W.v) : '');
    setGauge(gArc, (W.arcOn || W.stuck > 0 ? W.arc : 0) / ARC_FULL, W.arcOn ? `${(W.arc * d).toFixed(1).replace('.', ',')} mm` : '–', W.arcOn ? `hedef ≈ ${dTxt(d)} mm` : '');
    if (W.arcOn && W.arc > ARC_OK[1] + 0.25) hint(touchMode ? 'Ark uzuyor! Biraz <b>aşağı</b> indir' + (coarse ? '.' : ' ya da <b>Boşluk</b> ile besle.') : 'Ark uzuyor! <b>BESLE</b> (Boşluk / sağ tık) ile elektrodu yaklaştır.');
    else if (W.arcOn && W.arc < ARC_OK[0] - 0.12) hint(touchMode ? 'Ark çok kısa! Biraz <b>yukarı</b> al, yoksa <b>yapışır</b>.' : 'Ark çok kısa! Beslemeyi bırak, yoksa <b>yapışır</b>.');
    else if (W.arcOn && Math.abs(W.lat) > LAT_OK * 1.8) hint('Dikiş hattından kayıyorsun. <b>Çizgiyi</b> takip et.');
    else if (W.arcOn) hint(null);
    else if (W.needRestrike) hint(touchMode ? 'Ark söndü. Bırakıp <b>yeniden bas</b>.' : 'Ark söndü. Bıraktığın yerden <b>tekrar bas</b>.');
  }

  function vBand() { return P?.def?.zor ? [32, 58] : [V_MIN, V_MAX]; } // hard parts: narrower travel-speed window
  function speedLabel(v) { const [a, b] = vBand(); return v < a ? 'yavaş' : v > b ? 'hızlı' : 'iyi'; }
  function setGauge(g, frac, val, sub) {
    g.needle.style.left = (Math.max(0, Math.min(1, frac)) * 100) + '%';
    g.val.textContent = sub ? `${val} · ${sub}` : val;
  }

  function cellQuality(v, arc, lat) {
    const flags = {};
    let fv = 1;
    const [vmn, vmx] = vBand();
    if (v < vmn) { fv = Math.max(0.35, 1 - (vmn - v) / 45); if (v < vmn - 6) flags.yavas = 1; }
    else if (v > vmx) { fv = Math.max(0.3, 1 - (v - vmx) / 55); if (v > vmx + 8) flags.hizli = 1; }
    let fa = 1;
    if (arc > ARC_OK[1]) { fa = Math.max(0.4, 1 - (arc - ARC_OK[1]) / (ARC_FULL - ARC_OK[1]) * 0.6); if (arc > ARC_OK[1] + 0.15) flags.uzunArk = 1; }
    else if (arc < ARC_OK[0]) { fa = Math.max(0.6, 1 - (ARC_OK[0] - arc) * 1.1); }
    const al = Math.abs(lat);
    let fl = 1;
    if (al > LAT_OK) { fl = Math.max(0.25, 1 - (al - LAT_OK) / (LAT_MAX - LAT_OK) * 0.75); if (al > LAT_OK * 1.8) flags.sapma = 1; }
    let fc = P.ampState === 'ok' ? 1 : 0.78;
    let fw = P.angleOk ? 1 : 0.85;
    return { q: 100 * fv * fa * fl * fc * fw, flags };
  }

  function markCells(s0, s1, flag, mult) {
    const a = Math.max(0, Math.floor(Math.min(s0, s1) / CELL)), b = Math.min(W.n - 1, Math.floor(Math.max(s0, s1) / CELL));
    for (let i = a; i <= b; i++) { W.cellFlags[i][flag] = 1; if (W.cells[i] >= 0) W.cells[i] *= mult; }
  }

  function deposit(s0, s1, dt) {
    if (Math.abs(W.lat) > LAT_MAX) return; // arc off the joint: nothing fuses
    const { q, flags } = cellQuality(W.v, W.arc, W.lat);
    const a = Math.floor(Math.min(s0, s1) / CELL), b = Math.floor(Math.max(s0, s1) / CELL);
    for (let i = Math.max(0, a); i <= Math.min(W.n - 1, b); i++) {
      if (W.cells[i] >= 0) continue;
      W.cells[i] = q;
      Object.assign(W.cellFlags[i], flags);
      addBeadBlob((i + 0.5) * CELL, flags);
    }
  }

  function addBeadBlob(s, flags) {
    const d = P.def.elektrot;
    const { p, out, tan } = pointAt(s);
    // bead size: width ~2.5× electrode; slow → wide/flat, fast → narrow/crowned
    let w = d * 2.6, hgt = d * 0.9;
    if (flags.yavas) { w *= 1.4; hgt *= 1.15; }
    if (flags.hizli) { w *= 0.62; hgt *= 1.1; }
    if (P.ampState === 'dusuk') { w *= 0.8; hgt *= 1.25; }
    if (P.ampState === 'yuksek') { w *= 1.15; hgt *= 0.75; }
    const c = p.clone();
    const latShift = Math.max(-LAT_MAX, Math.min(LAT_MAX, W.lat)) * 0.6;
    if (W.sm.fillet) {
      const angleShift = P.angleOk ? 0 : (P.chosenAngle === 90 ? -0.25 : 0.25);
      c.addScaledVector(out, (w * (0.17 + angleShift) + latShift) * S); c.y += (w * (0.17 - angleShift * 0.6)) * S;
    } else {
      c.addScaledVector(out, latShift * S); c.y += hgt * 0.15 * S;
    }
    c.x += (Math.random() - 0.5) * 0.3 * S; c.z += (Math.random() - 0.5) * 0.3 * S;
    const m4 = new THREE.Matrix4();
    const qq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), tan);
    if (W.sm.fillet) qq.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), P.angleOk ? Math.PI / 4 : 0));
    m4.compose(c, qq, new THREE.Vector3(CELL * 1.9, hgt * 0.8, w / 2));
    // transform into part-local space (bead mesh lives inside the part group)
    const inv = new THREE.Matrix4().copy(P.grp.matrixWorld).invert();
    m4.premultiply(inv);
    const idx = P.beadMesh.count++;
    if (idx >= 900) { P.beadMesh.count = 900; return; }
    P.beadMesh.setMatrixAt(idx, m4);
    P.beadMesh.setColorAt(idx, CLEAN);
    P.slagShell.setMatrixAt(idx, m4.clone().multiply(new THREE.Matrix4().makeScale(1.1, 1.3, 1.12))); P.slagShell.count = idx + 1; P.slagShell.instanceMatrix.needsUpdate = true;
    P.beadMesh.instanceMatrix.needsUpdate = true; P.beadMesh.instanceColor.needsUpdate = true;
    const hm = m4.clone().multiply(new THREE.Matrix4().makeScale(1.12, 1.12, 1.12));
    P.heat.setMatrixAt(idx, hm); P.heat.count = idx + 1;
    P.heat.setColorAt(idx, tmpC.setRGB(1, 0.55, 0.12)); P.heat.instanceMatrix.needsUpdate = true; P.heat.instanceColor.needsUpdate = true;
    P.beadHot.push({ idx, age: 0 });
    P.beadLocal[idx] = new THREE.Vector3().setFromMatrixPosition(m4); P.beadClean[idx] = false;
    // porosity on long arc
    if (flags.uzunArk && Math.random() < 0.35 && P.pores.count < 200) {
      const pp = c.clone(); pp.y += hgt * 0.55 * S; pp.addScaledVector(tan, (Math.random() - 0.5) * 2 * S);
      const pm = new THREE.Matrix4().compose(pp, new THREE.Quaternion(), new THREE.Vector3(0.7, 0.35, 0.7)).premultiply(inv);
      P.pores.setMatrixAt(P.pores.count++, pm); P.pores.instanceMatrix.needsUpdate = true;
    }
  }

  function addSpatter(near) {
    if (P.spatter.count >= 400) return;
    const p = near.clone();
    const a = Math.random() * Math.PI * 2, r = (6 + Math.random() * 30) * S;
    p.x += Math.cos(a) * r; p.z += Math.sin(a) * r;
    const inv = new THREE.Matrix4().copy(P.grp.matrixWorld).invert();
    const s = 0.5 + Math.random() * 0.8;
    const m = new THREE.Matrix4().compose(p, new THREE.Quaternion(), new THREE.Vector3(s, s * 0.6, s)).premultiply(inv);
    P.spatter.setMatrixAt(P.spatter.count++, m); P.spatter.instanceMatrix.needsUpdate = true;
  }

  function finishSeam() {
    // evaluate
    let sum = 0, gaps = 0; const counts = {};
    for (let i = 0; i < W.n; i++) {
      if (W.cells[i] < 0) { gaps++; continue; }
      sum += W.cells[i];
      for (const f in W.cellFlags[i]) counts[f] = (counts[f] || 0) + 1;
    }
    const gapFrac = gaps / W.n;
    if (gapFrac > 0.02) counts.bosluk = gaps;
    const q = sum / W.n;
    P.seamResults.push({ q, gapFrac, counts });
    for (const f in counts) if (counts[f] >= Math.max(2, W.n * 0.12) || f === 'bosluk') addDefect(f);
    clearMarkers();
    W.sm.guide.visible = false;
    holder.visible = false;
    hint(null);
    P.seamIdx++;
    startChipping();
  }

  // ------------------------------------------------------------ break test + scoring
  function runTest() {
    G.phase = 'test'; P.testT = 0;
    const qs = P.seamResults.map(r => r.q);
    const minQ = Math.min(...qs);
    const avg = qs.reduce((a, b) => a + b, 0) / qs.length;
    const maxGap = Math.max(...P.seamResults.map(r => r.gapFrac));
    P.avg = avg;
    P.pass = minQ >= (P.def.zor ? 70 : TEST_PASS) && maxGap < (P.def.zor ? 0.05 : 0.08);
    bigText('KIRILMA TESTİ', 'sari', '', 800);
    // ram
    const ram = part(new THREE.BoxGeometry(0.5, 0.35, 0.5), 0x2f343d, { t: 0.01 });
    const rod2 = part(new THREE.CylinderGeometry(0.06, 0.06, 3, 10), 0xb8bec8, { t: 0.008 });
    rod2.position.y = 1.65; ram.add(rod2);
    ram.position.set(0, 2.2, -0.15);
    scene.add(ram); P.ram = ram;
  }

  function testStep(dt) {
    P.testT += dt;
    const t = P.testT;
    const ram = P.ram;
    const topY = (P.def.tip === 't' ? 60 + P.def.kalinlik : P.def.tip === 'boru' ? P.def.yukseklik + P.def.kalinlik : P.def.kalinlik * 2) * S;
    if (t < 0.7) ram.position.y = THREE.MathUtils.lerp(2.2, topY + 0.18, easeIn(t / 0.7));
    if (t >= 0.7 && !P.hit) {
      P.hit = true; camShake = 0.35; sfx.vurus();
      if (P.pass) { sfx.saglam(); bigText('SAĞLAM!', 'iyi', `Dikiş kalitesi %${Math.round(P.avg)}`, 1200); }
      else { sfx.kirilma(); bigText('KOPTU!', 'kotu', `Dikiş kalitesi %${Math.round(P.avg)}`, 1200); }
    }
    if (t >= 0.7 && !P.pass) {
      // slow-motion separation of member B
      const k = Math.min(1, (t - 0.7) / 1.4);
      const e = 1 - Math.pow(1 - k, 3);
      P.B.position.set(0.25 * e, 0.12 * e, -0.5 * e);
      P.B.rotation.set(-0.9 * e, 0.3 * e, 0.4 * e);
      ram.position.y = topY + 0.18 - 0.12 * e;
    } else if (t >= 0.7) {
      ram.position.y = topY + 0.18 + Math.sin((t - 0.7) * 30) * 0.004 * Math.max(0, 1 - (t - 0.7) * 2);
    }
    if (t > 1.0) ram.position.y += (t - 1.0) * 0.4 * (P.pass ? 1 : 0);
    if (t >= 2.3) {
      scene.remove(ram); disposeTree(ram); P.ram = null;
      scorePart();
      G.phase = 'cikis'; P.exitT = 0;
    }
  }

  function scorePart() {
    const mult = P.def.zorluk;
    let seamPts = P.seamResults.reduce((a, r) => a + r.q * 10, 0) * mult;
    let total;
    if (P.pass) {
      total = (seamPts + 300 * mult) * G.combo;
      if (P.avg >= 75) { G.combo = Math.min(3, G.combo + 0.5); G.maxCombo = Math.max(G.maxCombo, G.combo); }
    } else {
      total = seamPts * 0.3;
      G.combo = 1; G.broken++;
    }
    if (P.isgHit) total *= 0.5;
    total = Math.round(total);
    addScore(total);
    G.parts++;
    if (isPractice) finishPracticeBtn.style.display = '';
    G.qualities.push(P.avg);
    // report
    const lines = [];
    const agg = {};
    P.seamResults.forEach(r => { for (const f in r.counts) agg[f] = (agg[f] || 0) + r.counts[f]; });
    if (P.ampState !== 'ok') lines.push(KUSURLAR[P.ampState === 'dusuk' ? 'dusukAkim' : 'yuksekAkim'].ad);
    if (!P.angleOk) lines.push(KUSURLAR.aci.ad);
    Object.entries(agg).sort((a, b) => b[1] - a[1]).slice(0, 3).forEach(([f]) => KUSURLAR[f] && lines.push(KUSURLAR[f].ad));
    if (P.isgHit) lines.push(KUSURLAR.isg.ad);
    reportEl.innerHTML = '';
    reportEl.append(h('div', { class: 'hud-kutu' },
      h('h4', {}, P.def.ad),
      h('div', { class: 'kalite', style: { color: P.pass ? 'var(--ok)' : 'var(--bad)' } }, `%${Math.round(P.avg)} ${P.pass ? '✓' : '✗'}`),
      h('div', { class: 'kusur' }, h('b', {}, `+${fmt(total)} puan`), G.combo > 1 && P.pass ? ` · kombo ×${G.combo}` : ''),
      lines.length ? lines.map(l => h('div', { class: 'kusur' }, '• ' + l)) : h('div', { class: 'kusur' }, '• Temiz dikiş, kusur yok!')));
    setTimeout(() => { if (reportEl.firstChild) reportEl.innerHTML = ''; }, 3800);
  }

  function addScore(n) {
    G.score += n;
    scoreEl.textContent = fmt(G.score);
    comboEl.textContent = G.combo > 1 ? `KOMBO ×${G.combo}` : '';
  }
  function addDefect(f) { G.defects[f] = (G.defects[f] || 0) + 1; }

  // ------------------------------------------------------------ intro overlay
  function showIntro() {
    const card = h('div', { class: 'ayar-kart' }, h('div', { class: 'kart' },
      h('div', { class: 'alt-baslik' }, `Metal Teknolojisi · ${isPractice ? 'Öğrenme Modu (Süresiz)' : `Usta Yarışması (${config.sure} sn)`}`),
      h('h2', {}, '⚡ Kaynak Atölyesi'),
      h('p', {}, isPractice
        ? 'Süre baskısı olmadan akımı ayarla, maskeni indir, dikiş çek, cürufu temizle ve hidrolik kırılma testinde kaynağını sına!'
        : `${config.sure} saniyede olabildiğince çok parçayı sağlam kaynat. Her parça hidrolik kırılma testine girer.`),
      h('ol', { class: 'ders-listesi' },
        h('li', { html: '<b>Ayar:</b> Parçaya göre akımı ve elektrot açısını seç.' }),
        h('li', { html: '<b>Maske:</b> Ark yakmadan önce <b>MASKE</b>yi indir (M). Yoksa Bülent gelir, puan yarıya iner.' }),
        touchMode
          ? h('li', { html: '<b>Kaynak:</b> Kaynakçının gözünden bakıyorsun. Basılı tut (fare ya da parmak) ve <b>sağa</b> sürükle: elektrot dikiş boyunca ilerler. <b>Sabit hızla</b> git.' })
          : h('li', { html: '<b>Kaynak:</b> Yeşil noktadan basılı tut, çizgi boyunca <b>sabit hızla</b> sürükle.' }),
        touchMode
          ? h('li', { html: '<b>Ark boyu:</b> Elektrot eridikçe ark yavaşça uzar. Ara ara hafif <b>aşağı</b> indirerek yaklaştır, fazla inersen yapışır.' + (coarse ? '' : ' Bilgisayarda <b>Boşluk</b> tuşu da besler.') })
          : h('li', { html: '<b>Ark boyu:</b> Elektrot eridikçe ark uzar. <b>BESLE</b> (Boşluk / sağ tık / sarı tuş) ile yaklaştır, ama yapıştırma!' }),
        h('li', { html: '<b>Cüruf:</b> Her dikişten sonra cüruf kabuğunu <b>çekiçle vurarak</b> kır. Temizlenmeden test yapılmaz.' }),
      ),
      h('details', { class: 'ipucu-tablo' }, h('summary', {}, '📘 Akımı nasıl bulurum?'), h('div', { html: 'Parça kartındaki elektrot çapını tabloda bul, seçeneklerden aralığın içindekini seç.' + AKIM_TABLOSU_HTML })),
      h('div', { class: 'not', style: { marginBottom: '12px' } }, 'Oyunda süreler hızlandırılmıştır; akım aralıkları ve açılar gerçek atölye değerleridir.'),
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' } },
        h('button', { class: 'btn tam', onclick: () => { card.remove(); sfx.click(); startPart(); } }, '⚡ Ark Kaynağı Başla'),
        h('button', { class: 'btn ikincil tam', style: { borderColor: '#ff8a3d', color: '#ffd4b0' }, onclick: () => { card.remove(); sfx.click(); startPart(); oxyBtn.click(); } }, '🔥 Oksigaz Alev & Kesim'))));
    document.body.append(card);
    return card;
  }
  const introCard = showIntro();

  // ------------------------------------------------------------ main update
  let lastTick = 99;
  function update(dt) {
    const timed = ['ayar', 'donus', 'kaynak', 'bekle', 'curuf'].includes(G.phase);
    if (timed) {
      G.elapsed += dt;
      if (!isPractice) {
        G.time -= dt;
        const sec = Math.ceil(Math.max(0, G.time));
        timeEl.textContent = sec;
        timeEl.classList.toggle('az', G.time <= 10);
        if (G.time <= 10 && sec !== lastTick) { lastTick = sec; sfx.tik(); }
        if (G.time <= 0) return endGame();
      }
    }

    if (P) {
      if (G.phase === 'giris') {
        P.enterT += dt;
        const k = Math.min(1, P.enterT / 0.6);
        P.grp.position.x = -4 * (1 - easeOut(k));
        if (k >= 1) { G.phase = 'incele'; P.lookT = 0; bigText(P.def.ad, 'sari', P.def.birlesim + ' · ' + P.def.kalinlik + ' mm', 1300); }
      } else if (G.phase === 'incele') {
        P.lookT += dt;
        if (P.lookT > 1.5) openSetup();
      } else if (G.phase === 'donus') {
        const dy = P.targetYaw - P.grp.rotation.y;
        P.grp.rotation.y += Math.sign(dy) * Math.min(Math.abs(dy), dt * 4.5);
        if (Math.abs(dy) < 1e-3) { P.grp.rotation.y = P.targetYaw; armSeam(); }
      } else if (G.phase === 'kaynak' && W) {
        weldStep(dt);
      } else if (G.phase === 'curuf') {
        chipStep(dt);
      } else if (G.phase === 'test') {
        testStep(dt);
      } else if (G.phase === 'cikis') {
        P.exitT += dt;
        const k = Math.min(1, P.exitT / 0.6);
        P.grp.position.x = 4.5 * easeIn(k);
        if (k >= 1) {
          scene.remove(P.grp); disposeTree(P.grp);
          P = null; W = null;
          startPart();
        }
      }
      if (P) cool(dt);
    }

    // sparks
    for (let i = 0; i < NS; i++) {
      if (sparkLife[i] <= 0) continue;
      sparkLife[i] -= dt;
      sparkVel[i * 3 + 1] -= 9.8 * dt * 0.6;
      sparkPos[i * 3] += sparkVel[i * 3] * dt; sparkPos[i * 3 + 1] += sparkVel[i * 3 + 1] * dt; sparkPos[i * 3 + 2] += sparkVel[i * 3 + 2] * dt;
      if (sparkPos[i * 3 + 1] < 0.002) { sparkPos[i * 3 + 1] = 0.002; sparkVel[i * 3 + 1] *= -0.3; sparkVel[i * 3] *= 0.5; sparkVel[i * 3 + 2] *= 0.5; }
      if (sparkLife[i] <= 0) sparkPos[i * 3 + 1] = -99;
    }
    sparkGeo.attributes.position.needsUpdate = true;
    flakeStep(dt);
    for (const k of smokes) {
      if (k.life <= 0) continue;
      k.life -= dt;
      k.s.position.y += dt * 0.25; k.s.position.x += dt * 0.05;
      k.s.scale.setScalar(0.08 + (1.6 - k.life) * 0.25);
      k.s.material.opacity = Math.max(0, k.life / 1.6) * 0.28;
      if (k.life <= 0) k.s.visible = false;
    }

    // camera: first person (welder's eyes) while welding / chipping, inspection view otherwise
    camT += dt;
    let tp, tl;
    const portrait = camera.aspect < 1;
    if (G.phase === 'kaynak' && W && W.started) {
      tp = arcPoint.clone().add(fpOffset(portrait ? FP_PORTRAIT : FP_LAND));
      tl = arcPoint.clone().add(fpOffset(LOOK_AHEAD));
      tp.x += Math.sin(camT * 0.9) * 0.012; tp.y += Math.sin(camT * 1.3) * 0.01; // breathing
    } else if (G.phase === 'kaynak' && W) {
      const p0 = W.wpts[0];
      const t0 = pointAt(0).tan; camTan.set(t0.x, 0, t0.z).normalize();
      tp = p0.clone().add(fpOffset(portrait ? FP_PORTRAIT : FP_LAND)); tl = p0.clone().add(fpOffset(LOOK_AHEAD));
    } else if (G.phase === 'curuf' && P?.chipCenter) {
      tp = P.chipCenter.clone().add(new THREE.Vector3(-0.3, portrait ? 2.3 : 1.9, portrait ? 2.1 : 1.7));
      tl = P.chipCenter.clone();
    } else {
      const a = (G.phase === 'incele' || G.phase === 'ayar' || G.phase === 'giris') ? Math.sin(camT * 0.4) * 0.3 : 0;
      tp = camBase.pos.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
      tl = camBase.look.clone();
      if (G.phase === 'ayar') tl.z += portrait ? 1.0 : 0.55; // push the part to the upper half, above the card
    }
    if (G.phase === 'test') { tp.add(new THREE.Vector3(0.6, 0.1, 0.5)); }
    const k = 1 - Math.pow(0.015, dt);
    camCur.pos.lerp(tp, k); camCur.look.lerp(tl, k);
    camera.position.copy(camCur.pos);
    if (camShake > 0) { camShake -= dt; camera.position.x += (Math.random() - 0.5) * camShake * 0.08; camera.position.y += (Math.random() - 0.5) * camShake * 0.08; }
    camera.lookAt(camCur.look);

    if (centerTimer > 0) { centerTimer -= dt; if (centerTimer <= 0) centerEl.innerHTML = ''; }
    if (!(G.phase === 'kaynak' && W?.arcOn)) { arcGlow.visible = arcCore.visible = false; arcLight.intensity = 0; }
    const lensTarget = maskDown && W?.arcOn ? 0.16 : 1;
    lensK += (lensTarget - lensK) * Math.min(1, dt * 25);
    hemi.intensity = LIGHT.hemi * lensK; key.intensity = LIGHT.key * lensK;
    if (env) scene.environmentIntensity = LIGHT.env * lensK;
    if (!maskDown && W?.arcOn) { renderer.toneMappingExposure = 1.6; } else renderer.toneMappingExposure = 1;
    machine.update(dt, !!W?.arcOn);
  }

  function cool(dt) {
    if (!P.beadHot.length) return;
    for (let i = P.beadHot.length - 1; i >= 0; i--) {
      const b = P.beadHot[i];
      b.age += dt;
      const k = Math.min(1, b.age / 2.6), e = Math.pow(1 - k, 1.6); // white-orange → dull red → black (additive = invisible)
      tmpC.setRGB(1.0 * e, (0.55 * e) * e, 0.12 * e * e * e);
      P.heat.setColorAt(b.idx, tmpC);
      if (k >= 1) P.beadHot.splice(i, 1);
    }
    P.heat.instanceColor.needsUpdate = true;
  }

  // ------------------------------------------------------------ slag chipping (cüruf kırma)
  const hammer = new THREE.Group();
  {
    // chipping hammer ~ real size (head ≈ 150 mm, handle ≈ 250 mm); origin = chisel edge, head vertical
    const steelH = new THREE.MeshStandardMaterial({ color: 0x50555d, metalness: 0.85, roughness: 0.32 });
    const head = part(new THREE.BoxGeometry(0.11, 1.15, 0.11), 0, { mat: steelH }); head.position.set(0, 0.78, 0); hammer.add(head);
    const chisel = part(new THREE.CylinderGeometry(0.055, 0.012, 0.22, 4), 0, { mat: steelH }); chisel.position.set(0, 0.11, 0); chisel.scale.set(1, 1, 0.35); hammer.add(chisel);
    const spike = part(new THREE.ConeGeometry(0.06, 0.3, 8), 0, { mat: steelH }); spike.position.set(0, 1.5, 0); hammer.add(spike);
    const handleM = part(new THREE.CylinderGeometry(0.045, 0.05, 2.3, 12), 0, { mat: new THREE.MeshStandardMaterial({ color: 0x9a6a33, roughness: 0.7 }) });
    handleM.rotation.z = -Math.PI / 2; handleM.position.set(1.2, 1.0, 0); hammer.add(handleM);
    const hammerGlove = glove.clone(); hammerGlove.position.set(2.15, 0.0, 0); hammerGlove.rotation.set(0, 0, -Math.PI / 2); hammerGlove.scale.setScalar(0.9); hammer.add(hammerGlove);
    // pivot the swing around the hand: outer group sits at the hand, geometry offset so the tip is at the inner origin
    const hamInner = new THREE.Group();
    while (hammer.children.length) hamInner.add(hammer.children[0]);
    hamInner.position.copy(HAM_OFF); hammer.add(hamInner);
  }
  hammer.visible = false; scene.add(hammer);
  // slag flakes: little glassy shards that break off, tumble and stay on the plate
  const NF = 260;
  const flakes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x2c2520, metalness: 0.15, roughness: 0.3 }), NF);
  flakes.count = 0; flakes.frustumCulled = false; flakes.castShadow = true; scene.add(flakes);
  const F = []; // { p, v, r, rv, sz, rest }
  let flakeIdx = 0;
  const fm4 = new THREE.Matrix4(), fq = new THREE.Quaternion(), fe = new THREE.Euler();
  function spawnFlake(p, ground) {
    const i = flakeIdx++ % NF;
    const a = Math.random() * Math.PI * 2, sp = 0.15 + Math.random() * 0.5;
    F[i] = { p: p.clone(), v: new THREE.Vector3(Math.cos(a) * sp, 0.5 + Math.random() * 0.8, Math.sin(a) * sp),
      r: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6), rv: new THREE.Vector3((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30),
      sz: new THREE.Vector3((1.5 + Math.random() * 2.5) * S, (0.4 + Math.random() * 0.5) * S, (1.2 + Math.random() * 2) * S), ground, rest: false };
    flakes.count = Math.max(flakes.count, i + 1);
  }
  function flakeStep(dt) {
    let any = false;
    for (let i = 0; i < flakes.count; i++) {
      const k = F[i]; if (!k) continue;
      if (!k.rest) {
        k.v.y -= 9.8 * dt * 0.55; k.p.addScaledVector(k.v, dt); k.r.addScaledVector(k.rv, dt);
        if (k.p.y < k.ground) { k.p.y = k.ground; k.v.multiplyScalar(0.3); k.v.y = Math.abs(k.v.y) * 0.3; k.rv.multiplyScalar(0.4); if (k.v.length() < 0.05) { k.rest = true; k.r.x = 0; k.r.z = 0; } }
        any = true;
      }
      fq.setFromEuler(fe.set(k.r.x, k.r.y, k.r.z));
      fm4.compose(k.p, fq, k.sz); flakes.setMatrixAt(i, fm4);
    }
    if (any || flakes.count) flakes.instanceMatrix.needsUpdate = true;
  }
  function clearFlakes() { flakes.count = 0; F.length = 0; flakeIdx = 0; }

  function startChipping() {
    G.phase = 'curuf';
    const from = P.chipFrom || 0;
    P.chipRange = [from, P.beadMesh.count];
    P.chipFrom = P.beadMesh.count;
    P.swing = 0;
    if (maskDown) { maskDown = false; updateMask(); }
    const total = P.chipRange[1] - P.chipRange[0];
    if (total <= 0) return afterChipping();
    bigText('CÜRUFU KIR!', 'sari', coarse ? 'Dikişin üstüne dokunarak çekiçle vur' : 'Dikişin üstüne tıklayarak çekiçle vur', 1300);
    P.chipCenter = P.beadLocal[Math.floor((P.chipRange[0] + P.chipRange[1]) / 2)].clone().applyMatrix4(P.grp.matrixWorld);
    hint('Çekiçle <b>dikişe vur</b>, cüruf kabuğunu kır. (Maske kalktı, gözlük takılı.)');
  }

  function chipAt(clientX, clientY) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    P.grp.updateMatrixWorld(true);
    // nearest slag-covered bead to the ray
    let best = -1, bestD = Infinity;
    const wp = new THREE.Vector3();
    for (let i = P.chipRange[0]; i < P.chipRange[1]; i++) {
      wp.copy(P.beadLocal[i]).applyMatrix4(P.grp.matrixWorld);
      const d = ray.ray.distanceToPoint(wp) / S;
      if (d < bestD) { bestD = d; best = i; }
    }
    const reach = coarse ? 45 : 30; // mm
    if (best < 0 || bestD > reach) { sfx.click(); return; }
    const center = new THREE.Vector3().copy(P.beadLocal[best]);
    let n = 0;
    for (let i = P.chipRange[0]; i < P.chipRange[1]; i++) {
      if (P.beadClean[i]) continue;
      if (P.beadLocal[i].distanceTo(center) / S <= 13) { P.beadClean[i] = true; P.slagShell.setMatrixAt(i, ZERO); n++; }
    }
    P.slagShell.instanceMatrix.needsUpdate = true;
    const hitW = center.clone().applyMatrix4(P.grp.matrixWorld);
    hammer.visible = true; hammer.position.copy(hitW).sub(HAM_OFF.clone().applyEuler(HAM_YAW)); P.swing = 0.22; P.chipCenter = hitW.clone();
    camShake = 0.12;
    sfx.cip();
    const ground = (P.groundY ?? hitW.y) + 0.004;
    for (let i = 0; i < (n ? 2 + Math.ceil(n * 0.6) : 1); i++) spawnFlake(hitW.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.08, 0.02, (Math.random() - 0.5) * 0.05)), ground);
    for (let i = 0; i < 5; i++) emitSpark(hitW, 0.4);
    let clean = 0;
    for (let i = P.chipRange[0]; i < P.chipRange[1]; i++) if (P.beadClean[i]) clean++;
    if (clean / (P.chipRange[1] - P.chipRange[0]) >= 0.85) {
      for (let i = P.chipRange[0]; i < P.chipRange[1]; i++) { if (!P.beadClean[i] && i % 4 === 0) { const lw = P.beadLocal[i].clone().applyMatrix4(P.grp.matrixWorld); spawnFlake(lw, (P.groundY ?? lw.y) + 0.004); } P.beadClean[i] = true; P.slagShell.setMatrixAt(i, ZERO); }
      P.slagShell.instanceMatrix.needsUpdate = true;
      P.chipDoneT = 0.5;
      bigText('TEMİZ!', 'iyi', '', 600);
    }
  }

  function chipStep(dt) {
    // swing: raised → strike (fast) → recoil
    if (P.swing > 0) {
      P.swing -= dt;
      const k = 1 - Math.max(0, P.swing / 0.22); // 0..1
      const a = k < 0.45 ? THREE.MathUtils.lerp(-0.6, 0, k / 0.45) : Math.sin((k - 0.45) / 0.55 * Math.PI) * -0.3;
      hammer.rotation.set(0, -0.6, a);
    } else hammer.rotation.set(0, -0.6, -0.6);
    if (P.chipDoneT != null) {
      P.chipDoneT -= dt;
      if (P.chipDoneT <= 0) { P.chipDoneT = null; afterChipping(); }
    }
  }

  function afterChipping() {
    hammer.visible = false; hint(null); P.chipCenter = null;
    if (P.seamIdx < P.seams.length) {
      bigText('DİKİŞ TAMAM', 'sari', 'Parça çevriliyor…', 900);
      G.phase = 'bekle';
      setTimeout(() => { if (G.phase !== 'bitti') beginSeam(); }, 600);
    } else runTest();
  }

  let ended = false;
  function endGame() {
    if (ended) return; ended = true;
    G.phase = 'bitti';
    if (W) arcOff();
    setupEl?.remove();
    hint(null);
    bigText('SÜRE DOLDU!', 'sari', '', 1500);
    sfx.bitis();
    const avg = G.qualities.length ? G.qualities.reduce((a, b) => a + b, 0) / G.qualities.length : 0;
    const stats = { parca: G.parts, kopan: G.broken, isgIhlal: G.isg, ortKalite: Math.round(avg), maxKombo: G.maxCombo, ayarYanlis: G.setupWrong };
    const dersler = Object.entries(G.defects).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([f]) => KUSURLAR[f]?.ders).filter(Boolean);
    if (!dersler.length) dersler.push('Temiz iş! Ark boyunu sabit, hızını düzenli tuttun. Gerçek atölyede de sır bu.');
    setTimeout(() => {
      cleanupInput();
      onFinish({
        gameId: config.id, score: G.score, stats,
        ozet: [['Parça', G.parts], ['Ort. kalite', '%' + Math.round(avg)], ['Kopan', G.broken], ['İSG ihlali', G.isg], ['En iyi kombo', '×' + G.maxCombo], ['Ayar hatası', G.setupWrong]],
        dersler,
      });
    }, 1600);
  }

  function resize(w, hgt) {
    camera.aspect = w / hgt;
    const portrait = w < hgt;
    camera.fov = portrait ? 62 : 50;
    // keep the whole work piece (≈2.7 units wide incl. markers) in frame on narrow screens
    const hHalf = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
    const dist = Math.max(2.6, 1.35 / Math.tan(hHalf));
    camBase.pos.set(0, dist * 0.72, dist * 0.69);
    camera.updateProjectionMatrix();
  }

  function dispose() {
    oxyModal?.close?.(); oxyStyle?.remove();
    cleanupInput();
    arcSound.stop();
    hud.remove(); maskFilter.remove(); maskFrame.remove(); flash.remove(); renderer.toneMappingExposure = 1; setupEl?.remove(); introCard?.remove();
    document.querySelectorAll('.bulent').forEach(b => b.remove());
    document.body.classList.remove('dokunmatik');
    disposeTree(scene);
  }

  // test hook (only with ?debug in the URL): screen positions of the active seam
  if (location.search.includes('debug')) {
    window.__kaynak = {
      G, phase: () => G.phase,
      seamScreen() {
        if (!W) return null;
        const r = renderer.domElement.getBoundingClientRect();
        return W.wpts.map(p => { const v = p.clone().project(camera); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; });
      },
      arc: () => W ? W.arc : null,
      w: () => W ? { s: W.s, L: W.L } : null,
      ampOk: () => P ? P.ampOptions.findIndex(a => a >= P.ed.aralik[0] && a <= P.ed.aralik[1]) : -1,
      angOk: () => P ? P.angleOptions.indexOf(P.def.aci) : -1,
      slagScreen() {
        if (!P || G.phase !== 'curuf') return [];
        const r = renderer.domElement.getBoundingClientRect(); const out = [];
        for (let i = P.chipRange[0]; i < P.chipRange[1]; i++) if (!P.beadClean[i]) { const v = P.beadLocal[i].clone().applyMatrix4(P.grp.matrixWorld).project(camera); out.push({ x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }); }
        return out;
      },
    };
  }

  return { scene, camera, update, resize, dispose };
}

// ------------------------------------------------------------------ helpers
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
function shuffleArr(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// one value inside the manufacturer range (not always the middle), one clearly too low, one clearly too high
function ampChoices([lo, hi]) {
  const r5 = v => Math.round(v / 5) * 5;
  const good = r5(lo + 10 + Math.random() * (hi - lo - 20));
  const low = Math.max(30, r5(lo - 15 - Math.random() * 20));
  const high = r5(hi + 15 + Math.random() * 35);
  return shuffleArr([low, good, high]);
}
const CLEAN = new THREE.Color(0.68, 0.72, 0.78);
function P0len(def) { return def.boy ? def.boy + Math.round((Math.random() - 0.5) * 40 / 10) * 10 : 0; } // ±20 mm variety
function dTxt(d) { return (d % 1 ? String(d) : d.toFixed(1)).replace(".", ","); }
function easeOut(k) { return 1 - Math.pow(1 - k, 3); }
function easeIn(k) { return k * k * k; }

function polyLength(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += pts[i].distanceTo(pts[i - 1]); return L; }
function samplePoly(pts, outs, f) {
  const total = polyLength(pts);
  let target = f * total, i = 0;
  while (i < pts.length - 2 && target > pts[i + 1].distanceTo(pts[i])) { target -= pts[i + 1].distanceTo(pts[i]); i++; }
  const seg = pts[i + 1].distanceTo(pts[i]);
  const t = Math.min(1, target / Math.max(1e-6, seg));
  return {
    p: pts[i].clone().lerp(pts[i + 1], t),
    tan: new THREE.Vector3().subVectors(pts[i + 1], pts[i]).normalize(),
    out: outs[i].clone().lerp(outs[i + 1], t).normalize(),
  };
}

function disposeTree(root) {
  root.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.map?.dispose?.(); m.dispose(); });
  });
}

// ------------------------------------------------------------------ Photorealistic Industrial Welding Booth
function buildBooth(scene) {
  const conc = getPBR('concrete', 7, 7);
  const hot = getPBR('hotSteel', 3.2, 2.0);
  const corr = getPBR('corrugated', 5, 2);
  const darkIron = new THREE.MeshStandardMaterial({ color: 0x282d35, metalness: 0.75, roughness: 0.42 });

  // Industrial troweled concrete floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 32),
    new THREE.MeshStandardMaterial({ color: 0x7b7d7c, map: conc.map, bumpMap: conc.bumpMap, bumpScale: 0.02, roughnessMap: conc.roughnessMap, roughness: 0.88 })
  );
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.92; floor.receiveShadow = true; scene.add(floor);

  // Heavy slotted cast-iron welding table — matte charcoal-slate so bright steel workpieces stand out cleanly!
  const top = new THREE.Mesh(
    roundedBoxGeo(4.3, 0.13, 2.46, 0.018),
    new THREE.MeshStandardMaterial({ color: 0x3b424c, map: hot.map, bumpMap: hot.bumpMap, bumpScale: 0.014, roughnessMap: hot.roughnessMap, metalness: 0.28, roughness: 0.78 })
  );
  top.position.set(0, -0.065, -0.1); top.castShadow = true; top.receiveShadow = true; scene.add(top);

  const slotMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.8, metalness: 0.4 });
  for (let i = -3; i <= 3; i++) {
    if (Math.abs(i * 0.55) < 1.1) continue;
    const sl = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.008, 2.2), slotMat);
    sl.position.set(i * 0.55, 0.001, -0.1); scene.add(sl);
  }
  // Welded structural tubular legs + cross-bracing
  for (const [x, z] of [[-1.95, 0.96], [1.95, 0.96], [-1.95, -1.16], [1.95, -1.16]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.85, 0.11), darkIron);
    leg.position.set(x, -0.52, z); leg.castShadow = true; scene.add(leg);
  }
  const brace = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.06, 0.06), darkIron);
  brace.position.set(0, -0.72, 0.96); scene.add(brace);

  // Corrugated steel booth back wall + structural I-beam columns
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(15, 6.5),
    new THREE.MeshStandardMaterial({ color: 0x6d7785, map: corr.map, bumpMap: corr.bumpMap, bumpScale: 0.035, roughnessMap: corr.roughnessMap, metalness: 0.25, roughness: 0.65 })
  );
  wall.position.set(0, 2.1, -2.6); wall.receiveShadow = true; scene.add(wall);
  for (let i = -3; i <= 3; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 6.5, 0.1), darkIron);
    p.position.set(i * 1.9, 2.1, -2.55); p.castShadow = true; scene.add(p);
  }
  // Safety yellow wall wainscot stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(14, 0.14, 0.02), new THREE.MeshStandardMaterial({ color: 0xe3a51e, roughness: 0.45 }));
  stripe.position.set(0, 0.65, -2.58); scene.add(stripe);

  // Translucent red-amber PVC welding safety curtains with ripples & top steel rails
  const curtainMat = new THREE.MeshPhysicalMaterial({ color: 0xc83818, transparent: true, opacity: 0.72, side: THREE.DoubleSide, roughness: 0.22, clearcoat: 0.6 });
  for (const x of [-3.4, 3.4]) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.1, 16, 1), curtainMat);
    const pa = c.geometry.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 9.5) * 0.055);
    c.geometry.computeVertexNormals();
    c.position.set(x, 0.72, -1.2); c.rotation.y = x < 0 ? 1.18 : -1.18; scene.add(c);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.7, 10), new THREE.MeshStandardMaterial({ color: 0xadb4be, metalness: 0.85, roughness: 0.25 }));
    bar.rotation.z = Math.PI / 2; bar.position.set(x, 2.28, -1.2); bar.rotation.y = x < 0 ? 1.18 : -1.18; scene.add(bar);
  }

  // Tool pegboard with chipping hammer, wire brush & F-clamps
  const board = new THREE.Mesh(roundedBoxGeo(2.3, 1.15, 0.04, 0.01), new THREE.MeshStandardMaterial({ color: 0x353a42, metalness: 0.4, roughness: 0.55 }));
  board.position.set(-0.4, 1.38, -2.5); board.receiveShadow = true; scene.add(board);
  const hammer = new THREE.Group();
  hammer.add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.48, 12), new THREE.MeshStandardMaterial({ color: 0x9e6a32, roughness: 0.7 })));
  const hd = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.048, 0.045), darkIron); hd.position.y = 0.24; hammer.add(hd);
  hammer.position.set(-1.1, 1.32, -2.44); hammer.rotation.z = 0.18; scene.add(hammer);
  const brush = new THREE.Mesh(roundedBoxGeo(0.075, 0.36, 0.045, 0.008), new THREE.MeshStandardMaterial({ color: 0x7a502c, roughness: 0.75 }));
  brush.position.set(-0.7, 1.32, -2.44); scene.add(brush);
  for (let i = 0; i < 3; i++) {
    const cl = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 8, 16, Math.PI * 1.35), new THREE.MeshStandardMaterial({ color: 0x2668c8, metalness: 0.5, roughness: 0.35 }));
    cl.position.set(-0.1 + i * 0.3, 1.46, -2.44); scene.add(cl);
  }

  // Articulated overhead fume extraction hood + curved flexible suction duct (TubeGeometry)
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.32, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xe6ad20, metalness: 0.35, roughness: 0.35, side: THREE.DoubleSide }));
  hood.position.set(-1.42, 1.88, -0.58); hood.rotation.z = 0.38; hood.castShadow = true; scene.add(hood);
  const flexDuct = new THREE.Mesh(
    pipeGeo([[-1.52, 2.02, -0.62], [-1.85, 2.55, -0.95], [-2.25, 2.85, -1.65], [-2.35, 2.95, -2.52]], 0.095, 26, 16),
    new THREE.MeshStandardMaterial({ color: 0x2b2f36, map: corr.map, bumpMap: corr.bumpMap, bumpScale: 0.04, roughness: 0.65 })
  );
  flexDuct.castShadow = true; scene.add(flexDuct);

  // Electrode box + heavy brass ground clamp + curved black rubber ground lead
  const ebox = new THREE.Mesh(roundedBoxGeo(0.56, 0.085, 0.165, 0.01), new THREE.MeshStandardMaterial({ color: 0x1a5fa8, roughness: 0.42 }));
  ebox.position.set(-1.55, 0.042, 0.55); ebox.rotation.y = 0.16; ebox.castShadow = true; scene.add(ebox);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.13), new THREE.MeshBasicMaterial({ map: textTexture('E6013 · RUTİL', { w: 512, h: 128, bg: '#f8fafc', fg: '#164d8c', size: 58, stroke: null }) }));
  label.rotation.x = -Math.PI / 2; label.position.set(-1.55, 0.086, 0.55); label.rotation.z = -0.16; scene.add(label);

  const clamp = new THREE.Mesh(roundedBoxGeo(0.16, 0.068, 0.095, 0.01), new THREE.MeshStandardMaterial({ color: 0xc89a38, metalness: 0.85, roughness: 0.28 }));
  clamp.position.set(1.88, 0.034, 0.72); clamp.castShadow = true; scene.add(clamp);
  const gCable = new THREE.Mesh(
    pipeGeo([[1.96, 0.032, 0.72], [2.25, 0.025, 0.65], [2.32, -0.25, 0.3], [1.78, 0.08, -0.58]], 0.018, 24, 10),
    new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.72 })
  );
  scene.add(gCable);

  // High-bay industrial LED lamp fixture overhead
  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.42, 0.22, 22, 1, true), darkIron);
  lampShade.material.side = THREE.DoubleSide; lampShade.position.set(0.35, 3.25, -0.55); scene.add(lampShade);
  const lampDiff = new THREE.Mesh(new THREE.CircleGeometry(0.36, 20), new THREE.MeshBasicMaterial({ color: 0xfff7e6 }));
  lampDiff.rotation.x = Math.PI / 2; lampDiff.position.set(0.35, 3.16, -0.55); scene.add(lampDiff);
}

function buildMachine(scene) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    roundedBoxGeo(0.64, 0.44, 0.36, 0.025),
    new THREE.MeshStandardMaterial({ color: 0xd9421c, metalness: 0.32, roughness: 0.34 })
  );
  body.castShadow = true; body.receiveShadow = true; g.add(body);
  // Front recessed dark bezel panel
  const bezel = new THREE.Mesh(roundedBoxGeo(0.56, 0.34, 0.02, 0.01), new THREE.MeshStandardMaterial({ color: 0x1c1f26, roughness: 0.45, metalness: 0.3 }));
  bezel.position.set(0, 0, 0.175); g.add(bezel);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 8, 18, Math.PI), new THREE.MeshStandardMaterial({ color: 0x20232a, metalness: 0.6, roughness: 0.4 }));
  handle.position.y = 0.22; g.add(handle);
  // Dinse cable connectors on bottom front
  for (const [cx, col] of [[-0.16, 0xc92c24], [0.02, 0x181b20]]) {
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.03, 14), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 }));
    sock.rotation.x = Math.PI / 2; sock.position.set(cx, -0.11, 0.185); g.add(sock);
  }
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.155), new THREE.MeshBasicMaterial({ map: tex }));
  screen.position.set(-0.08, 0.055, 0.188); g.add(screen);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.042, 20), new THREE.MeshStandardMaterial({ color: 0x2a2e36, metalness: 0.55, roughness: 0.35 }));
  knob.rotation.x = Math.PI / 2; knob.position.set(0.19, 0.055, 0.195); g.add(knob);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshBasicMaterial({ color: 0x33ff66 }));
  led.position.set(0.19, -0.11, 0.188); g.add(led);
  g.position.set(1.56, 0.22, -0.76); g.rotation.y = -0.36;
  scene.add(g);
  let amps = null, blink = 0;
  function draw(on) {
    const c = cv.getContext('2d');
    c.fillStyle = '#08140c'; c.fillRect(0, 0, 256, 128);
    c.strokeStyle = 'rgba(110,255,150,0.2)'; c.lineWidth = 4; c.strokeRect(4, 4, 248, 120);
    c.fillStyle = on ? '#96ffb8' : '#40e674';
    c.font = '900 76px ui-monospace, Consolas, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(amps == null ? '---' : `${amps}A`, 128, 66);
    tex.needsUpdate = true;
  }
  draw(false);
  return {
    setAmps(a) { amps = a; draw(false); knob.rotation.z = -a / 60; },
    update(dt, on) { blink += dt; led.material.color.set(on && Math.sin(blink * 30) > 0 ? 0xffee55 : 0x33ff66); },
  };
}
