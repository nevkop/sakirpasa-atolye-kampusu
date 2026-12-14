// Motor · Arıza Avı — Reuses the battle-tested House Flipper FPS HUD CSS + Automotive Tool SVG Icons.
export { SERVIS_CSS as MOTOR_CSS } from '../tesisat/stil.js';

const S = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const MOTOR_IKONLAR = {
  kkd: S('<path d="M3 10h18v4a3 3 0 0 1-3 3h-2.5l-1.5-2h-4l-1.5 2H6a3 3 0 0 1-3-3z"/><path d="M3 11 1.5 9.5M21 11l1.5-1.5"/>'),
  multimetre: S('<rect x="5" y="3" width="14" height="18" rx="2"/><rect x="8" y="6" width="8" height="4" rx="1"/><circle cx="12" cy="15" r="2.8"/><path d="M12 15l1.6-1.6"/>'),
  obd: S('<rect x="5" y="3" width="14" height="15" rx="2"/><path d="M8 7h8M8 10h5M12 18v3M9 21h6"/>'),
  lokma: S('<path d="M14.5 5.5a4 4 0 0 0-5.3 5.2L3 17l2 2 6.3-6.2a4 4 0 0 0 5.2-5.3l-2.4 2.4-2-.5-.5-2z"/>'),
  tava: S('<path d="M3 12h18l-2 6H5z"/><path d="M7 12V9M17 12V9"/>'),
  sprey: S('<rect x="7" y="8" width="8" height="13" rx="2"/><path d="M9 8V5h4v3M13 5h5"/><circle cx="20" cy="5" r=".8"/>'),
  kilit: S('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1.3"/>'),
};
