// Interactive Automotive Diagnostic Devices & Tactile Bench Mini-Games for Motorlu Araçlar: Arıza Avı.
// 1. Rugged Handheld OBD-II Scanner (Menu Navigation, DTC Read, Live Telemetry, Clear Codes)
// 2. Digital Multimeter (Rotary Dial Range Selector + Probe Touch Measurement + 7-Segment LCD)
// 3. Spark Plug Bench Mini-Game (Visual Fouling Inspection + 0.80mm Feeler Gauge Gap Adjustment)
// 4. "Nasıl Çalışır?" Educational Engineering Insights for every fault!
import { h } from '../../core/ui.js';
import { sfx, sfx2 } from '../../core/audio.js';

export const CIHAZ_CSS = `
/* ---------- Station Camera Bar (Mobile-First Zero-Stuck Navigation!) ---------- */
.istasyon-bar {
  position: fixed; left: 50%; transform: translateX(-50%);
  top: calc(max(8px, env(safe-area-inset-top)) + 114px); z-index: 32;
  display: flex; gap: 4px; flex-wrap: nowrap; justify-content: center; max-width: 96vw;
  padding: 4px 6px; border-radius: 999px;
  background: rgba(11,15,22,.84); border: 1px solid rgba(255,255,255,.15);
  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
  pointer-events: auto; overflow-x: auto; scrollbar-width: none;
}
.istasyon-bar::-webkit-scrollbar { display: none; }
.istasyon-bar button {
  background: rgba(255,255,255,.06); color: #dce4ef; border: 1px solid rgba(255,255,255,.12);
  border-radius: 999px; padding: 4px 9px; font: 600 11.5px "Segoe UI", system-ui, sans-serif;
  cursor: pointer; white-space: nowrap; flex: none; transition: all .14s;
}
.istasyon-bar button.aktif { background: rgba(255,196,61,.22); border-color: #ffc43d; color: #ffe28a; }
.istasyon-bar button:active { transform: scale(.96); }

/* ---------- Modal Overlay for Interactive Devices ---------- */
.cihaz-kaplama {
  position: fixed; inset: 0; z-index: 65; display: flex; align-items: center; justify-content: center;
  padding: max(12px, env(safe-area-inset-top)) 12px max(12px, env(safe-area-inset-bottom));
  background: rgba(6,9,14,.74); backdrop-filter: blur(8px); pointer-events: auto;
  animation: servisGir .2s ease-out;
}
/* Rugged Handheld OBD-II Scanner */
.obd-kasa {
  width: min(410px, 100%); max-height: 92vh; overflow-y: auto;
  background: linear-gradient(165deg, #272c36, #161920);
  border: 3px solid #f0b024; border-radius: 22px; padding: 14px;
  box-shadow: 0 24px 64px rgba(0,0,0,.72), inset 0 2px 0 rgba(255,255,255,.12);
  color: #eef3f8; font-family: "Segoe UI", system-ui, sans-serif;
}
.obd-ust { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.obd-marka { font-weight: 900; font-size: 13px; letter-spacing: 1px; color: #ffc845; }
.obd-ledler { display: flex; gap: 6px; align-items: center; }
.obd-led { width: 10px; height: 10px; border-radius: 50%; background: #303744; box-shadow: inset 0 1px 2px rgba(0,0,0,.7); }
.obd-led.yesil { background: #36e27c; box-shadow: 0 0 8px #36e27c; }
.obd-led.sari { background: #ffb82c; box-shadow: 0 0 8px #ffb82c; }
.obd-led.kirmizi { background: #ff4840; box-shadow: 0 0 8px #ff4840; }

.obd-ekran {
  background: #081521; border: 2px solid #2b445c; border-radius: 12px;
  padding: 12px; min-height: 245px; font-family: ui-monospace, Consolas, monospace;
  box-shadow: inset 0 0 24px rgba(0,0,0,.7);
}
.obd-ekran-baslik {
  display: flex; justify-content: space-between; font-size: 11px; color: #56c2ff;
  border-bottom: 1px solid rgba(86,194,255,.25); padding-bottom: 6px; margin-bottom: 9px;
}
.obd-menu-item {
  display: flex; align-items: center; justify-content: space-between; width: 100%;
  background: rgba(86,194,255,.07); border: 1px solid rgba(86,194,255,.2);
  color: #dff2ff; border-radius: 8px; padding: 10px 12px; margin-bottom: 7px;
  font: 700 13.5px ui-monospace, Consolas, monospace; text-align: left; cursor: pointer;
}
.obd-menu-item.secili { background: rgba(86,194,255,.26); border-color: #66d4ff; color: #fff; box-shadow: 0 0 12px rgba(86,194,255,.22); }
.obd-kod-kutu {
  background: rgba(255,82,72,.14); border: 1px solid rgba(255,95,85,.5);
  border-radius: 9px; padding: 10px; margin-bottom: 8px;
}
.obd-kod-kutu.temiz { background: rgba(62,218,132,.14); border-color: rgba(62,218,132,.5); }
.obd-kod-kutu b { color: #ff8078; font-size: 15px; display: block; margin-bottom: 4px; }
.obd-kod-kutu.temiz b { color: #5ef0a0; }
.obd-kod-kutu p { margin: 0; font-family: "Segoe UI", system-ui, sans-serif; font-size: 12.5px; color: #dbe6f2; line-height: 1.4; }
.obd-veri-satir {
  display: flex; justify-content: space-between; align-items: center;
  padding: 6px 8px; border-radius: 6px; margin-bottom: 5px; background: rgba(255,255,255,.04); font-size: 12.5px;
}
.obd-veri-satir.uyari { background: rgba(255,88,72,.18); border: 1px solid rgba(255,95,82,.45); }
.obd-veri-satir .deger { font-weight: 800; color: #5ef0a0; }
.obd-veri-satir.uyari .deger { color: #ff786e; }

.obd-tuslar { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 12px; }
.obd-tus {
  background: #303744; color: #eef3f8; border: 1px solid rgba(255,255,255,.18);
  border-radius: 10px; padding: 11px 6px; font: 800 13px "Segoe UI", system-ui, sans-serif;
  cursor: pointer; text-align: center; box-shadow: 0 3px 0 #14171d;
}
.obd-tus:active { transform: translateY(2px); box-shadow: none; }
.obd-tus.ok { background: linear-gradient(135deg, #3ad07c, #1f9b56); color: #082012; border-color: #6df0a4; }
.obd-tus.kapat { background: rgba(255,90,82,.2); border-color: rgba(255,90,82,.45); color: #ffb4ae; }

/* Rugged Digital Multimeter — Kid-Friendly Guided Visual Trainer */
.dmm-kasa {
  width: min(410px, 100%); max-height: 92vh; overflow-y: auto;
  background: linear-gradient(160deg, #ebb224, #c68b10);
  border: 4px solid #22262e; border-radius: 22px; padding: 12px;
  box-shadow: 0 24px 64px rgba(0,0,0,.72); color: #151922;
}
.dmm-ic { background: #1a2029; border-radius: 15px; padding: 12px; color: #eef3f8; }
.dmm-adim-serit { display: flex; gap: 6px; margin-bottom: 8px; }
.dmm-adim { flex: 1; font-size: 11px; font-weight: 700; text-align: center; padding: 5px 6px; border-radius: 8px; background: rgba(255,255,255,.06); color: #8c9cb0; border: 1px solid rgba(255,255,255,.1); }
.dmm-adim.aktif { background: rgba(242,184,46,.22); color: #ffe48a; border-color: #f2b82e; }
.dmm-adim.tamam { background: rgba(63,216,134,.2); color: #9effc8; border-color: #3fd886; }
.dmm-lcd {
  background: #8ea085; color: #121b12; border: 3px solid #10141a; border-radius: 10px;
  padding: 9px 12px; text-align: right; font-family: ui-monospace, Consolas, monospace;
  box-shadow: inset 0 3px 10px rgba(0,0,0,.45); margin-bottom: 10px;
}
.dmm-lcd .ust-etiket { display: flex; justify-content: space-between; font-size: 11px; font-weight: 800; opacity: .78; margin-bottom: 1px; }
.dmm-lcd .sayi { font-size: 36px; font-weight: 900; letter-spacing: 2px; line-height: 1.05; }
.dmm-kadran-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; margin-bottom: 10px; }
.dmm-mod-btn {
  background: #2b313c; color: #cfd8e4; border: 2px solid #444d5d; border-radius: 10px;
  padding: 9px 5px; font: 800 12.5px "Segoe UI", system-ui, sans-serif; cursor: pointer;
}
.dmm-mod-btn.hedef { border-color: #ffd046; box-shadow: 0 0 14px rgba(255,208,70,.55); animation: sesNabiz .85s ease-in-out infinite alternate; }
.dmm-mod-btn.aktif { background: #f2b82e; color: #161208; border-color: #fff2b2; box-shadow: 0 0 12px rgba(242,184,46,.45); animation: none; }
.dmm-sema {
  background: #101620; border: 1px solid rgba(255,255,255,.14); border-radius: 12px;
  padding: 10px; margin-bottom: 9px; text-align: center;
}
.dmm-sema-baslik { font-size: 11.5px; color: #9eb4c8; margin-bottom: 6px; font-weight: 700; }
.dmm-kutuplar { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 6px; }
.dmm-kutup-btn {
  padding: 11px 8px; border-radius: 11px; border: 2px solid rgba(255,255,255,.22);
  font: 800 13px "Segoe UI", system-ui, sans-serif; cursor: pointer; color: #fff;
  transition: transform .1s, box-shadow .15s;
}
.dmm-kutup-btn.arti { background: linear-gradient(135deg, #d83830, #991e18); }
.dmm-kutup-btn.eksi { background: linear-gradient(135deg, #323946, #1a1f28); }
.dmm-kutup-btn.parla { box-shadow: 0 0 16px rgba(255,212,72,.65); border-color: #ffd448; }
.dmm-kutup-btn.degdi { border-color: #4ade80; box-shadow: 0 0 12px rgba(74,222,128,.45); }
.dmm-kutup-btn:disabled { opacity: .45; cursor: not-allowed; }
.dmm-skala { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; margin: 7px 0; font-size: 10.5px; font-weight: 700; text-align: center; }
.dmm-skala span { padding: 4px 5px; border-radius: 6px; background: rgba(255,255,255,.06); color: #8c9eb0; }
.dmm-skala span.v-bad { background: rgba(255,88,80,.24); color: #ff9c96; border: 1px solid #ff5850; }
.dmm-skala span.v-ok { background: rgba(63,216,134,.22); color: #9effc8; border: 1px solid #3fd886; }
.dmm-not { font-size: 12.2px; color: #dbe6f2; background: rgba(255,255,255,.06); border-radius: 9px; padding: 8px 10px; line-height: 1.4; min-height: 40px; }

/* Spark Plug Feeler Gauge Bench Mini-Game */
.buji-tezgah {
  width: min(440px, 100%); max-height: 92vh; overflow-y: auto;
  background: rgba(15,20,28,.96); border: 1px solid rgba(255,202,75,.45);
  border-radius: 18px; padding: 16px; color: #eef3f8; box-shadow: 0 24px 64px rgba(0,0,0,.72);
}
.buji-karsilastir { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 10px 0; }
.buji-kart { background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.14); border-radius: 12px; padding: 10px; text-align: center; }
.buji-kart b { display: block; font-size: 13px; margin-top: 6px; }
.buji-kart small { display: block; font-size: 11.5px; color: #9aa7b8; }
.sentil-kutu { background: rgba(255,255,255,.05); border: 1px solid rgba(127,211,255,.3); border-radius: 12px; padding: 12px; margin: 10px 0; }
.sentil-slider { width: 100%; accent-color: #4ade80; height: 28px; cursor: pointer; }

/* "Nasıl Çalışır?" Engineering Insight Card */
.nasil-kart {
  position: fixed; left: 50%; transform: translateX(-50%);
  bottom: calc(max(12px, env(safe-area-inset-bottom)) + 92px); z-index: 44;
  width: min(480px, 92vw); background: rgba(12,18,28,.94);
  border: 1px solid rgba(79,209,139,.55); border-radius: 14px; padding: 12px 15px;
  color: #eef3f8; box-shadow: 0 14px 36px rgba(0,0,0,.6); pointer-events: auto;
  backdrop-filter: blur(12px); animation: servisGir .25s ease-out;
}
.nasil-kart .n-ust { display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; }
.nasil-kart .n-baslik { font: 800 12.5px "Segoe UI", system-ui, sans-serif; color: #5ef0a0; letter-spacing: .6px; text-transform: uppercase; }
.nasil-kart p { margin: 0; font-size: 13px; line-height: 1.45; color: #dce5f0; }

@media (max-width: 720px) {
  .istasyon-bar { top: calc(max(6px, env(safe-area-inset-top)) + 124px); padding: 3px 4px; gap: 3px; }
  .istasyon-bar button { padding: 4px 6px; font-size: 10px; }
}
`;

// Educational "Nasıl Çalışır?" Engineering Insights per Motor Job
export const HOW_IT_WORKS = {
  aku: {
    baslik: '12V Akü ve Şase Sırası Nasıl Çalışır?',
    metin: 'Marş motoru ilk anda 200–400 Amper akım çeker. Araç kaportasının tamamı eksi (−) şasedir; önce eksi kutbu sökmezsen artı (+) anahtarı kaportaya değdiğinde devasa kısa devre kıvılcımı oluşur.',
  },
  buji: {
    baslik: 'Ateşleme Bujisi ve Tırnak Aralığı (0.8 mm)',
    metin: 'Bobin 12V aküyü 30.000 Volta yükseltip bujiye gönderir. Kurum bağlayan veya aralığı açılan bujide kıvılcım zayıflar, yakıt yanmaz ve ECU bunu P030x (Misfire) olarak kaydeder.',
  },
  vkayis: {
    baslik: 'V-Kayışı ve Alternatör Şarj Sistemi',
    metin: 'Motor krank milinden aldığı hareketi V-kayışıyla alternatöre iletir. Kayış gevşerse alternatör dönemez, akü 14,2V ile şarj olmaz ve gösterge panelinde akü lambası yanar.',
  },
  'hava-filtre': {
    baslik: 'Hava Filtresi ve Hava-Yakıt Karışımı',
    metin: 'Benzinli motor her 1 gram yakıt için 14,7 gram temiz havaya ihtiyaç duyar. Tıkalı filtre motoru boğar, yakıt tüketimini artırır ve çekişi düşürür.',
  },
  'yag-bakim': {
    baslik: '5W-30 Motor Yağı Ne İşe Yarar?',
    metin: 'Motor yağı piston, segman ve yataklar arasında mikronluk koruyucu film oluşturur; sürtünmeyi azaltır, parçaları soğutur ve kurumları kartere taşır.',
  },
  'fren-balata': {
    baslik: 'Disk Fren ve Hidrolik Kaliper Mekaniği',
    metin: 'Fren pedalına basınca hidrolik yağ kaliper pistonunu iter; balata dönen çelik diski sıkıştırarak kinetik enerjiyi sürtünmeyle ısıya çevirir ve aracı durdurur.',
  },
  sigorta: {
    baslik: 'Bıçak Sigorta ve Devre Koruması',
    metin: 'Sigorta içindeki ince tel, belirtilen Amperin üstünde akım geçince eriyerek pahalı beyin ve motor kablolarını yanmaktan korur. Asla daha yüksek amperli sigorta takılmaz!',
  },
  sogutma: {
    baslik: 'Basınçlı Soğutma Sistemi ve Antifriz',
    metin: 'Antifrizli su yalnızca donmayı değil, kaynamayı da önler (~108°C) ve alüminyum motor bloğunu korozyondan korur. Gevşek kelepçe basınç altında su kaçırıp hararete yol açar.',
  },
  'maf-sensor': {
    baslik: 'MAF (Hava Akış) Sensörü Nasıl Ölçer?',
    metin: 'MAF içindeki ısıtılmış ince platin telden geçen hava teli soğutur; ECU telin soğuma hızından saniyede kaç gram hava girdiğini hesaplayıp enjektör yakıt süresini ayarlar.',
  },
  termostat: {
    baslik: 'Termostat Motor Sıcaklığını 90°C’de Tutar',
    metin: 'Soğuk motorda termostat kapalı kalarak motorun hızlı ısınmasını sağlar. Açık sıkışırsa su sürekli radyatörden döner, motor 60°C’de kalır ve kalorifer ısıtmaz.',
  },
};

// Fault telemetry profiles for the interactive OBD-II Scanner!
function getObdProfile(jobId, v = {}) {
  const map = {
    buji: {
      kod: v.kod || 'P0302', ad: `Silindir ${v.sil || 2} Ateşleme Hatası (Misfire)`,
      aciklama: `Silindir ${v.sil || 2} yanma odasında düzensiz ateşleme algılandı. Bobin ve buji elektrodu kontrol edilmeli.`,
      live: [
        ['Motor Devri', '760 RPM (Titremeli)', true],
        ['Akü Voltajı', '14.1 V', false],
        ['Soğutma Suyu', '89 °C', false],
        ['Silindir Ateşleme Sayacı', '14 Hata / dk', true],
        ['Yakıt Düzeltme (STFT)', '+12.4 %', true],
      ],
    },
    vkayis: {
      kod: 'P0562', ad: 'Düşük Sistem / Şarj Voltajı',
      aciklama: 'Motor çalışırken alternatör şarj voltajı 13,8 V altında. V-kayışı gerginliği ve alternatör kasnağı kontrol edilmeli.',
      live: [
        ['Motor Devri', '850 RPM', false],
        ['Şarj Voltajı (Alternatör)', '11.9 V (DÜŞÜK!)', true],
        ['Soğutma Suyu', '88 °C', false],
        ['MAF Hava Debisi', '3.1 g/s', false],
      ],
    },
    'maf-sensor': {
      kod: 'P0101', ad: 'MAF Sensör Devresi Aralık / Performans',
      aciklama: 'Kütle hava akış (MAF) sensörü beklenen değerin çok altında sinyal üretiyor. Sensör teli yağ/toz kaplamış olabilir.',
      live: [
        ['Motor Devri', '710 RPM (Dalgalı)', true],
        ['MAF Hava Debisi', '0.8 g/s (Normal: 2.8–3.5)', true],
        ['Akü Voltajı', '14.2 V', false],
        ['Yakıt Düzeltme (STFT)', '+19.8 % (Fakir)', true],
      ],
    },
    termostat: {
      kod: 'P0128', ad: 'Soğutma Suyu Sıcaklığı Termostat Altında',
      aciklama: 'Motor uzun çalışma süresine rağmen 90°C işletme sıcaklığına ulaşamıyor. Termostat açık konumda sıkışmış olabilir.',
      live: [
        ['Motor Devri', '840 RPM', false],
        ['Soğutma Suyu (ECT)', '58 °C (Normal: 88–92°C)', true],
        ['Akü Voltajı', '14.1 V', false],
        ['Kalorifer Giriş Suyu', '56 °C (Ilık)', true],
      ],
    },
  };
  return map[jobId] || {
    kod: 'YOK (0 DTC)', ad: 'Kayıtlı ECU Arıza Kodu Yok',
    aciklama: 'Motor kontrol ünitesinde aktif elektronik arıza kodu bulunamadı. Mekanik veya akü/sigorta kontrollerini yapın.',
    live: [
      ['Motor Devri', '0 RPM', false],
      ['Akü Voltajı', '12.5 V', false],
      ['Soğutma Suyu', '42 °C', false],
    ],
  };
}

// =========================================================================
// 1. INTERACTIVE HANDHELD OBD-II SCANNER
// =========================================================================
export function openObdScanner({ jobId, vars, mode = 'read', onComplete, onClose }) {
  const prof = getObdProfile(jobId, vars);
  let view = 'menu'; // 'menu' | 'dtc' | 'live' | 'clear'
  let sel = mode === 'clear' ? 2 : 0;
  let readDone = false;
  let cleared = false;

  const MENU = [
    { id: 'dtc', label: '1. Arıza Kodlarını Oku (DTC)' },
    { id: 'live', label: '2. Canlı Sensör Verileri' },
    { id: 'clear', label: '3. Arıza Hafızasını Sil' },
  ];

  const screenEl = h('div', { class: 'obd-ekran' });
  const ledG = h('span', { class: 'obd-led yesil' });
  const ledY = h('span', { class: 'obd-led' + (prof.kod.startsWith('P') && !cleared ? ' sari' : '') });
  const ledR = h('span', { class: 'obd-led' + (prof.kod.startsWith('P') && !cleared ? ' kirmizi' : '') });

  function render() {
    screenEl.innerHTML = '';
    screenEl.append(h('div', { class: 'obd-ekran-baslik' },
      h('span', {}, 'OBD-II · CAN 500kbps'),
      h('span', {}, cleared ? 'DTC: 0' : (prof.kod.startsWith('P') ? 'DTC: 1 AKTİF' : 'DTC: 0'))));

    if (view === 'menu') {
      MENU.forEach((m, i) => {
        const b = h('button', {
          class: 'obd-menu-item' + (sel === i ? ' secili' : ''),
          onclick: () => { sel = i; openSelected(); },
        }, h('span', {}, m.label), h('span', {}, '›'));
        screenEl.append(b);
      });
      screenEl.append(h('div', { style: { fontSize: '11.5px', color: '#7ea2bf', marginTop: '8px' } },
        mode === 'clear'
          ? '💡 İpucu: Onarım tamamlandı, "3. Arıza Hafızasını Sil" ile lambayı söndür.'
          : '💡 İpucu: Kod okumak için menüye dokun veya ▲ ▼ OK tuşlarını kullan.'));
    } else if (view === 'dtc') {
      readDone = true;
      const isFault = prof.kod.startsWith('P') && !cleared;
      screenEl.append(
        h('div', { class: 'obd-kod-kutu' + (isFault ? '' : ' temiz') },
          h('b', {}, isFault ? `⚠ ${prof.kod} — ${prof.ad}` : '✓ AKTİF ARIZA KODU YOK'),
          h('p', {}, isFault ? prof.aciklama : 'ECU hafızası temiz. Sistem normal çalışıyor.')),
        h('button', {
          class: 'obd-menu-item secili',
          onclick: () => { sfx.dogru(); finishRead(); },
        }, h('span', {}, mode === 'read' ? '✓ Tespiti Kaydet ve Garaja Dön' : '← Menüye Dön'), h('span', {}, 'OK')),
      );
    } else if (view === 'live') {
      readDone = true;
      prof.live.forEach(([k, val, warn]) => {
        screenEl.append(h('div', { class: 'obd-veri-satir' + (warn && !cleared ? ' uyari' : '') },
          h('span', {}, k), h('span', { class: 'deger' }, cleared && warn ? 'NORMAL ✓' : val)));
      });
      screenEl.append(h('button', {
        class: 'obd-menu-item secili', style: { marginTop: '8px' },
        onclick: () => { sfx.click(); view = 'dtc'; render(); },
      }, h('span', {}, '→ Arıza Koduna (DTC) Geç'), h('span', {}, '›')));
    } else if (view === 'clear') {
      if (mode !== 'clear') {
        screenEl.append(
          h('div', { class: 'obd-kod-kutu' },
            h('b', {}, '⛔ Önce Arızayı Onarmalısın!'),
            h('p', {}, 'Arıza giderilmeden DTC silinirse motor çalışınca kod hemen geri gelir. Önce "1. Arıza Kodlarını Oku" ile teşhis koy.')),
          h('button', { class: 'obd-menu-item secili', onclick: () => { sfx.click(); view = 'menu'; render(); } },
            h('span', {}, '← Ana Menüye Dön'), h('span', {}, 'GERİ')));
      } else {
        cleared = true;
        ledY.classList.remove('sari'); ledR.classList.remove('kirmizi');
        sfx2.obdBip?.();
        screenEl.append(
          h('div', { class: 'obd-kod-kutu temiz' },
            h('b', {}, `✓ ${prof.kod} SİLİNDİ!`),
            h('p', {}, 'ECU hafızası başarıyla sıfırlandı. Gösterge panelindeki MOTOR arıza lambası söndü.')),
          h('button', {
            class: 'obd-menu-item secili',
            onclick: () => { sfx.dogru(); close(); onComplete?.({ cleared: true }); },
          }, h('span', {}, '✓ İşlemi Tamamla'), h('span', {}, 'OK')));
      }
    }
  }

  function openSelected() {
    sfx2.obdBip?.();
    view = MENU[sel].id;
    render();
  }
  function finishRead() {
    close();
    if (mode === 'read') onComplete?.({ code: prof.kod, text: `OBD-II: <b>${prof.kod} · ${prof.ad}</b>` });
  }
  function close() {
    overlay.remove();
    onClose?.();
  }

  const overlay = h('div', { class: 'cihaz-kaplama' },
    h('div', { class: 'obd-kasa' },
      h('div', { class: 'obd-ust' },
        h('div', { class: 'obd-marka' }, 'ŞAKİRPAŞA OBD-PRO II'),
        h('div', { class: 'obd-ledler' }, ledG, ledY, ledR)),
      screenEl,
      h('div', { class: 'obd-tuslar' },
        h('button', { class: 'obd-tus', onclick: () => { sfx.click(); if (view === 'menu') { sel = (sel + MENU.length - 1) % MENU.length; render(); } } }, '▲'),
        h('button', { class: 'obd-tus', onclick: () => { sfx.click(); if (view === 'menu') { sel = (sel + 1) % MENU.length; render(); } } }, '▼'),
        h('button', { class: 'obd-tus ok', onclick: () => { if (view === 'menu') openSelected(); else if (view === 'dtc' && mode === 'read') finishRead(); else if (view === 'clear' && cleared) { close(); onComplete?.({ cleared: true }); } else { view = 'menu'; render(); } } }, 'OK'),
        h('button', { class: 'obd-tus kapat', onclick: () => { sfx.click(); if (view !== 'menu') { view = 'menu'; render(); } else { if (readDone && mode === 'read') finishRead(); else close(); } } }, view === 'menu' ? 'ÇIK' : 'GERİ'),
      )));
  document.body.append(overlay);
  sfx2.obdBip?.();
  render();
  return { close };
}

// =========================================================================
// 2. CRYSTAL-CLEAR GUIDED DIGITAL MULTIMETER TRAINER (DC 20V / Ω Continuity)
// =========================================================================
export function openMultimeter({ targetId, jobId, vars = {}, onComplete, onClose }) {
  const isFuse = targetId === 'm-sigorta';
  const needRange = isFuse ? 'ohm' : 'dcv';
  let range = 'off';
  let posHit = false, negHit = false, measured = false;

  let reading = '0.00', unit = 'V DC', statusTxt = '', healthIdx = 1;
  if (isFuse) {
    if (jobId === 'sigorta') { reading = 'O.L'; unit = 'Ω'; healthIdx = 0; statusTxt = '⚡ <b>O.L (Açık Devre):</b> Sigorta içindeki tel kopmuş, elektrik geçmiyor → sigorta YANIK!'; }
    else { reading = '0.02'; unit = 'Ω'; healthIdx = 1; statusTxt = '✓ <b>0.02 Ω + Bip Sesi:</b> Tel sağlam, akım sorunsuz geçiyor.'; }
  } else {
    if (jobId === 'aku') { reading = String(vars.volt || '11.4'); unit = 'V DC'; healthIdx = 0; statusTxt = `⚠ <b>${reading} V (DÜŞÜK!):</b> Sağlıklı 12V akü motor kapalıyken en az <b>12,6 V</b> olmalıdır → Akü bitmiş!`; }
    else if (jobId === 'vkayis') { reading = '11.9'; unit = 'V DC'; healthIdx = 0; statusTxt = '⚠ <b>11,9 V (ŞARJ YOK!):</b> Motor çalışırken alternatör <b>13,8–14,5 V</b> üretmeli → V-kayışı kaçırıyor!'; }
    else { reading = '12.6'; unit = 'V DC'; healthIdx = 1; statusTxt = '✓ <b>12,6 V DC:</b> Akü voltajı tam sağlıklı aralıkta.'; }
  }

  const step1 = h('div', { class: 'dmm-adim aktif' }, '① Kadranı Çevir');
  const step2 = h('div', { class: 'dmm-adim' }, isFuse ? '② İki Bacağa Dokun' : '② + ve − Kutuplara Dokun');
  const lcdVal = h('div', { class: 'sayi' }, 'OFF');
  const lcdMode = h('span', {}, 'CİHAZ KAPALI');
  const lcdUnit = h('span', {}, '');

  const btnOff = h('button', { class: 'dmm-mod-btn aktif', onclick: () => setRange('off') }, 'OFF');
  const btnDcv = h('button', { class: 'dmm-mod-btn' + (needRange === 'dcv' ? ' hedef' : ''), onclick: () => setRange('dcv') }, 'DC 20V');
  const btnOhm = h('button', { class: 'dmm-mod-btn' + (needRange === 'ohm' ? ' hedef' : ''), onclick: () => setRange('ohm') }, 'Ω Bip');

  const posBtn = h('button', { class: 'dmm-kutup-btn arti', disabled: true, onclick: () => touchProbe('pos') }, isFuse ? '🔴 Sol Bacak' : '🔴 + (ARTI) Kutup');
  const negBtn = h('button', { class: 'dmm-kutup-btn eksi', disabled: true, onclick: () => touchProbe('neg') }, isFuse ? '⚫ Sağ Bacak' : '⚫ − (EKSİ) Kutup');

  const partSvg = isFuse
    ? `<svg viewBox="0 0 220 68" width="185" height="58">
        <rect x="46" y="6" width="128" height="36" rx="8" fill="#2566cc" stroke="#7fb2ff" stroke-width="2"/>
        <text x="110" y="29" fill="#fff" font-size="14" font-weight="900" text-anchor="middle" font-family="monospace">15A SİGORTA</text>
        <rect x="64" y="42" width="18" height="22" rx="2" fill="#d4dde8"/>
        <rect x="138" y="42" width="18" height="22" rx="2" fill="#d4dde8"/>
      </svg>`
    : `<svg viewBox="0 0 240 74" width="205" height="64">
        <rect x="26" y="16" width="188" height="52" rx="8" fill="#1d2430" stroke="#4f6480" stroke-width="2"/>
        <rect x="26" y="16" width="188" height="14" rx="4" fill="#255494"/>
        <rect x="52" y="4" width="22" height="14" rx="3" fill="#dc3830"/>
        <rect x="166" y="4" width="22" height="14" rx="3" fill="#8b96a6"/>
        <text x="63" y="46" fill="#ff7870" font-size="18" font-weight="900" text-anchor="middle">+</text>
        <text x="177" y="46" fill="#cbd5e1" font-size="20" font-weight="900" text-anchor="middle">−</text>
        <text x="120" y="50" fill="#dbe6f2" font-size="12" font-weight="700" text-anchor="middle" font-family="monospace">12V AKÜ</text>
      </svg>`;

  const scaleEl = h('div', { class: 'dmm-skala', style: { display: 'none' } });
  const noteEl = h('div', { class: 'dmm-not', html: isFuse
    ? '<b>Adım 1:</b> Sigortanın iç teli kopuk mu anlamak için sarı parlayan <b>Ω Bip</b> düğmesine bas.'
    : '<b>Adım 1:</b> Araç aküsü doğru akım (DC) üretir. Ölçmek için sarı parlayan <b>DC 20V</b> düğmesine bas.' });
  const doneBtn = h('button', { class: 'obd-tus ok', style: { display: 'none', width: '100%', marginTop: '8px' }, onclick: () => { sfx.dogru(); overlay.remove(); onComplete?.(); } }, '✓ Ölçümü Kaydet ve Garaja Dön');

  function setRange(r) {
    sfx.click(); range = r; posHit = false; negHit = false;
    btnOff.classList.toggle('aktif', r === 'off');
    btnDcv.classList.toggle('aktif', r === 'dcv');
    btnOhm.classList.toggle('aktif', r === 'ohm');
    btnDcv.classList.toggle('hedef', r !== needRange && needRange === 'dcv');
    btnOhm.classList.toggle('hedef', r !== needRange && needRange === 'ohm');
    lcdMode.textContent = r === 'off' ? 'CİHAZ KAPALI' : (r === 'dcv' ? 'DC VOLTAJ (20V)' : 'SÜREKLİLİK (Ω)');
    lcdUnit.textContent = r === 'dcv' ? 'V DC' : (r === 'ohm' ? 'Ω' : '');
    lcdVal.textContent = r === 'off' ? 'OFF' : (r === 'dcv' ? '0.00' : 'O.L');

    const rightMode = r === needRange;
    step1.className = 'dmm-adim ' + (rightMode ? 'tamam' : 'aktif');
    step2.className = 'dmm-adim ' + (rightMode ? 'aktif' : '');
    posBtn.disabled = !rightMode; negBtn.disabled = !rightMode;
    posBtn.classList.toggle('parla', rightMode); negBtn.classList.toggle('parla', rightMode);
    posBtn.classList.remove('degdi'); negBtn.classList.remove('degdi');

    if (r !== 'off' && !rightMode) {
      sfx.yanlis();
      noteEl.innerHTML = needRange === 'dcv'
        ? '❌ <b>Yanlış kademe!</b> Akü ölçerken <b>DC 20V</b> seçilmelidir (Ω konumunda enerjili akü ölçülmez!).'
        : '❌ <b>Yanlış kademe!</b> Sigorta teli kontrolü için <b>Ω Bip</b> kademesini seç.';
    } else if (rightMode) {
      noteEl.innerHTML = isFuse
        ? '<b>Adım 2:</b> Harika! Şimdi aşağıdaki <b>🔴 Sol Bacak</b> ve <b>⚫ Sağ Bacak</b> düğmelerinin ikisine de dokun.'
        : '<b>Adım 2:</b> Harika! Şimdi <b>🔴 + (ARTI)</b> ve <b>⚫ − (EKSİ)</b> kutup düğmelerinin ikisine de dokunarak probları değdir!';
    }
  }

  function touchProbe(side) {
    if (range !== needRange) return;
    sfx.click();
    if (side === 'pos') { posHit = true; posBtn.classList.remove('parla'); posBtn.classList.add('degdi'); posBtn.textContent = isFuse ? '✓ 🔴 Sol Probu Değdi' : '✓ 🔴 + Kutup Değdi'; }
    if (side === 'neg') { negHit = true; negBtn.classList.remove('parla'); negBtn.classList.add('degdi'); negBtn.textContent = isFuse ? '✓ ⚫ Sağ Probu Değdi' : '✓ ⚫ − Kutup Değdi'; }

    if (posHit && negHit) {
      sfx2.obdBip?.();
      measured = true;
      step2.className = 'dmm-adim tamam';
      lcdVal.textContent = reading;
      lcdUnit.textContent = unit;
      noteEl.innerHTML = statusTxt;
      scaleEl.style.display = '';
      scaleEl.innerHTML = isFuse
        ? `<span class="${healthIdx === 0 ? 'v-bad' : ''}">O.L · Kopuk/Yanık</span><span class="${healthIdx === 1 ? 'v-ok' : ''}">0.0 Ω · Sağlam</span><span>15A Değer</span>`
        : `<span class="${healthIdx === 0 ? 'v-bad' : ''}">&lt;12.0V · Bozuk/Şarj Yok</span><span class="${healthIdx === 1 ? 'v-ok' : ''}">12.6V · Sağlam Akü</span><span>14.2V · Şarj İyi</span>`;
      doneBtn.style.display = '';
    } else {
      noteEl.innerHTML = posHit
        ? 'Şimdi devreyi tamamlamak için <b>⚫ Siyah (−)</b> proba da dokun!'
        : 'Şimdi devreyi tamamlamak için <b>🔴 Kırmızı (+)</b> proba da dokun!';
    }
  }

  const overlay = h('div', { class: 'cihaz-kaplama' },
    h('div', { class: 'dmm-kasa' },
      h('div', { class: 'dmm-ic' },
        h('div', { class: 'obd-ust' },
          h('div', { class: 'obd-marka' }, 'MTAL-87V DİJİTAL MULTİMETRE'),
          h('button', { class: 'obd-tus kapat', style: { padding: '4px 10px', fontSize: '11.5px' }, onclick: () => { sfx.click(); overlay.remove(); if (measured) onComplete?.(); else onClose?.(); } }, '✕')),
        h('div', { class: 'dmm-adim-serit' }, step1, step2),
        h('div', { class: 'dmm-lcd' }, h('div', { class: 'ust-etiket' }, lcdMode, lcdUnit), lcdVal),
        h('div', { class: 'dmm-kadran-grid' }, btnOff, btnDcv, btnOhm),
        h('div', { class: 'dmm-sema' },
          h('div', { class: 'dmm-sema-baslik' }, isFuse ? 'Ölçülen Parça: Bıçak Sigorta' : 'Ölçülen Parça: 12V Araç Aküsü'),
          h('div', { html: partSvg }),
          h('div', { class: 'dmm-kutuplar' }, posBtn, negBtn)),
        scaleEl, noteEl, doneBtn)));
  document.body.append(overlay);
  return { close: () => overlay.remove() };
}

// =========================================================================
// 3. INTERACTIVE SPARK PLUG BENCH (Visual Fouling + 0.80mm Feeler Gauge!)
// =========================================================================
export function openSparkPlugBench({ onComplete }) {
  let gap = 1.25;
  let plugPicked = false;

  const plugSvg = (fouled) => `<svg viewBox="0 0 110 150" width="90" height="122">
    <rect x="48" y="6" width="14" height="16" rx="2" fill="#d4ae4e"/>
    <rect x="38" y="22" width="34" height="44" rx="5" fill="#f3f4f0" stroke="#9aa4b2"/>
    <rect x="38" y="34" width="34" height="5" fill="#1e62cc"/>
    <rect x="38" y="43" width="34" height="3" fill="#1e62cc"/>
    <rect x="31" y="66" width="48" height="18" rx="2" fill="#cfd6df" stroke="#525a66"/>
    <rect x="39" y="84" width="32" height="30" fill="#7c8591"/>
    <line x1="39" y1="90" x2="71" y2="90" stroke="#454d58" stroke-width="2"/>
    <line x1="39" y1="98" x2="71" y2="98" stroke="#454d58" stroke-width="2"/>
    <line x1="39" y1="106" x2="71" y2="106" stroke="#454d58" stroke-width="2"/>
    <rect x="49" y="114" width="12" height="12" fill="${fouled ? '#2a1f18' : '#e4eef8'}"/>
    <path d="M68 114 L68 ${fouled ? '138' : '133'} L48 ${fouled ? '138' : '133'}" fill="none" stroke="${fouled ? '#3a2b20' : '#cfd8e4'}" stroke-width="5" stroke-linecap="round"/>
    ${fouled ? '<circle cx="55" cy="122" r="9" fill="#1a130e" opacity="0.72"/>' : '<circle cx="55" cy="129" r="3.5" fill="#5ce0ff"/>'}
  </svg>`;

  const gapValEl = h('b', { style: { color: '#ff9066', fontFamily: 'ui-monospace, monospace' } }, '1.25 mm (Çok açık!)');
  const feelerBar = h('div', { style: { height: '8px', borderRadius: '99px', background: 'linear-gradient(90deg, #ff5a5a 0%, #ffb423 32%, #4ade80 42%, #4ade80 58%, #ffb423 68%, #ff5a5a 100%)', position: 'relative', margin: '8px 0' } });
  const feelerPin = h('div', { style: { position: 'absolute', top: '-4px', width: '6px', height: '16px', background: '#fff', borderRadius: '3px', left: '78%', transform: 'translateX(-50%)', boxShadow: '0 0 8px #000' } });
  feelerBar.append(feelerPin);

  const slider = h('input', { type: 'range', min: '0.40', max: '1.40', step: '0.05', value: '1.25', class: 'sentil-slider' });
  const finishBtn = h('button', { class: 'btn tam', disabled: true, onclick: () => { sfx.dogru(); overlay.remove(); onComplete?.(); } }, '✓ 0.80 mm Ayarlı İridyum Bujiyi Tak');

  function updateGap() {
    gap = parseFloat(slider.value);
    const pct = ((gap - 0.4) / 1.0) * 100;
    feelerPin.style.left = `${pct}%`;
    const ok = gap >= 0.75 && gap <= 0.85;
    gapValEl.textContent = `${gap.toFixed(2)} mm ${ok ? '✓ İDEAL ARALIK' : (gap < 0.75 ? '(Çok dar!)' : '(Çok açık!)')}`;
    gapValEl.style.color = ok ? '#4ade80' : '#ff8c66';
    finishBtn.disabled = !(ok && plugPicked);
  }
  slider.addEventListener('input', updateGap);

  const pickNew = h('button', { class: 'secenek', style: { width: '100%', marginTop: '6px' }, onclick: () => {
    sfx.dogru(); plugPicked = true; pickNew.classList.add('dogru'); pickNew.textContent = '✓ Uygun Isı Değerli Yeni İridyum Buji Seçildi'; updateGap();
  } }, '🔧 Uygun ısı değerinde yeni iridyum bujiyi seç');

  const overlay = h('div', { class: 'cihaz-kaplama' },
    h('div', { class: 'buji-tezgah' },
      h('div', { class: 'alt-baslik' }, 'BUJİ TEZGÂHI · SENTİL AYARI'),
      h('h3', { style: { margin: '4px 0 8px' } }, 'Eski Bujiyi İncele ve Yeni Bujiyi Ayarla'),
      h('div', { class: 'buji-karsilastir' },
        h('div', { class: 'buji-kart' }, h('div', { html: plugSvg(true) }), h('b', { style: { color: '#ff786e' } }, 'Çıkan Arızalı Buji'), h('small', {}, 'Kurum kaplı · 1.4 mm aşınmış')),
        h('div', { class: 'buji-kart' }, h('div', { html: plugSvg(false) }), h('b', { style: { color: '#5ef0a0' } }, 'Yeni İridyum Buji'), h('small', {}, 'Temiz elektrot · 0.80 mm hedef'))),
      pickNew,
      h('div', { class: 'sentil-kutu' },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', fontSize: '12.5px' } }, h('span', {}, 'Sentil Tırnak Aralığı:'), gapValEl),
        feelerBar, slider,
        h('small', { style: { color: '#9aa7b8', display: 'block' } }, 'Kaydırıcıyı 0.75 – 0.85 mm yeşil bölgeye getirerek sentille tırnak aralığını doğrula.')),
      finishBtn));
  document.body.append(overlay);
  return { close: () => overlay.remove() };
}
