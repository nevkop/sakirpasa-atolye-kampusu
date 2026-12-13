// Score storage behind one interface. Today: LocalAdapter (this device only).
// When js/core/backend-config.js gets a Supabase URL + anon key, SupabaseAdapter
// takes over automatically; nothing else in the site changes.
import { BACKEND } from './backend-config.js';
import { weekId } from './week.js';
import { DEPARTMENTS } from '../config.js';

/**
 * Adapter interface
 *  registerPlayer(profile)                 -> { ok, hata? }
 *  submitScore({ profile, game, score, durationMs, stats }) -> { ok, haftaSira?, hata? }
 *  topScores({ game, period: 'hafta'|'tum', limit }) -> [{ nick, dept, sinif, score, at, playerId }]
 *  departmentWar({ week })                 -> [{ dept, total, players }]
 */

class LocalAdapter {
  constructor() { this.key = 'sak_skorlar_v1'; this.mode = 'yerel'; }
  _all() { try { return JSON.parse(localStorage.getItem(this.key)) || []; } catch { return []; } }
  _save(a) { localStorage.setItem(this.key, JSON.stringify(a.slice(-2000))); }

  async registerPlayer() { return { ok: true }; }

  async submitScore({ profile, game, score, durationMs, stats }) {
    const all = this._all();
    const row = { playerId: profile.id, nick: profile.nick, dept: profile.dept, sinif: profile.sinif, sube: profile.sube,
      game, score, durationMs, stats, week: weekId(), at: new Date().toISOString() };
    all.push(row);
    this._save(all);
    const list = await this.topScores({ game, period: 'hafta', limit: 1000 });
    const haftaSira = list.findIndex(r => r.playerId === profile.id) + 1;
    return { ok: true, haftaSira };
  }

  async topScores({ game, period = 'hafta', limit = 50 }) {
    const wk = weekId();
    const best = new Map();
    for (const r of this._all()) {
      if (game && r.game !== game) continue;
      if (period === 'hafta' && r.week !== wk) continue;
      const cur = best.get(r.playerId);
      if (!cur || r.score > cur.score) best.set(r.playerId, r);
    }
    return [...best.values()].sort((a, b) => b.score - a.score).slice(0, limit);
  }

  async departmentWar({ week = weekId() } = {}) {
    // Sum of each player's best score per game this week, grouped by department.
    const best = new Map();
    for (const r of this._all()) {
      if (r.week !== week) continue;
      const k = r.playerId + '|' + r.game;
      const cur = best.get(k);
      if (!cur || r.score > cur.score) best.set(k, r);
    }
    const totals = Object.fromEntries(DEPARTMENTS.map(d => [d.id, { dept: d.id, total: 0, players: new Set() }]));
    for (const r of best.values()) {
      if (!totals[r.dept]) continue;
      totals[r.dept].total += r.score;
      totals[r.dept].players.add(r.playerId);
    }
    return Object.values(totals).map(t => ({ dept: t.dept, total: t.total, players: t.players.size })).sort((a, b) => b.total - a.total);
  }
}

class SupabaseAdapter {
  constructor({ url, anonKey }) {
    this.url = url.replace(/\/$/, '');
    this.key = anonKey;
    this.mode = 'çevrimiçi';
  }
  _h() { return { apikey: this.key, Authorization: 'Bearer ' + this.key, 'Content-Type': 'application/json' }; }
  async _rpc(fn, body) {
    const r = await fetch(`${this.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: this._h(), body: JSON.stringify(body) });
    const data = await r.json().catch(() => null);
    if (!r.ok) throw new Error((data && (data.message || data.hint)) || 'Sunucu hatası');
    return data;
  }
  async _get(path) {
    const r = await fetch(`${this.url}/rest/v1/${path}`, { headers: this._h() });
    if (!r.ok) throw new Error('Sunucu hatası');
    return r.json();
  }
  _secret() {
    let s = localStorage.getItem('sak_gizli_v1');
    if (!s) { s = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2); localStorage.setItem('sak_gizli_v1', s); }
    return s;
  }

  async registerPlayer(p) {
    try {
      await this._rpc('register_player', { p_id: p.id, p_secret: this._secret(), p_nick: p.nick, p_dept: p.dept, p_sinif: p.sinif, p_sube: p.sube || '' });
      return { ok: true };
    } catch (e) {
      const m = String(e.message);
      if (m.includes('nick_taken')) return { ok: false, hata: 'Bu takma ad alınmış. Başka bir ad seç.' };
      if (m.includes('nick_bad')) return { ok: false, hata: 'Bu takma ad uygun değil.' };
      return { ok: false, hata: 'Sunucuya bağlanılamadı: ' + m };
    }
  }

  async submitScore({ profile, game, score, durationMs, stats }) {
    try {
      const res = await this._rpc('submit_score', { p_player: profile.id, p_secret: this._secret(), p_game: game, p_score: score, p_duration_ms: durationMs, p_stats: stats });
      return { ok: true, haftaSira: res?.week_rank || 0 };
    } catch (e) { return { ok: false, hata: e.message }; }
  }

  async topScores({ game, period = 'hafta', limit = 50 }) {
    const view = period === 'hafta' ? 'weekly_best' : 'alltime_best';
    const rows = await this._get(`${view}?game=eq.${encodeURIComponent(game)}&order=score.desc&limit=${limit}`);
    return rows.map(r => ({ playerId: r.player_id, nick: r.nick, dept: r.dept, sinif: r.sinif, sube: r.sube, score: r.score, at: r.created_at }));
  }

  async departmentWar() {
    const rows = await this._get('dept_war?order=total.desc');
    return rows.map(r => ({ dept: r.dept, total: Number(r.total), players: Number(r.players) }));
  }
}

export const scores = (BACKEND.supabaseUrl && BACKEND.supabaseAnonKey)
  ? new SupabaseAdapter({ url: BACKEND.supabaseUrl, anonKey: BACKEND.supabaseAnonKey })
  : new LocalAdapter();
