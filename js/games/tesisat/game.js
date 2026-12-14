// Tesisat · Acil Servis — True House Flipper 3D FPS + Hybrid Mobile Simulation.
// Free First-Person apartment exploration (WASD + Mouse Look + 3D handheld tool viewmodel + crosshair),
// smooth auto-walk option (G / chips), and tactile close-up 3D repair interactions.
import * as THREE from 'three';
import { h, fmt, BULENT_SVG } from '../../core/ui.js';
import { sfx, sfx2, LoopNoise } from '../../core/audio.js';
import { getEnv } from '../../core/pbr.js';
import { GOREVLER, ALETLER, gorevSirasi, shuffle } from './gorevler.js';
import { buildScene, VIEWS } from './sahne.js';
import { createProps } from './aletler3d.js';
import { SERVIS_CSS, IKONLAR } from './stil.js';
import { TESISAT_MG_CSS, TESISAT_HOW_IT_WORKS, openPressureWash, openTeflonWrap } from './minigames.js';

const val = (x, v) => (typeof x === 'function' ? x(v) : x);
const bar = p => p.toFixed(1).replace('.', ',');
const ARM = 0.35;
const PRESS = 0.45;
const EYE_Y = 1.56;
const WALK_SPEED = 2.65;

const TIKLA_AD = {
  reset: 'Kombiyi resetle', gazAc: 'Gaz vanasını aç', dolumKapat: 'Dolum musluğunu kapat',
  araKapat: 'Ara muslukları kapat', araAc: 'Ara muslukları aç',
  kolSok: 'Kolu çıkar', suAc: 'Suyu aç', altKapat: 'Vanaları kapat', altAc: 'Vanaları aç',
  trvPim: 'Sıkışan pimi serbest bırak', fisCek: 'Fişi çek', fisTak: 'Fişi tak',
  panelAc: 'Paneli aç', panelKapat: 'Paneli kapat', filtreCikar: 'Filtreleri çıkar', filtreTak: 'Filtreleri tak', kopukSik: 'Köpük sık',
};
const TUT_AD = { basinc: 'Dolum musluğu açık kalır', basincDusur: 'Pürjörden fazla su tahliye olur', hava: 'Pürjör açık kalır', vakum: 'Pompa çalışır', sarj: 'Gaz akar' };
const RING = '<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" class="iz"/><circle cx="22" cy="22" r="18" class="dolu" pathLength="100" stroke-dasharray="0 100"/></svg>';

export function createGame({ renderer, env, profile, config, mode = 'egitim', onExit, onFinish }) {
  const isPractice = mode === 'egitim';
  const scene = new THREE.Scene();
  scene.environment = getEnv(renderer, 'apartment');
  scene.environmentIntensity = 0.68;

  const camera = new THREE.PerspectiveCamera(62, 1, 0.02, 95);
  scene.add(camera); // needed so first-person handheld viewmodel renders!

  // ---- Photorealistic Interior + Sunlight Rig
  const hemi = new THREE.HemisphereLight(0xeef6ff, 0x7c654d, 0.85);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d8, 2.2);
  sun.position.set(5.5, 6.2, -3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 0.5, far: 22 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  const lamp = new THREE.PointLight(0xffebc8, 1.35, 9.5, 1.4);
  lamp.position.set(0, 2.32, 0.2);
  scene.add(lamp);
  const balcFill = new THREE.PointLight(0xd9ecff, 0.7, 7, 1.4);
  balcFill.position.set(4.1, 2.0, 0.15);
  scene.add(balcFill);

  const styleEl = document.createElement('style'); styleEl.id = 'servis-css'; styleEl.textContent = SERVIS_CSS + '\n' + TESISAT_MG_CSS; document.head.append(styleEl);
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
    pos: new THREE.Vector3(-0.35, EYE_Y, -0.35), // wide-open center aisle (never snags on coffee table!)
    yaw: 0.12,
    pitch: -0.06,
    glideTo: null,
  };
  let activeModal = null;
  let insightCard = null;
  let camMode = { type: 'free', view: 'oda', ids: [] };
  const focusCam = { pos: player.pos.clone(), look: new THREE.Vector3(-0.6, 1.2, -1.8), targetPos: player.pos.clone(), targetLook: new THREE.Vector3(-0.6, 1.2, -1.8) };
  let isLocked = false;

  function unlockPointer() {
    if (document.pointerLockElement === renderer.domElement) {
      try { document.exitPointerLock(); } catch {}
    }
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

  // Snag-free silky smooth camera glide to any room station (no colliding into tables or walls!)
  function walkToArea(view, ids = []) {
    if (camMode.type === 'focus') {
      release(true);
      if (S) { S.focus = null; S.gesture = false; }
      prompt(null); gauge('', false); P.hide(); backBtn.style.display = 'none';
      if (S?.ids) D.setHighlight(S.ids);
    }
    camMode = { type: 'free', view, ids };
    P.setViewmodelVisible(true);
    const v = VIEWS[view] || VIEWS.oda;
    const dest = V(v.pos);
    dest.y = EYE_Y;
    const look = V(v.look);
    if (ids.length) {
      const c = new THREE.Vector3(); ids.forEach(f => c.add(D.focusPoint(f))); c.multiplyScalar(1 / ids.length);
      look.lerp(c, 0.55);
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

  // Smooth glide into close-up precision work view
  function flyFocus(id) {
    unlockPointer();
    camMode = { type: 'focus', id };
    player.glideTo = null;
    P.setViewmodelVisible(false);
    const c = D.focusPoint(id);
    if (HS[id].lookOffset) c.add(HS[id].lookOffset);
    const d = (HS[id].dist || 0.32) * (camera.aspect < 1 ? 1.35 : 1);
    focusCam.pos.copy(camera.position);
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    focusCam.look.copy(camera.position).add(fwd);
    focusCam.targetLook.copy(c);
    focusCam.targetPos.copy(c).addScaledVector(focusDir(id), d);
  }

  function exitFocusToFree() {
    if (camMode.type !== 'focus') return;
    const id = camMode.id, view = HS[id]?.gorus || 'oda';
    const v = VIEWS[view] || VIEWS.oda;
    const stand = V(v.pos); stand.y = EYE_Y; D.collide(stand);
    player.pos.copy(stand);
    const yp = yawPitchToward(player.pos, D.focusPoint(id));
    player.yaw = yp.yaw; player.pitch = yp.pitch;
    player.glideTo = null;
    camMode = { type: 'free', view, ids: S?.ids || [] };
    P.setViewmodelVisible(true);
    refreshStations(view);
  }

  function reaim() {
    if (camMode.type === 'focus') {
      const id = camMode.id, c = D.focusPoint(id);
      const d = (HS[id].dist || 0.32) * (camera.aspect < 1 ? 1.35 : 1);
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

  // One-Tap Room Station Switcher (Fixed 'dis' key for sunny balcony!)
  const T_STATIONS = [
    ['klima', '❄️ Klima'],
    ['kombi', '🔥 Kombi'],
    ['lavabo', '🚿 Lavabo'],
    ['petek', '🔥 Petek'],
    ['dis', '☀️ Balkon'],
  ];
  const stationBtns = {};
  const stationBar = h('div', { class: 't-istasyon-bar', style: { display: 'none' } },
    T_STATIONS.map(([k, lbl]) => {
      const b = h('button', { onclick: () => { sfx.click(); walkToArea(k); } }, lbl);
      stationBtns[k] = b; return b;
    }));
  function refreshStations(v) {
    const k = (v === 'lavabo-alt' || v === 'lavabo-genis' || v === 'musluk') ? 'lavabo'
      : (v === 'kombi-alt' ? 'kombi' : (v === 'klima-ic' || v === 'oda' ? 'klima' : v));
    for (const key in stationBtns) stationBtns[key].classList.toggle('aktif', key === k);
  }

  const hintEl = h('div', { class: 'ipucu-serit', style: { display: 'none' } });
  const chipsEl = h('div', { class: 'incele-cipler' });
  const infoEl = h('div', { class: 'bilgi-balon', style: { display: 'none' } });
  const centerEl = h('div', { class: 'mesaj-orta' });
  const reportEl = h('div', { class: 'rapor' });

  // Dynamic House Flipper Reticle & Target Label
  const reticleLabel = h('div', { class: 'hf-etiket' });
  const reticleEl = h('div', { class: 'hf-reticle' }, h('div', { class: 'hf-dot' }), reticleLabel);

  // Quick-walk & FPS Lock Helper buttons
  const goBtn = h('button', { class: 'fps-btn', onclick: () => goToCurrentJob() }, '🧭 ', h('b', {}, '[G]'), ' Hedefe Git');
  const fpsLockBtn = h('button', { class: 'fps-btn', onclick: () => lockPointer() }, '🎯 Serbest Bakış (FPS)');
  const fpsBar = h('div', { class: 'fps-bar' }, goBtn, coarse ? null : fpsLockBtn);
  const fpsTip = h('div', { class: 'fps-ipucu', html: '<kbd>WASD</kbd> Yürü · <kbd>Üst İstasyonlar</kbd> Odaya Geç · <kbd>E / Tık</kbd> Etkileş · <kbd>1-7</kbd> Alet · <kbd>T</kbd> Teşhis' });

  // Hidden on mobile (Station Bar replaces clunky virtual thumbstick!)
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
      h('span', { class: 'ikon', html: IKONLAR[a.id] || '' }),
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
  function info(html, ms = 2400) { infoEl.style.display = ''; infoEl.innerHTML = html; infoTimer = ms / 1000; }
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
    const icon = kind === 'tut' ? RING
      : kind === 'dinle' ? '<span class="ses-ok">🔊</span>'
      : kind === 'sol' ? '<span class="ok">‹‹‹</span>'
      : kind === 'sag' ? '<span class="ok">›››</span>'
      : '<span class="ok">‹ ›</span>';
    const verb = (kind === 'tut' || kind === 'dinle') ? 'Basılı tut' : kind === 'sol' ? 'Sola kaydır' : kind === 'sag' ? 'Sağa kaydır' : 'Sağa sola kaydır';
    actEl.innerHTML = `<div class="ikon">${icon}</div><div class="yazi"><b>${verb}</b><small>${label}</small></div>`;
    ringEl = actEl.querySelector('.dolu');
  }
  function ring(k) { ringEl?.setAttribute('stroke-dasharray', `${Math.round(Math.max(0, Math.min(1, k)) * 100)} 100`); }

  // ------------------------------------------------------------ Game State
  let recent = []; try { recent = JSON.parse(localStorage.getItem('servis_son') || '[]'); } catch {}
  const seq = gorevSirasi(40, recent);
  { const f = new URLSearchParams(location.search).get('gorev'); const g = f && GOREVLER.find(x => x.id === f); if (g) seq.unshift(g); }
  try { localStorage.setItem('servis_son', JSON.stringify(seq.slice(0, 4).map(g => g.id))); } catch {}
  let seqIdx = 0;
  const G = { phase: 'intro', time: config.sure, score: 0, combo: 1, maxCombo: 1, jobs: 0, failed: 0, isg: 0, wrongDiag: 0, qualities: [], ders: new Set(), elapsed: 0 };
  let J = null, S = null, tool = null, aimedId = null;

  const hiss = new LoopNoise({ freq: 5200, type: 'highpass', gain: 0.18 });
  const waterSnd = new LoopNoise({ freq: 700, type: 'bandpass', q: 0.6, gain: 0.25 });
  const pumpSnd = new LoopNoise({ freq: 220, type: 'lowpass', gain: 0.3 });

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

  // Pick a hotspot at screen coordinates (or screen center when nx,ny omitted)
  function pickAt(clientX, clientY, ids) {
    if (!ids?.length) return null;
    const r = renderer.domElement.getBoundingClientRect();
    if (clientX == null) _ndc.set(0, 0);
    else _ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    _ray.setFromCamera(_ndc, camera);
    let best = null, bd = Infinity;
    for (const id of ids) {
      const hit = _ray.intersectObjects(D.meshesOf(id), false)[0];
      if (hit && hit.distance < bd && hit.distance < 4.8) { bd = hit.distance; best = id; }
    }
    if (best) return best;
    const px = clientX == null ? r.left + r.width * 0.5 : clientX;
    const py = clientY == null ? r.top + r.height * 0.5 : clientY;
    bd = clientX == null ? 54 : (coarse ? 64 : 44);
    for (const id of ids) {
      const s = screenOf(id);
      if (s.behind) continue;
      if (camera.position.distanceTo(D.focusPoint(id)) > 5.0) continue;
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
      walkToArea(S.sd.gorus || HS[S.ids[0]]?.gorus || 'oda', S.ids.slice(0, 1));
    }
  }

  // ------------------------------------------------------------ Jobs
  function startJob() {
    if (G.phase === 'bitti') return;
    const def = seq[seqIdx++ % seq.length];
    const v = def.degisken();
    J = { def, v, step: -1, kalite: 100, isgHit: false, t0: G.elapsed, diagWrong: 0, notes: [] };
    D.reset(); D.setups[def.id]?.(v);
    tool = null; P.equip(null); refreshBelt(); goggles.classList.remove('acik'); P.hide();
    D.setHighlight([]); gauge('', false); hint(null); prompt(null); backBtn.style.display = 'none';
    chipsEl.innerHTML = ''; diagBtn.style.display = 'none';
    G.phase = 'cagri';
    jobEl.innerHTML = `${def.ad}<small>${def.yer}</small>`;
    sfx2.telefon();
    cardEl?.remove();
    cardEl = h('div', { class: 'ayar-kart alt cagri-kart' }, h('div', { class: 'kart' },
      h('div', { class: 'alt-baslik' }, `Yeni çağrı · ${def.yer}`),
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
    hint('Dairede <b>yürü ve incele</b>: çerçeveli parçalara bakıp tıkla (veya alttaki parça adını seç). Hazır olunca <b>Teşhis koy [T]</b>.');
  }

  function inspect(id) {
    if (G.phase !== 'teshis') return;
    const notes = J.def.incele(J.v);
    P.triggerUse();
    J.inspected.add(id);
    chipsEl.querySelector(`[data-id="${id}"]`)?.classList.add('bakildi');
    sfx.click();
    info(`<b>${HS[id].ad}:</b> ${notes[id]}`, 3000);
  }

  function openDiagnosis() {
    if (G.phase !== 'teshis') return;
    unlockPointer();
    sfx.click();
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
          G.wrongDiag++; J.diagWrong++; J.kalite -= 20; G.time -= 6; G.combo = 1; addScore(0);
          bigText('−6 sn', 'kotu', 'Yanlış teşhis. Bir daha incele.', 900);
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
    S.ids = ids; S.hintHtml = val(shown.ipucu, J.v) || (shown.tip === 'alet' ? 'Bu iş için <b>doğru aleti</b> seç (1–7 veya alt kemer).' : '');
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
    S.focus = id; S.armT = 0; S.gesture = false;
    flyFocus(id); D.setHighlight([id]);
    backBtn.style.display = '';
    hint(val(sd.ipucu, J.v) || S.hintHtml);
    P.hide();
    if (sd.tip === 'tikla') prompt('tut', TIKLA_AD[sd.anim] || HS[id].ad);
    else if (sd.tip === 'tut') {
      setupHold(sd);
      prompt(sd.model === 'hava' ? 'dinle' : 'tut', sd.model === 'hava' ? 'Sesi dinle: hava bitip su gelince bırak' : (TUT_AD[sd.model] || ''));
      if (sd.model === 'hava' || sd.model === 'basincDusur') P.show('key', D.focusPoint(id), HS[id].axis, focusDir(id));
    } else if (sd.tip === 'cevir') {
      gauge(sd.yon === 'sik' ? 'Sıkma' : 'Gevşetme', true, sd.tork ? [72, 89, 89] : [0, 100, 100]);
      const k = S.acc / (sd.tur * Math.PI * 2);
      setGauge(sd.tork ? k / 1.12 : k, sd.tork ? (k < 0.8 ? 'sık…' : '<b>TAMAM</b> bırak') : `%${Math.round(k * 100)}`);
      prompt(sd.yon === 'sik' ? 'sag' : 'sol', sd.yon === 'sik' ? 'Sağa = sıkar' : 'Sola = gevşetir');
      if (tool === 'anahtar') P.show('anahtar', D.focusPoint(id), HS[id].axis, focusDir(id));
    } else if (sd.tip === 'temizle') {
      // POWERWASH-STYLE PRESSURE SPRAY CLEANING MINI-GAME (Touch + Mouse!)
      unlockPointer();
      const wMode = J.def.id === 'klima-filtre' ? 'filtre' : (J.def.id === 'klima-drenaj' ? 'drenaj' : 'sifon');
      activeModal = openPressureWash({
        mode: wMode,
        onProgress: (rem) => {
          if (wMode === 'filtre') D.setDust(rem);
          else if (wMode === 'drenaj') D.setDrain(rem);
          else D.setGunk(rem);
        },
        onComplete: () => {
          activeModal = null;
          D.setDust(0); D.setDrain(0); D.setGunk(0);
          stepDone('Tazyikli yıkama tamamlandı — pırıl pırıl ✓', 450);
        },
      });
    }
  }

  function unfocus() {
    if (G.phase !== 'adim' || !S || S.busy || !S.focus) return;
    release(true);
    S.focus = null; S.gesture = false; prompt(null); gauge('', false); P.hide(); backBtn.style.display = 'none';
    exitFocusToFree();
    D.setHighlight(S.ids);
    hint(S.hintHtml);
  }

  function stepDone(msg, delay = 0, runAnim = true) {
    const sd = S.sd;
    if (runAnim && sd.anim) D.actions[sd.anim]?.(S.focus);
    if (sd.tip === 'alet') D.actions[sd.alet]?.();
    sfx.dogru();
    if (msg) info(msg, 1600);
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
      sfx.bulent(); sfx2.fiskirma();
      const b = h('div', { class: 'bulent', html: BULENT_SVG }, h('div', { class: 'balon' }, sd.bulent, h('small', { html: 'İSG ihlali! ' + sd.ihlal + ' Bu işin puanı yarıya düştü.' })));
      document.body.append(b); setTimeout(() => b.remove(), 3000);
    } else {
      sfx.yanlis(); sfx2.fiskirma();
      J.kalite -= 20;
      bigText('DÖKÜLDÜ!', 'kotu', sd.ihlal, 1800);
    }
    if (sd.hedef || sd.tip === 'tikla') { const id = targets(sd)[0]; if (id) D.spray(D.focusPoint(id), 1.0); }
    else D.spray(D.focusPoint(targets(stepDef(J.step + 1))[0] || 'l-sifon'), 1.0);
    G.ders.add(J.def.ders);
    if (sd.anim) D.actions[sd.anim]?.();
    if (sd.tip === 'alet') D.actions[sd.alet]?.();
    J.step++;
    enterStep();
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
      bigText('−3 sn', 'kotu', `${ALETLER.find(a => a.id === id).ad} bu iş için değil.`, 900);
      return;
    }
    tool = id; P.equip(id); refreshBelt(); sfx.click();
    if (S.focus && sd.tip === 'cevir') { if (tool === 'anahtar') P.show('anahtar', D.focusPoint(S.focus), HS[S.focus].axis, focusDir(S.focus)); else P.hide(); }
  }

  // ------------------------------------------------------------ Spare Part Pick (+ Interactive PTFE Teflon Tape Mini-Game!)
  function openPick(sd) {
    unlockPointer();
    if (J.def.id === 'rakor') {
      hint('Borunun dişlerine <b>saat yönünde</b> PTFE Teflon bant sar.');
      activeModal = openTeflonWrap({
        onComplete: () => { activeModal = null; stepDone('PTFE Teflon bant saat yönünde sarıldı ✓', 450); },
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
        else { b.classList.add('yanlis'); b.disabled = true; sfx.yanlis(); J.kalite -= 15; if (!isPractice) G.time -= 4; bigText(isPractice ? 'YANLIŞ PARÇA' : '−4 sn', 'kotu', 'Yanlış parça! Sızdırır ya da oturmaz.', 1000); }
      } }, o.t);
      wrap.append(b);
    }
    document.body.append(cardEl);
    hint('Doğru <b>yedek parçayı</b> seç.');
  }

  // ------------------------------------------------------------ Press & Hold Models
  function doPress() {
    const sd = S.sd, id = S.focus;
    S.gesture = false; S.busy = true; ring(1);
    if (sd.dogruHedef) {
      const ok = val(sd.dogruHedef, J.v);
      P.show('kopuk', D.focusPoint(id), null, focusDir(id)); sfx2.sprey();
      S.sprayT = 0.6;
      setTimeout(() => {
        if (!S || S.sd !== sd) return;
        D.actions.kopukSik(id);
        if (id !== ok) {
          info(`<b>${HS[id].ad}:</b> kabarcık yok. Diğer rakoru dene.`, 1800);
          setTimeout(() => { if (S?.sd === sd) { S.busy = false; P.hide(); unfocus(); } }, 1250);
          return;
        }
        P.hide();
        stepDone('<b>Kabarcık!</b> Kaçak burada.', 1050, false);
      }, 650);
      return;
    }
    if (/fis/.test(sd.anim || '')) sfx2.fisCek();
    else if (/Ac|Kapat|gaz/.test(sd.anim || '')) sfx2.vana();
    else if (sd.anim === 'reset') sfx2.kombi();
    D.actions[sd.anim]?.(id);
    stepDone(null, 750, false);
  }

  function setupHold(sd) {
    S.holding = false;
    if (sd.model === 'basinc') {
      S.p = S.p ?? sd.p0 ?? J.v.p0 ?? D.st.pressure;
      D.setPressure(S.p);
      gauge('Sistem basıncı (hedef 1,0–1,5 bar)', true, [25, 40, 62.5]); setGauge(S.p / 4, `${bar(S.p)} bar`);
    } else if (sd.model === 'basincDusur') {
      S.p = S.p ?? J.v.p0 ?? D.st.pressure;
      D.setPressure(S.p);
      gauge('Sistem basıncı (1,2–1,5 bara düşür)', true, [27, 40, 62.5]); setGauge(S.p / 4, `${bar(S.p)} bar`);
    } else if (sd.model === 'hava') {
      S.ht = S.ht ?? 0; gauge('', false);
    } else if (sd.model === 'vakum') {
      S.mic = S.mic ?? 20000; gauge('Vakum', true, [86, 100, 100]); setGauge(vacK(S.mic), `${fmt(S.mic)} mikron`);
    } else if (sd.model === 'sarj') {
      S.g = S.g ?? 0; S.target = J.v.gram;
      gauge(`Terazi · hedef ${S.target} g`, true, [(0.97 / 1.2) * 100, (1.03 / 1.2) * 100, (1.06 / 1.2) * 100]);
      setGauge(S.g / (S.target * 1.2), `${Math.round(S.g)} g`); D.drawScale(S.g);
    }
  }
  const vacK = m => 1 - (Math.log10(m) - 2) / (Math.log10(20000) - 2);

  function holdStep(dt) {
    const sd = S.sd;
    if (sd.model === 'basinc') {
      if (S.holding) {
        S.p += 0.34 * dt; D.setPressure(S.p); D.setFillOpen(true); waterSnd.set(0.6); ring((S.p - 1) / 0.5);
        if (S.p >= 2.5) {
          S.holding = false; D.setFillOpen(false); waterSnd.set(0);
          J.kalite -= 25; S.p = 1.5; D.setPressure(1.5);
          D.spray(HS['k-emniyet'].pos, 0.8);
          bigText('FAZLA BASTIN!', 'kotu', 'Basınç 2,5 barı geçti. Fazlası boşaltıldı.', 1700);
          return stepDone(null, 600);
        }
      } else { D.setFillOpen(false); waterSnd.set(0); }
      setGauge(S.p / 4, `${bar(S.p)} bar`);
    } else if (sd.model === 'basincDusur') {
      if (S.holding) {
        S.p = Math.max(0.2, S.p - 0.45 * dt); D.setPressure(S.p); D.setBleed(3);
        P.setTwist(1.4 * turnSign(S.focus)); waterSnd.set(0.55);
        ring(Math.max(0, Math.min(1, (3.2 - S.p) / 1.8)));
        if (S.p <= 0.6) {
          S.holding = false; waterSnd.set(0); D.setBleed(0);
          J.kalite -= 15; bigText('ÇOK DÜŞTÜ!', 'kotu', 'Basınç 1 barın altına indi. Kombiye tekrar su basılmalı.', 1500);
          S.p = 1.3; D.setPressure(1.3);
          return stepDone(null, 600);
        }
      } else { waterSnd.set(0); D.setBleed(0); P.setTwist(0); }
      setGauge(S.p / 4, `${bar(S.p)} bar`);
    } else if (sd.model === 'hava') {
      if (S.holding) {
        S.ht += dt; P.setTwist(Math.min(1.8, S.ht * 3) * turnSign(S.focus));
        const a = J.v.hava;
        const ph = S.ht < a ? 1 : S.ht < a + 0.5 ? 2 : 3;
        D.setBleed(ph);
        if (ph === 1) { hiss.set(0.8, 5200); hint('🔊 <b>Fısss…</b> hava çıkıyor'); }
        else if (ph === 2) { hiss.set(0.5, 2500); hint('🔊 <b>Fokur fokur…</b> hava bitiyor'); }
        else { hiss.set(0.2, 900); hint('💧 <b>Su geldi!</b> Hemen bırak!'); if (S.ht > a + 1.6) release(); }
      }
    } else if (sd.model === 'vakum') {
      if (S.holding) { S.mic = 300 + (S.mic - 300) * Math.exp(-dt * 1.35); pumpSnd.set(0.7); D.setPumpRun(true); }
      else { pumpSnd.set(0); D.setPumpRun(false); if (S.mic < 20000) S.mic = Math.min(20000, S.mic + dt * 15); }
      const vk = vacK(S.mic);
      D.setManiNeedle(1 - vk);
      setGauge(vk, `${fmt(S.mic)} mikron`);
    } else if (sd.model === 'sarj') {
      if (S.holding) {
        S.g += dt * (S.target * 0.26); hiss.set(0.4, 1800);
        if (S.g > S.target * 1.06) {
          S.holding = false; hiss.set(0);
          J.kalite -= 25; bigText('FAZLA GAZ!', 'kotu', 'Etiket değerini geçtin. Süre ve gaz kaybı.', 1700);
          G.time -= 4; return stepDone(null, 600);
        }
      } else hiss.set(0);
      const gk = S.g / (S.target * 1.2);
      D.setManiNeedle(gk);
      setGauge(gk, `${Math.round(S.g)} g`); D.drawScale(S.g);
    }
  }

  function release(silent = false) {
    if (!S?.holding) return;
    S.holding = false;
    hiss.set(0); waterSnd.set(0); pumpSnd.set(0);
    D.setFillOpen(false); D.setPumpRun(false);
    const sd = S.sd;
    if (sd.model === 'hava' || sd.model === 'basincDusur') { D.setBleed(0); P.setTwist(0); }
    if (silent) return;
    if (sd.model === 'basinc') {
      if (S.p < 1.0) { hint('Basınç hâlâ <b>düşük</b> (1 barın altı). Biraz daha basılı tut.'); return; }
      if (S.p > 1.6) { J.kalite -= 10; info('Biraz fazla oldu: hedef <b>1–1,5 bar</b>.', 1800); }
      return stepDone(`Basınç <b>${bar(S.p)} bar</b> ✓`, 500);
    }
    if (sd.model === 'basincDusur') {
      if (S.p > 1.7) { hint(`Basınç hâlâ <b>${bar(S.p)} bar</b> (yüksek). Biraz daha tahliye et.`); return; }
      if (S.p < 1.0) { J.kalite -= 12; info('Biraz fazla boşalttın: hedef <b>1,2–1,5 bar</b>.', 1700); }
      return stepDone(`Basınç <b>${bar(S.p)} bar</b> — normal ✓`, 500);
    }
    if (sd.model === 'hava') {
      const a = J.v.hava;
      if (S.ht < a + 0.3) { J.kalite -= 10; S.ht = Math.max(0, S.ht - 0.2); hint('Hava <b>bitmeden</b> kapattın. Tekrar basılı tut.'); sfx.yanlis(); return; }
      if (S.ht > a + 1.3) { J.kalite -= 15; bigText('YERE SU AKTI', 'kotu', 'Su gelince hemen kapatılır.', 1400); }
      return stepDone('Hava alındı ✓', 500);
    }
    if (sd.model === 'vakum') {
      if (S.mic > 500) { J.kalite -= 10; sfx.yanlis(); hint(`<b>${fmt(S.mic)} mikron</b>: <b>500 altına</b> in.`); return; }
      return stepDone(`Vakum <b>${fmt(S.mic)} mikron</b> ✓`, 500);
    }
    if (sd.model === 'sarj') {
      if (S.g < S.target * 0.97) { hint(`Terazi <b>${Math.round(S.g)} g</b>. Hedef <b>${S.target} g</b>: biraz daha.`); return; }
      if (S.g > S.target * 1.03) J.kalite -= 10;
      return stepDone(`Şarj <b>${Math.round(S.g)} g</b> ✓`, 500);
    }
  }

  // ------------------------------------------------------------ Interact with a 3D part in Free-Walk mode
  function interactPart(id) {
    if (!id) return false;
    if (G.phase === 'teshis') { inspect(id); return true; }
    if (G.phase === 'adim' && S && !S.busy && !S.focus) {
      const sd = S.sd;
      sfx.click();
      if (sd.guvenlik && !targets(sd).includes(id)) {
        violate();
        if (S && ACTION.includes(S.sd.tip) && targets(S.sd).includes(id)) focus(id);
        return true;
      }
      if (!ACTION.includes(sd.tip)) return false;
      focus(id);
      return true;
    }
    return false;
  }

  // ------------------------------------------------------------ Input: Hybrid FPS (WASD + MouseLook/Drag + Mobile Joystick + Close-Up Gestures)
  const cv = renderer.domElement;
  const keys = {};
  const joy = { active: false, id: null, dx: 0, dy: 0 };
  const ptr = { down: false, lookDrag: false, moved: 0, startX: 0, startY: 0, lastX: 0, lastY: 0 };

  const onKeyDown = e => {
    if (e.repeat) return;
    const k = e.code;
    keys[k] = true;
    if (G.phase === 'intro' || G.phase === 'bitti') return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) {
      player.glideTo = null;
    }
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
    const nextIdx = (curIdx + (e.deltaY > 0 ? 1 : -1) + ALETLER.length) % ALETLER.length;
    pickTool(ALETLER[nextIdx].id);
  };
  const onLockChange = () => {
    isLocked = document.pointerLockElement === cv;
    fpsLockBtn.style.display = isLocked ? 'none' : '';
  };

  // Mobile virtual joystick events
  joyEl.addEventListener('pointerdown', e => {
    e.stopPropagation();
    joy.active = true; joy.id = e.pointerId;
    try { joyEl.setPointerCapture(e.pointerId); } catch {}
    updateJoy(e.clientX, e.clientY);
  });
  joyEl.addEventListener('pointermove', e => { if (joy.active && e.pointerId === joy.id) { e.stopPropagation(); updateJoy(e.clientX, e.clientY); } });
  const endJoy = e => { if (joy.active && e.pointerId === joy.id) { joy.active = false; joy.dx = joy.dy = 0; joyKnob.style.transform = ''; } };
  joyEl.addEventListener('pointerup', endJoy); joyEl.addEventListener('pointercancel', endJoy);
  function updateJoy(cx, cy) {
    const r = joyEl.getBoundingClientRect();
    const maxR = r.width * 0.36;
    let dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
    joy.dx = dx / maxR; joy.dy = dy / maxR;
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    player.glideTo = null;
  }

  const onDown = e => {
    if (activeModal) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    ptr.down = true; ptr.moved = 0;
    ptr.startX = ptr.lastX = e.clientX; ptr.startY = ptr.lastY = e.clientY;

    if (camMode.type === 'free') {
      // If pointer-locked FPS mode, left click immediately interacts with the looked-at part!
      if (isLocked) {
        if (aimedId) interactPart(aimedId);
        else P.triggerUse();
        return;
      }
      ptr.lookDrag = true;
      try { cv.setPointerCapture(e.pointerId); } catch {}
      return;
    }

    // Focus close-up precision work mode
    if (G.phase !== 'adim' || !S || S.busy || !S.focus) return;
    try { cv.setPointerCapture(e.pointerId); } catch {}
    if (S.armT < ARM) return;
    S.gesture = true; S.press = 0;
    if (S.sd.tip === 'tut') { S.holding = true; if (S.sd.model === 'hava') hiss.set(0.8); }
  };

  const onMove = e => {
    if (camMode.type === 'free') {
      if (isLocked) {
        const sens = 0.0022;
        player.yaw -= e.movementX * sens;
        player.pitch = THREE.MathUtils.clamp(player.pitch - e.movementY * sens, -1.25, 1.25);
        player.glideTo = null;
        P.addLookDelta(e.movementX, e.movementY);
        return;
      }
      if (ptr.down && ptr.lookDrag) {
        const dx = e.clientX - ptr.lastX, dy = e.clientY - ptr.lastY;
        ptr.lastX = e.clientX; ptr.lastY = e.clientY;
        ptr.moved += Math.hypot(dx, dy);
        if (ptr.moved > 5) {
          const sens = coarse ? 0.0042 : 0.0032;
          player.yaw -= dx * sens;
          player.pitch = THREE.MathUtils.clamp(player.pitch - dy * sens, -1.25, 1.25);
          player.glideTo = null;
          P.addLookDelta(dx, dy);
        }
      }
      return;
    }

    // Focus precision repair drag
    if (!ptr.down || !S?.gesture) return;
    const sd = S.sd;
    const dx = e.clientX - ptr.lastX; ptr.lastX = e.clientX;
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
      if (S.thr > 1.05) { S.thr -= 1.05; sfx.click(); }
      S.tw = -want * S.thr * sg; P.setTwist(S.tw);
      const k = S.acc / (sd.tur * Math.PI * 2);
      if (sd.tork) {
        setGauge(k / 1.12, k < 0.8 ? 'sık…' : k <= 1 ? '<b>TAMAM</b> bırak' : 'FAZLA!');
        if (k > 1.12) {
          S.gesture = false; ptr.down = false; J.kalite -= 25;
          bigText('FAZLA SIKTIN!', 'kotu', 'Conta / havşa ezildi. Yenisiyle tekrar yapıldı.', 1700); sfx.kirilma();
          return stepDone(null, 700);
        }
      } else {
        setGauge(k, `%${Math.min(100, Math.round(k * 100))}`);
        if (k >= 1) { S.gesture = false; return stepDone(null, 700); }
      }
    } else if (sd.tip === 'temizle') {
      S.sp = Math.max(-0.045, Math.min(0.045, S.sp + (dx / W) * 0.15)); P.sponge(S.sp);
      if (Math.random() < 0.22) D.foamPuff(D.focusPoint(S.focus), true);
      S.dirt = Math.max(0, S.dirt - Math.abs(dx) / (W * 3.1));
      if (J.def.id === 'klima-filtre') D.setDust(S.dirt);
      else if (J.def.id === 'klima-drenaj') D.setDrain(S.dirt);
      else D.setGunk(S.dirt);
      setGauge(1 - S.dirt, `%${Math.round((1 - S.dirt) * 100)}`);
      waterSnd.set(0.35);
      if (S.dirt <= 0.04) { S.gesture = false; waterSnd.set(0); D.setDust(0); D.setDrain(0); D.setGunk(0); return stepDone('Tertemiz ✓', 500); }
    }
  };

  const onUp = e => {
    const wasTap = ptr.down && ptr.lookDrag && ptr.moved < 9;
    ptr.down = false; ptr.lookDrag = false; waterSnd.set(0);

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
        if (k >= 0.8) return stepDone('Tam kıvamında sıkıldı ✓', 600);
        hint('Biraz daha <b>sık</b>: göstergede yeşil bölgeye gel.');
      }
    }
  };

  cv.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('wheel', onWheel, { passive: true });
  document.addEventListener('pointerlockchange', onLockChange);

  function cleanupInput() {
    unlockPointer();
    cv.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('wheel', onWheel);
    document.removeEventListener('pointerlockchange', onLockChange);
  }

  // ------------------------------------------------------------ Scoring
  function addScore(n) { G.score += n; scoreEl.textContent = fmt(G.score); comboEl.textContent = G.combo > 1 ? `KOMBO ×${G.combo}` : ''; }
  function finishJob() {
    G.phase = 'rapor';
    if (camMode.type === 'focus') exitFocusToFree();
    D.setHighlight([]); gauge('', false); hint(null); prompt(null); P.hide(); backBtn.style.display = 'none';
    const def = J.def;
    const used = G.elapsed - J.t0;
    const q = Math.max(0, Math.min(100, J.kalite));
    const base = (600 * def.zorluk * q) / 100;
    const bonus = Math.max(0, def.par - used) * 25 * def.zorluk;
    let total = (base + bonus) * G.combo;
    if (J.isgHit) total *= 0.5;
    total = Math.round(total);
    G.jobs++; G.qualities.push(q);
    if (isPractice) finishPracticeBtn.style.display = '';
    if (q < 50) G.failed++;
    if (q < 90 || J.isgHit) G.ders.add(def.ders);
    addScore(total);
    const good = q >= 80 && !J.isgHit;
    if (good) { G.combo = Math.min(3, G.combo + 0.5); G.maxCombo = Math.max(G.maxCombo, G.combo); } else G.combo = 1;
    addScore(0);
    sfx.saglam();
    bigText(q >= 80 ? 'TAMİR EDİLDİ' : 'İŞ BİTTİ', q >= 80 ? 'iyi' : 'sari', `Müşteri memnuniyeti %${Math.round(q)}`, 1450);
    reportEl.innerHTML = '';
    reportEl.append(h('div', { class: 'hud-kutu' },
      h('h4', {}, def.ad),
      h('div', { class: 'kalite', style: { color: q >= 80 ? 'var(--ok)' : q >= 50 ? 'var(--accent)' : 'var(--bad)' } }, `%${Math.round(q)} ${J.isgHit ? '· İSG ✗' : ''}`),
      h('div', { class: 'kusur' }, h('b', {}, `+${fmt(total)} puan`), bonus > 0 ? ' · hız bonusu' : '')));

    insightCard?.remove();
    const how = TESISAT_HOW_IT_WORKS[def.id] || { baslik: def.ad, metin: def.ders };
    const nextJob = () => {
      insightCard?.remove(); insightCard = null;
      if (reportEl.firstChild) reportEl.innerHTML = '';
      if (G.phase === 'rapor') startJob();
    };
    insightCard = h('div', { class: 't-nasil-kart' },
      h('div', { class: 'n-ust' },
        h('span', { class: 'n-baslik' }, '💧 NASIL ÇALIŞIR? · ' + how.baslik),
        h('button', { class: 'btn kucuk', onclick: () => { sfx.click(); nextJob(); } }, 'Sonraki Çağrı →')),
      h('p', { html: how.metin }));
    document.body.append(insightCard);
    if (!isPractice) {
      setTimeout(() => { if (G.phase === 'rapor') nextJob(); }, 3400);
    }
  }

  // ------------------------------------------------------------ Intro Card
  function showIntro() {
    const card = h('div', { class: 'ayar-kart' }, h('div', { class: 'kart' },
      h('div', { class: 'alt-baslik' }, `Tesisat Teknolojisi · ${isPractice ? 'Öğrenme Modu (Süresiz)' : `Usta Yarışması (${Math.round(config.sure / 60)} dk)`}`),
      h('h2', {}, 'Acil Servis — Evde 3D Tamirat'),
      h('p', {}, isPractice
        ? 'Süre stresi olmadan tüm daireyi gez: klimayı tazyikli suyla yıka, PTFE teflon bant sar, kombi basıncını ayarla, sistemlerin nasıl çalıştığını öğren!'
        : `${Math.round(config.sure / 60)} dakikada arızaları incele, tazyikli yıkama ve hassas torkla tamir edip haftalık tabloya gir!`),
      h('ol', { class: 'ders-listesi' },
        h('li', { html: '<b>Tek Dokunuş İstasyonlar:</b> Üstteki <b>Klima · Kombi · Lavabo · Petek · Balkon</b> düğmeleriyle anında geç (PC\'de <b>WASD</b> serbest yürüyüş).' }),
        h('li', { html: '<b>Etkileşimli Mini Oyunlar:</b> Klima filtresi/drenajı/sifonda <b>tazyikli su yıkama</b>, rakorda <b>PTFE teflon bant sarımı</b>, kombide <b>manometre bar ayarı</b>!' }),
        h('li', { html: '<b>İSG Altın Kuralları:</b> Su işinde önce <b>vana</b>, elektrikte önce <b>fiş</b>, klima gazında <b>eldiven + gözlük</b>!' })),
      h('button', { class: 'btn tam', onclick: () => { card.remove(); sfx.click(); startJob(); } }, isPractice ? '🎓 Daireye Gir (Süresiz)' : '⚡ Yarışmayı Başlat')));
    document.body.append(card);
    return card;
  }
  const introCard = showIntro();

  // ------------------------------------------------------------ Main Update Loop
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
      if (S.sprayT > 0) { S.sprayT -= dt; if (Math.random() < 0.7) D.foamPuff(D.focusPoint(S.focus), true); }
    }
    if (centerTimer > 0) { centerTimer -= dt; if (centerTimer <= 0) centerEl.innerHTML = ''; }
    if (infoTimer > 0) { infoTimer -= dt; if (infoTimer <= 0) infoEl.style.display = 'none'; }

    D.update(dt);

    // ---- Camera Update: Free House-Flipper FPS vs Precision Close-Up Focus
    let moveSpeed = 0;
    const inFree = camMode.type === 'free';
    stationBar.style.display = inFree && (G.phase === 'teshis' || G.phase === 'adim') && !cardEl && !activeModal ? '' : 'none';
    fpsBar.style.display = inFree && G.phase === 'adim' && !cardEl && !activeModal ? '' : 'none';

    if (inFree) {
      let mx = 0, mz = 0;
      if (!cardEl && !activeModal && G.phase !== 'intro' && G.phase !== 'bitti') {
        if (keys.KeyW || keys.ArrowUp) mz -= 1;
        if (keys.KeyS || keys.ArrowDown) mz += 1;
        if (keys.KeyA || keys.ArrowLeft) mx -= 1;
        if (keys.KeyD || keys.ArrowRight) mx += 1;
      }
      if (Math.hypot(mx, mz) > 0.05) {
        player.glideTo = null;
        const len = Math.max(1, Math.hypot(mx, mz));
        mx /= len; mz /= len;
        _fwd.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
        _right.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
        _move.set(0, 0, 0).addScaledVector(_fwd, -mz).addScaledVector(_right, mx);
        player.pos.addScaledVector(_move, WALK_SPEED * dt);
        player.pos.y = EYE_Y;
        D.collide(player.pos);
        moveSpeed = WALK_SPEED;
      } else if (player.glideTo) {
        const k = 1 - Math.pow(0.0008, dt);
        player.pos.lerp(player.glideTo.pos, k);
        const yp = yawPitchToward(player.pos, player.glideTo.lookAt);
        const dy = shortestAngle(player.yaw, yp.yaw);
        const dp = yp.pitch - player.pitch;
        player.yaw += dy * k;
        player.pitch += dp * k;
        if (player.pos.distanceTo(player.glideTo.pos) < 0.03 && Math.abs(dy) < 0.02 && Math.abs(dp) < 0.02) {
          player.pos.copy(player.glideTo.pos); player.yaw = yp.yaw; player.pitch = yp.pitch;
          player.glideTo = null;
        }
      }

      // Natural head-bob & footsteps while walking
      const walkK = Math.min(1, moveSpeed / WALK_SPEED);
      walkPh += dt * 9.5 * walkK;
      const bobY = Math.sin(walkPh) * 0.026 * walkK;
      const bobX = Math.cos(walkPh * 0.5) * 0.012 * walkK;
      if (walkK > 0.3 && Math.sin(walkPh) < -0.92 && !stepLatch) { stepLatch = true; D.footstep(); }
      if (Math.sin(walkPh) > 0) stepLatch = false;

      _euler.set(player.pitch, player.yaw, Math.cos(walkPh * 0.5) * 0.008 * walkK);
      camera.quaternion.setFromEuler(_euler);
      camera.position.set(player.pos.x + bobX, player.pos.y + bobY, player.pos.z);

      // Center-screen House Flipper raycast targeting
      const ids = activePickIds();
      const showReticle = G.phase !== 'intro' && G.phase !== 'bitti' && !cardEl;
      reticleEl.classList.toggle('acik', showReticle);
      aimedId = showReticle ? pickAt(null, null, ids) : null;
      D.setAimed(aimedId);
      reticleEl.classList.toggle('hedef', !!aimedId);
      if (aimedId) {
        const verb = G.phase === 'teshis' ? 'İncele' : (TIKLA_AD[S?.sd?.anim] || 'Çalış');
        reticleLabel.innerHTML = `<span class="tus-k">TIK / E</span><b>${HS[aimedId].ad}</b> — ${verb}`;
      }
      P.updateViewmodel(dt, moveSpeed, tAll);
    } else {
      reticleEl.classList.remove('acik', 'hedef');
      D.setAimed(null);
      const k = 1 - Math.pow(0.0025, dt);
      focusCam.pos.lerp(focusCam.targetPos, k);
      focusCam.look.lerp(focusCam.targetLook, k);
      camera.position.copy(focusCam.pos);
      camera.lookAt(focusCam.look);
    }

    D.updateOutline(camera.position, tAll);
  }

  let ended = false;
  function endGame() {
    if (ended) return; ended = true;
    G.phase = 'bitti';
    unlockPointer();
    hiss.stop(); waterSnd.stop(); pumpSnd.stop();
    cardEl?.remove(); D.setHighlight([]); hint(null); gauge('', false); prompt(null); P.hide(); backBtn.style.display = 'none';
    reticleEl.classList.remove('acik');
    bigText('SÜRE DOLDU', 'sari', '', 1500);
    sfx.bitis();
    const avg = G.qualities.length ? G.qualities.reduce((a, b) => a + b, 0) / G.qualities.length : 0;
    const stats = { parca: G.jobs, kopan: G.failed, isgIhlal: G.isg, ortKalite: Math.round(avg), maxKombo: G.maxCombo, ayarYanlis: G.wrongDiag };
    const dersler = [...G.ders].slice(0, 4);
    if (!dersler.length) dersler.push('Temiz iş! Önce incele, sonra güvenli ve doğru sırayla tamir et. Gerçek serviste de sır bu.');
    setTimeout(() => {
      cleanupInput();
      onFinish({
        gameId: config.id, score: G.score, stats,
        ozet: [['Biten iş', G.jobs], ['Ort. memnuniyet', '%' + Math.round(avg)], ['Yanlış teşhis', G.wrongDiag], ['İSG ihlali', G.isg], ['En iyi kombo', '×' + G.maxCombo]],
        dersler,
      });
    }, 1600);
  }

  function resize(w, hgt) {
    camera.aspect = w / hgt;
    camera.fov = w < hgt ? 72 : 62;
    camera.updateProjectionMatrix();
    reaim();
  }

  function dispose() {
    cleanupInput();
    activeModal?.close?.(); insightCard?.remove();
    hiss.stop(); waterSnd.stop(); pumpSnd.stop();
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
    window.__servis = {
      G, player, phase: () => G.phase, job: () => J && { id: J.def.id, step: J.step, v: J.v, kalite: J.kalite },
      step: () => S && { ...S.sd, hedefler: targets(S.sd), focus: S.focus, armed: !!S.focus && S.armT >= ARM, busy: !!S.busy },
      cam: () => camMode,
    };
  }

  return { scene, camera, update, resize, dispose };
}
