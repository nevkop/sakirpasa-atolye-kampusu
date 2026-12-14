// Plastik Teknolojisi: Seri Üretim — 4 Tactile Industrial Mini-Games (Mobile-First!).
// 1. Polymer Granule Selection & Hopper Pouring
// 2. Steel Mold Cavity Cleaning & Silicone Release Spray Canvas
// 3. Industrial PLC Touch Control Panel (Temp °C · Pressure bar · Cooling sn + Live Defect Simulator!)
// 4. Deburring Knife Trim & Interactive Digital Vernier Caliper (mm) Quality Control!
import { h } from '../../core/ui.js';
import { sfx, sfx2, LoopNoise } from '../../core/audio.js';
import { POLIMERLER } from './gorevler.js';

export const PLASTIK_CSS = `
.pl-hud { position: fixed; inset: 0; pointer-events: none; z-index: 22; font-family: "Segoe UI", system-ui, sans-serif; }
.pl-ust {
  position: fixed; top: 0; left: 0; right: 0; z-index: 30;
  display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;
  padding: max(10px, env(safe-area-inset-top)) 12px 0;
}
.pl-ust > * { pointer-events: auto; }
.pl-istasyon {
  position: fixed; left: 50%; transform: translateX(-50%);
  top: calc(max(8px, env(safe-area-inset-top)) + 114px); z-index: 32;
  display: flex; gap: 4px; overflow-x: auto; max-width: 96vw;
  padding: 4px 6px; border-radius: 999px;
  background: rgba(11,16,24,.84); border: 1px solid rgba(255,255,255,.15);
  backdrop-filter: blur(10px); pointer-events: auto; scrollbar-width: none;
}
.pl-istasyon::-webkit-scrollbar { display: none; }
.pl-istasyon button {
  background: rgba(255,255,255,.06); color: #dce4ef; border: 1px solid rgba(255,255,255,.12);
  border-radius: 999px; padding: 5px 10px; font: 600 11.5px "Segoe UI", system-ui, sans-serif;
  cursor: pointer; white-space: nowrap; flex: none;
}
.pl-istasyon button.aktif { background: rgba(63,182,232,.26); border-color: #3fb6e8; color: #b8eeff; }

.pl-ipucu {
  position: fixed; left: 50%; transform: translateX(-50%);
  top: calc(max(8px, env(safe-area-inset-top)) + 52px); z-index: 31;
  background: rgba(11,16,24,.88); border: 1px solid rgba(63,182,232,.4); border-radius: 11px;
  padding: 6px 14px; font-size: 13px; color: #eef4fa; text-align: center;
  max-width: min(560px, 94vw); backdrop-filter: blur(10px);
}
.pl-ipucu b { color: #5ad4ff; }

.pl-adim-serit {
  position: fixed; left: 50%; transform: translateX(-50%);
  bottom: max(12px, env(safe-area-inset-bottom)); z-index: 32;
  display: flex; gap: 6px; flex-wrap: nowrap; overflow-x: auto; max-width: 96vw;
  padding: 6px 8px; border-radius: 16px;
  background: rgba(11,16,24,.88); border: 1px solid rgba(255,255,255,.16);
  backdrop-filter: blur(12px); pointer-events: auto; scrollbar-width: none;
}
.pl-adim-serit::-webkit-scrollbar { display: none; }
.pl-adim-btn {
  display: flex; flex-direction: column; align-items: center; gap: 2px;
  min-width: 72px; padding: 7px 9px; border-radius: 11px;
  background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.14);
  color: #cfd8e4; font: 700 11px "Segoe UI", system-ui, sans-serif; cursor: pointer; flex: none;
}
.pl-adim-btn .em { font-size: 18px; }
.pl-adim-btn.hedef { border-color: #3fb6e8; background: rgba(63,182,232,.2); color: #fff; box-shadow: 0 0 14px rgba(63,182,232,.35); }
.pl-adim-btn.tamam { border-color: #3fd886; background: rgba(63,216,134,.18); color: #9effc8; }

/* Modals */
.pl-kaplama {
  position: fixed; inset: 0; z-index: 65; display: flex; align-items: center; justify-content: center;
  padding: max(12px, env(safe-area-inset-top)) 12px max(12px, env(safe-area-inset-bottom));
  background: rgba(6,10,16,.78); backdrop-filter: blur(8px); pointer-events: auto;
}
.pl-kart {
  width: min(460px, 100%); max-height: 92vh; overflow-y: auto;
  background: linear-gradient(165deg, #141c28, #0d131c);
  border: 2px solid rgba(63,182,232,.55); border-radius: 20px; padding: 15px;
  color: #eef3f8; box-shadow: 0 24px 64px rgba(0,0,0,.72);
}
.pl-poli-grid { display: flex; flex-direction: column; gap: 7px; margin: 10px 0; }
.pl-poli-btn {
  display: flex; align-items: center; gap: 10px; text-align: left; width: 100%;
  background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.15);
  border-radius: 11px; padding: 9px 11px; color: #eef3f8; cursor: pointer;
}
.pl-poli-btn.secili { border-color: #4ade80; background: rgba(74,222,128,.16); }
.pl-poli-btn.yanlis { border-color: #ff5d55; background: rgba(255,93,85,.15); opacity: .65; }
.pl-nokta { width: 18px; height: 18px; border-radius: 50%; flex: none; box-shadow: 0 0 8px rgba(0,0,0,.5); }
.pl-poli-btn b { display: block; font-size: 13.5px; }
.pl-poli-btn small { display: block; font-size: 11.5px; color: #9eb0c4; line-height: 1.3; }

/* PLC Panel */
.plc-ekran {
  background: #08131f; border: 2px solid #2b4c6b; border-radius: 13px; padding: 12px; margin: 8px 0;
}
.plc-satir { margin-bottom: 10px; }
.plc-satir-ust { display: flex; justify-content: space-between; font: 700 13px "Segoe UI", system-ui, sans-serif; margin-bottom: 3px; }
.plc-satir-ust b { font-family: ui-monospace, Consolas, monospace; color: #5ad4ff; font-size: 15px; }
.plc-slider { width: 100%; accent-color: #3fb6e8; height: 26px; cursor: pointer; }
.plc-kusur {
  border-radius: 10px; padding: 9px 11px; font-size: 12.5px; line-height: 1.4;
  background: rgba(255,176,40,.14); border: 1px solid rgba(255,176,40,.45); color: #ffe0a3;
  margin-top: 6px;
}
.plc-kusur.ok { background: rgba(63,216,134,.16); border-color: #3fd886; color: #a8f8cc; }

/* Digital Vernier Caliper QC */
.kumpas-alan {
  background: #0b121c; border: 1px solid rgba(255,255,255,.15); border-radius: 13px;
  padding: 12px; margin: 8px 0;
}
.kumpas-lcd {
  background: #8da184; color: #121c12; border: 3px solid #161b22; border-radius: 8px;
  padding: 8px 12px; text-align: right; font: 900 32px ui-monospace, Consolas, monospace;
  letter-spacing: 1px; margin-bottom: 10px;
}
.kumpas-gorsel {
  position: relative; height: 92px; background: linear-gradient(180deg, #1b2432, #121822);
  border-radius: 10px; overflow: hidden; margin-bottom: 8px;
}
.kumpas-cetvel { position: absolute; top: 10px; left: 10px; right: 10px; height: 18px; background: repeating-linear-gradient(90deg, #cfd8e4 0 2px, transparent 2px 10px); opacity: .7; }
.kumpas-cene-sabit { position: absolute; left: 26px; top: 28px; width: 12px; height: 54px; background: linear-gradient(90deg, #d8e2ee, #8d9aa8); border-radius: 2px; }
.kumpas-parca { position: absolute; left: 38px; top: 38px; height: 38px; border-radius: 6px; box-shadow: inset 0 2px 6px rgba(255,255,255,.3); }
.kumpas-cene-hareket { position: absolute; top: 28px; width: 14px; height: 54px; background: linear-gradient(90deg, #f2be38, #c48e12); border-radius: 2px; box-shadow: 0 0 10px rgba(242,190,56,.4); }

.pl-nasil {
  position: fixed; left: 50%; transform: translateX(-50%);
  bottom: calc(max(12px, env(safe-area-inset-bottom)) + 84px); z-index: 44;
  width: min(480px, 92vw); background: rgba(12,18,28,.95);
  border: 1px solid rgba(63,182,232,.55); border-radius: 14px; padding: 12px 15px;
  color: #eef3f8; box-shadow: 0 14px 36px rgba(0,0,0,.6); pointer-events: auto;
}
.pl-nasil .n-ust { display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; gap: 8px; }
.pl-nasil .n-baslik { font: 800 12.5px "Segoe UI", system-ui, sans-serif; color: #5ad4ff; text-transform: uppercase; }
.pl-nasil p { margin: 0; font-size: 13px; line-height: 1.45; color: #dce5f0; }

@media (max-width: 720px) {
  .pl-istasyon { top: calc(max(6px, env(safe-area-inset-top)) + 122px); padding: 3px 4px; gap: 3px; }
  .pl-istasyon button { padding: 4px 6px; font-size: 10px; }
  .pl-ipucu { font-size: 11px; line-height: 1.22; padding: 4px 9px; top: calc(max(6px, env(safe-area-inset-top)) + 54px); }
  .pl-adim-btn { min-width: 64px; padding: 6px 7px; font-size: 10px; }
}
`;

// =========================================================================
// 1. POLYMER RESIN SELECTION & HOPPER FILLING MINI-GAME
// =========================================================================
export function openResinLoader({ order, onWrong, onComplete }) {
  let picked = null;
  let fill = 0;
  let pouring = false;
  let raf = 0;

  const pourBar = h('div', { style: { height: '10px', borderRadius: '99px', background: 'rgba(255,255,255,.1)', overflow: 'hidden', margin: '8px 0' } });
  const pourFill = h('div', { style: { height: '100%', width: '0%', background: 'linear-gradient(90deg, #3fb6e8, #4ade80)', transition: 'width .05s' } });
  pourBar.append(pourFill);
  const pourBtn = h('button', { class: 'btn tam', disabled: true }, '⬇️ Basılı Tut — Granülleri Huniye Dök (%0)');
  const errEl = h('div', { class: 'hata', style: { minHeight: '18px', marginBottom: '4px' } });

  const list = h('div', { class: 'pl-poli-grid' });
  POLIMERLER.forEach(p => {
    const b = h('button', { class: 'pl-poli-btn', onclick: () => {
      if (p.id === order.polimer) {
        sfx.dogru();
        picked = p;
        errEl.textContent = '';
        list.querySelectorAll('button').forEach(x => x.classList.remove('secili'));
        b.classList.add('secili');
        pourBtn.disabled = false;
        pourBtn.textContent = `⬇️ Basılı Tut — ${p.id} Granüllerini Huniye Dök (%0)`;
      } else {
        sfx.yanlis();
        b.classList.add('yanlis');
        b.disabled = true;
        errEl.textContent = `❌ ${p.id} bu ürünün özelliklerine uymuyor! Müşteri isterini tekrar oku.`;
        onWrong?.();
      }
    } },
      h('span', { class: 'pl-nokta', style: { background: p.hex } }),
      h('div', {}, h('b', {}, `${p.ad} · ${p.sicaklik}`), h('small', {}, p.ozellik)));
    list.append(b);
  });

  const pourSnd = new LoopNoise({ freq: 1800, type: 'bandpass', q: 1.1, gain: 0.22 });
  let lastT = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    if (pouring && picked && fill < 100) {
      fill = Math.min(100, fill + dt * 78);
      pourFill.style.width = `${fill}%`;
      pourBtn.textContent = `⬇️ ${picked.id} Granülleri Doluyor… (%${Math.round(fill)})`;
      if (fill >= 100) {
        pouring = false;
        pourSnd.stop();
        sfx.dogru();
        setTimeout(() => { cleanup(); onComplete?.(picked); }, 320);
        return;
      }
    }
    raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);

  pourBtn.addEventListener('pointerdown', e => {
    if (pourBtn.disabled) return;
    e.preventDefault(); pouring = true; pourSnd.set(0.75, 1900);
  });
  const stopPour = () => { pouring = false; pourSnd.set(0); };
  window.addEventListener('pointerup', stopPour);
  window.addEventListener('pointercancel', stopPour);

  function cleanup() {
    cancelAnimationFrame(raf);
    pourSnd.stop();
    window.removeEventListener('pointerup', stopPour);
    window.removeEventListener('pointercancel', stopPour);
    overlay.remove();
  }

  const overlay = h('div', { class: 'pl-kaplama' },
    h('div', { class: 'pl-kart' },
      h('div', { class: 'alt-baslik' }, 'ADIM 1 · HAMMADDE SEÇİMİ & HUNİ DOLUMU'),
      h('h3', { style: { margin: '4px 0 6px' } }, order.ad),
      h('p', { style: { margin: '0 0 8px', fontSize: '13px', color: '#cfe0f0' } }, `“${order.musteri}”`),
      list, errEl, pourBar, pourBtn));
  document.body.append(overlay);
  return { close: cleanup };
}

// =========================================================================
// 2. MOLD CAVITY CLEANING & SILICONE RELEASE SPRAY CANVAS MINI-GAME
// =========================================================================
export function openMoldPrep({ order, onComplete }) {
  const W = 420, H = 300;
  const baseCv = document.createElement('canvas'); baseCv.width = W; baseCv.height = H;
  const dirtCv = document.createElement('canvas'); dirtCv.width = W; dirtCv.height = H;
  const fxCv = document.createElement('canvas'); fxCv.width = W; fxCv.height = H;
  const bg = baseCv.getContext('2d'), dg = dirtCv.getContext('2d'), fg = fxCv.getContext('2d');

  // Gleaming CNC-machined steel mold cavity with ejector pins & cooling channels
  const gr = bg.createLinearGradient(0, 0, W, H);
  gr.addColorStop(0, '#9aa8b8'); gr.addColorStop(0.5, '#d4e0ec'); gr.addColorStop(1, '#7c8a9c');
  bg.fillStyle = gr; bg.fillRect(0, 0, W, H);
  bg.strokeStyle = '#334050'; bg.lineWidth = 10; bg.strokeRect(18, 18, W - 36, H - 36);
  // Machined cavity pocket + ejector pin circles
  bg.fillStyle = '#4c5c70'; bg.fillRect(68, 56, W - 136, H - 112);
  bg.strokeStyle = '#b4c6da'; bg.lineWidth = 4; bg.strokeRect(68, 56, W - 136, H - 112);
  for (const [ex, ey] of [[112, 96], [W - 112, 96], [112, H - 96], [W - 112, H - 96], [W / 2, H / 2]]) {
    bg.fillStyle = '#dfe8f2'; bg.beginPath(); bg.arc(ex, ey, 14, 0, Math.PI * 2); bg.fill();
    bg.strokeStyle = '#253040'; bg.lineWidth = 3; bg.stroke();
  }

  // Residual burnt plastic film to clean & coat with silicone mold release
  dg.fillStyle = 'rgba(72,56,42,0.88)'; dg.fillRect(24, 24, W - 48, H - 48);
  for (let i = 0; i < 240; i++) {
    dg.fillStyle = i % 2 ? 'rgba(38,28,20,0.5)' : 'rgba(120,96,72,0.4)';
    dg.beginPath(); dg.arc(30 + Math.random() * (W - 60), 30 + Math.random() * (H - 60), 8 + Math.random() * 20, 0, Math.PI * 2); dg.fill();
  }

  const GX = 20, GY = 14, cells = new Uint8Array(GX * GY);
  let cleaned = 0, spraying = false, px = W / 2, py = H / 2, done = false;
  const spraySnd = new LoopNoise({ freq: 4400, type: 'highpass', q: 0.5, gain: 0.22 });
  const pctEl = h('b', { style: { color: '#4ade80', fontFamily: 'ui-monospace, monospace', fontSize: '18px' } }, '%0');
  const stage = h('div', { style: { position: 'relative', width: '100%', aspectRatio: '420 / 300', borderRadius: '13px', overflow: 'hidden', border: '2px solid rgba(255,255,255,.16)', touchAction: 'none', cursor: 'crosshair' } }, baseCv, dirtCv, fxCv);
  [baseCv, dirtCv, fxCv].forEach(c => { c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;'; });

  function sprayAt(x, y) {
    dg.save(); dg.globalCompositeOperation = 'destination-out';
    const r = 36, rad = dg.createRadialGradient(x, y, 6, x, y, r);
    rad.addColorStop(0, 'rgba(0,0,0,1)'); rad.addColorStop(1, 'rgba(0,0,0,0)');
    dg.fillStyle = rad; dg.beginPath(); dg.arc(x, y, r, 0, Math.PI * 2); dg.fill(); dg.restore();

    for (let gy = 0; gy < GY; gy++) for (let gx = 0; gx < GX; gx++) {
      const idx = gy * GX + gx; if (cells[idx]) continue;
      if (Math.hypot(((gx + 0.5) / GX) * W - x, ((gy + 0.5) / GY) * H - y) < r * 0.92) { cells[idx] = 1; cleaned++; }
    }
    const pct = Math.min(100, Math.round((cleaned / (GX * GY)) * 100));
    pctEl.textContent = `%${pct}`;
    if (pct >= 90 && !done) {
      done = true; spraying = false; spraySnd.stop(); dg.clearRect(0, 0, W, H);
      pctEl.textContent = '%100 ✓'; sfx.dogru();
      setTimeout(() => { cleanup(); onComplete?.(); }, 460);
    }
  }
  const toL = e => { const r = stage.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
  stage.addEventListener('pointerdown', e => { if (done) return; spraying = true; try { stage.setPointerCapture(e.pointerId); } catch {} const p = toL(e); px = p.x; py = p.y; sprayAt(p.x, p.y); spraySnd.set(0.8); });
  stage.addEventListener('pointermove', e => { if (!spraying || done) return; const p = toL(e); px = p.x; py = p.y; sprayAt(p.x, p.y); });
  const stop = () => { spraying = false; spraySnd.set(0); };
  stage.addEventListener('pointerup', stop); stage.addEventListener('pointercancel', stop);

  let raf = 0;
  function anim() {
    fg.clearRect(0, 0, W, H);
    if (spraying && !done) {
      fg.fillStyle = 'rgba(170,240,255,0.42)';
      fg.beginPath(); fg.arc(px, py, 30, 0, Math.PI * 2); fg.fill();
    }
    if (!done) raf = requestAnimationFrame(anim);
  }
  raf = requestAnimationFrame(anim);

  function cleanup() { cancelAnimationFrame(raf); spraySnd.stop(); overlay.remove(); }
  const overlay = h('div', { class: 'pl-kaplama' },
    h('div', { class: 'pl-kart' },
      h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' } },
        h('div', { class: 'alt-baslik' }, 'ADIM 2 · KALIP TEMİZLİĞİ & AYIRICI SPREY'), pctEl),
      stage,
      h('div', { style: { fontSize: '12.5px', color: '#b9c8d8', marginTop: '8px' } },
        'Parmağını/fareyi gezdirerek CNC çelik kalıp boşluğunu temizle ve silikon kalıp ayırıcı uygula (%90+).')));
  document.body.append(overlay);
  return { close: cleanup };
}

// =========================================================================
// 3. INDUSTRIAL PLC TOUCH CONTROL PANEL (Temp · Pressure · Cooling + Defect Predictor!)
// =========================================================================
export function openPlcPanel({ order, doorClosed, initial = null, onSafetyViolation, onComplete }) {
  let temp = initial?.temp ?? 180, bar = initial?.bar ?? 65, cool = initial?.cool ?? 7;

  const tVal = h('b', {}, `${temp} °C`);
  const bVal = h('b', {}, `${bar} bar`);
  const cVal = h('b', {}, `${cool} sn`);
  const defectBox = h('div', { class: 'plc-kusur' });

  const tSl = h('input', { type: 'range', min: '165', max: '315', step: '1', value: String(temp), class: 'plc-slider' });
  const bSl = h('input', { type: 'range', min: '55', max: '155', step: '1', value: String(bar), class: 'plc-slider' });
  const cSl = h('input', { type: 'range', min: '4', max: '24', step: '1', value: String(cool), class: 'plc-slider' });

  function evaluate() {
    temp = parseInt(tSl.value, 10); bar = parseInt(bSl.value, 10); cool = parseInt(cSl.value, 10);
    tVal.textContent = `${temp} °C`; bVal.textContent = `${bar} bar`; cVal.textContent = `${cool} sn`;
    const errs = [];
    if (temp < order.hedefSic[0]) errs.push('❄ Sıcaklık düşük → <b>Eksik Dolum (Short Shot)</b> riski!');
    else if (temp > order.hedefSic[1]) errs.push('🔥 Sıcaklık yüksek → <b>Yanık İzi / Polimer Bozunması</b> riski!');
    if (bar < order.hedefBas[0]) errs.push('⬇ Basınç düşük → Kalıp köşeleri tam dolmaz!');
    else if (bar > order.hedefBas[1]) errs.push('💥 Basınç fazla → <b>Çapaklanma (Flash)</b> oluşur!');
    if (cool < order.hedefSog[0]) errs.push('⏱ Soğutma kısa → Parça sıcak çıkar, <b>Çarpılma (Warpage)</b> olur!');
    else if (cool > order.hedefSog[1]) errs.push('⏳ Soğutma gereksiz uzun → Seri üretim hızı düşer!');

    const ok = errs.length === 0;
    defectBox.className = 'plc-kusur' + (ok ? ' ok' : '');
    defectBox.innerHTML = ok
      ? `✅ <b>İDEAL PROSES PENCERESİ!</b> ${order.polimer} için sıcaklık, basınç ve soğutma tam dengede.`
      : errs.join('<br>');
    return ok;
  }
  tSl.addEventListener('input', evaluate);
  bSl.addEventListener('input', evaluate);
  cSl.addEventListener('input', evaluate);
  evaluate();

  const startBtn = h('button', { class: 'btn tam', style: { marginTop: '10px' }, onclick: () => {
    if (!doorClosed) {
      sfx.bulent();
      overlay.remove();
      onSafetyViolation?.();
      return;
    }
    const ok = evaluate();
    sfx2.obdBip?.();
    overlay.remove();
    onComplete?.({ temp, bar, cool, perfect: ok });
  } }, '⚡ ENJEKSİYON BASKISINI BAŞLAT');

  const overlay = h('div', { class: 'pl-kaplama' },
    h('div', { class: 'pl-kart' },
      h('div', { class: 'alt-baslik' }, `ADIM 3 · PLC PROSES AYARI (${order.polimer})`),
      h('h3', { style: { margin: '4px 0 6px' } }, `${order.ad} — Makine Parametreleri`),
      h('div', { style: { fontSize: '12px', color: '#9eb4c8', marginBottom: '6px' }, html:
        `Hedef Reçete: <b>${order.hedefSic[0]}–${order.hedefSic[1]}°C</b> · <b>${order.hedefBas[0]}–${order.hedefBas[1]} bar</b> · <b>${order.hedefSog[0]}–${order.hedefSog[1]} sn</b>` }),
      h('div', { class: 'plc-ekran' },
        h('div', { class: 'plc-satir' }, h('div', { class: 'plc-satir-ust' }, h('span', {}, '🔥 Silindir Sıcaklığı'), tVal), tSl),
        h('div', { class: 'plc-satir' }, h('div', { class: 'plc-satir-ust' }, h('span', {}, '💨 Enjeksiyon Basıncı'), bVal), bSl),
        h('div', { class: 'plc-satir' }, h('div', { class: 'plc-satir-ust' }, h('span', {}, '❄ Kalıp Soğutma Süresi'), cVal), cSl),
        defectBox),
      startBtn));
  document.body.append(overlay);
  return { close: () => overlay.remove() };
}

// =========================================================================
// 4. DEBURRING TRIM + INTERACTIVE DIGITAL VERNIER CALIPER (mm) QC MINI-GAME
// =========================================================================
export function openCaliperQC({ order, polymerHex, onComplete }) {
  let deburr = 0;
  let trimmed = false;
  const targetPx = Math.round(60 + ((order.olcuMm - 15) / 50) * 145); // proportional width on caliper visual

  const deburrBtn = h('button', { class: 'btn ikincil tam', style: { marginBottom: '10px' }, onclick: () => {
    sfx.click(); deburr += 34;
    if (deburr >= 100) {
      trimmed = true; deburrBtn.disabled = true;
      deburrBtn.textContent = '✓ Kalıp Ayrım Çapağı Temizlendi';
      deburrBtn.style.borderColor = '#4ade80'; deburrBtn.style.color = '#9effc8';
      sfx.dogru();
      checkReady();
    } else {
      deburrBtn.textContent = `🔪 Çapak Bıçağıyla Kenarı Temizle (%${Math.min(100, deburr)})`;
    }
  } }, '🔪 1) Çapak Bıçağıyla Kenarları Temizle (%0)');

  const lcdEl = h('div', { class: 'kumpas-lcd' }, '65.00 mm');
  const partBox = h('div', { class: 'kumpas-parca', style: { width: `${targetPx}px`, background: polymerHex || '#38c28a' } });
  const jawEl = h('div', { class: 'kumpas-cene-hareket', style: { left: '250px' } });
  const calSl = h('input', { type: 'range', min: '12', max: '65', step: '0.05', value: '65', class: 'plc-slider' });
  const statusEl = h('div', { class: 'plc-kusur' }, `Dijital kumpas çenesini kaydırıp parçaya tam değdir (Hedef: ${order.olcuMm.toFixed(2)} ± ${order.tolMm.toFixed(2)} mm)`);
  const approveBtn = h('button', { class: 'btn tam', disabled: true, style: { marginTop: '8px' }, onclick: () => { sfx.dogru(); overlay.remove(); onComplete?.(); } }, '✅ Kalite Kontrolü Onayla & Seri Üretime Geç');

  let calOk = false;
  function checkReady() { approveBtn.disabled = !(trimmed && calOk); }

  function updateCaliper() {
    const mm = parseFloat(calSl.value);
    const clamped = Math.max(order.olcuMm, mm);
    const jawPx = 38 + Math.round(60 + ((clamped - 15) / 50) * 145);
    jawEl.style.left = `${Math.min(290, jawPx)}px`;
    lcdEl.textContent = `${clamped.toFixed(2)} mm`;
    const diff = Math.abs(mm - order.olcuMm);
    calOk = diff <= Math.max(0.45, order.tolMm * 3);
    statusEl.className = 'plc-kusur' + (calOk ? ' ok' : '');
    statusEl.innerHTML = calOk
      ? `✅ <b>ÖLÇÜM DOĞRULANDI: ${order.olcuMm.toFixed(2)} mm</b> (Tolerans ±${order.tolMm.toFixed(2)} mm içinde!)`
      : (mm < order.olcuMm ? '⚠ Çene parçaya dayandı! Tam temas noktasında bırak.' : `Kumpas çenesini sola kaydırarak parçaya değdir (${clamped.toFixed(2)} mm)`);
    checkReady();
  }
  calSl.addEventListener('input', updateCaliper);

  const overlay = h('div', { class: 'pl-kaplama' },
    h('div', { class: 'pl-kart' },
      h('div', { class: 'alt-baslik' }, 'ADIM 4 · ÇAPAK ALMA & DİJİTAL KUMPAS KONTROLÜ'),
      h('h3', { style: { margin: '4px 0 8px' } }, `${order.ad} — Kalite Güvence`),
      deburrBtn,
      h('div', { class: 'kumpas-alan' },
        lcdEl,
        h('div', { class: 'kumpas-gorsel' }, h('div', { class: 'kumpas-cetvel' }), h('div', { class: 'kumpas-cene-sabit' }), partBox, jawEl),
        calSl,
        statusEl),
      approveBtn));
  document.body.append(overlay);
  return { close: () => overlay.remove() };
}

// =========================================================================
// 5. DEFECT TROUBLESHOOTING INSPECTOR (Flash · Short Shot · Warpage!)
// =========================================================================
export function openDefectInspector({ order, onWrong, onComplete }) {
  const defectSvg = order.kusurTip === 'capak'
    ? `<svg viewBox="0 0 260 110" width="230" height="96">
        <polygon points="45,25 215,25 224,35 210,48 228,60 215,85 45,85 32,70 42,52 28,38" fill="#e04a3f" opacity="0.45"/>
        <rect x="52" y="30" width="156" height="50" rx="8" fill="#e04a3f" stroke="#ff9a92" stroke-width="2"/>
        <text x="130" y="60" fill="#fff" font-size="13" font-weight="800" text-anchor="middle">KENARLARDA ÇAPAK (FLASH)</text>
      </svg>`
    : order.kusurTip === 'carpilma'
      ? `<svg viewBox="0 0 260 110" width="230" height="96">
          <path d="M35 78 Q130 22 225 78 L215 92 Q130 44 45 92 Z" fill="#f0b828" stroke="#ffe599" stroke-width="2"/>
          <line x1="35" y1="88" x2="225" y2="88" stroke="#68d8ff" stroke-dasharray="5 4" stroke-width="2"/>
          <text x="130" y="24" fill="#ffe599" font-size="12.5" font-weight="800" text-anchor="middle">EĞİLMİŞ / ÇARPILMIŞ (WARPAGE)</text>
        </svg>`
      : `<svg viewBox="0 0 260 110" width="230" height="96">
          <path d="M45 30 L175 30 Q190 48 168 62 Q184 74 170 84 L45 84 Z" fill="#3da8f0" stroke="#9ad8ff" stroke-width="2"/>
          <rect x="172" y="30" width="44" height="54" rx="4" fill="none" stroke="#ff6b6b" stroke-dasharray="5 4" stroke-width="2.5"/>
          <text x="194" y="60" fill="#ff8a8a" font-size="12" font-weight="900" text-anchor="middle">BOŞ!</text>
        </svg>`;

  const opts = order.kusurSecenek.slice().sort(() => Math.random() - 0.5);
  const errEl = h('div', { class: 'hata', style: { minHeight: '18px' } });
  const wrap = h('div', { class: 'pl-poli-grid' });
  opts.forEach(o => {
    const b = h('button', { class: 'pl-poli-btn', onclick: () => {
      if (o.dogru) {
        sfx.dogru(); b.classList.add('secili');
        setTimeout(() => { overlay.remove(); onComplete?.(); }, 380);
      } else {
        sfx.yanlis(); b.classList.add('yanlis'); b.disabled = true;
        errEl.textContent = '❌ Bu sebep değil! Mevcut PLC değerlerine ve parçadaki kusura dikkat et.';
        onWrong?.();
      }
    } }, h('div', {}, h('b', {}, o.t)));
    wrap.append(b);
  });

  const bp = order.baslangicPlc;
  const overlay = h('div', { class: 'pl-kaplama' },
    h('div', { class: 'pl-kart' },
      h('div', { class: 'alt-baslik' }, `KUSUR AVI · ${order.kusurAd.toUpperCase()}`),
      h('h3', { style: { margin: '4px 0 6px' } }, order.ad),
      h('div', { style: { background: '#0b121c', borderRadius: '12px', padding: '10px', textAlign: 'center', border: '1px solid rgba(255,255,255,.14)' } },
        h('div', { html: defectSvg }),
        h('div', { style: { fontSize: '12px', color: '#ffd066', fontFamily: 'ui-monospace, monospace', marginTop: '4px' } },
          `Mevcut PLC: ${bp.temp}°C · ${bp.bar} bar · ${bp.cool} sn`)),
      h('p', { style: { fontSize: '13px', margin: '8px 0 4px', color: '#d4e2f0' } }, 'Bu kusurun ana sebebi nedir?'),
      wrap, errEl));
  document.body.append(overlay);
  return { close: () => overlay.remove() };
}

// =========================================================================
// 6. RESIN / COLOR CHANGE CYLINDER PURGE MINI-GAME (Black ABS -> Clean PP!)
// =========================================================================
export function openPurgeMiniGame({ order, newHex, onComplete }) {
  let shot = 0;
  const colors = ['#1b1e24', '#4d535c', '#829992', newHex || '#38c28a'];
  const labels = ['Siyah ABS artığı (Kirli)', 'Gri karışım akıyor…', 'Açık ton — neredeyse temiz!', `✓ Saf ${order.polimer} — Silindir tertemiz!`];

  const ribbon = h('div', { style: { height: '42px', borderRadius: '999px', background: colors[0], border: '2px solid rgba(255,255,255,.2)', margin: '10px 0', transition: 'background .35s, box-shadow .35s' } });
  const lblEl = h('div', { style: { fontSize: '13px', fontWeight: 700, color: '#cfe0f0', textAlign: 'center', marginBottom: '10px' } }, labels[0]);
  const btn = h('button', { class: 'btn tam', onclick: () => {
    shot++;
    sfx2.lift?.();
    const idx = Math.min(colors.length - 1, shot);
    ribbon.style.background = colors[idx];
    lblEl.textContent = labels[idx];
    if (shot >= 3) {
      btn.disabled = true;
      btn.textContent = '✓ Silindir Temizlendi — Yeni Üretime Hazır!';
      ribbon.style.boxShadow = `0 0 18px ${newHex}`;
      sfx.dogru();
      setTimeout(() => { overlay.remove(); onComplete?.(); }, 520);
    } else {
      btn.textContent = `🔥 Boşaltma Baskısı (Purge) Yap (${shot} / 3)`;
    }
  } }, '🔥 Boşaltma Baskısı (Purge) Yap (0 / 3)');

  const overlay = h('div', { class: 'pl-kaplama' },
    h('div', { class: 'pl-kart' },
      h('div', { class: 'alt-baslik' }, 'RENK & HAMMADDE DEĞİŞİMİ · SİLİNDİR TEMİZLEME'),
      h('h3', { style: { margin: '4px 0 6px' } }, `${order.eskiPolimer || 'Eski Polimer'} → ${order.polimer}`),
      h('p', { style: { fontSize: '13px', color: '#c4d4e4', margin: '0 0 6px' } },
        'Yeni temiz hammaddeye geçmeden önce silindir içindeki siyah artıkları boşaltma (purge) baskısıyla tamamen arındır!'),
      h('div', { style: { background: '#0b121c', borderRadius: '12px', padding: '12px', border: '1px solid rgba(255,255,255,.14)' } },
        h('div', { style: { fontSize: '11.5px', color: '#8ea2b8', textAlign: 'center' } }, 'MEMEDEN ÇIKAN ERİYİK RENGİ'),
        ribbon, lblEl),
      h('div', { style: { marginTop: '10px' } }, btn)));
  document.body.append(overlay);
  return { close: () => overlay.remove() };
}
