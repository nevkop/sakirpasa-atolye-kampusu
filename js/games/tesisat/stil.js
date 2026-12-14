// Acil Servis — House Flipper FPS HUD & Mobile Hybrid Controls CSS.
export const SERVIS_CSS = `
body.servis .hud { font-family: "Segoe UI", system-ui, -apple-system, sans-serif; font-weight: 600; letter-spacing: .1px; }
body.servis .hud .ust { top: max(10px, env(safe-area-inset-top)); left: 12px; right: 12px; align-items: flex-start; gap: 8px; }
body.servis .hud-kutu { background: rgba(12,16,22,.76); border: 1px solid rgba(255,255,255,.14); border-radius: 12px; box-shadow: 0 8px 24px rgba(0,0,0,.32); padding: 8px 14px; backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); }
body.servis .hud .sure { font: 700 22px/1 ui-monospace, "SF Mono", Consolas, monospace; min-width: 68px; padding: 9px 12px; color: #f4f7fb; }
body.servis .hud .sure.az { color: #ff6b5e; border-color: rgba(255,107,94,.45); }
body.servis .hud .parca-ad { font-size: 14px; font-weight: 700; max-width: 52vw; }
body.servis .hud .parca-ad small { font-size: 11px; font-weight: 500; color: #96a4b5; }
body.servis .hud .puan-k .p { font: 700 21px/1 ui-monospace, "SF Mono", Consolas, monospace; color: #f4f7fb; }
body.servis .hud .puan-k .kombo { font-size: 11px; color: #ffb84d; font-weight: 700; margin-top: 2px; }
body.servis .hud .cikis { margin: 0; position: absolute; left: 0; top: calc(100% + 6px); background: rgba(12,16,22,.7); border: 1px solid rgba(255,255,255,.16); border-radius: 9px; font-size: 12px; font-weight: 600; padding: 5px 10px; color: #dce2ea; cursor: pointer; backdrop-filter: blur(6px); }
body.servis .hud .cikis:hover { background: rgba(30,36,48,.9); }
body.servis .hud .ust > div:first-child { position: relative; }

/* House Flipper Crosshair + Look-At Prompt */
.hf-reticle { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); pointer-events: none; z-index: 32; display: flex; flex-direction: column; align-items: center; gap: 10px; opacity: 0; transition: opacity .15s; }
.hf-reticle.acik { opacity: 1; }
.hf-dot { width: 8px; height: 8px; border-radius: 50%; border: 2px solid rgba(255,255,255,.92); background: rgba(255,255,255,.25); box-shadow: 0 0 8px rgba(0,0,0,.75); transition: transform .14s, border-color .14s, background .14s; }
.hf-reticle.hedef .hf-dot { transform: scale(1.85); border-color: #ffca4b; background: rgba(255,202,75,.28); box-shadow: 0 0 14px rgba(255,202,75,.65); }
.hf-etiket { background: rgba(10,14,20,.82); border: 1px solid rgba(255,202,75,.55); border-radius: 10px; padding: 6px 12px; font: 600 13px/1.2 "Segoe UI", system-ui, sans-serif; color: #fff; white-space: nowrap; backdrop-filter: blur(8px); box-shadow: 0 6px 18px rgba(0,0,0,.4); opacity: 0; transform: translateY(4px); transition: opacity .14s, transform .14s; }
.hf-etiket b { color: #ffca4b; font-weight: 800; }
.hf-etiket .tus-k { display: inline-block; background: rgba(255,202,75,.2); border: 1px solid rgba(255,202,75,.6); border-radius: 5px; padding: 1px 6px; margin-right: 6px; font: 700 11px ui-monospace, Consolas, monospace; color: #ffda7a; }
.hf-reticle.hedef .hf-etiket { opacity: 1; transform: translateY(0); }

/* FPS Mode status / quick-walk pill (top-right under score so bottom-right 3D hand stays unobstructed) */
.fps-bar { position: absolute; right: 12px; top: calc(max(10px, env(safe-area-inset-top)) + 70px); display: flex; flex-direction: column; align-items: flex-end; gap: 6px; pointer-events: auto; }
.fps-btn { background: rgba(12,16,22,.78); color: #eef3f8; border: 1px solid rgba(255,255,255,.18); border-radius: 10px; padding: 7px 12px; font: 600 12px "Segoe UI", system-ui, sans-serif; cursor: pointer; backdrop-filter: blur(8px); display: flex; align-items: center; gap: 6px; transition: background .15s, border-color .15s; }
.fps-btn:hover { background: rgba(30,38,52,.9); border-color: rgba(255,202,75,.5); }
.fps-btn b { color: #ffca4b; }
.fps-ipucu { position: absolute; left: 12px; top: calc(max(10px, env(safe-area-inset-top)) + 86px); background: rgba(12,16,22,.68); border: 1px solid rgba(255,255,255,.12); border-radius: 9px; padding: 6px 10px; font: 500 11px/1.45 "Segoe UI", system-ui, sans-serif; color: #b8c4d4; backdrop-filter: blur(8px); pointer-events: none; max-width: 235px; }
.fps-ipucu kbd { background: rgba(255,255,255,.12); color: #fff; border-radius: 4px; padding: 1px 5px; font: 700 10px ui-monospace, Consolas, monospace; }

/* Mobile virtual thumbstick (shown on touch devices in free-walk mode) */
.joy-alan { position: fixed; left: 18px; bottom: calc(max(12px, env(safe-area-inset-bottom)) + 92px); width: 112px; height: 112px; border-radius: 50%; background: rgba(12,16,22,.42); border: 2px solid rgba(255,255,255,.22); backdrop-filter: blur(4px); pointer-events: auto; touch-action: none; display: none; z-index: 33; }
body.dokunmatik .joy-alan.aktif { display: block; }
.joy-top { position: absolute; left: 50%; top: 50%; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; background: rgba(255,202,75,.85); box-shadow: 0 4px 12px rgba(0,0,0,.45); pointer-events: none; }

body.servis .ipucu-serit { position: absolute; left: 50%; top: calc(max(10px, env(safe-area-inset-top)) + 58px); transform: translateX(-50%); background: rgba(10,14,20,.74); border: 1px solid rgba(255,255,255,.12); border-radius: 10px; padding: 7px 14px; font-size: 13.5px; font-weight: 500; color: #eef3f8; max-width: min(580px, 90vw); text-align: center; backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }
body.servis .ipucu-serit b { color: #ffca4b; font-weight: 700; }
body.servis .mesaj-orta { top: 34%; }
.servis-banner { display: inline-block; padding: 11px 22px; border-radius: 12px; background: rgba(10,14,20,.85); color: #fff; font: 800 20px/1.1 "Segoe UI", system-ui, sans-serif; letter-spacing: 1.8px; text-transform: uppercase; border-left: 4px solid #8fa0b5; animation: servisGir .25s ease-out; white-space: nowrap; backdrop-filter: blur(10px); }
.servis-banner.iyi { border-color: #46c37b; } .servis-banner.kotu { border-color: #ff5d52; } .servis-banner.sari { border-color: #ffb547; }
.servis-banner-alt { margin-top: 6px; color: #e6eaef; font: 500 14px/1.35 "Segoe UI", system-ui, sans-serif; background: rgba(10,14,20,.72); border-radius: 9px; padding: 6px 12px; max-width: 86vw; display: inline-block; }
.servis-banner-alt b { color: #ffca4b; }
@keyframes servisGir { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }

/* Inspection diagnostic bubble sits cleanly in natural mid-lower reading zone (never cramped at top!) */
body.servis .bilgi-balon { position: absolute; left: 50%; bottom: calc(max(10px, env(safe-area-inset-bottom)) + 198px); top: auto; transform: translateX(-50%); background: rgba(14,18,26,.92); color: #f2f6fb; border: 1px solid rgba(90,175,255,.45); border-left: 4px solid #3d9eff; border-radius: 11px; padding: 10px 16px; font-size: 14.5px; font-weight: 500; box-shadow: 0 12px 30px rgba(0,0,0,.45); max-width: min(500px, 90vw); text-align: center; backdrop-filter: blur(12px); animation: servisGir .2s ease-out; z-index: 35; }
body.servis .bilgi-balon b { color: #ffca4b; }

body.servis .incele-cipler { position: absolute; left: 50%; transform: translateX(-50%); bottom: calc(max(10px, env(safe-area-inset-bottom)) + 132px); display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; width: min(560px, 94vw); pointer-events: auto; }
body.servis .incele-cipler .cip { background: rgba(12,16,22,.82); color: #eef3f8; border: 1px solid rgba(255,255,255,.18); border-radius: 9px; padding: 8px 12px; font: 600 13px "Segoe UI", system-ui, sans-serif; cursor: pointer; backdrop-filter: blur(8px); }
body.servis .incele-cipler .cip.bakildi { border-color: #46c37b; color: #b8f0cf; background: rgba(22,52,36,.85); }
body.servis .teshis-btn { position: absolute; left: 50%; transform: translateX(-50%); bottom: calc(max(10px, env(safe-area-inset-bottom)) + 84px); pointer-events: auto; font: 700 15px "Segoe UI", system-ui, sans-serif; padding: 10px 24px; border-radius: 10px; border: 0; background: linear-gradient(135deg, #f5b43c, #e59324); color: #171208; box-shadow: 0 6px 20px rgba(245,180,60,.35); cursor: pointer; }

body.servis .alet-kemeri { position: absolute; left: 50%; transform: translateX(-50%); bottom: max(10px, env(safe-area-inset-bottom)); display: flex; gap: 5px; pointer-events: auto; background: rgba(12,16,22,.82); border: 1px solid rgba(255,255,255,.14); border-radius: 14px; padding: 6px; width: min(590px, 96vw); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); box-shadow: 0 10px 28px rgba(0,0,0,.4); }
body.servis .alet-kemeri.vurgu { border-color: #ffb547; box-shadow: 0 0 0 2px rgba(255,181,71,.4), 0 10px 28px rgba(0,0,0,.45); }
body.servis .alet-kemeri .alet { position: relative; flex: 1 1 0; min-width: 0; width: auto; padding: 6px 2px 5px; border-radius: 9px; border: 1px solid transparent; background: rgba(255,255,255,.03); color: #d9dfe7; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 3px; transition: background .12s, border-color .12s; }
body.servis .alet-kemeri .alet:hover { background: rgba(255,255,255,.08); }
body.servis .alet-kemeri .alet .no { position: absolute; top: 3px; left: 5px; font: 700 9px ui-monospace, Consolas, monospace; color: rgba(255,255,255,.42); }
body.servis .alet-kemeri .alet svg { width: 25px; height: 25px; }
body.servis .alet-kemeri .alet .ad { font: 600 10px/1.1 "Segoe UI", system-ui, sans-serif; text-align: center; color: #aeb8c4; }
body.servis .alet-kemeri .alet.secili { background: rgba(255,188,68,.18); border-color: #ffbc44; color: #ffd173; }
body.servis .alet-kemeri .alet.secili .ad, body.servis .alet-kemeri .alet.secili .no { color: #ffd173; }

body.servis .servis-olcer { position: absolute; left: 50%; transform: translateX(-50%); bottom: calc(max(10px, env(safe-area-inset-bottom)) + 86px); width: min(390px, 92vw); background: rgba(10,14,20,.90); border: 1px solid rgba(255,255,255,.22); border-radius: 13px; padding: 10px 14px 12px; backdrop-filter: blur(12px); box-shadow: 0 12px 30px rgba(0,0,0,.5); z-index: 34; }
body.servis .servis-olcer .baslik { font-size: 13px; color: #c4cedb; font-weight: 600; display: flex; justify-content: space-between; align-items: center; }
body.servis .servis-olcer .baslik b { color: #ffffff; font: 800 17px ui-monospace, Consolas, monospace; background: rgba(255,255,255,.08); padding: 2px 8px; border-radius: 7px; }
body.servis .servis-olcer .serit { height: 14px; border: 1px solid rgba(0,0,0,.45); border-radius: 7px; margin-top: 8px; }
body.servis .servis-olcer .ibre { top: -5px; width: 5px; height: 24px; margin-left: -2.5px; border: 0; background: #fff; border-radius: 3px; box-shadow: 0 0 0 2px rgba(0,0,0,.75), 0 0 10px rgba(255,255,255,.8); }

body.servis .ayar-kart .kart { background: rgba(14,18,26,.94); border: 1px solid rgba(255,255,255,.14); border-radius: 16px; box-shadow: 0 18px 46px rgba(0,0,0,.55); color: #eef3f8; font-family: "Segoe UI", system-ui, sans-serif; backdrop-filter: blur(16px); }
body.servis .ayar-kart.alt { bottom: max(10px, env(safe-area-inset-bottom)); top: auto; transform: translateX(-50%); }
body.servis .ayar-kart h2 { font-size: 20px; font-weight: 700; margin: 2px 0 8px; }
body.servis .ayar-kart .alt-baslik { font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; color: #ffb547; font-weight: 700; }
body.servis .ayar-kart p { font-weight: 400; color: #d5dbe3; }
body.servis .ayar-kart .secenek { background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.15); box-shadow: none; border-radius: 10px; font: 600 15px "Segoe UI", system-ui, sans-serif; color: #eef3f8; text-align: left; padding: 12px 14px; }
body.servis .ayar-kart .secenek:hover:not(:disabled) { background: rgba(255,255,255,.12); border-color: rgba(255,202,75,.5); }
body.servis .ayar-kart .secenek.dogru { background: rgba(70,195,123,.26); border-color: #46c37b; }
body.servis .ayar-kart .secenek.yanlis { background: rgba(255,93,82,.18); border-color: #ff5d52; opacity: .7; }
body.servis .ayar-kart .ders-listesi li { font-weight: 400; color: #d5dbe3; }
body.servis .ayar-kart .ders-listesi b { color: #fff; }
body.servis .ayar-kart .btn { border-radius: 11px; box-shadow: none; border: 0; }
body.servis .cagri-kart .musteri { font-size: 16px; font-style: italic; color: #eef3f8; }

body.servis .rapor { top: calc(max(10px, env(safe-area-inset-top)) + 104px); right: 12px; width: min(260px, 64vw); }
body.servis .rapor .hud-kutu { font-weight: 500; }
body.servis .rapor h4 { font-size: 14px; }
body.servis .rapor .kalite { font: 700 26px ui-monospace, Consolas, monospace; }
body.servis .rapor .kusur { font-size: 12px; font-weight: 500; color: #d5dbe3; }

/* Action prompt pill moved cleanly to top-center below hint so it NEVER covers the bottom green gauge bar! */
body.servis .eylem { position: absolute; left: 50%; transform: translateX(-50%); top: calc(max(10px, env(safe-area-inset-top)) + 112px); bottom: auto; display: flex; align-items: center; gap: 10px; background: rgba(12,16,22,.88); border: 1px solid rgba(127,211,255,.35); border-radius: 999px; padding: 5px 18px 5px 5px; color: #fff; pointer-events: none; animation: servisGir .2s ease-out; white-space: nowrap; backdrop-filter: blur(10px); box-shadow: 0 10px 26px rgba(0,0,0,.45); z-index: 33; }
body.servis .eylem .ikon { width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; background: rgba(255,255,255,.07); overflow: hidden; }
body.servis .eylem svg { width: 44px; height: 44px; transform: rotate(-90deg); }
body.servis .eylem .iz { fill: none; stroke: rgba(255,255,255,.22); stroke-width: 4; }
body.servis .eylem .dolu { fill: none; stroke: #7fd3ff; stroke-width: 4; stroke-linecap: round; }
body.servis .eylem b { display: block; font: 700 15px/1.15 "Segoe UI", system-ui, sans-serif; }
body.servis .eylem small { display: block; font: 500 12px/1.2 "Segoe UI", system-ui, sans-serif; color: #aeb8c4; }
body.servis .eylem .ok { font: 800 19px/1 "Segoe UI", system-ui, sans-serif; color: #7fd3ff; letter-spacing: -3px; display: inline-block; }
body.servis .eylem .ses-ok { font-size: 20px; line-height: 1; display: inline-block; animation: sesNabiz .9s ease-in-out infinite alternate; }
@keyframes sesNabiz { from { transform: scale(.88); opacity: .7; } to { transform: scale(1.16); opacity: 1; } }
body.servis .eylem.sag .ok { animation: kaySag 1.1s ease-in-out infinite; }
body.servis .eylem.sol .ok { animation: kaySol 1.1s ease-in-out infinite; }
body.servis .eylem.ov .ok { animation: kayOv .7s ease-in-out infinite alternate; }
@keyframes kaySag { 0% { transform: translateX(-7px); opacity: .2; } 60% { opacity: 1; } 100% { transform: translateX(7px); opacity: 0; } }
@keyframes kaySol { 0% { transform: translateX(7px); opacity: .2; } 60% { opacity: 1; } 100% { transform: translateX(-7px); opacity: 0; } }
@keyframes kayOv { from { transform: translateX(-6px); } to { transform: translateX(6px); } }

body.servis .geri-btn { position: absolute; left: 12px; bottom: calc(max(10px, env(safe-area-inset-bottom)) + 168px); pointer-events: auto; background: rgba(12,16,22,.84); color: #eef3f8; border: 1px solid rgba(255,255,255,.22); border-radius: 10px; padding: 9px 14px; font: 600 13.5px "Segoe UI", system-ui, sans-serif; cursor: pointer; backdrop-filter: blur(8px); z-index: 35; }
.gozluk-cerceve { position: fixed; inset: 0; z-index: 25; pointer-events: none; opacity: 0; transition: opacity .3s; background:
  radial-gradient(ellipse 46% 40% at 28% 50%, transparent 82%, rgba(20,24,30,.52) 92%, rgba(20,24,30,.82) 100%),
  radial-gradient(ellipse 46% 40% at 72% 50%, transparent 82%, rgba(20,24,30,.52) 92%, rgba(20,24,30,.82) 100%); }
.gozluk-cerceve.acik { opacity: .52; }

@media (max-width: 720px) {
  .fps-ipucu { display: none; }
  .fps-bar { top: auto; bottom: calc(max(10px, env(safe-area-inset-bottom)) + 84px); right: 10px; }
  .fps-btn { padding: 6px 10px; font-size: 11.5px; }
  body.servis .hud .parca-ad { font-size: 12px; }
  body.servis .hud .sure { font-size: 18px; min-width: 54px; }
  body.servis .hud .puan-k .p { font-size: 16px; }
  body.servis .alet-kemeri .alet svg { width: 22px; height: 22px; }
  body.servis .alet-kemeri .alet .ad { font-size: 8.5px; }
  body.servis .alet-kemeri .alet .no { display: none; }
  body.servis .ipucu-serit { top: calc(max(8px, env(safe-area-inset-top)) + 52px); font-size: 12px; line-height: 1.28; padding: 5px 10px; max-width: 94vw; }
  body.servis .eylem { top: calc(max(8px, env(safe-area-inset-top)) + 132px); padding: 4px 14px 4px 4px; }
  body.servis .eylem .ikon { width: 38px; height: 38px; }
  body.servis .eylem b { font-size: 13.5px; }
  body.servis .eylem small { font-size: 11px; }
  body.servis .servis-olcer { bottom: calc(max(8px, env(safe-area-inset-bottom)) + 82px); padding: 8px 11px 10px; }
  body.servis .bilgi-balon { bottom: calc(max(8px, env(safe-area-inset-bottom)) + 204px); font-size: 13px; padding: 8px 12px; }
  body.servis .geri-btn { bottom: calc(max(8px, env(safe-area-inset-bottom)) + 166px); padding: 7px 12px; font-size: 12.5px; }
  body.servis .bulent { top: calc(max(8px, env(safe-area-inset-top)) + 142px); bottom: auto; left: 50%; transform: translateX(-50%); width: 92vw; max-width: 92vw; z-index: 45; gap: 10px; align-items: center; }
  body.servis .bulent svg { width: 54px; height: 54px; flex: 0 0 auto; }
  body.servis .bulent .balon { max-width: none; flex: 1; padding: 9px 12px; font-size: 13px; line-height: 1.3; }
}
`;

const S = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const IKONLAR = {
  kkd: S('<path d="M3 10h18v4a3 3 0 0 1-3 3h-2.5l-1.5-2h-4l-1.5 2H6a3 3 0 0 1-3-3z"/><path d="M3 11 1.5 9.5M21 11l1.5-1.5"/>'),
  anahtar: S('<path d="M14.5 5.5a4 4 0 0 0-5.3 5.2L3 17l2 2 6.3-6.2a4 4 0 0 0 5.2-5.3l-2.4 2.4-2-.5-.5-2z"/>'),
  'hava-anahtari': S('<circle cx="7" cy="12" r="3.5"/><path d="M10.5 12H21M17 12v3M20 12v2"/>'),
  kova: S('<path d="M4 8h16l-1.8 11a2 2 0 0 1-2 1.7H7.8a2 2 0 0 1-2-1.7z"/><path d="M6 8a6 6 0 0 1 12 0"/>'),
  kopuk: S('<rect x="7" y="8" width="8" height="13" rx="2"/><path d="M9 8V5h4v3M13 5h3"/><circle cx="19" cy="4" r=".8"/><circle cx="20.5" cy="7" r=".8"/>'),
  vakum: S('<circle cx="12" cy="13" r="7"/><path d="M12 13l3.5-3"/><path d="M9 4h6"/>'),
  tup: S('<rect x="8" y="5" width="8" height="12" rx="3"/><path d="M10 5V3h4v2"/><path d="M4 20h16M7 17v3M17 17v3"/>'),
};
