// Tesisat · Acil Servis — service calls (data only). Add a new call = add an entry to GOREVLER.
//
// Technical values — sources (checked 2026-12-13):
//  * Boiler (kombi) system pressure: 1–1.5 bar when cold; below 1 bar top up via the filling
//    valve, open it slowly and close at ≈1.5 bar (Bosch Home Comfort TR, Arçelik support).
//    Hot it may rise towards 2 bar; the safety relief valve of wall-hung boilers opens at 3 bar.
//  * Radiator top cold / bottom hot = trapped air → bleed the radiator, then re-check and top up
//    the pressure, because bleeding lowers it (Bosch Home Comfort TR).
//  * Quarter-turn ball valve: handle parallel to the pipe = open, perpendicular = closed.
//  * Before changing a tap cartridge or opening a joint, shut the isolation (ara musluk / kombi altı)
//    valves. Flat-faced unions seal with a fibre/rubber washer; PTFE (teflon) tape is for tapered
//    threads, wrapped in the tightening direction (clockwise seen from the thread end).
//  * Split AC filter: switch off and unplug first; clean about every two weeks in use (LG, Samsung,
//    Sharp manuals).
//  * Refrigerant leak search: soapy foam on flare joints, bubbles = leak. Never tape a flare joint.
//    After repair: evacuate to ≤500 micron, then charge by WEIGHT to the outdoor unit nameplate
//    (Haier/Carrier/Lennox installation manuals, ACHR News). Gloves + goggles: liquid refrigerant
//    causes frostbite.

export const ALETLER = [
  { id: 'kkd', ad: 'Eldiven + gözlük', ikon: '🥽' },
  { id: 'anahtar', ad: 'İngiliz anahtarı', ikon: '🔧' },
  { id: 'hava-anahtari', ad: 'Petek hava anahtarı', ikon: '🗝️' },
  { id: 'kova', ad: 'Kova + bez', ikon: '🪣' },
  { id: 'kopuk', ad: 'Kaçak köpüğü', ikon: '🫧' },
  { id: 'vakum', ad: 'Vakum pompası', ikon: '🌀' },
  { id: 'tup', ad: 'Gaz tüpü + terazi', ikon: '⚖️' },
];

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const bar = v => v.toFixed(1).replace('.', ',');

// Step types:
//  tikla   – tap a hotspot
//  alet    – pick a tool from the tool belt
//  tut     – hold (anywhere) while a value changes, release in the green zone (model: basinc | hava | vakum | sarj)
//  cevir   – drag in circles around the part: yon 'sik' (clockwise) / 'gevset' (counter-clockwise); tork = stop in zone
//  temizle – scrub over the part
//  sec     – choose a spare part
// guvenlik: true → the step can be skipped by doing the NEXT step first; that is an İSG violation (Bülent, ×0.5)
//           (bulent: null → not İSG, just a mess: quality penalty only)
export const GOREVLER = [
  {
    id: 'kombi-basinc', ad: 'Kombi kapandı', yer: 'Mutfak · kombi', zorluk: 1, par: 20,
    musteri: 'Sabah kombi kendini kapattı, ekranda bir uyarı yanıp sönüyor. Ev buz gibi!',
    degisken: () => ({ p0: +rnd(0.3, 0.6).toFixed(1) }),
    incele: v => ({ 'k-mano': `Manometre: <b>${bar(v.p0)} bar</b>`, 'k-ekran': 'Ekran: <b>düşük su basıncı</b> uyarısı', 'p-ust': 'Petekler <b>soğuk</b>' }),
    teshis: [
      { t: 'Sistem basıncı düşük, su basılmalı', dogru: true },
      { t: 'Gaz vanası kapalı' },
      { t: 'Petekte hava var' },
    ],
    adimlar: [
      { tip: 'tut', model: 'basinc', hedef: 'k-dolum', gorus: 'kombi-alt', ipucu: 'Dolum musluğunu <b>basılı tutarak</b> aç, ibreyi <b>yeşil bölgede</b> bırak.' },
      { tip: 'tikla', hedef: 'k-reset', gorus: 'kombi', ipucu: 'Kombiyi <b>resetle</b>.', anim: 'reset' },
    ],
    ders: 'Kombi soğukken basınç <b>1–1,5 bar</b> olmalı. Dolum musluğu yavaş açılır, ≈1,5 barda kapatılır.',
  },
  {
    id: 'petek-hava', ad: 'Petek ısınmıyor', yer: 'Salon · petek', zorluk: 1.2, par: 22,
    musteri: 'Salondaki peteğin altı sıcak ama üstü soğuk. İçinden şırıl şırıl su sesi geliyor.',
    degisken: () => ({ hava: rnd(1.3, 2.6) }),
    incele: () => ({ 'p-ust': 'Üst kısım <b>soğuk</b>', 'p-alt': 'Alt kısım <b>sıcak</b>', 'k-mano': 'Manometre: <b>1,4 bar</b>' }),
    teshis: [
      { t: 'Petekte hava var', dogru: true },
      { t: 'Sistem basıncı düşük' },
      { t: 'Kombi arızalı, değişmeli' },
    ],
    adimlar: [
      { tip: 'alet', alet: 'hava-anahtari', gorus: 'petek', ipucu: 'Bu iş için <b>doğru aleti</b> seç.' },
      { tip: 'tut', model: 'hava', hedef: 'p-purjor', gorus: 'petek', ipucu: 'Pürjörü <b>basılı tutarak</b> aç. Hava bitip <b>su gelince</b> bırak.' },
      { tip: 'tut', model: 'basinc', p0: 0.8, hedef: 'k-dolum', gorus: 'kombi-alt', ipucu: 'Hava alınca basınç <b>düştü</b>. Su bas, ibreyi yeşilde bırak.' },
    ],
    ders: 'Peteğin <b>üstü soğuk, altı sıcaksa</b> içinde hava vardır. Hava alınınca basınç düşer: kombiye su basılır.',
  },
  {
    id: 'gaz-vanasi', ad: 'Sıcak su yok', yer: 'Mutfak · kombi', zorluk: 1, par: 14,
    musteri: 'Dün binada doğalgaz kontrolü yapıldı. Bugün kombi yanmıyor, sıcak su da yok.',
    degisken: () => ({}),
    incele: () => ({ 'k-ekran': 'Ekran: <b>alev algılanamadı</b> (ateşleme hatası)', 'k-gaz': 'Sarı kollu vana: kol boruya <b>dik</b>', 'k-mano': 'Manometre: <b>1,3 bar</b>' }),
    teshis: [
      { t: 'Gaz vanası kapalı kalmış', dogru: true },
      { t: 'Sistem basıncı düşük' },
      { t: 'Petekte hava var' },
    ],
    adimlar: [
      { tip: 'tikla', hedef: 'k-gaz', gorus: 'kombi-alt', ipucu: 'Gaz vanasını <b>aç</b>.', anim: 'gazAc' },
      { tip: 'tikla', hedef: 'k-reset', gorus: 'kombi', ipucu: 'Kombiyi <b>resetle</b>.', anim: 'reset' },
    ],
    ders: 'Küresel vanada kol <b>boruyla aynı yöndeyse açık</b>, boruya <b>dikse kapalıdır</b>.',
  },
  {
    id: 'musluk', ad: 'Musluk damlatıyor', yer: 'Mutfak · lavabo', zorluk: 1.4, par: 30,
    musteri: 'Mutfak bataryası durmadan damlatıyor. Gece tık tık sesinden uyuyamıyoruz.',
    degisken: () => { const cap = pick([35, 40]); return { cap, diger: cap === 35 ? 40 : 35 }; },
    incele: () => ({ 'l-batarya': 'Batarya kapalıyken <b>damlatıyor</b>', 'l-aramusluk': 'Ara musluklar <b>açık</b>', 'l-gider': 'Gider normal akıyor' }),
    teshis: [
      { t: 'Kartuş aşınmış, değişmeli', dogru: true },
      { t: 'Sifon tıkalı' },
      { t: 'Şebeke basıncı çok düşük' },
    ],
    adimlar: [
      { tip: 'tikla', hedef: 'l-aramusluk', gorus: 'lavabo-genis', guvenlik: true, anim: 'araKapat',
        bulent: 'Suyu kesmeye ne gerek var, iki dakikalık iş!', ihlal: 'Su fışkırdı! Kartuşa dokunmadan önce <b>ara musluklar kapatılır</b>.' },
      { tip: 'tikla', hedef: 'l-kol', gorus: 'lavabo-genis', ipucu: 'Batarya <b>kolunu çıkar</b>.', anim: 'kolSok' },
      { tip: 'alet', alet: 'anahtar', gorus: 'lavabo', ipucu: 'Kartuşu sökmek için <b>aleti</b> seç.' },
      { tip: 'cevir', yon: 'gevset', tur: 1.5, hedef: 'l-kartus', gorus: 'lavabo', ipucu: 'Kartuşu <b>sola</b> (saat yönünün tersine) çevirerek sök.', anim: 'kartusSok' },
      { tip: 'sec', soru: v => `Sökülen kartuşun üstünde <b>Ø${v.cap} mm</b> yazıyor. Hangisini takarsın?`, gorus: 'lavabo',
        secenekler: v => [{ t: `Ø${v.cap} mm seramik kartuş`, dogru: true }, { t: `Ø${v.diger} mm seramik kartuş` }, { t: 'Eskisine teflon sarıp tak' }] },
      { tip: 'cevir', yon: 'sik', tur: 1.5, tork: true, hedef: 'l-kartus', gorus: 'lavabo', ipucu: 'Yeni kartuşu <b>sağa</b> çevirerek sık. <b>Aşırı sıkma!</b>', anim: 'kartusTak' },
      { tip: 'tikla', hedef: 'l-aramusluk', gorus: 'lavabo-genis', ipucu: 'Ara muslukları <b>aç</b>, dene.', anim: 'araAc' },
    ],
    ders: 'Kartuş değişmeden önce <b>ara musluklar kapatılır</b>. Kartuş çapı eskisiyle aynı olmalı.',
  },
  {
    id: 'sifon', ad: 'Lavabo tıkalı', yer: 'Mutfak · lavabo', zorluk: 1.2, par: 24,
    musteri: 'Lavabodaki su gitmiyor, bir de kötü koku var. Bulaşık yıkayamıyorum!',
    degisken: () => ({}),
    incele: () => ({ 'l-gider': 'Lavaboda <b>su birikmiş</b>', 'l-sifon': 'Sifon dirseği <b>ağır</b>, tortu dolu', 'l-batarya': 'Batarya normal' }),
    teshis: [
      { t: 'Sifon tıkalı, temizlenmeli', dogru: true },
      { t: 'Ara musluk kapalı' },
      { t: 'Kartuş aşınmış' },
    ],
    adimlar: [
      { tip: 'alet', alet: 'kova', gorus: 'lavabo-alt', guvenlik: true, bulent: null,
        ihlal: 'Pis su dolabın içine boşaldı! Sifonu açmadan önce <b>altına kova</b> konur.' },
      { tip: 'cevir', yon: 'gevset', tur: 1.2, hedef: 'l-sifon', gorus: 'lavabo-alt', ipucu: 'Sifon somununu elle <b>sola</b> çevirerek gevşet.', anim: 'sifonSok' },
      { tip: 'temizle', hedef: 'l-sifon', gorus: 'lavabo-alt', ipucu: 'Sifonun içini <b>ovarak temizle</b>.' },
      { tip: 'cevir', yon: 'sik', tur: 1.2, tork: true, hedef: 'l-sifon', gorus: 'lavabo-alt', ipucu: 'Sifonu takıp elle <b>sağa</b> sık. Plastik somun: <b>aşırı sıkma!</b>', anim: 'sifonTak' },
      { tip: 'tikla', hedef: 'l-batarya', gorus: 'lavabo', ipucu: 'Suyu <b>aç</b>, gideri dene.', anim: 'suAc' },
    ],
    ders: 'Sifon açılmadan önce <b>altına kova</b> konur. Plastik sifon somunu elle sıkılır.',
  },
  {
    id: 'rakor', ad: 'Kombinin altı sızdırıyor', yer: 'Mutfak · kombi', zorluk: 1.5, par: 30,
    musteri: 'Kombinin altından damla damla su geliyor, yerde küçük bir göl oluştu.',
    degisken: () => ({}),
    incele: () => ({ 'k-rakor': 'Alt bağlantı rakorundan <b>damla</b>', 'k-emniyet': 'Emniyet ventili çıkışı <b>kuru</b>', 'k-mano': 'Manometre: <b>0,9 bar</b> (düşüyor)' }),
    teshis: [
      { t: 'Rakor contası bozulmuş', dogru: true },
      { t: 'Emniyet ventili su atıyor' },
      { t: 'Petekte hava var' },
    ],
    adimlar: [
      { tip: 'tikla', hedef: 'k-altvana', gorus: 'kombi-alt', guvenlik: true, anim: 'altKapat',
        bulent: 'Vanayı kapatmaya gerek yok, hızlıca hallederim!', ihlal: 'Sıcak su fışkırdı! Rakor açılmadan önce <b>kombi altı vanaları</b> kapatılır.' },
      { tip: 'alet', alet: 'anahtar', gorus: 'kombi-alt', ipucu: 'Rakoru açmak için <b>aleti</b> seç.' },
      { tip: 'cevir', yon: 'gevset', tur: 1, hedef: 'k-rakor', gorus: 'kombi-alt', ipucu: 'Rakoru <b>sola</b> çevirerek gevşet.', anim: 'rakorSok' },
      { tip: 'sec', soru: () => 'Düz oturmalı (contalı) rakor. İçine ne koyarsın?', gorus: 'kombi-alt',
        secenekler: () => [{ t: 'Yeni fiber conta', dogru: true }, { t: 'Dişe teflon bant' }, { t: 'Silikon sür' }] },
      { tip: 'cevir', yon: 'sik', tur: 1, tork: true, hedef: 'k-rakor', gorus: 'kombi-alt', ipucu: 'Rakoru <b>sağa</b> çevirerek sık. <b>Contayı ezme!</b>', anim: 'rakorTak' },
      { tip: 'tikla', hedef: 'k-altvana', gorus: 'kombi-alt', ipucu: 'Vanaları <b>aç</b>.', anim: 'altAc' },
      { tip: 'tut', model: 'basinc', p0: 0.8, hedef: 'k-dolum', gorus: 'kombi-alt', ipucu: 'Kaçan suyu tamamla: <b>su bas</b>, ibreyi yeşilde bırak.' },
    ],
    ders: 'Düz oturmalı rakor <b>conta</b> ile sızdırmaz olur, teflon dişli bağlantı içindir. Önce <b>vanalar kapatılır</b>.',
  },
  {
    id: 'klima-filtre', ad: 'Klima az soğutuyor', yer: 'Salon · klima', zorluk: 1.1, par: 22,
    musteri: 'Klima açılınca kötü bir koku geliyor ve oda bir türlü serinlemiyor.',
    degisken: () => ({}),
    incele: () => ({ 'a-filtre': 'Filtrelerde <b>kalın toz</b> tabakası', 'a-kumanda': 'Kumanda: <b>soğutma, 24 °C</b>', 'a-ic': 'Üfleme <b>zayıf</b>' }),
    teshis: [
      { t: 'Filtreler tıkanmış', dogru: true },
      { t: 'Gaz kaçağı var' },
      { t: 'Kumanda pili bitmiş' },
    ],
    adimlar: [
      { tip: 'tikla', hedef: 'a-fis', gorus: 'klima', guvenlik: true, anim: 'fisCek',
        bulent: 'Fişi çekmeye ne gerek var, çalışırken temizlerim!', ihlal: 'Fan dönerken kapak açıldı! Önce cihaz kapatılır, <b>fiş çekilir</b>.' },
      { tip: 'tikla', hedef: 'a-panel', gorus: 'klima', ipucu: 'Ön paneli <b>aç</b>.', anim: 'panelAc' },
      { tip: 'tikla', hedef: 'a-filtre', gorus: 'klima-ic', ipucu: 'Filtreleri <b>çıkar</b>.', anim: 'filtreCikar' },
      { tip: 'temizle', hedef: 'a-filtre', gorus: 'klima-ic', ipucu: 'Filtreleri <b>ovarak yıka</b>.' },
      { tip: 'tikla', hedef: 'a-filtre', gorus: 'klima-ic', ipucu: 'Filtreleri <b>tak</b>, paneli kapat.', anim: 'filtreTak' },
      { tip: 'tikla', hedef: 'a-fis', gorus: 'klima', ipucu: 'Fişi <b>tak</b>, çalıştır.', anim: 'fisTak' },
    ],
    ders: 'Klima filtresi kullanımda yaklaşık <b>iki haftada bir</b> temizlenir. Önce cihaz kapatılır, <b>fiş çekilir</b>.',
  },
  {
    id: 'klima-gaz', ad: 'Klima hiç soğutmuyor', yer: 'Balkon · dış ünite', zorluk: 2, par: 45,
    musteri: 'Klima saatlerdir çalışıyor ama ılık hava üflüyor. Dış ünitenin borusunda yağ lekesi var.',
    degisken: () => ({ kacak: Math.random() < 0.5 ? 1 : 2, gram: Math.round(rnd(650, 1100) / 10) * 10 }),
    incele: v => ({ 'a-dis': 'Dış ünite bağlantısında <b>yağlanma</b>', 'a-ic': 'Üfleme havası <b>ılık</b>', 'a-etiket': `Etiket: <b>R32 · ${v.gram} g</b>` }),
    teshis: [
      { t: 'Rakorda gaz kaçağı var', dogru: true },
      { t: 'Filtreler tıkanmış' },
      { t: 'Kumanda yanlış ayarlı' },
    ],
    adimlar: [
      { tip: 'alet', alet: 'kkd', gorus: 'dis', guvenlik: true,
        bulent: 'Eldiven gözlük mü? Gaz bu, su değil ya!', ihlal: 'Sıvı soğutucu akışkan eli dondurur, göze kaçar! Önce <b>eldiven + gözlük</b>.' },
      { tip: 'alet', alet: 'kopuk', gorus: 'dis', ipucu: 'Kaçağı bulmak için <b>aleti</b> seç.' },
      { tip: 'tikla', hedef: ['a-rakor1', 'a-rakor2'], dogruHedef: v => 'a-rakor' + v.kacak, gorus: 'dis', ipucu: 'Rakorlara köpük sık: <b>kabarcık</b> nerede?', anim: 'kopukSik' },
      { tip: 'alet', alet: 'anahtar', gorus: 'dis', ipucu: 'Kaçak rakoru sıkmak için <b>aleti</b> seç.' },
      { tip: 'cevir', yon: 'sik', tur: 0.6, tork: true, hedef: v => 'a-rakor' + v.kacak, gorus: 'dis', ipucu: 'Rakoru <b>sağa</b> sık. Havşayı <b>ezme!</b>', anim: 'rakorSik' },
      { tip: 'alet', alet: 'vakum', gorus: 'dis', ipucu: 'Sisteme gaz basmadan önce <b>ne yapılır?</b> Aleti seç.' },
      { tip: 'tut', model: 'vakum', hedef: 'a-servis', gorus: 'dis', ipucu: 'Pompayı <b>basılı tut</b>. <b>500 mikronun altına</b> inince bırak.' },
      { tip: 'alet', alet: 'tup', gorus: 'dis', ipucu: 'Şimdi gaz şarjı: <b>aleti</b> seç.' },
      { tip: 'tut', model: 'sarj', hedef: 'a-servis', gorus: 'dis', ipucu: v => `Etiketteki miktar: <b>${v.gram} g</b>. Basılı tut, terazide o değerde bırak.` },
    ],
    ders: 'Kaçak <b>köpükle</b> aranır. Tamirden sonra <b>≤500 mikron vakum</b>, gaz <b>etiketteki miktar kadar tartılarak</b> basılır.',
  },
  {
    id: 'petek-vana', ad: 'Petek tamamen buz gibi', yer: 'Salon · petek vanası', zorluk: 1.3, par: 26,
    musteri: 'Kombi çalışıyor, diğer odalar sıcak ama salondaki petek baştan aşağı buz gibi!',
    degisken: () => ({}),
    incele: () => ({ 'p-trv': 'Termostatik vana 5\'te ama <b>pim içeride sıkışmış</b>', 'p-ust': 'Üst kısım <b>tamamen soğuk</b>', 'k-mano': 'Manometre: <b>1,4 bar</b> (normal)' }),
    teshis: [
      { t: 'Termostatik vana (TRV) pimi sıkışmış', dogru: true },
      { t: 'Sistem basıncı düşük' },
      { t: 'Gaz vanası kapalı' },
    ],
    adimlar: [
      { tip: 'cevir', yon: 'gevset', tur: 1.0, hedef: 'p-trv', gorus: 'petek', ipucu: 'Termostatik vana başlığını <b>sola</b> çevirerek sök.', anim: 'trvSok' },
      { tip: 'tikla', hedef: 'p-trv', gorus: 'petek', ipucu: 'Sıkışan pirinç <b>pime dokunarak</b> serbest bırak.', anim: 'trvPim' },
      { tip: 'cevir', yon: 'sik', tur: 1.0, tork: true, hedef: 'p-trv', gorus: 'petek', ipucu: 'Vana başlığını <b>sağa</b> çevirerek geri tak.', anim: 'trvTak' },
    ],
    ders: 'Yaz boyu kapalı kalan <b>termostatik vana (TRV) pimi</b> kireçten sıkışır. Başlık sökülüp pim serbest bırakılır.',
  },
  {
    id: 'kombi-emniyet', ad: 'Kombi yüksek basınçta su atıyor', yer: 'Mutfak · kombi', zorluk: 1.4, par: 28,
    musteri: 'Sabah su bastım ama musluğu kapatmayı unutmuşum! Kombi altından su atıyor, ibre kırmızıda!',
    degisken: () => ({ p0: +rnd(2.9, 3.3).toFixed(1) }),
    incele: v => ({ 'k-mano': `Manometre: <b>${bar(v.p0)} bar</b> (kırmızı bölge!)`, 'k-emniyet': 'Emniyet ventili <b>3 barda su tahliye ediyor</b>', 'k-dolum': 'Dolum musluğu <b>açık unutulmuş</b>' }),
    teshis: [
      { t: 'Aşırı basınç (3 bar) — dolum musluğu açık kalmış', dogru: true },
      { t: 'Rakor contası bozulmuş' },
      { t: 'Gaz vanası kapalı' },
    ],
    adimlar: [
      { tip: 'tikla', hedef: 'k-dolum', gorus: 'kombi-alt', ipucu: 'Önce açık kalan <b>dolum musluğunu kapat</b>.', anim: 'dolumKapat' },
      { tip: 'alet', alet: 'hava-anahtari', gorus: 'petek', ipucu: 'Fazla suyu petekten tahliye etmek için <b>aleti</b> seç.' },
      { tip: 'tut', model: 'basincDusur', hedef: 'p-purjor', gorus: 'petek', ipucu: 'Pürjörü <b>basılı tut</b>; basıncı <b>1,2–1,5 bar yeşil alana</b> düşür.' },
      { tip: 'tikla', hedef: 'k-reset', gorus: 'kombi', ipucu: 'Kombiyi <b>resetle</b>.', anim: 'reset' },
    ],
    ders: 'Kombi emniyet ventili <b>3 bar</b>da açılır. Dolum musluğu kapatılıp fazla basınç petekten <b>1,5 bar</b>a düşürülür.',
  },
  {
    id: 'klima-drenaj', ad: 'Klimadan duvara su akıyor', yer: 'Salon · klima', zorluk: 1.25, par: 26,
    musteri: 'Klima soğutuyor ama altından duvara şıpır şıpır su damlıyor, duvar ıslandı!',
    degisken: () => ({}),
    incele: () => ({ 'a-ic': 'İç ünite altından duvara <b>su sızıyor</b>', 'a-drenaj': 'Drenaj tavasında <b>yosun ve tortu birikmiş</b>', 'a-kumanda': 'Kumanda: <b>soğutma, 23 °C</b>' }),
    teshis: [
      { t: 'Drenaj tavası ve tahliye ağzı tıkanmış', dogru: true },
      { t: 'Rakorda gaz kaçağı var' },
      { t: 'Sistem basıncı düşük' },
    ],
    adimlar: [
      { tip: 'tikla', hedef: 'a-fis', gorus: 'klima', guvenlik: true, anim: 'fisCek',
        bulent: 'Su akıyor zaten, fişi çekmeden hemen silerim!', ihlal: 'Su + elektrik çarpılma riski! Önce cihazın <b>fişi çekilir</b>.' },
      { tip: 'tikla', hedef: 'a-panel', gorus: 'klima', ipucu: 'Ön paneli <b>aç</b>.', anim: 'panelAc' },
      { tip: 'temizle', hedef: 'a-drenaj', gorus: 'klima-ic', ipucu: 'Tıkalı drenaj tavasını <b>ovarak temizle</b>.' },
      { tip: 'tikla', hedef: 'a-panel', gorus: 'klima', ipucu: 'Ön paneli <b>kapat</b>.', anim: 'panelKapat' },
      { tip: 'tikla', hedef: 'a-fis', gorus: 'klima', ipucu: 'Fişi <b>tak</b>, cihazı çalıştır.', anim: 'fisTak' },
    ],
    ders: 'Klima iç ünitesinden su akmasının en sık nedeni <b>tıkalı drenaj tavası/hortumu</b>dur. Temizlik öncesi mutlaka <b>fiş çekilir</b>.',
  },
  {
    id: 'flex-hortum', ad: 'Lavabo altından su sızıyor', yer: 'Mutfak · lavabo altı', zorluk: 1.45, par: 30,
    musteri: 'Mutfak dolabının içi göl olmuş! Sıcak su hortumunun bağlantı yerinden su fışkırıyor.',
    degisken: () => ({}),
    incele: () => ({ 'l-flex': 'Sıcak su örgülü flex hortumu <b>somun dibinden sızdırıyor</b>', 'l-aramusluk': 'Ara musluklar <b>açık</b>', 'l-sifon': 'Sifon <b>kuru ve sağlam</b>' }),
    teshis: [
      { t: 'Örgülü flex hortum çatlamış, değişmeli', dogru: true },
      { t: 'Sifon tıkalı' },
      { t: 'Batarya kartuşu aşınmış' },
    ],
    adimlar: [
      { tip: 'tikla', hedef: 'l-aramusluk', gorus: 'lavabo-alt', guvenlik: true, anim: 'araKapat',
        bulent: 'Hemen söker yenisini takarım, vana kapatmaya değmez!', ihlal: 'Şebeke suyu dolaba fışkırdı! Önce <b>ara musluklar kapatılır</b>.' },
      { tip: 'alet', alet: 'anahtar', gorus: 'lavabo-alt', ipucu: 'Flex hortum somununu sökmek için <b>İngiliz anahtarını</b> seç.' },
      { tip: 'cevir', yon: 'gevset', tur: 1.1, hedef: 'l-flex', gorus: 'lavabo-alt', ipucu: 'Arızalı flex hortum somununu <b>sola</b> çevirerek sök.', anim: 'flexSok' },
      { tip: 'sec', soru: () => 'Sökülen bağlantı 3/8" rakorlu. Hangi yedek parçayı takarsın?', gorus: 'lavabo-alt',
        secenekler: () => [{ t: '3/8" × M10 örgülü paslanmaz flex hortum', dogru: true }, { t: 'Plastik akordeon gider hortumu' }, { t: 'Eski hortumu elektrik bandıyla sar' }] },
      { tip: 'cevir', yon: 'sik', tur: 1.1, tork: true, hedef: 'l-flex', gorus: 'lavabo-alt', ipucu: 'Yeni flex hortumu <b>sağa</b> sık. <b>Contayı ezme!</b>', anim: 'flexTak' },
      { tip: 'tikla', hedef: 'l-aramusluk', gorus: 'lavabo-alt', ipucu: 'Ara muslukları <b>aç</b>, kaçak kontrolü yap.', anim: 'araAc' },
    ],
    ders: 'Şişmiş veya paslanmış <b>örgülü flex hortum</b> tamir edilmez, yenisiyle değiştirilir. Önce <b>ara musluk</b> kapatılır.',
  },
];

// Random order every game: shuffled bags, no immediate repeats; the long AC job never comes first.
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
    if (!out.length && g.zorluk >= 2) { bag.unshift(g); continue; }
    if (!out.length || g.id !== out[out.length - 1].id) out.push(g);
  }
  return out;
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export { shuffle };
