const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

// Detect mobile
const isMobile =
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  ) || window.innerWidth < 768;

if (isMobile) {
  document.getElementById("controlsText").textContent =
    "Use on-screen controls to play";
}

function resizeCanvas() {
  const container = document.getElementById("gameContainer");
  canvas.width = container.clientWidth;
  canvas.height = container.clientHeight;
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);

let gameRunning = false;
let score = 0;
let lives = 3;
let keys = {};
let lastShot = 0;
let touchControls = {
  left: false,
  right: false,
  shoot: false,
};

class Player {
  constructor() {
    this.x = canvas.width / 2;
    this.y = canvas.height - 80;
    this.width = 40;
    this.height = 40;
    this.speed = isMobile ? 4 : 5;
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);

    const scale = Math.min(canvas.width / 800, 1);
    ctx.scale(scale, scale);

    ctx.fillStyle = "#00ffff";
    ctx.shadowBlur = 20;
    ctx.shadowColor = "#00ffff";
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(-15, 20);
    ctx.lineTo(15, 20);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ff00ff";
    ctx.shadowColor = "#ff00ff";
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#8b45ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-15, 20);
    ctx.lineTo(-25, 15);
    ctx.moveTo(15, 20);
    ctx.lineTo(25, 15);
    ctx.stroke();

    ctx.restore();
  }

  update() {
    if ((keys["ArrowLeft"] || touchControls.left) && this.x > 30)
      this.x -= this.speed;
    if (
      (keys["ArrowRight"] || touchControls.right) &&
      this.x < canvas.width - 30
    )
      this.x += this.speed;
  }
}

class Bullet {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 4;
    this.height = 15;
    this.speed = 8;
  }

  draw() {
    ctx.fillStyle = "#ffff00";
    ctx.shadowBlur = 15;
    ctx.shadowColor = "#ffff00";
    ctx.fillRect(this.x - 2, this.y, this.width, this.height);

    ctx.fillStyle = "rgba(255, 255, 0, 0.5)";
    ctx.fillRect(this.x - 2, this.y + 10, this.width, this.height);
  }

  update() {
    this.y -= this.speed;
  }
}

class Enemy {
  constructor() {
    this.x = Math.random() * (canvas.width - 40) + 20;
    this.y = -30;
    this.width = 35;
    this.height = 35;
    this.speed = (isMobile ? 1.2 : 1.5) + Math.random() * 1.5;
    this.color = ["#ff00ff", "#00ff00", "#ff6600"][
      Math.floor(Math.random() * 3)
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);

    const scale = Math.min(canvas.width / 800, 1);
    ctx.scale(scale, scale);

    ctx.fillStyle = this.color;
    ctx.shadowBlur = 15;
    ctx.shadowColor = this.color;

    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = this.color;
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const angle = (i * Math.PI * 2) / 3 + Date.now() * 0.003;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle) * 20, Math.sin(angle) * 20);
      ctx.stroke();
    }

    ctx.restore();
  }

  update() {
    this.y += this.speed;
  }
}

class Particle {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 4;
    this.vy = (Math.random() - 0.5) * 4;
    this.life = 1;
    this.color = color;
  }

  draw() {
    ctx.fillStyle = this.color;
    ctx.globalAlpha = this.life;
    ctx.shadowBlur = 10;
    ctx.shadowColor = this.color;
    ctx.fillRect(this.x, this.y, 3, 3);
    ctx.globalAlpha = 1;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.life -= 0.02;
  }
}

class Star {
  constructor() {
    this.x = Math.random() * canvas.width;
    this.y = Math.random() * canvas.height;
    this.speed = Math.random() * 2 + 0.5;
    this.size = Math.random() * 2;
    this.opacity = Math.random();
  }

  draw() {
    ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`;
    ctx.fillRect(this.x, this.y, this.size, this.size);
  }

  update() {
    this.y += this.speed;
    if (this.y > canvas.height) {
      this.y = 0;
      this.x = Math.random() * canvas.width;
    }
  }
}

const player = new Player();
const bullets = [];
const enemies = [];
const particles = [];
let stars = [];

function initStars() {
  stars = Array(100)
    .fill()
    .map(() => new Star());
}

function startGame() {
  document.getElementById("startScreen").style.display = "none";
  if (isMobile) {
    document.getElementById("mobileControls").classList.add("active");
  }
  gameRunning = true;
  score = 0;
  lives = 3;
  bullets.length = 0;
  enemies.length = 0;
  particles.length = 0;
  player.x = canvas.width / 2;
  player.y = canvas.height - 80;
  initStars();
  updateUI();
  gameLoop();
}

function restartGame() {
  document.getElementById("gameOverScreen").style.display = "none";
  startGame();
}

function gameOver() {
  gameRunning = false;
  document.getElementById("mobileControls").classList.remove("active");
  document.getElementById("finalScore").textContent = `Final Score: ${score}`;
  document.getElementById("gameOverScreen").style.display = "flex";
}

function updateUI() {
  document.getElementById("score").textContent = score;
  document.getElementById("lives").textContent = lives;
}

function createExplosion(x, y, color) {
  for (let i = 0; i < 15; i++) {
    particles.push(new Particle(x, y, color));
  }
}

function shoot() {
  const now = Date.now();
  if (now - lastShot > 200 && gameRunning) {
    bullets.push(new Bullet(player.x, player.y - 20));
    lastShot = now;
  }
}

function gameLoop() {
  if (!gameRunning) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  stars.forEach((star) => {
    star.update();
    star.draw();
  });

  if (Math.random() < 0.02) {
    enemies.push(new Enemy());
  }

  player.update();
  player.draw();

  bullets.forEach((bullet, i) => {
    bullet.update();
    bullet.draw();
    if (bullet.y < 0) bullets.splice(i, 1);
  });

  enemies.forEach((enemy, i) => {
    enemy.update();
    enemy.draw();

    bullets.forEach((bullet, j) => {
      const dx = enemy.x - bullet.x;
      const dy = enemy.y - bullet.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < 20) {
        createExplosion(enemy.x, enemy.y, enemy.color);
        enemies.splice(i, 1);
        bullets.splice(j, 1);
        score += 10;
        updateUI();
      }
    });

    const dx = enemy.x - player.x;
    const dy = enemy.y - player.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance < 30) {
      createExplosion(enemy.x, enemy.y, "#ff0000");
      enemies.splice(i, 1);
      lives--;
      updateUI();
      if (lives <= 0) {
        gameOver();
      }
    }

    if (enemy.y > canvas.height) {
      enemies.splice(i, 1);
    }
  });

  particles.forEach((particle, i) => {
    particle.update();
    particle.draw();
    if (particle.life <= 0) particles.splice(i, 1);
  });

  if (touchControls.shoot) {
    shoot();
  }

  requestAnimationFrame(gameLoop);
}

// Keyboard controls
document.addEventListener("keydown", (e) => {
  keys[e.key] = true;

  if (e.key === " " && gameRunning) {
    shoot();
    e.preventDefault();
  }
});

document.addEventListener("keyup", (e) => {
  keys[e.key] = false;
});

// Touch controls
const leftBtn = document.getElementById("leftBtn");
const rightBtn = document.getElementById("rightBtn");
const shootBtn = document.getElementById("shootBtn");

function setupTouchButton(btn, action) {
  btn.addEventListener("touchstart", (e) => {
    e.preventDefault();
    touchControls[action] = true;
  });

  btn.addEventListener("touchend", (e) => {
    e.preventDefault();
    touchControls[action] = false;
  });

  btn.addEventListener("mousedown", (e) => {
    e.preventDefault();
    touchControls[action] = true;
  });

  btn.addEventListener("mouseup", (e) => {
    e.preventDefault();
    touchControls[action] = false;
  });
}

setupTouchButton(leftBtn, "left");
setupTouchButton(rightBtn, "right");
setupTouchButton(shootBtn, "shoot");

initStars();
