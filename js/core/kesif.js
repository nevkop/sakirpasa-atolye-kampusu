// Şakirpaşa MTAL — Interactive Non-Game Vocational Learning Hub ("Keşfet")!
// 1. 🧭 Meslek Pusulası (5-question career branch finder for 8th graders & visitors)
// 2. 🔬 Canlı "Nasıl Çalışır?" Interactive Cutaways (4-Stroke Engine · AC Refrigeration Loop · Oxy-Acetylene Flame · Injection Cycle)
// 3. 📐 Öğrenci Cep Araçları (Welding Amp Calculator · OBD-II Dictionary · Polymer Spec Card · R32/R410A Reference)
import { h } from './ui.js';
import { sfx } from './audio.js';
import { DEPARTMENTS } from '../config.js';

export function buildKesifScreen({ initialTab = 'nasil', onOpenDept, onBack }) {
  let tab = initialTab; // 'nasil' | 'pusula' | 'araclar'
  let cleanups = [];
  const clearLoops = () => { cleanups.forEach(fn => { try { fn(); } catch {} }); cleanups = []; };

  const body = h('div');
  const tabsEl = h('div', { class: 'sekmeler', style: { marginBottom: '12px' } });

  function renderTabs() {
    tabsEl.innerHTML = '';
    [['nasil', '🔬 Nasıl Çalışır?'], ['pusula', '🧭 Meslek Pusulası'], ['araclar', '📐 Cep Araçları']].forEach(([k, lbl]) => {
      tabsEl.append(h('button', { class: 'sekme' + (tab === k ? ' aktif' : ''), onclick: () => { sfx.click(); tab = k; render(); } }, lbl));
    });
  }

  // ---- TAB 1: LIVE ANIMATED "NASIL ÇALIŞIR?" CUTAWAYS
  function renderNasil() {
    let sub = 'motor4';
    const subBtns = h('div', { class: 'sekmeler', style: { marginBottom: '10px' } });
    const stage = h('div');

    const drawSub = () => {
      clearLoops();
      subBtns.innerHTML = '';
      [['motor4', '🚗 4 Zamanlı Motor'], ['klima', '❄️ Klima Çevrimi'], ['alev', '🔥 Oksigaz Alev'], ['enjek', '🧪 Enjeksiyon']].forEach(([k, l]) => {
        subBtns.append(h('button', { class: 'sekme' + (sub === k ? ' aktif' : ''), onclick: () => { sfx.click(); sub = k; drawSub(); } }, l));
      });
      stage.innerHTML = '';

      if (sub === 'motor4') {
        const cv = document.createElement('canvas'); cv.width = 460; cv.height = 250;
        cv.style.cssText = 'width:100%;border-radius:12px;background:#0a1019;border:1px solid rgba(255,255,255,.14);display:block;';
        const g = cv.getContext('2d');
        let rpm = 0.7, ang = 0, raf = 0, last = performance.now();
        const phaseLbl = h('div', { style: { fontWeight: 800, color: '#5ad4ff', marginTop: '8px', fontSize: '14px' } });
        const descLbl = h('p', { style: { margin: '4px 0 8px', fontSize: '13px', color: '#cfd9e6' } });
        const spd = h('input', { type: 'range', min: '0.2', max: '2.5', step: '0.1', value: '0.7', style: { width: '100%', accentColor: '#e04848' } });
        spd.addEventListener('input', () => { rpm = parseFloat(spd.value); });

        function loop(now) {
          const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
          ang = (ang + dt * rpm * 2.2) % (Math.PI * 4); // 720° = full 4-stroke cycle!
          const stroke = Math.max(0, Math.min(3, Math.floor(ang / Math.PI))); // 0:Emme, 1:Sıkıştırma, 2:İş, 3:Egzoz
          const piston = (1 - Math.cos(ang)) * 0.5; // 0=ÜÖN (top), 1=AÖN (bottom)
          const py = 74 + piston * 76;

          g.fillStyle = '#0a1019'; g.fillRect(0, 0, 460, 250);
          // Cylinder walls
          g.fillStyle = '#384352'; g.fillRect(156, 44, 148, 152);
          // Combustion chamber fill color per stroke
          const cols = ['rgba(68,180,255,0.42)', 'rgba(255,190,60,0.48)', 'rgba(255,82,42,0.72)', 'rgba(130,140,152,0.45)'];
          g.fillStyle = cols[stroke]; g.fillRect(172, 54, 116, Math.max(8, py - 54));
          // Intake (left) & Exhaust (right) valves
          const inOpen = stroke === 0 ? 12 : 0;
          const exOpen = stroke === 3 ? 12 : 0;
          g.fillStyle = '#56c4ff'; g.fillRect(194, 34 + inOpen, 6, 22); g.fillRect(184, 52 + inOpen, 26, 5);
          g.fillStyle = '#ff7b47'; g.fillRect(260, 34 + exOpen, 6, 22); g.fillRect(250, 52 + exOpen, 26, 5);
          // Spark plug in center + spark flash at top of stroke 2!
          g.fillStyle = '#f2f4f8'; g.fillRect(225, 22, 10, 30);
          if (stroke === 2 && ang % Math.PI < 0.45) {
            g.fillStyle = '#fff599'; g.beginPath(); g.arc(230, 58, 16, 0, Math.PI * 2); g.fill();
          }
          // Piston + Connecting Rod + Crankshaft
          g.fillStyle = '#cfd8e4'; g.fillRect(174, py, 112, 34);
          g.strokeStyle = '#687688'; g.lineWidth = 3; g.strokeRect(174, py, 112, 34);
          const cx = 230 + Math.sin(ang) * 28, cy = 205 - Math.cos(ang) * 28;
          g.strokeStyle = '#9aa8b8'; g.lineWidth = 9; g.beginPath(); g.moveTo(230, py + 24); g.lineTo(cx, cy); g.stroke();
          g.strokeStyle = '#4e5d70'; g.lineWidth = 3; g.beginPath(); g.arc(230, 205, 30, 0, Math.PI * 2); g.stroke();
          g.fillStyle = '#f5b43c'; g.beginPath(); g.arc(cx, cy, 7, 0, Math.PI * 2); g.fill();

          const names = [
            ['1. EMME ZAMANI', 'Emme supabı açılır, piston aşağı inerken silindire temiz hava-yakıt karışımı emilir.'],
            ['2. SIKIŞTIRMA ZAMANI', 'İki supap da kapalıdır; piston yukarı çıkarken karışımı sıkıştırıp ısıtır.'],
            ['3. İŞ (ATEŞLEME) ZAMANI', 'Buji kıvılcım çakar! Yanma patlaması pistonu kuvvetle aşağı iterek tekerleklere güç üretir.'],
            ['4. EGZOZ ZAMANI', 'Egzoz supabı açılır, piston yukarı çıkarken yanmış gazları egzozdan dışarı atar.'],
          ];
          phaseLbl.textContent = names[stroke][0];
          descLbl.textContent = names[stroke][1];
          raf = requestAnimationFrame(loop);
        }
        raf = requestAnimationFrame(loop);
        cleanups.push(() => cancelAnimationFrame(raf));
        stage.append(cv, phaseLbl, descLbl, h('label', { style: { fontSize: '12px', color: '#9aa7b8' } }, 'Motor Hızı (Yavaş Çekim ↔ Hızlı):'), spd);
      } else if (sub === 'klima') {
        const cv = document.createElement('canvas'); cv.width = 460; cv.height = 240;
        cv.style.cssText = 'width:100%;border-radius:12px;background:#0a1019;border:1px solid rgba(255,255,255,.14);display:block;';
        const g = cv.getContext('2d');
        let t = 0, raf = 0, last = performance.now();
        function loop(now) {
          t += Math.min(0.05, (now - last) / 1000); last = now;
          g.fillStyle = '#0a1019'; g.fillRect(0, 0, 460, 240);
          // Pipe loop: Top = Hot Red (Condenser), Bottom = Cold Blue (Evaporator)
          g.strokeStyle = '#ff5a48'; g.lineWidth = 8; g.beginPath(); g.moveTo(90, 120); g.lineTo(90, 46); g.lineTo(370, 46); g.lineTo(370, 120); g.stroke();
          g.strokeStyle = '#38bdf8'; g.lineWidth = 8; g.beginPath(); g.moveTo(370, 120); g.lineTo(370, 194); g.lineTo(90, 194); g.lineTo(90, 120); g.stroke();
          // Moving flow beads
          for (let i = 0; i < 8; i++) {
            const p = ((t * 0.25 + i / 8) % 1);
            let x, y, col;
            if (p < 0.25) { x = 90 + (p / 0.25) * 280; y = 46; col = '#ff9866'; }
            else if (p < 0.5) { x = 370; y = 46 + ((p - 0.25) / 0.25) * 148; col = '#f5b43c'; }
            else if (p < 0.75) { x = 370 - ((p - 0.5) / 0.25) * 280; y = 194; col = '#7ee0ff'; }
            else { x = 90; y = 194 - ((p - 0.75) / 0.25) * 148; col = '#7ee0ff'; }
            g.fillStyle = col; g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill();
          }
          const boxL = (x, y, w, h2, bg, t1, t2) => {
            g.fillStyle = bg; g.fillRect(x - w / 2, y - h2 / 2, w, h2);
            g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(x - w / 2, y - h2 / 2, w, h2);
            g.fillStyle = '#fff'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.fillText(t1, x, y - 2);
            g.fillStyle = '#dbe6f2'; g.font = '10.5px sans-serif'; g.fillText(t2, x, y + 13);
          };
          boxL(230, 46, 175, 42, '#99241b', 'KONDENSER (Dış Ünite)', 'Sıcak gaz dışarı ısı atar → Sıvı');
          boxL(230, 194, 175, 42, '#14588c', 'EVAPORATÖR (İç Ünite)', 'Odanın ısısını emer → Serinlik!');
          boxL(86, 120, 118, 42, '#3a4554', 'KOMPRESÖR', 'R32 gazı sıkıştırır');
          boxL(374, 120, 118, 42, '#5a4a24', 'KILCAL BORU', 'Basıncı düşürür');
          raf = requestAnimationFrame(loop);
        }
        raf = requestAnimationFrame(loop);
        cleanups.push(() => cancelAnimationFrame(raf));
        stage.append(cv, h('p', { style: { marginTop: '8px', fontSize: '13px', color: '#cfd9e6' } },
          'Klima soğuk üretmez; iç ünitedeki <b>Evaporatör</b> odadaki ısıyı R32 gazına çeker ve dış ünitedeki <b>Kondenser</b> bu ısıyı sokağa atar!'));
      } else if (sub === 'alev') {
        let ratio = 1.0;
        const sl = h('input', { type: 'range', min: '0.5', max: '1.6', step: '0.05', value: '1.0', style: { width: '100%', accentColor: '#ff8a3d' } });
        const box = h('div', { style: { padding: '14px', borderRadius: '12px', background: '#0a1019', border: '1px solid rgba(255,255,255,.15)', textAlign: 'center' } });
        const upd = () => {
          ratio = parseFloat(sl.value);
          const type = ratio < 0.9 ? ['🟠 KARBÜRLÜ ALEV (Fazla Asetilen)', '#ff9e3d', 'Uzun sarı isli alev (~2900°C). Çeliğe karbon yükler, kaynak dikişi kırılgan olur.']
            : (ratio > 1.15 ? ['🟣 OKSİTLEYİCİ ALEV (Fazla Oksijen)', '#a78bfa', 'Kısa, sert tıslayan alev (~3300°C). Çeliği yakar/köpürtür; yalnızca pirinç-bronzda kullanılır.']
              : ['🔵 NÖTR ALEV (1:1 İdeal · ~3150°C)', '#4ad8ff', 'Keskin parlak mavi iç çekirdek! Çelik kaynağı ve kesimi için tek doğru alev ayarıdır.']);
          box.innerHTML = `<div style="font-size:16px;font-weight:800;color:${type[1]};margin-bottom:6px">${type[0]}</div>
            <div style="height:26px;width:${Math.round(90 + (1.6 - ratio) * 140)}px;max-width:95%;margin:10px auto;border-radius:99px;background:linear-gradient(90deg,#ffffff,${type[1]},transparent);box-shadow:0 0 18px ${type[1]}"></div>
            <p style="margin:6px 0 0;font-size:13px;color:#d6e2f0">${type[2]}</p>`;
        };
        sl.addEventListener('input', upd); upd();
        stage.append(box, h('label', { style: { display: 'block', marginTop: '8px', fontSize: '12px', color: '#9aa7b8' } }, 'Oksijen / Asetilen Oranını Kaydır:'), sl);
      } else {
        const steps = [
          ['1. Kalıp Kapanma & Kilitleme', '120 ton hidrolik pres iki çelik kalıp yarısını yüksek kuvvetle birbirine kilitler.'],
          ['2. Eriyik Enjeksiyonu', '200–290°C silindirde eriyen polimer granülleri yüksek basınçla (75–135 bar) kalıp boşluğuna basılır.'],
          ['3. Ütüleme & Soğutma', 'Su kanallarıyla soğutulan kalıpta parça katılaşıp son ölçüsünü (tolerans ±0.10 mm) alır.'],
          ['4. Kalıp Açma & İtici Çıkarma', 'Hareketli kalıp açılır, itici pimler bitmiş ürünü konveyör bandına düşürür.'],
        ];
        stage.append(h('div', { class: 'bolum-list' }, steps.map(([t, d]) =>
          h('div', { class: 'bolum-satir', style: { borderLeftColor: '#3fb6e8' } }, h('b', {}, t), h('p', { style: { marginTop: '4px' } }, d)))));
      }
    };
    drawSub();
    body.append(subBtns, stage);
  }

  // ---- TAB 2: 🧭 MESLEK PUSULASI (5-Question Interactive Career Matcher!)
  function renderPusula() {
    const QS = [
      { q: 'Atölyede elinde hangi cihazla çalışmak seni daha çok heyecanlandırır?', opts: [
        ['🔌 OBD-II arıza tespit cihazı & dijital multimetre', 'motor'],
        ['🔥 Kaynak pensesi veya oksigaz alev üfleci', 'metal'],
        ['❄️ Manifold saatleri, vakum pompası & klima ünitesi', 'tesisat'],
        ['🖥️ PLC kontrol ekranı & dijital kumpas', 'plastik'],
      ] },
      { q: 'Bir sistem bozulduğunda ne yapmak hoşuna gider?', opts: [
        ['Motor sesini dinleyip sensör verisinden arızayı yakalamak', 'motor'],
        ['Sağlam çelik parçaları kaynatıp kırılma testinden geçirmek', 'metal'],
        ['Sıcaklık–basınç dengesini kurup serin/konforlu ortam sağlamak', 'tesisat'],
        ['Hatalı çıkan üründe sıcaklık/basınç hatasını çözüp kusursuz seri üretim yapmak', 'plastik'],
      ] },
      { q: 'Hangi çalışma ortamı sana daha cazip geliyor?', opts: [
        ['Liftli modern oto tamir ve elektromekanik servisi', 'motor'],
        ['Kıvılcımlı kaynak kabini ve metal üretim atölyesi', 'metal'],
        ['İklimlendirme, soğutma ve mekanik servis sahası', 'tesisat'],
        ['Temiz, yüksek teknolojili plastik enjeksiyon üretim hattı', 'plastik'],
      ] },
      { q: 'Kendi işini kurmak istesen hangisini seçerdin?', opts: [
        ['Oto Elektrik, Diagnostik & Tamir Servisi', 'motor'],
        ['Profesyonel Kaynak & Metal İmalat Atölyesi', 'metal'],
        ['Klima & İklimlendirme Yetkili Teknik Servisi', 'tesisat'],
        ['Plastik Kalıp & Seri Üretim İmalathanesi', 'plastik'],
      ] },
    ];
    let qi = 0;
    const pts = { metal: 0, tesisat: 0, motor: 0, plastik: 0 };
    const box = h('div');

    const drawQ = () => {
      box.innerHTML = '';
      if (qi >= QS.length) {
        const winnerId = Object.entries(pts).sort((a, b) => b[1] - a[1])[0][0];
        const d = DEPARTMENTS.find(x => x.id === winnerId);
        box.append(
          h('div', { style: { textAlign: 'center', padding: '14px', background: 'rgba(255,255,255,.05)', borderRadius: '14px', border: `2px solid ${d.renk}` } },
            h('div', { style: { fontSize: '46px' } }, d.ikon),
            h('div', { class: 'alt-baslik', style: { color: d.renk } }, 'SANA EN UYGUN ALAN & DAL'),
            h('h3', { style: { margin: '4px 0' } }, `${d.ad} (${d.dal})`),
            h('p', { style: { fontSize: '13.5px', color: '#dbe5f0' } }, d.tanitim),
            h('div', { style: { display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '10px' } },
              h('button', { class: 'btn', onclick: () => { sfx.dogru(); onOpenDept?.(d.id); } }, `${d.ikon} Bu Atölyeyi Şimdi Dene →`),
              h('button', { class: 'btn ikincil', onclick: () => { sfx.click(); qi = 0; Object.keys(pts).forEach(k => pts[k] = 0); drawQ(); } }, '↻ Testi Tekrarla'))));
        return;
      }
      const cur = QS[qi];
      box.append(
        h('div', { class: 'alt-baslik' }, `SORU ${qi + 1} / ${QS.length}`),
        h('h3', { style: { margin: '4px 0 10px' } }, cur.q),
        h('div', { class: 'secenekler dikey' }, cur.opts.map(([lbl, id]) =>
          h('button', { class: 'secenek', onclick: () => { sfx.click(); pts[id]++; qi++; drawQ(); } }, lbl))));
    };
    drawQ();
    body.append(box);
  }

  // ---- TAB 3: 📐 ÖĞRENCİ CEP ARAÇLARI (Welding Calc · OBD Dictionary · Polymer Card · R32 Ref)
  function renderAraclar() {
    // 1. Welding Amp Calculator
    const thSl = h('input', { type: 'range', min: '2', max: '10', step: '1', value: '4', style: { width: '100%', accentColor: '#ff8a3d' } });
    const wOut = h('div', { style: { fontSize: '13px', color: '#ffe0a3', fontWeight: 700, marginTop: '4px' } });
    const updW = () => {
      const mm = parseInt(thSl.value, 10);
      const elec = mm <= 3 ? 'Ø 2.5 mm' : (mm <= 6 ? 'Ø 3.25 mm' : 'Ø 4.0 mm');
      const amp = mm <= 3 ? '65 – 90 A' : (mm <= 6 ? '100 – 135 A' : '145 – 185 A');
      wOut.textContent = `Sac: ${mm} mm → Elektrot: ${elec} · İdeal Akım: ${amp} · Açı: 70–80°`;
    };
    thSl.addEventListener('input', updW); updW();

    // 2. OBD-II Quick Dictionary
    const CODES = [
      ['P0300', 'Rastgele / Çoklu Silindir Ateşleme Hatası (Misfire) → Buji, bobin veya yakıt basıncı'],
      ['P0302', 'Silindir 2 Ateşleme Hatası → 2. silindir buji & bobin kontrolü'],
      ['P0101', 'MAF Hava Akış Sensörü Aralığı → Sensör temizliği veya hava kaçağı kontrolü'],
      ['P0128', 'Soğutma Suyu Sıcaklığı Düşük → Termostat açık konumda takılı kalmış'],
      ['P0562', 'Düşük Sistem Voltajı (<12V) → Akü, V-kayışı veya alternatör şarj kontrolü'],
      ['P0171', 'Fakir Yakıt Karışımı (Bank 1) → Vakum hortumu kaçağı veya kirli MAF sensörü'],
    ];
    const obdSel = h('select', { style: { width: '100%', padding: '8px', borderRadius: '8px', background: '#0c121c', color: '#fff', border: '1px solid rgba(255,255,255,.2)' } },
      CODES.map(([c]) => h('option', { value: c }, c)));
    const obdOut = h('div', { style: { fontSize: '12.5px', color: '#b8e8ff', marginTop: '6px' } }, CODES[0][1]);
    obdSel.addEventListener('change', () => { const f = CODES.find(x => x[0] === obdSel.value); if (f) obdOut.textContent = f[1]; });

    body.append(
      h('div', { class: 'bolum-list' },
        h('div', { class: 'bolum-satir', style: { borderLeftColor: '#ff8a3d' } },
          h('b', {}, '⚡ Kaynakçılık · Elektrot & Amper Bulucu'), thSl, wOut),
        h('div', { class: 'bolum-satir', style: { borderLeftColor: '#e04848' } },
          h('b', {}, '🔌 Otomotiv · OBD-II Arıza Kodu Sözlüğü'), h('div', { style: { marginTop: '6px' } }, obdSel, obdOut)),
        h('div', { class: 'bolum-satir', style: { borderLeftColor: '#3fb6e8' } },
          h('b', {}, '🧪 Plastik · Polimer İşleme Sıcaklıkları'),
          h('p', { html: '<b>PP:</b> 205–230°C · <b>ABS:</b> 225–245°C · <b>HDPE:</b> 195–215°C · <b>POM:</b> 190–208°C · <b>PC:</b> 275–298°C' })),
        h('div', { class: 'bolum-satir', style: { borderLeftColor: '#4fd18b' } },
          h('b', {}, '❄️ Soğutma · R32 / R410A Hızlı Referans'),
          h('p', { html: 'Vakum eşiği: <b>≤500 mikron</b> · Kombi soğuk basınç: <b>1,0–1,5 bar</b> · Emniyet ventili: <b>3,0 bar</b> · Gaz şarjı daima <b>teraziyle gramajına göre</b>!' }))));
  }

  function render() {
    clearLoops();
    renderTabs();
    body.innerHTML = '';
    if (tab === 'nasil') renderNasil();
    else if (tab === 'pusula') renderPusula();
    else renderAraclar();
  }
  render();

  const card = h('div', { class: 'kart okul-kart', style: { margin: '0 auto 30px' } },
    h('div', { class: 'alt-baslik' }, '🔬 ŞAKİRPAŞA MTAL · ETKİLEŞİMLİ ÖĞRENME MERKEZİ'),
    h('h2', {}, 'Keşfet & Öğren'),
    tabsEl, body,
    h('button', { class: 'btn ikincil tam', style: { marginTop: '14px' }, onclick: () => { clearLoops(); sfx.click(); onBack?.(); } }, '← Kampüse Dön'));

  return h('div', { class: 'ekran kaydir' }, card);
}
