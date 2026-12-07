import { createWeather } from './weather.js';

const weather = createWeather(document.getElementById('about-weather'), 'sakura');
const holder = document.querySelector('.about-art');
const original = holder.querySelector('img');
const canvas = document.getElementById('about-scene');
const ctx = canvas.getContext('2d');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
let painter;
let decodedLayers;
let prepareQueued = false;
let painting = true;
let frame = 0;
let previous = 0;
let elapsed = 0;

function decode(file) {
  const image = new Image();
  image.src = '/media/' + file;
  return image.decode().then(() => image);
}

function surface() {
  const layer = document.createElement('canvas');
  layer.width = canvas.width;
  layer.height = canvas.height;
  return layer.getContext('2d');
}

function clipped(mask) {
  const layer = surface();
  layer.drawImage(original, 0, 0);
  layer.globalCompositeOperation = 'destination-in';
  layer.drawImage(mask, 0, 0);
  return layer.canvas;
}

function makePainting(plate, branchMask, curtainMask) {
  const branch = clipped(branchMask);
  const curtain = clipped(curtainMask);
  const expandedMask = surface();
  for (const [mask, margin] of [[branchMask, 4], [curtainMask, 6]]) {
    for (const x of [-margin, 0, margin]) {
      for (const y of [-margin, 0, margin]) expandedMask.drawImage(mask, x, y);
    }
  }
  const fill = surface();
  fill.filter = 'blur(2px)';
  fill.drawImage(expandedMask.canvas, 0, 0);
  fill.filter = 'none';
  fill.globalCompositeOperation = 'source-in';
  fill.drawImage(plate, 0, 0);

  const background = surface();
  background.drawImage(original, 0, 0);
  background.drawImage(fill.canvas, 0, 0);

  return time => {
    ctx.drawImage(background.canvas, 0, 0);
    const wind = Math.sin(time * 1.10) * .70 + Math.sin(time * .47 + 1) * .30;
    for (let x = 880; x < 1368; x += 4) {
      const end = Math.pow(Math.max(0, (1320 - x) / 440), 1.3);
      const rise = (wind * 10 + Math.sin(time * 1.7 - x * .013) * 3.5) * end;
      ctx.drawImage(branch, x, 0, 4, 366, x, rise, 4, 366);
    }
    for (let y = 0; y < 678; y += 3) {
      const loose = Math.pow(y / 678, 1.5);
      const breeze = (wind * 16 + Math.sin(time * 1.7 - y * .012) * 5.5) * loose;
      ctx.drawImage(curtain, 603, y, 310, 3, 603 + breeze, y, 310, 3);
    }
  };
}

function paused() {
  try {
    const setting = localStorage.getItem('yorunote-motion-v3');
    if (setting === 'true' || setting === 'false') return setting === 'true';
  } catch {
    // Use the platform preference when storage is unavailable.
  }
  return preference.matches;
}

function tick(now) {
  const delta = previous ? Math.min(.05, (now - previous) / 1000) : 0;
  elapsed += delta;
  previous = now;
  weather?.render(delta, elapsed);
  if (painting) painter?.(elapsed);
  frame = requestAnimationFrame(tick);
}

function preparePainter() {
  if (painter || prepareQueued || !decodedLayers || document.documentElement.dataset.routeCut || paused()) return;
  prepareQueued = true;
  const prepare = () => {
    prepareQueued = false;
    if (document.documentElement.dataset.routeCut || document.hidden || paused()) return;
    canvas.width = original.naturalWidth;
    canvas.height = original.naturalHeight;
    painter = makePainting(...decodedLayers);
    decodedLayers = undefined;
    playback();
  };
  if (typeof requestIdleCallback === 'function') requestIdleCallback(prepare, { timeout: 700 });
  else setTimeout(prepare, 0);
}

function playback() {
  cancelAnimationFrame(frame);
  previous = 0;
  if (document.hidden || paused()) {
    weather?.clear();
    canvas.hidden = true;
  } else if (!document.documentElement.dataset.routeCut) {
    canvas.hidden = !painter;
    preparePainter();
    frame = requestAnimationFrame(tick);
  }
}

new IntersectionObserver(([section]) => { painting = section.isIntersecting; }).observe(holder);
addEventListener('resize', () => weather?.resize());
addEventListener('storage', event => {
  if (event.key === 'yorunote-motion-v3') playback();
});
document.addEventListener('visibilitychange', playback);
document.addEventListener('yorunote:route', playback);
preference.addEventListener('change', playback);
weather?.resize();
playback();
if (ctx) {
  Promise.all([
    original.decode(), decode('about-window-plate.webp'),
    decode('about-blossoms-mask.png'), decode('about-curtain-mask.png')
  ]).then(([, plate, branch, curtain]) => {
    decodedLayers = [plate, branch, curtain];
    preparePainter();
  }).catch(() => {
    // The existing still image remains available if an animation layer cannot be loaded.
  });
}
