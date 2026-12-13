// App shell: renderer, screen router, login, hub, leaderboard, profile, results.
import * as THREE from 'three';
import { DEPARTMENTS, SINIFLAR, SUBELER, SCHOOL_NAME, findDepartment, findGame } from './config.js';
import { getProfile, saveProfile, updateProfile, classLabel } from './core/profile.js';
import { validateNickname } from './core/filter.js';
import { scores } from './core/scores.js';
import { weekLabel } from './core/week.js';
import { BADGES, earnedBadges } from './core/badges.js';
import { h, toast, fmt } from './core/ui.js';
import { unlockAudio, sfx, isMuted, setMuted } from './core/audio.js';
import { createCampus } from './hub/campus.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

// ---------------------------------------------------------------- renderer
const canvas = document.getElementById('sahne');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
// soft image-based light for the realistic (PBR) materials
const envTex = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

const campus = createCampus(renderer);
campus.scene.environment = envTex; campus.scene.environmentIntensity = 0.45;
let active = campus;           // object with { scene, camera, update(dt), resize(w,h) }
let game = null;               // running game instance

function resize() {
  const w = window.innerWidth, hh = window.innerHeight;
  renderer.setSize(w, hh, false);
  active.resize(w, hh);
}
window.addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  active.update(dt);
  renderer.render(active.scene, active.camera);
});

// ---------------------------------------------------------------- router
const root = document.getElementById('ekranlar');
let screen = null;

function show(name, arg) {
  root.innerHTML = '';
  screen = name;
  const fn = SCREENS[name];
  const el = fn(arg);
  if (el) root.append(el);
  updateTopBar();
}

function updateTopBar() {
  const p = getProfile();
  document.getElementById('profil-ad').textContent = p ? p.nick : 'Giriş';
}

document.querySelectorAll('[data-git]').forEach(b => b.addEventListener('click', () => {
  if (game) return;
  sfx.click();
  const to = b.dataset.git;
  if (!getProfile()) return show('giris');
  if (to === 'kampus') { campus.focus(null); show('kampus'); }
  else show(to);
}));

// ---------------------------------------------------------------- campus picking
let downAt = null;
canvas.addEventListener('pointerdown', e => { downAt = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointermove', e => { if (active === campus && e.pointerType === 'mouse' && (screen === 'kampus' || screen === 'alan')) campus.hover(e.clientX, e.clientY); });
canvas.addEventListener('click', e => {
  if (active !== campus || !getProfile() || game) return;
  if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 8) return; // it was a drag (looking around)
  const id = campus.pick(e.clientX, e.clientY);
  if (id) { sfx.click(); show('alan', id); }
});
document.addEventListener('pointerdown', unlockAudio, { once: false });

// ---------------------------------------------------------------- screens
const SCREENS = {
  giris() {
    const p = getProfile();
    const err = h('div', { class: 'hata' });
    const nick = h('input', { id: 'nick', maxlength: 16, placeholder: 'ör. KıvılcımUsta', autocomplete: 'off', value: p?.nick || '' });
    const dept = h('select', { id: 'dept' }, h('option', { value: '' }, 'Alanını seç'),
      DEPARTMENTS.map(d => h('option', { value: d.id, selected: p?.dept === d.id }, d.ad)));
    const sinif = h('select', {}, SINIFLAR.map(s => h('option', { value: s, selected: p?.sinif === s }, s + '. sınıf')));
    const sube = h('select', {}, SUBELER.map(s => h('option', { value: s, selected: (p?.sube || '') === s }, s ? s + ' şubesi' : 'Şube (isteğe bağlı)')));
    const btn = h('button', { class: 'btn tam', type: 'submit' }, p ? 'Kaydet' : 'Kampüse Gir');
    const form = h('form', { class: 'kart', onsubmit: async e => {
      e.preventDefault();
      const v = validateNickname(nick.value);
      if (!v.ok) { err.textContent = v.hata; sfx.yanlis(); return; }
      if (!dept.value) { err.textContent = 'Alanını seçmelisin.'; sfx.yanlis(); return; }
      btn.disabled = true;
      const prof = saveProfile({ ...(p || {}), nick: v.nick, dept: dept.value, sinif: sinif.value, sube: sube.value });
      const r = await scores.registerPlayer(prof);
      btn.disabled = false;
      if (!r.ok) { err.textContent = r.hata; return; }
      sfx.dogru();
      toast(`Hoş geldin, ${prof.nick}!`);
      show('kampus');
    } },
      h('div', { class: 'alt-baslik' }, SCHOOL_NAME),
      h('h1', {}, p ? 'Profilini düzenle' : 'Atölye Kampüsüne hoş geldin'),
      h('p', {}, 'Alanının oyunlarında zamana karşı yarış, haftalık tabloda zirveye çık, alanını Alan Savaşı\'nda öne taşı.'),
      h('div', { class: 'alan' }, h('label', { for: 'nick' }, 'Takma ad'), nick),
      h('div', { class: 'alan' }, h('label', { for: 'dept' }, 'Alanın'), dept),
      h('div', { class: 'alan satir' }, sinif, sube),
      err, btn,
      h('div', { class: 'not' }, '🔒 Gerçek adını, okul numaranı ya da telefonunu yazma. Sitede yalnızca takma ad, alan ve sınıf bilgisi tutulur. Uygunsuz takma adlar kabul edilmez ve silinir.'),
    );
    const wrap = h('div', { class: 'ekran' }, form);
    setTimeout(() => nick.focus(), 50);
    return wrap;
  },

  kampus() {
    campus.focus(null);
    const p = getProfile();
    return h('div', { class: 'ekran' },
      h('div', { class: 'hub-alt' },
        h('div', { class: 'hub-ipucu' }, `Merhaba ${p.nick}! Bir atölyeye dokun.`, h('small', {}, 'Kampüsü görmek için sürükleyerek çevir, iki parmakla yakınlaştır.')),
        h('div', { class: 'alan-seritleri' }, DEPARTMENTS.map(d => {
          const aktif = d.oyunlar.filter(g => g.durum === 'aktif').length;
          return h('button', { class: 'alan-cip', onclick: () => { sfx.click(); show('alan', d.id); } },
            h('span', { class: 'nokta', style: { background: d.renk } }),
            h('span', {}, d.kisa, h('small', {}, aktif ? `${aktif} oyun hazır` : 'Yakında')));
        })),
      ));
  },

  alan(id) {
    const d = findDepartment(id);
    campus.focus(id);
    const panel = h('div', { class: 'kart alan-panel' },
      h('div', { class: 'alt-baslik' }, d.ikon + ' ' + d.ad),
      h('h2', {}, `${d.kisa} Atölyesi`),
      d.oyunlar.map(g => h('div', { class: 'oyun-kart' },
        h('div', { class: 'ikon' }, g.ikon),
        h('div', { style: { flex: 1 } },
          h('h3', {}, g.ad, ' ', h('span', { class: 'etiket' + (g.durum === 'aktif' ? '' : ' yakinda') }, g.durum === 'aktif' ? `${g.sure} sn` : 'YAKINDA')),
          h('p', {}, g.aciklama)),
        g.durum === 'aktif' ? h('button', { class: 'btn', onclick: () => startGame(g.id) }, 'Oyna') : null,
      )),
      h('div', { style: { display: 'flex', gap: '8px', marginTop: '14px' } },
        h('button', { class: 'btn ikincil', onclick: () => { sfx.click(); show('kampus'); } }, '← Kampüs'),
        d.oyunlar.some(g => g.durum === 'aktif') ? h('button', { class: 'btn ikincil', onclick: () => show('skorlar', { game: d.oyunlar[0].id }) }, '🏆 Tablo') : null,
        d.oyunlar.find(g => g.rehber) ? h('button', { class: 'btn ikincil', onclick: () => show('rehber', d.oyunlar.find(g => g.rehber).id) }, '📘 Rehber') : null,
      ),
    );
    return h('div', { class: 'ekran' }, panel);
  },

  skorlar(opt = {}) {
    const games = DEPARTMENTS.flatMap(d => d.oyunlar.filter(g => g.durum === 'aktif').map(g => ({ ...g, dept: d })));
    let sel = { game: opt.game || games[0]?.id, period: opt.period || 'hafta' };
    const body = h('div');
    const tabs = h('div', { class: 'sekmeler' });
    const ptabs = h('div', { class: 'sekmeler' });
    const me = getProfile();

    async function render() {
      tabs.innerHTML = ''; ptabs.innerHTML = '';
      [['hafta', 'Bu hafta'], ['tum', 'Tüm zamanlar'], ['savas', '⚔️ Alan Savaşı']].forEach(([k, l]) =>
        ptabs.append(h('button', { class: 'sekme' + (sel.period === k ? ' aktif' : ''), onclick: () => { sel.period = k; render(); } }, l)));
      if (sel.period !== 'savas') games.forEach(g =>
        tabs.append(h('button', { class: 'sekme' + (sel.game === g.id ? ' aktif' : ''), onclick: () => { sel.game = g.id; render(); } }, g.ikon + ' ' + g.ad)));
      body.innerHTML = '<div class="bos">Yükleniyor…</div>';
      try {
        if (sel.period === 'savas') {
          const rows = await scores.departmentWar({});
          const max = Math.max(1, ...rows.map(r => r.total));
          body.innerHTML = '';
          body.append(h('p', {}, 'Her öğrencinin bu haftaki en iyi skorları alanının hanesine yazılır. Pazartesi sıfırlanır.'));
          rows.forEach(r => {
            const d = findDepartment(r.dept);
            body.append(h('div', { class: 'savas-bar' },
              h('div', { class: 'ad' }, d.ikon + ' ' + d.kisa),
              h('div', { class: 'cubuk' }, h('div', { class: 'dolu', style: { width: (r.total / max * 100) + '%', background: d.renk } })),
              h('div', { class: 'deger' }, fmt(r.total))));
          });
        } else {
          const rows = await scores.topScores({ game: sel.game, period: sel.period, limit: 50 });
          body.innerHTML = '';
          if (!rows.length) { body.append(h('div', { class: 'bos' }, 'Henüz skor yok. İlk sen ol!')); return; }
          body.append(h('table', { class: 'tablo' },
            h('tr', {}, h('th', {}, '#'), h('th', {}, 'Takma ad'), h('th', {}, 'Alan'), h('th', {}, 'Sınıf'), h('th', { style: { textAlign: 'right' } }, 'Puan')),
            rows.map((r, i) => h('tr', { class: me && r.playerId === me.id ? 'ben' : '' },
              h('td', { class: 'sira' }, ['🥇', '🥈', '🥉'][i] || i + 1),
              h('td', {}, r.nick),
              h('td', {}, findDepartment(r.dept)?.kisa || '-'),
              h('td', {}, r.sinif + (r.sube ? '-' + r.sube : '')),
              h('td', { class: 'puan' }, fmt(r.score))))));
        }
      } catch (e) { body.innerHTML = ''; body.append(h('div', { class: 'bos' }, 'Tablo yüklenemedi: ' + e.message)); }
    }
    render();
    return h('div', { class: 'ekran kaydir' }, h('div', { class: 'kart', style: { margin: '0 auto 30px' } },
      h('div', { class: 'alt-baslik' }, 'Haftalık tablo · ' + weekLabel()),
      h('h2', {}, '🏆 Skor Tablosu'),
      scores.mode === 'yerel' ? h('div', { class: 'not' }, 'Deneme sürümü: skorlar şimdilik yalnızca bu cihazda tutuluyor. Okul geneli tablo veritabanı bağlanınca açılacak.') : null,
      ptabs, tabs, body,
      h('button', { class: 'btn ikincil tam', style: { marginTop: '14px' }, onclick: () => show('kampus') }, '← Kampüse dön')));
  },

  profil() {
    const p = getProfile();
    const d = findDepartment(p.dept);
    const muteBtn = h('button', { class: 'btn ikincil', onclick: () => { setMuted(!isMuted()); muteBtn.textContent = isMuted() ? '🔇 Ses kapalı' : '🔊 Ses açık'; } }, isMuted() ? '🔇 Ses kapalı' : '🔊 Ses açık');
    return h('div', { class: 'ekran kaydir' }, h('div', { class: 'kart', style: { margin: '0 auto 30px' } },
      h('div', { class: 'alt-baslik' }, d.ikon + ' ' + d.ad + ' · ' + classLabel(p)),
      h('h2', {}, p.nick),
      h('h3', {}, 'Rekorlar'),
      Object.keys(p.rekorlar || {}).length
        ? Object.entries(p.rekorlar).map(([gid, v]) => h('div', { class: 'bilgi-cip', style: { margin: '6px 0' } }, (findGame(gid)?.game.ad || gid) + ': ', h('b', {}, fmt(v))))
        : h('p', {}, 'Henüz oyun oynamadın.'),
      h('h3', {}, 'Rozetler'),
      h('div', { class: 'rozetler' }, BADGES.map(b => h('div', { class: 'rozet' + ((p.rozetler || []).includes(b.id) ? '' : ' kilitli') },
        h('div', { class: 'r-ikon' }, b.ikon), h('div', { class: 'r-ad' }, b.ad), h('div', { class: 'r-ac' }, b.aciklama)))),
      h('div', { style: { display: 'flex', gap: '8px', marginTop: '16px', flexWrap: 'wrap' } },
        h('button', { class: 'btn ikincil', onclick: () => show('giris') }, '✏️ Düzenle'), muteBtn,
        h('button', { class: 'btn ikincil', onclick: () => show('kampus') }, '← Kampüs'))));
  },

  rehber(gameId) {
    const found = findGame(gameId);
    const body = h('div', {}, 'Yükleniyor…');
    found.game.rehber().then(m => { body.innerHTML = m.REHBER_HTML; });
    return h('div', { class: 'ekran kaydir' }, h('div', { class: 'kart rehber', style: { margin: '0 auto 30px' } },
      h('div', { class: 'alt-baslik' }, found.dept.ikon + ' ' + found.dept.ad),
      h('h2', {}, '📘 ' + found.game.ad + ' Rehberi'),
      body,
      h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '14px' } },
        h('button', { class: 'btn', onclick: () => startGame(gameId) }, 'Oyna'),
        h('button', { class: 'btn ikincil', onclick: () => show('alan', found.dept.id) }, '← Geri'))));
  },

  sonuc(res) {
    const { gameId, score, stats, ozet, dersler, yeniRozet, haftaSira, rekor } = res;
    const found = findGame(gameId);
    return h('div', { class: 'ekran kaydir' }, h('div', { class: 'kart', style: { margin: '0 auto 30px' } },
      h('div', { class: 'alt-baslik' }, found.dept.ikon + ' ' + found.game.ad),
      h('h2', {}, rekor ? '🎉 Yeni kişisel rekor!' : 'Süre doldu!'),
      h('div', { class: 'toplam-puan' }, fmt(score)),
      haftaSira ? h('p', { style: { textAlign: 'center', margin: 0 } }, `Bu haftaki sıran: ${haftaSira}.`) : null,
      h('div', { class: 'sonuc-ozet' }, ozet.map(([k, v]) => h('div', { class: 'ozet-k' }, h('b', {}, v), h('span', {}, k)))),
      yeniRozet.length ? h('div', {}, h('h3', {}, 'Yeni rozet!'), h('div', { class: 'rozetler' },
        yeniRozet.map(id => BADGES.find(b => b.id === id)).map(b => h('div', { class: 'rozet' }, h('div', { class: 'r-ikon' }, b.ikon), h('div', { class: 'r-ad' }, b.ad))))) : null,
      dersler?.length ? h('div', {}, h('h3', {}, 'Atölyeden notlar'), h('ul', { class: 'ders-listesi', html: dersler.map(x => `<li>${x}</li>`).join('') })) : null,
      h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
        h('button', { class: 'btn', onclick: () => startGame(gameId) }, '↻ Tekrar oyna'),
        h('button', { class: 'btn ikincil', onclick: () => show('skorlar', { game: gameId }) }, '🏆 Tablo'),
        h('button', { class: 'btn ikincil', onclick: () => show('kampus') }, '← Kampüs'))));
  },
};

// ---------------------------------------------------------------- game lifecycle
async function startGame(gameId) {
  const found = findGame(gameId);
  if (!found || game) return;
  unlockAudio();
  sfx.click();
  root.innerHTML = '';
  const loading = h('div', { class: 'yukleniyor' }, 'Atölye hazırlanıyor…');
  document.body.append(loading);
  const mod = await found.game.yukle();
  loading.remove();
  document.body.classList.add('oyunda');
  const startedAt = performance.now();
  game = mod.createGame({
    renderer, env: envTex, profile: getProfile(), config: found.game,
    onExit: () => endGame(null),
    onFinish: result => endGame(result, performance.now() - startedAt),
  });
  active = game;
  campus.setEnabled(false);
  resize();
}

async function endGame(result, durationMs) {
  if (!game) return;
  game.dispose();
  renderer.toneMappingExposure = 1.0;
  game = null;
  active = campus;
  campus.setEnabled(true);
  document.body.classList.remove('oyunda');
  resize();
  if (!result) { show('kampus'); return; }
  const p = getProfile();
  const gameId = result.gameId;
  const prev = p.rekorlar?.[gameId] || 0;
  const rekor = result.score > prev;
  const yeniRozet = earnedBadges(result.stats, gameId, p.rozetler || []);
  updateProfile({
    rekorlar: { ...(p.rekorlar || {}), [gameId]: Math.max(prev, result.score) },
    rozetler: [...(p.rozetler || []), ...yeniRozet],
  });
  const sub = await scores.submitScore({ profile: getProfile(), game: gameId, score: result.score, durationMs: Math.round(durationMs), stats: result.stats });
  if (!sub.ok) toast('Skor kaydedilemedi: ' + sub.hata);
  sfx.bitis();
  show('sonuc', { ...result, gameId, yeniRozet, haftaSira: sub.haftaSira, rekor: rekor && prev > 0 });
}

// ---------------------------------------------------------------- boot
campus.overview();
show(getProfile() ? 'kampus' : 'giris');
