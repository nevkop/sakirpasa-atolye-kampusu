// Tesisat · Acil Servis — single-player time attack: service calls one after another.
// Each call: inspect → diagnose → repair steps with İSG checks.
// Interaction (House Flipper style, phone first): outlined parts → tap → camera moves close to the part →
// the work is done there with only three gestures: press-and-hold, swipe left/right, scrub left-right.
// The part (and the tool on it) animates in place.
import * as THREE from 'three';
import { h, fmt, BULENT_SVG } from '../../core/ui.js';
import { sfx, sfx2, LoopNoise } from '../../core/audio.js';
import { GOREVLER, ALETLER, gorevSirasi, shuffle } from './gorevler.js';
import { buildScene, VIEWS } from './sahne.js';
import { createProps } from './aletler3d.js';
import { SERVIS_CSS, IKONLAR } from './stil.js';

const val = (x, v) => (typeof x === 'function' ? x(v) : x);
const bar = p => p.toFixed(1).replace('.', ',');
const ARM = 0.45;      // s after arriving at a close-up before a gesture counts
const PRESS = 0.5;     // s of press-and-hold for a single action
const TIKLA_AD = {
  reset: 'Kombiyi resetle', gazAc: 'Gaz vanasını aç', araKapat: 'Ara muslukları kapat', araAc: 'Ara muslukları aç',
  kolSok: 'Kolu çıkar', suAc: 'Suyu aç', altKapat: 'Vanaları kapat', altAc: 'Vanaları aç', fisCek: 'Fişi çek', fisTak: 'Fişi tak',
  panelAc: 'Paneli aç', filtreCikar: 'Filtreleri çıkar', filtreTak: 'Filtreleri tak', kopuk: 'Köpük sık',
};
const TUT_AD = { basinc: 'Dolum musluğu açık kalır', hava: 'Pürjör açık kalır', vakum: 'Pompa çalışır', sarj: 'Gaz akar' };
const RING = '<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" class="iz"/><circle cx="22" cy="22" r="18" class="dolu" pathLength="100" stroke-dasharray="0 100"/></svg>';

export function createGame({ renderer, env, profile, config, onExit, onFinish }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xa9d3f2);
  if (env) { scene.environment = env; scene.environmentIntensity = 0.5; }
  const camera = new THREE.PerspectiveCamera(60, 1, 0.02, 60);
  const hemi = new THREE.HemisphereLight(0xfff4e2, 0x6b5a48, 1.0); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.6);
  sun.position.set(3, 5, 2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 15 }); sun.shadow.bias = -0.0006;
  scene.add(sun);
  const lamp = new THREE.PointLight(0xfff1c9, 1.2, 8, 1.5); lamp.position.set(0, 2.45, 0); scene.add(lamp);

  const styleEl = document.createElement('style'); styleEl.id = 'servis-css'; styleEl.textContent = SERVIS_CSS; document.head.append(styleEl);
  document.body.classList.add('servis');
  const D = buildScene(scene, renderer);
  const P = createProps(scene);
  const goggles = h('div', { class: 'gozluk-cerceve' });
  const HS = D.HS;
  const coarse = matchMedia('(pointer: coarse)').matches;

  // ------------------------------------------------------------ camera
  const V = (a) => new THREE.Vector3(...a);
  const cam = { pos: V(VIEWS.oda.pos), look: V(VIEWS.oda.look) };
  const camT = { pos: cam.pos.clone(), look: cam.look.clone() };
  let camMode = { type: 'area', view: 'oda', ids: [] };
  function flyArea(view, ids = []) {
    camMode = { type: 'area', view, ids };
    const v = VIEWS[view];
    const look = V(v.look), off = V(v.pos).sub(look);
    if (ids.length) {
      const c = new THREE.Vector3(); ids.forEach(f => c.add(D.focusPoint(f))); c.multiplyScalar(1 / ids.length);
      look.lerp(c, camera.aspect < 1 ? 1 : 0.4);
    }
    if (camera.aspect < 1) off.multiplyScalar(1.3); // portrait: step back a little
    camT.look.copy(look); camT.pos.copy(look).add(off);
  }
  function focusDir(id) {
    const hs = HS[id];
    if (hs.cam) return V(hs.cam).normalize();
    return V(VIEWS[hs.gorus].pos).sub(D.focusPoint(id)).normalize();
  }
  function flyFocus(id) {
    camMode = { type: 'focus', id };
    const c = D.focusPoint(id);
    const d = (HS[id].dist || 0.32) * (camera.aspect < 1 ? 1.4 : 1);
    camT.look.copy(c); camT.pos.copy(c).addScaledVector(focusDir(id), d);
  }
  function reaim() { if (camMode.type === 'focus') flyFocus(camMode.id); else flyArea(camMode.view, camMode.ids); }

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
  const actEl = h('div', { class: 'eylem', style: { display: 'none' } });
  const backBtn = h('button', { class: 'geri-btn', style: { display: 'none' }, onclick: () => unfocus() }, '‹ Geri');
  const beltEl = h('div', { class: 'alet-kemeri' });
  const toolBtns = {};
  for (const a of ALETLER) {
    const b = h('button', { class: 'alet', title: a.ad, onclick: () => pickTool(a.id) }, h('span', { class: 'ikon', html: IKONLAR[a.id] || '' }), h('span', { class: 'ad' }, a.ad));
    toolBtns[a.id] = b; beltEl.append(b);
  }
  const diagBtn = h('button', { class: 'teshis-btn', style: { display: 'none' }, onclick: () => openDiagnosis() }, 'Teşhis koy');
  hud.append(hintEl, chipsEl, infoEl, centerEl, reportEl, gaugeEl, actEl, backBtn, diagBtn, beltEl);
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
  let ringEl = null;
  // action prompt above the tool belt: 'tut' (hold, with a progress ring), 'sol' / 'sag' (swipe), 'ov' (scrub)
  function prompt(kind, label = '') {
    if (!kind) { actEl.style.display = 'none'; ringEl = null; return; }
    actEl.style.display = ''; actEl.className = 'eylem ' + kind;
    const icon = kind === 'tut' ? RING : kind === 'sol' ? '<span class="ok">‹‹‹</span>' : kind === 'sag' ? '<span class="ok">›››</span>' : '<span class="ok">‹ ›</span>';
    const verb = kind === 'tut' ? 'Basılı tut' : kind === 'sol' ? 'Sola kaydır' : kind === 'sag' ? 'Sağa kaydır' : 'Sağa sola kaydır';
    actEl.innerHTML = `<div class="ikon">${icon}</div><div class="yazi"><b>${verb}</b><small>${label}</small></div>`;
    ringEl = actEl.querySelector('.dolu');
  }
  function ring(k) { ringEl?.setAttribute('stroke-dasharray', `${Math.round(Math.max(0, Math.min(1, k)) * 100)} 100`); }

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

  function screenOf(id) {
    const r = renderer.domElement.getBoundingClientRect();
    const v = D.focusPoint(id).project(camera);
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height, behind: v.z > 1 };
  }
  const _ray = new THREE.Raycaster(), _ndc = new THREE.Vector2();
  // tap → which outlined part? raycast on the part meshes first, then a generous screen-distance fallback
  function pick(x, y, ids) {
    if (!ids?.length) return null;
    const r = renderer.domElement.getBoundingClientRect();
    _ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    _ray.setFromCamera(_ndc, camera);
    let best = null, bd = Infinity;
    for (const id of ids) {
      const hit = _ray.intersectObjects(D.meshesOf(id), false)[0];
      if (hit && hit.distance < bd) { bd = hit.distance; best = id; }
    }
    if (best) return best;
    bd = coarse ? 60 : 42;
    for (const id of ids) { const s = screenOf(id); if (s.behind) continue; const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = id; } }
    return best;
  }
  function turnSign(id) { const ax = HS[id].axis; return ax && ax.dot(focusDir(id)) < 0 ? -1 : 1; }

  // ------------------------------------------------------------ jobs
  function startJob() {
    if (G.phase === 'bitti') return;
    const def = seq[seqIdx++ % seq.length];
    const v = def.degisken();
    J = { def, v, step: -1, kalite: 100, isgHit: false, t0: G.elapsed, diagWrong: 0, notes: [] };
    D.reset(); D.setups[def.id]?.(v);
    tool = null; refreshBelt(); goggles.classList.remove('acik'); P.hide();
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
    flyArea(HS[first].gorus, []);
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
      const c = h('button', { class: 'cip', onclick: () => inspect(id) }, HS[id].ad);
      c.dataset.id = id; chipsEl.append(c);
    }
    D.setHighlight(J.inspectIds);
    diagBtn.style.display = '';
    hint('Önce <b>incele</b>: çerçeveli parçalara ya da aşağıdaki kartlara dokun. Sonra <b>teşhis koy</b>.');
  }
  function inspect(id) {
    if (G.phase !== 'teshis') return;
    const notes = J.def.incele(J.v);
    flyFocus(id);
    J.inspected.add(id);
    chipsEl.querySelector(`[data-id="${id}"]`)?.classList.add('bakildi');
    sfx.click();
    info(`<b>${HS[id].ad}:</b> ${notes[id]}`, 2800);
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
    J.step = 0; enterStep();
  }
  function stepDef(i) { return J.def.adimlar[i]; }
  function targets(sd) { const t = sd && val(sd.hedef, J.v); return t == null ? [] : Array.isArray(t) ? t : [t]; }
  const ACTION = ['tikla', 'tut', 'cevir', 'temizle'];

  // set up J.step: area view with the target parts outlined (or stay close if we are already at the right part)
  function enterStep() {
    gauge('', false); prompt(null); P.hide(); backBtn.style.display = 'none';
    if (J.step >= J.def.adimlar.length) return finishJob();
    const sd = stepDef(J.step);
    const here = camMode.type === 'focus' ? camMode.id : null;
    S = { sd, t: 0, focus: null, armT: 0, acc: 0, wrong: 0, thr: 0, tw: 0, dirt: 1, sp: 0, press: 0 };
    let shown = sd, ids = targets(sd);
    if (sd.guvenlik) { // the safety step is not announced: the hint shows the next step, both are live
      const nx = stepDef(J.step + 1);
      shown = nx; ids = ids.concat(targets(nx));
    }
    S.ids = ids; S.hintHtml = val(shown.ipucu, J.v) || (shown.tip === 'alet' ? 'Bu iş için <b>doğru aleti</b> seç.' : '');
    hint(S.hintHtml);
    beltEl.classList.toggle('vurgu', sd.tip === 'alet' && !sd.guvenlik);
    if (sd.tip === 'sec') { D.setHighlight([]); openPick(sd); return; }
    if (sd.tip === 'alet' && !sd.guvenlik) { D.setHighlight([]); if (!here) flyArea(sd.gorus || camMode.view, []); return; }
    if (here && !sd.guvenlik && ACTION.includes(sd.tip) && ids.includes(here)) { focus(here); S.armT = ARM; return; }
    D.setHighlight(ids);
    flyArea(sd.gorus || camMode.view, ids.slice(0, sd.dogruHedef ? 2 : 1));
    if (ids.length) hint(S.hintHtml + `<br><small>Çerçeveli parçaya <b>dokun</b>.</small>`);
  }

  // close-up on a part; the step's gesture works anywhere on the screen from here
  function focus(id) {
    const sd = S.sd;
    S.focus = id; S.armT = 0; S.gesture = false;
    flyFocus(id); D.setHighlight([id]);
    backBtn.style.display = '';
    hint(val(sd.ipucu, J.v) || S.hintHtml);
    P.hide();
    if (sd.tip === 'tikla') prompt('tut', TIKLA_AD[sd.anim] || HS[id].ad);
    else if (sd.tip === 'tut') {
      setupHold(sd); prompt('tut', TUT_AD[sd.model] || '');
      if (sd.model === 'hava') P.show('key', D.focusPoint(id), HS[id].axis, focusDir(id));
    } else if (sd.tip === 'cevir') {
      gauge(sd.yon === 'sik' ? 'Sıkma' : 'Gevşetme', true, sd.tork ? [72, 89, 89] : [0, 100, 100]);
      const k = S.acc / (sd.tur * Math.PI * 2);
      setGauge(sd.tork ? k / 1.12 : k, sd.tork ? (k < 0.8 ? 'sık…' : '<b>TAMAM</b> bırak') : `%${Math.round(k * 100)}`);
      prompt(sd.yon === 'sik' ? 'sag' : 'sol', sd.yon === 'sik' ? 'Sağa = sıkar' : 'Sola = gevşetir');
      if (tool === 'anahtar') P.show('anahtar', D.focusPoint(id), HS[id].axis, focusDir(id));
    } else if (sd.tip === 'temizle') {
      gauge('Temizlik', true, [95, 100, 100]); setGauge(1 - S.dirt, `%${Math.round((1 - S.dirt) * 100)}`);
      prompt('ov', 'Ovarak temizle');
      P.show('sunger', D.focusPoint(id), null, focusDir(id));
    }
  }
  function unfocus() {
    if (G.phase === 'teshis') { backBtn.style.display = 'none'; flyArea(HS[J.inspectIds[0]].gorus, []); return; }
    if (G.phase !== 'adim' || !S || S.busy) return;
    release(true);
    S.focus = null; S.gesture = false; prompt(null); gauge('', false); P.hide(); backBtn.style.display = 'none';
    D.setHighlight(S.ids);
    flyArea(S.sd.gorus || 'oda', S.ids.slice(0, S.sd.dogruHedef ? 2 : 1));
    hint(S.hintHtml);
  }

  // step finished: let the animation play, then go on (camera stays if the next step is on the same part)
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

  // safety step skipped → İSG violation (or a mess when bulent is null); the job goes on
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
    // the master does the safety action anyway, the job continues with the next step
    if (sd.anim) D.actions[sd.anim]?.();
    if (sd.tip === 'alet') D.actions[sd.alet]?.();
    J.step++;
    enterStep();
  }

  // ------------------------------------------------------------ tools
  function refreshBelt() {
    for (const id in toolBtns) toolBtns[id].classList.toggle('secili', tool === id);
    if (tool === 'kkd') goggles.classList.add('acik');
  }
  function pickTool(id) {
    if (G.phase !== 'adim' || !S || S.busy) { tool = id; refreshBelt(); sfx.click(); return; }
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
    if (S.focus && sd.tip === 'cevir') { if (tool === 'anahtar') P.show('anahtar', D.focusPoint(S.focus), HS[S.focus].axis, focusDir(S.focus)); else P.hide(); }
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

  // ------------------------------------------------------------ single press-and-hold actions
  function doPress() {
    const sd = S.sd, id = S.focus;
    S.gesture = false; S.busy = true; ring(1);
    if (sd.dogruHedef) { // leak test: spray foam on this joint, watch for bubbles
      const ok = val(sd.dogruHedef, J.v);
      P.show('kopuk', D.focusPoint(id), null, focusDir(id)); sfx2.sprey();
      S.sprayT = 0.6;
      setTimeout(() => {
        if (!S || S.sd !== sd) return;
        D.actions.kopuk(id);
        if (id !== ok) {
          info(`<b>${HS[id].ad}:</b> kabarcık yok. Diğer rakoru dene.`, 1800);
          setTimeout(() => { if (S?.sd === sd) { S.busy = false; P.hide(); unfocus(); } }, 1300);
          return;
        }
        P.hide();
        stepDone('<b>Kabarcık!</b> Kaçak burada.', 1100, false);
      }, 650);
      return;
    }
    if (/fis/.test(sd.anim || '')) sfx2.fisCek(); else if (/Ac|Kapat|gaz/.test(sd.anim || '')) sfx2.vana(); else if (sd.anim === 'reset') sfx2.kombi();
    D.actions[sd.anim]?.(id);
    stepDone(null, 800, false);
  }

  // ------------------------------------------------------------ hold models
  function setupHold(sd) {
    S.holding = false;
    if (sd.model === 'basinc') {
      S.p = S.p ?? sd.p0 ?? J.v.p0 ?? D.st.pressure;
      D.setPressure(S.p);
      gauge('Sistem basıncı', true, [25, 40, 62.5]); setGauge(S.p / 4, `${bar(S.p)} bar`);
    } else if (sd.model === 'hava') {
      S.ht = S.ht ?? 0; gauge('', false);
    } else if (sd.model === 'vakum') {
      S.mic = S.mic ?? 20000; gauge('Vakum', true, [86, 100, 100]); setGauge(vacK(S.mic), `${fmt(S.mic)} mikron`);
    } else if (sd.model === 'sarj') {
      S.g = S.g ?? 0; S.target = J.v.gram;
      gauge(`Terazi · hedef ${S.target} g`, true, [(0.97 / 1.2) * 100, (1.03 / 1.2) * 100, (1.06 / 1.2) * 100]); setGauge(S.g / (S.target * 1.2), `${Math.round(S.g)} g`); D.drawScale(S.g);
    }
  }
  const vacK = m => 1 - (Math.log10(m) - 2) / (Math.log10(20000) - 2); // 100 µ → 1, 20000 µ → 0 (log scale)

  function holdStep(dt) {
    const sd = S.sd;
    if (sd.model === 'basinc') {
      if (S.holding) {
        S.p += 0.34 * dt; D.setPressure(S.p); D.fillTick(); waterSnd.set(0.6); ring((S.p - 1) / 0.5);
        if (S.p >= 2.5) { // relief valve territory
          S.holding = false; waterSnd.set(0);
          J.kalite -= 25; S.p = 1.5; D.setPressure(1.5);
          D.spray(HS['k-emniyet'].pos, 0.8);
          bigText('FAZLA BASTIN!', 'kotu', 'Basınç 2,5 barı geçti. Fazlası boşaltıldı, ventil su atmak üzereydi.', 1700);
          return stepDone(null, 600);
        }
      } else waterSnd.set(0);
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
      if (S.holding) { S.mic = 300 + (S.mic - 300) * Math.exp(-dt * 1.35); pumpSnd.set(0.7); }
      else { pumpSnd.set(0); if (S.mic < 20000) S.mic = Math.min(20000, S.mic + dt * 15); }
      setGauge(vacK(S.mic), `${fmt(S.mic)} mikron`);
    } else if (sd.model === 'sarj') {
      if (S.holding) {
        S.g += dt * (S.target * 0.26); hiss.set(0.4, 1800);
        if (S.g > S.target * 1.06) {
          S.holding = false; hiss.set(0);
          J.kalite -= 25; bigText('FAZLA GAZ!', 'kotu', 'Etiket değerini geçtin. Fazlası geri toplandı: süre ve gaz kaybı.', 1700);
          G.time -= 4; return stepDone(null, 600);
        }
      } else hiss.set(0);
      setGauge(S.g / (S.target * 1.2), `${Math.round(S.g)} g`); D.drawScale(S.g);
    }
  }

  function release(silent = false) {
    if (!S?.holding) return;
    S.holding = false;
    hiss.set(0); waterSnd.set(0); pumpSnd.set(0);
    const sd = S.sd;
    if (sd.model === 'hava') { D.setBleed(0); P.setTwist(0); }
    if (silent) return;
    if (sd.model === 'basinc') {
      if (S.p < 1.0) { hint('Basınç hâlâ <b>düşük</b> (1 barın altı). Biraz daha basılı tut.'); return; }
      if (S.p > 1.6) { J.kalite -= 10; info('Biraz fazla oldu: hedef <b>1–1,5 bar</b>.', 1800); }
      return stepDone(`Basınç <b>${bar(S.p)} bar</b> ✓`, 500);
    }
    if (sd.model === 'hava') {
      const a = J.v.hava;
      if (S.ht < a + 0.3) { J.kalite -= 10; S.ht = Math.max(0, S.ht - 0.2); hint('Hava <b>bitmeden</b> kapattın, peteğin üstü hâlâ soğuk. Tekrar basılı tut.'); sfx.yanlis(); return; }
      if (S.ht > a + 1.3) { J.kalite -= 15; bigText('YERE SU AKTI', 'kotu', 'Su gelince hemen kapatılır.', 1400); }
      return stepDone('Hava alındı ✓', 500);
    }
    if (sd.model === 'vakum') {
      if (S.mic > 500) { J.kalite -= 10; sfx.yanlis(); hint(`<b>${fmt(S.mic)} mikron</b>: içeride hâlâ nem ve hava var. <b>500 altına</b> in.`); return; }
      return stepDone(`Vakum <b>${fmt(S.mic)} mikron</b> ✓`, 500);
    }
    if (sd.model === 'sarj') {
      if (S.g < S.target * 0.97) { hint(`Terazi <b>${Math.round(S.g)} g</b>. Hedef <b>${S.target} g</b>: biraz daha.`); return; }
      if (S.g > S.target * 1.03) J.kalite -= 10;
      return stepDone(`Şarj <b>${Math.round(S.g)} g</b> ✓`, 500);
    }
  }

  // ------------------------------------------------------------ input
  const cv = renderer.domElement;
  const ptr = { down: false, lastX: 0 };
  const onDown = e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    ptr.down = true; ptr.lastX = e.clientX;
    try { cv.setPointerCapture(e.pointerId); } catch {}
    if (G.phase === 'teshis') { const id = pick(e.clientX, e.clientY, J.inspectIds); if (id) { inspect(id); backBtn.style.display = 'none'; } return; }
    if (G.phase !== 'adim' || !S || S.busy) return;
    const sd = S.sd;
    if (!S.focus) { // area view: tap an outlined part to move close
      const id = pick(e.clientX, e.clientY, S.ids);
      if (!id) return;
      sfx.click();
      if (sd.guvenlik && !targets(sd).includes(id)) { // went for the next job before the safety step
        violate();
        if (S && ACTION.includes(S.sd.tip) && targets(S.sd).includes(id)) focus(id);
        return;
      }
      if (!ACTION.includes(sd.tip)) return;
      return focus(id);
    }
    if (S.armT < ARM) return;
    S.gesture = true; S.press = 0;
    if (sd.tip === 'tut') { S.holding = true; if (sd.model === 'hava') hiss.set(0.8); }
  };
  const onMove = e => {
    if (!ptr.down || !S?.gesture) return;
    const sd = S.sd;
    const dx = e.clientX - ptr.lastX; ptr.lastX = e.clientX;
    const W = Math.max(320, innerWidth);
    if (sd.tip === 'cevir') {
      const want = sd.yon === 'sik' ? 1 : -1;
      const rad = dx / (W * 0.5) * Math.PI; // half a screen width = half a turn
      if (rad * want > 0) { S.acc += Math.abs(rad); S.thr += Math.abs(rad); S.wrong = 0; }
      else if (rad) { S.wrong += Math.abs(dx); if (S.wrong > 90) { S.wrong = 0; hint(`<b>Ters yön!</b> Sağa sıkar, sola gevşer. Şimdi <b>${sd.yon === 'sik' ? 'sağa' : 'sola'}</b> kaydır.`); } }
      const sg = turnSign(S.focus);
      D.turnPart(S.focus, -want * S.acc * sg);
      // ratchet: the wrench swings ~60° with the nut, then clicks back for the next swing
      if (S.thr > 1.05) { S.thr -= 1.05; sfx.click(); }
      S.tw = -want * S.thr * sg; P.setTwist(S.tw);
      const k = S.acc / (sd.tur * Math.PI * 2);
      if (sd.tork) {
        setGauge(k / 1.12, k < 0.8 ? 'sık…' : k <= 1 ? '<b>TAMAM</b> bırak' : 'FAZLA!');
        if (k > 1.12) { // over-torque
          S.gesture = false; ptr.down = false; J.kalite -= 25;
          bigText('FAZLA SIKTIN!', 'kotu', 'Conta / havşa ezildi. Yenisiyle tekrar yapıldı: kalite düştü.', 1700); sfx.kirilma();
          return stepDone(null, 700);
        }
      } else {
        setGauge(k, `%${Math.min(100, Math.round(k * 100))}`);
        if (k >= 1) { S.gesture = false; return stepDone(null, 700); }
      }
    } else if (sd.tip === 'temizle') {
      S.sp = Math.max(-0.045, Math.min(0.045, S.sp + dx / W * 0.15)); P.sponge(S.sp);
      if (Math.random() < 0.2) D.foamPuff(D.focusPoint(S.focus), true);
      S.dirt = Math.max(0, S.dirt - Math.abs(dx) / (W * 3.2));
      if (J.def.id === 'klima-filtre') D.setDust(S.dirt); else D.setGunk(S.dirt);
      setGauge(1 - S.dirt, `%${Math.round((1 - S.dirt) * 100)}`);
      waterSnd.set(0.35);
      if (S.dirt <= 0.04) { S.gesture = false; waterSnd.set(0); D.setDust(0); D.setGunk(0); return stepDone('Tertemiz ✓', 500); }
    }
  };
  const onUp = () => {
    ptr.down = false; waterSnd.set(0);
    if (!S || !S.gesture) return;
    S.gesture = false;
    const sd = S.sd;
    if (sd.tip === 'tikla') { S.press = 0; ring(0); return; }
    if (sd.tip === 'tut') return release();
    if (sd.tip === 'cevir') {
      S.thr = 0; // the wrench swings back for the next throw, the nut stays
      if (sd.tork) {
        const k = S.acc / (sd.tur * Math.PI * 2);
        if (k >= 0.8) return stepDone('Tam kıvamında sıkıldı ✓', 600);
        hint('Biraz daha <b>sık</b>: göstergede yeşil bölgeye gel.');
      }
    }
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
    D.setHighlight([]); gauge('', false); hint(null); prompt(null); P.hide(); backBtn.style.display = 'none';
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
    bigText(q >= 80 ? 'TAMİR EDİLDİ' : 'İŞ BİTTİ', q >= 80 ? 'iyi' : 'sari', `Müşteri memnuniyeti %${Math.round(q)}`, 1300);
    reportEl.innerHTML = '';
    reportEl.append(h('div', { class: 'hud-kutu' },
      h('h4', {}, def.ad),
      h('div', { class: 'kalite', style: { color: q >= 80 ? 'var(--ok)' : q >= 50 ? 'var(--accent)' : 'var(--bad)' } }, `%${Math.round(q)} ${J.isgHit ? '· İSG ✗' : ''}`),
      h('div', { class: 'kusur' }, h('b', {}, `+${fmt(total)} puan`), bonus > 0 ? ` · hız bonusu` : ''),
      h('div', { class: 'kusur', html: '• ' + def.ders })));
    setTimeout(() => { if (reportEl.firstChild) reportEl.innerHTML = ''; }, 3800);
    setTimeout(() => { if (G.phase !== 'bitti') { flyArea('oda', []); setTimeout(() => startJob(), 500); } }, 1500);
  }

  // ------------------------------------------------------------ intro
  function showIntro() {
    const card = h('div', { class: 'ayar-kart' }, h('div', { class: 'kart' },
      h('div', { class: 'alt-baslik' }, 'Tesisat Teknolojisi ve İklimlendirme'),
      h('h2', {}, 'Acil Servis'),
      h('p', {}, `${Math.round(config.sure / 60)} dakikada olabildiğince çok arızayı doğru ve güvenli tamir et. Çağrılar karışık gelir: kombi, petek, musluk, sifon, klima.`),
      h('ol', { class: 'ders-listesi' },
        h('li', { html: '<b>İncele:</b> Çerçeveli parçalara dokun, yakından bak, belirtiyi oku.' }),
        h('li', { html: '<b>Teşhis:</b> Arızayı seç. Yanlış teşhis <b>−6 sn</b>.' }),
        h('li', { html: '<b>Tamir:</b> Çerçeveli parçaya dokun, kamera yaklaşır. Orada ekranda <b>basılı tut</b> ya da <b>sağa / sola kaydır</b> (sağa sıkar, sola gevşer). Gerekirse alt kemerden aleti seç.' }),
        h('li', { html: '<b>İSG:</b> Su tesisatında önce <b>vana</b>, elektrikli cihazda önce <b>fiş</b>, gazla çalışırken <b>eldiven + gözlük</b>. Unutursan Bülent gelir, iş puanı yarıya iner.' }),
        h('li', { html: '<b>Puan:</b> Hızlı ve temiz iş bonus kazandırır, üst üste kusursuz iş kombo yapar.' })),
      h('div', { class: 'not', style: { marginBottom: '12px' } }, 'Süreler oyun için hızlandırıldı; basınç, vakum ve bakım değerleri gerçek servis değerleridir.'),
      h('button', { class: 'btn tam', onclick: () => { card.remove(); sfx.click(); startJob(); } }, 'Başla')));
    document.body.append(card);
    return card;
  }
  const introCard = showIntro();

  // ------------------------------------------------------------ loop
  let lastTick = 99, walkPh = 0, stepLatch = false, tAll = 0;
  function update(dt) {
    dt = Math.min(dt, 0.05); tAll += dt;
    if (G.phase !== 'intro' && G.phase !== 'bitti') {
      G.time -= dt; G.elapsed += dt;
      const sec = Math.ceil(Math.max(0, G.time));
      timeEl.textContent = sec; timeEl.classList.toggle('az', G.time <= 10);
      if (G.time <= 10 && sec !== lastTick) { lastTick = sec; sfx.tik(); }
      if (G.time <= 0) return endGame();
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
    // camera: walk between rooms (slow, head bob, footsteps), glide into close-ups
    const dist = cam.pos.distanceTo(camT.pos);
    const k = 1 - Math.pow(dist > 0.8 ? 0.05 : 0.004, dt);
    cam.pos.lerp(camT.pos, k); cam.look.lerp(camT.look, 1 - Math.pow(0.003, dt));
    const walk = Math.max(0, Math.min(1, (dist - 0.8) * 1.4));
    walkPh += dt * 8.5 * walk;
    const bob = Math.sin(walkPh) * 0.02 * walk;
    if (walk > 0.25 && Math.sin(walkPh) < -0.95 && !stepLatch) { stepLatch = true; D.footstep(); }
    if (Math.sin(walkPh) > 0) stepLatch = false;
    camera.position.copy(cam.pos); camera.position.y += bob;
    camera.lookAt(cam.look.x, cam.look.y + bob * 0.5, cam.look.z);
    camera.rotateZ(Math.sin(walkPh * 0.5) * 0.007 * walk);
    D.updateOutline(camera.position, tAll);
  }

  let ended = false;
  function endGame() {
    if (ended) return; ended = true;
    G.phase = 'bitti';
    hiss.stop(); waterSnd.stop(); pumpSnd.stop();
    cardEl?.remove(); D.setHighlight([]); hint(null); gauge('', false); prompt(null); P.hide(); backBtn.style.display = 'none';
    bigText('SÜRE DOLDU', 'sari', '', 1500);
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
    reaim();
  }

  function dispose() {
    cleanupInput();
    hiss.stop(); waterSnd.stop(); pumpSnd.stop();
    hud.remove(); flash.remove(); goggles.remove(); cardEl?.remove(); introCard?.remove();
    styleEl.remove(); document.body.classList.remove('servis');
    document.querySelectorAll('.bulent').forEach(b => b.remove());
    scene.traverse(o => { if (o.userData?.hull) return; o.geometry?.dispose?.(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { x.map?.dispose?.(); x.dispose?.(); }); });
  }

  if (location.search.includes('debug')) {
    window.__servis = {
      G, phase: () => G.phase, job: () => J && { id: J.def.id, step: J.step, v: J.v, kalite: J.kalite },
      step: () => S && { ...S.sd, hedefler: targets(S.sd), ipucu: undefined, soru: undefined, secenekler: undefined, dogruHedef: undefined, focus: S.focus, armed: !!S.focus && S.armT >= ARM, busy: !!S.busy },
      next: () => J && stepDef(J.step + 1) && { ...stepDef(J.step + 1), hedefler: targets(stepDef(J.step + 1)), ipucu: undefined, soru: undefined, secenekler: undefined, dogruHedef: undefined },
      scr: id => screenOf(id), hold: () => S && { p: S.p, ht: S.ht, mic: S.mic, g: S.g, target: S.target, hava: J?.v.hava, acc: S.acc, req: S.sd.tur ? S.sd.tur * Math.PI * 2 : 0, dirt: S.dirt },
      teshis: () => J && J.def.teshis.find(t => t.dogru).t,
      sec: () => S?.sd.secenekler && val(S.sd.secenekler, J.v).find(o => o.dogru).t,
      cam: () => camMode,
    };
  }

  return { scene, camera, update, resize, dispose };
}
