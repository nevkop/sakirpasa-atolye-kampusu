// Acil Servis guide (shown on the department's guide page).
export const REHBER_HTML = `
<h2>🧰 Acil Servis rehberi</h2>
<p>Her çağrıda önce <b>incele</b>, sonra <b>teşhis</b> koy, sonra <b>doğru sırayla</b> tamir et. Süre 4 dakika.</p>

<h3>Kombi</h3>
<table class="tablo rehber-tablo">
  <tr><th>Belirti</th><th>Sebep</th><th>Ne yapılır?</th></tr>
  <tr><td>Ekranda düşük basınç, manometre 1 barın altında</td><td>Sistem suyu azalmış</td><td>Dolum musluğu yavaşça açılır, ibre <b>1–1,5 bar</b> (kombi soğukken) olunca kapatılır, kombi resetlenir.</td></tr>
  <tr><td>Alev yok, sıcak su gelmiyor</td><td>Gaz vanası kapalı kalmış</td><td>Sarı kollu vana açılır: kol <b>boruyla aynı yönde = açık</b>, boruya dik = kapalı.</td></tr>
  <tr><td>Kombinin altından damlıyor</td><td>Rakor contası bozulmuş</td><td>Önce <b>kombi altı vanaları</b> kapatılır. Düz oturmalı rakora <b>yeni conta</b> takılır (teflon dişli bağlantı içindir), sonra basınç tamamlanır.</td></tr>
</table>
<div class="not">Basınç 2,5 barı geçerse fazlası boşaltılır. Duvar tipi kombilerde emniyet ventili 3 barda su atar.</div>

<h3>Petek</h3>
<p>Peteğin <b>üstü soğuk, altı sıcaksa</b> içinde hava vardır. Pürjör hava anahtarıyla açılır: önce hava (fısss), sonra köpüklü su gelir. <b>Su gelince hemen kapatılır.</b> Hava alınınca basınç düşer: kombiye su basılır.</p>

<h3>Musluk ve sifon</h3>
<ul>
  <li>Damlatan batarya: önce <b>ara musluklar kapatılır</b>, kol çıkarılır, kartuş <b>sola</b> çevrilerek sökülür. Yenisi <b>aynı çapta</b> olmalı, <b>sağa</b> çevrilerek sıkılır.</li>
  <li>Tıkalı lavabo: sifonun altına önce <b>kova</b> konur, plastik somun elle gevşetilir, temizlenir, elle sıkılır.</li>
  <li>Kural: <b>sağa sıkar, sola gevşer.</b> Aşırı sıkılan conta ezilir, plastik somun çatlar.</li>
</ul>

<h3>Klima</h3>
<ul>
  <li>Az soğutma ve koku: <b>filtreler</b> tıkalıdır. Önce cihaz kapatılır, <b>fiş çekilir</b>. Filtreler kullanımda yaklaşık <b>iki haftada bir</b> yıkanır.</li>
  <li>Hiç soğutmama ve rakorda yağlanma: <b>gaz kaçağı</b>. Önce <b>eldiven + gözlük</b> (sıvı soğutucu akışkan donma yanığı yapar). Kaçak <b>köpükle</b> aranır: kabarcık çıkan rakor kaçaktır. Rakor sıkılır (havşalı rakora teflon sarılmaz).</li>
  <li>Gaz basmadan önce sistem <b>vakumlanır</b>: <b>500 mikronun altı</b>. Gaz, dış ünite <b>etiketindeki miktar kadar</b> terazi ile tartılarak basılır.</li>
</ul>

<h3>Puan</h3>
<ul>
  <li>Doğru teşhis +puan, yanlış teşhis <b>−6 sn</b>. Yanlış alet <b>−3 sn</b>, yanlış parça <b>−4 sn</b>.</li>
  <li>Her işin sonunda <b>müşteri memnuniyeti</b> hesaplanır; hızlı bitirirsen bonus alırsın.</li>
  <li>Üst üste temiz iş (%80 ve üstü, İSG ihlali yok) <b>kombo</b> yapar (en fazla ×3).</li>
  <li>İSG ihlali (vana kapatmadan açmak, fiş çekmeden kapak açmak, eldivensiz gazla çalışmak): <b>iş puanı yarıya iner.</b></li>
</ul>
<div class="not">Kaynaklar: Bosch Home Comfort ve Arçelik kombi rehberleri; LG, Samsung, Sharp klima kılavuzları; Haier, Carrier, Lennox montaj kılavuzları (vakum ve gaz şarjı).</div>
`;
