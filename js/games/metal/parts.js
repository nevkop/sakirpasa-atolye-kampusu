// Welding parts (data only). Add a new part = add an entry here.
//
// Technical values — sources (checked 2026-12-13):
//  * Current ranges for rutile (E6013-type) stick electrodes, Lincoln Electric data sheet:
//      Ø2.5 mm: 50–90 A · Ø3.25 mm: 80–130 A · Ø4.0 mm: 120–170 A
//    Ranges differ between brands/types — the game always says "check the electrode box".
//  * Work angle: fillet welds (T, lap, pipe-to-plate) 45°, i.e. the electrode bisects the joint;
//    flat butt weld 90° (ESAB, "stick electrode angle control").
//  * Travel (drag) angle 5–15° (ESAB). Arc length ≈ electrode core diameter (ESAB, The Fabricator).
//  * Defect causes (Miller, The Fabricator, Lincoln): long arc → spatter, porosity, undercut;
//    too fast → narrow/crowned bead, low penetration, undercut; too slow → excess metal, cold lap/overlap;
//    current too high → spatter, undercut, burn-through; too low → poor penetration, sticking.
//  * "zor: true" parts: narrower travel-speed window, test needs seam quality ≥70 and gaps <5 %.

export const ELEKTROT = {
  2.5: { aralik: [50, 90], secenekler: [40, 70, 120] },
  3.25: { aralik: [80, 130], secenekler: [60, 105, 160] },
  4.0: { aralik: [120, 170], secenekler: [90, 145, 200] },
};

export const ACI_SECENEKLERI = [45, 90];

// tip: 'alin' (butt) | 't' (T-joint fillet) | 'bindirme' (lap fillet) | 'boru' (pipe-to-plate fillet)
//    | 'kose' (L-corner) | 'profil' (square hollow RHS tube on base) | 'mentese' (horizontal sleeve on bracket) | 'boru-ek' (pipe-to-pipe)
export const PARCALAR = [
  {
    id: 'kanal-saci', ad: 'Havalandırma Kanalı Sacı', tip: 'alin', birlesim: 'Alın birleştirme',
    kalinlik: 3, elektrot: 2.5, aci: 90, boy: 180, zorluk: 1,
    aciklama: 'İnce sac, ağız açmadan küt alın. Elektrot dik durur.',
  },
  {
    id: 'dolap-kose', ad: 'Takım Dolabı Köşesi', tip: 'kose', birlesim: 'L-Köşe birleştirme',
    kalinlik: 4, elektrot: 2.5, aci: 45, boy: 150, zorluk: 1.15,
    aciklama: '90° mıknatıslı gönyede tutulan dış köşe dikişi. Köşeyi eritmeden tam doldur.',
  },
  {
    id: 'sira-profil', ad: 'Okul Sırası Kutu Profili', tip: 'profil', birlesim: 'Kare profil–plaka köşe',
    kalinlik: 4, elektrot: 2.5, aci: 45, genislik: 60, yukseklik: 95, zorluk: 1.25,
    aciklama: '60×60 mm içi boş kare kutu profil taban plakasına iki cepheden kaynatılır.',
  },
  {
    id: 'raf-konsolu', ad: 'Raf Konsolu', tip: 't', birlesim: 'T birleştirme (iki taraf)',
    kalinlik: 6, elektrot: 3.25, aci: 45, boy: 140, zorluk: 1.3, ikiTaraf: true,
    aciklama: 'Dikme plakaya iki taraftan köşe dikişi. Elektrot köşeyi ikiye böler.',
  },
  {
    id: 'kapi-mentese', ad: 'Atölye Kapı Menteşe Burcu', tip: 'mentese', birlesim: 'Silindir burç–lama köşe',
    kalinlik: 6, elektrot: 3.25, aci: 45, boy: 130, yaricap: 22, zorluk: 1.35,
    aciklama: 'Yatay çelik menteşe burcunu taşıyıcı lamaya 45° köşe dikişiyle bağla.',
  },
  {
    id: 'lama-ek', ad: 'Lama Ek Yeri', tip: 'bindirme', birlesim: 'Bindirme birleştirme',
    kalinlik: 5, elektrot: 3.25, aci: 45, boy: 160, zorluk: 1.15,
    aciklama: 'Üst lamanın kenarı alt lamaya köşe dikişiyle bağlanır.',
  },
  {
    id: 'boru-flansi', ad: 'Boru Flanşı', tip: 'boru', birlesim: 'Boru-plaka köşe dikişi',
    kalinlik: 6, elektrot: 3.25, aci: 45, yaricap: 42, yukseklik: 70, zorluk: 1.5,
    aciklama: 'Boru plakaya çepeçevre kaynatılır: önce ön yarım, sonra parça döner.',
  },
  {
    id: 'egzoz-ek', ad: 'Egzoz / Hat Borusu Eki', tip: 'boru-ek', birlesim: 'Boru–boru alın eki',
    kalinlik: 4, elektrot: 2.5, aci: 90, yaricap: 32, boy: 160, zorluk: 1.45,
    aciklama: 'V-blok üstünde iki çelik boru uç uca alın kaynatılır.',
  },
  {
    id: 'masa-iskelet', ad: 'Ağır Tezgah Kutu Profili', tip: 'profil', birlesim: 'Kalın kare profil–taban',
    kalinlik: 6, elektrot: 3.25, aci: 45, genislik: 75, yukseklik: 105, zorluk: 1.5,
    aciklama: 'Atölye tezgah ayağı: kalın cidarlı kare kutu profili sağlamca kaynat.',
  },
  {
    id: 'traktor-ceki', ad: 'Traktör Çeki Gözü Burcu', tip: 'mentese', birlesim: 'Ağır burç–braket',
    kalinlik: 8, elektrot: 4.0, aci: 45, boy: 145, yaricap: 28, zorluk: 1.75, zor: true,
    aciklama: 'Yüksek çekme yükü taşıyan kalın çelik burç. 4 mm elektrotla kesintisiz doldur.',
  },
  {
    id: 'ceki-kolu', ad: 'Römork Çeki Kolu', tip: 't', birlesim: 'T birleştirme (kalın)',
    kalinlik: 8, elektrot: 4.0, aci: 45, boy: 170, zorluk: 1.6, ikiTaraf: true,
    aciklama: 'Kalın parça, kalın elektrot, daha yüksek akım. Yük taşıyacak: test acımasız.',
  },
  {
    id: 'tezgah-kose', ad: 'Pres Gövde L-Köşesi', tip: 'kose', birlesim: 'Kalın L-köşe birleştirme',
    kalinlik: 8, elektrot: 4.0, aci: 45, boy: 170, zorluk: 1.8, zor: true,
    aciklama: 'Kalın L-köşe gövde plakaları. Açı 45° sabit kalmalı.',
  },
  {
    id: 'korkuluk', ad: 'Korkuluk Dikmesi', tip: 'boru', birlesim: 'Boru-plaka köşe dikişi',
    kalinlik: 4, elektrot: 2.5, aci: 45, yaricap: 26, yukseklik: 110, zorluk: 1.35,
    aciklama: 'İnce cidarlı boru: akımı fazla açarsan delersin.',
  },
  {
    id: 'merdiven', ad: 'Merdiven Basamağı', tip: 'bindirme', birlesim: 'Bindirme birleştirme',
    kalinlik: 4, elektrot: 2.5, aci: 45, boy: 150, zorluk: 1.1,
    aciklama: 'Basamak sacı taşıyıcı lamaya bindirilir. Uzun ve düzgün bir köşe dikişi ister.',
  },
  {
    id: 'makine-ayagi', ad: 'Makine Ayağı', tip: 't', birlesim: 'T birleştirme (tek taraf)',
    kalinlik: 6, elektrot: 3.25, aci: 45, boy: 120, zorluk: 1.2,
    aciklama: 'Ayak plakası gövdeye tek taraftan bağlanır. Kısa dikiş, hızına dikkat.',
  },
  {
    id: 'kapi-paneli', ad: 'Sac Kapı Paneli', tip: 'alin', birlesim: 'Alın birleştirme (uzun)',
    kalinlik: 3, elektrot: 2.5, aci: 90, boy: 200, zorluk: 1.15,
    aciklama: 'İki sac panel uç uca. Uzun dikişte ark boyunu sabit tutmak zorlaşır.',
  },
  {
    id: 'direk-tabani', ad: 'Direk Taban Plakası', tip: 'boru', birlesim: 'Boru-plaka köşe dikişi',
    kalinlik: 6, elektrot: 3.25, aci: 45, yaricap: 35, yukseklik: 100, zorluk: 1.45,
    aciklama: 'Direk borusu taban plakasına çepeçevre kaynatılır. Rüzgâr yükü taşıyacak.',
  },
  // ---- hard parts (appear after the first two parts)
  {
    id: 'vinc-plakasi', ad: 'Vinç Kanca Plakası', tip: 't', birlesim: 'T birleştirme (kalın, iki taraf)',
    kalinlik: 10, elektrot: 4.0, aci: 45, boy: 210, zorluk: 2.1, ikiTaraf: true, zor: true,
    aciklama: 'Yükü kaldıracak plaka. İki uzun köşe dikişi, dar hız aralığı. Test en sert hâliyle.',
  },
  {
    id: 'hava-tanki', ad: 'Hava Tankı Ayağı', tip: 'boru', birlesim: 'Boru-plaka köşe dikişi (büyük çap)',
    kalinlik: 8, elektrot: 4.0, aci: 45, yaricap: 55, yukseklik: 60, zorluk: 2.0, zor: true,
    aciklama: 'Büyük çaplı boru, uzun ve kıvrımlı dikiş. Kıvrımda hızını bozma.',
  },
  {
    id: 'ince-kutu', ad: 'İnce Sac Kutu', tip: 'alin', birlesim: 'Alın birleştirme (ince sac)',
    kalinlik: 2, elektrot: 2.5, aci: 90, boy: 220, zorluk: 1.9, zor: true,
    aciklama: '2 mm sac: yavaş kalırsan delersin, hızlı gidersen tutmaz. Uzun ve hassas bir dikiş.',
  },
  {
    id: 'sasi-takviye', ad: 'Kamyon Şasi Takviyesi', tip: 'bindirme', birlesim: 'Bindirme birleştirme (kalın)',
    kalinlik: 8, elektrot: 4.0, aci: 45, boy: 230, zorluk: 2.0, zor: true,
    aciklama: 'Şasiye bindirilen takviye lama. Yol boyunca titreşim yiyecek: boşluk affetmez.',
  },
];

// Random order every game (shuffled bags, no immediate repeats).
// Parts played at the start of the previous game are pushed to the back of the first bag.
export function partSequence(n = 30, recent = []) {
  const out = [];
  let bag = [], first = true;
  while (out.length < n) {
    if (!bag.length) {
      bag = shuffle(PARCALAR.slice());
      // bag is consumed with pop(): put recently seen parts at the front so they come last
      if (first) bag.sort((a, b) => (recent.includes(b.id) ? 1 : 0) - (recent.includes(a.id) ? 1 : 0));
      first = false;
    }
    const p = bag.pop();
    if (p.zor && out.length < 2) { bag.unshift(p); continue; } // warm up with normal parts first
    if (!out.length || p.id !== out[out.length - 1].id) out.push(p);
  }
  return out;
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Explanations shown after each part / at the end (verified wording, kept short).
export const KUSURLAR = {
  hizli: { ad: 'Çok hızlı', ders: '<b>Çok hızlı ilerleme</b> dar ve tepeli dikiş yapar, nüfuziyet azalır, yanma oluğu riski artar.' },
  yavas: { ad: 'Çok yavaş', ders: '<b>Çok yavaş ilerleme</b> fazla metal yığar, soğuk bindirme (birleşmeyen taşma) oluşur.' },
  uzunArk: { ad: 'Ark çok uzun', ders: '<b>Uzun ark</b> sıçrama, gözenek ve yanma oluğu yapar. Ark boyu ≈ elektrot çekirdek çapı olmalı.' },
  yapisma: { ad: 'Elektrot yapıştı', ders: '<b>Çok kısa ark</b> elektrodu parçaya yapıştırır. Elektrot eridikçe besleyip boyu sabit tut.' },
  sapma: { ad: 'Hattan kaydı', ders: '<b>Dikiş hattından kayınca</b> bir kenar yeterince erimez, birleşme zayıflar.' },
  bosluk: { ad: 'Dikişte boşluk', ders: '<b>Kesintili dikiş</b> en zayıf noktadır: kırılma testinde ilk orası açılır.' },
  dusukAkim: { ad: 'Akım düşük', ders: '<b>Düşük akım</b> yetersiz nüfuziyet yapar, elektrot yapışmaya eğilimli olur.' },
  yuksekAkim: { ad: 'Akım yüksek', ders: '<b>Yüksek akım</b> sıçrama ve yanma oluğu yapar, ince parçayı deler, elektrot kızarır.' },
  aci: { ad: 'Çalışma açısı yanlış', ders: '<b>Yanlış çalışma açısı</b> ergimeyi tek tarafa yığar. Köşe dikişinde 45°, düz alında 90°.' },
  isg: { ad: 'Maskesiz ark', ders: '<b>Maskesiz ark</b> gözü yakar (ark gözü/kaynakçı gözü). Ark yakmadan önce maske her zaman iner.' },
};
