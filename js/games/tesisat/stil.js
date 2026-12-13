// Acil Servis UI styles. Injected by the game itself, so a stale cached style.css can never break the layout.
export const SERVIS_CSS = `
body.servis .hud { font-family: "Segoe UI", system-ui, -apple-system, sans-serif; font-weight: 600; letter-spacing: .1px; }
body.servis .hud .ust { top: max(8px, env(safe-area-inset-top)); left: 8px; right: 8px; align-items: center; gap: 6px; }
body.servis .hud-kutu { background: rgba(14,17,22,.72); border: 1px solid rgba(255,255,255,.14); border-radius: 10px; box-shadow: none; padding: 6px 10px; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
body.servis .hud .sure { font: 700 22px/1 ui-monospace, "SF Mono", Consolas, monospace; min-width: 64px; padding: 8px 10px; }
body.servis .hud .sure.az { color: #ff6b5e; animation: none; }
body.servis .hud .parca-ad { font-size: 14px; font-weight: 700; max-width: 52vw; }
body.servis .hud .parca-ad small { font-size: 11px; font-weight: 500; color: #9aa6b5; }
body.servis .hud .puan-k .p { font: 700 20px/1 ui-monospace, "SF Mono", Consolas, monospace; color: #f2f4f7; }
body.servis .hud .puan-k .kombo { font-size: 11px; color: #ffb547; font-weight: 700; }
body.servis .hud .cikis { margin: 0 0 0 0; position: absolute; left: 0; top: calc(100% + 6px); background: rgba(14,17,22,.6); border: 1px solid rgba(255,255,255,.14); border-radius: 8px; font-size: 12px; font-weight: 600; padding: 4px 8px; color: #d8dee6; }
body.servis .hud .ust > div:first-child { position: relative; }
body.servis .ipucu-serit { position: absolute; left: 50%; top: calc(max(8px, env(safe-area-inset-top)) + 54px); transform: translateX(-50%); background: rgba(10,12,16,.66); border: 0; border-radius: 8px; padding: 7px 12px; font-size: 14px; font-weight: 500; color: #eef1f5; max-width: min(560px, 90vw); text-align: center; backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); }
body.servis .ipucu-serit b { color: #ffc65c; font-weight: 700; }
body.servis .mesaj-orta { top: 34%; }
.servis-banner { display: inline-block; padding: 10px 18px; border-radius: 10px; background: rgba(10,12,16,.78); color: #fff; font: 700 20px/1.1 "Segoe UI", system-ui, sans-serif; letter-spacing: 2px; text-transform: uppercase; border-left: 4px solid #8fa0b5; animation: servisGir .25s ease-out; white-space: nowrap; }
.servis-banner.iyi { border-color: #46c37b; } .servis-banner.kotu { border-color: #ff5d52; } .servis-banner.sari { border-color: #ffb547; }
.servis-banner-alt { margin-top: 6px; color: #e6eaef; font: 500 14px/1.35 "Segoe UI", system-ui, sans-serif; background: rgba(10,12,16,.6); border-radius: 8px; padding: 6px 10px; max-width: 86vw; display: inline-block; }
.servis-banner-alt b { color: #ffc65c; }
@keyframes servisGir { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
body.servis .bilgi-balon { position: absolute; left: 50%; top: calc(max(8px, env(safe-area-inset-top)) + 100px); transform: translateX(-50%); background: rgba(245,246,242,.96); color: #15181d; border: 0; border-left: 4px solid #3d7bd9; border-radius: 8px; padding: 8px 12px; font-size: 14px; font-weight: 500; box-shadow: 0 6px 18px rgba(0,0,0,.25); max-width: 88vw; text-align: left; animation: servisGir .2s ease-out; }
body.servis .bilgi-balon b { color: #0f3f8c; }
body.servis .incele-cipler { position: absolute; left: 50%; transform: translateX(-50%); bottom: calc(max(8px, env(safe-area-inset-bottom)) + 128px); display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; width: min(560px, 94vw); pointer-events: auto; }
body.servis .incele-cipler .cip { background: rgba(14,17,22,.78); color: #eef1f5; border: 1px solid rgba(255,255,255,.18); border-radius: 8px; padding: 8px 11px; font: 600 13px "Segoe UI", system-ui, sans-serif; cursor: pointer; }
body.servis .incele-cipler .cip.bakildi { border-color: #46c37b; color: #b8f0cf; }
body.servis .teshis-btn { position: absolute; left: 50%; transform: translateX(-50%); bottom: calc(max(8px, env(safe-area-inset-bottom)) + 80px); pointer-events: auto; font: 700 15px "Segoe UI", system-ui, sans-serif; padding: 10px 22px; border-radius: 10px; border: 0; background: #f2a93b; color: #1a1408; box-shadow: 0 4px 14px rgba(0,0,0,.3); cursor: pointer; }
body.servis .alet-kemeri { position: absolute; left: 50%; transform: translateX(-50%); bottom: max(8px, env(safe-area-inset-bottom)); display: flex; gap: 4px; pointer-events: auto; background: rgba(14,17,22,.78); border: 1px solid rgba(255,255,255,.12); border-radius: 12px; padding: 5px; width: min(560px, 96vw); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
body.servis .alet-kemeri.vurgu { border-color: #ffb547; box-shadow: 0 0 0 2px rgba(255,181,71,.35); animation: none; }
body.servis .alet-kemeri .alet { flex: 1 1 0; min-width: 0; width: auto; padding: 6px 2px 5px; border-radius: 8px; border: 1px solid transparent; background: transparent; color: #d9dfe7; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 3px; transform: none; }
body.servis .alet-kemeri .alet svg { width: 26px; height: 26px; }
body.servis .alet-kemeri .alet .ad { font: 600 10px/1.1 "Segoe UI", system-ui, sans-serif; text-align: center; color: #aeb8c4; }
body.servis .alet-kemeri .alet.secili { background: rgba(255,181,71,.16); border-color: #ffb547; color: #ffc65c; }
body.servis .alet-kemeri .alet.secili .ad { color: #ffc65c; }
body.servis .servis-olcer { position: absolute; left: 50%; transform: translateX(-50%); bottom: calc(max(8px, env(safe-area-inset-bottom)) + 78px); width: min(360px, 90vw); background: rgba(14,17,22,.78); border: 1px solid rgba(255,255,255,.14); border-radius: 10px; padding: 7px 10px 9px; }
body.servis .servis-olcer .baslik { font-size: 12px; color: #aeb8c4; font-weight: 600; }
body.servis .servis-olcer .baslik b { color: #fff; font-family: ui-monospace, Consolas, monospace; }
body.servis .servis-olcer .serit { height: 10px; border: 0; border-radius: 5px; margin-top: 6px; }
body.servis .servis-olcer .ibre { top: -4px; width: 4px; height: 18px; margin-left: -2px; border: 0; background: #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.6); }
body.servis .ayar-kart .kart { background: rgba(16,19,25,.94); border: 1px solid rgba(255,255,255,.12); border-radius: 14px; box-shadow: 0 10px 30px rgba(0,0,0,.4); color: #eef1f5; font-family: "Segoe UI", system-ui, sans-serif; }
body.servis .ayar-kart.alt { bottom: max(8px, env(safe-area-inset-bottom)); top: auto; transform: translateX(-50%); }
body.servis .ayar-kart h2 { font-size: 20px; font-weight: 700; margin: 2px 0 8px; }
body.servis .ayar-kart .alt-baslik { font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; color: #ffb547; font-weight: 700; }
body.servis .ayar-kart p { font-weight: 400; color: #d5dbe3; }
body.servis .ayar-kart .secenek { background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.14); box-shadow: none; border-radius: 10px; font: 600 15px "Segoe UI", system-ui, sans-serif; color: #eef1f5; text-align: left; padding: 12px 14px; }
body.servis .ayar-kart .secenek.dogru { background: rgba(70,195,123,.25); border-color: #46c37b; }
body.servis .ayar-kart .secenek.yanlis { background: rgba(255,93,82,.18); border-color: #ff5d52; opacity: .7; }
body.servis .ayar-kart .ders-listesi li { font-weight: 400; color: #d5dbe3; }
body.servis .ayar-kart .ders-listesi b { color: #fff; }
body.servis .ayar-kart .btn { border-radius: 10px; box-shadow: none; border: 0; }
body.servis .cagri-kart .musteri { font-size: 16px; font-style: italic; color: #eef1f5; }
body.servis .rapor { top: calc(max(8px, env(safe-area-inset-top)) + 100px); right: 8px; width: min(250px, 64vw); }
body.servis .rapor .hud-kutu { font-weight: 500; }
body.servis .rapor h4 { font-size: 14px; }
body.servis .rapor .kalite { font: 700 26px ui-monospace, Consolas, monospace; }
body.servis .rapor .kusur { font-size: 12px; font-weight: 500; color: #d5dbe3; }
body.servis .eylem { position: absolute; left: 50%; transform: translateX(-50%); bottom: calc(max(8px, env(safe-area-inset-bottom)) + 138px); display: flex; align-items: center; gap: 10px; background: rgba(14,17,22,.82); border: 1px solid rgba(255,255,255,.16); border-radius: 999px; padding: 5px 18px 5px 5px; color: #fff; pointer-events: none; animation: servisGir .2s ease-out; white-space: nowrap; }
body.servis .eylem .ikon { width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; background: rgba(255,255,255,.07); overflow: hidden; }
body.servis .eylem svg { width: 44px; height: 44px; transform: rotate(-90deg); }
body.servis .eylem .iz { fill: none; stroke: rgba(255,255,255,.22); stroke-width: 4; }
body.servis .eylem .dolu { fill: none; stroke: #7fd3ff; stroke-width: 4; stroke-linecap: round; }
body.servis .eylem b { display: block; font: 700 15px/1.15 "Segoe UI", system-ui, sans-serif; }
body.servis .eylem small { display: block; font: 500 12px/1.2 "Segoe UI", system-ui, sans-serif; color: #aeb8c4; }
body.servis .eylem .ok { font: 800 19px/1 "Segoe UI", system-ui, sans-serif; color: #7fd3ff; letter-spacing: -3px; display: inline-block; }
body.servis .eylem.sag .ok { animation: kaySag 1.1s ease-in-out infinite; }
body.servis .eylem.sol .ok { animation: kaySol 1.1s ease-in-out infinite; }
body.servis .eylem.ov .ok { animation: kayOv .7s ease-in-out infinite alternate; }
@keyframes kaySag { 0% { transform: translateX(-7px); opacity: .2; } 60% { opacity: 1; } 100% { transform: translateX(7px); opacity: 0; } }
@keyframes kaySol { 0% { transform: translateX(7px); opacity: .2; } 60% { opacity: 1; } 100% { transform: translateX(-7px); opacity: 0; } }
@keyframes kayOv { from { transform: translateX(-6px); } to { transform: translateX(6px); } }
body.servis .geri-btn { position: absolute; left: 8px; bottom: calc(max(8px, env(safe-area-inset-bottom)) + 142px); pointer-events: auto; background: rgba(14,17,22,.8); color: #eef1f5; border: 1px solid rgba(255,255,255,.2); border-radius: 10px; padding: 10px 13px; font: 600 14px "Segoe UI", system-ui, sans-serif; cursor: pointer; }
.gozluk-cerceve { position: fixed; inset: 0; z-index: 25; pointer-events: none; opacity: 0; transition: opacity .3s; background:
  radial-gradient(ellipse 46% 40% at 28% 50%, transparent 82%, rgba(20,24,30,.55) 92%, rgba(20,24,30,.85) 100%),
  radial-gradient(ellipse 46% 40% at 72% 50%, transparent 82%, rgba(20,24,30,.55) 92%, rgba(20,24,30,.85) 100%); }
.gozluk-cerceve.acik { opacity: .55; }
@media (max-width: 600px) {
  body.servis .hud .parca-ad { font-size: 12px; }
  body.servis .hud .sure { font-size: 18px; min-width: 52px; }
  body.servis .hud .puan-k .p { font-size: 16px; }
  body.servis .alet-kemeri .alet svg { width: 22px; height: 22px; }
  body.servis .alet-kemeri .alet .ad { font-size: 8.5px; }
  body.servis .ipucu-serit { font-size: 13px; }
}
`;

// Line icons (stroke = currentColor) for the tool belt.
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
