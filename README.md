# Şakirpaşa Atölye Kampüsü

**Şakirpaşa Mesleki ve Teknik Anadolu Lisesi** öğrencileri için zamana karşı atölye oyunları, haftalık skor tablosu ve Alan Savaşı.

Three.js ile yazılmış statik bir sitedir. Derleme adımı yoktur, GitHub Pages'ten doğrudan yayınlanır.

## Oyunlar

| Alan | Oyun | Durum |
|---|---|---|
| Metal Teknolojisi | ⚡ Kaynak Atölyesi: 6 farklı parça, akım/açı ayarı, ark boyu, maske (İSG), kırılma testi | Oynanabilir |
| Tesisat Teknolojisi ve İklimlendirme | 🧰 Acil Servis (kombi, petek, musluk, sifon, rakor, klima) | Aktif |
| Motorlu Araçlar Teknolojisi | 🚗 Arıza Avı | Yakında |
| Plastik Teknolojisi | 🏭 Seri Üretim | Yakında |

## Yerelde çalıştırma

Herhangi bir statik sunucu yeter, örneğin:

```
npx serve .
```

## Yapı

```
index.html            uygulama kabuğu
css/style.css         arayüz
vendor/               three.js r170 (MIT)
js/config.js          alan ve oyun kayıt defteri  ← yeni alan/oyun buraya eklenir
js/main.js            ekranlar: giriş, kampüs, skor tablosu, profil, sonuç
js/hub/campus.js      3D kampüs
js/core/              profil, küfür filtresi, skor adaptörü, rozetler, ses, toon yardımcıları
js/games/metal/       Kaynak Atölyesi (parts.js = parça verisi + kaynaklar)
docs/supabase.sql     çevrimiçi skor tablosu şeması
```

**Yeni oyun eklemek:** `js/games/<alan>/game.js` içinde `createGame({ renderer, profile, config, onExit, onFinish })` yaz, `js/config.js` içindeki ilgili alana bir satır ekle.

**Yeni kaynak parçası eklemek:** `js/games/metal/parts.js` içindeki `PARCALAR` listesine bir kayıt ekle.

## Skorlar ve veritabanı

Şu an skorlar yalnızca oynanan cihazda tutulur. Supabase bağlanınca:

1. Supabase'de yeni proje aç, SQL Editor'de `docs/supabase.sql` dosyasını çalıştır.
2. `js/core/backend-config.js` içine proje URL'sini ve **anon** anahtarını yaz (service_role anahtarı asla).

Sitede yalnızca takma ad, alan ve sınıf tutulur. Gerçek ad, okul numarası ya da telefon istenmez (KVKK, öğrenciler reşit değil). Takma adlar küfür filtresinden geçer.

## Teknik doğruluk

Oyundaki teknik değerler kaynaklıdır; ayrıntı `js/games/metal/parts.js` başındaki notta:
akım aralıkları (Lincoln Electric rutil elektrot verileri), çalışma ve ilerleme açıları, ark boyu (ESAB), kusur nedenleri (Miller, The Fabricator).
Oyunda süreler hızlandırılmıştır. Yayından önce alan öğretmenlerinin kontrol etmesi önerilir.
