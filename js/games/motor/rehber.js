// Otomotiv Teknolojisi (Elektromekanik) · Arıza Avı — Teknik Rehber
export const REHBER_HTML = `
  <p><b>Otomotiv Teknolojisi · Arıza Avı</b>, oto tamir atölyesinde gerçek ölçüm cihazları ve 3D el aletleriyle arıza teşhisi ve güvenli tamir simülasyonudur.</p>

  <h3>1. Temel Ölçüm Değerleri</h3>
  <table class="tablo rehber-tablo">
    <tr><th>Sistem</th><th>Normal Değer</th><th>Arıza Belirtisi</th></tr>
    <tr><td><b>12V Akü (motor dururken)</b></td><td>12,6 V</td><td>&lt; 11,8 V: akü boş/bitik, marş tık-tık atar</td></tr>
    <tr><td><b>Alternatör şarj (çalışırken)</b></td><td>13,8 – 14,5 V</td><td>&lt; 13,0 V: V-kayışı kaçırıyor veya alternatör arızalı</td></tr>
    <tr><td><b>Motor çalışma sıcaklığı</b></td><td>~90 °C</td><td>60 °C'de kalıyorsa termostat açık takılı (P0128)</td></tr>
    <tr><td><b>Fren balatası kalınlığı</b></td><td>&gt; 3 mm</td><td>&lt; 2 mm: metal sürtme sesi, acil değişim</td></tr>
    <tr><td><b>OBD-II kodları</b></td><td>Kod yok</td><td>P030x: x. silindir tekleme · P0101: MAF sensörü</td></tr>
  </table>

  <h3>2. İSG — Altın Güvenlik Kuralları (Bülent Kontrolleri)</h3>
  <ul class="ders-listesi">
    <li><b>Akü:</b> Sökerken daima <b>önce eksi (−) şase kutbu</b>, takarken <b>önce artı (+)</b> bağlanır.</li>
    <li><b>Hidrolik Lift:</b> Araç kalktıktan sonra <b>mekanik emniyet kilidi</b> takılmadan aracın altına girilmez ve teker sökülmez.</li>
    <li><b>Sıcak Motor & Soğutma:</b> 90 °C+ basınçlı soğutma kapağı <b>eldiven + gözlük</b> olmadan açılmaz.</li>
    <li><b>Dönen Parçalar & Elektrik:</b> V-kayışı, sigorta ve sensör işlerinden önce mutlaka <b>kontak kapatılır</b>.</li>
    <li><b>Sigorta:</b> Atan sigorta daima <b>aynı amper</b> değerinde yenisiyle değiştirilir; tel sarmak veya yüksek amper takmak tesisatı yakar.</li>
  </ul>

  <h3>3. Kontroller</h3>
  <ul class="ders-listesi">
    <li><b>PC:</b> <b>WASD</b> yürü (lift kalkınca aracın altına da yürüyebilirsin!), <b>Fare</b> bak, <b>1–7 / tekerlek</b> alet seç, <b>Tık / E</b> etkileş, <b>T</b> teşhis koy, <b>G</b> hedefe otomatik yürü.</li>
    <li><b>Mobil:</b> Sol joystick ile yürü, sağ taraftan sürükleyerek etrafına bak, parlayan parçalara dokun.</li>
  </ul>
`;
