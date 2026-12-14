// Motorlu Araçlar Teknolojisi · Arıza Avı — 10 authentic vocational automotive service calls.
//
// Technical references (verified):
//  * 12V lead-acid battery resting voltage: 12.6 V healthy; <11.8 V discharged/failed.
//    Alternator charging voltage (engine running): 13.8–14.5 V.
//  * Battery safety (İSG): ALWAYS disconnect NEGATIVE (−) ground terminal FIRST, and reconnect LAST,
//    so a wrench touching chassis metal cannot short the positive (+) post!
//  * OBD-II DTCs: P0301–P0304 = cylinder 1–4 misfire; P0128 = coolant thermostat below regulating temp;
//    P0101 = MAF sensor circuit range/performance.
//  * Hydraulic 2-post lift (İSG): ALWAYS engage mechanical safety lock latch before working under car!
//  * Cooling system (İSG): NEVER open pressurized radiator/expansion cap on an overheated engine (95°C+).
//  * Brake pad service limit: ~2–3 mm minimum friction material; tighten wheel lug nuts evenly to spec.
//  * Fuse replacement: ALWAYS match exact amperage rating (higher amp fuse risks wiring fire).

export const ALETLER = [
  { id: 'kkd', ad: 'Eldiven + gözlük', ikon: '🥽' },
  { id: 'multimetre', ad: 'Multimetre', ikon: '⚡' },
  { id: 'obd', ad: 'OBD-II cihazı', ikon: '📟' },
  { id: 'lokma', ad: 'Cırcır lokma', ikon: '🔧' },
  { id: 'tava', ad: 'Yağ tavası', ikon: '🛢️' },
  { id: 'sprey', ad: 'Kontak sprey', ikon: '🧴' },
  { id: 'kilit', ad: 'Lift kilidi', ikon: '🔒' },
];

const pick = a => a[Math.floor(Math.random() * a.length)];
const rnd = (a, b) => a + Math.random() * (b - a);

export const GOREVLER = [
  {
    id: 'aku', ad: 'Araç marş almıyor', yer: 'Motor bölmesi · 12V akü', zorluk: 1.1, par: 28,
    musteri: 'Sabah kontağı çevirdim, sadece tık tık sesi geliyor! Farlar da çok sönük yanıyor.',
    degisken: () => ({ volt: +rnd(10.2, 11.1).toFixed(1), ah: pick([60, 72]) }),
    incele: v => ({
      'm-kontak': 'Kontak: <b>marş tık-tık atıyor</b>, motor dönmüyor',
      'm-aku': `Multimetre: <b>${String(v.volt).replace('.', ',')} V</b> (12,6 V olmalı — akü bitik! · ${v.ah} Ah)`,
      'm-sigorta': 'Ana sigortalar <b>sağlam</b>',
    }),
    teshis: [
      { t: '12V akü ömrünü tamamlamış, değişmeli', dogru: true },
      { t: 'Hava filtresi tıkanmış' },
      { t: 'Fren balatası aşınmış' },
    ],
    adimlar: [
      { tip: 'alet', alet: 'lokma', gorus: 'motor', ipucu: 'Akü kutup başlarını sökmek için <b>cırcır lokmayı</b> seç.' },
      { tip: 'cevir', yon: 'gevset', tur: 0.9, hedef: 'm-eksi', gorus: 'aku', guvenlik: true, anim: 'eksiSok',
        bulent: 'Artıdan sökerim, iki saniyelik iş ne olacak!', ihlal: 'Kısa devre kıvılcımı! Aküde önce <b>eksi (−) şase kutbu</b> sökülür.' },
      { tip: 'cevir', yon: 'gevset', tur: 0.9, hedef: 'm-arti', gorus: 'aku', ipucu: 'Akü kutup başlarını <b>sola</b> çevirerek sök (sıraya dikkat!).', anim: 'artiSok' },
      { tip: 'sec', soru: v => `Eski akünün üstünde <b>12V ${v.ah} Ah</b> yazıyor. Hangisini takarsın?`, gorus: 'aku',
        secenekler: v => [{ t: `12V ${v.ah} Ah yeni akü`, dogru: true }, { t: `24V kamyon aküsü` }, { t: 'Kutup başlarına yağ sürüp eskisini tak' }] },
      { tip: 'cevir', yon: 'sik', tur: 0.9, tork: true, hedef: 'm-arti', gorus: 'aku', ipucu: 'Takarken önce <b>artı (+) kutbu</b> sağa sık.', anim: 'artiTak' },
      { tip: 'cevir', yon: 'sik', tur: 0.9, tork: true, hedef: 'm-eksi', gorus: 'aku', ipucu: 'Son olarak <b>eksi (−) şase kutbunu</b> sık.', anim: 'eksiTak' },
      { tip: 'tikla', hedef: 'm-kontak', gorus: 'kabin', ipucu: 'Kontağı çevir, <b>marşı dene</b>.', anim: 'marsTest' },
    ],
    ders: 'Akü sökülürken önce <b>eksi (−)</b>, takılırken önce <b>artı (+)</b> bağlanır. Sağlıklı akü dururken <b>≥12,6 V</b> okur.',
  },
  {
    id: 'buji', ad: 'Motor tekliyor ve titriyor', yer: 'Motor üstü · ateşleme', zorluk: 1.35, par: 32,
    musteri: 'Gaza basınca araç silkeliyor, motor ışığı yanıp sönüyor ve egzoz pat pat atıyor!',
    degisken: () => { const sil = pick([2, 3]); return { sil, kod: 'P030' + sil }; },
    incele: v => ({
      'm-obd': `OBD-II: <b>${v.kod} · Silindir ${v.sil} ateşleme hatası (Misfire)</b>`,
      'm-bobin': `Silindir ${v.sil} bobini sökülüp <b>bujisi kontrol edilmeli</b>`,
      'm-aku': 'Akü voltajı: <b>12,6 V</b> (normal)',
    }),
    teshis: [
      { t: 'Ateşleme bujisi kurum bağlamış / arızalı', dogru: true },
      { t: 'Akü boşalmış' },
      { t: 'Karter tapası gevşemiş' },
    ],
    adimlar: [
      { tip: 'tikla', hedef: 'm-bobin', gorus: 'motor', ipucu: v => `Silindir ${v.sil} <b>ateşleme bobinini</b> yukarı çekip çıkar.`, anim: 'bobinSok' },
      { tip: 'alet', alet: 'lokma', gorus: 'motor', ipucu: 'Bujiyi sökmek için <b>cırcır lokmayı</b> seç.' },
      { tip: 'cevir', yon: 'gevset', tur: 1.2, hedef: 'm-buji', gorus: 'buji', ipucu: 'Arızalı bujiyi <b>sola</b> çevirerek yuvasından sök.', anim: 'bujiSok' },
      { tip: 'sec', soru: () => 'Çıkan bujinin elektrodu erimiş ve kurum kaplı. Ne takarsın?', gorus: 'buji',
        secenekler: () => [{ t: 'Uygun ısı değerinde yeni iridyum/nikel buji', dogru: true }, { t: 'Dizel kızdırma bujisi' }, { t: 'Eski bujiyi zımparalayıp tak' }] },
      { tip: 'cevir', yon: 'sik', tur: 1.2, tork: true, hedef: 'm-buji', gorus: 'buji', ipucu: 'Yeni bujiyi <b>sağa</b> sık. <b>Silindir kapağı alüminyum: aşırı sıkma!</b>', anim: 'bujiTak' },
      { tip: 'tikla', hedef: 'm-bobin', gorus: 'motor', ipucu: 'Ateşleme bobinini yerine <b>oturt</b>.', anim: 'bobinTak' },
      { tip: 'alet', alet: 'obd', gorus: 'kabin', ipucu: 'Arıza ışığını söndürmek için <b>OBD-II cihazını</b> seç.' },
      { tip: 'tikla', hedef: 'm-obd', gorus: 'kabin', ipucu: 'OBD soketine bağlanıp <b>arıza kodunu sil</b>.', anim: 'obdSil' },
    ],
    ders: '<b>P030x</b> arıza kodunda son rakam tekleyen silindiri gösterir. Buji alüminyum kapağa <b>torkunda</b> sıkılır.',
  },
  {
    id: 'vkayis', ad: 'Akü ışığı sönmüyor, kayış ötüyor', yer: 'Motor yanı · alternatör', zorluk: 1.3, par: 28,
    musteri: 'Motor çalışınca kaputtan tiz bir cıyaklama sesi geliyor ve akü ikaz lambası yanıyor!',
    degisken: () => ({}),
    incele: () => ({
      'm-aku': 'Motor çalışırken multimetre: <b>11,9 V</b> (13,8–14,5 V olmalı — şarj yok!)',
      'm-kayis': 'V-kayışı <b>çatlamış ve gevşek</b>, alternatör kasnağında kaçırıyor',
      'm-obd': 'OBD-II: <b>P0562 · Düşük sistem voltajı</b>',
    }),
    teshis: [
      { t: 'V-kayışı çatlamış ve gevşek, değişmeli', dogru: true },
      { t: 'Fren balatası bitmiş' },
      { t: 'Hava filtresi tıkalı' },
    ],
    adimlar: [
      { tip: 'tikla', hedef: 'm-kontak', gorus: 'kabin', guvenlik: true, anim: 'kontakKapat',
        bulent: 'Motor rölantide dönerken kayışı kontrol ederim ben!', ihlal: 'Dönen kasnak eli kapar! Kayış işinde önce <b>kontak kapatılır</b>.' },
      { tip: 'alet', alet: 'lokma', gorus: 'kayis', ipucu: 'Gergi kütüğünü boşa almak için <b>cırcır lokmayı</b> seç.' },
      { tip: 'cevir', yon: 'gevset', tur: 1.0, hedef: 'm-kayis', gorus: 'kayis', ipucu: 'Gergi kasnağını <b>sola</b> çevirerek çatlak kayışı boşa al.', anim: 'kayisSok' },
      { tip: 'sec', soru: () => 'Çıkan kayış 6 kanallı (6PK1180). Hangisini takarsın?', gorus: 'kayis',
        secenekler: () => [{ t: '6PK1180 yeni EPDM V-kayışı', dogru: true }, { t: '4PK900 kısa kayış' }, { t: 'Eski kayışa reçine sürüp tak' }] },
      { tip: 'cevir', yon: 'sik', tur: 1.0, tork: true, hedef: 'm-kayis', gorus: 'kayis', ipucu: 'Yeni kayışı kasnaklara geçirip gergiyi <b>sağa</b> ayarla.', anim: 'kayisTak' },
      { tip: 'tikla', hedef: 'm-kontak', gorus: 'kabin', ipucu: 'Marşa bas, <b>14,2 V şarjı</b> doğrula.', anim: 'marsTest' },
    ],
    ders: 'Motor çalışırken alternatör şarj voltajı <b>13,8–14,5 V</b> olmalı. Dönen kayış/kasnağa <b>motor çalışırken asla dokunulmaz</b>.',
  },
  {
    id: 'hava-filtre', ad: 'Çekiş düştü, yakıt arttı', yer: 'Motor bölmesi · hava filtresi', zorluk: 1.05, par: 22,
    musteri: 'Araba yokuşta bayılıyor, egzozdan kara duman atıyor ve yakıt tüketimi çok arttı.',
    degisken: () => ({}),
    incele: () => ({
      'm-hava': 'Hava filtresi <b>toz ve kurumdan kapkara tıkanmış</b>',
      'm-obd': 'OBD-II: <b>zengin karışım uyarısı</b>',
      'm-aku': 'Akü voltajı: <b>12,7 V</b> (normal)',
    }),
    teshis: [
      { t: 'Hava filtresi tıkanmış, hazne temizlenip değişmeli', dogru: true },
      { t: 'Akü boşalmış' },
      { t: 'Termostat arızalı' },
    ],
    adimlar: [
      { tip: 'tikla', hedef: 'm-hava', gorus: 'hava', ipucu: 'Hava filtresi kutusunun <b>kapağını aç</b> ve kirli filtreyi çıkar.', anim: 'havaAc' },
      { tip: 'temizle', hedef: 'm-hava', gorus: 'hava', ipucu: 'Filtre kutusunun içindeki toz ve yaprakları <b>ovarak temizle</b>.' },
      { tip: 'sec', soru: () => 'Temizlenen hazneye ne takarsın?', gorus: 'hava',
        secenekler: () => [{ t: 'Yeni kuru tip kağıt hava filtresi', dogru: true }, { t: 'Eski filtreyi suyla yıkayıp tak' }, { t: 'Filtresiz kapağı kapat' }] },
      { tip: 'tikla', hedef: 'm-hava', gorus: 'hava', ipucu: 'Yeni filtreyi oturtup <b>klipsli kapağı kapat</b>.', anim: 'havaKapat' },
    ],
    ders: 'Tıkalı <b>hava filtresi</b> motorun nefes almasını keser, yakıtı artırır ve çekişi düşürür. Kağıt filtre yıkanmaz, yenisiyle değişir.',
  },
  {
    id: 'yag-bakim', ad: 'Periyodik motor yağı bakımı', yer: 'Lift altı & motor üstü', zorluk: 1.55, par: 38,
    musteri: 'Bakım ışığı yandı, 15.000 km oldu. Yağ çok kararmış ve seviye azalmış.',
    degisken: () => ({ vis: pick(['5W-30', '5W-40']) }),
    incele: () => ({
      'm-cubuk': 'Yağ çubuğu: <b>simsiyah ve MIN çizgisinin altında</b>',
      'm-yagkapak': 'Yağ kapağı altı <b>kurumlaşmış</b>, değişim vakti gelmiş',
      'm-obd': 'Gösterge: <b>Periyodik Bakım Uyarısı</b>',
    }),
    teshis: [
      { t: 'Motor yağı eskimiş, liftte boşaltılıp yenilenmeli', dogru: true },
      { t: 'Fren balatası bitmiş' },
      { t: 'Far sigortası yanmış' },
    ],
    adimlar: [
      { tip: 'tikla', hedef: 'l-kumanda', gorus: 'lift', ipucu: 'Karter tapasına ulaşmak için <b>lifti kaldır</b>.', anim: 'liftKaldir' },
      { tip: 'alet', alet: 'kilit', gorus: 'karter', guvenlik: true,
        bulent: 'Hidrolik tutuyor zaten, emniyet kilidine ne gerek var!', ihlal: 'Araç altına kilitsiz girilmez! Lift kalkınca önce <b>emniyet kilidi</b> takılır.' },
      { tip: 'alet', alet: 'tava', gorus: 'karter', ipucu: 'Yağ yere dökülmesin: karter altına <b>yağ tavasını</b> koy.' },
      { tip: 'alet', alet: 'lokma', gorus: 'karter', ipucu: 'Karter tapasını sökmek için <b>cırcır lokmayı</b> seç.' },
      { tip: 'cevir', yon: 'gevset', tur: 1.0, hedef: 'm-tapa', gorus: 'karter', ipucu: 'Karter tapasını <b>sola</b> sök, eski yağ tavaya boşalsın.', anim: 'tapaSok' },
      { tip: 'cevir', yon: 'sik', tur: 1.0, tork: true, hedef: 'm-tapa', gorus: 'karter', ipucu: 'Yeni bakır pullu tapayı <b>sağa</b> torkunda sık.', anim: 'tapaTak' },
      { tip: 'tikla', hedef: 'l-kumanda', gorus: 'lift', ipucu: 'Üstten yağ doldurmak için <b>lifti indir</b>.', anim: 'liftIndir' },
      { tip: 'sec', soru: v => `Motor etiketi <b>${v.vis} tam sentetik</b> istiyor. Hangisini doldurursun?`, gorus: 'motor',
        secenekler: v => [{ t: `${v.vis} tam sentetik motor yağı`, dogru: true }, { t: '80W-90 şanzıman dişli yağı' }, { t: 'Hidrolik direksiyon yağı' }] },
      { tip: 'tut', model: 'yag', hedef: 'm-yagkapak', gorus: 'motor', ipucu: 'Yağı <b>basılı tutarak</b> doldur; seviye <b>yeşil MIN–MAX</b> aralığında bırak.' },
    ],
    ders: 'Lift kalkınca mutlaka <b>mekanik emniyet kilidi</b> takılır. Karter altına <b>yağ tavası</b> konur, yağ <b>MIN–MAX</b> arasında bırakılır.',
  },
  {
    id: 'fren-balata', ad: 'Frenden metal sürtme sesi', yer: 'Ön sol teker · fren kaliperi', zorluk: 1.5, par: 36,
    musteri: 'Frene basınca ön soldan çok sert metal sürtme sesi geliyor, fren mesafesi uzadı!',
    degisken: () => ({}),
    incele: () => ({
      'm-teker': 'Ön sol jant arkasında <b>fren diski çizik, balata 1,5 mm</b> kalmış!',
      'm-kontak': 'Gösterge: <b>Fren balata aşınma uyarısı</b>',
      'm-aku': 'Akü voltajı: <b>12,6 V</b>',
    }),
    teshis: [
      { t: 'Ön fren balataları bitmiş, değişmeli', dogru: true },
      { t: 'V-kayışı gevşemiş' },
      { t: 'MAF sensörü kirlenmiş' },
    ],
    adimlar: [
      { tip: 'tikla', hedef: 'l-kumanda', gorus: 'lift', ipucu: 'Tekerleği sökmek için <b>lifti kaldır</b>.', anim: 'liftKaldir' },
      { tip: 'alet', alet: 'kilit', gorus: 'teker', guvenlik: true,
        bulent: 'Tekerlek iki dakikada çıkar, kilit takmaya üşendim!', ihlal: 'Lift emniyet kilidi takılmadan tekerlek ve fren çalışması yapılmaz!' },
      { tip: 'alet', alet: 'lokma', gorus: 'teker', ipucu: 'Bijonları sökmek için <b>cırcır lokmayı</b> seç.' },
      { tip: 'cevir', yon: 'gevset', tur: 1.2, hedef: 'm-teker', gorus: 'teker', ipucu: '5 bijonu <b>sola</b> çevirerek gevşet ve jantı çıkar.', anim: 'tekerSok' },
      { tip: 'sec', soru: () => 'Kaliperdeki balata 1,5 mm kalmış. Ne takarsın?', gorus: 'fren',
        secenekler: () => [{ t: 'Yeni ön fren balata takımı (ECE R90)', dogru: true }, { t: 'Balataya gres yağı sür' }, { t: 'Sadece tek tarafını değiştir' }] },
      { tip: 'tikla', hedef: 'm-fren', gorus: 'fren', ipucu: 'Yeni balataları <b>kaliper yuvasına oturt</b>.', anim: 'balataTak' },
      { tip: 'cevir', yon: 'sik', tur: 1.2, tork: true, hedef: 'm-teker', gorus: 'teker', ipucu: 'Jantı takıp bijonları <b>sağa çapraz ve torkunda</b> sık.', anim: 'tekerTak' },
      { tip: 'tikla', hedef: 'l-kumanda', gorus: 'lift', ipucu: 'İşlem tamam: <b>lifti indir</b>.', anim: 'liftIndir' },
    ],
    ders: 'Fren balatası <b>2–3 mm</b> altına inince değişir. Liftte önce <b>emniyet kilidi</b> takılır, bijonlar <b>çapraz ve torklu</b> sıkılır.',
  },
  {
    id: 'sigorta', ad: 'Farlar ve silecek çalışmıyor', yer: 'Motor bölmesi · sigorta kutusu', zorluk: 1.15, par: 22,
    musteri: 'Akşam farları açtım, bir anda hem kısa farlar hem silecekler tamamen gitti!',
    degisken: () => ({ amp: pick([15, 20]) }),
    incele: v => ({
      'm-sigorta': `Sigorta şeması: <b>F12 (${v.amp} A)</b> sigorta teli kopmuş (multimetre: OL)`,
      'm-aku': 'Akü voltajı: <b>12,6 V</b> (normal)',
      'm-kontak': 'Kontak ve marş <b>normal çalışıyor</b>',
    }),
    teshis: [
      { t: 'Far/silecek devresi sigortası atmış, aynı amperle değişmeli', dogru: true },
      { t: 'Akü ölmüş' },
      { t: 'Buji arızalı' },
    ],
    adimlar: [
      { tip: 'tikla', hedef: 'm-kontak', gorus: 'kabin', guvenlik: true, anim: 'kontakKapat',
        bulent: 'Kontak açıkken takarım, hem hemen yandığını görürüm!', ihlal: 'Sigorta değişmeden önce <b>kontak kapatılır</b>, ark ve kısa devre önlenir.' },
      { tip: 'tikla', hedef: 'm-sigorta', gorus: 'sigorta', ipucu: 'Sigorta kutusu kapağını açıp <b>yanık sigortayı çıkar</b>.', anim: 'sigortaSok' },
      { tip: 'sec', soru: v => `Yanık sigortanın üstünde <b>${v.amp} A</b> yazıyor. Hangisini takarsın?`, gorus: 'sigorta',
        secenekler: v => [{ t: `Aynı değerde ${v.amp} A bıçak sigorta`, dogru: true }, { t: `40 A büyük sigorta (bir daha atmasın)` }, { t: 'Bakır tel sarıp köprüle' }] },
      { tip: 'tikla', hedef: 'm-sigorta', gorus: 'sigorta', ipucu: 'Yeni sigortayı yuvaya tak ve <b>kapağı kapat</b>.', anim: 'sigortaTak' },
    ],
    ders: 'Atan sigorta daima <b>aynı amper</b> değerinde yenisiyle değişir. Büyük amper veya tel köprülemek <b>tesisatı yakar</b>!',
  },
  {
    id: 'sogutma', ad: 'Soğutma suyu eksiliyor', yer: 'Motor bölmesi · soğutma', zorluk: 1.35, par: 28,
    musteri: 'Hararet uyarısı yandı, aracın altından yeşil sıvı damlıyor! Genleşme kabı boşalmış.',
    degisken: () => ({}),
    incele: () => ({
      'm-su': 'Genleşme kabı: <b>MIN altında</b> (motor yeni durdu: <b>92°C sıcak!</b>)',
      'm-hortum': 'Üst radyatör hortumu kelepçesi <b>gevşemiş, antifriz damlatıyor</b>',
      'm-obd': 'OBD-II: <b>yüksek soğutma suyu sıcaklığı uyarısı</b>',
    }),
    teshis: [
      { t: 'Radyatör hortumu kelepçesi gevşek, sıkılıp antifriz tamamlanmalı', dogru: true },
      { t: 'Fren balatası aşınmış' },
      { t: 'Hava filtresi tıkalı' },
    ],
    adimlar: [
      { tip: 'alet', alet: 'kkd', gorus: 'su', guvenlik: true,
        bulent: 'Sıcak kapak mı? Elim alıştı benim, eldivensiz açarım!', ihlal: '92°C basınçlı soğutma kapağı kaynar buhar fışkırtır! Önce <b>eldiven + gözlük</b> takılır, basınç yavaş alınır.' },
      { tip: 'alet', alet: 'lokma', gorus: 'hortum', ipucu: 'Gevşek hortum kelepçesini sıkmak için <b>cırcır lokmayı</b> seç.' },
      { tip: 'cevir', yon: 'sik', tur: 0.9, tork: true, hedef: 'm-hortum', gorus: 'hortum', ipucu: 'Üst radyatör hortum kelepçesini <b>sağa</b> sık.', anim: 'kelepceSik' },
      { tip: 'tut', model: 'antifriz', hedef: 'm-su', gorus: 'su', ipucu: 'Antifrizli soğutma suyunu <b>basılı tutarak</b> yeşil <b>MIN–MAX</b> aralığına doldur.' },
    ],
    ders: 'Sıcak motorda <b>basınçlı genleşme kapağı</b> korumasız açılmaz. Antifriz kışın donmayı, yazın kaynamayı ve pası önler.',
  },
  {
    id: 'maf-sensor', ad: 'Rölanti dalgalanıyor', yer: 'Motor bölmesi · emme hattı', zorluk: 1.25, par: 26,
    musteri: 'Kırmızı ışıkta durunca devir ibresi inip çıkıyor, bazen motor stop ediyor.',
    degisken: () => ({}),
    incele: () => ({
      'm-obd': 'OBD-II: <b>P0101 · MAF (Hava Akış Metre) sensör performans hatası</b>',
      'm-maf': 'MAF sensörü teli <b>yağ buharı ve tozla kirlenmiş</b>',
      'm-aku': 'Akü voltajı: <b>12,6 V</b> (normal)',
    }),
    teshis: [
      { t: 'MAF (hava akış) sensörü kirlenmiş, kontak spreyiyle temizlenmeli', dogru: true },
      { t: 'V-kayışı kopmuş' },
      { t: 'Fren balatası bitmiş' },
    ],
    adimlar: [
      { tip: 'tikla', hedef: 'm-kontak', gorus: 'kabin', guvenlik: true, anim: 'kontakKapat',
        bulent: 'Kontak açıkken soketi çekerim, ne olacak!', ihlal: 'Sensör soketi kontak açıkken sökülürse ECU arıza kaydeder/kısa devre riski doğar! Önce <b>kontağı kapat</b>.' },
      { tip: 'tikla', hedef: 'm-maf', gorus: 'maf', ipucu: 'Emme borusundaki <b>MAF sensörünü</b> sök.', anim: 'mafSok' },
      { tip: 'alet', alet: 'sprey', gorus: 'maf', ipucu: 'Hassas sensör telini temizlemek için <b>kontak spreyini</b> seç.' },
      { tip: 'temizle', hedef: 'm-maf', gorus: 'maf', ipucu: 'Sensör telini <b>sprey ile nazikçe temizle</b>.' },
      { tip: 'tikla', hedef: 'm-maf', gorus: 'maf', ipucu: 'Temizlenen MAF sensörünü <b>geri tak</b>.', anim: 'mafTak' },
      { tip: 'alet', alet: 'obd', gorus: 'kabin', ipucu: 'Arıza kodunu silmek için <b>OBD-II cihazını</b> seç.' },
      { tip: 'tikla', hedef: 'm-obd', gorus: 'kabin', ipucu: 'OBD cihazıyla <b>P0101 kodunu sil</b>.', anim: 'obdSil' },
    ],
    ders: 'Kirli <b>MAF sensörü</b> motora giren havayı yanlış ölçer, rölantiyi bozar. Yalnızca <b>elektronik/MAF temizleyici sprey</b> ile temizlenir.',
  },
  {
    id: 'termostat', ad: 'Motor hiç ısınmıyor, kalorifer soğuk', yer: 'Motor bölmesi · termostat', zorluk: 1.4, par: 30,
    musteri: 'Yarım saat yol gidiyorum, hararet ibresi 60°C\'yi geçmiyor ve kalorifer ılık üflüyor.',
    degisken: () => ({}),
    incele: () => ({
      'm-obd': 'OBD-II: <b>P0128 · Soğutma suyu termostat çalışma sıcaklığı altında (62°C)</b>',
      'm-termostat': 'Termostat <b>açık konumda takılı kalmış</b>, su sürekli radyatöre dönüyor',
      'm-su': 'Soğutma suyu seviyesi normal',
    }),
    teshis: [
      { t: 'Termostat açık takılı kalmış, değişmeli', dogru: true },
      { t: 'Akü boşalmış' },
      { t: 'Far sigortası yanmış' },
    ],
    adimlar: [
      { tip: 'alet', alet: 'lokma', gorus: 'termostat', ipucu: 'Termostat gövdesini açmak için <b>cırcır lokmayı</b> seç.' },
      { tip: 'cevir', yon: 'gevset', tur: 1.0, hedef: 'm-termostat', gorus: 'termostat', ipucu: 'Termostat gövde cıvatalarını <b>sola</b> gevşet.', anim: 'termoSok' },
      { tip: 'sec', soru: () => 'Çıkan termostat 88°C açma sıcaklıklı. Hangisini takarsın?', gorus: 'termostat',
        secenekler: () => [{ t: '88°C yeni termostat + yeni conta', dogru: true }, { t: 'Termostatı iptal et, boş kapat' }, { t: 'Eskisine silikon sürüp tak' }] },
      { tip: 'cevir', yon: 'sik', tur: 1.0, tork: true, hedef: 'm-termostat', gorus: 'termostat', ipucu: 'Yeni termostat gövdesini <b>sağa torkunda</b> sık.', anim: 'termoTak' },
      { tip: 'alet', alet: 'obd', gorus: 'kabin', ipucu: 'P0128 arıza kodunu silmek için <b>OBD-II cihazını</b> seç.' },
      { tip: 'tikla', hedef: 'm-obd', gorus: 'kabin', ipucu: 'OBD soketine bağlanıp <b>arıza kodunu sil</b>.', anim: 'obdSil' },
    ],
    ders: 'Açık takılı kalan <b>termostat</b> motorun ideal çalışma sıcaklığına (<b>~90°C</b>) ulaşmasını engeller, yakıtı ve aşınmayı artırır.',
  },
];

export function gorevSirasi(n = 40, recent = []) {
  const out = [];
  let bag = [], first = true;
  while (out.length < n) {
    if (!bag.length) {
      bag = shuffle(GOREVLER.slice());
      if (first) bag.sort((a, b) => (recent.includes(b.id) ? 1 : 0) - (recent.includes(a.id) ? 1 : 0));
      first = false;
    }
    const g = bag.pop();
    if (!out.length && g.zorluk >= 1.5) { bag.unshift(g); continue; }
    if (!out.length || g.id !== out[out.length - 1].id) out.push(g);
  }
  return out;
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export { shuffle };
