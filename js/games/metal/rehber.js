// Kaynak Atölyesi guide (shown on its own page and inside the game).
import { ELEKTROT } from './parts.js';

const tr = n => String(n).replace('.', ',');

export const AKIM_TABLOSU_HTML = `
<table class="tablo rehber-tablo">
  <tr><th>Elektrot çapı</th><th>Akım aralığı</th><th>İyi başlangıç</th></tr>
  ${Object.entries(ELEKTROT).sort((a, b) => a[0] - b[0]).map(([d, e]) => `<tr><td>Ø${tr(Number(d).toFixed(d % 1 ? (String(d).split(".")[1].length) : 1))} mm</td><td>${e.aralik[0]}–${e.aralik[1]} A</td><td><b>≈ ${Math.round((e.aralik[0] + e.aralik[1]) / 2 / 5) * 5} A</b></td></tr>`).join('')}
</table>
<div class="not">Rutil (E6013 tipi) elektrot, üretici föyü değerleri. Marka ve tipe göre değişir: gerçek atölyede her zaman <b>elektrot kutusundaki</b> aralığa bak.</div>`;

export const REHBER_HTML = `
<p>Oyunda her parça için iki ayar sorulur, sonra dikişi sen çekersin. Doğru ayarı bulmak için ezber gerekmez, şu adımları izle:</p>

<h3>1. Akımı nasıl bulurum?</h3>
<ol class="ders-listesi">
  <li>Parça kartında <b>elektrot çapını</b> oku (ör. Ø3,25 mm).</li>
  <li>Aşağıdaki tablodan o çapın <b>akım aralığını</b> bul.</li>
  <li>Seçeneklerden <b>aralığın içinde kalanı</b> seç. Diğerleri ya çok düşük ya çok yüksektir.</li>
</ol>
${AKIM_TABLOSU_HTML}
<ul class="ders-listesi">
  <li><b>Akım düşükse:</b> ark tutuşmaz, elektrot yapışır, dikiş parçaya işlemez (yetersiz nüfuziyet).</li>
  <li><b>Akım yüksekse:</b> sıçrama artar, kenarda yanma oluğu açılır, ince sac delinir, elektrot kızarır.</li>
  <li>Aralığın ortası iyi bir başlangıçtır. Sonra arkın sesine ve dikişin görüntüsüne bakarak ince ayar yapılır.</li>
</ul>

<h3>2. Elektrot çapı neden o?</h3>
<p>Elektrot çapı, kaynak yapılan parçanın kalınlığını geçmemelidir. Kalın elektrot ince parçayı deler. Bu oyunda: 3–4 mm parça → Ø2,5, 5–6 mm → Ø3,25, 8 mm → Ø4,0.</p>

<h3>3. Çalışma açısı</h3>
<ul class="ders-listesi">
  <li><b>Köşe dikişi</b> (T birleştirme, bindirme, boru-plaka): elektrot iki parçanın arasındaki açıyı ikiye böler → <b>45°</b>.</li>
  <li><b>Düz alın birleştirme</b>: elektrot parçaya dik tutulur → <b>90°</b>.</li>
  <li>İlerleme (sürükleme) açısı 5–15° olur. Oyunda bunu senin yerine 10° tutuyoruz.</li>
</ul>

<h3>4. Dikişi çekerken</h3>
<ul class="ders-listesi">
  <li><b>Ark boyu ≈ elektrot çekirdek çapı.</b> Elektrot eridikçe kısalır, yani ark kendiliğinden uzar. Elektrodu sürekli biraz yaklaştırmalısın.</li>
  <li><b>Uzun ark:</b> sıçrama, gözenek, yanma oluğu. Çok uzarsa ark söner.</li>
  <li><b>Çok kısa ark:</b> elektrot parçaya yapışır.</li>
  <li><b>Hız:</b> çok hızlı gidersen dikiş dar ve tepeli olur, nüfuziyet azalır. Çok yavaş gidersen fazla metal yığılır, soğuk bindirme olur. İbreyi yeşilde tut.</li>
  <li><b>Hattan kayma:</b> bir kenar yeterince erimez, birleşme zayıflar. Boşluk bırakılan dikiş testte ilk oradan açılır.</li>
</ul>

<h3>5. Kontroller</h3>
<ul class="ders-listesi">
  <li><b>Bilgisayar:</b> yeşil BAŞLA noktasına tıkla, basılı tutup çizgi boyunca sürükle. Ark uzayınca <b>Boşluk</b> tuşu (ya da sağ tık) ile elektrodu yaklaştır. Maske: <b>M</b>.</li>
  <li><b>Telefon:</b> ekranın herhangi bir yerine parmağını bas ve tut. <b>Sağa</b> kaydırınca elektrot dikiş boyunca ilerler. <b>Aşağı</b> kaydırınca elektrot parçaya yaklaşır (ark kısalır), <b>yukarı</b> kaydırınca uzaklaşır. Elektrot eridiği için parmağını yavaşça sağ aşağı çapraz götürmen gerekir.</li>
</ul>

<h3>6. İSG: Maske</h3>
<p>Ark yakmadan önce maske her zaman iner. Maskesiz ark gözü yakar (kaynakçı gözü). Otomatik kararan maske ark yanınca kararır, o anda yalnızca ark ve kaynak banyosu görünür. Oyunda maskesiz ark yakarsan Bülent gelir ve o parçanın puanı yarıya iner.</p>

<h3>7. Cüruf temizliği</h3>
<p>Örtülü elektrodun örtüsü eriyip dikişin üstünde cüruf kabuğu oluşturur. Her dikişten sonra bu kabuk cüruf çekiciyle vurularak kırılır, sonra dikiş kontrol edilir. Oyunda dikişin üstüne tıklayarak ya da dokunarak vurursun. Cüruf temizlenmeden test yapılmaz ve bu sırada süre akar.</p>

<h3>8. Puan nasıl hesaplanır?</h3>
<p>Oyun 3 dakika sürer. Süre içinde olabildiğince çok parçayı sağlam kaynatmaya çalış.</p>
<ul class="ders-listesi">
  <li>Doğru akım <b>+100</b>, doğru açı <b>+100</b>.</li>
  <li>Her dikiş: <b>kalite (%) × 10 × parça zorluğu</b>.</li>
  <li>Parça kırılma testini geçerse <b>+300 × zorluk</b>, sonra toplam <b>kombo</b> ile çarpılır. Kalite %75 ve üstüyse kombo ×0,5 artar (en fazla ×3).</li>
  <li>Parça koparsa dikiş puanının yalnızca %30'u kalır ve kombo sıfırlanır. Testi geçmek için her dikişin kalitesi en az %60 olmalı ve dikişte boşluk kalmamalı.</li>
  <li>Maskesiz ark: o parçanın puanı <b>yarıya</b> iner.</li>
</ul>

<div class="not">Kaynaklar: Lincoln Electric rutil elektrot föyü (akım aralıkları); ESAB "stick electrode angle control" (açılar, ark boyu); Miller Electric ve The Fabricator (kusur nedenleri, elektrot çapı-kalınlık ilişkisi). Oyunda süreler hızlandırılmıştır.</div>
`;
