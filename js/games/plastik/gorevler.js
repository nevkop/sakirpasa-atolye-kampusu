// Plastik Teknolojisi: Seri Üretim — 6 Varied Industrial Scenarios (Kurulum · Kusur Avı · Renk/Purge Değişimi!).

export const POLIMERLER = [
  { id: 'PP', ad: 'PP (Polipropilen)', renk: 0x38c28a, hex: '#38c28a', sicaklik: '205–230°C', ozellik: 'Gıdaya uygun, esnek menteşe, hafif, kimyasal dirençli.' },
  { id: 'ABS', ad: 'ABS', renk: 0xe04a3f, hex: '#e04a3f', sicaklik: '225–245°C', ozellik: 'Yüksek darbe dayanımı, parlak yüzey, otomotiv parçaları.' },
  { id: 'HDPE', ad: 'HDPE (Yüksek Yoğ. PE)', renk: 0xf0b828, hex: '#f0b828', sicaklik: '195–215°C', ozellik: 'Çok yüksek şok/darbe emilimi, UV ve dış ortam dayanımı.' },
  { id: 'POM', ad: 'POM (Poliasetal)', renk: 0xdce4ee, hex: '#dce4ee', sicaklik: '190–208°C', ozellik: 'Düşük sürtünme, kendinden yağlamalı, hassas mühendislik dişlisi.' },
  { id: 'PC', ad: 'PC (Polikarbonat)', renk: 0x3da8f0, hex: '#3da8f0', sicaklik: '275–298°C', ozellik: 'Alev geciktirici (UL94 V-0), aşırı sağlam, elektrik panosu/vizör.' },
];

export const SIPARISLER = [
  {
    id: 'gida-kabi', senaryo: 'kurulum', ad: 'Gıda Saklama Kabı (Yeni Kurulum)',
    musteri: 'Gıda temasına %100 uygun, esnek kapaklı ve bulaşık makinesine dayanıklı 500 adet kap üretilecek.',
    polimer: 'PP', hedefSic: [210, 230], hedefBas: [75, 95], hedefSog: [10, 14],
    olcuMm: 45.00, tolMm: 0.15, par: 42, zorluk: 1.0,
    nasil: 'Polipropilen (PP) BPA içermez ve gıda temasında en güvenli polimerdir. Enjeksiyon sıcaklığı 210–230°C aralığında tutulursa akışkanlık mükemmel olur.',
  },
  {
    id: 'oto-klips', senaryo: 'kusur', ad: 'Otomotiv Klipsi (Kusur Avı: Çapaklanma)',
    musteri: 'Hattaki ABS klipslerin kenarlarından ince plastik çapaklar (Flash) taşıyor! Kusuru teşhis et ve PLC’yi düzelt.',
    polimer: 'ABS', hedefSic: [225, 245], hedefBas: [95, 115], hedefSog: [12, 16],
    baslangicPlc: { temp: 236, bar: 148, cool: 14 },
    kusurTip: 'capak', kusurAd: 'Çapaklanma (Flash)',
    kusurSecenek: [
      { t: 'Enjeksiyon basıncı aşırı yüksek (148 bar) — kalıp ayrımından malzeme taşıyor', dogru: true },
      { t: 'Soğutma süresi çok uzun tutulmuş' },
      { t: 'Silindir sıcaklığı çok düşük' },
    ],
    olcuMm: 32.00, tolMm: 0.12, par: 38, zorluk: 1.2,
    nasil: 'Enjeksiyon basıncı kalıbın kilitleme kuvvetini aşarsa eriyik kalıp ayrım çizgisinden dışarı sızar ve çapak (flash) oluşturur. Basıncı ideal aralığa düşürmek sorunu çözer.',
  },
  {
    id: 'medikal-govde', senaryo: 'purge', ad: 'Tıbbi Ölçüm Gövdesi (Renk Değişimi · Purge)',
    musteri: 'Makinede önceki partiden Siyah ABS kaldı! Şimdi tertemiz yeşil-şeffaf PP tıbbi gövdeye geçeceğiz — silindiri arındır!',
    polimer: 'PP', eskiPolimer: 'Siyah ABS', hedefSic: [208, 224], hedefBas: [80, 98], hedefSog: [9, 13],
    olcuMm: 18.20, tolMm: 0.10, par: 40, zorluk: 1.25,
    nasil: 'Farklı polimer veya renge geçerken silindir içindeki eski eriyik temizleme (purge) işlemiyle tamamen boşaltılmalıdır; aksi halde yeni ürünlerde siyah lekeler ve kırılganlık oluşur.',
  },
  {
    id: 'isg-baret', senaryo: 'kusur', ad: 'İSG Baret Kabuğu (Kusur Avı: Çarpılma)',
    musteri: 'Kalıptan çıkan HDPE baretler soğudukça yamulup şeklini kaybediyor (Warpage)! Sebebini bulup PLC’de düzelt.',
    polimer: 'HDPE', hedefSic: [195, 215], hedefBas: [85, 105], hedefSog: [14, 18],
    baslangicPlc: { temp: 205, bar: 94, cool: 5 },
    kusurTip: 'carpilma', kusurAd: 'Çarpılma (Warpage)',
    kusurSecenek: [
      { t: 'Soğutma süresi çok kısa (5 sn) — parça tam katılaşmadan kalıptan çıkıyor', dogru: true },
      { t: 'Enjeksiyon basıncı çok yüksek' },
      { t: 'Kalıba silikon sprey fazla sıkılmış' },
    ],
    olcuMm: 58.00, tolMm: 0.15, par: 40, zorluk: 1.25,
    nasil: 'Kalın etli HDPE parçalarda soğutma süresi kısa tutulursa iç çekirdek sıcak kalır ve kalıp dışına çıkınca çekme farkından dolayı çarpılma (warpage) meydana gelir.',
  },
  {
    id: 'pano-kutusu', senaryo: 'kusur', ad: 'Elektrik Pano Kutusu (Kusur Avı: Eksik Dolum)',
    musteri: 'Polikarbonat (PC) pano kutularının üst köşeleri tam dolmadan donuyor (Short Shot)! Nedeni ne?',
    polimer: 'PC', hedefSic: [275, 298], hedefBas: [115, 138], hedefSog: [13, 17],
    baslangicPlc: { temp: 220, bar: 76, cool: 15 },
    kusurTip: 'eksik', kusurAd: 'Eksik Dolum (Short Shot)',
    kusurSecenek: [
      { t: 'Silindir sıcaklığı (220°C) ve basınç (76 bar) PC için çok düşük — eriyik erken donuyor', dogru: true },
      { t: 'Soğutma süresi çok uzun' },
      { t: 'Kalıp kapısı kapalı unutulmuş' },
    ],
    olcuMm: 42.00, tolMm: 0.12, par: 44, zorluk: 1.35,
    nasil: 'Polikarbonat (PC) yüksek viskoziteli bir mühendislik plastiğidir. 275–298°C sıcaklık ve yeterli enjeksiyon basıncı verilmezse eriyik kalıbın uzak köşelerine ulaşamadan donar.',
  },
  {
    id: 'disli-cark', senaryo: 'kurulum', ad: 'Hassas Redüktör Dişlisi (Yeni Kurulum)',
    musteri: 'Yağsız çalışabilen, düşük sürtünmeli ve ±0.08 mm hassasiyetinde POM mühendislik dişli çarkı üretilecek.',
    polimer: 'POM', hedefSic: [190, 208], hedefBas: [105, 125], hedefSog: [11, 15],
    olcuMm: 28.50, tolMm: 0.08, par: 46, zorluk: 1.35,
    nasil: 'POM (Poliasetal) yarı-kristalin mühendislik polimeridir. 215°C üzerinde hızla bozunur; bu yüzden sıcaklık penceresi 190–208°C arasında hassas tutulmalıdır.',
  },
];

export function siparisSirasi() {
  // Ordered cleanly so the student experiences Kurulum -> Kusur Avı -> Renk/Purge right in their first 3 orders!
  return SIPARISLER.slice();
}
