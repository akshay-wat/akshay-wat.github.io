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
  return { canvas, ctx: canvas.getContext('2d'), points, edges, faces, ink, end, offset, still };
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
let frame;
let start;
let last = 0;

function animate(now) {
  if (start === undefined) start = now;
  if (now - last >= 42) {
    for (const scene of scenes) {
      if (!scene.canvas.getClientRects().length) continue;
      const phase = ((now - start) / 1000 + scene.offset) % 48;
      const progress = clamp((phase - 2) / 34);
      const opacity = clamp(Math.min(phase / 2, (48 - phase) / 3.5));
      draw(scene, scene.end * progress, opacity);
    }
    last = now;
  }
  frame = requestAnimationFrame(animate);
}

function update() {
  cancelAnimationFrame(frame);
  start = undefined;
  last = 0;
  if (reduced.matches) scenes.forEach(scene => draw(scene, scene.still));
  else frame = requestAnimationFrame(animate);
}

reduced.addEventListener('change', update);
update();
