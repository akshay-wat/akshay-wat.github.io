// Kenarlar uzaklık eşiğine, üçgenler ise üç kenarın tamamına göre eklenir.
const scenes = [
  {
    id: 'ring-complex',
    points: [[80, 17], [128, 39], [142, 91], [109, 137], [51, 139], [18, 91], [32, 37]],
    ink: '#58756b', fill: 'rgba(105, 139, 124, .22)', offset: 4.8, still: 62
  },
  {
    id: 'cluster-complex',
    points: [[24, 39], [18, 81], [57, 71], [105, 56], [142, 85], [116, 121]],
    ink: '#976e50', fill: 'rgba(179, 137, 95, .21)', offset: 3.3, still: 52
  }
].map(scene => {
  const ctx = document.getElementById(scene.id).getContext('2d');
  const d = (i, j) => Math.hypot(...scene.points[i].map((x, k) => x - scene.points[j][k]));
  const edges = [], faces = [];
  for (let i = 0; i < scene.points.length; i++) {
    for (let j = i + 1; j < scene.points.length; j++) {
      edges.push([i, j, d(i, j)]);
      for (let k = j + 1; k < scene.points.length; k++) {
        faces.push([i, j, k, Math.max(d(i, j), d(i, k), d(j, k))]);
      }
    }
  }
  return { ...scene, ctx, edges, faces, max: Math.max(...edges.map(e => e[2])) };
});

function draw(scene, threshold, opacity = 1) {
  const { ctx, points, edges, faces, ink, fill } = scene;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 160, 160);
  ctx.globalAlpha = opacity;
  ctx.lineCap = 'round';

  // Önce iki-simpleksleri, ardından kenarları ve köşeleri çiz.
  ctx.beginPath();
  for (const [i, j, k, birth] of faces) {
    if (birth > threshold) continue;
    const [a, b, c] = [points[i], points[j], points[k]];
    const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    ctx.moveTo(...a);
    ctx.lineTo(...(cross >= 0 ? b : c));
    ctx.lineTo(...(cross >= 0 ? c : b));
    ctx.closePath();
  }
  ctx.fillStyle = fill;
  ctx.fill();

  for (const [i, j, birth] of edges) {
    if (birth > threshold) continue;
    ctx.beginPath();
    ctx.moveTo(...points[i]);
    ctx.lineTo(...points[j]);
    ctx.strokeStyle = ink;
    ctx.lineWidth = threshold - birth < 7 ? 1.8 : 1.1;
    ctx.stroke();
  }

  for (const [x, y] of points) {
    ctx.beginPath();
    ctx.arc(x, y, 3.4, 0, 2 * Math.PI);
    ctx.fillStyle = '#f8f6f0';
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
}

const wide = matchMedia('(min-width: 1160px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let frame;
let start;

function animate(now) {
  if (start === undefined) start = now;
  for (const scene of scenes) {
    const phase = ((now - start) / 1000 + scene.offset) % 10;
    const progress = Math.max(0, Math.min(1, (phase - .7) / 6.8));
    const opacity = Math.max(.35, Math.min(1, phase / .5, (10 - phase) / .6));
    draw(scene, scene.max * progress, opacity);
  }
  frame = requestAnimationFrame(animate);
}

function update() {
  cancelAnimationFrame(frame);
  start = undefined;
  if (!wide.matches) return;
  if (reduced.matches) scenes.forEach(scene => draw(scene, scene.still));
  else frame = requestAnimationFrame(animate);
}

wide.addEventListener('change', update);
reduced.addEventListener('change', update);
update();
