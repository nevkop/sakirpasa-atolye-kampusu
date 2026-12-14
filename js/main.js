// App shell: renderer, screen router, login, hub, leaderboard, profile, results.
import * as THREE from 'three';
import { DEPARTMENTS, SINIFLAR, SUBELER, SCHOOL_NAME, SCHOOL_INFO, findDepartment, findGame } from './config.js';
import { shareOrDownloadDiploma } from './core/sharecard.js';
import { buildKesifScreen } from './core/kesif.js';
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
  if (active === campus && screen === 'kampus') updateCampusHud();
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
  if (to === 'okulumuz') return show('okulumuz');
  if (to === 'kesif') return show('kesif');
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
  const id = campus.pick(e.clientX, e.clientY) || (campus.isWalkMode() ? campus.getAimed() : null);
  if (id) { sfx.click(); show('alan', id); }
});
window.addEventListener('keydown', e => {
  if (active !== campus || screen !== 'kampus' || game || !getProfile()) return;
  if (e.code === 'KeyE') {
    const id = campus.getAimed();
    if (id) { sfx.click(); show('alan', id); }
  }
});

let campusReticle = null, campusRetLbl = null, campusModeBtn = null, campusHintEl = null, campusJoyEl = null;
function updateCampusHud() {
  if (!campusReticle) return;
  const walk = campus.isWalkMode();
  campusReticle.classList.toggle('acik', walk);
  if (campusJoyEl) campusJoyEl.classList.toggle('aktif', walk);
  const id = walk ? campus.getAimed() : null;
  campusReticle.classList.toggle('hedef', !!id);
  if (id) {
    const d = findDepartment(id);
    campusRetLbl.innerHTML = `<span class="tus-k">TIK / E</span><b>${d.kisa} Atölyesi</b> — İçeri Gir`;
  }
}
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
      show('kapi');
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

  kapi() {
    campus.enterGateView();
    const p = getProfile();
    let step = 0;
    const msgEl = h('p', { style: { color: '#e6eef8', fontSize: '14.5px', lineHeight: '1.5' } },
      `“Hoş geldin ${p?.nick || 'misafir'}! Şakirpaşa Mesleki ve Teknik Anadolu Lisesi'ne giriş yapıyorsun. Kısa güvenlik taraması yapıp otomatik kapıyı açayım mı?”`);
    const scanBar = h('div', { style: { display: 'none', height: '8px', borderRadius: '99px', background: 'rgba(255,255,255,.12)', overflow: 'hidden', margin: '8px 0' } });
    const scanFill = h('div', { style: { height: '100%', width: '0%', background: 'linear-gradient(90deg, #3fb6e8, #4ade80)', transition: 'width .65s' } });
    scanBar.append(scanFill);
    const btns = h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' } });

    const enterNow = () => {
      sfx.dogru();
      campus.openFrontGate(true);
      sessionStorage.setItem('sak_kapi_gecti', '1');
      setTimeout(() => { campus.enterCourtyard(); show('kampus'); }, 650);
    };

    const startScan = () => {
      if (step !== 0) return;
      step = 1;
      sfx.tik();
      scanBar.style.display = '';
      setTimeout(() => { scanFill.style.width = '100%'; sfx.dogru(); }, 60);
      msgEl.innerHTML = '📡 <b>Bip! Tarama temiz ✓</b><br>Harika! Şakirpaşa MTAL’de hangi bölümü incelemeye geldin?';
      btns.innerHTML = '';
      btns.append(
        h('button', { class: 'btn', onclick: enterNow }, '🚪 Otomatik Kapıyı Aç & Avluya Gir'),
        h('button', { class: 'btn ikincil', onclick: () => { sfx.click(); campus.openFrontGate(true); sessionStorage.setItem('sak_kapi_gecti', '1'); show('pusula'); } }, '🧭 Kararsızım — Meslek Pusulasını Aç'),
      );
    };

    btns.append(
      h('button', { class: 'btn', onclick: startScan }, '🛡️ Güvenlik Taramasından Geç'),
      h('button', { class: 'btn ikincil', onclick: enterNow }, '⏩ Doğrudan Avluya Gir'),
    );

    const card = h('div', { class: 'kart', style: { position: 'fixed', bottom: 'max(18px, env(safe-area-inset-bottom))', left: '50%', transform: 'translateX(-50%)', width: 'min(480px, 94vw)', padding: '16px 18px' } },
      h('div', { class: 'alt-baslik' }, '🛡️ OKUL GİRİŞ KAPISI · GÜVENLİK KULÜBESİ'),
      h('h2', { style: { fontSize: '19px', margin: '3px 0 6px' } }, 'Şakirpaşa MTAL’ye Hoş Geldiniz'),
      msgEl, scanBar, btns);
    return h('div', { class: 'ekran' }, card);
  },

  kampus() {
    campus.focus(null);
    const p = getProfile();
    const coarse = matchMedia('(pointer: coarse)').matches;
    const retLbl = h('div', { class: 'kmp-etiket' });
    const ret = h('div', { class: 'kmp-reticle' }, h('div', { class: 'kmp-dot' }), retLbl);
    const hintSmall = h('small', {}, campus.isWalkMode()
      ? (coarse ? 'Sol kolla kampüste yürü, sürükleyerek etrafına bak, atölyeye dokun.' : 'WASD ile avluda yürü, sürükleyerek bak, atölyeye tıkla veya E\'ye bas.')
      : 'Kampüsü görmek için sürükleyerek çevir, yakınlaştır veya bir atölyeye dokun.');
    const modeBtn = h('button', {
      class: 'kmp-mod-btn',
      onclick: () => { sfx.click(); campus.setWalkMode(!campus.isWalkMode()); },
    }, campus.isWalkMode() ? '🦅 Kuşbakışı [V]' : '🚶 Kampüste Yürü [V]');
    const gateBtn = h('button', {
      class: 'kmp-mod-btn', style: { top: 'calc(max(12px, env(safe-area-inset-top)) + 98px)' },
      onclick: () => { sfx.click(); show('kapi'); },
    }, '🛡️ Giriş Kapısı');
    campus.onModeChange(walk => {
      modeBtn.textContent = walk ? '🦅 Kuşbakışı [V]' : '🚶 Kampüste Yürü [V]';
      hintSmall.textContent = walk
        ? (coarse ? 'Sol kolla kampüste yürü, sürükleyerek etrafına bak, atölyeye dokun.' : 'WASD ile avluda yürü, sürükleyerek bak, atölyeye tıkla veya E\'ye bas.')
        : 'Kampüsü görmek için sürükleyerek çevir, yakınlaştır veya bir atölyeye dokun.';
    });

    // Mobile virtual joystick for campus courtyard walking
    const joyKnob = h('div', { class: 'kmp-joy-top' });
    const joyEl = h('div', { class: 'kmp-joy' + (coarse ? ' dok' : '') }, joyKnob);
    let jId = null;
    const setJoy = (cx, cy) => {
      const r = joyEl.getBoundingClientRect(), maxR = r.width * 0.36;
      let dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
      joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      campus.setJoy(dx / maxR, dy / maxR);
    };
    joyEl.addEventListener('pointerdown', e => { e.stopPropagation(); jId = e.pointerId; try { joyEl.setPointerCapture(jId); } catch {} setJoy(e.clientX, e.clientY); });
    joyEl.addEventListener('pointermove', e => { if (jId === e.pointerId) { e.stopPropagation(); setJoy(e.clientX, e.clientY); } });
    const endJoy = e => { if (jId === e.pointerId) { jId = null; joyKnob.style.transform = ''; campus.setJoy(0, 0); } };
    joyEl.addEventListener('pointerup', endJoy); joyEl.addEventListener('pointercancel', endJoy);

    campusReticle = ret; campusRetLbl = retLbl; campusModeBtn = modeBtn; campusHintEl = hintSmall; campusJoyEl = joyEl;
    updateCampusHud();

    return h('div', { class: 'ekran' },
      ret, modeBtn, gateBtn, joyEl,
      h('div', { class: 'hub-alt' },
        h('div', { class: 'hub-ipucu' }, `Merhaba ${p.nick}! Kampüste yürüyerek bir atölyeye gir.`, hintSmall),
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
      h('div', { class: 'alt-baslik' }, `${d.ikon} ${d.ad}${d.dal ? ' · Dal: ' + d.dal : ''}`),
      h('h2', {}, `${d.kisa} Atölyesi`),
      d.tanitim ? h('div', { class: 'alan-tanitim' },
        h('p', {}, d.tanitim),
        h('div', { class: 'alan-meta' },
          h('div', {}, h('b', {}, '🛠️ Atölye Ekipmanı: '), d.ekipman),
          h('div', {}, h('b', {}, '💼 Mezuniyet Alanı: '), d.kariyer))) : null,
      d.oyunlar.map(g => h('div', { class: 'oyun-kart dikey-mod' },
        h('div', { class: 'oyun-ust' },
          h('div', { class: 'ikon' }, g.ikon),
          h('div', { style: { flex: 1 } },
            h('h3', {}, g.ad, ' ', h('span', { class: 'etiket' + (g.durum === 'aktif' ? '' : ' yakinda') }, g.durum === 'aktif' ? `2 Mod · ${g.sure} sn` : 'YAKINDA')),
            h('p', {}, g.aciklama))),
        g.durum === 'aktif' ? h('div', { class: 'mod-secim' },
          h('button', { class: 'btn mod-egitim', onclick: () => startGame(g.id, 'egitim') }, '🎓 Öğrenme Modu', h('small', {}, 'Süresiz · Rahat')),
          h('button', { class: 'btn ikincil mod-yarisma', onclick: () => startGame(g.id, 'yarisma') }, '⚡ Usta Yarışması', h('small', {}, `${g.sure} sn · Tablo`)),
        ) : null,
      )),
      h('div', { style: { display: 'flex', gap: '8px', marginTop: '14px', flexWrap: 'wrap' } },
        h('button', { class: 'btn ikincil', onclick: () => { sfx.click(); show('kampus'); } }, '← Kampüs'),
        d.oyunlar.some(g => g.durum === 'aktif') ? h('button', { class: 'btn ikincil', onclick: () => show('skorlar', { game: d.oyunlar[0].id }) }, '🏆 Tablo') : null,
        d.oyunlar.find(g => g.rehber) ? h('button', { class: 'btn ikincil', onclick: () => show('rehber', d.oyunlar.find(g => g.rehber).id) }, '📘 Rehber') : null,
      ),
    );
    return h('div', { class: 'ekran kaydir' }, panel);
  },

  kesif(tab = 'nasil') {
    return buildKesifScreen({
      initialTab: typeof tab === 'string' ? tab : 'nasil',
      onOpenDept: (deptId) => { if (!getProfile()) show('giris'); else show('alan', deptId); },
      onBack: () => show(getProfile() ? 'kampus' : 'giris'),
    });
  },
  pusula() { return SCREENS.kesif('pusula'); },

  okulumuz() {
    campus.overview();
    const shareSite = async () => {
      sfx.click();
      const url = location.origin + location.pathname;
      const text = `${SCHOOL_NAME} 3D Atölye Kampüsünü telefonundan ücretsiz dene! Metal, Tesisat, Motor ve Plastik atölyeleri seni bekliyor.`;
      try {
        if (navigator.share) { await navigator.share({ title: SCHOOL_NAME, text, url }); return; }
        await navigator.clipboard?.writeText(url);
        toast('Kampüs bağlantısı kopyalandı! WhatsApp veya Instagram\'da paylaşabilirsin.');
      } catch { toast('Bağlantı: ' + url); }
    };
    return h('div', { class: 'ekran kaydir' }, h('div', { class: 'kart okul-kart', style: { margin: '0 auto 30px' } },
      h('div', { class: 'alt-baslik' }, `🏫 ${SCHOOL_INFO.ilce} · RESMİ OKUL BİLGİLERİ`),
      h('h2', {}, SCHOOL_NAME),
      h('p', { style: { color: '#f5b43c', fontWeight: 700, marginBottom: '6px' } }, SCHOOL_INFO.slogan),
      h('p', {}, SCHOOL_INFO.ozet),
      h('div', { class: 'okul-iletisim' },
        h('a', { class: 'ilet-cip', href: SCHOOL_INFO.telefonHref }, '📞 ', SCHOOL_INFO.telefon),
        h('a', { class: 'ilet-cip', href: 'mailto:' + SCHOOL_INFO.email }, '✉️ ', SCHOOL_INFO.email),
        h('a', { class: 'ilet-cip', href: SCHOOL_INFO.instagramUrl, target: '_blank', rel: 'noopener' }, '📸 @', SCHOOL_INFO.instagram)),
      h('div', { class: 'okul-grid' }, SCHOOL_INFO.avantajlar.map(a =>
        h('div', { class: 'okul-kutu' }, h('div', { class: 'o-ikon' }, a.ikon), h('b', {}, a.baslik), h('span', {}, a.ac)))),
      h('h3', { style: { marginTop: '16px' } }, 'Okulumuzdaki 4 Alan ve Dalları'),
      h('div', { class: 'bolum-list' }, DEPARTMENTS.map(d =>
        h('div', { class: 'bolum-satir', style: { borderLeftColor: d.renk } },
          h('div', { class: 'b-ust' },
            h('div', {}, h('b', {}, `${d.ikon} ${d.ad}`), d.dal ? h('div', { style: { fontSize: '11.5px', color: d.renk, fontWeight: 700 } }, `Dal: ${d.dal}`) : null),
            h('button', { class: 'btn ikincil kucuk', onclick: () => { sfx.click(); if (!getProfile()) show('giris'); else show('alan', d.id); } }, 'Atölyeye Gir →')),
          h('p', {}, d.tanitim),
          h('small', {}, `💼 ${d.kariyer}`)))),
      h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '16px' } },
        h('button', { class: 'btn', onclick: shareSite }, '📤 Kampüsü Paylaş'),
        h('button', { class: 'btn ikincil', onclick: () => { sfx.click(); show(getProfile() ? 'kampus' : 'giris'); } }, '← Kampüse Dön'))));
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
    const { gameId, score, stats, ozet, dersler, yeniRozet, haftaSira, rekor, mode } = res;
    const found = findGame(gameId);
    const p = getProfile();
    const shareBtn = h('button', { class: 'btn ikincil', onclick: async () => {
      sfx.click();
      const status = await shareOrDownloadDiploma({
        nick: p?.nick, sinifLabel: p ? `${findDepartment(p.dept)?.kisa || ''} · ${classLabel(p)}` : '',
        dept: found.dept, game: found.game, score, mode, ozet,
      });
      if (status === 'downloaded') toast('🏅 Şakirpaşa MTAL Başarı Belgen PNG olarak indirildi!');
      else if (status === 'shared') toast('🏅 Başarı belgen paylaşıldı!');
    } }, '🏅 Başarı Belgesi İndir / Paylaş');
    return h('div', { class: 'ekran kaydir' }, h('div', { class: 'kart', style: { margin: '0 auto 30px' } },
      h('div', { class: 'alt-baslik' }, `${found.dept.ikon} ${found.game.ad} · ${mode === 'egitim' ? 'Öğrenme Modu' : 'Usta Yarışması'}`),
      h('h2', {}, rekor ? '🎉 Yeni kişisel rekor!' : (mode === 'egitim' ? '🎓 Atölye Tamamlandı!' : '⏱️ Tur Tamamlandı!')),
      h('div', { class: 'toplam-puan' }, fmt(score)),
      haftaSira ? h('p', { style: { textAlign: 'center', margin: 0 } }, `Bu haftaki sıran: ${haftaSira}.`) : null,
      h('div', { class: 'sonuc-ozet' }, ozet.map(([k, v]) => h('div', { class: 'ozet-k' }, h('b', {}, v), h('span', {}, k)))),
      yeniRozet.length ? h('div', {}, h('h3', {}, 'Yeni rozet!'), h('div', { class: 'rozetler' },
        yeniRozet.map(id => BADGES.find(b => b.id === id)).map(b => h('div', { class: 'rozet' }, h('div', { class: 'r-ikon' }, b.ikon), h('div', { class: 'r-ad' }, b.ad))))) : null,
      dersler?.length ? h('div', {}, h('h3', {}, 'Atölyeden teknik notlar'), h('ul', { class: 'ders-listesi', html: dersler.map(x => `<li>${x}</li>`).join('') })) : null,
      h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' } },
        h('button', { class: 'btn', onclick: () => startGame(gameId, mode || 'egitim') }, '↻ Tekrar oyna'),
        shareBtn,
        h('button', { class: 'btn ikincil', onclick: () => show('skorlar', { game: gameId }) }, '🏆 Tablo'),
        h('button', { class: 'btn ikincil', onclick: () => show('kampus') }, '← Kampüs'))));
  },
};

// ---------------------------------------------------------------- game lifecycle
async function startGame(gameId, mode = 'egitim') {
  const found = findGame(gameId);
  if (!found || game) return;
  const qMode = new URLSearchParams(location.search).get('mod');
  const activeMode = qMode === 'yarisma' ? 'yarisma' : (qMode === 'egitim' ? 'egitim' : mode);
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
    renderer, env: envTex, profile: getProfile(), config: found.game, mode: activeMode,
    onExit: () => endGame(null),
    onFinish: result => endGame({ ...result, mode: activeMode }, performance.now() - startedAt),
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
