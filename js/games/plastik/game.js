// Plastik Teknolojisi: Seri Üretim — Full Interactive 3D Injection Molding Workshop!
// Supports Dual Modes (Öğrenme Modu Süresiz + Usta Yarışması), One-Tap Mobile Station Camera Bar,
// Direct 3D Machine Clicking + Bottom Step Belt, İSG Safety Door Interlock & "Nasıl Çalışır?" Cards.
import * as THREE from 'three';
import { h, fmt, BULENT_SVG } from '../../core/ui.js';
import { unlockAudio, sfx, sfx2 } from '../../core/audio.js';
import { getEnv } from '../../core/pbr.js';
import { siparisSirasi, POLIMERLER } from './gorevler.js';
import { buildPlastikScene, PLASTIK_VIEWS } from './sahne.js';
import { PLASTIK_CSS, openResinLoader, openMoldPrep, openPlcPanel, openCaliperQC, openDefectInspector, openPurgeMiniGame } from './minigames.js';

export function createGame({ renderer, env, profile, config, mode = 'egitim', onExit, onFinish }) {
  const isPractice = mode === 'egitim';
  const scene = new THREE.Scene();
  scene.environment = getEnv(renderer, 'workshop');
  scene.environmentIntensity = 0.85;

  const camera = new THREE.PerspectiveCamera(58, 1, 0.05, 110);
  scene.add(camera);

  // Crisp sunlit factory lighting
  scene.add(new THREE.HemisphereLight(0xf2f8ff, 0x4d5866, 1.0));
  const sun = new THREE.DirectionalLight(0xfff6e8, 2.1);
  sun.position.set(4.5, 8.2, 7.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.5, far: 26 });
  sun.shadow.bias = -0.00045;
  scene.add(sun);

  const styleEl = document.createElement('style'); styleEl.id = 'plastik-css'; styleEl.textContent = PLASTIK_CSS; document.head.append(styleEl);
  const D = buildPlastikScene(scene, renderer);

  // Smooth Camera Rig (Mobile-first snag-free station gliding + free orbit-look drag!)
  const camPos = new THREE.Vector3(...PLASTIK_VIEWS.genel.pos);
  const camLook = new THREE.Vector3(...PLASTIK_VIEWS.genel.look);
  const targetPos = camPos.clone();
  const targetLook = camLook.clone();
  let yawOffset = 0, pitchOffset = 0;

  function goStation(key) {
    const v = PLASTIK_VIEWS[key] || PLASTIK_VIEWS.genel;
    targetPos.set(...v.pos); targetLook.set(...v.look);
    yawOffset = 0; pitchOffset = 0;
    for (const k in stBtns) stBtns[k].classList.toggle('aktif', k === key);
  }

  // ---- HUD
  const hud = h('div', { class: 'pl-hud' });
  const timeEl = h('div', { class: 'hud-kutu sure' }, isPractice ? '∞' : config.sure);
  const scoreEl = h('div', { class: 'p' }, '0');
  const comboEl = h('div', { class: 'kombo' }, isPractice ? 'ÖĞRENME' : '');
  const jobEl = h('div', { class: 'hud-kutu parca-ad' }, '');
  const finishPracticeBtn = h('button', { class: 'cikis', style: { display: 'none', position: 'static', marginTop: '0', background: 'rgba(63,216,134,.22)', borderColor: '#3fd886', color: '#a8f8cc' }, onclick: () => endGame() }, '✓ Bitir');
  const exitBtn = h('button', { class: 'cikis', style: { position: 'static', marginTop: '0' }, onclick: () => { cleanup(); onExit(); } }, '✕ Çık');
  hud.append(h('div', { class: 'pl-ust' }, h('div', {}, timeEl, h('div', { style: { display: 'flex', gap: '5px', marginTop: '5px' } }, exitBtn, finishPracticeBtn)), jobEl, h('div', { class: 'hud-kutu puan-k' }, scoreEl, comboEl)));

  const hintEl = h('div', { class: 'pl-ipucu', style: { display: 'none' } });
  const ST_LIST = [['genel', '🏭 Genel'], ['huni', '🧪 Huni'], ['kalip', '⚙️ Kalıp & Kapı'], ['plc', '🖥️ PLC Panel'], ['kalite', '📏 Kalite']];
  const stBtns = {};
  const stBar = h('div', { class: 'pl-istasyon', style: { display: 'none' } }, ST_LIST.map(([k, l]) => {
    const b = h('button', { onclick: () => { sfx.click(); goStation(k); } }, l);
    stBtns[k] = b; return b;
  }));

  // 5-Step Production Action Bar (allows tapping either the 3D machine part OR the clean bottom step button!)
  const STEPS = [
    { id: 'huni', em: '🧪', ad: '1. Granül', target: 'p-huni', gorus: 'huni' },
    { id: 'kalip', em: '🫧', ad: '2. Kalıp', target: 'p-kalip', gorus: 'kalip' },
    { id: 'kapak', em: '🛡️', ad: '3. Kapı', target: 'p-kapak', gorus: 'kalip' },
    { id: 'plc', em: '🖥️', ad: '4. PLC Bas', target: 'p-plc', gorus: 'plc' },
    { id: 'kalite', em: '📏', ad: '5. Kumpas', target: 'p-kalite', gorus: 'kalite' },
  ];
  const stepBtns = {};
  const stepBar = h('div', { class: 'pl-adim-serit', style: { display: 'none' } }, STEPS.map(s => {
    const b = h('button', { class: 'pl-adim-btn', onclick: () => triggerHotspot(s.target) }, h('span', { class: 'em' }, s.em), h('span', {}, s.ad));
    stepBtns[s.id] = b; return b;
  }));

  const centerEl = h('div', { class: 'mesaj-orta' });
  const flash = h('div', { class: 'flas' });
  hud.append(hintEl, stBar, stepBar, centerEl);
  document.body.append(flash, hud);

  let centerTimer = 0;
  function bigText(text, cls = '', sub = '', ms = 1400) {
    centerEl.innerHTML = '';
    centerEl.append(h('div', { class: 'servis-banner ' + cls }, text));
    if (sub) centerEl.append(h('div', {}, h('div', { class: 'servis-banner-alt', html: sub })));
    centerTimer = ms / 1000;
  }

  // ---- Game State
  const orders = siparisSirasi(24);
  let orderIdx = 0;
  const G = { phase: 'intro', time: config.sure, elapsed: 0, score: 0, combo: 1, maxCombo: 1, jobs: 0, failed: 0, isg: 0, qualities: [], ders: new Set() };
  let O = null; // current order state
  let activeModal = null;
  let insightCard = null;

  function addScore(n) { G.score += n; scoreEl.textContent = fmt(G.score); comboEl.textContent = G.combo > 1 ? `KOMBO ×${G.combo}` : (isPractice ? 'ÖĞRENME' : ''); }

  function updateStepUI() {
    if (!O) return;
    const isKusur = O.def.senaryo === 'kusur';
    const isPurge = O.def.senaryo === 'purge';
    const map = isKusur ? [
      { id: 'huni', hs: ['p-kalite'], msg: `<b>Kusur Avı (1/3):</b> Konveyördeki <b>hatalı parçayı incele</b> ve ${O.def.kusurAd} sebebini teşhis et!` },
      null, null,
      { id: 'plc', hs: ['p-plc'], msg: '<b>Kusur Avı (2/3):</b> <b>PLC Panelini</b> aç, hatalı parametreyi düzeltip temiz deneme baskısı al!' },
      { id: 'kalite', hs: ['p-kalite'], msg: '<b>Kusur Avı (3/3):</b> Düzeltilen parçanın çapağını al ve <b>Dijital Kumpasla</b> onayla!' },
    ] : isPurge ? [
      { id: 'huni', hs: ['p-huni'], msg: `<b>Renk Değişimi (1/3):</b> <b>Huniye</b> tıkla — eski siyah artıkları temizleyip (Purge) yeni ${O.def.polimer} yükle!` },
      null, null,
      { id: 'plc', hs: ['p-plc'], msg: `<b>Renk Değişimi (2/3):</b> <b>PLC Panelinde</b> ${O.def.polimer} reçetesini ayarla ve temiz baskıyı başlat!` },
      { id: 'kalite', hs: ['p-kalite'], msg: '<b>Renk Değişimi (3/3):</b> Çıkan saf parçayı <b>Dijital Kumpasla</b> ölç ve onayla!' },
    ] : [
      { id: 'huni', hs: ['p-huni'], msg: `<b>Adım 1:</b> <b>Hammadde Hunisine</b> tıkla — ${O.def.ad} için doğru polimer granülünü seçip doldur.` },
      { id: 'kalip', hs: ['p-kalip'], msg: '<b>Adım 2:</b> <b>Çelik Kalıba</b> tıkla — kalıp boşluğunu temizleyip silikon kalıp ayırıcı uygula.' },
      { id: 'kapak', hs: ['p-kapak', 'p-plc'], msg: '<b>Adım 3 (İSG!):</b> Baskı öncesi <b>Emniyet Kapısını kapat</b>! Sonra PLC panelinden baskı başlat.' },
      { id: 'plc', hs: ['p-plc'], msg: '<b>Adım 4:</b> <b>PLC Kontrol Paneline</b> tıkla — sıcaklık, basınç ve soğutma süresini ayarlayıp enjeksiyon bas.' },
      { id: 'kalite', hs: ['p-kalite'], msg: '<b>Adım 5:</b> Konveyördeki parçaya (<b>Kalite Kontrol</b>) tıkla — çapak al ve <b>Dijital Kumpasla</b> ölç!' },
    ];
    const cur = map[O.step];
    if (!cur) return;
    hintEl.style.display = ''; hintEl.innerHTML = cur.msg;
    D.setHighlight(cur.hs);
    // Update bottom step bar visibility & labels cleanly for each scenario type!
    stepBtns.huni.querySelector('span:last-child').textContent = isKusur ? '1. Kusur' : (isPurge ? '1. Purge' : '1. Granül');
    stepBtns.kalip.style.display = (isKusur || isPurge) ? 'none' : '';
    stepBtns.kapak.style.display = (isKusur || isPurge) ? 'none' : '';
    STEPS.forEach((s, i) => {
      stepBtns[s.id].classList.toggle('tamam', i < O.step);
      stepBtns[s.id].classList.toggle('hedef', i === O.step);
    });
  }

  function startOrder() {
    if (G.phase === 'bitti') return;
    insightCard?.remove(); insightCard = null;
    const def = orders[orderIdx++ % orders.length];
    const poly = POLIMERLER.find(p => p.id === def.polimer) || POLIMERLER[0];
    O = { def, step: 0, kalite: 100, isgHit: false, t0: G.elapsed, polymerHex: poly.hex, busy: false };
    D.resetOrder();
    D.setResinColor(poly.renk);
    if (def.senaryo !== 'kurulum') D.fillHopper();
    G.phase = 'oyun';
    stBar.style.display = ''; stepBar.style.display = '';
    jobEl.innerHTML = `${def.ad}<small>${def.polimer} · ±${def.tolMm} mm</small>`;
    sfx2.telefon?.();
    goStation(def.senaryo === 'kusur' ? 'kalite' : 'huni');
    updateStepUI();
  }

  function triggerSafetyViolation() {
    G.isg++; O.isgHit = true; O.kalite = Math.max(20, O.kalite - 30);
    flash.classList.remove('vur'); void flash.offsetWidth; flash.classList.add('vur');
    sfx.bulent(); sfx2.kivilcim?.();
    const b = h('div', { class: 'bulent', html: BULENT_SVG }, h('div', { class: 'balon' },
      'Kapı açıkken basayım ne olacak, hemen çıkar parça!',
      h('small', {}, 'İSG İhlali! 120 tonluk enjeksiyon presi emniyet kapısı kapalı olmadan çalıştırılmaz!')));
    document.body.append(b); setTimeout(() => b.remove(), 3400);
    goStation('kalip');
  }

  function triggerHotspot(id) {
    if (G.phase !== 'oyun' || !O || O.busy || activeModal) return;
    unlockAudio();
    sfx.click();

    // Step 0: Kurulum -> Resin Loader | Kusur -> Defect Inspector | Purge -> Cylinder Purge!
    if (O.step === 0) {
      if (O.def.senaryo === 'kusur') {
        goStation('kalite');
        activeModal = openDefectInspector({
          order: O.def,
          onWrong: () => { O.kalite -= 12; },
          onComplete: () => { activeModal = null; O.step = 3; goStation('plc'); updateStepUI(); },
        });
        return;
      }
      if (O.def.senaryo === 'purge') {
        goStation('huni');
        activeModal = openPurgeMiniGame({
          order: O.def, newHex: O.polymerHex,
          onComplete: () => { activeModal = null; D.fillHopper(); O.step = 3; goStation('plc'); updateStepUI(); },
        });
        return;
      }
      if (id !== 'p-huni') { goStation('huni'); return; }
      goStation('huni');
      activeModal = openResinLoader({
        order: O.def,
        onWrong: () => { O.kalite -= 12; },
        onComplete: (poly) => {
          activeModal = null;
          O.polymerHex = poly.hex;
          D.setResinColor(poly.renk);
          D.fillHopper();
          O.step = 1;
          D.setDoorOpen(true);
          D.setMoldOpen(true);
          goStation('kalip');
          updateStepUI();
        },
      });
      return;
    }

    // Step 1: Mold Clean & Release Spray
    if (O.step === 1) {
      if (id !== 'p-kalip') { goStation('kalip'); return; }
      goStation('kalip');
      activeModal = openMoldPrep({
        order: O.def,
        onComplete: () => {
          activeModal = null;
          O.step = 2;
          goStation('kalip');
          updateStepUI();
        },
      });
      return;
    }

    // Step 2: Close Safety Door (İSG!) — if user jumps straight to PLC, catch them with Bülent Usta!
    if (O.step === 2) {
      if (id === 'p-kapak') {
        D.setDoorOpen(false);
        sfx.dogru();
        O.step = 3;
        goStation('plc');
        updateStepUI();
      } else if (id === 'p-plc') {
        triggerSafetyViolation();
      } else {
        goStation('kalip');
      }
      return;
    }

    // Step 3: PLC Parameters + Live 3D Hydraulic Injection Cycle!
    if (O.step === 3) {
      if (id !== 'p-plc') { goStation('plc'); return; }
      goStation('plc');
      activeModal = openPlcPanel({
        order: O.def,
        doorClosed: D.st.doorClosed,
        initial: O.def.baslangicPlc || null,
        onSafetyViolation: () => { activeModal = null; triggerSafetyViolation(); },
        onComplete: ({ temp, bar, cool, perfect }) => {
          activeModal = null;
          if (!perfect) O.kalite -= 22;
          O.busy = true;
          goStation('genel');
          hintEl.innerHTML = '⚡ <b>120 Ton Hidrolik Pres Çalışıyor...</b> Kalıp kilitleniyor, eriyik enjekte ediliyor!';
          D.setHighlight([]);
          D.runInjectionCycle(temp, bar, cool, () => {
            O.busy = false;
            O.step = 4;
            goStation('kalite');
            updateStepUI();
          });
        },
      });
      return;
    }

    // Step 4: Deburring + Digital Vernier Caliper QC!
    if (O.step === 4) {
      if (id !== 'p-kalite') { goStation('kalite'); return; }
      goStation('kalite');
      activeModal = openCaliperQC({
        order: O.def,
        polymerHex: O.polymerHex,
        onComplete: () => {
          activeModal = null;
          finishOrder();
        },
      });
    }
  }

  function finishOrder() {
    G.phase = 'rapor';
    D.setHighlight([]); hintEl.style.display = 'none';
    const def = O.def, used = G.elapsed - O.t0, q = Math.max(20, Math.min(100, O.kalite));
    const base = (700 * def.zorluk * q) / 100, bonus = Math.max(0, def.par - used) * 20;
    let total = Math.round((base + bonus) * G.combo * (O.isgHit ? 0.5 : 1));
    G.jobs++; G.qualities.push(q); if (q < 55) G.failed++;
    G.ders.add(def.nasil);
    if (isPractice) finishPracticeBtn.style.display = '';
    addScore(total);
    if (q >= 80 && !O.isgHit) { G.combo = Math.min(3, G.combo + 0.5); G.maxCombo = Math.max(G.maxCombo, G.combo); } else G.combo = 1;
    addScore(0); sfx.saglam();
    bigText('SERİ ÜRETİM ONAYLANDI', 'iyi', `${def.ad} · Kalite %${Math.round(q)} · +${fmt(total)} puan`, 1600);

    insightCard?.remove();
    const next = () => { insightCard?.remove(); insightCard = null; if (G.phase === 'rapor') startOrder(); };
    insightCard = h('div', { class: 'pl-nasil' },
      h('div', { class: 'n-ust' },
        h('span', { class: 'n-baslik' }, `🧪 POLİMER NOTU · ${def.polimer}`),
        h('button', { class: 'btn kucuk', onclick: () => { sfx.click(); next(); } }, 'Sonraki Sipariş →')),
      h('p', {}, def.nasil));
    document.body.append(insightCard);
    if (!isPractice) setTimeout(() => { if (G.phase === 'rapor') next(); }, 3400);
  }

  // ---- Input: Click 3D Machine Parts OR Drag to Look Around!
  const cv = renderer.domElement;
  const _ray = new THREE.Raycaster(), _ndc = new THREE.Vector2();
  const ptr = { down: false, moved: 0, x: 0, y: 0 };

  const onDown = e => {
    if (activeModal || G.phase !== 'oyun') return;
    unlockAudio();
    ptr.down = true; ptr.moved = 0; ptr.x = e.clientX; ptr.y = e.clientY;
  };
  const onMove = e => {
    if (!ptr.down || activeModal) return;
    const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
    ptr.x = e.clientX; ptr.y = e.clientY;
    ptr.moved += Math.hypot(dx, dy);
    if (ptr.moved > 5) {
      yawOffset = THREE.MathUtils.clamp(yawOffset - dx * 0.003, -0.55, 0.55);
      pitchOffset = THREE.MathUtils.clamp(pitchOffset - dy * 0.002, -0.25, 0.25);
    }
  };
  const onUp = e => {
    if (!ptr.down) return;
    const wasTap = ptr.moved < 9;
    ptr.down = false;
    if (!wasTap || activeModal || G.phase !== 'oyun') return;
    const r = cv.getBoundingClientRect();
    _ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    _ray.setFromCamera(_ndc, camera);
    let best = null, bd = Infinity;
    for (const id of Object.keys(D.HS)) {
      const hit = _ray.intersectObjects(D.meshesOf(id), false)[0];
      if (hit && hit.distance < bd) { bd = hit.distance; best = id; }
    }
    if (best) triggerHotspot(best);
  };
  cv.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);

  function cleanup() {
    cv.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  }

  // ---- Intro Card
  const introCard = h('div', { class: 'ayar-kart' }, h('div', { class: 'kart' },
    h('div', { class: 'alt-baslik' }, `Plastik Teknolojisi · ${isPractice ? 'Öğrenme Modu (Süresiz)' : `Usta Yarışması (${Math.round(config.sure / 60)} dk)`}`),
    h('h2', {}, 'Seri Üretim — 3D Enjeksiyon Atölyesi'),
    h('p', {}, '120 tonluk hidrolik enjeksiyon makinesinde doğru polimeri seç, CNC kalıbı hazırla, PLC parametrelerini ayarla ve dijital kumpasla kalite kontrolü tamamla!'),
    h('ol', { class: 'ders-listesi' },
      h('li', { html: '<b>1. Hammadde:</b> PP, ABS, HDPE, POM ve PC granüllerinden siparişe uygun olanı seçip huniye dök.' }),
      h('li', { html: '<b>2. Kalıp & İSG Kapısı:</b> Kalıp boşluğunu temizle/silikonla ve baskı öncesi <b>emniyet kapısını kapat</b>!' }),
      h('li', { html: '<b>3. PLC & Dijital Kumpas:</b> Sıcaklık–basınç–soğutmayı hatasız ayarla, çıkan parçanın çapağını alıp <b>dijital kumpasla</b> ölç.' })),
    h('button', { class: 'btn tam', onclick: () => { introCard.remove(); sfx.click(); startOrder(); } }, isPractice ? '🎓 Enjeksiyon Holüne Gir (Süresiz)' : '⚡ Seri Üretime Başla')));
  document.body.append(introCard);

  let tAll = 0, lastTick = 99, ended = false;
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
    if (centerTimer > 0) { centerTimer -= dt; if (centerTimer <= 0) centerEl.innerHTML = ''; }

    const k = 1 - Math.pow(0.001, dt);
    camPos.lerp(targetPos, k);
    camLook.lerp(targetLook, k);
    camera.position.copy(camPos);
    const look = camLook.clone();
    look.x += yawOffset * 2.2;
    look.y += pitchOffset * 1.4;
    camera.lookAt(look);
    D.update(dt, camera.position, tAll);
  }

  function endGame() {
    if (ended) return; ended = true;
    G.phase = 'bitti';
    activeModal?.close?.(); insightCard?.remove();
    sfx.bitis();
    const avg = G.qualities.length ? G.qualities.reduce((a, b) => a + b) / G.qualities.length : 0;
    const stats = { parca: G.jobs, kopan: G.failed, isgIhlal: G.isg, ortKalite: Math.round(avg), maxKombo: G.maxCombo };
    setTimeout(() => {
      cleanup();
      onFinish({
        gameId: config.id, score: G.score, stats,
        ozet: [['Üretilen parti', G.jobs], ['Ort. kalite', '%' + Math.round(avg)], ['İSG ihlali', G.isg]],
        dersler: [...G.ders].slice(0, 4),
      });
    }, 650);
  }

  function resize(w, hgt) {
    camera.aspect = w / hgt; camera.fov = w < hgt ? 68 : 56; camera.updateProjectionMatrix();
  }

  function dispose() {
    cleanup(); activeModal?.close?.(); insightCard?.remove(); introCard?.remove();
    hud.remove(); flash.remove(); styleEl.remove();
    document.querySelectorAll('.bulent').forEach(b => b.remove());
    scene.traverse(o => {
      if (o.userData?.hull) return;
      o.geometry?.dispose?.();
      const m = o.material;
      if (m) (Array.isArray(m) ? m : [m]).forEach(x => { x.map?.dispose?.(); x.dispose?.(); });
    });
  }

  return { scene, camera, update, resize, dispose };
}
