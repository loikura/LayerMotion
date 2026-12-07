export function createWeather(canvas, style) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  let rain = style === 'rain';
  let daylight = style === 'daylight';
  let leaves = style === 'leaves';
  const blossom = new Path2D('M 0 7 C -6 3 -7 -3 -4 -7 C -1 -8 0 -5 1 -5 C 4 -9 7 -5 6 -2 C 6 2 3 6 0 7 Z');
  const leaf = new Path2D('M -1 8 C -5 4 -6 -2 -3 -5 Q -1 -7 4 -10 C 3 -5 8 -1 4 3 Q 2 6 -1 8 Z');
  const palette = ['#ed7f9e', '#f5adca', '#f8cedb', '#c86f98', '#ffebf0'];
  const autumnPalette = ['#eab86b', '#c87440', '#f4cb83', '#de9555', '#b95741'];
  let width = 0;
  let height = 0;
  let particles = [];

  function particle(initial = false) {
    const depth = Math.random();
    const colors = leaves ? autumnPalette : palette;
    return {
      x: Math.random() * (width + 130),
      y: initial ? Math.random() * height : -15 - Math.random() * 100,
      phase: Math.random() * Math.PI * 2,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - .5) * 2,
      depth,
      speed: daylight ? 4 + depth * 13 : rain ? 240 + depth * 520 : leaves ? 18 + depth * 29 : 25 + depth * 53,
      size: daylight ? .6 + depth * 2.5 : rain ? 9 + depth * 19 : leaves ? 5 + depth * 8 : 3.6 + depth * 8,
      color: colors[Math.floor(Math.random() * colors.length)]
    };
  }

  function resize(force = false) {
    const density = Math.min(devicePixelRatio || 1, 1.5);
    if (!force && width === innerWidth && height === innerHeight && canvas.width === Math.round(width * density)) return;
    width = innerWidth;
    height = innerHeight;
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    ctx.setTransform(density, 0, 0, density, 0, 0);
    const count = daylight ? Math.min(55, Math.max(20, width / 29))
      : rain ? Math.min(180, Math.max(65, width / 8.2))
      : leaves ? Math.min(39, Math.max(13, width / 39))
      : Math.min(80, Math.max(36, width / 17));
    particles = Array.from({ length: count }, () => particle(true));
  }

  function drawDrop(drop) {
    ctx.globalAlpha = .12 + drop.depth * .25;
    ctx.strokeStyle = drop.depth > .58 ? '#d2ecff' : '#8cbde9';
    ctx.lineWidth = .48 + drop.depth * .65;
    ctx.beginPath();
    ctx.moveTo(drop.x + drop.size * .29, drop.y - drop.size);
    ctx.lineTo(drop.x, drop.y);
    ctx.stroke();
  }

  function drawBlossom(petal) {
    ctx.save();
    ctx.translate(petal.x, petal.y);
    ctx.rotate(petal.angle);
    ctx.scale(petal.size / 8 * (.48 + .52 * Math.abs(Math.cos(petal.angle))), petal.size / 8);
    ctx.fillStyle = petal.color;
    ctx.globalAlpha = .4 + petal.depth * .35;
    ctx.fill(blossom);
    ctx.globalAlpha *= .35;
    ctx.strokeStyle = '#a85279';
    ctx.lineWidth = .65;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.quadraticCurveTo(-.7, 2, 2, -2);
    ctx.stroke();
    ctx.restore();
  }

  function drawMote(mote, time) {
    const gleam = .45 + .55 * Math.sin(time * 1.15 + mote.phase) ** 2;
    ctx.globalAlpha = (.17 + .55 * mote.depth) * gleam;
    ctx.fillStyle = mote.depth > .6 ? '#fffbe4' : '#ffe0a7';
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.size, 0, 2 * Math.PI);
    ctx.fill();
  }

  function drawLeaf(flake, time) {
    const turn = Math.cos(time * (1.45 + flake.depth) + flake.phase);
    const scale = flake.size / 9;
    ctx.save();
    ctx.translate(flake.x, flake.y);
    ctx.rotate(flake.angle + Math.sin(time * 1.2 + flake.phase) * .46);
    ctx.scale(scale * (.27 + .73 * Math.abs(turn)), scale);
    ctx.fillStyle = flake.color;
    ctx.globalAlpha = (.38 + flake.depth * .46) * (.75 + .25 * Math.abs(turn));
    ctx.fill(leaf);
    ctx.globalAlpha *= .54;
    ctx.strokeStyle = '#674026';
    ctx.lineWidth = .62;
    ctx.beginPath();
    ctx.moveTo(-2, 10);
    ctx.quadraticCurveTo(1, 4, 2, -5);
    ctx.moveTo(0, 5);
    ctx.lineTo(-2.7, 1.4);
    ctx.moveTo(1, 2.5);
    ctx.lineTo(3.1, .2);
    ctx.stroke();
    ctx.restore();
  }

  function setStyle(nextStyle) {
    if (nextStyle === style) return;
    style = nextStyle;
    rain = style === 'rain';
    daylight = style === 'daylight';
    leaves = style === 'leaves';
    resize(true);
  }

  function clear() {
    ctx.clearRect(0, 0, width, height);
  }

  function render(delta, time) {
    clear();
    for (let i = 0; i < particles.length; i++) {
      const flake = particles[i];
      flake.y += flake.speed * delta;
      const drift = daylight ? 8 + flake.depth * 10 + 9 * Math.sin(time * .7 + flake.phase)
        : rain ? -flake.speed * .29
        : leaves ? 13 + flake.depth * 18 + 34 * Math.sin(time * 1.05 + flake.phase)
        : 20 + flake.depth * 15 + 24 * Math.sin(time * 1.27 + flake.phase);
      flake.x += drift * delta;
      flake.angle += flake.spin * delta;
      if (flake.y > height + 42 || flake.x < -60 || flake.x > width + 140) {
        particles[i] = particle();
        continue;
      }
      if (daylight) drawMote(flake, time);
      else if (rain) drawDrop(flake);
      else if (leaves) drawLeaf(flake, time);
      else drawBlossom(flake);
    }
    ctx.globalAlpha = 1;
  }

  return { resize, render, clear, setStyle };
}
