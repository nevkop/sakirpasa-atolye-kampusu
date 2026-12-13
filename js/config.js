// Central registry. Adding a new department or game = add an entry here
// (+ a game module that exports `createGame(ctx)`), nothing else changes.

export const SCHOOL_NAME = 'Şakirpaşa Mesleki ve Teknik Anadolu Lisesi';
export const SITE_NAME = 'Şakirpaşa Atölye Kampüsü';

export const DEPARTMENTS = [
  {
    id: 'metal', ad: 'Metal Teknolojisi', kisa: 'Metal', renk: '#ff8a3d', ikon: '🔥',
    bina: { x: -13, z: -2, rot: 0.55 },
    oyunlar: [
      {
        id: 'kaynak', ad: 'Kaynak Atölyesi', ikon: '⚡', durum: 'aktif',
        aciklama: 'Her turda farklı bir parça: alın, T, bindirme, boru flanşı. Akımı seç, dikişi çek, kırılma testini geç.',
        sure: 90, maxPuan: 20000,
        yukle: () => import('./games/metal/game.js'),
      },
    ],
  },
  {
    id: 'tesisat', ad: 'Tesisat Teknolojisi ve İklimlendirme', kisa: 'Tesisat', renk: '#4fd18b', ikon: '❄️',
    bina: { x: -4.5, z: -9, rot: 0.18 },
    oyunlar: [
      { id: 'yaz-krizi', ad: 'Yaz Krizi', ikon: '🌡️', durum: 'yakinda',
        aciklama: 'Klima, buzdolabı, soğuk oda, sıhhi tesisat: ihbarlar arka arkaya gelir. Teşhis koy, doğru tamiri yap.' },
    ],
  },
  {
    id: 'motor', ad: 'Motorlu Araçlar Teknolojisi', kisa: 'Motor', renk: '#e04848', ikon: '🔧',
    bina: { x: 4.5, z: -9, rot: -0.18 },
    oyunlar: [
      { id: 'ariza-avi', ad: 'Arıza Avı', ikon: '🚗', durum: 'yakinda',
        aciklama: 'Araç gelir, belirti verir. Ölç, teşhis koy, doğru parçayı değiştir. Yanlış parça süre yer.' },
    ],
  },
  {
    id: 'plastik', ad: 'Plastik Teknolojisi', kisa: 'Plastik', renk: '#3fb6e8', ikon: '🧪',
    bina: { x: 13, z: -2, rot: -0.55 },
    oyunlar: [
      { id: 'seri-uretim', ad: 'Seri Üretim', ikon: '🏭', durum: 'yakinda',
        aciklama: 'Tek enjeksiyon makinesi, tarife göre farklı ürünler. Sıcaklığı, basıncı ve soğuma süresini ayarla.' },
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
