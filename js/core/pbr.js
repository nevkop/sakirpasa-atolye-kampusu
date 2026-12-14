// Procedural PBR texture, HDR environment, sky dome & sculptural 3D geometry library.
// Zero external assets — runs cleanly on static GitHub Pages with Three.js r170.
import * as THREE from 'three';

const cache = new Map();

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeTex(canvas, { repeat = [1, 1], srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

function mkCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, g: c.getContext('2d') };
}

// ------------------------------------------------------------------ PBR Texture Sets
// Each returns { map, bumpMap, roughnessMap } (cached by key)
export function getPBR(kind, rx = 1, ry = rx) {
  const key = `${kind}:${rx}:${ry}`;
  if (cache.has(key)) return cache.get(key);
  let res;
  if (kind === 'oak') res = genOak(rx, ry);
  else if (kind === 'plaster') res = genPlaster(rx, ry);
  else if (kind === 'subway') res = genSubwayTile(rx, ry);
  else if (kind === 'balconyTile') res = genBalconyTile(rx, ry);
  else if (kind === 'quartz') res = genQuartz(rx, ry);
  else if (kind === 'brushedSteel') res = genBrushedSteel(rx, ry);
  else if (kind === 'hotSteel') res = genHotSteel(rx, ry);
  else if (kind === 'concrete') res = genConcrete(rx, ry);
  else if (kind === 'paver') res = genPaver(rx, ry);
  else if (kind === 'corrugated') res = genCorrugated(rx, ry);
  else if (kind === 'fabric') res = genFabric(rx, ry);
  else if (kind === 'rug') res = genRug(rx, ry);
  else if (kind === 'grass') res = genGrass(rx, ry);
  else if (kind === 'bark') res = genBark(rx, ry);
  else if (kind === 'stucco') res = genStucco(rx, ry);
  else res = genConcrete(rx, ry);
  cache.set(key, res);
  return res;
}

function genOak(rx, ry) {
  const rand = seededRandom(101);
  const A = mkCanvas(512), B = mkCanvas(512), R = mkCanvas(512);
  const rows = 8, rh = 512 / rows;
  A.g.fillStyle = '#8b6642'; A.g.fillRect(0, 0, 512, 512);
  B.g.fillStyle = '#c8c8c8'; B.g.fillRect(0, 0, 512, 512);
  R.g.fillStyle = '#787878'; R.g.fillRect(0, 0, 512, 512);

  for (let r = 0; r < rows; r++) {
    const y0 = r * rh;
    let x = -rand() * 180;
    while (x < 512) {
      const w = 170 + rand() * 210;
      const base = 148 + (rand() - 0.5) * 32;
      const warm = (rand() - 0.5) * 14;
      const cr = Math.round(base + 34 + warm), cg = Math.round(base - 4 + warm * 0.5), cb = Math.round(base - 48);
      A.g.fillStyle = `rgb(${cr},${cg},${cb})`;
      A.g.fillRect(x, y0, w, rh);
      const roughVal = Math.round(92 + rand() * 34);
      R.g.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
      R.g.fillRect(x, y0, w, rh);
      B.g.fillStyle = `rgb(${195 + Math.round(rand() * 20)},${195 + Math.round(rand() * 20)},${195 + Math.round(rand() * 20)})`;
      B.g.fillRect(x, y0, w, rh);

      // wood grain fibers
      for (let i = 0; i < 26; i++) {
        const yy = y0 + rand() * rh;
        const alpha = 0.05 + rand() * 0.12;
        const dark = rand() < 0.72;
        A.g.strokeStyle = dark ? `rgba(65,38,16,${alpha})` : `rgba(235,200,155,${alpha * 0.65})`;
        A.g.lineWidth = 0.8 + rand() * 1.6;
        A.g.beginPath();
        A.g.moveTo(x, yy);
        const c1 = yy + (rand() - 0.5) * 7, c2 = yy + (rand() - 0.5) * 7;
        A.g.bezierCurveTo(x + w * 0.33, c1, x + w * 0.66, c2, x + w, yy + (rand() - 0.5) * 4);
        A.g.stroke();

        B.g.strokeStyle = dark ? `rgba(110,110,110,${alpha * 0.8})` : `rgba(240,240,240,${alpha * 0.5})`;
        B.g.lineWidth = 1;
        B.g.beginPath(); B.g.moveTo(x, yy); B.g.lineTo(x + w, yy); B.g.stroke();
      }
      // occasional subtle wood knot
      if (rand() < 0.25) {
        const kx = x + 30 + rand() * Math.max(20, w - 60), ky = y0 + 14 + rand() * (rh - 28);
        const gr = A.g.createRadialGradient(kx, ky, 1, kx, ky, 7);
        gr.addColorStop(0, 'rgba(52,30,12,0.55)'); gr.addColorStop(1, 'rgba(52,30,12,0)');
        A.g.fillStyle = gr; A.g.fillRect(kx - 8, ky - 8, 16, 16);
      }
      // beveled plank joint
      A.g.fillStyle = 'rgba(38,22,10,0.68)'; A.g.fillRect(x, y0, 2, rh);
      B.g.fillStyle = '#222'; B.g.fillRect(x, y0, 2.5, rh);
      R.g.fillStyle = '#e8e8e8'; R.g.fillRect(x, y0, 2.5, rh);
      x += w;
    }
    A.g.fillStyle = 'rgba(38,22,10,0.6)'; A.g.fillRect(0, y0, 512, 2);
    B.g.fillStyle = '#1d1d1d'; B.g.fillRect(0, y0, 512, 2.5);
    R.g.fillStyle = '#ebebeb'; R.g.fillRect(0, y0, 512, 2.5);
  }
  return {
    map: makeTex(A.c, { repeat: [rx, ry], srgb: true }),
    bumpMap: makeTex(B.c, { repeat: [rx, ry], srgb: false }),
    roughnessMap: makeTex(R.c, { repeat: [rx, ry], srgb: false }),
  };
}

function genPlaster(rx, ry) {
  const rand = seededRandom(202);
  const A = mkCanvas(512), B = mkCanvas(512);
  A.g.fillStyle = '#ece7de'; A.g.fillRect(0, 0, 512, 512);
  B.g.fillStyle = '#808080'; B.g.fillRect(0, 0, 512, 512);
  // soft trowel clouds
  for (let i = 0; i < 160; i++) {
    const x = rand() * 512, y = rand() * 512, rad = 18 + rand() * 55;
    const gr = A.g.createRadialGradient(x, y, 0, x, y, rad);
    const l = rand() < 0.5 ? '255,252,245' : '212,204,190';
    gr.addColorStop(0, `rgba(${l},0.08)`); gr.addColorStop(1, `rgba(${l},0)`);
    A.g.fillStyle = gr; A.g.fillRect(x - rad, y - rad, rad * 2, rad * 2);

    const gb = B.g.createRadialGradient(x, y, 0, x, y, rad * 0.7);
    const v = rand() < 0.5 ? '170,170,170' : '90,90,90';
    gb.addColorStop(0, `rgba(${v},0.16)`); gb.addColorStop(1, `rgba(${v},0)`);
    B.g.fillStyle = gb; B.g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // fine plaster grain
  const img = B.g.getImageData(0, 0, 512, 512), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * 26;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  B.g.putImageData(img, 0, 0);
  return {
    map: makeTex(A.c, { repeat: [rx, ry], srgb: true }),
    bumpMap: makeTex(B.c, { repeat: [rx, ry], srgb: false }),
  };
}

function genSubwayTile(rx, ry) {
  const rand = seededRandom(303);
  const A = mkCanvas(512), B = mkCanvas(512), R = mkCanvas(512);
  // grout background
  A.g.fillStyle = '#c5ccd0'; A.g.fillRect(0, 0, 512, 512);
  B.g.fillStyle = '#303030'; B.g.fillRect(0, 0, 512, 512);
  R.g.fillStyle = '#e5e5e5'; R.g.fillRect(0, 0, 512, 512);

  const cols = 4, rows = 8, tw = 512 / cols, th = 512 / rows, gap = 4;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (tw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * tw + off + gap / 2, y = r * th + gap / 2, w = tw - gap, h = th - gap;
      const shade = 240 + Math.round((rand() - 0.5) * 10);
      const gr = A.g.createLinearGradient(x, y, x, y + h);
      gr.addColorStop(0, `rgb(${shade + 4},${shade + 6},${shade + 7})`);
      gr.addColorStop(1, `rgb(${shade - 7},${shade - 4},${shade - 2})`);
      A.g.fillStyle = gr; A.g.fillRect(x, y, w, h);
      // glossy bevel edge on bump
      B.g.fillStyle = '#dcdcdc'; B.g.fillRect(x, y, w, h);
      B.g.fillStyle = '#ffffff'; B.g.fillRect(x + 3, y + 3, w - 6, h - 6);
      // ceramic gloss (very low roughness)
      R.g.fillStyle = '#242424'; R.g.fillRect(x, y, w, h);
    }
  }
  return {
    map: makeTex(A.c, { repeat: [rx, ry], srgb: true }),
    bumpMap: makeTex(B.c, { repeat: [rx, ry], srgb: false }),
    roughnessMap: makeTex(R.c, { repeat: [rx, ry], srgb: false }),
  };
}

function genBalconyTile(rx, ry) {
  const rand = seededRandom(355);
  const A = mkCanvas(512), B = mkCanvas(512), R = mkCanvas(512);
  A.g.fillStyle = '#75716b'; A.g.fillRect(0, 0, 512, 512);
  B.g.fillStyle = '#282828'; B.g.fillRect(0, 0, 512, 512);
  R.g.fillStyle = '#e0e0e0'; R.g.fillRect(0, 0, 512, 512);
  const n = 4, s = 512 / n, gap = 5;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const x = c * s + gap / 2, y = r * s + gap / 2, w = s - gap;
    const base = 165 + Math.round((rand() - 0.5) * 18);
    A.g.fillStyle = `rgb(${base + 4},${base},${base - 6})`; A.g.fillRect(x, y, w, w);
    for (let k = 0; k < 24; k++) {
      const px = x + rand() * w, py = y + rand() * w, pr = 4 + rand() * 14;
      A.g.fillStyle = rand() < 0.5 ? 'rgba(90,85,78,0.08)' : 'rgba(235,230,222,0.08)';
      A.g.fillRect(px, py, pr, pr);
    }
    B.g.fillStyle = '#c8c8c8'; B.g.fillRect(x, y, w, w);
    R.g.fillStyle = '#9c9c9c'; R.g.fillRect(x, y, w, w);
  }
  return {
    map: makeTex(A.c, { repeat: [rx, ry], srgb: true }),
    bumpMap: makeTex(B.c, { repeat: [rx, ry], srgb: false }),
    roughnessMap: makeTex(R.c, { repeat: [rx, ry], srgb: false }),
  };
}

function genQuartz(rx, ry) {
  const rand = seededRandom(404);
  const A = mkCanvas(512), R = mkCanvas(512);
  A.g.fillStyle = '#2e3135'; A.g.fillRect(0, 0, 512, 512);
  R.g.fillStyle = '#424242'; R.g.fillRect(0, 0, 512, 512);
  // mineral clouds
  for (let i = 0; i < 90; i++) {
    const x = rand() * 512, y = rand() * 512, r = 10 + rand() * 40;
    const gr = A.g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rand() < 0.5 ? 'rgba(72,76,82,0.18)' : 'rgba(20,22,25,0.22)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    A.g.fillStyle = gr; A.g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // quartz mica flecks
  for (let i = 0; i < 2400; i++) {
    const x = rand() * 512, y = rand() * 512, sz = 0.8 + rand() * 2.2;
    const bright = rand() < 0.35;
    A.g.fillStyle = bright ? `rgba(210,215,222,${0.25 + rand() * 0.45})` : `rgba(12,13,15,${0.3 + rand() * 0.4})`;
    A.g.fillRect(x, y, sz, sz);
    if (bright) { R.g.fillStyle = '#181818'; R.g.fillRect(x, y, sz, sz); }
  }
  return {
    map: makeTex(A.c, { repeat: [rx, ry], srgb: true }),
    roughnessMap: makeTex(R.c, { repeat: [rx, ry], srgb: false }),
  };
}

function genBrushedSteel(rx, ry) {
  const rand = seededRandom(505);
  const A = mkCanvas(512), B = mkCanvas(512), R = mkCanvas(512);
  A.g.fillStyle = '#cfd4da'; A.g.fillRect(0, 0, 512, 512);
  B.g.fillStyle = '#808080'; B.g.fillRect(0, 0, 512, 512);
  R.g.fillStyle = '#525252'; R.g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    const y = rand() * 512, x = rand() * 512, len = 40 + rand() * 220;
    const hi = rand() < 0.5;
    A.g.fillStyle = hi ? 'rgba(255,255,255,0.12)' : 'rgba(95,102,112,0.12)';
    A.g.fillRect(x, y, len, 1);
    B.g.fillStyle = hi ? 'rgba(210,210,210,0.22)' : 'rgba(60,60,60,0.22)';
    B.g.fillRect(x, y, len, 1);
    R.g.fillStyle = hi ? 'rgba(60,60,60,0.25)' : 'rgba(115,115,115,0.25)';
    R.g.fillRect(x, y, len, 1);
  }
  return {
    map: makeTex(A.c, { repeat: [rx, ry], srgb: true }),
    bumpMap: makeTex(B.c, { repeat: [rx, ry], srgb: false }),
    roughnessMap: makeTex(R.c, { repeat: [rx, ry], srgb: false }),
  };
}

function genHotSteel(rx, ry) {
  const rand = seededRandom(606);
  const A = mkCanvas(512), B = mkCanvas(512), R = mkCanvas(512);
  A.g.fillStyle = '#6d737c'; A.g.fillRect(0, 0, 512, 512);
  B.g.fillStyle = '#808080'; B.g.fillRect(0, 0, 512, 512);
  R.g.fillStyle = '#8a8a8a'; R.g.fillRect(0, 0, 512, 512);
  // mill scale oxidation patches
  for (let i = 0; i < 140; i++) {
    const x = rand() * 512, y = rand() * 512, r = 12 + rand() * 48;
    const gr = A.g.createRadialGradient(x, y, 0, x, y, r);
    const dark = rand() < 0.6;
    gr.addColorStop(0, dark ? 'rgba(55,60,68,0.28)' : 'rgba(150,156,164,0.22)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    A.g.fillStyle = gr; A.g.fillRect(x - r, y - r, r * 2, r * 2);

    const grR = R.g.createRadialGradient(x, y, 0, x, y, r);
    grR.addColorStop(0, dark ? 'rgba(170,170,170,0.35)' : 'rgba(70,70,70,0.3)');
    grR.addColorStop(1, 'rgba(0,0,0,0)');
    R.g.fillStyle = grR; R.g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // directional roll marks + grinder scratches
  for (let i = 0; i < 700; i++) {
    const x = rand() * 512, y = rand() * 512, l = 15 + rand() * 90;
    A.g.fillStyle = rand() < 0.4 ? 'rgba(215,220,228,0.14)' : 'rgba(35,38,44,0.15)';
    A.g.fillRect(x, y, l, 1);
    B.g.fillStyle = rand() < 0.5 ? 'rgba(210,210,210,0.2)' : 'rgba(45,45,45,0.2)';
    B.g.fillRect(x, y, l, 1);
  }
  return {
    map: makeTex(A.c, { repeat: [rx, ry], srgb: true }),
    bumpMap: makeTex(B.c, { repeat: [rx, ry], srgb: false }),
    roughnessMap: makeTex(R.c, { repeat: [rx, ry], srgb: false }),
  };
}

function genConcrete(rx, ry) {
  const rand = seededRandom(707);
  const A = mkCanvas(512), B = mkCanvas(512), R = mkCanvas(512);
  A.g.fillStyle = '#90908c'; A.g.fillRect(0, 0, 512, 512);
  B.g.fillStyle = '#808080'; B.g.fillRect(0, 0, 512, 512);
  R.g.fillStyle = '#d2d2d2'; R.g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) {
    const x = rand() * 512, y = rand() * 512, r = 10 + rand() * 52;
    const gr = A.g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rand() < 0.55 ? 'rgba(72,72,68,0.18)' : 'rgba(208,206,198,0.16)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    A.g.fillStyle = gr; A.g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const img = B.g.getImageData(0, 0, 512, 512), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * 65;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  B.g.putImageData(img, 0, 0);
  // expansion joints
  A.g.strokeStyle = 'rgba(42,42,40,0.42)'; A.g.lineWidth = 2;
  A.g.strokeRect(1, 1, 510, 510);
  B.g.strokeStyle = '#1a1a1a'; B.g.lineWidth = 3;
  B.g.strokeRect(1, 1, 510, 510);
  return {
    map: makeTex(A.c, { repeat: [rx, ry], srgb: true }),
    bumpMap: makeTex(B.c, { repeat: [rx, ry], srgb: false }),
    roughnessMap: makeTex(R.c, { repeat: [rx, ry], srgb: false }),
  };
}

function genPaver(rx, ry) {
  const rand = seededRandom(808);
  const A = mkCanvas(512), B = mkCanvas(512);
  A.g.fillStyle = '#5c5852'; A.g.fillRect(0, 0, 512, 512);
  B.g.fillStyle = '#252525'; B.g.fillRect(0, 0, 512, 512);
  const cols = 8, rows = 16, pw = 512 / cols, ph = 512 / rows, g = 3;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (pw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * pw + off + g / 2, y = r * ph + g / 2, w = pw - g, h = ph - g;
      const v = 148 + Math.round((rand() - 0.5) * 32);
      const warm = rand() < 0.28 ? 10 : 0;
      A.g.fillStyle = `rgb(${v + warm},${v - 2},${v - 8 - warm * 0.4})`;
      A.g.fillRect(x, y, w, h);
      B.g.fillStyle = `rgb(${180 + Math.round(rand() * 45)},${180 + Math.round(rand() * 45)},${180 + Math.round(rand() * 45)})`;
      B.g.fillRect(x, y, w, h);
    }
  }
  return {
    map: makeTex(A.c, { repeat: [rx, ry], srgb: true }),
    bumpMap: makeTex(B.c, { repeat: [rx, ry], srgb: false }),
  };
}

function genCorrugated(rx, ry) {
  const A = mkCanvas(256), B = mkCanvas(256), R = mkCanvas(256);
  for (let x = 0; x < 256; x++) {
    const s = Math.sin((x / 256) * Math.PI * 16) * 0.5 + 0.5;
    const c = Math.round(168 + s * 46);
    const b = Math.round(35 + s * 210);
    const r = Math.round(135 - s * 55);
    A.g.fillStyle = `rgb(${c},${c + 4},${c + 9})`; A.g.fillRect(x, 0, 1, 256);
    B.g.fillStyle = `rgb(${b},${b},${b})`; B.g.fillRect(x, 0, 1, 256);
    R.g.fillStyle = `rgb(${r},${r},${r})`; R.g.fillRect(x, 0, 1, 256);
  }
  return {
    map: makeTex(A.c, { repeat: [rx, ry], srgb: true }),
    bumpMap: makeTex(B.c, { repeat: [rx, ry], srgb: false }),
    roughnessMap: makeTex(R.c, { repeat: [rx, ry], srgb: false }),
  };
}

function genFabric(rx, ry) {
  const rand = seededRandom(909);
  const A = mkCanvas(256), B = mkCanvas(256);
  A.g.fillStyle = '#c8c8c8'; A.g.fillRect(0, 0, 256, 256);
  B.g.fillStyle = '#808080'; B.g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      const checker = ((x + y) / 4) % 2 === 0;
      const v = (checker ? 210 : 184) + Math.round((rand() - 0.5) * 18);
      A.g.fillStyle = `rgb(${v},${v},${v})`; A.g.fillRect(x, y, 4, 4);
      const bv = checker ? 180 : 95;
      B.g.fillStyle = `rgb(${bv},${bv},${bv})`; B.g.fillRect(x, y, 4, 4);
    }
  }
  return {
    map: makeTex(A.c, { repeat: [rx, ry], srgb: true }),
    bumpMap: makeTex(B.c, { repeat: [rx, ry], srgb: false }),
  };
}

function genRug(rx, ry) {
  const rand = seededRandom(920);
  const A = mkCanvas(512), B = mkCanvas(512);
  A.g.fillStyle = '#d6cfc4'; A.g.fillRect(0, 0, 512, 512);
  // modern geometric woven rug border & diamond motif
  A.g.strokeStyle = '#3c4a5c'; A.g.lineWidth = 18; A.g.strokeRect(24, 24, 464, 464);
  A.g.strokeStyle = '#b45c43'; A.g.lineWidth = 6; A.g.strokeRect(44, 44, 424, 424);
  A.g.strokeStyle = 'rgba(60,74,92,0.45)'; A.g.lineWidth = 4;
  for (let y = 84; y < 440; y += 72) {
    for (let x = 84; x < 440; x += 72) {
      A.g.beginPath(); A.g.moveTo(x, y - 24); A.g.lineTo(x + 24, y); A.g.lineTo(x, y + 24); A.g.lineTo(x - 24, y); A.g.closePath(); A.g.stroke();
    }
  }
  // weave texture
  const imgA = A.g.getImageData(0, 0, 512, 512), dA = imgA.data;
  const imgB = B.g.createImageData(512, 512), dB = imgB.data;
  for (let i = 0; i < dA.length; i += 4) {
    const n = (rand() - 0.5) * 28;
    dA[i] += n; dA[i + 1] += n; dA[i + 2] += n;
    const bv = 128 + n * 2.5;
    dB[i] = dB[i + 1] = dB[i + 2] = bv; dB[i + 3] = 255;
  }
  A.g.putImageData(imgA, 0, 0); B.g.putImageData(imgB, 0, 0);
  return {
    map: makeTex(A.c, { repeat: [rx, ry], srgb: true }),
    bumpMap: makeTex(B.c, { repeat: [rx, ry], srgb: false }),
  };
}

function genGrass(rx, ry) {
  const rand = seededRandom(1101);
  const A = mkCanvas(512), B = mkCanvas(512);
  A.g.fillStyle = '#4e7e3c'; A.g.fillRect(0, 0, 512, 512);
  B.g.fillStyle = '#808080'; B.g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 120; i++) {
    const x = rand() * 512, y = rand() * 512, r = 18 + rand() * 60;
    const gr = A.g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rand() < 0.5 ? 'rgba(112,155,70,0.22)' : 'rgba(48,88,36,0.22)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    A.g.fillStyle = gr; A.g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 5500; i++) {
    const x = rand() * 512, y = rand() * 512;
    A.g.fillStyle = rand() < 0.5 ? 'rgba(128,170,76,0.35)' : 'rgba(38,72,28,0.35)';
    A.g.fillRect(x, y, 1.5, 4 + rand() * 4);
    B.g.fillStyle = rand() < 0.5 ? 'rgba(220,220,220,0.3)' : 'rgba(50,50,50,0.3)';
    B.g.fillRect(x, y, 2, 4);
  }
  return {
    map: makeTex(A.c, { repeat: [rx, ry], srgb: true }),
    bumpMap: makeTex(B.c, { repeat: [rx, ry], srgb: false }),
  };
}

function genBark(rx, ry) {
  const rand = seededRandom(1202);
  const A = mkCanvas(256), B = mkCanvas(256);
  A.g.fillStyle = '#5c4330'; A.g.fillRect(0, 0, 256, 256);
  B.g.fillStyle = '#808080'; B.g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = rand() * 256, y = rand() * 256, h = 18 + rand() * 64, w = 2 + rand() * 4;
    const dark = rand() < 0.55;
    A.g.fillStyle = dark ? 'rgba(42,28,18,0.45)' : 'rgba(124,96,72,0.32)';
    A.g.fillRect(x, y, w, h);
    B.g.fillStyle = dark ? 'rgba(35,35,35,0.55)' : 'rgba(220,220,220,0.45)';
    B.g.fillRect(x, y, w, h);
  }
  return {
    map: makeTex(A.c, { repeat: [rx, ry], srgb: true }),
    bumpMap: makeTex(B.c, { repeat: [rx, ry], srgb: false }),
  };
}

function genStucco(rx, ry) {
  const rand = seededRandom(1303);
  const A = mkCanvas(512), B = mkCanvas(512);
  A.g.fillStyle = '#e7dfd1'; A.g.fillRect(0, 0, 512, 512);
  B.g.fillStyle = '#808080'; B.g.fillRect(0, 0, 512, 512);
  const imgA = A.g.getImageData(0, 0, 512, 512), dA = imgA.data;
  const imgB = B.g.getImageData(0, 0, 512, 512), dB = imgB.data;
  for (let i = 0; i < dA.length; i += 4) {
    const n = (rand() - 0.5) * 18;
    dA[i] += n; dA[i + 1] += n; dA[i + 2] += n;
    dB[i] += n * 2.8; dB[i + 1] += n * 2.8; dB[i + 2] += n * 2.8;
  }
  A.g.putImageData(imgA, 0, 0); B.g.putImageData(imgB, 0, 0);
  return {
    map: makeTex(A.c, { repeat: [rx, ry], srgb: true }),
    bumpMap: makeTex(B.c, { repeat: [rx, ry], srgb: false }),
  };
}

// ------------------------------------------------------------------ Procedural HDR PMREM Environments
const envCache = new Map();
export function getEnv(renderer, preset = 'apartment') {
  if (envCache.has(preset)) return envCache.get(preset);
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const s = new THREE.Scene();

  const panel = (w, h, color, intensity, pos, look = [0, 0, 0]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide })
    );
    m.position.set(...pos); m.lookAt(...look); s.add(m);
  };

  if (preset === 'outdoor') {
    s.background = new THREE.Color(0x88bce8);
    // sky dome + sun + ground bounce
    panel(40, 40, 0x76b2eb, 1.3, [0, 18, 0]);
    panel(40, 40, 0x6f6858, 0.55, [0, -14, 0]);
    panel(6, 6, 0xfff5dc, 9.5, [14, 16, 10]); // sun disc
    panel(24, 12, 0xd8ecff, 1.8, [-18, 6, -12]);
    panel(24, 12, 0xffe4c4, 1.2, [18, 5, -14]);
  } else if (preset === 'apartment') {
    s.background = new THREE.Color(0x524b43);
    panel(20, 20, 0xf2ece2, 0.9, [0, 10, 0]); // warm ceiling
    panel(20, 20, 0x8b6a48, 0.55, [0, -10, 0]); // oak floor bounce
    panel(8, 6, 0xfff7e8, 5.2, [9, 3, -5]); // bright window softbox
    panel(6, 8, 0xd8ecff, 4.4, [10, 2, 2]); // balcony door daylight
    panel(5, 5, 0xffdfaa, 3.2, [0, 9.5, 0]); // overhead pendant light
    panel(9, 2.2, 0xfff2da, 2.6, [-7, 2.5, -7]); // under-cabinet kitchen strip
    panel(14, 8, 0xd6cfc2, 0.7, [-10, 1, 4]); // plaster wall bounce
  } else if (preset === 'workshop') {
    // Bright industrial shop environment so brushed/machined steel reflects crisp highlights instead of black!
    s.background = new THREE.Color(0x525a66);
    panel(22, 22, 0x9aa4b2, 1.35, [0, 12, 0]);       // bright shop ceiling bounce
    panel(14, 4, 0xf2f7ff, 5.8, [0, 9.5, 0]);        // main overhead LED high-bay bank
    panel(10, 3.5, 0xfff0d8, 4.4, [-8, 6, 4]);       // warm left shop bank
    panel(10, 3.5, 0xd8eaff, 4.0, [8, 6, 3]);        // cool right shop bank
    panel(14, 6, 0xc8d2de, 2.2, [0, 4, 10]);         // front studio fill for camera-facing bevels
    panel(14, 6, 0x8f98a6, 1.5, [0, 4, -10]);        // rear booth wall bounce
    panel(18, 18, 0x454a52, 0.7, [0, -9, 0]);        // concrete floor bounce
  }

  const tex = pmrem.fromScene(s, 0.035).texture;
  pmrem.dispose();
  envCache.set(preset, tex);
  return tex;
}

// ------------------------------------------------------------------ Atmospheric Sky Dome (Shader)
export function createSkyDome({ sunDir = new THREE.Vector3(0.55, 0.65, 0.5).normalize(), radius = 130 } = {}) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDir.clone().normalize() },
      uTop: { value: new THREE.Color(0x2a69b8) },
      uMid: { value: new THREE.Color(0x7cb7e8) },
      uHor: { value: new THREE.Color(0xe6eff7) },
      uSun: { value: new THREE.Color(0xfff5db) },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir, uTop, uMid, uHor, uSun;
      uniform float uTime;
      varying vec3 vWorld;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
      }
      float fbm(vec2 p){
        float v = 0.0, a = 0.5;
        for(int i=0;i<4;i++){ v += a*noise(p); p *= 2.04; a *= 0.5; }
        return v;
      }
      void main() {
        vec3 d = normalize(vWorld);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.24, h));
        col = mix(col, uTop, smoothstep(0.18, 0.85, h));
        float sunAmt = max(dot(d, uSunDir), 0.0);
        col += uSun * pow(sunAmt, 8.0) * 0.22;
        col += uSun * pow(sunAmt, 160.0) * 1.4;
        if (d.y > 0.03) {
          vec2 uv = d.xz / (d.y + 0.16) * 1.15 + vec2(uTime * 0.008, uTime * 0.004);
          float cl = fbm(uv * 1.6);
          float mask = smoothstep(0.47, 0.74, cl) * smoothstep(0.03, 0.25, d.y) * 0.85;
          vec3 cloudCol = mix(vec3(0.84, 0.88, 0.94), vec3(1.0, 0.98, 0.94), pow(sunAmt, 2.0) * 0.6 + 0.4);
          col = mix(col, cloudCol, mask);
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 36, 24), mat);
  mesh.frustumCulled = false;
  return { mesh, update: dt => { mat.uniforms.uTime.value += dt; } };
}

// ------------------------------------------------------------------ Sculptural Geometry Builders
// Smooth chamfered/rounded box (ExtrudeGeometry with bevel) centered at origin.
export function roundedBoxGeo(w, h, d, r = 0.02, segs = 3) {
  const rad = Math.min(r, w * 0.45, h * 0.45, d * 0.45);
  const hw = Math.max(0.0005, w / 2 - rad), hh = Math.max(0.0005, h / 2 - rad);
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh - rad);
  shape.lineTo(hw, -hh - rad);
  shape.quadraticCurveTo(hw + rad, -hh - rad, hw + rad, -hh);
  shape.lineTo(hw + rad, hh);
  shape.quadraticCurveTo(hw + rad, hh + rad, hw, hh + rad);
  shape.lineTo(-hw, hh + rad);
  shape.quadraticCurveTo(-hw - rad, hh + rad, -hw - rad, hh);
  shape.lineTo(-hw - rad, -hh);
  shape.quadraticCurveTo(-hw - rad, -hh - rad, -hw, -hh - rad);
  const depth = Math.max(0.0005, d - rad * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness: rad, bevelSize: rad, bevelSegments: segs, curveSegments: segs,
  });
  geo.center();
  return geo;
}

// Smooth curved pipe / flexible hose along 3D waypoints.
export function pipeGeo(points, radius = 0.012, tubularSegs = 28, radialSegs = 12) {
  const vecs = points.map(p => (p.isVector3 ? p : new THREE.Vector3(...p)));
  const curve = new THREE.CatmullRomCurve3(vecs, false, 'catmullrom', 0.25);
  return new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
}

// Soft radial ambient-occlusion contact shadow decal to ground objects on floors/ground.
let aoTex = null;
export function contactShadow(w, d, opacity = 0.36) {
  if (!aoTex) {
    const { c, g } = mkCanvas(128);
    const gr = g.createRadialGradient(64, 64, 8, 64, 64, 62);
    gr.addColorStop(0, 'rgba(10,10,14,1)');
    gr.addColorStop(0.55, 'rgba(10,10,14,0.45)');
    gr.addColorStop(1, 'rgba(10,10,14,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    aoTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  m.rotation.x = -Math.PI / 2;
  m.raycast = () => {};
  return m;
}
