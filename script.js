const G = 3200;
const SOFTEN = 24;
const SUN_MASS = 5200;
const SUN_RADIUS = 15;

let canvas, ctx;
let width = window.innerWidth;
let height = window.innerHeight;
let lastTime = 0;

let suns = [];
let planets = [];

function createSun(x, y) {
  return { x, y, mass: SUN_MASS, radius: SUN_RADIUS };
}

function createPlanet(x, y) {
  if (suns.length === 0) return;
  const sun = suns[suns.length - 1];
  const dx = x - sun.x;
  const dy = y - sun.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = Math.sqrt((G * sun.mass) / dist);
  const vx = -dy * speed / dist;
  const vy = dx * speed / dist;
  planets.push({ x, y, vx, vy, radius: 3 });
}

function resize() {
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width;
  canvas.height = height;
}

function step(dt) {
  for (let i = planets.length - 1; i >= 0; i--) {
    const p = planets[i];
    let ax = 0, ay = 0;
    for (let j = 0; j < suns.length; j++) {
      const s = suns[j];
      const dx = s.x - p.x;
      const dy = s.y - p.y;
      const distSq = dx * dx + dy * dy + SOFTEN * SOFTEN;
      const dist = Math.sqrt(distSq);
      if (dist < s.radius + p.radius) {
        planets.splice(i, 1);
        break;
      }
      const force = (G * s.mass) / distSq;
      ax += (force * dx) / dist;
      ay += (force * dy) / dist;
    }
    p.vx += ax * dt;
    p.vy += ay * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

function render() {
  ctx.fillStyle = "#06091a";
  ctx.fillRect(0, 0, width, height);
  for (const s of suns) {
    ctx.fillStyle = "#ffddaa";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of planets) {
    ctx.fillStyle = "#aaccff";
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function onPointerDown(e) {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  if (suns.length === 0 || e.shiftKey) {
    suns.push(createSun(x, y));
  } else {
    createPlanet(x, y);
  }
}

function loop(now) {
  if (!lastTime) lastTime = now;
  const dt = Math.min((now - lastTime) / 1000, 0.033);
  lastTime = now;
  step(dt);
  render();
  requestAnimationFrame(loop);
}

function init() {
  canvas = document.getElementById("scene");
  ctx = canvas.getContext("2d");
  resize();
  window.addEventListener("resize", resize);
  canvas.addEventListener("pointerdown", onPointerDown);
  document.getElementById("clearBtn").addEventListener("click", () => {
    suns.length = 0;
    planets.length = 0;
  });
  requestAnimationFrame(loop);
}

document.addEventListener("DOMContentLoaded", init);