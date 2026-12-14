// Tactile Mobile-First Mini-Games & Engineering Learning Cards for Tesisat: Acil Servis!
// 1. PowerWash-Style Pressure Water-Jet Cleaning Canvas (AC Filter & Evaporator Fins / Drain Pan / Siphon)
// 2. Interactive PTFE Teflon-Tape Wrapping & Ceramic Faucet Cartridge Assembly Bench
// 3. "Nasıl Çalışır?" Engineering Insights for all 12 plumbing & HVAC jobs!
import { h } from '../../core/ui.js';
import { sfx, LoopNoise } from '../../core/audio.js';

export const TESISAT_MG_CSS = `
/* One-Tap Room Station Bar (Mobile-first snag-free camera navigation!) */
.t-istasyon-bar {
  position: fixed; left: 50%; transform: translateX(-50%);
  top: calc(max(8px, env(safe-area-inset-top)) + 114px); z-index: 32;
  display: flex; gap: 4px; flex-wrap: nowrap; justify-content: center; max-width: 96vw;
  padding: 4px 6px; border-radius: 999px;
  background: rgba(11,15,22,.84); border: 1px solid rgba(255,255,255,.15);
  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
  pointer-events: auto; overflow-x: auto; scrollbar-width: none;
}
.t-istasyon-bar::-webkit-scrollbar { display: none; }
.t-istasyon-bar button {
  background: rgba(255,255,255,.06); color: #dce4ef; border: 1px solid rgba(255,255,255,.12);
  border-radius: 999px; padding: 5px 10px; font: 600 11.5px "Segoe UI", system-ui, sans-serif;
  cursor: pointer; white-space: nowrap; flex: none;
}
.t-istasyon-bar button.aktif { background: rgba(79,209,139,.24); border-color: #4fd18b; color: #b8ffe0; }

/* Pressure-Wash Canvas Mini-Game Modal */
.yika-kaplama {
  position: fixed; inset: 0; z-index: 65; display: flex; align-items: center; justify-content: center;
  padding: max(12px, env(safe-area-inset-top)) 12px max(12px, env(safe-area-inset-bottom));
  background: rgba(6,10,16,.78); backdrop-filter: blur(8px); pointer-events: auto;
  animation: servisGir .2s ease-out;
}
.yika-kart {
  width: min(460px, 100%); max-height: 92vh; overflow-y: auto;
  background: linear-gradient(165deg, #161d28, #0f141d);
  border: 2px solid rgba(86,204,255,.55); border-radius: 20px; padding: 14px;
  color: #eef3f8; box-shadow: 0 24px 64px rgba(0,0,0,.72);
}
.yika-ust { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 8px; }
.yika-baslik { font: 800 15.5px "Segoe UI", system-ui, sans-serif; color: #7fe0ff; }
.yika-yuzde { font: 900 18px ui-monospace, Consolas, monospace; color: #4ade80; }
.yika-tuval-sar {
  position: relative; width: 100%; aspect-ratio: 4 / 3; border-radius: 14px; overflow: hidden;
  border: 2px solid rgba(255,255,255,.16); background: #0c121a; touch-action: none; cursor: crosshair;
}
.yika-tuval-sar canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.yika-bar { height: 10px; border-radius: 99px; background: rgba(255,255,255,.1); overflow: hidden; margin: 10px 0 8px; }
.yika-bar-dolu { height: 100%; width: 0%; background: linear-gradient(90deg, #38bdf8, #4ade80); transition: width .08s; }
.yika-not { font-size: 12.2px; color: #b9c7d8; line-height: 1.42; background: rgba(255,255,255,.05); border-radius: 10px; padding: 8px 10px; }

/* PTFE Teflon Wrap & Cartridge Bench */
.teflon-sar {
  position: relative; height: 150px; border-radius: 14px; overflow: hidden; margin: 10px 0;
  background: radial-gradient(circle at 50% 40%, #1d2838, #0e141e);
  border: 1px solid rgba(255,255,255,.15); display: flex; align-items: center; justify-content: center;
  touch-action: none; cursor: ew-resize;
}

.t-nasil-kart {
  position: fixed; left: 50%; transform: translateX(-50%);
  bottom: calc(max(12px, env(safe-area-inset-bottom)) + 92px); z-index: 44;
  width: min(480px, 92vw); background: rgba(12,18,28,.94);
  border: 1px solid rgba(79,209,139,.55); border-radius: 14px; padding: 12px 15px;
  color: #eef3f8; box-shadow: 0 14px 36px rgba(0,0,0,.6); pointer-events: auto;
  backdrop-filter: blur(12px); animation: servisGir .25s ease-out;
}
.t-nasil-kart .n-ust { display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; }
.t-nasil-kart .n-baslik { font: 800 12.5px "Segoe UI", system-ui, sans-serif; color: #5ef0a0; letter-spacing: .5px; text-transform: uppercase; }
.t-nasil-kart p { margin: 0; font-size: 13px; line-height: 1.45; color: #dce5f0; }

@media (max-width: 720px) {
  .t-istasyon-bar { top: calc(max(6px, env(safe-area-inset-top)) + 124px); padding: 3px 4px; gap: 3px; }
  .t-istasyon-bar button { padding: 4px 7px; font-size: 10.5px; }
}
`;

export const TESISAT_HOW_IT_WORKS = {
  'klima-filtre': {
    baslik: 'Klima Filtresi ve Evaporatör Isı Transferi',
    metin: 'İç ünite fanı oda havasını soğuk alüminyum serpantin kanatlarından geçirir. Tozla tıkanan filtre hava debisini %40 düşürür, serpantinde buzlanma ve bakteri/koku oluşumuna yol açar.',
  },
  'klima-drenaj': {
    baslik: 'Klima Yoğuşma Suyu ve Drenaj Tavası',
    metin: 'Klima havayı soğuturken içindeki nemi suya dönüştürür (yoğuşma). Drenaj tavası veya borusu yosunla tıkanırsa su dışarı akamaz ve iç üniteden odaya damlar.',
  },
  'klima-gaz': {
    baslik: 'Soğutucu Akışkan (R32) Kaçak Testi, Vakum ve Şarjı',
    metin: 'Klima devresinde kaçak tamir edildikten sonra sisteme mutlaka ≤500 mikron vakum uygulanır; borudaki nem ve hava alınmadan gaz basılırsa kompresör arızalanır. Gaz etiketteki gramaja göre tartılarak basılır.',
  },
  'klima-kacak': {
    baslik: 'Soğutucu Akışkan (R32) Vakum ve Şarjı',
    metin: 'Klima devresinde kaçak sonrası sisteme mutlaka ≤500 mikron vakum uygulanır; borudaki nem ve hava alınmadan gaz basılırsa kompresör arızalanır.',
  },
  'kombi-basinc': {
    baslik: 'Kombi Kapalı Devre Basıncı (1,0–1,5 bar)',
    metin: 'Kombi tesisatındaki su soğukken 1,0–1,5 bar arasında olmalıdır. 0,8 bar altında basınç prosestatı pompayı susuz çalışmaktan korumak için kombiyi kilitler.',
  },
  'kombi-emniyet': {
    baslik: 'Genleşme Tankı ve 3 Bar Emniyet Ventili',
    metin: 'Isınan su genleşir. Dolum musluğu açık unutulursa basınç 3 barı aşar ve emniyet ventili tesisatı patlamaktan korumak için suyu tahliye eder; fazla basınç petek pürjöründen 1,2–1,5 bara düşürülür.',
  },
  'kombi-yuksek': {
    baslik: 'Genleşme Tankı ve 3 Bar Emniyet Ventili',
    metin: 'Isınan su genleşir. Dolum musluğu açık unutulursa basınç 3 barı aşar ve emniyet ventili tesisatı patlamaktan korumak için suyu tahliye eder.',
  },
  'kombi-gaz': {
    baslik: 'Doğalgaz İyonizasyon Alev Güvenliği',
    metin: 'Kombi ateşleme yaptığında iyonizasyon elektrodu alevi görmezse (örneğin gaz vanası kapalıysa) patlamayı önlemek için 3 saniyede gaz valfini keser ve arıza kodu verir.',
  },
  'petek-hava': {
    baslik: 'Radyatörde Hava Kilitlenmesi ve Pürjör',
    metin: 'Hava sudan hafif olduğu için peteğin üst kısmında birikir ve sıcak suyun dolaşımını keser. Pürjör vanasından hava çıkıp kesintisiz su gelince ısı dengesi sağlanır.',
  },
  'petek-vana': {
    baslik: 'Termostatik Vana (TRV) İğnesi Nasıl Çalışır?',
    metin: 'Yaz boyunca kapalı kalan TRV vanasının içindeki yaylı pirinç pim kireçten sıkışabilir. Pimi nazikçe serbest bırakmak sıcak suyun peteğe yeniden akmasını sağlar.',
  },
  musluk: {
    baslik: 'Seramik Kartuşlu Batarya Sızdırmazlığı',
    metin: 'Modern mikser musluklarda iki ayna parlaklığında seramik disk su akışını keser. Kireç/kum bu diskleri çizince musluk kapalıyken bile su damlatmaya başlar.',
  },
  sifon: {
    baslik: 'Lavabo Sifonunda Su Perdesi (Koku Kilidi)',
    metin: 'U-şeklindeki sifon haznesinde daima bir miktar temiz su kalır; bu su perdesi kanalizasyon kokusunun ve gazlarının banyoya geri dönmesini engeller.',
  },
  'flex-hortum': {
    baslik: 'Örgülü Flex Hortum ve EPDM Conta',
    metin: 'Paslanmaz çelik örgülü flex hortumun ucundaki kauçuk conta rakorun aşırı sıkılmasıyla ezilip kesilebilir; ideal torkta sıkılan conta tam sızdırmazlık sağlar.',
  },
  rakor: {
    baslik: 'Rakor Bağlantısı ve PTFE (Teflon) Sızdırmazlık',
    metin: 'Dişli boru bağlantılarında PTFE bant saat yönünde sarılarak metal dişler arasındaki mikro boşlukları doldurur ve yüksek şebeke basıncında sızıntıyı önler.',
  },
};

// =========================================================================
// 1. POWERWASH-STYLE PRESSURE SPRAY CLEANING MINI-GAME (Touch + Mouse!)
// =========================================================================
export function openPressureWash({ mode = 'filtre', onProgress, onComplete }) {
  const titles = {
    filtre: { ad: '💦 Tazyikli Suyla Klima Filtresi & Serpantin Yıkama', not: 'Parmağınla / fareyle basılı tutup gezdir! Basınçlı su püskürterek toz ve küf tabakasını tamamen temizle (%92+).' },
    drenaj: { ad: '💦 Klima Drenaj Tavası & Yosun Temizliği', not: 'Drenaj kanalındaki yosun ve çamur tabakasına tazyikli su tutarak yoğuşma giderini tamamen aç.' },
    sifon: { ad: '💦 Lavabo Sifonu Tıkanıklık & Yağ Temizliği', not: 'Sifon haznesindeki saç, sabun ve yağ birikintilerini tazyikli suyla yıkayıp gideri tertemiz yap.' },
  };
  const meta = titles[mode] || titles.filtre;
  const W = 440, H = 330;

  // Base clean metallic surface canvas + erasable grime overlay canvas + live spray particle canvas
  const baseCv = document.createElement('canvas'); baseCv.width = W; baseCv.height = H;
  const dirtCv = document.createElement('canvas'); dirtCv.width = W; dirtCv.height = H;
  const fxCv = document.createElement('canvas'); fxCv.width = W; fxCv.height = H;

  const bg = baseCv.getContext('2d');
  const dg = dirtCv.getContext('2d');
  const fg = fxCv.getContext('2d');

  // --- Draw sparkling realistic clean metal underneath ---
  if (mode === 'filtre') {
    const gr = bg.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, '#c8d6e4'); gr.addColorStop(0.5, '#e6eef7'); gr.addColorStop(1, '#9fb0c4');
    bg.fillStyle = gr; bg.fillRect(0, 0, W, H);
    // Evaporator metallic cooling fins + fine nylon mesh grid
    for (let y = 18; y < H - 18; y += 7) {
      bg.fillStyle = y % 14 === 0 ? 'rgba(40,65,92,0.34)' : 'rgba(255,255,255,0.45)';
      bg.fillRect(22, y, W - 44, 2);
    }
    // Copper heat-exchanger U-tubes visible behind the fins
    bg.strokeStyle = '#c87c46'; bg.lineWidth = 8;
    for (let y = 44; y < H - 30; y += 44) {
      bg.beginPath(); bg.moveTo(26, y); bg.lineTo(W - 26, y); bg.stroke();
    }
    // Crisp Twin Filter Frames
    bg.strokeStyle = '#243040'; bg.lineWidth = 10;
    bg.strokeRect(20, 16, W / 2 - 26, H - 32);
    bg.strokeRect(W / 2 + 6, 16, W / 2 - 26, H - 32);
    bg.strokeStyle = 'rgba(20,40,60,0.22)'; bg.lineWidth = 1;
    for (let x = 24; x < W - 24; x += 10) { bg.beginPath(); bg.moveTo(x, 20); bg.lineTo(x, H - 20); bg.stroke(); }
  } else if (mode === 'drenaj') {
    bg.fillStyle = '#d4dde8'; bg.fillRect(0, 0, W, H);
    bg.fillStyle = '#9aa8b8'; bg.fillRect(24, 52, W - 48, H - 104);
    bg.fillStyle = '#c4d2e0'; bg.fillRect(36, 68, W - 72, H - 136);
    bg.fillStyle = '#182230'; bg.beginPath(); bg.arc(W - 85, H / 2, 26, 0, Math.PI * 2); bg.fill();
    bg.strokeStyle = '#6e8298'; bg.lineWidth = 5; bg.stroke();
  } else {
    bg.fillStyle = '#cfd8e4'; bg.fillRect(0, 0, W, H);
    bg.fillStyle = '#eef4fa'; bg.beginPath(); bg.arc(W / 2, H / 2, 128, 0, Math.PI * 2); bg.fill();
    bg.strokeStyle = '#7c8ea2'; bg.lineWidth = 14; bg.stroke();
    bg.fillStyle = '#18222e'; bg.beginPath(); bg.arc(W / 2, H / 2, 42, 0, Math.PI * 2); bg.fill();
  }

  // --- Draw thick organic dirt/dust/mold layer on dirtCv ---
  const grimeColor = mode === 'filtre' ? '#4d463c' : (mode === 'drenaj' ? '#3b4a2b' : '#4a3724');
  dg.fillStyle = grimeColor;
  dg.globalAlpha = 0.94;
  dg.fillRect(18, 14, W - 36, H - 28);
  for (let i = 0; i < 420; i++) {
    dg.fillStyle = i % 3 === 0 ? 'rgba(30,24,18,0.55)' : (i % 3 === 1 ? 'rgba(112,98,78,0.45)' : 'rgba(65,78,44,0.42)');
    dg.beginPath();
    dg.arc(24 + Math.random() * (W - 48), 20 + Math.random() * (H - 40), 6 + Math.random() * 24, 0, Math.PI * 2);
    dg.fill();
  }
  dg.globalAlpha = 1;

  // Grid cell tracker (22 x 16 = 352 cells) for fast, exact % cleanliness without slow getImageData!
  const GX = 22, GY = 16;
  const cells = new Uint8Array(GX * GY); // 0 = dirty, 1 = clean
  let cleanedCount = 0;
  let pct = 0;
  let spraying = false, pointerX = W / 2, pointerY = H / 2;
  let done = false;
  const drops = [];
  const spraySnd = new LoopNoise({ freq: 2400, type: 'bandpass', q: 0.65, gain: 0.28 });

  const pctEl = h('div', { class: 'yika-yuzde' }, '%0');
  const barFill = h('div', { class: 'yika-bar-dolu' });
  const stage = h('div', { class: 'yika-tuval-sar' }, baseCv, dirtCv, fxCv);

  function washAt(x, y) {
    // Erase dirt with soft water-jet circle
    dg.save();
    dg.globalCompositeOperation = 'destination-out';
    const r = 34;
    const rad = dg.createRadialGradient(x, y, 6, x, y, r);
    rad.addColorStop(0, 'rgba(0,0,0,1)');
    rad.addColorStop(0.7, 'rgba(0,0,0,0.85)');
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    dg.fillStyle = rad;
    dg.beginPath(); dg.arc(x, y, r, 0, Math.PI * 2); dg.fill();
    dg.restore();

    // Mark grid cells cleaned
    for (let gy = 0; gy < GY; gy++) {
      for (let gx = 0; gx < GX; gx++) {
        const idx = gy * GX + gx;
        if (cells[idx]) continue;
        const cx = ((gx + 0.5) / GX) * W;
        const cy = ((gy + 0.5) / GY) * H;
        if (Math.hypot(cx - x, cy - y) < r * 0.92) {
          cells[idx] = 1;
          cleanedCount++;
        }
      }
    }
    pct = Math.min(100, Math.round((cleanedCount / (GX * GY)) * 100));
    pctEl.textContent = `%${pct}`;
    barFill.style.width = `${pct}%`;
    onProgress?.(1 - pct / 100);

    // Spawn glistening water spray particles
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      drops.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 30, life: 0.25 + Math.random() * 0.25, r: 2 + Math.random() * 3.5 });
    }

    if (pct >= 92 && !done) {
      done = true;
      spraying = false;
      spraySnd.stop();
      dg.clearRect(0, 0, W, H);
      pctEl.textContent = '%100 ✓';
      barFill.style.width = '100%';
      sfx.dogru();
      setTimeout(() => { cleanup(); onComplete?.(); }, 520);
    }
  }

  function toLocal(e) {
    const r = stage.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  }
  stage.addEventListener('pointerdown', e => {
    if (done) return;
    e.stopPropagation();
    try { stage.setPointerCapture(e.pointerId); } catch {}
    spraying = true;
    const p = toLocal(e); pointerX = p.x; pointerY = p.y;
    washAt(p.x, p.y);
    spraySnd.set(0.85, 2600);
  });
  stage.addEventListener('pointermove', e => {
    if (!spraying || done) return;
    e.stopPropagation();
    const p = toLocal(e); pointerX = p.x; pointerY = p.y;
    washAt(p.x, p.y);
  });
  const stopSpray = () => { spraying = false; spraySnd.set(0); };
  stage.addEventListener('pointerup', stopSpray);
  stage.addEventListener('pointercancel', stopSpray);

  let raf = 0, lastT = performance.now();
  function anim(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    fg.clearRect(0, 0, W, H);
    // Draw pressurized spray nozzle cone + droplets!
    if (spraying && !done) {
      fg.save();
      const grad = fg.createLinearGradient(W, H, pointerX, pointerY);
      grad.addColorStop(0, 'rgba(130,220,255,0.2)');
      grad.addColorStop(1, 'rgba(220,248,255,0.85)');
      fg.strokeStyle = grad; fg.lineWidth = 10; fg.lineCap = 'round';
      fg.beginPath(); fg.moveTo(W - 14, H - 10); fg.lineTo(pointerX, pointerY); fg.stroke();
      fg.fillStyle = 'rgba(220,250,255,0.7)';
      fg.beginPath(); fg.arc(pointerX, pointerY, 24, 0, Math.PI * 2); fg.fill();
      fg.restore();
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]; d.life -= dt;
      if (d.life <= 0) { drops.splice(i, 1); continue; }
      d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 320 * dt;
      fg.fillStyle = `rgba(170,234,255,${Math.min(1, d.life * 3)})`;
      fg.beginPath(); fg.arc(d.x, d.y, d.r, 0, Math.PI * 2); fg.fill();
    }
    if (!done) raf = requestAnimationFrame(anim);
  }
  raf = requestAnimationFrame(anim);

  function cleanup() {
    cancelAnimationFrame(raf);
    spraySnd.stop();
    overlay.remove();
  }

  const overlay = h('div', { class: 'yika-kaplama' },
    h('div', { class: 'yika-kart' },
      h('div', { class: 'yika-ust' }, h('div', { class: 'yika-baslik' }, meta.ad), pctEl),
      stage,
      h('div', { class: 'yika-bar' }, barFill),
      h('div', { class: 'yika-not' }, meta.not)));
  document.body.append(overlay);
  return { close: cleanup };
}

// =========================================================================
// 2. INTERACTIVE PTFE TEFLON-TAPE WRAPPING MINI-GAME (for rakor / flex-hortum)
// =========================================================================
export function openTeflonWrap({ onComplete }) {
  let wraps = 0;
  let dragging = false, lastX = 0, acc = 0;
  const targetWraps = 4;

  const statusEl = h('b', { style: { color: '#7fe0ff', fontFamily: 'ui-monospace, monospace' } }, '0 / 4 tur sarıldı');
  const layersEl = h('div', { style: { display: 'flex', gap: '4px', alignItems: 'center' } });

  const stage = h('div', { class: 'teflon-sar' },
    h('div', { style: { textAlign: 'center', pointerEvents: 'none' } },
      h('div', { style: { width: '190px', height: '54px', borderRadius: '8px', background: 'linear-gradient(180deg, #e0bd60, #a87e28, #e0bd60)', border: '2px solid #725416', position: 'relative', margin: '0 auto 10px', boxShadow: '0 8px 20px rgba(0,0,0,.5)' } },
        layersEl),
      h('div', { style: { fontSize: '13px', fontWeight: 700, color: '#dbe6f4' } }, '👉 Parmağını SAĞA (saat yönü) kaydırarak PTFE Teflon bant sar')));

  layersEl.style.cssText = 'position:absolute;inset:3px 16px;background:rgba(255,255,255,0);border-radius:4px;transition:all .15s;';

  stage.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; try { stage.setPointerCapture(e.pointerId); } catch {} });
  stage.addEventListener('pointermove', e => {
    if (!dragging || wraps >= targetWraps) return;
    const dx = e.clientX - lastX; lastX = e.clientX;
    if (dx > 0) {
      acc += dx;
      if (acc >= 52) {
        acc = 0; wraps++;
        sfx.click();
        statusEl.textContent = `${wraps} / ${targetWraps} tur sarıldı`;
        layersEl.style.background = `rgba(248,252,255,${0.24 * wraps})`;
        layersEl.style.boxShadow = wraps >= targetWraps ? '0 0 18px rgba(255,255,255,0.65)' : 'none';
        if (wraps >= targetWraps) {
          dragging = false;
          statusEl.textContent = '4 / 4 TUR · SIZDIRMAZLIK TAMAM ✓';
          statusEl.style.color = '#4ade80';
          sfx.dogru();
          setTimeout(() => { overlay.remove(); onComplete?.(); }, 480);
        }
      }
    }
  });
  stage.addEventListener('pointerup', () => { dragging = false; });

  const overlay = h('div', { class: 'yika-kaplama' },
    h('div', { class: 'yika-kart' },
      h('div', { class: 'yika-ust' }, h('div', { class: 'yika-baslik' }, '🧵 PTFE Teflon Bant Sarımı'), statusEl),
      stage,
      h('div', { class: 'yika-not' }, '<b>Meslek İpucu:</b> PTFE bant mutlaka dişlerin sıkma yönünde (<b>saat yönünde</b>) 4–5 tur sarılır; ters sarılırsa rakor sıkılırken bant sıyrılır ve su kaçırır!')));
  document.body.append(overlay);
  return { close: () => overlay.remove() };
}
