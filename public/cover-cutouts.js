const themes = {
  day: {
    file: '/media/day-graffiti-v3.webp',
    parts: [{
      pivot: [1688, 624], swing: .089, phase: .4,
      outline: [[1673,615],[1694,619],[1714,633],[1733,638],[1753,649],[1780,657],[1817,653],
        [1807,664],[1782,668],[1751,666],[1766,679],[1739,673],[1717,661],[1694,646],[1681,633]],
      matte: (r, g, b) => Math.max(r, g, b) < 122
    }, {
      // The pointing index finger hinges at the first visible joint.
      pivot: [1600, 854], swing: -.155, phase: .58, tap: true,
      outline: [[1606,841],[1603,851],[1598,863],[1592,870],[1579,879],[1568,893],
        [1557,900],[1544,902],[1538,898],[1540,884],[1552,868],[1571,858],[1589,849]],
      matte: (r, g, b) => r > 96 && r >= g + 3 && r >= b + 9
    }, {
      // Only the cat's raised forepaw moves, with the wrist fixed.
      pivot: [1556, 1205], swing: -.15, phase: -.22, tap: true,
      outline: [[1544,1208],[1562,1192],[1584,1179],[1615,1162],[1632,1164],[1640,1171],
        [1642,1183],[1635,1197],[1626,1207],[1609,1217],[1587,1225],[1566,1226]],
      matte: (r, g, b) => r >= b + 6 && r > 56 && g > 42
    }]
  },
  dusk: {
    file: '/media/dusk-ginkgo-4k.webp',
    parts: [{
      pivot: [1136, 1139], swing: .085, phase: .2,
      outline: [[1129,1148],[1147,1120],[1170,1096],[1195,1083],[1209,1082],[1221,1095],
        [1234,1116],[1218,1108],[1194,1114],[1174,1128],[1156,1150],[1143,1157]],
      matte: (r, g, b) => r - g > 13 && g - b > 7
    }, {
      pivot: [3380, 1119], swing: .098, phase: -1,
      outline: [[3362,1105],[3380,1109],[3408,1118],[3440,1125],[3484,1128],[3511,1118],
        [3500,1133],[3481,1138],[3504,1150],[3467,1147],[3484,1173],[3478,1198],
        [3452,1168],[3430,1155],[3405,1146],[3384,1132]],
      matte: (r, g, b) => b - r > 14 && g - r > 8
    }, {
      // Pick the flared hem only, leaving the legs and the fitted waist still.
      pivot: [1254, 1487], swing: .074, phase: -.55,
      outline: [[1208,1521],[1239,1495],[1271,1474],[1303,1453],[1321,1448],[1336,1464],
        [1340,1487],[1337,1515],[1327,1539],[1314,1554],[1292,1564],[1275,1569],
        [1255,1566],[1229,1557],[1208,1548],[1196,1542]],
      matte: (r, g, b) => b - r > 30 && g - r > 23
    }, {
      pivot: [3430, 1427], swing: .067, phase: -1.75,
      outline: [[3411,1437],[3433,1426],[3482,1417],[3514,1427],[3506,1459],[3490,1488],
        [3470,1509],[3447,1516],[3401,1517],[3369,1518],[3361,1508],[3377,1486]],
      matte: (r, g, b) => b - r > 29 && g - r > 21
    }]
  }
};

function surface(width, height) {
  return new OffscreenCanvas(width, height);
}

function nearestExposed(mask, width, height) {
  const count = width * height;
  const source = new Int32Array(count).fill(-1);
  const queue = new Int32Array(count);
  let end = 0;
  for (let index = 0; index < count; index++) {
    if (mask[index] !== 0) continue;
    source[index] = index;
    queue[end++] = index;
  }
  function visit(next, donor) {
    if (source[next] !== -1) return;
    source[next] = donor;
    queue[end++] = next;
  }
  for (let step = 0; step < end; step++) {
    const index = queue[step];
    const donor = source[index];
    if (index % width > 0) visit(index - 1, donor);
    if (index % width < width - 1) visit(index + 1, donor);
    if (index >= width) visit(index - width, donor);
    if (index + width < count) visit(index + width, donor);
  }
  return source;
}

function extract(image, part) {
  const xs = part.outline.map(([x]) => x);
  const ys = part.outline.map(([, y]) => y);
  const left = Math.min(...xs) - 3;
  const top = Math.min(...ys) - 3;
  const width = Math.max(...xs) - left + 4;
  const height = Math.max(...ys) - top + 4;
  const cutout = surface(width, height);
  const repair = surface(width, height);
  const ctx = cutout.getContext('2d', { willReadFrequently: true });
  const fill = repair.getContext('2d', { willReadFrequently: true });
  const contour = new Path2D();
  part.outline.forEach(([x, y], index) => index ? contour.lineTo(x - left, y - top) : contour.moveTo(x - left, y - top));
  contour.closePath();
  fill.fill(contour);
  const silhouette = fill.getImageData(0, 0, width, height).data;
  ctx.drawImage(image, left, top, width, height, 0, 0, width, height);
  const original = ctx.getImageData(0, 0, width, height);
  const foreground = ctx.createImageData(width, height);
  const background = fill.createImageData(width, height);
  const mask = new Uint8Array(width * height);
  for (let index = 0; index < mask.length; index++) {
    const pixel = index * 4;
    const [r, g, b] = original.data.subarray(pixel, pixel + 3);
    if (part.matte(r, g, b)) mask[index] = silhouette[pixel + 3];
  }
  // Fill the narrow strip that becomes visible when the transparent piece swings.
  const donor = nearestExposed(mask, width, height);
  for (let index = 0; index < mask.length; index++) {
    if (!mask[index]) continue;
    const pixel = index * 4;
    const replacement = donor[index] * 4;
    foreground.data.set(original.data.subarray(pixel, pixel + 3), pixel);
    foreground.data[pixel + 3] = mask[index];
    background.data.set(original.data.subarray(replacement, replacement + 3), pixel);
    background.data[pixel + 3] = mask[index];
  }
  ctx.putImageData(foreground, 0, 0);
  fill.putImageData(background, 0, 0);
  const margin = Math.ceil(Math.hypot(width, height) * Math.abs(part.swing)) + 3;
  return { ...part, left, top, width, height, margin, cutout, repair };
}

export function createCoverCutouts(canvas, artwork) {
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof OffscreenCanvas === 'undefined') return null;
  const cache = new Map();
  let current;
  let scene;
  let layout;

  function resize() {
    if (!scene) return;
    const { width, height } = artwork.getBoundingClientRect();
    if (!width || !height) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const pixelWidth = Math.ceil(width * dpr);
    const pixelHeight = Math.ceil(height * dpr);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    const css = getComputedStyle(artwork);
    const scale = Math.max(width / scene.width, height / scene.height);
    layout = { dpr, scale, x: (width - scene.width * scale) * parseFloat(css.backgroundPositionX) / 100,
      y: (height - scene.height * scale) * parseFloat(css.backgroundPositionY) / 100 };
    clear();
  }

  function clear() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function setTheme(theme) {
    if (theme === current) return;
    current = theme;
    scene = undefined;
    layout = undefined;
    clear();
    delete canvas.dataset.layers;
    const spec = themes[theme];
    if (!spec) return;
    if (!cache.has(theme)) {
      const image = new Image();
      image.src = spec.file;
      cache.set(theme, image.decode().then(() => ({ width: image.naturalWidth, height: image.naturalHeight,
        parts: spec.parts.map(part => extract(image, part)) })).catch(error => {
        cache.delete(theme);
        console.warn('封面活动图层加载失败。', error);
      }));
    }
    cache.get(theme).then(result => {
      if (current !== theme || !result) return;
      scene = result;
      canvas.dataset.layers = String(result.parts.length);
      resize();
    });
  }

  function render(time) {
    if (!scene || !layout) return;
    const { scale, dpr, x, y } = layout;
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, x * dpr, y * dpr);
    for (const { left, top, width, height, margin } of scene.parts) {
      ctx.clearRect(left - margin, top - margin, width + margin * 2, height + margin * 2);
    }
    for (const part of scene.parts) {
      const { pivot: [px, py], phase, swing, tap, cutout, repair, left, top } = part;
      const gust = tap ? Math.max(0, Math.sin(time * 1.32 + phase)) ** 4
        : .75 * Math.sin(time * 1.8 + phase) + .25 * Math.sin(time * 2.93 + phase);
      ctx.drawImage(repair, left, top);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(swing * gust);
      ctx.drawImage(cutout, left - px, top - py);
      ctx.restore();
    }
  }

  return { setTheme, resize, render };
}
