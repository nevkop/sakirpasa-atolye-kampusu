// Tesisat · Acil Servis — single-player time attack: service calls one after another.
// Each call: inspect → diagnose → repair steps (tap, hold, turn, scrub, pick part) with İSG checks.
import * as THREE from 'three';
import { h, fmt, BULENT_SVG } from '../../core/ui.js';
import { sfx, sfx2, LoopNoise } from '../../core/audio.js';
import { GOREVLER, ALETLER, gorevSirasi, shuffle } from './gorevler.js';
import { buildScene, VIEWS } from './sahne.js';
import { createHands } from './eller.js';
import { SERVIS_CSS, IKONLAR } from './stil.js';

const val = (x, v) => (typeof x === 'function' ? x(v) : x);
const bar = p => p.toFixed(1).replace('.', ',');

export function createGame({ renderer, env, profile, config, onExit, onFinish }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xa9d3f2);
  if (env) { scene.environment = env; scene.environmentIntensity = 0.5; }
  const camera = new THREE.PerspectiveCamera(60, 1, 0.03, 60);
  const hemi = new THREE.HemisphereLight(0xfff4e2, 0x6b5a48, 1.0); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.6);
  sun.position.set(3, 5, 2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 15 }); sun.shadow.bias = -0.0006;
  scene.add(sun);
  const lamp = new THREE.PointLight(0xfff1c9, 1.2, 8, 1.5); lamp.position.set(0, 2.45, 0); scene.add(lamp);

  const styleEl = document.createElement('style'); styleEl.id = 'servis-css'; styleEl.textContent = SERVIS_CSS; document.head.append(styleEl);
  document.body.classList.add('servis');
  const D = buildScene(scene, renderer);
  const hands = createHands(camera, scene);
  const goggles = h('div', { class: 'gozluk-cerceve' });
  const HS = D.HS;
  const coarse = matchMedia('(pointer: coarse)').matches;

  // ------------------------------------------------------------ camera
  const cam = { pos: new THREE.Vector3(...VIEWS.oda.pos), look: new THREE.Vector3(...VIEWS.oda.look) };
  const camT = { pos: cam.pos.clone(), look: cam.look.clone() };
  let viewId = 'oda', focusIds = [];
  // fly to a named view; with focus hotspots the camera re-aims so they sit in frame (fully on narrow screens)
  let closeUp = false;
  function flyTo(id, focus = focusIds, close = closeUp) {
    viewId = id; focusIds = focus || []; closeUp = close;
    const v = VIEWS[id];
    const look = new THREE.Vector3(...v.look), pos = new THREE.Vector3(...v.pos);
    const off = pos.clone().sub(look);
    const fs = focusIds.filter(f => HS[f] && HS[f].gorus === id || HS[f]);
    if (fs.length) {
      const c = new THREE.Vector3(); fs.forEach(f => c.add(HS[f].pos)); c.multiplyScalar(1 / fs.length);
      look.lerp(c, camera.aspect < 1 ? 1 : 0.4);
    }
    if (camera.aspect < 1) off.multiplyScalar(1.3); // portrait: step back a little
    // working on a part: lean in so it is within arm's reach (the hand can really touch it)
    if (closeUp && fs.length) { const maxD = camera.aspect < 1 ? 0.62 : 0.55; if (off.length() > maxD) off.setLength(maxD); }
    camT.look.copy(look); camT.pos.copy(look).add(off);
  }

  // ------------------------------------------------------------ HUD
  const hud = h('div', { class: 'hud servis-hud' });
  const timeEl = h('div', { class: 'hud-kutu sure' }, config.sure);
  const scoreEl = h('div', { class: 'p' }, '0');
  const comboEl = h('div', { class: 'kombo' }, '');
  const jobEl = h('div', { class: 'hud-kutu parca-ad' }, '');
  const exitBtn = h('button', { class: 'cikis', onclick: () => { cleanupInput(); onExit(); } }, '✕ Çık');
  hud.append(h('div', { class: 'ust' }, h('div', {}, timeEl, exitBtn), jobEl, h('div', { class: 'hud-kutu puan-k' }, scoreEl, comboEl)));
  const hintEl = h('div', { class: 'ipucu-serit', style: { display: 'none' } });
  const chipsEl = h('div', { class: 'incele-cipler' });
  const infoEl = h('div', { class: 'bilgi-balon', style: { display: 'none' } });
  const centerEl = h('div', { class: 'mesaj-orta' });
  const reportEl = h('div', { class: 'rapor' });
  const gaugeVal = h('b', {}, '–');
  const gaugeStrip = h('div', { class: 'serit' });
  const gaugeNeedle = h('div', { class: 'ibre', style: { left: '0%' } });
  gaugeStrip.append(gaugeNeedle);
  const gaugeTitle = h('span', {}, '');
  const gaugeEl = h('div', { class: 'olcer servis-olcer', style: { display: 'none' } }, h('div', { class: 'baslik' }, gaugeTitle, gaugeVal), gaugeStrip);
  const beltEl = h('div', { class: 'alet-kemeri' });
  const toolBtns = {};
  for (const a of ALETLER) {
    const b = h('button', { class: 'alet', title: a.ad, onclick: () => pickTool(a.id) }, h('span', { class: 'ikon', html: IKONLAR[a.id] || '' }), h('span', { class: 'ad' }, a.ad));
    toolBtns[a.id] = b; beltEl.append(b);
  }
  const diagBtn = h('button', { class: 'teshis-btn', style: { display: 'none' }, onclick: () => openDiagnosis() }, 'Teşhis koy');
  hud.append(hintEl, chipsEl, infoEl, centerEl, reportEl, gaugeEl, diagBtn, beltEl);
  const flash = h('div', { class: 'flas' });
  document.body.append(flash, goggles, hud);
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
  function info(html, ms = 2200) { infoEl.style.display = ''; infoEl.innerHTML = html; infoTimer = ms / 1000; }
  function gauge(title, show = true, zone = null) {
    gaugeEl.style.display = show ? '' : 'none';
    gaugeTitle.textContent = title;
    if (zone) {
      const [a, b, c] = zone; // green from a% to b%, red after c%
      gaugeStrip.style.background = `linear-gradient(90deg, #ffb423 0%, #ffb423 ${a}%, #4ade80 ${a}%, #4ade80 ${b}%, #ffb423 ${b}%, #ffb423 ${c}%, #ff5a5a ${c}%, #ff5a5a 100%)`;
    }
  }
  function setGauge(k, txt) { gaugeNeedle.style.left = `${Math.max(0, Math.min(1, k)) * 100}%`; gaugeVal.innerHTML = txt; }

  // ------------------------------------------------------------ state
  let recent = []; try { recent = JSON.parse(localStorage.getItem('servis_son') || '[]'); } catch {}
  const seq = gorevSirasi(40, recent);
  { const f = new URLSearchParams(location.search).get('gorev'); const g = f && GOREVLER.find(x => x.id === f); if (g) seq.unshift(g); }
  try { localStorage.setItem('servis_son', JSON.stringify(seq.slice(0, 4).map(g => g.id))); } catch {}
  let seqIdx = 0;
  const G = { phase: 'intro', time: config.sure, score: 0, combo: 1, maxCombo: 1, jobs: 0, failed: 0, isg: 0, wrongDiag: 0, qualities: [], ders: new Set(), elapsed: 0 };
  let J = null;   // current job
  let S = null;   // current step runtime
  let tool = null;

  const hiss = new LoopNoise({ freq: 5200, type: 'highpass', gain: 0.18 });
  const waterSnd = new LoopNoise({ freq: 700, type: 'bandpass', q: 0.6, gain: 0.25 });
  const pumpSnd = new LoopNoise({ freq: 220, type: 'lowpass', gain: 0.3 });

  // hotspot markers
  const ringTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 52, 0, Math.PI * 2); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(64, 64, 57, 0, Math.PI * 2); g.stroke(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(64, 64, 6, 0, Math.PI * 2); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const markers = {};
  for (const id in HS) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex, depthTest: false, transparent: true }));
    sp.position.copy(HS[id].pos); sp.scale.setScalar(0.06); sp.visible = false; sp.renderOrder = 20; scene.add(sp);
    markers[id] = sp;
  }
  let active = []; // hotspot ids currently interactive
  function setActive(ids) { active = ids; for (const id in markers) markers[id].visible = ids.includes(id); }
  function screenOf(id) {
    const r = renderer.domElement.getBoundingClientRect();
    const v = HS[id].pos.clone().project(camera);
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height, behind: v.z > 1 };
  }
  const _ray = new THREE.Raycaster(), _ndc = new THREE.Vector2(), _pl = new THREE.Plane();
  function worldUnder(x, y, ref) {
    const r = renderer.domElement.getBoundingClientRect();
    _ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    _ray.setFromCamera(_ndc, camera);
    const n = camera.getWorldDirection(new THREE.Vector3()).negate();
    _pl.setFromNormalAndCoplanarPoint(n, ref);
    const out = new THREE.Vector3();
    return _ray.ray.intersectPlane(_pl, out) ? out : ref.clone();
  }
  function nearest(x, y, ids, maxPx = coarse ? 70 : 48) {
    let best = null, bd = Infinity;
    for (const id of ids) { const s = screenOf(id); if (s.behind) continue; const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = id; } }
    return bd <= maxPx ? best : null;
  }

  // ------------------------------------------------------------ jobs
  function startJob() {
    if (G.phase === 'bitti') return;
    const def = seq[seqIdx++ % seq.length];
    const v = def.degisken();
    J = { def, v, step: -1, kalite: 100, isgHit: false, t0: G.elapsed, diagWrong: 0, notes: [] };
    D.reset(); D.setups[def.id]?.(v);
    tool = null; refreshBelt(); hands.setTool(null); hands.release(); goggles.classList.remove('acik');
    setActive([]); gauge('', false); hint(null); chipsEl.innerHTML = ''; diagBtn.style.display = 'none';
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
    flyTo(HS[first].gorus, [first], false);
    J.callT = 0;
  }

  function beginInspect() {
    cardEl?.remove(); cardEl = null;
    G.phase = 'teshis';
    const notes = J.def.incele(J.v);
    J.inspected = new Set();
    chipsEl.innerHTML = '';
    for (const id of Object.keys(notes)) {
      const c = h('button', { class: 'cip', onclick: () => inspect(id) }, HS[id].ad);
      c.dataset.id = id; chipsEl.append(c);
    }
    setActive(Object.keys(notes));
    diagBtn.style.display = '';
    hint('Önce <b>incele</b>: parlayan yerlere ya da aşağıdaki kartlara dokun. Sonra <b>teşhis koy</b>.');
  }
  function inspect(id) {
    if (G.phase !== 'teshis') return;
    const notes = J.def.incele(J.v);
    flyTo(HS[id].gorus, [id], false);
    J.inspected.add(id);
    chipsEl.querySelector(`[data-id="${id}"]`)?.classList.add('bakildi');
    sfx.click();
    info(`<b>${HS[id].ad}:</b> ${notes[id]}`, 2600);
  }
  function openDiagnosis() {
    if (G.phase !== 'teshis') return;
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
          setTimeout(() => { cardEl?.remove(); cardEl = null; startRepair(); }, 350);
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
    J.step = -1; nextStep();
  }
  function stepDef(i) { return J.def.adimlar[i]; }
  function targets(sd) { const t = val(sd.hedef, J.v); return t == null ? [] : Array.isArray(t) ? t : [t]; }

  function nextStep() {
    J.step++;
    gauge('', false); S = null;
    if (J.step >= J.def.adimlar.length) return finishJob();
    const sd = stepDef(J.step);
    S = { sd, t: 0 };
    let shown = sd;
    let ids = targets(sd);
    if (sd.guvenlik) {
      // the safety step is not announced: the hint shows the next step, both targets are live
      const nx = stepDef(J.step + 1);
      shown = nx;
      ids = ids.concat(targets(nx));
    }
    flyTo(sd.gorus || viewId, sd.dogruHedef ? ids : ids.slice(0, sd.guvenlik ? 2 : 1), !sd.guvenlik && sd.tip !== 'alet' && sd.tip !== 'sec');
    setActive(ids);
    hint(val(shown.ipucu, J.v) || (shown.tip === 'alet' ? 'Bu iş için <b>doğru aleti</b> seç.' : ''));
    if (sd.tip === 'tut') setupHold(sd);
    if (sd.tip === 'cevir') { gauge(sd.tork ? 'Sıkma' : (sd.yon === 'sik' ? 'Sıkma' : 'Gevşetme'), true, sd.tork ? [72, 89, 89] : [0, 100, 100]); setGauge(0, sd.yon === 'sik' ? '↻ sağa' : '↺ sola'); S.acc = 0; S.wrong = 0; }
    if (sd.tip === 'temizle') { gauge('Temizlik', true, [95, 100, 100]); S.dirt = 1; setGauge(0, '%0'); }
    if (sd.tip === 'sec') openPick(sd);
    beltEl.classList.toggle('vurgu', sd.tip === 'alet' && !sd.guvenlik);
  }

  // hand reaches the part first, the device reacts when the hand gets there
  const REACH_KIND = { fisCek: 'cek', kolSok: 'cek', filtreCikar: 'cek', reset: 'bas', panelAc: 'bas', fisTak: 'bas', filtreTak: 'bas', suAc: 'cevir', kopuk: 'sprey' };
  function reachThen(id, fn) {
    if (!S) return;
    S.busy = true;
    const kind = REACH_KIND[S.sd.anim] || 'cevir';
    hands.reach(HS[id].pos, kind, kind === 'sprey' ? 0.5 : 0.3);
    setTimeout(() => { if (S) S.busy = false; fn(); }, kind === 'sprey' ? 420 : 300);
  }
  function stepDone(msg) {
    const sd = S?.sd;
    if (sd?.tip !== 'tikla') hands.release();
    if (sd?.anim) D.actions[sd.anim]?.(S.hitId);
    if (sd?.tip === 'alet') D.actions[sd.alet]?.();
    sfx.dogru();
    if (msg) info(msg, 1600);
    nextStep();
  }

  // safety step skipped → İSG violation (or a mess when bulent is null)
  function violate() {
    const sd = S.sd;
    hands.release();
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
    if (sd.hedef || sd.tip === 'tikla') { const id = targets(sd)[0]; if (id) D.spray(HS[id].pos, 1.0); }
    else D.spray(HS[targets(stepDef(J.step + 1))[0] || 'l-sifon'].pos, 1.0);
    G.ders.add(J.def.ders);
    // do the safety action anyway (the master would), continue with the next step
    if (sd.anim) D.actions[sd.anim]?.();
    if (sd.tip === 'alet') D.actions[sd.alet]?.();
    J.step++;
    const nx = stepDef(J.step);
    S = { sd: nx, t: 0 };
    flyTo(nx.gorus || viewId, targets(nx).slice(0, 1), nx.tip !== 'alet' && nx.tip !== 'sec');
    setActive(targets(nx));
    hint(val(nx.ipucu, J.v) || 'Bu iş için <b>doğru aleti</b> seç.');
    if (nx.tip === 'tut') setupHold(nx);
    if (nx.tip === 'cevir') { gauge('Sıkma', true, nx.tork ? [72, 89, 89] : [0, 100, 100]); S.acc = 0; S.wrong = 0; }
    if (nx.tip === 'temizle') { gauge('Temizlik', true, [95, 100, 100]); S.dirt = 1; }
  }

  // ------------------------------------------------------------ tools
  function refreshBelt() {
    for (const id in toolBtns) toolBtns[id].classList.toggle('secili', tool === id);
    hands.setTool(tool);
    if (tool === 'kkd') goggles.classList.add('acik');
  }
  function pickTool(id) {
    if (G.phase !== 'adim' || !S) { tool = id; refreshBelt(); sfx.click(); return; }
    const sd = S.sd;
    if (sd.tip === 'alet' && sd.alet === id) { tool = id; refreshBelt(); return stepDone(); }
    if (sd.guvenlik) {
      const nx = stepDef(J.step + 1);
      if (nx?.tip === 'alet' && nx.alet === id) { violate(); tool = id; refreshBelt(); return stepDone(); }
    }
    if (sd.tip === 'alet') {
      sfx.yanlis(); J.kalite -= 5; G.time -= 3;
      bigText('−3 sn', 'kotu', `${ALETLER.find(a => a.id === id).ad} bu iş için değil.`, 900);
      return;
    }
    tool = id; refreshBelt(); sfx.click();
  }

  // ------------------------------------------------------------ pick a part
  function openPick(sd) {
    const opts = shuffle(val(sd.secenekler, J.v).slice());
    const wrap = h('div', { class: 'secenekler dikey' });
    cardEl?.remove();
    cardEl = h('div', { class: 'ayar-kart alt' }, h('div', { class: 'kart' }, h('div', { class: 'alt-baslik' }, 'Yedek parça'), h('p', { html: val(sd.soru, J.v) }), wrap));
    for (const o of opts) {
      const b = h('button', { class: 'secenek', onclick: () => {
        if (o.dogru) { b.classList.add('dogru'); setTimeout(() => { cardEl?.remove(); cardEl = null; stepDone(); }, 300); }
        else { b.classList.add('yanlis'); b.disabled = true; sfx.yanlis(); J.kalite -= 15; G.time -= 4; bigText('−4 sn', 'kotu', 'Yanlış parça! Sızdırır ya da oturmaz.', 1000); }
      } }, o.t);
      wrap.append(b);
    }
    document.body.append(cardEl);
    hint('Doğru <b>yedek parçayı</b> seç.');
  }

  // ------------------------------------------------------------ hold models
  function setupHold(sd) {
    S.holding = false;
    if (sd.model === 'basinc') {
      S.p = sd.p0 ?? J.v.p0 ?? D.st.pressure;
      D.setPressure(S.p);
      gauge('Sistem basıncı', true, [25, 40, 62.5]); setGauge(S.p / 4, `${bar(S.p)} bar`);
    } else if (sd.model === 'hava') {
      S.ht = 0; gauge('', false);
    } else if (sd.model === 'vakum') {
      S.mic = 20000; gauge('Vakum', true, [86, 100, 100]); setGauge(vacK(S.mic), `${fmt(S.mic)} mikron`);
    } else if (sd.model === 'sarj') {
      S.g = 0; S.target = J.v.gram;
      gauge(`Terazi · hedef ${S.target} g`, true, [(0.97 / 1.2) * 100, (1.03 / 1.2) * 100, (1.06 / 1.2) * 100]); setGauge(0, '0 g'); D.drawScale(0);
    }
  }
  const vacK = m => 1 - (Math.log10(m) - 2) / (Math.log10(20000) - 2); // 100 µ → 1, 20000 µ → 0 (log scale)

  function holdStep(dt) {
    const sd = S.sd;
    if (sd.model === 'basinc') {
      if (S.holding) {
        S.p += 0.34 * dt; D.setPressure(S.p); D.fillTick(); waterSnd.set(0.6); hands.setTwist(Math.min(1.2, (S.p - (sd.p0 ?? 0.5)) * 2));
        if (S.p >= 2.5) { // relief valve territory
          S.holding = false; waterSnd.set(0);
          J.kalite -= 25; S.p = 1.5; D.setPressure(1.5);
          D.spray(HS['k-emniyet'].pos, 0.8);
          bigText('FAZLA BASTIN!', 'kotu', 'Basınç 2,5 barı geçti. Fazlası boşaltıldı, ventil su atmak üzereydi.', 1700);
          return stepDone();
        }
      } else waterSnd.set(0);
      setGauge(S.p / 4, `${bar(S.p)} bar`);
    } else if (sd.model === 'hava') {
      if (S.holding) {
        S.ht += dt; hands.setTwist(Math.min(0.9, S.ht * 1.5));
        const a = J.v.hava;
        const ph = S.ht < a ? 1 : S.ht < a + 0.5 ? 2 : 3;
        D.setBleed(ph);
        if (ph === 1) { hiss.set(0.8, 5200); hint('🔊 <b>Fısss…</b> hava çıkıyor'); }
        else if (ph === 2) { hiss.set(0.5, 2500); hint('🔊 <b>Fokur fokur…</b> hava bitiyor'); }
        else { hiss.set(0.2, 900); hint('💧 <b>Su geldi!</b> Hemen kapat!'); if (S.ht > a + 1.6) { release(); } }
      }
    } else if (sd.model === 'vakum') {
      if (S.holding) { S.mic = 300 + (S.mic - 300) * Math.exp(-dt * 1.35); pumpSnd.set(0.7); }
      else { pumpSnd.set(0); if (S.mic < 20000) S.mic = Math.min(20000, S.mic + dt * 15); }
      setGauge(vacK(S.mic), `${fmt(S.mic)} mikron`);
    } else if (sd.model === 'sarj') {
      if (S.holding) {
        S.g += dt * (S.target * 0.26); hiss.set(0.4, 1800);
        if (S.g > S.target * 1.06) {
          S.holding = false; hiss.set(0);
          J.kalite -= 25; bigText('FAZLA GAZ!', 'kotu', 'Etiket değerini geçtin. Fazlası geri toplandı: süre ve gaz kaybı.', 1700);
          G.time -= 4; return stepDone();
        }
      } else hiss.set(0);
      setGauge(S.g / (S.target * 1.2), `${Math.round(S.g)} g`); D.drawScale(S.g);
    }
  }

  function release() {
    if (!S?.holding) return;
    S.holding = false;
    hiss.set(0); waterSnd.set(0); pumpSnd.set(0);
    const sd = S.sd;
    if (sd.model === 'basinc') {
      if (S.p < 1.0) { hint('Basınç hâlâ <b>düşük</b> (1 barın altı). Biraz daha bas.'); return; }
      if (S.p > 1.6) { J.kalite -= 10; info('Biraz fazla oldu: hedef <b>1–1,5 bar</b>.', 1800); }
      return stepDone(`Basınç <b>${bar(S.p)} bar</b> ✓`);
    }
    if (sd.model === 'hava') {
      D.setBleed(0);
      const a = J.v.hava;
      if (S.ht < a + 0.3) { J.kalite -= 10; S.ht = Math.max(0, S.ht - 0.2); hint('Hava <b>bitmeden</b> kapattın, peteğin üstü hâlâ soğuk. Tekrar aç.'); sfx.yanlis(); return; }
      if (S.ht > a + 1.3) { J.kalite -= 15; bigText('YERE SU AKTI', 'kotu', 'Su gelince hemen kapatılır.', 1400); }
      return stepDone('Hava alındı ✓');
    }
    if (sd.model === 'vakum') {
      if (S.mic > 500) { J.kalite -= 10; sfx.yanlis(); hint(`<b>${fmt(S.mic)} mikron</b>: içeride hâlâ nem ve hava var. <b>500 altına</b> in.`); return; }
      return stepDone(`Vakum <b>${fmt(S.mic)} mikron</b> ✓`);
    }
    if (sd.model === 'sarj') {
      if (S.g < S.target * 0.97) { hint(`Terazi <b>${Math.round(S.g)} g</b>. Hedef <b>${S.target} g</b>: biraz daha.`); return; }
      if (S.g > S.target * 1.03) J.kalite -= 10;
      return stepDone(`Şarj <b>${Math.round(S.g)} g</b> ✓`);
    }
  }

  // ------------------------------------------------------------ input
  const cv = renderer.domElement;
  const ptr = { down: false, x: 0, y: 0, lastA: null, lastX: 0, lastY: 0 };
  const onDown = e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    ptr.down = true; ptr.x = e.clientX; ptr.y = e.clientY; ptr.lastX = e.clientX; ptr.lastY = e.clientY; ptr.lastA = null;
    try { cv.setPointerCapture(e.pointerId); } catch {}
    if (G.phase === 'teshis') { const id = nearest(e.clientX, e.clientY, active); if (id) inspect(id); return; }
    if (G.phase !== 'adim' || !S || S.busy) return;
    const sd = S.sd;
    // safety skipped? (touching the next step's target first)
    if (sd.guvenlik) {
      const own = nearest(e.clientX, e.clientY, targets(sd));
      const nx = stepDef(J.step + 1);
      const nxt = nx && targets(nx).length ? nearest(e.clientX, e.clientY, targets(nx), coarse ? 110 : 80) : null;
      if (own && sd.tip === 'tikla') { S.hitId = own; return reachThen(own, () => { sfx2.vana(); stepDone(); }); }
      if (nxt) { violate(); return onDown(e); }
      return;
    }
    if (sd.tip === 'tikla') {
      const id = nearest(e.clientX, e.clientY, targets(sd));
      if (!id) return;
      S.hitId = id;
      if (sd.dogruHedef) {
        const ok = val(sd.dogruHedef, J.v);
        return reachThen(id, () => {
          D.actions.kopuk(id); sfx2.sprey(); D.foamPuff(HS[id].pos);
          if (id !== ok) { info(`<b>${HS[id].ad}:</b> kabarcık yok.`, 1400); return; }
          stepDone('<b>Kabarcık!</b> Kaçak burada.');
        });
      }
      return reachThen(id, () => {
        if (/fis/.test(sd.anim || '')) sfx2.fisCek(); else if (/Ac|Kapat|gaz/.test(sd.anim || '')) sfx2.vana(); else if (sd.anim === 'reset') sfx2.kombi();
        stepDone();
      });
    }
    if (sd.tip === 'tut' || sd.tip === 'cevir' || sd.tip === 'temizle') {
      const id = nearest(e.clientX, e.clientY, targets(sd), coarse ? 150 : 120);
      if (!id) { hint((val(sd.ipucu, J.v) || '') + ' <small>(parlayan halkanın üstünden başla)</small>'); return; }
      S.hitId = id; S.center = screenOf(id);
      if (sd.tip === 'tut') { S.holding = true; if (sd.model === 'hava') hiss.set(0.8); }
      if (sd.tip === 'temizle') { hands.setTool('sunger'); hands.follow(HS[id].pos); }
      else hands.grip(HS[id].pos);
      S.gesture = true;
    }
  };
  const onMove = e => {
    if (!ptr.down || !S?.gesture) return;
    const sd = S.sd;
    if (sd.tip === 'cevir') {
      const c = S.center;
      const a = Math.atan2(e.clientY - c.y, e.clientX - c.x);
      if (Math.hypot(e.clientX - c.x, e.clientY - c.y) > 12 && ptr.lastA != null) {
        let d = a - ptr.lastA; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
        const want = sd.yon === 'sik' ? 1 : -1;
        if (Math.sign(d) === want) S.acc += Math.abs(d);
        else { S.wrong += Math.abs(d); if (S.wrong > 1.2) { S.wrong = 0; hint(`<b>Ters yön!</b> Sağa sıkar, sola gevşer. Şimdi <b>${sd.yon === 'sik' ? 'sağa (saat yönü)' : 'sola (saat yönünün tersi)'}</b>.`); } }
      }
      ptr.lastA = a;
      hands.setTwist((sd.yon === 'sik' ? 1 : -1) * Math.min(S.acc, 2.2) * 0.6);
      D.turnPart(S.hitId, (sd.yon === 'sik' ? 1 : -1) * S.acc);
      const req = sd.tur * Math.PI * 2;
      const k = S.acc / req;
      if (sd.tork) {
        setGauge(k / 1.12, k < 0.8 ? 'sık…' : k <= 1 ? '<b>TAMAM</b> bırak' : 'FAZLA!');
        if (k > 1.12) { // over-torque
          S.gesture = false; ptr.down = false; J.kalite -= 25;
          bigText('FAZLA SIKTIN!', 'kotu', 'Conta / havşa ezildi. Yenisiyle tekrar yapıldı: kalite düştü.', 1700); sfx.kirilma();
          return stepDone();
        }
      } else {
        setGauge(k, `%${Math.min(100, Math.round(k * 100))}`);
        if (k >= 1) { S.gesture = false; return stepDone(); }
      }
    } else if (sd.tip === 'temizle') {
      const d = Math.hypot(e.clientX - ptr.lastX, e.clientY - ptr.lastY);
      hands.follow(worldUnder(e.clientX, e.clientY, HS[S.hitId].pos));
      if (Math.random() < 0.25) D.foamPuff(HS[S.hitId].pos, true);
      S.dirt = Math.max(0, S.dirt - d / (coarse ? 900 : 1300));
      if (J.def.id === 'klima-filtre') D.setDust(S.dirt); else D.setGunk(S.dirt);
      setGauge(1 - S.dirt, `%${Math.round((1 - S.dirt) * 100)}`);
      if (Math.random() < 0.3) waterSnd.set(0.4);
      if (S.dirt <= 0.04) { S.gesture = false; waterSnd.set(0); D.setDust(0); D.setGunk(0); hands.setTool(tool); return stepDone('Tertemiz ✓'); }
    }
    ptr.lastX = e.clientX; ptr.lastY = e.clientY;
  };
  const onUp = () => {
    ptr.down = false; waterSnd.set(0);
    if (!S) return;
    const sd = S.sd;
    if (sd.tip === 'tut') return release();
    if (sd.tip === 'cevir' && sd.tork && S.gesture) {
      const k = S.acc / (sd.tur * Math.PI * 2);
      if (k >= 0.8) { S.gesture = false; return stepDone('Tam kıvamında sıkıldı ✓'); }
      hint('Biraz daha <b>sık</b>: göstergede yeşil bölgeye gel.');
    }
    if (S) { S.gesture = false; if (S.sd.tip === 'temizle') hands.setTool(tool); }
    hands.release();
  };
  cv.addEventListener('pointerdown', onDown); window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  function cleanupInput() {
    cv.removeEventListener('pointerdown', onDown); window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
  }

  // ------------------------------------------------------------ scoring
  function addScore(n) { G.score += n; scoreEl.textContent = fmt(G.score); comboEl.textContent = G.combo > 1 ? `KOMBO ×${G.combo}` : ''; }
  function finishJob() {
    G.phase = 'rapor';
    setActive([]); gauge('', false); hint(null);
    const def = J.def;
    const used = G.elapsed - J.t0;
    const q = Math.max(0, Math.min(100, J.kalite));
    const base = 600 * def.zorluk * q / 100;
    const bonus = Math.max(0, def.par - used) * 25 * def.zorluk;
    let total = (base + bonus) * G.combo;
    if (J.isgHit) total *= 0.5;
    total = Math.round(total);
    G.jobs++; G.qualities.push(q);
    if (q < 50) G.failed++;
    if (q < 90 || J.isgHit) G.ders.add(def.ders);
    addScore(total);
    const good = q >= 80 && !J.isgHit;
    if (good) { G.combo = Math.min(3, G.combo + 0.5); G.maxCombo = Math.max(G.maxCombo, G.combo); } else G.combo = 1;
    addScore(0);
    sfx.saglam();
    bigText(q >= 80 ? 'TAMİR EDİLDİ!' : 'İŞ BİTTİ', q >= 80 ? 'iyi' : 'sari', `Müşteri memnuniyeti %${Math.round(q)}`, 1300);
    reportEl.innerHTML = '';
    reportEl.append(h('div', { class: 'hud-kutu' },
      h('h4', {}, def.ad),
      h('div', { class: 'kalite', style: { color: q >= 80 ? 'var(--ok)' : q >= 50 ? 'var(--accent)' : 'var(--bad)' } }, `%${Math.round(q)} ${J.isgHit ? '· İSG ✗' : ''}`),
      h('div', { class: 'kusur' }, h('b', {}, `+${fmt(total)} puan`), bonus > 0 ? ` · hız bonusu` : ''),
      h('div', { class: 'kusur', html: '• ' + def.ders })));
    setTimeout(() => { if (reportEl.firstChild) reportEl.innerHTML = ''; }, 3800);
    setTimeout(() => { if (G.phase !== 'bitti') { flyTo('oda', [], false); setTimeout(() => startJob(), 500); } }, 1500);
  }

  // ------------------------------------------------------------ intro
  function showIntro() {
    const card = h('div', { class: 'ayar-kart' }, h('div', { class: 'kart' },
      h('div', { class: 'alt-baslik' }, 'Tesisat Teknolojisi ve İklimlendirme'),
      h('h2', {}, 'Acil Servis'),
      h('p', {}, `${Math.round(config.sure / 60)} dakikada olabildiğince çok arızayı doğru ve güvenli tamir et. Çağrılar karışık gelir: kombi, petek, musluk, sifon, klima.`),
      h('ol', { class: 'ders-listesi' },
        h('li', { html: '<b>İncele:</b> Halkalı noktalara ya da alttaki kartlara dokun, belirtiyi oku.' }),
        h('li', { html: '<b>Teşhis:</b> Arızayı seç. Yanlış teşhis <b>−6 sn</b>.' }),
        h('li', { html: '<b>Tamir:</b> Alet kemerinden aleti seç. Dokun, <b>basılı tut</b>, <b>çevirerek</b> sık/gevşet (sağa sıkar, sola gevşer), <b>ovarak</b> temizle.' }),
        h('li', { html: '<b>İSG:</b> Su tesisatında önce <b>vana</b>, elektrikli cihazda önce <b>fiş</b>, gazla çalışırken <b>eldiven + gözlük</b>. Unutursan Bülent gelir, iş puanı yarıya iner.' }),
        h('li', { html: '<b>Puan:</b> Hızlı ve temiz iş bonus kazandırır, üst üste kusursuz iş kombo yapar.' })),
      h('div', { class: 'not', style: { marginBottom: '12px' } }, 'Süreler oyun için hızlandırıldı; basınç, vakum ve bakım değerleri gerçek servis değerleridir.'),
      h('button', { class: 'btn tam', onclick: () => { card.remove(); sfx.click(); startJob(); } }, 'Başla!')));
    document.body.append(card);
    return card;
  }
  const introCard = showIntro();

  // ------------------------------------------------------------ loop
  let lastTick = 99, walkPh = 0, stepLatch = false;
  function update(dt) {
    dt = Math.min(dt, 0.05);
    if (G.phase !== 'intro' && G.phase !== 'bitti') {
      G.time -= dt; G.elapsed += dt;
      const sec = Math.ceil(Math.max(0, G.time));
      timeEl.textContent = sec; timeEl.classList.toggle('az', G.time <= 10);
      if (G.time <= 10 && sec !== lastTick) { lastTick = sec; sfx.tik(); }
      if (G.time <= 0) return endGame();
    }
    if (G.phase === 'cagri') { J.callT += dt; if (J.callT > 2.2) beginInspect(); }
    if (G.phase === 'adim' && S?.sd.tip === 'tut') holdStep(dt);
    if (centerTimer > 0) { centerTimer -= dt; if (centerTimer <= 0) centerEl.innerHTML = ''; }
    if (infoTimer > 0) { infoTimer -= dt; if (infoTimer <= 0) infoEl.style.display = 'none'; }
    // markers pulse
    const s = 0.04 + Math.sin(performance.now() / 260) * 0.006;
    for (const id of active) { markers[id].scale.setScalar(s * (camera.aspect < 1 ? 1.3 : 1)); markers[id].material.opacity = 0.65 + Math.sin(performance.now() / 260) * 0.3; }
    D.update(dt);
    const dist = cam.pos.distanceTo(camT.pos);
    const k = 1 - Math.pow(dist > 0.6 ? 0.04 : 0.006, dt);
    cam.pos.lerp(camT.pos, k); cam.look.lerp(camT.look, 1 - Math.pow(0.004, dt));
    const walk = Math.min(1, dist * 2.2);
    walkPh += dt * 8.5 * walk;
    const bob = Math.sin(walkPh) * 0.022 * walk;
    if (walk > 0.25 && Math.sin(walkPh) < -0.95 && !stepLatch) { stepLatch = true; D.footstep(); }
    if (Math.sin(walkPh) > 0) stepLatch = false;
    camera.position.copy(cam.pos); camera.position.y += bob;
    camera.lookAt(cam.look.x, cam.look.y + bob * 0.5, cam.look.z);
    camera.rotateZ(Math.sin(walkPh * 0.5) * 0.008 * walk);
    hands.update(dt, walk);
  }

  let ended = false;
  function endGame() {
    if (ended) return; ended = true;
    G.phase = 'bitti';
    hiss.stop(); waterSnd.stop(); pumpSnd.stop();
    cardEl?.remove(); setActive([]); hint(null); gauge('', false);
    bigText('SÜRE DOLDU!', 'sari', '', 1500);
    sfx.bitis();
    const avg = G.qualities.length ? G.qualities.reduce((a, b) => a + b, 0) / G.qualities.length : 0;
    const stats = { parca: G.jobs, kopan: G.failed, isgIhlal: G.isg, ortKalite: Math.round(avg), maxKombo: G.maxCombo, ayarYanlis: G.wrongDiag };
    const dersler = [...G.ders].slice(0, 4);
    if (!dersler.length) dersler.push('Temiz iş! Önce incele, sonra güvenli ve doğru sırayla tamir et. Gerçek serviste de sır bu.');
    setTimeout(() => {
      cleanupInput();
      onFinish({ gameId: config.id, score: G.score, stats,
        ozet: [['Biten iş', G.jobs], ['Ort. memnuniyet', '%' + Math.round(avg)], ['Yanlış teşhis', G.wrongDiag], ['İSG ihlali', G.isg], ['En iyi kombo', '×' + G.maxCombo]],
        dersler });
    }, 1600);
  }

  function resize(w, hgt) {
    camera.aspect = w / hgt;
    camera.fov = w < hgt ? 72 : 58;
    camera.updateProjectionMatrix();
    flyTo(viewId);
  }

  function dispose() {
    cleanupInput();
    hiss.stop(); waterSnd.stop(); pumpSnd.stop();
    hud.remove(); flash.remove(); goggles.remove(); cardEl?.remove(); introCard?.remove();
    styleEl.remove(); document.body.classList.remove('servis');
    document.querySelectorAll('.bulent').forEach(b => b.remove());
    scene.traverse(o => { o.geometry?.dispose?.(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { x.map?.dispose?.(); x.dispose?.(); }); });
  }

  if (location.search.includes('debug')) {
    window.__servis = {
      G, phase: () => G.phase, job: () => J && { id: J.def.id, step: J.step, v: J.v, kalite: J.kalite },
      step: () => S && { ...S.sd, hedefler: targets(S.sd), ipucu: undefined, soru: undefined, secenekler: undefined },
      next: () => J && stepDef(J.step + 1) && { ...stepDef(J.step + 1), hedefler: targets(stepDef(J.step + 1)) },
      scr: id => screenOf(id), hold: () => S && { p: S.p, ht: S.ht, mic: S.mic, g: S.g, target: S.target, hava: J?.v.hava, acc: S.acc, req: S.sd.tur ? S.sd.tur * Math.PI * 2 : 0, dirt: S.dirt },
      teshis: () => J && J.def.teshis.find(t => t.dogru).t,
      sec: () => S?.sd.secenekler && val(S.sd.secenekler, J.v).find(o => o.dogru).t,
    };
  }

  return { scene, camera, update, resize, dispose };
}
