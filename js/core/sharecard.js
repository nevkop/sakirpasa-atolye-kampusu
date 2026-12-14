// Viral School Showcase — Generates a crisp downloadable/shareable PNG Certificate Card
// for Şakirpaşa Mesleki ve Teknik Anadolu Lisesi students (Instagram Story / WhatsApp ready!).
import { SCHOOL_NAME, SITE_NAME } from '../config.js';
import { fmt } from './ui.js';

export function buildDiplomaDataUrl({ nick, sinifLabel, dept, game, score, mode, ozet = [] }) {
  const W = 1080, H = 1350;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');

  // Deep premium workshop dark gradient
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0b111c');
  bg.addColorStop(0.52, '#131d2e');
  bg.addColorStop(1, '#090d16');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  // Department accent aura
  const accent = dept?.renk || '#f5b43c';
  const rad = g.createRadialGradient(W * 0.5, 310, 40, W * 0.5, 310, 520);
  rad.addColorStop(0, accent + '44');
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, W, H);

  // Subtle technical grid pattern
  g.strokeStyle = 'rgba(255,255,255,0.035)';
  g.lineWidth = 1;
  for (let x = 40; x < W; x += 60) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let y = 40; y < H; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }

  // Outer gold/accent certificate border frame
  g.strokeStyle = accent;
  g.lineWidth = 5;
  g.strokeRect(42, 42, W - 84, H - 84);
  g.strokeStyle = 'rgba(255,255,255,0.16)';
  g.lineWidth = 2;
  g.strokeRect(58, 58, W - 116, H - 116);

  // Top school header badge
  g.fillStyle = accent;
  g.font = '800 28px "Segoe UI", system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText(SCHOOL_NAME.toUpperCase(), W / 2, 132);

  g.fillStyle = '#dce6f4';
  g.font = '700 24px "Segoe UI", system-ui, sans-serif';
  g.fillText(SITE_NAME + ' · 3D SANAL ATÖLYE', W / 2, 174);

  // Divider
  g.strokeStyle = 'rgba(255,255,255,0.2)';
  g.beginPath(); g.moveTo(160, 210); g.lineTo(W - 160, 210); g.stroke();

  // Workshop Icon & Title
  g.font = '112px "Segoe UI Emoji", "Segoe UI", sans-serif';
  g.fillText(dept?.ikon || '🏆', W / 2, 345);

  g.fillStyle = '#ffffff';
  g.font = '900 54px "Segoe UI", system-ui, sans-serif';
  g.fillText(dept?.ad || 'Meslek Atölyesi', W / 2, 430);

  g.fillStyle = accent;
  g.font = '700 34px "Segoe UI", system-ui, sans-serif';
  g.fillText(`${game?.ad || 'Uygulama'}  •  ${mode === 'egitim' ? 'ATÖLYE ÖĞRENME MODU' : 'USTA YARIŞMASI'}`, W / 2, 484);

  // Student Name Plate
  g.fillStyle = 'rgba(255,255,255,0.06)';
  g.fillRect(120, 540, W - 240, 146);
  g.strokeStyle = 'rgba(255,255,255,0.16)';
  g.strokeRect(120, 540, W - 240, 146);

  g.fillStyle = '#9aa7b8';
  g.font = '600 24px "Segoe UI", system-ui, sans-serif';
  g.fillText('ATÖLYE BAŞARI BELGESİ', W / 2, 586);

  g.fillStyle = '#ffffff';
  g.font = '900 50px "Segoe UI", system-ui, sans-serif';
  g.fillText(nick || 'Usta Adayı', W / 2, 646);

  g.fillStyle = '#c8d4e4';
  g.font = '600 24px "Segoe UI", system-ui, sans-serif';
  g.fillText(sinifLabel || 'Şakirpaşa MTAL', W / 2, 678);

  // Score hero display
  g.fillStyle = '#f5b43c';
  g.font = '900 128px ui-monospace, Consolas, monospace';
  g.fillText(fmt(score || 0), W / 2, 835);
  g.fillStyle = '#9aa7b8';
  g.font = '700 24px "Segoe UI", system-ui, sans-serif';
  g.fillText('TOPLAM ATÖLYE PUANI', W / 2, 878);

  // 3 Summary Stat Boxes
  const top3 = (ozet || []).slice(0, 3);
  if (top3.length) {
    const bw = 264, gap = 24, totalW = top3.length * bw + (top3.length - 1) * gap;
    const x0 = (W - totalW) / 2;
    top3.forEach(([k, v], i) => {
      const bx = x0 + i * (bw + gap);
      g.fillStyle = 'rgba(255,255,255,0.06)';
      g.fillRect(bx, 926, bw, 132);
      g.strokeStyle = 'rgba(255,255,255,0.14)';
      g.strokeRect(bx, 926, bw, 132);
      g.fillStyle = '#ffffff';
      g.font = '800 44px ui-monospace, Consolas, monospace';
      g.fillText(String(v), bx + bw / 2, 994);
      g.fillStyle = '#9aa7b8';
      g.font = '600 22px "Segoe UI", system-ui, sans-serif';
      g.fillText(String(k), bx + bw / 2, 1036);
    });
  }

  // Footer school marketing callout
  g.fillStyle = accent + '22';
  g.fillRect(96, 1110, W - 192, 140);
  g.strokeStyle = accent + '66';
  g.strokeRect(96, 1110, W - 192, 140);

  g.fillStyle = '#ffffff';
  g.font = '800 30px "Segoe UI", system-ui, sans-serif';
  g.fillText('Geleceğin Mesleğini Uygulayarak Öğren!', W / 2, 1166);
  g.fillStyle = '#dce6f4';
  g.font = '600 24px "Segoe UI", system-ui, sans-serif';
  g.fillText('Metal · Tesisat · Motorlu Araçlar · Plastik Teknolojisi', W / 2, 1214);

  return cv.toDataURL('image/png');
}

export async function shareOrDownloadDiploma(opts) {
  const url = buildDiplomaDataUrl(opts);
  const fileName = `sakirpasa-mtal-${opts.game?.id || 'atolye'}-belge.png`;
  try {
    if (navigator.share && navigator.canShare) {
      const res = await fetch(url);
      const blob = await res.blob();
      const file = new File([blob], fileName, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `${SCHOOL_NAME} · ${opts.game?.ad || 'Atölye'}`,
          text: `${SCHOOL_NAME} 3D Atölye Kampüsünde ${opts.game?.ad} görevinde ${fmt(opts.score)} puan yaptım!`,
          files: [file],
        });
        return 'shared';
      }
    }
  } catch (e) {
    if (e?.name === 'AbortError') return 'cancelled';
  }
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return 'downloaded';
}
