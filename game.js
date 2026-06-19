const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("bestScore");
const speedEl = document.getElementById("speed");
const startPanel = document.getElementById("startPanel");
const gameOverPanel = document.getElementById("gameOverPanel");
const finalScoreEl = document.getElementById("finalScore");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

const road = { x: 70, y: 0, w: 340, h: HEIGHT };
const lanes = [road.x + road.w * 0.18, road.x + road.w * 0.50, road.x + road.w * 0.82];

let gameState = "menu";
let player, enemies, trees, roadOffset, score, bestScore, speed, spawnTimer, lastTime;
let moveLeft = false;
let moveRight = false;
let touchStartX = 0;
let pauseTextTimer = 0;

const enemyColors = ["#e63946", "#f77f00", "#457b9d", "#9d4edd", "#2a9d8f"];
bestScore = Number(localStorage.getItem("carRacingBestScore") || 0);
bestScoreEl.textContent = bestScore;

function resetGame() {
  player = {
    x: lanes[1] - 28,
    y: HEIGHT - 135,
    w: 56,
    h: 96,
    targetX: lanes[1] - 28,
    color: "#00d4ff"
  };
  enemies = [];
  trees = [];
  for (let i = 0; i < 12; i++) {
    trees.push({
      x: Math.random() < 0.5 ? 22 + Math.random() * 28 : 425 + Math.random() * 28,
      y: i * 68 + Math.random() * 36,
      size: 13 + Math.random() * 11
    });
  }
  roadOffset = 0;
  score = 0;
  speed = 5.2;
  spawnTimer = 0;
  lastTime = performance.now();
  scoreEl.textContent = "0";
  speedEl.textContent = "1x";
}

function startGame() {
  resetGame();
  gameState = "running";
  startPanel.classList.add("hidden");
  gameOverPanel.classList.add("hidden");
  requestAnimationFrame(gameLoop);
}

function endGame() {
  gameState = "gameover";
  const finalScore = Math.floor(score);
  bestScore = Math.max(bestScore, finalScore);
  localStorage.setItem("carRacingBestScore", bestScore);
  bestScoreEl.textContent = bestScore;
  finalScoreEl.textContent = `Your score: ${finalScore}`;
  gameOverPanel.classList.remove("hidden");
}

function pauseGame() {
  if (gameState === "running") {
    gameState = "paused";
    pauseTextTimer = 1;
  } else if (gameState === "paused") {
    gameState = "running";
    lastTime = performance.now();
    requestAnimationFrame(gameLoop);
  }
}

function roundedRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawBackground(dt) {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, "#6bc6ff");
  sky.addColorStop(0.42, "#b5f0ff");
  sky.addColorStop(1, "#67b26f");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // distant hills
  ctx.fillStyle = "rgba(28, 96, 67, 0.70)";
  ctx.beginPath();
  ctx.moveTo(0, 200);
  ctx.lineTo(80, 135);
  ctx.lineTo(170, 205);
  ctx.lineTo(260, 125);
  ctx.lineTo(355, 200);
  ctx.lineTo(480, 150);
  ctx.lineTo(480, 270);
  ctx.lineTo(0, 270);
  ctx.closePath();
  ctx.fill();

  // side grass and trees
  trees.forEach(t => {
    t.y += speed * 0.65;
    if (t.y > HEIGHT + 30) {
      t.y = -40;
      t.x = Math.random() < 0.5 ? 22 + Math.random() * 28 : 425 + Math.random() * 28;
      t.size = 13 + Math.random() * 11;
    }
    ctx.fillStyle = "#6b3f20";
    ctx.fillRect(t.x + t.size * 0.35, t.y + t.size * 0.7, t.size * 0.28, t.size);
    ctx.fillStyle = "#0b7a3b";
    ctx.beginPath();
    ctx.arc(t.x + t.size * 0.5, t.y + t.size * 0.45, t.size * 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.arc(t.x + t.size * 0.25, t.y + t.size * 0.25, t.size * 0.22, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawRoad() {
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(road.x - 18, 0, road.w + 36, HEIGHT);

  const asphalt = ctx.createLinearGradient(road.x, 0, road.x + road.w, 0);
  asphalt.addColorStop(0, "#242424");
  asphalt.addColorStop(0.5, "#333333");
  asphalt.addColorStop(1, "#242424");
  ctx.fillStyle = asphalt;
  ctx.fillRect(road.x, 0, road.w, HEIGHT);

  ctx.fillStyle = "#f8f8f8";
  ctx.fillRect(road.x + 8, 0, 6, HEIGHT);
  ctx.fillRect(road.x + road.w - 14, 0, 6, HEIGHT);

  roadOffset = (roadOffset + speed) % 70;
  ctx.fillStyle = "#f7e36a";
  for (let y = -70 + roadOffset; y < HEIGHT + 70; y += 70) {
    ctx.fillRect(road.x + road.w / 3 - 3, y, 6, 42);
    ctx.fillRect(road.x + (road.w * 2) / 3 - 3, y, 6, 42);
  }

  // road reflection strips
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  ctx.fillRect(road.x + 35, 0, 28, HEIGHT);
  ctx.fillRect(road.x + road.w - 70, 0, 22, HEIGHT);
}

function drawCar(car, isPlayer = false) {
  const x = car.x;
  const y = car.y;
  const w = car.w;
  const h = car.h;

  ctx.fillStyle = "rgba(0,0,0,0.36)";
  roundedRect(x + 5, y + 8, w, h, 12);
  ctx.fill();

  const bodyGradient = ctx.createLinearGradient(x, y, x + w, y + h);
  bodyGradient.addColorStop(0, isPlayer ? "#7fffff" : "#ffffff");
  bodyGradient.addColorStop(0.3, car.color);
  bodyGradient.addColorStop(1, isPlayer ? "#006bff" : "#333333");
  ctx.fillStyle = bodyGradient;
  roundedRect(x, y, w, h, 12);
  ctx.fill();

  // hood stripe
  ctx.fillStyle = isPlayer ? "rgba(255,255,255,0.32)" : "rgba(255,255,255,0.20)";
  roundedRect(x + w * 0.43, y + 8, w * 0.14, h - 16, 7);
  ctx.fill();

  // windows
  ctx.fillStyle = "rgba(2, 34, 56, 0.78)";
  roundedRect(x + 11, y + 17, w - 22, h * 0.22, 7);
  ctx.fill();
  roundedRect(x + 12, y + h * 0.55, w - 24, h * 0.22, 7);
  ctx.fill();

  // tires
  ctx.fillStyle = "#0b0b0b";
  roundedRect(x - 7, y + 18, 9, 22, 4);
  ctx.fill();
  roundedRect(x + w - 2, y + 18, 9, 22, 4);
  ctx.fill();
  roundedRect(x - 7, y + h - 42, 9, 24, 4);
  ctx.fill();
  roundedRect(x + w - 2, y + h - 42, 9, 24, 4);
  ctx.fill();

  // lights
  ctx.fillStyle = isPlayer ? "#fff1a8" : "#ffb3b3";
  ctx.fillRect(x + 8, isPlayer ? y + 4 : y + h - 9, 11, 5);
  ctx.fillRect(x + w - 19, isPlayer ? y + 4 : y + h - 9, 11, 5);
}

function spawnEnemy() {
  const lane = Math.floor(Math.random() * lanes.length);
  const w = Math.random() < 0.2 ? 66 : 56;
  const h = Math.random() < 0.2 ? 112 : 96;
  enemies.push({
    x: lanes[lane] - w / 2,
    y: -h - 10,
    w,
    h,
    lane,
    color: enemyColors[Math.floor(Math.random() * enemyColors.length)]
  });
}

function rectsCollide(a, b) {
  // Slight margin makes collision feel fair
  const margin = 10;
  return a.x + margin < b.x + b.w - margin &&
         a.x + a.w - margin > b.x + margin &&
         a.y + margin < b.y + b.h - margin &&
         a.y + a.h - margin > b.y + margin;
}

function update(dt) {
  speed = Math.min(11.5, 5.2 + score / 650);
  speedEl.textContent = `${(speed / 5.2).toFixed(1)}x`;

  if (moveLeft) player.targetX -= 9.5;
  if (moveRight) player.targetX += 9.5;
  player.targetX = Math.max(road.x + 25, Math.min(road.x + road.w - player.w - 25, player.targetX));
  player.x += (player.targetX - player.x) * 0.22;

  spawnTimer += dt;
  const spawnGap = Math.max(510, 950 - score / 2.2);
  if (spawnTimer > spawnGap) {
    spawnEnemy();
    spawnTimer = 0;
  }

  enemies.forEach(e => e.y += speed * (0.92 + score / 9000));
  enemies = enemies.filter(e => e.y < HEIGHT + 140);

  for (const e of enemies) {
    if (rectsCollide(player, e)) {
      endGame();
      return;
    }
  }

  score += dt * 0.016 * speed;
  scoreEl.textContent = Math.floor(score);
}

function drawPaused() {
  ctx.fillStyle = "rgba(0,0,0,0.46)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 44px Segoe UI, Arial";
  ctx.textAlign = "center";
  ctx.fillText("PAUSED", WIDTH / 2, HEIGHT / 2);
}

function draw() {
  drawBackground();
  drawRoad();
  enemies.forEach(e => drawCar(e, false));
  drawCar(player, true);

  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = "bold 16px Segoe UI, Arial";
  ctx.textAlign = "center";
  ctx.fillText("Swipe or tap buttons to move", WIDTH / 2, 28);
}

function gameLoop(now) {
  if (gameState !== "running") {
    if (gameState === "paused") {
      draw();
      drawPaused();
    }
    return;
  }
  const dt = Math.min(32, now - lastTime);
  lastTime = now;
  draw();
  update(dt);
  requestAnimationFrame(gameLoop);
}

// Buttons
startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", startGame);
pauseBtn.addEventListener("click", pauseGame);

leftBtn.addEventListener("touchstart", e => { e.preventDefault(); moveLeft = true; });
leftBtn.addEventListener("touchend", e => { e.preventDefault(); moveLeft = false; });
rightBtn.addEventListener("touchstart", e => { e.preventDefault(); moveRight = true; });
rightBtn.addEventListener("touchend", e => { e.preventDefault(); moveRight = false; });
leftBtn.addEventListener("mousedown", () => moveLeft = true);
leftBtn.addEventListener("mouseup", () => moveLeft = false);
rightBtn.addEventListener("mousedown", () => moveRight = true);
rightBtn.addEventListener("mouseup", () => moveRight = false);

// Keyboard controls
window.addEventListener("keydown", e => {
  if (["ArrowLeft", "a", "A"].includes(e.key)) moveLeft = true;
  if (["ArrowRight", "d", "D"].includes(e.key)) moveRight = true;
  if (e.key === " " || e.key === "p" || e.key === "P") pauseGame();
});
window.addEventListener("keyup", e => {
  if (["ArrowLeft", "a", "A"].includes(e.key)) moveLeft = false;
  if (["ArrowRight", "d", "D"].includes(e.key)) moveRight = false;
});

// Swipe controls on canvas for mobile phones
canvas.addEventListener("touchstart", e => {
  touchStartX = e.changedTouches[0].clientX;
});
canvas.addEventListener("touchmove", e => {
  const currentX = e.changedTouches[0].clientX;
  const diff = currentX - touchStartX;
  if (diff > 16) {
    moveRight = true;
    moveLeft = false;
  } else if (diff < -16) {
    moveLeft = true;
    moveRight = false;
  }
}, { passive: true });
canvas.addEventListener("touchend", () => {
  moveLeft = false;
  moveRight = false;
});

// Initial preview drawing
resetGame();
draw();
