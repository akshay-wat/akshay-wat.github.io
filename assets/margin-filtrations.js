// Her kenar uzaklık eşiğinde, her üçgen üç kenarı da mevcut olduğunda eklenir.
function polygon(n, cx, cy, radius, phase = -Math.PI / 2) {
  return Array.from({ length: n }, (_, i) => {
    const a = phase + i * 2 * Math.PI / n;
    const r = Array.isArray(radius) ? radius[i % radius.length] : radius;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

const scenes = [
  ['ring-complex', polygon(10, 80, 80, [67, 51]), '#587d70', 98, 19, 57],
  ['cluster-complex', [[80, 13], [59, 48], [101, 48], [36, 84], [124, 84], [14, 120], [57, 120], [103, 120], [146, 120]], '#9a7957', 79, 20, 49],
  ['mesh-complex', [[35, 18], [72, 18], [92, 50], [72, 82], [35, 82], [15, 50], [109, 82], [128, 50], [147, 82], [128, 114], [92, 114], [72, 146], [35, 146], [15, 114]], '#6e8a9a', 66, 25, 48],
  ['twin-complex', [[80, 80], ...polygon(5, 46, 80, 34, 0).slice(1), ...polygon(5, 114, 80, 34, Math.PI).slice(1)], '#817b96', 69, 22, 48],
  ['fan-complex', [...polygon(7, 80, 80, 65), ...polygon(7, 80, 80, 32, -Math.PI / 2 + Math.PI / 7)], '#65887d', 66, 28, 51],
  ['kite-complex', [[80, 12], [48, 45], [112, 45], [15, 80], [48, 80], [80, 80], [112, 80], [145, 80], [48, 115], [112, 115], [80, 148]], '#8f7d88', 62, 31, 48],
  ['nested-complex', [...polygon(3, 80, 80, 67), ...polygon(3, 80, 80, 39, Math.PI / 2), ...polygon(3, 80, 80, 15)], '#87906f', 82, 33, 59]
].map(([id, points, ink, end, offset, still], i) => {
  const canvas = document.getElementById(id);
  const distance = (i, j) => Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]);
  const edges = [], faces = [];
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      edges.push([i, j, distance(i, j)]);
      for (let k = j + 1; k < points.length; k++) {
        faces.push([i, j, k, Math.max(distance(i, j), distance(i, k), distance(j, k))]);
      }
    }
  }
  const rotation = {
    speed: [.28, .55, .37, .47, .63, .32, .43][i] + Math.random() * .035,
    phase: Math.random() * 2 * Math.PI,
    wobble: .10 + Math.random() * .16,
    wobblePhase: Math.random() * 2 * Math.PI,
    amplitude: .80 + Math.random() * .20
  };
  return { canvas, ctx: canvas.getContext('2d'), points, edges, faces, ink, end, offset, still, rotation, x: 0, y: 0 };
});

const clamp = x => Math.min(1, Math.max(0, x));
const appear = (threshold, birth) => clamp((threshold - birth) / 7);

function draw(scene, threshold, opacity = 1, angle = 0) {
  const { ctx, points, edges, faces, ink } = scene;
  ctx.setTransform(3, 0, 0, 3, 0, 0);
  ctx.clearRect(0, 0, 160, 160);
  ctx.translate(80, 80);
  ctx.rotate(angle);
  ctx.translate(-80, -80);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Dolgular altta, kenarlar ve köşeler üstte kalır.
  ctx.fillStyle = ink;
  for (const [i, j, k, birth] of faces) {
    if (birth > threshold) continue;
    ctx.globalAlpha = opacity * .11 * appear(threshold, birth);
    ctx.beginPath();
    ctx.moveTo(...points[i]);
    ctx.lineTo(...points[j]);
    ctx.lineTo(...points[k]);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = ink;
  for (const [i, j, birth] of edges) {
    if (birth > threshold) continue;
    ctx.globalAlpha = opacity * .92 * appear(threshold, birth);
    ctx.lineWidth = threshold - birth < 9 ? 1.55 : 1.05;
    ctx.beginPath();
    ctx.moveTo(...points[i]);
    ctx.lineTo(...points[j]);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  ctx.lineWidth = 1.25;
  for (const [x, y] of points) {
    ctx.beginPath();
    ctx.arc(x, y, 2.8, 0, 2 * Math.PI);
    ctx.fillStyle = '#f8f6f0';
    ctx.fill();
    ctx.stroke();
  }
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 720px)');
const backdrop = document.querySelector('.topology-backdrop');
const cycle = 11;
let pointer = null;
let frame;
let start;
let lastDraw = -Infinity;
let lastFrame;

window.addEventListener('pointermove', event => {
  if (event.pointerType !== 'touch') pointer = { x: event.clientX, y: event.clientY };
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { pointer = null; });
window.addEventListener('blur', () => { pointer = null; });

// Kompleksin tamamı ötelenir; öteleme vektörü daima belirlenen yarıçapın içindedir.
function float(scene, elapsed, dt, boundary) {
  const radius = narrow.matches ? 18 : 40;
  const box = scene.canvas.getBoundingClientRect();
  const anchor = { left: box.left - scene.x, right: box.right - scene.x, top: box.top - scene.y, bottom: box.bottom - scene.y };
  const angle = elapsed * .525 + scene.offset;
  let x = radius * .55 * Math.cos(angle);
  let y = radius * .46 * Math.sin(elapsed * .42 + scene.offset * 1.4);

  if (pointer) {
    const dx = box.x + box.width / 2 - pointer.x;
    const dy = box.y + box.height / 2 - pointer.y;
    const distance = Math.hypot(dx, dy);
    const range = Math.min(285, box.width * .75 + 85);
    const proximity = clamp((range - distance) / (range * .62));
    const strength = proximity * proximity * (3 - 2 * proximity);
    const direction = distance > .01 ? Math.atan2(dy, dx) : angle;
    x = (1 - strength) * x + strength * radius * Math.cos(direction);
    y = (1 - strength) * y + strength * radius * Math.sin(direction);
  }

  const ease = 1 - Math.exp(-5.5 * dt);
  scene.x += (x - scene.x) * ease;
  scene.y += (y - scene.y) * ease;
  const scale = Math.min(1, radius / (Math.hypot(scene.x, scene.y) || 1));
  scene.x *= scale;
  scene.y *= scale;
  const bounded = (value, lo, hi) => Math.max(Math.min(0, lo), Math.min(Math.max(0, hi), value));
  scene.x = bounded(scene.x, boundary.left - anchor.left, boundary.right - anchor.right);
  scene.y = bounded(scene.y, boundary.top - anchor.top, boundary.bottom - anchor.bottom);
}

function animate(now) {
  if (start === undefined) start = now;
  const elapsed = (now - start) / 1000;
  const dt = Math.min(.05, (now - (lastFrame ?? now - 16)) / 1000);
  lastFrame = now;
  const redraw = now - lastDraw >= 16;
  const visible = scenes.filter(scene => scene.canvas.getClientRects().length);
  const boundary = backdrop.getBoundingClientRect();
  for (const scene of visible) float(scene, elapsed, dt, boundary);
  for (const scene of visible) {
    scene.canvas.style.translate = `${scene.x.toFixed(2)}px ${scene.y.toFixed(2)}px`;
    if (redraw) {
      const phase = (elapsed / cycle + scene.offset * .137) % 1;
      const progress = clamp((phase - .04) / .78);
      const opacity = clamp((1 - phase) / .12);
      const r = scene.rotation;
      const angle = (narrow.matches ? .045 : .095) * r.amplitude *
        (.72 * Math.sin(elapsed * r.speed + r.phase) + .28 * Math.sin(elapsed * r.wobble + r.wobblePhase));
      draw(scene, scene.end * progress, opacity, angle);
    }
  }
  if (redraw) lastDraw = now;
  frame = requestAnimationFrame(animate);
}

function update() {
  cancelAnimationFrame(frame);
  start = undefined;
  lastDraw = -Infinity;
  lastFrame = undefined;
  if (reduced.matches) scenes.forEach(scene => {
    scene.x = scene.y = 0;
    scene.canvas.style.translate = '';
    draw(scene, scene.still);
  });
  else frame = requestAnimationFrame(animate);
}

reduced.addEventListener('change', update);
update();
