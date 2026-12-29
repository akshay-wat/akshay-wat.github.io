// Her kenar uzaklık eşiğinde, her üçgen üç kenarı da mevcut olduğunda eklenir.
const scenes = [
  ['ring-complex', [[80, 12], [126, 28], [146, 74], [132, 120], [87, 145], [39, 126], [14, 84], [30, 34]], '#587d70', 116, 19, 61],
  ['cluster-complex', [[16, 27], [49, 16], [63, 50], [31, 67], [102, 85], [143, 75], [145, 120], [109, 140]], '#9a7957', 112, 20, 56],
  ['mesh-complex', [[17, 28], [49, 14], [88, 29], [126, 13], [146, 53], [108, 72], [67, 68], [29, 79], [13, 125], [56, 144], [99, 121], [141, 142]], '#6e8a9a', 76, 25, 59],
  ['twin-complex', [[15, 74], [43, 36], [78, 75], [43, 116], [116, 35], [145, 73], [116, 116]], '#817b96', 98, 22, 63],
  ['fan-complex', [[20, 78], [41, 34], [79, 14], [120, 35], [145, 79], [120, 126], [79, 146], [40, 126], [80, 82]], '#65887d', 85, 28, 68]
].map(([id, points, ink, end, offset, still]) => {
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
  return { canvas, ctx: canvas.getContext('2d'), points, edges, faces, ink, end, offset, still, x: 0, y: 0 };
});

const clamp = x => Math.min(1, Math.max(0, x));
const appear = (threshold, birth) => clamp((threshold - birth) / 7);

function draw(scene, threshold, opacity = 1) {
  const { ctx, points, edges, faces, ink } = scene;
  ctx.setTransform(3, 0, 0, 3, 0, 0);
  ctx.clearRect(0, 0, 160, 160);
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
    ctx.globalAlpha = opacity * .83 * appear(threshold, birth);
    ctx.lineWidth = threshold - birth < 9 ? 1.55 : 1.05;
    ctx.beginPath();
    ctx.moveTo(...points[i]);
    ctx.lineTo(...points[j]);
    ctx.stroke();
  }

  ctx.globalAlpha = opacity;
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
const cycle = 16;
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
function float(scene, elapsed, dt) {
  const radius = narrow.matches ? 10 : 24;
  const angle = elapsed * .8 + scene.offset;
  let x = radius * .40 * Math.cos(angle);
  let y = radius * .32 * Math.sin(elapsed * .63 + scene.offset * 1.4);

  if (pointer) {
    const box = scene.canvas.getBoundingClientRect();
    const dx = box.x + box.width / 2 - pointer.x;
    const dy = box.y + box.height / 2 - pointer.y;
    const distance = Math.hypot(dx, dy);
    const range = Math.min(215, box.width * .65 + 55);
    const proximity = clamp((range - distance) / (range * .62));
    const strength = proximity * proximity * (3 - 2 * proximity);
    const direction = distance > .01 ? Math.atan2(dy, dx) : angle;
    x = (1 - strength) * x + strength * radius * Math.cos(direction);
    y = (1 - strength) * y + strength * radius * Math.sin(direction);
  }

  const ease = 1 - Math.exp(-7 * dt);
  scene.x += (x - scene.x) * ease;
  scene.y += (y - scene.y) * ease;
  const scale = Math.min(1, radius / (Math.hypot(scene.x, scene.y) || 1));
  scene.x *= scale;
  scene.y *= scale;
}

function animate(now) {
  if (start === undefined) start = now;
  const elapsed = (now - start) / 1000;
  const dt = Math.min(.05, (now - (lastFrame ?? now - 16)) / 1000);
  lastFrame = now;
  const redraw = now - lastDraw >= 42;
  const visible = scenes.filter(scene => scene.canvas.getClientRects().length);
  for (const scene of visible) float(scene, elapsed, dt);
  for (const scene of visible) {
    scene.canvas.style.translate = `${scene.x.toFixed(2)}px ${scene.y.toFixed(2)}px`;
    if (redraw) {
      const phase = (elapsed + scene.offset / 3) % cycle;
      const progress = clamp((phase - .65) / 11.3);
      const opacity = clamp(Math.min(phase / .65, (cycle - phase) / 1.15));
      draw(scene, scene.end * progress, opacity);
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
