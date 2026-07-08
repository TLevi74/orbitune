const { forwardRef } = require("react");

const G = 3200;
const SOFTEN = 24;
const SUN_BASE_MASS = 5200;
const SUN_BASE_RADIUS = 15;
const MIN_ORBIT = 55;
const MAX_ORBIT = 230;

let canvas, ctx;
let width = window.innerWidth;
let height = window.innerHeight;
let time = 0;
let lastTime = 0;

let suns = [];
let planets = [];
let particles = [];
let stars = [];

let gridEnabled = true;
let trailsEnabled = true;
const activePointers = new Map();

function createSun(x, y) {
  const hue = Math.floor(Math.random() * 360);
  return { x, y, mass: SUN_BASE_MASS, radius: SUN_BASE_RADIUS, hue };
}

function createPlanetOrbiting(sun) {
  if (!sun) return;
  const orbitRadius = MIN_ORBIT + Math.random() * (MAX_ORBIT - MIN_ORBIT);
  const angle = Math.random() * Math.PI * 2;
  const x = sun.x + Math.cos(angle) * orbitRadius;
  const y = sun.y + Math.sin(angle) * orbitRadius;
  const speed = Math.sqrt((G * sun.mass) / orbitRadius);
  const vx = -Math.sin(angle) * speed;
  const vy = Math.cos(angle) * speed;
  planets.push({
    x, y, vx, vy,
    radius: 2.5 + Math.random() * 3,
    hue: (sun.hue + Math.random() * 40 - 20 + 360) % 360
  });
}

function spawnExplosion(x, y, hue, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 220;
    particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      hue: (hue + Math.random() * 30 - 15 + 360) % 360,
      life: 0.5 + Math.random() * 0.4,
      maxLife: 0.9,
      radius: 1 + Math.random() * 2.2
    });
  }
}

function buildStars() {
  stars = [];
  const count = Math.floor((width * height) / 9000);
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.3 + 0.3,
      phase: Math.random() * Math.PI * 2,
      speed: 0.5 + Math.random() * 1.5
    });
  }
}

function resize() {
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width;
  canvas.height = height;
  buildStars();
}

function findSunAt(x, y) {
  for (let i = suns.length - 1; i >= 0; i--) {
    const s = suns[i];
    if (Math.hypot(x - s.x, y - s.y) <= s.radius * 1.8) return s;
  }
  return null;
}

function step(dt) {
  for (let i = planets.length - 1; i >= 0; i--) {
    const p = planets[i];
    let ax = 0, ay = 0, removed = false;
    for (let j = 0; j < suns.length; j++) {
      const s = suns[j];
      const dx = s.x - p.x;
      const dy = s.y - p.y;
      const distSq = dx * dx + dy * dy + SOFTEN * SOFTEN;
      const dist = Math.sqrt(distSq);
      if (dist < s.radius + p.radius) {
        spawnExplosion(p.x, p.y, s.hue, 12);
        s.mass += 60;
        s.radius = SUN_BASE_RADIUS + Math.sqrt(s.mass - SUN_BASE_MASS) * 0.12;
        planets.splice(i, 1);
        removed = true;
        break;
      }
      const force = (G * s.mass) / distSq;
      ax += (force * dx) / dist;
      ay += (force * dy) / dist;
    }
    if (removed) continue;
    p.vx += ax * dt;
    p.vy += ay * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.96;
    pt.vy *= 0.96;
    pt.life -= dt;
    if (pt.life <= 0) particles.splice(i, 1);
  }
  time += dt;
}

function drawGrid() {
  const cols = 34, rows = 20;
  const cellW = width / (cols - 1), cellH = height / (rows - 1);
  const pts = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      const px = c * cellW, py = r * cellH;
      let dxSum = 0, dySum = 0;
      for (const s of suns) {
        const dx = px - s.x, dy = py - s.y;
        const dist = Math.hypot(dx, dy) + 1;
        const strength = Math.min((s.mass * 0.35) / dist, 42);
        dxSum -= (dx / dist) * strength;
        dySum -= (dy / dist) * strength;
      }
      row.push([px + dxSum, py + dySum]);
    }
    pts.push(row);
  }
  ctx.strokeStyle = "rgba(140,175,255,0.16)";
  ctx.lineWidth = 1;
  for (let r = 0; r < rows; r++) {
    ctx.beginPath();
    for (let c = 0; c < cols; c++) {
      const pt = pts[r][c];
      if (c === 0) ctx.moveTo(pt[0], pt[1]);
      else ctx.lineTo(pt[0], pt[1]);
    }
    ctx.stroke();
  }
}

function render() {
  if (trailsEnabled) {
    ctx.fillStyle = "rgba(6,9,20,0.16)";
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.fillStyle = "#06091a";
    ctx.fillRect(0, 0, width, height);
  }

  for (const st of stars) {
    const alpha = 0.4 + 0.55 * Math.max(0, Math.sin(time * st.speed + st.phase));
    ctx.fillStyle = `rgba(230,238,255,${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.fill();
  }

  if (gridEnabled) drawGrid();

  for (const pt of particles) {
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = `hsla(${pt.hue},85%,65%,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const s of suns) {
    ctx.fillStyle = `hsla(${s.hue},60%,95%,1)`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const p of planets) {
    ctx.fillStyle = `hsla(${p.hue},85%,72%,0.95)`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function onPointerDown(e) {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const hit = findSunAt(x, y);
  const rec = { startX: x, startY: y, moved: false, sun: hit };
  activePointers.set(e.pointerId, rec);
}

function onPointerMove(e) {
  const rec = activePointers.get(e.pointerId);
  if (!rec) return;
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const dx = x - rec.startX, dy = y - rec.startY;
  if (!rec.moved && Math.hypot(dx, dy) > 6) {
    rec.moved = true;
  }
  if (rec.sun && rec.moved) {
    rec.sun.x = x;
    rec.sun.y = y;
  }
}

function onPointerUp(e) {
  const rec = activePointers.get(e.pointerId);
  if (!rec) return;
  if (!rec.moved) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (rec.sun) {
      createPlanetOrbiting(rec.sun);
    } else {
      const sun = createSun(x, y);
      suns.push(sun);
      createPlanetOrbiting(sun);
    }
  }
  activePointers.delete(e.pointerId);
}

function wireUI() {
  document.getElementById("surpriseBtn").addEventListener("click", () => {
    const sun = createSun(width / 2 + (Math.random() - 0.5) * 200, height / 2 + (Math.random() - 0.5) * 200);
    suns.push(sun);
    createPlanetOrbiting(sun);
  });
  const gb = document.getElementById("gridBtn");
  gb.addEventListener("click", () => {
    gridEnabled = !gridEnabled;
    gb.classList.toggle("active", gridEnabled);
  });
  const tb = document.getElementById("trailBtn");
  tb.addEventListener("click", () => {
    trailsEnabled = !trailsEnabled;
    tb.classList.toggle("active", trailsEnabled);
  });
  document.getElementById("clearBtn").addEventListener("click", () => {
    suns.length = 0;
    planets.length = 0;
    particles.length = 0;
  });
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp)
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
  wireUI();
  requestAnimationFrame(loop);
}

document.addEventListener("DOMContentLoaded", init);