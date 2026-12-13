// Small DOM helpers.
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

export function toast(text, ms = 2600) {
  const t = h('div', { class: 'toast' }, text);
  document.getElementById('toast-alani').append(t);
  setTimeout(() => t.remove(), ms);
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const fmt = n => Math.round(n).toLocaleString('tr-TR');

export const BULENT_SVG = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <ellipse cx="50" cy="96" rx="30" ry="6" fill="rgba(0,0,0,.3)"/>
  <path d="M18 98 Q20 70 50 68 Q80 70 82 98Z" fill="#e8a33a" stroke="#0c0b14" stroke-width="4"/>
  <path d="M40 70 L50 84 L60 70" fill="none" stroke="#0c0b14" stroke-width="4"/>
  <ellipse cx="50" cy="44" rx="25" ry="27" fill="#f1c49b" stroke="#0c0b14" stroke-width="4"/>
  <path d="M25 36 Q28 14 50 14 Q72 14 75 36 Q66 26 50 27 Q34 26 25 36Z" fill="#3b2a20" stroke="#0c0b14" stroke-width="3"/>
  <circle cx="40" cy="42" r="4" fill="#0c0b14"/><circle cx="60" cy="42" r="4" fill="#0c0b14"/>
  <path d="M32 33 L46 36 M68 33 L54 36" stroke="#0c0b14" stroke-width="4" stroke-linecap="round"/>
  <path d="M34 55 Q42 50 50 54 Q58 50 66 55 Q58 60 50 57 Q42 60 34 55Z" fill="#3b2a20" stroke="#0c0b14" stroke-width="2"/>
  <path d="M42 63 Q50 68 58 63" fill="none" stroke="#0c0b14" stroke-width="3" stroke-linecap="round"/>
</svg>`;
