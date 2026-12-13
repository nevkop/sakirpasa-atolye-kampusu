// Nickname validation + Turkish profanity filter (client side; the same list
// is enforced again in the database once Supabase is connected).

const LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '9': 'g', '@': 'a', '$': 's', '!': 'i' };
const TR = { 'ı': 'i', 'İ': 'i', 'ş': 's', 'ç': 'c', 'ğ': 'g', 'ö': 'o', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };

export function normalize(str) {
  let s = str.toLocaleLowerCase('tr-TR');
  s = s.replace(/[ışçğöüâîûİ]/g, ch => TR[ch] || ch);
  s = s.replace(/[01345789@$!]/g, ch => LEET[ch] ?? ch);
  s = s.replace(/[^a-z]/g, '');
  s = s.replace(/(.)\1+/g, '$1'); // "siiiik" -> "sik"
  return s;
}

// Matched anywhere inside the normalized nickname.
const SUBSTR = [
  'orospu', 'orosbu', 'orspu', 'siktir', 'sikerim', 'sikeyim', 'sikim', 'sikik', 'sikis', 'sikici', 'sikko',
  'yarak', 'yarrak', 'dalyarak', 'amcik', 'amina', 'aminak', 'amink', 'aminako', 'gotveren', 'gotune', 'gotun',
  'ibne', 'pezevenk', 'kahpe', 'kaltak', 'surtuk', 'yavsak', 'gavat', 'puust', 'pust', 'godos', 'kerhane',
  'anani', 'ananin', 'bacini', 'avradi', 'tasak', 'yarag', 'vajina', 'seksi', 'porno', 'fuck', 'shit',
  'bitch', 'pussy', 'nazi', 'hitler', 'kurdist', 'terorist',
];
// Matched only as the whole name (too short / too common for substring).
const EXACT = ['amk', 'aq', 'amq', 'mk', 'oc', 'got', 'pic', 'sik', 'am', 'sg', 'siq', 'ananis'];
// Names nobody should be able to take.
const RESERVED_PREFIX = ['admin', 'yonetici', 'moderator', 'sistem', 'sakirpasa'];
const RESERVED_EXACT = ['mudur', 'mudurluk', 'ogretmen', 'hoca', 'okul'];

export function validateNickname(raw) {
  const nick = (raw || '').trim().replace(/\s+/g, ' ');
  if (nick.length < 3) return { ok: false, hata: 'Takma ad en az 3 karakter olmalı.' };
  if (nick.length > 16) return { ok: false, hata: 'Takma ad en fazla 16 karakter olabilir.' };
  if (!/^[A-Za-zÇĞİÖŞÜçğıöşü0-9_ .-]+$/.test(nick)) return { ok: false, hata: 'Sadece harf, rakam, boşluk, nokta, tire ve alt çizgi kullan.' };
  if (/^\d+$/.test(nick.replace(/[ _.-]/g, ''))) return { ok: false, hata: 'Okul numarası gibi görünüyor. Kişisel bilgi değil, takma ad yaz.' };
  if (/\d{4,}/.test(nick)) return { ok: false, hata: 'Uzun rakam dizisi kullanma (numara, telefon vb. olmasın).' };
  const n = normalize(nick);
  if (EXACT.includes(n) || SUBSTR.some(w => n.includes(w))) return { ok: false, hata: 'Bu takma ad uygun değil. Başka bir ad seç.' };
  if (RESERVED_EXACT.includes(n) || RESERVED_PREFIX.some(w => n.startsWith(w))) return { ok: false, hata: 'Bu ad ayrılmış. Başka bir ad seç.' };
  return { ok: true, nick };
}
