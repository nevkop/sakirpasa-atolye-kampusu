// Badge catalogue. Games return `stats`; each badge checks them.
export const BADGES = [
  { id: 'ilk-ark', ad: 'İlk Ark', ikon: '⚡', aciklama: 'İlk kaynak oyununu bitir.', kontrol: (s, g) => g === 'kaynak' },
  { id: 'ilk-servis', ad: 'İlk Servis', ikon: '🧰', aciklama: 'İlk Acil Servis oyununu bitir.', kontrol: (s, g) => g === 'servis' },
  { id: 'sifir-hata', ad: 'Sıfır Hata', ikon: '🎯', aciklama: 'Bir oyunda en az 4 parça, hiçbiri kopmadan.', kontrol: s => s.parca >= 4 && s.kopan === 0 },
  { id: 'hiz-seytani', ad: 'Hız Şeytanı', ikon: '🏎️', aciklama: 'Tek oyunda 7 parça bitir.', kontrol: s => s.parca >= 7 },
  { id: 'bulent-olmadim', ad: 'Bülent Olmadım', ikon: '🦺', aciklama: 'Tek bir İSG ihlali olmadan en az 4 parça.', kontrol: s => s.parca >= 4 && s.isgIhlal === 0 },
  { id: 'usta-eli', ad: 'Usta Eli', ikon: '🏅', aciklama: 'Ortalama dikiş kalitesi %85 ve üstü (en az 4 parça).', kontrol: s => s.parca >= 4 && s.ortKalite >= 85 },
  { id: 'kombo-kral', ad: 'Kombo Kralı', ikon: '🔥', aciklama: '×3 kombo çarpanına ulaş.', kontrol: s => s.maxKombo >= 3 },
  { id: 'bilgili', ad: 'Ayar Ustası', ikon: '🧠', aciklama: 'Bir oyunda bütün ayar sorularını doğru cevapla (en az 4 parça).', kontrol: s => s.parca >= 4 && s.ayarYanlis === 0 },
];

export function earnedBadges(stats, game, already = []) {
  return BADGES.filter(b => !already.includes(b.id) && b.kontrol(stats, game)).map(b => b.id);
}
