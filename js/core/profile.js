// Player profile. Only a nickname + department + class are ever stored (KVKK: students are minors).
const KEY = 'sak_profil_v1';

export function getProfile() {
  try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
}

export function saveProfile(p) {
  const clean = {
    id: p.id || newId(),
    nick: p.nick,
    dept: p.dept,
    sinif: p.sinif,
    sube: p.sube || '',
    rozetler: p.rozetler || [],
    rekorlar: p.rekorlar || {},
    olusturma: p.olusturma || new Date().toISOString(),
  };
  localStorage.setItem(KEY, JSON.stringify(clean));
  return clean;
}

export function updateProfile(patch) {
  const p = getProfile();
  if (!p) return null;
  return saveProfile({ ...p, ...patch });
}

export function clearProfile() { localStorage.removeItem(KEY); }

export function classLabel(p) { return p ? `${p.sinif}${p.sube ? '-' + p.sube : ''}` : ''; }

function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return 'p-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}
