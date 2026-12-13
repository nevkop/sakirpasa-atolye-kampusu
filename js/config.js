// Central registry. Adding a new department or game = add an entry here
// (+ a game module that exports `createGame(ctx)`), nothing else changes.

export const SCHOOL_NAME = 'Şakirpaşa Mesleki ve Teknik Anadolu Lisesi';
export const SITE_NAME = 'Şakirpaşa Atölye Kampüsü';

export const DEPARTMENTS = [
  {
    id: 'metal', ad: 'Metal Teknolojisi', kisa: 'Metal', renk: '#ff8a3d', ikon: '🔥',
    bina: { x: -16, z: 0, rot: 0.75 },
    oyunlar: [
      {
        id: 'kaynak', ad: 'Kaynak Atölyesi', ikon: '⚡', durum: 'aktif',
        aciklama: 'Her turda farklı bir parça: alın, T, bindirme, boru flanşı. Akımı seç, dikişi çek, kırılma testini geç.',
        sure: 180, maxPuan: 150000,
        yukle: () => import('./games/metal/game.js'),
        rehber: () => import('./games/metal/rehber.js'),
      },
    ],
  },
  {
    id: 'tesisat', ad: 'Tesisat Teknolojisi ve İklimlendirme', kisa: 'Tesisat', renk: '#4fd18b', ikon: '❄️',
    bina: { x: -7, z: -13, rot: 0.25 },
    oyunlar: [
      {
        id: 'servis', ad: 'Acil Servis', ikon: '🧰', durum: 'aktif',
        aciklama: 'Çağrılar arka arkaya gelir: kombi basıncı, petek havası, damlayan musluk, tıkalı sifon, sızdıran rakor, klima filtresi ve gaz kaçağı. İncele, teşhis koy, güvenli tamir et.',
        sure: 240, maxPuan: 100000,
        yukle: () => import('./games/tesisat/game.js'),
        rehber: () => import('./games/tesisat/rehber.js'),
      },
    ],
  },
  {
    id: 'motor', ad: 'Motorlu Araçlar Teknolojisi', kisa: 'Motor', renk: '#e04848', ikon: '🔧',
    bina: { x: 7, z: -13, rot: -0.25 },
    oyunlar: [
      { id: 'ariza-avi', ad: 'Arıza Avı', ikon: '🚗', durum: 'yakinda',
        aciklama: 'Araç gelir, belirti verir. Ölç, teşhis koy, doğru parçayı değiştir. Yanlış parça süre yer.' },
    ],
  },
  {
    id: 'plastik', ad: 'Plastik Teknolojisi', kisa: 'Plastik', renk: '#3fb6e8', ikon: '🧪',
    bina: { x: 16, z: 0, rot: -0.75 },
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
