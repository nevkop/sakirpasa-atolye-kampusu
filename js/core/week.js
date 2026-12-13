// Weekly leaderboard key: Monday 00:00 Turkey time (UTC+3, no DST since 2016).
const TR_OFFSET_MS = 3 * 3600 * 1000;

export function weekId(date = new Date()) {
  const tr = new Date(date.getTime() + TR_OFFSET_MS); // read UTC fields as Turkey local time
  const day = (tr.getUTCDay() + 6) % 7; // 0 = Monday
  const monday = new Date(Date.UTC(tr.getUTCFullYear(), tr.getUTCMonth(), tr.getUTCDate() - day));
  return monday.toISOString().slice(0, 10);
}

export function weekLabel(id = weekId()) {
  const start = new Date(id + 'T00:00:00Z');
  const end = new Date(start.getTime() + 6 * 86400000);
  const f = d => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  return `${f(start)} – ${f(end)}`;
}
