// Central registry: Official 4 Vocational Departments & Real Branches of Şakirpaşa MTAL (Adana - Seyhan).

export const SCHOOL_NAME = 'Şakirpaşa Mesleki ve Teknik Anadolu Lisesi';
export const SITE_NAME = 'Şakirpaşa Atölye Kampüsü';

export const SCHOOL_INFO = {
  ilce: 'Adana · Seyhan',
  slogan: 'Gerçek Atölye, Gerçek Meslek · Uygulayarak Öğren!',
  ozet: 'Adana Seyhan’da bulunan Şakirpaşa Mesleki ve Teknik Anadolu Lisesi bünyesinde 4 teknik alan faaliyet göstermektedir. Öğrencilerimiz atölye uygulamaları ve işletmelerde beceri eğitimi ile mesleğe doğrudan hazırlanır.',
  instagram: 'sakirpasamtal',
  instagramUrl: 'https://www.instagram.com/sakirpasamtal/',
  email: '765108@meb.k12.tr',
  telefon: '0322 429 02 61',
  telefonHref: 'tel:+903224290261',
  avantajlar: [
    { ikon: '🛠️', baslik: '4 Uygulamalı Atölye', ac: 'Kaynakçılık, Otomotiv Elektromekanik, Soğutma ve İklimlendirme, Plastik Teknolojisi atölyelerinde birebir pratik eğitim.' },
    { ikon: '📜', baslik: 'Teknisyenlik & İşyeri Açma', ac: 'Mezuniyetle birlikte meslek lisesi diploması, teknisyen unvanı ve işyeri açma belgesi.' },
    { ikon: '🎓', baslik: 'M.T.O.K. Kontenjanı', ac: 'İlgili mühendislik ve teknoloji fakültelerine meslek lisesi mezunlarına özel ek kontenjan imkânı.' },
    { ikon: '💼', baslik: '12. Sınıfta İşletme Stajı', ac: 'Son sınıfta haftada 3 gün gerçek servis ve işletmelerde uygulamalı beceri eğitimi.' },
  ],
};

export const DEPARTMENTS = [
  {
    id: 'metal', ad: 'Metal Teknolojisi', dal: 'Kaynakçılık', kisa: 'Metal', renk: '#ff8a3d', ikon: '🔥',
    bina: { x: 14.5, z: -21.5, rot: -Math.PI / 2, w: 11.5, d: 8.4 },
    tanitim: 'Kaynakçılık dalında örtülü elektrot ark kaynağı, oksigaz (oksi-asetilen) kaynağı/kesimi, gazaltı kaynağı, parça hazırlama ve kaynak dikişi muayenesi öğretilir.',
    ekipman: 'Kaynak makineleri, oksigaz tüp ve üfleç takımları, otomatik kararan kaynak maskeleri, tesviye ve muayene tezgâhları.',
    kariyer: 'Kaynakçı, Metal İmalat ve Montaj Teknisyeni, Bakım-Onarım Kaynak Ustası.',
    oyunlar: [
      {
        id: 'kaynak', ad: 'Kaynak Atölyesi', ikon: '⚡', durum: 'aktif',
        aciklama: 'Örtülü elektrot ark kaynağı ve Oksigaz (oksi-asetilen) alev ayarı / kesim uygulamaları! Amperi veya nötr alevi ayarla, dikişi çek, cürufu temizle, kırılma testini geç.',
        sure: 240, maxPuan: 150000,
        yukle: () => import('./games/metal/game.js'),
        rehber: () => import('./games/metal/rehber.js'),
      },
    ],
  },
  {
    id: 'tesisat', ad: 'Tesisat Teknolojisi ve İklimlendirme', dal: 'Soğutma ve İklimlendirme', kisa: 'Tesisat', renk: '#4fd18b', ikon: '❄️',
    bina: { x: -5.5, z: -26.5, rot: 0, w: 13.5, d: 8.4 },
    tanitim: 'Soğutma ve İklimlendirme dalında split klima montaj ve bakımı, soğutucu akışkan kaçak testi, vakum ve gaz şarjı, kombi ve temel tesisat sistemleri uygulamalı öğretilir.',
    ekipman: 'Klima iç/dış ünite test standları, vakum pompası, manifold saatleri, dijital gaz terazisi ve kombi eğitim panoları.',
    kariyer: 'İklimlendirme ve Soğutma Teknisyeni, Klima Yetkili Servis Ustası, Mekanik Bakım Teknisyeni.',
    oyunlar: [
      {
        id: 'servis', ad: 'Acil Servis', ikon: '🧰', durum: 'aktif',
        aciklama: 'Basınçlı suyla klima filtresi & serpantin yıkama, rakorda kaçak köpüğü, vakum ve R32 gaz şarjı, kombi bar ayarı ve PTFE bant sarımı.',
        sure: 330, maxPuan: 100000,
        yukle: () => import('./games/tesisat/game.js'),
        rehber: () => import('./games/tesisat/rehber.js'),
      },
    ],
  },
  {
    id: 'motor', ad: 'Otomotiv Teknolojisi', dal: 'Otomotiv Elektromekanik (Oto Tamir)', kisa: 'Otomotiv', renk: '#e04848', ikon: '🔧',
    bina: { x: -30, z: -13.0, rot: Math.PI / 2, w: 10.0, d: 8.4, birlesik: 'guney' },
    tanitim: 'Otomotiv Elektromekanik dalında motor mekaniği, OBD-II arıza tespiti, elektrik devreleri ve multimetre ölçümü, ateşleme, soğutma ve fren bakım-onarımı öğretilir.',
    ekipman: '2 sütunlu araç lifti, OBD-II arıza tespit cihazı, dijital multimetre, tork anahtarı, buji/sentil ve motor bakım takımları.',
    kariyer: 'Otomotiv Elektromekanik Teknisyeni, Yetkili Servis Arıza Tespit Uzmanı, Oto Bakım Ustası.',
    oyunlar: [
      {
        id: 'ariza-avi', ad: 'Arıza Avı', ikon: '🚗', durum: 'aktif',
        aciklama: 'Etkileşimli OBD-II el terminali, görsel rehberli dijital multimetre, 0.80 mm sentilli buji değişimi, hidrolik lift ve kabin içi marş testiyle 10 gerçek oto tamir görevi.',
        sure: 360, maxPuan: 120000,
        yukle: () => import('./games/motor/game.js'),
        rehber: () => import('./games/motor/rehber.js'),
      },
    ],
  },
  {
    id: 'plastik', ad: 'Plastik Teknolojisi', dal: 'Plastik Teknolojisi', kisa: 'Plastik', renk: '#3fb6e8', ikon: '🧪',
    bina: { x: -30, z: -23.0, rot: Math.PI, w: 8.4, d: 10.0, birlesik: 'kuzey' },
    tanitim: 'Plastik Teknolojisi alanında termoplastik hammadde seçimi (PP, ABS, HDPE, POM, PC), enjeksiyon makinesi proses ayarı, kalıp bakımı, kusur giderme ve kumpasla kalite kontrolü öğretilir.',
    ekipman: 'Plastik enjeksiyon makinesi, PLC kontrol paneli, çelik enjeksiyon kalıpları, hammadde hunisi ve dijital kumpas.',
    kariyer: 'Plastik Enjeksiyon Operatörü, Kalıp ve Proses Teknisyeni, Polimer Kalite Kontrol Elemanı.',
    oyunlar: [
      {
        id: 'seri-uretim', ad: 'Seri Üretim', ikon: '🏭', durum: 'aktif',
        aciklama: 'Yeni kalıp kurulumu, hatalı parça kusur avı (çapak/eksik dolum/yanık/çarpılma) ve renk değişimi silindir temizleme (purge) senaryolarıyla gerçek enjeksiyon atölyesi.',
        sure: 330, maxPuan: 120000,
        yukle: () => import('./games/plastik/game.js'),
        rehber: () => import('./games/plastik/rehber.js'),
      },
    ],
  },
];

export const SINIFLAR = ['9', '10', '11', '12'];
export const SUBELER = ['', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export function findDepartment(id) { return DEPARTMENTS.find(d => d.id === id); }
export function findGame(gameId) {
  for (const d of DEPARTMENTS) for (const g of d.oyunlar) if (g.id === gameId) return { dept: d, game: g };
  return null;
}
