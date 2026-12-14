// Metal Teknolojisi (Kaynakçılık) — Interactive Oxy-Acetylene (Oksigaz) Flame Tuning & Steel Cutting Mini-Game!
// Teaches: Flashback arrestor & DIN 5 goggles İSG, O2/C2H2 regulator limits (acetylene <= 1.5 bar!),
// Live animated Carburizing / Neutral (1:1 · 3150°C) / Oxidizing flame calibration, and torch cutting along a steel plate!
import { h } from '../../core/ui.js';
import { sfx, sfx2, LoopNoise } from '../../core/audio.js';

export const OKSIGAZ_CSS = `
.ok-kaplama {
  position: fixed; inset: 0; z-index: 65; display: flex; align-items: center; justify-content: center;
  padding: max(10px, env(safe-area-inset-top)) 10px max(10px, env(safe-area-inset-bottom));
  background: rgba(6,10,16,.84); backdrop-filter: blur(8px); pointer-events: auto;
}
.ok-kart {
  width: min(470px, 100%); max-height: 93vh; overflow-y: auto;
  background: linear-gradient(165deg, #161c26, #0d1118);
  border: 2px solid rgba(255,138,61,.6); border-radius: 20px; padding: 14px;
  color: #eef3f8; box-shadow: 0 24px 64px rgba(0,0,0,.75);
}
.ok-ust { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 8px; }
.ok-canvas-box {
  position: relative; width: 100%; aspect-ratio: 16 / 9; border-radius: 13px; overflow: hidden;
  border: 2px solid rgba(255,255,255,.16); background: #0a0d12; touch-action: none; margin-bottom: 10px;
}
.ok-canvas-box canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.ok-vana-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 8px 0; }
.ok-vana { background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.14); border-radius: 12px; padding: 9px 10px; }
.ok-vana b { display: flex; justify-content: space-between; font-size: 12.5px; margin-bottom: 4px; }
.ok-vana input { width: 100%; height: 26px; cursor: pointer; }
.ok-durum { border-radius: 10px; padding: 9px 11px; font-size: 12.5px; line-height: 1.4; margin: 8px 0; background: rgba(255,176,40,.14); border: 1px solid rgba(255,176,40,.45); color: #ffe0a3; }
.ok-durum.ok { background: rgba(63,216,134,.16); border-color: #3fd886; color: #a8f8cc; }
.ok-durum.bad { background: rgba(255,88,80,.18); border-color: #ff5850; color: #ffb4ae; }
`;

export function openOksigazMiniGame({ onAward, onClose }) {
  let phase = 'alev'; // 'alev' -> 'kesim' -> 'bitti'
  let o2 = 1.2, c2h2 = 0.7; // bar / valve flow
  let safetyOk = false;
  let cutPct = 0, cutting = false, torchX = 48, torchY = 128;
  const W = 440, H = 248;

  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const flameSnd = new LoopNoise({ freq: 1400, type: 'bandpass', q: 0.9, gain: 0.22 });

  const o2Lbl = h('span', { style: { color: '#56c4ff', fontFamily: 'ui-monospace, monospace' } }, '1.2 bar');
  const acLbl = h('span', { style: { color: '#ffd046', fontFamily: 'ui-monospace, monospace' } }, '0.7 bar');
  const o2Sl = h('input', { type: 'range', min: '0.2', max: '3.5', step: '0.1', value: '1.2', style: { accentColor: '#38bdf8' } });
  const acSl = h('input', { type: 'range', min: '0.1', max: '1.8', step: '0.1', value: '0.7', style: { accentColor: '#f5b43c' } });
  const statusEl = h('div', { class: 'ok-durum' });
  const isgBtn = h('button', { class: 'btn ikincil tam', style: { marginBottom: '8px' }, onclick: () => {
    sfx.dogru(); safetyOk = true; isgBtn.disabled = true;
    isgBtn.textContent = '✓ DIN 5 Oksigaz Gözlüğü + Alev Geri Tepme Emniyeti Kontrol Edildi';
    isgBtn.style.borderColor = '#3fd886'; isgBtn.style.color = '#a8f8cc';
    evalFlame();
  } }, '🥽 1) DIN 5 Gözlük Tak & Alev Geri Tepme Emniyetini Kontrol Et');
  const nextBtn = h('button', { class: 'btn tam', disabled: true, onclick: () => {
    if (phase === 'alev') {
      sfx.dogru(); phase = 'kesim';
      controlsWrap.style.display = 'none';
      nextBtn.style.display = 'none';
      statusEl.className = 'ok-durum ok';
      statusEl.innerHTML = '🔥 <b>Adım 3 — Oksigaz Sac Kesimi:</b> Parmağınla/fareyle mavi nötr alevi çelik sacın solundan sağına doğru çizgi boyunca yavaşça sürükle (%100)!';
      flameSnd.set(0.65, 1900);
    }
  } }, '🔥 Nötr Alev Hazır — Sac Kesimine Geç →');

  const controlsWrap = h('div', {},
    isgBtn,
    h('div', { class: 'ok-vana-grid' },
      h('div', { class: 'ok-vana' }, h('b', {}, h('span', {}, '🔵 Oksijen (O₂)'), o2Lbl), o2Sl),
      h('div', { class: 'ok-vana' }, h('b', {}, h('span', {}, '🟡 Asetilen (C₂H₂)'), acLbl), acSl)));

  function getFlameState() {
    if (c2h2 > 1.45) return { type: 'tehlike', ok: false, txt: '🚨 <b>TEHLİKE!</b> Asetilen basıncı <b>1.5 bar</b> üzerine çıkamaz (kendiliğinden patlama riski!). Asetileni 0.4–0.6 bar aralığına düşür!' };
    const ratio = o2 / Math.max(0.1, c2h2 * 4.5); // ideal ~1.0 when O2=2.2..2.6 and C2H2=0.5
    if (o2 < 1.8 || o2 > 3.0 || c2h2 < 0.3 || c2h2 > 0.7) {
      if (ratio < 0.88) return { type: 'karburlu', ok: false, txt: '🟠 <b>Karbürlü (Fazla Asetilen) Alev:</b> Uzun sarı isli tüy oluştu. Oksijeni <b>2.0–2.8 bar</b>, Asetileni <b>0.4–0.6 bar</b> yap.' };
      if (ratio > 1.18) return { type: 'oksit', ok: false, txt: '🟣 <b>Oksitleyici (Fazla Oksijen) Alev:</b> Kısa sert tıslayan alev çeliği yakar! Oksijeni düşürüp nötr dengeye getir.' };
      return { type: 'ayar', ok: false, txt: '⚠ Basınç aralığını düzenle: <b>Oksijen 2.0–2.8 bar</b>, <b>Asetilen 0.4–0.6 bar</b>.' };
    }
    if (ratio < 0.88) return { type: 'karburlu', ok: false, txt: '🟠 <b>Karbürlü Alev:</b> Asetilen biraz fazla — oksijeni hafif artır veya asetileni kıs.' };
    if (ratio > 1.18) return { type: 'oksit', ok: false, txt: '🟣 <b>Oksitleyici Alev:</b> Oksijen biraz fazla — oksijeni hafif kısarak keskin mavi nötr koniyi yakala.' };
    return { type: 'notr', ok: true, txt: '✅ <b>MÜKEMMEL NÖTR ALEV (~3150°C)!</b> Keskin parlak mavi iç çekirdek — çelik kaynağı ve kesimi için ideal!' };
  }

  function evalFlame() {
    o2 = parseFloat(o2Sl.value); c2h2 = parseFloat(acSl.value);
    o2Lbl.textContent = `${o2.toFixed(1)} bar`; acLbl.textContent = `${c2h2.toFixed(1)} bar`;
    const st = getFlameState();
    statusEl.className = 'ok-durum' + (st.type === 'tehlike' ? ' bad' : (st.ok ? ' ok' : ''));
    statusEl.innerHTML = st.txt + (!safetyOk ? '<br><small>⚠ Önce yukarıdan İSG gözlüğü ve alev geri tepme kontrolünü onayla!</small>' : '');
    nextBtn.disabled = !(st.ok && safetyOk);
    flameSnd.set(0.35 + o2 * 0.1, st.type === 'oksit' ? 2800 : (st.type === 'karburlu' ? 700 : 1550));
  }
  o2Sl.addEventListener('input', evalFlame);
  acSl.addEventListener('input', evalFlame);
  evalFlame();

  // Cutting canvas interaction
  const sparks = [];
  const stage = h('div', { class: 'ok-canvas-box' }, cv);
  const toL = e => { const r = stage.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
  stage.addEventListener('pointerdown', e => { if (phase !== 'kesim') return; cutting = true; try { stage.setPointerCapture(e.pointerId); } catch {} });
  stage.addEventListener('pointermove', e => {
    if (phase !== 'kesim' || !cutting) return;
    const p = toL(e);
    torchX = Math.max(48, Math.min(W - 48, p.x));
    torchY = 128 + (p.y - 128) * 0.25;
    const progress = (torchX - 48) / (W - 96);
    if (progress > cutPct && progress - cutPct < 0.22) {
      cutPct = Math.min(1, progress);
      for (let i = 0; i < 5; i++) sparks.push({ x: torchX, y: 128, vx: (Math.random() - 0.3) * 140, vy: 40 + Math.random() * 140, life: 0.35 + Math.random() * 0.3 });
      statusEl.innerHTML = `🔥 <b>Çelik Sac Kesiliyor: %${Math.round(cutPct * 100)}</b> (900°C ön tav + oksijen jeti)`;
      if (cutPct >= 0.96) {
        phase = 'bitti'; cutting = false; flameSnd.stop();
        sfx.saglam();
        statusEl.className = 'ok-durum ok';
        statusEl.innerHTML = '🏆 <b>OKSİGAZ KESİMİ TAMAMLANDI! (+650 Puan)</b><br><small>Nötr alev (~3150°C) çeliği oksitlemeden ısıtır; kesme oksijeni eriği temizce üfler.</small>';
        onAward?.(650);
        setTimeout(() => { cleanup(); onClose?.(); }, 1900);
      }
    }
  });
  stage.addEventListener('pointerup', () => { cutting = false; });

  let raf = 0, t = 0, lastT = performance.now();
  function draw(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; t += dt;
    ctx.fillStyle = '#090d14'; ctx.fillRect(0, 0, W, H);

    if (phase === 'alev') {
      // Brass Oxy-Acetylene Torch Nozzle on left
      ctx.fillStyle = '#c89e42'; ctx.fillRect(24, H / 2 - 14, 72, 28);
      ctx.fillStyle = '#e6c266'; ctx.fillRect(96, H / 2 - 8, 22, 16);
      const st = getFlameState();
      const wobble = Math.sin(t * 42) * 3;
      const outerLen = st.type === 'karburlu' ? 240 : (st.type === 'oksit' ? 120 : 185);
      const innerLen = st.type === 'karburlu' ? 135 : (st.type === 'oksit' ? 42 : 76);

      // Outer flame envelope
      const og = ctx.createLinearGradient(118, H / 2, 118 + outerLen, H / 2);
      if (st.type === 'karburlu') { og.addColorStop(0, 'rgba(255,180,60,0.9)'); og.addColorStop(0.55, 'rgba(255,110,20,0.65)'); og.addColorStop(1, 'rgba(120,60,20,0)'); }
      else if (st.type === 'oksit') { og.addColorStop(0, 'rgba(170,130,255,0.95)'); og.addColorStop(0.6, 'rgba(90,140,255,0.5)'); og.addColorStop(1, 'rgba(60,100,255,0)'); }
      else { og.addColorStop(0, 'rgba(90,210,255,0.95)'); og.addColorStop(0.5, 'rgba(56,150,255,0.55)'); og.addColorStop(1, 'rgba(120,160,255,0)'); }
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.moveTo(118, H / 2 - 9);
      ctx.quadraticCurveTo(118 + outerLen * 0.55, H / 2 - 28 + wobble, 118 + outerLen + wobble, H / 2);
      ctx.quadraticCurveTo(118 + outerLen * 0.55, H / 2 + 28 - wobble, 118, H / 2 + 9);
      ctx.fill();

      // Inner bright core cone (crisp light-blue for Neutral!)
      ctx.fillStyle = st.type === 'karburlu' ? 'rgba(255,235,160,0.92)' : 'rgba(225,250,255,0.96)';
      ctx.beginPath();
      ctx.moveTo(118, H / 2 - 6);
      ctx.lineTo(118 + innerLen + wobble * 0.4, H / 2);
      ctx.lineTo(118, H / 2 + 6);
      ctx.fill();

      ctx.fillStyle = '#9eb4c8'; ctx.font = 'bold 12px monospace';
      ctx.fillText(st.type === 'notr' ? 'NÖTR ALEV · 3150°C (İDEAL)' : (st.type === 'karburlu' ? 'KARBÜRLÜ ALEV (FAZLA ASETİLEN)' : 'OKSİTLEYİCİ ALEV (FAZLA OKSİJEN)'), 130, 28);
    } else {
      // Steel plate with dashed cut guide + glowing molten kerf!
      ctx.fillStyle = '#525b68'; ctx.fillRect(34, 46, W - 68, 164);
      ctx.strokeStyle = '#9aa6b5'; ctx.lineWidth = 3; ctx.strokeRect(34, 46, W - 68, 164);
      // Chalk guide line
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(48, 128); ctx.lineTo(W - 48, 128); ctx.stroke(); ctx.setLineDash([]);
      // Cut kerf
      const cutEnd = 48 + cutPct * (W - 96);
      ctx.strokeStyle = '#0e1116'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(48, 128); ctx.lineTo(cutEnd, 128); ctx.stroke();
      // Glowing hot orange edge behind torch
      const hg = ctx.createLinearGradient(Math.max(48, cutEnd - 65), 128, cutEnd + 8, 128);
      hg.addColorStop(0, 'rgba(255,80,20,0)'); hg.addColorStop(1, 'rgba(255,190,60,0.95)');
      ctx.strokeStyle = hg; ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(Math.max(48, cutEnd - 65), 128); ctx.lineTo(cutEnd, 128); ctx.stroke();
      // Glowing blue neutral torch tip
      ctx.fillStyle = '#70e4ff'; ctx.beginPath(); ctx.arc(cutEnd, 128, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cutEnd, 128, 5, 0, Math.PI * 2); ctx.fill();
      // Flying slag sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i]; sp.life -= dt; if (sp.life <= 0) { sparks.splice(i, 1); continue; }
        sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 260 * dt;
        ctx.fillStyle = '#ffbe40'; ctx.beginPath(); ctx.arc(sp.x, sp.y, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    raf = requestAnimationFrame(draw);
  }
  raf = requestAnimationFrame(draw);

  function cleanup() { cancelAnimationFrame(raf); flameSnd.stop(); overlay.remove(); }
  const overlay = h('div', { class: 'ok-kaplama' },
    h('div', { class: 'ok-kart' },
      h('div', { class: 'ok-ust' },
        h('div', { class: 'alt-baslik' }, '🔥 KAYNAKÇILIK · OKSİGAZ (OKSİ-ASETİLEN) İSTASYONU'),
        h('button', { class: 'btn ikincil kucuk', onclick: () => { sfx.click(); cleanup(); onClose?.(); } }, '✕ Kapat')),
      stage, statusEl, controlsWrap, nextBtn));
  document.body.append(overlay);
  return { close: cleanup };
}
