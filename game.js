// Calibrate: Lost and Found Bots - Game Engine & Levels

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// UI Elements
const levelBadge = document.getElementById("levelBadge");
const levelName = document.getElementById("levelName");
const levelHint = document.getElementById("levelHint");
const statusPill = document.getElementById("statusPill");
const stepCountEl = document.getElementById("stepCount");
const coreCountEl = document.getElementById("coreCount");
const paletteEl = document.getElementById("palette");
const overlay = document.getElementById("overlay");
const overlayEmoji = document.getElementById("overlayEmoji");
const overlayTitle = document.getElementById("overlayTitle");
const overlayDesc = document.getElementById("overlayDesc");
const overlayStars = document.getElementById("overlayStars");

const runBtn = document.getElementById("runBtn");
const stepBtn = document.getElementById("stepBtn");
const resetBtn = document.getElementById("resetBtn");
const clearBtn = document.getElementById("clearBtn");
const speedBtn = document.getElementById("speedBtn");
const prevLevelBtn = document.getElementById("prevLevelBtn");
const nextLevelBtn = document.getElementById("nextLevelBtn");
const retryOverlayBtn = document.getElementById("retryOverlayBtn");
const nextOverlayBtn = document.getElementById("nextOverlayBtn");
const soundBtn = document.getElementById("soundBtn");
const helpBtn = document.getElementById("helpBtn");
const helpModal = document.getElementById("helpModal");
const closeHelpBtn = document.getElementById("closeHelpBtn");

// Directions: 0=Up, 1=Right, 2=Down, 3=Left
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];
const DIR_ARROWS = ["▲", "▶", "▼", "◀"];

const BOT_COLORS = {
  cyan: { main: "#22d3ee", glow: "rgba(34, 211, 238, 0.35)" },
  amber: { main: "#f59e0b", glow: "rgba(245, 158, 11, 0.35)" }
};

// Simple Web Audio Synthesizer
class SoundFX {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
  }
  play(freq, duration = 0.08, type = "sine", vol = 0.08) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }
  click() { this.play(520, 0.05, "triangle", 0.06); }
  step() { this.play(260, 0.04, "sine", 0.03); }
  core() { this.play(780, 0.12, "sine", 0.09); }
  warp() { this.play(440, 0.14, "sawtooth", 0.05); }
  switch() { this.play(620, 0.1, "square", 0.05); }
  win() {
    this.play(523, 0.12, "sine", 0.08);
    setTimeout(() => this.play(659, 0.12, "sine", 0.08), 90);
    setTimeout(() => this.play(784, 0.22, "sine", 0.09), 180);
  }
  fail() {
    this.play(200, 0.18, "sawtooth", 0.08);
    setTimeout(() => this.play(140, 0.25, "sawtooth", 0.08), 120);
  }
}
const sfx = new SoundFX();

// Level Definitions
// Legend:
// '#' = Wall, '.' = Floor, 'X' = Hazard/Pit
// 'C' = Data Core, 'S' = Switch Plate, 'L' = Laser Gate (starts active)
// 'W' = Warp Pad (paired)
const LEVELS = [
  {
    name: "First Steps",
    hint: "Place Directional Pads to guide the Cyan Bot to its Found Dock.",
    cols: 8,
    rows: 6,
    grid: [
      "########",
      "#......#",
      "#..##..#",
      "#..##C.#",
      "#......#",
      "########"
    ],
    bots: [{ id: "cyan", x: 1, y: 1, dir: 1 }],
    docks: [{ id: "cyan", x: 6, y: 4 }],
    tools: { arrow: 4 }
  },
  {
    name: "Corner Calibration",
    hint: "Use Rotator Pads (↻) or Directional Pads to navigate around hazards.",
    cols: 8,
    rows: 6,
    grid: [
      "########",
      "#..X...#",
      "#..X.C.#",
      "#......#",
      "#..##..#",
      "########"
    ],
    bots: [{ id: "cyan", x: 1, y: 1, dir: 2 }],
    docks: [{ id: "cyan", x: 6, y: 1 }],
    tools: { arrow: 3, rotator: 2 }
  },
  {
    name: "Laser Lockdown",
    hint: "Step on the Switch Plate (S) to disable the Laser Gate (L) blocking the dock.",
    cols: 9,
    rows: 6,
    grid: [
      "#########",
      "#...#...#",
      "#.C.#.L.#",
      "#...#...#",
      "#..S....#",
      "#########"
    ],
    bots: [{ id: "cyan", x: 1, y: 1, dir: 1 }],
    docks: [{ id: "cyan", x: 7, y: 2 }],
    tools: { arrow: 5, rotator: 2 }
  },
  {
    name: "Quantum Paired",
    hint: "Enter a Purple Warp Pad (W) to teleport to its linked twin!",
    cols: 9,
    rows: 6,
    grid: [
      "#########",
      "#...#...#",
      "#.W.#.C.#",
      "#...#...#",
      "#...#W..#",
      "#########"
    ],
    bots: [{ id: "cyan", x: 1, y: 1, dir: 2 }],
    docks: [{ id: "cyan", x: 7, y: 1 }],
    tools: { arrow: 4, rotator: 2 }
  },
  {
    name: "Dual Sync",
    hint: "Two Lost Bots move at once! Avoid mid-air collisions and guide each to its matching dock.",
    cols: 9,
    rows: 7,
    grid: [
      "#########",
      "#.......#",
      "#.X...X.#",
      "#...C...#",
      "#.X...X.#",
      "#.......#",
      "#########"
    ],
    bots: [
      { id: "cyan", x: 1, y: 1, dir: 1 },
      { id: "amber", x: 7, y: 5, dir: 3 }
    ],
    docks: [
      { id: "cyan", x: 7, y: 1 },
      { id: "amber", x: 1, y: 5 }
    ],
    tools: { arrow: 6, rotator: 2 }
  },
  {
    name: "Master Bay",
    hint: "Combine switches, warps, and dual-bot timing to clear the final sector.",
    cols: 10,
    rows: 7,
    grid: [
      "##########",
      "#...#....#",
      "#.W.#.L..#",
      "#...#....#",
      "#..S#.C.W#",
      "#...#....#",
      "##########"
    ],
    bots: [
      { id: "cyan", x: 1, y: 1, dir: 2 },
      { id: "amber", x: 1, y: 5, dir: 1 }
    ],
    docks: [
      { id: "cyan", x: 8, y: 2 },
      { id: "amber", x: 8, y: 5 }
    ],
    tools: { arrow: 6, rotator: 3 }
  }
];

// Game State
let currentLevelIdx = 0;
let level = null;
let placedTiles = {}; // key "x,y" -> { type: "arrow"|"rotator", dir: 0..3 }
let selectedTool = "arrow";
let simState = "ready"; // ready | running | win | fail
let simTimer = null;
let simSpeed = 1; // 1 or 2
let steps = 0;
let bots = [];
let collectedCores = new Set();
let lasersOpen = false;
let particles = [];

function key(x, y) {
  return `${x},${y}`;
}

function loadLevel(idx) {
  currentLevelIdx = (idx + LEVELS.length) % LEVELS.length;
  level = LEVELS[currentLevelIdx];
  placedTiles = {};
  selectedTool = "arrow";
  levelBadge.textContent = `SECTOR ${String(currentLevelIdx + 1).padStart(2, "0")}`;
  levelName.textContent = level.name;
  levelHint.textContent = level.hint;
  resetSimulation();
  renderPalette();
}

function resetSimulation() {
  stopSimLoop();
  simState = "ready";
  steps = 0;
  lasersOpen = false;
  collectedCores.clear();
  particles = [];
  bots = level.bots.map(b => ({ ...b, docked: false }));
  updateStatus("READY TO CALIBRATE", "status-ready");
  overlay.classList.add("hidden");
  runBtn.textContent = "▶ Calibrate (Space)";
  updateMetrics();
  draw();
}

function stopSimLoop() {
  if (simTimer) {
    clearInterval(simTimer);
    simTimer = null;
  }
}

function updateStatus(text, cls) {
  statusPill.textContent = text;
  statusPill.className = `status-pill ${cls}`;
}

function countTotalCores() {
  let count = 0;
  for (let y = 0; y < level.rows; y++) {
    for (let x = 0; x < level.cols; x++) {
      if (level.grid[y][x] === "C") count++;
    }
  }
  return count;
}

function updateMetrics() {
  stepCountEl.textContent = steps;
  coreCountEl.textContent = `${collectedCores.size}/${countTotalCores()}`;
}

function getToolRemaining(type) {
  const max = level.tools[type] || 0;
  const used = Object.values(placedTiles).filter(t => t.type === type).length;
  return max - used;
}

function renderPalette() {
  paletteEl.innerHTML = "";
  const defs = [
    { type: "arrow", icon: "▲", name: "Dir Pad" },
    { type: "rotator", icon: "↻", name: "Rotator" }
  ];
  defs.forEach(d => {
    if (!level.tools[d.type]) return;
    const rem = getToolRemaining(d.type);
    const btn = document.createElement("button");
    btn.className = `tool-btn ${selectedTool === d.type ? "active" : ""}`;
    btn.disabled = rem <= 0 && selectedTool !== d.type;
    btn.innerHTML = `
      <span class="tool-icon">${d.icon}</span>
      <span class="tool-name">${d.name}</span>
      <span class="tool-count">${rem} left</span>
    `;
    btn.onclick = () => {
      selectedTool = d.type;
      sfx.click();
      renderPalette();
    };
    paletteEl.appendChild(btn);
  });
}

function spawnParticles(gx, gy, color, count = 12) {
  const tileSize = getTileSize();
  const cx = gx * tileSize + tileSize / 2;
  const cy = gy * tileSize + tileSize / 2;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 2.5;
    particles.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      color
    });
  }
}

function getTileSize() {
  return Math.min(
    Math.floor(canvas.width / level.cols),
    Math.floor(canvas.height / level.rows)
  );
}

function getGridOffset() {
  const ts = getTileSize();
  return {
    ox: Math.floor((canvas.width - ts * level.cols) / 2),
    oy: Math.floor((canvas.height - ts * level.rows) / 2),
    ts
  };
}

function findWarpPair(wx, wy) {
  for (let y = 0; y < level.rows; y++) {
    for (let x = 0; x < level.cols; x++) {
      if (level.grid[y][x] === "W" && (x !== wx || y !== wy)) {
        return { x, y };
      }
    }
  }
  return null;
}

function stepSimulation() {
  if (simState !== "running" && simState !== "ready") return;
  if (simState === "ready") {
    simState = "running";
    updateStatus("CALIBRATING...", "status-running");
  }

  steps++;
  sfx.step();

  // Move each undocked bot
  for (const bot of bots) {
    if (bot.docked) continue;

    // Apply tile under bot before moving if any
    const k = key(bot.x, bot.y);
    const tile = placedTiles[k];
    if (tile) {
      if (tile.type === "arrow") bot.dir = tile.dir;
      if (tile.type === "rotator") bot.dir = (bot.dir + 1) % 4;
    }

    const nx = bot.x + DX[bot.dir];
    const ny = bot.y + DY[bot.dir];

    // Bounds & Wall/Hazard check
    if (nx < 0 || ny < 0 || nx >= level.cols || ny >= level.rows) {
      return failSimulation("Bot hit bay boundary!");
    }
    const cell = level.grid[ny][nx];
    if (cell === "#" || cell === "X" || (cell === "L" && !lasersOpen)) {
      spawnParticles(nx, ny, "#f43f5e", 16);
      return failSimulation(cell === "L" ? "Bot hit active laser gate!" : "Bot crashed!");
    }

    bot.x = nx;
    bot.y = ny;

    // Core pickup
    if (cell === "C" && !collectedCores.has(key(nx, ny))) {
      collectedCores.add(key(nx, ny));
      sfx.core();
      spawnParticles(nx, ny, "#10b981", 10);
    }

    // Switch plate
    if (cell === "S") {
      lasersOpen = !lasersOpen;
      sfx.switch();
      spawnParticles(nx, ny, "#f43f5e", 8);
    }

    // Warp pad
    if (cell === "W") {
      const target = findWarpPair(nx, ny);
      if (target) {
        bot.x = target.x;
        bot.y = target.y;
        sfx.warp();
        spawnParticles(target.x, target.y, "#a78bfa", 12);
      }
    }

    // Dock check
    const dock = level.docks.find(d => d.id === bot.id && d.x === bot.x && d.y === bot.y);
    if (dock) {
      bot.docked = true;
      sfx.core();
      spawnParticles(bot.x, bot.y, BOT_COLORS[bot.id].main, 16);
    }
  }

  // Bot-to-bot collision check
  for (let i = 0; i < bots.length; i++) {
    for (let j = i + 1; j < bots.length; j++) {
      if (bots[i].x === bots[j].x && bots[i].y === bots[j].y) {
        spawnParticles(bots[i].x, bots[i].y, "#f43f5e", 20);
        return failSimulation("Bots collided!");
      }
    }
  }

  updateMetrics();
  draw();

  if (bots.every(b => b.docked)) {
    winSimulation();
  } else if (steps > 80) {
    failSimulation("Calibration timed out (infinite loop)!");
  }
}

function winSimulation() {
  stopSimLoop();
  simState = "win";
  sfx.win();
  updateStatus("CALIBRATION COMPLETE", "status-win");
  const totalCores = countTotalCores();
  const stars = totalCores === 0 || collectedCores.size === totalCores ? "★★★" : "★★☆";
  overlayEmoji.textContent = "✨";
  overlayTitle.textContent = "Sector Calibrated!";
  overlayDesc.textContent = `Completed in ${steps} steps. Cores: ${collectedCores.size}/${totalCores}.`;
  overlayStars.textContent = stars;
  overlay.classList.remove("hidden");
}

function failSimulation(reason) {
  stopSimLoop();
  simState = "fail";
  sfx.fail();
  updateStatus("SHORT CIRCUIT", "status-fail");
  overlayEmoji.textContent = "💥";
  overlayTitle.textContent = "Calibration Failed";
  overlayDesc.textContent = reason;
  overlayStars.textContent = "☆☆☆";
  overlay.classList.remove("hidden");
}

function toggleRun() {
  if (simState === "running") {
    stopSimLoop();
    simState = "ready";
    runBtn.textContent = "▶ Calibrate (Space)";
    updateStatus("PAUSED", "status-ready");
    return;
  }
  if (simState === "win" || simState === "fail") {
    resetSimulation();
  }
  simState = "running";
  runBtn.textContent = "⏸ Pause (Space)";
  updateStatus("CALIBRATING...", "status-running");
  const interval = simSpeed === 1 ? 340 : 170;
  simTimer = setInterval(stepSimulation, interval);
}

// Drawing
function drawRoomBackground(ox, oy, ts) {
  const boardW = level.cols * ts;
  const boardH = level.rows * ts;

  // Clean futuristic lab-bay backdrop
  const bgGrad = ctx.createRadialGradient(
    canvas.width / 2,
    canvas.height / 2,
    ts,
    canvas.width / 2,
    canvas.height / 2,
    Math.max(canvas.width, canvas.height) * 0.75
  );
  bgGrad.addColorStop(0, "#111a30");
  bgGrad.addColorStop(1, "#080c17");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle bay floor frame
  ctx.fillStyle = "#0d1426";
  ctx.fillRect(ox - 4, oy - 4, boardW + 8, boardH + 8);
  ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
  ctx.lineWidth = 2;
  ctx.strokeRect(ox - 4, oy - 4, boardW + 8, boardH + 8);
  ctx.lineWidth = 1;
}

function drawStorageBox(px, py, ts, gx, gy) {
  const pad = 3;
  const bx = px + pad;
  const by = py + pad;
  const bw = ts - pad * 2;
  const bh = ts - pad * 2;

  // Crate body
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(bx, by, bw, bh);

  // Top metallic bevel
  ctx.fillStyle = "#283548";
  ctx.fillRect(bx + 2, by + 2, bw - 4, bh * 0.35);

  // Crate border
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bx, by, bw, bh);
  ctx.lineWidth = 1;

  // Inner recessed panel
  ctx.strokeStyle = "#0f172a";
  ctx.strokeRect(bx + 5, by + 5, bw - 10, bh - 10);

  // Futuristic status LED strip (varies deterministically by grid position)
  const ledColors = ["#38bdf8", "#f59e0b", "#10b981"];
  const ledColor = ledColors[(gx + gy) % ledColors.length];
  ctx.fillStyle = ledColor;
  ctx.fillRect(bx + 8, by + bh - 9, bw * 0.35, 3);

  // Small barcode / tag mark
  ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
  ctx.fillRect(bx + bw - 14, by + 8, 6, 3);
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const { ox, oy, ts } = getGridOffset();

  drawRoomBackground(ox, oy, ts);

  for (let y = 0; y < level.rows; y++) {
    for (let x = 0; x < level.cols; x++) {
      const px = ox + x * ts;
      const py = oy + y * ts;
      const cell = level.grid[y][x];

      // Clean 2D floor tile with subtle alternating checker tint
      ctx.fillStyle = (x + y) % 2 === 0 ? "#0f172a" : "#111b31";
      ctx.fillRect(px, py, ts, ts);
      ctx.strokeStyle = "rgba(30, 41, 59, 0.85)";
      ctx.lineWidth = 1;
      ctx.strokeRect(px, py, ts, ts);

      // Subtle floor corner dot
      ctx.fillStyle = "rgba(56, 189, 248, 0.12)";
      ctx.fillRect(px + 2, py + 2, 2, 2);

      if (cell === "#") {
        drawStorageBox(px, py, ts, x, y);
      } else if (cell === "X") {
        ctx.fillStyle = "rgba(244, 63, 94, 0.25)";
        ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
        ctx.strokeStyle = "#f43f5e";
        ctx.beginPath();
        ctx.moveTo(px + 10, py + 10);
        ctx.lineTo(px + ts - 10, py + ts - 10);
        ctx.moveTo(px + ts - 10, py + 10);
        ctx.lineTo(px + 10, py + ts - 10);
        ctx.stroke();
      } else if (cell === "C" && !collectedCores.has(key(x, y))) {
        ctx.fillStyle = "#10b981";
        ctx.beginPath();
        ctx.arc(px + ts / 2, py + ts / 2, ts * 0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (cell === "S") {
        ctx.fillStyle = lasersOpen ? "#10b981" : "#f43f5e";
        ctx.fillRect(px + ts * 0.22, py + ts * 0.22, ts * 0.56, ts * 0.56);
      } else if (cell === "L" && !lasersOpen) {
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(px + ts / 2, py + 4);
        ctx.lineTo(px + ts / 2, py + ts - 4);
        ctx.stroke();
        ctx.lineWidth = 1;
      } else if (cell === "W") {
        ctx.strokeStyle = "#a78bfa";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(px + ts / 2, py + ts / 2, ts * 0.28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1;
      }

      // Placed player tiles
      const tile = placedTiles[key(x, y)];
      if (tile) {
        ctx.fillStyle = "rgba(34, 211, 238, 0.16)";
        ctx.fillRect(px + 4, py + 4, ts - 8, ts - 8);
        ctx.strokeStyle = "#22d3ee";
        ctx.strokeRect(px + 4, py + 4, ts - 8, ts - 8);
        ctx.fillStyle = "#22d3ee";
        ctx.font = `bold ${Math.floor(ts * 0.45)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const label = tile.type === "arrow" ? DIR_ARROWS[tile.dir] : "↻";
        ctx.fillText(label, px + ts / 2, py + ts / 2);
      }
    }
  }

  // Docks
  for (const d of level.docks) {
    const px = ox + d.x * ts;
    const py = oy + d.y * ts;
    const col = BOT_COLORS[d.id].main;
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 6, py + 6, ts - 12, ts - 12);
    ctx.lineWidth = 1;
  }

  // Bots
  for (const b of bots) {
    const cx = ox + b.x * ts + ts / 2;
    const cy = oy + b.y * ts + ts / 2;
    const col = BOT_COLORS[b.id];
    ctx.fillStyle = col.glow;
    ctx.beginPath();
    ctx.arc(cx, cy, ts * 0.38, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = col.main;
    ctx.beginPath();
    ctx.arc(cx, cy, ts * 0.28, 0, Math.PI * 2);
    ctx.fill();

    // Direction indicator
    ctx.fillStyle = "#0b1020";
    ctx.font = `bold ${Math.floor(ts * 0.28)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(DIR_ARROWS[b.dir], cx, cy);
  }

  // Particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 0.05;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x + ox, p.y + oy, 4, 4);
    ctx.globalAlpha = 1;
  }
}

// Canvas Interaction
canvas.addEventListener("click", (e) => {
  if (simState === "running") return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top) * scaleY;
  const { ox, oy, ts } = getGridOffset();
  const gx = Math.floor((mx - ox) / ts);
  const gy = Math.floor((my - oy) / ts);

  if (gx < 0 || gy < 0 || gx >= level.cols || gy >= level.rows) return;
  const cell = level.grid[gy][gx];
  if (cell !== "." && cell !== "C") return;
  if (level.bots.some(b => b.x === gx && b.y === gy)) return;
  if (level.docks.some(d => d.x === gx && d.y === gy)) return;

  const k = key(gx, gy);
  if (placedTiles[k]) {
    if (placedTiles[k].type === "arrow") {
      placedTiles[k].dir = (placedTiles[k].dir + 1) % 4;
    } else {
      delete placedTiles[k];
    }
    sfx.click();
  } else if (getToolRemaining(selectedTool) > 0) {
    placedTiles[k] = { type: selectedTool, dir: 0 };
    sfx.click();
  }
  renderPalette();
  draw();
});

canvas.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  if (simState === "running") return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top) * scaleY;
  const { ox, oy, ts } = getGridOffset();
  const gx = Math.floor((mx - ox) / ts);
  const gy = Math.floor((my - oy) / ts);
  const k = key(gx, gy);
  if (placedTiles[k]) {
    delete placedTiles[k];
    sfx.click();
    renderPalette();
    draw();
  }
});

// Button Listeners
runBtn.onclick = toggleRun;
stepBtn.onclick = () => {
  if (simState === "win" || simState === "fail") resetSimulation();
  stopSimLoop();
  stepSimulation();
};
resetBtn.onclick = resetSimulation;
clearBtn.onclick = () => {
  if (simState === "running") return;
  placedTiles = {};
  resetSimulation();
  renderPalette();
};
speedBtn.onclick = () => {
  simSpeed = simSpeed === 1 ? 2 : 1;
  speedBtn.textContent = `⚡ ${simSpeed}x Speed`;
  if (simState === "running") {
    stopSimLoop();
    simTimer = setInterval(stepSimulation, simSpeed === 1 ? 340 : 170);
  }
};
prevLevelBtn.onclick = () => loadLevel(currentLevelIdx - 1);
nextLevelBtn.onclick = () => loadLevel(currentLevelIdx + 1);
retryOverlayBtn.onclick = resetSimulation;
nextOverlayBtn.onclick = () => loadLevel(currentLevelIdx + 1);

soundBtn.onclick = () => {
  sfx.enabled = !sfx.enabled;
  soundBtn.textContent = sfx.enabled ? "🔊 Sound" : "🔇 Muted";
};

helpBtn.onclick = () => helpModal.classList.remove("hidden");
closeHelpBtn.onclick = () => helpModal.classList.add("hidden");

window.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    e.preventDefault();
    toggleRun();
  } else if (e.key.toLowerCase() === "r") {
    resetSimulation();
  }
});

// Init
loadLevel(0);
