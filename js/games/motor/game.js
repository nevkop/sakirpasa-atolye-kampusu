// Motorlu Araçlar Teknolojisi · Arıza Avı — Interactive 3D Car Mechanic FPS Simulation.
// Same tactile House-Flipper / Tesisat hybrid FPS interaction: walk freely around the garage
// and under the hydraulic lift, inspect with Multimeter/OBD-II, diagnose, and repair in 3D!
import * as THREE from 'three';
import { h, fmt, BULENT_SVG } from '../../core/ui.js';
import { unlockAudio, sfx, sfx2, LoopNoise, EngineSound } from '../../core/audio.js';
import { getEnv } from '../../core/pbr.js';
import { GOREVLER, ALETLER, gorevSirasi, shuffle } from './gorevler.js';
import { buildScene, VIEWS } from './sahne.js';
import { createProps } from './aletler3d.js';
import { MOTOR_CSS, MOTOR_IKONLAR } from './stil.js';
import { CIHAZ_CSS, HOW_IT_WORKS, openObdScanner, openMultimeter, openSparkPlugBench } from './cihazlar.js';

const val = (x, v) => (typeof x === 'function' ? x(v) : x);
const ARM = 0.35;
const PRESS = 0.45;
const EYE_Y = 1.58;
const WALK_SPEED = 2.75;

const TIKLA_AD = {
  liftKaldir: 'Lifti kaldır', liftIndir: 'Lifti indir', marsTest: 'Marşa bas, test et',
  kontakKapat: 'Kontağı kapat', bobinSok: 'Ateşleme bobinini çek', bobinTak: 'Bobini yerine tak',
  obdSil: 'OBD-II arıza kodunu sil', havaAc: 'Filtre kutusunu aç', havaKapat: 'Filtre kapağını kapat',
  balataTak: 'Yeni balatayı tak', sigortaSok: 'Yanık sigortayı çıkar', sigortaTak: 'Yeni sigortayı tak',
  mafSok: 'MAF sensörünü sök', mafTak: 'MAF sensörünü tak',
};
const TUT_AD = { yag: 'Motor yağı doluyor', antifriz: 'Antifrizli soğutma suyu doluyor' };
const RING = '<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" class="iz"/><circle cx="22" cy="22" r="18" class="dolu" pathLength="100" stroke-dasharray="0 100"/></svg>';

export function createGame({ renderer, env, profile, config, mode = 'egitim', onExit, onFinish }) {
  const isPractice = mode === 'egitim';
  const scene = new THREE.Scene();
  scene.environment = getEnv(renderer, 'workshop');
  scene.environmentIntensity = 0.85;

  const camera = new THREE.PerspectiveCamera(62, 1, 0.02, 100);
  scene.add(camera);

  // ---- Crisp Automotive Workshop Lighting Rig
  scene.add(new THREE.HemisphereLight(0xf0f6ff, 0x454d58, 0.95));
  const sun = new THREE.DirectionalLight(0xfff5e4, 2.2);
  sun.position.set(2.5, 7.2, 11.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.5, far: 30 });
  sun.shadow.bias = -0.00045; sun.shadow.normalBias = 0.02;
  scene.add(sun);
  const shopL1 = new THREE.PointLight(0xf2f7ff, 2.1, 16, 1.2); shopL1.position.set(-2.2, 4.2, 1.8); scene.add(shopL1);
  const shopL2 = new THREE.PointLight(0xfff3de, 1.9, 16, 1.2); shopL2.position.set(3.2, 4.2, 1.4); scene.add(shopL2);

  const styleEl = document.createElement('style'); styleEl.id = 'motor-css'; styleEl.textContent = MOTOR_CSS + '\n' + CIHAZ_CSS; document.head.append(styleEl);
  document.body.classList.add('servis');
  const coarse = matchMedia('(pointer: coarse)').matches;
  document.body.classList.toggle('dokunmatik', coarse);

  const D = buildScene(scene, renderer);
  const P = createProps(scene, camera);
  const goggles = h('div', { class: 'gozluk-cerceve' });
  const HS = D.HS;

  // ------------------------------------------------------------ First-Person & Focus Camera Rig
  const V = (a) => new THREE.Vector3(...a);
  const player = {
    pos: new THREE.Vector3(-2.95, EYE_Y, 3.15),
    yaw: -0.45,
    pitch: -0.12,
    glideTo: null,
  };
  let activeModal = null;
  let insightCard = null;
  let camMode = { type: 'free', view: 'garaj', ids: [] };
  const focusCam = { pos: player.pos.clone(), look: new THREE.Vector3(0, 1.0, 1.0), targetPos: player.pos.clone(), targetLook: new THREE.Vector3(0, 1.0, 1.0) };
  let isLocked = false;

  function unlockPointer() {
    if (document.pointerLockElement === renderer.domElement) try { document.exitPointerLock(); } catch {}
  }
  function lockPointer() {
    if (coarse || activeModal || camMode.type !== 'free' || cardEl || G.phase === 'intro' || G.phase === 'bitti') return;
    try { Promise.resolve(renderer.domElement.requestPointerLock?.()).catch(() => {}); } catch {}
  }

  function yawPitchToward(from, to) {
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
    const horiz = Math.max(1e-4, Math.hypot(dx, dz));
    return { yaw: Math.atan2(-dx, -dz), pitch: THREE.MathUtils.clamp(Math.atan2(dy, horiz), -1.18, 1.18) };
  }
  function shortestAngle(a, b) {
    let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function walkToArea(view, ids = []) {
    if (camMode.type === 'focus') {
      release(true);
      if (S) { S.focus = null; S.gesture = false; }
      prompt(null); gauge('', false); P.hide(); backBtn.style.display = 'none';
      if (S?.ids) D.setHighlight(S.ids);
    }
    camMode = { type: 'free', view, ids };
    P.setViewmodelVisible(true);
    const v = VIEWS[view] || VIEWS.motor;
    const dest = V(v.pos); dest.y = EYE_Y;
    const look = V(v.look);
    if (ids.length) {
      const c = new THREE.Vector3(); ids.forEach(f => c.add(D.focusPoint(f))); c.multiplyScalar(1 / ids.length);
      look.lerp(c, 0.58);
    }
    D.collide(dest);
    player.glideTo = { pos: dest, lookAt: look };
    refreshStations(view);
  }

  function focusDir(id) {
    const hs = HS[id];
    if (hs.cam) return V(hs.cam).normalize();
    return V(VIEWS[hs.gorus].pos).sub(D.focusPoint(id)).normalize();
  }

  function flyFocus(id) {
    unlockPointer();
    camMode = { type: 'focus', id };
    player.glideTo = null;
    P.setViewmodelVisible(false);
    const c = D.focusPoint(id);
    if (HS[id].lookOffset) c.add(HS[id].lookOffset);
    const d = (HS[id].dist || 0.36) * (camera.aspect < 1 ? 1.35 : 1);
    focusCam.pos.copy(camera.position);
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    focusCam.look.copy(camera.position).add(fwd);
    focusCam.targetLook.copy(c);
    focusCam.targetPos.copy(c).addScaledVector(focusDir(id), d);
  }

  function exitFocusToFree() {
    if (camMode.type !== 'focus') return;
    const id = camMode.id, view = HS[id]?.gorus || 'motor';
    const v = VIEWS[view] || VIEWS.motor;
    const stand = V(v.pos); stand.y = EYE_Y; D.collide(stand);
    player.pos.copy(stand);
    const yp = yawPitchToward(player.pos, D.focusPoint(id));
    player.yaw = yp.yaw; player.pitch = yp.pitch; player.glideTo = null;
    camMode = { type: 'free', view, ids: S?.ids || [] };
    P.setViewmodelVisible(true);
    refreshStations(view);
  }

  function reaim() {
    if (camMode.type === 'focus') {
      const id = camMode.id, c = D.focusPoint(id);
      if (HS[id].lookOffset) c.add(HS[id].lookOffset);
      const d = (HS[id].dist || 0.36) * (camera.aspect < 1 ? 1.35 : 1);
      focusCam.targetLook.copy(c); focusCam.targetPos.copy(c).addScaledVector(focusDir(id), d);
    }
  }

  // ------------------------------------------------------------ HUD
  const hud = h('div', { class: 'hud servis-hud' });
  const timeEl = h('div', { class: 'hud-kutu sure' }, isPractice ? '∞' : config.sure);
  const scoreEl = h('div', { class: 'p' }, '0');
  const comboEl = h('div', { class: 'kombo' }, isPractice ? 'ÖĞRENME' : '');
  const jobEl = h('div', { class: 'hud-kutu parca-ad' }, '');
  const finishPracticeBtn = h('button', { class: 'cikis', style: { display: 'none', position: 'static', marginTop: '0', background: 'rgba(63,216,134,.22)', borderColor: '#3fd886', color: '#a8f8cc' }, onclick: () => endGame() }, '✓ Bitir');
  const exitBtn = h('button', { class: 'cikis', style: { position: 'static', marginTop: '0' }, onclick: () => { cleanupInput(); onExit(); } }, '✕ Çık');
  hud.append(h('div', { class: 'ust' }, h('div', {}, timeEl, h('div', { style: { display: 'flex', gap: '5px', marginTop: '5px' } }, exitBtn, finishPracticeBtn)), jobEl, h('div', { class: 'hud-kutu puan-k' }, scoreEl, comboEl)));

  // One-Tap Station Camera Switcher (effortless on mobile phones, zero lift-column sticking!)
  const STATIONS = [
    ['garaj', '🚗 Garaj'],
    ['motor', '🔧 Motor'],
    ['aku', '🔋 Akü'],
    ['kabin', '🪑 Kabin'],
    ['lift', '⬆️ Lift'],
    ['teker', '🛞 Teker'],
  ];
  const stationBtns = {};
  const stationBar = h('div', { class: 'istasyon-bar', style: { display: 'none' } },
    STATIONS.map(([k, lbl]) => {
      const b = h('button', { onclick: () => { sfx.click(); walkToArea(k); } }, lbl);
      stationBtns[k] = b; return b;
    }));
  function refreshStations(activeKey) {
    const k = activeKey === 'buji' || activeKey === 'kayis' || activeKey === 'hava' || activeKey === 'sigorta' || activeKey === 'su' || activeKey === 'hortum' || activeKey === 'termostat' || activeKey === 'maf'
      ? 'motor' : (activeKey === 'fren' || activeKey === 'karter' ? 'teker' : activeKey);
    for (const key in stationBtns) stationBtns[key].classList.toggle('aktif', key === k);
  }

  const hintEl = h('div', { class: 'ipucu-serit', style: { display: 'none' } });
  const chipsEl = h('div', { class: 'incele-cipler' });
  const infoEl = h('div', { class: 'bilgi-balon', style: { display: 'none' } });
  const centerEl = h('div', { class: 'mesaj-orta' });
  const reportEl = h('div', { class: 'rapor' });

  const reticleLabel = h('div', { class: 'hf-etiket' });
  const reticleEl = h('div', { class: 'hf-reticle' }, h('div', { class: 'hf-dot' }), reticleLabel);

  const goBtn = h('button', { class: 'fps-btn', onclick: () => goToCurrentJob() }, '🧭 ', h('b', {}, '[G]'), ' Hedefe Git');
  const obdQuickBtn = h('button', { class: 'fps-btn', style: { display: 'none', borderColor: '#3fb6e8', color: '#8ee6ff' }, onclick: () => interactPart('m-obd') }, '🔌 OBD-II Bağla');
  const fpsLockBtn = h('button', { class: 'fps-btn', onclick: () => lockPointer() }, '🎯 Serbest Bakış (FPS)');
  const fpsBar = h('div', { class: 'fps-bar' }, obdQuickBtn, goBtn, coarse ? null : fpsLockBtn);
  const fpsTip = h('div', { class: 'fps-ipucu', html: '<kbd>WASD</kbd> Yürü · <kbd>Üst İstasyonlar</kbd> Hızlı Geç · <kbd>E / Tık</kbd> Etkileş · <kbd>1-7</kbd> Alet · <kbd>T</kbd> Teşhis' });

  const joyKnob = h('div', { class: 'joy-top' });
  const joyEl = h('div', { class: 'joy-alan', style: { display: 'none' } }, joyKnob);

  const gaugeVal = h('b', {}, '–');
  const gaugeStrip = h('div', { class: 'serit' });
  const gaugeNeedle = h('div', { class: 'ibre', style: { left: '0%' } });
  gaugeStrip.append(gaugeNeedle);
  const gaugeTitle = h('span', {}, '');
  const gaugeEl = h('div', { class: 'olcer servis-olcer', style: { display: 'none' } }, h('div', { class: 'baslik' }, gaugeTitle, gaugeVal), gaugeStrip);
  const actEl = h('div', { class: 'eylem', style: { display: 'none' } });
  const backBtn = h('button', { class: 'geri-btn', style: { display: 'none' }, onclick: () => unfocus() }, '‹ Geri (ESC)');
  const beltEl = h('div', { class: 'alet-kemeri' });
  const toolBtns = {};
  ALETLER.forEach((a, idx) => {
    const b = h('button', { class: 'alet', title: `${a.ad} [${idx + 1}]`, onclick: () => pickTool(a.id) },
      h('span', { class: 'no' }, String(idx + 1)),
      h('span', { class: 'ikon', html: MOTOR_IKONLAR[a.id] || '' }),
      h('span', { class: 'ad' }, a.ad));
    toolBtns[a.id] = b; beltEl.append(b);
  });
  const diagBtn = h('button', { class: 'teshis-btn', style: { display: 'none' }, onclick: () => openDiagnosis() }, 'Teşhis koy [T]');
  hud.append(stationBar, hintEl, chipsEl, infoEl, centerEl, reportEl, gaugeEl, actEl, backBtn, diagBtn, fpsBar, fpsTip, beltEl);
  const flash = h('div', { class: 'flas' });
  document.body.append(flash, goggles, reticleEl, joyEl, hud);
  let cardEl = null;

  function hint(html) { if (!html) { hintEl.style.display = 'none'; return; } hintEl.style.display = ''; hintEl.innerHTML = html; }
  let centerTimer = 0;
  function bigText(text, cls = '', sub = '', ms = 1200) {
    centerEl.innerHTML = '';
    centerEl.append(h('div', { class: 'servis-banner ' + cls }, text));
    if (sub) centerEl.append(h('div', {}, h('div', { class: 'servis-banner-alt', html: sub })));
    centerTimer = ms / 1000;
  }
  let infoTimer = 0;
  function info(html, ms = 2500) { infoEl.style.display = ''; infoEl.innerHTML = html; infoTimer = ms / 1000; }
  function gauge(title, show = true, zone = null) {
    gaugeEl.style.display = show ? '' : 'none';
    gaugeTitle.textContent = title;
    if (zone) {
      const [a, b, c] = zone;
      gaugeStrip.style.background = `linear-gradient(90deg, #ffb423 0%, #ffb423 ${a}%, #4ade80 ${a}%, #4ade80 ${b}%, #ffb423 ${b}%, #ffb423 ${c}%, #ff5a5a ${c}%, #ff5a5a 100%)`;
    }
  }
  function setGauge(k, txt) { gaugeNeedle.style.left = `${Math.max(0, Math.min(1, k)) * 100}%`; gaugeVal.innerHTML = txt; }
  let ringEl = null;
  function prompt(kind, label = '') {
    if (!kind) { actEl.style.display = 'none'; ringEl = null; return; }
    actEl.style.display = ''; actEl.className = 'eylem ' + kind;
    const icon = kind === 'tut' ? RING : kind === 'sol' ? '<span class="ok">‹‹‹</span>' : kind === 'sag' ? '<span class="ok">›››</span>' : '<span class="ok">‹ ›</span>';
    const verb = kind === 'tut' ? 'Basılı tut' : kind === 'sol' ? 'Sola kaydır' : kind === 'sag' ? 'Sağa kaydır' : 'Sağa sola kaydır';
    actEl.innerHTML = `<div class="ikon">${icon}</div><div class="yazi"><b>${verb}</b><small>${label}</small></div>`;
    ringEl = actEl.querySelector('.dolu');
  }
  function ring(k) { ringEl?.setAttribute('stroke-dasharray', `${Math.round(Math.max(0, Math.min(1, k)) * 100)} 100`); }

  // ------------------------------------------------------------ Game State
  let recent = []; try { recent = JSON.parse(localStorage.getItem('motor_son') || '[]'); } catch {}
  const seq = gorevSirasi(40, recent);
  { const f = new URLSearchParams(location.search).get('gorev'); const g = f && GOREVLER.find(x => x.id === f); if (g) seq.unshift(g); }
  try { localStorage.setItem('motor_son', JSON.stringify(seq.slice(0, 4).map(g => g.id))); } catch {}
  let seqIdx = 0;
  const G = { phase: 'intro', time: config.sure, score: 0, combo: 1, maxCombo: 1, jobs: 0, failed: 0, isg: 0, wrongDiag: 0, qualities: [], ders: new Set(), elapsed: 0 };
  let J = null, S = null, tool = null, aimedId = null;

  const pourSnd = new LoopNoise({ freq: 650, type: 'bandpass', q: 0.7, gain: 0.28 });
  const engineSnd = new EngineSound();

  function screenOf(id) {
    const r = renderer.domElement.getBoundingClientRect();
    const v = D.focusPoint(id).project(camera);
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height, behind: v.z > 1 };
  }
  const _ray = new THREE.Raycaster(), _ndc = new THREE.Vector2();

  function activePickIds() {
    if (G.phase === 'teshis' && J) return J.inspectIds || [];
    if (G.phase === 'adim' && S && !S.focus && !S.busy) return S.ids || [];
    return [];
  }

  function pickAt(clientX, clientY, ids) {
    if (!ids?.length) return null;
    const r = renderer.domElement.getBoundingClientRect();
    if (clientX == null) _ndc.set(0, 0);
    else _ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    _ray.setFromCamera(_ndc, camera);
    let best = null, bd = Infinity;
    for (const id of ids) {
      const hit = _ray.intersectObjects(D.meshesOf(id), false)[0];
      if (hit && hit.distance < bd && hit.distance < 5.2) { bd = hit.distance; best = id; }
    }
    if (best) return best;
    const px = clientX == null ? r.left + r.width * 0.5 : clientX;
    const py = clientY == null ? r.top + r.height * 0.5 : clientY;
    bd = clientX == null ? 56 : (coarse ? 66 : 46);
    for (const id of ids) {
      const s = screenOf(id);
      if (s.behind || camera.position.distanceTo(D.focusPoint(id)) > 5.4) continue;
      const d = Math.hypot(s.x - px, s.y - py);
      if (d < bd) { bd = d; best = id; }
    }
    return best;
  }
  function turnSign(id) { const ax = HS[id].axis; return ax && ax.dot(focusDir(id)) < 0 ? -1 : 1; }

  function goToCurrentJob() {
    if (!J || camMode.type === 'focus') return;
    if (G.phase === 'teshis') {
      const nextUn = J.inspectIds.find(id => !J.inspected.has(id)) || J.inspectIds[0];
      walkToArea(HS[nextUn].gorus, [nextUn]);
    } else if (G.phase === 'adim' && S) {
      const primary = targets(S.sd);
      walkToArea(S.sd.gorus || HS[primary[0] || S.ids[0]]?.gorus || 'motor', primary.length ? primary.slice(0, 1) : S.ids.slice(0, 1));
    }
  }

  // ------------------------------------------------------------ Jobs
  function startJob() {
    if (G.phase === 'bitti') return;
    const def = seq[seqIdx++ % seq.length];
    const v = def.degisken();
    J = { def, v, step: -1, kalite: 100, isgHit: false, t0: G.elapsed, diagWrong: 0 };
    D.reset(); D.setups[def.id]?.(v);
    tool = null; P.equip(null); refreshBelt(); goggles.classList.remove('acik'); P.hide();
    D.setHighlight([]); gauge('', false); hint(null); prompt(null); backBtn.style.display = 'none';
    chipsEl.innerHTML = ''; diagBtn.style.display = 'none';
    G.phase = 'cagri';
    jobEl.innerHTML = `${def.ad}<small>${def.yer}</small>`;
    sfx2.telefon();
    cardEl?.remove();
    cardEl = h('div', { class: 'ayar-kart alt cagri-kart' }, h('div', { class: 'kart' },
      h('div', { class: 'alt-baslik' }, `Servis kaydı · ${def.yer}`),
      h('h2', {}, def.ad),
      h('p', { class: 'musteri' }, `“${def.musteri}”`)));
    document.body.append(cardEl);
    const first = Object.keys(def.incele(v))[0];
    walkToArea(HS[first].gorus, [first]);
    J.callT = 0;
  }

  function beginInspect() {
    cardEl?.remove(); cardEl = null;
    G.phase = 'teshis';
    const notes = J.def.incele(J.v);
    J.inspected = new Set();
    J.inspectIds = Object.keys(notes);
    chipsEl.innerHTML = '';
    for (const id of J.inspectIds) {
      const c = h('button', { class: 'cip', onclick: () => { walkToArea(HS[id].gorus, [id]); inspect(id); } }, HS[id].ad);
      c.dataset.id = id; chipsEl.append(c);
    }
    D.setHighlight(J.inspectIds);
    diagBtn.style.display = '';
    hint('Aracı <b>incele ve ölç</b>: parlayan parçalara tıkla (veya alttaki parça adını seç). Hazır olunca <b>Teşhis koy [T]</b>.');
  }

  function inspect(id) {
    if (G.phase !== 'teshis' || activeModal) return;
    const notes = J.def.incele(J.v);
    P.triggerUse();
    const markDone = (customText) => {
      J.inspected.add(id);
      chipsEl.querySelector(`[data-id="${id}"]`)?.classList.add('bakildi');
      info(`<b>${HS[id].ad}:</b> ${customText || notes[id]}`, 3200);
    };
    // Real Interactive Handheld OBD-II Scanner!
    if (id === 'm-obd') {
      unlockPointer();
      activeModal = openObdScanner({
        jobId: J.def.id, vars: J.v, mode: 'read',
        onComplete: (res) => { activeModal = null; markDone(res?.text || notes[id]); },
        onClose: () => { activeModal = null; },
      });
      return;
    }
    // Real Interactive Digital Multimeter on Battery or Fuse Box!
    if (id === 'm-aku' || id === 'm-sigorta') {
      unlockPointer();
      activeModal = openMultimeter({
        targetId: id, jobId: J.def.id, vars: J.v,
        onComplete: () => { activeModal = null; markDone(); },
        onClose: () => { activeModal = null; },
      });
      return;
    }
    if (id === 'm-kontak' && J.def.id === 'aku') sfx2.marsBos?.();
    else sfx.click();
    markDone();
  }

  function openDiagnosis() {
    if (G.phase !== 'teshis') return;
    unlockPointer(); sfx.click();
    G.phase = 'teshis-kart';
    const opts = shuffle(J.def.teshis.slice());
    const wrap = h('div', { class: 'secenekler dikey' });
    cardEl?.remove();
    cardEl = h('div', { class: 'ayar-kart alt' }, h('div', { class: 'kart' },
      h('div', { class: 'alt-baslik' }, 'Teşhis'), h('h2', {}, 'Arıza ne?'), wrap));
    for (const o of opts) {
      const b = h('button', { class: 'secenek', onclick: () => {
        if (o.dogru) {
          b.classList.add('dogru'); sfx.dogru(); addScore(150 * J.def.zorluk);
          setTimeout(() => { cardEl?.remove(); cardEl = null; startRepair(); }, 340);
        } else {
          b.classList.add('yanlis'); b.disabled = true; sfx.yanlis();
          G.wrongDiag++; J.diagWrong++; J.kalite -= 20;
          if (!isPractice) G.time -= 6;
          G.combo = 1; addScore(0);
          bigText(isPractice ? 'YANLIŞ TEŞHİS' : '−6 sn', 'kotu', 'Önce OBD-II veya multimetre ile doğru ölçüm yap!', 1100);
        }
      } }, o.t);
      wrap.append(b);
    }
    const back = h('button', { class: 'btn ikincil tam', style: { marginTop: '10px' }, onclick: () => { cardEl?.remove(); cardEl = null; G.phase = 'teshis'; } }, 'İncelemeye dön');
    cardEl.firstChild.append(back);
    document.body.append(cardEl);
  }

  function startRepair() {
    chipsEl.innerHTML = ''; diagBtn.style.display = 'none'; infoEl.style.display = 'none';
    G.phase = 'adim';
    J.step = 0; enterStep();
  }
  function stepDef(i) { return J.def.adimlar[i]; }
  function targets(sd) { const t = sd && val(sd.hedef, J.v); return t == null ? [] : Array.isArray(t) ? t : [t]; }
  const ACTION = ['tikla', 'tut', 'cevir', 'temizle'];

  function enterStep() {
    gauge('', false); prompt(null); P.hide(); backBtn.style.display = 'none';
    if (J.step >= J.def.adimlar.length) return finishJob();
    const sd = stepDef(J.step);
    const here = camMode.type === 'focus' ? camMode.id : null;
    S = { sd, t: 0, focus: null, armT: 0, acc: 0, wrong: 0, thr: 0, tw: 0, dirt: 1, sp: 0, press: 0 };
    let shown = sd, ids = targets(sd);
    if (sd.guvenlik) {
      const nx = stepDef(J.step + 1);
      shown = nx; ids = ids.concat(targets(nx));
    }
    S.ids = ids;
    S.hintHtml = val(shown.ipucu, J.v) || (shown.tip === 'alet' ? 'Bu iş için <b>doğru aleti</b> seç (1–7 veya alt kemer).' : '');
    hint(S.hintHtml);
    beltEl.classList.toggle('vurgu', shown.tip === 'alet');

    if (sd.tip === 'sec') { D.setHighlight([]); openPick(sd); return; }
    if (sd.tip === 'alet' && !sd.guvenlik) { D.setHighlight([]); return; }
    if (here && !sd.guvenlik && ACTION.includes(sd.tip) && ids.includes(here)) { focus(here); S.armT = ARM; return; }
    if (here) exitFocusToFree();
    D.setHighlight(ids);
    if (ids.length) hint(S.hintHtml + `<br><small>Parçaya yaklaşıp <b>tıkla / E</b> (ya da <b>G</b> ile yürü).</small>`);
  }

  function focus(id) {
    const sd = S.sd;
    // Interactive OBD-II Clear Codes screen when resetting ECU after repair!
    if (sd.anim === 'obdSil' && id === 'm-obd') {
      unlockPointer();
      activeModal = openObdScanner({
        jobId: J.def.id, vars: J.v, mode: 'clear',
        onComplete: () => { activeModal = null; D.actions.obdSil?.(); stepDone('OBD-II arıza hafızası sıfırlandı ✓', 550, false); },
        onClose: () => { activeModal = null; },
      });
      return;
    }
    S.focus = id; S.armT = 0; S.gesture = false;
    flyFocus(id); D.setHighlight([id]);
    backBtn.style.display = '';
    hint(val(sd.ipucu, J.v) || S.hintHtml);
    P.hide();
    if (sd.tip === 'tikla') prompt('tut', TIKLA_AD[sd.anim] || HS[id].ad);
    else if (sd.tip === 'tut') {
      setupHold(sd); prompt('tut', TUT_AD[sd.model] || '');
    } else if (sd.tip === 'cevir') {
      gauge(sd.yon === 'sik' ? 'Sıkma (tork)' : 'Gevşetme', true, sd.tork ? [72, 89, 89] : [0, 100, 100]);
      const k = S.acc / (sd.tur * Math.PI * 2);
      setGauge(sd.tork ? k / 1.12 : k, sd.tork ? (k < 0.8 ? 'sık…' : '<b>TAMAM</b> bırak') : `%${Math.round(k * 100)}`);
      prompt(sd.yon === 'sik' ? 'sag' : 'sol', sd.yon === 'sik' ? 'Sağa = sıkar' : 'Sola = gevşetir');
      if (tool === 'lokma') P.show('lokma', D.focusPoint(id), HS[id].axis, focusDir(id), HS[id].wrenchDir);
    } else if (sd.tip === 'temizle') {
      gauge('Temizlik', true, [95, 100, 100]); setGauge(1 - S.dirt, `%${Math.round((1 - S.dirt) * 100)}`);
      prompt('ov', J.def.id === 'maf-sensor' ? 'Sprey ile temizle' : 'Ovarak temizle');
      P.show(J.def.id === 'maf-sensor' ? 'sprey' : 'bez', D.focusPoint(id), null, focusDir(id));
    }
  }

  function unfocus() {
    if (G.phase !== 'adim' || !S || S.busy || !S.focus) return;
    release(true);
    S.focus = null; S.gesture = false; prompt(null); gauge('', false); P.hide(); backBtn.style.display = 'none';
    exitFocusToFree(); D.setHighlight(S.ids); hint(S.hintHtml);
  }

  function stepDone(msg, delay = 0, runAnim = true) {
    const sd = S.sd;
    if (runAnim && sd.anim) D.actions[sd.anim]?.(S.focus);
    if (sd.tip === 'alet') D.actions[sd.alet]?.();
    sfx.dogru();
    if (msg) info(msg, 1700);
    S.busy = true; S.gesture = false; prompt(null);
    const myJ = J, myStep = J.step;
    const go = () => { if (J !== myJ || J.step !== myStep || G.phase !== 'adim') return; J.step++; enterStep(); };
    if (delay) setTimeout(go, delay); else go();
  }

  function violate() {
    const sd = S.sd;
    if (sd.bulent) {
      G.isg++; J.isgHit = true;
      flash.classList.remove('vur'); void flash.offsetWidth; flash.classList.add('vur');
      sfx.bulent(); sfx2.kivilcim?.();
      const b = h('div', { class: 'bulent', html: BULENT_SVG }, h('div', { class: 'balon' }, sd.bulent, h('small', { html: 'İSG ihlali! ' + sd.ihlal + ' Bu işin puanı yarıya düştü.' })));
      document.body.append(b); setTimeout(() => b.remove(), 3400);
    } else {
      sfx.yanlis(); J.kalite -= 20;
      bigText('DİKKAT!', 'kotu', sd.ihlal, 1800);
    }
    const id = targets(sd)[0] || targets(stepDef(J.step + 1))[0];
    if (id) D.sparkAt(D.focusPoint(id), 0.7);
    G.ders.add(J.def.ders);
    // CRITICAL FIX: For physical bolt/terminal order steps (like battery m-eksi before m-arti!),
    // DO NOT skip m-eksi — keep the student on m-eksi so the physical disassembly order never scrambles!
    if (sd.tip === 'cevir') {
      S.ids = targets(sd);
      D.setHighlight(S.ids);
      hint('⚠️ Önce <b>eksi (−) şase kutbunu</b> sola çevirerek sökmelisin!');
      return false;
    }
    if (sd.anim) D.actions[sd.anim]?.();
    if (sd.tip === 'alet') D.actions[sd.alet]?.();
    J.step++;
    enterStep();
    return true;
  }

  // ------------------------------------------------------------ Tools
  function refreshBelt() {
    for (const id in toolBtns) toolBtns[id].classList.toggle('secili', tool === id);
    if (tool === 'kkd') goggles.classList.add('acik');
  }
  function pickTool(id) {
    if (G.phase !== 'adim' || !S || S.busy) { tool = id; P.equip(id); refreshBelt(); sfx.click(); return; }
    const sd = S.sd;
    if (sd.tip === 'alet' && sd.alet === id) { tool = id; P.equip(id); refreshBelt(); return stepDone(); }
    if (sd.guvenlik) {
      const nx = stepDef(J.step + 1);
      if (nx?.tip === 'alet' && nx.alet === id) { violate(); tool = id; P.equip(id); refreshBelt(); return stepDone(); }
    }
    if (sd.tip === 'alet') {
      sfx.yanlis(); J.kalite -= 5; G.time -= 3;
      bigText('−3 sn', 'kotu', `${ALETLER.find(a => a.id === id).ad} bu adım için değil.`, 900);
      return;
    }
    tool = id; P.equip(id); refreshBelt(); sfx.click();
    if (S.focus && sd.tip === 'cevir') { if (tool === 'lokma') P.show('lokma', D.focusPoint(S.focus), HS[S.focus].axis, focusDir(S.focus), HS[S.focus].wrenchDir); else P.hide(); }
  }

  // ------------------------------------------------------------ Spare Part Pick (+ Interactive Spark Plug Bench!)
  function openPick(sd) {
    unlockPointer();
    if (J.def.id === 'buji') {
      hint('Yeni iridyum bujiyi seçip <b>0.80 mm sentille</b> tırnak aralığını ayarla.');
      activeModal = openSparkPlugBench({
        onComplete: () => { activeModal = null; stepDone('Yeni iridyum buji 0.80 mm sentille ayarlandı ✓', 450); },
      });
      return;
    }
    const opts = shuffle(val(sd.secenekler, J.v).slice());
    const wrap = h('div', { class: 'secenekler dikey' });
    cardEl?.remove();
    cardEl = h('div', { class: 'ayar-kart alt' }, h('div', { class: 'kart' }, h('div', { class: 'alt-baslik' }, 'Yedek parça'), h('p', { html: val(sd.soru, J.v) }), wrap));
    for (const o of opts) {
      const b = h('button', { class: 'secenek', onclick: () => {
        if (o.dogru) { b.classList.add('dogru'); setTimeout(() => { cardEl?.remove(); cardEl = null; stepDone(); }, 300); }
        else { b.classList.add('yanlis'); b.disabled = true; sfx.yanlis(); J.kalite -= 15; if (!isPractice) G.time -= 4; bigText(isPractice ? 'YANLIŞ PARÇA' : '−4 sn', 'kotu', 'Bu parça araca uymaz veya arızaya yol açar.', 1000); }
      } }, o.t);
      wrap.append(b);
    }
    document.body.append(cardEl);
    hint('Doğru <b>yedek parçayı</b> seç.');
  }

  // ------------------------------------------------------------ Press & Fluid Fill Hold Models
  function doPress() {
    const sd = S.sd, id = S.focus;
    S.gesture = false; S.busy = true; ring(1);
    D.actions[sd.anim]?.(id);
    const delay = /lift/.test(sd.anim || '') ? 1050 : 750;
    stepDone(null, delay, false);
  }

  function setupHold(sd) {
    S.holding = false;
    if (sd.model === 'yag') {
      S.lvl = S.lvl ?? 0.1;
      gauge('Motor yağı (hedef 3,6–4,2 L · MIN–MAX)', true, [66, 86, 94]);
      setGauge(S.lvl, `${(S.lvl * 5).toFixed(1).replace('.', ',')} L`);
    } else if (sd.model === 'antifriz') {
      S.lvl = S.lvl ?? 0.15;
      D.setCoolantLevel(S.lvl);
      gauge('Soğutma suyu (yeşil MIN–MAX çizgisi)', true, [62, 84, 92]);
      setGauge(S.lvl, `%${Math.round(S.lvl * 100)}`);
    }
  }

  function holdStep(dt) {
    const sd = S.sd;
    if (sd.model === 'yag' || sd.model === 'antifriz') {
      if (S.holding) {
        S.lvl += 0.34 * dt; pourSnd.set(0.6); ring(S.lvl / 0.8);
        if (sd.model === 'antifriz') D.setCoolantLevel(S.lvl);
        if (S.lvl >= 0.94) {
          S.holding = false; pourSnd.set(0); J.kalite -= 20;
          bigText('TAŞTI!', 'kotu', 'MAX çizgisini geçtin. Fazlası alındı, kalite düştü.', 1600);
          return stepDone(null, 650);
        }
      } else pourSnd.set(0);
      setGauge(S.lvl, sd.model === 'yag' ? `${(S.lvl * 5).toFixed(1).replace('.', ',')} L` : `%${Math.round(S.lvl * 100)}`);
    }
  }

  function release(silent = false) {
    if (!S?.holding) return;
    S.holding = false; pourSnd.set(0);
    if (silent) return;
    const sd = S.sd;
    if (sd.model === 'yag') {
      if (S.lvl < 0.64) { hint('Yağ seviyesi hâlâ <b>MIN altında</b>. Biraz daha basılı tut.'); return; }
      if (S.lvl > 0.87) J.kalite -= 10;
      return stepDone(`Motor yağı <b>${(S.lvl * 5).toFixed(1).replace('.', ',')} L</b> — tam kıvamında ✓`, 550);
    }
    if (sd.model === 'antifriz') {
      if (S.lvl < 0.60) { hint('Soğutma suyu hâlâ <b>düşük</b>. Yeşil MIN–MAX bölgesine kadar doldur.'); return; }
      if (S.lvl > 0.86) J.kalite -= 10;
      return stepDone('Antifrizli soğutma suyu tamamlandı ✓', 550);
    }
  }

  function interactPart(id) {
    if (!id) return false;
    if (G.phase === 'teshis') { inspect(id); return true; }
    if (G.phase === 'adim' && S && !S.busy && !S.focus) {
      const sd = S.sd;
      sfx.click();
      if (sd.guvenlik && !targets(sd).includes(id)) {
        const advanced = violate();
        if (advanced && S && ACTION.includes(S.sd.tip) && targets(S.sd).includes(id)) focus(id);
        return true;
      }
      if (!ACTION.includes(sd.tip)) return false;
      focus(id); return true;
    }
    return false;
  }

  // ------------------------------------------------------------ Input
  const cv = renderer.domElement;
  const keys = {};
  const joy = { active: false, id: null, dx: 0, dy: 0 };
  const ptr = { down: false, lookDrag: false, moved: 0, lastX: 0, lastY: 0 };

  const onKeyDown = e => {
    if (e.repeat) return;
    const k = e.code; keys[k] = true;
    if (G.phase === 'intro' || G.phase === 'bitti') return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) player.glideTo = null;
    if (activeModal) return;
    if (k === 'Escape' && camMode.type === 'focus') { unfocus(); return; }
    if (k === 'KeyG' && camMode.type === 'free') { goToCurrentJob(); return; }
    if (k === 'KeyF' && camMode.type === 'free') { isLocked ? unlockPointer() : lockPointer(); return; }
    if (k === 'KeyT' && G.phase === 'teshis') { openDiagnosis(); return; }
    if (k === 'KeyE' && camMode.type === 'free' && aimedId) { interactPart(aimedId); return; }
    if (k.startsWith('Digit')) {
      const idx = parseInt(k.slice(5), 10) - 1;
      if (idx >= 0 && idx < ALETLER.length) pickTool(ALETLER[idx].id);
    }
  };
  const onKeyUp = e => { keys[e.code] = false; };
  const onWheel = e => {
    if (G.phase === 'intro' || G.phase === 'bitti' || cardEl) return;
    const curIdx = ALETLER.findIndex(a => a.id === tool);
    pickTool(ALETLER[(curIdx + (e.deltaY > 0 ? 1 : -1) + ALETLER.length) % ALETLER.length].id);
  };
  const onLockChange = () => { isLocked = document.pointerLockElement === cv; fpsLockBtn.style.display = isLocked ? 'none' : ''; };

  joyEl.addEventListener('pointerdown', e => { e.stopPropagation(); joy.active = true; joy.id = e.pointerId; try { joyEl.setPointerCapture(e.pointerId); } catch {} updateJoy(e.clientX, e.clientY); });
  joyEl.addEventListener('pointermove', e => { if (joy.active && e.pointerId === joy.id) { e.stopPropagation(); updateJoy(e.clientX, e.clientY); } });
  const endJoy = e => { if (joy.active && e.pointerId === joy.id) { joy.active = false; joy.dx = joy.dy = 0; joyKnob.style.transform = ''; } };
  joyEl.addEventListener('pointerup', endJoy); joyEl.addEventListener('pointercancel', endJoy);
  function updateJoy(cx, cy) {
    const r = joyEl.getBoundingClientRect(), maxR = r.width * 0.36;
    let dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
    joy.dx = dx / maxR; joy.dy = dy / maxR; joyKnob.style.transform = `translate(${dx}px, ${dy}px)`; player.glideTo = null;
  }

  const onDown = e => {
    unlockAudio();
    if (activeModal) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    ptr.down = true; ptr.moved = 0; ptr.lastX = e.clientX; ptr.lastY = e.clientY;
    if (camMode.type === 'free') {
      if (isLocked) { if (aimedId) interactPart(aimedId); else P.triggerUse(); return; }
      ptr.lookDrag = true; try { cv.setPointerCapture(e.pointerId); } catch {} return;
    }
    if (G.phase !== 'adim' || !S || S.busy || !S.focus) return;
    try { cv.setPointerCapture(e.pointerId); } catch {}
    if (S.armT < ARM) return;
    S.gesture = true; S.press = 0;
    if (S.sd.tip === 'tut') S.holding = true;
  };

  const onMove = e => {
    if (camMode.type === 'free') {
      if (isLocked) {
        player.yaw -= e.movementX * 0.0022;
        player.pitch = THREE.MathUtils.clamp(player.pitch - e.movementY * 0.0022, -1.25, 1.25);
        player.glideTo = null; P.addLookDelta(e.movementX, e.movementY); return;
      }
      if (ptr.down && ptr.lookDrag) {
        const dx = e.clientX - ptr.lastX, dy = e.clientY - ptr.lastY;
        ptr.lastX = e.clientX; ptr.lastY = e.clientY; ptr.moved += Math.hypot(dx, dy);
        if (ptr.moved > 5) {
          const sens = coarse ? 0.0042 : 0.0032;
          player.yaw -= dx * sens; player.pitch = THREE.MathUtils.clamp(player.pitch - dy * sens, -1.25, 1.25);
          player.glideTo = null; P.addLookDelta(dx, dy);
        }
      }
      return;
    }
    if (!ptr.down || !S?.gesture) return;
    const sd = S.sd, dx = e.clientX - ptr.lastX; ptr.lastX = e.clientX;
    const W = Math.max(320, innerWidth);
    if (sd.tip === 'cevir') {
      const want = sd.yon === 'sik' ? 1 : -1;
      const rad = (dx / (W * 0.5)) * Math.PI;
      if (rad * want > 0) { S.acc += Math.abs(rad); S.thr += Math.abs(rad); S.wrong = 0; }
      else if (rad) {
        S.wrong += Math.abs(dx);
        if (S.wrong > 90) { S.wrong = 0; hint(`<b>Ters yön!</b> Sağa sıkar, sola gevşer. Şimdi <b>${sd.yon === 'sik' ? 'sağa' : 'sola'}</b> kaydır.`); }
      }
      const sg = turnSign(S.focus);
      D.turnPart(S.focus, -want * S.acc * sg);
      if (S.thr > 0.78) { S.thr -= 0.78; (sfx2.circir || sfx.click)(); }
      S.tw = -want * S.thr * sg; P.setTwist(S.tw);
      const k = S.acc / (sd.tur * Math.PI * 2);
      if (sd.tork) {
        setGauge(k / 1.12, k < 0.8 ? 'sık…' : k <= 1 ? '<b>TAMAM</b> bırak' : 'FAZLA!');
        if (k > 1.12) {
          S.gesture = false; ptr.down = false; J.kalite -= 25;
          bigText('FAZLA SIKTIN!', 'kotu', 'Diş sıyırma riski! Torkunda tekrar ayarlandı.', 1650); sfx.kirilma();
          return stepDone(null, 700);
        }
      } else {
        setGauge(k, `%${Math.min(100, Math.round(k * 100))}`);
        if (k >= 1) { S.gesture = false; return stepDone(null, 700); }
      }
    } else if (sd.tip === 'temizle') {
      S.sp = Math.max(-0.045, Math.min(0.045, S.sp + (dx / W) * 0.15)); P.scrub(S.sp);
      if (Math.random() < 0.25) D.mistPuff(D.focusPoint(S.focus));
      S.dirt = Math.max(0, S.dirt - Math.abs(dx) / (W * 2.9));
      if (J.def.id === 'maf-sensor') D.setMafDirt(S.dirt); else D.setAirDirt(S.dirt);
      setGauge(1 - S.dirt, `%${Math.round((1 - S.dirt) * 100)}`);
      if (S.dirt <= 0.04) { S.gesture = false; D.setMafDirt(0); D.setAirDirt(0); return stepDone('Tertemiz ✓', 500); }
    }
  };

  const onUp = e => {
    const wasTap = ptr.down && ptr.lookDrag && ptr.moved < 9;
    ptr.down = false; ptr.lookDrag = false; pourSnd.set(0);
    if (camMode.type === 'free') {
      if (wasTap && !isLocked) {
        const hit = pickAt(e.clientX, e.clientY, activePickIds());
        if (hit) interactPart(hit);
        else if (!coarse && G.phase !== 'intro' && !cardEl) lockPointer();
      }
      return;
    }
    if (!S || !S.gesture) return;
    S.gesture = false;
    const sd = S.sd;
    if (sd.tip === 'tikla') { S.press = 0; ring(0); return; }
    if (sd.tip === 'tut') return release();
    if (sd.tip === 'cevir') {
      S.thr = 0;
      if (sd.tork) {
        const k = S.acc / (sd.tur * Math.PI * 2);
        if (k >= 0.8) return stepDone('Tam torkunda sıkıldı ✓', 600);
        hint('Biraz daha <b>sık</b>: göstergede yeşil bölgeye gel.');
      }
    }
  };

  cv.addEventListener('pointerdown', onDown); window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
  window.addEventListener('keydown', onKeyDown); window.addEventListener('keyup', onKeyUp);
  window.addEventListener('wheel', onWheel, { passive: true });
  document.addEventListener('pointerlockchange', onLockChange);

  function cleanupInput() {
    unlockPointer();
    cv.removeEventListener('pointerdown', onDown); window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
    window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('wheel', onWheel); document.removeEventListener('pointerlockchange', onLockChange);
  }

  // ------------------------------------------------------------ Scoring
  function addScore(n) { G.score += n; scoreEl.textContent = fmt(G.score); comboEl.textContent = G.combo > 1 ? `KOMBO ×${G.combo}` : ''; }
  function finishJob() {
    G.phase = 'rapor';
    if (camMode.type === 'focus') exitFocusToFree();
    D.setHighlight([]); gauge('', false); hint(null); prompt(null); P.hide(); backBtn.style.display = 'none';
    const def = J.def, used = G.elapsed - J.t0, q = Math.max(0, Math.min(100, J.kalite));
    const base = (650 * def.zorluk * q) / 100, bonus = Math.max(0, def.par - used) * 25 * def.zorluk;
    let total = (base + bonus) * G.combo; if (J.isgHit) total *= 0.5; total = Math.round(total);
    G.jobs++; G.qualities.push(q); if (q < 50) G.failed++;
    if (isPractice) finishPracticeBtn.style.display = '';
    if (q < 90 || J.isgHit) G.ders.add(def.ders);
    addScore(total);
    const good = q >= 80 && !J.isgHit;
    if (good) { G.combo = Math.min(3, G.combo + 0.5); G.maxCombo = Math.max(G.maxCombo, G.combo); } else G.combo = 1;
    addScore(0); sfx.saglam();
    bigText(q >= 80 ? 'ARIZA GİDERİLDİ' : 'İŞ BİTTİ', q >= 80 ? 'iyi' : 'sari', `Müşteri memnuniyeti %${Math.round(q)}`, 1500);
    reportEl.innerHTML = '';
    reportEl.append(h('div', { class: 'hud-kutu' },
      h('h4', {}, def.ad),
      h('div', { class: 'kalite', style: { color: q >= 80 ? 'var(--ok)' : q >= 50 ? 'var(--accent)' : 'var(--bad)' } }, `%${Math.round(q)} ${J.isgHit ? '· İSG ✗' : ''}`),
      h('div', { class: 'kusur' }, h('b', {}, `+${fmt(total)} puan`), bonus > 0 ? ' · hız bonusu' : '')));

    // Rich "Nasıl Çalışır?" Engineering Learning Card after every repair (guaranteed fallback so never freezes!)
    insightCard?.remove();
    const how = HOW_IT_WORKS[def.id] || { baslik: def.ad, metin: def.ders };
    const nextJob = () => {
      insightCard?.remove(); insightCard = null;
      if (reportEl.firstChild) reportEl.innerHTML = '';
      if (G.phase === 'rapor') startJob();
    };
    insightCard = h('div', { class: 'nasil-kart' },
      h('div', { class: 'n-ust' },
        h('span', { class: 'n-baslik' }, '⚙️ NASIL ÇALIŞIR? · ' + how.baslik),
        h('button', { class: 'btn kucuk', onclick: () => { sfx.click(); nextJob(); } }, 'Sonraki Araç →')),
      h('p', { html: how.metin }));
    document.body.append(insightCard);
    if (!isPractice) {
      setTimeout(() => { if (G.phase === 'rapor') nextJob(); }, 3400);
    }
  }

  function showIntro() {
    const card = h('div', { class: 'ayar-kart' }, h('div', { class: 'kart' },
      h('div', { class: 'alt-baslik' }, `Otomotiv Teknolojisi (Elektromekanik) · ${isPractice ? 'Öğrenme Modu (Süresiz)' : `Usta Yarışması (${Math.round(config.sure / 60)} dk)`}`),
      h('h2', {}, 'Arıza Avı — 3D Oto Tamir Atölyesi'),
      h('p', {}, isPractice
        ? 'Süre baskısı olmadan garajda rahatça çalış: OBD-II el terminalini kurcala, multimetreyle ölç, sentille buji ayarla, sistemlerin nasıl çalıştığını öğren!'
        : `${Math.round(config.sure / 60)} dakikada gerçek oto servis cihazlarıyla teşhis koy, lifti kaldır ve en yüksek puanla haftalık tabloya gir!`),
      h('ol', { class: 'ders-listesi' },
        h('li', { html: '<b>Tek Dokunuş İstasyonlar:</b> Üstteki <b>Garaj · Motor · Akü · Kabin/OBD · Lift · Teker</b> düğmeleriyle takılmadan geç (masaüstünde <b>WASD</b> serbest yürüyüş).' }),
        h('li', { html: '<b>Gerçek Cihazlar:</b> <b>OBD-II</b> ekranında menü gez, canlı sensör verisi oku; <b>Multimetre</b> kadranını DC V / Ω konumuna getirip ölç.' }),
        h('li', { html: '<b>İSG Altın Kuralları:</b> Aküde önce <b>eksi (−)</b>, liftte <b>emniyet kilidi</b>, sıcak soğutmada <b>eldiven + gözlük</b>, kayış/sigortada <b>kontak kapalı</b>!' })),
      h('button', { class: 'btn tam', onclick: () => { card.remove(); sfx.click(); startJob(); } }, isPractice ? '🎓 Atölyeye Gir (Süresiz)' : '⚡ Yarışmayı Başlat')));
    document.body.append(card);
    return card;
  }
  const introCard = showIntro();

  // ------------------------------------------------------------ Update Loop
  let lastTick = 99, walkPh = 0, stepLatch = false, tAll = 0;
  const _fwd = new THREE.Vector3(), _right = new THREE.Vector3(), _move = new THREE.Vector3();
  const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

  function update(dt) {
    dt = Math.min(dt, 0.05); tAll += dt;
    if (G.phase !== 'intro' && G.phase !== 'bitti') {
      G.elapsed += dt;
      if (!isPractice) {
        G.time -= dt;
        const sec = Math.ceil(Math.max(0, G.time));
        timeEl.textContent = sec; timeEl.classList.toggle('az', G.time <= 10);
        if (G.time <= 10 && sec !== lastTick) { lastTick = sec; sfx.tik(); }
        if (G.time <= 0) return endGame();
      }
    }
    if (G.phase === 'cagri') { J.callT += dt; if (J.callT > 2.2) beginInspect(); }
    if (G.phase === 'adim' && S) {
      if (S.focus) S.armT += dt;
      if (S.sd.tip === 'tut' && S.focus && !S.busy) holdStep(dt);
      if (S.gesture && S.sd.tip === 'tikla' && !S.busy) { S.press += dt; ring(S.press / PRESS); if (S.press >= PRESS) doPress(); }
      if (S.sd.tip === 'cevir' && !S.gesture && S.tw) { S.tw *= Math.pow(0.002, dt); if (Math.abs(S.tw) < 0.01) S.tw = 0; P.setTwist(S.tw); }
    }
    if (centerTimer > 0) { centerTimer -= dt; if (centerTimer <= 0) centerEl.innerHTML = ''; }
    if (infoTimer > 0) { infoTimer -= dt; if (infoTimer <= 0) infoEl.style.display = 'none'; }

    D.update(dt);
    if (G.phase !== 'intro' && G.phase !== 'bitti') engineSnd.update(dt, D.st.running, D.st.misfire, D.st.squeal);

    let moveSpeed = 0;
    const inFree = camMode.type === 'free';
    const wantObd = (G.phase === 'teshis' && J?.inspectIds?.includes('m-obd')) || (G.phase === 'adim' && S?.ids?.includes('m-obd'));
    obdQuickBtn.style.display = wantObd && !cardEl && !activeModal ? '' : 'none';
    stationBar.style.display = inFree && (G.phase === 'teshis' || G.phase === 'adim') && !cardEl && !activeModal ? '' : 'none';
    fpsBar.style.display = inFree && (G.phase === 'adim' || wantObd) && !cardEl && !activeModal ? '' : 'none';

    if (inFree) {
      let mx = 0, mz = 0;
      if (!cardEl && !activeModal && G.phase !== 'intro' && G.phase !== 'bitti') {
        if (keys.KeyW || keys.ArrowUp) mz -= 1; if (keys.KeyS || keys.ArrowDown) mz += 1;
        if (keys.KeyA || keys.ArrowLeft) mx -= 1; if (keys.KeyD || keys.ArrowRight) mx += 1;
      }
      if (Math.hypot(mx, mz) > 0.05) {
        player.glideTo = null;
        const len = Math.max(1, Math.hypot(mx, mz)); mx /= len; mz /= len;
        _fwd.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
        _right.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
        _move.set(0, 0, 0).addScaledVector(_fwd, -mz).addScaledVector(_right, mx);
        player.pos.addScaledVector(_move, WALK_SPEED * dt); player.pos.y = EYE_Y;
        D.collide(player.pos); moveSpeed = WALK_SPEED;
      } else if (player.glideTo) {
        // Silky-smooth snag-free station glide (NEVER runs in place against lift columns!)
        const k = 1 - Math.pow(0.0008, dt);
        player.pos.lerp(player.glideTo.pos, k);
        const yp = yawPitchToward(player.pos, player.glideTo.lookAt);
        const dy = shortestAngle(player.yaw, yp.yaw), dp = yp.pitch - player.pitch;
        player.yaw += dy * k; player.pitch += dp * k;
        if (player.pos.distanceTo(player.glideTo.pos) < 0.03 && Math.abs(dy) < 0.02 && Math.abs(dp) < 0.02) {
          player.pos.copy(player.glideTo.pos); player.yaw = yp.yaw; player.pitch = yp.pitch;
          player.glideTo = null;
        }
      }

      const walkK = Math.min(1, moveSpeed / WALK_SPEED);
      walkPh += dt * 9.5 * walkK;
      const bobY = Math.sin(walkPh) * 0.026 * walkK, bobX = Math.cos(walkPh * 0.5) * 0.012 * walkK;
      if (walkK > 0.3 && Math.sin(walkPh) < -0.92 && !stepLatch) { stepLatch = true; D.footstep(); }
      if (Math.sin(walkPh) > 0) stepLatch = false;

      _euler.set(player.pitch, player.yaw, Math.cos(walkPh * 0.5) * 0.008 * walkK);
      camera.quaternion.setFromEuler(_euler);
      camera.position.set(player.pos.x + bobX, player.pos.y + bobY, player.pos.z);

      const ids = activePickIds();
      const showReticle = G.phase !== 'intro' && G.phase !== 'bitti' && !cardEl;
      reticleEl.classList.toggle('acik', showReticle);
      aimedId = showReticle ? pickAt(null, null, ids) : null;
      D.setAimed(aimedId);
      reticleEl.classList.toggle('hedef', !!aimedId);
      if (aimedId) {
        const verb = G.phase === 'teshis' ? 'İncele / Ölç' : (TIKLA_AD[S?.sd?.anim] || 'Çalış');
        reticleLabel.innerHTML = `<span class="tus-k">TIK / E</span><b>${HS[aimedId].ad}</b> — ${verb}`;
      }
      P.updateViewmodel(dt, moveSpeed, tAll);
    } else {
      reticleEl.classList.remove('acik', 'hedef');
      D.setAimed(null);
      const k = 1 - Math.pow(0.0025, dt);
      focusCam.pos.lerp(focusCam.targetPos, k); focusCam.look.lerp(focusCam.targetLook, k);
      camera.position.copy(focusCam.pos); camera.lookAt(focusCam.look);
    }
    D.updateOutline(camera.position, tAll);
  }

  let ended = false;
  function endGame() {
    if (ended) return; ended = true;
    G.phase = 'bitti'; unlockPointer(); pourSnd.stop(); engineSnd.stop();
    cardEl?.remove(); D.setHighlight([]); hint(null); gauge('', false); prompt(null); P.hide(); backBtn.style.display = 'none';
    reticleEl.classList.remove('acik'); bigText('SÜRE DOLDU', 'sari', '', 1500); sfx.bitis();
    const avg = G.qualities.length ? G.qualities.reduce((a, b) => a + b) / G.qualities.length : 0;
    const stats = { parca: G.jobs, kopan: G.failed, isgIhlal: G.isg, ortKalite: Math.round(avg), maxKombo: G.maxCombo, ayarYanlis: G.wrongDiag };
    const dersler = [...G.ders].slice(0, 4);
    if (!dersler.length) dersler.push('Harika servis! Önce ölçümle teşhis koy, sonra İSG sırasıyla tamir et.');
    setTimeout(() => {
      cleanupInput();
      onFinish({
        gameId: config.id, score: G.score, stats,
        ozet: [['Biten araç', G.jobs], ['Ort. memnuniyet', '%' + Math.round(avg)], ['Yanlış teşhis', G.wrongDiag], ['İSG ihlali', G.isg], ['En iyi kombo', '×' + G.maxCombo]],
        dersler,
      });
    }, 1600);
  }

  function resize(w, hgt) {
    camera.aspect = w / hgt; camera.fov = w < hgt ? 72 : 62; camera.updateProjectionMatrix(); reaim();
  }

  function dispose() {
    cleanupInput(); pourSnd.stop(); engineSnd.stop();
    activeModal?.close?.(); insightCard?.remove();
    hud.remove(); flash.remove(); goggles.remove(); reticleEl.remove(); joyEl.remove();
    cardEl?.remove(); introCard?.remove();
    styleEl.remove(); document.body.classList.remove('servis', 'dokunmatik');
    document.querySelectorAll('.bulent').forEach(b => b.remove());
    scene.traverse(o => {
      if (o.userData?.hull) return;
      o.geometry?.dispose?.();
      const m = o.material;
      if (m) (Array.isArray(m) ? m : [m]).forEach(x => { x.map?.dispose?.(); x.dispose?.(); });
    });
  }

  if (location.search.includes('debug')) {
    window.__motor = { G, player, phase: () => G.phase, job: () => J && { id: J.def.id, step: J.step, kalite: J.kalite }, step: () => S && { ...S.sd, focus: S.focus } };
  }

  return { scene, camera, update, resize, dispose };
}
